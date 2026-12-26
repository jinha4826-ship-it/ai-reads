#!/usr/bin/env python3
"""‘제목 수명’ 측정 — AI가 인용한 제목이 다음 주에도 남는 비율(1주 생존율)을 문법·길이·인용 답변 수로 계산한다.

입력(모두 GenRank.com API v2 실응답 스냅샷 — 수치를 지어내지 않는다)
  public/data/snapshots/{key}.json            대표 6개 카테고리의 이번 주(2026-12-20)·직전 주(2026-12-13) citations
  public/data/snapshots/history-{week}.json   같은 API 경로의 더 지난 주(2026-12-06, 2026-11-29) citations (fetch_history.py)

계산
  한 제목(URL 기준)이 ‘직전 주 인용 목록’에 있고 ‘다음 주 인용 목록’에도 있으면 생존.
  · 1주 생존율(풀링): 세 번의 주 경계(11-29→12-06, 12-06→12-13, 12-13→12-20)를 모두 합쳐
      1,757개 제목 중 481개 생존 = 27.4%  → ‘AI가 인용한 제목 4개 중 3개는 다음 주에 사라진다’
  · 문법별(제목 정규식, 한 제목이 여러 문법에 걸칠 수 있음) · 제목 길이 구간별 · 직전 주 인용 답변 수별
  · 2주 생존(12-06→12-20): 510개 중 135개 26.5% · 3주 연속(12-06·12-13·12-20): 91개 17.8%

출력: public/data/lifespan.json
실행: python3 scripts/lifespan.py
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
OUT = os.path.join(DATA, "lifespan.json")

REPRESENTATIVE = [
    "software-social-dating",
    "services-rental",
    "places-cafes",
    "activities-learning",
    "products-baby-care",
    "services-restaurant-brands",
]

# app.js PATTERNS 와 같은 정규식·라벨 (제목 문법 7가지 + 숫자)
GRAMMAR = [
    ("rec", "추천·TOP", r"추천|TOP|베스트|BEST|인기"),
    ("year", "최신·연도", r"20\d{2}|최신|올해|최근"),
    ("cmp", "비교·차이", r"비교|vs\.?|차이|순위|대결"),
    ("rev", "후기·실사용", r"후기|리뷰|사용기|써\s?본|솔직|찐|내돈내산"),
    ("guide", "가이드·정리", r"정리|가이드|방법|총정리|완벽|분석|노하우"),
    ("price", "가격·무료", r"가격|비용|무료|할인|요금|멤버십"),
    ("q", "질문형", r"\?|을까|일까|할까"),
    ("num", "숫자", r"\d"),
]
GRAMMAR_RX = [(gid, lab, re.compile(rx, re.I)) for gid, lab, rx in GRAMMAR]


def dec(s):
    return html.unescape((s or "").strip()).strip()


def pct(a, b):
    return round(a / b * 100, 1) if b else 0.0


def life_days(p):
    """1주 생존율 p(%)를 ‘예상 수명(일)’로 환산 — 매주 생존율이 같다고 볼 때 기하분포 기댓값 1/(1-p)주 × 7일.
    예: 27.4% → 7/(1-0.274) = 9.6일. (측정이 1주 단위이므로 하루 단위 값은 근사치)"""
    return round(7 / (1 - p / 100), 1) if p and p < 100 else None


def grammar_hits(title):
    return sum(1 for _gid, _lab, rx in GRAMMAR_RX if rx.search(title))


def load(path):
    with open(path, encoding="utf-8") as f:
        return json.load(f)


def titles_from_citations(cit):
    """citations 응답 → {url: {title, responses, domain, type}} (title 있는 항목만)"""
    out = {}
    for dom in (cit or {}).get("domains") or []:
        for u in dom.get("urls") or []:
            t = dec(u.get("title"))
            if not t:
                continue
            k = u.get("url") or t
            out[k] = {"title": t, "responses": int(u.get("responses") or 0),
                      "domain": dom.get("domain") or "", "type": dom.get("type") or "other"}
    return out


def main():
    snaps = {}
    for p in sorted(glob.glob(os.path.join(SNAP, "*.json"))):
        base = os.path.basename(p)
        if base.startswith("history-"):
            continue
        d = load(p)
        if "key" not in d:
            continue
        snaps[d["key"]] = d
    hist = {}
    for p in sorted(glob.glob(os.path.join(SNAP, "history-*.json"))):
        h = load(p)
        hist[h["week_start"]] = h

    by_key_week = {}  # key -> week -> {url: {...}}
    for key, d in snaps.items():
        by_key_week.setdefault(key, {})
        if d.get("week_start") and d.get("citations"):
            by_key_week[key][d["week_start"]] = titles_from_citations(d["citations"])
        if d.get("prev_week_start") and d.get("prev_citations"):
            by_key_week[key][d["prev_week_start"]] = titles_from_citations(d["prev_citations"])
    for wk, h in hist.items():
        for key, c in (h.get("categories") or {}).items():
            by_key_week.setdefault(key, {})[wk] = {(u.get("url") or u.get("title")): {
                "title": dec(u.get("title")), "responses": int(u.get("responses") or 0),
                "domain": u.get("domain") or "", "type": u.get("type") or "other"}
                for u in (c.get("urls") or []) if dec(u.get("title"))}

    cur_week = max(w for d in snaps.values() if d.get("week_start") for w in [d["week_start"]])
    weeks = sorted({w for k in by_key_week for w in by_key_week[k] if w <= cur_week})
    windows = list(zip(weeks[:-1], weeks[1:]))
    keys = [k for k in REPRESENTATIVE if k in by_key_week]

    # ── 풀링: 모든 주 경계의 (직전 주 제목, 그 제목이 다음 주에도 있는지) ──
    pool = []  # (title, kept, responses, domain, type, key, window)
    index_rows = []  # 주간 제목 수명 지수 (주 경계별 1주 생존율)
    for a, b in windows:
        wt = wk = 0
        for key in keys:
            pa = by_key_week[key].get(a, {})
            cu = by_key_week[key].get(b, {})
            for url, meta in pa.items():
                pool.append({"title": meta["title"], "kept": url in cu, "responses": meta["responses"],
                             "domain": meta["domain"], "type": meta["type"], "key": key})
            wt += len(pa); wk += sum(1 for url in pa if url in cu)
        index_rows.append({"from": a, "to": b, "prev": wt, "kept": wk, "pct": pct(wk, wt)})

    n_pool = len(pool)
    k_pool = sum(1 for x in pool if x["kept"])

    # ── 최신 주 경계(직전 주 → 이번 주) ──
    latest_pair = windows[-1]
    latest = [x for x in pool if True]  # placeholder, recomputed below
    latest = []
    for key in keys:
        pa = by_key_week[key].get(latest_pair[0], {})
        cu = by_key_week[key].get(latest_pair[1], {})
        for url, meta in pa.items():
            latest.append({"title": meta["title"], "kept": url in cu, "responses": meta["responses"]})
    n_lat = len(latest)
    k_lat = sum(1 for x in latest if x["kept"])

    # ── 2주 생존: 12-06 → 12-20 (중간 주는 묻지 않음) · 3주 연속 생존자(명예의 전당) ──
    two_prev = two_kept = 0
    three_kept = 0
    surv_rows = []   # 3주 내내(weeks[1]·weeks[2]·weeks[3]) 인용된 제목
    band_rows = []   # weeks[1] 전체(비교 기준)
    if len(weeks) >= 4:
        w0, w1, w2, w3 = weeks[0], weeks[1], weeks[2], weeks[3]
        for key in keys:
            a = by_key_week[key].get(w1, {})
            c = by_key_week[key].get(w3, {})
            b = by_key_week[key].get(w2, {})
            for url, meta in a.items():
                two_prev += 1
                band_rows.append(meta)
                if url in c:
                    two_kept += 1
                    if url in b:
                        three_kept += 1
                        surv_rows.append({"title": meta["title"], "domain": meta["domain"], "type": meta["type"],
                                          "responses": meta["responses"], "key": key,
                                          "cat": (snaps.get(key) or {}).get("name") or key, "url": url})

    def surv_of(items):
        n = len(items)
        k = sum(1 for x in items if x["kept"])
        return {"n": n, "kept": k, "survPct": pct(k, n)}

    grammar_rows = []
    for gid, lab, rx in GRAMMAR_RX:
        pooled = surv_of([x for x in pool if rx.search(x["title"])])
        lat = surv_of([x for x in latest if rx.search(x["title"])])
        two = None
        if len(weeks) >= 4:
            w1, w3 = weeks[1], weeks[3]
            pt = []
            for key in keys:
                a = by_key_week[key].get(w1, {})
                c = by_key_week[key].get(w3, {})
                pt += [{"kept": url in c} for url, m in a.items() if rx.search(m["title"])]
            two = surv_of(pt)
        grammar_rows.append({"id": gid, "label": lab, "rx": rx.pattern,
                             "n": pooled["n"], "kept": pooled["kept"], "survPct": pooled["survPct"],
                             "lifeDays": life_days(pooled["survPct"]),
                             "latestN": lat["n"], "latestKept": lat["kept"], "latestSurvPct": lat["survPct"],
                             "twoWeekN": two["n"] if two else None, "twoWeekKept": two["kept"] if two else None,
                             "twoWeekSurvPct": two["survPct"] if two else None})
    grammar_rows.sort(key=lambda r: -r["survPct"])

    len_bands = [(0, 20, "20자 미만"), (20, 30, "20~29자"), (30, 40, "30~39자"), (40, 60, "40~59자"), (60, 9999, "60자 이상")]
    length_rows = []
    for lo, hi, lab in len_bands:
        s = surv_of([x for x in pool if lo <= len(x["title"]) < hi])
        length_rows.append({"label": lab, "lo": lo, "hi": hi, **s, "lifeDays": life_days(s["survPct"])})

    resp_rows = []
    for lab, cond in [("1개 답변", lambda r: r <= 1), ("2개 답변", lambda r: r == 2), ("3개 이상 답변", lambda r: r >= 3)]:
        s = surv_of([x for x in pool if cond(x["responses"])])
        resp_rows.append({"label": lab, **s, "lifeDays": life_days(s["survPct"])})

    # ── 출처 유형별 1주 생존율 (citations domains[].type — 어디에 올린 제목이 오래 사는가) ──
    TYPE_LABELS = [("portal", "포털·블로그"), ("social", "유튜브·인스타그램"), ("directory", "지도·앱스토어"),
                   ("community", "커뮤니티·카페"), ("shopping", "쇼핑"), ("public", "공공기관"),
                   ("media", "언론 매체"), ("other", "기업·기타"), ("reference", "참고 자료")]
    type_rows = []
    for tid, lab in TYPE_LABELS:
        s = surv_of([x for x in pool if x["type"] == tid])
        if s["n"]:
            type_rows.append({"id": tid, "label": lab, **s, "lifeDays": life_days(s["survPct"])})
    type_rows.sort(key=lambda r: -r["n"])
    dom_stats = {}
    for x in pool:
        dd = dom_stats.setdefault(x["domain"], {"domain": x["domain"], "type": x["type"], "n": 0, "kept": 0})
        dd["n"] += 1
        dd["kept"] += 1 if x["kept"] else 0
    top_domains = sorted([d for d in dom_stats.values() if d["n"] >= 20], key=lambda d: -d["n"])[:10]
    for d in top_domains:
        d["survPct"] = pct(d["kept"], d["n"])

    # ── 인용 문법을 몇 개 겹쳤는가 (숫자 제외 7가지 문법 기준) ──
    def pat_hits(title):
        return sum(1 for gid, _lab, rx in GRAMMAR_RX if gid != "num" and rx.search(title))
    gc_bands = [(0, 0, "0개"), (1, 1, "1개"), (2, 2, "2개"), (3, 3, "3개"), (4, 99, "4개 이상")]
    grammar_count_rows = []
    for lo, hi, lab in gc_bands:
        s = surv_of([x for x in pool if lo <= pat_hits(x["title"]) <= hi])
        grammar_count_rows.append({"label": lab, "lo": lo, "hi": hi, **s, "lifeDays": life_days(s["survPct"])})

    # ── 장수 제목 명예의 전당: 3주 연속 생존 91개의 문법 프로필 vs 기준(510개) ──
    surv_profile = []
    for gid, lab, rx in GRAMMAR_RX:
        sn = sum(1 for r in surv_rows if rx.search(r["title"]))
        bn = sum(1 for r in band_rows if rx.search(r["title"]))
        surv_profile.append({"id": gid, "label": lab,
                             "n": sn, "pct": pct(sn, len(surv_rows)) if surv_rows else 0.0,
                             "basePct": pct(bn, len(band_rows)) if band_rows else 0.0})
    surv_rows.sort(key=lambda r: (-r["responses"], r["title"]))
    hall = {
        "n": len(surv_rows), "of": len(band_rows), "pct": pct(len(surv_rows), len(band_rows)) if band_rows else 0.0,
        "from": weeks[1] if len(weeks) >= 4 else None, "to": weeks[-1],
        "grammar": surv_profile,
        "top": [{"title": r["title"], "domain": r["domain"], "responses": r["responses"], "cat": r["cat"]} for r in surv_rows[:12]],
    }

    by_cat = []
    for key in keys:
        items = [x for x in pool if x["key"] == key]
        s = surv_of(items)
        by_cat.append({"key": key, "name": (snaps.get(key) or {}).get("name") or key,
                       "n": s["n"], "kept": s["kept"], "survPct": s["survPct"]})

    out = {
        "source": "GenRank.com",
        "generated_at": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "week_start": cur_week,
        "weeks": weeks,
        "categories": len(keys),
        "categoryNames": [(snaps.get(k) or {}).get("name") or k for k in keys],
        "windows": [{"from": a, "to": b} for a, b in windows],
        "index": index_rows,
        "latestWindow": {"from": latest_pair[0], "to": latest_pair[1]},
        "pool": {"prev": n_pool, "kept": k_pool, "survPct": pct(k_pool, n_pool),
                 "dropped": n_pool - k_pool, "droppedPct": pct(n_pool - k_pool, n_pool),
                 "lifeDays": life_days(pct(k_pool, n_pool))},
        "latest": {"prev": n_lat, "kept": k_lat, "survPct": pct(k_lat, n_lat),
                   "dropped": n_lat - k_lat, "droppedPct": pct(n_lat - k_lat, n_lat),
                   "lifeDays": life_days(pct(k_lat, n_lat))},
        "twoWeek": {"prev": two_prev, "kept": two_kept, "survPct": pct(two_kept, two_prev)},
        "threeWeek": {"prev": two_prev, "kept": three_kept, "survPct": pct(three_kept, two_prev)},
        "hall": hall,
        "grammar": grammar_rows,
        "length": length_rows,
        "responses": resp_rows,
        "grammarCount": grammar_count_rows,
        "byType": type_rows,
        "topDomains": top_domains,
        "lifeDaysFormula": "예상 수명(일) = 7 / (1 - 1주 생존율). 측정이 1주 단위라 매주 생존율이 같다고 볼 때의 기댓값(기하분포)이며, 관측된 1주 생존율을 일 단위로 환산한 근사치입니다.",
        "byCat": by_cat,
        "method": "같은 URL이 직전 주 인용 목록에 있고 다음 주 인용 목록에도 있으면 생존. 대표 6개 카테고리 · citations domains[].urls[] title 있는 항목(상위 50개 도메인 기준).",
    }
    with open(OUT, "w", encoding="utf-8") as f:
        json.dump(out, f, ensure_ascii=False, separators=(",", ":"))
    print("wrote", os.path.relpath(OUT, ROOT), os.path.getsize(OUT), "bytes")
    print("weeks", weeks, "windows", windows)
    print("pool", out["pool"], "latest", out["latest"])
    print("twoWeek", out["twoWeek"], "threeWeek", out["threeWeek"])
    for r in grammar_rows:
        print("  %-8s pooled %4d → %4d (%5.1f%%) | latest %4d → %4d (%5.1f%%) | 2wk %5.1f%%" % (
            r["label"], r["n"], r["kept"], r["survPct"], r["latestN"], r["latestKept"], r["latestSurvPct"],
            r["twoWeekSurvPct"] or 0))
    for r in length_rows:
        print("  len", r["label"], r["n"], r["kept"], r["survPct"])
    for r in resp_rows:
        print("  resp", r["label"], r["n"], r["kept"], r["survPct"], r["lifeDays"])
    for r in grammar_count_rows:
        print("  gcount", r["label"], r["n"], r["kept"], r["survPct"], r["lifeDays"])
    for r in type_rows:
        print("  type", r["id"], r["label"], r["n"], r["kept"], r["survPct"])
    for r in top_domains:
        print("  domain", r["domain"], r["n"], r["kept"], r["survPct"])
    print("  lifeDays pool", life_days(pct(k_pool, n_pool)))
    print("  hall: 3주 연속", hall["n"], "/", hall["of"], f'{hall["pct"]}%', "· 문법",
          [(g["label"], g["pct"], g["basePct"]) for g in surv_profile])
    for r in by_cat:
        print("  cat", r["name"], r["n"], r["kept"], r["survPct"])


if __name__ == "__main__":
    main()
