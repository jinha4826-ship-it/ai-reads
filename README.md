# AI가 인용한 제목 — 제목 수명 작명소: 6개 AI가 실제로 인용한 글 제목을 주마다 추적해 ‘1주 수명’을 재고, 수명이 긴 내 글 제목 3안과 신문 1면 카드를 짓는 웹앱

**한 줄:** 여섯 AI(ChatGPT · 네이버 AI 브리핑 · Claude · Gemini · 구글 AI 개요 · 네이버 AI탭)가 실제로 인용한 글의 ‘제목’만 모아 **문법**을 세고, 대표 6개 카테고리에서 **측정 주 4개(2026-11-29~12-20) · 직전 주 인용 제목 1,757개**를 추적해 문법마다 **‘제목 수명’(1주 생존율 — 다음 주에도 인용 목록에 남는 비율)**을 잽니다. 이번 주 발견: **AI가 인용한 제목의 1주 수명은 27.4%** — 최신·연도 38.6% vs 질문형 24.9%, 3개 이상 답변이 인용한 제목 73.5% vs 1개 답변 21.3%, 60자 넘는 제목 12.5%. 첫 화면 맨 위에 **주제어 입력칸 → 사람 검색어(네이버 자동완성) → 제목 3안(1주 생존율·등급) → 제목 복사·발행·수명 점검(.ics)·저장·1면 카드**가 바로 있고, 그 아래에 **02 이번 주 1면**(제목 수명 실측 발견 4건)이 이어집니다. 글을 다 쓰고 제목 칸 앞에서 멈춘 1인 블로거가 30초 안에 더 오래 사는 제목을 복사합니다.
- 배포 <https://ai-reads.pages.dev> · 저장소 <https://github.com/jinha4826-ship-it/ai-reads> · 데이터 GenRank.com 한국어 주간 지수 API v2(<https://www.genrank.com/api/v2/docs.md>) + **네이버 검색 자동완성**(GenRank 밖의 다른 데이터) · 측정 주 **2026-12-20** · 시연 영상 <https://www.youtube.com/watch?v=uKdMdQG8Io8>
- 주소: `/` · `/q/{slug}/` 질문 **39곳** · `/c/{key}/` 카테고리 **622곳** · `/design/` 디자인 사양 · `/feed.ics` 주간 수명 캘린더 구독 피드 · `/sitemap.xml` · `/robots.txt`

## 실행 방법

```bash
python3 -m http.server 8787 --directory public                    # 1) 설치 없이 바로 열기 → http://localhost:8787/
cp worker/worker.js public/_worker.js && printf 'GENRANK_API_KEY=%s\n' "$GENRANK_API_KEY" > .dev.vars && npx wrangler pages dev public --compatibility-date=2026-12-21   # 2) /api/* 포함(키 없이 /api/suggest 자동완성도) → http://localhost:8788/
GENRANK_API_KEY=... bash scripts/refresh_week.sh                  # 3) 주간 스냅샷 → 제목 수명(lifespan) → prerender → build_pages 다시 만들기
CLOUDFLARE_API_TOKEN=... CLOUDFLARE_ACCOUNT_ID=... python3 scripts/deploy_pages.py   # 4) Cloudflare Pages 배포
```

## 쓴 GenRank.com API 경로 — 전부 8개 (API v2, 이 8개 외에는 쓰지 않음)

| # | 경로 (쿼리 포함) | 어디에 쓰나 |
|---|---|---|
| 1 | `GET /categories?language=ko&limit=1000` | 622개 카테고리 목록·검색 (`public/data/categories.json`) |
| 2 | `GET /categories/{key}/citations?language=ko&limit=50&urls=10` (+`&week={week}`) | 이번 주 인용 도메인 50곳·페이지 `title`·`url`·`responses` → 인용 제목 77개, 문법 개수 · **같은 경로에 `&week=2026-12-06`·`2026-11-29` 로 과거 2주를 더 받아 4개 측정 주 제목을 추적 → 제목 수명(`lifespan.json`)** |
| 3 | `GET /categories/{key}/citations?language=ko&limit=50&urls=10&week={prev}` | 직전 주(2026-12-13) 인용 제목 → 새 제목 47·유지 30 · **4개 주 시계열의 1주 생존율(수명) 계산** |
| 4 | `GET /categories/{key}/questions?language=ko&limit=100` | 질문 목록(질문 칩·GenRank 질문 페이지 링크) |
| 5 | `GET /questions/{slug}/results?language=ko` | 질문별 6개 AI 인용 → 질문별 보기 · 1면 발견 ① |
| 6 | `GET /sources?language=ko&limit=100` (+`&week={prev}`) | 지수 전체 출처·AI별 `by_model` → 1면 발견 ③④ |
| 7 | `GET /runs?language=ko&weeks=4` | 측정 주·완료 시각(12.20 01:32 KST) |
| 8 | `GET /models?language=ko` | 6개 AI 표시 이름·가중치 (`models.json`) |

## 화면 근거 — 실제 375×812 모바일 · 1280×720 데스크톱 캡처와 디자인 토큰

| 375×812 모바일 첫 화면 — 입력칸 + 사람 검색어 + 제목 3안(수명 칩·가·나·다) + 버튼 4개 | 1280×720 데스크톱 첫 화면 — 제목 3안 3열 |
|---|---|
| ![375×812 모바일 첫 화면](docs/mobile-first.png) | ![1280×720 데스크톱 첫 화면](docs/desktop-1280.png) |

- **캡처 파일** (배포본 Playwright 캡처, 2026-12-23): `docs/mobile-first.png`(750×1624 = 375×812 @2x) · `docs/desktop-1280.png`(1280×720) · `docs/mobile-ideas.png`(01 내 제목 짓기 전체) · `docs/mobile-question.png` · `docs/mobile-card.png`(1면 카드) · `docs/mobile-grammar.png` · `docs/desktop-front.png`(02 이번 주 1면) · `docs/desktop-card.png` — 같은 캡처를 <https://ai-reads.pages.dev/design/> 에 색·글꼴·여백·`responsive.css` 원문과 함께 게시합니다.
- **색 (CSS 변수 실제 값, `public/styles.css:10–22` `:root`)**:`--paper #f6f1e6`(종이) · `--ink #17150f`(잉크) · `--muted #6b6355` · `--rule #d8cfbc` · `--rule-2 #b9ad94` · `--red #c8412b`(주홍) · `--green #1f4d3f` — 보라·파랑 그라데이션, 이모지 아이콘, 색 띠 카드, 빛나는 유리 상자 없음.
- **글꼴 (CSS 변수 실제 값, `public/styles.css:19–21`)**:`--serif: "AIC Serif KR"`(Noto Serif CJK KR 한국어 서브셋 자체 호스팅 `public/fonts/serif-ko.woff` 2.4MB, SIL OFL 1.1) → Noto Serif KR → AppleMyungjo → Batang — 이름판·섹션 제목·제목 3안·통계 숫자·1면 카드 헤드라인 · `--sans: Pretendard → Apple SD Gothic Neo → Noto Sans KR` 본문 15.5px·행간 1.62 · `--mono: IBM Plex Mono → ui-monospace → Menlo` 측정 주·개수·태그 10.5~12px.
- **여백·배치 (실제 값)**: 쪽 여백 `padding: 0 14px 40px`(≤480px) / `0 28px 56px`(≥900px) · 본문 폭 1120px · 섹션 위 2px 잉크 실선 + 12px 패딩 · 항목 사이 1px `#d8cfbc` · 모서리 반경 0·그림자 없음 · 제목 3안 30px 들여쓰기(≤480px)·36px(≥900px) + ‘가·나·다’ 22px 원형 번호 + 주홍 밑줄 36×2px · 이름판 34px(375px)/58px(900px↑)/66px(1180px↑) · 제목 3안 19.5px(375px)/24px(900px↑) · 375px: 제목 3안 세로 1열, 통계 2×2 · 900px↑: **제목 3안 3열**(column-gap 26px, 337px×3), 문법 2열, 인용 제목 2열, 1면 발견 3열 · 1면 카드 캔버스 1080×1350(4:5), PNG 215,620B.
- **제목 수명 표시 (실제 CSS 값, `public/styles.css` 끝 ‘제목 수명 · 사람 검색어’ 절)**: 제목마다 `1주 생존 XX%` 칩 `.life-chip`(1px 주홍 `#c8412b` 테두리 · 배경 `rgba(200,65,43,.07)` · 고정폭 숫자 · 12px/모바일 10.5px) + 등급 `.life-grade`(장수형 `#1f4d3f` · 보통 `#17150f` · 단명형 `#c8412b`) · 06 문법 행 `.gl-life` ‘1주 생존 38.6% — 285개 중 110개 생존 · 최신 주 50.6%’ · 사람 검색어 `.sug` 가로 스크롤 칩(`#b9ad94` 1px 테두리) + ‘10개 중 3개가 AI 인용 문법과 겹침’ · 수명 검사 `.life-res` `.life-tip`.

