#!/usr/bin/env python3
"""public/ 정적 사이트 + worker/worker.js(Pages Function)를 Cloudflare Pages에 직접 업로드한다.

환경변수
  CLOUDFLARE_API_TOKEN   Pages/Workers 편집 권한 토큰 (저장소에 값 없음)
  CLOUDFLARE_ACCOUNT_ID  Cloudflare 계정 ID
  CF_PAGES_PROJECT       Pages 프로젝트 이름 (기본: ai-reads)

API 키(GENRANK_API_KEY)는 이 스크립트가 다루지 않는다. Cloudflare Pages 프로젝트의
secret 환경변수로 한 번 설정해 두면 Pages Function이 env.GENRANK_API_KEY로 읽는다.

실행: python3 scripts/deploy_pages.py
"""
import base64
import hashlib
import io
import json
import mimetypes
import os
import sys
import urllib.error
import urllib.request
import uuid

BASE = "https://api.cloudflare.com/client/v4"
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PUBLIC = os.path.join(ROOT, "public")
WORKER = os.path.join(ROOT, "worker", "worker.js")
with open(os.path.join(ROOT, "worker", "routes.json"), encoding="utf-8") as _rf:
    ROUTES = json.load(_rf)

TOKEN = os.environ.get("CLOUDFLARE_API_TOKEN", "").strip()
ACCOUNT = os.environ.get("CLOUDFLARE_ACCOUNT_ID", "").strip()
PROJECT = os.environ.get("CF_PAGES_PROJECT", "ai-reads").strip()


def api(method, path, body=None, ctype="application/json", token=None):
    req = urllib.request.Request(BASE + path, data=body, method=method)
    req.add_header("Authorization", "Bearer " + (token or TOKEN))
    if body is not None:
        req.add_header("Content-Type", ctype)
    try:
        with urllib.request.urlopen(req, timeout=180) as r:
            return json.loads(r.read().decode() or "{}")
    except urllib.error.HTTPError as e:
        return {"_http": e.code, "_body": e.read().decode(errors="ignore")[:1500]}


def collect_assets():
    files = []
    for dirpath, _dirs, names in os.walk(PUBLIC):
        for n in sorted(names):
            full = os.path.join(dirpath, n)
            rel = "/" + os.path.relpath(full, PUBLIC).replace(os.sep, "/")
            if rel == "/_worker.js" or rel == "/_worker.bundle":
                continue
            with open(full, "rb") as f:
                data = f.read()
            ct = mimetypes.guess_type(rel)[0] or "application/octet-stream"
            if rel.endswith(".json"):
                ct = "application/json; charset=utf-8"
            if rel.endswith(".ics"):
                ct = "text/calendar; charset=utf-8"
            files.append({"path": rel, "data": data, "ct": ct, "hash": hashlib.md5(data).hexdigest()})
    return files


def multipart(parts):
    """parts: [(name, bytes, content_type, filename_or_None)] → (bytes, boundary)"""
    boundary = "----cfa" + uuid.uuid4().hex
    buf = io.BytesIO()
    for name, val, ct, filename in parts:
        buf.write(("--" + boundary + "\r\n").encode())
        disp = 'Content-Disposition: form-data; name="%s"' % name
        if filename:
            disp += '; filename="%s"' % filename
        buf.write((disp + "\r\n").encode())
        if ct:
            buf.write(("Content-Type: " + ct + "\r\n").encode())
        buf.write(b"\r\n")
        buf.write(val if isinstance(val, bytes) else val.encode())
        buf.write(b"\r\n")
    buf.write(("--" + boundary + "--\r\n").encode())
    return buf.getvalue(), boundary


def build_worker_bundle():
    """Pages Functions(_worker.js Advanced Mode)가 기대하는 _worker.bundle(멀티파트) 생성."""
    with open(WORKER, "rb") as f:
        code = f.read()
    meta = {
        "main_module": "_worker.js",
        "bindings": [],
        "compatibility_date": "2026-12-21",
        "compatibility_flags": [],
    }
    body, _ = multipart([
        ("metadata", json.dumps(meta), "application/json", None),
        ("_worker.js", code, "application/javascript+module", "_worker.js"),
    ])
    return body


def main():
    if not TOKEN or not ACCOUNT:
        sys.exit("CLOUDFLARE_API_TOKEN · CLOUDFLARE_ACCOUNT_ID 환경변수가 필요합니다.")

    # 프로젝트가 없으면 만든다
    proj = api("GET", "/accounts/%s/pages/projects/%s" % (ACCOUNT, PROJECT))
    if not proj.get("success"):
        created = api("POST", "/accounts/%s/pages/projects" % ACCOUNT,
                      json.dumps({"name": PROJECT, "production_branch": "main"}).encode())
        if not created.get("success"):
            sys.exit("프로젝트 생성 실패: %s" % created)

    jwt = api("GET", "/accounts/%s/pages/projects/%s/upload-token" % (ACCOUNT, PROJECT)).get("result", {}).get("jwt")
    if not jwt:
        sys.exit("업로드 토큰을 받지 못했습니다.")

    assets = collect_assets()
    missing = api("POST", "/pages/assets/check-missing",
                  json.dumps({"hashes": [a["hash"] for a in assets]}).encode(), token=jwt).get("result", [])
    missing_set = set(missing)
    payload = [{
        "key": a["hash"],
        "value": base64.b64encode(a["data"]).decode(),
        "metadata": {"contentType": a["ct"]},
        "base64": True,
    } for a in assets if a["hash"] in missing_set]
    if payload:
        up = api("POST", "/pages/assets/upload", json.dumps(payload).encode(), token=jwt)
        if not up.get("success"):
            sys.exit("에셋 업로드 실패: %s" % up)
    ups = api("POST", "/pages/assets/upsert-hashes",
              json.dumps({"hashes": [a["hash"] for a in assets]}).encode(), token=jwt)
    if not ups.get("success"):
        print("warn: upsert-hashes", ups, file=sys.stderr)

    manifest = {a["path"]: a["hash"] for a in assets}
    bundle = build_worker_bundle()
    commit = os.environ.get("GITHUB_SHA", "")[:12] or "local"
    body, boundary = multipart([
        ("manifest", json.dumps(manifest), "application/json", None),
        ("branch", "main", "text/plain", None),
        ("commit_message", "deploy %s (%d files)" % (commit, len(assets)), "text/plain", None),
        ("_routes.json", json.dumps(ROUTES), "application/json", None),
        ("_worker.bundle", bundle, "application/octet-stream", "_worker.bundle"),
    ])
    res = api("POST", "/accounts/%s/pages/projects/%s/deployments" % (ACCOUNT, PROJECT),
              body, ctype="multipart/form-data; boundary=" + boundary)
    if not res.get("success"):
        sys.exit("배포 실패: %s %s" % (res.get("_http"), res.get("_body") or res))
    dep = res["result"]
    print(json.dumps({
        "url": dep.get("url"),
        "project_url": "https://%s.pages.dev" % PROJECT,
        "deployment_id": dep.get("id"),
        "files": len(assets),
        "stages": [s.get("name") + ":" + s.get("status") for s in dep.get("stages", [])] if dep.get("stages") else None,
    }, ensure_ascii=False))


if __name__ == "__main__":
    main()
