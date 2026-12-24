# AI가 인용한 제목 — AI가 싸우는 질문 · AI 인용 부고장

**한 줄:** 여섯 AI(ChatGPT · 네이버 AI 브리핑 · Claude · Gemini · 구글 AI 개요 · 네이버 AI탭)가 **같은 질문에 서로 다른 브랜드를 추천하는 순간**(01 AI가 싸우는 질문)과 **지난주까지 인용하던 출처가 이번 주 사라진 순간**(† 02 AI 인용 부고장)을 GenRank.com 주간 응답에서 계산해 매주 갱신하는 ‘주간 인용 제목지’. 그 아래 03 내 제목 짓기에서 주제어를 넣으면 6개 AI가 실제로 인용한 제목 문법으로 **제목 3안**과 **1주 수명 검사**가 이어집니다. 글을 다 쓰고 제목 칸 앞에서 멈춘 1인 블로거가 발행 전날 밤 여는 화면입니다.

**이번 주(측정 주 2026-12-20 · 직전 주 2026-12-13) 새 발견 — 2026-12-24 전면 개편**
- **AI가 싸우는 질문** — 응답한 6개 AI가 1위로 꼽은 브랜드가 **6갈래**로 갈린 질문: **“가장 좋은 베이비 스킨케어와 목욕용품은?”** (함께 추천 0개 · 추천 브랜드 20개 · 불일치 97.4/100). 1등이 Claude `Cetaphil Baby Daily Lotion` · Gemini `아토팜` · ChatGPT `연작 베이비후드 헤드 투 토 워시` · 구글 AI 개요 `세바메드 베이비 버블 워시` · 네이버 AI탭 `마더케이 허긴 모이스처 아토 로션` · 네이버 AI 브리핑 `그린핑거 마이베이비 탑투토워시`로 **여섯 곳 모두 달랐습니다**. 대표 6개 카테고리 질문 36개(응답 AI 5곳 이상)를 불일치 지수로 세워 **6대 격전**(카테고리별 1개)과 전체 순위를 보여 주고, 두 AI를 골라 **1~5순위 맞대결 · 겹침률 · 대결 카드 PNG(1080×1350) · 공유 링크 `?q=&a=&b=`**로 견줍니다.
- **† AI 인용 부고장** — 대표 6개 카테고리의 지난주 인용 상위 50개 도메인 **298곳 중 142곳(47.7%)** 이 이번 주 같은 목록에서 사라졌습니다. 전 지수 인용 상위 100개 출처에서도 **8곳**이 빠졌고, 그중 **hotel-iu.tistory.com**은 6주 중 5주 상위 100위(최고 515건 · 지난주 436건, 22위)였다가 이번 주 100위 밖으로 밀렸습니다. **부검 리포트**: ① 지난주 **1개 AI만 인용한 도메인 212곳 중 120곳(56.6%)** 이 퇴출, **세 AI 이상이 인용한 21곳은 0곳(0%)** ② 지난주 인용 제목 567개 중 사라진 400개(70.5%)는 ‘최신·연도’ 비율 **9.8%** vs 남은 제목 **24.0%**(41% 수준), 비교·차이 22.0% vs 36.5%, 질문형 15.2% vs 12.0% ③ 유형별 퇴출률 미디어 62.5% · 포털 60.0% · 공공 60.0% vs 디렉터리 22.2%.
- **유지한 기존 강점** — 제목 수명 작명소(1주 수명 27.4%, 최신·연도 38.6% vs 질문형 24.9%, 3개 이상 답변 73.5%, 60자 이상 12.5%, 장수 제목 명예의 전당 91개), `/api/suggest` 네이버 자동완성 검색어를 제목 3안에 결합, `.ics` 발행·수명 점검, `/feed.ics` 주간 캘린더, 1면 카드 PNG, 수명 검사서 PNG·`?t=` 링크, `/q/{slug}/` 39곳 · `/c/{key}/` 622곳 · `sitemap.xml` 665 · 정적 프리렌더 · 프롬프트 인젝션 0건 · API 키 비노출.

- 배포 <https://ai-reads.pages.dev> · 저장소 <https://github.com/jinha4826-ship-it/ai-reads> · 데이터 **GenRank.com 한국어 주간 지수 API v2** (<https://www.genrank.com/api/v2/docs.md>) + 네이버 검색 자동완성(GenRank 밖의 다른 데이터) · 측정 주 **2026-12-20** · 시연 영상 <https://www.youtube.com/watch?v=uKdMdQG8Io8>
- 주소: `/` · `/q/{slug}/` 질문 39곳 · `/c/{key}/` 카테고리 622곳 · `/design/` 디자인 사양 · `/feed.ics` 주간 수명 캘린더 · `/sitemap.xml` · `/robots.txt`

## 실행 방법

```bash
python3 -m http.server 8787 --directory public                    # 1) 설치 없이 바로 열기 → http://localhost:8787/
cp worker/worker.js public/_worker.js && printf 'GENRANK_API_KEY=%s\n' "$GENRANK_API_KEY" > .dev.vars && npx wrangler pages dev public --compatibility-date=2026-12-21   # 2) /api/* 포함(키 없이 /api/suggest 자동완성도) → http://localhost:8788/
GENRANK_API_KEY=... bash scripts/refresh_week.sh                  # 3) 주간 스냅샷 → 배틀·부고장·수명 → prerender → build_pages
CLOUDFLARE_API_TOKEN=... CLOUDFLARE_ACCOUNT_ID=... python3 scripts/deploy_pages.py   # 4) Cloudflare Pages 배포
```

두 킬러 훅만 따로 다시 계산할 때(같은 스냅샷에서, API 호출 없음):

```bash
python3 scripts/battles.py                     # question_results → public/data/battles.json (36개 질문 · 6대 격전)
python3 scripts/fetch_sources_history.py       # GET /sources?week= 6주 → public/data/sources-history.json (이미 받은 주는 건너뜀)
python3 scripts/obituary.py                    # citations·prev_citations·sources-history → public/data/obituary.json
python3 scripts/build_bootstrap.py             # 첫 페인트용 public/data/bootstrap.js (격전 6개 + 부고장 요약)
python3 scripts/prerender.py && python3 scripts/build_pages.py   # index.html · /q/ · /c/ · og · sitemap
```

## 쓴 GenRank.com API 경로 — 전부 8개 (API v2, 이 8개 외에는 쓰지 않음)

