#!/usr/bin/env python3
"""‘AI 인용 부고장’ — 직전 측정 주에 인용 상위 목록에 있던 출처가 이번 주 목록에서 사라진 기록과 부검.

입력(모두 GenRank.com API v2 실응답 스냅샷 — 수치를 지어낸 것 없음)
  public/data/sources.json            GET /sources?language=ko&limit=100 (이번 주·직전 주, 전 지수 상위 100개 출처)
  public/data/sources-history.json    같은 경로의 과거 6주(scripts/fetch_sources_history.py)
  public/data/snapshots/{대표 6개}.json citations · prev_citations (카테고리별 인용 상위 50개 도메인·페이지 제목)

계산
  index     전 지수 상위 100개 출처: 직전 주 top100에 있고 이번 주 top100 밖인 도메인 · 6주 추이(응답 수·순위)
  cats      대표 6개 카테고리 인용 상위 50개 도메인: 직전 주 목록에 있고 이번 주 목록에 없는 도메인(퇴출)
            · 1개 AI만 인용 / 2곳 / 3곳 이상별 퇴출률 · 유형별 퇴출률
  titles    직전 주 인용 페이지(제목 있는 URL) 중 이번 주에도 남은 것(kept)과 사라진 것(died)의 문법·길이·답변 수 비교

출력: public/data/obituary.json   실행: python3 scripts/obituary.py
"""
import glob
import html
import json
import os
import re
from datetime import datetime, timezone

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, "public", "data")
SNAP = os.path.join(DATA, "snapshots")
OUT = os.path.join(DATA, "obituary.json")

REPRESENTATIVE = [
    "software-social-dating", "services-rental", "places-cafes",
    "activities-learning", "products-baby-care", "services-restaurant-brands",
]
TYPE_KO = {"directory": "디렉터리", "other": "기타", "portal": "포털", "community": "커뮤니티",
           "social": "소셜", "media": "미디어", "shopping": "쇼핑", "public": "공공", "reference": "레퍼런스"}
ML = {"openai/gpt-6-luna": "ChatGPT", "serpapi/naver-ai-overview": "네이버 AI 브리핑",
      "anthropic/claude-haiku-5.5": "Claude", "google/gemini-3.5-flash-lite": "Gemini",
      "serpapi/google-ai-overview": "구글 AI 개요", "serpapi/naver-ai-mode": "네이버 AI탭"}
GRAM = [("rec", "추천·TOP", r"추천|TOP|베스트|BEST|인기"), ("year", "최신·연도", r"20\d{2}|최신|올해|최근"),
        ("cmp", "비교·차이", r"비교|vs\.?|차이|순위|대결"), ("rev", "후기·실사용", r"후기|리뷰|사용기|써\s?본|솔직|찐|내돈내산"),
        ("guide", "가이드·정리", r"정리|가이드|방법|총정리|완벽|분석|노하우"), ("price", "가격·무료", r"가격|비용|무료|할인|요금|멤버십"),
        ("q", "질문형", r"\?|을까|일까|할까")]


def pct(a, b):
    return round(a / b * 100, 1) if b else 0.0


def dec(s):
    return html.unescape((s or "").strip()).strip()


