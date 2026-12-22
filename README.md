# AI가 인용한 제목 — 이번 주 6개 AI가 실제로 인용한 글 제목에서 문법을 뽑아, 내 글 제목 3안을 짓는 작명소

**여섯 AI(ChatGPT · 네이버 AI 브리핑 · Claude · Gemini · 구글 AI 개요 · 네이버 AI탭)가 실제로 인용한 페이지의 ‘제목’만 모아, 그 제목들이 쓰는 문법(추천·TOP · 최신·연도 · 비교·차이 · 후기·실사용 · 가이드·정리 · 가격·무료 · 질문형 · 숫자)을 세고, 내 주제어로 내 글 제목 3안을 지어 주는 모바일 우선 웹앱**입니다. 글을 다 쓰고 제목 칸 앞에서 멈춘 1인 블로거가 30초 안에 문법을 보고 제목을 복사합니다.

- 배포 주소: <https://ai-reads.pages.dev> (첫 화면 정적 프리렌더 · 로그인 없음)
- 데이터 출처: **GenRank.com** 한국어 주간 지수 API v2 (<https://www.genrank.com/api/v2/docs.md>) · 측정 주 2026-12-20 (일) · 방법론 v7.2
- 주소: `/` · `/c/{category-key}/` 카테고리 622개 · `/q/{question-slug}/` 질문 39개 · `/design/` 디자인 사양 페이지 · `/sitemap.xml` · `/robots.txt`

## 실행 방법 (먼저)

```bash
# 1) 설치 없이 바로 열기 — 정적 스냅샷으로 첫 화면·제목 3안·문법·목록·/c/·/q/ 전부 동작
python3 -m http.server 8787 --directory public
#    → http://localhost:8787/     (API가 없으면 "스냅샷으로 표시합니다 · 다시 시도" 안내가 뜬다)

# 2) /api/* 프록시까지 포함한 로컬 실행 (Cloudflare Pages Functions)
cp worker/worker.js public/_worker.js
printf 'GENRANK_API_KEY=%s\n' "$GENRANK_API_KEY" > .dev.vars
npx wrangler pages dev public --compatibility-date=2026-12-21
#    → http://localhost:8788/  · /api/health 로 hasKey 확인

# 3) 이번 주 스냅샷 + 정적 페이지 다시 만들기 (매주 월요일)
GENRANK_API_KEY=... bash scripts/refresh_week.sh
#    = snapshot.py(categories·models·meta·snapshots + add_qresults + bootstrap)
#      → prerender.py(index.html 정적 프리렌더) → build_pages.py(/c/ 622 · /q/ 39 · og 45 · sitemap · robots)

# 4) 배포
CLOUDFLARE_API_TOKEN=... CLOUDFLARE_ACCOUNT_ID=... python3 scripts/deploy_pages.py
```

- 스크립트: `scripts/snapshot.py`(GenRank API v2 → `public/data/*.json`) · `scripts/add_qresults.py`(질문별 `/questions/{slug}/results`) · `scripts/build_bootstrap.py`(`bootstrap.js`) · `scripts/prerender.py`(Playwright로 첫 화면을 `index.html`에 프리렌더) · `scripts/build_pages.py`(카테고리·질문 정적 주소, og 이미지, sitemap) · `scripts/deploy_pages.py`(Pages 업로드) · `scripts/refresh_week.sh`(주간 갱신 한 번에).
- 주간 갱신: GenRank.com 한국어 지수는 일요일 00:00 KST에 시작해 01:30 KST 무렵 발행됩니다. `.github/workflows/snapshot.yml`(매주 월요일 09:10 KST)이 `scripts/snapshot.py`를 돌려 스냅샷을 커밋하고, `scripts/refresh_week.sh`가 `prerender.py`·`build_pages.py`로 정적 화면을 다시 만듭니다. Cloudflare KV 캐시 키에 주차 버킷(`w=YYYY-MM-DD`, `worker/worker.js`의 `kstWeekStart`)을 넣어 새 주가 시작되면 자동으로 다시 읽습니다.

## 쓴 GenRank.com API 경로 — 전부 (API v2 · 이 7개 경로 외에는 쓰지 않음)

| 경로 (쿼리 포함) | 호출 지점 | 무엇에 쓰나 |
|---|---|---|
| `GET /categories?language=ko&limit=1000` | `scripts/snapshot.py` | 622개 카테고리 목록·검색(`public/data/categories.json`) |
| `GET /categories/{key}/citations?language=ko&limit=50&urls=10` | `scripts/snapshot.py` · `worker/worker.js` | 이번 주 인용 도메인 50곳·페이지 `title`·`url`·`responses`·유형 → 인용 제목 77개, 문법 개수 |
| `GET /categories/{key}/citations?language=ko&limit=50&urls=10&week={prev}` | `scripts/snapshot.py` · `worker/worker.js` | 직전 주(2026-12-13) 인용 제목 → 이번 주 새 제목 47·유지 30 |
| `GET /categories/{key}/questions?language=ko&limit=100` | `scripts/snapshot.py` · `worker/worker.js` | 질문 목록(질문 칩·GenRank 질문 페이지 링크) |
| `GET /questions/{slug}/results?language=ko` | `scripts/add_qresults.py` · `worker/worker.js` | 질문별 모델 인용(`responses[].citations[]`의 `domain`·`url`·`title`) → 질문별 인용 제목·인용한 AI·두 곳 이상 함께 인용·출처 0개 AI |
| `GET /runs?language=ko&weeks=4` | `scripts/snapshot.py` · `worker/worker.js`(`/api/meta`) | 측정 주·완료 시각(12.20 01:32 KST) |
| `GET /models?language=ko` | `scripts/snapshot.py` | 6개 AI 표시 이름·가중치(`public/data/models.json`) |

브라우저는 같은 도메인의 `/api/*`(Cloudflare Pages Function `_worker.js`: `/api/health`·`/api/meta`·`/api/category/{key}`)만 호출하고, 서버가 `Authorization: Bearer $GENRANK_API_KEY`로 위 경로를 대신 호출합니다. **API 키는 Pages 프로젝트의 secret 환경변수에만 있습니다.**

## 이번 주 발견 (2026-12-20 측정 주 · 데이팅 앱 · GenRank.com API v2 실응답)

| 발견 | 근거 (원시값) |
|---|---|
| **질문 6개에서 6개 AI가 인용한 제목 140개 가운데 125개(89%)는 단 한 AI만 인용했다. 가장 겹친 질문에서도 19개 중 4개만 함께 인용됐다 — 6개 AI는 같은 질문에도 사실상 서로 다른 글을 읽는다** | `question_results[6].data.responses[].citations[]` 제목 합집합 140개, 두 모델 이상 인용 15개(질문별 4/23 · 1/23 · 2/26 · 1/19 · 3/30 · 4/19, 가장 겹친 질문 4/19) — 화면 01 “발견” 줄, 04 질문별 “두 곳 이상 함께 인용 N개” |
| 이번 주 6개 AI가 인용한 페이지 가운데 **제목이 있는 페이지가 77개** | `citations.domains[50].urls[]` 중 `title` 있는 항목 77개 (URL 항목 87개) |
| 그중 **38개(49%)에 숫자가**, **22개(29%)에 연도·‘최신’** 이 들어 있다 | 제목 정규식 `\d` → 38/77, `20\d{2}|최신|올해|최근` → 22/77 |
| **지난주에 없던 새 제목이 47개(61%)**, 지난주에 있던 제목 유지 30개 — 인용 목록이 매주 절반 이상 바뀐다 | 이번 주 `urls[]` 77개 vs `prev_citations`(2026-12-13) 83개 |
| 문법별: 추천·TOP 26(34%) · 최신·연도 22(29%) · 비교·차이 15(19%) · 후기·실사용 10(13%) · 가이드·정리 9(12%) · 질문형 8(10%) · 가격·무료 4(5%) | 한 제목이 여러 문법에 걸릴 수 있어 합계는 77보다 큼 |
| ‘30대가 많이 쓰는 소개팅 앱 뭐야?’·‘무료로도 쓸 만한…’ 질문에서 **네이버 AI탭은 출처를 하나도 인용하지 않음** | 그 질문 `responses[model=serpapi/naver-ai-mode].citations` 길이 0 |
| 가장 많이 인용된 제목: “스카이피플, 국내 최초 학교·직장 인증 소개팅 앱” | `skypeople.me` · `urls[].responses = 3` |
| 다른 카테고리: 카페 및 베이커리 90개(숫자 33% · 연도 16% · 새 제목 57) · 은행 및 뱅킹 88개(숫자 45% · 연도 24% · 새 제목 73) | 메인 칩·검색으로 바로 확인 |

## 안정성 — 빈 결과 · 느린 응답 · API 오류를 화면에서 알린다

`public/app.js` 맨 앞 “안정성” 블록(`refresh` · `setNote` · `emptyHTML` · `staleNote`)에 있고, 화면에서는 `#netnote` 배너와 `#result`의 빈 상태로 보입니다.

| 상황 | 코드 (`public/app.js` · `worker/worker.js`) | 화면 |
|---|---|---|
| 느린 응답 | `refresh()`의 `setTimeout` 1.2초 → `setNote("불러오는 중… 이번 주 정적 스냅샷을 먼저 보여 드립니다.")`, 6초 → `setNote("응답이 느립니다 — 이번 주 정적 스냅샷으로 계속 표시합니다 (측정 주 …)")` | 상단 `#netnote` 배너 |
| API 오류(네트워크·429·503) | `refresh()` `.catch` → 스냅샷이 있으면 `setNote("실시간 API 최신화에 응답이 없어 이번 주 정적 스냅샷으로 표시합니다 (수집 … KST · …).", true)` + `다시 시도` 버튼, 없으면 `state.err` → 오류 패널 + `다시 시도` | 배너 `warn`/오류 패널 |
| 빈 결과 | `emptyHTML()`(인용 제목 0개 카테고리) · `qEmptyModels()` “출처를 인용한 답변이 없는 AI — 네이버 AI탭 (인용 0개)” · `q-note`(질문 답변에 출처 없음) · 문법 필터 결과 0개 안내 · 검색 결과 없음 `sr-empty` · `staleNote()`(최신 주에 인용이 없어 마지막 측정 주 기준) | 각 섹션 문단 |
| API 키 | `worker/worker.js`가 `Authorization: Bearer env.GENRANK_API_KEY`로 서버에서만 호출. 저장소·HTML·JS에 키 없음 | `X-Content-Type-Options: nosniff`, 오류 메시지에 키·업스트림 원문 미노출 |
| 남용 방지 | KV 6시간 신선도·8일 TTL, Cache API 1시간, 새 카테고리 캐시 미스 IP당 시간당 40회, 업스트림 429/503 `Retry-After` 재시도(`upstream()`) | `RATE_LIMITED` 안내 + `retry_after` |

실측: `/api/**`를 붙잡아 두면 1.2초 뒤 “불러오는 중…”, 6초 뒤 “응답이 느립니다…”, `/api/**` 차단 시 “실시간 API 최신화에 응답이 없어 … · 다시 시도”, `activities-wellness`(질문 0개) → “최신 주(2026-12-20)에 인용이 없어 마지막 측정 주 기준으로 보여 드립니다”.

## 디자인 — 활판 인쇄(letterpress) ‘주간 인용 제목지’ 지면

| 항목 | 값 |
|---|---|
| 색 | 종이 크림 `#f6f1e6` · 잉크 검정 `#17150f` · 먹회색 `#6b6355` · 규칙선 `#d8cfbc` · 강조 주홍 `#c8412b` (5색) — 보라·파랑 그라데이션, 이모지 아이콘, 색 띠 카드, 빛나는 유리 상자 없음 |
| 글꼴 | 제목·숫자·제목 3안 = 명조 `AIC Serif KR`(Noto Serif CJK KR 한국어 서브셋 자체 호스팅 `public/fonts/serif-ko.woff`, 2.4MB, SIL OFL 1.1) → 없으면 AppleMyungjo·Noto Serif KR·Batang. 본문 = 고딕(Pretendard → Apple SD Gothic Neo → Noto Sans KR). 숫자·측정 주 = 고정폭(IBM Plex Mono → monospace) |
| 위계 | 신문 이름판 42px(1280px에서 58px, 1180px 이상 66px) → 이중 규칙선 → 주홍 `01~05` 섹션 번호 → 명조 섹션 제목 23px(데스크톱 27px) → 제목 3안 25px(데스크톱 28px) → 본문 15.5px·행간 1.62 |
| 여백·구분 | 카드 대신 1px 규칙선과 여백: 섹션 위 2px 실선, 항목 사이 1px `#d8cfbc`, 제목 3안은 40px 들여쓰기 + ‘가·나·다’ 원형 번호 + 주홍 밑줄(44×3px) |
| 통계 | 같은 크기 숫자 상자 격자가 아니라 큰 명조 숫자 4개(34px, 데스크톱 44px) + 세로 헤어라인 한 줄, 375px에서는 2×2 |
| 반응형 | **`public/responsive.css`** 한 파일에 5개 구간(@media 480·360·900·1180·640px) — 375px 1단(통계 2×2) · 480px 이하 여백 14px·이름판 34px · 900px 이상 2단 지면(왼쪽 ‘02 내 제목 짓기’, 오른쪽 ‘04 질문별로 보기’, 문법 2열, 인용 제목 2열) · 1180px 이상 이름판 66px · 1280×720 첫 화면에 이름판·칩·01 수치·02 첫 줄까지 들어옴 · `styles.css`(기본 17.8KB)와 분리 |
| 문구 | “인용 제목 · 문법 · 인용 답변 · 측정 주 · 저장할 때 → 지금” 등 이 서비스 데이터 이름만. “AI 기반·한눈에·인사이트” 같은 빈말 없음 |
| 스크린샷 | `docs/mobile-first.png` · `docs/mobile-ideas.png` · `docs/mobile-grammar.png` · `docs/mobile-question.png` · `docs/desktop-1280.png` (배포본 캡처) — 배포본의 **<https://ai-reads.pages.dev/design/>** 페이지에 색 견본·글꼴 견본·간격·반응형 4구간과 캡처가 같은 값으로 정리되어 있음 |

![첫 화면 (배포본 · 375px 모바일)](docs/mobile-first.png)

## 누가, 언제, 왜 여나

- **쓰는 사람**: 블로그·브런치·티스토리에 글을 쓰는 1인 크리에이터.
- **여는 순간**: 글을 다 쓰고 **제목 칸 앞에서 멈춘 밤**. “AI 검색에까지 읽히려면 제목을 어떻게 지어야 하지?” — 이번 주 AI가 실제로 인용한 글 제목이 쓰는 문법을 30초 안에 보고, 내 주제어로 제목 3안을 받아 하나를 복사합니다.
- **다시 찾아올 이유**: 첫 화면에 **“다음 새 측정 주 2026-12-27 (일) 00:00 KST까지 D-4 (4일 14시간)”** 카운트다운이 보입니다. GenRank.com 한국어 지수는 매주 일요일 00:00 KST에 시작해 01:30 KST 무렵 새 측정 주가 나옵니다. 주마다 인용 제목의 문법 개수가 바뀌므로(이번 주 데이팅 앱: 77개 중 47개가 지난주에 없던 새 제목) 저장해 둔 제목의 문법이 지금 몇 개인지 확인하러 옵니다 — 화면 02 아래 “저장해 두면 다음 주 월요일 … 바로 보여 드립니다”, 새 측정 주가 오면 **새 측정 주** 배지와 “저장할 때 → 지금” 문법 개수.

## 30초 사용법 (화면 하단에도 있음)

1. **카테고리 고르기** — 대표 칩 6개(데이팅 앱 · 가전 렌탈 · 카페 및 베이커리 · 학습 및 스킬 개발 · 베이비 스킨케어 및 목욕용품 · 외식 프랜차이즈) 또는 622개 카테고리 검색(예: `카페`, `은행`).
2. **주제어 넣기** — 입력칸에 내 글의 주제어를 적으면(기본값 카테고리 이름) **제목 3안**이 바로 바뀝니다. `다른 3안` → 다음 문법 조합.
3. **제목 3안마다** — 이 제목이 쓰는 문법과 이번 주 인용 제목에서의 개수(`추천·TOP 26개 34%`), **실제 인용 예**(정말 AI에게 인용된 제목·도메인·인용 답변 수). `제목 복사` · `발행 캘린더 (.ics)` · `제목 저장`.
4. **내 제목 문법 검사** — 지금 쓰려는 제목을 넣으면 그 제목이 이번 주 인용 제목의 문법 중 무엇을 쓰는지(개수·비율과 함께) 보여 줍니다.
5. **질문별로 보기 · 인용 제목 전체** — 질문 칩(6개)을 고르면 그 질문에서 6개 AI가 인용한 제목만(두 곳 이상 함께 인용 개수·출처 0개 AI 포함), 77개 전체는 문법 칩으로 걸러 봅니다.

![제목 3안 (배포본 · 375px)](docs/mobile-ideas.png)

## 무엇을 하나 (화면 구성)

1. **01 이번 주 인용 제목** — 카테고리 이름 · 측정 주 · GenRank.com 카테고리 에디션 링크 · 수치 4개(인용 제목 77 · 숫자 든 제목 49% · 연도·최신 29% · 이번 주 새 제목 47) · 가장 많이 인용된 제목 · **발견**(질문 6개 인용 제목 140개 중 두 곳 이상 함께 인용 15개(11%), 89%는 단 한 AI만 인용).
2. **02 내 제목 짓기** — 주제어 입력 → 문법 상위 3개로 제목 3안. 문법·개수·실제 인용 예. `제목 복사`(클립보드) · `발행 캘린더 (.ics)`(내일 20:00 KST 1시간, 1시간 전 알림 VEVENT) · `제목 저장`(localStorage) · `내 제목 문법 검사` · 다시 올 이유 한 줄.
3. **03 이번 주 인용 제목의 문법** — 문법 8가지(7개 표현 + 숫자)를 개수·비율 막대·실제 인용 예와 함께. 정규식을 ‘원시값 보기’에 그대로 표시.
4. **04 질문별로 보기** — 질문 칩 6개. 고른 질문에서 6개 AI가 인용한 제목과 **인용한 AI 수·이름**, **두 곳 이상 함께 인용 개수**, 출처를 인용하지 않은 AI 안내(네이버 AI탭 인용 0개 등). 인용 제목 8개 초과 시 `모두 보기`. 질문별 GenRank.com 링크와 `/q/{slug}/` 주소.
5. **05 인용 제목 전체** — 77개 목록, 문법 칩 필터, 도메인·매체 유형·인용 답변 수·이 도메인을 인용한 AI 수·문법 태그, 제목 클릭 → 원문 URL.
6. **저장한 제목 후보** — 저장한 제목·카테고리·저장일·저장 당시 문법 개수, 새 측정 주가 오면 **새 측정 주** 배지와 “저장할 때 → 지금”(예: `최신·연도 22→25개`).
7. **화면 수치의 API 원시값 보기** · **원본 대조** — 제목 77개·문법별 정규식·새 제목 비교·질문별 인용 항목 수·`citations.answers[]`를 실시간 계산해 표시.

![문법 (배포본 · 375px)](docs/mobile-grammar.png)

![데스크톱 1280×720 (배포본)](docs/desktop-1280.png)

## 함께 엮은 기능 (GenRank.com 데이터 밖의 것)

- **일정(캘린더)**: `발행 캘린더 (.ics)` — 고른 제목으로 내일 20:00 KST에 1시간짜리 ‘블로그 발행’ 일정 + 1시간 전 알림(`VALARM`). Apple 캘린더·구글 캘린더에서 열림.
- **기기 기능**: 클립보드 복사(`navigator.clipboard`, 막히면 textarea 대체), localStorage 저장(서버 계정 없음), 파일 내려받기(.ics).
- **주소(공유)**: 카테고리 `/c/{key}/` 622개, 질문 `/q/{slug}/` 39개 — 링크를 보내면 그 카테고리·질문 화면이 바로 열립니다.
- **검색**: 622개 카테고리 이름·영문 이름 검색(부트에 포함) → 엔터·클릭 이동.
- **정적 생성**: `/c/` 622 · `/q/` 39 · `sitemap.xml` · `robots.txt` · 공유 그림 45장(1200×630 PNG, 카테고리·질문마다 제목·수치가 다름).

## GenRank.com 연결

- 데이터를 보여 주는 모든 곳에 **측정 주(2026-12-20)** 를 적고, 카테고리 이름 옆에 **GenRank.com 카테고리 에디션**(`/ko-kr/c/{key}`), 질문마다 **GenRank.com 질문 페이지**(`/ko-kr/q/{slug}`) 링크를 두었습니다. 첫 HTML(정적 프리렌더)에도 `<a href>`로 들어 있습니다.
- 응답은 **저장해 두고 씁니다**: 대표 6개 카테고리는 `public/data/snapshots/{key}.json`(부트 `bootstrap.js`에 포함), 그 밖의 카테고리는 Cloudflare KV 8일 + Cache API 1시간 캐시. 새 측정 주에 KV 키의 주차 버킷이 달라져 다시 읽고, 매주 월요일 09:10 KST GitHub Actions가 `scripts/snapshot.py`로 스냅샷을 다시 받습니다(`scripts/refresh_week.sh`).

## API 수치 검증 예시 (2026-12-20 측정 주 · `software-social-dating`)

| 화면 표시 | API 원시값 (JSON 경로) |
|---|---|
| 인용 제목 `77` | `citations.domains[]` 50곳의 `urls[]` 중 `title` 있는 항목 77개(전체 URL 항목 87) |
| 숫자 든 제목 `49%`(38개) · 연도·최신 `29%`(22개) | 77개 제목에 `\d` 38개, `20\d{2}|최신|올해|최근` 22개 |
| 추천·TOP 26 · 비교·차이 15 · 후기·실사용 10 · 가이드·정리 9 · 질문형 8 · 가격·무료 4 | 각 정규식 매칭 수(중복 허용) |
| 이번 주 새 제목 `47` · 유지 `30` | 이번 주 `urls[].url` 77개 − `prev_citations.domains[].urls[].url`(83개) 교집합 = 30 |
| 발견 `140개 중 125개(89%)는 단 한 AI만 인용` | `question_results[6].data.responses[].citations[]` 제목 합집합 140, 모델 2곳 이상 인용 15 → 단독 125(89%), 가장 겹친 질문 4/19 |
| ‘가장 좋은 데이팅 앱은?’ 인용 제목 `23개` · 함께 인용 `4개` | `question_results[0].data.responses[]` 6개 모델 `citations[]` 합집합 23 · 2곳 이상 4 |
| 네이버 AI탭 인용 0개 | `question_results[1].data.responses[model_id=serpapi/naver-ai-mode].citations` 길이 0 |
| 가장 많이 인용된 제목 “스카이피플, 국내 최초 학교·직장 인증 소개팅 앱” | `citations.domains[domain=skypeople.me].urls[0]` `responses: 3` |
| 카페 및 베이커리 `90개` · 숫자 `33%` · 연도 `16%` · 새 제목 `57` | `snapshots/places-cafes.json` 동일 계산 |
| 측정 주 2026-12-20 (일) · 완료 12.20 01:32 KST | `/api/meta` → `latest.week_start`, `latest.completed_at` |

## 실측 검증 (공개 배포본 `https://ai-reads.pages.dev` · Playwright Chromium, 2026-12-22)

| 확인 항목 | 실측 결과 |
|---|---|
| 첫 페인트 즉시 렌더(375×812) | `/api/**`를 응답 없이 붙잡아 둔 채 `.hero`까지 **691ms**, 로딩 스켈레톤 0개, 히어로 수치 `77 · 49% · 29% · 47`, 제목 3안·문법 8행·목록 77개 표시 |
| JS 없는 크롤러/미리보기 | `curl https://ai-reads.pages.dev/` 첫 HTML(53,231바이트)에 `AI가 인용한 제목`·`데이팅 앱`·`인용 제목 77개`·제목 3안·`추천·TOP`·`단 한 AI만 인용`·`GenRank.com 카테고리 에디션` `<a href>`·`<noscript>` 안내 포함 |
| 카테고리 전환 | 대표 칩 `카페 및 베이커리` → `90 · 33% · 16% · 57`, 목록 90개 |
| 카테고리 검색→비대표 카테고리 | `은행` → `은행 및 뱅킹` 로드 **2.0초**, `88 · 45% · 24% · 73`, 콘솔 오류 0건 |
| 질문 칩 | “30대가 많이 쓰는 소개팅 앱 뭐야?” → 인용 제목 23개, “출처를 인용한 답변이 없는 AI — 네이버 AI탭 (인용 0개)” |
| 문법 필터 | `추천·TOP` → 26개, `전체` 77개 |
| 주제어·다시 짓기 | `소개팅 앱` → `소개팅 앱 추천 TOP 5` · `소개팅 앱 최신 가이드 2026` · `소개팅 앱 순위 비교 2026`, `다른 3안` → 다음 조합 |
| 내 제목 문법 검사 | `2026 데이팅 앱 추천 TOP 5 솔직 후기` → 추천·TOP 26개 34% · 최신·연도 22개 29% · 후기·실사용 10개 13% · 숫자 38개 49% |
| 복사·저장·캘린더 | `제목 복사` → 클립보드 `소개팅 앱 최신 가이드 2026` · `제목 저장` → 저장 목록 1건 · `.ics` `DTSTART:20261223T110000Z`(내일 20:00 KST)·`VALARM -PT1H` |
| 느린 응답 안내 | `/api/**` 붙잡음 → 1.2초 뒤 “불러오는 중…”, 6초 뒤 “응답이 느립니다 — 이번 주 정적 스냅샷으로 계속 표시합니다 (측정 주 2026-12-20)” |
| API 오류 안내 | `/api/**` 차단 → 화면 유지 + “실시간 API 최신화에 응답이 없어 이번 주 정적 스냅샷으로 표시합니다 (수집 12.21 10:50 KST · Failed to fetch) · 다시 시도” |
| 오래된 측정 주 | `activities-wellness`(질문 0개) → “측정 주 2026-10-25 (일) · 이 카테고리는 최신 주(2026-12-20)에 인용이 없어 마지막 측정 주 기준으로 보여 드립니다” |
| 검색 빈 결과 | 없는 낱말 → “검색 결과가 없습니다 — 다른 낱말로 찾아보세요 (예: 카페, 치과, 은행).” |
| 카테고리 주소 `/c/{key}/` | `/c/places-cafes/` 200 · 카페 및 베이커리 수치 프리렌더 · `<title>` `카페 및 베이커리 — AI가 인용한 제목 문법과 제목 3안 | GenRank.com` · `og:image` `/og/c-places-cafes.png` |
| 질문 주소 `/q/{slug}/` | `/q/dating-apps-ko/` 200 · “가장 좋은 데이팅 앱은?” — 6개 AI가 인용한 제목 23개 · `og:image` `/og/q-dating-apps-ko.png` |
| 가로 넘침·콘솔 오류 | 375px `scrollWidth = 375`, 1280px `scrollWidth = 1280`, 페이지·콘솔 오류 0건 |

## 파일 구조

```
public/
  index.html            정적 프리렌더된 첫 화면 (scripts/prerender.py 산출)
  app.js styles.css responsive.css   화면 코드 (바닐라 JS/CSS — app.js 맨 앞에 안정성 블록, responsive.css에 480·900·1180px 미디어쿼리)
  data/                 bootstrap.js · snapshots/*.json(대표 6개, question_results 포함) · categories.json · meta.json · models.json
  c/{key}/index.html    카테고리 주소 622개 (대표 6 = 앱 화면 스냅샷, 나머지 = 카테고리별 안내 + 앱 열기)
  q/{slug}/index.html   질문 주소 39개 (질문별 인용 제목 목록)
  og.png og/*.png       공유 그림 1200×630 (기본 · 카테고리 6 · 질문 39)
  fonts/                Noto Serif CJK KR 한국어 서브셋(woff) + OFL 라이선스
  sitemap.xml robots.txt
worker/worker.js        Pages Function: /api/meta, /api/category/{key}, /api/health (KV·Cache·ETag·재시도·IP 상한)
scripts/                snapshot.py · add_qresults.py · build_bootstrap.py · prerender.py · build_pages.py · deploy_pages.py · refresh_week.sh · index.template.html
docs/                   README 스크린샷 (배포본 캡처)
.github/workflows/snapshot.yml   매주 월요일 09:10 KST 스냅샷 갱신
```

## 라이선스·출처

- 코드 MIT (`LICENSE`). 데이터 출처: **GenRank.com** 한국어 주간 지수 API v2 — 모든 수치는 API 응답에서 계산했고 가공하지 않았습니다.
- 글꼴: **Noto Serif CJK KR** (Google/Adobe, SIL Open Font License 1.1) 한국어 서브셋 — `public/fonts/serif-ko.woff`, 라이선스 `public/fonts/OFL-NotoSerifCJK.txt`. 그 밖의 외부 라이브러리·이미지·음악 없음.
- 제목 3안은 인용 제목의 문법을 조합한 **작명 예시**이며 실제 인용을 보장하지 않습니다. 화면 수치는 상위 50개 인용 도메인의 `urls[]`(도메인당 최대 10개)에 공개된 제목 기준입니다.
