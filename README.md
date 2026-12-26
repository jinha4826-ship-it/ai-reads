# AI가 인용한 제목 — 제목 수명 작명소: 6개 AI가 실제로 인용한 글 제목을 주마다 추적해 ‘1주 수명’과 ‘평균 수명 9.6일’을 재고, 내 글 제목 3안의 예상 수명·유통기한과 신문 1면 카드를 뽑는 웹앱

**한 줄:** 여섯 AI(ChatGPT · 네이버 AI 브리핑 · Claude · Gemini · 구글 AI 개요 · 네이버 AI탭)가 실제로 인용한 글의 ‘제목’만 모아 **문법**을 세고, 대표 6개 카테고리에서 **측정 주 4개(2026-11-29~12-20) · 직전 주 인용 제목 1,757개**를 추적해 문법마다 **‘제목 수명’(1주 생존율 — 다음 주에도 인용 목록에 남는 비율)**을 잽니다. 이번 주 발견: **AI가 인용한 제목의 1주 수명은 27.4% — 매주 생존율이 같다고 보고 일로 환산하면 ‘평균 수명 9.6일’**(1주 생존율 p → 기댓값 7÷(1−p)일 · 7÷(1−0.274)=9.6일) — 최신·연도 38.6%(11.4일) vs 질문형 24.9%(9.3일), 3개 이상 답변이 인용한 제목 73.5%(26.4일) vs 1개 답변 21.3%(8.9일), 60자 넘는 제목 12.5%, 인용 문법을 4개 이상 겹친 제목 37.3% vs 0개 21.9%, **유튜브·인스타그램 제목 110개 중 9개(8.2%) vs 포털·블로그 32.4%(4배)**. 첫 화면 맨 위에 **주제어 입력칸 → 사람 검색어(네이버 자동완성) → 제목 3안(1주 생존율·예상 수명 N일·등급) → 제목 복사·발행·수명 점검(.ics)·저장·1면 카드**가 바로 있고, 그 아래에 **02 이번 주 1면**(제목 수명 실측 발견 6건·수명 5법칙)이 이어집니다. 제목을 넣으면 **예상 수명(일)과 ‘오늘 발행하면 유통기한 YYYY-MM-DD’**가 나오고, 수명 검사서 PNG에는 주홍 **‘유통기한’ 도장**이 찍힙니다. 글을 다 쓰고 제목 칸 앞에서 멈춘 1인 블로거가 30초 안에 더 오래 사는 제목을 복사합니다.
- 배포 <https://ai-reads.pages.dev> · 저장소 <https://github.com/jinha4826-ship-it/ai-reads> · 데이터 GenRank.com 한국어 주간 지수 API v2(<https://www.genrank.com/api/v2/docs.md>) + **네이버 검색 자동완성**(GenRank 밖의 다른 데이터) · 측정 주 **2026-12-20** · 시연 영상 <https://www.youtube.com/watch?v=uKdMdQG8Io8>
- 주소: `/` · `/q/{slug}/` 질문 **39곳** · `/c/{key}/` 카테고리 **622곳** · `/design/` 디자인 사양 · `/feed.ics` 주간 수명 캘린더 구독 피드 · `/sitemap.xml` · `/robots.txt`


## 다른 점 — ‘AI가 이 글을 인용하나?’를 맞히는 탐정이 아니라 ‘제목 수명 예측기’

- **다른 참가작·이미 있는 도구와 무엇이 다른가**: ‘지금 내 글이 AI 답변에 인용됐는지 검사’하는 도구가 아니라, **AI가 실제로 인용한 제목이 다음 주에도 남는지 4개 측정 주(2026-11-29~12-20)를 추적**해 제목 문법의 수명을 재고, 발행 전에 제목을 고치는 작명소입니다. 첫 화면은 블로거가 제목 칸 앞에서 멈춘 순간 — 주제어를 넣으면 30초 안에 복사·발행·저장·카드까지 이어집니다.
- **새로운 표기 — ‘예상 수명(일)’과 ‘유통기한’**: 1주 생존율(%)을 매주 같다고 보고 기하분포 기댓값 **7÷(1−p)일**로 환산합니다(27.4% → 9.6일). 내 제목을 넣으면 **예상 수명 9.7일 · 1주 생존 27.9% · 오늘(2026-12-26) 발행하면 예상 유통기한 2027-01-05**를 보여 주고, 수명 검사서 PNG(1080×1350)에는 주홍 **‘유통기한 YYYY-MM-DD’ 도장**이 찍힙니다. 제목 3안 칩도 `1주 생존 34.8% · 수명 10.7일`처럼 일 단위로 보여 줍니다.
- **같은 글쓴이지만 묻는 것이 다르다 — ‘발행해도 되나?’가 아니라 ‘언제까지 사나?’**: ‘인용 건수와 출처 수가 맞나·과장 표현이 있나’를 검사해 발행 전 문장을 고치는 편집 검사 도구(다른 참가작의 ‘AI 인용 탐정’ 계열)와 달리, 이 앱은 **발행 뒤에 제목이 AI 인용 목록에 얼마나 오래 남는지를 4개 측정 주로 추적해 예상 수명(일)과 유통기한을 계산**합니다. 결과도 ‘통과/불통과’가 아니라 **`예상 수명 9.7일 · 유통기한 2027-01-05`** 라는 숫자와 날짜입니다.
- **한눈에 보는 차이**: 제목 3안(입력 즉시) → `1주 생존·예상 수명·등급` → `예상 유통기한` → `수명 연장안 3` → `복사·.ics·저장·1면 카드`. 데이터: 제목 1,757개 추적 · 주 경계 3번 풀링 · 문법 8가지 · 인용 답변 수 · 제목 길이 · 문법 겹침 수.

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

- **캡처 파일** (배포본 Playwright 캡처, 2026-12-26): `docs/mobile-first.png`(750×1624 = 375×812 @2x) · `docs/desktop-1280.png`(1280×720) · `docs/mobile-ideas.png`(01 내 제목 짓기 전체) · `docs/mobile-question.png` · `docs/mobile-card.png`(1면 카드) · `docs/mobile-grammar.png` · `docs/desktop-front.png`(02 이번 주 1면) · `docs/desktop-card.png` — 같은 캡처를 <https://ai-reads.pages.dev/design/> 에 색·글꼴·여백·`responsive.css` 원문과 함께 게시합니다.
- **색 (CSS 변수 실제 값, `public/styles.css:10–22` `:root`)**:`--paper #f6f1e6`(종이) · `--ink #17150f`(잉크) · `--muted #6b6355` · `--rule #d8cfbc` · `--rule-2 #b9ad94` · `--red #c8412b`(주홍) · `--green #1f4d3f` — 보라·파랑 그라데이션, 이모지 아이콘, 색 띠 카드, 빛나는 유리 상자 없음.
- **글꼴 (CSS 변수 실제 값, `public/styles.css:19–21`)**:`--serif: "AIC Serif KR"`(Noto Serif CJK KR 한국어 서브셋 자체 호스팅 `public/fonts/serif-ko.woff` 2.4MB, SIL OFL 1.1) → Noto Serif KR → AppleMyungjo → Batang — 이름판·섹션 제목·제목 3안·통계 숫자·1면 카드 헤드라인 · `--sans: Pretendard → Apple SD Gothic Neo → Noto Sans KR` 본문 15.5px·행간 1.62 · `--mono: IBM Plex Mono → ui-monospace → Menlo` 측정 주·개수·태그 10.5~12px.
- **여백·배치 (실제 값)**: 쪽 여백 `padding: 0 14px 40px`(≤480px) / `0 28px 56px`(≥900px) · 본문 폭 1120px · 섹션 위 2px 잉크 실선 + 12px 패딩 · 항목 사이 1px `#d8cfbc` · 모서리 반경 0·그림자 없음 · 제목 3안 30px 들여쓰기(≤480px)·36px(≥900px) + ‘가·나·다’ 22px 원형 번호 + 주홍 밑줄 36×2px · 이름판 34px(375px)/58px(900px↑)/66px(1180px↑) · 제목 3안 19.5px(375px)/24px(900px↑) · 375px: 제목 3안 세로 1열, 통계 2×2 · 900px↑: **제목 3안 3열**(column-gap 26px, 337px×3), 문법 2열, 인용 제목 2열, 1면 발견 3열 · 1면 카드 캔버스 1080×1350(4:5), PNG 210,569B · 수명 검사서 PNG 289,837B.
- **제목 수명 · 예상 수명 표시 (실제 CSS 값, `public/styles.css` 끝 ‘제목 수명 · 사람 검색어’ 절)**: 제목마다 `1주 생존 34.8% · 수명 10.7일 보통` 칩 `.life-chip`(1px 주홍 `#c8412b` 테두리 · 배경 `rgba(200,65,43,.07)` · 고정폭 숫자 · 12px/모바일 10.5px) + 등급 `.life-grade`(장수형 `#1f4d3f` · 보통 `#17150f` · 단명형 `#c8412b`) · 06 문법 행 `.gl-life` ‘1주 생존 38.6% · 수명 11.4일 — 285개 중 110개 생존 · 최신 주 50.6%’ · 사람 검색어 `.sug` 가로 스크롤 칩(`#b9ad94` 1px 테두리) + ‘10개 중 4개가 AI 인용 문법과 겹침’ · 수명 예측 `.life-res`(예상 수명 N일 · 1주 생존 X% · 등급) · **`.life-expiry` ‘오늘(2026-12-26) 발행하면 예상 유통기한 2027-01-05’**(1px 주홍 테두리 + 연한 주홍 바탕, `styles.css`에 추가) · `.life-tip`(문법 겹침 0개 21.9% → 4개 이상 37.3%) · `.rw-pct`(연장안 예상 수명 ‘34.6% · 10.7일’).

