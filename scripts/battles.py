#!/usr/bin/env python3
"""‘AI가 싸우는 질문’ — 같은 질문에 6개 AI가 내놓은 추천(entities)이 얼마나 갈렸는지 계산한다.

입력(모두 GenRank.com API v2 GET /questions/{slug}/results?language=ko 실응답 스냅샷)
  public/data/snapshots/{대표 6개}.json → question_results[].data.responses[].entities
  (entities = 각 AI 답변이 추천한 브랜드·제품 1~5순위. add_qresults.py 가 응답 그대로 저장)

계산(지어낸 수치 없음)
  · 브랜드 묶음 = 엔티티 이름의 괄호·대괄호 설명을 떼고 첫 낱말(소문자) — 예: “아토팜 MLE 로션”과 “아토팜”은 같은 ‘아토팜’
  · 합의(common) = 응답한 모든 AI가 함께 추천한 브랜드 수
  · 1위 분열(topSplit) = 각 AI의 1순위 브랜드가 몇 갈래로 갈렸는지
  · 불일치 지수(duelIndex) = 100 × (1 − AI 쌍별 브랜드 집합 Jaccard 평균)  … 0(만장일치)~100(완전 분열)
  · featured = 카테고리마다 불일치 지수가 가장 높은 질문 1개(대표 6개 카테고리 → 6대 격전)

출력: public/data/battles.json
실행: python3 scripts/battles.py
"""
import glob
import itertools
import json
import os
import re
from datetime import datetime, timezone

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, "public", "data")
SNAP = os.path.join(DATA, "snapshots")
OUT = os.path.join(DATA, "battles.json")

REPRESENTATIVE = [
    "software-social-dating", "services-rental", "places-cafes",
    "activities-learning", "products-baby-care", "services-restaurant-brands",
]

MODELS = [
    ("openai/gpt-6-luna", "ChatGPT", "gpt"),
    ("serpapi/naver-ai-overview", "네이버 AI 브리핑", "naver-ov"),
    ("anthropic/claude-haiku-5.5", "Claude", "claude"),
    ("google/gemini-3.5-flash-lite", "Gemini", "gemini"),
    ("serpapi/google-ai-overview", "구글 AI 개요", "google"),
    ("serpapi/naver-ai-mode", "네이버 AI탭", "naver-tab"),
]
MID = {m[0]: {"id": m[0], "label": m[1], "sid": m[2]} for m in MODELS}


def brand_key(name):
    s = re.sub(r"\([^)]*\)|\[[^\]]*\]", "", name or "").strip()
    s = re.sub(r"\s+", " ", s)
    if not s:
        return ""
    tok = s.split(" ")[0].strip(".,·/").lower()
    return tok


def analyze(qr, key, cat_name):
    resp = ((qr.get("data") or {}).get("responses") or [])
    models = []
    for mid, label, sid in MODELS:
        r = next((x for x in resp if x.get("model_id") == mid), None)
        ents = [e.strip() for e in ((r or {}).get("entities") or []) if e and e.strip()]
        models.append({
            "id": mid, "label": label, "sid": sid,
            "entities": ents,
            "brands": [brand_key(e) for e in ents],
            "citations": len(((r or {}).get("citations") or [])),
        })
    live = [m for m in models if m["entities"]]
    n = len(live)
    if n < 2:
        return None
    keysets = {m["sid"]: set(m["brands"]) for m in live}
    union = {}
    for m in live:
        for e, b in zip(m["entities"], m["brands"]):
            if not b:
                continue
            u = union.setdefault(b, {"key": b, "name": e, "count": 0, "by": []})
            if m["sid"] not in u["by"]:
                u["count"] += 1
                u["by"].append(m["sid"])
            elif len(e) < len(u["name"]) and u["count"] == 1:
                u["name"] = e
    common = [u for u in union.values() if u["count"] == n]
    tops = [m["brands"][0] for m in live if m["brands"]]
    top_split = len(set(tops))
    pairs = list(itertools.combinations(keysets.keys(), 2))
    jac = []
    for a, b in pairs:
        sa, sb = keysets[a], keysets[b]
        jac.append(len(sa & sb) / len(sa | sb) if (sa | sb) else 0)
    avg = sum(jac) / len(jac) if jac else 0
    duel = round((1 - avg) * 100, 1)

    # 기본 대결 짝: 브랜드 집합이 가장 안 겹치는 두 AI(최소 Jaccard) — 화면의 VS 카드가 가장 선명한 대비를 보이도록
    order = [m[2] for m in MODELS]
    best_pair, best_j = None, None
    for a, b in pairs:
        j = (len(keysets[a] & keysets[b]) / len(keysets[a] | keysets[b])) if (keysets[a] | keysets[b]) else 1
        score = (j, order.index(a), order.index(b))
        if best_j is None or score < best_j:
            best_j, best_pair = score, (a, b)
    left, right = (best_pair if best_pair else (live[0]["sid"], live[-1]["sid"]))

    return {
        "slug": qr.get("slug"), "text": qr.get("text") or qr.get("slug"),
        "cat": key, "catName": cat_name,
        "week_start": (qr.get("data") or {}).get("week_start"),
        "n": n, "union": len(union), "common": len(common), "topSplit": top_split,
        "duel": duel, "avgOverlapPct": round(avg * 100, 1),
        "defaultPair": [left, right],
        "models": models,
        "brands": sorted(union.values(), key=lambda u: (-u["count"], u["name"]))[:40],
    }


