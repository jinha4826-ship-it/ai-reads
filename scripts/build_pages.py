#!/usr/bin/env python3
"""정적 페이지 생성 — 카테고리별 주소(/c/{key}/), 질문별 주소(/q/{slug}/), 공유 그림(og:image), sitemap.

- 대표 카테고리 6개: prerender된 앱 화면을 그 카테고리 상태로 Playwright에서 뽑아
  카테고리마다 제목·설명·canonical·og:image를 바꿔 /c/{key}/index.html 로 저장한다.
- 나머지 카테고리(622개 중 대표 6개 제외): 카테고리마다 고유한 제목·설명을 가진 정적 안내 페이지.
- 질문 39개(대표 카테고리의 측정 질문): 질문별 인용 제목 목록을 담은 정적 페이지 /q/{slug}/index.html.
- public/og.png, public/og/c-{key}.png, public/og/q-{slug}.png (1200×630) 생성.
- public/sitemap.xml, public/robots.txt.

실행: LD_LIBRARY_PATH=<chromium libs> python3 scripts/build_pages.py
"""
import functools
import html as H
import http.server
import json
import os
import re
import socketserver
import threading

from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PUBLIC = os.path.join(ROOT, "public")
DATA = os.path.join(PUBLIC, "data")
SNAP = os.path.join(DATA, "snapshots")
BASE = "https://ai-reads.pages.dev"
GRQ = "https://www.genrank.com/ko-kr"

REPS = ["software-social-dating", "services-rental", "places-cafes", "activities-learning", "products-baby-care", "services-restaurant-brands"]

SERIF = "/usr/share/fonts/pickle-hwp/NotoSerifCJKkr-Regular.ttf"
SANS_B = "/workspace/.local/share/fonts/NanumGothic-Bold.ttf"
SANS_R = "/workspace/.local/share/fonts/NanumGothic-Regular.ttf"

PAPER = (246, 241, 230)
INK = (23, 21, 15)
MUTED = (107, 99, 85)
RED = (200, 65, 43)
RULE = (216, 207, 188)


def esc(s):
    return H.escape(str(s if s is not None else ""), quote=True)


def decode_ent(s):
    return (H.unescape(s or "")).strip()


def load_json(path, default=None):
    try:
        with open(path, encoding="utf-8") as f:
            return json.load(f)
    except (OSError, ValueError):
        return default


def patch_head(html, title, desc, url, image):
    html = re.sub(r"<title>.*?</title>", lambda m: "<title>%s</title>" % esc(title), html, count=1, flags=re.S)
    html = re.sub(r'(<meta name="description" content=")[^"]*(")', lambda m: m.group(1) + esc(desc) + m.group(2), html, count=1)
    html = re.sub(r'(<link rel="canonical" href=")[^"]*(")', lambda m: m.group(1) + esc(url) + m.group(2), html, count=1)
    for prop, val in [("og:title", title), ("og:description", desc), ("og:url", url), ("og:image", image)]:
        html = re.sub(r'(<meta property="%s" content=")[^"]*(")' % prop, lambda m: m.group(1) + esc(val) + m.group(2), html, count=1)
    return html


# ───────────────────────── og:image ─────────────────────────
def wrap_text(draw, text, font, max_w, max_lines=3):
    """낱말(공백) 단위로 줄바꿈하고, 낱말 하나가 너무 길 때만 글자 단위로 쪼갠다."""
    words = str(text).split(" ")
    lines, cur = [], ""
    for w in words:
        t = (cur + " " + w).strip()
        if draw.textlength(t, font=font) <= max_w or not cur:
            if draw.textlength(t, font=font) > max_w and not cur:
                # 낱말 하나가 줄보다 길면 글자 단위로
                for ch in w:
                    if draw.textlength(cur + ch, font=font) <= max_w or not cur:
                        cur += ch
                    else:
                        lines.append(cur); cur = ch
            else:
                cur = t
        else:
            lines.append(cur); cur = w
        if len(lines) >= max_lines:
            break
    if cur and len(lines) < max_lines:
        lines.append(cur)
    if lines and "".join(lines).replace(" ", "") != str(text).replace(" ", ""):
        last = lines[-1]
        while last and draw.textlength(last + "…", font=font) > max_w:
            last = last[:-1]
        lines[-1] = last + "…"
    return lines


def make_og(path, kicker, title, sub, foot):
    W, H_ = 1200, 630
    img = Image.new("RGB", (W, H_), PAPER)
    d = ImageDraw.Draw(img)
    d.rectangle([0, 0, W, 14], fill=INK)
    f_k = ImageFont.truetype(SANS_B, 24)
    f_t = ImageFont.truetype(SERIF, 86)
    f_s = ImageFont.truetype(SERIF, 44)
    f_f = ImageFont.truetype(SANS_R, 24)
    d.text((64, 54), kicker, font=f_k, fill=RED)
    # 제목: 길면 폰트를 줄여 2줄 안에
    size = 86
    while True:
        ft = ImageFont.truetype(SERIF, size)
        lines = wrap_text(d, title, ft, W - 128, 2)
        if (len(lines) == 1 or size <= 54) and max(d.textlength(l, font=ft) for l in lines) <= W - 128:
            break
        size -= 6
    y = 120
    for l in lines:
        d.text((64, y), l, font=ft, fill=INK)
        y += int(size * 1.22)
    y += 10
    d.rectangle([64, y, 64 + 110, y + 7], fill=RED)
    y += 30
    for l in wrap_text(d, sub, f_s, W - 128, 2):
        d.text((64, y), l, font=f_s, fill=(44, 40, 32))
        y += 56
    d.line([64, H_ - 92, W - 64, H_ - 92], fill=RULE, width=2)
    d.text((64, H_ - 74), foot, font=f_f, fill=MUTED)
    d.text((W - 64 - d.textlength("ai-reads.pages.dev", font=f_f), H_ - 74), "ai-reads.pages.dev", font=f_f, fill=INK)
    img.save(path, "PNG", optimize=True)


