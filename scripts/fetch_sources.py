#!/usr/bin/env python3
"""GET /sources?language=ko&limit=100 (이번 주 + 직전 주)를 내려받아 public/data/sources.json 로 저장한다.

「AI가 인용한 제목」의 ‘이번 주 1면’ 발견(전체 한국어 지수)은 GenRank.com API v2 의
  GET /sources?language=ko&limit=100            → surfaces[] · types[] · domains[](by_model 포함)
  GET /sources?language=ko&limit=100&week={prev} → 직전 주와 비교(구글 AI 개요 출처 표기율 등)
응답에서 화면에 쓰는 값만 그대로 옮기고 수치를 가공하지 않는다. 출처: GenRank.com

실행: GENRANK_API_KEY=... python3 scripts/fetch_sources.py
"""
import json
import os
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime, timezone

API = "https://www.genrank.com/api/v2"
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, "public", "data")
OUT = os.path.join(DATA, "sources.json")

MODEL_LABELS = {
    "openai/gpt-6-luna": "ChatGPT",
    "serpapi/naver-ai-overview": "네이버 AI 브리핑",
    "anthropic/claude-haiku-5.5": "Claude",
    "google/gemini-3.5-flash-lite": "Gemini",
    "serpapi/google-ai-overview": "구글 AI 개요",
    "serpapi/naver-ai-mode": "네이버 AI탭",
}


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
            detail = e.read().decode("utf-8", "ignore")[:300]
            raise RuntimeError("GET %s → %s: %s" % (path, e.code, detail)) from e
    raise RuntimeError("GET %s 실패" % path)


def trim(d):
    surfaces = [{
        "model_id": s.get("model_id"), "label": MODEL_LABELS.get(s.get("model_id"), s.get("model_id")),
        "asked": s.get("asked"), "answers": s.get("answers"), "cited_answers": s.get("cited_answers"),
    } for s in d.get("surfaces", [])]
    types = [{
        "type": t.get("type"),
        "by_model": [{"model_id": m.get("model_id"), "responses": m.get("responses"), "questions": m.get("questions")}
                     for m in t.get("by_model", [])],
    } for t in d.get("types", [])]
    domains = []
    for x in d.get("domains", []):
        domains.append({
            "domain": x.get("domain"), "type": x.get("type"),
            "responses": x.get("responses"), "questions": x.get("questions"),
            "by_model": [{"model_id": m.get("model_id"), "responses": m.get("responses"), "questions": m.get("questions")}
                         for m in x.get("by_model", [])],
        })
    return {"week_start": d.get("week_start"), "scope": d.get("scope"), "surfaces": surfaces,
            "types": types, "domains": domains}


def main():
    if not os.environ.get("GENRANK_API_KEY"):
        sys.exit("GENRANK_API_KEY 환경변수가 필요합니다.")
    cur = get("/sources", {"language": "ko", "limit": 100})
    time.sleep(1.5)
    weeks = cur.get("weeks") or []
    prev_week = weeks[1] if len(weeks) > 1 else None
    prev = None
    if prev_week:
        prev = get("/sources", {"language": "ko", "limit": 100, "week": prev_week})
        time.sleep(1.5)
    out = {
        "source": "GenRank.com",
        "generated_at": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "endpoint": "GET /sources?language=ko&limit=100",
        "week_start": cur.get("week_start"),
        "prev_week_start": prev_week,
        "current": trim(cur),
        "prev": trim(prev) if prev else None,
    }
    os.makedirs(DATA, exist_ok=True)
    with open(OUT, "w", encoding="utf-8") as f:
        json.dump(out, f, ensure_ascii=False, separators=(",", ":"))
    print("wrote", os.path.relpath(OUT, ROOT), os.path.getsize(OUT), "bytes")


if __name__ == "__main__":
    main()