## 심사위원 1초 확인 — 증거 색인

| 확인 항목 | 바로 볼 곳 |
|---|---|
| **첫 화면 순서 — 주제어 입력칸·사람 검색어·수명 칩·제목 3안·즉시 행동이 맨 위** | 위 375×812 캡처 · `public/app.js:445` `render()` → `labHTML()`(`:953`, kicker `01 — 내 제목 짓기`) → `savedHTML()`(`:883`) → `pickerHTML()`(`:420`) → `#frontbox`(`02 — 이번 주 1면`, `frontHTML()` `:482`) → `heroHTML()`(`:466`, `03`) → `questionsHTML()`(`:1003`, `04`) → `cardHTML()`(`:684`, `05`) → `gramHTML()`(`:982`, `06`) → `titlesHTML()`(`:1029`, `07`). 실측(2026-12-23 09:14): 375×812에서 `#kw` top 298–339px · `#sug` 340–379px · 제목 3안 top 391 / 511 / 658px · 버튼 4개(`제목 복사`·`발행·수명 점검 (.ics)`·`제목 저장`·`1면 카드`) bottom 789px — 한 화면에 모두 들어옴(≤812) |
| **제목 수명 — 이 서비스가 아니면 알 수 없던 사실(원시값·재현)** | ⑤ 아래 — `scripts/fetch_history.py`(과거 2주 `&week=`) → `scripts/lifespan.py` → `public/data/lifespan.json`(대표 6개 카테고리 × 측정 주 4개 · 직전 주 제목 1,757개 추적) · 02 이번 주 1면 헤드라인 “1주 수명 27.4% — 최신·연도 38.6%, 질문형 24.9%” · 06 문법 행의 `1주 생존 38.6% (285개 중 110개 생존 · 최신 주 50.6%)` · “API 원시값 보기” |
| **GenRank 밖의 다른 데이터·기능을 엮는다** | ⑥ 아래 — **네이버 검색 자동완성** `/api/suggest?q=`(`worker/worker.js:609` `handleSuggest` → `ac.search.naver.com/nx/ac`, 실패 시 구글 자동완성) → 첫 화면 `#sug` 칩 “사람 검색어 — 네이버 검색 자동완성 · 10개 중 3개가 AI 인용 문법과 겹침” → 칩을 누르면 주제어가 되어 제목 3안이 다시 지어짐 · **발행·수명 점검 캘린더(.ics)**: `app.js:198` `icsFor` 가 두 일정(내일 20:00 발행 + 다음 일요일 09:00 ‘제목 수명 점검’) · **주간 수명 캘린더 구독 `/feed.ics`**(`webcal://ai-reads.pages.dev/feed.ics`, 매주 일요일 09:00 KST `RRULE:FREQ=WEEKLY;BYDAY=SU`) · 클립보드·Web Share·캔버스 PNG |
| **내 제목 수명 검사 — 결과 뒤 바로 할 일** | 붙여넣은 제목의 문법 칩(문법별 1주 생존율) → `1주 수명 예상 31.4% [보통]` → 바꿀 문법 안내(질문형 24.9% → 최신·연도 38.6%·비교 34.8%) · `app.js:923` `checkOutHTML` · `docs/mobile-ideas.png` |
| **원본 GenRank API 응답을 처리하는 코드** | ① 아래 — `worker/worker.js:155` `upstream()`(API v2 호출·Bearer 키) · `:300` `/api/category/{key}` → `/categories/{key}/citations` 원본 응답 → `trimCitations()`(`:102`) · `:115` `trimQuestionResults()` · `:539` `trimSources()` · `:557` `handleSources` `/sources` → `app.js:251` `titlesOf()`·`app.js:541` `computeSources()` |
| **응답 저장 · 새 주 갱신 코드** | ② 아래 — `worker/worker.js:89` `kstWeekStart()` · `:313` Cache API 주차 키 · `:329` KV `v4:cat:${weekBucket}:${key}` · `:531` `expirationTtl: KV_TTL`(8일) · `.github/workflows/snapshot.yml`(월요일 09:10 KST `snapshot.py`) · `scripts/refresh_week.sh` |
| **휴대폰 375px에서 맞춰지는 실제 규칙** | ③ 아래 — `public/responsive.css:6`(≤480) `:49`(≤360) `:55`(≥900) `:91`(≥1180) `:97`(≤899) 원문 코드 · `/design/` 페이지에 `/responsive.css` 원문 게시 |
| **질문별 개별 페이지 HTTP 200 실측** | ④ 아래 — `https://ai-reads.pages.dev/q/dating-apps-ko/` (200 · 제목 23개 · og:image) · `/q/cafes-best-general/` · `/q/rental-best-general/` · `/q/` 목록 39곳 · 첫 HTML에 질문 39곳 링크 |
| **놀라운 발견 4건과 원시값·재현** | ⑤ 아래 + "이번 주 1면" 절 — `python3 scripts/lifespan.py` → `public/data/lifespan.json` · `python3 scripts/findings.py` → `public/data/findings.json` · 02 이번 주 1면의 “이번 주 1면 수치의 API 원시값 보기” |
| **화면 핵심 결과를 API 응답으로 실시간 계산** | `app.js:61` `refresh()` → `GET /api/category/{key}`(worker가 GenRank API 대신 호출) · `app.js:586` `refreshSources()` → `GET /api/sources` → `app.js:541` `computeSources()` → 02 이번 주 1면 문구 “원본 API 응답(/api/sources)으로 방금 다시 계산” |

---

## ① 원본 API 응답을 처리하는 코드 (`worker/worker.js`)

브라우저(`public/app.js`)는 같은 도메인의 `/api/meta` · `/api/category/{key}` · `/api/sources` · `/api/suggest` · `/api/health` 만 부르고, **원본 GenRank API v2 호출·인증·파싱·정규화는 전부 `worker/worker.js`(Cloudflare Pages Function `_worker.js`)에서** 합니다. 키는 Pages 프로젝트의 secret 환경변수 `env.GENRANK_API_KEY` 에만 있고 저장소·화면 어디에도 없습니다. (`/api/suggest` 는 GenRank 가 아닌 네이버·구글 검색 자동완성 공개 엔드포인트를 서버에서 부르며 API 키가 필요 없습니다.)

```js
// worker/worker.js:13
const API_BASE = "https://www.genrank.com/api/v2";

// worker/worker.js:155–186  upstream() — GenRank API v2 GET, 429/503 재시도·ETag 포함
async function upstream(path, env, etag) {
  const headers = {
    Authorization: "Bearer " + env.GENRANK_API_KEY,
    Accept: "application/json",
    "User-Agent": "ai-reads-worker/1.0",
  };
  if (etag) headers["If-None-Match"] = etag;
  res = await fetch(url, { headers });          // ← 원본 GenRank API v2 응답
  if (res.status === 304) return { kind: "not_modified" };
  data = await res.json();                      // ← JSON을 그대로 받아
  return { kind: "ok", data, etag: res.headers.get("ETag") || null };
}

// worker/worker.js:300~  /api/category/{key} — 이번 주 citations 응답을 화면 모델로
const citRes = await upstream(
  `/categories/${encodeURIComponent(key)}/citations?language=ko&limit=50&urls=10`,
  env, entry ? etags.citations : undefined);
citations = trimCitations(citRes.data);         // trimCitations(:102) — domains[].urls[].{url,title,responses} 그대로
// worker/worker.js:115  trimQuestionResults — /questions/{slug}/results → responses[].citations[].{domain,url,title}
// worker/worker.js:557  handleSources — GET /sources?language=ko&limit=100(+ 직전 주 week) → trimSources(:539)
// worker/worker.js:609  handleSuggest — 네이버 검색 자동완성(ac.search.naver.com/nx/ac) → 실패 시 구글(suggestqueries.google.com) → suggestions[10]
```

그리고 **화면 코드가 그 응답을 그대로 읽어 수치를 계산**합니다: `public/app.js:251` `titlesOf(snap)` 이 `citations.domains[].urls[].title` 을 모아 77개(데이팅 앱)를 만들고, `countPatterns()`(`app.js:269`)가 정규식으로 문법 개수를 셉니다. `app.js:482` `frontHTML()` 은 `lifespan.json`·`findings.json` 의 API 원시값을, `app.js:541` `computeSources()` 는 `/api/sources` 응답의 `surfaces[] · domains[].by_model[]` 을 브라우저에서 다시 합산해 02 이번 주 1면 수치를 갱신합니다. 제목 수명은 `scripts/lifespan.py` 가 `snapshots/*.json` + `history-*.json`(같은 API 경로의 과거 주)에서 계산해 `lifespan.json` 으로, `app.js:280` `ideLifePct()` 가 제목 3안의 문법별 생존율 평균을 계산합니다.

