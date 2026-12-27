#!/usr/bin/env python3
"""‘이번 주 1면’ 교차 카테고리 실측 발견을 API 원시값에서 계산해 public/data/findings.json 으로 저장한다.

입력(모두 GenRank.com API v2 실응답 스냅샷 — 수치를 지어내지 않는다)
  public/data/snapshots/*.json  대표 6개 카테고리의 citations · prev_citations · question_results
  public/data/sources.json      GET /sources?language=ko&limit=100 (이번 주 + 직전 주)

계산하는 발견
  overlap  질문 39개에서 6개 AI가 인용한 URL 1,022개 중 단 한 AI만 인용한 수(981, 96.0%)와
           함께 인용된 수(2곳 34 · 3곳 6 · 4곳 1 · 5곳 이상 0), 가장 많이 겹친 제목
  churn    대표 6개 카테고리 인용 제목 494개 중 이번 주 새 제목 327개(66.2%),
           지난주 567개 중 이번 주에 사라진 제목 400개(70.5%)
  sources  한국어 지수 전체(scope=all) 답변 39,155개 중 출처 인용 답변 36,970개(94.4%),
           구글 AI 개요만 80.3%(지난주 91.4%), blog.naver.com 11,010건의 AI별 분포,
           상위 100개 출처의 유형 분포(디렉터리 44개)

실행: python3 scripts/findings.py
"""
import glob
import html
import json
import os
from collections import Counter, defaultdict
from datetime import datetime, timezone

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, "public", "data")
SNAP = os.path.join(DATA, "snapshots")
SOURCES = os.path.join(DATA, "sources.json")
OUT = os.path.join(DATA, "findings.json")

TYPE_KO = {
    "directory": "디렉터리(지도·예약·병원)",
    "other": "기타",
    "portal": "포털",
    "community": "커뮤니티",
    "social": "소셜",
    "media": "미디어",
    "shopping": "쇼핑",
    "public": "공공",
    "reference": "레퍼런스",
}
MODEL_LABELS = {
    "openai/gpt-6-luna": "ChatGPT",
    "serpapi/naver-ai-overview": "네이버 AI 브리핑",
    "anthropic/claude-haiku-5.5": "Claude",
    "google/gemini-3.5-flash-lite": "Gemini",
    "serpapi/google-ai-overview": "구글 AI 개요",
    "serpapi/naver-ai-mode": "네이버 AI탭",
}


def dec(s):
    return html.unescape((s or "").strip()).strip()


def pct(a, b):
    return round(a / b * 100, 1) if b else 0.0


def load(path):
    with open(path, encoding="utf-8") as f:
        return json.load(f)


