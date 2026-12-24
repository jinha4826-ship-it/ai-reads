#!/usr/bin/env python3
"""GenRank.com API v2 주간 스냅샷을 내려받아 public/data/ 에 저장한다.

- 인증: 환경변수 GENRANK_API_KEY (저장소·코드에 값은 넣지 않는다)
- 실행: GENRANK_API_KEY=... python3 scripts/snapshot.py
- 출처: GenRank.com (https://www.genrank.com/api/v2/docs.md)

만드는 파일
  public/data/categories.json        622개 카테고리 목록(검색용 정적 스냅샷)
  public/data/models.json            6개 AI 모델 표시 정보
  public/data/meta.json              최근 측정 주 완료 상태(/runs)
  public/data/snapshots/{key}.json   대표 카테고리 6개의 citations·지난주 citations·questions
  public/data/sources.json           GET /sources?language=ko&limit=100 이번 주 + 직전 주 (fetch_sources.py)
  public/data/findings.json          ‘이번 주 1면’ 교차 카테고리 실측 발견 (findings.py)
  public/data/bootstrap.js            첫 페인트 즉시 렌더용 기본 카테고리 스냅샷+모델+측정 주+발견 (build_bootstrap.py)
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
SNAP = os.path.join(DATA, "snapshots")

# 대표 카테고리(첫 화면 칩 6개)
REPRESENTATIVE = [
    "software-social-dating",       # 데이팅 앱
    "services-rental",              # 가전 렌탈
    "places-cafes",                 # 카페 및 베이커리
    "activities-learning",          # 학습 및 스킬 개발
    "products-baby-care",           # 베이비 스킨케어 및 목욕용품
    "services-restaurant-brands",   # 외식 프랜차이즈
]

# 공개 사이트가 쓰는 한국어 표기
MODEL_LABELS = {
    "openai/gpt-6-luna": "ChatGPT",
    "serpapi/naver-ai-overview": "네이버 AI 브리핑",
    "anthropic/claude-haiku-5.5": "Claude",
    "google/gemini-3.5-flash-lite": "Gemini",
    "serpapi/google-ai-overview": "구글 AI 개요",
    "serpapi/naver-ai-mode": "네이버 AI탭",
}

QUOTA_LEFT = {}


def get(path, params=None, etag=None):
    qs = urllib.parse.urlencode(params or {})
    url = API + path + ("?" + qs if qs else "")
    req = urllib.request.Request(url, headers={
        "Authorization": "Bearer " + os.environ["GENRANK_API_KEY"],
        "Accept": "application/json",
        "User-Agent": "ai-reads-snapshot/1.0",
    })
    if etag:
        req.add_header("If-None-Match", etag)
    for attempt in range(4):
        try:
            with urllib.request.urlopen(req, timeout=40) as r:
                QUOTA_LEFT["day"] = r.headers.get("x-quota-remaining")
                QUOTA_LEFT["month"] = r.headers.get("x-quota-month-remaining")
                body = json.loads(r.read().decode("utf-8"))
                return body, r.headers.get("ETag")
        except urllib.error.HTTPError as e:
            if e.code == 304:
                return None, etag
            retry = e.headers.get("Retry-After")
            if e.code in (429, 503) and retry and attempt < 3:
                wait = min(int(retry) + 1, 45)
                print(f"  {e.code} → {wait}s 대기 후 재시도", file=sys.stderr)
                time.sleep(wait)
                continue
            detail = e.read().decode("utf-8", "ignore")[:400]
            raise RuntimeError(f"GET {path} → {e.code}: {detail}") from e
    raise RuntimeError(f"GET {path} 실패")


def now_iso():
    return datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def save(path, obj):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w", encoding="utf-8") as f:
        json.dump(obj, f, ensure_ascii=False, separators=(",", ":"))
    print("wrote", os.path.relpath(path, ROOT), os.path.getsize(path), "bytes")


def main():
    if not os.environ.get("GENRANK_API_KEY"):
        sys.exit("GENRANK_API_KEY 환경변수가 필요합니다.")
    os.makedirs(SNAP, exist_ok=True)
    stamp = now_iso()

    # 1) 카테고리 목록
    cats, _ = get("/categories", {"language": "ko", "limit": 1000})
    time.sleep(1.5)
    rows = []
    for c in cats["categories"]:
        leaders = c.get("leaders") or []
        rows.append({
            "key": c["key"],
            "name": c["name_ko"],
            "name_en": c.get("name_en"),
            "level": c.get("level"),
            "parent": c.get("parent_key"),
            "questions": c.get("questions") or 0,
            "brands": c.get("brands") or 0,
            "top": leaders[0]["name"] if leaders else None,
        })
    save(os.path.join(DATA, "categories.json"), {
        "source": "GenRank.com",
        "generated_at": stamp,
        "week_start": cats.get("meta", {}).get("week_start"),
        "methodology_version": cats.get("meta", {}).get("methodology_version"),
        "total": len(rows),
        "categories": rows,
    })

    # 2) 모델
    models, _ = get("/models", {"language": "ko"})
    time.sleep(1.5)
    mrows = []
    for m in models.get("models", []):
        mid = m["model_id"]
        mrows.append({
            "model_id": mid,
            "label": MODEL_LABELS.get(mid, m.get("name", mid)),
            "api_name": m.get("name"),
            "provider": m.get("provider"),
            "weight": m.get("weight"),
        })
    save(os.path.join(DATA, "models.json"), {
        "source": "GenRank.com",
        "generated_at": stamp,
        "methodology_version": models.get("meta", {}).get("methodology_version"),
        "models": mrows,
        "retired": [r.get("model_id") for r in models.get("retired", [])],
    })

    # 3) 최근 측정 주 완료 정보
    runs, _ = get("/runs", {"language": "ko", "weeks": 4})
    time.sleep(1.5)
    rrows = []
    for r in runs.get("runs", []):
        if r.get("scope") != "national" or r.get("language") != "ko":
            continue
        rrows.append({
            "week_start": r.get("week_start"),
            "status": r.get("status"),
            "started_at": r.get("started_at"),
            "completed_at": r.get("completed_at"),
            "questions_total": r.get("questions_total"),
            "questions_completed": r.get("questions_completed"),
        })
    rrows.sort(key=lambda x: x["week_start"] or "", reverse=True)
    save(os.path.join(DATA, "meta.json"), {
        "source": "GenRank.com",
        "generated_at": stamp,
        "methodology_version": runs.get("meta", {}).get("methodology_version"),
        "latest": rrows[0] if rrows else None,
        "runs": rrows,
    })

    # 4) 대표 카테고리 스냅샷 (현재 주 citations + 지난주 citations + questions)
    for key in REPRESENTATIVE:
        print("snapshot", key)
        cit, _ = get(f"/categories/{key}/citations", {"language": "ko", "limit": 50, "urls": 10})
        time.sleep(1.5)
        week = cit.get("week_start")
        weeks = cit.get("weeks") or []
        prev = None
        prev_week = None
        if week and len(weeks) > 1:
            prev_week = weeks[1]
            prev, _ = get(f"/categories/{key}/citations",
                          {"language": "ko", "limit": 50, "urls": 10, "week": prev_week})
            time.sleep(1.5)
        qs = {"questions": [], "total": 0}
        try:
            q, _ = get(f"/categories/{key}/questions", {"language": "ko", "limit": 100})
            qs = {"total": q.get("total", len(q.get("questions", []))),
                  "questions": [{
                      "slug": x.get("slug"), "text": x.get("text"), "intent": x.get("intent"),
                      "topic": x.get("topic"), "status": x.get("status"),
                      "weeks_measured": x.get("weeks_measured"),
                  } for x in q.get("questions", [])]}
            time.sleep(1.5)
        except RuntimeError as e:
            print("  questions 실패:", e, file=sys.stderr)
        save(os.path.join(SNAP, key + ".json"), {
            "source": "GenRank.com",
            "generated_at": stamp,
            "key": key,
            "name": cit.get("category", {}).get("name_ko"),
            "week_start": week,
            "prev_week_start": prev_week,
            "citations": cit,
            "prev_citations": prev,
            "questions": qs,
        })

    # 4-2) 질문별 인용 결과(/questions/{slug}/results?language=ko)를 스냅샷에 채운다
    try:
        import add_qresults
        add_qresults.main()
    except Exception as e:
        print("question_results 실패:", e, file=sys.stderr)

    # 4-3) 한국어 지수 전체 출처(/sources?language=ko&limit=100) 이번 주 + 직전 주
    try:
        import fetch_sources
        fetch_sources.main()
    except Exception as e:
        print("sources 실패:", e, file=sys.stderr)

    # 4-3-1) ‘AI가 싸우는 질문’ — 질문별 6개 AI 추천 엔티티 대결 (battles.json)
    try:
        import battles
        battles.main()
    except Exception as e:
        print("battles 실패:", e, file=sys.stderr)

    # 4-4) ‘이번 주 1면’ 발견 계산 (대표 6개 카테고리 스냅샷 + sources.json)
    try:
        import findings
        findings.main()
    except Exception as e:
        print("findings 실패:", e, file=sys.stderr)

    # 4-4-1) ‘AI 인용 부고장’ — /sources 과거 주 스냅샷 → 퇴출 도메인·부검 (obituary.json)
    for name in ("fetch_sources_history", "obituary"):
        try:
            mod = __import__(name)
            mod.main()
        except Exception as e:
            print(name, "실패:", e, file=sys.stderr)

    # 4-5) 제목 수명: 과거 2주 citations(없는 주만) → lifespan.json → 주간 수명 캘린더 /feed.ics
    for name in ("fetch_history", "lifespan", "build_feed"):
        try:
            mod = __import__(name)
            mod.main()
        except SystemExit as e:
            print(name, "종료:", e, file=sys.stderr)
        except Exception as e:
            print(name, "실패:", e, file=sys.stderr)

    # 5) 첫 페인트 즉시 렌더용 부트 파일 갱신 (public/data/bootstrap.js)
    try:
        from build_bootstrap import build as build_bootstrap
        build_bootstrap()
    except Exception as e:  # 부트 생성 실패가 스냅샷 커밋을 막지 않게
        print("bootstrap 생성 실패:", e, file=sys.stderr)

    print("done. quota left:", QUOTA_LEFT)


if __name__ == "__main__":
    main()