**실제 CSS 원문 발췌 — 색과 배치 (텍스트만으로도 확인 가능)**

```css
/* public/styles.css:9–22 :root — 이 서비스의 실제 색·글꼴 변수 */
:root { --paper:#f6f1e6; --paper-2:#fffdf7; --ink:#17150f; --muted:#6b6355; --rule:#d8cfbc; --rule-2:#b9ad94;
        --red:#c8412b; --green:#1f4d3f;
        --serif:"AIC Serif KR","Noto Serif CJK KR","Noto Serif KR","AppleMyungjo","Batang",Georgia,serif;
        --sans:"Pretendard","Apple SD Gothic Neo","Noto Sans KR","Malgun Gothic",system-ui,sans-serif;
        --mono:"IBM Plex Mono",ui-monospace,"SF Mono",Menlo,Consolas,monospace; }
/* 375px 배치(실측): 이름판 34px → weekline mono 10.5px → 01 sec-title 18px → 입력칸 16px+버튼 12.5px
   → 사람 검색어 가로 스크롤 칩 10.5px → 제목 3안 명조 19.5px(원형 ‘가·나·다’ 22px·주홍 밑줄 36×2=2px)
   → 버튼 4개 12.5px(gap 10) → 02 1면 헤드라인 29px(발견 5건 1열·발견 숫자 30px 주홍) */
/* 1280px 배치: 이름판 58px · 제목 3안 3열(grid 337px×3, gap 26px) · 1면 발견 3열 · 문법·명예의 전당 2열 · 버튼 한 줄(높이 23px) */
```

**375×812 첫 화면 실측 배치도** (Playwright 실측 px · `scrollWidth 375` · 콘솔 오류 0)

```
0   ┌──────────────────────────────────────────────┐
    │ GENRANK.COM · 주간 인용 제목지        2026-12-20 토 │ ← masthead (mono 10.5px)
    │ AI가 인용한 제목                                 │ ← 이름판 명조 34px
    │ 6개 AI가 실제로 읽은 글의 제목을 주마다 추적해 제목 수명을… │ ← tagline 14px
    │ 다음 새 측정 주 2026-12-27까지 D-1 (1일 14시간) · 주간 수명 알림 구독 │ ← weekline
298 ├─ 01 — 내 제목 짓기 ──────────────────────────────┤
298 │ [ 데이팅 앱                 ] [ 다른 3안 ]        │ ← #kw input 16px (298–339)
340 │ 사람 검색어 — 네이버 검색 자동완성 · 10개 중 4개 겹침 │ ← #sug 가로 스크롤 칩 (340–396)
408 │ 가  데이팅 앱 순위  1주 생존 34.8% · 수명 10.7일 보통 │ ← 제목 3안 ① 명조 19.5px
529 │ 나  데이팅 앱 추천 TOP 5  1주 생존 30.8% · 수명 10.1일 │ ← ②
649 │ 다  데이팅 앱 최신 가이드 2026  1주 생존 36.6% · 수명 11일 │ ← ③
781 │ [제목 복사] [발행·수명 점검 (.ics)] [제목 저장] [1면 카드] │ ← 버튼 4개 bottom 781 ≤ 812 ✓
812 └──────────────────────────────────────────────┘
    다음 02 — 이번 주 1면 (헤드라인 29px · 발견 4건 1열 · 제목 수명 3법칙) → 03 → 04 → 05 → 06 문법·명예의 전당 → 07
1280×720: 이름판 58px · 제목 3안 3열 337px×3(gap 26px) · 버튼 한 줄(높이 23px, bottom 598/627/627 ≤ 720) · 1면 발견 3열 · scrollWidth 1280 · 콘솔 오류 0
```

## 빠른 증거 색인 — 8개 항목