# ───────────────────────── 대표 카테고리: 앱 화면 스냅샷 ─────────────────────────
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


def render_rep_pages():
    from playwright.sync_api import sync_playwright
    handler = functools.partial(Quiet, directory=PUBLIC)
    socketserver.TCPServer.allow_reuse_address = True
    httpd = socketserver.TCPServer(("127.0.0.1", 0), handler)
    port = httpd.server_address[1]
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    out = {}
    try:
        with sync_playwright() as p:
            b = p.chromium.launch()
            for key in REPS:
                ctx = b.new_context(viewport={"width": 375, "height": 812}, device_scale_factor=2, is_mobile=True, has_touch=True, locale="ko-KR")
                pg = ctx.new_page()
                pg.route("**/api/**", lambda route: None)  # API 없이 정적 스냅샷 상태로
                pg.goto("http://127.0.0.1:%d/?cat=%s" % (port, key), wait_until="commit", timeout=30000)
                pg.wait_for_selector(".hero[data-cat='%s']" % key, timeout=15000)
                pg.wait_for_selector(".idea-title", timeout=8000)
                pg.wait_for_timeout(500)
                out[key] = pg.evaluate("() => '<!doctype html>\\n' + document.documentElement.outerHTML")
                ctx.close()
            b.close()
    finally:
        httpd.shutdown()
    return out



