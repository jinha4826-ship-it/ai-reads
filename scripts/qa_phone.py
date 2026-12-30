#!/usr/bin/env python3
"""휴대폰 화면 QA — 실제 배포본(또는 public/)을 Playwright Chromium으로 열어 폭별로 잰다.

재는 것 (9개 폭: 320·360·375·390·414·768·1024·1280·1440)
  · 가로 넘침: document.documentElement.scrollWidth == innerWidth (0px)
  · 주요 조작 칸 터치 높이: 주제어칸·‘다른 3안’·올릴 곳 칩·유통기한 도장 링크·제목 복사/발행/저장/1면 카드 (px)
  · 글자 대비(WCAG): 본문 잉크·회색 안내문·주홍 도장·검은 칩 위 종이색 글자·주홍 배지 위 종이색 글자
  · 자체 호스팅 명조(AIC Serif KR) 로딩 여부 · 콘솔 오류 0
  · 페이지: / (첫 화면) · /life/?t= · /c/software-social-dating/ · /q/dating-apps-ko/

사용: python3 scripts/qa_phone.py                 # public/ 정적 서버로 잰다(/api/**는 응답 없이 붙잡음 → 이번 주 스냅샷)
      python3 scripts/qa_phone.py --live          # https://ai-reads.pages.dev 배포본으로 잰다
      python3 scripts/qa_phone.py --json out.json
"""
import argparse
import functools
import http.server
import json
import socketserver
import threading
import urllib.parse

from playwright.sync_api import sync_playwright

ROOT_PUBLIC = __file__.rsplit("/scripts/", 1)[0] + "/public"
WIDTHS = [320, 360, 375, 390, 414, 768, 1024, 1280, 1440]
PAGES = ["/", "/life/?t=" + urllib.parse.quote("데이팅 앱 추천 TOP 5") + "&ch=portal",
         "/c/software-social-dating/", "/q/dating-apps-ko/"]

# 주요 조작 칸 — 터치 높이(px)
CONTROL_SEL = ["#kw", ".kw-row .btn-line", ".ch-chip", ".sug-chip", ".idea-acts button", "a.stamp", ".btn-solid", ".rbtn"]

MEASURE_JS = r"""
(sel) => {
  function lum(rgb) {
    const m = rgb.match(/\d+(\.\d+)?/g).map(Number).slice(0, 3).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
    return 0.2126 * m[0] + 0.7152 * m[1] + 0.0722 * m[2];
  }
  function ratio(a, b) { const la = lum(a), lb = lum(b); const hi = Math.max(la, lb), lo = Math.min(la, lb); return Math.round((hi + 0.05) / (lo + 0.05) * 100) / 100; }
  function bgOf(e) { let n = e; while (n && n.nodeType === 1) { const c = getComputedStyle(n).backgroundColor; const m = c.match(/rgba?\(([^)]+)\)/); if (m) { const parts = m[1].split(',').map(Number); const a = parts.length < 4 ? 1 : parts[3]; if (a >= 0.95) return c; } n = n.parentElement; } return 'rgb(255,255,255)'; }
  const ctrl = [];
  sel.forEach(s => document.querySelectorAll(s).forEach(e => {
    const r = e.getBoundingClientRect(); if (!r.width || !r.height) return;
    const st = getComputedStyle(e); if (st.display === 'none' || st.visibility === 'hidden') return;
    ctrl.push({ sel: s, h: Math.round(r.height * 10) / 10, w: Math.round(r.width * 10) / 10 });
  }));
  const minH = ctrl.length ? Math.min(...ctrl.map(c => c.h)) : null;
  const under40 = ctrl.filter(c => c.h < 39.5);
  const cs = (s) => { const e = document.querySelector(s); if (!e) return null; const c = getComputedStyle(e); return { color: c.color, bg: bgOf(e), size: c.fontSize }; };
  const samples = ['.tagline', '.weekline', '.ch-note', '.stamp-d', '.stamp-k', '.stamp-sub', '.ch-chip.on', '.bn-tag', '.death-t', '.idea-ex summary'];
  const contrast = {};
  samples.forEach(s => { const x = cs(s); if (x) contrast[s] = { ratio: ratio(x.color, x.bg), size: x.size }; });
  return {
    scrollW: document.documentElement.scrollWidth, innerW: innerWidth, innerH: innerHeight,
    controls: ctrl.length, minControlH: minH, under40: under40.slice(0, 5),
    contrast, fontSerif: document.fonts.check('700 20px "AIC Serif KR"'),
    h1: (document.querySelector('h1') || {}).innerText || '',
  };
}
"""


