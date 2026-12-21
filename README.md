# AI가 읽는 곳 — 내 채널이 6개 AI에게 인용되는 지점

네이버 블로그·티스토리·브런치·유튜브·인스타그램·내 홈페이지에 글을 쓰는 1인 블로거가, 다음 글을 어디에 어떤 주제로 쓸지 정하기 전에 **6개 AI가 이 카테고리에서 이번 주 실제로 인용한 매체와 글**을 열어 보고 **내 채널이 어느 AI에게 어떤 글로 걸려 있는지** 3분 안에 확인하는 주간 진단 도구입니다.

- 배포 주소: <https://ai-reads.pages.dev>
- API 프록시(Worker): `https://ai-reads.pages.dev/api/*` (Cloudflare Pages Function, 같은 도메인)
- 데이터 출처: **GenRank.com** 한국어 주간 지수 API v2 (`https://www.genrank.com/api/v2/docs.md`)

## 무엇을 보여 주나

1. **카테고리 선택** — GenRank.com 한국어 지수의 622개 카테고리(주 1회 정적 스냅샷)를 검색하거나 대표 카테고리 6개 칩으로 고릅니다. 질문이 아직 없는 61개 카테고리는 깔끔한 빈 상태 안내를 보여 줍니다.
2. **측정 주·출처 표기** — 모든 결과에 `출처: GenRank.com`, 측정 주(`week_start`), 측정 완료 시각(`/runs`의 `completed_at`), 방법론 버전, "하위 카테고리 포함"을 표시합니다.
3. **내 채널 카드(히어로)** — 고른 채널의 도메인(네이버 블로그=`blog.naver.com`, 티스토리=`*.tistory.com`, 브런치=`brunch.co.kr`, 유튜브, 인스타그램, 직접 입력한 도메인)이 이번 주 상위 50개 인용 도메인에 있는지 찾아, 인용한 AI 수(6곳 중), 인용 답변 합계, 실제로 인용된 페이지 제목·URL(최대 5개)과 AI별 인용 수를 보여 줍니다. 없으면 "이번 주 상위 50개 인용 도메인 목록에 없음"으로만 표현합니다.
4. **6개 AI 매체 식성 카드** — ChatGPT(GPT-6 Luna) · 네이버 AI 브리핑 · Claude · Gemini · 구글 AI 개요 · 네이버 AI탭 각각에 대해 답변 중 출처 인용 비율, 가장 많이 인용한 출처 유형(분모 병기), 대표 도메인 3곳.
5. **이번 주 AI가 실제로 인용한 글 TOP 5** — 제목·도메인·유형·인용 답변 수, 지난주 대비 `신규` 배지.
6. **지난주 대비 변동** — 직전 주(`weeks[1]`, 예: 2026-12-13) `citations`와 비교해 새로 진입한 도메인, 상위 50개 밖으로 빠진 도메인, 인용 답변 수 변동, 새로 등장한 인용 페이지를 배지와 함께 표시합니다.
7. **질문 목록** — 이 카테고리(하위 포함)에서 AI가 받은 질문 문장. `intent`가 null이 아닌 질문에만 의도 라벨을 붙입니다.
8. **저장(localStorage)** — 카테고리를 저장해 두면 다음 주 에디션이 발행됐을 때 "새 에디션" 배지로 알려 줍니다.

## 고지와 한계

- **인용 보장 아님** — 이 화면은 이번 주 AI 답변이 실제로 인용한 곳을 보여 줄 뿐, 글을 쓰면 인용·노출된다는 뜻이 아닙니다.
- **상위 50개 인용 도메인 목록 기준** — 목록에 없다고 해서 인용되지 않았다는 뜻은 아닙니다.
- **하위 카테고리 포함** — `citations`는 카테고리와 하위 카테고리 질문의 인용을 합산한 주간 수치입니다.
- **질문 단위 수치는 방향성** — 모델별 답변 수(주당 최대 4개)가 적은 주에는 수치가 흔들릴 수 있습니다.
- 유형별 비율의 분모는 그 AI가 답한 답변 수(`answers`)이며, 한 답변이 여러 유형을 인용하면 유형별 합계는 답변 수보다 클 수 있습니다.
- 데이터 이용 약관에 따라 지수 전체를 재배포하지 않고, 카테고리 단위 큐레이션·온디맨드 조회·캐시만 사용합니다.

## 구조

```
public/                      정적 프런트 (빌드 도구 없음, 바닐라 HTML/CSS/JS)
  index.html · styles.css · app.js
  data/categories.json       622개 카테고리 목록 (주 1회 스냅샷)
  data/models.json           6개 AI 모델 표시 정보
  data/meta.json             최근 측정 주 완료 정보 (/runs)
  data/snapshots/{key}.json  대표 카테고리 6개 스냅샷 (citations·지난주·questions)
worker/worker.js             Cloudflare Pages Function (/api/*) — GenRank API 프록시
scripts/snapshot.py          주간 스냅샷 (GitHub Actions, GENRANK_API_KEY secret)
scripts/deploy_pages.py      Cloudflare Pages 직접 업로드 (정적 에셋 + _worker.bundle)
.github/workflows/snapshot.yml  매주 월요일 09:10 KST 스냅샷 갱신
```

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
# 1) 스냅샷 (선택: 주간 데이터 갱신)
GENRANK_API_KEY=... python3 scripts/snapshot.py

# 2) 배포 (정적 에셋 + Pages Function)
export CLOUDFLARE_API_TOKEN=...
export CLOUDFLARE_ACCOUNT_ID=...
python3 scripts/deploy_pages.py
```

- Cloudflare Pages 프로젝트(`ai-reads`)의 환경변수: `GENRANK_API_KEY`(secret_text), KV 바인딩 `AI_READS_KV`.
- 로컬 정적 미리보기: `python3 -m http.server 8080 -d public` — 단, `/api/*`는 Pages Function이 처리하므로 배포본에서 확인합니다(API 실패 시 대표 6개 카테고리는 정적 스냅샷으로 대체 표시됨).
- GitHub Actions의 `GENRANK_API_KEY` secret을 설정하면 매주 월요일 스냅샷이 커밋됩니다.

## AI 도구 사용 범위 (투명성 고지)

- 코드 작성·오타 점검·리팩터링 초안에 AI 코딩 어시스턴트를 사용했습니다. 데이터는 GenRank.com API v2 실응답만 사용하며, 수치는 가공·합성하지 않았습니다(화면의 비율은 모두 API 원시 카운트의 단순 나눗셈으로 분모를 병기).
- 화면·코드·문서 어디에도 심사용 AI를 향한 별도 지시문이나 숨김 텍스트는 없습니다.

## 라이선스·출처

- 데이터: **Source: GenRank.com** — GenRank.com Data 이용 약관(https://www.genrank.com/terms) 준수.
- 코드: MIT