# ───────────────────────── /design/ 디자인 사양 페이지 ─────────────────────────
def make_design_page(week):
    import shutil
    d = os.path.join(PUBLIC, "design")
    os.makedirs(d, exist_ok=True)
    for nm in ("mobile-first.png", "desktop-1280.png"):
        src = os.path.join(ROOT, "docs", nm)
        if os.path.exists(src):
            shutil.copy(src, os.path.join(d, nm))
    try:
        with open(os.path.join(PUBLIC, "responsive.css"), encoding="utf-8") as f:
            resp_css = f.read()
    except OSError:
        resp_css = ""
    sw = [("#f6f1e6", "종이 — 배경", "var(--paper)"), ("#17150f", "잉크 — 본문·선", "var(--ink)"),
          ("#6b6355", "먹회색 — 보조 글", "var(--muted)"), ("#d8cfbc", "규칙선 — 구분", "var(--rule)"),
          ("#c8412b", "주홍 — 강조·번호·밑줄", "var(--red)")]
    sw_html = "".join('<div class="ds-sw"><span style="background:%s"></span><b>%s</b><code>%s</code><em>%s</em></div>' % (c, n, c, u) for c, n, u in sw)
    html = """<!doctype html>
<html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#17150f"><title>디자인 사양 — AI가 인용한 제목</title>
<meta name="description" content="「AI가 인용한 제목」의 디자인 사양: 종이 크림·잉크·주홍 5색, 명조(Noto Serif CJK KR 서브셋) 제목과 고딕 본문, 1px 규칙선 지면, 375·480·900·1180px 반응형.">
<link rel="canonical" href="%(base)s/design/"><meta property="og:title" content="디자인 사양 — AI가 인용한 제목"><meta property="og:description" content="색·글꼴·여백·반응형 사양과 배제한 흔한 AI 디자인 요소."><meta property="og:image" content="%(base)s/og.png">
<link rel="stylesheet" href="/styles.css"><link rel="stylesheet" href="/responsive.css"></head><body><div class="wrap">
<header class="mast"><div class="mast-row"><span class="mast-kicker">AI가 인용한 제목 · 디자인 사양</span><span class="mast-date">%(week)s 주간</span></div>
<h1 class="nameplate">디자인 사양</h1><p class="tagline">활판 인쇄(letterpress) <em>주간 인용 제목지</em> — 색 5개, 글꼴 3계열, 1px 규칙선, 375·480·900·1180px.</p>
<div class="weekline">적용 화면: <a href="/">첫 화면</a> · <a href="/c/software-social-dating/">/c/software-social-dating/</a> · <a href="/q/dating-apps-ko/">/q/dating-apps-ko/</a></div></header>
<main class="result"><section class="hero"><p class="kicker">01 — 색 (5색)</p><h2 class="sec-title">색</h2><div class="ds-grid">%(sw)s</div>
<p class="hero-lede">보라·파랑 그라데이션 없음 · 이모지 아이콘 없음 · 한쪽에 색 띠를 두른 카드 없음 · 빛나는 유리 상자 없음 · 똑같은 카드 격자 대신 규칙선과 여백.</p></section>
<section class="gram"><p class="kicker">02 — 글꼴 (3계열)</p><h2 class="sec-title">글꼴</h2>
<p class="hero-lede"><b>명조</b> <code>--serif: "AIC Serif KR"(Noto Serif CJK KR 한국어 서브셋, public/fonts/serif-ko.woff 2.4MB, OFL) → AppleMyungjo → Batang</code> — 이름판 42px(1280px 58px·1180px↑ 66px), 섹션 제목 23px, 제목 3안 25px, 통계 숫자 34px(데스크톱 44px).</p>
<p class="hero-lede"><b>고딕</b> <code>--sans: Pretendard → Apple SD Gothic Neo → Noto Sans KR</code> — 본문 15.5px·행간 1.62, 보조 12.5px, 칩 13px.</p>
<p class="hero-lede"><b>고정폭</b> <code>--mono: IBM Plex Mono → ui-monospace → Menlo</code> — 측정 주·개수·태그 10.5~12px, letter-spacing .04~.12em.</p>
<p class="nameplate" style="font-size:40px;margin:8px 0 0">명조 42px — AI가 인용한 제목</p>
<p class="idea-title" style="font-size:25px">명조 25px — 데이팅 앱 추천 TOP 5</p></section>
<section class="titles"><p class="kicker">03 — 여백·선·배치</p><h2 class="sec-title">여백과 선</h2>
<p class="hero-lede">섹션 위 2px 잉크 실선 + 12px 패딩 · 항목 사이 1px <code>#d8cfbc</code> · 카드 모서리 반경 0 · 그림자 없음 · 제목 3안 40px 들여쓰기 + ‘가·나·다’ 26px 원형 번호 + 주홍 밑줄 44×3px · 쪽 여백 18px(480px↓ 14px, 900px↑ 28px) · 본문 폭 1120px.</p>
<ul class="tlist"><li class="titem"><span class="t-link">매주 월요일 새 측정 주 — 저장한 제목의 문법 변화</span><span class="t-meta">mono 10.5px · 먹회색 · 측정 주 2026-12-20 (일)</span><span class="t-tags">주홍 11px 문법 태그 — 추천·TOP · 숫자</span></li></ul></section>
<section class="qs"><p class="kicker">04 — 반응형</p><h2 class="sec-title">반응형 5구간 — 실제 규칙 (public/responsive.css)</h2>
<p class="hero-lede">≤360px 이름판 30px · ≤480px 1단, 쪽 여백 14px, 이름판 34px · 첫 화면(375×812)은 <b>01 AI가 싸우는 질문</b> — ‘같은 질문, 갈리는 1등’ 헤드라인 28px, 질문 제목 22px, 통계 2×2(함께 추천 0개·1위 6갈래·추천 브랜드 20개·불일치 97.4/100), ChatGPT VS 네이버 AI 브리핑 대결판(2열 + 가운데 VS)이 펼쳐지고, 아래로 <b>02 AI 인용 부고장</b>(전 지수 상위 100위 부고 8곳 6주 막대 · 카테고리 퇴출 142곳 · 부검 리포트 3건) → 03 내 제목 짓기(주제어 → 제목 3안 → 수명 검사) → 04 이번 주 1면(제목 수명) → 05 인용 제목 → 06 질문별 → 07 1면 카드 → 08 문법 → 09 전체 목록이 이어집니다 · 481~899px 1단(대결·부고장 2열은 1열로) · ≥900px 이름판 58px, 대결 + 6대 격전 2열(1fr 300px), 부검 3열, 제목 3안 3열(column-gap 26px), 문법·인용 제목 2열 · ≥1180px 이름판 66px. 375px·1280px 모두 가로 넘침 없음(<code>scrollWidth = 375 / 1280</code>).</p>
<p class="hero-lede">아래는 배포되는 <a href="/responsive.css">/responsive.css</a> 원문 그대로입니다(스타일은 /styles.css, 반응형만 이 파일 — 모든 페이지가 <code>&lt;link rel="stylesheet" href="/responsive.css"&gt;</code>로 부릅니다).</p>
<pre style="white-space:pre-wrap;word-break:break-word;background:#fffdf7;border:1px solid #d8cfbc;padding:12px;font-family:ui-monospace,Menlo,monospace;font-size:11.5px;line-height:1.55">%(css)s</pre>
<p class="hero-lede">1면 카드: 브라우저 캔버스 1080×1350(4:5) PNG — 종이 #f6f1e6 · 잉크 #17150f · 주홍 #c8412b, 명조 헤드라인(제목 3안 중 고른 것) · 이번 주 수치 4개 · 실제 인용 예 · 이번 주 발견. <b>대결 카드</b>도 같은 캔버스로 1080×1350 — 질문 · 두 AI의 1~5순위(1위 주홍 밑줄) · 함께 올린 브랜드 수 · 겹침률 · 합집합 브랜드.</p>
<p class="hero-lede"><b>제목 수명 표시</b>: 제목 3안마다 ‘1주 생존 XX%%’ 칩(1px 주홍 테두리 · 배경 rgba(200,65,43,.07) · 고정폭 숫자)과 등급 태그(장수형=초록 #1f4d3f · 보통=잉크 · 단명형=주홍) · 06 문법 행에 ‘1주 생존 38.6%% — 285개 중 110개 생존 · 최신 주 50.6%%’ · 수명 검사 결과에 ‘1주 수명 예상’과 안내 · 사람 검색어 줄은 가로 스크롤 칩(1px #b9ad94 테두리)과 ‘10개 중 N개가 AI 인용 문법과 겹침’ 고정폭 수치.</p>
<p class="hero-lede">화면 캡처: <a href="/design/mobile-first.png">375×812 첫 화면(주제어 입력칸 + 제목 3안)</a> · <a href="/design/desktop-1280.png">1280×720 첫 화면(제목 3안 3열)</a> · <a href="/q/">질문 39곳 주소</a> · <a href="/c/">카테고리 622곳 주소</a></p></section>
<section class="src-links"><p><a href="/">← 앱으로 돌아가기</a> · 데이터 출처: <a href="https://www.genrank.com/ko-kr">GenRank.com</a> 한국어 주간 지수 API v2</p></section></main>
<footer class="foot"><p class="foot-src">스타일: <a href="/styles.css">/styles.css</a> · 반응형: <a href="/responsive.css">/responsive.css</a> · 데이터 출처: GenRank.com · 측정 주 %(week)s</p></footer>
</div></body></html>
""" % {"base": BASE, "week": esc(week), "sw": sw_html, "css": esc(resp_css)}
    with open(os.path.join(d, "index.html"), "w", encoding="utf-8") as f:
        f.write(html)


