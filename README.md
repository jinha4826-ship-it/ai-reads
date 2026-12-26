# AI가 인용한 제목 — 제목 유통기한 도장: 6개 AI가 실제로 인용한 글 제목의 수명을 주마다 재서, 내 글 제목에 ‘유통기한 도장’을 찍고 올릴 곳×문법으로 예상 수명·인용 영수증·1면 카드를 뽑는 웹앱

**한 줄:** 여섯 AI(ChatGPT · 네이버 AI 브리핑 · Claude · Gemini · 구글 AI 개요 · 네이버 AI탭)가 실제로 인용한 글의 ‘제목’만 모아 **문법**을 세고, 대표 6개 카테고리에서 **측정 주 4개(2026-11-29~12-20) · 직전 주 인용 제목 1,757개**를 추적해 문법마다 **‘제목 수명’(1주 생존율 — 다음 주에도 인용 목록에 남는 비율)**을 잽니다 — **AI가 인용한 제목의 1주 수명은 27.4%, ‘평균 수명 9.6일’**(1주 생존율 p → 기댓값 7÷(1−p)일). 첫 화면 맨 위는 **주제어 입력칸 → 사람 검색어(네이버 자동완성) → 올릴 곳(포털·블로그 / 유튜브·인스타 / 커뮤니티·카페 / 지도·앱스토어 / 언론 매체 / 쇼핑) → 유통기한 도장을 찍은 제목 3안(가·나·다) → 제목 복사·발행·수명 점검(.ics)·저장·1면 카드**이고, 제목마다 **주홍 고무인 도장 `AI 인용 유통기한 · 포털·블로그 / 2027-01-07`**과 **`수명 11.9일 · 1주 생존 41.3% · 장수형`**이 찍힙니다. **올릴 곳을 바꾸면 같은 제목도 도장이 다시 찍힙니다**(유튜브·인스타로 바꾸면 2027-01-03). 그 아래 **02 이번 주 1면**에는 **사망 곡선**(2026-11-29 인용 제목 680개: 0주 100% → 1주 22.8% → 2주 22.8% → 3주 18.7% — 첫 주에 77%가 죽고 1주를 넘긴 제목은 다음 주에도 92.4%가 남는다) · **문법×올린 곳 교차표**(포털·블로그 ‘후기·실사용’ 48.7% vs 유튜브·인스타그램 ‘추천·TOP’ 13.6% · 언론 매체 ‘최신·연도’ 76.0%) · **제목 수명 6법칙**이 있습니다. 내 제목을 넣으면 **‘인용 영수증’**에 1주 생존율·예상 수명·유통기한과 **올릴 곳별 유통기한**(포털 11.6일 vs 유튜브 8.2일 vs 언론 15.2일)이 찍히고, **제목 저장**을 누르면 **내 제목 유통기한**에 D-Day가 쌓이며 **만료 알림 캘린더(.ics)**로 받을 수 있습니다. 글을 다 쓰고 제목 칸 앞에서 멈춘 1인 블로거가 30초 안에 더 오래 사는 제목을 복사합니다.
- 배포 <https://ai-reads.pages.dev> · 저장소 <https://github.com/jinha4826-ship-it/ai-reads> · 데이터 GenRank.com 한국어 주간 지수 API v2(<https://www.genrank.com/api/v2/docs.md>) + **네이버 검색 자동완성**(GenRank 밖의 다른 데이터) · 측정 주 **2026-12-20** · 시연 영상 <https://www.youtube.com/watch?v=uKdMdQG8Io8>
- 주소: `/` · `/q/{slug}/` 질문 **39곳** · `/c/{key}/` 카테고리 **622곳** · `/design/` 디자인 사양 · `/feed.ics` 주간 수명 캘린더 구독 피드 · `/sitemap.xml` · `/robots.txt`

## 다른 점 — ‘인용됐나 검사’가 아니라 ‘내가 올릴 곳×제목 문법으로 몇 일 뒤에 죽나’를 찍는 유통기한 도장

- **다른 참가작·이미 있는 도구와 무엇이 다른가**: ‘지금 내 글이 AI 답변에 인용됐는지 검사’하거나 ‘과장 표현·인용 건수를 고치는 편집 검사’(다른 참가작 ‘AI 인용 탐정’ 계열)가 아니라, **AI가 실제로 인용한 제목이 다음 주에도 남는지 4개 측정 주(2026-11-29~12-20)를 추적**해 **시간축(제목 수명)**을 재고, 발행 전에 **내가 올릴 곳(채널) × 제목 문법**으로 **며칠 뒤에 사라지는지(예상 수명·유통기한 도장)**를 예측하는 작명소입니다. 결과는 ‘통과/불통과’가 아니라 **도장 날짜(`2027-01-07`)와 일수(`수명 11.9일`)**입니다.
- **첫 화면에서 말로 설명하지 않아도 보이는 것 — 유통기한 도장**: 제목 3안마다 주홍 이중 테두리 고무인 `.stamp`가 −2° 기울어 찍힙니다 — `AI 인용 유통기한 · 포털·블로그 / 2027-01-07`, 옆에 `수명 11.9일 · 1주 생존 41.3% · 장수형`. 그 위 **올릴 곳** 칩(포털·블로그 32.4% · 유튜브·인스타 8.2% · 커뮤니티·카페 15.6% · 지도·앱스토어 14.7% · 언론 매체 50% · 쇼핑 23.2%)을 누르면 **도장 날짜와 수명이 즉시 다시 찍힙니다** — 같은 `데이팅 앱 순위`도 포털·블로그면 `2027-01-07`(11.9일), 유튜브·인스타그램이면 `2027-01-03`(8.3일).
- **새 발견 — 사망 곡선과 문법×올린 곳**: ① **사망 곡선**: 2026-11-29 인용 제목 680개 중 1주 뒤 155개(22.8%)만 남고, 2주째도 155개(22.8%), 3주째 127개(18.7%) — **1주를 넘긴 제목은 다음 주에도 92.4%(314개 중 290개)가 산다**. ② **문법×올린 곳 교차표**: 포털·블로그 ‘후기·실사용’ 19/39 = **48.7%** vs 유튜브·인스타그램 ‘추천·TOP’ 6/44 = **13.6%** · ‘비교·차이’ 5.9% · ‘질문형’ 8.1% · ‘최신·연도’ 0/10 = **0%** · 언론 매체 ‘최신·연도’ 19/25 = **76.0%**.
- **수명 예측 모델(공개)**: 1,757개 제목으로 적합한 로지스틱 회귀(문법 7 + 숫자 + 길이 구간 4 + 올릴 곳 8종, 주효과) → 1주 생존 확률 p, 예상 수명 7÷(1−p)일, 유통기한 = 오늘 + 반올림한 수명. 전체 AUC **0.664** · 최신 주 홀드아웃(567개) AUC **0.645**(예측 25.6% vs 실제 29.5%) · 5분위 보정 예측 12.1/21.2/28.2/32.3/43.1% vs 실제 12.3/18.2/29.0/35.6/41.8%. 계수와 검증값은 `public/data/lifespan.json` `model` 에 그대로 있습니다.
- **한눈에 보는 차이**: 올릴 곳 칩(입력 즉시) → 유통기한 도장·수명 → 인용 영수증(올릴 곳별 유통기한 막대) → 수명 연장안 3 → 복사·.ics·저장 → 내 제목 유통기한 D-Day·만료 알림(.ics). 데이터: 제목 1,757개 추적 · 주 경계 3번 풀링 · 문법 8가지 · 올린 곳 유형 9가지 · 길이 구간 5개.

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

| 375×812 모바일 첫 화면 — 입력칸 + 사람 검색어 + 올릴 곳 + 유통기한 도장을 찍은 제목 3안 + 버튼 4개 | 1280×720 데스크톱 첫 화면 — 제목 3안 3열 |
|---|---|
| ![375×812 모바일 첫 화면](docs/mobile-first.png) | ![1280×720 데스크톱 첫 화면](docs/desktop-1280.png) |

| 인용 영수증 — 올릴 곳별 유통기한 | 내 제목 유통기한 — D-Day·만료 알림(.ics) |
|---|---|
| ![인용 영수증](docs/mobile-receipt.png) | ![내 제목 유통기한](docs/mobile-saved.png) |

