# AI가 인용한 제목 — 이번 주 6개 AI가 실제로 인용한 글 제목에서 문법을 뽑아, 내 글 제목 3안을 짓는 작명소

**여섯 AI(ChatGPT · 네이버 AI 브리핑 · Claude · Gemini · 구글 AI 개요 · 네이버 AI탭)가 같은 질문에 답할 때 실제로 인용한 페이지의 ‘제목’만 모아, 그 제목들이 쓰는 문법(추천·TOP · 최신·연도 · 비교·차이 · 후기·실사용 · 가이드·정리 · 가격·무료 · 질문형 · 숫자)을 세고, 내 주제어로 내 글 제목 3안을 지어 주는 모바일 우선 웹앱**입니다. 375px 휴대폰과 1280px 데스크톱 모두에서 같은 지면이 깔끔하게 열리며, 첫 화면은 로딩 없이 이번 주 실측 수치와 제목 3안이 바로 그려집니다.

- 배포 주소: <https://ai-reads.pages.dev>
- 데이터 출처: **GenRank.com** 한국어 주간 지수 API v2 (<https://www.genrank.com/api/v2/docs.md>) · 측정 주 2026-12-20 (일) · 방법론 v7.2
- 주소: `/` 첫 화면 · `/c/{category-key}/` 카테고리 주소 622개 · `/q/{question-slug}/` 질문 주소 39개 · `/sitemap.xml` · `/robots.txt`
- 정적 프리렌더: `public/index.html`에 기본 카테고리(데이팅 앱)의 첫 화면(수치·제목 3안·문법·질문별 인용 제목·전체 목록)이 HTML로 미리 들어 있습니다(`scripts/prerender.py`). JavaScript를 실행하지 않는 크롤러·미리보기에서도 같은 내용이 보이고, 브라우저에서는 `app.js`가 같은 내용으로 다시 그린 뒤 `/api/category/{key}`로 최신화합니다.

![첫 화면 (배포본 · 375px 모바일)](docs/mobile-first.png)

## 누가, 언제, 왜 여나

- **쓰는 사람**: 블로그·브런치·티스토리에 글을 쓰는 1인 크리에이터.
- **여는 순간**: 글을 다 쓰고 **제목 칸 앞에서 멈춘 밤**. “AI 검색에까지 읽히려면 제목을 어떻게 지어야 하지?” — 이번 주 AI가 실제로 인용한 글 제목이 어떤 문법을 쓰는지 30초 안에 보고, 내 주제어로 제목 3안을 받아 하나를 복사합니다.
- **다시 찾아올 이유**: GenRank.com 한국어 지수는 매주 일요일 00:00 KST에 시작해 01:30 KST 무렵 새 측정 주가 나옵니다. 주마다 인용 제목의 문법 개수가 바뀌므로(이번 주 데이팅 앱: 77개 중 47개가 지난주에 없던 새 제목), 저장해 둔 제목의 문법이 지금 몇 개인지 확인하러 옵니다. 새 측정 주가 오면 상단에 **새 측정 주 도착** 배지와 “저장할 때 → 지금” 문법 개수가 붙습니다.

## 30초 사용법

1. **카테고리 고르기** — 대표 칩 6개(데이팅 앱 · 가전 렌탈 · 카페 및 베이커리 · 학습 및 스킬 개발 · 베이비 스킨케어 및 목욕용품 · 외식 프랜차이즈) 또는 622개 카테고리 검색(예: `카페`, `은행`).
2. **주제어 넣기** — 입력칸에 내 글의 주제어를 적으면(기본값은 카테고리 이름) **제목 3안**이 바로 바뀝니다. `다른 3안`을 누르면 다음 문법 조합으로 넘어갑니다.
3. **제목 3안마다** — 이 제목이 쓰는 문법과 이번 주 인용 제목에서의 개수(예: `추천·TOP 26개 34%`), **실제 인용 예**(정말 AI에게 인용된 제목·도메인·인용 답변 수)가 붙습니다. `제목 복사` · `발행 캘린더 (.ics)` · `제목 저장`.
4. **질문별로 보기** — 질문 칩(예: “가장 좋은 데이팅 앱은?”)을 고르면 그 질문에서 6개 AI가 인용한 제목만 보여 줍니다(인용한 AI·출처 없는 AI 포함).
5. **인용 제목 전체** — 이번 주 6개 AI가 실제로 인용한 글 제목 77개를 문법별로 걸러 보고, 제목을 누르면 원문이 열립니다.

![제목 3안 (배포본 · 375px)](docs/mobile-ideas.png)

## 이번 주 발견 (2026-12-20 측정 주 · 데이팅 앱 · GenRank.com API v2 실응답)

| 발견 | 근거 (원시값) |
|---|---|
| 이번 주 6개 AI가 인용한 페이지 가운데 **제목이 있는 페이지가 77개** | `citations.domains[50].urls[]` 중 `title` 있는 항목 77개 (전체 URL 항목 87개) |
| 그중 **38개(49%)에 숫자가** 들어 있다 | 제목 정규식 `\d` → 38/77. “30대 직장인 남자의 소개팅 어플 4종 솔직 후기…”, “2026 만남 어플 추천 TOP 10…” |
| **22개(29%)에 연도·‘최신’** 이 들어 있다 | `20\d{2}|최신|올해|최근` → 22/77 |
| 문법별: 추천·TOP 26(34%) · 최신·연도 22(29%) · 비교·차이 15(19%) · 후기·실사용 10(13%) · 가이드·정리 9(12%) · 질문형 8(10%) · 가격·무료 4(5%) | 한 제목이 여러 문법에 걸칠 수 있어 합계는 77보다 큼 |
| **지난주에 없던 새 제목이 47개**, 지난주에 있던 제목 유지 30개 | 이번 주 `citations.domains[].urls[]` 77개 vs `prev_citations`(2026-12-13) 83개 비교 |
| ‘가장 좋은 데이팅 앱은?’ 한 질문에서만 **6개 AI가 인용한 제목 23개** | `question_results[0].data.responses[].citations[]` 6개 모델 합집합 |
| ‘30대가 많이 쓰는 소개팅 앱 뭐야?’에서 **네이버 AI탭은 출처를 하나도 인용하지 않음** | 그 질문 `responses[model=serpapi/naver-ai-mode].citations = 0` |
| 가장 많이 인용된 제목: “스카이피플, 국내 최초 학교·직장 인증 소개팅 앱” | `skypeople.me` · `urls[].responses = 3` |
| 다른 카테고리: 카페 및 베이커리 90개 제목(숫자 33% · 연도 16% · 새 제목 57) · 은행 및 뱅킹 88개(숫자 45% · 연도 24% · 새 제목 73) | 메인 칩·검색으로 바로 확인 |

**이 서비스가 아니면 알 수 없는 것**: AI에게 인용되는 글 제목은 “추천·TOP”보다 **숫자(49%)와 연도·최신(29%)** 이 훨씬 자주 쓰이며, 한국어 인용 제목의 3분의 1이 ‘2026’ 같은 연도를 박아 넣습니다. AI가 인용한 제목을 이렇게 세어 ‘내 제목 짓기’로 바꿔 주는 도구는 GenRank.com 데이터 없이는 만들 수 없습니다.

![문법 (배포본 · 375px)](docs/mobile-grammar.png)

## 무엇을 하나 (화면 구성)

1. **01 이번 주 인용 제목** — 카테고리 이름 · 측정 주 · GenRank.com 카테고리 에디션 링크 · 큰 수치 4개(인용 제목 77 · 숫자 든 제목 49% · 연도·최신 29% · 이번 주 새 제목 47) · 가장 많이 인용된 제목. 최신 주에 인용이 없는 카테고리는 “이 카테고리는 최신 주(2026-12-20)에 인용이 없어 마지막 측정 주 기준으로 보여 드립니다”를 함께 표시합니다.
2. **02 내 제목 짓기(제목 3안)** — 주제어 입력 → 문법 상위 3개로 제목 3안. 카드마다 그 제목이 쓰는 문법과 개수·비율, **실제 인용 예**(원시 제목·도메인·인용 답변 수)를 붙입니다. `제목 복사`(클립보드) · `발행 캘린더 (.ics)`(내일 20:00 KST, 1시간, 1시간 전 알림 VEVENT) · `제목 저장`(localStorage).
3. **03 이번 주 인용 제목의 문법** — 문법 8가지(7개 표현 + 숫자)를 개수·비율 막대·실제 인용 예와 함께. 화면의 정규식을 접지 않아 ‘원시값 보기’에서 그대로 확인할 수 있습니다.
4. **04 질문별로 보기** — 질문 칩 6개(데이팅 앱). 고른 질문에서 6개 AI가 인용한 제목과 **인용한 AI 수·이름**, 출처를 인용하지 않은 AI 안내(네이버 AI탭 인용 0개 등). 인용 제목이 8개를 넘으면 `모두 보기`로 펼칩니다. 질문별 GenRank.com 페이지 링크와 `/q/{slug}/` 정적 주소.
5. **05 인용 제목 전체** — 77개 목록. 문법 칩으로 거르고, 각 항목에 도메인·매체 유형(포털/디렉터리/커뮤니티…)·인용 답변 수·이 도메인을 인용한 AI 수·제목 문법 태그를 붙입니다. 제목을 누르면 원문 URL.
6. **저장한 제목 후보** — 저장한 제목·카테고리·저장일·저장 당시 문법 개수. 같은 카테고리의 새 측정 주가 오면 **새 측정 주** 배지와 “저장할 때 → 지금” 변화(예: `최신·연도 22→25개`)를 표시합니다.
7. **화면 수치의 API 원시값 보기** — 제목 77개·문법별 정규식과 개수·새 제목 비교·질문별 인용 항목 수·`citations.answers[]`의 answers/asked/cited를 실시간 계산해 그대로 보여 줍니다.

![데스크톱 1280×720 (배포본)](docs/desktop-1280.png)

## 함께 엮은 기능 (GenRank.com 데이터 밖의 것)

- **일정(캘린더)**: `발행 캘린더 (.ics)` — 고른 제목으로 내일 20:00 KST에 1시간짜리 ‘블로그 발행’ 일정을 만들고 1시간 전 알림(`VALARM`)을 넣습니다. Apple 캘린더·구글 캘린더에서 열립니다.
- **기기 기능**: 클립보드 복사(`navigator.clipboard`, 막히면 textarea 대체), 브라우저 localStorage 저장(서버 계정 없음), 파일 내려받기(.ics).
- **주소(공유)**: 카테고리마다 `/c/{key}/`, 질문마다 `/q/{slug}/` — 링크를 보내면 그 카테고리·질문 화면이 바로 열립니다.
- **검색**: 622개 카테고리 이름·영문 이름 검색(부트에 포함) → 엔터 또는 클릭으로 이동.
- **정적 생성**: `/c/` 622개 · `/q/` 39개 · `sitemap.xml` · `robots.txt` · 공유 그림 45장(1200×630 PNG, 카테고리·질문마다 제목·수치가 다른 그림).

## GenRank.com 연결

- 데이터를 보여 주는 모든 곳에 **측정 주(2026-12-20)** 를 적고, 카테고리 이름 옆에 **GenRank.com 카테고리 에디션**(`/ko-kr/c/{key}`), 질문마다 **GenRank.com 질문 페이지**(`/ko-kr/q/{slug}`)로 가는 링크를 두었습니다. 첫 HTML(정적 프리렌더)에도 이 링크들이 `<a href>`로 들어 있습니다.
- 화면 하단 `원본 대조` 섹션에도 카테고리·질문 6개·API 문서 링크를 모았습니다.
- 응답은 **저장해 두고 씁니다**: 대표 6개 카테고리의 이번 주·직전 주 인용은 `public/data/snapshots/{key}.json`(정적 스냅샷, 부트에 포함), 그 밖의 카테고리는 Cloudflare KV에 8일 캐시 + Cache API 1시간 캐시. 새 측정 주(일요일 00:00 KST 시작)가 바뀌면 KV 키의 주차 버킷(`w=YYYY-MM-DD`)이 달라져 다시 읽고, 매주 월요일 09:10 KST GitHub Actions(`.github/workflows/snapshot.yml`)가 `scripts/snapshot.py`로 스냅샷을 다시 받습니다.

## 쓴 GenRank.com API 경로 (전부 API v2)

| 경로 | 무엇에 쓰나 |
|---|---|
| `GET /categories?language=ko&limit=1000` | 622개 카테고리 목록·검색 |
| `GET /categories/{key}/citations?language=ko&limit=50&urls=10` | 이번 주 인용 도메인 50곳·페이지 `title`·`url`·`responses`·유형 → 인용 제목 77개, 문법 개수, 질문별 세부와 무관한 카테고리 수치 |
| `GET /categories/{key}/citations?...&week={prev}` | 직전 주(2026-12-13) 인용 제목 → 이번 주 새 제목 47 · 유지 30 |
| `GET /categories/{key}/questions?language=ko&limit=100` | 질문 목록(질문 칩·GenRank 질문 페이지 링크) |
| `GET /questions/{slug}/results?language=ko` | 질문별 모델 인용(`responses[].citations[]`의 `domain`·`url`·`title`) → 질문별 인용 제목·인용한 AI·출처 0개 AI |
| `GET /runs?language=ko&weeks=4` | 측정 주·완료 시각(12.20 01:32 KST) |
| `GET /models?language=ko` | 6개 AI 표시 이름·가중치 |

브라우저는 같은 도메인의 `/api/*`(Cloudflare Pages Function `_worker.js`)만 호출하고, 서버가 `Authorization: Bearer $GENRANK_API_KEY`로 대신 호출합니다. **API 키는 Pages 프로젝트의 secret 환경변수에만 있고 저장소·브라우저 코드·HTML 어디에도 없습니다.** (저장소 전체에서 `GENRANK_API_KEY`는 `os.environ`/`env.GENRANK_API_KEY` 참조와 문서뿐.)

## 실행 방법

### 1) 정적 스냅샷만으로 바로 열기 (설치 없음)

```bash
python3 -m http.server 8787 --directory public
# → http://localhost:8787/  (대표 6개 카테고리·/c/·/q/·og·sitemap 전부 동작)
```

이 모드에서는 `/api/*`가 없으므로 첫 화면은 이번 주 정적 스냅샷으로 그려지고, 상단에 “실시간 API 최신화에 응답이 없어 이번 주 정적 스냅샷으로 표시합니다 (수집 12.21 10:50 KST) · 다시 시도” 안내가 붙습니다.

### 2) `/api/*` 프록시까지 포함한 로컬 실행 (Cloudflare Pages Functions)

```bash
cp worker/worker.js public/_worker.js          # wrangler 로컬 실행용 (배포 시 deploy_pages.py는 이 파일을 올리지 않음)
printf 'GENRANK_API_KEY=%s\n' "$GENRANK_API_KEY" > .dev.vars
npx wrangler pages dev public --compatibility-date=2026-12-21
# → http://localhost:8788/  /api/health 로 hasKey 확인
```

### 3) 이번 주 스냅샷·정적 페이지 다시 만들기

```bash
GENRANK_API_KEY=... python3 scripts/snapshot.py      # categories·models·meta·snapshots(대표 6개) → add_qresults(질문 결과) → bootstrap.js
cp scripts/index.template.html public/index.html
python3 scripts/prerender.py                         # public/index.html 정적 프리렌더 (Playwright/Chromium)
python3 scripts/build_pages.py                       # /c/{key}/ 622 · /q/{slug}/ 39 · og 이미지 45 · sitemap · robots
```

### 4) 배포

```bash
CLOUDFLARE_API_TOKEN=... CLOUDFLARE_ACCOUNT_ID=... python3 scripts/deploy_pages.py   # public/ 724개 파일 + Pages Function 번들
```

## API 수치 검증 예시 (2026-12-20 측정 주 · `software-social-dating`)

| 화면 표시 | API 원시값 (JSON 경로) |
|---|---|
| 인용 제목 `77` | `citations.domains[]` 50곳의 `urls[]` 중 `title` 비어 있지 않은 항목 77개(전체 URL 항목 87) |
| 숫자 든 제목 `49%` (38개) | 위 77개 제목에 `\d` 매칭 38개 |
| 연도·최신 `29%` (22개) | `20\d{2}|최신|올해|최근` 매칭 22개 |
| 추천·TOP `26개 34%` · 비교·차이 `15개 19%` · 후기·실사용 `10개 13%` · 가이드·정리 `9개 12%` · 질문형 `8개 10%` · 가격·무료 `4개 5%` | 각 정규식 매칭 수(중복 허용) |
| 이번 주 새 제목 `47` · 유지 `30` | 이번 주 `urls[].url` 77개 − `prev_citations.domains[].urls[].url`(83개) 교집합 = 유지 30 |
| ‘가장 좋은 데이팅 앱은?’ 인용 제목 `23개` | `question_results[0].data.responses[]` 6개 모델 `citations[]`의 합집합(23) |
| 네이버 AI탭 인용 0개 | `question_results[1].data.responses[model_id=serpapi/naver-ai-mode].citations` 길이 0 |
| 가장 많이 인용된 제목 “스카이피플, 국내 최초 학교·직장 인증 소개팅 앱” | `citations.domains[domain=skypeople.me].urls[0]` `responses: 3` |
| 카페 및 베이커리 `90개` · 숫자 `33%` · 연도 `16%` · 새 제목 `57` | `snapshots/places-cafes.json` 동일 계산 (90·30·14·57) |
| 측정 주 2026-12-20 (일) · 완료 12.20 01:32 KST | `/api/meta` → `latest.week_start`, `latest.completed_at` |

## 실측 검증 (공개 배포본 `https://ai-reads.pages.dev` · Playwright Chromium, 2026-12-22)

| 확인 항목 | 실측 결과 |
|---|---|
| 첫 페인트 즉시 렌더(375×812) | `/api/**` 요청을 응답 없이 붙잡아 둔 채로도 `.hero`까지 **691ms**, 로딩 스켈레톤 0개, 히어로 수치 `77 · 49% · 29% · 47`, 제목 3안·문법 8행·목록 77개가 바로 표시 |
| API 최신화 | 붙잡아 둔 `/api/category/software-social-dating`을 풀면 같은 수치로 다시 그림 오류 0건 |
| JS 없는 크롤러/미리보기 | `curl https://ai-reads.pages.dev/` 첫 HTML(51,797바이트)에 `AI가 인용한 제목`·`데이팅 앱`·`인용 제목 77개`·제목 3안(`데이팅 앱 추천 TOP 5` 등)·`추천·TOP`·`GenRank.com 카테고리 에디션` `<a href>` 링크 포함 |
| 카테고리 전환 | 대표 칩 `카페 및 베이커리` → `90 · 33% · 16% · 57`, 목록 90개(공개 배포본) |
| 카테고리 검색→비대표 카테고리 | `은행` → `은행 및 뱅킹` 로드 **2.0초**, `88 · 45% · 24% · 73`, 콘솔 오류 0건 |
| 질문 칩 | “30대가 많이 쓰는 소개팅 앱 뭐야?” → 인용 제목 23개, “출처를 인용한 답변이 없는 AI — 네이버 AI탭 (인용 0개)” 표시 |
| 문법 필터 | `추천·TOP` → 26개, `전체` 77개 |
| 주제어·다시 짓기 | `소개팅 앱` 입력 → 3안이 `소개팅 앱 추천 TOP 5` · `소개팅 앱 최신 가이드 2026` · `소개팅 앱 순위 비교 2026` 로 바뀜, `다른 3안` → 다음 조합 |
| 복사 | `제목 복사` → 클립보드 실측 `소개팅 앱 최신 가이드 2026`, 토스트 “제목을 복사했습니다” |
| 저장·새 측정 주 | `제목 저장` → 저장 목록 1건, `저장 2026-12-22 · 2026-12-20 문법`, 다음 주 새 측정 주가 오면 `새 측정 주` 배지와 “저장할 때 → 지금” 표시(로컬 스냅샷 12-13 저장분으로 동작 확인) |
| 발행 캘린더(.ics) | 내려받기 `ai-reads-title.ics`, `DTSTART:20261223T110000Z`(내일 20:00 KST)·`DTEND` 1시간·`SUMMARY:블로그 발행: …`·`VALARM -PT1H` |
| 느린 응답 안내 | `/api/**`를 붙잡아 두면 1.2초 뒤 “불러오는 중… 이번 주 정적 스냅샷을 먼저 보여 드립니다”, 6초 뒤 “응답이 느립니다 — 이번 주 정적 스냅샷으로 계속 표시합니다 (측정 주 2026-12-20)” |
| API 오류 안내 | `/api/**` 차단 → 화면 유지 + “실시간 API 최신화에 응답이 없어 이번 주 정적 스냅샷으로 표시합니다 (수집 12.21 10:50 KST · Failed to fetch) · 다시 시도” |
| 오래된 측정 주 | `activities-wellness`(질문 0개) → “측정 주 2026-10-25 (일) · 이 카테고리는 최신 주(2026-12-20)에 인용이 없어 마지막 측정 주 기준으로 보여 드립니다” |
| 검색 빈 결과 | 없는 낱말 → “검색 결과가 없습니다 — 다른 낱말로 찾아보세요 (예: 카페, 치과, 은행).” |
| 카테고리 주소 `/c/{key}/` | `https://ai-reads.pages.dev/c/places-cafes/` 200 · 첫 HTML에 카페 및 베이커리 수치(90 등) 프리렌더 · `<title>` `카페 및 베이커리 — AI가 인용한 제목 문법과 제목 3안 | GenRank.com` · `og:image` `/og/c-places-cafes.png` |
| 질문 주소 `/q/{slug}/` | `https://ai-reads.pages.dev/q/dating-apps-ko/` 200 · 제목 “가장 좋은 데이팅 앱은?” — 6개 AI가 인용한 제목 23개 · `og:image` `/og/q-dating-apps-ko.png` |
| 가로 넘침 | 375px 뷰포트 `scrollWidth = 375`, 1280px 뷰포트 `scrollWidth = 1280` |
| 콘솔·페이지 오류 | 0건 (첫 진입·최신화·주제어·다시 짓기·복사·저장·.ics·필터·질문 칩·카테고리 전환·검색·라우트 직접 열기) |

## 디자인 — 활판 인쇄(letterpress) ‘주간 인용 제목지’ 지면

- **색**: 종이 크림 `#f6f1e6`, 잉크 검정 `#17150f`, 먹회색 `#6b6355`, 규칙선 `#d8cfbc`, 강조 주홍 `#c8412b` 하나. 보라·파랑 그라데이션 없음, 빛나는 유리 상자 없음, 이모지 아이콘 없음.
- **글꼴**: 제목·숫자·제목 3안은 명조(**Noto Serif CJK KR** 한국어 서브셋을 `public/fonts/serif-ko.woff`로 직접 호스팅, SIL OFL 1.1 · 라이선스 `public/fonts/OFL-NotoSerifCJK.txt` — AI가 인용한 ‘글 제목’을 다루는 지면이므로 활자 느낌의 명조를 골랐습니다), 본문은 고딕(Pretendard → Apple SD Gothic Neo → Noto Sans KR 순 시스템 글꼴), 숫자·측정 주는 고정폭(IBM Plex Mono → 시스템 monospace).
- **배치**: 신문 이름판(nameplate) → 얇은 이중 규칙선 → 발행 호수(“2026년 51호 · 2026-12-20”) → 주홍 번호가 붙은 01~05 섹션. 카드는 왼쪽 색 띠·둥근 모서리·그림자 없이 **1px 규칙선과 여백**으로만 구분하고, 제목 3안은 교정지처럼 ‘가·나·다’ 원형 번호와 빨간 밑줄을 씁니다. 통계는 같은 크기 숫자 상자 격자가 아니라 **큰 명조 숫자 4개 + 세로 헤어라인 한 줄**로 놓았습니다.
- **반응형**: 375px(1단, 통계 2×2) · 480px 이하 여백 축소 · 900px 이상에서 지면을 **2단**(왼쪽 ‘02 내 제목 짓기’, 오른쪽 ‘04 질문별로 보기’)으로 펼치고 인용 제목 목록은 2열, 1180px 이상 이름판 66px. 1280×720 첫 화면에 이름판·카테고리 칩·01 수치·다음 섹션 첫 줄까지 들어와 16:9 시연 영상에 꽉 찹니다.
- **화면 문구**: “수치·문법·인용 답변·측정 주·저장할 때 → 지금” 처럼 이 서비스 데이터 이름만 씁니다. 빈말(“AI 기반”, “한눈에”, “인사이트”) 없음.

## 안정성

- **API 키**: Cloudflare Pages secret `GENRANK_API_KEY`만 사용, `worker/worker.js`가 서버에서 `Authorization` 헤더로 호출. 저장소·브라우저·정적 HTML에 키 없음.
- **빈 결과**: 질문 결과가 0개인 AI 안내, 문법 필터 결과 0개 안내, 질문 없는 카테고리·측정 전 카테고리 안내, 검색 결과 없음 안내, 인용 제목이 없는 카테고리 빈 화면(`emptyHTML`).
- **느린 응답**: 1.2초 뒤 ‘불러오는 중…’, 6초 뒤 ‘응답이 느립니다 — 스냅샷으로 계속 표시’.
- **API 오류**: 이전 스냅샷 화면을 유지한 채 오류 배너 + `다시 시도` 버튼. 스냅샷도 없으면 오류 화면 + `다시 시도`.
- **남용 방지**: 새 카테고리 캐시 미스는 IP당 시간당 40회, KV 6시간 신선도·8일 TTL, Cache API 1시간, 업스트림 429/503은 `Retry-After` 만큼 한 번 재시도.
- **테스트**: 이 문서의 실측 표가 실제 검증 기록입니다. 로컬 검사 스크립트 `tmp_local_check.py`·`tmp_live_check.py`(작업 공간 `work/genrank-app/`, 저장소에는 포함하지 않음).

## 파일 구조

```
public/
  index.html            정적 프리렌더된 첫 화면 (scripts/prerender.py 산출)
  app.js styles.css     화면 코드 (바닐라 JS/CSS, 프레임워크 없음)
  data/                 bootstrap.js · snapshots/*.json(대표 6개, question_results 포함) · categories.json · meta.json · models.json
  c/{key}/index.html    카테고리 주소 622개 (대표 6 = 앱 화면 스냅샷, 나머지 = 카테고리별 안내 + 앱 열기)
  q/{slug}/index.html   질문 주소 39개 (질문별 인용 제목 목록)
  og.png og/*.png       공유 그림 1200×630 (기본 · 카테고리 6 · 질문 39)
  fonts/                Noto Serif CJK KR 한국어 서브셋(woff) + OFL 라이선스
  sitemap.xml robots.txt
worker/worker.js        Pages Function: /api/meta, /api/category/{key}, /api/health (KV·Cache·ETag·재시도)
scripts/                snapshot.py · add_qresults.py · build_bootstrap.py · prerender.py · build_pages.py · deploy_pages.py · index.template.html
docs/                   README 스크린샷 (배포본 캡처)
.github/workflows/snapshot.yml   매주 월요일 09:10 KST 스냅샷 갱신
```

## 라이선스·출처

- 코드 MIT (`LICENSE`). 데이터 출처: **GenRank.com** 한국어 주간 지수 API v2 — 모든 수치는 API 응답에서 계산했고 가공하지 않았습니다.
- 글꼴: **Noto Serif CJK KR** (Google/Adobe, SIL Open Font License 1.1) 한국어 서브셋 — `public/fonts/serif-ko.woff`, 라이선스 전문 `public/fonts/OFL-NotoSerifCJK.txt`. 그 밖의 외부 라이브러리·이미지·음악 없음.
- 제목 3안은 인용 제목의 문법을 조합한 **작명 예시**이며 실제 인용을 보장하지 않습니다. 화면 수치는 상위 50개 인용 도메인의 `urls[]`(도메인당 최대 10개)에 공개된 제목 기준입니다.
