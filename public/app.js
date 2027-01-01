/* 「AI가 인용한 제목」 — 이번 주 6개 AI가 실제로 인용한 글 제목에서 제목 문법을 뽑아
   내 글 제목 3안을 짓는 작명소.
   데이터: GenRank.com 한국어 주간 지수 API v2 (citations·questions·question_results·runs)
   — 화면의 모든 수치는 API 응답 원시값에서 계산하며 가공하지 않습니다. */
(function () {
  "use strict";

  var BOOT = window.__AIREADS_BOOT__ || null;
  var BOOT_KEY = "software-social-dating";
  var BASE = "https://ai-reads.pages.dev";
  var STORE_KEY = "ai-reads-titles-v1";
  var CH_KEY = "ai-reads-channel-v1";
  var WEEK_KEY = "ai-reads-seen-week-v1";
  var GRQ = "https://www.genrank.com/ko-kr";

  function loadChannel() { try { return localStorage.getItem(CH_KEY) || "portal"; } catch (e) { return "portal"; } }

  var MODELS = [
    { id: "openai/gpt-6-luna", label: "ChatGPT" },
    { id: "serpapi/naver-ai-overview", label: "네이버 AI 브리핑" },
    { id: "anthropic/claude-haiku-5.5", label: "Claude" },
    { id: "google/gemini-3.5-flash-lite", label: "Gemini" },
    { id: "serpapi/google-ai-overview", label: "구글 AI 개요" },
    { id: "serpapi/naver-ai-mode", label: "네이버 AI탭" }
  ];
  var MLABEL = {};
  MODELS.forEach(function (m) { MLABEL[m.id] = m.label; });
  function mlabel(id) { return MLABEL[id] || String(id || "").split("/").pop() || id; }

  var TYPE_KO = { portal: "포털", social: "소셜", community: "커뮤니티", directory: "디렉터리", shopping: "쇼핑", media: "미디어", reference: "레퍼런스", public: "공공", other: "기타" };
  var TYPE_FULL = { directory: "디렉터리(지도·예약·병원)", other: "기타", portal: "포털", community: "커뮤니티", social: "소셜", media: "미디어", shopping: "쇼핑", public: "공공", reference: "레퍼런스" };

  /* 제목 문법 — 이번 주 인용된 페이지 제목에 실제로 나타난 표현을 센다(정규식은 화면 ‘원시값 보기’에도 그대로 적는다). */
  var PATTERNS = [
    { id: "rec", label: "추천·TOP", rx: /추천|TOP|베스트|BEST|인기/i,
      tip: "추천·TOP·인기", tpl: function (k) { return [k + " 추천 TOP 5", k + " 인기 순위 BEST 3", k + " 추천 — 처음 고른다면"]; } },
    { id: "year", label: "최신·연도", rx: /20\d{2}|최신|올해|최근/,
      tip: "2026·최신", tpl: function (k) { return ["2026 " + k + " 최신 정리", k + " 최신 가이드 2026", "2026년 " + k + " 최신 순위"]; } },
    { id: "cmp", label: "비교·차이", rx: /비교|vs\.?|차이|순위|대결/i,
      tip: "비교·vs·순위", tpl: function (k) { return [k + " 비교 — A vs B", k + " 차이점 정리", k + " 순위 비교 2026"]; } },
    { id: "rev", label: "후기·실사용", rx: /후기|리뷰|사용기|써\s?본|솔직|찐|내돈내산/,
      tip: "후기·리뷰·써 본", tpl: function (k) { return [k + " 솔직 후기", k + " 직접 써 본 후기", k + " 후기와 장단점"]; } },
    { id: "guide", label: "가이드·정리", rx: /정리|가이드|방법|총정리|완벽|분석|노하우/,
      tip: "정리·가이드·방법", tpl: function (k) { return [k + " 총정리", k + " 초보 가이드", k + " 고르는 방법"]; } },
    { id: "price", label: "가격·무료", rx: /가격|비용|무료|할인|요금|멤버십/,
      tip: "가격·무료·할인", tpl: function (k) { return [k + " 가격 비교", "무료 " + k + " 정리", k + " 무료·유료 차이"]; } },
    { id: "q", label: "질문형", rx: /\?|을까|일까|할까/,
      tip: "물음표·~할까", tpl: function (k) { return [k + ", 어디가 좋을까?", k + " 어떤 게 맞을까?", k + " 어디서 찾을까?"]; } }
  ];
  var NUM = { id: "num", label: "숫자", rx: /\d/, tip: "아라비아 숫자" };
  var GRAM = PATTERNS.concat([NUM]);
  var GRAM_BY = {};
  GRAM.forEach(function (g) { GRAM_BY[g.id] = g; });

  var state = {
    key: BOOT_KEY, snap: null, source: "boot", reqTok: 0,
    kw: "", round: 0, filter: "all", qslug: null, qAll: false, myTitle: "",
    titles: [], counts: {}, newInfo: null, ideas: [], cardI: 0,
    findings: (BOOT && BOOT.findings) || null, sourcesSource: "boot", srcTok: 0,
    lifespan: (BOOT && BOOT.lifespan) || null, sug: null, sugTok: 0,
    channel: loadChannel(), lifespanFresh: false, lifespanPrevWeek: null,
    saved: loadSaved(), stale: null, err: null, searched: null
  };

  /* ───────────────────────── 안정성: 빈 결과 · 느린 응답 · API 오류 안내 (먼저 정의) ───────────────────────── */
  function refresh() {
    var key = state.key;
    var token = ++state.reqTok;
    state.stale = null;
    setNote("");
    var slowT = setTimeout(function () { if (token === state.reqTok) setNote("불러오는 중… 이번 주 정적 스냅샷을 먼저 보여 드립니다."); }, 1200);
    var vSlowT = setTimeout(function () { if (token === state.reqTok) setNote("응답이 느립니다 — 이번 주 정적 스냅샷으로 계속 표시합니다 (측정 주 " + (state.snap && state.snap.week_start || "—") + ")."); }, 6000);
    function clear() { clearTimeout(slowT); clearTimeout(vSlowT); }

    var chain = Promise.resolve();
    if (key !== BOOT_KEY && state.source === "boot") {
      // 대표 카테고리 정적 스냅샷(있으면) → 첫 렌더를 API보다 먼저
      chain = chain.then(function () {
        return fetch("/data/snapshots/" + key + ".json", { cache: "no-store" })
          .then(function (r) { if (!r.ok) throw new Error("no snapshot"); return r.json(); })
          .then(function (j) { if (token === state.reqTok && j && j.citations) applySnap(j, "snapshot"); })
          .catch(function () { /* 스냅샷 없는 카테고리는 API로 바로 */ });
      });
    }
    chain.then(function () {
      return fetch("/api/category/" + encodeURIComponent(key), { headers: { Accept: "application/json" } })
        .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, status: r.status, j: j }; }, function () { return { ok: false, status: r.status, j: null }; }); })
        .then(function (res) {
          if (token !== state.reqTok) return;
          clear();
          if (res.ok && res.j && res.j.ok) { setNote(""); applySnap(res.j, "api"); }
          else { var e = new Error((res.j && res.j.message) || ("HTTP " + res.status)); e.code = res.j && res.j.code; throw e; }
        });
    }).catch(function (err) {
      clear();
      if (token !== state.reqTok) return;
      var msg = (err && err.message) || "응답 없음";
      if (state.snap) {
        state.stale = msg;
        var stamp = state.snap.generated_at ? fmtKST(state.snap.generated_at) : "—";
        setNote("실시간 API 최신화에 응답이 없어 이번 주 정적 스냅샷으로 표시합니다 (수집 " + stamp + " KST · " + msg + ").", true);
      } else {
        state.err = msg; render();
      }
    });
  }
  function setNote(msg, retry) {
    var n = $("netnote"); if (!n) return;
    if (!msg) { n.innerHTML = ""; n.className = "netnote"; return; }
    n.className = "netnote on" + (retry ? " warn" : "");
    n.innerHTML = '<span>' + esc(msg) + '</span>' + (retry ? ' <button type="button" data-act="retry">다시 시도</button>' : "");
  }
  function emptyHTML(name, week) {
    return '<section class="empty"><p class="kicker">01 — 이번 주 인용 제목</p>'
      + '<h2 class="cat-name">' + esc(name) + '</h2>'
      + '<p class="hero-lede">이 카테고리는 이번 주(' + esc(week) + ') 인용 제목이 아직 없습니다. 질문이 아직 측정되지 않았거나 AI 답변이 출처를 인용하지 않은 주입니다.</p>'
      + '<p><a class="cat-link" href="' + GRQ + '/c/' + esc(state.key) + '" target="_blank" rel="noopener">GenRank.com에서 이 카테고리 보기 ↗</a></p></section>';
  }
  function staleNote(week) {
    var latest = BOOT && BOOT.meta && BOOT.meta.latest && BOOT.meta.latest.week_start;
    if (!latest || !week || week === latest) return '';
    return ' · 이 카테고리는 최신 주(' + esc(latest) + ')에 인용이 없어 마지막 측정 주 기준으로 보여 드립니다';
  }

  /* 다음 새 측정 주(일요일 00:00 KST)까지 남은 날 — 다시 찾아올 시점을 화면에 박아 둔다 */
  function nextMeasure() {
    var k = new Date(Date.now() + 9 * 3600 * 1000);
    var day = k.getUTCDay();
    var add = day === 0 ? 7 : (7 - day); // 오늘이 일요일이면 다음 주 일요일
    var target = Date.UTC(k.getUTCFullYear(), k.getUTCMonth(), k.getUTCDate() + add, 0, 0, 0) - 9 * 3600 * 1000;
    var diff = Math.max(0, target - Date.now());
    var d = Math.floor(diff / 86400000);
    var h = Math.floor((diff % 86400000) / 3600000);
    var iso = new Date(target + 9 * 3600 * 1000).toISOString().slice(0, 10);
    return { iso: iso, d: d, h: h };
  }
  function nextMeasureText() {
    var nm = nextMeasure();
    return '다음 새 측정 주 ' + nm.iso + ' (일) 00:00 KST까지 D-' + nm.d + (nm.h ? ' (' + nm.d + '일 ' + nm.h + '시간)' : '');
  }

  /* ───────────────────────── 유틸 ───────────────────────── */
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]; }); }
  function fmtN(n) { return String(n == null ? "" : n).replace(/\B(?=(\d{3})+(?!\d))/g, ","); }
  /* API가 준 페이지 제목에 &amp; 같은 HTML 엔티티가 섞여 있어 한 번 풀어 둔다(표시용) */
  function decodeEnt(s) {
    return String(s == null ? "" : s).replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#0?39;|&#x27;|&apos;/g, "'").replace(/&nbsp;/g, " ");
  }
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function pct(n, total) { return total ? Math.round((n / total) * 100) : 0; }
  function shortDate(iso) { return iso ? String(iso).slice(0, 10) : ""; }
  function fmtKST(iso) {
    if (!iso) return "—";
    var d = new Date(iso);
    if (isNaN(d.getTime())) return "—";
    var k = new Date(d.getTime() + 9 * 3600 * 1000);
    return pad(k.getUTCMonth() + 1) + "." + pad(k.getUTCDate()) + " " + pad(k.getUTCHours()) + ":" + pad(k.getUTCMinutes());
  }
  function isoWeek(iso) {
    var d = new Date(iso + "T00:00:00Z");
    if (isNaN(d.getTime())) return "";
    var t = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
    var day = t.getUTCDay() || 7;
    t.setUTCDate(t.getUTCDate() + 4 - day);
    var y0 = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
    return t.getUTCFullYear() + "년 " + Math.ceil((((t - y0) / 86400000) + 1) / 7) + "호";
  }

  var toastT = null;
  function toast(msg) {
    var t = $("toast"); if (!t) return;
    t.textContent = msg; t.classList.add("on");
    clearTimeout(toastT); toastT = setTimeout(function () { t.classList.remove("on"); }, 1900);
  }
  function copyText(s, msg) {
    var ok = msg || "제목을 복사했습니다 — 붙여넣기 하세요";
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(s).then(function () { toast(ok); }, function () { fallbackCopy(s, ok); });
    } else { fallbackCopy(s, ok); }
  }
  function fallbackCopy(s, ok) {
    var ta = document.createElement("textarea");
    ta.value = s; ta.setAttribute("readonly", ""); ta.style.position = "fixed"; ta.style.top = "-1000px";
    document.body.appendChild(ta); ta.select();
    try { document.execCommand("copy"); toast(ok || "제목을 복사했습니다 — 붙여넣기 하세요"); } catch (e) { toast("복사가 막혀 있습니다. 길게 눌러 복사해 주세요"); }
    document.body.removeChild(ta);
  }

  /* 발행+수명 점검 일정을 캘린더(.ics)로 내려받는다 — 내일 20:00 KST 발행, 다음 일요일 09:00 KST 제목 수명 점검 */
  function icsEsc(s) { return String(s).replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n"); }
  function icsFold(line) {
    var out = [], cur = "", bytes = 0;
    for (var i = 0; i < line.length; i++) {
      var ch = line.charAt(i), code = line.charCodeAt(i);
      var b = code < 128 ? 1 : (code < 2048 ? 2 : 3);
      if (bytes + b > 73 && cur) { out.push(cur); cur = " " + ch; bytes = 1 + b; }
      else { cur += ch; bytes += b; }
    }
    out.push(cur);
    return out.join("\r\n");
  }
  function icsFor(title, catName, idea) {
    var kst = new Date(Date.now() + 9 * 3600 * 1000);
    var startUTC = new Date(Date.UTC(kst.getUTCFullYear(), kst.getUTCMonth(), kst.getUTCDate() + 1, 11, 0, 0)); // 내일 20:00 KST
    var endUTC = new Date(startUTC.getTime() + 3600 * 1000);
    // 다음 일요일 09:00 KST(= 00:00 UTC) — GenRank 새 측정 주가 열리는 날 아침, ‘제목 수명’ 갱신
    var dToSun = (7 - kst.getUTCDay()) % 7; if (dToSun === 0) dToSun = 7;
    var sunStart = new Date(Date.UTC(kst.getUTCFullYear(), kst.getUTCMonth(), kst.getUTCDate() + dToSun, 0, 0, 0));
    var sunEnd = new Date(sunStart.getTime() + 30 * 60 * 1000);
    function f(d) { return d.getUTCFullYear() + pad(d.getUTCMonth() + 1) + pad(d.getUTCDate()) + "T" + pad(d.getUTCHours()) + pad(d.getUTCMinutes()) + "00Z"; }
    var p = ideLifePct(idea);
    var lf = life();
    var sunIso = sunStart.getUTCFullYear() + "-" + pad(sunStart.getUTCMonth() + 1) + "-" + pad(sunStart.getUTCDate());
    var checkDesc = "[" + catName + "] 이 제목이 쓴 문법의 1주 생존율" + (p != null ? " 예상 " + p + "%(" + lifeGrade(p) + ")" : "") + (lf ? " · 추적 제목 " + lf.pool.prev + "개 중 " + lf.pool.kept + "개(" + lf.pool.survPct + "%)가 다음 주에도 인용" : "") + ". 새 측정 주(" + sunIso + ")에 인용 제목이 바뀝니다 — 제목을 다시 검사해 보세요. 데이터: GenRank.com · https://ai-reads.pages.dev/";
    var lines = [
      "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//AI가 인용한 제목//ai-reads//KO", "CALSCALE:GREGORIAN", "METHOD:PUBLISH",
      "BEGIN:VEVENT",
      "UID:" + Date.now() + "-publish@ai-reads.pages.dev",
      "DTSTAMP:" + f(new Date()),
      "DTSTART:" + f(startUTC),
      "DTEND:" + f(endUTC),
      "SUMMARY:" + icsEsc("블로그 발행: " + title),
      "DESCRIPTION:" + icsEsc("[" + catName + "] 이번 주 AI가 인용한 제목의 문법으로 지은 제목입니다. 데이터 출처: GenRank.com · https://ai-reads.pages.dev"),
      "URL:https://ai-reads.pages.dev/",
      "BEGIN:VALARM", "TRIGGER:-PT1H", "ACTION:DISPLAY", "DESCRIPTION:" + icsEsc("발행 1시간 전"), "END:VALARM",
      "END:VEVENT",
      "BEGIN:VEVENT",
      "UID:" + Date.now() + "-lifespan@ai-reads.pages.dev",
      "DTSTAMP:" + f(new Date()),
      "DTSTART:" + f(sunStart),
      "DTEND:" + f(sunEnd),
      "SUMMARY:" + icsEsc("제목 수명 점검: " + title),
      "DESCRIPTION:" + icsEsc(checkDesc),
      "URL:https://ai-reads.pages.dev/",
      "BEGIN:VALARM", "TRIGGER:-PT0M", "ACTION:DISPLAY", "DESCRIPTION:" + icsEsc("새 측정 주 — 제목 수명 확인"), "END:VALARM",
      "END:VEVENT", "END:VCALENDAR"
    ];
    var blob = new Blob([lines.map(icsFold).join("\r\n") + "\r\n"], { type: "text/calendar;charset=utf-8" });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "ai-reads-title.ics";
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); if (a.parentNode) a.parentNode.removeChild(a); }, 600);
    toast("발행·수명 점검 캘린더(.ics)를 내려받았습니다 — 내일 20:00 발행 + 일요일 09:00 제목 수명 점검");
  }

  /* 저장한 제목들의 ‘유통기한 D-Day’를 한 파일로 — 예상 유통기한 날 09:00 KST에 알림 */
  function icsExpiry() {
    if (!state.saved.length) { toast("저장한 제목이 없습니다 — 제목 3안의 ‘제목 저장’을 먼저 눌러 주세요"); return; }
    var lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//AI가 인용한 제목//ai-reads//KO", "CALSCALE:GREGORIAN", "METHOD:PUBLISH"];
    var now = new Date();
    function f(d) { return d.getUTCFullYear() + pad(d.getUTCMonth() + 1) + pad(d.getUTCDate()) + "T" + pad(d.getUTCHours()) + pad(d.getUTCMinutes()) + "00Z"; }
    var n = 0;
    state.saved.forEach(function (s, i) {
      var ch = s.ch || "portal";
      var p = predictPct(s.title, ch); if (p == null) p = s.pct;
      if (p == null) return;
      var days = lifeDaysOf(p); if (days == null || !s.at) return;
      var k = new Date(s.at + days * 86400000 + 9 * 3600 * 1000);
      var start = new Date(Date.UTC(k.getUTCFullYear(), k.getUTCMonth(), k.getUTCDate(), 0, 0, 0)); // 그 날 09:00 KST
      var end = new Date(start.getTime() + 30 * 60 * 1000);
      var dayIso = start.toISOString().slice(0, 10);
      lines.push("BEGIN:VEVENT", "UID:" + s.at + "-" + i + "-expiry@ai-reads.pages.dev", "DTSTAMP:" + f(now),
        "DTSTART:" + f(start), "DTEND:" + f(end),
        "SUMMARY:" + icsEsc("제목 유통기한: " + s.title),
        "DESCRIPTION:" + icsEsc("[" + (s.catName || s.key || "") + "] " + dayIso + "이 예상 유통기한입니다 — 예상 수명 " + days + "일 · 1주 생존 " + p + "% · 올릴 곳 " + chLabel(ch) + ". 새 측정 주마다 다시 검사하세요. 데이터: GenRank.com · https://ai-reads.pages.dev/"),
        "URL:https://ai-reads.pages.dev/",
        "BEGIN:VALARM", "TRIGGER:-PT0M", "ACTION:DISPLAY", "DESCRIPTION:" + icsEsc("제목 유통기한 D-Day — 다시 검사하세요"), "END:VALARM",
        "END:VEVENT");
      n++;
    });
    lines.push("END:VCALENDAR");
    if (!n) { toast("유통기한을 계산할 수 있는 저장 제목이 없습니다"); return; }
    var blob = new Blob([lines.map(icsFold).join("\r\n") + "\r\n"], { type: "text/calendar;charset=utf-8" });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "ai-reads-expiry.ics";
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); if (a.parentNode) a.parentNode.removeChild(a); }, 600);
    toast("저장한 제목 " + n + "개의 유통기한 알림 캘린더(.ics)를 내려받았습니다");
  }

  /* 저장한 제목의 ‘매주 월요일 주간 생존 점검’ — 매주 월요일 09:00 KST 반복 일정 (새 측정 주 스냅샷은 월요일 09:10 반영) */
  function icsWeekly() {
    var kst = new Date(Date.now() + 9 * 3600 * 1000);
    var day = kst.getUTCDay(); // 0=일 … 6=토 (KST 기준)
    var add = (1 - day + 7) % 7;
    if (add === 0 && kst.getUTCHours() >= 9) add = 7;
    var start = new Date(Date.UTC(kst.getUTCFullYear(), kst.getUTCMonth(), kst.getUTCDate() + add, 0, 0, 0)); // 월요일 09:00 KST
    var end = new Date(start.getTime() + 30 * 60 * 1000);
    function f(d) { return d.getUTCFullYear() + pad(d.getUTCMonth() + 1) + pad(d.getUTCDate()) + "T" + pad(d.getUTCHours()) + pad(d.getUTCMinutes()) + "00Z"; }
    var titles = state.saved.map(function (s, i) {
      var ei = savedExpiryInfo(s);
      return (i + 1) + ". " + s.title + " — 예상 1주 생존 " + (ei.pct != null ? ei.pct + "%" : "—") + " · 유통기한 " + (ei.day || "—");
    }).join(" | ");
    var lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//AI가 인용한 제목//ai-reads//KO", "CALSCALE:GREGORIAN", "METHOD:PUBLISH",
      "BEGIN:VEVENT",
      "UID:weekly-check@ai-reads.pages.dev",
      "DTSTAMP:" + f(new Date()),
      "DTSTART:" + f(start), "DTEND:" + f(end),
      "RRULE:FREQ=WEEKLY;BYDAY=MO",
      "SUMMARY:" + icsEsc("내 제목 주간 생존 점검 — 저장 " + state.saved.length + "개"),
      "DESCRIPTION:" + icsEsc("매주 월요일 09:10 새 측정 주 스냅샷이 들어오면 저장한 제목의 1주 생존율·유통기한을 다시 계산합니다. " + (titles ? "저장한 제목: " + titles : "저장한 제목이 없으면 먼저 제목 3안의 ‘제목 저장’을 누르세요.") + " 데이터: GenRank.com · https://ai-reads.pages.dev/"),
      "URL:https://ai-reads.pages.dev/",
      "BEGIN:VALARM", "TRIGGER:-PT0M", "ACTION:DISPLAY", "DESCRIPTION:" + icsEsc("새 측정 주 — 저장한 내 제목 주간 생존 점검"), "END:VALARM",
      "END:VEVENT", "END:VCALENDAR"];
    var blob = new Blob([lines.map(icsFold).join("\r\n") + "\r\n"], { type: "text/calendar;charset=utf-8" });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "ai-reads-weekly-check.ics";
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); if (a.parentNode) a.parentNode.removeChild(a); }, 600);
    toast("매주 월요일 09:00 주간 생존 점검 캘린더(.ics)를 내려받았습니다");
  }

  /* ───────────────────────── 저장(localStorage) ───────────────────────── */
  function loadSaved() {
    try { var j = JSON.parse(localStorage.getItem(STORE_KEY) || "{}"); return Array.isArray(j.saved) ? j.saved : []; } catch (e) { return []; }
  }
  function persistSaved() { try { localStorage.setItem(STORE_KEY, JSON.stringify({ saved: state.saved })); } catch (e) { /* 저장소 막힘은 무시 */ } }
  function isSaved(title) { return state.saved.some(function (s) { return s.title === title; }); }

  /* ───────────────────────── 새 주 감지: 매번 /data/lifespan.json 을 no-store 로 다시 읽어
     localStorage(ai-reads-seen-week-v1)에 마지막으로 본 측정 주와 비교한다. 새 주가 열렸으면
     저장한 제목의 생존율·유통기한을 다시 계산하고 화면에 ‘새 측정 주’ 띠를 띄운다. */
  function refreshLifespan() {
    return fetch("/data/lifespan.json", { cache: "no-store" })
      .then(function (r) { if (!r.ok) throw new Error("no lifespan"); return r.json(); })
      .then(function (j) {
        if (!j || !j.week_start) return;
        var seen = null; try { seen = localStorage.getItem(WEEK_KEY); } catch (e) { /* 무시 */ }
        state.lifespanPrevWeek = seen;
        state.lifespanFresh = !!(seen && seen !== j.week_start);
        state.lifespan = j;
        try { localStorage.setItem(WEEK_KEY, j.week_start); } catch (e) { /* 무시 */ }
        if (state.snap) { state.ideas = buildIdeas(); render(); }
        if (state.lifespanFresh) toast("새 측정 주 " + j.week_start + " 반영 — 유통기한을 다시 찍었습니다");
      })
      .catch(function () { /* 실패하면 부트에 들어 있는 이번 주 lifespan 으로 계속 */ });
  }

  /* ───────────────────────── 데이터 → 파생값 ───────────────────────── */
  function titlesOf(snap) {
    var out = [];
    var doms = (snap && snap.citations && snap.citations.domains) || [];
    doms.forEach(function (d) {
      (d.urls || []).forEach(function (u) {
        var t = decodeEnt((u.title || "").trim()).trim();
        if (!t) return;
        out.push({ title: t, url: u.url || "", domain: d.domain || "", type: d.type || "other", responses: u.responses || 0, models: d.models || 0 });
      });
    });
    out.sort(function (a, b) { return (b.responses - a.responses) || (b.models - a.models) || a.title.localeCompare(b.title); });
    return out;
  }
  function matchIds(title) {
    var ids = [];
    GRAM.forEach(function (g) { if (g.rx.test(title)) ids.push(g.id); });
    return ids;
  }
  function countPatterns(titles) {
    var c = {};
    GRAM.forEach(function (g) { c[g.id] = 0; });
    titles.forEach(function (t) { GRAM.forEach(function (g) { if (g.rx.test(t.title)) c[g.id]++; }); });
    return c;
  }
  function newThisWeek(snap, titles) {
    var prev = (snap.prev_citations && snap.prev_citations.domains) || [];
    if (!prev.length) return null;
    var set = {};
    prev.forEach(function (d) { (d.urls || []).forEach(function (u) { if ((u.title || "").trim()) set[u.url || u.title] = 1; }); });
    var added = 0, kept = 0;
    titles.forEach(function (t) { if (set[t.url || t.title]) kept++; else added++; });
    return { added: added, kept: kept };
  }
  /* ───────────────────────── 제목 수명 (lifespan.json — 여러 측정 주 추적) ───────────────────────── */
  function life() { return state.lifespan || (BOOT && BOOT.lifespan) || null; }
  function gramSurv(id) {
    var l = life(); if (!l || !l.grammar) return null;
    for (var i = 0; i < l.grammar.length; i++) if (l.grammar[i].id === id) return l.grammar[i];
    return null;
  }
  function ideLifePct(it) {
    var l = life(); if (!l) return null;
    if (it && it.title && l.model) {
      var mp = predictPct(it.title, it.ch || state.channel);
      if (mp != null) return mp;
    }
    return gramAvgPct(it && it.match);
  }
  /* 문법별 1주 생존율 단순 평균 — 모델이 없을 때의 대체값과 문법 안내 문구에 쓴다 */
  function gramAvgPct(match) {
    var l = life(); if (!l) return null;
    var ids = (match || []).filter(function (id) { return id !== "num"; });
    if (!ids.length) ids = (match || []);
    var vals = ids.map(function (id) { var g = gramSurv(id); return g ? g.survPct : null; }).filter(function (v) { return v != null; });
    if (!vals.length) return l.pool ? l.pool.survPct : null;
    var sum = 0; vals.forEach(function (v) { sum += v; });
    return Math.round(sum / vals.length * 10) / 10;
  }

  /* ───────────────────────── 올릴 곳(출처 유형) · 수명 예측 모델 · 유통기한 도장 ─────────────────────────
     lifespan.json 의 model(로지스틱 주효과: 문법 7 + 숫자 + 길이 구간 + 올릴 곳 8종)을 그대로 계산한다.
     p = 1 / (1 + e^-z)  →  1주 생존율, 예상 수명 = 7 / (1 - p)일, 유통기한 = 오늘 + 예상 수명. */
  var CH_ORDER = ["portal", "social", "community", "directory", "media", "shopping"];
  var CH_SHORT = { portal: "포털·블로그", social: "유튜브·인스타", community: "커뮤니티·카페", directory: "지도·앱스토어", media: "언론 매체", shopping: "쇼핑", public: "공공기관", other: "기업·기타" };
  function chRow(id) {
    var l = life(); var bt = (l && l.byType) || [];
    for (var i = 0; i < bt.length; i++) if (bt[i].id === id) return bt[i];
    return null;
  }
  function chLabel(id) { var r = chRow(id); return CH_SHORT[id] || (r && r.label) || String(id || ""); }
  function chChips() {
    return CH_ORDER.map(function (id) { return chRow(id); }).filter(function (x) { return !!x; });
  }
  /* 그 유형에서 표본이 가장 큰 도메인 — 예: portal → blog.naver.com 32.8%, community → cafe.naver.com 0% */
  function chDomainHint(id) {
    var l = life(); var td = (l && l.topDomains) || []; var pick = null;
    for (var i = 0; i < td.length; i++) if (td[i].type === id && (!pick || td[i].n > pick.n)) pick = td[i];
    return pick;
  }
  function predictPct(title, ch) {
    var l = life(); var m = l && l.model && l.model.coef;
    if (!m) return null;
    var t = String(title || "").trim(); if (!t) return null;
    var z = m.intercept || 0;
    for (var i = 0; i < GRAM.length; i++) { if (GRAM[i].rx.test(t)) z += (m[GRAM[i].id] || 0); }
    var L = t.length;
    if (L < 20) z += m.len_lt20 || 0;
    else if (L >= 60) z += m.len_60p || 0;
    else if (L >= 40) z += m.len_40_59 || 0;
    else if (L >= 30) z += m.len_30_39 || 0;
    ch = ch || state.channel || "portal";
    if (ch !== "other") z += (m[ch] || 0);
    if (z > 30) return 99.9; if (z < -30) return 0;
    return Math.round(1000 / (1 + Math.exp(-z))) / 10;
  }
  /* 유통기한 도장 — 오늘(KST) 발행 기준 예상 날짜와 수명(일). opts.href 가 있으면 도장을 누르면 그 제목의 생존 확인서(/life/)가 열린다 */
  function lifeURL(title, ch) {
    return "/life/?t=" + encodeURIComponent(String(title || "").trim()) + "&ch=" + encodeURIComponent(ch || state.channel || "portal");
  }
  function stampHTML(p, opts) {
    if (p == null) return "";
    opts = opts || {};
    var ex = expiryISO(p); if (!ex) return "";
    var days = lifeDaysOf(p);
    var chNote = opts.ch ? ' · ' + chLabel(opts.ch) : '';
    var inner = '<span class="stamp-k">AI 인용 유통기한' + esc(chNote) + (opts.href ? '↗' : '') + '</span><b class="stamp-d">' + esc(ex) + '</b>';
    var stamp = opts.href
      ? '<a class="stamp stamp-link" href="' + esc(opts.href) + '" target="_blank" rel="noopener" title="누르면 이 제목의 제목 생존 확인서(5주 수명 시계·실제 장수 사례)가 열립니다">' + inner + '</a>'
      : '<span class="stamp" title="오늘 발행하면 예상 유통기한 — 1주 생존율을 7/(1-p)일로 환산">' + inner + '</span>';
    return stamp
      + (opts.noSide ? '' : '<span class="stamp-side"><b class="stamp-days">수명 ' + days + '일</b><span class="stamp-sub">1주 생존 ' + p + '% · ' + lifeGrade(p) + '</span></span>');
  }
  function lifeGrade(p) {
    if (p == null) return "";
    var base = (life() && life().pool && life().pool.survPct) || 28.2;
    if (p >= base * 1.25) return "장수형";
    if (p >= base) return "보통";
    return "단명형";
  }
  /* 1주 생존율(%) → 예상 수명(일). 매주 생존율이 같다고 볼 때의 기대 수명 = 1/(1-p)주 × 7일 (lifespan.py life_days 와 같은 식) */
  function lifeDaysOf(p) {
    if (p == null || !isFinite(p) || p >= 100) return null;
    return Math.round(7 / (1 - p / 100) * 10) / 10;
  }
  /* 오늘 발행했다고 보면 ‘예상 유통기한’이 며칠인지 — 오늘(KST) + 예상 수명(일), 반올림 */
  function expiryISO(p) {
    var d = lifeDaysOf(p);
    if (d == null) return "";
    var k = new Date(Date.now() + 9 * 3600 * 1000);
    var base = Date.UTC(k.getUTCFullYear(), k.getUTCMonth(), k.getUTCDate());
    return new Date(base + Math.round(d) * 86400000).toISOString().slice(0, 10);
  }
  function dedupeTitle(t) {
    var seen = {};
    var parts = String(t).split(/\s+/).filter(function (w) {
      var k = w.replace(/[^가-힣A-Za-z]/g, "");
      if (/^(추천|후기|순위|비교|가격|정리|가이드|최신)$/.test(k)) { if (seen[k]) return false; seen[k] = 1; }
      return true;
    });
    return parts.join(" ");
  }

  function exampleFor(id, used) {
    function pick(skip) {
      var cand = state.titles.filter(function (t) { return (!id || matchIds(t.title).indexOf(id) >= 0) && !(skip && skip[t.url]); });
      cand.sort(function (a, b) { return (b.responses - a.responses) || (b.models - a.models); });
      return cand[0] || null;
    }
    var first = pick(used);
    if (first) return first;
    return pick(null) || exampleFor(null, used);
  }
  function buildIdeas() {
    var kw = (state.kw || "").trim() || (state.snap && state.snap.name) || "";
    var order = PATTERNS.filter(function (p) { return (state.counts[p.id] || 0) > 0; })
      .sort(function (a, b) { return (state.counts[b.id] || 0) - (state.counts[a.id] || 0); });
    if (!order.length) return [];
    var n = order.length;
    var out = [];
    var used = {};
    for (var i = 0; i < 3; i++) {
      var p = order[(i + state.round) % n];
      var tpls = p.tpl(kw);
      var t = dedupeTitle(tpls[(state.round + i) % tpls.length]);
      var ex = exampleFor(p.id, used);
      if (ex) used[ex.url] = 1;
      out.push({ pattern: p.id, title: t, match: matchIds(t), example: ex });
    }
    // 사람 검색어(네이버 자동완성)를 제목 3안에 실제로 결합 — AI 인용 문법과 겹치는 검색어를 첫 안으로
    var sug = (state.sug && state.sug.q === kw && state.sug.suggestions) || [];
    var matched = sug.filter(function (s) { return s && s.length <= 30 && s !== kw && (!kw || s.indexOf(kw) >= 0) && matchIds(s).length > 0; });
    if (!matched.length) matched = sug.filter(function (s) { return s && s.length <= 30 && s !== kw && kw && s.indexOf(kw) >= 0; });
    if (matched.length) {
      var pick = matched[state.round % matched.length];
      var pids = matchIds(pick);
      var pg = null;
      for (var k = 0; k < PATTERNS.length; k++) { if (pids.indexOf(PATTERNS[k].id) >= 0) { pg = PATTERNS[k]; break; } }
      var exs = pg ? exampleFor(pg.id, used) : exampleFor(null, used);
      if (exs) used[exs.url] = 1;
      out = [{ pattern: pg ? pg.id : 'sug', sug: pick, title: pick, match: pids, example: exs }].concat(out.slice(0, 2));
    }
    return out;
  }
  function qTitleList(qr) {
    var map = {}, order = [];
    ((qr && qr.data && qr.data.responses) || []).forEach(function (r) {
      (r.citations || []).forEach(function (c) {
        var k = c.url || c.title || c.domain;
        if (!map[k]) { map[k] = { title: decodeEnt((c.title || "").trim()).trim() || c.domain || k, url: c.url || "", domain: c.domain || "", models: [] }; order.push(k); }
        if (map[k].models.indexOf(r.model_id) < 0) map[k].models.push(r.model_id);
      });
    });
    return order.map(function (k) { return map[k]; });
  }
  function qEmptyModels(qr) {
    return ((qr && qr.data && qr.data.responses) || []).filter(function (r) { return !(r.citations || []).length; }).map(function (r) { return r.model_id; });
  }

  /* 질문별 ‘함께 인용’ — 한 제목을 두 곳 이상 AI가 인용했는지 (question_results 실응답에서 계산) */
  function ovOf(qr) {
    var m = {};
    ((qr && qr.data && qr.data.responses) || []).forEach(function (r) {
      (r.citations || []).forEach(function (c) {
        var k = c.url || c.title || c.domain;
        if (!m[k]) m[k] = {};
        m[k][r.model_id] = 1;
      });
    });
    var keys = Object.keys(m);
    var shared = keys.filter(function (k) { return Object.keys(m[k]).length >= 2; }).length;
    return { n: keys.length, shared: shared };
  }
  function overlapInfo(snap) {
    var qrs = (snap && snap.question_results) || [];
    if (!qrs.length) return null;
    var total = { n: 0, shared: 0, best: null };
    qrs.forEach(function (q) {
      var o = ovOf(q);
      total.n += o.n; total.shared += o.shared;
      var r = o.n ? o.shared / o.n : 0;
      if (!total.best || r > total.best.r) total.best = { n: o.n, shared: o.shared, r: r };
    });
    total.pct = total.n ? Math.round(total.shared / total.n * 100) : 0;
    total.q = qrs.length;
    return total;
  }

  /* ───────────────────────── 상태 반영 ───────────────────────── */
  function applySnap(snap, source, reset) {
    state.snap = snap;
    state.source = source || state.source;
    state.err = null;
    var prevKey = state.key;
    state.key = snap.key || state.key;
    if (reset || prevKey !== state.key || !state.kw) { state.kw = snap.name || ""; state.round = 0; state.filter = "all"; state.qslug = null; state.cardI = 0; }
    state.titles = titlesOf(snap);
    state.counts = countPatterns(state.titles);
    state.newInfo = newThisWeek(snap, state.titles);
    var qrs = snap.question_results || [];
    if (!state.qslug || !qrs.some(function (q) { return q.slug === state.qslug; })) state.qslug = qrs.length ? qrs[0].slug : null;
    state.ideas = buildIdeas();
    render();
    refreshSuggest();
  }

  /* ───────────────────────── 렌더 ───────────────────────── */
  function renderChrome() {
    var snap = state.snap;
    var meta = (BOOT && BOOT.meta) || {};
    var latest = meta.latest || {};
    var week = snap ? snap.week_start : (latest.week_start || "");
    var wk = snap && snap.week_start ? isoWeek(snap.week_start) : "";
    if ($("issueDate")) $("issueDate").textContent = wk ? wk + " · " + week + "" : "";
    if ($("footWeek")) $("footWeek").textContent = week || "—";
    var method = (snap && snap.citations && snap.citations.meta && snap.citations.meta.methodology_version) || meta.methodology_version || "";
    var qn = snap && snap.questions && snap.questions.total != null ? snap.questions.total : (snap && snap.questions ? (snap.questions.questions || []).length : null);
    var nm = nextMeasure();
    $("weekline").innerHTML = '출처: <a class="week-src" href="' + GRQ + '" target="_blank" rel="noopener"><b>GenRank.com</b></a> · 측정 주 <b>' + esc(week) + ' (일)</b>' + '<span class="wl-opt">' + (method ? ' · 방법론 v' + esc(method) : '') + (qn != null ? ' · 질문 ' + qn + '개' : '') + ' · 완료 ' + esc(fmtKST(latest.completed_at)) + ' KST' + '</span>'
      + ' · <span class="week-next">다음 새 측정 주 ' + esc(nm.iso) + '까지 D-' + nm.d + '</span>'
      + '<span class="wl-opt"> · <a class="week-feed" href="webcal://ai-reads.pages.dev/feed.ics">주간 수명 알림 구독</a></span>'
      + '<span class="wl-opt"> · <a class="week-feed" href="https://github.com/jinha4826-ship-it/ai-reads/blob/main/.github/workflows/snapshot.yml" target="_blank" rel="noopener">매주 월요일 09:10 자동 갱신(snapshot.yml) ↗</a></span>';
    // 대표 카테고리 칩
    var reps = (BOOT && BOOT.reps) || [];
    var html = reps.map(function (r) {
      return '<button type="button" class="chip' + (r.key === state.key ? ' on' : '') + '" data-cat="' + esc(r.key) + '">' + esc(r.name) + '</button>';
    }).join("");
    var rc = $("repChips");
    if (rc) rc.innerHTML = html;
  }

  /* 카테고리 고르기 — 제목 3안 아래에 둔다(첫 화면은 주제어 입력·제목 3안이 먼저) */
  function pickerHTML() {
    var reps = (BOOT && BOOT.reps) || [];
    var chips = reps.map(function (r) {
      return '<button type="button" class="chip' + (r.key === state.key ? ' on' : '') + '" data-cat="' + esc(r.key) + '">' + esc(r.name) + '</button>';
    }).join("");
    var cur = state.snap && state.snap.name ? state.snap.name : state.key;
    return '<nav class="picker" id="picker" aria-label="카테고리 바꾸기">'
      + '<p class="picker-kicker">카테고리 바꾸기 — 대표 6개 · 지금 <b>' + esc(cur) + '</b> · 622개 검색</p>'
      + '<div class="chips" id="repChips">' + chips + '</div>'
      + '<div class="search"><input id="catSearch" type="search" placeholder="622개 카테고리 이름으로 검색" aria-label="카테고리 검색" autocomplete="off">'
      + '<div id="searchResults" class="search-results" role="listbox"></div></div>'
      + '</nav>';
  }

  function render() {
    var root = $("result");
    if (!state.snap) {
      if (state.err) {
        root.innerHTML = '<section class="empty"><p class="kicker">불러오지 못했습니다</p><h2>이 카테고리의 데이터를 불러오지 못했습니다.</h2><p>' + esc(state.err) + '</p><button type="button" class="btn-line" data-act="retry">다시 시도</button></section>' + pickerHTML();
      }
      return;
    }
    var snap = state.snap;
    var week = snap.week_start || "";
    var name = snap.name || state.key;
    var total = state.titles.length;
    var hasData = !!(snap.citations && (snap.citations.domains || []).length);
    if (!hasData || !total) { root.innerHTML = emptyHTML(name, week) + pickerHTML(); return; }

    /* 첫 화면 순서: 01 내 제목 짓기(주제어 입력 → 제목 3안 → 복사·캘린더·저장·1면 카드) → 저장한 제목 → 카테고리 바꾸기 → 02 이번 주 1면(실측 발견 4건) → 03 인용 제목 수치 → 04 질문별 → 05 1면 카드 → 06 문법 → 07 인용 제목 전체 */
    root.innerHTML = labHTML() + savedHTML() + pickerHTML() + '<div id="frontbox" class="frontwrap">' + frontHTML() + '</div>' + heroHTML(snap, name, week, total) + questionsHTML() + cardHTML() + gramHTML(total) + titlesHTML(total) + rawHTML(total) + srcLinksHTML(snap, name);
    renderChrome();
    if (window.requestAnimationFrame) window.requestAnimationFrame(redrawCard); else redrawCard();
  }

  function heroHTML(snap, name, week, total) {
    var c = state.counts;
    var numPct = pct(c.num, total);
    var yearPct = pct(c.year, total);
    var ni = state.newInfo;
    var top = state.titles[0];
    var prevWeek = snap.prev_week_start || (snap.prev_citations && snap.prev_citations.week_start) || "";
    return '<section class="hero" data-cat="' + esc(state.key) + '">'
      + '<p class="kicker">03 — 이번 주 인용 제목</p>'
      + '<div class="hero-head"><h2 class="cat-name">' + esc(name) + '</h2>'
      + '<a class="cat-link" href="' + GRQ + '/c/' + esc(state.key) + '" target="_blank" rel="noopener">GenRank.com 카테고리 에디션 ↗</a></div>'
      + '<p class="hero-lede">이번 주 6개 AI가 인용한 페이지 가운데 <b>제목이 있는 ' + total + '개</b>를 모았습니다. '
      + '그중 <b>' + c.num + '개(' + numPct + '%)</b>에 숫자가, <b>' + c.year + '개(' + yearPct + '%)</b>에 연도나 ‘최신’이 들어 있습니다.</p>'
      + '<dl class="stats">'
      + '<div><dt>인용 제목</dt><dd>' + total + '</dd></div>'
      + '<div><dt>숫자 든 제목</dt><dd>' + numPct + '<span>%</span></dd></div>'
      + '<div><dt>연도·최신</dt><dd>' + yearPct + '<span>%</span></dd></div>'
      + '<div><dt>이번 주 새 제목</dt><dd>' + (ni ? ni.added : '—') + '</dd></div>'
      + '</dl>'
      + '<p class="hero-week">측정 주 <b>' + esc(week) + ' (일)</b>' + (prevWeek ? ' · 지난주 ' + esc(prevWeek) + ' 대비 새 제목 ' + (ni ? ni.added + '개 · 유지 ' + ni.kept + '개' : '—') : '') + staleNote(week) + '</p>'
      + '<p class="hero-next">' + esc(nextMeasureText()) + ' — 저장한 제목의 문법 개수가 그때 바뀝니다.</p>'
      + (top ? '<p class="hero-top">가장 많이 인용된 제목 — “' + esc(top.title) + '” <cite>' + esc(top.domain) + ' · 인용 답변 ' + top.responses + '</cite></p>' : '')
      + (function () { var ov = overlapInfo(snap); if (!ov) return ''; var ni = state.newInfo; return '<p class="hero-find"><span class="find-tag">이 카테고리 발견</span>질문 ' + ov.q + '개에서 6개 AI가 인용한 제목 ' + ov.n + '개 가운데 <b>' + (ov.n - ov.shared) + '개(' + (100 - ov.pct) + '%)는 단 한 AI만 인용</b>했습니다. 가장 겹친 질문에서도 ' + ov.best.n + '개 중 ' + ov.best.shared + '개만 함께 인용됐고' + (ni ? ', 이번 주 인용 제목 ' + state.titles.length + '개 중 ' + ni.added + '개(' + pct(ni.added, state.titles.length) + '%)는 지난주에 없던 새 제목' : '') + '입니다.</p>'; })()
      + '</section>';
  }

  /* ───────────────────────── 주간 뉴스급 발견 · 제목 생사 확인(부고·장수) — lifespan.json news/weekly/longest ───────────────────────── */
  function bignewsHTML(l) {
    var nw = l && l.news; if (!nw || !nw.zero) return '';
    var z = nw.zero, bl = nw.blog, tp = nw.top, yt = nw.youtube, ig = nw.instagram;
    var gurl = GRQ + '/c/' + encodeURIComponent(z.cat || 'software-social-dating');
    var cmp = [];
    if (tp) cmp.push(esc(tp.label) + ' ' + tp.n + '개 중 ' + tp.kept + '개(' + tp.survPct + '%)');
    if (yt) cmp.push(esc(yt.label) + ' ' + yt.n + '개 중 ' + yt.kept + '개(' + yt.survPct + '%)');
    if (ig) cmp.push(esc(ig.label) + ' ' + ig.n + '개 중 ' + ig.kept + '개(' + ig.survPct + '%)');
    return '<div class="bignews" aria-label="이번 주 뉴스급 발견">'
      + '<p class="bn-k"><span class="bn-tag">이번 주 뉴스급 발견</span>측정 주 ' + esc(l.week_start) + ' · 대표 ' + l.categories + '개 카테고리 · 주 경계 ' + nw.windows + '번 풀링(직전 주 인용 제목 ' + fmtN(nw.sample) + '개 추적)</p>'
      + '<p class="bn-line">' + esc(z.label) + '(<b>' + esc(z.domain) + '</b>)에서 AI가 인용한 제목 <b>' + z.n + '개</b> — 다음 주에 남은 건 <span class="bn-zero">' + z.kept + '개</span></p>'
      + '<p class="bn-sub">같은 네이버라도 ' + (bl ? '<b>' + esc(bl.label) + ' ' + bl.n + '개 중 ' + bl.kept + '개(' + bl.survPct + '%)</b>' : '') + '는 다음 주에도 남았다. ' + cmp.join(' · ') + '. — <a href="' + gurl + '" target="_blank" rel="noopener">GenRank.com ‘' + esc(z.catName || z.cat) + '’ 에디션 ' + esc(l.week_start) + ' ↗</a></p>'
      + '<p class="bn-note">도메인별 비교 — 같은 URL이 직전 주 인용 목록과 다음 주 인용 목록에 모두 있으면 생존(표본 30개 이상 도메인) · 풀링 직전 주 제목 ' + fmtN(nw.sample) + '개 · 원시값은 아래 ‘API 원시값 보기’ [뉴스급].</p>'
      + '</div>';
  }

  /* ───────────────────────── 채널별 제목 반감기 · 5주 생존 프로필 — lifespan.json halfLife / fiveWeekProfile ───────────────────────── */
  function halfLifeHTML(l) {
    var hl = l && l.halfLife; if (!hl || !hl.types) return '';
    var rows = hl.types.filter(function (t) { return t.halfDays && t.n >= 30; });
    if (rows.length < 3) return '';
    var maxD = 0; rows.forEach(function (t) { if (t.halfDays > maxD) maxD = t.halfDays; });
    var fp = l.fiveWeekProfile || null;
    var soc = null, med = null;
    (fp && fp.byType || []).forEach(function (t) { if (t.id === 'social') soc = t; });
    rows.forEach(function (t) { if (t.id === 'media') med = t; });
    var bars = rows.map(function (t) {
      var w = Math.max(6, Math.round(t.halfDays / maxD * 100));
      return '<li' + (t.id === 'social' ? ' class="hl-first"' : '') + '><span class="hl-name">' + esc(t.label) + '</span><span class="hl-bar"><i style="width:' + w + '%"></i></span><b class="hl-d">' + t.halfDays + '일</b><span class="hl-s">' + t.survPct + '%</span></li>';
    }).join('');
    return '<div class="halflife" aria-label="채널별 제목 반감기">'
      + '<p class="death-h"><b class="death-t">채널별 제목 반감기</b>제목의 절반이 인용 목록에서 사라지는 날 — 유튜브·인스타그램 <b>' + (rows[0] ? rows[0].halfDays : '—') + '일</b> · 포털·블로그 <b>' + (chRow('portal') && chRow('portal').halfDays ? chRow('portal').halfDays : '—') + '일</b>' + (med ? ' · 언론 매체 <b>' + med.halfDays + '일</b>' : '') + ' · 전체 평균 <b>' + hl.pool + '일</b></p>'
      + '<ol class="hl-bars">' + bars + '</ol>'
      + (fp && fp.n ? '<p class="hl-five"><b>5주 내내 AI가 인용한 제목 ' + fp.n + '개</b>(' + esc(fp.from) + ' 코호트 ' + fmtN(fp.of) + '개 중 ' + fp.pct + '%) 중 <b class="hl-zero">유튜브·인스타그램 ' + (soc ? soc.n : 0) + '개</b>(코호트 ' + (soc ? soc.baseN : '—') + '개 중 ' + (soc ? soc.basePct : '—') + '%) · 60자 이상 ' + (fp.len60 ? fp.len60.n : 0) + '개 · 첫 주에 AI 답변 2개 이상이 인용 ' + (fp.resp2 ? fp.resp2.pct + '%(전체 ' + fp.resp2.basePct + '%)' : '—') + ' · 3개 이상 ' + (fp.resp3 ? fp.resp3.pct + '%(전체 ' + fp.resp3.basePct + '%)' : '—') + '</p>' : '')
      + '<p class="hl-note">반감기(일) = 7 × ln 2 ÷ ln(1 ÷ 1주 생존율) — 매주 같은 확률이면 제목의 절반이 사라지는 데 걸리는 날(기하분포 근사) · 출처 유형별 1주 생존율(풀링 ' + fmtN(l.pool ? l.pool.prev : 0) + '개) · 표본 30개 이상 유형만 · 원시값은 아래 ‘API 원시값 보기’ [반감기] · <a href="' + GRQ + '" target="_blank" rel="noopener">GenRank.com 한국어 지수 ↗</a>.</p>'
      + '</div>';
  }

  function obitHTML(l) {
    var wk = l && l.weekly; if (!wk || !wk.died || !wk.died.length) return '';
    function li(r) {
      var t = r.title.length > 84 ? r.title.slice(0, 82) + '…' : r.title;
      var link = r.url ? '<a href="' + esc(r.url) + '" target="_blank" rel="noopener nofollow">' + esc(t) + '</a>' : esc(t);
      return '<li>' + link + '<span class="obit-m">' + esc(r.domain) + ' · ' + esc(r.typeLabel) + ' · ' + esc(r.cat) + ' · 인용 답변 ' + r.responses + '개 · 홀드아웃 예측 ' + r.predPct + '%'
        + ' · <a href="' + GRQ + '/c/' + esc(r.key) + '" target="_blank" rel="noopener">GenRank.com ↗</a></span></li>';
    }
    var lf = l.fiveWeek || {}, lg = l.longest || {};
    var longOne = (lg.titles && lg.titles.length) ? lg.titles[0] : null;
    var surp = wk.surprise || null;
    var nwN = (lg.weeks || []).length || 5;
    return '<div class="obit" aria-label="이번 주 제목 생사 확인 — 부고와 장수">'
      + '<p class="obit-k"><b class="death-t">주간 제목 생사 확인</b>최신 측정 주 ' + esc(wk.window.from) + ' → ' + esc(wk.window.to) + ' — 직전 주 인용 제목 ' + fmtN(wk.n) + '개 중 이번 주에도 남은 제목 <b>' + fmtN(wk.kept) + '개(' + wk.survPct + '%)</b> · 사라진 제목 <b>' + fmtN(wk.diedN) + '개</b> · ' + nwN + '주 내내 남은 제목 <b>' + (lf.kept != null ? lf.kept : '—') + '개(' + (lf.survPct != null ? lf.survPct : '—') + '%)</b></p>'
      + '<div class="obit-grid">'
      + '<div class="obit-col obit-died"><h4 class="obit-h">부고 — 이번 주 인용 목록에서 사라진 제목</h4><ol>' + wk.died.map(li).join('') + '</ol></div>'
      + '<div class="obit-col obit-lived"><h4 class="obit-h">장수 — 이번 주에도 남은 제목</h4><ol>' + wk.survived.map(li).join('') + '</ol>'
      + (surp ? '<p class="obit-surp"><b>예상 밖 생존</b> — “' + esc(surp.title) + '” <span>' + esc(surp.domain) + ' · ' + esc(surp.typeLabel) + ' · 인용 답변 ' + surp.responses + '개 · 모델 예측 ' + surp.predPct + '%였는데 살아남음</span></p>' : '')
      + (longOne ? '<p class="obit-long"><b>' + nwN + '주 내내 인용된 ' + (lf.kept != null ? lf.kept : '—') + '개 중</b> — “' + esc(longOne.title) + '” <span>' + esc(longOne.domain) + ' · 인용 답변 ' + longOne.responses + '개 · ' + esc(longOne.cat) + '</span></p>' : '')
      + '</div></div>'
      + '<p class="obit-note">홀드아웃 모델 예측은 최신 주를 빼고 적합한 모델(model.holdout.coef)로 계산한 값 — 예측이 높아도 사라지고 낮아도 남습니다. 이 리포트는 매주 월요일 09:10 새 측정 주 스냅샷(snapshot.yml)이 들어오면 통째로 바뀝니다 — 다음 회차 <b>' + esc(nextMeasure().iso) + '</b> · <a href="/feed.xml">주간 리포트 RSS</a> · <a href="webcal://ai-reads.pages.dev/feed.ics">주간 수명 캘린더 구독</a> · <a href="/feed.xml">feed.xml 내려받기</a></p>'
      + '</div>';
  }

  /* ───────────────────────── 01 이번 주 1면 — 교차 카테고리 실측 발견 (findings.json) ───────────────────────── */
  function frontHTML() {
    var f = state.findings;
    var l = life();
    if (!f || !f.overlap || !f.churn || !f.sources || !l || !l.pool) return '';
    var o = f.overlap, ch = f.churn, s = f.sources, g = s.googleOverview, bn = s.blogNaver;
    var dist = o.dist || {};
    var top4 = (o.top && o.top.length) ? o.top[0] : null;
    var otherRange = (s.otherMinPct != null ? s.otherMinPct + '~' + s.otherMaxPct + '%' : '');
    var bnZero = bn ? bn.zeroLabels.join('·') : '';
    var bnNonzero = bn ? bn.nonzero.map(function (x) { return x.label + ' ' + fmtN(x.responses); }).join(' · ') : '';
    var live = state.sourcesSource === 'api' ? ' · 원본 API 응답(/api/sources)으로 방금 다시 계산' : '';
    var p = l.pool, lt = l.latest, tw = l.twoWeek || {}, th = l.threeWeek || {};
    var gram = {}; (l.grammar || []).forEach(function (x) { gram[x.id] = x; });
    var bt = {}; (l.byType || []).forEach(function (x) { bt[x.id] = x; });
    var yr = gram.year || {}, cm = gram.cmp || {}, gd = gram.guide || {}, rv = gram.rev || {}, rc = gram.rec || {}, pr = gram.price || {}, qq = gram.q || {};
    var lens = l.length || [];
    var len20 = lens[1] || {}, len30 = lens[2] || {}, len40 = lens[3] || {}, len60 = lens[4] || {};
    var resps = l.responses || [];
    var r1 = resps[0] || {}, r2 = resps[1] || {}, r3 = resps[2] || {};
    var raw = [];
    raw.push('[수명 1] 1주 생존(풀링) — 주 경계 ' + (l.windows || []).map(function (w) { return w.from + '→' + w.to; }).join(', '));
    raw.push('  직전 주 제목 ' + p.prev + ' · 다음 주에도 인용 ' + p.kept + ' (' + p.survPct + '%) · 사라짐 ' + p.dropped + ' (' + p.droppedPct + '%) · 예상 수명 ' + (p.lifeDays != null ? p.lifeDays + '일' : '—') + ' [= 7/(1-' + p.survPct + '/100)]');
    raw.push('  최신 주(' + l.latestWindow.from + '→' + l.latestWindow.to + ') — ' + lt.prev + ' → ' + lt.kept + ' (' + lt.survPct + '%)');
    raw.push('  API: GET /categories/{key}/citations?language=ko&limit=50&urls=10&week={week} — ' + (l.weeks || []).length + '개 주(' + (l.weeks || []).join('·') + ') × 대표 ' + l.categories + '개 카테고리 · 같은 URL이 직전 주와 다음 주 목록에 모두 있으면 생존');
    raw.push('[수명 2] 문법별 1주 생존(풀링) — ' + (l.grammar || []).map(function (x) { return x.label + ' ' + x.kept + '/' + x.n + ' (' + x.survPct + '%) · 최신 주 ' + x.latestSurvPct + '%'; }).join(' · '));
    raw.push('[수명 3] 길이별 — ' + lens.map(function (x) { return x.label + ' ' + x.kept + '/' + x.n + ' (' + x.survPct + '%, ' + lifeDaysOf(x.survPct) + '일)'; }).join(' · '));
    raw.push('[수명 4] 직전 주 인용 답변 수별 — ' + resps.map(function (x) { return x.label + ' ' + x.kept + '/' + x.n + ' (' + x.survPct + '%, ' + lifeDaysOf(x.survPct) + '일)'; }).join(' · '));
    raw.push('[수명 4b] 인용 문법 겹침 수별(숫자 제외 7가지 문법) — ' + (l.grammarCount || []).map(function (x) { return x.label + ' ' + x.kept + '/' + x.n + ' (' + x.survPct + '%, ' + lifeDaysOf(x.survPct) + '일)'; }).join(' · '));
    raw.push('  예상 수명(일) = 7 / (1 - 1주 생존율) — 측정이 1주 단위라 매주 생존율이 같다고 볼 때의 기댓값(기하분포)이며, 관측 1주 생존율을 일 단위로 환산한 근사치');
    var fw = l.fourWeek || {}, fi = l.fiveWeek || {};
    raw.push('[수명 5] 2주 뒤에도 인용(' + (tw.spans || []).map(function (x) { return x.from + '→' + x.to; }).join(', ') + ') ' + (tw.kept || '') + '/' + (tw.prev || '') + ' (' + (tw.survPct || '') + '%) · 3주 연속 ' + (th.kept || '') + '/' + (th.prev || '') + ' (' + (th.survPct || '') + '%)' + (fw.kept ? ' · 4주 연속 ' + fw.kept + '/' + fw.prev + ' (' + fw.survPct + '%)' : '') + (fi.kept ? ' · 5주 연속 ' + fi.kept + '/' + fi.prev + ' (' + fi.survPct + '%)' : ''));
    raw.push('[수명 6] 출처 유형별(citations domains[].type) — ' + (l.byType || []).map(function (x) { return x.label + ' ' + x.kept + '/' + x.n + ' (' + x.survPct + '%)'; }).join(' · '));
    raw.push('  도메인(표본 20개 이상) — ' + (l.topDomains || []).map(function (x) { return x.domain + ' ' + x.kept + '/' + x.n + ' (' + x.survPct + '%)'; }).join(' · '));
    if (l.deathCurve) {
      raw.push('[수명 7] 사망 곡선 — ' + (l.deathCurve.cohorts || []).map(function (c) { return c.from + ' 코호트 ' + c.n + '개: ' + c.points.map(function (pt) { return pt.week + '주 ' + pt.kept + ' (' + pt.pct + '%)'; }).join(' → '); }).join(' | '));
      raw.push('  조건부 생존 — ' + (l.deathCurve.conditional || []).map(function (c) { return c.step + '주차→다음 주 ' + c.kept + '/' + c.n + ' (' + c.pct + '%)'; }).join(' · '));
    }
    if (l.typeGrammar) raw.push('[수명 8] 문법 × 올린 곳 — ' + l.typeGrammar.map(function (x) { return x.typeLabel + '·' + x.label + ' ' + x.kept + '/' + x.n + ' (' + x.survPct + '%)'; }).join(' · '));
    if (l.model) raw.push('[수명 9] 수명 모델 — 로지스틱 주효과 n=' + l.model.n + ' AUC ' + l.model.auc + ' logloss ' + l.model.logloss + ' · 홀드아웃(' + l.model.holdout.window + ', n=' + l.model.holdout.n + ') AUC ' + l.model.holdout.auc + ' 예측 ' + l.model.holdout.predPct + '% vs 실제 ' + l.model.holdout.obsPct + '% · 5분위 보정 ' + (l.model.calibration || []).map(function (x) { return x.predPct + '→' + x.obsPct + '% (n=' + x.n + ')'; }).join(' / ') + ' · 계수 ' + JSON.stringify(l.model.coef));
    if (l.news && l.news.zero) {
      var nw = l.news;
      raw.push('[뉴스급] 도메인별 1주 생존(표본 30개 이상, 풀링 ' + nw.sample + '개) — 전부 0인 도메인: ' + nw.zero.domain + ' ' + nw.zero.kept + '/' + nw.zero.n + ' (' + nw.zero.survPct + '%) · ' + ['blog', 'top', 'youtube', 'instagram'].map(function (k) { return nw[k] ? nw[k].domain + ' ' + nw[k].kept + '/' + nw[k].n + ' (' + nw[k].survPct + '%)' : ''; }).filter(Boolean).join(' · '));
    }
    if (l.halfLife) {
      raw.push('[반감기] ' + (l.halfLife.formula || '') + ' — 전체 ' + l.halfLife.pool + '일 · ' + (l.halfLife.types || []).map(function (t) { return t.label + ' ' + t.halfDays + '일 (1주 생존 ' + t.survPct + '%, ' + t.n + '개 중 ' + t.kept + '개)'; }).join(' · '));
    }
    if (l.fiveWeekProfile) {
      var fwp = l.fiveWeekProfile;
      raw.push('[5주 프로필 ' + fwp.from + '→' + fwp.to + '] 코호트 ' + fwp.of + '개 중 5주 내내 인용 ' + fwp.n + '개 (' + fwp.pct + '%) — 유형 ' + (fwp.byType || []).map(function (t) { return t.label + ' ' + t.n + '/' + fwp.n + ' (' + t.pct + '%, 코호트 ' + t.basePct + '%)'; }).join(' · ') + ' · 문법 ' + (fwp.grammar || []).map(function (g) { return g.label + ' ' + g.pct + '%(코호트 ' + g.basePct + '%)'; }).join(' · ') + ' · 답변 2개 이상 ' + fwp.resp2.pct + '%(코호트 ' + fwp.resp2.basePct + '%) · 3개 이상 ' + fwp.resp3.pct + '%(코호트 ' + fwp.resp3.basePct + '%) · 60자 이상 ' + fwp.len60.n + '개' + '(코호트 ' + fwp.len60.basePct + '%)');
    }
    if (l.weekly) {
      var wk = l.weekly;
      raw.push('[주간 생사 ' + wk.window.from + '→' + wk.window.to + '] 직전 주 ' + wk.n + ' → 남은 제목 ' + wk.kept + ' (' + wk.survPct + '%) · 사라진 제목 ' + wk.diedN + ' — 모델 예측은 최신 주를 뺀 홀드아웃 모델(model.holdout.coef)로 계산');
      (wk.died || []).forEach(function (r) { raw.push('  부고(사라짐) — ' + r.title + ' · ' + r.domain + ' · ' + r.typeLabel + ' · 인용 답변 ' + r.responses + ' · 예측 ' + r.predPct + '% · ' + r.url); });
      (wk.survived || []).forEach(function (r) { raw.push('  장수(남음) — ' + r.title + ' · ' + r.domain + ' · ' + r.typeLabel + ' · 인용 답변 ' + r.responses + ' · 예측 ' + r.predPct + '% · ' + r.url); });
      if (wk.surprise) raw.push('  예상 밖 생존 — ' + wk.surprise.title + ' · ' + wk.surprise.domain + ' · 인용 답변 ' + wk.surprise.responses + ' · 예측 ' + wk.surprise.predPct + '%');
    }
    if (l.longest) {
      raw.push('[장수 ' + (l.longest.weeks || []).length + '주 내내] ' + l.longest.n + '/' + l.longest.of + ' (' + l.longest.pct + '%) — 예시 ' + (l.longest.titles || []).length + '개: ' + (l.longest.titles || []).slice(0, 6).map(function (r) { return r.title + ' (' + r.domain + ')'; }).join(' · '));
    }
    raw.push('  재현: python3 scripts/fetch_history.py → scripts/lifespan.py → public/data/lifespan.json (원시 스냅샷: public/data/snapshots/*.json · history-*.json)');
    raw.push('[출처 1] 겹침 — 질문 ' + o.questions + ' · URL 합집합 ' + o.urls + ' · 1곳만 ' + o.single + ' (' + o.singlePct + '%) · 2곳 ' + (dist['2'] || 0) + ' · 3곳 ' + (dist['3'] || 0) + ' · 4곳 ' + (dist['4'] || 0) + ' · 5곳 이상 ' + o.fivePlus);
    raw.push('  API: GET /questions/{slug}/results?language=ko → data.responses[6].citations[].url (39개 질문)');
    raw.push('[출처 2] 네이버 블로그 — GET /sources?language=ko&limit=100 → domains[domain=blog.naver.com]: responses ' + (bn ? bn.responses : '') + ' · questions ' + (bn ? bn.questions : '') + ' · by_model ' + (bn ? bn.byModel.map(function (x) { return x.label + ' ' + x.responses; }).join(', ') : ''));
    raw.push('[출처 3] 구글 AI 개요 출처 — surfaces[model_id=serpapi/google-ai-overview]: 직전 주 ' + g.prevCited + '/' + g.prevAnswers + ' (' + g.prevPct + '%) → 이번 주 ' + g.cited + '/' + g.answers + ' (' + g.pct + '%) · 다른 5개 AI ' + otherRange);
    raw.push('[출처 4] 회전율 — 이번 주 제목 ' + ch.cur + ' · 새 제목 ' + ch.new + ' (' + ch.newPct + '%) · 지난주 ' + ch.prev + ' · 사라짐 ' + ch.dropped + ' (' + ch.droppedPct + '%) · 유지 ' + ch.kept);
    raw.push('  재현: python3 scripts/findings.py → public/data/findings.json');
    return '<section class="frontpage" id="front" aria-label="이번 주 1면">'
      + '<p class="kicker">02 — 이번 주 1면 <span class="kicker-src">측정 주 ' + esc(l.week_start) + ' (일) · GenRank.com API v2 · 대표 ' + l.categories + '개 카테고리 · 측정 주 ' + (l.weeks || []).length + '개 추적' + esc(live) + '</span></p>'
      + '<h2 class="fp-lead">제목에도 <em>유통기한</em>이 있다 — AI가 인용한 제목의 <em>평균 수명</em>은 <span class="fp-big">' + lifeDaysOf(p.survPct) + '일</span></h2>'
      + '<p class="fp-deck">대표 ' + l.categories + '개 카테고리에서 ' + esc((l.weeks || [])[0] || '') + '~' + esc(l.week_start) + ' ' + ((l.weeks || []).length) + '번의 측정 주에 걸쳐 직전 주 인용 제목 <b>' + fmtN(p.prev) + '개</b>를 추적했습니다. 다음 주에도 같은 페이지가 인용 목록에 남은 건 <b>' + fmtN(p.kept) + '개(1주 수명 ' + p.survPct + '%)</b> — 제목 넷 중 셋은 다음 주에 사라집니다. 그 1주 생존율이 매주 같다고 보고 일로 환산하면 <b>평균 수명 ' + lifeDaysOf(p.survPct) + '일</b>입니다(7÷(1−' + (p.survPct / 100).toFixed(3) + '), 근사치). 최신 주(' + esc(l.latestWindow.from) + '→' + esc(l.latestWindow.to) + ')만 보면 ' + fmtN(lt.prev) + '개 중 ' + fmtN(lt.kept) + '개(' + lt.survPct + '%)가 살아남았습니다.' + ((l.index && l.index.length) ? ' <b class="fp-index">주간 제목 수명 지수</b> ' + l.index.map(function (x) { return x.pct + '%'; }).join(' → ') + ' (' + l.index.map(function (x) { return x.from.slice(5).replace('-', '.') + '→' + x.to.slice(5).replace('-', '.') + ' ' + fmtN(x.prev) + '개'; }).join(' · ') + ')' : '') + '</p>'
      + bignewsHTML(l)
      + halfLifeHTML(l)
      + (function () {
          var dc = l.deathCurve; if (!dc || !dc.cohort || !dc.cohort.points || dc.cohort.points.length < 3) return '';
          var co = dc.cohort, pts = co.points, w1 = pts[1] || {};
          var cond1 = (dc.conditional || [])[1] || null;
          var bars = pts.map(function (pt) {
            return '<li><span class="dc-w">' + pt.week + '주</span><span class="dc-bar"><i style="width:' + Math.max(2, Math.min(100, pt.pct)) + '%"></i></span><b class="dc-pct">' + pt.pct + '%</b><span class="dc-n">' + fmtN(pt.kept) + '개</span></li>';
          }).join('');
          return '<div class="death" aria-label="사망 곡선"><p class="death-h"><b class="death-t">사망 곡선</b>' + esc(co.from) + ' 인용 제목 ' + fmtN(co.n) + '개를 ' + (pts.length - 1) + '주 추적 — 첫 주에 ' + Math.round(100 - w1.pct) + '%가 사라지고, 1주를 넘긴 제목은 다음 주에도 ' + (cond1 ? cond1.pct + '%(' + fmtN(cond1.n) + '개 중 ' + fmtN(cond1.kept) + '개)' : '—') + '가 남았다</p>'
            + '<ol class="death-bars">' + bars + '</ol></div>';
        })()
      + (function () {
          var m = l.model; if (!m || !m.holdout || !m.calibration || m.calibration.length < 5) return '';
          var h = m.holdout, cal = m.calibration, lo = cal[0], hi = cal[cal.length - 1];
          var ratio = (lo.obsPct && hi.obsPct) ? (Math.round(hi.obsPct / lo.obsPct * 10) / 10) : null;
          return '<div class="forecast" aria-label="수명 모델 예보 검증"><p class="death-h"><b class="death-t">예보 검증</b>'
            + '이 모델이 먼저 예측하고 나서 실제로 확인한 최신 측정 주(' + esc(h.window) + ') ' + fmtN(h.n) + '개 제목 — 예측 평균 <b>' + h.predPct + '%</b> vs 실제 <b>' + h.obsPct + '%</b> (홀드아웃 AUC ' + h.auc + '). '
            + '전체 ' + fmtN(m.n) + '개를 예측 순서로 5분위로 나누면 예측 ' + cal.map(function (x) { return x.predPct; }).join(' / ') + '% → 실제 ' + cal.map(function (x) { return x.obsPct; }).join(' / ') + '%'
            + (ratio ? ' — 모델이 ‘1주 뒤 사라질 제목’을 <b>' + ratio + '배</b> 차이(상위 5분위 ' + hi.obsPct + '% vs 하위 5분위 ' + lo.obsPct + '%)로 갈랐습니다' : '') + '.</p></div>';
        })()
      + obitHTML(l)
      + '<ol class="fp-list">'
      + '<li class="fp-item"><span class="fp-num">' + yr.survPct + '%</span><div><h3 class="fp-h">최신·연도 제목은 ' + yr.survPct + '%가 살고, 질문형은 ' + qq.survPct + '%만 남는다</h3>'
      + '<p class="fp-p">문법별 1주 생존율(풀링 ' + fmtN(p.prev) + '개): <b>최신·연도 ' + yr.survPct + '%</b>(' + fmtN(yr.n) + '개) · 비교·차이 ' + cm.survPct + '% · 가이드·정리 ' + gd.survPct + '% · 후기·실사용 ' + rv.survPct + '% · 추천·TOP ' + rc.survPct + '% · 가격·무료 ' + pr.survPct + '% · <b>질문형 ' + qq.survPct + '%</b>. 최신 주만 봐도 최신·연도 ' + yr.latestSurvPct + '%(' + yr.latestN + '개 중 ' + yr.latestKept + ') vs 질문형 ' + qq.latestSurvPct + '%(' + qq.latestN + '개 중 ' + qq.latestKept + ').</p></div></li>'
      + '<li class="fp-item"><span class="fp-num">' + r3.survPct + '%</span><div><h3 class="fp-h">여러 답변이 인용한 제목은 오래 산다 — 1개 답변만 인용하면 ' + r1.survPct + '%</h3>'
      + '<p class="fp-p">직전 주에 <b>3개 이상 답변</b>이 인용한 제목 ' + fmtN(r3.n) + '개 중 ' + fmtN(r3.kept) + '개(' + r3.survPct + '%)가 이번 주에도 남았습니다 — <b>예상 수명 ' + lifeDaysOf(r3.survPct) + '일</b>. 2개 답변은 ' + r2.survPct + '%(' + fmtN(r2.n) + '개, ' + lifeDaysOf(r2.survPct) + '일), 1개 답변만 인용한 제목은 ' + r1.survPct + '%(' + fmtN(r1.n) + '개 중 ' + fmtN(r1.kept) + '개, ' + lifeDaysOf(r1.survPct) + '일) — <b>' + (Math.round((lifeDaysOf(r3.survPct) / lifeDaysOf(r1.survPct)) * 10) / 10) + '배</b> 차이.</p></div></li>'
      + '<li class="fp-item"><span class="fp-num">' + len60.survPct + '%</span><div><h3 class="fp-h">60자 넘는 긴 제목은 ' + Math.round(100 - len60.survPct) + '%가 1주 만에 사라진다</h3>'
      + '<p class="fp-p">제목 길이별 1주 생존율: 20~29자 ' + len20.survPct + '% · 30~39자 ' + len30.survPct + '% · 40~59자 ' + len40.survPct + '% · <b>60자 이상 ' + len60.survPct + '%</b>(' + len60.n + '개 중 ' + len60.kept + '개). 가장 오래 버티는 건 20~39자입니다.</p></div></li>'
      + '<li class="fp-item"><span class="fp-num">' + (bn && bn.responses ? fmtN(bn.responses) : '—') + '</span><div><h3 class="fp-h">AI가 가장 많이 인용한 출처는 blog.naver.com — ' + esc(bnZero) + '는 0건</h3>'
      + '<p class="fp-p">한국어 지수 전체에서 가장 많이 인용된 출처는 <b>blog.naver.com</b>(답변 ' + (bn ? fmtN(bn.responses) : '') + '개 · 질문 ' + (bn ? fmtN(bn.questions) : '') + '개). 그 ' + (bn ? fmtN(bn.responses) : '') + '건은 전부 ' + esc(bnNonzero) + ' — ' + esc(bnZero) + '는 0건입니다. 그래서 이 앱은 제목 3안에 사람들이 <b>네이버에 실제로 검색하는 말</b>(자동완성)을 엮습니다.</p></div></li>'
      + (function () { var gc = l.grammarCount || []; if (gc.length < 2) return ''; var g0 = gc[0], g2 = gc[2] || g0, g4 = gc[gc.length - 1];
          return '<li class="fp-item"><span class="fp-num">' + g4.survPct + '%</span><div><h3 class="fp-h">인용 문법을 4개 이상 겹친 제목은 ' + g4.survPct + '%가 살아남는다 — 0개는 ' + g0.survPct + '%</h3>'
            + '<p class="fp-p">제목에 걸린 인용 문법(숫자 제외 7가지) 개수별 1주 생존율: <b>0개 ' + g0.survPct + '%</b>(' + fmtN(g0.n) + '개 · ' + lifeDaysOf(g0.survPct) + '일) · 1개 ' + (gc[1] ? gc[1].survPct : '—') + '% · 2개 ' + g2.survPct + '% · 3개 ' + (gc[3] ? gc[3].survPct : '—') + '% · <b>4개 이상 ' + g4.survPct + '%</b>(' + fmtN(g4.n) + '개 · ' + lifeDaysOf(g4.survPct) + '일). 문법을 겹칠수록 오래 삽니다.</p></div></li>'; })()
      + (function () { var soc = bt.social, por = bt.portal, med = bt.media, com = bt.community, dir = bt.directory; if (!soc || !por) return '';
          var mid = [com, dir, bt.shopping, bt.public, bt.other].filter(function (x) { return x; }).map(function (x) { return x.label + ' ' + x.survPct + '%'; }).join(' · ');
          var td = (l.topDomains || []).slice(0, 6).map(function (x) { return esc(x.domain) + ' ' + x.survPct + '% (' + x.n + '개 중 ' + x.kept + '개)'; }).join(' · ');
          return '<li class="fp-item"><span class="fp-num">' + soc.survPct + '%</span><div><h3 class="fp-h">유튜브·인스타그램 제목은 ' + soc.n + '개 중 ' + soc.kept + '개만 다음 주에도 남는다 — 포털·블로그(' + por.survPct + '%)의 1/' + Math.max(2, Math.round(por.survPct / soc.survPct)) + '</h3>'
            + '<p class="fp-p">같은 인용 제목이라도 <b>올린 곳</b>에 따라 수명이 갈립니다. 출처 유형별 1주 생존율(풀링 ' + fmtN(p.prev) + '개): <b>유튜브·인스타그램 ' + soc.survPct + '%</b>(' + soc.n + '개 중 ' + soc.kept + '개) · ' + mid + ' · 포털·블로그 ' + por.survPct + '%(' + por.n + '개) · 언론 매체 ' + (med ? med.survPct : '—') + '%(' + (med ? med.n : '—') + '개). 도메인별: ' + td + '.</p></div></li>'; })()
      + (function () {
          var tg = l.typeGrammar || []; if (tg.length < 4) return '';
          function pick(t, g) { for (var i = 0; i < tg.length; i++) if (tg[i].type === t && tg[i].grammar === g) return tg[i]; return null; }
          var poRev = pick('portal', 'rev'), soRec = pick('social', 'rec'), soYear = pick('social', 'year'), soCmp = pick('social', 'cmp'), meYear = pick('media', 'year'), coRev = pick('community', 'rev'), poQ = pick('portal', 'q'), soQ = pick('social', 'q');
          if (!poRev || !soRec) return '';
          var bestSoc = null; tg.forEach(function (x) { if (x.type === 'social' && (!bestSoc || x.survPct > bestSoc.survPct)) bestSoc = x; });
          var maxSoc30 = 0; tg.forEach(function (x) { if (x.type === 'social' && x.n >= 30 && x.survPct > maxSoc30) maxSoc30 = x.survPct; });
          var f = function (x) { return x ? x.kept + '/' + x.n + ' = ' + x.survPct + '%' : '—'; };
          return '<li class="fp-item fp-wide"><span class="fp-num">' + poRev.survPct + '%</span><div><h3 class="fp-h">같은 문법도 올린 곳에서 갈린다 — 포털·블로그 ‘후기·실사용’ ' + poRev.survPct + '% vs 유튜브·인스타그램 ‘추천·TOP’ ' + soRec.survPct + '%</h3>'
            + '<p class="fp-p">문법 × 올린 곳 교차표(측정 주 ' + (l.weeks || []).length + '개 · 풀링 ' + fmtN(p.prev) + '개): <b>포털·블로그 ‘후기·실사용’ ' + f(poRev) + '</b>(' + lifeDaysOf(poRev.survPct) + '일) · <b>유튜브·인스타그램</b>은 ‘추천·TOP’ ' + f(soRec) + ' · ‘비교·차이’ ' + f(soCmp) + ' · ‘질문형’ ' + f(soQ) + ' · ‘최신·연도’ ' + f(soYear) + ' — 유튜브·인스타그램은 표본 30개가 넘는 문법 모두 ' + maxSoc30 + '% 이하입니다. 언론 매체 ‘최신·연도’ ' + f(meYear) + ' · 커뮤니티·카페 ‘후기·실사용’ ' + f(coRev) + '.</p>'
            + '<p class="fp-p fp-p2">그래서 이 앱은 제목 3안에 <b>올릴 곳</b>을 먼저 고르게 하고, 같은 제목이라도 올릴 곳을 바꾸면 <b>유통기한 도장을 다시 찍습니다</b>. 질문형이 빨리 죽는 것도 카페·유튜브에 몰린 탓이 큽니다 — 포털·블로그 안에서는 ‘질문형’ ' + (poQ ? poQ.survPct + '%' : '—') + '로 포털 전체(' + (bt.portal ? bt.portal.survPct : '—') + '%)와 비슷합니다.</p></div></li>';
        })()
      + '</ol>'
      + '<p class="fp-rules"><b class="fp-rules-t">제목 수명 6법칙</b> ① 물음표를 붙이면 <b>' + (qq.survPct && yr.survPct ? (Math.round(yr.survPct / qq.survPct * 10) / 10) : '—') + '배</b> 빨리 죽는다 — 질문형 ' + qq.survPct + '% vs 최신·연도 ' + yr.survPct + '% ② 60자를 넘기면 1주 생존율이 20~29자의 <b>' + (len20.survPct && len60.survPct ? Math.round(len60.survPct / len20.survPct * 100) : '—') + '%</b> — ' + len60.survPct + '% vs 20~29자 ' + len20.survPct + '% ③ 3개 이상 답변이 인용하면 <b>' + (r3.survPct && r1.survPct ? (Math.round(r3.survPct / r1.survPct * 10) / 10) : '—') + '배</b> 오래 산다 — ' + r3.survPct + '% vs 1개 ' + r1.survPct + '% ④ 인용 문법을 4개 이상 겹치면 <b>' + ((l.grammarCount && l.grammarCount[0] && l.grammarCount[l.grammarCount.length - 1]) ? (Math.round(l.grammarCount[l.grammarCount.length - 1].survPct / l.grammarCount[0].survPct * 10) / 10) : '—') + '배</b> 오래 산다 — 4개 이상 ' + ((l.grammarCount && l.grammarCount.length) ? l.grammarCount[l.grammarCount.length - 1].survPct : '—') + '% vs 0개 ' + ((l.grammarCount && l.grammarCount[0]) ? l.grammarCount[0].survPct : '—') + '% ⑤ 유튜브·인스타그램 제목은 <b>' + (bt.social && bt.portal && bt.portal.survPct ? (Math.round(bt.portal.survPct / bt.social.survPct * 10) / 10) : '—') + '배</b> 빨리 죽는다 — 유튜브·인스타그램 ' + (bt.social ? bt.social.survPct : '—') + '% vs 포털·블로그 ' + (bt.portal ? bt.portal.survPct : '—') + '%'
      + (function () { var tg = l.typeGrammar || []; function pk(t, g) { for (var i = 0; i < tg.length; i++) if (tg[i].type === t && tg[i].grammar === g) return tg[i]; return null; } var a = pk('portal', 'rev'), b = pk('social', 'rec'); return (a && b) ? ' ⑥ 같은 문법도 올린 곳에서 갈린다 — 포털·블로그 ‘후기·실사용’ <b>' + a.survPct + '%</b> vs 유튜브·인스타그램 ‘추천·TOP’ <b>' + b.survPct + '%</b>' : ''; })()
      + '</p>'
      + '<p class="fp-foot">함께 보기 — 같은 질문에 6개 AI가 인용한 글 <b>' + fmtN(o.urls) + '개</b> 중 ' + fmtN(o.single) + '개(' + o.singlePct + '%)는 단 한 AI만 인용 · 3주 내내 인용된 제목 ' + (l.hall ? l.hall.n : (th.kept || '')) + '개(' + (l.hall ? l.hall.pct : (th.survPct || '')) + '%) · 구글 AI 개요 출처 없음 ' + (g ? g.missedPct : '—') + '% · 인용 상위 100개 출처 중 ' + (s.top100.types[0] ? s.top100.types[0].domains : 0) + '개가 ' + esc(s.top100.types[0] ? s.top100.types[0].ko : '') + '</p>'
      + '<details class="raw fp-raw"><summary>이번 주 1면 수치의 API 원시값 보기 (검증용)</summary><pre>' + esc(raw.join('\n')) + '</pre></details>'
      + '</section>';
  }
  function renderFront() {
    var box = $('frontbox');
    if (!box) return;
    box.innerHTML = frontHTML();
  }

  /* /api/sources 응답(원본 /sources JSON)에서 화면 수치를 클라이언트에서 다시 계산 — findings.py 와 같은 식 */
  function computeSources(cur, prev) {
    var surfaces = (cur && cur.surfaces) || [];
    function sum(arr, k) { return arr.reduce(function (a, x) { return a + (x[k] || 0); }, 0); }
    function p1(a, b) { return b ? Math.round(a / b * 1000) / 10 : 0; }
    var asked = sum(surfaces, 'asked'), answers = sum(surfaces, 'answers'), cited = sum(surfaces, 'cited_answers');
    var ps = (prev && prev.surfaces) || [];
    var models = surfaces.map(function (x) {
      return { id: x.model_id, label: mlabel(x.model_id), asked: x.asked, answers: x.answers, cited: x.cited_answers, pct: p1(x.cited_answers || 0, x.answers || 0) };
    });
    var gai = null;
    models.forEach(function (m) {
      if (m.id === 'serpapi/google-ai-overview') {
        var pm = ps.filter(function (x) { return x.model_id === m.id; })[0];
        gai = { label: m.label, answers: m.answers, cited: m.cited, pct: m.pct, missed: (m.answers || 0) - (m.cited || 0), missedPct: Math.round((100 - m.pct) * 10) / 10,
          prevAnswers: pm ? pm.answers : null, prevCited: pm ? pm.cited_answers : null,
          prevPct: pm ? p1(pm.cited_answers || 0, pm.answers || 0) : null,
          prevMissedPct: pm ? Math.round((100 - p1(pm.cited_answers || 0, pm.answers || 0)) * 10) / 10 : null };
      }
    });
    var others = models.filter(function (m) { return m.id !== 'serpapi/google-ai-overview' && m.pct; }).map(function (m) { return m.pct; });
    var domains = (cur && cur.domains) || [];
    var blog = domains.filter(function (x) { return x.domain === 'blog.naver.com'; })[0];
    var blogObj = null;
    if (blog) {
      var bm = (blog.by_model || []).map(function (m) { return { id: m.model_id, label: mlabel(m.model_id), responses: m.responses || 0 }; });
      blogObj = { domain: blog.domain, type: blog.type, responses: blog.responses, questions: blog.questions, byModel: bm,
        zeroLabels: bm.filter(function (x) { return !x.responses; }).map(function (x) { return x.label; }),
        nonzero: bm.filter(function (x) { return x.responses; }) };
    }
    var tcount = {}, tresp = {};
    domains.forEach(function (x) { var t = x.type || 'other'; tcount[t] = (tcount[t] || 0) + 1; tresp[t] = (tresp[t] || 0) + (x.responses || 0); });
    var types = Object.keys(tcount).map(function (t) { return { type: t, ko: TYPE_FULL[t] || t, domains: tcount[t], responses: tresp[t] }; })
      .sort(function (a, b) { return b.responses - a.responses; });
    var totalResp = domains.reduce(function (a, x) { return a + (x.responses || 0); }, 0);
    var top10 = domains.slice(0, 10).reduce(function (a, x) { return a + (x.responses || 0); }, 0);
    var cd = {}, pd = {}, same = 0;
    domains.forEach(function (x) { cd[x.domain] = 1; });
    ((prev && prev.domains) || []).forEach(function (x) { pd[x.domain] = 1; });
    Object.keys(cd).forEach(function (d) { if (pd[d]) same++; });
    return { scope: cur.scope, surfaces: surfaces.length, asked: asked, answers: answers, cited: cited, citedPct: p1(cited, answers),
      prevCitedPct: prev ? p1(sum(ps, 'cited_answers'), sum(ps, 'answers')) : null, models: models, googleOverview: gai,
      otherMinPct: others.length ? Math.min.apply(null, others) : null, otherMaxPct: others.length ? Math.max.apply(null, others) : null,
      blogNaver: blogObj, top100: { domains: domains.length, responses: totalResp, top10Pct: p1(top10, totalResp), types: types },
      top100New: prev ? (Object.keys(cd).length - same) : null, top100Same: prev ? same : null };
  }
  function refreshSources() {
    var tok = ++state.srcTok;
    fetch('/api/sources', { headers: { Accept: 'application/json' } })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        if (tok !== state.srcTok || !j || !j.ok || !j.current) return;
        if (!state.findings || j.week_start !== state.findings.week_start) return; // 새 측정 주는 refresh_week.sh 뒤에 반영
        state.findings.sources = computeSources(j.current, j.prev);
        state.sourcesSource = 'api';
        renderFront();
      })
      .catch(function () { /* 실패하면 정적 findings 유지 */ });
  }

  /* ───────────────────────── 사람들이 실제로 검색하는 말 (네이버·구글 자동완성 — GenRank 밖의 다른 데이터) ───────────────────────── */
  function sugMatchCount(items) {
    var c = 0;
    (items || []).forEach(function (s) { if (PATTERNS.some(function (g) { return g.rx.test(s); })) c++; });
    return c;
  }
  function sugHTML() {
    var q = (state.kw || "").trim();
    var s = state.sug;
    if (!q || q.length < 2) return '';
    if (!s || s.q !== q) return '<span class="sug-lead">사람 검색어</span> <span class="sug-wait">불러오는 중…</span>';
    if (!s.suggestions || !s.suggestions.length) return '';
    var mc = sugMatchCount(s.suggestions);
    var chips = s.suggestions.slice(0, 8).map(function (x) {
      return '<button type="button" class="sug-chip" data-kw="' + esc(x) + '">' + esc(x) + '</button>';
    }).join('');
    return '<span class="sug-top"><span class="sug-lead">사람 검색어 — ' + esc(s.source || '검색 자동완성') + '</span>'
      + '<span class="sug-match">' + s.suggestions.length + '개 중 <b>' + mc + '</b>개가 AI 인용 문법과 겹침 → 겹치는 검색어를 제목 3안에 결합</span></span>'
      + '<span class="sug-chips">' + chips + '</span>';
  }
  function refreshSuggest() {
    var q = (state.kw || "").trim();
    if (q.length < 2) { state.sug = null; return; }
    var tok = ++state.sugTok;
    fetch('/api/suggest?q=' + encodeURIComponent(q), { headers: { Accept: 'application/json' } })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        if (tok !== state.sugTok) return;
        state.sug = { q: q, source: j.source || '검색 자동완성', suggestions: (j && j.ok && j.suggestions) || [] };
        state.ideas = buildIdeas();
        var ib = $('ideas'); if (ib) ib.innerHTML = ideasHTML();
        syncCard();
        var box = $('sug'); if (box) box.innerHTML = sugHTML();
      })
      .catch(function () {
        if (tok !== state.sugTok) return;
        state.sug = { q: q, suggestions: [] };
        var box = $('sug'); if (box) box.innerHTML = '';
      });
  }
  var sugTimer = null;
  function kickSuggest() {
    clearTimeout(sugTimer);
    var box = $('sug');
    if (box) box.innerHTML = '<span class="sug-lead">사람 검색어</span> <span class="sug-wait">찾는 중…</span>';
    sugTimer = setTimeout(refreshSuggest, 320);
  }

  /* ───────────────────────── 내 제목 수명 검사서 (canvas 1080×1350 → PNG) · 공유 링크 ───────────────────────── */
  function reportLink() {
    var t = (state.myTitle || "").trim();
    if (!t) return;
    copyText(BASE + lifeURL(t, state.channel), "제목 생존 확인서 링크를 복사했습니다 — 열면 이 제목의 5주 수명 시계와 실제 장수 사례가 바로 열립니다");
  }
  function drawReport() {
    var cv = $("reportCanvas");
    if (!cv || !state.snap) return null;
    var t = (state.myTitle || "").trim();
    if (!t) return null;
    var l = life(); if (!l || !l.pool) return null;
    var W = 1080, H = 1350;
    var ctx = cv.getContext("2d"); if (!ctx) return null;
    var SERIF = '"AIC Serif KR","Noto Serif CJK KR","Noto Serif KR","AppleMyungjo","Nanmyeongjo",Batang,Georgia,serif';
    var SANS = '"Pretendard","Apple SD Gothic Neo","Noto Sans KR","NanumGothic","Malgun Gothic",system-ui,sans-serif';
    var MONO = '"IBM Plex Mono",ui-monospace,"SF Mono",Menlo,Consolas,monospace';
    var PAPER = "#f6f1e6", INK = "#17150f", MUTED = "#6b6355", RULE = "#d8cfbc", RED = "#bd3824", GREEN = "#1f4d3f";
    function F(w, sz, fam) { ctx.font = w + " " + sz + "px " + fam; }
    var X = 72, CW = W - 144, y = 78;
    function rule(yy, col, lw) { ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(X, yy); ctx.lineTo(W - X, yy); ctx.stroke(); }
    ctx.fillStyle = PAPER; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = INK; ctx.fillRect(0, 0, 24, 24); ctx.fillRect(0, 0, W, 24);
    ctx.textAlign = "left"; ctx.textBaseline = "alphabetic";
    F(700, 22, SANS); ctx.fillStyle = INK; ctx.fillText("GENRANK.COM 주간 인용 제목지 — 제목 수명 검사서", X, y);
    F(400, 20, MONO); ctx.fillStyle = MUTED; ctx.textAlign = "right"; ctx.fillText("측정 주 " + state.snap.week_start, W - X, y);
    ctx.textAlign = "left";
    rule(y + 18, INK, 3); y += 78;
    F(700, 24, SANS); ctx.fillStyle = RED; ctx.fillText("내 제목, AI가 다음 주에도 인용할까", X, y); y += 44;

    /* 검사한 제목 — 글꼴 먼저 지정한 뒤 줄바꿈 폭을 잰다 */
    var size = 72;
    F(700, size, SERIF);
    var lines = ctxWrap(ctx, t, CW);
    while (lines.length > 3 && size > 40) { size -= 4; F(700, size, SERIF); lines = ctxWrap(ctx, t, CW); }
    F(700, size, SERIF); ctx.fillStyle = INK;
    lines.slice(0, 3).forEach(function (ln) { y += Math.round(size * 1.02); ctx.fillText(ln, X, y); });
    y += 26; ctx.fillStyle = RED; ctx.fillRect(X, y, 150, 10); y += 50;

    /* 수명 등급 */
    var ids = matchIds(t);
    var mpR = predictPct(t, state.channel);
    var gp = mpR != null ? mpR : (ids.length ? gramAvgPct(ids) : l.pool.survPct);
    var gc = gp >= 35 ? "hi" : (gp >= l.pool.survPct ? "mid" : "lo");
    var grade = lifeGrade(gp);
    F(700, 21, SANS); ctx.fillStyle = MUTED; ctx.fillText("1주 수명 예상 — 제목 문법·길이·올릴 곳(" + chLabel(state.channel) + ")을 수명 모델에 넣은 값", X, y); y += 112;
    F(700, 100, MONO); ctx.fillStyle = RED; ctx.fillText(gp + "%", X, y);
    var gw = ctx.measureText(gp + "%").width;
    ctx.fillStyle = gc === "hi" ? GREEN : (gc === "mid" ? INK : RED);
    var bx = X + gw + 28; ctx.fillRect(bx, y - 78, 156, 78);
    F(700, 36, SANS); ctx.fillStyle = PAPER; ctx.textAlign = "center"; ctx.fillText(grade, bx + 78, y - 26); ctx.textAlign = "left";
    /* 예상 수명(일) — 1주 생존율을 일로 환산 */
    F(700, 46, SERIF); ctx.fillStyle = INK; ctx.fillText("예상 수명 " + lifeDaysOf(gp) + "일", bx + 156 + 26, y - 24);
    y += 40;
    F(400, 21, MONO); ctx.fillStyle = MUTED;
    ctx.fillText("측정 주 4개 추적 · 직전 주 제목 " + fmtN(l.pool.prev) + "개 중 " + fmtN(l.pool.kept) + "개(" + l.pool.survPct + "%) 생존 · 최신 주 " + l.latest.survPct + "%", X, y); y += 36;
    /* 유통기한 도장 — 오늘 발행 기준 */
    var stampT = "유통기한 " + expiryISO(gp) + " (오늘 발행 기준)";
    F(700, 22, MONO); var stw = ctx.measureText(stampT).width + 28;
    ctx.strokeStyle = RED; ctx.lineWidth = 3; ctx.strokeRect(X, y - 22, stw, 32);
    ctx.fillStyle = RED; ctx.fillText(stampT, X + 14, y + 1); y += 42;
    rule(y, RULE, 2); y += 44;

    /* 걸린 문법 + 생존율 */
    F(700, 20, SANS); ctx.fillStyle = MUTED; ctx.fillText("이 제목이 쓴 문법과 그 문법의 1주 생존율", X, y); y += 42;
    var gshow = ids.slice(0, 5);
    if (!gshow.length) { F(400, 28, SERIF); ctx.fillStyle = INK; ctx.fillText("이번 주 인용 제목 문법에 걸리지 않음 — 1주 생존율 " + l.pool.survPct + "%", X, y); y += 44; }
    gshow.forEach(function (id) {
      var g = GRAM_BY[id]; var gs = gramSurv(id);
      F(700, 30, SERIF); ctx.fillStyle = INK; ctx.fillText(g.label, X, y);
      F(400, 22, MONO); ctx.fillStyle = MUTED; ctx.fillText("이번 주 인용 제목 " + (state.counts[id] || 0) + "개 중", X + 250, y);
      F(700, 30, MONO); ctx.fillStyle = RED; ctx.textAlign = "right"; ctx.fillText(gs ? gs.survPct + "%" : "—", W - X - 200, y); ctx.textAlign = "left";
      F(400, 20, MONO); ctx.fillStyle = MUTED; ctx.fillText(gs ? "(" + fmtN(gs.n) + "개 중 " + fmtN(gs.kept) + ")" : "", W - X - 186, y);
      y += 44;
    });
    y += 12; rule(y, RULE, 2); y += 46;

    /* 처방 */
    F(700, 20, SANS); ctx.fillStyle = MUTED; ctx.fillText("수명 연장 처방", X, y); y += 40;
    var yg = gramSurv("year"), cg = gramSurv("cmp"), qg = gramSurv("q");
    var tips = [];
    var l60 = (l.length || [])[4];
    if (t.length >= 60 && l60) tips.push("길이 " + t.length + "자 — 60자 이상 제목은 1주 생존율 " + l60.survPct + "%(" + l60.n + "개 중 " + l60.kept + "개). 20~39자로 줄이세요.");
    if (ids.indexOf("q") >= 0 && qg) {
      var noqTxt = t.replace(/[?？]/g, "").replace(/(을까|일까|할까)\s*$/, "").trim();
      var gp2R = (noqTxt && noqTxt !== t) ? predictPct(noqTxt, state.channel) : null;
      tips.push("질문형은 " + qg.survPct + "%로 가장 빨리 사라집니다 — ‘~할까?’를 빼고 최신·연도 " + (yg ? yg.survPct : "") + "% · 비교·차이 " + (cg ? cg.survPct : "") + "%로." + (gp2R != null && gp2R > gp ? " (질문형을 떼면 예상 " + gp + "% → " + gp2R + "%)" : ""));
    }
    if (!tips.length) tips.push("수명이 긴 문법은 최신·연도 " + (yg ? yg.survPct : "") + "% · 비교·차이 " + (cg ? cg.survPct : "") + "% · 가이드·정리 " + (gramSurv("guide") ? gramSurv("guide").survPct : "") + "% — 오늘 제목에 하나 더해 보세요.");
    tips.push("3개 이상 답변이 인용한 제목은 " + (l.responses[2] ? l.responses[2].survPct : "") + "% 생존(" + (l.responses[2] ? lifeDaysOf(l.responses[2].survPct) : "") + "일), 1개 답변만이면 " + (l.responses[0] ? l.responses[0].survPct : "") + "%(" + (l.responses[0] ? lifeDaysOf(l.responses[0].survPct) : "") + "일) — 여러 AI·답변에 함께 걸리는 제목이 오래 삽니다.");
    var gcR = l.grammarCount || [];
    if (gcR.length >= 2) tips.push("인용 문법을 4개 이상 겹친 제목은 " + gcR[gcR.length - 1].survPct + "% 생존, 0개는 " + gcR[0].survPct + "% — 문법을 겹칠수록 오래 삽니다.");
    F(400, 25, SERIF); ctx.fillStyle = INK;
    tips.forEach(function (tp) {
      ctxWrap(ctx, "· " + tp, CW).slice(0, 2).forEach(function (ln) { y += 35; ctx.fillText(ln, X, y); });
      y += 6;
    });

    rule(H - 88, INK, 2);
    F(400, 19, SANS); ctx.fillStyle = MUTED; ctx.fillText("데이터 출처: GenRank.com 한국어 주간 지수 API v2 · 측정 주 " + state.snap.week_start, X, H - 52);
    F(400, 19, MONO); ctx.fillStyle = INK; ctx.textAlign = "right"; ctx.fillText("ai-reads.pages.dev", W - X, H - 52); ctx.textAlign = "left";
    return cv;
  }
  function downloadReport() {
    var cv = drawReport(); if (!cv) return;
    function save(blob) {
      var a = document.createElement("a");
      a.href = URL.createObjectURL(blob); a.download = "ai-reads-lifespan-report.png";
      document.body.appendChild(a); a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); if (a.parentNode) a.parentNode.removeChild(a); }, 800);
      toast("제목 수명 검사서 PNG(1080×1350)를 내려받았습니다 — SNS·블로그에 공유해 보세요");
    }
    try {
      if (cv.toBlob) cv.toBlob(function (blob) { if (blob) save(blob); else toast("검사서를 저장하지 못했습니다"); }, "image/png");
      else { var a2 = document.createElement("a"); a2.href = cv.toDataURL("image/png"); a2.download = "ai-reads-lifespan-report.png"; a2.click(); }
    } catch (e) { toast("이 브라우저에서는 검사서 저장이 막혀 있습니다 — 길게 눌러 저장해 주세요"); }
  }

  /* ───────────────────────── 05 내 제목 1면 카드 (canvas 1080×1350 → PNG) ───────────────────────── */
  function cardIdx() {
    var n = (state.ideas || []).length;
    if (!n) return 0;
    return (state.cardI >= 0 && state.cardI < n) ? state.cardI : 0;
  }
  function cardIdea() { var a = state.ideas || []; return a.length ? a[cardIdx()] : null; }

  function ctxWrap(ctx, text, maxW) {
    var words = String(text || '').split(' ');
    var lines = [], cur = '';
    words.forEach(function (w) {
      var t = (cur + ' ' + w).trim();
      if (ctx.measureText(t).width <= maxW || !cur) {
        if (ctx.measureText(t).width > maxW && !cur) {
          var piece = '';
          for (var i = 0; i < w.length; i++) {
            if (ctx.measureText(piece + w[i]).width <= maxW || !piece) piece += w[i];
            else { lines.push(piece); piece = w[i]; }
          }
          cur = piece;
        } else cur = t;
      } else { lines.push(cur); cur = w; }
    });
    if (cur) lines.push(cur);
    return lines;
  }

  function cardHTML() {
    var ideas = state.ideas || [];
    if (!ideas.length) return '';
    var ci = cardIdx();
    var roman = ['가', '나', '다'];
    var chips = ideas.map(function (x, i) {
      return '<button type="button" class="chip' + (i === ci ? ' on' : '') + '" data-act="card-pick" data-i="' + i + '">' + roman[i] + '안 — ' + esc(x.title) + '</button>';
    }).join('');
    return '<section class="cardsec" id="card">'
      + '<p class="kicker">05 — 내 제목 1면 카드</p>'
      + '<h2 class="sec-title">고른 제목을 <em class="accent">신문 1면</em>으로 뽑아 <span class="sec-sub">PNG 1080×1350 · 블로그 대표 이미지·인스타그램·스레드용</span></h2>'
      + '<div class="card-grid"><div class="card-preview"><canvas id="cardCanvas" width="1080" height="1350" aria-label="내 제목 1면 카드 미리보기"></canvas></div>'
      + '<div class="card-side"><div class="chips card-pick">' + chips + '</div>'
      + '<p class="card-note">가·나·다 중 고른 제목이 1면 헤드라인이 됩니다. 이번 주 인용 제목 수치, 이 제목이 쓴 문법, 실제 인용 예, 이번 주 발견을 한 장에 담습니다. 사진·외부 라이브러리 없이 브라우저 캔버스로 그립니다.</p>'
      + '<div class="card-acts"><button type="button" class="btn-solid" data-act="card-download">1면 카드 PNG 내려받기</button>'
      + '<button type="button" class="btn-line" data-act="card-share">공유하기</button></div>'
      + '<p class="card-file">파일 ai-reads-1myeon.png · 1080×1350(4:5) · 텍스트를 고치면 카드도 바로 바뀝니다</p>'
      + '</div></div></section>';
  }

  function drawCard() {
    var cv = $('cardCanvas');
    if (!cv || !state.snap) return;
    var it = cardIdea();
    if (!it) return;
    var W = 1080, H = 1350;
    if (cv.width !== W) cv.width = W;
    if (cv.height !== H) cv.height = H;
    var ctx = cv.getContext('2d');
    if (!ctx) return;
    var SERIF = '"AIC Serif KR","Noto Serif CJK KR","Noto Serif KR","AppleMyungjo","Nanum Myeongjo",Batang,Georgia,serif';
    var SANS = '"Pretendard","Apple SD Gothic Neo","Noto Sans KR","NanumGothic","Malgun Gothic",system-ui,sans-serif';
    var MONO = '"IBM Plex Mono",ui-monospace,"SF Mono",Menlo,Consolas,monospace';
    var PAPER = '#f6f1e6', INK = '#17150f', MUTED = '#6b6355', RULE = '#d8cfbc', RED = '#bd3824';
    function F(w, sz, fam) { ctx.font = w + ' ' + sz + 'px ' + fam; }
    function rule(yy, col, lw) { ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(X, yy); ctx.lineTo(W - X, yy); ctx.stroke(); }
    ctx.fillStyle = PAPER; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = INK; ctx.fillRect(0, 0, W, 24);
    var X = 72, CW = W - 144, y = 78, i;
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    F(700, 22, SANS); ctx.fillStyle = INK;
    ctx.fillText('GENRANK.COM 주간 인용 제목지', X, y);
    F(400, 20, MONO); ctx.fillStyle = MUTED; ctx.textAlign = 'right';
    ctx.fillText(isoWeek(state.snap.week_start) + ' · ' + state.snap.week_start + ' 측정', W - X, y);
    ctx.textAlign = 'left';
    rule(y + 18, INK, 3);
    y += 76;
    F(700, 25, SANS); ctx.fillStyle = RED; ctx.fillText('내 제목이 오늘의 1면', X, y);
    y += 34;

    /* 헤드라인 — 제목 3안 중 고른 것. 2줄 안에 들어오게 글자 크기를 줄이고, 2줄은 균형 있게 나눈다 */
    var title = it.title || '';
    function balanced(txt, maxW) {
      var ws = String(txt).split(' ').filter(function (x) { return x; });
      if (ws.length < 2) return null;
      var best = null;
      for (var bk = 1; bk < ws.length; bk++) {
        var l1 = ws.slice(0, bk).join(' '), l2 = ws.slice(bk).join(' ');
        var w1 = ctx.measureText(l1).width, w2 = ctx.measureText(l2).width;
        if (w1 <= maxW && w2 <= maxW) {
          var mm = Math.max(w1, w2);
          if (!best || mm < best.m) best = { m: mm, lines: [l1, l2] };
        }
      }
      return best ? best.lines : null;
    }
    var size = 104, lines = null;
    while (size >= 52) {
      F(700, size, SERIF);
      var fullw = ctxWrap(ctx, title, CW);
      if (fullw.length <= 2) {
        lines = (fullw.length === 2 ? balanced(title, CW) : null) || fullw;
        break;
      }
      size -= 4;
    }
    if (!lines) { size = 52; F(700, size, SERIF); lines = ctxWrap(ctx, title, CW).slice(0, 4); }
    F(700, size, SERIF); ctx.fillStyle = INK;
    lines.forEach(function (ln) { y += Math.round(size * 0.98); ctx.fillText(ln, X, y); });
    y += 34;
    ctx.fillStyle = RED; ctx.fillRect(X, y, 150, 10);
    y += 46;

    /* 덱 — 문법 */
    var total = state.titles.length;
    var gl = it.match.map(function (id) { return GRAM_BY[id] ? GRAM_BY[id].label : id; }).join(', ');
    F(400, 33, SERIF); ctx.fillStyle = '#2c2820';
    ctxWrap(ctx, '이번 주 6개 AI가 실제로 인용한 제목 ' + total + '개에서 뽑은 문법 — ' + gl, CW).slice(0, 2).forEach(function (ln) { y += 43; ctx.fillText(ln, X, y); });
    var cLife = ideLifePct(it);
    if (cLife != null) {
      y += 46;
      F(700, 26, SANS); ctx.fillStyle = RED;
      ctx.fillText('이 제목 예상 수명 ' + lifeDaysOf(cLife) + '일 · 1주 생존 ' + cLife + '% (' + lifeGrade(cLife) + ')', X, y);
    }
    y += 34;
    rule(y, RULE, 2);
    y += 50;

    /* 이번 주 인용 제목 수치 4개 */
    F(700, 20, SANS); ctx.fillStyle = MUTED; ctx.textAlign = 'left';
    ctx.fillText('이번 주 인용 제목 · ' + (state.snap.name || ''), X, y);
    y += 22;
    var stats = [['인용 제목', String(total)], ['숫자 든 제목', pct(state.counts.num, total) + '%'], ['연도·최신', pct(state.counts.year, total) + '%'], ['이번 주 새 제목', state.newInfo ? String(state.newInfo.added) : '—']];
    var colW = CW / 4;
    stats.forEach(function (st, k) {
      F(400, 18, MONO); ctx.fillStyle = MUTED; ctx.fillText(st[0], X + colW * k, y + 28);
      F(700, 54, SERIF); ctx.fillStyle = INK; ctx.fillText(st[1], X + colW * k, y + 88);
    });
    y += 108;
    rule(y, RULE, 2);
    y += 46;

    /* 이 제목이 쓴 문법 */
    F(700, 20, SANS); ctx.fillStyle = MUTED; ctx.fillText('이 제목이 쓴 문법', X, y);
    y += 36;
    var gchips = it.match.map(function (id) { var g = GRAM_BY[id]; var c = state.counts[id] || 0; return g.label + ' ' + c + '개 ' + pct(c, total) + '%'; }).join(' · ');
    F(400, 30, SERIF); ctx.fillStyle = INK;
    ctxWrap(ctx, gchips || '문법 없음', CW).slice(0, 2).forEach(function (ln) { y += 40; ctx.fillText(ln, X, y); });
    y += 30;

    /* 실제 인용 예 */
    if (it.example) {
      rule(y, RULE, 2);
      y += 44;
      F(700, 20, SANS); ctx.fillStyle = MUTED; ctx.fillText('실제 인용 예 — AI가 정말 인용한 제목', X, y);
      y += 38;
      F(400, 30, SERIF); ctx.fillStyle = INK;
      ctxWrap(ctx, '“' + it.example.title + '”', CW).slice(0, 2).forEach(function (ln) { y += 40; ctx.fillText(ln, X, y); });
      y += 30;
      F(400, 19, MONO); ctx.fillStyle = MUTED;
      ctx.fillText(it.example.domain + ' · 인용 답변 ' + it.example.responses, X, y);
      y += 26;
    }

    /* 이번 주 발견 한 줄 */
    var f = state.findings;
    if (f && f.overlap && f.churn) {
      rule(y, RULE, 2);
      y += 46;
      var tag = '이번 주 발견';
      F(700, 19, SANS); var tw = ctx.measureText(tag).width + 24;
      ctx.fillStyle = RED; ctx.fillRect(X, y - 24, tw, 32);
      ctx.fillStyle = PAPER; ctx.fillText(tag, X + 12, y);
      ctx.fillStyle = INK; F(500, 23, SANS);
      var ftxt = '같은 질문에 6개 AI가 인용한 글 ' + fmtN(f.overlap.urls) + '개 중 ' + fmtN(f.overlap.single) + '개(' + f.overlap.singlePct + '%)는 단 한 AI만 인용했습니다.';
      var fl = ctxWrap(ctx, ftxt, CW - tw - 16);
      fl.slice(0, 2).forEach(function (ln, k) { ctx.fillText(ln, X + tw + 16, y + k * 30); });
      y += (Math.min(fl.length, 2) - 1) * 30 + 26;
      F(400, 22, SANS); ctx.fillStyle = '#3a342a';
      F(400, 22, SANS);
      ctx.fillText('지난주 인용 제목 ' + f.churn.prev + '개 중 ' + f.churn.dropped + '개(' + Math.round(f.churn.droppedPct) + '%)가 1주 만에 사라졌습니다.', X, y);
      y += 22;
    }

    /* 꼬리 */
    rule(H - 88, INK, 2);
    F(400, 19, SANS); ctx.fillStyle = MUTED;
    ctx.fillText('데이터 출처: GenRank.com 한국어 주간 지수 API v2 · 측정 주 ' + state.snap.week_start, X, H - 52);
    F(400, 19, MONO); ctx.fillStyle = INK; ctx.textAlign = 'right';
    ctx.fillText('ai-reads.pages.dev', W - X, H - 52);
    ctx.textAlign = 'left';
  }
  function redrawCard() { try { drawCard(); } catch (e) { /* 캔버스 미지원은 조용히 무시 */ } }
  function syncCard() {
    if (!$('cardCanvas')) return;
    var picks = document.querySelectorAll('.card-pick .chip');
    for (var k = 0; k < picks.length; k++) {
      var b = picks[k];
      if (state.ideas[k]) b.textContent = ['가', '나', '다'][k] + '안 — ' + state.ideas[k].title;
      b.className = 'chip' + (k === cardIdx() ? ' on' : '');
    }
    redrawCard();
  }
  function downloadCard() {
    var cv = $('cardCanvas');
    if (!cv) return;
    redrawCard();
    function save(blob) {
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'ai-reads-1myeon.png';
      document.body.appendChild(a); a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); if (a.parentNode) a.parentNode.removeChild(a); }, 800);
      toast('1면 카드 PNG(1080×1350)를 내려받았습니다 — 블로그 대표 이미지·SNS에 올려 보세요');
    }
    try {
      if (cv.toBlob) cv.toBlob(function (blob) { if (blob) save(blob); else toast('카드를 저장하지 못했습니다'); }, 'image/png');
      else { var a2 = document.createElement('a'); a2.href = cv.toDataURL('image/png'); a2.download = 'ai-reads-1myeon.png'; a2.click(); }
    } catch (e) { toast('이 브라우저에서는 카드 저장이 막혀 있습니다 — 길게 눌러 저장해 주세요'); }
  }
  function shareCard() {
    var it = cardIdea();
    if (!it) return;
    var f = state.findings;
    var fact = (f && f.overlap) ? ('이번 주 1면: 같은 질문에 6개 AI가 인용한 글 ' + fmtN(f.overlap.urls) + '개 중 ' + fmtN(f.overlap.single) + '개(' + f.overlap.singlePct + '%)는 단 한 AI만 인용') : 'AI가 실제로 인용한 글 제목의 문법으로 지은 제목';
    var text = 'AI가 실제로 인용한 제목 문법으로 지은 내 글 제목 — “' + it.title + '” · ' + fact + ' (GenRank.com)';
    if (navigator.share) {
      try {
        navigator.share({ title: 'AI가 인용한 제목 — 내 제목 1면', text: text, url: BASE + '/' }).then(function () { toast('공유 창을 열었습니다'); }, function () { /* 사용자가 취소 */ });
        return;
      } catch (e) { /* 아래 복사로 대체 */ }
    }
    copyText(text + ' ' + BASE + '/', '공유 문구와 주소를 복사했습니다 — 붙여넣기 하세요');
  }

  /* ───────────────────────── 내 제목 유통기한 — 저장한 제목의 D-day 목록 · 만료 알림 (.ics) · 새 주 재계산 ───────────────────────── */
  function savedExpiryInfo(s) {
    var ch = s.ch || "portal";
    var nowPct = predictPct(s.title, ch);
    var pct = nowPct != null ? nowPct : s.pct;
    var days = lifeDaysOf(pct);
    if (days == null || !s.at) return { ch: ch, pct: pct, days: days, day: "", dLeft: null };
    var expMs = s.at + days * 86400000;
    var day = new Date(expMs + 9 * 3600 * 1000).toISOString().slice(0, 10);
    return { ch: ch, pct: pct, days: days, day: day, dLeft: Math.ceil((expMs - Date.now()) / 86400000) };
  }
  /* 주간 생존 점검 — 저장한 제목이 이번 주 새 측정 주에서 어떻게 달라졌나 (저장 때 pct vs 지금 모델 + 이번 주 실제 생존율) */
  function savedWeekly(s) {
    var l = life(); if (!l || !l.week_start) return null;
    var ch = s.ch || "portal";
    var np = predictPct(s.title, ch); if (np == null) np = s.pct;
    var delta = (s.pct != null && np != null) ? Math.round((np - s.pct) * 10) / 10 : null;
    var ids = (s.gram || []).map(function (x) { return x.id; }).filter(function (id) { return id !== "num"; });
    var rows = (l.grammar || []).filter(function (x) { return ids.indexOf(x.id) >= 0 && x.latestN; });
    rows.sort(function (a, b) { return b.latestSurvPct - a.latestSurvPct; });
    return { nowPct: np, delta: delta, gram: rows[0] || null, week: l.week_start,
      weekPct: l.latest ? l.latest.survPct : null, weekKept: l.latest ? l.latest.kept : null, weekPrev: l.latest ? l.latest.prev : null };
  }
  function savedHTML() {
    var snap = state.snap; var l = life();
    var freshWeek = l && l.week_start ? l.week_start : "";
    var items = state.saved.map(function (s, i) {
      var ei = savedExpiryInfo(s);
      var wi = savedWeekly(s);
      var badge = "";
      if (ei.dLeft != null) badge = ei.dLeft > 0 ? "D-" + ei.dLeft : (ei.dLeft === 0 ? "D-DAY" : "만료 D+" + (-ei.dLeft));
      var chg = "";
      if (s.pct != null && ei.pct != null && Math.abs(s.pct - ei.pct) >= 0.05) chg = ' · <b class="sv-chg">저장할 때 ' + s.pct + '% → 지금 ' + ei.pct + '%</b>';
      var nowParts = [];
      if (s.key === state.key && snap) {
        (s.gram || []).forEach(function (g) {
          var now = state.counts[g.id] || 0;
          if (s.week && snap.week_start && s.week !== snap.week_start) nowParts.push(g.label + ' ' + g.count + '→' + now + '개');
        });
      }
      var isNew = s.week && freshWeek && s.week !== freshWeek;
      var wkLine = "";
      if (wi) {
        wkLine = '<span class="sv-week"><b>주간 점검 ' + esc(wi.week) + '</b> — 내 제목 예상 1주 생존 <b>' + wi.nowPct + '%</b>'
          + (wi.delta != null ? (wi.delta === 0 ? ' (저장 때와 같음)' : (wi.delta > 0 ? ' (+' + wi.delta + '%p)' : ' (' + wi.delta + '%p)')) : '')
          + ' · 이번 주 실제 살아남은 제목 ' + fmtN(wi.weekKept) + '/' + fmtN(wi.weekPrev) + ' (' + wi.weekPct + '%)'
          + (wi.gram ? ' · 같은 문법 ‘' + esc(wi.gram.label) + '’ 최신 주 ' + wi.gram.latestKept + '/' + wi.gram.latestN + ' (' + wi.gram.latestSurvPct + '%)' : '')
          + ' · <a href="' + esc(lifeURL(s.title, ei.ch)) + '" target="_blank" rel="noopener">생존 확인서 ↗</a></span>';
      }
      return '<li><span class="sv-d' + (ei.dLeft != null && ei.dLeft <= 0 ? ' over' : '') + '">' + esc(badge || "—") + '</span>'
        + '<div class="sv-main"><span class="sv-title">' + esc(s.title) + '</span>'
        + '<span class="sv-meta">유통기한 <b>' + esc(ei.day || "—") + '</b> · 수명 ' + ei.days + '일 · ' + esc(chLabel(ei.ch)) + ' · ' + esc(s.catName || s.key) + ' · 저장 ' + esc(shortDate(new Date(s.at).toISOString())) + (s.week ? ' · ' + esc(s.week) + ' 문법' : '')
        + (isNew ? ' · <b class="sv-new">새 측정 주</b>' : '') + chg + '</span>'
        + (nowParts.length ? '<span class="sv-now">저장할 때 → 지금: ' + esc(nowParts.join(' · ')) + '</span>' : '')
        + wkLine
        + '</div>'
        + '<span class="sv-acts"><button type="button" data-act="copy-saved" data-i="' + i + '">복사</button>'
        + '<button type="button" data-act="del-saved" data-i="' + i + '">지우기</button></span></li>';
    }).join('');
    var anyNew = state.saved.some(function (s) { return s.week && freshWeek && s.week !== freshWeek; });
    return '<section class="saved' + (anyNew || state.lifespanFresh ? ' fresh' : '') + '" id="saved" aria-label="내 제목 유통기한">'
      + '<div class="saved-head"><p class="kicker">내 제목 유통기한 · 주간 생존 점검 — 저장 <b>' + state.saved.length + '</b>개' + ((anyNew || state.lifespanFresh) ? ' · 새 측정 주 반영' : '') + '</p>'
      + '<span class="saved-btns"><button type="button" class="rbtn" data-act="weekly-ics">주간 점검 알림 (.ics)</button><button type="button" class="rbtn" data-act="expiry-ics">만료 알림 캘린더 (.ics)</button></span></div>'
      + (state.lifespanFresh ? '<p class="saved-fresh">새 측정 주 <b>' + esc(freshWeek) + '</b>이 열렸습니다' + (state.lifespanPrevWeek ? ' (지난번 ' + esc(state.lifespanPrevWeek) + ')' : '') + ' — 저장해 둔 제목의 1주 생존율과 유통기한을 다시 계산했습니다.</p>' : '')
      + (state.saved.length ? '<ul>' + items + '</ul>'
        : '<p class="saved-empty">아직 저장한 제목이 없습니다 — 위 제목 3안의 <b>제목 저장</b>을 누르면 여기에 유통기한 D-Day와 <b>주간 생존 점검</b>이 쌓이고, <b>만료 알림 캘린더(.ics)</b>·<b>주간 점검 알림(.ics)</b>로 알림을 받을 수 있습니다.</p>')
      + '<p class="saved-note">새 측정 주가 열리면 <code>/data/lifespan.json</code>을 다시 읽어(no-store) 마지막으로 본 측정 주(localStorage)와 비교하고, 저장한 제목의 생존율이 바뀌면 여기에서 <b>주간 점검</b>을 다시 계산합니다 · 이번 측정 주 <b>' + esc(freshWeek || "—") + '</b> · 다음 새 측정 주 ' + esc(nextMeasure().iso) + '까지 D-' + nextMeasure().d + ' (매주 월요일 09:10 자동 갱신)</p>'
      + '</section>';
  }

  /* 올릴 곳(출처 유형) 고르기 — 같은 제목도 올린 곳에 따라 유통기한이 달라진다 */
  function channelHTML() {
    var l = life(); if (!l || !l.byType) return "";
    var rows = chChips();
    if (!rows.length) return "";
    var chips = rows.map(function (x) {
      var on = x.id === state.channel;
      return '<button type="button" class="ch-chip' + (on ? ' on' : '') + '" data-ch="' + esc(x.id) + '" aria-pressed="' + (on ? 'true' : 'false') + '">' + esc(CH_SHORT[x.id] || x.label) + ' <b>' + x.survPct + '%</b></button>';
    }).join("");
    var soc = chRow("social"), por = chRow("portal"), cur = chRow(state.channel);
    return '<div class="ch-row" id="chRow" role="group" aria-label="올릴 곳 — 어디에 올리나">'
      + '<span class="ch-lead">올릴 곳</span>'
      + '<div class="ch-chips">' + chips + '</div>'
      + '<p class="ch-note">바꾸면 도장 다시 찍힘 · 반감기 '
      + (cur && cur.halfDays ? cur.halfDays + '일' : '—')
      + (soc && soc.halfDays ? ' (유튜브·인스타 ' + soc.halfDays + '일)' : '')
      + (por && !cur ? ' · 포털·블로그 ' + por.survPct + '%' : '')
      + ' · <a class="ch-src" href="' + GRQ + '/c/' + esc(state.key) + '" target="_blank" rel="noopener">GenRank.com 에디션 ↗</a></p>'
      + '</div>';
  }

  function ideasHTML() {
    var total = state.titles.length;
    var roman = ["가", "나", "다"];
    var ch = state.channel || "portal";
    return state.ideas.map(function (it, i) {
      var lp = ideLifePct(it);
      var gram = it.match.map(function (id) {
        var g = GRAM_BY[id]; var c = state.counts[id] || 0;
        return '<span class="gchip">' + esc(g.label) + ' <b>' + c + '</b>개<span class="gp">' + pct(c, total) + '%</span></span>';
      }).join('');
      var ex = it.example;
      return '<article class="idea" data-i="' + i + '">'
        + '<span class="idea-no" aria-hidden="true">' + roman[i] + '</span>'
        + '<h3 class="idea-title">' + esc(it.title) + '</h3>'
        + '<div class="stamp-row">' + stampHTML(lp, { ch: ch, href: lifeURL(it.title, ch) }) + '</div>'
        + '<p class="idea-gram">' + (it.sug ? '<span class="gchip sug-badge">사람 검색어 결합</span>' : '') + '<span class="gram-lead">이 제목의 문법 · 인용 제목 ' + total + '개 중</span>' + gram + '</p>'
        + (ex ? '<details class="idea-ex"><summary><span class="ex-lead">실제 인용 예</span> “' + esc(ex.title) + '”</summary><blockquote>“' + esc(ex.title) + '”<cite>' + esc(ex.domain) + ' · 인용 답변 ' + ex.responses + ' · <a href="' + GRQ + '/c/' + esc(state.key) + '" target="_blank" rel="noopener">GenRank.com ↗</a></cite></blockquote></details>' : '')
        + '<div class="idea-acts">'
        + '<button type="button" data-act="copy" data-i="' + i + '">제목 복사</button>'
        + '<button type="button" data-act="ics" data-i="' + i + '">발행·수명 점검 (.ics)</button>'
        + '<button type="button" data-act="save" data-i="' + i + '">' + (isSaved(it.title) ? '저장됨 ✓' : '제목 저장') + '</button>'
        + '<button type="button" data-act="card" data-i="' + i + '">1면 카드</button>'
        + '</div></article>';
    }).join('');
  }

  /* 수명 연장안 — 내가 쓴 제목을 수명이 긴 문법으로 고쳐 쓴 3안 (예상 1주 생존율 순) */
  function lifeRewrites(t) {
    var l = life(); if (!l) return [];
    var raw = String(t || "").replace(/[?？!！]+\s*$/g, "").replace(/\s+/g, " ").trim();
    if (!raw) return [];
    var hasYear = /20\d{2}|최신|올해|최근/.test(raw);
    var hasCmp = /비교|vs\.?|차이|순위|대결/i.test(raw);
    var hasQ = /[?？]|을까|일까|할까/.test(raw);
    var out = [];
    function add(label, title, note) {
      var tt = String(title || "").replace(/\s+/g, " ").trim();
      if (!tt || tt === t.trim()) return;
      if (out.some(function (x) { return x.title === tt; })) return;
      var gp = predictPct(tt, state.channel);
      if (gp != null) out.push({ label: label, title: tt, pct: gp, note: note });
    }
    var base = raw;
    if (hasQ) {
      var segs = raw.split(/[,，·|]+/);
      if (segs.length > 1 && /[?？]|을까|일까|할까/.test(segs[segs.length - 1])) base = segs.slice(0, -1).join(", ").trim();
      else base = raw.replace(/[?？]/g, "").replace(/(을까|일까|할까)$/g, "").trim();
      if (!base) base = raw;
      add("물음표 떼기", /20\d{2}|최신|올해|최근/.test(base) ? (base + " 정리") : ("2026 " + base + " 최신 정리"), "질문형 빼고 최신·연도");
    }
    var bYear = /20\d{2}|최신|올해|최근/.test(base);
    var bCmp = /비교|vs\.?|차이|순위|대결/i.test(base);
    if (!bYear) add("연도·최신형", "2026 " + base + " 최신 정리", "최신·연도 문법 추가");
    if (!bCmp) add("비교·순위형", base + " 순위 비교", "비교·차이 문법 추가");
    if (base.length > 40) add("짧게", base.slice(0, 28).replace(/\s+\S*$/, "") + " 총정리", "40자 이하로 줄이기");
    if (out.length < 3) add("가이드·정리형", base + " 총정리", "가이드·정리 문법 추가");
    out.sort(function (a, b) { return b.pct - a.pct; });
    return out.slice(0, 3);
  }

  /* 내 제목 인용 영수증 — 입력한 제목이 쓰는 문법(7가지+숫자)·올릴 곳을 모델에 넣어
     1주 생존율·예상 수명·유통기한을 계산하고, 올릴 곳별 유통기한을 나란히 보여 준다 */
  function checkOutHTML(t) {
    t = (t || "").trim();
    var l = life();
    if (!t) return '<p class="co-hint">제목을 넣으면 <b>인용 영수증</b>이 찍힙니다 — 이번 주 인용 제목 ' + state.titles.length + '개가 쓰는 문법과 <b>올릴 곳</b>을 모델에 넣어 <b>1주 생존율</b>·<b>예상 수명(일)</b>·오늘 발행하면 <b>유통기한</b>을 계산하고, 올릴 곳별 유통기한을 나란히 보여 드립니다.</p>';
    var ids = matchIds(t);
    var total = state.titles.length;
    if (!ids.length) return '<p class="co-none">이 제목은 이번 주 인용 제목 ' + total + '개가 쓰는 문법(추천·TOP, 최신·연도, 비교·차이, 후기·실사용, 가이드·정리, 가격·무료, 질문형, 숫자) 어디에도 걸리지 않습니다.' + (l ? ' 추적한 제목의 1주 생존율은 ' + l.pool.survPct + '%(' + fmtN(l.pool.prev) + '개 중 ' + fmtN(l.pool.kept) + '개)입니다.' : '') + '</p>';
    if (!l || !l.model || !l.pool || !l.byType) return '<p class="co-none">수명 모델을 불러오지 못했습니다 — 잠시 뒤 다시 시도해 주세요.</p>';
    var ch = state.channel || "portal";
    var cp = predictPct(t, ch);
    var cr = chRow(ch);
    var gc = cp >= 35 ? 'hi' : (cp >= l.pool.survPct ? 'mid' : 'lo');
    var chips = ids.map(function (id) {
      var c = state.counts[id] || 0;
      var g = gramSurv(id);
      return '<span class="gchip">' + esc(GRAM_BY[id].label) + ' <b>' + c + '</b>개<span class="gp">' + pct(c, total) + '%</span>' + (g && id !== 'num' ? '<span class="gp gl-mini">1주 생존 ' + g.survPct + '%</span>' : '') + '</span>';
    }).join('');
    var todayK = shortDate(new Date(Date.now() + 9 * 3600 * 1000).toISOString());
    var out = '<div class="receipt" aria-label="AI 인용 영수증">'
      + '<p class="rc-h"><b>AI 인용 영수증</b><span>측정 주 ' + esc(l.week_start) + ' · 직전 주 제목 ' + fmtN(l.pool.prev) + '개 추적 · 출처: <a href="' + GRQ + '/c/' + esc(state.key) + '" target="_blank" rel="noopener">GenRank.com ‘' + esc(state.snap && state.snap.name ? state.snap.name : state.key) + '’ 에디션 ↗</a></span></p>'
      + '<dl class="rc-rows">'
      + '<div><dt>제목</dt><dd class="rc-title">“' + esc(t) + '”</dd></div>'
      + '<div><dt>올릴 곳</dt><dd><b>' + esc(cr ? cr.label : chLabel(ch)) + '</b> <span class="rc-dim">' + (cr ? cr.survPct + '%(' + fmtN(cr.n) + '개 중 ' + fmtN(cr.kept) + '개 · ' + lifeDaysOf(cr.survPct) + '일)' : '') + '</span></dd></div>'
      + '<div><dt>걸린 문법</dt><dd class="rc-chips">' + chips + '</dd></div>'
      + '<div><dt>1주 생존</dt><dd><b class="rc-big">' + cp + '%</b> <span class="life-grade lg-' + gc + '">' + lifeGrade(cp) + '</span> <span class="rc-dim">' + t.length + '자</span></dd></div>'
      + '<div><dt>예상 수명</dt><dd><b class="rc-big">' + lifeDaysOf(cp) + '일</b></dd></div>'
      + '<div class="rc-stamprow"><dt>유통기한</dt><dd>' + stampHTML(cp, { ch: ch, noSide: true, href: lifeURL(t, ch) }) + '</dd></div>'
      + '</dl>'
      + '<div class="rc-alts"><p class="rc-alts-h">같은 제목, 올릴 곳만 바꾸면 —</p><ul>'
      + chChips().map(function (x) {
          var p2 = predictPct(t, x.id);
          var w = Math.max(4, Math.round(Math.min(p2, 100)));
          return '<li class="' + (x.id === ch ? 'on' : '') + '"><button type="button" data-ch="' + esc(x.id) + '">' + esc(CH_SHORT[x.id] || x.label) + '</button><i style="width:' + w + '%"></i><b>' + lifeDaysOf(p2) + '일</b><span>' + p2 + '%</span></li>';
        }).join('')
      + '</ul><p class="rc-alts-n">오늘(' + esc(todayK) + ') 발행 기준 · 올릴 곳 이름을 누르면 그 기준으로 다시 계산합니다</p></div>'
      + '<p class="life-note">‘1주 생존율’ = 다음 주에도 인용될 확률 — 측정 주 ' + (l.weeks || []).length + '개 · 직전 주 제목 ' + fmtN(l.pool.prev) + '개 중 ' + fmtN(l.pool.kept) + '개(' + l.pool.survPct + '%)가 생존. 예상 수명 = 7 ÷ (1 − 1주 생존율)일(기하분포 근사) · 예측 모델: 로지스틱 회귀(문법 7 + 숫자 + 길이 구간 + 올릴 곳 8종, n=' + fmtN(l.model.n) + ' · 전체 AUC ' + l.model.auc + ' · 최신 주 홀드아웃 AUC ' + l.model.holdout.auc + ')</p>'
      + '</div>';
    var qg = ids.indexOf('q') >= 0 ? gramSurv('q') : null;
    var yg = gramSurv('year'), cg = gramSurv('cmp'), gg = gramSurv('guide');
    var l60 = (l.length || [])[4];
    var tip = '';
    if (t.length >= 60 && l60) tip += '길이 ' + t.length + '자 — 60자 이상 제목은 1주 생존율 ' + l60.survPct + '%(' + l60.n + '개 중 ' + l60.kept + '개)로 가장 짧습니다. 20~39자로 줄여 보세요. ';
    if (qg && qg.survPct <= 30) tip += '질문형은 ' + qg.survPct + '%로 가장 빨리 사라집니다 — ‘~할까?’를 빼고 최신·연도 ' + (yg ? yg.survPct : '') + '% · 비교·차이 ' + (cg ? cg.survPct : '') + '%로 바꿔 보세요. ';
    else if (ids.indexOf('year') < 0 && ids.indexOf('cmp') < 0 && ids.indexOf('guide') < 0) tip += '수명이 긴 문법은 최신·연도 ' + (yg ? yg.survPct : '') + '% · 비교·차이 ' + (cg ? cg.survPct : '') + '% · 가이드·정리 ' + (gg ? gg.survPct : '') + '%입니다. ';
    if (tip) out += '<p class="life-tip">' + esc(tip.trim()) + '</p>';
    var gcRows = l.grammarCount || [];
    var gcMine = ids.filter(function (id) { return id !== 'num'; }).length;
    if (gcRows.length > 1) {
      var gcLo = gcRows[0], gcHi = gcRows[gcRows.length - 1];
      out += '<p class="life-tip life-gc">이 제목은 인용 문법 <b>' + gcMine + '개</b> 겹침 — 문법을 겹칠수록 오래 삽니다: 0개 ' + gcLo.survPct + '%(' + lifeDaysOf(gcLo.survPct) + '일) → 4개 이상 ' + gcHi.survPct + '%(' + lifeDaysOf(gcHi.survPct) + '일).</p>';
    }
    if (ids.indexOf('q') >= 0) {
      var noQt = t.replace(/[?？]/g, '').replace(/(을까|일까|할까)\s*$/, '').trim();
      var gp2 = (noQt && noQt !== t) ? predictPct(noQt, ch) : null;
      if (gp2 != null && gp2 > cp) out += '<p class="life-tip life-sim">질문형을 떼면 1주 수명 예상 <b>' + cp + '% → ' + gp2 + '%</b> (+' + (Math.round((gp2 - cp) * 10) / 10) + '%p)</p>';
    }
    var rw = lifeRewrites(t);
    if (rw.length) {
      out += '<div class="life-rw"><p class="life-rw-t">수명 연장안 — 더 오래 사는 문법으로 고쳐 쓴 제목 (예상 1주 생존율 순)</p><ol>' + rw.map(function (x) {
        return '<li><span class="rw-pct">' + x.pct + '% · ' + lifeDaysOf(x.pct) + '일</span><span class="rw-title">' + esc(x.title) + '</span><span class="rw-note">' + esc(x.label) + ' · ' + esc(x.note) + '</span><button type="button" class="rbtn" data-act="copy-text" data-text="' + esc(x.title) + '">복사</button></li>';
      }).join('') + '</ol></div>';
    }
    out += '<div class="report-acts"><a class="rbtn rbtn-go" href="' + esc(lifeURL(t, ch)) + '" target="_blank" rel="noopener">생존 확인서 열기 ↗</a><button type="button" class="rbtn" data-act="report">수명 검사서 PNG</button><button type="button" class="rbtn" data-act="report-link">생존 확인서 링크 복사</button><span class="report-note">확인서는 5주 수명 시계·같은 문법 실제 장수 제목·한 단어 교체안을 담은 고유 링크(/life/?t=…) · 검사서는 1080×1350 이미지</span></div>';
    return out;
  }

  function labHTML() {
    var l = life();
    return '<section class="lab" id="lab">'
      + '<p class="kicker">01 — 내 제목 짓기 <span class="kicker-src">' + esc(state.snap && state.snap.name ? state.snap.name : '') + ' · 측정 주 ' + esc(state.snap && state.snap.week_start ? state.snap.week_start : '') + '</span></p>'
      + '<h2 class="sec-title">주제어 넣으면 <em class="accent">유통기한 도장</em> 찍은 제목 3안</h2>'
      + '<div class="kw-row"><label for="kw">내 글 주제어</label>'
      + '<input id="kw" type="text" maxlength="30" autocomplete="off" value="' + esc(state.kw) + '" placeholder="제목 지을 주제어를 적으세요">'
      + '<button type="button" class="btn-line" data-act="reroll">다른 3안</button></div>'
      + channelHTML()
      + '<div id="ideas" class="ideas">' + ideasHTML() + '</div>'
      + '<div id="sug" class="sug" aria-live="polite">' + sugHTML() + '</div>'
      + '<details class="lab-note-wrap"><summary>도장 계산법 · 제목 3안은 작명 예시입니다</summary><p class="lab-note">제목 3안은 ‘이번 주 인용 제목의 문법’을 조합해 지은 <b>작명 예시</b>입니다. <b>유통기한 도장</b>은 제목의 문법·길이와 고른 <b>올릴 곳</b>을 수명 모델(측정 주 ' + (l && l.weeks ? l.weeks.length : '—') + '개 · 직전 주 제목 ' + (l ? fmtN(l.pool.prev) : '—') + '개로 적합)에 넣어 오늘 발행 기준 예상 수명과 유통기한을 계산한 값입니다. <b>도장을 누르면 그 제목의 <a href="/life/?t=' + encodeURIComponent(state.ideas[0] ? state.ideas[0].title : '') + '" target="_blank" rel="noopener">제목 생존 확인서</a></b>가 열립니다(5주 수명 시계·같은 문법 실제 장수 제목·한 단어 교체안). 문법 개수와 ‘실제 인용 예’(제목을 누르면 펼쳐짐)는 GenRank.com 응답에서 계산했고, 위 <b>사람 검색어</b>는 네이버 자동완성의 실제 검색어(GenRank 데이터가 아닌 다른 데이터)입니다.</p></details>'
      + '<div class="checker"><label for="myTitle">내 제목 인용 영수증 — 제목을 넣으면 유통기한이 찍힙니다</label>'
      + '<input id="myTitle" type="text" maxlength="80" autocomplete="off" placeholder="지금 쓰려는 제목을 붙여넣어 보세요 — 인용 영수증이 찍힙니다" value="' + esc(state.myTitle || '') + '">'
      + '<div id="checkOut" class="check-out">' + checkOutHTML(state.myTitle || '') + '</div></div>'
      + '<canvas id="reportCanvas" width="1080" height="1350" hidden aria-hidden="true"></canvas>'
      + '<p class="revisit-line">제목을 <b>저장</b>해 두면 위 <b>내 제목 유통기한</b>에 D-Day가 쌓이고, 매주 월요일 09:10 새 측정 주가 들어오면 <b>주간 생존 점검</b>(내 제목 예상 생존율 vs 이번 주 실제 생존율)을 다시 계산합니다. 만료일 알림은 <a href="#saved">만료 알림 캘린더(.ics)</a> · 매주 월요일 점검은 <a href="#saved">주간 점검 알림(.ics)</a> · 매주 일요일 09:00 KST <a href="webcal://ai-reads.pages.dev/feed.ics">주간 수명 캘린더 구독</a> · <a href="/feed.ics">feed.ics 내려받기</a> · <a href="/feed.xml">주간 부고·장수 리포트 RSS</a>'
      + (l && l.index && l.index.length > 1 ? ' · 이번 호 제목 수명 지수 <b>' + l.index[l.index.length - 1].pct + '%</b>(지난 호 ' + l.index[l.index.length - 2].pct + '%)' : '') + '</p>'
      + '</section>';
  }

  function gramHTML(total) {
    var rows = GRAM.slice().sort(function (a, b) { return (state.counts[b.id] || 0) - (state.counts[a.id] || 0); }).map(function (g) {
      var c = state.counts[g.id] || 0;
      var ex = exampleFor(g.id);
      var w = pct(c, total);
      var gs = gramSurv(g.id);
      return '<li' + (g.id === 'num' ? ' class="is-num"' : '') + '>'
        + '<span class="gl-name">' + esc(g.label) + '<em>' + esc(g.tip) + '</em></span>'
        + '<span class="gl-count"><b>' + c + '</b>/' + total + '</span>'
        + '<span class="gl-bar"><i style="width:' + w + '%"></i></span>'
        + '<span class="gl-pct">' + w + '%</span>'
        + (gs ? '<span class="gl-life">1주 생존 <b>' + gs.survPct + '%</b> · 수명 <b>' + lifeDaysOf(gs.survPct) + '일</b><em>' + fmtN(gs.n) + '개 중 ' + fmtN(gs.kept) + '개 생존 · 최신 주 ' + gs.latestSurvPct + '%</em></span>' : '')
        + (ex ? '<span class="gl-ex">“' + esc(ex.title) + '”<cite>' + esc(ex.domain) + ' · 인용 답변 ' + ex.responses + ' · <a href="' + GRQ + '/c/' + esc(state.key) + '" target="_blank" rel="noopener">GenRank.com ↗</a></cite></span>' : '')
        + '</li>';
    }).join('');
    return '<section class="gram" id="gram">'
      + '<p class="kicker">06 — 이번 주 인용 제목의 문법과 1주 수명</p>'
      + '<h2 class="sec-title">인용 제목 ' + total + '개가 쓰는 문법과 1주 생존율 <span class="sec-sub">제목 하나가 여러 문법에 걸칠 수 있습니다 · 생존율은 같은 URL이 다음 주 인용 목록에도 있던 비율(측정 주 4개 추적) · 분모는 제목 있는 인용 페이지 ' + total + '개</span></h2>'
      + '<p class="sec-src"><a class="cat-link" href="' + GRQ + '/c/' + esc(state.key) + '" target="_blank" rel="noopener">GenRank.com ‘' + esc(state.snap && state.snap.name ? state.snap.name : state.key) + '’ 에디션에서 이번 주 인용 제목 원본 보기 ↗</a></p>'
      + '<ol class="gram-list">' + rows + '</ol>'
      + (function () { var L = life(); var bt2 = (L && L.byType) || []; if (bt2.length < 2) return ''; return '<p class="type-life"><b>어디에 올린 제목이 오래 사나 — 출처 유형별 1주 생존율</b> ' + bt2.slice().sort(function (a, b) { return b.survPct - a.survPct; }).map(function (x) { return esc(x.label) + ' <b>' + x.survPct + '%</b>(' + fmtN(x.n) + '개 중 ' + fmtN(x.kept) + '개 · ' + lifeDaysOf(x.survPct) + '일)'; }).join(' · ') + ' — citations domains[].type 기준 · 풀링 ' + fmtN((L.pool || {}).prev || 0) + '개 · 유튜브 ' + (function () { var y = (L.topDomains || []).filter(function (d) { return d.domain === 'youtube.com'; })[0]; return y ? y.survPct + '%(' + y.n + '개 중 ' + y.kept + '개)' : ''; })() + ' · 인스타그램 ' + (function () { var y = (L.topDomains || []).filter(function (d) { return d.domain === 'instagram.com'; })[0]; return y ? y.survPct + '%(' + y.n + '개 중 ' + y.kept + '개)' : ''; })() + ' · 네이버 카페 ' + (function () { var y = (L.topDomains || []).filter(function (d) { return d.domain === 'cafe.naver.com'; })[0]; return y ? y.survPct + '%(' + y.n + '개 중 ' + y.kept + '개)' : ''; })() + ' · 네이버 블로그 ' + (function () { var y = (L.topDomains || []).filter(function (d) { return d.domain === 'blog.naver.com'; })[0]; return y ? y.survPct + '%(' + y.n + '개 중 ' + y.kept + '개)' : ''; })() + '.</p>'; })()
      + hallHTML() + '</section>';
  }

  /* 장수 제목 명예의 전당 — 가장 최근 3개 측정 주(h.weeks) 내내 인용된 제목과 그 문법 프로필 */
  function hallHTML() {
    var l = life(); var h = l && l.hall;
    if (!h || !h.top || !h.top.length) return '';
    var gp = (h.grammar || []).filter(function (g) { return g.id !== 'num'; }).sort(function (a, b) { return b.pct - a.pct; }).slice(0, 3);
    var chips = gp.map(function (g) {
      return '<span class="gchip">' + esc(g.label) + ' <b>' + g.pct + '%</b><span class="gp">3주 전 전체 ' + g.basePct + '%</span></span>';
    }).join('');
    var rows = h.top.slice(0, 10).map(function (t, i) {
      return '<li><span class="hall-no">' + (i + 1) + '</span><span class="hall-t">' + esc(t.title) + '</span><span class="hall-m">' + esc(t.domain) + ' · 인용 답변 ' + t.responses + ' · ' + esc(t.cat) + '</span></li>';
    }).join('');
    var hw = h.weeks || [];
    var hnext = hw.slice(1).map(function (w) { return w.slice(5).replace('-', '.'); }).join('·');
    var yrH = (h.grammar || []).filter(function (g) { return g.id === 'year'; })[0];
    var yrLine = yrH && yrH.basePct ? ' — 최신·연도는 3주 전 전체의 ' + (Math.round(yrH.pct / yrH.basePct * 10) / 10) + '배(' + yrH.pct + '% vs ' + yrH.basePct + '%) 살아남았습니다.' : '.';
    return '<div class="hall"><p class="kicker">06 — 장수 제목 명예의 전당</p>'
      + '<h3 class="hall-h">3주 내내 인용된 장수 제목 <b>' + h.n + '개</b> <span class="sec-sub">' + esc(h.from) + ' 인용 제목 ' + h.of + '개 중 ' + h.pct + '%' + (hnext ? ' — ' + hnext + '에도 같은 URL이 인용 목록에 남음' : '') + '</span></h3>'
      + '<p class="hall-lede">3주를 버틴 ' + h.n + '개의 문법: ' + chips + yrLine + '</p>'
      + '<ol class="hall-list">' + rows + '</ol></div>';
  }

  function questionsHTML() {
    var qrs = state.snap.question_results || [];
    if (!qrs.length) return '';
    var chips = qrs.map(function (q) {
      return '<button type="button" class="chip' + (q.slug === state.qslug ? ' on' : '') + '" data-q="' + esc(q.slug) + '">' + esc(q.text) + '</button>';
    }).join('');
    var q = qrs.filter(function (x) { return x.slug === state.qslug; })[0] || qrs[0];
    var list = qTitleList(q);
    var empties = qEmptyModels(q);
    var shown = state.qAll ? list : list.slice(0, 8);
    var rows = shown.map(function (t) {
      return '<li>' + (t.url ? '<a href="' + esc(t.url) + '" target="_blank" rel="noopener nofollow">' + esc(t.title) + '</a>' : '<span class="t-title">' + esc(t.title) + '</span>')
        + '<span class="q-meta-line">' + esc(t.domain) + ' · 인용한 AI ' + t.models.length + '곳: ' + esc(t.models.map(mlabel).join(' · ')) + '</span></li>';
    }).join('');
    return '<section class="qs" id="qs">'
      + '<p class="kicker">04 — 질문별로 보기</p>'
      + '<h2 class="sec-title">질문 하나를 고르면, 그 질문에서 6개 AI가 인용한 제목만 봅니다</h2>'
      + '<div class="chips qchips">' + chips + '</div>'
      + '<h3 class="q-title">“' + esc(q.text) + '” <a class="cat-link" href="' + GRQ + '/q/' + esc(q.slug) + '" target="_blank" rel="noopener">GenRank.com 질문 페이지 ↗</a></h3>'
      + '<p class="q-sum">이 질문에서 6개 AI가 인용한 제목 <b>' + list.length + '개</b> · 두 곳 이상 함께 인용 ' + ovOf(q).shared + '개 · 측정 주 ' + esc((q.data && q.data.week_start) || state.snap.week_start) + ' · <a href="' + BASE + '/q/' + esc(q.slug) + '/">이 질문만 따로 열기 ↗</a></p>'
      + (list.length ? '<ul class="qlist">' + rows + '</ul>' : '<p class="q-note">이 질문의 답변은 아직 출처를 인용하지 않았습니다.</p>')
      + (list.length > 8 ? '<p class="q-more"><button type="button" class="btn-line" data-act="qall">' + (state.qAll ? '접기' : '이 질문의 인용 제목 ' + list.length + '개 모두 보기') + '</button></p>' : '')
      + (empties.length ? '<p class="q-note">출처를 인용한 답변이 없는 AI — ' + esc(empties.map(mlabel).join(' · ')) + ' (인용 0개)</p>' : '')
      + '</section>';
  }

  function titlesHTML(total) {
    var filters = [{ id: "all", label: "전체", n: total }].concat(GRAM.slice().sort(function (a, b) { return (state.counts[b.id] || 0) - (state.counts[a.id] || 0); }).map(function (g) {
      return { id: g.id, label: g.label, n: state.counts[g.id] || 0 };
    }));
    var chips = filters.map(function (f) {
      return '<button type="button" class="chip' + (state.filter === f.id ? ' on' : '') + '" data-filter="' + f.id + '">' + esc(f.label) + ' ' + f.n + '</button>';
    }).join('');
    var list = state.titles.filter(function (t) { return state.filter === "all" || matchIds(t.title).indexOf(state.filter) >= 0; });
    var items = list.map(function (t) {
      var tags = matchIds(t.title).map(function (id) { return GRAM_BY[id].label; }).join(' · ');
      return '<li class="titem">'
        + '<a class="t-link" href="' + esc(t.url) + '" target="_blank" rel="noopener nofollow">' + esc(t.title) + '</a>'
        + '<span class="t-meta">' + esc(t.domain) + ' · ' + esc(TYPE_KO[t.type] || t.type) + ' · 인용 답변 ' + t.responses + ' · 이 도메인을 인용한 AI ' + t.models + '/6곳</span>'
        + '<span class="t-tags">' + esc(tags || '문법 없음') + '</span>'
        + '</li>';
    }).join('');
    return '<section class="titles" id="titles">'
      + '<p class="kicker">07 — 인용 제목 전체</p>'
      + '<h2 class="sec-title">이번 주 6개 AI가 실제로 인용한 글 제목 ' + total + '개 <span class="sec-sub">제목을 누르면 원문이 열립니다 · 상위 50개 인용 도메인의 페이지 기준</span></h2>'
      + '<p class="sec-src"><a class="cat-link" href="' + GRQ + '/c/' + esc(state.key) + '" target="_blank" rel="noopener">GenRank.com ‘' + esc(state.snap && state.snap.name ? state.snap.name : state.key) + '’ 에디션에서 이번 주 인용 제목 원본 보기 ↗</a></p>'
      + '<div class="chips tfilter">' + chips + '</div>'
      + '<ol class="tlist">' + items + '</ol>'
      + (list.length ? '' : '<p class="q-note">이 문법에 해당하는 제목이 이번 주에는 없습니다.</p>')
      + '</section>';
  }

  function rawHTML(total) {
    var c = state.counts;
    var lines = [];
    lines.push('제목 있는 인용 페이지 — citations.domains[].urls[] 중 title 있는 항목 합계 = ' + total);
    lines.push('문법 개수(정규식 매칭, 한 제목이 여러 문법에 걸칠 수 있음) — ' + GRAM.map(function (g) { return g.label + ' ' + (c[g.id] || 0) + ' (' + pct(c[g.id] || 0, total) + '%)'; }).join(' · '));
    GRAM.forEach(function (g) { lines.push('  · ' + g.label + ' — ' + g.rx.toString()); });
    if (state.newInfo) lines.push('이번 주 새 제목 — 이번 주 urls[] ' + total + '개 vs prev_citations urls[] → 새 제목 ' + state.newInfo.added + ' · 유지 ' + state.newInfo.kept);
    var qrs = state.snap.question_results || [];
    qrs.forEach(function (q) {
      var r = q.data.responses || [];
      lines.push('질문 “' + q.text + '” — models ' + r.length + ' · 인용 항목 ' + r.reduce(function (a, x) { return a + (x.citations || []).length; }, 0) + ' · 출처 0개 모델 ' + (qEmptyModels(q).join(', ') || '없음'));
    });
    lines.push('citations.answers[] — ' + ((state.snap.citations && state.snap.citations.answers) || []).map(function (a) { return mlabel(a.model_id) + ' answers ' + a.answers + '/asked ' + a.asked + ' · cited ' + a.cited_answers; }).join(' · '));
    return '<details class="raw"><summary>화면 수치의 API 원시값 보기 (검증용)</summary><pre>' + esc(lines.join('\n')) + '</pre></details>';
  }

  function srcLinksHTML(snap, name) {
    var qs = (snap.questions && snap.questions.questions) || [];
    var qlinks = qs.slice(0, 6).map(function (q) { return '<a href="' + GRQ + '/q/' + esc(q.slug) + '" target="_blank" rel="noopener">' + esc(q.text) + ' ↗</a>'; }).join(' · ');
    return '<section class="src-links">'
      + '<p>원본 대조 — <a href="' + GRQ + '/c/' + esc(state.key) + '" target="_blank" rel="noopener">GenRank.com ‘' + esc(name) + '’ 에디션 ' + esc(snap.week_start) + ' ↗</a></p>'
      + (qlinks ? '<p class="src-q">질문 페이지 — ' + qlinks + '</p>' : '')
      + '<p class="src-q">문서 — <a href="https://www.genrank.com/api/v2/docs.md" target="_blank" rel="noopener">GenRank.com API v2 문서 ↗</a></p>'
      + '</section>';
  }

  /* ───────────────────────── 불러오기 ───────────────────────── */
  function routeKey() {
    var m = location.pathname.match(/^\/c\/([a-z0-9][a-z0-9-]{0,79})\/?$/);
    if (m) return m[1];
    try {
      var q = new URLSearchParams(location.search).get("cat");
      if (q && /^[a-z0-9][a-z0-9-]{0,79}$/.test(q)) return q;
    } catch (e) { /* 무시 */ }
    return BOOT_KEY;
  }

  /* ───────────────────────── 이벤트 ───────────────────────── */
  function goCategory(key) {
    if (!/^[a-z0-9][a-z0-9-]{0,79}$/.test(key)) return;
    if (key === state.key && state.snap) return;
    state.key = key; state.snap = null; state.source = "boot"; state.kw = ""; state.round = 0; state.filter = "all"; state.qslug = null; state.err = null; state.cardI = 0;
    if (history.replaceState) { try { history.replaceState(null, "", "/?cat=" + encodeURIComponent(key)); } catch (e) { /* 무시 */ } }
    renderChrome();
    $("result").innerHTML = '<section class="empty"><p class="kicker">불러오는 중</p><p class="hero-lede">‘' + esc(key) + '’ 카테고리의 이번 주 인용 제목을 불러옵니다…</p></section>';
    refresh();
  }

  document.addEventListener("click", function (ev) {
    var t = ev.target;
    var el = t.closest ? t.closest("[data-act],[data-cat],[data-q],[data-filter],[data-kw],[data-ch]") : null;
    if (!el) return;

    if (el.hasAttribute("data-ch")) {
      var chh = el.getAttribute("data-ch") || "";
      if (chh && chh !== state.channel) {
        state.channel = chh;
        try { localStorage.setItem(CH_KEY, chh); } catch (e) { /* 무시 */ }
        state.ideas = buildIdeas(); render();
        toast(chLabel(chh) + " 기준으로 유통기한 도장을 다시 찍었습니다");
      }
      return;
    }
    if (el.hasAttribute("data-kw")) {
      var kk = el.getAttribute("data-kw") || "";
      state.kw = kk; state.round = 0;
      var kin = $("kw"); if (kin) kin.value = kk;
      state.ideas = buildIdeas();
      var ib = $("ideas"); if (ib) ib.innerHTML = ideasHTML();
      syncCard(); refreshSuggest();
      return;
    }
    if (el.hasAttribute("data-cat")) { goCategory(el.getAttribute("data-cat")); return; }
    if (el.hasAttribute("data-q")) { state.qslug = el.getAttribute("data-q"); state.qAll = false; render(); return; }
    if (el.hasAttribute("data-filter")) { state.filter = el.getAttribute("data-filter"); var sec = $("titles"); if (sec) { var y = window.scrollY; render(); var s2 = $("titles"); if (s2) window.scrollTo(0, y); } else render(); return; }

    var act = el.getAttribute("data-act");
    var i = parseInt(el.getAttribute("data-i") || "-1", 10);
    if (act === "copy") { if (state.ideas[i]) copyText(state.ideas[i].title); }
    else if (act === "ics") { if (state.ideas[i]) icsFor(state.ideas[i].title, state.snap.name || state.key, state.ideas[i]); }
    else if (act === "card") {
      if (state.ideas[i]) {
        state.cardI = i; render();
        var cs = $("card"); if (cs && cs.scrollIntoView) cs.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }
    else if (act === "card-pick") { state.cardI = i; render(); }
    else if (act === "card-download") { downloadCard(); }
    else if (act === "card-share") { shareCard(); }
    else if (act === "copy-text") { var ct = el.getAttribute("data-text") || ""; if (ct) copyText(ct, "수명 연장안 제목을 복사했습니다"); }
    else if (act === "report") { downloadReport(); }
    else if (act === "report-link") { reportLink(); }
    else if (act === "save") {
      var it = state.ideas[i]; if (!it) return;
      if (isSaved(it.title)) { state.saved = state.saved.filter(function (s) { return s.title !== it.title; }); toast("저장을 풀었습니다"); }
      else {
        state.saved.unshift({ title: it.title, key: state.key, catName: state.snap.name || state.key, week: state.snap.week_start || "",
          gram: it.match.map(function (id) { return { id: id, label: GRAM_BY[id].label, count: state.counts[id] || 0 }; }), at: Date.now(),
          ch: state.channel || "portal", pct: predictPct(it.title, state.channel) });
        toast("제목을 저장했습니다 — ‘내 제목 유통기한’에 D-Day가 쌓입니다");
      }
      persistSaved(); render();
    }
    else if (act === "expiry-ics") { icsExpiry(); }
    else if (act === "weekly-ics") { icsWeekly(); }
    else if (act === "copy-saved") { if (state.saved[i]) copyText(state.saved[i].title); }
    else if (act === "del-saved") { state.saved.splice(i, 1); persistSaved(); render(); toast("지웠습니다"); }
    else if (act === "reroll") {
      state.round++;
      state.ideas = buildIdeas();
      var box = $("ideas"); if (box) box.innerHTML = ideasHTML();
      syncCard();
    }
    else if (act === "qall") { state.qAll = !state.qAll; render(); }
    else if (act === "retry") { refresh(); }
  });

  document.addEventListener("input", function (ev) {
    if (ev.target && ev.target.id === "kw") {
      state.kw = ev.target.value;
      state.ideas = buildIdeas();
      var box = $("ideas"); if (box) box.innerHTML = ideasHTML();
      syncCard();
      kickSuggest();
    }
    if (ev.target && ev.target.id === "myTitle") {
      state.myTitle = ev.target.value;
      var co = $("checkOut"); if (co) co.innerHTML = checkOutHTML(state.myTitle);
    }
    if (ev.target && ev.target.id === "catSearch") { doSearch(ev.target.value); }
  });
  document.addEventListener("keydown", function (ev) {
    if (ev.target && ev.target.id === "catSearch" && ev.key === "Enter") {
      ev.preventDefault();
      var first = document.querySelector("#searchResults [data-cat]");
      if (first) first.click();
    }
  });

  function doSearch(q) {
    var box = $("searchResults");
    q = (q || "").trim().toLowerCase();
    if (!q) { box.innerHTML = ""; box.classList.remove("on"); return; }
    var cats = (BOOT && BOOT.cats) || [];
    var hits = cats.filter(function (c) { return (c.name || "").toLowerCase().indexOf(q) >= 0 || (c.name_en || "").toLowerCase().indexOf(q) >= 0 || (c.key || "").indexOf(q) >= 0; }).slice(0, 8);
    box.classList.add("on");
    if (!hits.length) { box.innerHTML = '<p class="sr-empty">검색 결과가 없습니다 — 다른 낱말로 찾아보세요.</p>'; return; }
    box.innerHTML = hits.map(function (c) {
      return '<button type="button" role="option" data-cat="' + esc(c.key) + '">' + esc(c.name) + '<span>' + (c.questions || 0) + '개 질문' + (c.questions ? '' : ' · 측정 전') + '</span></button>';
    }).join("");
  }
  document.addEventListener("click", function (ev) {
    var box = $("searchResults");
    if (box && !box.contains(ev.target) && ev.target.id !== "catSearch") { box.classList.remove("on"); }
  });

  /* ───────────────────────── 시작 ───────────────────────── */
  function init() {
    state.key = routeKey();
    try { var tp = new URLSearchParams(location.search).get("t"); if (tp) state.myTitle = tp.slice(0, 80); } catch (e) { /* 무시 */ }
    if (BOOT && BOOT.findings) state.findings = BOOT.findings;
    renderFront();
    if (BOOT && BOOT.snapshots && BOOT.snapshots[state.key]) {
      state.source = "boot";
      state.snap = BOOT.snapshots[state.key];
      state.kw = state.snap.name || "";
      state.titles = titlesOf(state.snap);
      state.counts = countPatterns(state.titles);
      state.newInfo = newThisWeek(state.snap, state.titles);
      var qrs = state.snap.question_results || [];
      state.qslug = qrs.length ? qrs[0].slug : null;
      state.ideas = buildIdeas();
      render();
    } else {
      renderChrome();
    }
    refresh();
    refreshSources();
    refreshSuggest();
    refreshLifespan();
    if (document.fonts && document.fonts.load) {
      try {
        document.fonts.load('700 80px "AIC Serif KR"').then(redrawCard, function () {});
        if (document.fonts.ready) document.fonts.ready.then(redrawCard, function () {});
      } catch (e) { /* 무시 */ }
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