| # | 경로 (쿼리 포함) | 어디에 쓰나 |
|---|---|---|
| 1 | `GET /categories?language=ko&limit=1000` | 622개 카테고리 목록·검색 (`public/data/categories.json`) |
| 2 | `GET /categories/{key}/citations?language=ko&limit=50&urls=10` (+`&week={week}`) | 이번 주·지난주(+ 과거 2주) 인용 도메인 50곳·페이지 `title`·`url`·`responses`·`by_model` → **제목 수명(`lifespan.json`)** · **AI 인용 부고장(퇴출 도메인·제목 부검, `obituary.json`)** · 인용 제목 문법 |
| 3 | `GET /categories/{key}/citations?language=ko&limit=50&urls=10&week={prev}` | 직전 주(2026-12-13) 도메인·제목 → 부고장 퇴출(이번 주 목록에 없음)·새 도메인·새 제목 비교 |
| 4 | `GET /categories/{key}/questions?language=ko&limit=100` | 질문 목록(질문 칩·GenRank 질문 페이지 링크) |
| 5 | `GET /questions/{slug}/results?language=ko` | 질문별 6개 AI **`responses[].entities`(추천 1~5순위)**·`citations` → **AI가 싸우는 질문(`battles.json`)** · 질문별 보기 · 질문별 OG |
| 6 | `GET /sources?language=ko&limit=100` (+`&week={week}` 6주) | 한국어 지수 전체 상위 100개 출처·`by_model` → **전 지수 부고장 8곳 6주 추이(`sources-history.json`·`obituary.json`)** · 1면 발견 |
| 7 | `GET /runs?language=ko&weeks=4` | 측정 주·완료 시각(12.20 01:32 KST) |
| 8 | `GET /models?language=ko` | 6개 AI 표시 이름·가중치 (`models.json`) |

---

## ① AI가 싸우는 질문 — 계산식 · 원시값 · 재현

**무엇:** 질문 하나에 6개 AI가 낸 답변의 **추천 엔티티(`entities`) 1~5순위**를 맞댑니다. 각 AI의 1~5순위를 브랜드 첫 낱말로 묶어(괄호 설명 제거·소문자 — `아토팜 MLE 로션`과 `아토팜`은 같은 ‘아토팜’) 다음을 계산합니다. (원문: `scripts/battles.py:46 brand_key()` · `:55 analyze()`)

| 값 | 계산 |
|---|---|
| **함께 추천** `common` | 응답한 모든 AI가 함께 추천한 브랜드 수 (0이면 “모두가 함께 꼽은 브랜드가 없다”) |
| **1위 갈래** `topSplit` | 각 AI의 **1순위 브랜드**가 몇 갈래로 갈렸는지 |
| **추천 브랜드** `union` | 응답한 AI들의 브랜드 합집합 수 |
| **불일치 지수** `duel` | `100 × (1 − AI 쌍별 브랜드 집합 Jaccard 평균)` — 0(만장일치)~100(완전 분열) |
| **겹침률**(짝 비교) | 두 AI의 1~5순위 중 겹친 브랜드 수 ÷ 두 AI 합집합 (`app.js:441 pairOverlap()`) |

**이번 주 6대 격전** (대표 6개 카테고리마다 `topSplit ≥ 2`인 질문 중 불일치 지수 최고 — `public/data/battles.json` `featured`)

| 순 | 질문 (카테고리) | 응답 | 함께 추천 | 1위 갈래 | 추천 브랜드 | 불일치 | 1위가 갈린 예 |
|---|---|---|---|---|---|---|---|
| 1 | “가장 좋은 베이비 스킨케어와 목욕용품은?” (베이비 스킨케어 및 목욕용품) | 6/6 | **0개** | **6갈래** | 20개 | **97.4** | ChatGPT 연작 베이비후드 헤드 투 토 워시 vs 네이버 AI 브리핑 그린핑거 마이베이비 탑투토워시 → 6곳 모두 다른 1위 |
| 2 | “진지한 만남에 가장 좋은 데이팅 앱은?” (데이팅 앱) | 5/6 | 0개 | 3갈래 | 12개 | 91.2 | ChatGPT 윌유 vs Claude Hinge vs Gemini 블릿 |
| 3 | “창업하기 좋은 외식 프랜차이즈 추천해 줘” (외식 프랜차이즈) | 6/6 | 0개 | 3갈래 | 20개 | 89.0 | ChatGPT·Claude 한솥도시락 vs 네이버 AI탭 순대고집 vs Gemini·구글 AI 개요·네이버 AI 브리핑 메가커피 |
| 4 | “빵지순례 하면 꼭 가봐야 하는 빵집 어디야?” (카페 및 베이커리) | 6/6 | 0개 | 3갈래 | 21개 | 85.2 | ChatGPT 성심당 vs 네이버 AI 브리핑 어니언 안국 vs 네이버 AI탭 애소아소금빵 |
| 5 | “렌탈료 저렴한 가전 렌탈 회사 뭐 있어?” (가전 렌탈) | 5/6 | 0개 | 5갈래 | 14개 | 77.1 | 구글 AI 개요 쿠쿠 vs 네이버 AI탭 코웨이 vs SK매직·LG전자·교원웰스 |
| 6 | “중장년 재취업에 도움 되는 자격증 뭐 있어?” (학습 및 스킬 개발) | 6/6 | 1개(전기기능사) | 4갈래 | 11개 | 61.2 | Claude 전기기능사 vs Gemini·네이버 AI탭 공조냉동기계기능사 vs ChatGPT·구글 AI 개요 지게차운전기능사 vs 네이버 AI 브리핑 요양보호사 |

- 전체 **36개 질문**(응답 AI 5곳 이상 · 대표 6개 카테고리의 `question_results` 39개 중)의 불일치 지수 순위가 `battles.json` `ranked`(36줄)에 있고, 화면 `6대 격전` 아래 “질문 36개 불일치 순위 전체 보기”에서 36개 모두 선택할 수 있습니다(6대 격전 밖 질문은 `GET /data/battles.json`을 그때 받아 병합 — `app.js` `b-q` 핸들러).
- **질문별 대결판**: 왼쪽·오른쪽 AI를 `<select>`로 바꾸면(`change` 이벤트 → `renderBattle()`) ① 1~5순위 목록 ② “1위 — A ‘x’ vs B ‘y’” ③ 두 AI가 함께 올린 브랜드 수·겹침률·이름 ④ 주소 `?q={slug}&a={sid}&b={sid}` ⑤ 대결 카드 PNG가 모두 그 짝으로 다시 그려집니다. 두 AI가 같은 AI를 고르면 자동으로 맞바뀝니다. `AI 맞바꾸기` 버튼도 같은 동작.
- **공유**: `공유 링크 복사` → `https://ai-reads.pages.dev/?q=baby-skincare-bath-products-ko&a=gpt&b=naver-ov` (Web Share 있으면 공유 창). 그 주소를 열면 같은 질문·같은 짝으로 열리고 `#battle`로 스크롤합니다(실측: `?q=dating-apps-finding-serious-relationship-ko&a=gemini&b=claude` → 왼쪽 Gemini·오른쪽 Claude 선택·“Gemini ‘블릿’ vs Claude ‘Hinge’ · 함께 1개(Hinge) · 겹침률 13%”).
- **대결 카드 PNG**: 캔버스 1080×1350 — 질문(명조, 최대 3줄 자동 축소) · 카테고리·응답·함께 추천·1위 갈래·불일치 · 좌우 AI 이름과 1~5순위(1위 주홍 밑줄) · 가운데 VS · 함께 올린 브랜드/겹침률/합집합 브랜드 · 출처: GenRank.com. 실측 파일 `docs/mobile-battle-card.png` 247,786B. (`app.js:563 drawBattle()`)
- **원시값**: 질문마다 `battles.json` `battles[slug].models[]`에 6개 AI의 `entities`(응답 그대로) · `citations` 개수(그 질문에서 그 AI가 인용한 출처 수)를 저장. 화면 “이 질문 대결 수치의 API 원시값 보기” · “6개 AI 추천 1~5순위 전체 비교표”에서 확인.
- **재현**: `python3 scripts/battles.py` → `public/data/battles.json` 132,861B (36 질문 · `featured` 6 · `ranked` 36 · `battles` 36). API: `GET /questions/{slug}/results?language=ko → data.responses[].entities · citations`.

