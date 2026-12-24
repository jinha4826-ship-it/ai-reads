#!/usr/bin/env python3
"""‘AI 인용 부고장’ 4~6주 추이용 — /sources?language=ko&limit=100 의 지난 측정 주 스냅샷을 쌓는다.

inputs : GET /sources?language=ko&limit=100&week={week}   (GenRank.com API v2, 출처: GenRank.com)
output : public/data/sources-history.json  {week: {domains:[{domain,type,responses,questions}]}}
         이미 받은 주는 건너뛴다(--force 로 다시 받기).
실행   : GENRANK_API_KEY=... python3 scripts/fetch_sources_history.py
"""
import json
import os
import sys
import time
import urllib.error
import urllib.parse
import urllib.request

API = "https://www.genrank.com/api/v2"
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, "public", "data")
OUT = os.path.join(DATA, "sources-history.json")
KEEP = 6  # 최근 6개 측정 주


def get(path, params=None):
    qs = urllib.parse.urlencode(params or {})
    url = API + path + ("?" + qs if qs else "")
    req = urllib.request.Request(url, headers={
        "Authorization": "Bearer " + os.environ["GENRANK_API_KEY"],
        "Accept": "application/json",
        "User-Agent": "ai-reads-snapshot/1.0",
    })
    for attempt in range(4):
        try:
            with urllib.request.urlopen(req, timeout=40) as r:
                return json.loads(r.read().decode("utf-8"))
        except urllib.error.HTTPError as e:
            retry = e.headers.get("Retry-After")
            if e.code in (429, 503) and retry and attempt < 3:
                time.sleep(min(int(retry) + 1, 45))
                continue
            raise RuntimeError("GET %s → %s: %s" % (path, e.code, e.read().decode("utf-8", "ignore")[:300])) from e
    raise RuntimeError("GET %s 실패" % path)


def slim(d):
    return [[x.get("domain"), x.get("type"), x.get("responses") or 0, x.get("questions") or 0] for x in (d.get("domains") or [])]


def main():
    if not os.environ.get("GENRANK_API_KEY"):
        sys.exit("GENRANK_API_KEY 환경변수가 필요합니다.")
    hist = {}
    if os.path.exists(OUT) and "--force" not in sys.argv:
        try:
            with open(OUT, encoding="utf-8") as f:
                hist = json.load(f)
        except (OSError, ValueError):
            hist = {}
    weeks = hist.get("weeks") or {}
    cur = get("/sources", {"language": "ko", "limit": 100})
    avail = cur.get("weeks") or []
    for wk in avail[:KEEP]:
        if wk in weeks and "--force" not in sys.argv:
            continue
        time.sleep(1.2)
        d = cur if wk == cur.get("week_start") else get("/sources", {"language": "ko", "limit": 100, "week": wk})
        weeks[wk] = {"week_start": wk, "count": len(d.get("domains") or []), "domains": slim(d)}
        print("  fetched", wk, len(d.get("domains") or []), "domains")
    out = {"source": "GenRank.com", "endpoint": "GET /sources?language=ko&limit=100&week={week}",
           "weeks": dict(sorted(weeks.items()))}
    with open(OUT, "w", encoding="utf-8") as f:
        json.dump(out, f, ensure_ascii=False, separators=(",", ":"))
    print("wrote", os.path.relpath(OUT, ROOT), os.path.getsize(OUT), "bytes", "weeks", list(out["weeks"]))


if __name__ == "__main__":
    main()