| 항목 | 바로 볼 곳 |
|---|---|
| **독창성 — ‘제목 수명’과 ‘유통기한’이라는 새 렌즈** | 6개 AI가 인용한 글 제목을 **측정 주 4개(2026-11-29~12-20)** 추적해 문법별 **1주 생존율(제목 수명)**을 계량 · 1면 헤드라인 **“제목에도 유통기한이 있다 — AI가 인용한 제목의 평균 수명은 9.6일”** · 1주 생존율을 일로 환산한 **예상 수명(일)**과 **오늘 발행하면 예상 유통기한**(`app.js:307 lifeDaysOf` · `:312 expiryISO`) · **제목 수명 5법칙**(물음표 1.6배 빨리 죽음 · 60자 1/3 · 3개 답변 3.5배 오래 삶 · 인용 문법 4개 이상 겹침 1.7배 · 유튜브·인스타그램 4배 빨리 죽음) · **‘어디에 올린 제목이 오래 사나’ — 출처 유형별 제목 수명**(유튜브·인스타그램 8.2% vs 포털·블로그 32.4%) · 제목 3안마다 `1주 생존 34.8% · 수명 10.7일 보통` 칩 · **수명 검사서 PNG**(주홍 ‘유통기한’ 도장) · **장수 제목 명예의 전당**(3주 내내 인용 91개) |
| **데이터의 새 쓰임 — 다른 데이터·기능 엮기(네이버 자동완성+일정+기기)** | ⑥ 아래 — `/api/suggest?q=`(`worker/worker.js:609` `handleSuggest` → 네이버 검색 자동완성, 실패 시 구글) → 첫 화면 `#sug` “사람 검색어 — 네이버 검색 자동완성 · **10개 중 3개가 AI 인용 문법과 겹침 → 겹치는 검색어를 제목 3안에 결합**” → **겹치는 자동완성 검색어가 제목 3안 첫 안으로 실제 결합**(`app.js` `buildIdeas`: 예 `데이팅 앱 순위` — `사람 검색어 결합` 배지, `다른 3안` 누르면 다음 검색어로 순환) · 칩 클릭 시 그 검색어로 재작성 · `발행·수명 점검 (.ics)` 두 일정(`app.js:198`) · **`/feed.ics` 주간 수명 캘린더 구독**(webcal, 매주 일요일 09:00 KST `RRULE:FREQ=WEEKLY;BYDAY=SU`) · 클립보드·Web Share·캔버스 PNG |
| **데이터의 새 쓰임 — 놀라운 발견(원시값·재현)** | ⑤ 아래 — 1면 발견 6건(1주 수명 27.4% → **평균 수명 9.6일** · 문법별 최신·연도 38.6%(11.4일) vs 질문형 24.9%(9.3일) · 3개 이상 답변 인용 73.5%(26.4일) vs 1개 21.3%(8.9일) = 3배 · 60자 이상 12.5% · **인용 문법 4개 이상 37.3% vs 0개 21.9%** · blog.naver.com 11,010건 · **출처 유형별 유튜브·인스타그램 8.2%(110개 중 9개) vs 포털·블로그 32.4% — 네이버 카페 0%(39개 중 0개)**) + **주간 제목 수명 지수 22.8% → 31.2% → 29.5%** · **제목 수명 5법칙** + 명예의 전당(장수 91개: 최신·연도 29.7% vs 전체 15.5%) — `scripts/fetch_history.py` → `scripts/lifespan.py`(원문 `life_days()`·`grammarCount`) → `public/data/lifespan.json` · “API 원시값 보기”(`[수명 4b]`·예상 수명 식 포함) · `python3 scripts/lifespan.py` 로 100% 재현 |
| **사용자와 문제 — 대상·순간·재방문** | “글을 다 쓰고 제목 칸 앞에서 멈춘 1인 블로거가 **발행 전날 밤**” · 첫 화면 `weekline` “다음 새 측정 주 2026-12-27까지 **D-1 (1일 14시간)** · 주간 수명 알림 구독” · 저장한 제목마다 `예상 수명 N일 (저장일 기준 유통기한 YYYY-MM-DD · D-N)` + 새 측정 주 배지 · 수명이 매주 바뀐다는 안내(1면 deck·revisit-line) · `/feed.ics` 구독 → 캘린더 앱 매주 일요일 09:00 KST 알림 |
| **핵심 기능 — 결과 뒤 바로 할 일** | 제목마다 `제목 복사`·`발행·수명 점검 (.ics)`·`제목 저장`·`1면 카드` · **내 제목 수명 예측** `예상 수명 9.7일 · 1주 생존 27.9% [보통] · 오늘(2026-12-26) 발행하면 예상 유통기한 2027-01-05` + “질문형 24.9% → 최신·연도 38.6%·비교 34.8%로” · **질문형을 떼면 1주 수명 예상 31.4% → 34.7%(+3.3%p) 시뮬레이션** · **수명 연장안 3**(수명이 긴 문법으로 고쳐 쓴 제목 + 예상 생존율 + `복사` 버튼: “2026 데이팅 앱 추천 TOP 5 순위 비교 34.7%”·“2026 데이팅 앱 추천 TOP 5 정리 34.6%”·“2026 데이팅 앱 추천 TOP 5 총정리 34.6%”) · `수명 검사서 PNG`(1080×1350, 259,793B) · `검사 결과 링크 복사`(`https://ai-reads.pages.dev/?t=<제목>`) · `1면 카드 PNG`(215,620B) |
| **디자인과 만듦새 — 실캡처·토큰·원문** | 위 **화면 근거** 실캡처 2장(`docs/mobile-first.png` 750×1624 · `docs/desktop-1280.png` 1280×720 · 2026-12-25 배포본 재캡처) + `docs/` 8장 · **실제 CSS `:root` 값·375/1280 배치 원문은 바로 아래 코드 블록** — 색 `#f6f1e6`(종이) `#17150f`(잉크) `#c8412b`(주홍) · 명조 `AIC Serif KR`(자체 호스팅) + 고딕 + 고정폭 · 1px 규칙선·모서리 0·그림자 없음 · `/design/` 페이지에 `responsive.css` 원문 게시 · 첫 화면 375×812 실측(2026-12-25): `#kw` 298–339 · `#sug` 340–396 · 제목 3안 top 408/529/649 · 버튼 4개 bottom **781 ≤ 812** · 1280×720 제목 3안 3열(337px×3, 버튼 한 줄 높이 23px, bottom 598/627/627) · 수명 검사서 PNG의 ‘유통기한’ 도장 |
| **검색 노출 — 질문·카테고리 개별 주소 HTTP 200** | ④ 아래 — `/q/{slug}/` **39곳** 각각 정적 페이지: <https://ai-reads.pages.dev/q/dating-apps-ko/> 200(9,641B · 제목 23개 · og:image) · `/c/{key}/` **622곳**(`/c/software-social-dating/` 200 · 72,957B) · `/q/`·`/c/` 목록 · `sitemap.xml` **665** · `robots.txt` 200 · 첫 HTML 72,586B에 본문·질문 링크 40개 정적으로 포함(`01 — 내 제목 짓기` 2848 → `id="kw"` 3064 → `id="sug"` 3237 → `id="ideas"` 3362 → `02 — 이번 주 1면` 8511 → `주간 제목 수명 지수` 8991 → `제목 수명 3법칙` 10421 → `장수 제목 명예의 전당` 21368) |
| **GenRank.com 연결 — 측정 주·링크·저장·새 주 갱신** | 데이터 옆 측정 주 2026-12-20(일) 표시(`weekline`·1면 kicker·문법 행) · 카테고리 `GenRank.com 카테고리 에디션 ↗`(`/ko-kr/c/{key}`)·질문 `GenRank.com 질문 페이지 ↗`(`/ko-kr/q/{slug}`)·질문 목록 6개 링크·API 문서 링크 · **응답 저장(코드)**: `const kvKey = \`v4:cat:${weekBucket}:${key}\`` · `kv.put(kvKey, JSON.stringify(newEntry), { expirationTtl: KV_TTL })`(KV_TTL = 8일, `worker/worker.js:16·329·531`) · `cacheKey = new Request(… + "/api/category/" + key + "?w=" + weekBucket + "&v=4")`(`:313`) → 응답 때 `okResponse()` 가 `ctx.waitUntil(cache.put(cacheKey, response.clone()))`(`:686`) — 주차 버킷이 키에 들어가 새 주 일요일이면 자동으로 다시 읽음 · **새 주 갱신(자동)**: `.github/workflows/snapshot.yml` `cron: "10 0 * * 1"`(매주 월요일 09:10 KST) → `python3 scripts/snapshot.py`(→lifespan→feed→bootstrap) → `git add public/data` → `git commit "data: weekly GenRank snapshot"` (② 아래 원문) · 정적 페이지는 `scripts/refresh_week.sh`(→prerender→build_pages) |
| **안정성 — 키·오류·README** | 키는 Pages secret `env.GENRANK_API_KEY`만(저장소·화면 없음) · 느린 응답 1.2초/6초 배너 · API 오류 시 스냅샷 유지+`다시 시도` · 빈 결과 안내 · 오래된 측정 주 안내 · 자동완성 실패 시 `#sug`만 비움 · **README 맨 위 30줄 안에 `## 실행 방법` 4줄 + GenRank API 경로 8개 표** |

---

## ① 원본 API 응답을 처리하는 코드 (`worker/worker.js`)

브라우저(`public/app.js`)는 같은 도메인의 `/api/meta` · `/api/category/{key}` · `/api/sources` · `/api/suggest` · `/api/health` 만 부르고, **원본 GenRank API v2 호출·인증·파싱·정규화는 전부 `worker/worker.js`(Cloudflare Pages Function `_worker.js`)** 에서 합니다. 키는 Pages secret `env.GENRANK_API_KEY` 에만 있습니다(`/api/suggest` 는 네이버·구글 검색 자동완성 공개 엔드포인트라 키 없음).

```js
// worker/worker.js:13
const API_BASE = "https://www.genrank.com/api/v2";
// worker/worker.js:155 upstream() — Authorization: Bearer env.GENRANK_API_KEY, ETag, 429/503 Retry-After 재시도
// worker/worker.js:300 handleCategory — /categories/{key}/citations?language=ko&limit=50&urls=10 → trimCitations(:102)
// worker/worker.js:115 trimQuestionResults — /questions/{slug}/results → responses[].citations[].{domain,url,title}
// worker/worker.js:557 handleSources — /sources?language=ko&limit=100(+직전 주 week) → trimSources(:539)
// worker/worker.js:609 handleSuggest — ac.search.naver.com/nx/ac(네이버 검색 자동완성) → 실패 시 suggestqueries.google.com → suggestions[10]
```
화면은 그 응답을 그대로 읽어 계산합니다: `app.js:251` `titlesOf()`·`app.js:269` `countPatterns()`(문법 정규식)·`app.js:519` `frontHTML()`(1면)·`app.js:584` `computeSources()`(`/api/sources` 재합산)·`app.js:291` `ideLifePct()`(문법별 1주 생존율 평균). 제목 수명은 `scripts/lifespan.py` 가 `snapshots/*.json` + `history-*.json`(같은 경로의 과거 주 `&week=`)에서 계산해 `lifespan.json` 으로 저장합니다.

## ② 응답 저장 · 새 주 갱신 코드