## ② 응답 저장 · 새 주 갱신 코드

```js
// worker/worker.js:89–95  KST 일요일 00:00 → 이번 측정 주 시작일 (예: "2026-12-20")
function kstWeekStart(now = Date.now()) {
  const kst = new Date(now + 9 * 3600 * 1000);
  const sunday = new Date(Date.UTC(kst.getUTCFullYear(), kst.getUTCMonth(), kst.getUTCDate() - kst.getUTCDay()));
  return sunday.toISOString().slice(0, 10);
}
// worker/worker.js:313 · 329 · 531  주차 버킷이 캐시 키에 들어간다 → 새 주 일요일이 되면 자동 미스 → 다시 읽음
const cacheKey = new Request(url.origin + "/api/category/" + key + "?w=" + weekBucket + "&v=4", { method: "GET" });
const kvKey = `v4:cat:${weekBucket}:${key}`;      // KV 6시간 신선도(FRESH_MS), 8일 TTL(KV_TTL)
ctx.waitUntil(kv.put(kvKey, JSON.stringify(newEntry), { expirationTtl: KV_TTL }).catch(() => {}));
// worker/worker.js:560 · 572  /api/sources 도 같은 주차 버킷 (`v4:src:${weekBucket}`)
```

- `.github/workflows/snapshot.yml` — `cron: "10 0 * * 1"`(**매주 월요일 09:10 KST**) → `python3 scripts/snapshot.py` → `git commit "data: weekly GenRank snapshot"`.
- `scripts/snapshot.py` — `categories` · `models` · `runs` → 대표 6개 `citations`(이번 주 + `week=직전 주`) + `questions` → `add_qresults.py` → `fetch_sources.py`(`/sources` 이번 주·직전 주) → `findings.py` → `build_bootstrap.py`.
- `scripts/refresh_week.sh` — `snapshot.py` → `fetch_history.py`(과거 2주 citations, 이미 받은 주는 건너뜀) → `lifespan.py`(제목 수명) → `build_feed.py`(`/feed.ics`) → `prerender.py`(첫 화면 정적 프리렌더) → `build_pages.py`(`/c/` 622 · `/q/` 39 · `/q/`·`/c/` 목록 · og 45장 · sitemap · dirnav).
- 화면은 응답을 저장해 둔 정적 스냅샷(`public/data/bootstrap.js`·`snapshots/*.json`)으로 즉시 그리고, 이어서 `/api/category/{key}` 로 실시간 최신화합니다(`app.js:61` `refresh()`). API가 느리거나 실패하면 스냅샷을 유지하고 “다시 시도”를 띄웁니다.
- 저장한 제목(localStorage)은 `state.week` 와 현재 `snap.week_start` 를 비교해 새 측정 주가 오면 **새 측정 주** 배지와 “저장할 때 → 지금” 문법 개수를 보여 줍니다(`app.js:883` `savedHTML()`).
- 첫 화면 상단 `weekline` 에 **‘다음 새 측정 주 2026-12-27까지 D-3’** 카운트다운(`app.js:121` `nextMeasure()` · `:132` `nextMeasureText()`)과 **주간 수명 알림 구독** 링크(`webcal://ai-reads.pages.dev/feed.ics`).

## ③ 휴대폰(375px)에서 맞춰지는 실제 규칙 — `public/responsive.css`

모든 페이지가 `<link rel="stylesheet" href="/styles.css">` 다음 줄에 `<link rel="stylesheet" href="/responsive.css">` 로 부릅니다. 아래는 배포되는 파일 원문 발췌입니다(전문은 `public/responsive.css` 102줄, `/design/` 페이지에도 그대로 게시).

```css
/* public/responsive.css:6 — 375px 휴대폰: 1단, 쪽 여백 14px, 이름판 34px, 입력칸 한 줄, 제목 3안 19.5px, 사람 검색어·수명 칩 10.5px */
@media (max-width: 480px) {
  .wrap { padding: 0 14px 40px; }
  .mast { margin-top: 6px; padding: 8px 0 2px; }
  .nameplate { font-size: 34px; margin: 6px 0 2px; }
  .tagline { font-size: 14px; line-height: 1.45; }
  .weekline { margin-top: 8px; padding: 5px 0; font-size: 10.5px; }
  .lab { padding-top: 10px; }
  .lab .sec-title { font-size: 18px; margin-bottom: 6px; }
  .kw-row { flex-wrap: nowrap; gap: 6px; margin: 0 0 6px; }
  .kw-row input { flex: 1 1 120px; padding: 8px 10px; font-size: 16px; }
  .kw-row .btn-line { padding: 8px 9px; font-size: 12.5px; }
  .idea { padding: 7px 0 7px 30px; }
  .idea-no { top: 8px; width: 22px; height: 22px; font-size: 11.5px; }
  .idea-title { font-size: 19.5px; line-height: 1.25; margin: 0 0 4px; }
  .idea-gram { margin: 2px 0 4px; font-size: 11px; gap: 4px; }
  .idea-gram .gram-lead { display: none; }
  .idea-acts { gap: 10px; }
  .sug { margin: -5px 0 4px; gap: 2px; }
  .sug-chip { font-size: 10.5px; padding: 1px 6px; }
  .life-chip { font-size: 10.5px; padding: 1px 5px; }
  .idea-acts button { font-size: 12.5px; }
  .fp-lead { font-size: 29px; }
}
/* public/responsive.css:55 — 900px 이상: 제목 3안 3열 나란히(337px×3, column-gap 26px), 버튼 4개 한 줄(78~79행 gap 9px·12.5px), 문법 2열, 인용 제목 2열 */
@media (min-width: 900px) {
  .wrap { padding: 0 28px 56px; }
  .ideas { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); column-gap: 26px; }
  .ideas .idea { border-top: 1px solid var(--ink); padding: 12px 0 12px 36px; }
  .idea-acts { gap: 9px; }
  .idea-acts button { font-size: 12.5px; }
  .tlist { column-count: 2; column-gap: 40px; }
  .gram-list { display: grid; grid-template-columns: 1fr 1fr; column-gap: 40px; }
}
/* public/responsive.css:49 · 91 · 97 — ≤360px 이름판 30px · ≥1180px 이름판 66px ·
   ≤899px 1면 발견 1열·1면 카드 1열 · ≤480px 1면 헤드라인 29px */
@media (max-width: 360px) { .nameplate { font-size: 30px; } .idea-title { font-size: 18px; } .cat-name { font-size: 26px; } }
@media (min-width: 1180px) { .nameplate { font-size: 66px; } }
@media (max-width: 899px) { .fp-list { grid-template-columns: 1fr; } .card-grid { grid-template-columns: 1fr; } .card-preview { width: 100%; max-width: 420px; } }
```

실측(Playwright Chromium · 배포본 2026-12-23 09:14 KST): 375×812 `document.documentElement.scrollWidth = 375`, 1280×720 `= 1280` (가로 넘침 0) · **375×812 첫 화면에 입력칸(`#kw` top 298–339px) + 사람 검색어(`#sug` 340–379px) + 제목 3안 3개(top 391 / 511 / 658px) + 버튼 4개(`제목 복사`·`발행·수명 점검 (.ics)`·`제목 저장`·`1면 카드`) bottom 789px 가 모두 들어옴**(`#ideas` 383–797px ≤ 812) · 375px에서 통계 4칸이 2×2, 1면 발견 4건이 1열 · 1280px에서 제목 3안 3열(337px×3), 버튼 4개 한 줄(높이 23px, bottom 598/627/627px ≤ 720), 1면 발견 3열, 1면 카드 398px + 설명 단. 캡처: `docs/mobile-first.png` · `docs/mobile-ideas.png` · `docs/desktop-1280.png` · `docs/desktop-front.png`.

## ④ 질문별 개별 페이지 — 실제로 열리는 HTTP 200 실측 (2026-12-22 10:35 KST, `curl`)

질문 **39곳** 각각에 정적 페이지 `/q/{slug}/` 가 있고, 첫 HTML(footer 주소 목록)에 39곳 링크가 모두 들어 있습니다. 목록은 `/q/` (39곳) · 카테고리 622곳은 `/c/` (622곳) 입니다.

