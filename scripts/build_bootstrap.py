#!/usr/bin/env python3
"""첫 페인트 즉시 렌더용 부트 데이터(public/data/bootstrap.js)를 만든다.

- 입력: public/data/snapshots/software-social-dating.json (기본 카테고리 스냅샷),
        public/data/models.json, public/data/meta.json, public/data/categories.json
- 출력: public/data/bootstrap.js  →  window.__AIREADS_BOOT__ = {...}
- 값은 GenRank.com API v2 스냅샷 원시값 그대로이며 수치를 가공하지 않는다.
- 실행: python3 scripts/build_bootstrap.py (snapshot.py 가 갱신 직후 자동 호출)
"""
import json
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, "public", "data")

# 첫 화면(첫 페인트)에 바로 그리는 기본 카테고리
BOOT_KEY = "software-social-dating"

# 대표 카테고리(첫 화면 칩 6개) — 칩·초기 진단용 최소 메타를 부트에 함께 넣는다
REPRESENTATIVE = [
    "software-social-dating",
    "services-rental",
    "places-cafes",
    "activities-learning",
    "products-baby-care",
    "services-restaurant-brands",
]


def _load(path):
    try:
        with open(path, encoding="utf-8") as f:
            return json.load(f)
    except (OSError, ValueError):
        return None


def build():
    snap = _load(os.path.join(DATA, "snapshots", BOOT_KEY + ".json"))
    if not snap:
        raise SystemExit("기본 스냅샷이 없습니다: public/data/snapshots/%s.json" % BOOT_KEY)
    meta = _load(os.path.join(DATA, "meta.json"))
    models = _load(os.path.join(DATA, "models.json"))
    cats = _load(os.path.join(DATA, "categories.json")) or {}
    findings = _load(os.path.join(DATA, "findings.json"))
    lifespan = _load(os.path.join(DATA, "lifespan.json"))
    battles = _load(os.path.join(DATA, "battles.json"))
    obituary = _load(os.path.join(DATA, "obituary.json"))

    reps = [c for c in (cats.get("categories") or []) if c.get("key") in REPRESENTATIVE]
    # 검색용 카테고리 목록(622개) — key·이름·질문 수만 담아 부트에 함께 넣는다
    allcats = [{"key": c.get("key"), "name": c.get("name"), "name_en": c.get("name_en"), "questions": c.get("questions") or 0}
               for c in (cats.get("categories") or [])]

    # 부트는 첫 페인트용이라 무겁다: 격전은 featured 6개 + 전체 순위 요약만, 부고장은 카테고리 퇴출 상위 16곳만 담는다.
    # (전체 battles.json · obituary.json 은 public/data 에 있고, 다른 질문을 고르면 app.js 가 그때 받아 병합한다)
    bslim = None
    if battles:
        bslim = {k: battles.get(k) for k in ("source", "generated_at", "week_start", "endpoint", "method", "questions", "featured", "ranked")}
        bslim["battles"] = {b["slug"]: b for b in (battles.get("featured") or [])}
    oslim = None
    if obituary:
        oslim = dict(obituary)
        oslim["cats"] = dict(obituary.get("cats") or {})
        oslim["cats"]["exits"] = (obituary.get("cats") or {}).get("exits", [])[:16]

    boot = {
        "cats": allcats,
        "source": "GenRank.com",
        "built_from": {
            "meta": (meta or {}).get("generated_at"),
            "snapshot": snap.get("generated_at"),
        },
        "meta": meta,
        "models": models,
        "reps": reps,
        "snapshots": {BOOT_KEY: snap},
        "findings": findings,
        "lifespan": lifespan,
        "battles": bslim,
        "obituary": oslim,
    }

    js = json.dumps(boot, ensure_ascii=False, separators=(",", ":"))
    # JS 문자열 리터럴에서 문제되는 줄 구분자 이스케이프
    js = js.replace("\u2028", "\\u2028").replace("\u2029", "\\u2029")

    out = os.path.join(DATA, "bootstrap.js")
    with open(out, "w", encoding="utf-8") as f:
        f.write(
            "/* 첫 페인트 즉시 렌더용 부트 데이터 — scripts/build_bootstrap.py 가 public/data/*.json 에서 생성.\n"
            " * 수치는 GenRank.com API v2 스냅샷 원시값이며 가공하지 않았습니다. 출처: GenRank.com */\n"
        )
        f.write("window.__AIREADS_BOOT__ = ")
        f.write(js)
        f.write(";\n")
    print("wrote", os.path.relpath(out, ROOT), os.path.getsize(out), "bytes")


if __name__ == "__main__":
    build()
