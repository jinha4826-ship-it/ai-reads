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
from email.utils import format_datetime

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PUBLIC = os.path.join(ROOT, "public")
LIFE = os.path.join(PUBLIC, "data", "lifespan.json")
OUT = os.path.join(PUBLIC, "feed.ics")
RSS = os.path.join(PUBLIC, "feed.xml")
BASE = "https://ai-reads.pages.dev"

KST = timezone(timedelta(hours=9))


def rss_esc(s):
    return (str(s if s is not None else "").replace("&", "&amp;").replace("<", "&lt;")
            .replace(">", "&gt;").replace('"', "&quot;"))


def _pubdate(week_iso):
    """측정 주 일요일 09:00 KST(= 00:00 UTC) — 새 회차가 반영되는 시각."""
    try:
        y, m, d = [int(x) for x in week_iso.split("-")]
        return format_datetime(datetime(y, m, d, 0, 0, tzinfo=timezone.utc))
    except Exception:
        return format_datetime(datetime.now(timezone.utc))


def build_rss(life):
    """주간 ‘제목 생사 리포트’ RSS — 매주 새 측정 주가 들어오면 통째로 바뀌는 부고란·장수란·뉴스급 0건을
    구독할 수 있게 public/feed.xml 로 쓴다 (값은 전부 lifespan.json 원시값)."""
    pool = life.get("pool", {}) or {}
    lt = life.get("latest", {}) or {}
    news = life.get("news") or {}
    weekly = life.get("weekly") or {}
    index = life.get("index") or []
    five = life.get("fiveWeek") or {}
    zero = news.get("zero") or {}
    blog = news.get("blog") or {}

    def row_text(r):
        return "· %s — %s · %s · 인용 답변 %s개 · 홀드아웃 모델 예측 %s%%" % (
            r.get("title"), r.get("domain"), r.get("typeLabel"), r.get("responses"), r.get("predPct"))

    items = []
    for i, ix in enumerate(sorted(index, key=lambda x: x.get("to", ""), reverse=True)):
        to = ix.get("to", "")
        head = ("제목 수명 주간 리포트 · %s→%s: %.1f%% 생존 (%s개 중 %s개)" % (
            ix.get("from"), to, ix.get("pct", 0), ix.get("prev"), ix.get("kept")))
        parts = [head]
        if i == 0 and weekly.get("window"):
            parts.append("이번 주 제목 생사 확인 — 이번 주에도 남은 제목 %s개(%.1f%%) · 사라진 제목 %s개. 아래는 실제 제목 사례와 홀드아웃 모델 예측." % (
                weekly.get("kept"), weekly.get("survPct", 0), weekly.get("diedN")))
            if weekly.get("died"):
                parts.append("[부고 — 이번 주 인용 목록에서 사라진 제목]\n" + "\n".join(row_text(r) for r in weekly["died"]))
            if weekly.get("survived"):
                parts.append("[장수 — 이번 주에도 남은 제목]\n" + "\n".join(row_text(r) for r in weekly["survived"]))
            if weekly.get("surprise"):
                r = weekly["surprise"]
                parts.append("[예상 밖 생존] %s (%s · %s · 인용 답변 %s개 · 모델 예측 %s%%인데 살아남음)" % (
                    r.get("title"), r.get("domain"), r.get("typeLabel"), r.get("responses"), r.get("predPct")))
            if zero:
                parts.append("[이번 주 뉴스급 발견] %s(%s)에서 AI가 인용한 제목 %s개, 다음 주에 남은 건 %s개. 같은 네이버 블로그는 %s개 중 %s개(%.1f%%) 생존." % (
                    zero.get("label"), zero.get("domain"), zero.get("n"), zero.get("kept"),
                    blog.get("n", "—"), blog.get("kept", "—"), blog.get("survPct", 0)))
            if five.get("kept"):
                parts.append("5주 내내 인용된 제목 %s/%s(%.1f%%). 전체 수치: %s/#front · 데이터 GenRank.com · 측정 주 %s" % (
                    five.get("kept"), five.get("prev"), five.get("survPct", 0), BASE, life.get("week_start")))
        else:
            parts.append("제목 수명 지수 %s%% · 누적 1주 생존율 %s%% (%s개 중 %s개) · 데이터 GenRank.com · 측정 주 %s" % (
                ix.get("pct"), pool.get("survPct"), pool.get("prev"), pool.get("kept"), to))
        desc = "\n".join(parts)
        items.append(
            "<item>\n<title>%s</title>\n<link>%s/#front</link>\n<guid isPermaLink=\"false\">%s-weekly-%s</guid>\n<pubDate>%s</pubDate>\n<description>%s</description>\n</item>" % (
                rss_esc(head), BASE, BASE, to, _pubdate(to), rss_esc(desc)))

    body = "\n".join(items)
    xml = (
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        '<rss version="2.0"><channel>\n'
        '<title>AI가 인용한 제목 — 주간 제목 생사 리포트</title>\n'
        '<link>%s/</link>\n'
        '<description>매주 월요일 새 측정 주가 들어오면 바뀌는 제목 생사 리포트 — 이번 주 사라진 제목(부고)과 살아남은 제목(장수), 5주의 제목 수명 추적. 출처: GenRank.com</description>\n'
        '<language>ko</language>\n'
        '<lastBuildDate>%s</lastBuildDate>\n'
        '%s\n</channel></rss>\n'
    ) % (BASE, format_datetime(datetime.now(timezone.utc)), body)
    with open(RSS, "w", encoding="utf-8") as fp:
        fp.write(xml)
    print("wrote", os.path.relpath(RSS, ROOT), os.path.getsize(RSS), "bytes ·", len(items), "items")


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
    build_rss(life)


if __name__ == "__main__":
    main()
