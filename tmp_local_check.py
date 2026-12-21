#!/usr/bin/env python3
"""로컬 정적 서버로 새 앱(「AI가 인용한 제목」) 렌더·조작·오류를 확인한다."""
import json, os, subprocess, sys, time
from playwright.sync_api import sync_playwright

ROOT = "/workspace/work/genrank-app/public"
PORT = 8793
URL = f"http://127.0.0.1:{PORT}/"
OUT = "/workspace/tmp/gr3"
os.makedirs(OUT, exist_ok=True)

srv = subprocess.Popen([sys.executable, "-m", "http.server", str(PORT), "-d", ROOT],
                       stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(0.8)
res = {}
try:
    with sync_playwright() as p:
        b = p.chromium.launch()
        # ── 모바일 375×812
        ctx = b.new_context(viewport={"width": 375, "height": 812}, device_scale_factor=2, is_mobile=True, has_touch=True, locale="ko-KR")
        pg = ctx.new_page()
        errs = []
        pg.on("pageerror", lambda e: errs.append("pageerror: " + str(e)[:300]))
        pg.on("console", lambda m: errs.append("console.error: " + m.text[:300]) if m.type == "error" else None)
        pending = []
        pg.route("**/api/**", lambda route: pending.append(route))
        t0 = time.time()
        pg.goto(URL, wait_until="commit", timeout=30000)
        pg.wait_for_selector(".hero", timeout=5000)
        res["hero_ms_api_pending"] = int((time.time() - t0) * 1000)
        res["pending_api"] = len(pending)
        res["cat"] = pg.inner_text(".cat-name")
        res["stats"] = pg.inner_text(".stats").replace("\n", " | ")
        res["ideas"] = pg.eval_on_selector_all(".idea-title", "els=>els.map(e=>e.textContent)")
        res["gram_rows"] = pg.locator(".gram-list li").count()
        res["titles"] = pg.locator(".titem").count()
        res["qcount"] = pg.locator(".qlist li").count()
        res["scrollW"] = pg.evaluate("document.documentElement.scrollWidth")
        pg.screenshot(path=f"{OUT}/m_top.png")
        pg.screenshot(path=f"{OUT}/m_full.png", full_page=True)
        # API 붙잡은 상태에서 조작: 주제어 변경 → 제목 3안 바뀜
        pg.fill("#kw", "소개팅 앱")
        res["ideas_after_kw"] = pg.eval_on_selector_all(".idea-title", "els=>els.map(e=>e.textContent)")
        pg.click("[data-act='reroll']")
        res["ideas_after_reroll"] = pg.eval_on_selector_all(".idea-title", "els=>els.map(e=>e.textContent)")
        # 복사
        ctx.grant_permissions(["clipboard-read", "clipboard-write"])
        pg.click(".idea [data-act='copy']")
        pg.wait_for_timeout(300)
        res["toast"] = pg.inner_text("#toast")
        # 저장
        pg.click(".idea [data-act='save']")
        pg.wait_for_timeout(200)
        res["saved_items"] = pg.locator(".saved li").count()
        # 필터
        pg.click("[data-filter='rec']")
        pg.wait_for_timeout(200)
        res["titles_rec"] = pg.locator(".titem").count()
        pg.click("[data-filter='all']")
        # 질문 칩
        pg.click("[data-q='social-dating-best-general-2']")
        pg.wait_for_timeout(200)
        res["q_title"] = pg.inner_text(".q-title")
        res["q_note"] = pg.inner_text(".q-note") if pg.locator(".q-note").count() else ""
        pg.screenshot(path=f"{OUT}/m_q2.png", full_page=False)
        # 카테고리 전환(대표: 카페)
        pg.click("#repChips [data-cat='places-cafes']")
        pg.wait_for_selector(".hero[data-cat='places-cafes']", timeout=8000)
        pg.wait_for_timeout(300)
        res["cat_cafe"] = pg.inner_text(".cat-name")
        res["stats_cafe"] = pg.inner_text(".stats").replace("\n", " | ")
        res["titles_cafe"] = pg.locator(".titem").count()
        # 검색: 카페 → 이동(이미 카페), 다른 카테고리 검색
        pg.fill("#catSearch", "은행")
        pg.wait_for_timeout(200)
        res["search_hits"] = pg.locator("#searchResults [data-cat]").count()
        res["errors_mobile"] = errs
        ctx.close()

        # ── 데스크톱 1280×720
        ctx2 = b.new_context(viewport={"width": 1280, "height": 720}, device_scale_factor=1, locale="ko-KR")
        pg2 = ctx2.new_page()
        e2 = []
        pg2.on("pageerror", lambda e: e2.append(str(e)[:200]))
        pg2.route("**/api/**", lambda route: None)
        pg2.goto(URL, wait_until="commit", timeout=30000)
        pg2.wait_for_selector(".hero", timeout=5000)
        pg2.wait_for_timeout(400)
        pg2.screenshot(path=f"{OUT}/d_720.png")
        pg2.screenshot(path=f"{OUT}/d_full.png", full_page=True)
        res["desk_scrollW"] = pg2.evaluate("document.documentElement.scrollWidth")
        res["desk_h"] = pg2.evaluate("document.documentElement.scrollHeight")
        res["errors_desktop"] = e2
        ctx2.close()
        b.close()
finally:
    srv.terminate()

print(json.dumps(res, ensure_ascii=False, indent=1))
