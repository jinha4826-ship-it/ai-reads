# AI가 읽는 곳 — 내 채널이 6개 AI에게 인용되는 지점 · 다음 글 설계

내 블로그·유튜브·인스타그램·브런치·티스토리·내 홈페이지가 6개 AI(ChatGPT · 네이버 AI 브리핑 · Claude · Gemini · 구글 AI 개요 · 네이버 AI탭)의 이번 주 답변에서 **실제로 어디에 어떤 글로 인용됐는지** 확인하고, **아직 비어 있는 AI와 공략 질문·인용 제목 패턴으로 다음 글을 설계**하는 1인 블로거용 주간 진단 도구입니다. 375px 모바일 기준이며, 첫 화면은 **로딩 화면 없이 첫 페인트부터 이번 주 실측 결과**가 그려집니다.

- 배포 주소: <https://ai-reads.pages.dev>
- 데이터 출처: **GenRank.com** 한국어 주간 지수 API v2 (<https://www.genrank.com/api/v2/docs.md>)
- 측정 주: GenRank.com 한국어 지수는 일요일 00:00 KST에 시작해 01:30 KST 무렵 발행됩니다. 앱의 정적 스냅샷(`bootstrap.js`·`snapshots/*`·`meta.json`)은 매주 월요일 09:10 KST GitHub Actions가 갱신합니다.

## 스크린샷 (실제 배포본, 375px 모바일 · 2026-12-20 측정 주)

![첫 화면과 내 채널 카드](docs/mobile-preview.png)

① **첫 진입** — `/api/category/...` 응답을 기다리지 않고 `data/bootstrap.js`(`window.__AIREADS_BOOT__`)의 기본 카테고리(`software-social-dating`) 스냅샷을 동기 렌더해, 로딩 스켈레톤 없이 실제 수치(33/36 · 12 · 6)와 내 채널 카드·6개 AI·TOP 5·지난주 변동이 바로 보입니다. 표시 직후 백그라운드에서 `/api/category/...`로 최신화합니다. (API를 일부러 응답 없는 상태로 붙잡아 둔 375px 실측에서도 `.hero`까지 361ms, 스켈레톤 0개, 콘솔 오류 0건.)
② **내 채널 카드** — 이번 주 인용한 AI 3/6, 인용 답변 12개, 실제 인용 글 5개, 그리고 **다음 글 힌트 1줄**.

![다음 글 설계](docs/mobile-design.png)

③ **다음 글 설계(빈틈 Gap)** — 내 채널이 비어 있는 AI가 이번 주 어떤 유형·도메인·제목의 글을 읽었는지, 공략 질문은 무엇인지, 인용된 페이지 제목 패턴(추천·TOP 24개 31%, 최신·연도 22개 29%, 순위·비교 16개 21% …)은 무엇인지 정리하고 **다음 글 제안 1줄**로 마무리합니다.

![내 채널 리포트와 재방문 변동](docs/mobile-report.png)

④ **★ 내 채널 리포트** — ★ 저장한 카테고리를 한 화면에서 비교합니다(인용 카테고리 수, 지난 확인 대비 변동 카테고리, 지난주 대비 새로 인용/빠진 AI, 카테고리별 변동 카드).
⑤ **새 측정 주 재방문** — 지난 확인 때와 이번 주의 내 채널 인용 AI·답변 수(16 → 12 ▼-4)와 새로 진입/이탈 도메인(23 → 23)을 보여 주고, 확인 기준을 이번 주로 갱신합니다.

## 실행 흐름 (3분 · 매주 월요일 반복)

1. **열면 바로** — 기본 카테고리('데이팅 앱')의 이번 주 실측 결과가 로딩 없이 그려집니다. 상단에 `출처: GenRank.com · 측정 주 2026-12-20 (일) · 완료 12.20 01:32 KST`가 표시됩니다.
2. **내 채널 선택** — 네이버 블로그(`blog.naver.com`) · 티스토리(`*.tistory.com`) · 브런치 · 유튜브 · 인스타그램 · 직접 입력 도메인 중 하나를 고르면, 어느 AI에 몇 개의 답변으로 인용됐는지와 실제 인용 글 제목·URL을 보여 줍니다.
3. **다음 글 설계** — ① 내 채널이 비어 있는 AI별로 주로 읽은 유형·인용 상위 도메인·대표 인용 제목·제목 패턴, ② 공략 질문, ③ 이번 주 인용 페이지 제목 패턴, ④ 다음 글 제안을 봅니다.
4. **☆ 저장** — 카테고리를 저장하면 상단 루프라인과 '★ 저장한 카테고리'에 모입니다.
5. **매주 월요일** — 새 측정 주가 올라오면 상단 루프라인에 "새 측정 주 도착", 저장한 카테고리 칩에 '새 측정 주' 배지가 붙습니다. 항목을 누르면 **재방문 변동 스트립**(지난 확인 대비 인용 AI·답변 수, 새로 진입·이탈 도메인)이 보이고, **★ 내 채널 리포트** 탭에서 저장한 카테고리 전체의 변동을 한눈에 보고 다음 글 설계로 이어 갑니다.

## API 수치 검증 예시 (2026-12-20 측정 주 · `software-social-dating`)

화면의 모든 수치는 `public/data/snapshots/software-social-dating.json`(GenRank API v2 `GET /categories/{key}/citations?language=ko&limit=50&urls=10`, `GET /categories/{key}/questions?language=ko`)의 원시 카운트에서 나옵니다. 수치를 가공·합성하지 않으며, 비율은 모두 원시 카운트의 단순 나눗셈으로 분모를 함께 표기합니다.

| 화면 표시 | API 원시값 (JSON 경로) |
|---|---|
| 답변 중 출처 인용 `33 / 36` | `citations.answers[]` 6개 모델: `answers` 6×6=36, `cited_answers` 6+6+6+6+5+4=33 |
| ChatGPT 카드 `6 / 6 답변에서 출처 인용` | `citations.answers[0]` (`openai/gpt-6-luna`): `answers: 6`, `cited_answers: 6` |
| 내 채널(blog.naver.com) `인용한 AI 3 / 6` | `citations.domains[0].by_model[]` 응답 > 0: `serpapi/naver-ai-overview 5`, `serpapi/google-ai-overview 3`, `serpapi/naver-ai-mode 4` → 3개 |
| 내 채널 `인용 답변 합계 12` · `질문 6` | `citations.domains[0].responses: 12`, `.questions: 6` |
| 다음 글 설계 ChatGPT `주로 읽은 유형("그 외" 제외) 리뷰·중개 5/6` | `citations.types[type=directory].by_model[openai/gpt-6-luna]`: `responses: 5`, `answers: 6` ('그 외'를 제외한 최상위 유형) |
| 다음 글 설계 `새로 진입 23곳 · 이탈 23곳`, `blog.naver.com ▼-4 (16→12)` | `prev_citations`(2026-12-13)의 `domains` 50개와 `citations.domains` 50개 비교. `blog.naver.com` `responses` 16→12 |
| 제목 패턴 `추천·TOP 24 (31%)` (제목 있는 인용 페이지 77개 기준) | `citations.domains[].urls[].title` 중 제목이 있는 페이지 77개에서 `추천|top N|베스트|best|인기` 매칭 24개 |
| 재방문 변동 `인용 AI 3곳 · 인용 답변 16개 → 이번 주 12개 ▼-4개` | localStorage에 저장한 지난 확인 기준값(직전 주 2026-12-13의 `blog.naver.com` `responses: 16`) vs 이번 주 `responses: 12` |
| 내 채널 리포트 `지난주 대비: AI 변동 없음 · 도메인 진입 23 / 이탈 23` | 카테고리별 현재 주/직전 주 `citations`의 `by_model` 응답>0 비교 + 도메인 집합 차이 |

그 밖에 `/api/health`로 키·KV 바인딩 설정 여부(값은 노출하지 않음), `/api/meta`의 `latest.completed_at`(화면의 측정 완료 시각)을 확인할 수 있습니다.

## 무엇을 보여 주나

1. **첫 페인트 즉시 렌더 + 백그라운드 최신화** — `data/bootstrap.js`의 기본 카테고리 스냅샷을 동기 렌더한 뒤 `/api/category/...`로 최신화합니다. 대표 카테고리 6개는 정적 스냅샷(`data/snapshots/*.json`)을 먼저 보여 주고 API로 최신화하고, 그 밖의 622개 카테고리는 검색·온디맨드 조회입니다. 질문이 아직 없는 61개 카테고리는 깔끔한 빈 상태 안내를 보여 줍니다.
2. **내 채널 카드(히어로)** — 고른 채널의 도메인(네이버 블로그=`blog.naver.com`, 티스토리=`*.tistory.com`, 브런치=`brunch.co.kr`, 유튜브, 인스타그램, 직접 입력한 도메인)이 이번 주 상위 50개 인용 도메인에 있는지 찾아, 인용한 AI 수(6곳 중), 인용 답변 합계, 실제로 인용된 페이지 제목·URL(최대 5개)과 AI별 인용 수를 보여 줍니다. 없으면 "이번 주 상위 50개 인용 도메인 목록에 없음"으로만 표현합니다.
3. **다음 글 힌트 1줄 + 다음 글 설계(빈틈 Gap)** — 내 채널이 비어 있는 AI를 찾아, 그 AI가 이번 주 주로 읽은 매체 유형, 인용 상위 도메인, 대표 인용 제목, 인용 도메인 페이지의 제목 패턴을 보여 줍니다. 이어서 공략 질문, 이번 주 인용 페이지 전체의 제목 패턴(추천·TOP / 순위·비교 / 후기·실사용 / 가이드·정리 / 질문형 / 최신·연도 / 가격·비용), 그리고 **다음 글 제안**(타깃 AI · 공략 질문 · 제목 패턴) 1줄을 제시합니다.
4. **6개 AI 매체 식성 카드** — ChatGPT(GPT-6 Luna) · 네이버 AI 브리핑 · Claude · Gemini · 구글 AI 개요 · 네이버 AI탭 각각에 대해 답변 중 출처 인용 비율, 가장 많이 인용한 출처 유형(분모 병기), 대표 도메인 3곳.
5. **이번 주 AI가 실제로 인용한 글 TOP 5** — 제목·도메인·유형·인용 답변 수, 지난주 대비 `신규` 배지.
6. **지난주 대비 변동** — 직전 주(`weeks[1]`, 예: 2026-12-13) `citations`와 비교해 새로 진입한 도메인, 상위 50개 밖으로 빠진 도메인, 인용 답변 수 변동, 새로 등장한 인용 페이지를 배지와 함께 표시합니다.
7. **★ 저장한 카테고리 · 내 채널 리포트(주간 재방문)** — 카테고리를 저장하면 매주 월요일 새 측정 주마다 '새 측정 주' 배지와 상단 루프라인으로 알려 주고, 저장 카테고리를 다시 열면 **재방문 변동 스트립**(지난 확인 대비 인용 AI·답변 수, 새로 진입/이탈 도메인)을 1회 보여 준 뒤 확인 기준을 이번 주로 갱신합니다. **★ 내 채널 리포트** 탭은 저장한 카테고리 전체를 지난 확인/지난주와 비교해 한 화면에 모읍니다.
8. **질문 목록** — 이 카테고리(하위 포함)에서 AI가 받은 질문 문장. `intent`가 null이 아닌 질문에만 의도 라벨을 붙입니다.
9. **측정 주·출처 표기** — 모든 결과에 `출처: GenRank.com`, 측정 주(`week_start`), 측정 완료 시각(`/runs`의 `completed_at`), 방법론 버전, "하위 카테고리 포함"을 표시합니다.

## 고지와 한계

- **인용 보장 아님** — 이 화면은 이번 주 AI 답변이 실제로 인용한 곳과 그 빈틈을 보여 줄 뿐, 글을 쓰면 인용·노출된다는 뜻이 아닙니다.
- **상위 50개 인용 도메인 목록 기준** — 목록에 없다고 해서 인용되지 않았다는 뜻은 아닙니다.
- **하위 카테고리 포함** — `citations`는 카테고리와 하위 카테고리 질문의 인용을 합산한 주간 수치입니다.
- **질문 단위 수치는 방향성** — 모델별 답변 수(주당 최대 4개)가 적은 주에는 수치가 흔들릴 수 있습니다.
- **제목 패턴은 단순 키워드 집계** — 상위 50개 인용 도메인에 표시된 인용 페이지 제목(`urls[].title`)을 정규식 키워드로 센 개수이며, 한 제목이 여러 패턴에 해당할 수 있습니다. AI별 제목 패턴은 그 AI가 인용한 도메인(도메인 단위 `by_model.responses > 0`)의 인용 페이지 제목을 기준으로 한 근사치이고, "대표 인용 제목"은 그 도메인에서 가장 많이 인용된 페이지 제목입니다.
- 유형별 비율의 분모는 그 AI가 답한 답변 수(`answers`)이며, 한 답변이 여러 유형을 인용하면 유형별 합계는 답변 수보다 클 수 있습니다.
- 데이터 이용 약관에 따라 지수 전체를 재배포하지 않고, 카테고리 단위 큐레이션·온디맨드 조회·캐시만 사용합니다.

## 구조

```
public/                      정적 프런트 (빌드 도구 없음, 바닐라 HTML/CSS/JS)
  index.html · styles.css · app.js
  data/bootstrap.js          첫 페인트 즉시 렌더용 부트 데이터(기본 카테고리 스냅샷+모델+측정 주) — build_bootstrap.py 생성
  data/categories.json       622개 카테고리 목록 (주 1회 스냅샷)
  data/models.json           6개 AI 모델 표시 정보
  data/meta.json             최근 측정 주 완료 정보 (/runs)
  data/snapshots/{key}.json  대표 카테고리 6개 스냅샷 (citations·지난주·questions)
docs/                        README용 실제 배포본 스크린샷 (375px 모바일)
  mobile-preview.png · mobile-design.png · mobile-report.png
worker/worker.js             Cloudflare Pages Function (/api/*) — GenRank API 프록시
scripts/snapshot.py          주간 스냅샷 (GitHub Actions, GENRANK_API_KEY secret)
scripts/build_bootstrap.py   public/data/*.json → public/data/bootstrap.js (snapshot.py가 자동 호출)
scripts/deploy_pages.py      Cloudflare Pages 직접 업로드 (정적 에셋 + _worker.bundle)
.github/workflows/snapshot.yml  매주 월요일 09:10 KST 스냅샷 갱신
```

### 첫 페인트 즉시 렌더 동작

1. `index.html`이 `data/bootstrap.js`를 동기 `<script>`로 먼저 읽어 `window.__AIREADS_BOOT__`(기본 카테고리 스냅샷 + 6개 모델 + 측정 주 + 대표 카테고리 최소 메타)를 만듭니다.
2. `app.js`는 `DOMContentLoaded` 전에 이 값만으로 `renderWeekline → 대표 칩 → 내 채널 칩 → 결과(히어로·다음 글 설계·6개 AI·TOP 5·지난주 변동·질문)`을 동기 렌더합니다. 네트워크 요청은 하나도 기다리지 않습니다.
3. 그다음 `categories.json`(검색용)과 `/api/meta`, `/api/category/{key}`를 비동기로 불러와 **수치가 달라진 경우에만** 다시 그리고(동일하면 DOM을 유지), API 실패 시에는 스냅샷 화면을 유지한 채 안내와 "다시 시도"를 붙입니다.

### API 프록시(Worker) 동작

GenRank API v2는 CORS 헤더가 없고 키를 브라우저에 넣을 수 없으므로, 같은 `*.pages.dev` 도메인의 `/api/*`로만 호출합니다.

| 경로 | 설명 |
|---|---|
| `GET /api/category/{key}` | 이번 주 `citations`(limit=50, urls=10) + 직전 주 `citations` + `questions`. 필요할 때만 GenRank API를 호출하고 KV에 8일 캐시(주간 키). |
| `GET /api/meta` | `/runs` 최신 완료 주 정보. KV 1시간 캐시. |
| `GET /api/health` | 키·KV 바인딩 설정 여부만 확인(값은 노출하지 않음). |

- **캐시**: Cache API(엣지 1시간, `X-Cache: EDGE_HIT`) → KV(6시간 신선, `KV_HIT` / 만료 후 `If-None-Match` 재검증 → `304`면 기존 데이터 재사용).
- **오류 처리**: 429 `RATE_LIMITED`(Retry-After ≤ 5초면 1회 대기 후 재시도), 429 `QUOTA_EXCEEDED`, 503 `UNAVAILABLE`(1회 재시도) 시 직전 캐시가 있으면 `stale` 표시와 함께 보여 주고, 없으면 오류 코드·메시지·`retry_after`를 돌려줍니다.
- **쿼터 보호**: 캐시 미스 기준 IP당 시간당 40회 상한, 키 검증용 카테고리 목록은 정적 스냅샷을 사용.
- **키 보안**: `GENRANK_API_KEY`는 Cloudflare Pages 프로젝트의 `secret_text` 환경변수에만 있으며 저장소·프런트엔드 번들·로그에 값이 없습니다.

### 쿼터

- 스냅샷: 카테고리 1 + 모델 1 + runs 1 + 대표 6×3 = 약 21콜/주.
- 온디맨드: 새 카테고리 1개 = citations 1 + 지난주 1 + questions 1 = 최대 3콜, 이후 캐시.
- 공모전 개발 트랙 한도(분당 30 · 하루 1,000 · 월 10,000) 안에서 동작합니다.

## 로컬 실행·배포

```bash
# 0) 첫 페인트 부트 파일 생성 (스냅샷 갱신 뒤 자동 호출됨)
python3 scripts/build_bootstrap.py

# 1) 스냅샷 (선택: 주간 데이터 갱신)
GENRANK_API_KEY=... python3 scripts/snapshot.py

# 2) 배포 (정적 에셋 + Pages Function)
export CLOUDFLARE_API_TOKEN=...
export CLOUDFLARE_ACCOUNT_ID=...
python3 scripts/deploy_pages.py
```

- Cloudflare Pages 프로젝트(`ai-reads`)의 환경변수: `GENRANK_API_KEY`(secret_text), KV 바인딩 `AI_READS_KV`.
- 로컬 정적 미리보기: `python3 -m http.server 8080 -d public` — 단, `/api/*`는 Pages Function이 처리하므로 배포본에서 확인합니다(API 실패 시 대표 6개 카테고리는 정적 스냅샷으로 대체 표시됨).
- GitHub Actions의 `GENRANK_API_KEY` secret을 설정하면 매주 월요일 스냅샷·`bootstrap.js`가 커밋됩니다.

## AI 도구 사용 범위 (투명성 고지)

- 코드 작성·오타 점검·리팩터링 초안에 AI 코딩 어시스턴트를 사용했습니다. 데이터는 GenRank.com API v2 실응답만 사용하며, 수치는 가공·합성하지 않았습니다(화면의 비율은 모두 API 원시 카운트의 단순 나눗셈으로 분모를 병기).
- 화면에는 데이터의 출처·측정 주·한계 고지만 표시합니다.

## 라이선스·출처

- 데이터: **Source: GenRank.com** — GenRank.com Data 이용 약관(https://www.genrank.com/terms) 준수.
- 코드: MIT
