#!/usr/bin/env python3
"""scripts/index.template.html 의 슬롯(<!--slot:...-->)에 기본 상태의 렌더 결과를 미리 채워
public/index.html 을 만든다.

- JavaScript를 실행하지 않는 크롤러·링크 미리보기에서도 첫 화면(이번 주 글쓰기 플랜·내 채널 카드·
  수치·다음 글 설계)이 그대로 보이게 하는 정적 프리렌더이다. 브라우저에서는 app.js가 같은 내용으로
  다시 그린다.
- Playwright(Chromium)로 public/ 을 열고 /api/** 요청은 응답 없이 붙잡아 둔 채(부트 스냅샷 상태)
  각 슬롯의 DOM을 추출한다.
- 사용: python3 scripts/prerender.py   (UI·스냅샷을 바꾼 뒤 다시 실행)
"""
import functools
import http.server
import os
import socketserver
import sys
import threading

from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PUBLIC = os.path.join(ROOT, "public")
TEMPLATE = os.path.join(ROOT, "scripts", "index.template.html")
OUT = os.path.join(PUBLIC, "index.html")

SLOTS = ["weekline", "loopline", "repChips", "savedChips", "channelChips", "result"]


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def main():
    if not os.path.exists(TEMPLATE):
        sys.exit("템플릿이 없습니다: %s" % TEMPLATE)
    handler = functools.partial(QuietHandler, directory=PUBLIC)
    socketserver.TCPServer.allow_reuse_address = True
    httpd = socketserver.TCPServer(("127.0.0.1", 0), handler)
    port = httpd.server_address[1]
    threading.Thread(target=httpd.serve_forever, daemon=True).start()

    url = "http://127.0.0.1:%d/" % port
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch()
            ctx = browser.new_context(viewport={"width": 375, "height": 812}, device_scale_factor=2, is_mobile=True, has_touch=True, locale="ko-KR")
            page = ctx.new_page()
            errs = []
            page.on("pageerror", lambda e: errs.append(str(e)[:200]))
            page.route("**/api/**", lambda route: None)  # 응답 없이 붙잡아 둔다 → 부트 스냅샷 상태 그대로 렌더
            page.goto(url, wait_until="commit", timeout=30000)
            page.wait_for_selector(".plan-card", timeout=8000)
            page.wait_for_selector(".hero", timeout=8000)
            page.wait_for_timeout(400)
            slots = page.evaluate(
                """(ids) => { const o = {}; ids.forEach(id => { const el = document.getElementById(id); o[id] = el ? el.innerHTML : ''; }); return o; }""",
                SLOTS,
            )
            errs2 = list(errs)
            ctx.close()
            browser.close()
    finally:
        httpd.shutdown()

    if errs2:
        sys.exit("페이지 오류: %s" % errs2)

    with open(TEMPLATE, encoding="utf-8") as f:
        html = f.read()
    for name in SLOTS:
        marker = "<!--slot:%s-->" % name
        if marker not in html:
            sys.exit("템플릿에 슬롯이 없습니다: %s" % marker)
        html = html.replace(marker, slots.get(name, ""))

    with open(OUT, "w", encoding="utf-8") as f:
        f.write(html)
    print("wrote", os.path.relpath(OUT, ROOT), os.path.getsize(OUT), "bytes")


if __name__ == "__main__":
    main()