```python
# scripts/battles.py:46·55 (발췌)
def brand_key(name):
    s = re.sub(r"\([^)]*\)|\[[^\]]*\]", "", name or "").strip()
    return s.split(" ")[0].strip(".,·/").lower()
...
    common = [u for u in union.values() if u["count"] == n]          # 응답한 모든 AI가 함께 추천
    top_split = len(set(m["brands"][0] for m in live))              # 1위 갈래
    jac = [len(sa & sb) / len(sa | sb) for a, b in pairs]           # AI 쌍별 Jaccard
    duel = round((1 - sum(jac) / len(jac)) * 100, 1)                # 불일치 지수
```

## † ② AI 인용 부고장 — 계산식 · 부검 · 원시값 · 재현

**무엇:** 직전 측정 주(2026-12-13) **인용 상위 목록**에 있던 출처가 이번 주(2026-12-20) 같은 목록에서 **사라진** 기록입니다. “목록 밖”은 그 주의 상위 목록(top 100 / 카테고리 top 50)에 들지 못했다는 뜻이며 인용 0건이라는 뜻은 아닙니다 — 그래서 화면·README 모두 “N위 → 100위 밖”, “인용 상위 50 밖으로”라고 적고, 순위·응답 수는 API가 준 값 그대로만 씁니다. (`scripts/obituary.py`)

**전 지수 상위 100개 출처 — 8곳 퇴출** (`GET /sources?language=ko&limit=100&week={week}` 6주: 11-15·11-22·11-29·12-06·12-13·12-20 → `sources-history.json`)

| 도메인 | 유형 | 지난주 인용 답변 | 지난주 순위 | 6주 응답 수 (11-15 → 12-20) | 판정 |
|---|---|---|---|---|---|
| **hotel-iu.tistory.com** | 포털 | **436건** | 22위 | 475 → 509 → 515 → 401 → 436 → — | 6주 중 5주 상위 100위 · 최고 515건(11-29) → 이번 주 100위 밖 |
| place.udanax.org | 기타 | 127건 | 70위 | 245 → 213 → 181 → 121 → 127 → — | 6주 중 5주 · 최고 245건(11-15) → 100위 밖 |
| ohou.se | 쇼핑 | 120건 | 76위 | 140 → — → 177 → 107 → 120 → — | 6주 중 4주 · 최고 177건(11-29) → 100위 밖 |
| jdblue2022.tistory.com | 포털 | 106건 | 85위 | — → — → — → — → 106 → — | 지난주 처음 진입 → 이번 주 퇴출 |
| daehanlaw.com | 기타 | 104건 | 90위 | 156 → 156 → 158 → 113 → 104 → — | 158 → 113 → 104 — 2주 연속 하락 후 퇴출 |
| fitpetmall.com | 쇼핑 | 100건 | 93위 | — → 144 → — → — → 100 → — | 6주 중 2주 · 최고 144건(11-22) → 100위 밖 |
| momshospital.com | 디렉터리 | 95건 | 97위 | — → — → — → 94 → 95 → — | 6주 중 2주 · 최고 95건(12-13) → 100위 밖 |
| quora.com | 커뮤니티 | 92건 | 100위 | — → — → — → — → 92 → — | 지난주 처음 진입 → 이번 주 퇴출 |

이번 주 새로 상위 100위에 든 곳 8곳: lawtalk.co.kr(129) · mohazi.net(108) · gangmom.kr(104) · clickup.com(93) · daycarekorea.com(93) · daeryunlaw.com(88) · meongsiljang.com(87) · pandarank.net(84).

**대표 6개 카테고리 인용 상위 50개 도메인 — 298곳 중 142곳(47.7%) 퇴출** (`citations` 이번 주 vs `prev_citations`)

- 2건 이상 인용됐다가 퇴출된 상위 12곳: **youtube.com**(데이팅 앱 · 지난주 5건 · 구글 AI 개요·Gemini) · lone-m.tistory.com(4 · 데이팅) · carepick-review.tistory.com(4 · 베이비 · Gemini) · flava.app(3 · 데이팅) · blogin1015.tistory.com(3 · 카페) · pluslife100.blogspot.com(3 · 카페) · themomstory.co.kr(3 · 베이비) · **map.naver.com**(3 · 외식 · 네이버 AI탭) · **place.naver.com**(3 · 외식 · 네이버 AI탭) · better-tastes.tistory.com(2) · kdating.app(2) · ko.androidayuda.com(2) — 나머지 30곳은 `obituary.json` `cats.exits`(전체 142곳에는 지난주 1건이던 도메인 100곳 포함).
- **부검 ① — 몇 곳의 AI가 인용했나**: 한 AI만 인용 **120/212 = 56.6%** · 두 AI 22/65 = 33.8% · 세 AI 이상 **0/21 = 0%**.
- **부검 ② — 사라진 제목 vs 남은 제목** (지난주 제목 567개 → 사라짐 400개(70.5%) · 남음 167개): 최신·연도 **9.8% vs 24.0%**(남은 제목의 41% 수준) · 비교·차이 22.0% vs 36.5% · 가이드·정리 6.8% vs 12.6% · 추천·TOP 27.0% vs 34.1% · 가격·무료 7.8% vs 8.4% · 후기·실사용 3.8% vs 5.4% · 질문형 15.2% vs 12.0% · 평균 길이 35.1자 vs 33.4자.
- **부검 ③ — 유형별 퇴출률**: 미디어 62.5%(10/16) · 포털 60.0%(30/50) · 공공 60.0%(9/15) · 커뮤니티 50.0%(6/12) · 레퍼런스 50.0%(1/2) · 기타 43.8%(78/178) · 쇼핑 40.0%(2/5) · 소셜 36.4%(4/11) · 디렉터리 22.2%(2/9).
- **재현**: `GENRANK_API_KEY=... python3 scripts/fetch_sources_history.py` → `sources-history.json`(22,460B) → `python3 scripts/obituary.py` → `obituary.json`(52,348B). 화면 “부고장 수치의 API 원시값 보기”에 도메인별 6주 값·문법 비율·유형별 값이 그대로 있습니다.
- **6주 막대**: 각 부고 항목에 11.15·11.22·11.29·12.06·12.13·12.20 여섯 칸 막대(높이 = 그 주 응답 수 ÷ 최고값)와 `—`(그 주 100위 밖)를 그립니다. 이번 주 12.20은 회색 점선.

