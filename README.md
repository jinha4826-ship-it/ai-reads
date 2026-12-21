# AI가 읽는 곳 — 빈틈 AI를 찾아 다음 글을 설계하고, 다음 주에 확인

1인 창작자(블로그·유튜브·뉴스레터·인스타그램·브런치·티스토리·내 홈페이지에 글을 쓰는 사람)가 매주 월요일 다음 글을 정하기 전에 하던 일을 떠올려 보면 — ① 6개 AI(ChatGPT · 네이버 AI 브리핑 · Claude · Gemini · 구글 AI 개요 · 네이버 AI탭)에 같은 질문을 하나씩 물어보고, ② 답변에 링크된 글을 하나씩 열어 내 채널이 몇 번·어느 AI에서 나왔는지 세고, ③ 지난주와 비교하려고 캡처를 뒤지고, ④ 인기 글 제목을 눈으로 훑어 다음 글 제목을 고민합니다. 「AI가 읽는 곳」은 이 네 가지를 한 화면으로 줄여, **내 채널이 이번 주 어느 AI·어떤 질문에서 비어 있는지(빈틈 Gap)**를 찾고 **그 빈틈을 겨냥할 다음 글(타깃 AI · 공략 질문 · 인용 제목 패턴)**을 정리한 뒤 **다음 주에 그 AI가 내 채널을 인용했는지 결과까지** 확인하는 주간 글쓰기 플랜 도구입니다. 375px 모바일 기준이며, 첫 화면은 **로딩 화면 없이 첫 페인트부터 이번 주 실측 결과와 '이번 주 글쓰기 플랜' 카드**가 그려집니다.

