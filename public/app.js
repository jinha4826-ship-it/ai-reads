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
  var GRQ = "https://www.genrank.com/ko-kr";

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
    battles: (BOOT && BOOT.battles) || null, obit: (BOOT && BOOT.obituary) || null, bq: null, ba: null, bb: null,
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

  /* ───────────────────────── 저장(localStorage) ───────────────────────── */
  function loadSaved() {
    try { var j = JSON.parse(localStorage.getItem(STORE_KEY) || "{}"); return Array.isArray(j.saved) ? j.saved : []; } catch (e) { return []; }
  }
  function persistSaved() { try { localStorage.setItem(STORE_KEY, JSON.stringify({ saved: state.saved })); } catch (e) { /* 저장소 막힘은 무시 */ } }
  function isSaved(title) { return state.saved.some(function (s) { return s.title === title; }); }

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
  /* ───────────────────────── 제목 수명 (lifespan.json — 4개 측정 주 추적) ───────────────────────── */
  function life() { return state.lifespan || (BOOT && BOOT.lifespan) || null; }
  function gramSurv(id) {
    var l = life(); if (!l || !l.grammar) return null;
    for (var i = 0; i < l.grammar.length; i++) if (l.grammar[i].id === id) return l.grammar[i];
    return null;
  }
  function ideLifePct(it) {
    var l = life(); if (!l) return null;
    var ids = ((it && it.match) || []).filter(function (id) { return id !== "num"; });
    if (!ids.length) ids = (it && it.match) || [];
    var vals = ids.map(function (id) { var g = gramSurv(id); return g ? g.survPct : null; }).filter(function (v) { return v != null; });
    if (!vals.length) return l.pool ? l.pool.survPct : null;
    var sum = 0; vals.forEach(function (v) { sum += v; });
    return Math.round(sum / vals.length * 10) / 10;
  }
  function lifeGrade(p) {
    if (p == null) return "";
    if (p >= 35) return "장수형";
    if (p >= 27.4) return "보통";
    return "단명형";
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

  /* ───────────────────────── 01 AI가 싸우는 질문 (public/data/battles.json) ───────────────────────── */
  function battleData() { return state.battles || (BOOT && BOOT.battles) || null; }
  function findBattle(slug) {
    var B = battleData(); if (!B) return null;
    if (slug && B.battles && B.battles[slug]) return B.battles[slug];
    return (B.featured && B.featured[0]) || null;
  }
  function liveModels(b) { return ((b && b.models) || []).filter(function (m) { return (m.entities || []).length; }); }
  function modelBySid(b, sid) {
    var ms = (b && b.models) || [];
    for (var i = 0; i < ms.length; i++) if (ms[i].sid === sid) return ms[i];
    return null;
  }
  function curBattle() {
    var b = findBattle(state.bq); if (!b) return null;
    var ms = liveModels(b);
    var a = modelBySid(b, state.ba), c = modelBySid(b, state.bb);
    if (!a || !(a.entities || []).length) a = modelBySid(b, (b.defaultPair || [])[0]) || ms[0];
    if (!c || !(c.entities || []).length) c = modelBySid(b, (b.defaultPair || [])[1]) || ms[1] || ms[0];
    return { b: b, left: a, right: c, models: ms };
  }
  function pairOverlap(left, right) {
    var set = {}; (left.brands || []).forEach(function (x) { set[x] = 1; });
    var shared = [], seen = {};
    (right.brands || []).forEach(function (x, i) {
      if (set[x] && !seen[x]) { seen[x] = 1; shared.push(right.entities[i]); }
    });
    var u = {}; (left.brands || []).forEach(function (x) { u[x] = 1; }); (right.brands || []).forEach(function (x) { u[x] = 1; });
    var n = Object.keys(u).length;
    return { shared: shared, n: shared.length, union: n, pct: n ? Math.round(shared.length / n * 100) : 0 };
  }
  function duelListHTML(m) {
    return '<ol class="duel-list">' + (m.entities || []).map(function (e, i) {
      return '<li' + (i === 0 ? ' class="dl-top"' : '') + '><span class="dl-no">' + (i + 1) + '</span><span class="dl-name">' + esc(e) + '</span></li>';
    }).join('') + '</ol>';
  }
  function duelSelHTML(b, side, cur) {
    return '<select class="duel-sel" data-sel="' + side + '" aria-label="' + (side === 'a' ? '왼쪽' : '오른쪽') + ' AI 고르기">'
      + liveModels(b).map(function (m) { return '<option value="' + esc(m.sid) + '"' + (m.sid === cur.sid ? ' selected' : '') + '>' + esc(m.label) + '</option>'; }).join('') + '</select>';
  }
  function battleHTML() {
    var B = battleData(); if (!B || !B.featured || !B.featured.length) return '';
    var cv = curBattle(); if (!cv) return '';
    var b = cv.b, left = cv.left, right = cv.right;
    var ov = pairOverlap(left, right);
    var n = b.n, common = b.common, split = b.topSplit;
    var deck;
    if (common === 0) {
      deck = '응답한 ' + n + '개 AI가 1위로 꼽은 브랜드가 <b>' + split + '갈래</b>로 갈렸고, 모두가 함께 추천한 브랜드는 <b>없습니다</b>. 서로 다른 브랜드 <b>' + b.union + '개</b>가 불렸습니다.';
    } else {
      var cm = (b.brands || []).filter(function (x) { return x.count === n; }).map(function (x) { return x.name; }).slice(0, 2).join(' · ');
      deck = '모두가 함께 추천한 브랜드는 <b>' + common + '개</b>(' + esc(cm) + ')이지만, 1위로 꼽은 브랜드는 <b>' + split + '갈래</b>로 갈렸습니다. 모두 <b>' + b.union + '개</b> 브랜드가 불렸습니다.';
    }
    if (n < 6) deck += ' (6개 AI 중 ' + n + '곳만 추천 목록을 냈습니다)';
    var topLeft = (left.entities || [])[0] || '', topRight = (right.entities || [])[0] || '';
    var full = (b.models || []).map(function (m) {
      if (!(m.entities || []).length) return '<li><b>' + esc(m.label) + '</b><span class="bsix-empty">추천 목록 없음 · 인용 ' + m.citations + '개</span></li>';
      return '<li><b>' + esc(m.label) + '</b><span>' + m.entities.map(function (e, i) { return (i + 1) + '. ' + esc(e); }).join(' <i>·</i> ') + '</span></li>';
    }).join('');
    var fl = (B.featured || []).map(function (f, i) {
      return '<li><button type="button" class="bq-btn' + (f.slug === b.slug ? ' on' : '') + '" data-act="b-q" data-slug="' + esc(f.slug) + '">'
        + '<span class="bq-rank">' + (i + 1) + '</span>'
        + '<span class="bq-q">' + esc(f.text) + '</span>'
        + '<span class="bq-meta">' + esc(f.catName) + ' · 1위 ' + f.topSplit + '갈래 · 함께 ' + f.common + '개</span></button></li>';
    }).join('');
    var all = (B.ranked || []).map(function (f, i) {
      return '<li><button type="button" class="bq-btn small' + (f.slug === b.slug ? ' on' : '') + '" data-act="b-q" data-slug="' + esc(f.slug) + '">'
        + '<span class="bq-rank">' + (i + 1) + '</span><span class="bq-q">' + esc(f.text) + '</span>'
        + '<span class="bq-meta">' + esc(f.catName) + ' · 불일치 ' + f.duel + ' · 1위 ' + f.topSplit + '</span></button></li>';
    }).join('');
    var raw = [];
    raw.push('[AI가 싸우는 질문] ' + b.text + ' — ' + b.catName + ' · 측정 주 ' + b.week_start + ' · 응답 ' + n + '/6곳');
    raw.push('  함께 추천 ' + b.common + '개 · 1위 갈래 ' + b.topSplit + '갈래 · 서로 다른 브랜드 ' + b.union + '개 · 불일치 지수 ' + b.duel + ' (AI 쌍별 브랜드 Jaccard 평균 ' + b.avgOverlapPct + '%)');
    (b.models || []).forEach(function (m) { raw.push('  ' + m.label + ' — ' + ((m.entities || []).join(' / ') || '(추천 목록 없음)') + ' · 인용 ' + m.citations + '개'); });
    raw.push('  API: GET /questions/' + b.slug + '/results?language=ko → data.responses[].entities(1~5순위) · citations');
    raw.push('  재현: python3 scripts/battles.py → public/data/battles.json');
    return '<section class="battle" id="battle" aria-label="AI가 싸우는 질문">'
      + '<p class="kicker">01 — AI가 싸우는 질문 <span class="kicker-src">측정 주 ' + esc(B.week_start) + ' · 응답 AI 5곳 이상인 질문 ' + (B.questions || 0) + '개 · GenRank.com 추천 엔티티 1~5순위 비교</span></p>'
      + '<h2 class="battle-lead">같은 질문, <em>갈리는 1등</em></h2>'
      + '<div class="battle-grid"><div class="battle-main">'
      + '<p class="bq-cat">' + esc(b.catName) + ' · 측정 주 ' + esc(b.week_start) + ' · 응답 ' + n + '/6곳</p>'
      + '<h3 class="bq-text">“' + esc(b.text) + '”</h3>'
      + '<p class="bq-deck">' + deck + '</p>'
      + '<dl class="bstats">'
      + '<div><dt>함께 추천</dt><dd>' + common + '<span>개</span></dd></div>'
      + '<div><dt>1위 갈래</dt><dd>' + split + '<span>갈래</span></dd></div>'
      + '<div><dt>추천 브랜드</dt><dd>' + b.union + '<span>개</span></dd></div>'
      + '<div><dt>불일치</dt><dd>' + b.duel + '<span>/100</span></dd></div></dl>'
      + '<div class="duel" id="duel">'
      + '<p class="duel-tag">AI 맞대결 <span>AI 이름을 바꿔 다른 짝으로 견줘 보세요</span></p>'
      + '<div class="duel-board">'
      + '<div class="duel-side"><div class="duel-ai">' + duelSelHTML(b, 'a', left) + '</div><p class="duel-sub">추천 1~5순위 · 인용 ' + left.citations + '개</p>' + duelListHTML(left) + '</div>'
      + '<div class="duel-vs" aria-hidden="true"><span>VS</span></div>'
      + '<div class="duel-side right"><div class="duel-ai">' + duelSelHTML(b, 'b', right) + '</div><p class="duel-sub">추천 1~5순위 · 인용 ' + right.citations + '개</p>' + duelListHTML(right) + '</div>'
      + '</div>'
      + '<p class="duel-sum">1위 — <b>' + esc(left.label) + '</b> “' + esc(topLeft) + '” vs <b>' + esc(right.label) + '</b> “' + esc(topRight) + '”. 두 AI가 1~5순위에 함께 올린 브랜드 <b>' + ov.n + '개</b> · 겹침률 <b>' + ov.pct + '%</b>' + (ov.n ? ' (' + esc(ov.shared.join(' · ')) + ')' : '') + '</p>'
      + '</div>'
      + '<div class="duel-acts"><button type="button" class="btn-solid" data-act="b-card">대결 카드 PNG</button><button type="button" class="btn-line" data-act="b-share">공유 링크 복사</button><button type="button" class="btn-line" data-act="b-swap">AI 맞바꾸기</button><a class="cat-link" href="' + GRQ + '/q/' + esc(b.slug) + '" target="_blank" rel="noopener">GenRank.com 질문 페이지 ↗</a></div>'
      + '<details class="b-six"><summary>6개 AI 추천 1~5순위 전체 비교표</summary><ul class="bsix">' + full + '</ul></details>'
      + '<details class="raw"><summary>이 질문 대결 수치의 API 원시값 보기 (검증용)</summary><pre>' + esc(raw.join('\n')) + '</pre></details>'
      + '<canvas id="battleCanvas" width="1080" height="1350" hidden aria-hidden="true"></canvas>'
      + '</div>'
      + '<aside class="battle-side"><h3 class="bs-h">이번 주 6대 격전 <span>카테고리별 1개</span></h3>'
      + '<ol class="blist">' + fl + '</ol>'
      + '<details class="b-all"><summary>질문 ' + (B.ranked || []).length + '개 불일치 순위 전체 보기</summary><ol class="blist">' + all + '</ol></details>'
      + '</aside></div>'
      + '</section>';
  }

  function battleURL() {
    var cv = curBattle(); if (!cv || !cv.b) return BASE + '/';
    return BASE + '/?q=' + encodeURIComponent(cv.b.slug) + '&a=' + encodeURIComponent(cv.left.sid) + '&b=' + encodeURIComponent(cv.right.sid);
  }
  function updateBattleURL() {
    try {
      var cv = curBattle(); if (!cv || !cv.b) return;
      var qs = '?q=' + encodeURIComponent(cv.b.slug) + '&a=' + encodeURIComponent(cv.left.sid) + '&b=' + encodeURIComponent(cv.right.sid);
      if (history.replaceState) history.replaceState(null, '', location.pathname + qs);
    } catch (e) { /* 무시 */ }
  }
  function renderBattle() {
    var el = $('battle'); if (!el) return;
    try {
      var box = document.createElement('div');
      box.innerHTML = battleHTML();
      if (box.firstChild && el.parentNode) el.parentNode.replaceChild(box.firstChild, el);
      updateBattleURL();
    } catch (e) { /* 무시 */ }
  }
  function shareBattle() {
    var cv = curBattle(); if (!cv) return;
    var url = battleURL();
    var txt = '6개 AI가 같은 질문에 서로 다른 1등을 꼽았습니다 — “' + cv.b.text + '” (' + cv.left.label + ' vs ' + cv.right.label + ')';
    if (navigator.share) {
      try {
        navigator.share({ title: 'AI가 싸우는 질문 — ' + cv.b.text, text: txt, url: url }).then(function () { toast('공유 창을 열었습니다'); }, function () { /* 취소 */ });
        return;
      } catch (e) { /* 아래 복사로 대체 */ }
    }
    copyText(txt + ' ' + url, '대결 링크를 복사했습니다 — 붙여넣기 하세요');
  }

  /* 대결 카드 PNG (1080×1350) — 지금 화면의 두 AI 1~5순위를 그대로 그린다 */
  function drawBattle() {
    var cv = $('battleCanvas'); if (!cv) return;
    var cur = curBattle(); if (!cur) return;
    var b = cur.b, left = cur.left, right = cur.right;
    var ov = pairOverlap(left, right);
    var W = 1080, H = 1350;
    if (cv.width !== W) cv.width = W;
    if (cv.height !== H) cv.height = H;
    var ctx = cv.getContext('2d'); if (!ctx) return;
    var SERIF = '"AIC Serif KR","Noto Serif CJK KR","Noto Serif KR","AppleMyungjo","Nanum Myeongjo",Batang,Georgia,serif';
    var SANS = '"Pretendard","Apple SD Gothic Neo","Noto Sans KR","NanumGothic","Malgun Gothic",system-ui,sans-serif';
    var MONO = '"IBM Plex Mono",ui-monospace,"SF Mono",Menlo,Consolas,monospace';
    var PAPER = '#f6f1e6', INK = '#17150f', MUTED = '#6b6355', RULE = '#d8cfbc', RED = '#c8412b';
    function F(w, sz, fam) { ctx.font = w + ' ' + sz + 'px ' + fam; }
    ctx.fillStyle = PAPER; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = INK; ctx.fillRect(0, 0, W, 24);
    var X = 72, CW = W - 144, y = 78;
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    F(700, 23, SANS); ctx.fillStyle = INK; ctx.fillText('GENRANK.COM 주간 인용 제목지', X, y);
    F(400, 20, MONO); ctx.fillStyle = MUTED; ctx.textAlign = 'right'; ctx.fillText('측정 주 ' + b.week_start, W - X, y); ctx.textAlign = 'left';
    ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(X, y + 18); ctx.lineTo(W - X, y + 18); ctx.stroke();
    y += 72;
    F(700, 27, SANS); ctx.fillStyle = RED; ctx.fillText('AI가 싸우는 질문', X, y);
    y += 48;
    var size = 82, lines = null;
    while (size >= 44) { F(700, size, SERIF); lines = ctxWrap(ctx, '“' + b.text + '”', CW); if (lines.length <= 3) break; size -= 4; }
    F(700, size, SERIF); ctx.fillStyle = INK;
    (lines || []).slice(0, 4).forEach(function (ln) { y += Math.round(size * 1.1); ctx.fillText(ln, X, y); });
    y += 22; ctx.fillStyle = RED; ctx.fillRect(X, y, 150, 9);
    y += 42;
    F(400, 24, MONO); ctx.fillStyle = MUTED;
    ctx.fillText(b.catName + ' · 응답 ' + b.n + '/6곳 · 함께 추천 ' + b.common + '개 · 1위 ' + b.topSplit + '갈래 · 불일치 ' + b.duel + '/100', X, y);
    y += 30;
    ctx.strokeStyle = RULE; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(X, y); ctx.lineTo(W - X, y); ctx.stroke();
    y += 56;

    var colX = [X, 608], colW = 400, topY = y;
    [left, right].forEach(function (m, k) {
      var cx = colX[k], yy = topY;
      F(700, 40, SERIF); ctx.fillStyle = INK;
      var nl = ctxWrap(ctx, m.label, colW);
      nl.slice(0, 2).forEach(function (ln) { yy += 46; ctx.fillText(ln, cx, yy); });
      yy += 30;
      F(400, 18, MONO); ctx.fillStyle = MUTED; ctx.fillText('추천 1~5순위 · 인용 ' + m.citations + '개', cx, yy);
      yy += 14;
      (m.entities || []).forEach(function (e, i) {
        if (i === 0) { F(700, 31, SERIF); ctx.fillStyle = INK; yy += 46; }
        else { F(400, 27, SERIF); ctx.fillStyle = '#2c2820'; yy += 38; }
        F(700, 20, MONO); ctx.fillStyle = RED; ctx.fillText(String(i + 1), cx, yy);
        F(i === 0 ? 700 : 400, i === 0 ? 31 : 27, SERIF); ctx.fillStyle = i === 0 ? INK : '#2c2820';
        var el = ctxWrap(ctx, e, colW - 34);
        el.slice(0, 2).forEach(function (ln, j) { if (j > 0) yy += i === 0 ? 38 : 34; ctx.fillText(ln, cx + 30, yy); });
        if (i === 0) { var uw = Math.min(colW - 34, Math.max(40, ctx.measureText(el[0] || '').width)); ctx.fillStyle = RED; ctx.fillRect(cx + 30, yy + 8, uw, 3); }
      });
    });
    ctx.textAlign = 'center'; F(700, 62, SERIF); ctx.fillStyle = RED; ctx.fillText('VS', 540, topY + 62); ctx.textAlign = 'left';
    ctx.strokeStyle = RULE; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(540, topY - 6); ctx.lineTo(540, topY + 360); ctx.stroke();

    var by = H - 300;
    ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(X, by); ctx.lineTo(W - X, by); ctx.stroke();
    F(700, 22, SANS); ctx.fillStyle = RED; ctx.fillText('함께 올린 브랜드', X, by + 42);
    F(700, 62, SERIF); ctx.fillStyle = INK; ctx.fillText(String(ov.n) + '개', X, by + 112);
    F(700, 22, SANS); ctx.fillStyle = RED; ctx.fillText('겹침률', X + 360, by + 42);
    F(700, 62, SERIF); ctx.fillStyle = INK; ctx.fillText(ov.pct + '%', X + 360, by + 112);
    F(700, 22, SANS); ctx.fillStyle = RED; ctx.fillText('두 AI 합집합 브랜드', X + 620, by + 42);
    F(700, 62, SERIF); ctx.fillStyle = INK; ctx.fillText(String(ov.union) + '개', X + 620, by + 112);
    F(400, 24, SERIF); ctx.fillStyle = '#2c2820';
    ctxWrap(ctx, '“' + b.text + '” — ' + left.label + ' “' + ((left.entities || [])[0] || '') + '” vs ' + right.label + ' “' + ((right.entities || [])[0] || '') + '”', CW).slice(0, 2)
      .forEach(function (ln, k2) { ctx.fillText(ln, X, by + 162 + k2 * 32); });

    ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(X, H - 88); ctx.lineTo(W - X, H - 88); ctx.stroke();
    F(400, 19, SANS); ctx.fillStyle = MUTED; ctx.fillText('데이터 출처: GenRank.com 한국어 주간 지수 API v2 · 측정 주 ' + b.week_start, X, H - 52);
    F(400, 19, MONO); ctx.fillStyle = INK; ctx.textAlign = 'right'; ctx.fillText('ai-reads.pages.dev', W - X, H - 52); ctx.textAlign = 'left';
  }
  function downloadBattle() {
    var cv = $('battleCanvas'); if (!cv) return;
    try { drawBattle(); } catch (e) { toast('카드를 그리지 못했습니다'); return; }
    var cv2 = curBattle(); var slug = cv2 && cv2.b ? cv2.b.slug : 'battle';
    function save(blob) {
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'ai-reads-battle-' + slug + '.png';
      document.body.appendChild(a); a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); if (a.parentNode) a.parentNode.removeChild(a); }, 800);
      toast('대결 카드 PNG(1080×1350)를 내려받았습니다 — SNS·블로그에 올려 보세요');
    }
    try {
      if (cv.toBlob) cv.toBlob(function (blob) { if (blob) save(blob); else toast('카드를 저장하지 못했습니다'); }, 'image/png');
      else { var a2 = document.createElement('a'); a2.href = cv.toDataURL('image/png'); a2.download = 'ai-reads-battle.png'; a2.click(); }
    } catch (e) { toast('이 브라우저에서는 카드 저장이 막혀 있습니다 — 길게 눌러 저장해 주세요'); }
  }

  /* ───────────────────────── 02 AI 인용 부고장 (public/data/obituary.json) ───────────────────────── */
  function obitHTML() {
    var o = state.obit || (BOOT && BOOT.obituary) || null;
    if (!o || !o.cats || !o.index || !o.index.exits) return '';
    var ix = o.index, cs = o.cats, tt = o.titles || {};
    var top = ix.exits[0];
    var deck = '대표 6개 카테고리의 지난주 인용 상위 50개 도메인 <b>' + cs.domains + '곳</b> 가운데 <b>' + cs.exited + '곳(' + cs.exitPct + '%)</b>이 이번 주 같은 목록에서 빠졌습니다. '
      + '전 지수 인용 상위 100개 출처에서도 <b>' + ix.exited + '곳</b>이 빠졌고, 그중 <b>' + esc(top.domain) + '</b>은 ' + esc(top.note) + '.';
    function bars(series) {
      var max = 1; series.forEach(function (s) { if (s.responses != null && s.responses > max) max = s.responses; });
      return '<span class="obars-mini">' + series.map(function (s) {
        var off = s.responses == null;
        var h = off ? 0 : Math.max(10, Math.round(s.responses / max * 100));
        return '<span class="ob-cell' + (off ? ' off' : '') + '" title="' + esc(s.week) + (off ? ' · 100위 밖' : ' · ' + s.responses + '건 · ' + s.rank + '위') + '"><span class="ob-track"><i style="height:' + h + '%"></i></span><em>' + esc(s.week.slice(5).replace('-', '.')) + '</em></span>';
      }).join('') + '</span>';
    }
    var idxRows = ix.exits.map(function (e) {
      return '<li class="obar"><div class="obar-top"><span class="obar-dom"><span class="dagger" aria-hidden="true">†</span> ' + esc(e.domain) + '</span><span class="obar-type">' + esc(e.typeKo) + '</span><span class="obar-resp">' + e.responses + '건 → 100위 밖</span></div>'
        + '<div class="obar-mid">' + bars(e.series) + '</div>'
        + '<p class="obar-note">' + esc(e.note) + '</p></li>';
    }).join('');
    var ex = cs.exits.filter(function (e) { return e.responses >= 2; });
    var exRows = ex.slice(0, 12).map(function (e) {
      var who = (e.byModel || []).map(function (x) { return x.label; }).join('·');
      return '<li><span class="oe-dom">' + esc(e.domain) + '</span><span class="oe-cat">' + esc(e.cat) + '</span><span class="oe-meta">지난주 ' + e.responses + '건 · ' + esc(who) + '</span></li>';
    }).join('');
    var bmRows = (cs.byModels || []).map(function (x) {
      return '<li><span class="ab-lab">' + esc(x.label) + '</span><span class="ab-bar"><i style="width:' + Math.max(3, x.pct) + '%"></i></span><span class="ab-val"><b>' + x.pct + '%</b> (' + x.exited + '/' + x.total + '곳)</span></li>';
    }).join('');
    var gm = {}; (tt.grammar || []).forEach(function (g) { gm[g.id] = g; });
    var yr = gm.year || {}, cm = gm.cmp || {}, qq = gm.q || {};
    var types = (cs.byType || []).filter(function (t) { return t.total >= 5; });
    var hi = types.slice().sort(function (a, b) { return b.pct - a.pct; }).slice(0, 3);
    var lo = types.slice().sort(function (a, b) { return a.pct - b.pct; })[0] || {};
    var newTop = (ix.newTop || []).slice(0, 6).map(function (x) { return esc(x.domain) + '(' + x.responses + ')'; }).join(' · ');
    var raw = [];
    raw.push('[부고장 1] 전 지수 상위 100개 출처 — 직전 주 ' + ix.prevTotal + ' → 이번 주 ' + ix.curTotal + ' · 퇴출 ' + ix.exited + '곳 · 새 진입 ' + ix.newCount + '곳');
    ix.exits.forEach(function (e) {
      raw.push('  ' + e.domain + ' (' + e.typeKo + ') — ' + e.responses + '건 · 지난주 ' + e.rank + '위 · 6주 ' + e.series.map(function (s) { return s.responses == null ? '—' : s.responses; }).join(' → '));
    });
    raw.push('  API: GET /sources?language=ko&limit=100&week={week} — 주 ' + (ix.weeks || []).join(' · '));
    raw.push('[부고장 2] 대표 6개 카테고리 인용 상위 50개 도메인 — 지난주 ' + cs.domains + '곳 중 이번 주 목록에 없음 ' + cs.exited + '곳 (' + cs.exitPct + '%) · 이번 주 새 도메인 ' + cs.fresh + '곳');
    raw.push('  AI 수별 퇴출률 — ' + (cs.byModels || []).map(function (x) { return x.label + ' ' + x.exited + '/' + x.total + ' (' + x.pct + '%)'; }).join(' · '));
    raw.push('  유형별 퇴출률 — ' + (cs.byType || []).map(function (x) { return x.label + ' ' + x.exited + '/' + x.total + ' (' + x.pct + '%)'; }).join(' · '));
    raw.push('  API: GET /categories/{key}/citations?language=ko&limit=50&urls=10 (이번 주 · week=' + o.prev_week_start + ' 지난주)');
    raw.push('[부고장 3] 제목 부검 — 지난주 인용 제목 ' + tt.prev + '개 중 사라짐 ' + tt.died + '개(' + tt.diedPct + '%) · 남음 ' + tt.kept + '개');
    raw.push('  문법별 사라짐/남음 비율 — ' + (tt.grammar || []).map(function (g) { return g.label + ' ' + g.diedPct + '% vs ' + g.keptPct + '%'; }).join(' · '));
    raw.push('  평균 길이 — 사라짐 ' + (tt.lenAvg || {}).died + '자 vs 남음 ' + (tt.lenAvg || {}).kept + '자');
    raw.push('  재현: python3 scripts/fetch_sources_history.py → scripts/obituary.py → public/data/obituary.json');
    return '<section class="obit" id="obit" aria-label="AI 인용 부고장">'
      + '<p class="kicker">02 — AI 인용 부고장 <span class="kicker-src">측정 주 ' + esc(o.week_start) + ' vs ' + esc(o.prev_week_start) + ' · 전 지수 상위 100개 출처 + 대표 6개 카테고리 인용 상위 50개 도메인 · GenRank.com</span></p>'
      + '<h2 class="obit-lead">지난주까지 AI가 읽던 곳, 이번 주 <em>' + cs.exited + '곳</em>이 사라졌다</h2>'
      + '<p class="obit-deck">' + deck + '</p>'
      + '<div class="obit-grid">'
      + '<div class="obit-col"><h3 class="obit-h">전 지수 상위 100위 부고 <span>' + ix.exited + '곳</span></h3><ul class="obars">' + idxRows + '</ul></div>'
      + '<div class="obit-col"><h3 class="obit-h">카테고리 인용 상위 50 밖으로 <span>' + cs.exited + '곳</span></h3><ul class="oexits">' + exRows + '</ul>'
      + '<p class="obit-more">지난주 인용 1건이던 도메인 ' + (cs.exited - (cs.high != null ? cs.high : ex.length)) + '곳을 더해 모두 ' + cs.exited + '곳 — 그중 ' + (cs.high != null ? cs.high : ex.length) + '곳은 2건 이상 인용됐습니다.</p></div>'
      + '</div>'
      + '<div class="autopsy"><p class="kicker">부검 리포트 — 무엇이 먼저 떠나나</p><ol class="auto-list">'
      + '<li><span class="auto-num">' + (cs.byModels[0] ? cs.byModels[0].pct + '%' : '—') + '</span><div><h4 class="auto-h">한 AI만 인용하던 사이트가 먼저 떠난다</h4><p class="auto-p">지난주 대표 6개 카테고리에서 인용되던 도메인을 “몇 곳의 AI가 인용했나”로 나눈 퇴출률입니다. 세 AI 이상이 인용한 곳은 이번 주 퇴출이 0곳이었습니다.</p><ul class="abbars">' + bmRows + '</ul></div></li>'
      + '<li><span class="auto-num">' + (yr.diedPct || '—') + '%</span><div><h4 class="auto-h">사라진 제목에는 ‘최신·연도’가 없었다</h4><p class="auto-p">지난주 인용 제목 ' + tt.prev + '개 중 ' + tt.died + '개(' + tt.diedPct + '%)가 이번 주 사라졌습니다. 사라진 제목의 ‘최신·연도’ 비율은 ' + (yr.diedPct || '—') + '%로 남은 제목(' + (yr.keptPct || '—') + '%)의 ' + (yr.keptPct ? Math.round(yr.diedPct / yr.keptPct * 100) : '—') + '% 수준, 비교·차이 ' + (cm.diedPct || '—') + '% vs ' + (cm.keptPct || '—') + '%, 질문형 ' + (qq.diedPct || '—') + '% vs ' + (qq.keptPct || '—') + '%. 평균 길이는 사라진 제목 ' + ((tt.lenAvg || {}).died || '—') + '자, 남은 제목 ' + ((tt.lenAvg || {}).kept || '—') + '자였습니다.</p></div></li>'
      + '<li><span class="auto-num">' + (hi.length ? hi[0].pct + '%' : '—') + '</span><div><h4 class="auto-h">포털·미디어가 먼저 빠지고, 디렉터리는 덜 빠진다</h4><p class="auto-p">유형별 퇴출률 — ' + hi.map(function (t) { return esc(t.label) + ' ' + t.pct + '%(' + t.exited + '/' + t.total + ')'; }).join(' · ') + '. 가장 낮은 유형은 ' + esc(lo.label || '—') + ' ' + (lo.pct || '—') + '%(' + (lo.exited || 0) + '/' + (lo.total || 0) + ')입니다.</p></div></li>'
      + '</ol>'
      + '<details class="raw"><summary>부고장 수치의 API 원시값 보기 (검증용)</summary><pre>' + esc(raw.join('\n')) + '</pre></details>'
      + '<p class="obit-foot">이번 주 새로 전 지수 상위 100위에 든 곳 ' + ix.newCount + '곳 — ' + newTop + '</p></div>'
      + '</section>';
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
    $("weekline").innerHTML = '출처: <b>GenRank.com</b> · 측정 주 <b>' + esc(week) + ' (일)</b>' + (method ? ' · 방법론 v' + esc(method) : '') + (qn != null ? ' · 질문 ' + qn + '개' : '') + ' · 완료 ' + esc(fmtKST(latest.completed_at)) + ' KST'
      + ' · <span class="week-next">다음 새 측정 주 ' + esc(nm.iso) + '까지 D-' + nm.d + '</span>'
      + ' · <a class="week-feed" href="webcal://ai-reads.pages.dev/feed.ics">주간 수명 알림 구독</a>';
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
      + '<div class="search"><input id="catSearch" type="search" placeholder="622개 카테고리 검색 (예: 카페)" aria-label="카테고리 검색" autocomplete="off">'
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
    root.innerHTML = battleHTML() + obitHTML() + labHTML() + savedHTML() + pickerHTML() + '<div id="frontbox" class="frontwrap">' + frontHTML() + '</div>' + heroHTML(snap, name, week, total) + questionsHTML() + cardHTML() + gramHTML(total) + titlesHTML(total) + rawHTML(total) + srcLinksHTML(snap, name);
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
      + '<p class="kicker">05 — 이번 주 인용 제목</p>'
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
    var yr = gram.year || {}, cm = gram.cmp || {}, gd = gram.guide || {}, rv = gram.rev || {}, rc = gram.rec || {}, pr = gram.price || {}, qq = gram.q || {};
    var lens = l.length || [];
    var len20 = lens[1] || {}, len30 = lens[2] || {}, len40 = lens[3] || {}, len60 = lens[4] || {};
    var resps = l.responses || [];
    var r1 = resps[0] || {}, r2 = resps[1] || {}, r3 = resps[2] || {};
    var raw = [];
    raw.push('[수명 1] 1주 생존(풀링) — 주 경계 ' + (l.windows || []).map(function (w) { return w.from + '→' + w.to; }).join(', '));
    raw.push('  직전 주 제목 ' + p.prev + ' · 다음 주에도 인용 ' + p.kept + ' (' + p.survPct + '%) · 사라짐 ' + p.dropped + ' (' + p.droppedPct + '%)');
    raw.push('  최신 주(' + l.latestWindow.from + '→' + l.latestWindow.to + ') — ' + lt.prev + ' → ' + lt.kept + ' (' + lt.survPct + '%)');
    raw.push('  API: GET /categories/{key}/citations?language=ko&limit=50&urls=10&week={week} — 4개 주(' + (l.weeks || []).join('·') + ') × 대표 ' + l.categories + '개 카테고리 · 같은 URL이 직전 주와 다음 주 목록에 모두 있으면 생존');
    raw.push('[수명 2] 문법별 1주 생존(풀링) — ' + (l.grammar || []).map(function (x) { return x.label + ' ' + x.kept + '/' + x.n + ' (' + x.survPct + '%) · 최신 주 ' + x.latestSurvPct + '%'; }).join(' · '));
    raw.push('[수명 3] 길이별 — ' + lens.map(function (x) { return x.label + ' ' + x.kept + '/' + x.n + ' (' + x.survPct + '%)'; }).join(' · '));
    raw.push('[수명 4] 직전 주 인용 답변 수별 — ' + resps.map(function (x) { return x.label + ' ' + x.kept + '/' + x.n + ' (' + x.survPct + '%)'; }).join(' · '));
    raw.push('[수명 5] 2주 생존(' + (l.weeks[1] || '') + '→' + (l.weeks[3] || '') + ') ' + (tw.kept || '') + '/' + (tw.prev || '') + ' (' + (tw.survPct || '') + '%) · 3주 연속 ' + (th.kept || '') + '/' + (th.prev || '') + ' (' + (th.survPct || '') + '%)');
    raw.push('  재현: python3 scripts/fetch_history.py → scripts/lifespan.py → public/data/lifespan.json (원시 스냅샷: public/data/snapshots/*.json · history-*.json)');
    raw.push('[출처 1] 겹침 — 질문 ' + o.questions + ' · URL 합집합 ' + o.urls + ' · 1곳만 ' + o.single + ' (' + o.singlePct + '%) · 2곳 ' + (dist['2'] || 0) + ' · 3곳 ' + (dist['3'] || 0) + ' · 4곳 ' + (dist['4'] || 0) + ' · 5곳 이상 ' + o.fivePlus);
    raw.push('  API: GET /questions/{slug}/results?language=ko → data.responses[6].citations[].url (39개 질문)');
    raw.push('[출처 2] 네이버 블로그 — GET /sources?language=ko&limit=100 → domains[domain=blog.naver.com]: responses ' + (bn ? bn.responses : '') + ' · questions ' + (bn ? bn.questions : '') + ' · by_model ' + (bn ? bn.byModel.map(function (x) { return x.label + ' ' + x.responses; }).join(', ') : ''));
    raw.push('[출처 3] 구글 AI 개요 출처 — surfaces[model_id=serpapi/google-ai-overview]: 직전 주 ' + g.prevCited + '/' + g.prevAnswers + ' (' + g.prevPct + '%) → 이번 주 ' + g.cited + '/' + g.answers + ' (' + g.pct + '%) · 다른 5개 AI ' + otherRange);
    raw.push('[출처 4] 회전율 — 이번 주 제목 ' + ch.cur + ' · 새 제목 ' + ch.new + ' (' + ch.newPct + '%) · 지난주 ' + ch.prev + ' · 사라짐 ' + ch.dropped + ' (' + ch.droppedPct + '%) · 유지 ' + ch.kept);
    raw.push('  재현: python3 scripts/findings.py → public/data/findings.json');
    return '<section class="frontpage" id="front" aria-label="이번 주 1면">'
      + '<p class="kicker">04 — 이번 주 1면 · 제목 수명 <span class="kicker-src">측정 주 ' + esc(l.week_start) + ' (일) · GenRank.com API v2 · 대표 ' + l.categories + '개 카테고리 · 측정 주 ' + (l.weeks || []).length + '개 추적' + esc(live) + '</span></p>'
      + '<h2 class="fp-lead">제목에도 <em>유통기한</em>이 있다 — AI가 인용한 제목의 <em>1주 수명</em>은 <span class="fp-big">' + p.survPct + '%</span></h2>'
      + '<p class="fp-deck">대표 ' + l.categories + '개 카테고리에서 ' + esc((l.weeks || [])[0] || '') + '~' + esc(l.week_start) + ' 네 번의 측정 주에 걸쳐 직전 주 인용 제목 <b>' + fmtN(p.prev) + '개</b>를 추적했습니다. 다음 주에도 같은 페이지가 인용 목록에 남은 건 <b>' + fmtN(p.kept) + '개(' + p.survPct + '%)</b> — 제목 넷 중 셋은 다음 주에 사라집니다. 최신 주(' + esc(l.latestWindow.from) + '→' + esc(l.latestWindow.to) + ')만 보면 ' + fmtN(lt.prev) + '개 중 ' + fmtN(lt.kept) + '개(' + lt.survPct + '%)가 살아남았습니다.' + ((l.index && l.index.length) ? ' <b class="fp-index">주간 제목 수명 지수</b> ' + l.index.map(function (x) { return x.pct + '%'; }).join(' → ') + ' (' + l.index.map(function (x) { return x.from.slice(5).replace('-', '.') + '→' + x.to.slice(5).replace('-', '.') + ' ' + fmtN(x.prev) + '개'; }).join(' · ') + ')' : '') + '</p>'
      + '<ol class="fp-list">'
      + '<li class="fp-item"><span class="fp-num">' + yr.survPct + '%</span><div><h3 class="fp-h">최신·연도 제목은 38.6%가 살고, 질문형은 24.9%만 남는다</h3>'
      + '<p class="fp-p">문법별 1주 생존율(풀링 ' + fmtN(p.prev) + '개): <b>최신·연도 ' + yr.survPct + '%</b>(' + fmtN(yr.n) + '개) · 비교·차이 ' + cm.survPct + '% · 가이드·정리 ' + gd.survPct + '% · 후기·실사용 ' + rv.survPct + '% · 추천·TOP ' + rc.survPct + '% · 가격·무료 ' + pr.survPct + '% · <b>질문형 ' + qq.survPct + '%</b>. 최신 주만 봐도 최신·연도 ' + yr.latestSurvPct + '%(' + yr.latestN + '개 중 ' + yr.latestKept + ') vs 질문형 ' + qq.latestSurvPct + '%(' + qq.latestN + '개 중 ' + qq.latestKept + ').</p></div></li>'
      + '<li class="fp-item"><span class="fp-num">' + r3.survPct + '%</span><div><h3 class="fp-h">여러 답변이 인용한 제목은 오래 산다 — 1개 답변만 인용하면 ' + r1.survPct + '%</h3>'
      + '<p class="fp-p">직전 주에 <b>3개 이상 답변</b>이 인용한 제목 ' + fmtN(r3.n) + '개 중 ' + fmtN(r3.kept) + '개(' + r3.survPct + '%)가 이번 주에도 남았습니다. 2개 답변은 ' + r2.survPct + '%(' + fmtN(r2.n) + '개), 1개 답변만 인용한 제목은 ' + r1.survPct + '%(' + fmtN(r1.n) + '개 중 ' + fmtN(r1.kept) + '개).</p></div></li>'
      + '<li class="fp-item"><span class="fp-num">' + len60.survPct + '%</span><div><h3 class="fp-h">60자 넘는 긴 제목은 8개 중 7개가 1주 만에 사라진다</h3>'
      + '<p class="fp-p">제목 길이별 1주 생존율: 20~29자 ' + len20.survPct + '% · 30~39자 ' + len30.survPct + '% · 40~59자 ' + len40.survPct + '% · <b>60자 이상 ' + len60.survPct + '%</b>(' + len60.n + '개 중 ' + len60.kept + '개). 가장 오래 버티는 건 20~39자입니다.</p></div></li>'
      + '<li class="fp-item"><span class="fp-num">' + (bn && bn.responses ? fmtN(bn.responses) : '—') + '</span><div><h3 class="fp-h">AI가 가장 많이 인용한 출처는 blog.naver.com — ' + esc(bnZero) + '는 0건</h3>'
      + '<p class="fp-p">한국어 지수 전체에서 가장 많이 인용된 출처는 <b>blog.naver.com</b>(답변 ' + (bn ? fmtN(bn.responses) : '') + '개 · 질문 ' + (bn ? fmtN(bn.questions) : '') + '개). 그 ' + (bn ? fmtN(bn.responses) : '') + '건은 전부 ' + esc(bnNonzero) + ' — ' + esc(bnZero) + '는 0건입니다. 그래서 이 앱은 제목 3안에 사람들이 <b>네이버에 실제로 검색하는 말</b>(자동완성)을 엮습니다.</p></div></li>'
      + '</ol>'
      + '<p class="fp-rules"><b class="fp-rules-t">제목 수명 3법칙</b> ① 물음표를 붙이면 <b>' + (qq.survPct && yr.survPct ? (Math.round(yr.survPct / qq.survPct * 10) / 10) : '—') + '배</b> 빨리 죽는다 — 질문형 ' + qq.survPct + '% vs 최신·연도 ' + yr.survPct + '% ② 60자를 넘기면 수명이 <b>1/3</b> — ' + len60.survPct + '% vs 20~29자 ' + len20.survPct + '% ③ 3개 이상 답변이 인용하면 <b>' + (r3.survPct && r1.survPct ? (Math.round(r3.survPct / r1.survPct * 10) / 10) : '—') + '배</b> 오래 산다 — ' + r3.survPct + '% vs 1개 ' + r1.survPct + '%</p>'
      + '<p class="fp-foot">함께 보기 — 같은 질문에 6개 AI가 인용한 글 <b>' + fmtN(o.urls) + '개</b> 중 ' + fmtN(o.single) + '개(' + o.singlePct + '%)는 단 한 AI만 인용 · 3주 내내 인용된 제목 ' + (th.kept || '') + '개(' + (th.survPct || '') + '%) · 구글 AI 개요 출처 없음 ' + (g ? g.missedPct : '—') + '% · 인용 상위 100개 출처 중 ' + (s.top100.types[0] ? s.top100.types[0].domains : 0) + '개가 ' + esc(s.top100.types[0] ? s.top100.types[0].ko : '') + '</p>'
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
    copyText(BASE + "/?t=" + encodeURIComponent(t), "수명 검사 결과 링크를 복사했습니다 — 열면 이 제목의 1주 수명 검사가 바로 열립니다");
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
    var PAPER = "#f6f1e6", INK = "#17150f", MUTED = "#6b6355", RULE = "#d8cfbc", RED = "#c8412b", GREEN = "#1f4d3f";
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
    var gp = ids.length ? ideLifePct({ match: ids }) : l.pool.survPct;
    var gc = gp >= 35 ? "hi" : (gp >= l.pool.survPct ? "mid" : "lo");
    var grade = lifeGrade(gp);
    F(700, 21, SANS); ctx.fillStyle = MUTED; ctx.fillText("1주 수명 예상 — 이 제목에 걸린 문법들의 실제 1주 생존율 평균", X, y); y += 112;
    F(700, 100, MONO); ctx.fillStyle = RED; ctx.fillText(gp + "%", X, y);
    var gw = ctx.measureText(gp + "%").width;
    ctx.fillStyle = gc === "hi" ? GREEN : (gc === "mid" ? INK : RED);
    var bx = X + gw + 28; ctx.fillRect(bx, y - 78, 156, 78);
    F(700, 36, SANS); ctx.fillStyle = PAPER; ctx.textAlign = "center"; ctx.fillText(grade, bx + 78, y - 26); ctx.textAlign = "left";
    y += 40;
    F(400, 21, MONO); ctx.fillStyle = MUTED;
    ctx.fillText("측정 주 4개 추적 · 직전 주 제목 " + fmtN(l.pool.prev) + "개 중 " + fmtN(l.pool.kept) + "개(" + l.pool.survPct + "%) 생존 · 최신 주 " + l.latest.survPct + "%", X, y); y += 38;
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
      var noqR = ids.filter(function (id) { return id !== "q"; });
      var gp2R = noqR.length ? ideLifePct({ match: noqR }) : null;
      tips.push("질문형은 " + qg.survPct + "%로 가장 빨리 사라집니다 — ‘~할까?’를 빼고 최신·연도 " + (yg ? yg.survPct : "") + "% · 비교·차이 " + (cg ? cg.survPct : "") + "%로." + (gp2R != null && gp2R > gp ? " (질문형을 떼면 예상 " + gp + "% → " + gp2R + "%)" : ""));
    }
    if (!tips.length) tips.push("수명이 긴 문법은 최신·연도 " + (yg ? yg.survPct : "") + "% · 비교·차이 " + (cg ? cg.survPct : "") + "% · 가이드·정리 " + (gramSurv("guide") ? gramSurv("guide").survPct : "") + "% — 오늘 제목에 하나 더해 보세요.");
    tips.push("3개 이상 답변이 인용한 제목은 " + (l.responses[2] ? l.responses[2].survPct : "") + "% 생존, 1개 답변만이면 " + (l.responses[0] ? l.responses[0].survPct : "") + "% — 여러 AI·답변에 함께 걸리는 제목이 오래 삽니다.");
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
      + '<p class="kicker">07 — 내 제목 1면 카드</p>'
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
    var PAPER = '#f6f1e6', INK = '#17150f', MUTED = '#6b6355', RULE = '#d8cfbc', RED = '#c8412b';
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

  function savedHTML() {
    if (!state.saved.length) return '';
    var snap = state.snap;
    var items = state.saved.map(function (s, i) {
      var nowParts = [];
      if (s.key === state.key) {
        (s.gram || []).forEach(function (g) {
          var now = state.counts[g.id] || 0;
          if (s.week && snap.week_start && s.week !== snap.week_start) nowParts.push(g.label + ' ' + g.count + '→' + now + '개');
        });
      }
      var isNew = s.key === state.key && s.week && snap.week_start && s.week !== snap.week_start;
      return '<li><span class="sv-title">' + esc(s.title) + '</span>'
        + '<span class="sv-meta">' + esc(s.catName || s.key) + ' · 저장 ' + esc(shortDate(new Date(s.at).toISOString())) + (s.week ? ' · ' + esc(s.week) + ' 문법' : '')
        + (isNew ? ' · <b class="sv-new">새 측정 주</b>' : '') + '</span>'
        + (nowParts.length ? '<span class="sv-now">저장할 때 → 지금: ' + esc(nowParts.join(' · ')) + '</span>' : '')
        + '<span class="sv-acts"><button type="button" data-act="copy-saved" data-i="' + i + '">복사</button>'
        + '<button type="button" data-act="del-saved" data-i="' + i + '">지우기</button></span></li>';
    }).join('');
    var anyNew = state.saved.some(function (s) { return s.key === state.key && s.week && snap.week_start && s.week !== snap.week_start; });
    return '<section class="saved' + (anyNew ? ' fresh' : '') + '" aria-label="저장한 제목 후보">'
      + '<p class="kicker">저장한 제목 후보' + (anyNew ? ' — 새 측정 주 도착' : '') + '</p>'
      + '<ul>' + items + '</ul></section>';
  }

  function ideasHTML() {
    var total = state.titles.length;
    var roman = ["가", "나", "다"];
    return state.ideas.map(function (it, i) {
      var lp = ideLifePct(it);
      var gram = it.match.map(function (id) {
        var g = GRAM_BY[id]; var c = state.counts[id] || 0;
        return '<span class="gchip">' + esc(g.label) + ' <b>' + c + '</b>개<span class="gp">' + pct(c, total) + '%</span></span>';
      }).join('');
      var ex = it.example;
      var lifeChip = lp != null ? '<span class="life-chip" title="이 제목에 걸린 문법들의 1주 생존율 평균 — 다음 주에도 인용될 비율">1주 생존 <b>' + lp + '%</b><em>' + lifeGrade(lp) + '</em></span>' : '';
      return '<article class="idea" data-i="' + i + '">'
        + '<span class="idea-no" aria-hidden="true">' + roman[i] + '</span>'
        + '<h3 class="idea-title">' + esc(it.title) + '</h3>'
        + '<p class="idea-gram">' + (it.sug ? '<span class="gchip sug-badge">사람 검색어 결합</span>' : '') + (ex ? '' : lifeChip) + '<span class="gram-lead">이 제목의 문법 · 인용 제목 ' + total + '개 중</span>' + gram + '</p>'
        + (ex ? '<details class="idea-ex"><summary>' + lifeChip + '<span class="ex-lead">실제 인용 예</span> “' + esc(ex.title) + '”</summary><blockquote>“' + esc(ex.title) + '”<cite>' + esc(ex.domain) + ' · 인용 답변 ' + ex.responses + '</cite></blockquote></details>' : '')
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
      var gp = ideLifePct({ match: matchIds(tt) });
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

  /* 내 제목 수명 검사 — 입력한 제목이 쓰는 문법(7가지+숫자)과 그 문법들의 1주 생존율을 견주어 보여 준다 */
  function checkOutHTML(t) {
    t = (t || "").trim();
    var l = life();
    if (!t) return '<p class="co-hint">제목을 넣으면 이번 주 인용 제목 ' + state.titles.length + '개가 쓰는 문법과 ‘1주 생존율’(다음 주에도 인용될 비율)을 견주어 보여 드립니다. (위 문법 칩이 이 제목에 걸린 문법입니다)</p>';
    var ids = matchIds(t);
    var total = state.titles.length;
    if (!ids.length) return '<p class="co-none">이 제목은 이번 주 인용 제목 ' + total + '개가 쓰는 문법(추천·TOP, 최신·연도, 비교·차이, 후기·실사용, 가이드·정리, 가격·무료, 질문형, 숫자) 어디에도 걸리지 않습니다.' + (l ? ' 추적한 제목의 1주 생존율은 ' + l.pool.survPct + '%(' + fmtN(l.pool.prev) + '개 중 ' + fmtN(l.pool.kept) + '개)입니다.' : '') + '</p>';
    var chips = ids.map(function (id) {
      var c = state.counts[id] || 0;
      var g = gramSurv(id);
      return '<span class="gchip">' + esc(GRAM_BY[id].label) + ' <b>' + c + '</b>개<span class="gp">' + pct(c, total) + '%</span>' + (g ? '<span class="gp gl-mini">생존 ' + g.survPct + '%</span>' : '') + '</span>';
    }).join('');
    var out = '<p class="co-res"><b>이 제목이 쓴 문법</b> ' + chips + '<span class="co-of">이번 주 인용 제목 ' + total + '개 중</span></p>';
    if (l && l.pool) {
      var gp = ideLifePct({ match: ids });
      var gc = gp >= 35 ? 'hi' : (gp >= l.pool.survPct ? 'mid' : 'lo');
      out += '<p class="life-res"><span class="life-big">1주 수명 예상 <b>' + gp + '%</b></span> <span class="life-grade lg-' + gc + '">' + lifeGrade(gp) + '</span>'
        + '<span class="life-note">‘1주 생존율’ — 측정 주 ' + (l.weeks || []).length + '개 추적, 직전 주 제목 ' + fmtN(l.pool.prev) + '개 중 다음 주에도 인용된 ' + fmtN(l.pool.kept) + '개(' + l.pool.survPct + '%) · 최신 주 ' + l.latest.survPct + '%</span></p>';
      var tip = '';
      var qg = ids.indexOf('q') >= 0 ? gramSurv('q') : null;
      var yg = gramSurv('year'), cg = gramSurv('cmp'), gg = gramSurv('guide');
      var l60 = (l.length || [])[4];
      if (t.length >= 60 && l60) tip += '길이 ' + t.length + '자 — 60자 이상 제목은 1주 생존율 ' + l60.survPct + '%(' + l60.n + '개 중 ' + l60.kept + '개)로 가장 짧습니다. 20~39자로 줄여 보세요. ';
      if (qg && qg.survPct <= 30) tip += '질문형은 ' + qg.survPct + '%로 가장 빨리 사라집니다 — ‘~할까?’를 빼고 최신·연도 ' + (yg ? yg.survPct : '') + '% · 비교·차이 ' + (cg ? cg.survPct : '') + '%로 바꿔 보세요. ';
      else if (ids.indexOf('year') < 0 && ids.indexOf('cmp') < 0 && ids.indexOf('guide') < 0) tip += '수명이 긴 문법은 최신·연도 ' + (yg ? yg.survPct : '') + '% · 비교·차이 ' + (cg ? cg.survPct : '') + '% · 가이드·정리 ' + (gg ? gg.survPct : '') + '%입니다. ';
      if (tip) out += '<p class="life-tip">' + esc(tip.trim()) + '</p>';
      var noq = ids.filter(function (id) { return id !== 'q'; });
      if (ids.indexOf('q') >= 0 && noq.length) {
        var gp2 = ideLifePct({ match: noq });
        if (gp2 != null && gp2 > gp) out += '<p class="life-tip life-sim">질문형을 떼면 1주 수명 예상 <b>' + gp + '% → ' + gp2 + '%</b> (+' + (Math.round((gp2 - gp) * 10) / 10) + '%p)</p>';
      }
      var rw = lifeRewrites(t);
      if (rw.length) {
        out += '<div class="life-rw"><p class="life-rw-t">수명 연장안 — 더 오래 사는 문법으로 고쳐 쓴 제목 (예상 1주 생존율 순)</p><ol>' + rw.map(function (x) {
          return '<li><span class="rw-pct">' + x.pct + '%</span><span class="rw-title">' + esc(x.title) + '</span><span class="rw-note">' + esc(x.label) + ' · ' + esc(x.note) + '</span><button type="button" class="rbtn" data-act="copy-text" data-text="' + esc(x.title) + '">복사</button></li>';
        }).join('') + '</ol></div>';
      }
      out += '<div class="report-acts"><button type="button" class="rbtn" data-act="report">수명 검사서 PNG</button><button type="button" class="rbtn" data-act="report-link">검사 결과 링크 복사</button><span class="report-note">검사서는 1080×1350 이미지 · 링크를 열면 같은 제목의 수명 검사가 바로 열립니다</span></div>';
    }
    return out;
  }

  function labHTML() {
    var l = life();
    return '<section class="lab" id="lab">'
      + '<p class="kicker">03 — 내 제목 짓기 <span class="kicker-src">' + esc(state.snap && state.snap.name ? state.snap.name : '') + ' · 측정 주 ' + esc(state.snap && state.snap.week_start ? state.snap.week_start : '') + '</span></p>'
      + '<h2 class="sec-title">주제어를 넣으면, 1주 수명이 긴 인용 제목 문법으로 <em class="accent">제목 3안</em></h2>'
      + '<div class="kw-row"><label for="kw">내 글 주제어</label>'
      + '<input id="kw" type="text" maxlength="30" autocomplete="off" value="' + esc(state.kw) + '" placeholder="예: 소개팅 앱">'
      + '<button type="button" class="btn-line" data-act="reroll">다른 3안</button></div>'
      + '<div id="sug" class="sug" aria-live="polite">' + sugHTML() + '</div>'
      + '<div id="ideas" class="ideas">' + ideasHTML() + '</div>'
      + '<p class="lab-note">제목 3안은 아래 ‘이번 주 인용 제목의 문법’을 조합해 지은 <b>작명 예시</b>입니다. <b>1주 생존율</b>은 이 제목에 걸린 문법들의 실제 1주 생존율(측정 주 4개 · 직전 주 제목 ' + (l ? fmtN(l.pool.prev) : '—') + '개 추적) 평균이고, 문법 개수와 ‘실제 인용 예’(제목을 누르면 펼쳐짐)는 GenRank.com 응답에서 계산한 값입니다. 위 <b>사람 검색어</b>는 네이버 자동완성의 실제 검색어(GenRank 데이터가 아닌 다른 데이터)입니다.</p>'
      + '<div class="checker"><label for="myTitle">내 제목 수명 검사</label>'
      + '<input id="myTitle" type="text" maxlength="80" autocomplete="off" placeholder="지금 쓰려는 제목을 붙여넣어 보세요 — 1주 생존율과 등급" value="' + esc(state.myTitle || '') + '">'
      + '<div id="checkOut" class="check-out">' + checkOutHTML(state.myTitle || '') + '</div></div>'
      + '<canvas id="reportCanvas" width="1080" height="1350" hidden aria-hidden="true"></canvas>'
      + '<p class="revisit-line">이 제목을 <b>저장</b>해 두면, ' + esc(nextMeasureText()) + ' 새 측정 주가 나왔을 때 문법 생존율이 바뀌었는지 이 화면에서 보여 드립니다. 매주 일요일 09:00 KST 알림 — <a href="webcal://ai-reads.pages.dev/feed.ics">주간 수명 캘린더 구독</a> · <a href="/feed.ics">feed.ics 내려받기</a></p>'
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
        + (gs ? '<span class="gl-life">1주 생존 <b>' + gs.survPct + '%</b><em>' + fmtN(gs.n) + '개 중 ' + fmtN(gs.kept) + '개 생존 · 최신 주 ' + gs.latestSurvPct + '%</em></span>' : '')
        + (ex ? '<span class="gl-ex">“' + esc(ex.title) + '”<cite>' + esc(ex.domain) + ' · 인용 답변 ' + ex.responses + '</cite></span>' : '')
        + '</li>';
    }).join('');
    return '<section class="gram" id="gram">'
      + '<p class="kicker">08 — 이번 주 인용 제목의 문법과 1주 수명</p>'
      + '<h2 class="sec-title">인용 제목 ' + total + '개가 쓰는 문법과 1주 생존율 <span class="sec-sub">제목 하나가 여러 문법에 걸칠 수 있습니다 · 생존율은 같은 URL이 다음 주 인용 목록에도 있던 비율(측정 주 4개 추적) · 분모는 제목 있는 인용 페이지 ' + total + '개</span></h2>'
      + '<ol class="gram-list">' + rows + '</ol>' + hallHTML() + '</section>';
  }

  /* 장수 제목 명예의 전당 — 3주 내내(2026-12-06·12-13·12-20) 인용된 제목 91개와 그 문법 프로필 */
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
    return '<div class="hall"><p class="kicker">08 — 장수 제목 명예의 전당</p>'
      + '<h3 class="hall-h">3주 내내 인용된 장수 제목 <b>' + h.n + '개</b> <span class="sec-sub">' + esc(h.from) + ' 인용 제목 ' + h.of + '개 중 ' + h.pct + '% — 12-13·12-20에도 같은 URL이 인용 목록에 남음</span></h3>'
      + '<p class="hall-lede">3주를 버틴 ' + h.n + '개의 문법: ' + chips + ' — 최신·연도는 3주 전 전체의 두 배 가까이(29.7% vs 15.5%) 살아남았습니다.</p>'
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
      + '<p class="kicker">06 — 질문별로 보기</p>'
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
      + '<p class="kicker">09 — 인용 제목 전체</p>'
      + '<h2 class="sec-title">이번 주 6개 AI가 실제로 인용한 글 제목 ' + total + '개 <span class="sec-sub">제목을 누르면 원문이 열립니다 · 상위 50개 인용 도메인의 페이지 기준</span></h2>'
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
    var el = t.closest ? t.closest("[data-act],[data-cat],[data-q],[data-filter],[data-kw]") : null;
    if (!el) return;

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
    if (act === "b-q") {
      var bslug = el.getAttribute("data-slug"); state.bq = bslug; state.ba = null; state.bb = null;
      var bb0 = battleData();
      if (bb0 && bb0.battles && !bb0.battles[bslug]) {
        fetch("/data/battles.json", { cache: "no-store" }).then(function (r) { return r.json(); }).then(function (j) {
          if (j && j.battles) { bb0.battles = j.battles; bb0.ranked = j.ranked || bb0.ranked; renderBattle(); }
        }).catch(function () { renderBattle(); });
      } else renderBattle();
      return;
    }
    if (act === "b-swap") { var cb0 = curBattle(); if (cb0) { var ta = cb0.left.sid; state.ba = cb0.right.sid; state.bb = ta; renderBattle(); } return; }
    if (act === "b-share") { shareBattle(); return; }
    if (act === "b-card") { downloadBattle(); return; }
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
          gram: it.match.map(function (id) { return { id: id, label: GRAM_BY[id].label, count: state.counts[id] || 0 }; }), at: Date.now() });
        toast("제목을 저장했습니다 — 다음 주에 문법 변화를 확인하세요");
      }
      persistSaved(); render();
    }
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

  document.addEventListener("change", function (ev) {
    var el = ev.target;
    if (!el || !el.getAttribute || !el.getAttribute("data-sel")) return;
    var cv = curBattle(); if (!cv) return;
    var side = el.getAttribute("data-sel"), sid = el.value;
    if (side === "a") {
      if (sid === cv.right.sid) state.bb = cv.left.sid;
      state.ba = sid;
    } else {
      if (sid === cv.left.sid) state.ba = cv.right.sid;
      state.bb = sid;
    }
    renderBattle();
  });

  function doSearch(q) {
    var box = $("searchResults");
    q = (q || "").trim().toLowerCase();
    if (!q) { box.innerHTML = ""; box.classList.remove("on"); return; }
    var cats = (BOOT && BOOT.cats) || [];
    var hits = cats.filter(function (c) { return (c.name || "").toLowerCase().indexOf(q) >= 0 || (c.name_en || "").toLowerCase().indexOf(q) >= 0 || (c.key || "").indexOf(q) >= 0; }).slice(0, 8);
    box.classList.add("on");
    if (!hits.length) { box.innerHTML = '<p class="sr-empty">검색 결과가 없습니다 — 다른 낱말로 찾아보세요 (예: 카페, 치과, 은행).</p>'; return; }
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
    try {
      var sp = new URLSearchParams(location.search);
      if (sp.get("q")) state.bq = sp.get("q");
      if (sp.get("a")) state.ba = sp.get("a");
      if (sp.get("b")) state.bb = sp.get("b");
    } catch (e) { /* 무시 */ }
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
    if (state.bq) { setTimeout(function () { var be = $("battle"); if (be && be.scrollIntoView) be.scrollIntoView(); }, 150); }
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
