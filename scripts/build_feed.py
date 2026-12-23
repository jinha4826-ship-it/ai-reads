#!/usr/bin/env python3
"""주간 ‘제목 수명 캘린더’ 구독 피드(public/feed.ics)를 만든다.

매주 일요일 09:00 KST(00:00 UTC)에 반복되는 일정 — GenRank.com 한국어 주간 지수 새 회차가
일요일 00:00 KST에 시작해 01:30 KST 무렵 완료되므로, 아침 9시에 ‘제목 수명’이 갱신된다.
아이폰·안드로이드 캘린더 앱에서 이 주소를 구독(webcal://ai-reads.pages.dev/feed.ics)하면
매주 같은 일정으로 새 측정 주를 알려 준다.

실행: python3 scripts/build_feed.py
"""
import json
import os
from datetime import datetime, timedelta, timezone

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PUBLIC = os.path.join(ROOT, "public")
LIFE = os.path.join(PUBLIC, "data", "lifespan.json")
OUT = os.path.join(PUBLIC, "feed.ics")

KST = timezone(timedelta(hours=9))


def ics_esc(s):
    return (str(s).replace("\\", "\\\\").replace(";", "\\;").replace(",", "\\,")
            .replace("\r\n", "\\n").replace("\n", "\\n"))


def f(d):
    return d.strftime("%Y%m%dT%H%M%SZ")


def fold(line):
    """RFC 5545 — 75 octet 이하로 줄 접기 (UTF-8 바이트 기준, 이어지는 줄은 공백 하나로 시작)"""
    out = []
    cur = ""
    cur_bytes = 0
    for ch in line:
        b = len(ch.encode("utf-8"))
        if cur_bytes + b > 73 and cur:
            out.append(cur)
            cur = " " + ch
            cur_bytes = 1 + b
        else:
            cur += ch
            cur_bytes += b
    out.append(cur)
    return "\r\n".join(out)


def main():
    life = {}
    if os.path.exists(LIFE):
        with open(LIFE, encoding="utf-8") as fp:
            life = json.load(fp)
    now = datetime.now(timezone.utc)
    kst = now.astimezone(KST)
    # 다음 일요일 09:00 KST (오늘이 일요일이고 09시 전이면 오늘)
    days = (6 - kst.weekday()) % 7
    start = (kst + timedelta(days=days)).replace(hour=9, minute=0, second=0, microsecond=0)
    if start <= kst:
        start += timedelta(days=7)
    start_utc = start.astimezone(timezone.utc)
    end_utc = start_utc + timedelta(minutes=30)

    g = {x["id"]: x for x in life.get("grammar", [])}
    pool = life.get("pool", {})
    lat = life.get("latest", {})
    year = g.get("year", {})
    q = g.get("q", {})
    desc = (
        "GenRank.com 한국어 주간 지수가 일요일 00:00 KST에 새 회차로 열립니다. "
        "이번 주 AI가 인용한 글 제목이 바뀌면 ‘제목 수명’도 갱신됩니다 — "
        f"대표 6개 카테고리 1주 생존율 {pool.get('survPct', '')}% "
        f"(제목 {pool.get('prev', '')}개 중 {pool.get('kept', '')}개 생존 · 최신 주 {lat.get('survPct', '')}%) · "
        f"문법별 최신·연도 {year.get('survPct', '')}% vs 질문형 {q.get('survPct', '')}%. "
        "저장한 제목의 문법 생존율을 확인하세요: https://ai-reads.pages.dev/"
    )
    lines = [
        "BEGIN:VCALENDAR",
        "VERSION:2.0",
        "PRODID:-//AI가 인용한 제목//ai-reads//KO",
        "CALSCALE:GREGORIAN",
        "METHOD:PUBLISH",
        "X-WR-CALNAME:" + ics_esc("AI가 인용한 제목 — 주간 제목 수명"),
        "X-WR-CALDESC:" + ics_esc("매주 일요일 아침, AI가 인용한 제목과 제목 수명이 갱신됩니다. 데이터: GenRank.com"),
        "REFRESH-INTERVAL;VALUE=DURATION:PT12H",
        "X-PUBLISHED-TTL:PT12H",
        "BEGIN:VEVENT",
        "UID:weekly-title-lifespan@ai-reads.pages.dev",
        "DTSTAMP:" + f(now),
        "DTSTART:" + f(start_utc),
        "DTEND:" + f(end_utc),
        "RRULE:FREQ=WEEKLY;BYDAY=SU",
        "SUMMARY:" + ics_esc("이번 주 AI 인용 제목 · 제목 수명 갱신"),
        "DESCRIPTION:" + ics_esc(desc),
        "URL:https://ai-reads.pages.dev/",
        "BEGIN:VALARM", "TRIGGER:-PT0M", "ACTION:DISPLAY",
        "DESCRIPTION:" + ics_esc("이번 주 AI 인용 제목이 갱신됐습니다 — 내 제목 수명 확인"),
        "END:VALARM",
        "END:VEVENT",
        "END:VCALENDAR",
    ]
    body = "\r\n".join(fold(l) for l in lines) + "\r\n"
    with open(OUT, "w", encoding="utf-8", newline="") as fp:
        fp.write(body)
    print("wrote", os.path.relpath(OUT, ROOT), os.path.getsize(OUT), "bytes · first", start.isoformat())


if __name__ == "__main__":
    main()