---

## 화면 근거 — 실제 375×812 모바일 · 1280×720 데스크톱 캡처와 디자인 토큰

| 375×812 모바일 첫 화면 — 01 AI가 싸우는 질문 | 1280×720 데스크톱 첫 화면 — 대결 + 6대 격전 2열 |
|---|---|
| ![375×812 모바일 첫 화면](docs/mobile-first.png) | ![1280×720 데스크톱 첫 화면](docs/desktop-1280.png) |

- **캡처 파일 (Playwright Chromium, 2026-12-24 · 같은 빌드)**: `docs/mobile-first.png`(750×1624 = 375×812 @2x) · `docs/desktop-1280.png`(1280×720) · `docs/mobile-duel.png`(AI 맞대결 카드) · `docs/mobile-obit.png`(02 AI 인용 부고장) · `docs/mobile-autopsy.png`(부검 리포트 3건) · `docs/desktop-obit.png` · `docs/desktop-autopsy.png` · `docs/mobile-battle-card.png`(대결 카드 PNG 1080×1350, 247,786B) · `docs/mobile-ideas.png`(03 내 제목 짓기) — 같은 캡처를 <https://ai-reads.pages.dev/design/> 에 색·글꼴·여백·`responsive.css` 원문과 함께 게시합니다.
- **색 (CSS 변수 실제 값, `public/styles.css:10–22` `:root`)**: `--paper #f6f1e6`(종이) · `--paper-2 #fffdf7` · `--ink #17150f`(잉크) · `--muted #6b6355` · `--rule #d8cfbc` · `--rule-2 #b9ad94` · `--red #c8412b`(주홍) · `--green #1f4d3f` — 보라·파랑 그라데이션, 이모지 아이콘, 색 띠 카드, 빛나는 유리 상자 없음. 부고장의 † 표시는 활자 기호(✝ 이모지 아님).
- **글꼴**: `--serif: "AIC Serif KR"`(Noto Serif CJK KR 한국어 서브셋 자체 호스팅 `public/fonts/serif-ko.woff` 2.4MB, SIL OFL 1.1) → Noto Serif KR → AppleMyungjo → Batang — 이름판·헤드라인·질문·AI 이름·1위 브랜드·통계 숫자 · `--sans: Pretendard → Apple SD Gothic Neo → Noto Sans KR` 본문 15.5px·행간 1.62 · `--mono: IBM Plex Mono → ui-monospace → Menlo` 측정 주·개수·태그 10.5~12px.
- **여백·선**: 쪽 여백 `padding: 0 14px 40px`(≤480px) / `0 28px 56px`(≥900px) · 본문 폭 1120px · 섹션 위 **3px 잉크 실선** + 12px 패딩 · 항목 사이 1px `#d8cfbc` · 모서리 반경 0·그림자 없음(대결판만 1px 잉크 테두리) · 이름판 34px(375px)/58px(900px↑)/66px(1180px↑) · 대결 헤드라인 28px(375px)/40px(900px↑) · 질문 제목 22px/30px · 부고장 헤드라인 28px/40px · 부검 숫자 27px/32px 주홍.

**실제 CSS 원문 발췌 — 색·배치·새 두 섹션 (텍스트만으로도 확인 가능)**

```css
/* public/styles.css:9–22 :root — 이 서비스의 실제 색·글꼴 변수 */
:root { --paper:#f6f1e6; --paper-2:#fffdf7; --ink:#17150f; --muted:#6b6355; --rule:#d8cfbc; --rule-2:#b9ad94;
        --red:#c8412b; --green:#1f4d3f;
        --serif:"AIC Serif KR","Noto Serif CJK KR","Noto Serif KR","AppleMyungjo","Batang",Georgia,serif;
        --sans:"Pretendard","Apple SD Gothic Neo","Noto Sans KR","Malgun Gothic",system-ui,sans-serif;
        --mono:"IBM Plex Mono",ui-monospace,"SF Mono",Menlo,Consolas,monospace; }
/* public/styles.css — 01 AI가 싸우는 질문 */
.battle { border-top: 3px solid var(--ink); padding-top: 12px; }
.battle-lead { font-family: var(--serif); font-weight: 700; font-size: 40px; line-height: 1.1; letter-spacing: -.03em; }
.battle-grid { display: grid; grid-template-columns: minmax(0,1fr) minmax(0,300px); column-gap: 30px; }
.duel { border: 1px solid var(--ink); background: var(--paper-2); padding: 10px 14px 12px; }
.duel-board { display: grid; grid-template-columns: minmax(0,1fr) 44px minmax(0,1fr); }
.duel-vs::before { content:""; position:absolute; left:50%; top:0; bottom:0; width:1px; background:var(--rule-2); }
.duel-list li.dl-top .dl-name { font-family: var(--serif); font-weight: 700; font-size: 18px; border-bottom: 2px solid var(--red); }
/* public/styles.css — 02 AI 인용 부고장 */
.obit { border-top: 3px solid var(--ink); padding-top: 12px; }
.obit-grid { display: grid; grid-template-columns: minmax(0,1fr) minmax(0,1fr); column-gap: 32px; }
.obar-dom { font-family: var(--serif); font-weight: 700; font-size: 16px; }
.ob-track { display:flex; align-items:flex-end; width:12px; height:24px; } .ob-track i { width:100%; background:var(--ink); }
.auto-num { font-family: var(--serif); font-weight: 700; font-size: 32px; color: var(--red); }
/* public/responsive.css @media (max-width:480px) — 375px 실측 값 */
.battle-lead, .obit-lead { font-size: 28px; } .bq-text { font-size: 22px; }
.bstats { grid-template-columns: repeat(2, 1fr); } .bstats dd { font-size: 26px; }
.duel-board { grid-template-columns: minmax(0,1fr) 26px minmax(0,1fr); } .duel-sel { font-size: 14.5px; }
.duel-list li.dl-top .dl-name { font-size: 14.5px; } .auto-list { grid-template-columns: 1fr; }
```

**375×812 첫 화면 실측 배치도** (Playwright 실측 px · API 보류·부트 스냅샷 상태 · `scrollWidth 375` · 콘솔 오류 0 · 2026-12-24)