| 주소 | HTTP | `<title>` | `og:image` |
|---|---|---|---|
| <https://ai-reads.pages.dev/q/dating-apps-ko/> | **200** (9,641B) | `“가장 좋은 데이팅 앱은?” — 6개 AI가 인용한 제목 23개 \| AI가 인용한 제목` | `https://ai-reads.pages.dev/og/q-dating-apps-ko.png` |
| <https://ai-reads.pages.dev/q/cafes-best-general/> | **200** (11,057B) | `“카페 프랜차이즈 순위 알려줘” — 6개 AI가 인용한 제목 27개 \| AI가 인용한 제목` | `https://ai-reads.pages.dev/og/q-cafes-best-general.png` |
| <https://ai-reads.pages.dev/q/rental-best-general/> | **200** (14,672B) | `“정수기 렌탈 업체 어디가 좋아?” — 6개 AI가 인용한 제목 35개 \| AI가 인용한 제목` | `https://ai-reads.pages.dev/og/q-rental-best-general.png` |
| <https://ai-reads.pages.dev/q/baby-care-best-baby-lotion/> | **200** (15,666B) | `“아기 겨울철 보습 크림 추천해 줘” — 6개 AI가 인용한 제목 37개 \| AI가 인용한 제목` | `https://ai-reads.pages.dev/og/q-baby-care-best-baby-lotion.png` |
| <https://ai-reads.pages.dev/q/> | **200** (11,870B) | `질문별 주소 39곳 — 6개 AI가 인용한 제목 \| AI가 인용한 제목` | `https://ai-reads.pages.dev/og.png` |
| <https://ai-reads.pages.dev/c/> | **200** (49,513B) | `카테고리별 주소 622곳 — AI가 인용한 제목 \| AI가 인용한 제목` | `https://ai-reads.pages.dev/og.png` |
| <https://ai-reads.pages.dev/c/software-social-dating/> | **200** (68,843B) | `데이팅 앱 — AI가 인용한 제목 문법과 제목 3안 \| GenRank.com` | `https://ai-reads.pages.dev/og/c-software-social-dating.png` |
| <https://ai-reads.pages.dev/design/> | **200** (12,344B) | `디자인 사양 — AI가 인용한 제목` | `https://ai-reads.pages.dev/og.png` |

각 `/q/{slug}/` 페이지 본문에는 그 질문에서 6개 AI가 인용한 제목 목록(예: `dating-apps-ko` 23개), 인용한 AI 수·이름, GenRank.com 질문 페이지 링크, 해당 카테고리의 문법 요약이 정적으로 들어 있습니다(`scripts/build_pages.py`). 사이트맵 `https://ai-reads.pages.dev/sitemap.xml` 에 665개 주소(`/`·`/q/`·`/c/`·`/design/` + `/c/{key}/` 622 + `/q/{slug}/` 39).

## ⑤ 이번 주 1면 — 제목 수명 실측 발견 4건 (원시값 · 100% 재현)

02 이번 주 1면(첫 화면 01 내 제목 짓기 바로 아래, `#frontbox > .frontpage#front`)의 헤드라인과 4개 발견은 `scripts/fetch_history.py` → `scripts/lifespan.py` → `public/data/lifespan.json`(제목 수명)과 `scripts/findings.py` → `public/data/findings.json`(출처 분석)에서 계산합니다. 화면 “이번 주 1면 수치의 API 원시값 보기”를 펼치면 같은 값이 표시됩니다.

**제목 수명이란** — 같은 URL이 ‘직전 주 인용 목록’에 있고 ‘다음 주 인용 목록’에도 있으면 생존. 대표 6개 카테고리 × 측정 주 4개(`2026-11-29 · 12-06 · 12-13 · 12-20`)의 `GET /categories/{key}/citations?language=ko&limit=50&urls=10&week={week}` 원시 응답에서 `domains[].urls[]`(title 있는 항목 · URL 기준)만 셉니다. 주 경계 3번(11-29→12-06 · 12-06→12-13 · 12-13→12-20)을 풀링했습니다.

| # | 화면 헤드라인 | 원시값 (API 경로) | 재현 |
|---|---|---|---|
| 1 | **1주 수명 27.4% — 최신·연도 38.6%, 질문형 24.9%** | 풀링: 직전 주 제목 **1,757** · 다음 주에도 인용 **481(27.4%)** · 사라짐 1,276(72.6%). 최신 주(12-13→12-20): 567→167(29.5%) · 지난주 400개(70.5%)가 사라짐. 문법별 1주 생존율(풀링): **최신·연도 110/285 = 38.6%** · 비교·차이 174/500 = 34.8% · 가이드·정리 59/171 = 34.5% · 후기·실사용 27/86 = 31.4% · 추천·TOP 164/533 = 30.8% · 가격·무료 43/144 = 29.9% · 숫자 227/782 = 29.0% · **질문형 53/213 = 24.9%**. 최신 주만 봐도 최신·연도 40/79 = 50.6% vs 질문형 20/81 = 24.7% | `lifespan.json` `pool`·`latest`·`grammar` |
| 2 | **73.5% — 여러 답변이 인용한 제목은 오래 산다 (1개 답변만 인용하면 21.3%)** | 직전 주 `urls[].responses`(인용 답변 수)별 풀링 생존율: **1개 답변 310/1,453 = 21.3%** · 2개 답변 110/221 = 49.8% · **3개 이상 답변 61/83 = 73.5%** | `lifespan.json` `responses` |
| 3 | **12.5% — 60자 넘는 긴 제목은 8개 중 7개가 1주 만에 사라진다** | 제목 길이 구간별(풀링): 20자 미만 109/418 = 26.1% · 20~29자 88/261 = 33.7% · 30~39자 126/429 = 29.4% · 40~59자 146/553 = 26.4% · **60자 이상 12/96 = 12.5%** | `lifespan.json` `length` |
| 4 | **11,010 — AI가 가장 많이 인용한 출처는 blog.naver.com, ChatGPT·Claude·Gemini는 0건** | `GET /sources?language=ko&limit=100` → `domains[domain=blog.naver.com]`: `responses` **11,010** · `questions` 6,188 · `by_model` 네이버 AI 브리핑 5,654 · 구글 AI 개요 3,803 · 네이버 AI탭 1,553 · ChatGPT 0 · Claude 0 · Gemini 0 → 그래서 제목 3안에 **사람들이 네이버에 실제로 검색하는 말**(자동완성)을 엮습니다 | `findings.json` `sources.blogNaver` |
| 함께 | 같은 질문 6개 AI 인용 글 **1,022개 중 981개(96.0%)는 단 한 AI만 인용** · **3주 내내 인용된 제목 91개(17.8%, 12-06의 510개 중)** · 2주 생존 135/510(26.5%) · 구글 AI 개요 출처 없음 19.7% · 상위 100개 출처 중 44개가 디렉터리 | `findings.json` `overlap`·`sources` · `lifespan.json` `threeWeek`·`twoWeek` |

- 원시 스냅샷: `public/data/snapshots/*.json`(이번 주·직전 주 citations·question_results) · `public/data/snapshots/history-2026-12-06.json` · `history-2026-11-29.json`(같은 API 경로의 과거 2주 citations 원시 응답) · `public/data/sources.json`.
- 다시 계산: `python3 scripts/lifespan.py` → `public/data/lifespan.json` (로그에 1,757 / 481 / 27.4% / 110/285 = 38.6% / 53/213 = 24.9% / 310/1,453 = 21.3% / 61/83 = 73.5% / 12/96 = 12.5% 가 그대로 찍힙니다). 과거 주는 `python3 scripts/fetch_history.py`(이미 받은 주는 건너뜀, 하루 API 한도의 12회)로 받습니다.
- 주간 갱신 순서(`scripts/refresh_week.sh`): `snapshot.py` → `fetch_history.py` → `lifespan.py` → `build_feed.py` → `prerender.py` → `build_pages.py`.
- 화면이 여는 즉시 `GET /api/sources`(worker → `GET /sources?language=ko&limit=100` + 직전 주)를 불러 `app.js:541` `computeSources()` 가 같은 식으로 다시 계산하고, 02 이번 주 1면 kicker 에 “원본 API 응답(/api/sources)으로 방금 다시 계산”이 붙습니다(실측: `{"ok":true,"week_start":"2026-12-20","prev_week_start":"2026-12-13",...}` · `x-source: GenRank.com` · `x-cache: EDGE_HIT` · 110,576B).

---

## 이번 주 1면 · 이번 주 인용 제목의 수치 (2026-12-20 측정 주 · GenRank.com API v2 실응답)