def serve(public_dir):
    class Quiet(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a):
            pass
    handler = functools.partial(Quiet, directory=public_dir)
    socketserver.TCPServer.allow_reuse_address = True
    httpd = socketserver.TCPServer(("127.0.0.1", 0), handler)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd, "http://127.0.0.1:%d" % httpd.server_address[1]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--live", action="store_true", help="https://ai-reads.pages.dev 배포본으로 잰다")
    ap.add_argument("--json", default="")
    args = ap.parse_args()
    httpd = None
    if args.live:
        base = "https://ai-reads.pages.dev"
    else:
        httpd, base = serve(ROOT_PUBLIC)

    out = {"base": base, "widths": WIDTHS, "pages": {}}
    try:
        with sync_playwright() as p:
            b = p.chromium.launch()
            for path in PAGES:
                rows = []
                for w in WIDTHS:
                    mobile = w <= 480
                    ctx = b.new_context(viewport={"width": w, "height": 812 if mobile else 720}, device_scale_factor=1,
                                        is_mobile=mobile, has_touch=mobile, locale="ko-KR")
                    pg = ctx.new_page()
                    errs = []
                    pg.on("pageerror", lambda e: errs.append("pageerror: " + str(e)[:160]))
                    pg.on("console", lambda m: errs.append("console: " + m.text[:160]) if m.type == "error" else None)
                    if not args.live:
                        pg.route("**/api/**", lambda r: None)  # 정적 스냅샷 상태로 잰다
                    pg.goto(base + path, wait_until="load", timeout=45000)
                    pg.wait_for_selector("h1", timeout=15000)
                    pg.wait_for_timeout(600)
                    m = pg.evaluate(MEASURE_JS, CONTROL_SEL)
                    m["width"] = w
                    m["errors"] = errs[:3]
                    rows.append(m)
                    ctx.close()
                out["pages"][path] = rows
            b.close()
    finally:
        if httpd:
            httpd.shutdown()

    # 요약 출력
    for path, rows in out["pages"].items():
        print("==", path)
        for r in rows:
            cmin = min([v["ratio"] for v in r["contrast"].values()] or [0])
            print("  %4dpx  scrollW=%-4s innerW=%-4s  minControlH=%-5s under40=%-2d  minContrast=%-5s  font=%-5s errors=%d"
                  % (r["width"], r["scrollW"], r["innerW"], r["minControlH"], len(r["under40"]), cmin, r["fontSerif"], len(r["errors"])))
    over = [(p, r["width"], r["scrollW"]) for p, rows in out["pages"].items() for r in rows if r["scrollW"] > r["innerW"]]
    lowc = [(p, r["width"], k, v["ratio"]) for p, rows in out["pages"].items() for r in rows for k, v in r["contrast"].items() if v["ratio"] < 4.5]
    print("OVERFLOW:", over or "0")
    print("CONTRAST<4.5:", lowc[:10] or "0")
    errs = [(p, r["width"], r["errors"]) for p, rows in out["pages"].items() for r in rows if r["errors"]]
    print("CONSOLE ERRORS:", errs[:5] or "0")
    if args.json:
        with open(args.json, "w", encoding="utf-8") as f:
            json.dump(out, f, ensure_ascii=False, indent=1)
        print("wrote", args.json)


if __name__ == "__main__":
    main()