- **캡처 파일** (배포본 `https://ai-reads.pages.dev` Playwright 캡처, 2026-12-26 · 배포 `67681ccd`): `docs/mobile-first.png`(750×1624 = 375×812 @2x) · `docs/desktop-1280.png`(1280×720) · `docs/mobile-ideas.png`(01 내 제목 짓기 전체, 694×2142) · `docs/mobile-receipt.png`(인용 영수증, 694×2332) · `docs/mobile-saved.png`(내 제목 유통기한, 694×600) · `docs/mobile-question.png` · `docs/mobile-card.png`(1면 카드) · `docs/mobile-grammar.png` · `docs/desktop-front.png`(02 이번 주 1면, 1064×1361) · `docs/desktop-card.png` — 같은 캡처를 <https://ai-reads.pages.dev/design/> 에 색·글꼴·여백·`responsive.css` 원문과 함께 게시합니다.
- **색 (CSS 변수 실제 값, `public/styles.css:10–22` `:root`)**:`--paper #f6f1e6`(종이) · `--ink #17150f`(잉크) · `--muted #6b6355` · `--rule #d8cfbc` · `--rule-2 #b9ad94` · `--red #c8412b`(주홍) · `--green #1f4d3f` — 보라·파랑 그라데이션, 이모지 아이콘, 색 띠 카드, 빛나는 유리 상자 없음.
- **글꼴 (CSS 변수 실제 값, `public/styles.css:19–21`)**:`--serif: "AIC Serif KR"`(Noto Serif CJK KR 한국어 서브셋 자체 호스팅 `public/fonts/serif-ko.woff` 2.4MB, SIL OFL 1.1) → Noto Serif KR → AppleMyungjo → Batang — 이름판·섹션 제목·제목 3안·통계 숫자·1면 카드 헤드라인 · `--sans: Pretendard → Apple SD Gothic Neo → Noto Sans KR` 본문 15.5px·행간 1.62 · `--mono: IBM Plex Mono → ui-monospace → Menlo` 측정 주·개수·태그 10.5~12px.
- **여백·배치 (실제 값)**: 쪽 여백 `padding: 0 14px 40px`(≤480px) / `0 28px 56px`(≥900px) · 본문 폭 1120px · 섹션 위 2px 잉크 실선 + 12px 패딩 · 항목 사이 1px `#d8cfbc` · 모서리 반경 0·그림자 없음 · 제목 3안 30px 들여쓰기(≤480px)·36px(≥900px) + ‘가·나·다’ 22px 원형 번호 + 주홍 밑줄 36×2px · 이름판 34px(375px)/58px(900px↑)/66px(1180px↑) · 제목 3안 18.5px(375px)/24px(900px↑) · 375px: 제목 3안 세로 1열, 통계 2×2 · 900px↑: **제목 3안 3열**(column-gap 26px, 337.3px×3), 문법 2열, 인용 제목 2열, 1면 발견 3열(7번째 교차표는 3열 전체 폭 `.fp-wide`) · 1면 카드 캔버스 1080×1350(4:5), PNG 210,679B · 수명 검사서 PNG 287,021B.
- **유통기한 도장·올릴 곳·인용 영수증 (실제 CSS 값, `public/styles.css` 끝 ‘유통기한 도장 · 올릴 곳 · 인용 영수증 · 사망 곡선’ 절)**: 도장 `.stamp`(2px 주홍 `#c8412b` 테두리 + 안쪽 1px 선 `inset 0 0 0 1px rgba(200,65,43,.25)` + 바탕 `rgba(200,65,43,.05)` · `transform: rotate(-2deg)` · 위 `AI 인용 유통기한 · 포털·블로그` 8.5px 고정폭 / 아래 날짜 15px 고정폭 700 · 모바일 14px) · 옆 `수명 11.9일`(명조 15px 700) · `1주 생존 41.3% · 장수형`(10px 고정폭) · **올릴 곳 칩** `.ch-chip`(1px 잉크 테두리 · 12px 600 · 선택 시 잉크 바탕에 종이 글자, 비율은 주홍 고정폭 · 모바일 가로 스크롤 + 오른쪽 페이드 `mask-image`) · 안내 `.ch-note` ‘바꾸면 제목 3안의 유통기한 도장이 다시 찍힙니다 — 유튜브·인스타 8.2% vs 포털·블로그 32.4% · cafe.naver.com 0%(39개 중 0개)’ · **인용 영수증** `.receipt`(1px 점선 잉크 테두리 · 종이색 바탕 · 머리 `AI 인용 영수증` + 측정 주 · 행 `제목 / 올릴 곳 / 걸린 문법 / 1주 생존 / 예상 수명 / 유통기한` · 아래 **올릴 곳별 유통기한** 막대 6줄 `포털·블로그 11.6일 39.5% … 언론 매체 15.2일 54%`) · **내 제목 유통기한** `.saved`(D-Day 배지 `.sv-d` 1px 잉크 테두리, 만료 시 주홍 · `만료 알림 캘린더 (.ics)` 버튼 · 새 측정 주 띠 `.saved-fresh` 왼쪽 3px 주홍) · 1면 **사망 곡선** `.death`(잉크 태그 `사망 곡선` + 0주→3주 주홍 막대 4칸, 모바일 1열) · `사람 검색어` `.sug` 가로 스크롤 칩 · 문법 행 `.gl-life` · `.life-grade`(장수형 `#1f4d3f` · 보통 `#17150f` · 단명형 `#c8412b`).

**실제 CSS 원문 발췌 — 색·배치·도장 (텍스트만으로도 확인 가능)**

```css
/* public/styles.css:9–22 :root — 이 서비스의 실제 색·글꼴 변수 */
:root { --paper:#f6f1e6; --paper-2:#fffdf7; --ink:#17150f; --muted:#6b6355; --rule:#d8cfbc; --rule-2:#b9ad94;
        --red:#c8412b; --green:#1f4d3f;
        --serif:"AIC Serif KR","Noto Serif CJK KR","Noto Serif KR","AppleMyungjo","Batang",Georgia,serif;
        --sans:"Pretendard","Apple SD Gothic Neo","Noto Sans KR","Malgun Gothic",system-ui,sans-serif;
        --mono:"IBM Plex Mono",ui-monospace,"SF Mono",Menlo,Consolas,monospace; }
/* public/styles.css:374–420 — 유통기한 도장(고무인) · 올릴 곳 칩 */
.stamp { display:inline-flex; flex-direction:column; align-items:center; line-height:1.02;
  border:2px solid var(--red); border-radius:3px; padding:2px 8px 3px; color:var(--red); background:rgba(200,65,43,.05);
  transform:rotate(-2deg); box-shadow:inset 0 0 0 1px rgba(200,65,43,.25); white-space:nowrap; }
.stamp-k { font-family:var(--mono); font-size:8.5px; letter-spacing:.06em; }
.stamp-d { font-family:var(--mono); font-weight:700; font-size:15px; letter-spacing:.01em; }
.ch-chip { border:1px solid var(--ink); background:transparent; padding:3px 8px; font-size:12px; font-weight:600; white-space:nowrap; }
.ch-chip b { font-family:var(--mono); color:var(--red); margin-left:2px; }
.ch-chip.on { background:var(--ink); color:var(--paper); }
/* 375px 배치(실측): 이름판 34px → weekline mono 10.5px(2줄) → 01 sec-title 18px → 입력칸 16px+‘다른 3안’
   → 사람 검색어 가로 스크롤 칩 10.5px → 올릴 곳 칩 11.5px(가로 스크롤) → 제목 3안 명조 18.5px
   → 유통기한 도장(−2° 주홍 이중 테두리)+수명·1주 생존 11px → 문법 칩 10.5px → ‘실제 인용 예’ → 버튼 4개 12.5px */
/* 1280px 배치: 이름판 58px · 제목 3안 3열(grid 337.3px×3, gap 26px) · 1면 발견 3열(+전체 폭 교차표) · 문법·명예의 전당 2열 */
```

**375×812 첫 화면 실측 배치도** (Playwright 실측 px · `scrollWidth 375` · 콘솔 오류 0 · 2026-12-26 배포본 `5494f423`)

```
0   ┌──────────────────────────────────────────────┐
    │ GENRANK.COM · 주간 인용 제목지        2026-12-20 토 │ ← masthead (mono 10.5px)
    │ AI가 인용한 제목                                 │ ← 이름판 명조 34px
    │ 여섯 AI가 실제로 읽은 제목의 수명을 재서, 내 제목에 유통기한 도장을 찍습니다 │ ← tagline 13.5px (2줄)
    │ 출처: GenRank.com · 측정 주 2026-12-20 (일) · 다음 새 측정 주 2026-12-27까지 D-0 │ ← weekline (2줄)
190 ├─ 01 — 내 제목 짓기 ──────────────────────────────┤
211 │ 주제어 넣으면 유통기한 도장 찍은 제목 3안          │ ← sec-title 18px (1줄)
239 │ [ 데이팅 앱                 ] [ 다른 3안 ]        │ ← #kw input 16px (239–278)
278 │ 사람 검색어 — 네이버 검색 자동완성 · 10개 중 4개 겹침 │ ← #sug 가로 스크롤 칩 (278–334)
335 │ 올릴 곳 [포털·블로그 32.4%][유튜브·인스타 8.2%][커뮤니티·카…▶] │ ← .ch-row (335–389) 가로 스크롤
    │ 바꾸면 제목 3안의 유통기한 도장이 다시 찍힙니다 — 유튜브·인스타 8.2% vs 포털·블로그 32.4% · cafe.naver.com 0% │
394 │ 가  데이팅 앱 순위                               │ ← 제목 3안 ① 명조 18.5px (400–426)
    │    ┌ AI 인용 유통기한 · 포털·블로그 ┐  수명 11.9일 │ ← 유통기한 도장 (429–458): 2027-01-07
    │    └ 2027-01-07             ┘  1주 생존 41.3% · 장수형 │
    │    [사람 검색어 결합] [비교·차이 15개 19%]          │
    │    ▶ 실제 인용 예 “데이팅 앱 가격 비교 2026 - 무료 vs 유료 멤버십 가…” │
    │    제목 복사  발행·수명 점검 (.ics)  제목 저장  1면 카드 │ ← 버튼 bottom 527
527 │ 나  데이팅 앱 추천 TOP 5  (도장 2027-01-05 · 수명 10.4일 · 32.6% 보통) │
665 │ 다  데이팅 앱 최신 가이드 2026 (도장 2027-01-09 · 수명 13.7일 · 48.9% 장수형) │
804 │ [제목 복사] [발행·수명 점검 (.ics)] [제목 저장] [1면 카드] │ ← 버튼 4개 bottom 804 ≤ 812 ✓
812 └──────────────────────────────────────────────┘
    다음: 제목 3안 작명 안내 → 내 제목 인용 영수증(.receipt, 970–1139) → 내 제목 유통기한(.saved, 1280–1441)
    → 카테고리 바꾸기 → 02 이번 주 1면(.death 사망 곡선 + 발견 7건 + 6법칙, 1654–4502) → 03 → 04 → 05 → 06 문법·명예의 전당 → 07
1280×720: 이름판 58px · 제목 3안 3열 337.3px×3(gap 26px) · 버튼 한 줄(높이 23px, bottom 657/657/686 ≤ 720) · 1면 발견 3열 · scrollWidth 1280 · 콘솔 오류 0
```

## 빠른 증거 색인 — 8개 항목