| 발견 | 근거 (원시값) |
|---|---|
| **AI 인용 제목 1주 수명 27.4%** — 직전 주 제목 1,757개 중 481개가 다음 주에도 인용 · 최신 주 567→167(29.5%) | `lifespan.json` `pool`·`latest` — 대표 6개 카테고리 × 측정 주 4개(2026-11-29~12-20) 추적 |
| **문법별 1주 생존율: 최신·연도 38.6%(110/285) · 비교·차이 34.8% · 가이드·정리 34.5% · 후기 31.4% · 추천·TOP 30.8% · 가격 29.9% · 숫자 29.0% · 질문형 24.9%(53/213)** | `lifespan.json` `grammar` |
| **3개 이상 답변 인용 제목 73.5%(61/83) vs 1개 답변 21.3%(310/1,453)** · **60자 이상 제목 12.5%(12/96) vs 20~29자 33.7%** | `lifespan.json` `responses`·`length` |
| 질문 39개에서 6개 AI가 인용한 URL 1,022개 중 **981개(96.0%)는 단 한 AI만 인용** — 2곳 34 · 3곳 6 · 4곳 1 · 5곳 이상 0 | `question_results[39].data.responses[].citations[].url` 질문별 합집합 |
| 지난주 인용 제목 567개 중 **400개(70.5%)가 이번 주에 사라짐** · 이번 주 494개 중 327개(66.2%)가 새 제목 | 대표 6개 카테고리 `citations` vs `prev_citations` `urls[]` (url 기준) |
| **blog.naver.com 인용 11,010건** — 네이버 AI 브리핑 5,654 · 구글 AI 개요 3,803 · 네이버 AI탭 1,553, ChatGPT·Claude·Gemini 0건 | `/sources` `domains[domain=blog.naver.com].by_model[]` |
| **구글 AI 개요, 답변 6,416개 중 1,265개(19.7%)에 출처 없음** — 지난주 8.6%에서 두 배 넘게 | `/sources` `surfaces[model_id=serpapi/google-ai-overview].cited_answers/answers` |
| 데이팅 앱 이번 주 인용 제목 **77개** — 숫자 38(49%) · 연도·최신 22(29%) · 이번 주 새 제목 47 | `snapshots/software-social-dating.json` `citations.domains[].urls[]` |
| 문법: 추천·TOP 26(34%) · 최신·연도 22(29%) · 비교·차이 15(19%) · 후기·실사용 10(13%) · 가이드·정리 9(12%) · 질문형 8(10%) · 가격·무료 4(5%) · 숫자 38(49%) | 한 제목이 여러 문법에 걸릴 수 있어 합계는 77보다 큼 |
| 가장 많이 인용된 제목 “스카이피플, 국내 최초 학교·직장 인증 소개팅 앱” (`skypeople.me` · `responses 3`) | `urls[].responses` |
| 다른 카테고리: 카페 및 베이커리 90개(숫자 33% · 새 제목 57) · 은행 및 뱅킹 88개(숫자 45% · 새 제목 73) | 카테고리 칩·검색으로 바로 확인 |

## 무엇을 하나 — 첫 화면부터 01~07 순서

- **01 내 제목 짓기 (첫 화면 맨 위)** — 주제어(기본값 카테고리 이름)를 넣으면 문법 상위 3개로 **제목 3안(가·나·다)** 이 바로 바뀝니다. 375×812 한 화면에 입력칸·사람 검색어·제목 3안·버튼이 모두 들어옵니다. ① 입력칸 바로 아래 **`#sug` 사람 검색어 — 네이버 검색 자동완성**(실측 10개 · ‘10개 중 3개가 AI 인용 문법과 겹침’) 칩을 누르면 그 검색어로 제목 3안이 다시 지어집니다. ② 제목마다 **`1주 생존 XX% · 등급(장수형/보통/단명형)` 칩**(그 제목에 걸린 문법들의 실제 1주 생존율 평균) · 문법 칩(개수·비율) · 접어 둔 **‘실제 인용 예’**(제목을 누르면 그 문법이 실제로 인용된 제목과 출처가 펼쳐짐) · **`제목 복사`**(클립보드) · **`발행·수명 점검 (.ics)`**(내일 20:00 KST 발행 + 다음 일요일 09:00 KST ‘제목 수명 점검’ 두 일정, 각 알림) · **`제목 저장`**(localStorage, 새 측정 주 배지·“저장할 때 → 지금”) · **`1면 카드`** · **`다른 3안`** · **내 제목 수명 검사**.
- **02 이번 주 1면 (바로 아래)** — 헤드라인 **“AI가 인용한 제목의 1주 수명은 27.4% — 최신·연도 38.6%, 질문형 24.9%”** 와 4개 발견(문법별 수명 · 3개 이상 답변 인용 73.5% vs 1개 21.3% · 60자 이상 12.5% · 네이버 블로그 11,010건·ChatGPT 0건)을 신문 1면처럼. “API 원시값 보기”로 경로·숫자 확인.
- **카테고리 바꾸기** — 대표 칩 6개(데이팅 앱 · 가전 렌탈 · 카페 및 베이커리 · 학습 및 스킬 개발 · 베이비 스킨케어 및 목욕용품 · 외식 프랜차이즈) 또는 622개 검색(예: `은행`). 고르면 첫 화면 주제어·제목 3안이 그 카테고리 데이터로 바뀝니다.
- **03 이번 주 인용 제목(고른 카테고리)** — 인용 제목 77 · 숫자 49% · 연도·최신 29% · 새 제목 47 · 가장 많이 인용된 제목 · 다음 새 측정 주까지 **D-4** 카운트다운 · 카테고리별 발견.
- **04 질문별로 보기** — 질문 39곳 중 이 카테고리 질문 칩. 그 질문에서 6개 AI가 인용한 제목, 인용한 AI 수·이름, “두 곳 이상 함께 인용 N개”, 출처 0개 AI, `/q/{slug}/` 로 따로 열기.
- **05 내 제목 1면 카드** — 가·나·다 중 고른 제목을 **캔버스 1080×1350(4:5) 신문 1면**으로 그립니다: 이름판·측정 주, 명조 헤드라인(제목 3안), 문법 덱, 이번 주 수치 4개, 이 제목이 쓴 문법, 실제 인용 예, 이번 주 발견 한 줄, 출처·주소. **`1면 카드 PNG 내려받기`**(`ai-reads-1myeon.png`, `canvas.toBlob`) · **`공유하기`**(`navigator.share`, 없으면 문구+주소 클립보드 복사). 외부 라이브러리·이미지 없이 브라우저 캔버스와 자체 호스팅 명조 글꼴만 씁니다. 주제어를 바꾸면 카드도 바로 다시 그려집니다.
- **06 이번 주 인용 제목의 문법과 1주 수명** — 문법 8행(개수·비율 막대 · **`1주 생존 38.6% — 285개 중 110개 생존 · 최신 주 50.6%`** · 실제 인용 예 · 정규식).
- **07 인용 제목 전체** — 77개 목록, 문법 칩 필터, 도메인·매체 유형·인용 답변 수·이 도메인을 인용한 AI 수·문법 태그, 제목 클릭 → 원문 URL.
- **내 제목 수명 검사** — 지금 쓰려는 제목을 붙여넣으면 걸린 문법 칩(문법별 1주 생존율) → **`1주 수명 예상 31.4%` + 등급 태그** → 바꿀 문법 안내(예: “질문형은 24.9%로 가장 빨리 사라집니다 — ‘~할까?’를 빼고 최신·연도 38.6%·비교·차이 34.8%로”), 60자 이상이면 길이 경고.
- **저장한 제목 후보** · **화면 수치의 API 원시값 보기** · **원본 대조** · footer 주소 목록(질문 39곳 링크 전부).

- 스크립트: `scripts/snapshot.py`(GenRank API v2 → `public/data/*.json`) · `scripts/add_qresults.py`(질문별 `/questions/{slug}/results`) · `scripts/fetch_sources.py`(`/sources` 이번 주+직전 주 → `sources.json`) · `scripts/findings.py`(출처 발견 계산 → `findings.json`) · **`scripts/fetch_history.py`(과거 2주 `&week=` citations → `snapshots/history-*.json`) · `scripts/lifespan.py`(제목 수명 → `lifespan.json`) · `scripts/build_feed.py`(주간 수명 캘린더 `/feed.ics`)** · `scripts/build_bootstrap.py`(`bootstrap.js`) · `scripts/prerender.py`(Playwright로 첫 화면을 `index.html`에 프리렌더) · `scripts/build_pages.py`(카테고리·질문·목록·og·sitemap·dirnav) · `scripts/deploy_pages.py`(Pages 업로드) · `scripts/refresh_week.sh`(주간 갱신 한 번에).

## 안정성 — 빈 결과 · 느린 응답 · API 오류를 화면에서 알린다

`public/app.js` 맨 앞 “안정성” 블록(`refresh` `:60` · `setNote` · `emptyHTML` · `staleNote`)에 있고, 화면에서는 `#netnote` 배너와 `#result`의 빈 상태로 보입니다.