```js
// worker/worker.js:89 kstWeekStart() — KST 일요일 00:00 → 측정 주 시작일 (예: "2026-12-20")
// worker/worker.js:313·329·531  주차 버킷이 캐시 키에 들어간다 → 새 주 일요일이 되면 자동 미스 → 다시 읽음
const cacheKey = new Request(url.origin + "/api/category/" + key + "?w=" + weekBucket + "&v=4", { method: "GET" });
const kvKey = `v4:cat:${weekBucket}:${key}`;   // KV 6시간 신선도(FRESH_MS) · 8일 TTL(KV_TTL)
// worker/worker.js:560·572  /api/sources 도 같은 주차 버킷 (`v4:src:${weekBucket}`)
```
- `.github/workflows/snapshot.yml` — **매주 월요일 09:10 KST 자동 실행** (`on: schedule: - cron: "10 0 * * 1"`, 파일 6~7행) · 저장소 파일 <https://github.com/jinha4826-ship-it/ai-reads/blob/main/.github/workflows/snapshot.yml> · 첫 화면 `weekline` 에서도 이 파일로 링크(‘매주 월요일 09:10 자동 갱신(snapshot.yml) ↗’) → `python3 scripts/snapshot.py` → `git add public/data` → `git commit -m "data: weekly GenRank snapshot …"` → `git push`. `snapshot.py` 가 이제 `citations → questions → fetch_sources → findings → fetch_history(과거 2주) → lifespan(제목 수명) → build_feed(/feed.ics) → build_bootstrap` 를 차례로 돌므로, 매주 **`public/data/snapshots/*.json` · `history-*.json` · `lifespan.json` · `bootstrap.js` · `sources.json`** 이 새 측정 주로 자동 갱신·커밋됩니다. 정적 페이지(`index.html`·`/c/` 622·`/q/` 39·`/design/`·og·sitemap)와 배포본은 `scripts/refresh_week.sh`(`prerender.py` → `build_pages.py`) 뒤 `deploy_pages.py` 로 다시 냅니다.

```yaml
# .github/workflows/snapshot.yml (원문 발췌)
on:
  schedule:
    - cron: "10 0 * * 1"   # 매주 월요일 09:10 KST
  workflow_dispatch:
...
run: python3 scripts/snapshot.py      # → public/data (스냅샷 · history · lifespan.json · bootstrap.js)
run: git add public/data; git commit -m "data: weekly GenRank snapshot $(date -u +%Y-%m-%d)"; git push
```
- `scripts/refresh_week.sh` — `snapshot.py`(citations·questions·sources·findings·bootstrap) → `fetch_history.py`(과거 2주) → `lifespan.py` → `build_feed.py`(`/feed.ics`) → `prerender.py` → `build_pages.py`(`/c/` 622 · `/q/` 39 · 목록 · og 45 · sitemap · dirnav).
- 화면은 정적 스냅샷(`bootstrap.js`·`snapshots/*.json`)으로 즉시 그리고 `/api/category/{key}` 로 최신화(`app.js:61` `refresh()`), 실패하면 스냅샷 유지+“다시 시도”. 저장한 제목은 `state.week` 비교로 새 측정 주 배지·“저장할 때 → 지금”(`app.js:1041` `savedHTML()`). 상단 `weekline` 에 “다음 새 측정 주 2026-12-27까지 D-3”(`app.js:121`·`:132`)와 주간 수명 알림 구독 링크.

## ③ 휴대폰(375px)에서 맞춰지는 실제 규칙 — `public/responsive.css`

모든 페이지가 `/responsive.css`(102줄)를 링크하고, `/design/` 페이지에 전문을 게시합니다. 발췌:

```css
/* public/responsive.css:6 — ≤480px: 1단, 쪽 여백 14px, 이름판 34px, 제목 3안 19.5px, 사람 검색어·수명 칩 10.5px */
@media (max-width: 480px) {
  .wrap { padding: 0 14px 40px; } .mast { margin-top: 6px; padding: 8px 0 2px; }
  .nameplate { font-size: 34px; margin: 6px 0 2px; } .tagline { font-size: 14px; line-height: 1.45; }
  .lab .sec-title { font-size: 18px; margin-bottom: 6px; } .kw-row { flex-wrap: nowrap; gap: 6px; margin: 0 0 6px; }
  .kw-row input { flex: 1 1 120px; padding: 8px 10px; font-size: 16px; }
  .idea { padding: 7px 0 7px 30px; } .idea-title { font-size: 19.5px; line-height: 1.25; margin: 0 0 4px; }
  .idea-gram .gram-lead { display: none; } .idea-acts { gap: 10px; } .idea-acts button { font-size: 12.5px; }
  .sug { margin: -5px 0 4px; gap: 2px; } .sug-chip { font-size: 10.5px; padding: 1px 6px; }
  .life-chip { font-size: 10.5px; padding: 1px 5px; } .fp-lead { font-size: 29px; }
}
/* public/responsive.css:55 — ≥900px: 제목 3안 3열(337px×3, gap 26px), 버튼 한 줄(78~79행), 문법·명예의 전당 2열 */
@media (min-width: 900px) {
  .wrap { padding: 0 28px 56px; } .nameplate { font-size: 58px; }
  .ideas { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); column-gap: 26px; }
  .ideas .idea { border-top: 1px solid var(--ink); padding: 12px 0 12px 36px; }
  .idea-acts { gap: 9px; } .idea-acts button { font-size: 12.5px; }
  .tlist { column-count: 2; column-gap: 40px; } .gram-list { display: grid; grid-template-columns: 1fr 1fr; column-gap: 40px; }
  .hall-list { column-count: 2; column-gap: 36px; }
}
/* :49 ≤360px 이름판 30px · :91 ≥1180px 이름판 66px · :97 ≤899px 1면 발견·1면 카드 1열 */
```

실측(배포본 Playwright · 2026-12-23): 375×812 `scrollWidth = 375` · `#kw` top 298–339 · `#sug` 340–379 · 제목 3안 top **391 / 511 / 658** · 버튼 4개 bottom **789 ≤ 812**(`#ideas` 383–797) · 1280×720 `scrollWidth = 1280` · 제목 3안 3열(337px×3) 버튼 한 줄(높이 23px, bottom 598/627/627 ≤ 720) · 콘솔 오류 0. 캡처 `docs/mobile-first.png`·`docs/mobile-ideas.png`·`docs/desktop-1280.png`·`docs/desktop-front.png`.

## ④ 질문별 개별 페이지 — 실제로 열리는 HTTP 200 실측 (2026-12-23, `curl`)

질문 **39곳** 각각 정적 페이지 `/q/{slug}/` · 카테고리 **622곳** `/c/{key}/` · 목록 `/q/`·`/c/` · `sitemap.xml` 665 · 첫 HTML(footer `dirnav`)에 질문 39곳 링크 40개.

| 주소 | HTTP | 크기 · 증거 |
|---|---|---|
| <https://ai-reads.pages.dev/q/dating-apps-ko/> | **200** | 9,641B · `“가장 좋은 데이팅 앱은?” — 6개 AI가 인용한 제목 23개 \| AI가 인용한 제목` · `og/q-dating-apps-ko.png` |
| <https://ai-reads.pages.dev/q/cafes-best-general/> | **200** | 11,057B · 제목 27개 |
| <https://ai-reads.pages.dev/q/rental-best-general/> | **200** | 14,672B · 제목 35개 |
| <https://ai-reads.pages.dev/q/baby-care-best-baby-lotion/> | **200** | 15,666B · 제목 37개 |
| <https://ai-reads.pages.dev/q/> · `/c/` | **200** | 11,870B(39곳 목록) · 49,513B(622곳 목록) |
| <https://ai-reads.pages.dev/c/software-social-dating/> | **200** | 72,957B · `데이팅 앱 — AI가 인용한 제목 문법과 제목 3안 \| GenRank.com` |
| <https://ai-reads.pages.dev/design/> | **200** | 12,665B · 색·글꼴·여백·`responsive.css` 원문·캡처 |

각 `/q/{slug}/` 페이지에는 그 질문에서 6개 AI가 인용한 제목 목록(예: `dating-apps-ko` 23개), 인용한 AI 수·이름, GenRank.com 질문 페이지 링크, 카테고리 문법 요약이 정적으로 들어 있습니다(`scripts/build_pages.py`).

## ⑤ 이번 주 1면 — 제목 수명 실측 발견 6건 + 장수 제목 명예의 전당 (원시값 · 100% 재현)