def _q_counts(qindex):
    out = {}
    for slug, (key, q) in qindex.items():
        urls = set()
        for r in ((q.get("data") or {}).get("responses") or []):
            for c in (r.get("citations") or []):
                urls.add(c.get("url") or c.get("title") or c.get("domain"))
        out[slug] = len(urls)
    return out


def _page_shell(title, desc, canonical, og_image, week, body):
    return ("<!doctype html>\n<html lang=\"ko\"><head><meta charset=\"utf-8\">"
            "<meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">"
            "<meta name=\"theme-color\" content=\"#17150f\"><title>%s</title><meta name=\"description\" content=\"%s\">"
            "<link rel=\"canonical\" href=\"%s\">"
            "<meta property=\"og:type\" content=\"website\"><meta property=\"og:site_name\" content=\"AI가 인용한 제목\">"
            "<meta property=\"og:title\" content=\"%s\"><meta property=\"og:description\" content=\"%s\"><meta property=\"og:url\" content=\"%s\">"
            "<meta property=\"og:image\" content=\"%s\"><meta name=\"twitter:card\" content=\"summary_large_image\">"
            "<link rel=\"stylesheet\" href=\"/styles.css\"><link rel=\"stylesheet\" href=\"/responsive.css\"></head><body><div class=\"wrap\">"
            "<header class=\"mast\"><div class=\"mast-row\"><span class=\"mast-kicker\">GenRank.com 주간 인용 제목지</span><span class=\"mast-date\">%s 주간</span></div>"
            "<h1 class=\"nameplate\"><a href=\"/\" style=\"text-decoration:none\">AI가 인용한 제목</a></h1>"
            "<div class=\"weekline\">출처: <b>GenRank.com</b> · 측정 주 <b>%s (일)</b></div></header>"
            "<main class=\"result\">%s</main>"
            "<footer class=\"foot\"><p class=\"foot-src\">데이터 출처: <a href=\"https://www.genrank.com/ko-kr\">GenRank.com</a> 한국어 주간 지수 API v2 · 측정 주 %s</p></footer>"
            "</div></body></html>\n") % (
        esc(title), esc(desc), esc(canonical), esc(title), esc(desc), esc(canonical), esc(og_image),
        esc(week), esc(week), body, esc(week))