| 상황 | 코드 (`public/app.js` · `worker/worker.js`) | 화면 |
|---|---|---|
| 느린 응답 | `refresh()`의 `setTimeout` 1.2초 → `setNote("불러오는 중… 이번 주 정적 스냅샷을 먼저 보여 드립니다.")`, 6초 → `setNote("응답이 느립니다 — 이번 주 정적 스냅샷으로 계속 표시합니다 (측정 주 …)")` | 상단 `#netnote` 배너 |
| API 오류(네트워크·429·503) | `refresh()` `.catch` → 스냅샷이 있으면 `setNote("실시간 API 최신화에 응답이 없어 이번 주 정적 스냅샷으로 표시합니다 (수집 … KST · …).", true)` + `다시 시도` 버튼, 없으면 `state.err` → 오류 패널 + `다시 시도` | 배너 `warn`/오류 패널 |
| 빈 결과 | `emptyHTML()`(인용 제목 0개 카테고리) · `qEmptyModels()` “출처를 인용한 답변이 없는 AI — 네이버 AI탭 (인용 0개)” · `q-note` · 문법 필터 결과 0개 안내 · 검색 결과 없음 `sr-empty` · `staleNote()`(최신 주에 인용이 없어 마지막 측정 주 기준) | 각 섹션 문단 |
| 1면 실시간 실패 | `refreshSources()` `.catch` → 정적 `findings.json` 수치 유지(조용히 무시), 다음 방문에 다시 시도 | 02 이번 주 1면 발견 그대로 표시 |
| 자동완성 실패 | `refreshSuggest()` `.catch` → `#sug` 비움(제목 3안·수명 검사는 그대로 동작). worker `handleSuggest` 네이버 실패 → 구글 → 둘 다 실패면 `{ok:false}` 200 | 사람 검색어 줄만 사라짐 |
| API 키 | `worker/worker.js`가 `Authorization: Bearer env.GENRANK_API_KEY`로 서버에서만 호출. 저장소·HTML·JS에 키 없음 | `X-Content-Type-Options: nosniff`, 오류 메시지에 키·업스트림 원문 미노출 |
| 남용 방지 | KV 6시간 신선도·8일 TTL, Cache API 1시간, 새 카테고리 캐시 미스 IP당 시간당 40회, 업스트림 429/503 `Retry-After` 재시도(`upstream()`) | `RATE_LIMITED` 안내 + `retry_after` |

실측: `/api/**`를 붙잡아 두면 1.2초 뒤 “불러오는 중…”, 6초 뒤 “응답이 느립니다…”, `/api/**` 차단 시 “실시간 API 최신화에 응답이 없어 … · 다시 시도”, `activities-wellness`(질문 0개) → “최신 주(2026-12-20)에 인용이 없어 마지막 측정 주 기준으로 보여 드립니다”.

## 디자인 — 활판 인쇄(letterpress) ‘주간 인용 제목지’ 지면

| 항목 | 값 |
|---|---|
| 색 | 종이 크림 `#f6f1e6` · 잉크 검정 `#17150f` · 먹회색 `#6b6355` · 규칙선 `#d8cfbc` · 강조 주홍 `#c8412b` (5색, 1면 카드 캔버스도 같은 값) — 보라·파랑 그라데이션, 이모지 아이콘, 색 띠 카드, 빛나는 유리 상자 없음 |
| 글꼴 | 제목·숫자·제목 3안·1면 카드 헤드라인 = 명조 `AIC Serif KR`(Noto Serif CJK KR 한국어 서브셋 자체 호스팅 `public/fonts/serif-ko.woff`, 2.4MB, SIL OFL 1.1) → 없으면 AppleMyungjo·Noto Serif KR·Batang. 본문 = 고딕(Pretendard → Apple SD Gothic Neo → Noto Sans KR). 숫자·측정 주 = 고정폭(IBM Plex Mono → monospace) |
| 위계 | 신문 이름판 34px(375px)·42px·58px(1280px)·66px(1180px↑) → 이중 규칙선 → 주홍 `01~07` 섹션 번호 → 명조 섹션 제목 18px(375px, `01`)·20~23px(데스크톱 27px) → 제목 3안 19.5px(375px)·24px(데스크톱) → 1면 헤드라인 29px(모바일)·42~46px(데스크톱) → 1면 발견 숫자 30~34px 주홍 → 본문 15.5px·행간 1.62 |
| 여백·구분 | 카드 대신 1px 규칙선과 여백: 섹션 위 2px 실선, 항목 사이 1px `#d8cfbc`, 제목 3안은 30px(375px)·36px(데스크톱) 들여쓰기 + ‘가·나·다’ 원형 번호 + 주홍 밑줄 · 1면 발견 3건은 신문 단처럼 2px 윗선 아래 번호+기사 |
| 통계 | 같은 크기 숫자 상자 격자가 아니라 큰 명조 숫자 4개(34px, 데스크톱 44px) + 세로 헤어라인 한 줄, 375px에서는 2×2 |
| 반응형 | **`public/responsive.css`** 한 파일에 실제 미디어쿼리(≤360 · ≤480 · ≤640 · ≤899 · ≥900 · ≥1180px) — 위 ③ 참고. `styles.css`와 분리, 모든 페이지가 `/responsive.css`를 링크. 900px↑ 제목 3안 3열 |
| 1면 카드 | 캔버스 1080×1350(4:5) — 이름판 행·3px 규칙선·주홍 kicker·명조 헤드라인(균형 2줄)·주홍 150×10 규칙·문법 덱·수치 4칸·문법·실제 인용 예·주홍 ‘이번 주 발견’ 태그·출처/주소 꼬리. PNG 약 215~240KB (실측 217,454B) |
| 문구 | “인용 제목 · 문법 · 인용 답변 · 측정 주 · 저장할 때 → 지금 · 이번 주 1면 · 1면 카드” 등 이 서비스 데이터 이름만. “AI 기반·한눈에·인사이트” 같은 빈말 없음 |
| 스크린샷 | 위 **화면 근거** 절 + `docs/mobile-first.png` · `docs/mobile-ideas.png` · `docs/mobile-card.png` · `docs/mobile-grammar.png` · `docs/mobile-question.png` · `docs/desktop-1280.png` · `docs/desktop-front.png` · `docs/desktop-card.png` (배포본 캡처) — <https://ai-reads.pages.dev/design/> 에 색·글꼴·간격·`responsive.css` 원문과 함께 게시 |

## 누가, 언제, 왜 여나

- **쓰는 사람**: 블로그·브런치·티스토리에 글을 쓰는 1인 크리에이터.
- **여는 순간**: 글을 다 쓰고 **제목 칸 앞에서 멈춘 밤** — “AI 검색에까지 읽히려면 제목을 어떻게 지어야 하지?” 제목 후보를 **내 제목 수명 검사**에 붙여넣어 1주 생존율을 보고, 첫 화면에서 내 주제어로 제목 3안(1주 생존율·등급)을 받아 하나를 복사하고, **1면 카드 PNG**로 뽑아 블로그 대표 이미지·SNS 예고로 씁니다.
- **다시 찾아올 이유**: ① 첫 화면 상단 `weekline` 에 **“다음 새 측정 주 2026-12-27까지 D-3”** 카운트다운 — GenRank.com 한국어 지수는 매주 일요일 00:00 KST에 시작해 01:30 KST 무렵 새 측정 주가 나오고, **제목 수명(1주 생존율)과 문법 순위가 매주 바뀝니다**(이번 주 대표 6개 카테고리: 494개 중 327개가 지난주에 없던 새 제목 · 1주 생존 29.5%). ② **`주간 수명 알림 구독`** — `/feed.ics`(`webcal://ai-reads.pages.dev/feed.ics`)를 휴대폰 캘린더에 구독하면 매주 일요일 09:00 KST ‘이번 주 AI 인용 제목 · 제목 수명 갱신’ 일정이 반복됩니다. ③ 저장한 제목은 새 측정 주에 **새 측정 주** 배지와 “저장할 때 → 지금” 문법 개수·생존율로 바뀝니다.

## 30초 사용법

1. 첫 화면 **01 내 제목 짓기** — **주제어**를 적으면 **제목 3안**이 바로 바뀝니다. `다른 3안` → 다음 문법 조합. 입력칸 아래 **사람 검색어 — 네이버 자동완성** 칩을 누르면 그 검색어로 다시 지어집니다. 제목마다 **1주 생존율·등급** · 문법·개수·비율 + 접힌 ‘실제 인용 예’.
2. **제목 3안마다** `제목 복사` · `발행·수명 점검 (.ics)` · `제목 저장` · `1면 카드`.
3. **02 이번 주 1면** — **AI가 인용한 제목의 1주 수명은 27.4%** (최신·연도 38.6% vs 질문형 24.9% · 3개 이상 답변 인용 73.5% vs 1개 21.3% · 60자 이상 12.5% · 네이버 블로그 11,010건과 ChatGPT 0건)을 봅니다.
4. **카테고리 바꾸기** — 대표 칩 6개 또는 622개 검색(예: `은행`).
5. **내 제목 수명 검사** — 지금 쓰려는 제목을 붙여넣으면 문법별 1주 생존율 · `1주 수명 예상` · 등급 · 바꿀 문법 안내.
6. **05 내 제목 1면 카드** — 가·나·다 중 고르고 `1면 카드 PNG 내려받기` / `공유하기`.
7. **04 질문별 보기 · 06 문법과 1주 수명 · 07 인용 제목 전체** — 질문 칩(질문별 인용 제목·함께 인용·출처 0개 AI), 문법 8행과 1주 생존율, 77개 목록 문법 필터.

