#!/usr/bin/env python3
"""‘제목 수명’ 측정 — AI가 인용한 제목이 다음 주에도 남는 비율(1주 생존율)을 문법·길이·인용 답변 수로 계산한다.

입력(모두 GenRank.com API v2 실응답 스냅샷 — 수치를 지어내지 않는다)
  public/data/snapshots/{key}.json            대표 6개 카테고리의 이번 주·직전 주 citations
  public/data/snapshots/history-{week}.json   같은 API 경로의 더 지난 주 citations (fetch_history.py)

계산 — 측정 주 개수에 하드코딩 없이 모든 주를 자동으로 사용한다(5개·6개…로 늘어도 그대로 동작)
  한 제목(URL 기준)이 ‘직전 주 인용 목록’에 있고 ‘다음 주 인용 목록’에도 있으면 생존.
  · 1주 생존율(풀링): 모든 주 경계(측정 주 N개면 N−1개 창)를 합쳐 계산
  · 문법별(제목 정규식, 한 제목이 여러 문법에 걸칠 수 있음) · 제목 길이 구간별 · 직전 주 인용 답변 수별 · 출처 유형별
  · 여러 주 생존: 2주 뒤(w→w+2) · 3주 연속 · 4주 연속 · 5주 연속 (가능한 모든 창을 풀링) · 장수 제목 명예의 전당(최근 3개 측정 주 연속)
  · 사망 곡선(각 측정 주 코호트 추적) · 문법×올린 곳 교차표 · 수명 예측 모델(로지스틱 주효과)

출력: public/data/lifespan.json
실행: python3 scripts/lifespan.py
"""
import glob
import html
import json
import math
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


def half_life_days(p):
    """1주 생존율 p(%) → 반감기(일): 매주 같은 확률이면 제목의 절반이 사라지는 데 걸리는 날 = 7 × ln2 ÷ ln(1/p).
    예: 10.8% → 7×0.693/2.226 = 2.2일 · 30.8% → 4.1일 · 48.8% → 6.8일."""
    return round(7 * math.log(2) / math.log(100 / p), 1) if p and 0 < p < 100 else None


def grammar_hits(title):
    return sum(1 for _gid, _lab, rx in GRAMMAR_RX if rx.search(title))


# ── 수명 예측 모델(로지스틱 주효과) — 표준 라이브러리만으로 적합한다 ──
# 입력 특성: 제목 문법 7가지 + 숫자 + 길이 구간 4개(20~29자가 기준) + 올릴 곳(출처 유형 8개, 기업·기타가 기준)
MODEL_TYPES = ["portal", "social", "directory", "community", "shopping", "public", "media", "reference"]


def _solve(A, b):
    """가우스 소거법(부분 피벗)으로 A x = b 풀이."""
    n = len(b)
    M = [list(A[i]) + [b[i]] for i in range(n)]
    for col in range(n):
        piv = max(range(col, n), key=lambda r: abs(M[r][col]))
        if abs(M[piv][col]) < 1e-12:
            continue
        M[col], M[piv] = M[piv], M[col]
        pv = M[col][col]
        for j in range(col, n + 1):
            M[col][j] /= pv
        for r in range(n):
            if r != col and M[r][col]:
                f = M[r][col]
                for j in range(col, n + 1):
                    M[r][j] -= f * M[col][j]
    return [M[i][n] for i in range(n)]


def _logistic_fit(rows, d, l2=0.5, iters=40):
    """L2 규제 로지스틱 회귀 — 뉴턴(IRLS) 법. rows = [(x, y)], x[0] = 1(절편)."""
    w = [0.0] * d
    for _ in range(iters):
        g = [0.0] * d
        H = [[0.0] * d for _ in range(d)]
        for x, y in rows:
            z = 0.0
            for i in range(d):
                if x[i]:
                    z += w[i] * x[i]
            p = 1.0 / (1.0 + math.exp(-z)) if z > -700 else 0.0
            W = p * (1 - p)
            diff = p - y
            for i in range(d):
                xi = x[i]
                if not xi:
                    continue
                g[i] += xi * diff
                wi = W * xi
                Hi = H[i]
                for j in range(d):
                    xj = x[j]
                    if xj:
                        Hi[j] += wi * xj
        for i in range(1, d):
            g[i] += l2 * w[i]
            H[i][i] += l2
        step = _solve(H, g)
        w = [w[i] - step[i] for i in range(d)]
        if max(abs(s) for s in step) < 1e-7:
            break
    return w