def main():
    snaps = {}
    for p in sorted(glob.glob(os.path.join(SNAP, "*.json"))):
        base = os.path.basename(p)
        if base.startswith("history-"):
            continue
        with open(p, encoding="utf-8") as f:
            d = json.load(f)
        if d.get("key"):
            snaps[d["key"]] = d

    rows = []
    for key in REPRESENTATIVE:
        d = snaps.get(key)
        if not d:
            continue
        for qr in d.get("question_results") or []:
            a = analyze(qr, key, d.get("name") or key)
            if a and a["n"] >= 5:
                rows.append(a)
    rows.sort(key=lambda r: (-r["duel"], -r["topSplit"], -r["union"], r["slug"]))

    featured = []
    for key in REPRESENTATIVE:
        cand = [r for r in rows if r["cat"] == key and r["topSplit"] >= 2]
        if not cand:
            cand = [r for r in rows if r["cat"] == key]
        if cand:
            featured.append(sorted(cand, key=lambda r: (-r["duel"], -r["topSplit"]))[0])
    featured.sort(key=lambda r: (-r["duel"], -r["topSplit"], r["slug"]))

    week = max((d.get("week_start") or "" for d in snaps.values()), default="")
    out = {
        "source": "GenRank.com",
        "generated_at": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "week_start": week,
        "endpoint": "GET /questions/{slug}/results?language=ko → data.responses[].entities (1~5순위) · citations",
        "method": "브랜드 묶음 = 엔티티 이름 첫 낱말(괄호 설명 제거·소문자). 합의 = 응답한 모든 AI가 함께 추천한 브랜드 수. "
                  "1위 분열 = AI들의 1순위 브랜드 종류 수. 불일치 지수 = 100 × (1 − AI 쌍별 브랜드 집합 Jaccard 평균). "
                  "응답 AI가 5곳 이상인 질문만 순위·격전에 넣음. 카테고리 대표 격전은 1위가 2갈래 이상으로 갈린 질문 중 불일치 지수가 가장 높은 것.",
        "questions": len(rows),
        "featured": featured,
        "ranked": [{k: r[k] for k in ("slug", "text", "cat", "catName", "n", "union", "common", "topSplit", "duel")} for r in rows],
        "battles": {r["slug"]: r for r in rows},
    }
    with open(OUT, "w", encoding="utf-8") as f:
        json.dump(out, f, ensure_ascii=False, separators=(",", ":"))
    print("wrote", os.path.relpath(OUT, ROOT), os.path.getsize(OUT), "bytes ·", len(rows), "questions · featured", len(featured))
    for r in featured:
        print("  ★ %-42s %-14s n=%d 합의%d 1위%d갈래 브랜드%d 불일치%.1f  pair=%s vs %s" % (
            r["text"][:40], r["catName"][:12], r["n"], r["common"], r["topSplit"], r["union"], r["duel"], r["defaultPair"][0], r["defaultPair"][1]))
    for r in rows[:12]:
        print("    %-44s %-14s n=%d 합의%d 1위%d 브랜드%d 불일치%.1f" % (r["text"][:40], r["catName"][:12], r["n"], r["common"], r["topSplit"], r["union"], r["duel"]))


if __name__ == "__main__":
    main()