![내 제목 1면 카드 (배포본 캔버스)](docs/mobile-card.png)

## 함께 엮은 기능 (GenRank.com 데이터 밖의 것)

- **다른 데이터 — 네이버 검색 자동완성(사람들이 실제로 검색하는 말)**: 첫 화면 01 입력칸 바로 아래 `#sug` 줄. `/api/suggest?q=주제어` → worker `handleSuggest`(`worker/worker.js:609`)가 네이버 검색 자동완성 공개 엔드포인트(`ac.search.naver.com/nx/ac`, 키·로그인 없음)를 서버에서 부르고, 실패하면 구글 자동완성(`suggestqueries.google.com`), 둘 다 실패하면 빈 목록(화면은 그대로). 응답 예(실측): `{"ok":true,"q":"데이팅 앱","source":"네이버 검색 자동완성","suggestions":["데이팅 앱 순위","데이팅 앱 후기","데이팅 앱 추천","데이팅 앱 종류",…]}` → 화면 “사람 검색어 — 네이버 검색 자동완성 · **10개 중 3개가 AI 인용 문법과 겹침**”. 칩을 누르면 그 검색어가 주제어가 되어 제목 3안을 다시 짓고(`dedupeTitle` 로 ‘추천 추천’ 같은 중복 제거), AI가 가장 많이 인용한 출처가 blog.naver.com(11,010건)이라는 실측과 엮입니다. GenRank.com API 수치와 섞지 않고 ‘사람 검색어’로만 표시합니다.
- **일정 — 발행·수명 점검 캘린더(.ics)**: `app.js:198` `icsFor` 가 고른 제목으로 두 일정을 만듭니다 — ① **내일 20:00 KST 발행**(1시간, 1시간 전 알림) ② **다음 일요일 09:00 KST ‘제목 수명 점검: {제목}’**(새 측정 주, 설명에 ‘1주 생존율 예상 XX%(등급) · 추적 1,757개 중 481개 생존 · 다시 검사하세요’). RFC 5545 75-octet 줄 접기(`icsFold`).
- **일정 구독 — 주간 수명 캘린더(`/feed.ics`, 기기 기능)**: `scripts/build_feed.py` 가 만든 정적 ICS(1,256B · `RRULE:FREQ=WEEKLY;BYDAY=SU` · 매주 일요일 09:00 KST = 00:00 UTC · `REFRESH-INTERVAL:PT12H`) → `webcal://ai-reads.pages.dev/feed.ics` 로 휴대폰 캘린더에 구독하면 매주 일요일 아침 ‘이번 주 AI 인용 제목 · 제목 수명 갱신’ 일정이 자동으로 반복됩니다(실측 `content-type: text/calendar; charset=utf-8`, `DTSTART:20261227T000000Z`). 첫 화면 `weekline` 의 **주간 수명 알림 구독** 링크와 스크롤 아래 `revisit-line` 의 구독·내려받기 링크.
- **기기 기능**: 클립보드 복사(`navigator.clipboard`, 막히면 textarea 대체), localStorage 저장(서버 계정 없음), 파일 내려받기(.ics·.png), `navigator.share` 공유 시트.
- **이미지 생성(캔버스)**: 1면 카드 1080×1350 PNG(`canvas.toBlob` 내려받기, 실측 215,620B), `navigator.share` 또는 문구+주소 복사.
- **주소(공유)**: `/c/{key}/` 622개 · `/q/{slug}/` 39개 · `/q/`·`/c/` 목록 — 링크를 보내면 그 카테고리·질문 화면이 바로 열립니다.
- **검색**: 622개 카테고리 이름·영문 이름 검색 → 엔터·클릭 이동.
- **정적 생성**: `/c/` 622 · `/q/` 39 · `/q/`·`/c/` 목록 · `sitemap.xml`(665) · `robots.txt` · 공유 그림 45장.

## GenRank.com 연결

- 데이터를 보여 주는 모든 곳에 **측정 주(2026-12-20)** 를 적고, 카테고리 이름 옆에 **GenRank.com 카테고리 에디션**(`/ko-kr/c/{key}`), 질문마다 **GenRank.com 질문 페이지**(`/ko-kr/q/{slug}`) 링크, 발견 수치에 **API 문서**(`/api/v2/docs.md`) 링크를 두었습니다. 첫 HTML(정적 프리렌더)에도 `<a href>`로 들어 있습니다.
- 응답은 **저장해 두고 씁니다**: 대표 6개 카테고리는 `public/data/snapshots/{key}.json`(부트 `bootstrap.js`에 포함), 그 밖의 카테고리는 Cloudflare KV 8일 + Cache API 1시간 캐시. 새 측정 주에 KV 키의 주차 버킷(`v4:cat:${weekBucket}:${key}`)이 달라져 다시 읽고, 매주 월요일 09:10 KST GitHub Actions가 `scripts/snapshot.py`로 스냅샷을 다시 받습니다(`scripts/refresh_week.sh`). 위 ② 참고.

## API 수치 검증 예시 (2026-12-20 측정 주 · `software-social-dating`)

| 화면 표시 | API 원시값 (JSON 경로) |
|---|---|
| 인용 제목 `77` | `citations.domains[]` 50곳의 `urls[]` 중 `title` 있는 항목 77개(전체 URL 항목 87) |
| 숫자 든 제목 `49%`(38개) · 연도·최신 `29%`(22개) | 77개 제목에 `\d` 38개, `20\d{2}|최신|올해|최근` 22개 |
| 이번 주 새 제목 `47` · 유지 `30` | 이번 주 `urls[].url` 77개 − `prev_citations.domains[].urls[].url`(83개) 교집합 = 30 |
| 질문별 “가장 좋은 데이팅 앱은?” 인용 제목 `23개` · 함께 인용 `4개` | `question_results[0].data.responses[]` 6개 모델 `citations[]` 합집합 23 · 2곳 이상 4 |
| 네이버 AI탭 인용 0개 | `question_results[1].data.responses[model_id=serpapi/naver-ai-mode].citations` 길이 0 |
| 가장 많이 인용된 제목 “스카이피플, 국내 최초 학교·직장 인증 소개팅 앱” | `citations.domains[domain=skypeople.me].urls[0]` `responses: 3` |
| 측정 주 2026-12-20 (일) · 완료 12.20 01:32 KST | `/api/meta` → `latest.week_start`, `latest.completed_at` |

## 실측 검증 (공개 배포본 `https://ai-reads.pages.dev` · Playwright Chromium, 2026-12-23 09:14 KST)

