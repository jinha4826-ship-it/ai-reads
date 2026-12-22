#!/usr/bin/env python3
"""라이브 추가 검증: 느린 응답 안내 · 비대표 카테고리 조회 · 오래된 측정 주 안내."""
import json, os, time
from playwright.sync_api import sync_playwright

BASE = "https://ai-reads.pages.dev"
OUT = "/workspace/tmp/gr3/live"
res = {}

with sync_playwright() as p:
    b = p.chromium.launch()

    # 1) API를 붙잡아 둔 채(응답 없음): 1.2초 뒤 '불러오는 중', 6초 뒤 '응답이 느립니다' 안내
    ctx = b.new_context(viewport={"width": 375, "height": 812}, device_scale_factor=2, is_mobile=True, locale="ko-KR")
    pg = ctx.new_page()
    held = []
    pg.route("**/api/**", lambda r: held.append(r))
    pg.goto(BASE + "/", wait_until="commit", timeout=45000)
    pg.wait_for_selector(".hero", timeout=8000)
    res["held_count"] = len(held)
    pg.wait_for_timeout(900)
    res["note_0.9s"] = pg.inner_text("#netnote")
    pg.wait_for_timeout(900)
    res["note_1.8s"] = pg.inner_text("#netnote")
    pg.wait_for_timeout(5200)
    res["note_7s"] = pg.inner_text("#netnote")
    pg.screenshot(path=f"{OUT}/m_slow.png")
    ctx.close()

    # 2) 비대표 카테고리 검색→이동 (services-financial-banks) — 완료까지 대기
    ctx = b.new_context(viewport={"width": 375, "height": 812}, device_scale_factor=2, is_mobile=True, locale="ko-KR")
    pg = ctx.new_page()
    errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
    pg.goto(BASE + "/", wait_until="commit", timeout=45000)
    pg.wait_for_selector(".hero", timeout=8000)
    pg.wait_for_timeout(1500)
    pg.fill("#catSearch", "은행")
    pg.wait_for_timeout(300)
    pg.click("#searchResults [data-cat]")
    t0 = time.time()
    ok = False
    for _ in range(60):
        pg.wait_for_timeout(500)
        if pg.locator(".hero .cat-name").count() or pg.locator(".empty").count():
            ok = True; break
    res["bank_ms"] = int((time.time() - t0) * 1000)
    res["bank_ok"] = ok
    res["bank_text"] = pg.inner_text("#result")[:260].replace("\n", " / ")
    res["bank_errors"] = errs
    pg.screenshot(path=f"{OUT}/m_bank.png")
    ctx.close()

    # 3) 대표 카테고리 라우트(/c/olf...) + 오래된 측정 주 카테고리 안내(activities-wellness)
    ctx = b.new_context(viewport={"width": 375, "height": 812}, device_scale_factor=2, is_mobile=True, locale="ko-KR")
    pg = ctx.new_page()
    pg.goto(BASE + "/c/activities-wellness/", wait_until="commit", timeout=45000)
    pg.wait_for_timeout(6000)
    res["wellness_week"] = pg.inner_text(".hero-week") if pg.locator(".hero-week").count() else pg.inner_text("#result")[:200]
    pg.screenshot(path=f"{OUT}/m_wellness.png")
    ctx.close()

    # 4) 없는 카테고리 주소 → 404?
    ctx = b.new_context(viewport={"width": 375, "height": 720}, locale="ko-KR")
    pg = ctx.new_page()
    r = pg.goto(BASE + "/c/no-such-category-xyz/", wait_until="load", timeout=45000)
    res["missing_status"] = r.status if r else None
    res["missing_title"] = (pg.title() or "")[:60]
    ctx.close()
    b.close()

print(json.dumps(res, ensure_ascii=False, indent=1))