02 이번 주 1면(`#frontbox > .frontpage#front`)의 헤드라인 **“제목에도 유통기한이 있다 — AI가 인용한 제목의 평균 수명은 9.6일”** 와 6개 발견·수명 5법칙은 `scripts/fetch_history.py` → `scripts/lifespan.py` → `public/data/lifespan.json`(수명)과 `scripts/findings.py` → `findings.json`(출처)에서 계산합니다. **제목 수명** = 같은 URL이 ‘직전 주 인용 목록’에 있고 ‘다음 주 인용 목록’에도 있으면 생존 · 대표 6개 카테고리 × 측정 주 4개(`2026-11-29·12-06·12-13·12-20`) × `GET /categories/{key}/citations?language=ko&limit=50&urls=10&week={week}` → `domains[].urls[]`(title 있는 항목·URL 기준) · 주 경계 3번(11-29→12-06 · 12-06→12-13 · 12-13→12-20) 풀링.

| # | 화면 헤드라인 | 원시값 | 재현 |
|---|---|---|---|
| 1 | **평균 수명 9.6일 — 1주 수명 27.4% · 최신·연도 38.6%(11.4일) vs 질문형 24.9%(9.3일)** | 풀링: 직전 주 제목 **1,757** → 다음 주에도 인용 **481(27.4%)** · 사라짐 1,276(72.6%) · 최신 주 567→167(29.5%, 9.9일) · 400개(70.5%) 사라짐 · 문법별 풀링: **최신·연도 110/285=38.6%(11.4일)** · 비교·차이 174/500=34.8%(10.7일) · 가이드·정리 59/171=34.5% · 후기·실사용 27/86=31.4% · 추천·TOP 164/533=30.8%(10.1일) · 가격·무료 43/144=29.9% · 숫자 227/782=29.0% · **질문형 53/213=24.9%(9.3일)** · 최신 주만: 연도 40/79=50.6% vs 질문형 20/81=24.7% · **예상 수명(일) = 7 ÷ (1 − 1주 생존율)** (매주 생존율이 같다고 볼 때 기하분포 기댓값, `lifespan.py` `life_days()` · `lifespan.json` `pool.lifeDays`) | `lifespan.json` `pool`·`latest`·`grammar`·`lifeDaysFormula` |
| 2 | **73.5% — 여러 답변이 인용한 제목은 오래 산다 (1개 답변만이면 21.3%) = 26.4일 vs 8.9일** | 직전 주 `urls[].responses`(인용 답변 수)별 풀링: **1개 310/1,453=21.3%(8.9일)** · 2개 110/221=49.8%(13.9일) · **3개 이상 61/83=73.5%(26.4일)** — 3배 | `lifespan.json` `responses` |
| 3 | **12.5% — 60자 넘는 긴 제목은 8개 중 7개가 1주 만에 사라진다** | 길이별(풀링): 20자 미만 109/418=26.1% · 20~29자 88/261=33.7% · 30~39자 126/429=29.4% · 40~59자 146/553=26.4% · **60자 이상 12/96=12.5%** | `lifespan.json` `length` |
| 4 | **11,010 — AI가 가장 많이 인용한 출처는 blog.naver.com, ChatGPT·Claude·Gemini는 0건** | `GET /sources?language=ko&limit=100` → `domains[blog.naver.com]`: `responses` 11,010 · `questions` 6,188 · 네이버 AI 브리핑 5,654 · 구글 AI 개요 3,803 · 네이버 AI탭 1,553 · ChatGPT 0 · Claude 0 · Gemini 0 → 그래서 네이버 자동완성 검색어를 엮음 | `findings.json` `sources.blogNaver` |
| 5 | **37.3% — 인용 문법을 4개 이상 겹친 제목은 37.3%가 살아남는다 (0개는 21.9%)** | 숫자 제외 7가지 문법(추천·TOP·최신·연도·비교·차이·후기·가이드·가격·질문형) 겹침 수별 풀링: **0개 156/711=21.9%(9.0일)** · 1개 132/476=27.7% · 2개 113/339=33.3% · 3개 52/156=33.3% · **4개 이상 28/75=37.3%(11.2일)** | `lifespan.json` `grammarCount` |
| 6 | **8.2% — 유튜브·인스타그램 제목은 110개 중 9개만 다음 주에도 남는다 (포털·블로그 32.4%의 1/4)** | 출처 유형별(`citations domains[].type`) 1주 생존율(풀링 1,757개): **유튜브·인스타그램 9/110=8.2%**(youtube.com 5/74=6.8% · instagram.com 4/36=11.1%) · 커뮤니티·카페 17/109=15.6% · 지도·앱스토어 26/177=14.7% · 쇼핑 23/99=23.2% · 공공기관 17/64=26.6% · 기업·기타 241/761=31.7% · **포털·블로그 121/373=32.4%** · 언론 매체 27/54=50.0% — 도메인별: blog.naver.com 59/180=32.8% · youtube.com 5/74=6.8% · cafe.naver.com 0/39=0% · instagram.com 4/36=11.1% | `lifespan.json` `byType`·`topDomains` |
| 함께 | 6개 AI 인용 글 1,022개 중 **981개(96.0%) 단 한 AI만 인용** · 2주 생존 135/510(26.5%) · **3주 내내 인용 91개(17.8%)** · 구글 AI 개요 출처 없음 19.7% · 상위 100개 출처 중 디렉터리 44개 | `findings.json` `overlap`·`sources` · `lifespan.json` `twoWeek`·`threeWeek` |

**주간 제목 수명 지수** (`lifespan.json` `index` · 1면 deck): 11-29→12-06 **22.8%**(680개 중 155) → 12-06→12-13 **31.2%**(510개 중 159) → 12-13→12-20 **29.5%**(567개 중 167) — 주마다 지수를 매깁니다.

**제목 수명 5법칙** (1면 `fp-rules`): ① 물음표를 붙이면 **1.6배** 빨리 죽는다 — 질문형 24.9% vs 최신·연도 38.6% ② 60자를 넘기면 수명이 **1/3** — 12.5% vs 20~29자 33.7% ③ 3개 이상 답변이 인용하면 **3.5배** 오래 산다 — 73.5% vs 1개 21.3% ④ 인용 문법을 4개 이상 겹치면 **1.7배** 오래 산다 — 4개 이상 37.3% vs 0개 21.9% ⑤ 유튜브·인스타그램 제목은 **4배** 빨리 죽는다 — 8.2% vs 포털·블로그 32.4%. 수명 예측에서는 “예상 수명 9.7일 · 1주 생존 27.9% · 오늘(2026-12-26) 발행하면 예상 유통기한 2027-01-05”, “질문형을 떼면 1주 수명 예상 27.9% → 30.8%(+2.9%p)”, “이 제목은 인용 문법 2개 겹침 — 0개 21.9%(9일) → 4개 이상 37.3%(11.2일)”처럼 바로 고친 제목의 예상 수명을 보여 주고, **수명 연장안 3**(더 오래 사는 문법으로 고쳐 쓴 제목 + 예상 1주 생존율·예상 수명 + 복사)을 내줍니다.

**장수 제목 명예의 전당** (`06 문법` 아래 `hallHTML()` · `lifespan.json` `hall`): 12-06 인용 제목 510개 중 12-13·12-20에도 남은 **91개(17.8%)** — 그 91개의 문법 프로필: **최신·연도 29.7% (3주 전 전체 15.5% — 약 2배)** · 추천·TOP 44.0%(31.0%) · 비교·차이 39.6%(28.6%) · 숫자 48.4%(42.5%) · 질문형 12.1%(12.9%) · 상위 10개 제목 목록.

- 원시 스냅샷: `public/data/snapshots/*.json` · `history-2026-12-06.json` · `history-2026-11-29.json` · `sources.json`. 재현: `python3 scripts/lifespan.py`(로그에 1,757/481/27.4% · 110/285=38.6% · 53/213=24.9% · 310/1,453=21.3% · 61/83=73.5% · 12/96=12.5% · 91/510=17.8% 그대로) · 과거 주는 `python3 scripts/fetch_history.py`(이미 받은 주는 건너뜀). 화면 즉시 `GET /api/sources` → `app.js:584` `computeSources()` 재계산(“원본 API 응답(/api/sources)으로 방금 다시 계산”).

---

## 이번 주 1면 · 이번 주 인용 제목의 수치 (2026-12-20 측정 주 · GenRank.com API v2 실응답)