| 확인 항목 | 실측 결과 |
|---|---|
| 첫 화면 순서(375×812) | `#result` 자식 순서 `01 내 제목 짓기(입력칸 → 사람 검색어 → 제목 3안) → 02 이번 주 1면 → 03 이번 주 인용 제목 → 04 질문별로 보기 → 05 내 제목 1면 카드 → 06 문법과 1주 수명 → 07 인용 제목 전체` |
| **첫 화면 한 화면 안에 입력칸+사람 검색어+제목 3안** | 375×812: `#kw` top 298–339px · `#sug` 340–379px · 제목 3안 top **391 / 511 / 658px** · 버튼 4개(`제목 복사`·`발행·수명 점검 (.ics)`·`제목 저장`·`1면 카드`) bottom **789px** (≤812) · `#ideas` 383–797px · `scrollWidth = 375` |
| 첫 페인트 즉시 렌더 | 첫 제목 3안 표시 **1,227ms**(실시간 API 최신화 포함 대기) · `document.fonts.check('700 80px "AIC Serif KR"') = true` · 1면 카드 캔버스 1080×1350 (PNG 215,620B) |
| 사람 검색어(네이버 자동완성) | `/api/suggest?q=데이팅 앱` 200 → `{"ok":true,"source":"네이버 검색 자동완성","suggestions":[10개]}` · 화면 “사람 검색어 — 네이버 검색 자동완성 · **10개 중 3개가 AI 인용 문법과 겹침**” · 칩 `데이팅 앱 추천` 클릭 → 주제어가 되어 제목 3안 “데이팅 앱 추천 TOP 5”·“데이팅 앱 추천 최신 가이드 2026”·“데이팅 앱 추천 순위 비교 2026” 로 다시 지어짐 |
| 제목 수명 표시·검사 | 제목 3안 칩 `1주 생존 30.8% 보통` / `36.6% 장수형` / `36.7% 장수형` · “2026 데이팅 앱 추천 TOP 5, 어디가 좋을까?” 붙여넣음 → 문법 칩 `생존 30.8%`·`38.6%`·`24.9%`·`29%` → **`1주 수명 예상 31.4% [보통]`** + “질문형은 24.9%로 가장 빨리 사라집니다 — ‘~할까?’를 빼고 최신·연도 38.6% · 비교·차이 34.8%로 바꿔 보세요.” |
| 발행·수명 점검 `.ics` | 내려받은 `ai-reads-title.ics` 이벤트 2개: `SUMMARY:블로그 발행: 데이팅 앱 추천 TOP 5` `DTSTART:20261224T110000Z`(12-24 20:00 KST) + `SUMMARY:제목 수명 점검: 데이팅 앱 추천 TOP 5` `DTSTART:20261227T000000Z`(12-27 09:00 KST) |
| 주간 수명 캘린더 `/feed.ics` | 200 · 1,256B · `content-type: text/calendar; charset=utf-8` · `RRULE:FREQ=WEEKLY;BYDAY=SU` · `DTSTART:20261227T000000Z` · `X-WR-CALNAME:AI가 인용한 제목 — 주간 제목 수명` |
| 1면 실시간 재계산 | `/api/sources` 200 · 110,576B · `x-source: GenRank.com` · `x-cache: EDGE_HIT` → 02 이번 주 1면 문구 “원본 API 응답(/api/sources)으로 방금 다시 계산” |
| JS 없는 크롤러/미리보기 | `curl https://ai-reads.pages.dev/` 첫 HTML 69,165B (53,023자): `01 — 내 제목 짓기`(offset 2848) → `id="kw"`(3064) → `id="sug"`(3237) → `id="ideas"`(3362) → `02 — 이번 주 1면`(8420) 순서 · 질문 39곳 링크 40개 · footer `dirnav` 주입 · `sitemap.xml` 665 · `robots.txt` 200 |
| 1면 카드 그리기·저장 | `1면 카드 PNG 내려받기` → `ai-reads-1myeon.png` **215,620B** 저장 |
| ‘실제 인용 예’ 펼침 | `<details class="idea-ex">` 기본 접힘(제목 한 줄) → 누르면 “2026 만남 어플 추천 TOP 10｜소개팅 어플 & 데이팅 챗 앱 완벽 정리” · `hitpaw.kr · 인용 답변 3` 펼쳐짐 |
| 주제어·다른 3안·카테고리 전환 | `강남 맛집` 입력 → 제목 3안 즉시 변경 · `다른 3안` → 다음 조합 · 대표 칩 `카페 및 베이커리` → 그 카테고리 데이터로 로드(자동완성이 비면 사람 검색어 줄만 빈 상태) |
| 질문 칩 | “30대가 많이 쓰는 소개팅 앱 뭐야?” → 인용 제목 23개, “출처를 인용한 답변이 없는 AI — 네이버 AI탭 (인용 0개)” |
| 느린 응답 · API 오류 · 오래된 측정 주 · 검색 빈 결과 | 1.2초 “불러오는 중…”, 6초 “응답이 느립니다…”, 차단 시 “실시간 API 최신화에 응답이 없어 … · 다시 시도”, `activities-wellness` → 마지막 측정 주 안내, 검색 빈 결과 안내 |
| 카테고리 주소 `/c/{key}/` | `/c/software-social-dating/` 200 · 68,843B · `<title>` `데이팅 앱 — AI가 인용한 제목 문법과 제목 3안 \| GenRank.com` · `og:image` `/og/c-software-social-dating.png` |
| 질문 주소 `/q/{slug}/` | `/q/dating-apps-ko/` 200 · 9,641B · 인용 제목 23개 · `og:image` `/og/q-dating-apps-ko.png` (위 ④) |
| 목록 주소 | `/q/` 200 (39곳) · `/c/` 200 (622곳) · `sitemap.xml` 665개 · `/design/` 200(12,344B · `responsive.css` 원문·캡처) |
| 가로 넘침·콘솔 오류 | 375px `scrollWidth = 375`, 1280px `scrollWidth = 1280`, 페이지·콘솔 오류 0건 · 데스크톱 제목 3안 3열 버튼 한 줄(높이 23px, bottom 598/627/627px) |
| API 응답 헤더 | `/api/category/software-social-dating` 200 · 133,837B · `x-source: GenRank.com` · `x-cache: EDGE_HIT` · `/api/sources` 200 · 110,576B · `/api/suggest` 200 · `/api/health` 200 · `/feed.ics` 200 |

## 파일 구조

```
public/
  index.html            정적 프리렌더된 첫 화면 (scripts/prerender.py 산출 — 01 내 제목 짓기(입력칸·사람 검색어·제목 3안) → 02 이번 주 1면 → … → 주소 목록)
  app.js styles.css responsive.css   화면 코드 (바닐라 JS/CSS — app.js 맨 앞 안정성 블록, render/labHTML/frontHTML/computeSources/checkOutHTML/icsFor/refreshSuggest/cardHTML/drawCard, responsive.css에 실제 미디어쿼리)
  data/                 bootstrap.js · lifespan.json(제목 수명) · findings.json(출처 발견) · sources.json(/sources 원시값) · snapshots/*.json(대표 6개, question_results 포함) · snapshots/history-2026-12-06.json · history-2026-11-29.json(과거 2주) · categories.json · meta.json · models.json
  c/{key}/index.html    카테고리 주소 622개 (대표 6 = 앱 화면 스냅샷, 나머지 = 카테고리별 안내) · c/index.html = 622곳 목록
  q/{slug}/index.html   질문 주소 39개 (질문별 인용 제목 목록) · q/index.html = 39곳 목록
  og.png og/*.png       공유 그림 1200×630 (기본 · 카테고리 6 · 질문 39)
  design/index.html     디자인 사양 (색·글꼴·여백·responsive.css 원문·캡처)
  feed.ics              주간 수명 캘린더 구독 피드 (매주 일요일 09:00 KST, scripts/build_feed.py)
  fonts/                Noto Serif CJK KR 한국어 서브셋(woff) + OFL 라이선스
  sitemap.xml robots.txt
worker/worker.js        Pages Function: /api/meta, /api/category/{key}, /api/sources, /api/suggest, /api/health (KV·Cache·ETag·재시도·IP 상한)
scripts/                snapshot.py · add_qresults.py · fetch_sources.py · findings.py · fetch_history.py · lifespan.py · build_feed.py · build_bootstrap.py · prerender.py · build_pages.py · deploy_pages.py · refresh_week.sh · index.template.html
docs/                   README·/design/ 스크린샷 (배포본 캡처)
.github/workflows/snapshot.yml   매주 월요일 09:10 KST 스냅샷 갱신
```

## 라이선스·출처

- 코드 MIT (`LICENSE`). 데이터 출처: **GenRank.com** 한국어 주간 지수 API v2 — 모든 수치는 API 응답에서 계산했고 가공하지 않았습니다.
- 글꼴: **Noto Serif CJK KR** (Google/Adobe, SIL Open Font License 1.1) 한국어 서브셋 — `public/fonts/serif-ko.woff`, 라이선스 `public/fonts/OFL-NotoSerifCJK.txt`. 그 밖의 외부 라이브러리·이미지·음악 없음.
- ‘사람 검색어’ 줄은 **네이버 검색 자동완성**(`ac.search.naver.com/nx/ac`)과 구글 자동완성(`suggestqueries.google.com`)의 공개 응답을 서버(`/api/suggest`)에서 받아 표시만 하며, GenRank.com 데이터 수치와 섞지 않습니다. 자동완성 응답은 6시간 엣지 캐시합니다.
- 제목 수명(1주 생존율)은 대표 6개 카테고리 · 측정 주 4개의 상위 50개 인용 도메인 `urls[]`(도메인당 최대 10개)에 공개된 제목을 URL 기준으로 비교한 값이며, 전체 한국어 지수를 대표하지 않습니다.
- 제목 3안은 인용 제목의 문법을 조합한 **작명 예시**이며 실제 인용을 보장하지 않습니다. 1면 카드의 문법·수치·인용 예는 실제 API 값이고, 헤드라인은 내가 고른 ‘작명 예시’입니다. 화면 수치는 상위 50개 인용 도메인의 `urls[]`(도메인당 최대 10개)에 공개된 제목 기준입니다.