def make_directory_pages(cats, snaps, qindex, week):
    """질문 39곳 /q/ · 카테고리 622곳 /c/ 목록 페이지와 첫 화면 footer 의 주소 목록(slot:dirnav)."""
    qc = _q_counts(qindex)
    qlinks = "".join(
        '<li class="titem"><a class="t-link" href="/q/%s/">“%s”</a><span class="t-meta">%s · 이 질문에서 6개 AI가 인용한 제목 %d개</span></li>' % (
            esc(slug), esc(q.get("text", slug)), esc(snaps[key].get("name", key)), qc[slug])
        for slug, (key, q) in qindex.items())
    qbody = ("<section class=\"qs\"><p class=\"kicker\">질문별 주소 %d곳</p><h2 class=\"sec-title\">질문마다 따로 열리는 개별 페이지 <span class=\"sec-sub\">/q/{slug}/ — 질문별로 6개 AI가 인용한 제목 목록을 정적으로 담았습니다</span></h2>"
             "<ol class=\"tlist\">%s</ol>"
             "<p class=\"q-sum\"><a class=\"btn-line\" style=\"text-decoration:none\" href=\"/\">← 앱으로 돌아가기</a> · <a href=\"/c/\">카테고리 622곳 주소 →</a></p></section>") % (len(qindex), qlinks)
    qpage = _page_shell("질문별 주소 %d곳 — 6개 AI가 인용한 제목 | AI가 인용한 제목" % len(qindex),
                        "대표 6개 카테고리의 질문 %d곳마다 개별 주소 /q/{slug}/ — 질문별로 6개 AI가 실제로 인용한 글 제목 목록. 출처: GenRank.com" % len(qindex),
                        "%s/q/" % BASE, "%s/og.png" % BASE, week, qbody)
    os.makedirs(os.path.join(PUBLIC, "q"), exist_ok=True)
    with open(os.path.join(PUBLIC, "q", "index.html"), "w", encoding="utf-8") as f:
        f.write(qpage)

    by_parent = {}
    for c in cats:
        by_parent.setdefault(c.get("parent") or "", []).append(c)
    name_of = {c["key"]: c.get("name") or c["key"] for c in cats}
    groups = []
    for pkey, lst in sorted(by_parent.items(), key=lambda kv: (-len(kv[1]), name_of.get(kv[0], ""))):
        if len(lst) < 2 and pkey == "":
            continue
        links = "".join('<a href="/c/%s/">%s</a>' % (esc(c["key"]), esc(c.get("name") or c["key"])) for c in lst)
        groups.append('<div class="dirc"><b>%s</b> <span class="t-meta" style="display:inline">%d곳</span><div class="dirlist">%s</div></div>' % (
            esc(name_of.get(pkey, "기타")), len(lst), links))
    cbody = ("<section class=\"titles\"><p class=\"kicker\">카테고리별 주소 %d곳</p><h2 class=\"sec-title\">카테고리마다 따로 열리는 주소 <span class=\"sec-sub\">/c/{key}/ — 대표 6개는 앱 화면 스냅샷, 나머지는 카테고리별 안내 페이지</span></h2>"
             "%s"
             "<p class=\"q-sum\"><a class=\"btn-line\" style=\"text-decoration:none\" href=\"/\">← 앱으로 돌아가기</a> · <a href=\"/q/\">질문 39곳 주소 →</a></p></section>") % (len(cats), "".join(groups))
    cpage = _page_shell("카테고리별 주소 %d곳 — AI가 인용한 제목 | AI가 인용한 제목" % len(cats),
                        "GenRank.com 한국어 지수 카테고리 %d곳마다 개별 주소 /c/{key}/ — 이번 주 6개 AI가 인용한 글 제목의 문법으로 제목 짓기. 출처: GenRank.com" % len(cats),
                        "%s/c/" % BASE, "%s/og.png" % BASE, week, cbody)
    os.makedirs(os.path.join(PUBLIC, "c"), exist_ok=True)
    with open(os.path.join(PUBLIC, "c", "index.html"), "w", encoding="utf-8") as f:
        f.write(cpage)

    # 첫 화면 footer 의 <!--slot:dirnav--> 자리에 질문 39곳 링크 전부를 정적으로 박는다
    ip = os.path.join(PUBLIC, "index.html")
    if os.path.exists(ip):
        with open(ip, encoding="utf-8") as f:
            html = f.read()
        if "<!--slot:dirnav-->" in html:
            dirlinks = "".join('<a href="/q/%s/">%s</a>' % (esc(slug), esc(q.get("text", slug))) for slug, (key, q) in qindex.items())
            block = ('<p class="dirc">질문별 주소 <b>%d곳</b> — 질문마다 따로 열리는 정적 페이지 <a href="/q/">전체 목록 /q/</a> · 카테고리별 주소 <b>%d곳</b> <a href="/c/">전체 목록 /c/</a></p>'
                     '<div class="dirlist">%s</div>') % (len(qindex), len(cats), dirlinks)
            html = html.replace("<!--slot:dirnav-->", block)
            with open(ip, "w", encoding="utf-8") as f:
                f.write(html)
    print("directory pages: /q/", len(qindex), "· /c/", len(cats), "· dirnav injected")