- 배포 주소: <https://ai-reads.pages.dev>
- 데이터 출처: **GenRank.com** 한국어 주간 지수 API v2 (<https://www.genrank.com/api/v2/docs.md>)
- 측정 주: GenRank.com 한국어 지수는 일요일 00:00 KST에 시작해 01:30 KST 무렵 발행됩니다. 앱의 정적 스냅샷(`bootstrap.js`·`snapshots/*`·`meta.json`)은 매주 월요일 09:10 KST GitHub Actions가 갱신합니다.
- 정적 프리렌더: `public/index.html`은 기본 카테고리(`software-social-dating`)의 첫 화면(글쓰기 플랜·내 채널 카드·수치·다음 글 설계)을 **HTML에 미리 채워 둡니다**(`scripts/prerender.py`). JavaScript를 실행하지 않는 크롤러·미리보기에서도 같은 내용이 보이고, 브라우저에서는 `app.js`가 같은 내용으로 다시 그린 뒤 `/api/category/...`로 최신화합니다.

### 기존에 하던 일 → 이 앱이 줄이는 수고 (2026-12-20 측정 주 · 데이팅 앱 기준)

| 매주 월요일 하던 일 | 직접 하면 확인해야 하는 양 | 이 앱 화면에서 |
|---|---|---|
| 6개 AI에 같은 질문을 각각 물어보기 | 질문 6개 × AI 6곳 = 답변 36개 | "답변 중 출처 인용 33 / 36" 한 줄 |
| 답변 속 링크를 열어 내 채널이 몇 번 나왔는지 세기 | 상위 50개 인용 도메인 · 제목 있는 인용 페이지 77개 | 내 채널 카드: 인용한 AI 3/6 · 인용 답변 12개 · 실제 인용 글 5개 |
| 어느 AI가 나를 빼먹었는지 찾기 | 질문 3개 × AI 6곳 = 18칸 대조 | 이번 주 글쓰기 플랜: "이 질문에서 내 채널 누락 4/6곳 — ChatGPT·Claude·Gemini·구글 AI 개요" |
| 다음 글 주제·제목 정하기 | 인기 글 제목 77개를 눈으로 훑기 | 제목 패턴 7종 집계(추천·TOP 31%, 최신·연도 29% …) + 대표 인용 제목 + 다음 글 제안 1줄 |
| 다음 주에 효과 확인 | 지난주 캡처·메모와 대조 | ☆ 저장 → 새 측정 주 배지 → 재방문 변동 스트립 → **다음 글 목표 결과**(ChatGPT 0→1 ✓ …) |

## 독립 대조: GenRank.com 공개 페이지

화면의 수치가 같은 주 원자료와 맞는지는 GenRank.com의 공개 페이지에서 누구나 바로 대조할 수 있습니다. 앱의 카테고리 제목 옆 **「GenRank.com 공개 페이지↗」**, 공략 질문·질문 목록의 **↗** 링크가 해당 페이지로 연결됩니다.

| 화면의 표시 | 공개 페이지에서 대조 |
|---|---|
| 측정 주 2026-12-20 (일) · 방법론 v7.2 · 질문 6개 | <https://www.genrank.com/ko-kr/c/software-social-dating> — 「에디션 2026년 12월 20일 · 주차 2026-52 · 방법론 v7.2 · 질문 6개의 점수를 합산한 지수」 |
| 공략 질문 “가장 좋은 데이팅 앱은?” 에서 내 채널(blog.naver.com) 인용: 네이버 AI 브리핑 ✓ · 네이버 AI탭 ✓ / ChatGPT ✗ · Claude ✗ · Gemini ✗ · 구글 AI 개요 ✗ | <https://www.genrank.com/ko-kr/q/dating-apps-ko> — 「이 질문의 답변이 인용한 출처」 표의 `blog.naver.com` 행: **AI 2곳: 네이버 AI 브리핑, 네이버 AI탭** (ChatGPT·Claude·Gemini·구글 AI 개요의 출처 목록에는 없음) |
| 질문별 ChatGPT 인용 출처 4개: appbrain.com · sensortower.com · apps.apple.com · similarweb.com | 같은 질문 페이지의 ChatGPT 출처 목록 「appbrain.com sensortower.com apps.apple.com similarweb.com」과 일치 |

위 공개 페이지들은 JS 없이도 열리는 정적 페이지이며, 앱은 같은 주의 GenRank API v2 `citations`·`questions`·`/questions/{slug}/results`·`/runs` 응답만 사용합니다.

## 스크린샷 (실제 배포본, 375px 모바일 · 2026-12-20 측정 주)

![첫 화면과 이번 주 글쓰기 플랜](docs/mobile-preview.png)

① **첫 진입** — `/api/category/...` 응답을 기다리지 않고 `data/bootstrap.js`(`window.__AIREADS_BOOT__`)의 기본 카테고리(`software-social-dating`) 스냅샷을 동기 렌더해, 로딩 스켈레톤 없이 이번 주 실측 결과가 바로 보입니다. 표시 직후 백그라운드에서 `/api/category/...`로 최신화합니다.
② **이번 주 글쓰기 플랜** — 첫 화면의 카드가 차별점을 먼저 보여 줍니다: ① 빈틈 AI(ChatGPT · Claude · Gemini, 2주 연속 빈틈 3곳) ② 공략 질문(“가장 좋은 데이팅 앱은?” — 이 질문에서 내 채널 누락 4/6곳) ③ 제목 패턴(추천·TOP 24개 31% …) → **「이 설계를 다음 글 목표로 저장」**과 **「글쓰기 브리프 복사」**(타깃 AI·공략 질문·제목 패턴·참고 인용 사례를 메모에 붙여넣는 텍스트). 그 아래에 답변 중 출처 인용 33/36, 내 채널 카드(3/6 · 12 · 6)와 최근 4주 추이·인용 글 5개·다음 글 힌트가 이어집니다.

![다음 글 설계](docs/mobile-design.png)

③ **다음 글 설계(빈틈 상세)** — 내 채널이 비어 있는 AI별로 **2주 연속 빈틈 / 이번 주 새로 빠짐**을 구분하고, 그 AI가 주로 읽은 매체 유형·인용 상위 도메인·대표 인용 제목·제목 패턴을 보여 줍니다. ② 공략 질문은 질문마다 AI별 내 채널 인용(✓/✗)을 표시하고(누락이 가장 많은 질문이 '공략 질문'), ③ 인용 페이지 제목 패턴, ④ 다음 글 제안 1줄로 이어집니다. 이어지는 **「제목 패턴별 참고 인용 사례」**는 순위 목록 대신 패턴마다 인용 답변 수 최상위 글을 하나씩 보여 줍니다(예: 추천·TOP → brunch.co.kr “소개팅 어플 9종 사용 후기 및 추천”, 최신·연도 → some-in-univ.com “소개팅 어플 순위 2026, 앱 9종 유형별 비교”).

![내 채널 리포트와 재방문 변동](docs/mobile-report.png)

④ **★ 내 채널 리포트** — ★ 저장한 카테고리를 한 화면에서 비교합니다(인용 카테고리 수, 지난 확인 대비 변동 카테고리, 지난주 대비 새로 인용/빠진 AI, 카테고리별 변동 카드·다음 글 목표 결과).
⑤ **새 측정 주 재방문** — 지난 확인 때와 이번 주의 내 채널 인용 AI·답변 수(16 → 12 ▼-4), 새로 진입/이탈 도메인(23 → 23), 그리고 **지난주 다음 글 목표(2026-12-13) 결과**를 보여 준 뒤 확인 기준을 이번 주로 갱신합니다.

## 실행 흐름 (3분 · 매주 월요일 반복)

1. **열면 바로** — 기본 카테고리('데이팅 앱')의 이번 주 실측 결과와 **이번 주 글쓰기 플랜** 카드가 로딩 없이 그려집니다. 상단에 `출처: GenRank.com · 측정 주 2026-12-20 (일) · 완료 12.20 01:32 KST`가 표시되고, 그 아래 **「처음이신가요? — 매주 월요일 3분 사용법」**을 펼치면 4단계 흐름이 나옵니다.
2. **내 채널 선택** — 네이버 블로그(`blog.naver.com`) · 티스토리(`*.tistory.com`) · 브런치 · 유튜브 · 인스타그램 · 뉴스레터(`substack.com`·`stibee.com` 등) · 직접 입력 도메인 중 하나를 고르면, 어느 AI에 몇 개의 답변으로 인용됐는지, 최근 4주 추이가 어떻게 움직였는지, 실제 인용 글 제목·URL이 무엇인지 보여 줍니다.
3. **이번 주 글쓰기 플랜 → 다음 글 설계** — 빈틈 AI(2주 연속인지 이번 주 새로 빠졌는지), 공략 질문과 질문별 AI ✓/✗, 제목 패턴, 다음 글 제안을 확인하고 **「이 설계를 다음 글 목표로 저장」**(또는 **「글쓰기 브리프 복사」**로 메모에 옮기기)을 누릅니다.
4. **☆ 저장** — 카테고리를 저장하면 상단 루프라인과 '★ 저장한 카테고리'에 모입니다.
5. **매주 월요일** — 새 측정 주가 올라오면 상단 루프라인에 "새 측정 주 도착", 저장한 카테고리 칩에 '새 측정 주' 배지가 붙습니다. 항목을 누르면 **재방문 변동 스트립**(지난 확인 대비 인용 AI·답변 수, 새로 진입·이탈 도메인, **지난주 다음 글 목표 결과**)이 보이고, **★ 내 채널 리포트** 탭에서 저장한 카테고리 전체의 변동을 한눈에 본 뒤 다음 글 설계로 이어 갑니다.

## 실측 검증 (공개 배포본 · 375×812 모바일 뷰포트 · Playwright, 2026-12-21)

| 확인 항목 | 실측 결과 |
|---|---|
| 첫 페인트 즉시 렌더 | `/api/**` 요청을 **응답 없이 붙잡아 둔 채로도** `.hero`까지 0.3~0.7초 (캐시 없는 첫 로드, 실측 320~661ms), 로딩 스켈레톤 **0개**, 히어로 수치 `3 / 6 · 12 · 6`, 인용 글 5개, 6개 AI 카드 6개, 패턴별 참고 사례 5개, 지난주 변동 4줄, 글쓰기 플랜·다음 글 설계 카드 |
| JS 없는 크롤러/미리보기 | `curl https://ai-reads.pages.dev/`의 정적 HTML(32,526바이트)에 `이번 주 글쓰기 플랜`, `이 설계를 다음 글 목표로 저장`, `네이버 블로그`, `33 / 36`, `다음 글 설계`, `처음이신가요? — 매주 월요일 3분 사용법`이 포함(정적 프리렌더). JS를 끈 브라우저에서도 같은 내용 표시 |
| 휴대전화 조작(375px) | 채널 칩 전환(네이버→티스토리→브런치→유튜브→인스타그램→뉴스레터→내 홈페이지) · 카테고리 검색→이동 · ☆ 저장→★ 저장됨 · 목표 저장→목표 해제 · 브리프 복사(클립보드 실측: 5줄 텍스트) · 탭 전환(진단↔★ 내 채널 리포트) · 리포트 카드 탭→진단 이동 |
| 빈 결과·오류 대응 | '웰빙 및 셀프케어'(`activities-wellness`, 질문 0개) — 안내 화면 · `/api/**` 차단 시 스냅샷 유지 + "실시간 API 최신화에 응답이 없어 이번 주 정적 스냅샷으로 표시합니다 (스냅샷 수집 12.21 10:50 KST) · 다시 시도" · 내 홈페이지 빈 칸은 적용 버튼 비활성 |
| 제목 패턴·참고 사례 일치 | 패턴별 참고 사례의 개수(추천·TOP 24 · 최신·연도 22 · 순위·비교 16 · 가이드·정리 10 · 후기·실사용 10)가 ‘다음 글 설계’의 집계와 같은 모집단(제목 있는 인용 페이지 77개)으로 일치
| 콘솔 오류 | **0건** (첫 진입·API 최신화·채널 전환·검색·저장·리포트·재방문 전환·목표 저장 모두) |
| 가로 넘침 | `document.documentElement.scrollWidth = 375` (375px 뷰포트) |
| 측정 주 최신화 | `/api/meta` 200 `KV_HIT`, `/api/category/software-social-dating` 200 → 화면·수치 동일(`3 / 6 · 12 · 6`) |
| 질문별 AI 인용 | `/api/category/software-social-dating`의 `question_results` 3개 질문: “가장 좋은 데이팅 앱은?” 누락 4/6(ChatGPT·Claude·Gemini·구글 AI 개요) · “30대가 많이 쓰는 소개팅 앱 뭐야?” 누락 4/6 · “진지한 만남에 가장 좋은 데이팅 앱은?” 누락 3/6 |
| 채널 전환 | 티스토리 `1/6 · 5개 · 2질문` · 브런치 `2/6 · 3개 · 2질문` · 유튜브·인스타그램·뉴스레터 "이번 주 상위 50개 인용 도메인 목록에 없음" 빈 상태 |
| 내 홈페이지(직접 입력) | 빈 칸이면 '적용' 비활성(오류 표시 없음) · `not a domain` 입력 시 "도메인 형식으로 입력해 주세요. 예: myblog.com" · `https://www.brunch.co.kr/abc` 입력 시 `brunch.co.kr`로 정규화해 `2/6 · 3개 · 2질문` |
| 카테고리 검색 | '카페' 검색 2건 → '카페 및 베이커리' `3/6 · 14개 · 8질문` |
| 빈 결과 카테고리 | '웰빙 및 셀프케어'(`activities-wellness`, 질문 0개) — "아직 측정된 질문·브랜드가 없습니다" 안내, API 호출 없음 |
| API 실패 시 | 스냅샷 화면 유지 + "실시간 API 최신화에 응답이 없어 이번 주 정적 스냅샷으로 표시합니다 (스냅샷 수집 12.21 10:50 KST) · 다시 시도" |
| 저장 → ★ 내 채널 리포트 | 저장 1곳 → 리포트 `1/1` 카드(인용 AI 3/6·답변 12개, 지난주 대비 도메인 진입 23/이탈 23), 카드 탭 → 해당 카테고리 진단으로 이동 |
| 새 측정 주 재방문 | 지난주 기준(12-13) 저장 상태에서 상단 "새 측정 주 도착 — 저장한 카테고리 3곳 중 1곳", 칩 배지 '새 측정 주', 재방문 스트립 "인용 AI 3곳·답변 16개 → 12개 ▼-4개", 리포트 카드 "지난 확인(2026-12-13) 대비: 답변 16→12 ▼-4개" |
| 다음 글 목표 | 저장 시 `목표 저장됨 — ChatGPT · Claude · Gemini · 질문 “가장 좋은 데이팅 앱은?” · 추천·TOP형`, 다음 주 재방문 스트립·리포트 카드에 "지난주 다음 글 목표(2026-12-13) 결과 — 목표 AI 0/3곳에서 인용 — ChatGPT 0→0 · Claude 0→0 · Gemini 0→0" |

실측 DOM 출력 발췌(공개 배포본, 2026-12-21):

```
[이번 주 글쓰기 플랜]  2026-12-20 (일) 측정 주 · 네이버 블로그
① 빈틈 AI  ChatGPT · Claude · Gemini  [2주 연속 빈틈 3곳]
② 공략 질문  “가장 좋은 데이팅 앱은?”  이 질문에서 내 채널 누락 4/6곳 — ChatGPT·Claude·Gemini·구글 AI 개요
③ 제목 패턴  추천·TOP 24개(31%) · 최신·연도 22개(29%) · 순위·비교 16개(21%)  제목 있는 인용 페이지 77개 중
[이 설계를 다음 글 목표로 저장]

[공략 질문 — 질문별 AI 인용]
“가장 좋은 데이팅 앱은?”  ChatGPT ✗ · 네이버 AI 브리핑 ✓ · Claude ✗ · Gemini ✗ · 구글 AI 개요 ✗ · 네이버 AI탭 ✓
“30대가 많이 쓰는 소개팅 앱 뭐야?” 최적 선택  누락 4/6곳 — ChatGPT·Claude·Gemini·네이버 AI탭
“진지한 만남에 가장 좋은 데이팅 앱은?”  누락 3/6곳 — ChatGPT·Claude·Gemini

[주간 추이] 최근 4주 · 내 채널 인용 추이 (주별 인용 답변 수 · 인용 AI 수)
19 | 11-29 | AI 3/6 | 15 | 12-06 | AI 3/6 | 16 | 12-13 | AI 3/6 | 12 | 12-20 | AI 3/6

[재방문 변동 · 새 측정 주] 2026-12-13 확인 → 2026-12-20 지금
지난 확인 때 인용 AI 3곳 · 인용 답변 16개 → 이번 주 인용 AI 3곳 · 인용 답변 12개 ▼ -4개
이번 주 새로 진입 23곳 · 상위 50곳 밖으로 이탈 23곳
지난주 다음 글 목표(2026-12-13) 결과 — 목표 AI 0/3곳에서 인용 — ChatGPT 0→0 · Claude 0→0 · Gemini 0→0

[화면 수치의 API 원시값 보기 (검증용)]  ← 결과 화면 하단 접기(details) 안에 실시간 계산
답변 중 출처 인용 — citations.answers[].cited_answers 합계 33 / answers 합계 36
AI별 답변·출처 인용 — ChatGPT 6/6 · 네이버 AI 브리핑 6/6 · Claude 6/6 · Gemini 6/6 · 구글 AI 개요 5/6 · 네이버 AI탭 4/6
내 채널 도메인 원시값 — blog.naver.com: responses 12, questions 6, by_model(네이버 AI 브리핑 5 · 구글 AI 개요 3 · 네이버 AI탭 4)
지난주 비교 — 직전 주 2026-12-13 도메인 50곳 vs 이번 주 50곳 → 신규 진입 23곳 · 이탈 23곳
제목 패턴 — 제목 있는 인용 페이지 77개 — 추천·TOP 24 · 최신·연도 22 · 순위·비교 16 · 가이드·정리 10 · 후기·실사용 10
최근 4주 추이 — 2026-11-29 AI 3곳 · 답변 19개 → 2026-12-06 AI 3곳 · 답변 15개 → 2026-12-13 AI 3곳 · 답변 16개 → 2026-12-20 AI 3곳 · 답변 12개
```

## API 수치 검증 예시 (2026-12-20 측정 주 · `software-social-dating`)

화면의 모든 수치는 `public/data/snapshots/software-social-dating.json` 또는 `/api/category/software-social-dating`(GenRank API v2 `GET /categories/{key}/citations?language=ko&limit=50&urls=10`, `GET /categories/{key}/questions?language=ko`, `GET /questions/{slug}/results?language=ko`)의 원시 카운트에서 나옵니다. 수치를 가공·합성하지 않으며, 비율은 모두 원시 카운트의 단순 나눗셈으로 분모를 함께 표기합니다. 결과 화면 하단의 **「화면 수치의 API 원시값 보기」**를 펼치면 아래 값이 현재 응답에서 실시간으로 계산되어 보입니다.

| 화면 표시 | API 원시값 (JSON 경로) |
|---|---|
| 답변 중 출처 인용 `33 / 36` | `citations.answers[]` 6개 모델: `answers` 6×6=36, `cited_answers` 6+6+6+6+5+4=33 |
| ChatGPT 카드 `6 / 6 답변에서 출처 인용` | `citations.answers[0]` (`openai/gpt-6-luna`): `answers: 6`, `cited_answers: 6` |
| 내 채널(blog.naver.com) `인용한 AI 3 / 6` | `citations.domains[0].by_model[]` 응답 > 0: `serpapi/naver-ai-overview 5`, `serpapi/google-ai-overview 3`, `serpapi/naver-ai-mode 4` → 3개 |
| 내 채널 `인용 답변 합계 12` · `질문 6` | `citations.domains[0].responses: 12`, `.questions: 6` |
| 최근 4주 추이 `19 → 15 → 16 → 12` | 현재 주 `citations.domains[0].responses: 12`, `prev_citations`(12-13) `16`, `history[0]`(12-06) `15`, `history[1]`(11-29) `19` — 모두 같은 도메인의 `responses` |
| 빈 AI `2주 연속 빈틈` | 이번 주 `citations.domains[0].by_model[openai/gpt-6-luna].responses = 0` 이고 직전 주 `prev_citations`에서도 `0` (활용 중인 두 주 모두 0) |
| 공략 질문 “가장 좋은 데이팅 앱은?” 누락 `4/6곳` — ChatGPT·Claude·Gemini·구글 AI 개요 | `question_results[0].data.responses[]` (`GET /questions/dating-apps-ko/results?language=ko`): `citations[].domain`에 `blog.naver.com`이 있는 모델은 `serpapi/naver-ai-overview`·`serpapi/naver-ai-mode` 2곳, 없는 모델은 `openai/gpt-6-luna`·`anthropic/claude-haiku-5.5`·`google/gemini-3.5-flash-lite`·`serpapi/google-ai-overview` 4곳 |
| 다음 글 설계 ChatGPT `주로 읽은 유형("그 외" 제외) 리뷰·중개 5/6` | `citations.types[type=directory].by_model[openai/gpt-6-luna]`: `responses: 5`, `answers: 6` ('그 외'를 제외한 최상위 유형) |
| 다음 글 설계 `새로 진입 23곳 · 이탈 23곳`, `blog.naver.com ▼-4 (16→12)` | `prev_citations`(2026-12-13)의 `domains` 50개와 `citations.domains` 50개 비교. `blog.naver.com` `responses` 16→12 |
| 제목 패턴 `추천·TOP 24 (31%)` (제목 있는 인용 페이지 77개 기준) | `citations.domains[].urls[].title` 중 제목이 있는 페이지 77개에서 `추천|top N|베스트|best|인기` 매칭 24개 |
| 재방문 변동 `인용 AI 3곳 · 인용 답변 16개 → 이번 주 12개 ▼-4개` | localStorage에 저장한 지난 확인 기준값(직전 주 2026-12-13의 `blog.naver.com` `responses: 16`) vs 이번 주 `responses: 12` |
| 내 채널 리포트 `지난주 대비: AI 변동 없음 · 도메인 진입 23 / 이탈 23` | 카테고리별 현재 주/직전 주 `citations`의 `by_model` 응답>0 비교 + 도메인 집합 차이 |
| 다음 글 목표 결과 `목표 AI 0/3곳에서 인용 — ChatGPT 0→0 …` | 목표 저장 시점의 `by_model` 응답(0) vs 현재 주 `by_model` 응답(0) |

그 밖에 `/api/health`로 키·KV 바인딩 설정 여부(값은 노출하지 않음), `/api/meta`의 `latest.completed_at`(화면의 측정 완료 시각)을 확인할 수 있습니다.

## 무엇을 보여 주나

1. **첫 페인트 즉시 렌더 + 백그라운드 최신화** — `data/bootstrap.js`의 기본 카테고리 스냅샷을 동기 렌더한 뒤 `/api/category/...`로 최신화합니다. 대표 카테고리 6개는 정적 스냅샷(`data/snapshots/*.json`)을 먼저 보여 주고 API로 최신화하고, 그 밖의 622개 카테고리는 검색·온디맨드 조회입니다. 질문이 아직 없는 61개 카테고리는 깔끔한 빈 상태 안내를 보여 줍니다.
2. **이번 주 글쓰기 플랜(첫 화면 카드)** — ① 빈틈 AI(2주 연속 빈틈/이번 주 새로 빠짐) ② 공략 질문(질문별 내 채널 누락 AI 수) ③ 제목 패턴 ④ 「이 설계를 다음 글 목표로 저장」을 한 카드로 요약합니다.
3. **내 채널 카드(히어로)** — 고른 채널의 도메인(네이버 블로그=`blog.naver.com`, 티스토리=`*.tistory.com`, 브런치=`brunch.co.kr`, 유튜브, 인스타그램, 직접 입력한 도메인)이 이번 주 상위 50개 인용 도메인에 있는지 찾아, 인용한 AI 수(6곳 중), 인용 답변 합계, **최근 4주 인용 추이**(현재 주 + 직전 주 + 과거 2주 `history`), 실제로 인용된 페이지 제목·URL(최대 5개)과 AI별 인용 수를 보여 줍니다. 없으면 "이번 주 상위 50개 인용 도메인 목록에 없음"으로만 표현합니다.
4. **다음 글 설계(빈틈 상세)** — 내 채널이 비어 있는 AI별로 2주 연속 빈틈/이번 주 새로 빠짐을 구분하고, 그 AI가 주로 읽은 매체 유형·인용 상위 도메인·대표 인용 제목·제목 패턴을 보여 줍니다. 이어서 **공략 질문별 AI 인용(✓/✗)** — `/questions/{slug}/results`의 모델별 `citations`에 내 채널 도메인이 있는지로 판정해, 내 채널이 가장 많이 빠진 질문을 '공략 질문'으로 고릅니다 —, 이번 주 인용 페이지 전체의 제목 패턴(추천·TOP / 순위·비교 / 후기·실사용 / 가이드·정리 / 질문형 / 최신·연도 / 가격·비용), 그리고 **다음 글 제안**(타깃 AI · 공략 질문 · 제목 패턴) 1줄을 제시합니다.
5. **다음 글 목표(실험 추적)** — 「이 설계를 다음 글 목표로 저장」을 누르면 타깃 AI·공략 질문·제목 패턴과 저장 시점의 AI별 응답 수가 localStorage에 기록됩니다. 다음 새 측정 주에 재방문 변동 스트립과 ★ 내 채널 리포트 카드에 "목표 AI N/3곳에서 인용 — ChatGPT 0→1 ✓ …"처럼 결과가 표시됩니다.
6. **6개 AI 매체 식성 카드** — ChatGPT(GPT-6 Luna) · 네이버 AI 브리핑 · Claude · Gemini · 구글 AI 개요 · 네이버 AI탭 각각에 대해 답변 중 출처 인용 비율, 가장 많이 인용한 출처 유형(분모 병기), 대표 도메인 3곳.
7. **제목 패턴별 참고 인용 사례 · 지난주 대비 변동** — 순위 목록 대신 이번 주 인용 페이지를 제목 패턴별로 묶어 패턴마다 인용 답변 수 최상위 글을 하나씩 보여 줍니다(신규 배지 포함). 직전 주(`weeks[1]`, 예: 2026-12-13)와 비교한 새로 진입한 도메인·상위 50개 밖으로 빠진 도메인·인용 답변 수 변동·새로 등장한 인용 페이지도 함께 봅니다.
8. **★ 저장한 카테고리 · 내 채널 리포트(주간 재방문)** — 카테고리를 저장하면 매주 월요일 새 측정 주마다 '새 측정 주' 배지와 상단 루프라인으로 알려 주고, 저장 카테고리를 다시 열면 **재방문 변동 스트립**(지난 확인 대비 인용 AI·답변 수, 새로 진입/이탈 도메인, 지난주 다음 글 목표 결과)을 1회 보여 준 뒤 확인 기준을 이번 주로 갱신합니다. **★ 내 채널 리포트** 탭은 저장한 카테고리 전체를 지난 확인/지난주와 비교해 한 화면에 모읍니다.
9. **질문 목록 · 수치 검증 접기** — 이 카테고리(하위 포함)에서 AI가 받은 질문 문장(`intent`가 null이 아닌 질문에만 의도 라벨). 결과 화면 하단의 「화면 수치의 API 원시값 보기」를 펼치면 각 수치의 JSON 경로와 원시값이 보입니다.
10. **측정 주·출처 표기** — 모든 결과에 `출처: GenRank.com`, 측정 주(`week_start`), 측정 완료 시각(`/runs`의 `completed_at`), 방법론 버전, "하위 카테고리 포함"을 표시합니다.

## 고지와 한계

- **인용 보장 아님** — 이 화면은 이번 주 AI 답변이 실제로 인용한 곳과 그 빈틈을 보여 줄 뿐, 글을 쓰면 인용·노출된다는 뜻이 아닙니다.
- **상위 50개 인용 도메인 목록 기준** — 목록에 없다고 해서 인용되지 않았다는 뜻은 아닙니다.
- **하위 카테고리 포함** — `citations`는 카테고리와 하위 카테고리 질문의 인용을 합산한 주간 수치입니다.
- **질문 단위 수치는 방향성** — 모델별 답변 수(주당 최대 4개)가 적은 주에는 수치가 흔들릴 수 있습니다. 질문별 ✓/✗는 이번 주 그 질문의 그 모델 응답 `citations`에 내 채널 도메인이 포함됐는지의 판정이며, 활성 질문 중 앞의 3개만 조회합니다.
- **제목 패턴은 단순 키워드 집계** — 상위 50개 인용 도메인에 표시된 인용 페이지 제목(`urls[].title`)을 정규식 키워드로 센 개수이며, 한 제목이 여러 패턴에 해당할 수 있습니다. AI별 제목 패턴은 그 AI가 인용한 도메인(도메인 단위 `by_model.responses > 0`)의 인용 페이지 제목을 기준으로 한 근사치이고, "대표 인용 제목"은 그 도메인에서 가장 많이 인용된 페이지 제목입니다.
- **4주 추이** — 현재 주 `citations`, 직전 주 `prev_citations`, 과거 2주 `history`(GenRank API의 `?week=` citations)에서 같은 채널 도메인의 `responses` 합계와 응답>0인 AI 수를 계산한 값입니다. `history`를 받지 못한 경우(스냅샷 대체 표시 등)에는 가용한 주만 표시합니다.
- 유형별 비율의 분모는 그 AI가 답한 답변 수(`answers`)이며, 한 답변이 여러 유형을 인용하면 유형별 합계는 답변 수보다 클 수 있습니다.
- 데이터 이용 약관에 따라 지수 전체를 재배포하지 않고, 카테고리 단위 큐레이션·온디맨드 조회·캐시만 사용합니다.

## 구조

```
public/                      정적 프런트 (빌드 도구 없음, 바닐라 HTML/CSS/JS)
  index.html                 scripts/index.template.html 의 슬롯을 prerender.py 로 채운 정적 프리렌더 결과
  styles.css · app.js
  data/bootstrap.js          첫 페인트 즉시 렌더용 부트 데이터(기본 카테고리 스냅샷+모델+측정 주) — build_bootstrap.py 생성
  data/categories.json       622개 카테고리 목록 (주 1회 스냅샷)
  data/models.json           6개 AI 모델 표시 정보
  data/meta.json             최근 측정 주 완료 정보 (/runs)
  data/snapshots/{key}.json  대표 카테고리 6개 스냅샷 (citations·지난주·questions)
docs/                        README용 실제 배포본 스크린샷 (375px 모바일)
  mobile-preview.png · mobile-design.png · mobile-report.png
worker/worker.js             Cloudflare Pages Function (/api/*) — GenRank API 프록시
scripts/index.template.html  index.html 템플릿 (<!--slot:...--> 자리 포함)
scripts/prerender.py         템플릿 슬롯에 기본 상태 렌더 결과를 채워 public/index.html 생성 (Playwright 필요)
scripts/snapshot.py          주간 스냅샷 (GitHub Actions, GENRANK_API_KEY secret)
scripts/build_bootstrap.py   public/data/*.json → public/data/bootstrap.js (snapshot.py가 자동 호출)
scripts/deploy_pages.py      Cloudflare Pages 직접 업로드 (정적 에셋 + _worker.bundle)
.github/workflows/snapshot.yml  매주 월요일 09:10 KST 스냅샷 갱신
```

### 첫 페인트 즉시 렌더 동작

1. `index.html`이 `data/bootstrap.js`를 동기 `<script>`로 먼저 읽어 `window.__AIREADS_BOOT__`(기본 카테고리 스냅샷 + 6개 모델 + 측정 주 + 대표 카테고리 최소 메타)를 만듭니다.
2. `app.js`는 `DOMContentLoaded` 전에 이 값만으로 `renderWeekline → 대표 칩 → 내 채널 칩 → 결과(히어로·다음 글 설계·6개 AI·TOP 5·지난주 변동·질문)`을 동기 렌더합니다. 네트워크 요청은 하나도 기다리지 않습니다.
3. 그다음 `categories.json`(검색용)과 `/api/meta`, `/api/category/{key}`를 비동기로 불러와 **수치가 달라진 경우에만** 다시 그리고(동일하면 DOM을 유지), API 실패 시에는 스냅샷 화면을 유지한 채 안내와 "다시 시도"를 붙입니다. 질문별 AI 인용(`question_results`)과 과거 2주 `history`는 API 최신화 때 들어와 같은 화면에 반영됩니다.

### API 프록시(Worker) 동작

GenRank API v2는 CORS 헤더가 없고 키를 브라우저에 넣을 수 없으므로, 같은 `*.pages.dev` 도메인의 `/api/*`로만 호출합니다.

| 경로 | 설명 |
|---|---|
| `GET /api/category/{key}` | 이번 주 `citations`(limit=50, urls=10) + 직전 주 `citations` + 과거 2주 `history`(urls=0) + `questions` + 상위 3개 질문의 `question_results`(`/questions/{slug}/results` 트리밍). 필요할 때만 GenRank API를 호출하고 KV에 8일 캐시(주간 키). |
| `GET /api/meta` | `/runs` 최신 완료 주 정보. KV 1시간 캐시. |
| `GET /api/health` | 키·KV 바인딩 설정 여부만 확인(값은 노출하지 않음). |

- **캐시**: Cache API(엣지 1시간, `X-Cache: EDGE_HIT`) → KV(6시간 신선, `KV_HIT` / 만료 후 `If-None-Match` 재검증 → `304`면 기존 데이터 재사용).
- **오류 처리**: 429 `RATE_LIMITED`(Retry-After ≤ 5초면 1회 대기 후 재시도), 429 `QUOTA_EXCEEDED`, 503 `UNAVAILABLE`(1회 재시도) 시 직전 캐시가 있으면 `stale` 표시와 함께 보여 주고, 없으면 오류 코드·메시지·`retry_after`를 돌려줍니다.
- **쿼터 보호**: 캐시 미스 기준 IP당 시간당 40회 상한, 키 검증용 카테고리 목록은 정적 스냅샷을 사용.
- **키 보안**: `GENRANK_API_KEY`는 Cloudflare Pages 프로젝트의 `secret_text` 환경변수에만 있으며 저장소·프런트엔드 번들·로그에 값이 없습니다.

### 쿼터

- 스냅샷: 카테고리 1 + 모델 1 + runs 1 + 대표 6×3 = 약 21콜/주.
- 온디맨드: 새 카테고리 1개 = citations 1 + 직전 주 1 + history 2 + questions 1 + 질문 결과 3 = 최대 8콜, 이후 캐시.
- 공모전 개발 트랙 한도(분당 30 · 하루 1,000 · 월 10,000) 안에서 동작합니다.

## 로컬 실행·배포

```bash
# 0) 첫 페인트 부트 파일 생성 (스냅샷 갱신 뒤 자동 호출됨)
python3 scripts/build_bootstrap.py

# 0-1) 정적 프리렌더 (UI·스냅샷 변경 뒤 다시 실행, Playwright Chromium 필요)
python3 scripts/prerender.py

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