def _auc(ys, ps):
    order = sorted(range(len(ps)), key=lambda i: ps[i])
    n1 = sum(ys)
    n0 = len(ys) - n1
    ranks = [0.0] * len(ps)
    i = 0
    while i < len(order):
        j = i
        while j + 1 < len(order) and ps[order[j + 1]] == ps[order[i]]:
            j += 1
        r = (i + j) / 2.0 + 1
        for k in range(i, j + 1):
            ranks[order[k]] = r
        i = j + 1
    s1 = sum(ranks[i] for i in range(len(ys)) if ys[i])
    return (s1 - n1 * (n1 + 1) / 2.0) / (n1 * n0) if n1 and n0 else 0.0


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
                             "domain": meta["domain"], "type": meta["type"], "key": key, "win": (a, b), "url": url})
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

    # ── 여러 주 생존 — 측정 주가 늘어도 자동으로 모든 창(측정 주 쌍·연속 구간)을 쓴다 ──
    def span_surv(step):
        """w주 인용 제목이 step주 뒤(w+step)에도 인용된 비율 — 가능한 모든 창을 풀링."""
        spans = []
        for i in range(len(weeks) - step):
            a, b = weeks[i], weeks[i + step]
            pn = pk = 0
            for key in keys:
                pa = by_key_week[key].get(a, {})
                cu = by_key_week[key].get(b, {})
                pn += len(pa)
                pk += sum(1 for url in pa if url in cu)
            spans.append({"from": a, "to": b, "prev": pn, "kept": pk, "survPct": pct(pk, pn)})
        n = sum(x["prev"] for x in spans)
        k = sum(x["kept"] for x in spans)
        return {"prev": n, "kept": k, "survPct": pct(k, n), "lifeDays": life_days(pct(k, n)), "spans": spans}

    def consec_surv(nweeks):
        """nweeks주 연속(w·w+1·…·w+nweeks-1) 모두 인용된 비율 — 가능한 모든 창을 풀링."""
        spans = []
        for i in range(len(weeks) - nweeks + 1):
            ws = weeks[i:i + nweeks]
            pn = pk = 0
            for key in keys:
                base = by_key_week[key].get(ws[0], {})
                pn += len(base)
                for url in base:
                    if all(url in by_key_week[key].get(w, {}) for w in ws[1:]):
                        pk += 1
            spans.append({"weeks": ws, "from": ws[0], "to": ws[-1], "prev": pn, "kept": pk, "survPct": pct(pk, pn)})
        n = sum(x["prev"] for x in spans)
        k = sum(x["kept"] for x in spans)
        return {"prev": n, "kept": k, "survPct": pct(k, n), "lifeDays": life_days(pct(k, n)), "spans": spans}

    twoWeek = span_surv(2)          # 2주 뒤에도 인용 (중간 주는 묻지 않음) — 창(3개 등)을 모두 풀링
    threeWeek = consec_surv(3)      # 3주 연속 인용 — 모든 창을 풀링
    fourWeek = consec_surv(4) if len(weeks) >= 4 else None
    fiveWeek = consec_surv(5) if len(weeks) >= 5 else None

    # ── 장수 제목 명예의 전당: 가장 최근 3개 측정 주(weeks[-3]·weeks[-2]·weeks[-1]) 내내 인용된 제목 ──
    hall_weeks = weeks[-3:] if len(weeks) >= 3 else weeks[:]
    surv_rows = []   # hall_weeks 세 주 내내 인용된 제목
    band_rows = []   # hall_weeks[0] 전체(비교 기준)
    if len(hall_weeks) == 3:
        hw0, hw1, hw2 = hall_weeks
        for key in keys:
            a = by_key_week[key].get(hw0, {})
            for url, meta in a.items():
                band_rows.append(meta)
                if url in by_key_week[key].get(hw1, {}) and url in by_key_week[key].get(hw2, {}):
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
        pt = []
        for i in range(len(weeks) - 2):
            a_w, c_w = weeks[i], weeks[i + 2]
            for key in keys:
                a_snap = by_key_week[key].get(a_w, {})
                c_snap = by_key_week[key].get(c_w, {})
                pt += [{"kept": url in c_snap} for url, m in a_snap.items() if rx.search(m["title"])]
        if pt:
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
            type_rows.append({"id": tid, "label": lab, **s, "lifeDays": life_days(s["survPct"]),
                              "halfDays": half_life_days(s["survPct"])})
    type_rows.sort(key=lambda r: -r["n"])
    # ── 채널별 제목 반감기 — 1주 생존율을 ‘절반이 사라지는 날’로 환산(기하분포 근사) ──
    half_life = {
        "pool": half_life_days(pct(k_pool, n_pool)),
        "latest": half_life_days(pct(k_lat, n_lat)),
        "types": [{"id": r["id"], "label": r["label"], "survPct": r["survPct"], "halfDays": r["halfDays"],
                   "n": r["n"], "kept": r["kept"]}
                  for r in sorted(type_rows, key=lambda x: ((x["halfDays"] is None), x["halfDays"] or 0, -x["n"]))],
        "formula": "반감기(일) = 7 × ln 2 ÷ ln(1 ÷ 1주 생존율) — 1주 생존율이 매주 같다고 볼 때 제목의 절반이 인용 목록에서 사라지는 데 걸리는 날(기하분포 근사).",
    }
    dom_stats = {}
    for x in pool:
        dd = dom_stats.setdefault(x["domain"], {"domain": x["domain"], "type": x["type"], "n": 0, "kept": 0})
        dd["n"] += 1
        dd["kept"] += 1 if x["kept"] else 0
    top_domains = sorted([d for d in dom_stats.values() if d["n"] >= 20], key=lambda d: -d["n"])[:10]
    for d in top_domains:
        d["survPct"] = pct(d["kept"], d["n"])

    # ── 사망 곡선: 한 주에 인용된 제목 코호트를 끝까지 추적한 생존율 곡선 + 조건부 생존율 ──
    def cohort_curve(start_week):
        base = []
        for key in keys:
            for url in by_key_week[key].get(start_week, {}):
                base.append((key, url))
        pts = []
        for j, w in enumerate(weeks[weeks.index(start_week):]):
            alive = sum(1 for key, url in base if url in by_key_week[key].get(w, {}))
            pts.append({"week": j, "weekStart": w, "kept": alive, "pct": pct(alive, len(base))})
        return {"from": start_week, "n": len(base), "points": pts}

    curves = [cohort_curve(w) for w in weeks[:-1]]
    cond = []
    for step in (1, 2, 3):
        n_from = k_from = 0
        for c in curves:
            pts = c["points"]
            if len(pts) > step:
                n_from += pts[step - 1]["kept"]
                k_from += pts[step]["kept"]
        if n_from:
            cond.append({"step": step, "n": n_from, "kept": k_from, "pct": pct(k_from, n_from)})
    death = {
        "cohort": sorted(curves, key=lambda c: -len(c["points"]))[0],
        "cohorts": curves,
        "conditional": cond,
        "note": "각 측정 주에 인용된 제목(URL)을 출발점으로 삼아 그 뒤 측정 주에 같은 URL이 남아 있는지 셌습니다. conditional[step-1]은 step주차에 남아 있던 제목이 그다음 주에도 남은 비율(가능한 코호트 풀링)입니다.",
    }

    # ── 문법 × 올린 곳(출처 유형) 교차표: 같은 문법도 올린 곳에서 수명이 갈리는지 ──
    ty_gram = []
    for tid, lab in TYPE_LABELS:
        items = [x for x in pool if x["type"] == tid]
        if len(items) < 40:
            continue
        for gid, glab, rx in GRAMMAR_RX:
            if gid == "num":
                continue
            s = surv_of([x for x in items if rx.search(x["title"])])
            if s["n"] >= 10:
                ty_gram.append({"type": tid, "typeLabel": lab, "grammar": gid, "label": glab,
                                "n": s["n"], "kept": s["kept"], "survPct": s["survPct"],
                                "lifeDays": life_days(s["survPct"])})

    # ── 수명 예측 모델: 1주 생존율 ~ 문법 7 + 숫자 + 길이 구간 + 올릴 곳(출처 유형) ──
    MODEL_NAMES = (["intercept"] + [gid for gid, _l, _rx in GRAMMAR_RX] + ["num", "len_lt20", "len_30_39", "len_40_59", "len_60p"] + MODEL_TYPES)

    def model_x(title, tid):
        x = [1.0]
        for _gid, _lab, rx in GRAMMAR_RX:
            x.append(1.0 if rx.search(title) else 0.0)
        x.append(1.0 if re.search(r"\d", title) else 0.0)
        L = len(title)
        x += [1.0 if L < 20 else 0.0, 1.0 if 30 <= L < 40 else 0.0,
              1.0 if 40 <= L < 60 else 0.0, 1.0 if L >= 60 else 0.0]
        for mt in MODEL_TYPES:
            x.append(1.0 if tid == mt else 0.0)
        return x

    def model_p(w, title, tid):
        x = model_x(title, tid)
        z = sum(a * b for a, b in zip(w, x))
        return 1.0 / (1.0 + math.exp(-z)) if z > -700 else 0.0

    def logloss(ys, ps):
        return -sum(y * math.log(max(p, 1e-12)) + (1 - y) * math.log(max(1 - p, 1e-12)) for y, p in zip(ys, ps)) / len(ys)

    w_full = _logistic_fit([(model_x(x["title"], x["type"]), x["kept"]) for x in pool], len(MODEL_NAMES), l2=0.5)
    ps_full = [model_p(w_full, x["title"], x["type"]) for x in pool]
    ys_full = [x["kept"] for x in pool]
    last_win = windows[-1]
    tr_rows = [x for x in pool if x["win"] != last_win]
    te_rows = [x for x in pool if x["win"] == last_win]
    w_hold = _logistic_fit([(model_x(x["title"], x["type"]), x["kept"]) for x in tr_rows], len(MODEL_NAMES), l2=0.5)
    ps_hold = [model_p(w_hold, x["title"], x["type"]) for x in te_rows]
    ys_hold = [x["kept"] for x in te_rows]
    order = sorted(range(len(ps_full)), key=lambda i: ps_full[i])
    calib = []
    for q in range(5):
        seg = order[q * len(order) // 5:(q + 1) * len(order) // 5]
        calib.append({"predPct": round(sum(ps_full[i] for i in seg) / len(seg) * 100, 1),
                      "obsPct": pct(sum(ys_full[i] for i in seg), len(seg)), "n": len(seg)})
    model = {
        "type": "logistic-main-effects",
        "names": MODEL_NAMES,
        "coef": {n: round(c, 4) for n, c in zip(MODEL_NAMES, w_full)},
        "l2": 0.5, "n": len(pool),
        "auc": round(_auc(ys_full, ps_full), 3),
        "logloss": round(logloss(ys_full, ps_full), 3),
        "brier": round(sum((p - y) ** 2 for y, p in zip(ys_full, ps_full)) / len(ys_full), 3),
        "calibration": calib,
        "holdout": {"window": "%s→%s" % last_win, "n": len(te_rows), "obsPct": pct(sum(ys_hold), len(ys_hold)),
                    "predPct": round(sum(ps_hold) / len(ps_hold) * 100, 1),
                    "auc": round(_auc(ys_hold, ps_hold), 3), "logloss": round(logloss(ys_hold, ps_hold), 3),
                    "coef": {n: round(c, 4) for n, c in zip(MODEL_NAMES, w_hold)}},
        "features": "문법 7가지 + 숫자 + 길이 구간(20~29자가 기준) + 올릴 곳(출처 유형 8개, 기업·기타가 기준). 1주 생존 확률 p = 1/(1+e^-z), 예상 수명 = 7/(1-p)일.",
        "note": "주효과만 넣은 로지스틱 회귀입니다. 교차항(문법×올린 곳)이 없어 ‘문법 효과’와 ‘올린 곳 효과’를 더해 계산합니다. 관측된 출처 유형별 차이는 올린 곳 효과와 제목 구성 차이가 섞인 값입니다.",
    }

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
        "from": hall_weeks[0] if len(hall_weeks) == 3 else None, "to": hall_weeks[-1] if hall_weeks else None,
        "weeks": hall_weeks,
        "grammar": surv_profile,
        "top": [{"title": r["title"], "domain": r["domain"], "responses": r["responses"], "cat": r["cat"]} for r in surv_rows[:12]],
    }

    by_cat = []
    for key in keys:
        items = [x for x in pool if x["key"] == key]
        s = surv_of(items)
        by_cat.append({"key": key, "name": (snaps.get(key) or {}).get("name") or key,
                       "n": s["n"], "kept": s["kept"], "survPct": s["survPct"]})

    # ── 뉴스급 발견: 표본 30개 이상 도메인에서 다음 주에 ‘한 개도’ 남지 않은 곳 (0건) + 대조 도메인 ──
    TYPE_KO = dict(TYPE_LABELS)
    DOMAIN_KO = {"cafe.naver.com": "네이버 카페", "blog.naver.com": "네이버 블로그", "youtube.com": "유튜브",
                 "instagram.com": "인스타그램", "news.jkn.co.kr": "재경일보", "map.naver.com": "네이버 지도",
                 "place.naver.com": "네이버 플레이스", "a-ha.io": "아하", "v.daum.net": "다음",
                 "product.shopping.naver.com": "네이버 쇼핑", "apps.apple.com": "앱스토어", "play.google.com": "구글 플레이"}

    def dom_row(name):
        s = dom_stats.get(name)
        if not s or not s["n"]:
            return None
        return {"domain": s["domain"], "label": DOMAIN_KO.get(s["domain"], s["domain"]), "type": s["type"],
                "typeLabel": TYPE_KO.get(s["type"], s["type"]), "n": s["n"], "kept": s["kept"],
                "survPct": pct(s["kept"], s["n"])}

    dom_big = [d for d in dom_stats.values() if d["n"] >= 30]
    zero_cands = [d for d in dom_big if d["kept"] == 0]
    zero_d = max(zero_cands, key=lambda d: d["n"]) if zero_cands else None
    top_d = max(dom_big, key=lambda d: (pct(d["kept"], d["n"]), d["n"])) if dom_big else None
    news = {
        "zero": dom_row(zero_d["domain"]) if zero_d else None,
        "top": dom_row(top_d["domain"]) if top_d else None,
        "blog": dom_row("blog.naver.com"),
        "youtube": dom_row("youtube.com"),
        "instagram": dom_row("instagram.com"),
        "media": dom_row("news.jkn.co.kr"),
        "windows": len(windows), "sample": n_pool,
    }
    if news["zero"]:
        cnt = {}
        for x in pool:
            if x["domain"] == news["zero"]["domain"]:
                cnt[x["key"]] = cnt.get(x["key"], 0) + 1
        if cnt:
            zk = max(cnt, key=lambda kk: cnt[kk])
            news["zero"]["cat"] = zk
            news["zero"]["catName"] = (snaps.get(zk) or {}).get("name") or zk

    # ── 이번 주 제목 생사 확인 — 부고(사라진 제목) · 장수(남은 제목) 실제 사례 (최신 측정 주 경계) ──
    def example_ok(t, domain=""):
        t = (t or "").strip()
        if len(t) < 8 or domain == "genrank.com":
            return False
        if " " not in t and re.search(r"\.[a-z]{2,}$", t, re.I):
            return False
        if re.fullmatch(r"[A-Za-z0-9.\-]+", t):
            return False
        return True

    def gram_ids(title):
        return [gid for gid, _g, rx in GRAMMAR_RX if rx.search(title)]

    def wrow(x):
        return {"title": x["title"], "domain": x["domain"], "type": x["type"],
                "typeLabel": TYPE_KO.get(x["type"], x["type"]), "responses": x["responses"],
                "predPct": round(model_p(w_hold, x["title"], x["type"]) * 100, 1),
                "cat": (snaps.get(x["key"]) or {}).get("name") or x["key"], "key": x["key"],
                "url": x.get("url", ""), "match": gram_ids(x["title"])}

    lw_rows = [x for x in pool if x["win"] == last_win]
    died_rows = [wrow(x) for x in lw_rows if not x["kept"] and example_ok(x["title"], x["domain"])]
    surv_ok = [wrow(x) for x in lw_rows if x["kept"] and example_ok(x["title"], x["domain"])]

    def uniq_pick(rows, key, picked, limit=3):
        for r in sorted(rows, key=key):
            if len(picked) >= limit:
                break
            if any(r["url"] == p["url"] or r["title"] == p["title"] for p in picked):
                continue
            picked.append(r)

    died_picks = []
    uniq_pick(died_rows, lambda r: (-r["responses"], -r["predPct"], r["title"]), died_picks)  # 가장 많이 인용된 사라진 제목
    uniq_pick(died_rows, lambda r: (-r["predPct"], -r["responses"], r["title"]), died_picks)  # 모델 예측이 가장 높았는데 사라진 제목
    uniq_pick(died_rows, lambda r: (-r["responses"], -r["predPct"], r["title"]), died_picks)
    surv_picks = []
    uniq_pick(surv_ok, lambda r: (-r["responses"], -r["predPct"], r["title"]), surv_picks)
    uniq_pick(surv_ok, lambda r: (-r["responses"], -r["predPct"], r["title"]), surv_picks)
    uniq_pick(surv_ok, lambda r: (-r["predPct"], -r["responses"], r["title"]), surv_picks)
    surp_pool = [r for r in surv_ok if r["responses"] >= 2] or surv_ok
    surprise = sorted(surp_pool, key=lambda r: (r["predPct"], -r["responses"], r["title"]))[0] if surp_pool else None

    weekly = {
        "window": {"from": last_win[0], "to": last_win[1]},
        "n": n_lat, "kept": k_lat, "survPct": pct(k_lat, n_lat), "diedN": n_lat - k_lat,
        "died": died_picks, "survived": surv_picks, "surprise": surprise,
        "model": "holdout",
        "note": "모델 예측(predPct)은 최신 주를 빼고 적합한 홀드아웃 모델(model.holdout.coef)로 계산한 값입니다.",
    }

    # ── 5주 내내 인용된 제목(모든 측정 주 생존) 중 실제 제목 예시 — 제목 생존 확인서의 ‘같은 문법 장수 사례’ ──
    longest_rows = []
    if len(weeks) >= 5:
        w0 = weeks[0]
        seen_t = set()
        for key in keys:
            for url, meta in by_key_week[key].get(w0, {}).items():
                if not all(url in by_key_week[key].get(w, {}) for w in weeks[1:]):
                    continue
                if not example_ok(meta["title"], meta["domain"]) or meta["title"] in seen_t:
                    continue
                seen_t.add(meta["title"])
                longest_rows.append({"title": meta["title"], "domain": meta["domain"], "type": meta["type"],
                                     "typeLabel": TYPE_KO.get(meta["type"], meta["type"]), "responses": meta["responses"],
                                     "cat": (snaps.get(key) or {}).get("name") or key, "key": key, "url": url,
                                     "match": gram_ids(meta["title"])})
        longest_rows.sort(key=lambda r: (-r["responses"], r["title"]))
        longest_rows = longest_rows[:24]
    five = fiveWeek or {}
    longest = {"weeks": weeks[:5] if len(weeks) >= 5 else weeks, "n": five.get("kept"), "of": five.get("prev"),
               "pct": five.get("survPct"), "titles": longest_rows}

    # ── 5주 내내 살아남은 제목 프로필: 첫 주 코호트 중 모든 측정 주에 남은 제목 vs 전체 코호트 ──
    five_profile = None
    if len(weeks) >= 5:
        prof_base = []
        prof_surv = []
        w0 = weeks[0]
        for key in keys:
            for url, meta in by_key_week[key].get(w0, {}).items():
                rec = {"title": meta["title"], "responses": meta["responses"], "type": meta["type"]}
                prof_base.append(rec)
                if all(url in by_key_week[key].get(w, {}) for w in weeks[1:]):
                    prof_surv.append(rec)
        sn, bn = len(prof_surv), len(prof_base)
        tprof = []
        for tid, lab in TYPE_LABELS:
            a = sum(1 for x in prof_surv if x["type"] == tid)
            b = sum(1 for x in prof_base if x["type"] == tid)
            tprof.append({"id": tid, "label": lab, "n": a, "pct": pct(a, sn), "baseN": b, "basePct": pct(b, bn)})
        gprof = []
        for gid, lab, rx in GRAMMAR_RX:
            a = sum(1 for x in prof_surv if rx.search(x["title"]))
            b = sum(1 for x in prof_base if rx.search(x["title"]))
            gprof.append({"id": gid, "label": lab, "n": a, "pct": pct(a, sn), "baseN": b, "basePct": pct(b, bn)})
        def _band(items, cond, total):
            c = sum(1 for x in items if cond(x))
            return {"n": c, "pct": pct(c, total)}
        five_profile = {
            "n": sn, "of": bn, "pct": pct(sn, bn),
            "from": weeks[0], "to": weeks[-1],
            "byType": tprof, "grammar": gprof,
            "resp2": {**_band(prof_surv, lambda x: x["responses"] >= 2, sn), "baseN": sum(1 for x in prof_base if x["responses"] >= 2), "basePct": pct(sum(1 for x in prof_base if x["responses"] >= 2), bn)},
            "resp3": {**_band(prof_surv, lambda x: x["responses"] >= 3, sn), "baseN": sum(1 for x in prof_base if x["responses"] >= 3), "basePct": pct(sum(1 for x in prof_base if x["responses"] >= 3), bn)},
            "len60": {**_band(prof_surv, lambda x: len(x["title"]) >= 60, sn), "baseN": sum(1 for x in prof_base if len(x["title"]) >= 60), "basePct": pct(sum(1 for x in prof_base if len(x["title"]) >= 60), bn)},
            "avgLen": round(sum(len(x["title"]) for x in prof_surv) / sn, 1) if sn else None,
            "baseAvgLen": round(sum(len(x["title"]) for x in prof_base) / bn, 1) if bn else None,
            "avgResp": round(sum(x["responses"] for x in prof_surv) / sn, 2) if sn else None,
            "baseAvgResp": round(sum(x["responses"] for x in prof_base) / bn, 2) if bn else None,
            "note": "측정 주 " + weeks[0] + "에 인용된 코호트 " + str(bn) + "개 중 " + " · ".join(weeks) + " 모든 측정 주에 남은 제목 " + str(sn) + "개의 구성 vs 전체 코호트.",
        }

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
        "twoWeek": twoWeek,
        "threeWeek": threeWeek,
        "fourWeek": fourWeek,
        "fiveWeek": fiveWeek,
        "hall": hall,
        "grammar": grammar_rows,
        "length": length_rows,
        "responses": resp_rows,
        "grammarCount": grammar_count_rows,
        "byType": type_rows,
        "halfLife": half_life,
        "fiveWeekProfile": five_profile,
        "topDomains": top_domains,
        "typeGrammar": ty_gram,
        "deathCurve": death,
        "news": news,
        "weekly": weekly,
        "longest": longest,
        "model": model,
        "lifeDaysFormula": "예상 수명(일) = 7 / (1 - 1주 생존율). 측정이 1주 단위라 매주 생존율이 같다고 볼 때의 기댓값(기하분포)이며, 관측된 1주 생존율을 일 단위로 환산한 근사치입니다.",
        "byCat": by_cat,
        "method": "같은 URL이 직전 주 인용 목록에 있고 다음 주 인용 목록에도 있으면 생존. 대표 6개 카테고리 · citations domains[].urls[] title 있는 항목(상위 50개 도메인 기준).",
    }
    with open(OUT, "w", encoding="utf-8") as f:
        json.dump(out, f, ensure_ascii=False, separators=(",", ":"))
    print("wrote", os.path.relpath(OUT, ROOT), os.path.getsize(OUT), "bytes")
    print("weeks", weeks, "windows", windows)
    print("pool", out["pool"], "latest", out["latest"])
    print("twoWeek(2주 뒤)", twoWeek["kept"], "/", twoWeek["prev"], f'{twoWeek["survPct"]}%',
          "threeWeek(3주 연속 pooled)", threeWeek["kept"], "/", threeWeek["prev"], f'{threeWeek["survPct"]}%',
          "fourWeek", (fourWeek["kept"], fourWeek["prev"], fourWeek["survPct"]) if fourWeek else None,
          "fiveWeek", (fiveWeek["kept"], fiveWeek["prev"], fiveWeek["survPct"]) if fiveWeek else None)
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
    for c in curves:
        print("  curve", c["from"], [(pt["week"], pt["kept"], pt["pct"]) for pt in c["points"]])
    print("  conditional", [(c["step"], c["kept"], c["n"], c["pct"]) for c in cond])
    for r in ty_gram:
        print("  typegram", r["typeLabel"], r["label"], r["kept"], "/", r["n"], r["survPct"])
    print("  model auc", model["auc"], "logloss", model["logloss"], "holdout", model["holdout"]["auc"],
          "pred", model["holdout"]["predPct"], "obs", model["holdout"]["obsPct"], "coef", model["coef"])
    print("  lifeDays pool", life_days(pct(k_pool, n_pool)))
    print("  news zero", news["zero"], "top", news["top"])
    print("  weekly", weekly["window"], weekly["n"], weekly["kept"], f'{weekly["survPct"]}%', "died", weekly["diedN"])
    for r in died_picks:
        print("   died", r["responses"], r["predPct"], r["domain"], "|", r["title"][:70])
    for r in surv_picks:
        print("   surv", r["responses"], r["predPct"], r["domain"], "|", r["title"][:70])
    if surprise:
        print("   surprise", surprise["responses"], surprise["predPct"], surprise["domain"], "|", surprise["title"][:70])
    print("  longest", longest["n"], "/", longest["of"], f'{longest["pct"]}%', "examples", len(longest["titles"]))
    print("  halfLife pool", half_life["pool"], "| types", [(t["label"], t["survPct"], t["halfDays"]) for t in half_life["types"]])
    if five_profile:
        print("  fiveProfile", five_profile["n"], "/", five_profile["of"], f'{five_profile["pct"]}%',
              "| type0", [(t["label"], t["n"], t["baseN"]) for t in five_profile["byType"] if t["n"] == 0],
              "| resp2", five_profile["resp2"], "| len60", five_profile["len60"],
              "| grammar", [(g["label"], g["pct"], g["basePct"]) for g in five_profile["grammar"]])
    print("  hall: 3주 연속", hall["n"], "/", hall["of"], f'{hall["pct"]}%', "· 문법",
          [(g["label"], g["pct"], g["basePct"]) for g in surv_profile])
    for r in by_cat:
        print("  cat", r["name"], r["n"], r["kept"], r["survPct"])


if __name__ == "__main__":
    main()
