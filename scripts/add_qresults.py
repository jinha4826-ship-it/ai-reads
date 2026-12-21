#!/usr/bin/env python3
"""대표 카테고리 스냅샷(public/data/snapshots/*.json)에 question_results를 채운다.

- 입력: public/data/snapshots/{key}.json 의 questions.questions[]
- 출력: 같은 파일에 "question_results" 배열 추가
  [{slug, text, intent, data: {week_start, responses:[{model_id, status, entities:[이름], citations:[{domain,url,title}]}]}}]
- 값은 GenRank.com API v2 GET /questions/{slug}/results?language=ko 실응답을 그대로 줄인 것(가공 없음).
- 실행: GENRANK_API_KEY=... python3 scripts/add_qresults.py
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
SNAP = os.path.join(ROOT, "public", "data", "snapshots")
REPRESENTATIVE = [
    "software-social-dating", "services-rental", "places-cafes",
    "activities-learning", "products-baby-care", "services-restaurant-brands",
]
MAX_Q = 8  # 카테고리당 질문 결과 최대 8개


def get(path, params=None):
    url = API + path + "?" + urllib.parse.urlencode(params or {})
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
            raise RuntimeError(f"GET {path} -> {e.code}: {e.read().decode('utf-8', 'ignore')[:300]}") from e
    raise RuntimeError("GET failed " + path)


def trim(r):
    return {
        "week_start": r.get("week_start"),
        "responses": [{
            "model_id": x.get("model_id"),
            "status": x.get("status") or "ok",
            "entities": [e.get("name") for e in (x.get("entities") or [])[:5]],
            "citations": [{
                "domain": c.get("domain") or "",
                "url": c.get("url") or "",
                "title": c.get("title") or "",
            } for c in (x.get("citations") or [])[:20]],
        } for x in (r.get("responses") or [])],
    }


def main():
    if not os.environ.get("GENRANK_API_KEY"):
        sys.exit("GENRANK_API_KEY 환경변수가 필요합니다.")
    for key in REPRESENTATIVE:
        path = os.path.join(SNAP, key + ".json")
        with open(path, encoding="utf-8") as f:
            snap = json.load(f)
        qs = [q for q in snap.get("questions", {}).get("questions", []) if q.get("slug")]
        qs = [q for q in qs if q.get("status") != "retired"] or qs
        out = []
        for q in qs[:MAX_Q]:
            res = get(f"/questions/{q['slug']}/results", {"language": "ko"})
            out.append({"slug": q["slug"], "text": q.get("text") or res.get("question", {}).get("text") or q["slug"],
                        "intent": q.get("intent"), "data": trim(res)})
            time.sleep(1.2)
        snap["question_results"] = out
        with open(path, "w", encoding="utf-8") as f:
            json.dump(snap, f, ensure_ascii=False, separators=(",", ":"))
        print("patched", key, len(out), "questions;", os.path.getsize(path), "bytes")


if __name__ == "__main__":
    main()