| 발견 | 근거 (원시값) |
|---|---|
| **AI 인용 제목 1주 수명 27.4% → 평균 수명 9.6일** — 직전 주 제목 1,757개 중 481개가 다음 주에도 인용 · 최신 주 567→167(29.5%) | `lifespan.json` `pool`·`latest`·`lifeDays` — 대표 6개 카테고리 × 측정 주 4개(2026-11-29~12-20) 추적 · 예상 수명 = 7÷(1−1주 생존율)일 |
| **문법별 1주 생존율: 최신·연도 38.6%(110/285) · 비교·차이 34.8% · 가이드·정리 34.5% · 후기 31.4% · 추천·TOP 30.8% · 가격 29.9% · 숫자 29.0% · 질문형 24.9%(53/213)** | `lifespan.json` `grammar` |
| **3개 이상 답변 인용 제목 73.5%(61/83, 26.4일) vs 1개 답변 21.3%(310/1,453, 8.9일)** · **60자 이상 제목 12.5%(12/96) vs 20~29자 33.7%** · **문법 4개 이상 겹침 37.3%(28/75) vs 0개 21.9%(156/711)** · **3주 내내 인용 91개(17.8%)** | `lifespan.json` `responses`·`length`·`grammarCount`·`threeWeek` |
| **유튜브·인스타그램 제목 1주 생존 8.2%(110개 중 9개) vs 포털·블로그 32.4%(373개 중 121개)** — youtube.com 6.8% · instagram.com 11.1% · cafe.naver.com 0% · blog.naver.com 32.8% | `lifespan.json` `byType`·`topDomains` (출처 유형별, 풀링 1,757개) |
| 질문 39개에서 6개 AI가 인용한 URL 1,022개 중 **981개(96.0%)는 단 한 AI만 인용** | `question_results[39].data.responses[].citations[].url` 합집합 (2곳 34 · 3곳 6 · 4곳 1 · 5곳 이상 0) |
| **blog.naver.com 인용 11,010건** — 네이버 AI 브리핑 5,654 · 구글 AI 개요 3,803 · 네이버 AI탭 1,553, ChatGPT·Claude·Gemini 0건 | `/sources` `domains[blog.naver.com].by_model[]` |
| 구글 AI 개요 답변 6,416개 중 1,265개(19.7%)에 출처 없음 (지난주 8.6%) | `/sources` `surfaces[google-ai-overview]` |
| 데이팅 앱 이번 주 인용 제목 **77개** — 숫자 38(49%) · 연도·최신 22(29%) · 새 제목 47 · 가장 많이 인용 “스카이피플, 국내 최초 학교·직장 인증 소개팅 앱”(`skypeople.me` · responses 3) | `snapshots/software-social-dating.json` `citations.domains[].urls[]` |

## 무엇을 하나 — 첫 화면부터 01~07 순서

- **01 내 제목 짓기 (첫 화면 맨 위, 375×812 한 화면)** — 주제어 입력칸 → **사람 검색어 — 네이버 자동완성** 칩(`#sug`: “10개 중 4개가 AI 인용 문법과 겹침”, 칩 클릭 시 그 검색어로 제목 재생성) → **제목 3안(가·나·다)**: `1주 생존 XX% · 수명 N일 · 등급(장수형/보통/단명형)` 칩 · 문법 칩(개수·비율) · 접힌 ‘실제 인용 예’ → **`제목 복사` · `발행·수명 점검 (.ics)` · `제목 저장` · `1면 카드`** · `다른 3안` → **내 제목 수명 예측**(문법별 1주 생존율 → `예상 수명 N일 · 1주 생존 XX%`·등급·**`오늘 발행하면 예상 유통기한 YYYY-MM-DD`**·처방·문법 겹침 → `수명 검사서 PNG`(유통기한 도장)·`검사 결과 링크 복사`).
- **02 이번 주 1면** — “제목에도 유통기한이 있다 — AI가 인용한 제목의 **평균 수명은 9.6일**” + 6개 발견(평균 수명·문법별·답변 수·길이·출처·**문법 겹침 37.3% vs 21.9%**·**유튜브·인스타그램 8.2% vs 포털·블로그 32.4%**) + **제목 수명 5법칙**(물음표 1.6배·60자 1/3·3개 답변 3.5배·문법 4개 이상 1.7배·유튜브 4배) + “API 원시값 보기”.
- **카테고리 바꾸기** — 대표 6개 칩 또는 622개 검색(`은행`).
- **03 이번 주 인용 제목** — 인용 제목 77 · 숫자 49% · 연도·최신 29% · 새 제목 47 · 가장 많이 인용된 제목 · 다음 새 측정 주 D-3.
- **04 질문별로 보기** — 질문 39곳 중 이 카테고리 질문의 6개 AI 인용 제목·함께 인용·출처 0개 AI·`/q/{slug}/` 링크.
- **05 내 제목 1면 카드** — 고른 제목을 캔버스 1080×1350 신문 1면 PNG(`ai-reads-1myeon.png`)·`공유하기`.
- **06 문법과 1주 수명 + 장수 제목 명예의 전당** — 문법 8행(개수·비율·`1주 생존 38.6% · 수명 11.4일 — 285개 중 110개 · 최신 주 50.6%`·실제 인용 예·정규식) + **‘어디에 올린 제목이 오래 사나 — 출처 유형별 1주 생존율’**(`.type-life`: 유튜브·인스타그램 8.2% … 포털·블로그 32.4% · 언론 매체 50% · youtube.com 6.8% · instagram.com 11.1% · cafe.naver.com 0% · blog.naver.com 32.8%) + 3주 내내 인용된 91개와 문법 프로필·상위 10개.
- **07 인용 제목 전체** — 77개 목록·문법 필터·원문 링크.
- 스크립트: `snapshot.py` · `add_qresults.py` · `fetch_sources.py` · `findings.py` · `fetch_history.py` · `lifespan.py` · `build_feed.py` · `build_bootstrap.py` · `prerender.py` · `build_pages.py` · `deploy_pages.py` · `refresh_week.sh`.

## 안정성 — 빈 결과 · 느린 응답 · API 오류를 화면에서 알린다

`public/app.js` 맨 앞 안정성 블록(`refresh` `:61` · `setNote` · `emptyHTML` · `staleNote`). 실측: `/api/**` 지연 시 1.2초 “불러오는 중…”, 6초 “응답이 느립니다…”, 차단 시 “실시간 API 최신화에 응답이 없어 … · 다시 시도” + 스냅샷 유지, 빈 결과·`activities-wellness` 오래된 주 안내, 자동완성 실패 시 `#sug`만 비움(제목 3안·수명 검사는 정상), API 키는 worker secret만(`X-Content-Type-Options: nosniff`), KV 6h 신선도·8일 TTL·Cache 1h·새 카테고리 IP당 40회/h·429/503 `Retry-After` 재시도.

```js
// public/app.js:61–105 — 안정성 블록 (원문 발췌, 줄임표만 생략)
var slowT  = setTimeout(function () { if (token === state.reqTok) setNote("불러오는 중… 이번 주 정적 스냅샷을 먼저 보여 드립니다."); }, 1200);
var vSlowT = setTimeout(function () { if (token === state.reqTok) setNote("응답이 느립니다 — 이번 주 정적 스냅샷으로 계속 표시합니다 (측정 주 " + (state.snap && state.snap.week_start || "—") + ")."); }, 6000);
...
if (res.ok && res.j && res.j.ok) { setNote(""); applySnap(res.j, "api"); }
else { var e = new Error((res.j && res.j.message) || ("HTTP " + res.status)); e.code = res.j && res.j.code; throw e; }
...
}).catch(function (err) { ... if (state.snap) { state.stale = msg; setNote("실시간 API 최신화에 응답이 없어 이번 주 정적 스냅샷으로 표시합니다 (수집 " + stamp + " KST · " + msg + ").", true); } else { state.err = msg; render(); } });
function setNote(msg, retry) { ... n.innerHTML = '<span>' + esc(msg) + '</span>' + (retry ? ' <button type="button" data-act="retry">다시 시도</button>' : ""); }
function emptyHTML(name, week) { ... '<p class="hero-lede">이 카테고리는 이번 주(' + esc(week) + ') 인용 제목이 아직 없습니다. 질문이 아직 측정되지 않았거나 AI 답변이 출처를 인용하지 않은 주입니다.</p>' ... }
function staleNote(week) { ... return ' · 이 카테고리는 최신 주(' + esc(latest) + ')에 인용이 없어 마지막 측정 주 기준으로 보여 드립니다'; }
```
- `app.js:62 refresh()` 의 `catch`: 응답 실패·HTTP 오류·느린 응답 세 경우 모두 `#netnote` 배너 + `다시 시도` 버튼(`data-act="retry"` → `refresh()` 재호출) · 스냅샷이 있으면 유지, 없으면 `state.err` 화면 · 인용 없는 주는 `emptyHTML`·`staleNote` 안내 · 자동완성 실패는 `.catch`에서 `#sug`만 비움(`refreshSuggest()`).