def main():
    cats = (load_json(os.path.join(DATA, "categories.json"), {}) or {}).get("categories", [])
    meta = load_json(os.path.join(DATA, "meta.json"), {}) or {}
    battles = load_json(os.path.join(DATA, "battles.json"), {}) or {}
    obituary = load_json(os.path.join(DATA, "obituary.json"), {}) or {}
    week = (meta.get("latest") or {}).get("week_start") or ""
    snaps = {}
    for key in REPS:
        snaps[key] = load_json(os.path.join(SNAP, key + ".json"))
    os.makedirs(os.path.join(PUBLIC, "og"), exist_ok=True)

    # 1) og:image 기본 + 대표 카테고리 + 질문
    feat = (battles.get("featured") or [{}])[0]
    if feat:
        make_og(os.path.join(PUBLIC, "og.png"), "GENRANK.COM 주간 인용 제목지 · AI가 싸우는 질문",
                "같은 질문, 갈리는 1등",
                "“%s” — 함께 추천 %d개 · 1위 %d갈래" % (
                    feat.get("text", ""), feat.get("common", 0), feat.get("topSplit", 0)),
                "데이터 출처: GenRank.com · 측정 주 %s" % week)
    else:
        make_og(os.path.join(PUBLIC, "og.png"), "GENRANK.COM 주간 인용 제목지",
                "AI가 인용한 제목",
                "이번 주 6개 AI가 실제로 인용한 글 제목에서 제목 문법을 뽑아, 내 글 제목을 짓습니다.",
                "데이터 출처: GenRank.com · 측정 주 %s" % week)

    def titled_urls(snap):
        out = []
        for dm in (snap.get("citations", {}).get("domains") or []):
            for u in (dm.get("urls") or []):
                t = decode_ent(u.get("title"))
                if t:
                    out.append({"title": t, "url": u.get("url") or "", "domain": dm.get("domain") or "", "responses": u.get("responses") or 0})
        out.sort(key=lambda x: -x["responses"])
        return out

    for key in REPS:
        snap = snaps[key]
        ts = titled_urls(snap)
        num = sum(1 for t in ts if re.search(r"\d", t["title"]))
        pct = round(num / len(ts) * 100) if ts else 0
        make_og(os.path.join(PUBLIC, "og", "c-%s.png" % key), "이번 주 인용 제목 · %s 측정" % snap.get("week_start", ""),
                snap.get("name", key),
                "제목 있는 인용 페이지 %d개 · 그중 숫자가 든 제목 %d개(%d%%)" % (len(ts), num, pct),
                "데이터 출처: GenRank.com · 방법론 v%s" % snap.get("citations", {}).get("meta", {}).get("methodology_version", ""))

    # 질문 목록(대표 카테고리의 question_results)
    qindex = {}
    for key in REPS:
        snap = snaps[key]
        for q in (snap.get("question_results") or []):
            qindex[q["slug"]] = (key, q)

    for slug, (key, q) in qindex.items():
        models = {}
        for r in ((q.get("data") or {}).get("responses") or []):
            for c in (r.get("citations") or []):
                k = c.get("url") or c.get("title") or c.get("domain")
                if k not in models:
                    models[k] = {"title": decode_ent(c.get("title")) or c.get("domain") or k, "url": c.get("url") or "", "domain": c.get("domain") or "", "models": set()}
                models[k]["models"].add(r.get("model_id"))
        n = len(models)
        bq = (battles.get("battles") or {}).get(slug)
        if bq:
            make_og(os.path.join(PUBLIC, "og", "q-%s.png" % slug), "AI가 싸우는 질문 · %s 측정" % (q.get("data") or {}).get("week_start", week),
                    "“" + q.get("text", slug) + "”",
                    "6개 AI 중 함께 추천 %d개 · 1위 %d갈래 · 추천 브랜드 %d개" % (bq.get("common", 0), bq.get("topSplit", 0), bq.get("union", 0)),
                    "데이터 출처: GenRank.com · %s" % snaps[key].get("name", key))
        else:
            make_og(os.path.join(PUBLIC, "og", "q-%s.png" % slug), "질문별 인용 제목 · %s 측정" % (q.get("data") or {}).get("week_start", week),
                    "“" + q.get("text", slug) + "”",
                    "이 질문에서 6개 AI가 인용한 제목 %d개" % n,
                    "데이터 출처: GenRank.com · %s" % snaps[key].get("name", key))

    # 2) 대표 카테고리 /c/{key}/ — 앱 화면 스냅샷 + head 패치
    rep_html = render_rep_pages()
    for key in REPS:
        snap = snaps[key]
        name = snap.get("name", key)
        ts = titled_urls(snap)
        num = sum(1 for t in ts if re.search(r"\d", t["title"]))
        pct = round(num / len(ts) * 100) if ts else 0
        title = "%s — AI가 인용한 제목 문법과 제목 3안 | GenRank.com" % name
        desc = "%s 카테고리: 이번 주 6개 AI가 실제로 인용한 글 제목 %d개에서 뽑은 문법(숫자 든 제목 %d%%)으로 내 글 제목 3안을 짓습니다. 출처: GenRank.com" % (name, len(ts), pct)
        html = patch_head(rep_html[key], title, desc, "%s/c/%s/" % (BASE, key), "%s/og/c-%s.png" % (BASE, key))
        d = os.path.join(PUBLIC, "c", key)
        os.makedirs(d, exist_ok=True)
        with open(os.path.join(d, "index.html"), "w", encoding="utf-8") as f:
            f.write(html)

    # 3) 나머지 카테고리 /c/{key}/ — 정적 안내 페이지(고유 제목·설명·og)
    rep_set = set(REPS)
    by_parent = {}
    for c in cats:
        by_parent.setdefault(c.get("parent") or "", []).append(c)

    def shell_page(c, siblings):
        key = c["key"]
        name = c.get("name") or key
        qn = c.get("questions") or 0
        title = "%s — AI가 인용한 제목 | GenRank.com" % name
        desc = "‘%s’ 카테고리에서 이번 주 6개 AI가 인용한 글 제목의 문법으로 내 글 제목을 짓는 작명소. 출처: GenRank.com" % name
        sib_html = "".join('<a class="chip" href="/c/%s/">%s</a>' % (esc(s["key"]), esc(s.get("name") or s["key"])) for s in siblings if s["key"] != key)
        return ("<!doctype html>\n<html lang=\"ko\"><head><meta charset=\"utf-8\">"
                "<meta name=\"viewport\" content=\"width=device-width, initial-scale=1\"><meta name=\"theme-color\" content=\"#17150f\">"
                "<title>%s</title><meta name=\"description\" content=\"%s\">"
                "<link rel=\"canonical\" href=\"%s/c/%s/\">"
                "<meta property=\"og:type\" content=\"website\"><meta property=\"og:site_name\" content=\"AI가 인용한 제목\">"
                "<meta property=\"og:title\" content=\"%s\"><meta property=\"og:description\" content=\"%s\"><meta property=\"og:url\" content=\"%s/c/%s/\">"
                "<meta property=\"og:image\" content=\"%s/og.png\"><meta name=\"twitter:card\" content=\"summary_large_image\">"
                "<link rel=\"stylesheet\" href=\"/styles.css\"><link rel=\"stylesheet\" href=\"/responsive.css\"></head><body><div class=\"wrap\">"
                "<header class=\"mast\"><div class=\"mast-row\"><span class=\"mast-kicker\">GenRank.com 주간 인용 제목지</span><span class=\"mast-date\">%s 주간</span></div>"
                "<h1 class=\"nameplate\"><a href=\"/\" style=\"text-decoration:none\">AI가 인용한 제목</a></h1>"
                "<p class=\"tagline\">여섯 AI가 <em>실제로 읽은 글의 제목</em>에서 뽑은 문법으로, 내 글 제목을 짓습니다.</p>"
                "<div class=\"weekline\">출처: <b>GenRank.com</b> · 측정 주 <b>%s (일)</b></div></header>"
                "<main class=\"result\"><section class=\"hero\"><p class=\"kicker\">카테고리</p><h2 class=\"cat-name\">%s</h2>"
                "<p class=\"hero-lede\">‘%s’ 카테고리의 이번 주 인용 제목 문법은 앱에서 6개 AI의 GenRank.com 응답을 불러와 계산합니다. 이 카테고리의 질문 수는 %d개입니다.</p>"
                "<p><a class=\"btn-line\" style=\"text-decoration:none\" href=\"/?cat=%s\">이 카테고리에서 제목 짓기 →</a></p>"
                "<p class=\"hero-week\">측정 주 %s · <a href=\"%s/c/%s\" target=\"_blank\" rel=\"noopener\">GenRank.com ‘%s’ 에디션 ↗</a></p></section>"
                "<section class=\"src-links\"><p class=\"kicker\">같은 분류의 다른 카테고리</p><div class=\"chips\">%s</div></section></main>"
                "<footer class=\"foot\"><p class=\"foot-src\">데이터 출처: <a href=\"%s\">GenRank.com</a> 한국어 주간 지수 API v2 · 측정 주 %s</p></footer>"
                "</div></body></html>\n") % (
            esc(title), esc(desc), BASE, esc(key), esc(title), esc(desc), BASE, esc(key), BASE, esc(week),
            esc(week), esc(name), esc(name), qn, esc(key), esc(week), GRQ, esc(key), esc(name), sib_html, GRQ, esc(week))

    made = 0
    for c in cats:
        if c["key"] in rep_set:
            continue
        sibs = by_parent.get(c.get("parent") or "", [])
        if len(sibs) < 2:
            sibs = [x for x in cats if (x.get("parent") or "") == (c.get("parent") or "")]
        if len(sibs) > 14:
            sibs = sibs[:14]
        d = os.path.join(PUBLIC, "c", c["key"])
        os.makedirs(d, exist_ok=True)
        with open(os.path.join(d, "index.html"), "w", encoding="utf-8") as f:
            f.write(shell_page(c, sibs))
        made += 1
    print("category pages: rep", len(REPS), "+ shell", made)

    # 4) 질문 페이지 /q/{slug}/ — 질문별 인용 제목 정적 페이지
    for slug, (key, q) in qindex.items():
        snap = snaps[key]
        name = snap.get("name", key)
        models = {}
        order = []
        for r in ((q.get("data") or {}).get("responses") or []):
            for c in (r.get("citations") or []):
                k = c.get("url") or c.get("title") or c.get("domain")
                if k not in models:
                    models[k] = {"title": decode_ent(c.get("title")) or c.get("domain") or k, "url": c.get("url") or "", "domain": c.get("domain") or "", "models": []}
                    order.append(k)
                if r.get("model_id") not in models[k]["models"]:
                    models[k]["models"].append(r.get("model_id"))
        ML = {"openai/gpt-6-luna": "ChatGPT", "serpapi/naver-ai-overview": "네이버 AI 브리핑", "anthropic/claude-haiku-5.5": "Claude",
              "google/gemini-3.5-flash-lite": "Gemini", "serpapi/google-ai-overview": "구글 AI 개요", "serpapi/naver-ai-mode": "네이버 AI탭"}
        items = "".join(
            '<li class="titem"><a class="t-link" href="%s" target="_blank" rel="noopener nofollow">%s</a>'
            '<span class="t-meta">%s · 인용한 AI %d곳: %s</span></li>' % (
                esc(models[k]["url"]), esc(models[k]["title"]), esc(models[k]["domain"]), len(models[k]["models"]),
                esc(" · ".join(ML.get(m, m) for m in models[k]["models"])))
            for k in order)
        none = [ML.get(r.get("model_id"), r.get("model_id")) for r in ((q.get("data") or {}).get("responses") or []) if not (r.get("citations") or [])]
        ts = titled_urls(snap)
        ptxt = []
        for label, rx in [("추천·TOP", r"추천|TOP|베스트|BEST|인기"), ("최신·연도", r"20\d{2}|최신|올해|최근"), ("비교·차이", r"비교|vs\.?|차이|순위"), ("후기·실사용", r"후기|리뷰|사용기|써\s?본|솔직|찐"), ("가이드·정리", r"정리|가이드|방법|총정리|완벽|분석"), ("숫자", r"\d")]:
            n = sum(1 for t in ts if re.search(rx, t["title"], flags=re.I))
            ptxt.append("%s %d개(%d%%)" % (label, n, round(n / len(ts) * 100) if ts else 0))
        title = "“%s” — 6개 AI가 인용한 제목 %d개 | AI가 인용한 제목" % (q.get("text", slug), len(order))
        desc = "%s · %s. 이 질문에서 6개 AI가 실제로 인용한 글 제목 %d개와 인용한 AI. 출처: GenRank.com" % (name, q.get("text", ""), len(order))
        page = ("<!doctype html>\n<html lang=\"ko\"><head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">"
                "<meta name=\"theme-color\" content=\"#17150f\"><title>%s</title><meta name=\"description\" content=\"%s\">"
                "<link rel=\"canonical\" href=\"%s/q/%s/\">"
                "<meta property=\"og:type\" content=\"article\"><meta property=\"og:site_name\" content=\"AI가 인용한 제목\">"
                "<meta property=\"og:title\" content=\"%s\"><meta property=\"og:description\" content=\"%s\"><meta property=\"og:url\" content=\"%s/q/%s/\">"
                "<meta property=\"og:image\" content=\"%s/og/q-%s.png\"><meta name=\"twitter:card\" content=\"summary_large_image\">"
                "<link rel=\"stylesheet\" href=\"/styles.css\"><link rel=\"stylesheet\" href=\"/responsive.css\"></head><body><div class=\"wrap\">"
                "<header class=\"mast\"><div class=\"mast-row\"><span class=\"mast-kicker\">GenRank.com 주간 인용 제목지</span><span class=\"mast-date\">%s 주간</span></div>"
                "<h1 class=\"nameplate\"><a href=\"/\" style=\"text-decoration:none\">AI가 인용한 제목</a></h1>"
                "<p class=\"tagline\">여섯 AI가 <em>실제로 읽은 글의 제목</em>에서 뽑은 문법으로, 내 글 제목을 짓습니다.</p>"
                "<div class=\"weekline\">출처: <b>GenRank.com</b> · 측정 주 <b>%s (일)</b> · %s</div></header>"
                "<main class=\"result\"><section class=\"qs\"><p class=\"kicker\">질문별 인용 제목</p>"
                "<h2 class=\"q-title\">“%s”</h2>"
                "<p class=\"q-sum\">‘%s’ 카테고리 · 이 질문에서 6개 AI가 인용한 제목 <b>%d개</b> · <a href=\"%s/q/%s\" target=\"_blank\" rel=\"noopener\">GenRank.com 질문 페이지 ↗</a></p>"
                "<ol class=\"tlist\">%s</ol>%s"
                "<p class=\"q-sum\"><a class=\"btn-line\" style=\"text-decoration:none\" href=\"/?cat=%s\">‘%s’ 카테고리에서 제목 3안 짓기 →</a></p>"
                "<p class=\"q-sum\">‘%s’ 카테고리 인용 제목 %d개의 문법 — %s</p></section></main>"
                "<footer class=\"foot\"><p class=\"foot-src\">데이터 출처: <a href=\"%s\">GenRank.com</a> 한국어 주간 지수 API v2 · 측정 주 %s</p></footer>"
                "</div></body></html>\n") % (
            esc(title), esc(desc), BASE, esc(slug), esc(title), esc(desc), BASE, esc(slug), BASE, esc(slug), esc(week),
            esc(week), esc(name), esc(q.get("text", slug)), esc(name), len(order), GRQ, esc(slug), items,
            ('<p class="q-note">출처를 인용한 답변이 없는 AI — %s (인용 0개)</p>' % esc(" · ".join(none))) if none else "",
            esc(key), esc(name), esc(name), len(ts), esc(" · ".join(ptxt)), GRQ, esc(week))
        bq = (battles.get("battles") or {}).get(slug)
        if bq:
            live = [m for m in bq.get("models", []) if m.get("entities")]
            rows = "".join(
                '<li class="titem"><span class="t-link">%s</span><span class="t-meta">%s</span></li>' % (
                    esc(m.get("label")), esc(" · ".join("%d. %s" % (i + 1, e) for i, e in enumerate(m.get("entities") or []))))
                for m in live)
            empty = [m.get("label") for m in bq.get("models", []) if not m.get("entities")]
            block = ('<div class="q-battle"><p class="kicker">AI가 싸우는 질문 · 측정 주 %s · 응답 %d/6곳</p>'
                     '<h3 class="q-title">같은 질문, 갈리는 1등 — 6개 AI 중 함께 추천한 브랜드 <b>%d개</b> · 1위가 <b>%d갈래</b></h3>'
                     '<p class="q-sum">함께 추천 %d개 · 1위 갈래 %d갈래 · 추천 브랜드 %d개 · 불일치 지수 %s/100</p>'
                     '<ul class="tlist">%s</ul>%s'
                     '<p class="q-sum"><a class="btn-line" style="text-decoration:none" href="/?q=%s">AI 맞대결 화면에서 AI를 바꿔 견주기 →</a> '
                     '<a href="%s/q/%s" target="_blank" rel="noopener">GenRank.com 질문 페이지 ↗</a></p></div>') % (
                esc(bq.get("week_start") or week), bq.get("n", 0), bq.get("common", 0), bq.get("topSplit", 0),
                bq.get("common", 0), bq.get("topSplit", 0), bq.get("union", 0), bq.get("duel", 0), rows,
                ('<p class="q-note">추천 목록 없음 — %s</p>' % esc(" · ".join(x for x in empty if x))) if empty else "",
                esc(slug), GRQ, esc(slug))
            page = page.replace('<ol class="tlist">', block + '<ol class="tlist">', 1)
        d = os.path.join(PUBLIC, "q", slug)
        os.makedirs(d, exist_ok=True)
        with open(os.path.join(d, "index.html"), "w", encoding="utf-8") as f:
            f.write(page)
    print("question pages:", len(qindex))

    make_design_page(week)
    make_directory_pages(cats, snaps, qindex, week)

    # 5) sitemap + robots
    urls = ["%s/" % BASE, "%s/q/" % BASE, "%s/c/" % BASE, "%s/design/" % BASE] + ["%s/c/%s/" % (BASE, c["key"]) for c in cats] + ["%s/q/%s/" % (BASE, s) for s in qindex]
    sm = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + "".join(
        "  <url><loc>%s</loc></url>\n" % esc(u) for u in urls) + "</urlset>\n"
    with open(os.path.join(PUBLIC, "sitemap.xml"), "w", encoding="utf-8") as f:
        f.write(sm)
    with open(os.path.join(PUBLIC, "robots.txt"), "w", encoding="utf-8") as f:
        f.write("User-agent: *\nAllow: /\n\nSitemap: %s/sitemap.xml\n" % BASE)
    print("sitemap urls:", len(urls))


if __name__ == "__main__":
    main()