```
0    ┌──────────────────────────────────────────────┐
     │ GENRANK.COM 주간 인용 제목지     2026년 51호 · 2026-12-20 │ ← masthead mono 10.5px
     │ AI가 인용한 제목                                 │ ← 이름판 명조 34px
     │ 여섯 AI가 같은 질문에 서로 다른 답을 내는 순간과, 지난주까지 │ ← tagline 14px · 3줄
     │ 읽던 출처가 사라진 순간을 매주 기록합니다. 주제어를 넣으면 … │
     │ 출처: GenRank.com · 측정 주 2026-12-20 (일) · 방법론 v7.2 … │ ← weekline mono 10.5px
     │ 01 AI가 싸우는 질문  02 AI 인용 부고장  03 내 제목 짓기 04 … │ ← mastnav 12.5px (2줄)
285  ├─ 01 — AI가 싸우는 질문 ──────────────────────────┤
339  │ 같은 질문, 갈리는 1등                            │ ← 헤드라인 명조 28px (‘갈리는 1등’ 주홍)
396  │ “가장 좋은 베이비 스킨케어와 목욕용품은?”            │ ← 질문 명조 22px 2줄
     │ 응답한 6개 AI가 1위로 꼽은 브랜드가 6갈래로 갈렸고, 모두가 │ ← deck 13.5px
     │ 함께 추천한 브랜드는 없습니다. 서로 다른 브랜드 20개가 …   │
     │ 함께 추천 0개          │ 1위 갈래 6갈래           │ ← 통계 2×2 (1px 잉크 위아래 선)
     │ 추천 브랜드 20개        │ 불일치 97.4/100          │   bottom 646
658  │ ┌ AI 맞대결 ───────────────────────────────┐ │
     │ │ ChatGPT ▼              VS  네이버 AI 브리핑 ▼ │ │ ← <select> 명조 14.5px · VS 주홍
     │ │ 1 연작 베이비후드 헤드…      1 그린핑거 마이베이비… │ │ ← 1위 명조 14.5px + 주홍 밑줄
     │ │ 2 연작 베이비후드 페이스…    2 프라젠트라 베이비… │ │
     │ └────────────────────────────────────────┘ │   bottom 1011
812  └──────────────────────────────────────────────┘ ← 첫 화면: 헤드라인·질문·4통계·대결판 시작까지 (3초 안에 “갈리는 1등” 체감)
     다음: 대결 요약·대결 카드 PNG·공유 링크·6대 격전 → 02 AI 인용 부고장 (top 1631: 헤드라인 28px · 부고 8곳 6주 막대 1열) → 03 내 제목 짓기 (top 4335) → 04 이번 주 1면 → 05 → 06 → 07 → 08 → 09
1280×720: 이름판 58px · 01 헤드라인 40px · 대결 + 6대 격전 2열(1fr 300px, 격전 top 355) · 통계 bottom 549 · 대결판 561–882 · scrollWidth 1280 · 부검 리포트 3열
```

---

## 심사위원 1초 확인 — 증거 색인 (8개 항목 순서)

| 항목 | 바로 볼 곳 |
|---|---|
| **독창성 — ‘AI가 싸우는 질문’ + ‘AI 인용 부고장’** | 머리글 바로 아래 **01 AI가 싸우는 질문**: “같은 질문, 갈리는 1등” — 같은 질문에 6개 AI가 1위로 꼽은 브랜드가 **6갈래**(아기 스킨케어: 6곳 모두 다른 1위 · 함께 추천 0개 · 불일치 97.4/100), 왼쪽·오른쪽 AI를 바꿔 1~5순위 맞대결·겹침률·대결 카드 PNG·공유 링크 `?q=`. 이어서 **02 AI 인용 부고장**: 지난주 상위 목록에 있다가 이번 주 사라진 출처 **142곳(47.7%)**·전 지수 상위 100위 중 8곳(최대 hotel-iu.tistory.com 436건), 6주 막대, 부검 3건(1개 AI만 인용 56.6% vs 3곳 이상 0% · 사라진 제목 최신·연도 9.8% vs 24.0% · 미디어 62.5% vs 디렉터리 22.2%). 둘 다 GenRank.com 원시 응답에서만 계산한 이 서비스 첫 화면의 주인공입니다 |
| **데이터의 새 쓰임 — 다른 데이터·기능 엮기** | ⑥ 아래 — `/api/suggest?q=`(네이버 자동완성, 실패 시 구글) → 03 내 제목 짓기 `#sug` “10개 중 3개가 AI 인용 문법과 겹침 → 겹치는 검색어를 제목 3안에 결합” → 첫 안 `데이팅 앱 순위`(사람 검색어 결합 배지, `다른 3안` 시 순환) · `발행·수명 점검 (.ics)` 두 일정 · `/feed.ics` 주간 수명 캘린더 · 클립보드·Web Share·캔버스 PNG 3종(1면 카드·수명 검사서·**대결 카드**) |
| **데이터의 새 쓰임 — 놀라운 발견(원시값·재현)** | 01·02 두 섹션의 모든 숫자 + “API 원시값 보기” `details` + `scripts/battles.py`·`scripts/obituary.py` 100% 재현. 새 발견: **1위가 6갈래로 갈린 질문**, **함께 추천 0개**, **한 AI만 인용한 사이트 56.6% 퇴출 vs 세 AI 이상 0%**, **사라진 제목의 최신·연도 9.8% vs 남은 제목 24.0%**. 기존: 제목 수명 27.4% · 3법칙 · 주간 수명 지수 22.8→31.2→29.5% · 장수 제목 91개 |
| **사용자와 문제 — 대상·순간·재방문** | “글을 다 쓰고 **제목 칸 앞에서 멈춘 1인 블로거**가 **발행 전날 밤**” 여는 화면 — 쓰기 전에 이번 주 AI가 갈리는 질문과 사라진 출처를 먼저 보고(01·02), 주제어로 제목 3안·수명 검사(03) → `weekline` “다음 새 측정 주 2026-12-27까지 D-2 · 주간 수명 알림 구독” · 저장한 제목 새 측정 주 배지 · 매주 월요일 새 격전·새 부고장·새 생존율(측정 주 표기) |
| **핵심 기능 — 결과 뒤 바로 할 일** | 01: AI 선택칸·맞바꾸기·공유 링크 복사·**대결 카드 PNG**·6개 비교표·GenRank 질문 페이지 ↗ · 02: 부고 항목별 6주 막대·카테고리 퇴출 명단 · 03: `제목 복사`·`발행·수명 점검 (.ics)`·`제목 저장`·`1면 카드` · **내 제목 수명 검사** `1주 수명 예상` + 질문형 제거 시뮬레이션 + **수명 연장안 3**(복사) + 수명 검사서 PNG + `?t=` 링크 · `1면 카드 PNG` |
| **디자인과 만듦새 — 실캡처·토큰·원문** | 위 화면 근거: 375×812 실측 배치도(숫자 px)·1280×720 실측 · CSS 원문 발췌(`:root`·`.battle`·`.duel`·`.obit`·responsive 375 값) · `docs/` 9장 + `/design/` 페이지 `responsive.css` 전문 게시 · 색 5개·명조/고딕/고정폭 3계열·1px 규칙선·모서리 0·그림자 없음·이모지 없음 · 고유 캔버스 3종 |
| **검색 노출 — 질문·카테고리 개별 주소** | ④ 아래 — `/q/{slug}/` 39곳 정적 페이지(질문별 **AI가 싸우는 질문** 블록 + 6개 AI 1~5순위 + 인용 제목 목록 + `/?q=` 링크 + og:image “AI가 싸우는 질문”) · `/c/{key}/` 622곳 · `sitemap.xml` **665** · `robots.txt` 200 · 첫 HTML 110,794B에 두 훅·제목 3안·문법 본문이 정적으로 들어 있음(`AI가 싸우는 질문` 211자·`AI 인용 부고장` 224자·`가장 좋은 베이비` 3,351자·`03 — 내 제목 짓기` 33,446자·`09 — 인용 제목 전체` 54,140자) |
| **GenRank.com 연결 — 측정 주·링크·저장·새 주 갱신** | 수치 옆 측정 주 2026-12-20 · 01 `GenRank.com 질문 페이지 ↗`(`/ko-kr/q/{slug}`)·02·05 `GenRank.com 카테고리 에디션 ↗`(`/ko-kr/c/{key}`)·`GenRank.com` 출처 링크 · **응답 저장(코드)**: `worker/worker.js` KV `v4:cat:${weekBucket}:${key}`(TTL 8일)·캐시 `okResponse → cache.put` + **파일 스냅샷**: `public/data/snapshots/*.json`·`history-*.json`·`sources.json`·`sources-history.json` → `battles.json`·`obituary.json`·`lifespan.json` → `bootstrap.js` · **새 주 갱신**: `.github/workflows/snapshot.yml` `cron "10 0 * * 1"`(월 09:10 KST) → `snapshot.py`(citations → questions → `battles` → sources → `fetch_sources_history` → `obituary` → findings → `fetch_history` → `lifespan` → feed → bootstrap) → `git commit "data: weekly GenRank snapshot"` (② 아래 원문) |
| **안정성 — 키·오류·README** | 키는 Pages secret `env.GENRANK_API_KEY`만(저장소·화면 없음) · 느린 응답 1.2초/6초 배너 · API 오류 시 스냅샷 유지+`다시 시도` · 빈 결과 안내 · 오래된 측정 주 안내 · 자동완성 실패 시 `#sug`만 비움 · 배틀·부고장 데이터가 없으면 그 섹션만 조용히 생략(`if (!state.battles) return ''`) · 다른 질문의 배틀은 필요할 때 `/data/battles.json` 요청, 실패해도 화면 유지 · **README 맨 위 30줄 안에 실행 방법 4줄 + API 경로 8개 표** |