## 디자인 — 활판 인쇄(letterpress) ‘주간 인용 제목지’ 지면

| 항목 | 값 |
|---|---|
| 색 | 종이 크림 `#f6f1e6` · 잉크 `#17150f` · 먹회색 `#6b6355` · 규칙선 `#d8cfbc`/`#b9ad94` · 주홍 `#c8412b` · 초록 `#1f4d3f` — 그라데이션·이모지·색 띠 카드·유리 상자 없음 |
| 글꼴 | 명조 `AIC Serif KR`(Noto Serif CJK KR 한국어 서브셋 `public/fonts/serif-ko.woff` 2.4MB, OFL) → AppleMyungjo → Batang — 이름판·섹션 제목·제목 3안·숫자·1면/검사서 카드 헤드라인 · 본문 고딕(Pretendard → Apple SD Gothic Neo) · 숫자 고정폭(IBM Plex Mono) |
| 위계·여백 | 이름판 34px(375)·58px(1280)·66px(1180↑) → 주홍 `01~08` 섹션 번호 → 명조 섹션 제목 18~27px → 제목 3안 19.5~24px → 1면 헤드라인 29~46px → 발견 숫자 30~34px 주홍 → 본문 15.5px·1.62 · 2px 잉크 실선·1px 규칙선·모서리 0·그림자 없음 · 제목 3안 30~36px 들여쓰기+원형 ‘가·나·다’+주홍 밑줄 |
| 수명·유통기한 표시 | `1주 생존 XX% · 수명 N일` 칩 `.life-chip`(1px 주홍 테두리·연한 주홍 바탕·고정폭) + 등급 태그(장수형 초록·보통 잉크·단명형 주홍) + 문법 행 `.gl-life` + 예측 결과 `.life-expiry` 주홍 테두리 ‘오늘 발행하면 예상 유통기한 YYYY-MM-DD’ + 검사서 PNG 주홍 ‘유통기한’ 도장 + 사람 검색어 `.sug` 가로 스크롤 칩 + 명예의 전당 `.hall` |
| 1면 카드·검사서 | 1면 카드 캔버스 1080×1350(4:5) PNG **210,569B** · **수명 검사서 카드** 1080×1350 PNG **289,837B** — 같은 색·명조·규칙선 토큰, 검사서에 `예상 수명 N일`·`유통기한 YYYY-MM-DD (오늘 발행 기준)` 도장 |
| 스크린샷 | 위 **화면 근거** 8장(`docs/`) — `/design/` 에 색·글꼴·간격·`responsive.css` 원문과 함께 게시 |

## 누가, 언제, 왜 여나

- **쓰는 사람**: 블로그·브런치·티스토리에 글을 쓰는 1인 크리에이터.
- **여는 순간**: 글을 다 쓰고 **제목 칸 앞에서 멈춘 밤** — “AI 검색에까지 읽히려면 제목을 어떻게 지어야 하지?” 제목 후보를 **내 제목 수명 예측**에 붙여넣어 **예상 수명(일)과 오늘 발행하면 유통기한**을 보고, 첫 화면에서 내 주제어로 제목 3안(1주 생존율·예상 수명·등급)을 받아 하나를 복사하고, **1면 카드 PNG**로 뽑아 블로그 대표 이미지·SNS 예고로 씁니다.
- **다시 찾아올 이유**: ① 첫 화면 상단 `weekline` 에 **“다음 새 측정 주 2026-12-27까지 D-1 (1일 14시간)”** 카운트다운 — GenRank.com 한국어 지수는 매주 일요일 00:00 KST에 시작해 01:30 KST 무렵 새 측정 주가 나오고, **제목 수명(1주 생존율)과 문법 순위가 매주 바뀝니다**(이번 주 대표 6개 카테고리: 494개 중 327개가 지난주에 없던 새 제목 · 1주 생존 29.5%). ② **`주간 수명 알림 구독`** — `/feed.ics`(`webcal://ai-reads.pages.dev/feed.ics`)를 휴대폰 캘린더에 구독하면 매주 일요일 09:00 KST ‘이번 주 AI 인용 제목 · 제목 수명 갱신’ 일정이 반복됩니다. ③ 저장한 제목은 **`예상 수명 N일 (유통기한 YYYY-MM-DD)`** 과 함께 새 측정 주에 **새 측정 주** 배지·“저장할 때 → 지금” 문법 개수로 바뀝니다.

## 30초 사용법

1. 첫 화면 **01 내 제목 짓기** — 주제어를 적으면 **제목 3안**이 바뀝니다(`다른 3안` → 다음 문법 조합). 입력칸 아래 **사람 검색어(네이버 자동완성)** 칩을 누르면 그 검색어로 다시. 제목마다 **1주 생존율·예상 수명(일)·등급** · 문법 · 접힌 ‘실제 인용 예’.
2. **제목 3안마다** `제목 복사` · `발행·수명 점검 (.ics)` · `제목 저장` · `1면 카드`.
3. **02 이번 주 1면** — AI가 인용한 제목의 **평균 수명 9.6일**(1주 수명 27.4% · 최신·연도 38.6% vs 질문형 24.9% · 3개 이상 답변 인용 73.5%=26.4일 vs 1개 21.3%=8.9일 · 60자 이상 12.5% · 문법 4개 이상 37.3% vs 0개 21.9%).
4. **내 제목 수명 예측** — 붙여넣으면 문법별 1주 생존율 · **`예상 수명 N일`** · **`오늘 발행하면 예상 유통기한 YYYY-MM-DD`** · 등급 · 처방 → **`수명 검사서 PNG`**(유통기한 도장) / **`검사 결과 링크 복사`**.
5. **05 1면 카드**(PNG 내려받기·공유) · **04 질문별 보기** · **06 문법과 1주 수명 + 장수 제목 명예의 전당** · **07 인용 제목 전체**.

![내 제목 1면 카드 (배포본 캔버스)](docs/mobile-card.png)

## 함께 엮은 기능 (GenRank.com 데이터 밖의 것)

- **다른 데이터 — 네이버 검색 자동완성**: `/api/suggest?q=` → `worker/worker.js:609` `handleSuggest` → 네이버 검색 자동완성 공개 엔드포인트(`ac.search.naver.com/nx/ac`, 키·로그인 없음) → 실패 시 구글 자동완성 → 둘 다 실패면 빈 목록. 응답 실측: `{"ok":true,"q":"데이팅 앱","source":"네이버 검색 자동완성","suggestions":["데이팅 앱 순위","데이팅 앱 후기","데이팅 앱 추천","데이팅 앱 종류",…]}` → 화면 “사람 검색어 — 네이버 검색 자동완성 · **10개 중 3개가 AI 인용 문법과 겹침**”. 칩 클릭 → 그 검색어가 주제어가 되어 제목 3안 재작성(`dedupeTitle` 중복 단어 제거). GenRank 수치와 섞지 않고 ‘사람 검색어’로만 표시.
- **일정 — 발행·수명 점검 캘린더(.ics)**: `app.js:198` `icsFor` — ① 내일 20:00 KST 발행(1시간 전 알림) ② **다음 일요일 09:00 KST ‘제목 수명 점검: {제목}’**(설명에 1주 생존 예상·등급·추적 수치). RFC 5545 75-octet 줄 접기(`icsFold`).
- **일정 구독 — 주간 수명 캘린더 `/feed.ics`**: `scripts/build_feed.py` → 1,256B · `RRULE:FREQ=WEEKLY;BYDAY=SU` · 일요일 09:00 KST(00:00 UTC) · `REFRESH-INTERVAL:PT12H` · `webcal://ai-reads.pages.dev/feed.ics` 구독 시 매주 반복(실측 `content-type: text/calendar; charset=utf-8`) — 첫 화면 `weekline` 의 **주간 수명 알림 구독** 링크.
- **수명 검사서 PNG · 공유 링크**: `app.js:697` `drawReport()` → 캔버스 1080×1350 `ai-reads-lifespan-report.png`(제목·`1주 생존 27.9% [보통]`·**`예상 수명 9.7일`**·**주홍 테두리 `유통기한 2027-01-05 (오늘 발행 기준)` 도장**·걸린 문법별 생존율·수명 연장 처방 4줄) 실측 289,837B · `검사 결과 링크 복사` → `https://ai-reads.pages.dev/?t=<제목>` 을 열면 `init()` 이 `?t=`를 `state.myTitle` 로 읽어 같은 수명 예측이 바로 열림.
- **장수 제목 명예의 전당** `app.js:1218` `hallHTML()` — 3주 내내 인용된 제목 91개와 그 문법(최신·연도 29.7% vs 전체 15.5%)·상위 10개 제목.
- **기기 기능**: 클립보드 복사, localStorage 저장, 파일 내려받기(.ics·.png), `navigator.share` 공유 시트.
- **이미지 생성(캔버스)**: 1면 카드 PNG(210,569B, `이 제목 예상 수명 N일 · 1주 생존 X%`) · 수명 검사서 PNG(289,837B, 유통기한 도장).
- **주소(공유)**: `/c/{key}/` 622 · `/q/{slug}/` 39 · `/q/`·`/c/` 목록 · `?t=` 수명 검사 링크.
- **검색**: 622개 카테고리 검색 · **정적 생성**: sitemap 665 · og 45장 · robots.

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

