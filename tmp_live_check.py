#!/usr/bin/env python3
"""배포본(https://ai-reads.pages.dev) 라이브 검증 — 375×812 모바일 + 1280×720 데스크톱."""
import json, os, sys, time
from playwright.sync_api import sync_playwright

BASE = "https://ai-reads.pages.dev"
OUT = "/workspace/tmp/gr3/live"
os.makedirs(OUT, exist_ok=True)
res = {}

with sync_playwright() as p:
    b = p.chromium.launch()

    # ── 1) 모바일 375×812 · 첫 진입(API 붙잡고 첫 페인트 측정)
    ctx = b.new_context(viewport={"width": 375, "height": 812}, device_scale_factor=2, is_mobile=True, has_touch=True, locale="ko-KR")
    pg = ctx.new_page()
    errs, cons = [], []
    pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
    pg.on("console", lambda m: cons.append(m.text[:200]) if m.type == "error" else None)
    held = []
    pg.route("**/api/**", lambda r: held.append(r))
    t0 = time.time()
    pg.goto(BASE + "/", wait_until="commit", timeout=45000)
    pg.wait_for_selector(".hero", timeout=10000)
    res["first_paint_hero_ms"] = int((time.time() - t0) * 1000)
    res["held_api"] = len(held)
    res["skeleton"] = pg.locator(".skeleton").count()
    res["stats"] = pg.inner_text(".stats").replace("\n", " | ")
    res["ideas"] = pg.eval_on_selector_all(".idea-title", "els=>els.map(e=>e.textContent)")
    res["titles_n"] = pg.locator(".titem").count()
    res["scrollW"] = pg.evaluate("document.documentElement.scrollWidth")
    pg.screenshot(path=f"{OUT}/m_first.png")
    # 붙잡은 요청 풀어주고 최신화
    for r in held:
        try: r.continue_()
        except Exception: pass
    pg.unroute("**/api/**")
    pg.wait_for_timeout(2500)

    # ── 2) 조작: 주제어·다시짓기·복사·저장·ics·필터·질문·검색·카테고리
    ctx.grant_permissions(["clipboard-read", "clipboard-write"])
    pg.fill("#kw", "소개팅 앱")
    res["ideas_kw"] = pg.eval_on_selector_all(".idea-title", "els=>els.map(e=>e.textContent)")
    pg.click("[data-act='reroll']")
    res["ideas_reroll"] = pg.eval_on_selector_all(".idea-title", "els=>els.map(e=>e.textContent)")
    pg.click(".idea [data-act='copy']")
    pg.wait_for_timeout(300)
    res["toast_after_copy"] = pg.inner_text("#toast")
    try:
        res["clipboard"] = pg.evaluate("navigator.clipboard.readText()")
    except Exception as e:
        res["clipboard"] = "ERR " + str(e)[:80]
    pg.click(".idea [data-act='save']")
    pg.wait_for_timeout(200)
    res["saved_n"] = pg.locator(".saved li").count()
    with pg.expect_download(timeout=8000) as dl:
        pg.click(".idea [data-act='ics']")
    d = dl.value
    res["ics_name"] = d.suggested_filename
    ics_path = os.path.join(OUT, "dl.ics"); d.save_as(ics_path)
    res["ics_text"] = open(ics_path, encoding="utf-8").read().replace("\r\n", " | ")[:400]
    res["toast_after_ics"] = pg.inner_text("#toast")
    pg.click("[data-filter='rec']"); pg.wait_for_timeout(200)
    res["titles_rec"] = pg.locator(".titem").count()
    pg.click("[data-filter='all']"); pg.wait_for_timeout(150)
    pg.click("[data-q='social-dating-best-general-2']"); pg.wait_for_timeout(250)
    res["q_title"] = pg.inner_text(".q-title")
    res["q_note"] = pg.inner_text(".q-note") if pg.locator(".q-note").count() else ""
    pg.screenshot(path=f"{OUT}/m_after.png", full_page=False)
    pg.screenshot(path=f"{OUT}/m_full.png", full_page=True)

    pg.click("#repChips [data-cat='places-cafes']")
    pg.wait_for_selector(".hero[data-cat='places-cafes']", timeout=20000)
    pg.wait_for_timeout(600)
    res["cat_cafe"] = pg.inner_text(".cat-name")
    res["stats_cafe"] = pg.inner_text(".stats").replace("\n", " | ")
    res["titles_cafe"] = pg.locator(".titem").count()
    # 검색: 측정 전/질문 0 카테고리 찾기
    pg.fill("#catSearch", "웰빙")
    pg.wait_for_timeout(300)
    res["search_well"] = pg.eval_on_selector_all("#searchResults [data-cat]", "els=>els.map(e=>e.getAttribute('data-cat')+':'+e.textContent)")
    pg.fill("#catSearch", "은행")
    pg.wait_for_timeout(300)
    res["search_bank"] = pg.eval_on_selector_all("#searchResults [data-cat]", "els=>els.map(e=>e.getAttribute('data-cat'))")
    pg.click("#searchResults [data-cat]")
    pg.wait_for_timeout(4000)
    res["cat_after_search"] = pg.inner_text(".hero .cat-name") if pg.locator(".hero .cat-name").count() else pg.inner_text(".empty .cat-name") if pg.locator(".empty .cat-name").count() else "(none)"
    res["after_search_text"] = pg.inner_text("#result")[:200].replace("\n", " / ")
    res["url_after_search"] = pg.url
    res["errors_mobile"] = errs
    res["console_errors_mobile"] = cons
    ctx.close()

    # ── 3) API 차단 시 스냅샷 폴백 안내
    ctx = b.new_context(viewport={"width": 375, "height": 812}, device_scale_factor=2, is_mobile=True, locale="ko-KR")
    pg = ctx.new_page()
    pg.route("**/api/**", lambda r: r.abort())
    pg.goto(BASE + "/", wait_until="commit", timeout=45000)
    pg.wait_for_selector(".hero", timeout=8000)
    pg.wait_for_timeout(1500)
    res["fail_note"] = pg.inner_text("#netnote")
    res["fail_has_hero"] = pg.locator(".hero").count()
    pg.screenshot(path=f"{OUT}/m_apifail.png")
    ctx.close()

    # ── 4) 느린 응답(3초 지연) 안내
    ctx = b.new_context(viewport={"width": 375, "height": 812}, device_scale_factor=2, is_mobile=True, locale="ko-KR")
    pg = ctx.new_page()
    def slow(route):
        time.sleep(3.2); route.continue_()
    pg.route("**/api/**", slow)
    pg.goto(BASE + "/", wait_until="commit", timeout=45000)
    pg.wait_for_selector(".hero", timeout=8000)
    pg.wait_for_timeout(1700)
    res["slow_note"] = pg.inner_text("#netnote")
    pg.screenshot(path=f"{OUT}/m_slow.png")
    ctx.close()

    # ── 5) 빈 결과 카테고리(질문 0개) — 라이브 API로
    ctx = b.new_context(viewport={"width": 375, "height": 812}, device_scale_factor=2, is_mobile=True, locale="ko-KR")
    pg = ctx.new_page()
    pg.goto(BASE + "/?cat=activities-wellness", wait_until="commit", timeout=45000)
    pg.wait_for_timeout(6000)
    res["empty_text"] = pg.inner_text("#result")[:300].replace("\n", " / ")
    pg.screenshot(path=f"{OUT}/m_empty.png")
    ctx.close()

    # ── 6) /c/{key}/ 경로 직접 열기
    ctx = b.new_context(viewport={"width": 375, "height": 812}, device_scale_factor=2, is_mobile=True, locale="ko-KR")
    pg = ctx.new_page()
    e3 = []
    pg.on("pageerror", lambda e: e3.append(str(e)[:200]))
    pg.goto(BASE + "/c/places-cafes/", wait_until="commit", timeout=45000)
    pg.wait_for_selector(".hero[data-cat='places-cafes']", timeout=8000)
    res["route_first_paint_ms"] = 0
    pg.wait_for_timeout(2500)
    res["route_cat"] = pg.inner_text(".cat-name")
    res["route_stats"] = pg.inner_text(".stats").replace("\n", " | ")
    res["route_errors"] = e3
    pg.screenshot(path=f"{OUT}/m_route_cafe.png")
    ctx.close()

    # ── 7) 질문 정적 페이지 /q/
    ctx = b.new_context(viewport={"width": 375, "height": 812}, device_scale_factor=2, is_mobile=True, locale="ko-KR")
    pg = ctx.new_page()
    pg.goto(BASE + "/q/dating-apps-ko/", wait_until="load", timeout=45000)
    res["qpage_title"] = pg.title()
    res["qpage_items"] = pg.locator(".titem").count()
    res["qpage_scrollW"] = pg.evaluate("document.documentElement.scrollWidth")
    pg.screenshot(path=f"{OUT}/m_qpage.png")
    ctx.close()

    # ── 8) 데스크톱 1280×720 라이브
    ctx = b.new_context(viewport={"width": 1280, "height": 720}, device_scale_factor=1, locale="ko-KR")
    pg = ctx.new_page()
    e4 = []
    pg.on("pageerror", lambda e: e4.append(str(e)[:200]))
    pg.goto(BASE + "/", wait_until="commit", timeout=45000)
    pg.wait_for_selector(".hero", timeout=8000)
    pg.wait_for_timeout(1200)
    pg.screenshot(path=f"{OUT}/d_720.png")
    pg.screenshot(path=f"{OUT}/d_full.png", full_page=True)
    res["desk_scrollW"] = pg.evaluate("document.documentElement.scrollWidth")
    res["desk_errors"] = e4
    ctx.close()
    b.close()

json.dump(res, open(os.path.join(OUT, "res.json"), "w"), ensure_ascii=False, indent=1)
print(json.dumps(res, ensure_ascii=False, indent=1)[:6000])
