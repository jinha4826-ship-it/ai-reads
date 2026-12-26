#!/usr/bin/env bash
# 매주 월요일 새 측정 주 갱신 스크립트 (.github/workflows/snapshot.yml 과 같은 순서).
# GenRank.com 한국어 주간 지수는 일요일 00:00 KST에 시작해 01:30 KST 무렵 발행된다.
# 실행: GENRANK_API_KEY=... bash scripts/refresh_week.sh
#   (그다음 배포: CLOUDFLARE_API_TOKEN=... CLOUDFLARE_ACCOUNT_ID=... python3 scripts/deploy_pages.py)
set -euo pipefail
cd "$(dirname "$0")/.."
: "${GENRANK_API_KEY:?GENRANK_API_KEY 환경변수가 필요합니다}"

# 1) 이번 주 스냅샷: categories.json · models.json · meta.json · snapshots/{대표 6개}.json (이번 주 + 직전 주 citations, questions)
#    → 이어서 add_qresults.py(질문별 /questions/{slug}/results) → fetch_sources.py → findings.py
python3 scripts/snapshot.py

# 1-1) 제목 수명: 과거 주 citations(없는 주만 내려받음) → 4개 측정 주 추적 → 1주 생존율 · 사망 곡선 ·
#      문법×올린 곳 교차표 · 수명 모델(lifespan.json) → 주간 수명 캘린더 피드(/feed.ics)
python3 scripts/fetch_history.py
python3 scripts/lifespan.py
python3 scripts/build_feed.py

# 1-2) 첫 페인트용 부트 데이터(스냅샷 · findings · lifespan · 모델 포함)
python3 scripts/build_bootstrap.py

# 2) 첫 화면 정적 프리렌더 (index.html 슬롯에 이번 주 수치·유통기한 도장·제목 3안)
cp scripts/index.template.html public/index.html
python3 scripts/prerender.py

# 3) 카테고리 622개 주소(/c/{key}/) · 질문 39개 주소(/q/{slug}/) · og 이미지 · sitemap · robots
python3 scripts/build_pages.py

# 4) 배포 (Cloudflare Pages) — CLOUDFLARE_API_TOKEN · CLOUDFLARE_ACCOUNT_ID 필요
# CLOUDFLARE_API_TOKEN=... CLOUDFLARE_ACCOUNT_ID=... python3 scripts/deploy_pages.py