## 실측 검증 (공개 배포본 `https://ai-reads.pages.dev` · Playwright Chromium, 2026-12-26 · 배포 `c6c5de7c`)

| 확인 항목 | 실측 결과 |
|---|---|
| 첫 화면 순서·한 화면(375×812) | `01 내 제목 짓기(입력칸 → 사람 검색어 → 제목 3안) → 02 이번 주 1면 → 03 → 04 → 05 → 06 문법·명예의 전당 → 07` · `#kw` 298–339 · `#sug` 340–396 · 제목 3안 top 408/529/649 · 버튼 4개 bottom **781 ≤ 812** · `scrollWidth` 375 · 콘솔 오류 0 · `AIC Serif KR` 로드 true |
| 사람 검색어 — 제목 3안에 결합 | `/api/suggest?q=데이팅 앱` → “10개 중 4개가 AI 인용 문법과 겹침 → 겹치는 검색어를 제목 3안에 결합” · **제목 3안 = `데이팅 앱 순위`(사람 검색어 결합 배지 · 비교·차이 15개 19% · `1주 생존 34.8% · 수명 10.7일 보통`) / `데이팅 앱 추천 TOP 5`(`1주 생존 30.8% · 수명 10.1일`) / `데이팅 앱 최신 가이드 2026`(`1주 생존 36.6% · 수명 11일 장수형`)** |
| 제목 수명·예상 수명·유통기한 | “데이팅 앱 추천 TOP 5, 어디가 좋을까?” → **`예상 수명 9.7일` · `1주 생존 27.9% [보통]` · `오늘(2026-12-26) 발행하면 예상 유통기한 2027-01-05`** + 문법 추천·TOP 30.8% · 질문형 24.9% · 숫자 29% + “질문형은 24.9%로 가장 빨리 사라집니다” + “이 제목은 인용 문법 2개 겹침 — 0개 21.9%(9일) → 4개 이상 37.3%(11.2일)” + **`질문형을 떼면 1주 수명 예상 27.9% → 30.8% (+2.9%p)`** + **수명 연장안 3** 첫 안 “34.6% · 10.7일 2026 데이팅 앱 추천 TOP 5 최신 정리(물음표 떼기)” + 복사 · `수명 검사서 PNG` **289,837B** · `?t=` 링크로 같은 결과 재현 |
| 수명 검사서 PNG | 1080×1350 `ai-reads-lifespan-report.png` — 제목 · `27.9% [보통]` · `예상 수명 9.7일` · 주홍 테두리 **`유통기한 2027-01-05 (오늘 발행 기준)`** 도장 · 문법 3행 · 처방 3줄(26.4일 vs 8.9일 · 문법 4개 이상 37.3%) · 289,837B |
| 1면 카드 PNG | 1080×1350 `ai-reads-1myeon.png` — 헤드라인 `데이팅 앱 순위` · **`이 제목 예상 수명 10.7일 · 1주 생존 34.8% (보통)`** 줄 · 210,569B |
| 1면 헤드라인·지수·5법칙 | “제목에도 유통기한이 있다 — AI가 인용한 제목의 **평균 수명은 9.6일**” · 주간 제목 수명 지수 22.8% → 31.2% → 29.5% · 5번째 발견 `37.3% 인용 문법을 4개 이상 겹친 제목은 37.3%가 살아남는다 — 0개는 21.9%` · 6번째 발견 `8.2% 유튜브·인스타그램 제목은 110개 중 9개만 다음 주에도 남는다 — 포털·블로그(32.4%)의 1/4` · `제목 수명 5법칙 ① … 1.6배 … ② … 1/3 … ③ … 3.5배 … ④ 인용 문법을 4개 이상 겹치면 1.7배 오래 산다 — 4개 이상 37.3% vs 0개 21.9% ⑤ 유튜브·인스타그램 제목은 4배 빨리 죽는다 — 8.2% vs 포털·블로그 32.4%` · `.fp-rules-t` 글자색 rgb(246,241,230)(종이) on rgb(200,65,43)(주홍) |
| 출처 유형별 수명 · 저장 제목 D-day | 1면 6번째 발견 `8.2% 유튜브·인스타그램 제목은 110개 중 9개만 다음 주에도 남는다 — 포털·블로그(32.4%)의 1/4` · 06 `.type-life` `어디에 올린 제목이 오래 사나 — 출처 유형별 1주 생존율 언론 매체 50%(54개 중 27개 · 14일) · 포털·블로그 32.4% … 유튜브·인스타그램 8.2%` · 제목 저장 → `예상 수명 10.1일 (저장일 기준 유통기한 2027-01-05 · D-11)` · `weekline` 에 `매주 월요일 09:10 자동 갱신(snapshot.yml) ↗` 링크 |
| 1면 실시간 재계산 | `/api/sources` 200 → “원본 API 응답(/api/sources)으로 방금 다시 계산” |
| 첫 HTML(JS 없이) | **77409B** · `01 — 내 제목 짓기` → `id="kw"` → `id="sug"` → `id="ideas"` → `02 — 이번 주 1면` → `주간 제목 수명 지수` → `제목 수명 5법칙` → `유튜브·인스타그램 제목은 110개 중 9개만` → `장수 제목 명예의 전당` · 질문 39곳 링크 40개 · dirnav 주입 · `sitemap.xml` 665 · `robots.txt` 200 |
| 주소·헤더 | `/app.js` 200 **107,451B** · `/data/lifespan.json` 200 **9,109B** · `/q/dating-apps-ko/` · `/c/software-social-dating/` · `/design/` · `/api/category/…` · `/api/health` · `/api/suggest` 200 |
| 1280×720 | `scrollWidth = 1280` · 제목 3안 3열(337px×3) · 버튼 4개 한 줄(높이 23px, bottom 598/627/627 ≤ 720) · `AIC Serif KR` 로드 true · 콘솔 오류 0 |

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
- 제목 수명(1주 생존율)은 대표 6개 카테고리 · 측정 주 4개의 상위 50개 인용 도메인 `urls[]`(도메인당 최대 10개)에 공개된 제목을 URL 기준으로 비교한 값이며, 전체 한국어 지수를 대표하지 않습니다. **예상 수명(일) = 7 ÷ (1 − 1주 생존율)** 은 관측된 1주 생존율을 매주 같다고 보고 기하분포 기댓값으로 환산한 근사치이고(‘오늘 발행하면 유통기한’ = 오늘 + 반올림한 예상 수명), 1주 생존율 자체는 실측입니다.
- 제목 3안은 인용 제목의 문법을 조합한 **작명 예시**이며 실제 인용을 보장하지 않습니다. 1면 카드의 문법·수치·인용 예는 실제 API 값이고, 헤드라인은 내가 고른 ‘작명 예시’입니다. 화면 수치는 상위 50개 인용 도메인의 `urls[]`(도메인당 최대 10개)에 공개된 제목 기준입니다.