---

## ① 원본 API 응답을 처리하는 코드

브라우저(`public/app.js`)는 같은 도메인의 `/api/meta` · `/api/category/{key}` · `/api/sources` · `/api/suggest` · `/api/health` 만 부르고, **원본 GenRank API v2 호출·인증·파싱·정규화는 전부 `worker/worker.js`** 에서 합니다. 키는 Pages secret `env.GENRANK_API_KEY` 에만 있습니다(`/api/suggest` 는 네이버·구글 검색 자동완성 공개 엔드포인트라 키 없음). 두 킬러 훅의 수치는 `scripts/battles.py` · `scripts/obituary.py` 가 API 응답 스냅샷에서 계산해 JSON으로 저장합니다.

```js
// worker/worker.js:13
const API_BASE = "https://www.genrank.com/api/v2";
// worker/worker.js:155 upstream() — Authorization: Bearer env.GENRANK_API_KEY, ETag, 429/503 Retry-After 재시도
// worker/worker.js:300 handleCategory — /categories/{key}/citations?language=ko&limit=50&urls=10 → trimCitations(:102)
// worker/worker.js:115 trimQuestionResults — /questions/{slug}/results → responses[].citations[].{domain,url,title}
// worker/worker.js:557 handleSources — /sources?language=ko&limit=100(+직전 주 week) → trimSources(:539)
// worker/worker.js:609 handleSuggest — ac.search.naver.com/nx/ac(네이버 검색 자동완성) → 실패 시 suggestqueries.google.com → suggestions[10]
```
화면은 그 응답을 그대로 읽어 계산합니다: `app.js:252 titlesOf()`·`app.js:270 countPatterns()`·`app.js:460 battleHTML()`·`app.js:656 obitHTML()`·`app.js:441 pairOverlap()`·`app.js:563 drawBattle()`·`app.js:1133 drawCard()`·`app.js:1397 checkOutHTML()`. 질문별 추천 엔티티·인용은 `scripts/add_qresults.py` 가 `question_results` 로 저장하고, `battles.py` 가 이를 읽어 브랜드 집합·Jaccard·1위 갈래를 계산합니다.

## ② 응답 저장 · 새 주 갱신 코드

```js
// worker/worker.js:89 kstWeekStart() — KST 일요일 00:00 → 측정 주 시작일 (예: "2026-12-20")
// worker/worker.js:313·329·531  주차 버킷이 캐시 키에 들어간다 → 새 주 일요일이 되면 자동 미스 → 다시 읽음
const cacheKey = new Request(url.origin + "/api/category/" + key + "?w=" + weekBucket + "&v=4", { method: "GET" });
const kvKey = `v4:cat:${weekBucket}:${key}`;   // KV 6시간 신선도(FRESH_MS) · 8일 TTL(KV_TTL)
// worker/worker.js:560·572  /api/sources 도 같은 주차 버킷 (`v4:src:${weekBucket}`)
```

- `.github/workflows/snapshot.yml` — **매주 월요일 09:10 KST 자동 실행** (`on: schedule: - cron: "10 0 * * 1"`) → `python3 scripts/snapshot.py` → `git add public/data` → `git commit -m "data: weekly GenRank snapshot …"` → `git push`. `snapshot.py` 가 `categories·models·runs → citations(이번 주·직전 주) → questions → add_qresults → battles → sources → fetch_sources_history(6주) → obituary → findings → fetch_history(과거 2주) → lifespan → build_feed → build_bootstrap` 를 차례로 돌려 **`public/data/snapshots/*.json` · `history-*.json` · `sources.json` · `sources-history.json` · `battles.json` · `obituary.json` · `lifespan.json` · `feed.ics` · `bootstrap.js`** 를 새 측정 주로 자동 갱신·커밋합니다. 정적 페이지(`index.html`·`/c/` 622·`/q/` 39·`/design/`·og 45·sitemap)는 `scripts/refresh_week.sh`(`prerender.py` → `build_pages.py`) 뒤 `deploy_pages.py` 로 다시 냅니다.