def main():
    with open(os.path.join(DATA, "sources-history.json"), encoding="utf-8") as f:
        sh = json.load(f)
    weeks = sorted(sh["weeks"].keys())
    hist = {}
    for w in weeks:
        rows = sh["weeks"][w]["domains"]
        hist[w] = {r[0]: {"domain": r[0], "type": r[1], "responses": r[2], "questions": r[3], "rank": i + 1}
                   for i, r in enumerate(rows)}
    cur_w, prev_w = weeks[-1], weeks[-2]

    # ── 1) 전 지수 상위 100위 부고 ──
    exits = []
    for dom, p in hist[prev_w].items():
        if dom in hist[cur_w]:
            continue
        series = []
        for w in weeks:
            h = hist[w].get(dom)
            series.append({"week": w, "responses": h["responses"] if h else None, "rank": h["rank"] if h else None})
        present = [s for s in series if s["responses"] is not None]
        tenure = len(present)
        peak = max(present, key=lambda s: s["responses"]) if present else None
        recent = [s["responses"] for s in series[-4:-1] if s["responses"] is not None]
        falling = len(recent) >= 2 and all(recent[i] > recent[i + 1] for i in range(len(recent) - 1))
        if tenure == 1:
            note = "지난주 처음 진입 → 이번 주 퇴출"
        elif falling:
            note = " → ".join(str(x) for x in recent) + " — %d주 연속 하락 후 퇴출" % (len(recent) - 1)
        else:
            note = "%d주 중 %d주 상위 100위 · 최고 %d건(%s) → 이번 주 100위 밖" % (len(weeks), tenure, peak["responses"], peak["week"][5:])
        exits.append({"domain": dom, "type": p["type"], "typeKo": TYPE_KO.get(p["type"], p["type"]),
                      "responses": p["responses"], "questions": p["questions"], "rank": p["rank"],
                      "tenure": tenure, "peak": peak, "falling": falling, "note": note, "series": series})
    exits.sort(key=lambda e: (-e["responses"], -e["tenure"], e["domain"]))
    new_top = []
    for dom, c in hist[cur_w].items():
        if dom not in hist[prev_w]:
            new_top.append({"domain": dom, "type": c["type"], "typeKo": TYPE_KO.get(c["type"], c["type"]),
                            "responses": c["responses"], "rank": c["rank"]})
    new_top.sort(key=lambda x: -x["responses"])
    index = {"weeks": weeks, "topN": 100, "exited": len(exits), "exits": exits,
             "newCount": len(new_top), "newTop": new_top,
             "prevTotal": len(hist[prev_w]), "curTotal": len(hist[cur_w])}

    # ── 2) 대표 6개 카테고리 퇴출 도메인 + 퇴출률 ──
    snaps = {}
    for p in sorted(glob.glob(os.path.join(SNAP, "*.json"))):
        base = os.path.basename(p)
        if base.startswith("history-"):
            continue
        with open(p, encoding="utf-8") as f:
            d = json.load(f)
        if d.get("key"):
            snaps[d["key"]] = d

    cat_exits = []
    dom_total = 0
    by_models = {1: {"models": 1, "label": "한 AI만 인용", "total": 0, "exited": 0},
                 2: {"models": 2, "label": "두 AI 인용", "total": 0, "exited": 0},
                 3: {"models": 3, "label": "세 AI 이상 인용", "total": 0, "exited": 0}}
    by_type = {}
    fresh_total = 0

    titles_died, titles_kept = [], []
    for key in REPRESENTATIVE:
        d = snaps.get(key)
        if not d:
            continue
        cur = {x["domain"]: x for x in (d.get("citations") or {}).get("domains") or []}
        prev = {x["domain"]: x for x in (d.get("prev_citations") or {}).get("domains") or []}
        cname = d.get("name") or key
        fresh_total += sum(1 for dom in cur if dom not in prev)
        for dom, x in prev.items():
            dom_total += 1
            m = int(x.get("models") or 0)
            band = 1 if m <= 1 else (2 if m == 2 else 3)
            by_models[band]["total"] += 1
            t = x.get("type") or "other"
            bt = by_type.setdefault(t, {"type": t, "label": TYPE_KO.get(t, t), "total": 0, "exited": 0})
            bt["total"] += 1
            if dom not in cur:
                by_models[band]["exited"] += 1
                bt["exited"] += 1
                bm = [{"label": ML.get(mm.get("model_id"), mm.get("model_id")), "responses": mm.get("responses") or 0}
                      for mm in (x.get("by_model") or []) if (mm.get("responses") or 0) > 0]
                bm.sort(key=lambda z: -z["responses"])
                titles = [dec(u.get("title"))[:110] for u in (x.get("urls") or [])[:2] if dec(u.get("title"))]
                cat_exits.append({"key": key, "cat": cname, "domain": dom, "type": t, "typeKo": TYPE_KO.get(t, t),
                                  "responses": x.get("responses") or 0, "questions": x.get("questions") or 0,
                                  "models": m, "byModel": bm, "titles": titles})
        # 제목 단위 생존/사망
        cu = set()
        for dm in (d.get("citations") or {}).get("domains") or []:
            for u in dm.get("urls") or []:
                if dec(u.get("title")):
                    cu.add(u.get("url") or dec(u.get("title")))
        for dm in (d.get("prev_citations") or {}).get("domains") or []:
            for u in dm.get("urls") or []:
                t = dec(u.get("title"))
                if not t:
                    continue
                rec = {"title": t, "responses": int(u.get("responses") or 0), "domain": dm.get("domain") or "", "cat": cname}
                (titles_kept if (u.get("url") or t) in cu else titles_died).append(rec)

    cat_exits.sort(key=lambda e: (-e["responses"], -e["models"], e["cat"], e["domain"]))
    cat_exits.sort(key=lambda e: (-e["responses"], -e["models"], e["cat"], e["domain"]))
    cats = {
        "domains": dom_total, "exited": len(cat_exits), "exitPct": pct(len(cat_exits), dom_total),
        "high": sum(1 for e in cat_exits if e["responses"] >= 2),
        "byModels": [dict(by_models[k], pct=pct(by_models[k]["exited"], by_models[k]["total"])) for k in (1, 2, 3)],
        "byType": [dict(v, pct=pct(v["exited"], v["total"])) for v in
                   sorted(by_type.values(), key=lambda v: (-v["total"], v["type"]))],
        "fresh": fresh_total,
        "exits": cat_exits,
    }

    # ── 3) 제목 부검: 사라진 제목 vs 남은 제목 ──
    n_d, n_k = len(titles_died), len(titles_kept)
    grammar = []
    for gid, lab, rx in GRAM:
        r = re.compile(rx, re.I)
        dd = sum(1 for x in titles_died if r.search(x["title"]))
        kk = sum(1 for x in titles_kept if r.search(x["title"]))
        grammar.append({"id": gid, "label": lab, "died": dd, "diedPct": pct(dd, n_d), "kept": kk, "keptPct": pct(kk, n_k)})
    by_resp = []
    for lab, cond in [("1개 답변", lambda n: n <= 1), ("2개 답변", lambda n: n == 2), ("3개 이상 답변", lambda n: n >= 3)]:
        dd = sum(1 for x in titles_died if cond(x["responses"]))
        kk = sum(1 for x in titles_kept if cond(x["responses"]))
        by_resp.append({"label": lab, "died": dd, "diedPct": pct(dd, n_d), "kept": kk, "keptPct": pct(kk, n_k)})
    titles = {
        "prev": n_d + n_k, "died": n_d, "diedPct": pct(n_d, n_d + n_k), "kept": n_k, "keptPct": pct(n_k, n_d + n_k),
        "grammar": grammar,
        "lenAvg": {"died": round(sum(len(x["title"]) for x in titles_died) / n_d, 1) if n_d else 0,
                   "kept": round(sum(len(x["title"]) for x in titles_kept) / n_k, 1) if n_k else 0},
        "byResp": by_resp,
        "sample": sorted(titles_died, key=lambda x: (-x["responses"], x["title"]))[:12],
    }

    out = {
        "source": "GenRank.com",
        "generated_at": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "week_start": cur_w, "prev_week_start": prev_w,
        "endpoints": ["GET /sources?language=ko&limit=100&week={week}",
                      "GET /categories/{key}/citations?language=ko&limit=50&urls=10&week={week}"],
        "method": "퇴출 = 직전 주 인용 상위 목록에 있고 이번 주 같은 목록에 없는 도메인. 전 지수는 한국어 지수 상위 100개 출처(scope=all), "
                  "카테고리는 대표 6개 카테고리 인용 상위 50개 도메인. 목록 밖 = 상위 목록에 들지 못함(인용 0건을 뜻하지 않음).",
        "index": index, "cats": cats, "titles": titles,
    }
    with open(OUT, "w", encoding="utf-8") as f:
        json.dump(out, f, ensure_ascii=False, separators=(",", ":"))
    print("wrote", os.path.relpath(OUT, ROOT), os.path.getsize(OUT), "bytes")
    print("index exits", index["exited"], "new", index["newCount"], [e["domain"] for e in exits])
    print("cats", cats["domains"], "→ exited", cats["exited"], cats["exitPct"], "%", "byModels", [(b["label"], b["exited"], b["total"], b["pct"]) for b in cats["byModels"]])
    print("titles died", titles["died"], "/", titles["prev"], titles["diedPct"], "% · grammar", [(g["label"], g["diedPct"], g["keptPct"]) for g in grammar])


if __name__ == "__main__":
    main()