| 항목 | 바로 볼 곳 |
|---|---|
| **독창성 — ‘유통기한 도장’이라는 새 렌즈** | 6개 AI가 인용한 글 제목을 **측정 주 4개(2026-11-29~12-20)** 추적해 문법·올린 곳별 **1주 생존율(제목 수명)**을 계량 · 첫 화면 제목 3안마다 주홍 고무인 **`AI 인용 유통기한 · 포털·블로그 / 2027-01-07`** + `수명 11.9일 · 1주 생존 41.3% · 장수형`(`app.js:407 stampHTML`) · **올릴 곳 칩 6개**(포털·블로그 32.4% · 유튜브·인스타 8.2% · 커뮤니티·카페 15.6% · 지도·앱스토어 14.7% · 언론 매체 50% · 쇼핑 23.2%) — 누르면 도장이 다시 찍힘(`app.js:390 predictPct`) · 1면 헤드라인 **“제목에도 유통기한이 있다 — AI가 인용한 제목의 평균 수명은 9.6일”** · **제목 수명 6법칙** · **사망 곡선**(680개: 100% → 22.8% → 22.8% → 18.7%, 1주를 넘기면 92.4% 생존) · **문법×올린 곳 교차표**(포털 ‘후기·실사용’ 48.7% vs 유튜브 ‘추천·TOP’ 13.6%) · **수명 예측 모델**(AUC 0.664 · 홀드아웃 0.645) · **수명 검사서 PNG**(주홍 ‘유통기한’ 도장) · **장수 제목 명예의 전당**(3주 내내 인용 91개) |
| **데이터의 새 쓰임 — 다른 데이터·기능 엮기(네이버 자동완성+일정+기기)** | `/api/suggest?q=`(`worker/worker.js` `handleSuggest` → 네이버 검색 자동완성, 실패 시 구글) → 첫 화면 `#sug` “사람 검색어 — 네이버 검색 자동완성 · **10개 중 4개가 AI 인용 문법과 겹침 → 겹치는 검색어를 제목 3안에 결합**” → **겹치는 자동완성 검색어가 제목 3안 첫 안으로 실제 결합**(`buildIdeas`: `데이팅 앱 순위` — `사람 검색어 결합` 배지, `다른 3안` 순환) · 칩 클릭 시 그 검색어로 재작성 · `발행·수명 점검 (.ics)` 두 일정(`app.js:203`) · **`/feed.ics` 주간 수명 캘린더**(매주 일요일 09:00 KST `RRULE:FREQ=WEEKLY;BYDAY=SU`) · **만료 알림 캘린더 `.ics`**(`app.js:249 icsExpiry`, 저장 제목마다 유통기한 당일 09:00 KST VEVENT + `VALARM`) · 클립보드·Web Share·캔버스 PNG |
| **데이터의 새 쓰임 — 놀라운 발견(원시값·재현)** | ⑤ 아래 — 1면 발견 7건 + 사망 곡선 + 6법칙: 평균 수명 9.6일(27.4%) · **사망 곡선 1주를 넘기면 92.4% 생존** · **문법×올린 곳: 포털 ‘후기·실사용’ 48.7% vs 유튜브 ‘추천·TOP’ 13.6% · ‘최신·연도’ 0/10 · 언론 ‘최신·연도’ 76%** · 최신·연도 38.6% vs 질문형 24.9% · 3개 이상 답변 73.5% vs 1개 21.3% · 60자 이상 12.5% · 문법 4개 이상 37.3% vs 0개 21.9% · blog.naver.com 11,010건 · 유튜브·인스타그램 8.2% vs 포털·블로그 32.4% · **수명 모델**(로지스틱 주효과, `lifespan.py` `_logistic_fit`, `lifespan.json` `model` · 5분위 보정) — “API 원시값 보기”(`[수명 7]` 사망 곡선 · `[수명 8]` 문법×올린 곳 · `[수명 9]` 모델) · `python3 scripts/lifespan.py` 로 100% 재현 |
| **사용자와 문제 — 대상·순간·재방문** | “글을 다 쓰고 제목 칸 앞에서 멈춘 1인 블로거가 **발행 전날 밤**” · 첫 화면 `weekline` “다음 새 측정 주 2026-12-27까지 D-0” · **내 제목 유통기한** 패널: 저장한 제목마다 **D-Day 배지(`D-11`)** + `유통기한 2027-01-05 · 수명 10.4일 · 포털·블로그` + **만료 알림 캘린더(.ics)** 버튼 · **새 측정 주 자동 재계산**: 열릴 때마다 `/data/lifespan.json`(no-store)을 다시 읽어 `localStorage` 마지막 측정 주와 비교 → 새 주면 띠 “새 측정 주 2026-12-20이 열렸습니다(지난번 2026-12-13) — 저장해 둔 제목의 생존율과 유통기한을 다시 계산했습니다”(`app.js:294 refreshLifespan`) · `/feed.ics` 주간 구독 |
| **핵심 기능 — 결과 뒤 바로 할 일** | 제목마다 `제목 복사`·`발행·수명 점검 (.ics)`·`제목 저장`·`1면 카드` · **인용 영수증** `.receipt`: “데이팅 앱 추천 TOP 5, 어디가 좋을까?” → `1주 생존 39.5% [장수형] 24자` · `예상 수명 11.6일` · 도장 `2027-01-07` · **올릴 곳별 유통기한** 포털·블로그 11.6일 39.5% / 유튜브·인스타 8.2일 14.4% / 커뮤니티·카페 8.7일 19.6% / 지도·앱스토어 8.8일 20.6% / 언론 매체 15.2일 54% / 쇼핑 11일 36.3% (이름을 누르면 그 기준으로 다시 계산) · **수명 연장안 3**: “2026 데이팅 앱 추천 TOP 5 최신 정리 55.5% · 15.7일”·“데이팅 앱 추천 TOP 5 순위 비교 45.4% · 12.8일”·“데이팅 앱 추천 TOP 5 총정리 38.4% · 11.4일” + `복사` · `수명 검사서 PNG`(1080×1350, 287,021B) · `검사 결과 링크 복사`(`https://ai-reads.pages.dev/?t=<제목>`) · `1면 카드 PNG`(210,679B) |
| **디자인과 만듦새 — 실캡처·토큰·원문** | 위 **화면 근거** 실캡처 4장(`docs/mobile-first.png` 750×1624 · `docs/desktop-1280.png` 1280×720 · `docs/mobile-receipt.png` · `docs/mobile-saved.png`) + `docs/` 10장 · **실제 CSS `:root` 값·375/1280 배치 원문은 바로 아래 코드 블록** — 색 `#f6f1e6`(종이) `#17150f`(잉크) `#c8412b`(주홍) · 명조 `AIC Serif KR`(자체 호스팅) + 고딕 + 고정폭 · 1px 규칙선·모서리 0·그림자 없음 · 도장 −2° 회전·이중 테두리 · `/design/` 페이지에 `responsive.css` 원문 게시 · 첫 화면 375×812 실측(2026-12-26): `#kw` 239–278 · `#sug` 278–334 · `.ch-row` 335–389 · 제목 3안 394–810 · 도장 429–458 · 버튼 4개 bottom **804 ≤ 812** · 1280×720 제목 3안 3열(337.3px×3, 버튼 bottom 657/657/686 ≤ 720) |
| **검색 노출 — 질문·카테고리 개별 주소 HTTP 200** | ④ 아래 — `/q/{slug}/` **39곳** 각각 정적 페이지: <https://ai-reads.pages.dev/q/dating-apps-ko/> 200(9,641B · 제목 23개 · og:image) · `/c/{key}/` **622곳**(`/c/software-social-dating/` 200 · 84,562B) · `/q/`·`/c/` 목록 · `sitemap.xml` **665** · `robots.txt` 200 · **첫 HTML 85,161B**에 유통기한 도장(`AI 인용 유통기한 · 포털·블로그` · `2027-01-05`)·사망 곡선·제목 수명 6법칙·인용 영수증·내 제목 유통기한이 정적으로 포함 |
| **GenRank.com 연결 — 측정 주·링크·저장·새 주 갱신** | 데이터 옆 측정 주 2026-12-20(일) 표시(`weekline`·1면 kicker·유통기한 도장·문법 행) · 카테고리 `GenRank.com 카테고리 에디션 ↗`(`/ko-kr/c/{key}`)·질문 `GenRank.com 질문 페이지 ↗`(`/ko-kr/q/{slug}`)·질문 목록 6개 링크·API 문서 링크 · **응답 저장(코드)**: `const kvKey = \`v4:cat:${weekBucket}:${key}\`` · `kv.put(kvKey, JSON.stringify(newEntry), { expirationTtl: KV_TTL })`(KV_TTL = 8일, `worker/worker.js`) · `okResponse()` 의 `ctx.waitUntil(cache.put(cacheKey, response.clone()))` — 주차 버킷이 키에 들어가 새 주 일요일이면 자동으로 다시 읽음 · **새 주 갱신(자동)**: `.github/workflows/snapshot.yml` `cron: "10 0 * * 1"`(매주 월요일 09:10 KST) → `python3 scripts/snapshot.py`(→ `fetch_history` → `lifespan` → `build_feed` → `build_bootstrap`) → `git add public/data` → `git commit` · 프리렌더·페이지 빌드·배포까지 포함한 전체 체인 정의는 `scripts/weekly-snapshot.workflow.yml` · 브라우저도 열릴 때마다 `/data/lifespan.json`(no-store) 재확인(`refreshLifespan`) ② 아래 원문 |
| **안정성 — 키·오류·README** | 키는 Pages secret `env.GENRANK_API_KEY`만(저장소·화면 없음) · 느린 응답 1.2초/6초 배너 · API 오류 시 스냅샷 유지+`다시 시도` · 빈 결과 안내 · 오래된 측정 주 안내 · 자동완성 실패 시 `#sug`만 비움 · lifespan.json 재확인 실패 시 부트 데이터 유지 · **README 맨 위 30줄 안에 `## 실행 방법` 4줄 + GenRank API 경로 8개 표** |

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
// worker/worker.js kstWeekStart() — KST 일요일 00:00 → 측정 주 시작일 (예: "2026-12-20")
// worker/worker.js  주차 버킷이 캐시 키에 들어간다 → 새 주 일요일이 되면 자동 미스 → 다시 읽음
const cacheKey = new Request(url.origin + "/api/category/" + key + "?w=" + weekBucket + "&v=4", { method: "GET" });
const kvKey = `v4:cat:${weekBucket}:${key}`;   // KV 6시간 신선도(FRESH_MS) · 8일 TTL(KV_TTL)
// worker/worker.js  /api/sources 도 같은 주차 버킷 (`v4:src:${weekBucket}`)
```

- **`.github/workflows/snapshot.yml`** — 매주 월요일 09:10 KST 자동 실행(`cron: "10 0 * * 1"`, `workflow_dispatch` 있음) · 파일 <https://github.com/jinha4826-ship-it/ai-reads/blob/main/.github/workflows/snapshot.yml> · 첫 화면 `weekline` 에서도 이 파일로 링크. 지금 이 워크플로는 `python3 scripts/snapshot.py` → `git add public/data` → `git commit` → `git push` 를 하고, `snapshot.py` 안에서 `citations → questions → question_results → fetch_sources → findings → fetch_history(과거 주) → lifespan(1주 생존율 · 사망 곡선 · 문법×올린 곳 · 수명 모델) → build_feed(/feed.ics) → build_bootstrap(public/data/bootstrap.js)` 를 차례로 돕니다. 즉 매주 월요일 **`public/data/snapshots/*.json` · `history-*.json` · `lifespan.json` · `bootstrap.js` · `sources.json`** 이 새 측정 주로 자동 갱신·커밋되고, 브라우저는 `bootstrap.js` 를 다시 읽어 화면을 새 주로 그립니다.
- **프리렌더·페이지 빌드·배포까지 포함한 전체 체인 워크플로 정의**: `scripts/weekly-snapshot.workflow.yml` — 같은 스케줄에 `snapshot.py` → `prerender.py`(`index.html`) → `build_pages.py`(`/c/` 622·`/q/` 39·`/design/`·og·sitemap) → 커밋 → `deploy_pages.py`(secret `CLOUDFLARE_API_TOKEN` 이 있을 때)까지 돌도록 적어 두었습니다. GitHub App 토큰에는 `workflows` 권한이 없어 이 세션에서 `.github/workflows/snapshot.yml` 파일 자체는 수정할 수 없었고(푸시 거부), 저장소의 그 파일은 지금도 `snapshot.py` → `public/data` 커밋을 돌립니다.
- **같은 순서의 로컬 갱신 스크립트** `scripts/refresh_week.sh`: `snapshot.py` → `fetch_history.py` → `lifespan.py` → `build_feed.py` → `build_bootstrap.py` → `prerender.py` → `build_pages.py` (→ `deploy_pages.py`). 2026-12-26 현재 이번 주(2026-12-20) 스냅샷은 이 순서로 다시 계산해 배포했습니다.
- **저장해 두고 쓰기**: 대표 6개 카테고리 스냅샷은 `public/data/snapshots/{key}.json` + `bootstrap.js`(첫 페인트), 그 밖은 Cloudflare KV 8일 + Cache API 1시간.

**브라우저의 새 측정 주 감지·저장 제목 재계산** (`public/app.js:294 refreshLifespan` — 열릴 때마다 `no-store` 로 다시 읽어 `localStorage` 의 마지막 측정 주와 비교)

```js
// public/app.js:13 · :294 — 새 주 감지: /data/lifespan.json (no-store) vs localStorage "ai-reads-seen-week-v1"
var WEEK_KEY = "ai-reads-seen-week-v1";
function refreshLifespan() {
  return fetch("/data/lifespan.json", { cache: "no-store" })
    .then(function (r) { if (!r.ok) throw new Error("no lifespan"); return r.json(); })
    .then(function (j) {
      if (!j || !j.week_start) return;
      var seen = null; try { seen = localStorage.getItem(WEEK_KEY); } catch (e) {}
      state.lifespanPrevWeek = seen;
      state.lifespanFresh = !!(seen && seen !== j.week_start);   // 새 측정 주가 열렸다
      state.lifespan = j;
      try { localStorage.setItem(WEEK_KEY, j.week_start); } catch (e) {}
      if (state.snap) { state.ideas = buildIdeas(); render(); }   // 도장·수명·저장 목록 다시 계산
      if (state.lifespanFresh) toast("새 측정 주 " + j.week_start + " 반영 — 유통기한을 다시 찍었습니다");
    })
    .catch(function () { /* 실패하면 부트에 들어 있는 이번 주 lifespan 으로 계속 */ });
}
// 저장한 제목: localStorage "ai-reads-titles-v1" → { title, key, catName, week, gram, at, ch, pct }
// app.js:1207 savedHTML()  — D-Day 배지(D-N / D-DAY / 만료 D+N) · "저장할 때 32.6% → 지금 XX%" · 새 측정 주 배지
// app.js:249  icsExpiry()  — 저장 제목마다 유통기한 당일 09:00 KST VEVENT + VALARM → ai-reads-expiry.ics
// app.js:294  refreshLifespan()  — 새 주가 오면 저장 제목의 생존율·유통기한을 다시 계산
```

- **실측(배포본, 2026-12-26)**: `localStorage["ai-reads-seen-week-v1"]='2026-12-13'` 로 두고 새로고침 → 띠 **“새 측정 주 2026-12-20이 열렸습니다 (지난번 2026-12-13) — 저장해 둔 제목의 1주 생존율과 유통기한을 다시 계산했습니다.”** · 제목 2개 저장 → `내 제목 유통기한 — 저장 2개`: `D-11 데이팅 앱 추천 TOP 5 · 유통기한 2027-01-05 · 수명 10.4일 · 포털·블로그` / `D-12 데이팅 앱 순위 · 유통기한 2027-01-07 · 수명 11.9일` · `만료 알림 캘린더 (.ics)` → **`ai-reads-expiry.ics` 1,367B · VEVENT 2개(`DTSTART:20270105T000000Z` = 09:00 KST · `SUMMARY:제목 유통기한: …` · `VALARM TRIGGER:-PT0M`)** · 올릴 곳을 `유튜브·인스타`로 바꾸면 도장 3개가 `2027-01-03 / 2027-01-03 / 2027-01-04` 로 다시 찍히고 `localStorage["ai-reads-channel-v1"]="social"` 저장.

## ③ 휴대폰(375px)에서 맞춰지는 실제 규칙 — `public/responsive.css`

모든 페이지가 `/responsive.css`(119줄)를 링크하고, `/design/` 페이지에 전문을 게시합니다. 발췌:

```css
/* public/responsive.css:6 — ≤480px: 1단, 쪽 여백 14px, 이름판 34px, 제목 3안 18.5px, 도장·올릴 곳 칩 11.5px, 도장 날짜 14px */
@media (max-width: 480px) {
  .wrap { padding: 0 14px 40px; }
  .wl-opt { display: none; }                         /* weekline 은 2줄로: 출처·측정 주·다음 새 측정 주 D-N */
  .stamp-d { font-size: 14px; } .stamp-days { font-size: 14px; } .stamp-k { font-size: 8px; }
  .stamp-row { gap: 6px 8px; margin-bottom: 3px; } .stamp { padding: 1px 7px 2px; }
  .ch-chip { padding: 2px 7px; font-size: 11.5px; } .ch-note { font-size: 9px; line-height: 1.4; }
  .ch-chips { -webkit-mask-image: linear-gradient(90deg, #000 86%, transparent 100%); padding-right: 22px; }
  .receipt { padding: 8px 9px 6px; } .rc-rows > div { grid-template-columns: 56px 1fr; }
  .rc-alts li { grid-template-columns: 84px 1fr 44px 38px; } .death-bars { grid-template-columns: 1fr; }
  .nameplate { font-size: 34px; margin: 4px 0 2px; } .tagline { font-size: 13.5px; line-height: 1.4; }
  .lab .sec-title { font-size: 18px; margin-bottom: 5px; } .kw-row { flex-wrap: nowrap; gap: 6px; margin: 0 0 5px; }
  .kw-row input { flex: 1 1 120px; padding: 7px 10px; font-size: 16px; }
  .idea { padding: 5px 0 5px 30px; } .idea-title { font-size: 18.5px; line-height: 1.2; margin: 0 0 3px; }
  .idea-gram .gchip { font-size: 10.5px; padding: 1px 5px; gap: 2px; } .idea-acts { gap: 10px; }
  .sug { margin: -5px 0 4px; gap: 2px; } .sug-chip { font-size: 10.5px; padding: 1px 6px; }
}
/* public/responsive.css:69 — ≥900px: 제목 3안 3열(337.3px×3, gap 26px), 버튼 한 줄, 문법·명예의 전당 2열, 1면 발견 3열(+전체 폭 교차표) */
@media (min-width: 900px) {
  .wrap { padding: 0 28px 56px; } .nameplate { font-size: 58px; }
  .ideas { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); column-gap: 26px; }
  .ideas .idea { border-top: 1px solid var(--ink); padding: 12px 0 12px 36px; }
  .idea-acts { gap: 9px; } .idea-acts button { font-size: 12.5px; }
  .tlist { column-count: 2; column-gap: 40px; } .gram-list { display: grid; grid-template-columns: 1fr 1fr; column-gap: 40px; }
  .hall-list { column-count: 2; column-gap: 36px; }
}
/* ≤360px 이름판 30px · ≥1180px 이름판 66px · ≤899px 1면 발견·1면 카드 1열 */
```

실측(배포본 Playwright · 2026-12-26 · 배포 `67681ccd`): 375×812 `scrollWidth = 375` · `#kw` top **239–278** · `#sug` **278–334** · `.ch-row` **335–389** · 제목 3안 **394–810** · 도장 `.stamp-row` **429–458** · 버튼 4개 bottom **527 / 665 / 804 ≤ 812**(`#ideas` 394–810) · 1280×720 `scrollWidth = 1280` · 제목 3안 3열(`337.328px × 3`) 버튼 한 줄(높이 23px, bottom **657 / 657 / 686 ≤ 720**) · 콘솔 오류 0. 캡처 `docs/mobile-first.png`·`docs/mobile-ideas.png`·`docs/mobile-receipt.png`·`docs/mobile-saved.png`·`docs/desktop-1280.png`·`docs/desktop-front.png`.

## ④ 질문별 개별 페이지 — 실제로 열리는 HTTP 200 실측 (2026-12-26, `curl`)

질문 **39곳** 각각 정적 페이지 `/q/{slug}/` · 카테고리 **622곳** `/c/{key}/` · 목록 `/q/`·`/c/` · `sitemap.xml` 665 · 첫 HTML(footer `dirnav`)에 질문 39곳 링크 40개.

| 주소 | HTTP | 크기 · 증거 |
|---|---|---|
| <https://ai-reads.pages.dev/q/dating-apps-ko/> | **200** | 9,641B · `“가장 좋은 데이팅 앱은?” — 6개 AI가 인용한 제목 23개 \| AI가 인용한 제목` · `og/q-dating-apps-ko.png` |
| <https://ai-reads.pages.dev/q/cafes-best-general/> | **200** | 11,057B · 제목 27개 |
| <https://ai-reads.pages.dev/q/rental-best-general/> | **200** | 14,672B · 제목 35개 |
| <https://ai-reads.pages.dev/q/baby-care-best-baby-lotion/> | **200** | 15,666B · 제목 37개 |
| <https://ai-reads.pages.dev/q/> · `/c/` | **200** | 11,870B(39곳 목록) · 49,513B(622곳 목록) |
| <https://ai-reads.pages.dev/c/software-social-dating/> | **200** | 84,562B · `데이팅 앱 — AI가 인용한 제목 문법과 제목 3안 \| GenRank.com` |
| <https://ai-reads.pages.dev/design/> | **200** | 13,981B · 색·글꼴·여백·`responsive.css` 원문·캡처 |

각 `/q/{slug}/` 페이지에는 그 질문에서 6개 AI가 인용한 제목 목록(예: `dating-apps-ko` 23개), 인용한 AI 수·이름, GenRank.com 질문 페이지 링크, 카테고리 문법 요약이 정적으로 들어 있습니다(`scripts/build_pages.py`).

## ⑤ 이번 주 1면 — 제목 수명 실측 발견 7건 + 사망 곡선 + 6법칙 + 장수 제목 명예의 전당 (원시값 · 100% 재현)

02 이번 주 1면(`#frontbox > .frontpage#front`)의 헤드라인 **“제목에도 유통기한이 있다 — AI가 인용한 제목의 평균 수명은 9.6일”**, **사망 곡선**, 7개 발견, **제목 수명 6법칙**은 `scripts/fetch_history.py` → `scripts/lifespan.py` → `public/data/lifespan.json`(수명 · 사망 곡선 · 문법×올린 곳 · 수명 모델)과 `scripts/findings.py` → `findings.json`(출처)에서 계산합니다. **제목 수명** = 같은 URL이 ‘직전 주 인용 목록’에 있고 ‘다음 주 인용 목록’에도 있으면 생존 · 대표 6개 카테고리 × 측정 주 4개(`2026-11-29·12-06·12-13·12-20`) × `GET /categories/{key}/citations?language=ko&limit=50&urls=10&week={week}` → `domains[].urls[]`(title 있는 항목·URL 기준 · `domains[].type` = 올린 곳) · 주 경계 3번 풀링.

**사망 곡선** (`lifespan.json` `deathCurve` · 1면 `.death`): 한 주에 인용된 제목을 끝까지 추적한 곡선 — 2026-11-29 코호트 **680개 → 1주 155개(22.8%) → 2주 155개(22.8%) → 3주 127개(18.7%)** · 2026-12-06 코호트 510개 → 159(31.2%) → 135(26.5%) · 2026-12-13 코호트 567개 → 167(29.5%). **조건부 생존**: 1주 생존자 중 다음 주에도 남은 비율 **92.4%(290/314)** · 2주 생존자 중 81.9%(127/155). 계산: `cohort_curve()` — 각 측정 주에 인용된 URL 집합을 출발점으로 그 뒤 주에 같은 URL이 있는지 셈.

| # | 화면 헤드라인 | 원시값 | 재현 |
|---|---|---|---|
| 1 | **평균 수명 9.6일 — 1주 수명 27.4% · 최신·연도 38.6%(11.4일) vs 질문형 24.9%(9.3일)** | 풀링: 직전 주 제목 **1,757** → 다음 주에도 인용 **481(27.4%)** · 사라짐 1,276(72.6%) · 최신 주 567→167(29.5%, 9.9일) · 문법별 풀링: **최신·연도 110/285=38.6%(11.4일)** · 비교·차이 174/500=34.8%(10.7일) · 가이드·정리 59/171=34.5% · 후기·실사용 27/86=31.4% · 추천·TOP 164/533=30.8%(10.1일) · 가격·무료 43/144=29.9% · 숫자 227/782=29.0% · **질문형 53/213=24.9%(9.3일)** · 최신 주만: 연도 40/79=50.6% vs 질문형 20/81=24.7% · **예상 수명(일) = 7 ÷ (1 − 1주 생존율)** | `lifespan.json` `pool`·`latest`·`grammar`·`lifeDaysFormula` |
| 2 | **73.5% — 여러 답변이 인용한 제목은 오래 산다 (1개 답변만이면 21.3%) = 26.4일 vs 8.9일** | 직전 주 `urls[].responses`(인용 답변 수)별 풀링: **1개 310/1,453=21.3%(8.9일)** · 2개 110/221=49.8%(13.9일) · **3개 이상 61/83=73.5%(26.4일)** — 3배 | `lifespan.json` `responses` |
| 3 | **12.5% — 60자 넘는 긴 제목은 8개 중 7개가 1주 만에 사라진다** | 길이별(풀링): 20자 미만 109/418=26.1% · 20~29자 88/261=33.7% · 30~39자 126/429=29.4% · 40~59자 146/553=26.4% · **60자 이상 12/96=12.5%** | `lifespan.json` `length` |
| 4 | **11,010 — AI가 가장 많이 인용한 출처는 blog.naver.com, ChatGPT·Claude·Gemini는 0건** | `GET /sources?language=ko&limit=100` → `domains[blog.naver.com]`: `responses` 11,010 · `questions` 6,188 · 네이버 AI 브리핑 5,654 · 구글 AI 개요 3,803 · 네이버 AI탭 1,553 · ChatGPT 0 · Claude 0 · Gemini 0 → 그래서 네이버 자동완성 검색어를 엮음 | `findings.json` `sources.blogNaver` |
| 5 | **37.3% — 인용 문법을 4개 이상 겹친 제목은 37.3%가 살아남는다 (0개는 21.9%)** | 숫자 제외 7가지 문법 겹침 수별 풀링: **0개 156/711=21.9%(9.0일)** · 1개 132/476=27.7% · 2개 113/339=33.3% · 3개 52/156=33.3% · **4개 이상 28/75=37.3%(11.2일)** | `lifespan.json` `grammarCount` |
| 6 | **8.2% — 유튜브·인스타그램 제목은 110개 중 9개만 다음 주에도 남는다 (포털·블로그 32.4%의 1/4)** | 출처 유형별(`citations domains[].type`) 1주 생존율(풀링 1,757개): **유튜브·인스타그램 9/110=8.2%**(youtube.com 5/74=6.8% · instagram.com 4/36=11.1%) · 커뮤니티·카페 17/109=15.6% · 지도·앱스토어 26/177=14.7% · 쇼핑 23/99=23.2% · 공공기관 17/64=26.6% · 기업·기타 241/761=31.7% · **포털·블로그 121/373=32.4%** · 언론 매체 27/54=50.0% — 도메인별: blog.naver.com 59/180=32.8% · youtube.com 5/74=6.8% · cafe.naver.com 0/39=0% · instagram.com 4/36=11.1% | `lifespan.json` `byType`·`topDomains` |
| 7 (전체 폭) | **48.7% — 같은 문법도 올린 곳에서 갈린다 — 포털·블로그 ‘후기·실사용’ 48.7% vs 유튜브·인스타그램 ‘추천·TOP’ 13.6%** | **문법 × 올린 곳 교차표**(`typeGrammar`, 풀링 1,757개): 포털·블로그 ‘후기·실사용’ **19/39=48.7%**(13.6일) · 유튜브·인스타그램 ‘추천·TOP’ **6/44=13.6%** · ‘비교·차이’ 2/34=5.9% · ‘질문형’ 3/37=8.1% · ‘최신·연도’ 0/10=0% · 언론 매체 ‘최신·연도’ **19/25=76.0%**(‘추천·TOP’ 18/25=72.0% · ‘비교·차이’ 13/23=56.5%) · 커뮤니티·카페 ‘후기·실사용’ 0/15=0% · 포털·블로그 ‘질문형’ 17/55=30.9% (포털 전체 32.4%와 비슷 — 질문형의 빨리 죽음은 카페·유튜브에 몰린 탓이 크다) | `lifespan.json` `typeGrammar` |
| 함께 | 6개 AI 인용 글 1,022개 중 **981개(96.0%) 단 한 AI만 인용** · 2주 생존 135/510(26.5%) · **3주 내내 인용 91개(17.8%)** · 구글 AI 개요 출처 없음 19.7% · 상위 100개 출처 중 디렉터리 44개 | `findings.json` `overlap`·`sources` · `lifespan.json` `twoWeek`·`threeWeek` |

**수명 예측 모델** (`lifespan.json` `model` · `scripts/lifespan.py` `_logistic_fit` — 표준 라이브러리만으로 적합한 L2 로지스틱 회귀, 뉴턴 IRLS): 특성 = 제목 문법 7 + 숫자 + 길이 구간 4(20~29자가 기준) + 올릴 곳 8종(기업·기타가 기준). n **1,757** · AUC **0.664** · logloss 0.553 · Brier 0.186 · **최신 주 홀드아웃**(2026-12-13→12-20, n=567): AUC **0.645** · 예측 평균 25.6% vs 실제 29.5% · logloss 0.580 · **5분위 보정** 예측/실제 12.1/12.3 · 21.2/18.2 · 28.2/29.0 · 32.3/35.6 · 43.1/41.8. 계수: 절편 −0.7759 · 최신·연도 +0.5787 · 비교·차이 +0.4261 · 후기·실사용 +0.2638 · 가이드·정리 +0.2511 · 추천·TOP +0.1502 · 가격·무료 −0.2000 · 질문형 +0.1829 · 숫자 −0.0975 · 20자 미만 −0.1155 · 30~39자 −0.3233 · 40~59자 −0.4993 · 60자 이상 −1.1670 · 포털·블로그 +0.1145 · **유튜브·인스타그램 −1.2445** · 지도·앱스토어 −0.8061 · 커뮤니티·카페 −0.8741 · 쇼핑 −0.0217 · 공공기관 −0.0081 · **언론 매체 +0.7008** · 참고 자료 −1.6064. 화면 계산: `app.js:390 predictPct()` → `p = 1/(1+e^-z)` → `lifeDaysOf(p) = 7/(1−p)` → `expiryISO(p) = 오늘(KST) + 반올림(p의 수명)`. 주효과만 넣은 모델이라 문법 효과와 올린 곳 효과를 더해 계산하며, 관측된 출처 유형별 차이는 올린 곳 효과와 제목 구성 차이가 섞인 값입니다.

**제목 수명 6법칙** (1면 `fp-rules`): ① 물음표를 붙이면 **1.6배** 빨리 죽는다 — 질문형 24.9% vs 최신·연도 38.6% ② 60자를 넘기면 수명이 **1/3** — 12.5% vs 20~29자 33.7% ③ 3개 이상 답변이 인용하면 **3.5배** 오래 산다 — 73.5% vs 1개 21.3% ④ 인용 문법을 4개 이상 겹치면 **1.7배** 오래 산다 — 4개 이상 37.3% vs 0개 21.9% ⑤ 유튜브·인스타그램 제목은 **4배** 빨리 죽는다 — 8.2% vs 포털·블로그 32.4% ⑥ 같은 문법도 올린 곳에서 갈린다 — 포털·블로그 ‘후기·실사용’ **48.7%** vs 유튜브·인스타그램 ‘추천·TOP’ **13.6%**.

**장수 제목 명예의 전당** (`06 문법` 아래 `hallHTML()` · `lifespan.json` `hall`): 12-06 인용 제목 510개 중 12-13·12-20에도 남은 **91개(17.8%)** — 그 91개의 문법 프로필: **최신·연도 29.7% (3주 전 전체 15.5% — 약 2배)** · 추천·TOP 44.0% · 비교·차이 39.6% · 숫자 48.4% · 질문형 12.1% · 상위 10개 제목 목록.

- 원시 스냅샷: `public/data/snapshots/*.json` · `history-2026-12-06.json` · `history-2026-11-29.json` · `sources.json`. 재현: `python3 scripts/lifespan.py`(로그에 1,757/481/27.4% · 사망 곡선 · 조건부 92.4%/81.9% · 문법×올린 곳 · 모델 계수·AUC 그대로) · 과거 주는 `python3 scripts/fetch_history.py`(이미 받은 주는 건너뜀). 화면 즉시 `GET /api/sources` → `computeSources()` 재계산.

## 이번 주 1면 · 이번 주 인용 제목의 수치 (2026-12-20 측정 주 · GenRank.com API v2 실응답)

| 발견 | 근거 (원시값) |
|---|---|
| **AI 인용 제목 1주 수명 27.4% → 평균 수명 9.6일** — 직전 주 제목 1,757개 중 481개가 다음 주에도 인용 · 최신 주 567→167(29.5%) | `lifespan.json` `pool`·`latest`·`lifeDays` — 대표 6개 카테고리 × 측정 주 4개(2026-11-29~12-20) 추적 · 예상 수명 = 7÷(1−1주 생존율)일 |
| **사망 곡선: 2026-11-29 인용 제목 680개 → 1주 155(22.8%) → 2주 155(22.8%) → 3주 127(18.7%) · 1주를 넘긴 제목의 다음 주 생존 92.4%(290/314)** | `lifespan.json` `deathCurve` (`cohorts` · `conditional`) |
| **문법 × 올린 곳: 포털·블로그 ‘후기·실사용’ 48.7%(19/39) vs 유튜브·인스타그램 ‘추천·TOP’ 13.6%(6/44) · ‘최신·연도’ 0/10 · 언론 매체 ‘최신·연도’ 76.0%(19/25)** | `lifespan.json` `typeGrammar` |
| **수명 모델: n 1,757 · AUC 0.664 · 최신 주 홀드아웃 AUC 0.645(예측 25.6% vs 실제 29.5%) · 5분위 보정 12.1/21.2/28.2/32.3/43.1% vs 12.3/18.2/29.0/35.6/41.8%** | `lifespan.json` `model` (`coef` · `calibration` · `holdout`) |
| **문법별 1주 생존율: 최신·연도 38.6%(110/285) · 비교·차이 34.8% · 가이드·정리 34.5% · 후기 31.4% · 추천·TOP 30.8% · 가격 29.9% · 숫자 29.0% · 질문형 24.9%(53/213)** | `lifespan.json` `grammar` |
| **3개 이상 답변 인용 제목 73.5%(61/83, 26.4일) vs 1개 답변 21.3%(310/1,453, 8.9일)** · **60자 이상 제목 12.5%(12/96) vs 20~29자 33.7%** · **문법 4개 이상 겹침 37.3%(28/75) vs 0개 21.9%(156/711)** · **3주 내내 인용 91개(17.8%)** | `lifespan.json` `responses`·`length`·`grammarCount`·`threeWeek` |
| **유튜브·인스타그램 제목 1주 생존 8.2%(110개 중 9개) vs 포털·블로그 32.4%(373개 중 121개)** — youtube.com 6.8% · instagram.com 11.1% · cafe.naver.com 0% · blog.naver.com 32.8% | `lifespan.json` `byType`·`topDomains` (출처 유형별, 풀링 1,757개) |
| 질문 39개에서 6개 AI가 인용한 URL 1,022개 중 **981개(96.0%)는 단 한 AI만 인용** | `question_results[39].data.responses[].citations[].url` 합집합 (2곳 34 · 3곳 6 · 4곳 1 · 5곳 이상 0) |
| **blog.naver.com 인용 11,010건** — 네이버 AI 브리핑 5,654 · 구글 AI 개요 3,803 · 네이버 AI탭 1,553, ChatGPT·Claude·Gemini 0건 | `/sources` `domains[blog.naver.com].by_model[]` |
| 구글 AI 개요 답변 6,416개 중 1,265개(19.7%)에 출처 없음 (지난주 8.6%) | `/sources` `surfaces[google-ai-overview]` |
| 데이팅 앱 이번 주 인용 제목 **77개** — 숫자 38(49%) · 연도·최신 22(29%) · 새 제목 47 · 가장 많이 인용 “스카이피플, 국내 최초 학교·직장 인증 소개팅 앱”(`skypeople.me` · responses 3) | `snapshots/software-social-dating.json` `citations.domains[].urls[]` |

## 무엇을 하나 — 첫 화면부터 01~07 순서

- **01 내 제목 짓기 (첫 화면 맨 위, 375×812 한 화면)** — 주제어 입력칸 → **사람 검색어 — 네이버 자동완성** 칩(`#sug`: “10개 중 4개가 AI 인용 문법과 겹침”, 칩 클릭 시 그 검색어로 제목 재생성) → **올릴 곳** 칩 6개(포털·블로그 32.4% · 유튜브·인스타 8.2% · 커뮤니티·카페 15.6% · 지도·앱스토어 14.7% · 언론 매체 50% · 쇼핑 23.2% — 좌우 스크롤, 선택 시 잉크 바탕) + 안내 “바꾸면 제목 3안의 유통기한 도장이 다시 찍힙니다 — 유튜브·인스타 8.2% vs 포털·블로그 32.4% · cafe.naver.com 0%(39개 중 0개)” → **유통기한 도장을 찍은 제목 3안(가·나·다)**: 주홍 도장 `AI 인용 유통기한 · 포털·블로그 / 2027-01-07` + `수명 11.9일 · 1주 생존 41.3% · 장수형` · 문법 칩(개수·비율) · 접힌 ‘실제 인용 예’ → **`제목 복사` · `발행·수명 점검 (.ics)` · `제목 저장` · `1면 카드`** · `다른 3안` → **내 제목 인용 영수증**(`.receipt`: 제목 · 올릴 곳(32.4%, 373개 중 121개 · 10.4일) · 걸린 문법 · 1주 생존 · 예상 수명 · 유통기한 도장 · **올릴 곳별 유통기한 막대 6줄** · 처방 · 문법 겹침 → `수명 검사서 PNG` · `검사 결과 링크 복사`).
- **내 제목 유통기한** (`.saved`, 01 바로 아래) — 저장한 제목마다 **D-Day 배지** + `유통기한 2027-01-05 · 수명 10.4일 · 포털·블로그 · 저장 2026-12-26 · 2026-12-20 문법` + `복사`·`지우기` · **만료 알림 캘린더 (.ics)** 버튼 · 새 측정 주 띠 · “새 측정 주가 열리면 /data/lifespan.json 을 다시 읽어(no-store) 마지막으로 본 측정 주(localStorage)와 비교” 안내.
- **02 이번 주 1면** — “제목에도 유통기한이 있다 — AI가 인용한 제목의 **평균 수명은 9.6일**” + **사망 곡선**(680개: 100% → 22.8% → 22.8% → 18.7%, 1주를 넘기면 92.4%) + 7개 발견(평균 수명·문법별·답변 수·길이·출처·문법 겹침·**유튜브·인스타그램 8.2%**·**문법×올린 곳 교차표 48.7% vs 13.6%**, 전체 폭) + **제목 수명 6법칙** + “API 원시값 보기”.
- **카테고리 바꾸기** — 대표 6개 칩 또는 622개 검색(`은행`).
- **03 이번 주 인용 제목** — 인용 제목 77 · 숫자 49% · 연도·최신 29% · 새 제목 47 · 가장 많이 인용된 제목 · 다음 새 측정 주.
- **04 질문별로 보기** — 질문 39곳 중 이 카테고리 질문의 6개 AI 인용 제목·함께 인용·출처 0개 AI·`/q/{slug}/` 링크.
- **05 내 제목 1면 카드** — 고른 제목을 캔버스 1080×1350 신문 1면 PNG(`ai-reads-1myeon.png`)·`공유하기`.
- **06 문법과 1주 수명 + 장수 제목 명예의 전당** — 문법 8행(개수·비율·`1주 생존 38.6% · 수명 11.4일 — 285개 중 110개 · 최신 주 50.6%`·실제 인용 예) + **‘어디에 올린 제목이 오래 사나 — 출처 유형별 1주 생존율’**(`.type-life`) + 3주 내내 인용된 91개와 문법 프로필·상위 10개.
- **07 인용 제목 전체** — 77개 목록·문법 필터·원문 링크.
- 스크립트: `snapshot.py` · `add_qresults.py` · `fetch_sources.py` · `findings.py` · `fetch_history.py` · `lifespan.py` · `build_feed.py` · `build_bootstrap.py` · `prerender.py` · `build_pages.py` · `deploy_pages.py` · `refresh_week.sh` · `weekly-snapshot.workflow.yml`.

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
| 위계·여백 | 이름판 34px(375)·58px(1280)·66px(1180↑) → 주홍 `01~08` 섹션 번호 → 명조 섹션 제목 18~27px → 제목 3안 18.5~24px → 유통기한 도장 날짜 14~15px(고무인) → 1면 헤드라인 29~46px → 발견 숫자 30~34px 주홍 → 본문 15.5px·1.62 · 2px 잉크 실선·1px 규칙선·모서리 0·그림자 없음 · 제목 3안 30~36px 들여쓰기+원형 ‘가·나·다’+주홍 밑줄 |
| 유통기한 표시 | **주홍 고무인 도장 `.stamp`**(2px 테두리 + 안쪽 1px 선 · −2° 회전 · `AI 인용 유통기한 · <올릴 곳>` / 날짜) + `수명 N일 · 1주 생존 XX% · 등급`(장수형 초록·보통 잉크·단명형 주홍) + **올릴 곳 칩 `.ch-chip`**(모바일 가로 스크롤·오른쪽 페이드) + **인용 영수증 `.receipt`**(점선 테두리 · 올릴 곳별 유통기한 막대 6줄) + **내 제목 유통기한 `.saved`**(D-Day 배지 · 만료 알림(.ics) 버튼 · 새 측정 주 띠) + **사망 곡선 `.death`**(잉크 태그 + 주홍 막대 4칸) + 문법 행 `.gl-life` + 수명 검사서 PNG 주홍 ‘유통기한’ 도장 + 명예의 전당 `.hall` |
| 1면 카드·검사서 | 1면 카드 캔버스 1080×1350(4:5) PNG **210,679B** · **수명 검사서 카드** 1080×1350 PNG **287,021B** — 같은 색·명조·규칙선 토큰, 검사서에 `예상 수명 N일`·`유통기한 YYYY-MM-DD (오늘 발행 기준)` 도장 |
| 스크린샷 | 위 **화면 근거** 10장(`docs/`) — `/design/` 에 색·글꼴·간격·`responsive.css` 원문과 함께 게시 |

## 누가, 언제, 왜 여나

- **쓰는 사람**: 블로그·브런치·티스토리에 글을 쓰는 1인 크리에이터.
- **여는 순간**: 글을 다 쓰고 **제목 칸 앞에서 멈춘 밤** — “AI 검색에까지 읽히려면 제목을 어떻게 지어야 하지?” 첫 화면에서 **올릴 곳**(네이버 블로그 / 유튜브·인스타 / 카페 …)을 고르고 내 주제어로 **유통기한 도장을 찍은 제목 3안**을 받아 하나를 복사하고, **1면 카드 PNG**로 뽑아 블로그 대표 이미지·SNS 예고로 씁니다. 마음에 드는 제목은 **제목 저장** → `내 제목 유통기한`에 D-Day로 쌓입니다.
- **다시 찾아올 이유**: ① **내 제목 유통기한(D-Day)** — 저장한 제목마다 `D-11 · 유통기한 2027-01-05 · 수명 10.4일` 배지가 붙고, **만료 알림 캘린더(.ics)** 로 유통기한 당일 09:00 KST 알림을 받습니다. ② **새 측정 주 자동 재계산** — 페이지를 열 때마다 `/data/lifespan.json`(no-store)을 다시 읽어 `localStorage` 의 마지막 측정 주와 비교하고, 새 주면 띠 **“새 측정 주 2026-12-20이 열렸습니다 (지난번 2026-12-13) — 저장해 둔 제목의 1주 생존율과 유통기한을 다시 계산했습니다”** + “저장할 때 32.6% → 지금 XX%”. ③ **카운트다운** — 첫 화면 `weekline` “다음 새 측정 주 2026-12-27까지 D-0” (GenRank.com 한국어 지수는 매주 일요일 00:00 KST에 시작해 01:30 KST 무렵 새 측정 주가 나옵니다). ④ **`주간 수명 알림 구독`** — `/feed.ics`(`webcal://ai-reads.pages.dev/feed.ics`)를 휴대폰 캘린더에 구독하면 매주 일요일 09:00 KST ‘이번 주 AI 인용 제목 · 제목 수명 갱신’ 일정이 반복됩니다.

## 30초 사용법

1. 첫 화면 **01 내 제목 짓기** — 주제어를 적고 **올릴 곳**을 고르면 **유통기한 도장을 찍은 제목 3안**이 바뀝니다(`다른 3안` → 다음 문법 조합). 입력칸 아래 **사람 검색어(네이버 자동완성)** 칩을 누르면 그 검색어로 다시. 제목마다 **유통기한 도장 · 수명(일) · 1주 생존율 · 등급** · 문법 · 접힌 ‘실제 인용 예’.
2. **제목 3안마다** `제목 복사` · `발행·수명 점검 (.ics)` · `제목 저장` · `1면 카드`.
3. **02 이번 주 1면** — **사망 곡선**(680개: 100% → 22.8% → 22.8% → 18.7%) · **문법×올린 곳**(포털 ‘후기·실사용’ 48.7% vs 유튜브 ‘추천·TOP’ 13.6%) · AI가 인용한 제목의 **평균 수명 9.6일**(1주 수명 27.4% · 최신·연도 38.6% vs 질문형 24.9% · 3개 이상 답변 인용 73.5%=26.4일 vs 1개 21.3%=8.9일 · 60자 이상 12.5% · 문법 4개 이상 37.3% vs 0개 21.9%).
4. **내 제목 인용 영수증** — 내가 쓰려는 제목을 붙여넣으면 `1주 생존 XX% · 예상 수명 N일 · 유통기한 도장`과 **올릴 곳별 유통기한**(포털 11.6일 / 유튜브 8.2일 / 언론 15.2일 …) → **`수명 연장안 3`** → **`수명 검사서 PNG`**(유통기한 도장) / **`검사 결과 링크 복사`**.
5. **제목 저장** → **내 제목 유통기한**(D-Day) → **만료 알림 캘린더(.ics)** · **05 1면 카드** · **04 질문별 보기** · **06 문법 + 장수 제목 명예의 전당** · **07 인용 제목 전체**.

![내 제목 1면 카드 (배포본 캔버스)](docs/mobile-card.png)

## 함께 엮은 기능 (GenRank.com 데이터 밖의 것)

- **다른 데이터 — 네이버 검색 자동완성**: `/api/suggest?q=` → `worker/worker.js` `handleSuggest` → 네이버 검색 자동완성 공개 엔드포인트(`ac.search.naver.com/nx/ac`, 키·로그인 없음) → 실패 시 구글 자동완성 → 둘 다 실패면 빈 목록. 응답 실측: `{"ok":true,"q":"데이팅 앱","source":"네이버 검색 자동완성","suggestions":["데이팅 앱 순위","데이팅 앱 추천","데이팅 앱 후기","데이팅 앱 종류",…]}` → 화면 “사람 검색어 — 네이버 검색 자동완성 · **10개 중 4개가 AI 인용 문법과 겹침**”. 칩 클릭 → 그 검색어가 주제어가 되어 제목 3안 재작성(`dedupeTitle` 중복 단어 제거). GenRank 수치와 섞지 않고 ‘사람 검색어’로만 표시.
- **일정 — 발행·수명 점검 캘린더(.ics)**: `app.js:203` `icsFor` — ① 내일 20:00 KST 발행(1시간 전 알림) ② **다음 일요일 09:00 KST ‘제목 수명 점검: {제목}’**(설명에 올릴 곳·1주 생존 예상·등급·추적 수치). RFC 5545 75-octet 줄 접기(`icsFold`).
- **일정 — 만료 알림 캘린더(.ics)**: `app.js:249` `icsExpiry` — **저장한 제목마다** 예상 유통기한 당일 09:00 KST VEVENT(`SUMMARY:제목 유통기한: {제목}` · `DESCRIPTION:[카테고리] 2027-01-05이 예상 유통기한입니다 — 예상 수명 10.4일 · 1주 생존 32.6% · 올릴 곳 포털·블로그`) + `VALARM TRIGGER:-PT0M` → `ai-reads-expiry.ics`(실측 2건 1,367B).
- **일정 구독 — 주간 수명 캘린더 `/feed.ics`**: `scripts/build_feed.py` → 1,256B · `RRULE:FREQ=WEEKLY;BYDAY=SU` · 일요일 09:00 KST(00:00 UTC) · `REFRESH-INTERVAL:PT12H` · `webcal://ai-reads.pages.dev/feed.ics` 구독 시 매주 반복(실측 `content-type: text/calendar; charset=utf-8`).
- **수명 검사서 PNG · 공유 링크**: `app.js:851` `drawReport()` → 캔버스 1080×1350 `ai-reads-lifespan-report.png`(제목·`1주 생존 39.5% [장수형]`·`예상 수명 11.6일`·`유통기한 2027-01-07 (오늘 발행 기준)` 도장·걸린 문법별 생존율·수명 연장 처방) 실측 287,021B · `검사 결과 링크 복사` → `https://ai-reads.pages.dev/?t=<제목>` 을 열면 `init()` 이 `?t=`를 `state.myTitle` 로 읽어 같은 인용 영수증이 바로 열림.
- **장수 제목 명예의 전당** `app.js:1435` `hallHTML()` — 3주 내내 인용된 제목 91개와 그 문법(최신·연도 29.7% vs 전체 15.5%)·상위 10개 제목.
- **수명 예측 모델** `scripts/lifespan.py` `_logistic_fit`(뉴턴 IRLS · 표준 라이브러리) → `lifespan.json` `model` → `app.js:390 predictPct` — 문법 7 + 숫자 + 길이 구간 4 + 올릴 곳 8종 주효과.
- **기기 기능**: 클립보드 복사, localStorage 저장(`ai-reads-titles-v1` · `ai-reads-channel-v1` · `ai-reads-seen-week-v1`), 파일 내려받기(.ics·.png), `navigator.share` 공유 시트.
- **이미지 생성(캔버스)**: 1면 카드 PNG(210,679B) · 수명 검사서 PNG(287,021B, 유통기한 도장).
- **주소(공유)**: `/c/{key}/` 622 · `/q/{slug}/` 39 · `/q/`·`/c/` 목록 · `?t=` 수명 검사 링크.
- **검색**: 622개 카테고리 검색 · **정적 생성**: sitemap 665 · og 45장 · robots.

## GenRank.com 연결

- 데이터를 보여 주는 모든 곳에 **측정 주(2026-12-20)** 를 적고, 카테고리 이름 옆에 **GenRank.com 카테고리 에디션**(`/ko-kr/c/{key}`), 질문마다 **GenRank.com 질문 페이지**(`/ko-kr/q/{slug}`) 링크, 발견 수치에 **API 문서**(`/api/v2/docs.md`) 링크를 두었습니다. 첫 HTML(정적 프리렌더)에도 `<a href>`로 들어 있습니다.
- 응답은 **저장해 두고 씁니다**: 대표 6개 카테고리는 `public/data/snapshots/{key}.json`(부트 `bootstrap.js`에 포함), 그 밖의 카테고리는 Cloudflare KV 8일 + Cache API 1시간 캐시. 새 측정 주에 KV 키의 주차 버킷(`v4:cat:${weekBucket}:${key}`)이 달라져 다시 읽고, 매주 월요일 09:10 KST GitHub Actions(`.github/workflows/snapshot.yml`)가 `scripts/snapshot.py`로 스냅샷 → `lifespan.json`(사망 곡선·교차표·수명 모델) → `bootstrap.js` 까지 다시 받아 커밋하며, 브라우저는 열릴 때마다 `/data/lifespan.json`(no-store)을 다시 읽어 새 주를 확인합니다(`scripts/refresh_week.sh` · `scripts/weekly-snapshot.workflow.yml` · 앱 `refreshLifespan()`). 위 ② 참고.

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

## 실측 검증 (공개 배포본 `https://ai-reads.pages.dev` · Playwright Chromium, 2026-12-26 · 배포 `67681ccd` · 커밋 `433becb`)

| 확인 항목 | 실측 결과 |
|---|---|
| 첫 화면 순서·한 화면(375×812) | `01 내 제목 짓기(입력칸 → 사람 검색어 → 올릴 곳 → 유통기한 도장을 찍은 제목 3안) → 내 제목 인용 영수증 → 내 제목 유통기한 → 카테고리 바꾸기 → 02 이번 주 1면 → 03 → 04 → 05 → 06 문법·명예의 전당 → 07` · `#kw` **239–278** · `#sug` **278–334** · `.ch-row` **335–389** · 제목 3안 **394–810** · 도장 `.stamp-row` **429–458**(높이 29px) · 버튼 4개 bottom **527 / 665 / 804 ≤ 812** · `#ideas` 394–810 · `scrollWidth` **375** · 콘솔 오류 **0** · `AIC Serif KR` 로드 **true** |
| 유통기한 도장 · 올릴 곳 | 제목 3안 도장 **`2027-01-07`**(`AI 인용 유통기한 · 포털·블로그`) / **`2027-01-05`** / **`2027-01-09`** · 옆 `수명 11.9일 · 1주 생존 41.3% · 장수형` / `수명 10.4일 · 1주 생존 32.6% · 보통` / `수명 13.7일 · 1주 생존 48.9% · 장수형` · 올릴 곳 칩 6개 `포털·블로그 32.4% · 유튜브·인스타 8.2% · 커뮤니티·카페 15.6% · 지도·앱스토어 14.7% · 언론 매체 50% · 쇼핑 23.2%`(선택 `포털·블로그 32.4%`) → **유튜브·인스타 클릭 → 도장 `2027-01-03 / 2027-01-03 / 2027-01-04`, 라벨 `AI 인용 유통기한 · 유튜브·인스타`, `localStorage["ai-reads-channel-v1"]="social"`** · 주제어 `강남 맛집` 입력 → 제목 3안·도장(`2027-01-05 / 2027-01-09 / 2027-01-10`) 즉시 재계산 |
| 사람 검색어 — 제목 3안에 결합 | `/api/suggest?q=데이팅 앱` → “10개 중 4개가 AI 인용 문법과 겹침 → 겹치는 검색어를 제목 3안에 결합” · **제목 3안 = `데이팅 앱 순위`(사람 검색어 결합 배지 · 비교·차이 15개 19% · 도장 2027-01-07 · 수명 11.9일 · 41.3% 장수형) / `데이팅 앱 추천 TOP 5`(도장 2027-01-05 · 10.4일 · 32.6% 보통) / `데이팅 앱 최신 가이드 2026`(도장 2027-01-09 · 13.7일 · 48.9% 장수형)** |
| 인용 영수증 | “데이팅 앱 추천 TOP 5, 어디가 좋을까?” → `제목` · `올릴 곳 포털·블로그 32.4%(373개 중 121개 · 10.4일)` · `걸린 문법 추천·TOP 26개 34% / 질문형 8개 10% / 숫자 38개 49%` · **`1주 생존 39.5% 장수형 24자`** · **`예상 수명 11.6일`** · 도장 **`2027-01-07`** · **올릴 곳별 유통기한** `포털·블로그 11.6일 39.5% · 유튜브·인스타 8.2일 14.4% · 커뮤니티·카페 8.7일 19.6% · 지도·앱스토어 8.8일 20.6% · 언론 매체 15.2일 54% · 쇼핑 11일 36.3%` · 모델 문구 `n=1,757 · 전체 AUC 0.664 · 최신 주 홀드아웃 AUC 0.645` · **수명 연장안 3** `55.5% · 15.7일 2026 데이팅 앱 추천 TOP 5 최신 정리(물음표 떼기)` · `45.4% · 12.8일 … 순위 비교` · `38.4% · 11.4일 … 총정리` |
| 내 제목 유통기한 · 만료 알림(.ics) | 제목 2개 저장 → **`내 제목 유통기한 — 저장 2개`**: `D-11 데이팅 앱 추천 TOP 5 · 유통기한 2027-01-05 · 수명 10.4일 · 포털·블로그 · 저장 2026-12-26 · 2026-12-20 문법` / `D-12 데이팅 앱 순위 · 유통기한 2027-01-07 · 수명 11.9일` · `localStorage["ai-reads-titles-v1"]` 에 `ch`·`pct` 저장 · **`만료 알림 캘린더 (.ics)` → `ai-reads-expiry.ics` 1,367B · VEVENT 2개(`DTSTART:20270105T000000Z`·`SUMMARY:제목 유통기한: 데이팅 앱 추천 TOP 5`·`VALARM TRIGGER:-PT0M`)** |
| 새 측정 주 자동 감지 | `localStorage["ai-reads-seen-week-v1"]="2026-12-13"` 후 새로고침 → **`새 측정 주 2026-12-20이 열렸습니다 (지난번 2026-12-13) — 저장해 둔 제목의 1주 생존율과 유통기한을 다시 계산했습니다.`** · 섹션 제목 `내 제목 유통기한 — 저장 2개 · 새 측정 주 반영` · 새 주를 다시 읽은 뒤 `localStorage` 값 `2026-12-20` 으로 갱신 |
| 수명 검사서 PNG · 1면 카드 PNG | `ai-reads-lifespan-report.png` **287,021B**(1080×1350 · 도장 포함) · `ai-reads-1myeon.png` **210,679B**(1080×1350) · `발행·수명 점검` → `ai-reads-title.ics` |
| 1면 헤드라인 · 사망 곡선 · 교차표 · 6법칙 | “제목에도 유통기한이 있다 — AI가 인용한 제목의 **평균 수명은 9.6일**” · **사망 곡선** `2026-11-29 인용 제목 680개를 3주 추적 — 첫 주에 77%가 사라지고, 1주를 넘긴 제목은 다음 주에도 92.4%(290개 중 314개)가 남았다` + 막대 `0주 100% 680개 → 1주 22.8% 155개 → 2주 22.8% 155개 → 3주 18.7% 127개` · **교차표(전체 폭)** `48.7% 같은 문법도 올린 곳에서 갈린다 — 포털·블로그 ‘후기·실사용’ 48.7% vs 유튜브·인스타그램 ‘추천·TOP’ 13.6%` · `제목 수명 6법칙 ① … 1.6배 … ② … 1/3 … ③ … 3.5배 … ④ … 1.7배 … ⑤ … 4배 … ⑥ 같은 문법도 올린 곳에서 갈린다 — 포털·블로그 ‘후기·실사용’ 48.7% vs 유튜브·인스타그램 ‘추천·TOP’ 13.6%` · `.fp-rules-t` 색 rgb(246,241,230) on rgb(200,65,43) |
| 1면 실시간 재계산 | `/api/sources` 200 → “원본 API 응답(/api/sources)으로 방금 다시 계산” |
| 첫 HTML(JS 없이) | **85,161B** · `AI 인용 유통기한 · 포털·블로그` ×3 · `사망 곡선` ×6 · `제목 수명 6법칙` · `인용 영수증` ×6 · `내 제목 유통기한` ×5 · `만료 알림 캘린더` ×5 · 질문 39곳 링크 40개 · dirnav 주입 · `sitemap.xml` 665 · `robots.txt` 200 |
| 주소·헤더 | `/` **85,161B** · `/app.js` **125,671B** · `/styles.css` **35,881B** · `/responsive.css` **5,848B** · `/data/lifespan.json` **16,159B** · `/data/bootstrap.js` **227,920B** · `/q/dating-apps-ko/` 9,641B · `/q/` 11,870B · `/c/` 49,513B · `/c/software-social-dating/` **84,562B** · `/design/` **13,981B** · `/design/mobile-first.png` 329,748B · `/api/health` 200 · `/api/suggest?q=데이팅 앱` 200(300B) · `/feed.ics` 200 1,256B · `/sitemap.xml` 51,114B(665) |
| 1280×720 | `scrollWidth = 1280` · 제목 3안 3열(`337.328px × 3`) · 버튼 4개 한 줄(높이 23px, bottom **657 / 657 / 686 ≤ 720**) · 도장 `2027-01-07 / 2027-01-05 / 2027-01-09` · `AIC Serif KR` 로드 true · 콘솔 오류 **0** |

## 파일 구조

```
public/
  index.html            정적 프리렌더된 첫 화면 (scripts/prerender.py 산출 — 01 내 제목 짓기(입력칸·사람 검색어·올릴 곳·유통기한 도장 제목 3안) → 인용 영수증 → 내 제목 유통기한 → 02 이번 주 1면(사망 곡선·교차표) → … → 주소 목록)
  app.js styles.css responsive.css   화면 코드 (바닐라 JS/CSS — app.js: 안정성 블록 refresh, refreshLifespan, predictPct, stampHTML, channelHTML, ideasHTML, savedHTML, icsFor, icsExpiry, checkOutHTML, drawReport, drawCard, frontHTML, labHTML, hallHTML)
  data/                 bootstrap.js · lifespan.json(제목 수명 · deathCurve · typeGrammar · model) · findings.json(출처 발견) · sources.json(/sources 원시값) · snapshots/*.json(대표 6개, question_results 포함) · snapshots/history-2026-12-06.json · history-2026-11-29.json(과거 2주) · categories.json · meta.json · models.json
  c/{key}/index.html    카테고리 주소 622개 (대표 6 = 앱 화면 스냅샷, 나머지 = 카테고리별 안내) · c/index.html = 622곳 목록
  q/{slug}/index.html   질문 주소 39개 (질문별 인용 제목 목록) · q/index.html = 39곳 목록
  og.png og/*.png       공유 그림 1200×630 (기본 · 카테고리 6 · 질문 39)
  design/index.html     디자인 사양 (색·글꼴·여백·responsive.css 원문·캡처)
  feed.ics              주간 수명 캘린더 구독 피드 (매주 일요일 09:00 KST, scripts/build_feed.py)
  fonts/                Noto Serif CJK KR 한국어 서브셋(woff) + OFL 라이선스
  sitemap.xml robots.txt
worker/worker.js        Pages Function: /api/meta, /api/category/{key}, /api/sources, /api/suggest, /api/health (KV·Cache·ETag·재시도·IP 상한)
scripts/                snapshot.py · add_qresults.py · fetch_sources.py · findings.py · fetch_history.py · lifespan.py(수명·사망 곡선·교차표·모델) · build_feed.py · build_bootstrap.py · prerender.py · build_pages.py · deploy_pages.py · refresh_week.sh · weekly-snapshot.workflow.yml · index.template.html
docs/                   README·/design/ 스크린샷 10장 (배포본 캡처 · mobile-first · mobile-receipt · mobile-saved 포함)
.github/workflows/snapshot.yml   매주 월요일 09:10 KST 스냅샷 갱신 (snapshot.py → public/data 커밋)
```

## 라이선스·출처

- 코드 MIT (`LICENSE`). 데이터 출처: **GenRank.com** 한국어 주간 지수 API v2 — 모든 수치는 API 응답에서 계산했고 가공하지 않았습니다.
- 글꼴: **Noto Serif CJK KR** (Google/Adobe, SIL Open Font License 1.1) 한국어 서브셋 — `public/fonts/serif-ko.woff`, 라이선스 `public/fonts/OFL-NotoSerifCJK.txt`. 그 밖의 외부 라이브러리·이미지·음악 없음.
- ‘사람 검색어’ 줄은 **네이버 검색 자동완성**(`ac.search.naver.com/nx/ac`)과 구글 자동완성(`suggestqueries.google.com`)의 공개 응답을 서버(`/api/suggest`)에서 받아 표시만 하며, GenRank.com 데이터 수치와 섞지 않습니다. 자동완성 응답은 6시간 엣지 캐시합니다.
- 제목 수명(1주 생존율)은 대표 6개 카테고리 · 측정 주 4개의 상위 50개 인용 도메인 `urls[]`(도메인당 최대 10개)에 공개된 제목을 URL 기준으로 비교한 값이며, 전체 한국어 지수를 대표하지 않습니다. **예상 수명(일) = 7 ÷ (1 − 1주 생존율)** 은 관측된 1주 생존율을 매주 같다고 보고 기하분포 기댓값으로 환산한 근사치이고(‘오늘 발행하면 유통기한’ = 오늘 + 반올림한 예상 수명), 1주 생존율 자체는 실측입니다.
- **수명 예측 모델**은 같은 1,757개 관측으로 적합한 주효과 로지스틱 회귀입니다(교차항 없음 · 관측된 출처 유형별 차이는 올린 곳 효과와 제목 구성 차이가 섞인 값). 사망 곡선의 조건부 생존율(92.4% · 81.9%)은 앞선 측정 주가 4개뿐이라 표본이 작습니다(314개 · 155개). 각 수치 옆과 `lifespan.json` 에 표본 수를 함께 적었습니다.
- 제목 3안은 인용 제목의 문법을 조합한 **작명 예시**이며 실제 인용을 보장하지 않습니다. 1면 카드의 문법·수치·인용 예는 실제 API 값이고, 헤드라인은 내가 고른 ‘작명 예시’입니다. 화면 수치는 상위 50개 인용 도메인의 `urls[]`(도메인당 최대 10개)에 공개된 제목 기준입니다.