```yaml
# .github/workflows/snapshot.yml (원문 발췌)
on:
  schedule:
    - cron: "10 0 * * 1"   # 매주 월요일 09:10 KST
  workflow_dispatch:
...
run: python3 scripts/snapshot.py      # → public/data (스냅샷 · history · battles.json · obituary.json · lifespan.json · bootstrap.js)
run: git add public/data; git commit -m "data: weekly GenRank snapshot $(date -u +%Y-%m-%d)"; git push
```

```bash
# scripts/refresh_week.sh (원문 발췌)
python3 scripts/snapshot.py
python3 scripts/fetch_sources_history.py
python3 scripts/obituary.py
python3 scripts/battles.py
python3 scripts/fetch_history.py
python3 scripts/lifespan.py
python3 scripts/build_feed.py
cp scripts/index.template.html public/index.html && python3 scripts/prerender.py
python3 scripts/build_pages.py
```

- 화면은 정적 스냅샷(`bootstrap.js`·`snapshots/*.json`)으로 즉시 그리고 `/api/category/{key}` 로 최신화(`app.js:62 refresh()`), 실패하면 스냅샷 유지+“다시 시도”. 저장한 제목은 `state.week` 비교로 새 측정 주 배지·“저장할 때 → 지금”(`savedHTML()`). 상단 `weekline` 에 “다음 새 측정 주 2026-12-27까지 D-2”와 주간 수명 알림 구독 링크. **부고장은 직전 주와 이번 주 두 스냅샷을 비교**하므로 새 주가 오면 “이번 주 퇴출”이 자동으로 새 경계(12-20→12-27)로 바뀝니다.

## ③ 휴대폰(375px)에서 맞춰지는 실제 규칙 — `public/responsive.css`

모든 페이지가 `/responsive.css`(약 6.9KB)를 링크하고, `/design/` 페이지에 전문을 게시합니다. 새 두 섹션 관련 발췌:

```css
@media (max-width: 899px) {
  .battle-grid { grid-template-columns: 1fr; }
  .obit-grid { grid-template-columns: 1fr; }
  .auto-list { grid-template-columns: 1fr; }
}
@media (max-width: 480px) {
  .battle-lead, .obit-lead { font-size: 28px; margin-bottom: 6px; }
  .bq-text { font-size: 22px; }
  .bq-deck, .obit-deck { font-size: 13.5px; line-height: 1.55; }
  .bstats { grid-template-columns: repeat(2, 1fr); }
  .bstats dd { font-size: 26px; }
  .duel { padding: 8px 9px 9px; }
  .duel-board { grid-template-columns: minmax(0,1fr) 26px minmax(0,1fr); }
  .duel-sel { font-size: 14.5px; }
  .duel-list li { font-size: 12px; gap: 4px; padding: 3px 0; }
  .duel-list li.dl-top .dl-name { font-size: 14.5px; }
  .duel-vs span { font-size: 14px; }
  .duel-acts .btn-solid, .duel-acts .btn-line { padding: 7px 10px; font-size: 12.5px; }
  .obit-h { font-size: 17px; }
  .auto-num { font-size: 27px; }
}
```

## ④ 개별 주소 실측 — /q/{slug}/ 39곳 · /c/{key}/ 622곳 · sitemap 665

- 빌드 산출물: `q/dating-apps-finding-serious-relationship-ko/index.html` **12,609B** (질문별 “AI가 싸우는 질문” 블록: 함께 추천 0개 · 1위 3갈래 · 5개 AI 1~5순위 + `/?q=` 링크), `q/baby-skincare-bath-products-ko/index.html` 16,733B, `c/software-social-dating/index.html` 110,618B, `c/products-baby-care/index.html` 121,272B, `q/` 11,870B, `c/` 49,513B, `design/` 14,728B, `sitemap.xml` 665 URL (51,114B), `robots.txt` 72B, `feed.ics` 1,256B.
- `python3 scripts/build_pages.py` 출력: `category pages: rep 6 + shell 616 · question pages: 39 · directory pages: /q/ 39 · /c/ 622 · dirnav injected · sitemap urls: 665`. 목록 밖 카테고리 616곳도 고유 제목·설명·`/c/{key}/`·og:image 를 가진 정적 페이지입니다.
- `/q/{slug}/` 페이지 제목·설명·`og:image`(`/og/q-{slug}.png`, 1위가 갈린 질문은 “AI가 싸우는 질문 · 측정 주 2026-12-20 — 6개 AI 중 함께 추천 0개 · 1위 3갈래”)까지 질문마다 다릅니다. 배포본 HTTP 200 실측은 아래 “실측 검증” 절에 적었습니다.

## ⑤ 이번 주 1면 — 제목 수명 실측 발견 4건 (유지)

`public/data/lifespan.json` (측정 주 4개: 2026-11-29·12-06·12-13·12-20 × 대표 6개 카테고리 · 지난주 인용 제목 1,757개 추적)

- **1주 생존율 27.4%** — 직전 주 제목 1,757개 중 다음 주에도 같은 URL이 인용된 것 481개. 2주 생존 26.5%(510개 중 135개) · 3주 연속 17.8%(91개). **주간 제목 수명 지수 22.8% → 31.2% → 29.5%**.
- **문법별 1주 생존율**: 최신·연도 38.6% · 비교·차이 34.8% · 가이드·정리 34.5% · 후기·실사용 31.4% · 추천·TOP 30.8% · 가격·무료 29.9% · 숫자 29.0% · **질문형 24.9%**.
- **길이**: 20~29자 33.7% · 30~39자 … · **60자 이상 12.5%**. **직전 주 인용 답변 수**: 1개 21.3% · 2개 49.8% · 3개 이상 73.5%.
- **제목 수명 3법칙**: ① 질문형은 최신·연도의 1/1.6 (24.9% vs 38.6%) ② 60자 이상은 1/3 ③ 3개 이상 답변 인용 제목은 3.5배.
- **장수 제목 명예의 전당**: 3주 내내 인용된 91개(12-06 인용 분 510개의 17.8%), 그중 최신·연도 29.7% vs 전체 15.5%.

## ⑥ 함께 엮은 기능 (GenRank.com 데이터 밖의 것)

- `/api/suggest?q=` — 네이버 검색 자동완성(실패 시 구글). 03 내 제목 짓기 `#sug` “사람 검색어 — 네이버 검색 자동완성 · 10개 중 3개가 AI 인용 문법과 겹침” → 겹치는 검색어를 **제목 3안 첫 안으로 실제 결합**(`사람 검색어 결합` 배지, `다른 3안` 누르면 다음 검색어로 순환).
- `발행·수명 점검 (.ics)` — `제목 복사` 옆 버튼 → 발행일·다음 측정 주(일) 점검 일정 두 개가 붙은 `.ics` 파일 내려받기(`icsFor()`).
- `/feed.ics` — 주간 수명 캘린더 구독(매주 일요일 09:00 KST, `RRULE:FREQ=WEEKLY;BYDAY=SU`).
- 캔버스 PNG 3종: 1면 카드(1080×1350) · 수명 검사서(1080×1350) · **대결 카드(1080×1350)**.
- 공유 링크 2종: `?t=<내 제목>`(수명 검사 결과) · `?q=<질문>&a=<AI>&b=<AI>`(AI 대결).