def compute():
    snaps = [d for d in (load(p) for p in sorted(glob.glob(os.path.join(SNAP, "*.json")))) if "key" in d]
    src = load(SOURCES)
    cur = src["current"]
    prev = src.get("prev")

    # ── 1) 겹침: 질문별로 6개 AI가 인용한 URL 합집합 ──
    uniq = defaultdict(set)
    meta = {}
    questions = 0
    for d in snaps:
        for qr in d.get("question_results") or []:
            questions += 1
            for r in (qr.get("data") or {}).get("responses") or []:
                for c in r.get("citations") or []:
                    k = c.get("url") or c.get("title") or c.get("domain")
                    uniq[k].add(r.get("model_id"))
                    if k not in meta:
                        meta[k] = {"title": dec(c.get("title")) or c.get("domain") or k,
                                   "domain": c.get("domain") or "", "url": c.get("url") or "",
                                   "question": qr.get("text") or ""}
    dist = Counter(len(v) for v in uniq.values())
    urls = len(uniq)
    single = dist.get(1, 0)
    top = []
    for k, v in uniq.items():
        if len(v) >= 3:
            top.append({"title": meta[k]["title"], "domain": meta[k]["domain"], "url": meta[k]["url"],
                        "models": len(v), "question": meta[k]["question"]})
    top.sort(key=lambda x: (-x["models"], x["domain"]))
    overlap = {
        "questions": questions,
        "urls": urls,
        "single": single,
        "singlePct": pct(single, urls),
        "shared": urls - single,
        "sharedPct": pct(urls - single, urls),
        "dist": {str(k): dist[k] for k in sorted(dist)},
        "fourPlus": sum(v for k, v in dist.items() if k >= 4),
        "fivePlus": sum(v for k, v in dist.items() if k >= 5),
        "maxModels": max(dist) if dist else 0,
        "avgPerQ": round(urls / questions, 1) if questions else 0,
        "top": top,
    }

    # ── 2) 제목 회전율: 이번 주 제목 vs 지난주 제목 ──
    cur_n = new_n = prev_n = kept_n = 0
    by_cat = []
    for d in snaps:
        cu = [u for dm in (d.get("citations") or {}).get("domains", [])
              for u in dm.get("urls", []) if (u.get("title") or "").strip()]
        pv = [u for dm in (d.get("prev_citations") or {}).get("domains", [])
              for u in dm.get("urls", []) if (u.get("title") or "").strip()]
        pset = {u.get("url") or u.get("title") for u in pv}
        ad = sum(1 for u in cu if (u.get("url") or u.get("title")) not in pset)
        cur_n += len(cu); new_n += ad; prev_n += len(pv); kept_n += len(cu) - ad
        by_cat.append({"name": d.get("name"), "key": d.get("key"), "cur": len(cu), "new": ad,
                       "prev": len(pv), "kept": len(cu) - ad})
    churn = {
        "cur": cur_n, "new": new_n, "newPct": pct(new_n, cur_n),
        "prev": prev_n, "kept": kept_n, "keptPct": pct(kept_n, prev_n),
        "dropped": prev_n - kept_n, "droppedPct": pct(prev_n - kept_n, prev_n),
        "byCat": by_cat,
    }

    # ── 3) 한국어 지수 전체 /sources ──
    surfaces = cur.get("surfaces") or []
    asked = sum(s.get("asked") or 0 for s in surfaces)
    answers = sum(s.get("answers") or 0 for s in surfaces)
    cited = sum(s.get("cited_answers") or 0 for s in surfaces)
    prev_answers = sum(s.get("answers") or 0 for s in (prev or {}).get("surfaces") or [])
    prev_cited = sum(s.get("cited_answers") or 0 for s in (prev or {}).get("surfaces") or [])
    models = []
    gai = None
    for s in surfaces:
        mid = s.get("model_id")
        m = {"id": mid, "label": MODEL_LABELS.get(mid, s.get("label") or mid),
             "asked": s.get("asked"), "answers": s.get("answers"), "cited": s.get("cited_answers"),
             "pct": pct(s.get("cited_answers") or 0, s.get("answers") or 0)}
        models.append(m)
        if mid == "serpapi/google-ai-overview":
            pm = next((x for x in (prev or {}).get("surfaces") or [] if x.get("model_id") == mid), None)
            gai = {
                "label": m["label"], "answers": m["answers"], "cited": m["cited"], "pct": m["pct"],
                "missed": (m["answers"] or 0) - (m["cited"] or 0),
                "missedPct": round(100 - m["pct"], 1),
                "prevAnswers": pm.get("answers") if pm else None,
                "prevCited": pm.get("cited_answers") if pm else None,
                "prevPct": pct(pm.get("cited_answers") or 0, pm.get("answers") or 0) if pm else None,
                "prevMissedPct": round(100 - pct(pm.get("cited_answers") or 0, pm.get("answers") or 0), 1) if pm else None,
            }
    others = [m["pct"] for m in models if m["id"] != "serpapi/google-ai-overview" and m["pct"]]
    domains = cur.get("domains") or []
    blog = next((x for x in domains if x.get("domain") == "blog.naver.com"), None)
    blog_obj = None
    if blog:
        bm = [{"id": m.get("model_id"), "label": MODEL_LABELS.get(m.get("model_id"), m.get("model_id")),
               "responses": m.get("responses") or 0} for m in (blog.get("by_model") or [])]
        blog_obj = {
            "domain": blog["domain"], "type": blog.get("type"), "responses": blog.get("responses"),
            "questions": blog.get("questions"), "byModel": bm,
            "zeroLabels": [x["label"] for x in bm if not x["responses"]],
            "nonzero": [x for x in bm if x["responses"]],
        }
    tcount = Counter(x.get("type") for x in domains)
    tresp = defaultdict(int)
    for x in domains:
        tresp[x.get("type")] += x.get("responses") or 0
    top100_resp = sum(x.get("responses") or 0 for x in domains)
    top10_resp = sum(x.get("responses") or 0 for x in domains[:10])
    cur_dom = {x.get("domain") for x in domains}
    prev_dom = {x.get("domain") for x in (prev or {}).get("domains") or []}
    sources = {
        "scope": cur.get("scope"),
        "surfaces": len(surfaces),
        "asked": asked, "answers": answers, "cited": cited,
        "citedPct": pct(cited, answers),
        "prevCitedPct": pct(prev_cited, prev_answers) if prev else None,
        "models": models,
        "googleOverview": gai,
        "otherMinPct": min(others) if others else None,
        "otherMaxPct": max(others) if others else None,
        "blogNaver": blog_obj,
        "top100": {
            "domains": len(domains), "responses": top100_resp,
            "top10Pct": pct(top10_resp, top100_resp),
            "types": [{"type": t, "ko": TYPE_KO.get(t, t), "domains": tcount[t], "responses": tresp[t]}
                      for t in sorted(tcount, key=lambda k: -tresp[k])],
        },
        "top100New": len(cur_dom - prev_dom) if prev else None,
        "top100Same": len(cur_dom & prev_dom) if prev else None,
    }

    out = {
        "source": "GenRank.com",
        "generated_at": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "week_start": src.get("week_start"),
        "prev_week_start": src.get("prev_week_start"),
        "categories": len(snaps),
        "questions": questions,
        "overlap": overlap,
        "churn": churn,
        "sources": sources,
    }
    return out


def main():
    out = compute()
    with open(OUT, "w", encoding="utf-8") as f:
        json.dump(out, f, ensure_ascii=False, separators=(",", ":"))
    print("wrote", os.path.relpath(OUT, ROOT), os.path.getsize(OUT), "bytes")
    o, c, s = out["overlap"], out["churn"], out["sources"]
    print("overlap:", o["urls"], "urls /", o["single"], f"single ({o['singlePct']}%) / shared", o["shared"],
          "dist", o["dist"], "avg/q", o["avgPerQ"])
    print("churn: cur", c["cur"], "new", c["new"], f"({c['newPct']}%) / prev", c["prev"], "dropped",
          c["dropped"], f"({c['droppedPct']}%)")
    print("sources:", s["answers"], "answers /", s["cited"], f"cited ({s['citedPct']}%)",
          "| google", s["googleOverview"])
    print("blog.naver:", s["blogNaver"]["responses"], "zero:", s["blogNaver"]["zeroLabels"])
    print("top100 types:", [(t["type"], t["domains"]) for t in s["top100"]["types"]])


if __name__ == "__main__":
    main()
