#!/usr/bin/env python3
"""제목 수명 측정용 ‘지난 2주 더’ citations 스냅샷을 내려받는다 (같은 API 경로 #2의 week 파라미터).

대표 6개 카테고리의 citations 를 오래된 주(예: 2026-12-06, 2026-11-29)별로 받아
public/data/snapshots/history-{week}.json 에 최소 필드만 저장한다.
이번 주·직전 주는 snapshot.py 가 이미 만든 snapshots/{key}.json 을 그대로 쓴다.

실행: GENRANK_API_KEY=... python3 scripts/fetch_history.py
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
    "software-social-dating",
    "services-rental",
    "places-cafes",
    "activities-learning",
    "products-baby-care",
    "services-restaurant-brands",
]


def extra_weeks():
    """현재 스냅샷의 citations.weeks 목록에서 최신·직전 주를 뺀 과거 주 2개를 고른다
    (예: 2026-12-20·12-13 다음 → 2026-12-06·2026-11-29)."""
    snap = os.path.join(SNAP, "software-social-dating.json")
    try:
        with open(snap, encoding="utf-8") as f:
            wk = ((json.load(f).get("citations") or {}).get("weeks")) or []
        extra = [w for w in wk[2:4] if w]
        if extra:
            return extra
    except (OSError, ValueError):
        pass
    return ["2026-12-06", "2026-11-29"]


def get(path, params):
    url = API + path + "?" + urllib.parse.urlencode(params)
    req = urllib.request.Request(url, headers={
        "Authorization": "Bearer " + os.environ["GENRANK_API_KEY"],
        "Accept": "application/json",
        "User-Agent": "ai-reads-history/1.0",
    })
    for attempt in range(4):
        try:
            with urllib.request.urlopen(req, timeout=40) as r:
                quota = r.headers.get("x-quota-remaining")
                return json.loads(r.read().decode("utf-8")), quota
        except urllib.error.HTTPError as e:
            retry = e.headers.get("Retry-After")
            if e.code in (429, 503) and attempt < 3:
                wait = min(int(retry or 20) + 1, 60)
                print(f"  {e.code} → {wait}s 대기", file=sys.stderr)
                time.sleep(wait)
                continue
            raise RuntimeError(f"GET {path} → {e.code}: {e.read().decode('utf-8', 'ignore')[:300]}")


def main():
    if not os.environ.get("GENRANK_API_KEY"):
        sys.exit("GENRANK_API_KEY 환경변수가 필요합니다.")
    os.makedirs(SNAP, exist_ok=True)
    quota = None
    for week in extra_weeks():
        out_path = os.path.join(SNAP, f"history-{week}.json")
        if os.path.exists(out_path) and "--force" not in sys.argv:
            print("skip (exists)", os.path.relpath(out_path, ROOT))
            continue
        cats = {}
        for i, key in enumerate(REPRESENTATIVE):
            if i:
                time.sleep(6.2)  # 10 requests/min 한도
            body, quota = get(f"/categories/{key}/citations",
                              {"language": "ko", "limit": 50, "urls": 10, "week": week})
            urls = []
            for dom in body.get("domains") or []:
                for u in dom.get("urls") or []:
                    t = (u.get("title") or "").strip()
                    if not t:
                        continue
                    urls.append({"url": u.get("url") or "", "title": t,
                                 "responses": u.get("responses") or 0,
                                 "domain": dom.get("domain") or "", "type": dom.get("type") or "other"})
            cats[key] = {"name": (body.get("category") or {}).get("name_ko") or key,
                         "week_start": body.get("week_start") or week,
                         "urls": urls}
            print(f"  {week} {key}: {len(urls)} titles")
        with open(out_path, "w", encoding="utf-8") as f:
            json.dump({"source": "GenRank.com", "week_start": week,
                       "endpoint": "GET /categories/{key}/citations?language=ko&limit=50&urls=10&week=" + week,
                       "categories": cats}, f, ensure_ascii=False, separators=(",", ":"))
        print("wrote", os.path.relpath(out_path, ROOT), os.path.getsize(out_path), "bytes", "quota", quota)
    print("done. quota left:", quota)


if __name__ == "__main__":
    main()