## ⑦ 안정성 — 빈 결과 · 느린 응답 · API 오류

- API 오류 시: 1.2초 뒤 “불러오는 중… 이번 주 정적 스냅샷을 먼저 보여 드립니다”, 6초 뒤 “응답이 느립니다 — 이번 주 정적 스냅샷으로 계속 표시합니다”, 실패 시 “실시간 API 최신화에 응답이 없어 이번 주 정적 스냅샷으로 표시합니다” + `다시 시도`.
- 빈 결과: 인용 없는 카테고리 안내(`emptyHTML`) · 문법 필터 결과 없음 안내 · 추천 목록 없는 AI는 비교표에 “추천 목록 없음 · 인용 N개”.
- 배틀 데이터가 없으면 01 섹션 생략, 질문을 바꿀 때 `/data/battles.json` 요청이 실패해도 현재 화면 유지.
- API 키는 저장소·화면에 없음(`GENRANK_API_KEY` 는 Pages secret 과 로컬 환경변수에만). 이 README·코드·JSON 어디에도 키 값은 없습니다.

## ⑧ 실측 검증 · 파일 구조 · 라이선스

- **배포본 실측 (2026-12-24 · Cloudflare Pages deployment `06067b6d` · 742 files → https://ai-reads.pages.dev)**: HTTP 200 — `/` 110,794B · `/q/dating-apps-finding-serious-relationship-ko/` 12,609B · `/q/baby-skincare-bath-products-ko/` 16,733B · `/c/software-social-dating/` 110,618B · `/c/products-baby-care/` 121,272B · `/data/battles.json` 132,861B · `/data/obituary.json` 52,348B · `/sitemap.xml` 51,114B · `/robots.txt` 72B · `/feed.ics` 1,256B · `/design/` 14,728B · `/og.png` 73,187B · `/og/q-dating-apps-finding-serious-relationship-ko.png` 60,030B · `/app.js` 125,162B. 라이브 Playwright: 375×812 `scrollWidth 375` · 1280×720 `scrollWidth 1280` · 콘솔 오류 0 · 페이지 오류 0 · `/api/category/software-social-dating` 200 · `/api/sources` 200 · `/api/suggest?q=데이팅 앱` 200 · 대결판 왼쪽 AI를 `gemini`로 바꾸면 “Gemini ‘아토팜’ vs 네이버 AI 브리핑 ‘그린핑거 마이베이비 탑투토워시’ · 함께 0개 · 겹침률 0%”·`?q=baby-skincare-bath-products-ko&a=gemini&b=naver-ov` · 2번째 격전 클릭 “진지한 만남에 가장 좋은 데이팅 앱은?”·`?q=dating-apps-finding-serious-relationship-ko&a=gpt&b=claude` · 대결 카드 다운로드 `ai-reads-battle-baby-skincare-bath-products-ko.png` · 딥링크 `?q=dating-apps-finding-serious-relationship-ko&a=gemini&b=claude` → Gemini ‘블릿’ vs Claude ‘Hinge’ · 함께 1개(Hinge) · 겹침률 13% · `/q/dating-apps-finding-serious-relationship-ko/` 제목 ““진지한 만남에 가장 좋은 데이팅 앱은?” — 6개 AI가 인용한 제목 26개 | AI가 인용한 제목” · 헤드라인 “같은 질문, 갈리는 1등” · 통계 “함께 추천 0개 | 1위 갈래 6갈래 | 추천 브랜드 20개 | 불일치 97.4/100” · 부고장 “지난주까지 AI가 읽던 곳, 이번 주 142곳이 사라졌다”.
- **로컬 검증 (Playwright Chromium, 2026-12-24)**: 375×812 `scrollWidth 375` · 콘솔 오류 0 · 페이지 오류 0. 1280×720 `scrollWidth 1280` · 오류 0. 상호작용 실측: 왼쪽 AI를 `gemini`로 바꾸면 요약 “Gemini ‘아토팜’ vs 네이버 AI 브리핑 ‘그린핑거 마이베이비 탑투토워시’ · 함께 0개 · 겹침률 0%”, 주소 `?q=baby-skincare-bath-products-ko&a=gemini&b=naver-ov`; 2번째 격전 클릭 → “진지한 만남에 가장 좋은 데이팅 앱은?”·`?q=dating-apps-finding-serious-relationship-ko&a=gpt&b=claude`; 대결 카드 다운로드 `ai-reads-battle-….png`; 딥링크 `?q=dating-apps-finding-serious-relationship-ko&a=gemini&b=claude` → 왼쪽 Gemini·오른쪽 Claude 재현.
- **파일 구조**
  - `public/index.html` (프리렌더 110,794B) · `public/app.js` (125KB) · `public/styles.css` (38.7KB) · `public/responsive.css` (6.9KB) · `public/design/` · `public/q/` 39 · `public/c/` 622 · `public/og/` 45장 + `og.png` · `public/sitemap.xml` · `public/robots.txt` · `public/feed.ics`
  - `public/data/`: `battles.json` (132,861B · **AI가 싸우는 질문**) · `obituary.json` (52,348B · **AI 인용 부고장**) · `sources-history.json` (22,460B · /sources 6주) · `lifespan.json` · `findings.json` · `sources.json` · `categories.json` · `models.json` · `meta.json` · `bootstrap.js` (281,187B) · `snapshots/{대표 6개}.json` · `snapshots/history-*.json`
  - `worker/worker.js` (+`routes.json`) — Pages Function `/api/*` · `scripts/`: `snapshot.py` · `add_qresults.py` · `battles.py` · `fetch_sources.py` · `fetch_sources_history.py` · `obituary.py` · `findings.py` · `fetch_history.py` · `lifespan.py` · `build_feed.py` · `build_bootstrap.py` · `prerender.py` · `build_pages.py` · `deploy_pages.py` · `refresh_week.sh` · `index.template.html`
  - `.github/workflows/snapshot.yml` — 매주 월요일 스냅샷 자동 갱신 · `docs/` 캡처 9장 + `api-v2-docs.md`
- **라이선스**: 코드 MIT(`LICENSE`) · 폰트 `public/fonts/serif-ko.woff` Noto Serif CJK KR 한국어 서브셋(SIL OFL 1.1). 모든 수치의 출처: **GenRank.com 한국어 주간 지수 API v2**.
