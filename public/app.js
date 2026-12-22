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
    titles: [], counts: {}, newInfo: null, ideas: [],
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
  function copyText(s) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(s).then(function () { toast("제목을 복사했습니다 — 붙여넣기 하세요"); }, function () { fallbackCopy(s); });
    } else { fallbackCopy(s); }
  }
  function fallbackCopy(s) {
    var ta = document.createElement("textarea");
    ta.value = s; ta.setAttribute("readonly", ""); ta.style.position = "fixed"; ta.style.top = "-1000px";
    document.body.appendChild(ta); ta.select();
    try { document.execCommand("copy"); toast("제목을 복사했습니다 — 붙여넣기 하세요"); } catch (e) { toast("복사가 막혀 있습니다. 길게 눌러 복사해 주세요"); }
    document.body.removeChild(ta);
  }

  /* 발행 일정을 캘린더(.ics)로 내려받는다 — 내일 20:00 KST, 1시간, 1시간 전 알림 */
  function icsEsc(s) { return String(s).replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n"); }
  function icsFor(title, catName) {
    var kst = new Date(Date.now() + 9 * 3600 * 1000);
    var startUTC = new Date(Date.UTC(kst.getUTCFullYear(), kst.getUTCMonth(), kst.getUTCDate() + 1, 11, 0, 0)); // 내일 20:00 KST
    var endUTC = new Date(startUTC.getTime() + 3600 * 1000);
    function f(d) { return d.getUTCFullYear() + pad(d.getUTCMonth() + 1) + pad(d.getUTCDate()) + "T" + pad(d.getUTCHours()) + pad(d.getUTCMinutes()) + "00Z"; }
    var lines = [
      "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//AI가 인용한 제목//ai-reads//KO", "CALSCALE:GREGORIAN", "METHOD:PUBLISH",
      "BEGIN:VEVENT",
      "UID:" + Date.now() + "@ai-reads.pages.dev",
      "DTSTAMP:" + f(new Date()),
      "DTSTART:" + f(startUTC),
      "DTEND:" + f(endUTC),
      "SUMMARY:" + icsEsc("블로그 발행: " + title),
      "DESCRIPTION:" + icsEsc("[" + catName + "] 이번 주 AI가 인용한 제목의 문법으로 지은 제목입니다. 데이터 출처: GenRank.com · https://ai-reads.pages.dev"),
      "URL:https://ai-reads.pages.dev/",
      "BEGIN:VALARM", "TRIGGER:-PT1H", "ACTION:DISPLAY", "DESCRIPTION:" + icsEsc("발행 1시간 전"), "END:VALARM",
      "END:VEVENT", "END:VCALENDAR"
    ];
    var blob = new Blob([lines.join("\r\n") + "\r\n"], { type: "text/calendar;charset=utf-8" });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "ai-reads-title.ics";
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); if (a.parentNode) a.parentNode.removeChild(a); }, 600);
    toast("발행 캘린더 파일(.ics)을 내려받았습니다 — 열면 내일 20:00 일정으로 들어갑니다");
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
      var t = tpls[(state.round + i) % tpls.length];
      var ex = exampleFor(p.id, used);
      if (ex) used[ex.url] = 1;
      out.push({ pattern: p.id, title: t, match: matchIds(t), example: ex });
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
    if (reset || prevKey !== state.key || !state.kw) { state.kw = snap.name || ""; state.round = 0; state.filter = "all"; state.qslug = null; }
    state.titles = titlesOf(snap);
    state.counts = countPatterns(state.titles);
    state.newInfo = newThisWeek(snap, state.titles);
    var qrs = snap.question_results || [];
    if (!state.qslug || !qrs.some(function (q) { return q.slug === state.qslug; })) state.qslug = qrs.length ? qrs[0].slug : null;
    state.ideas = buildIdeas();
    render();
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
    $("weekline").innerHTML = '출처: <b>GenRank.com</b> · 측정 주 <b>' + esc(week) + ' (일)</b>' + (method ? ' · 방법론 v' + esc(method) : '') + (qn != null ? ' · 질문 ' + qn + '개' : '') + ' · 완료 ' + esc(fmtKST(latest.completed_at)) + ' KST';
    // 대표 카테고리 칩
    var reps = (BOOT && BOOT.reps) || [];
    var html = reps.map(function (r) {
      return '<button type="button" class="chip' + (r.key === state.key ? ' on' : '') + '" data-cat="' + esc(r.key) + '">' + esc(r.name) + '</button>';
    }).join("");
    $("repChips").innerHTML = html;
  }

  function render() {
    var root = $("result");
    if (!state.snap) {
      if (state.err) {
        root.innerHTML = '<section class="empty"><p class="kicker">불러오지 못했습니다</p><h2>이 카테고리의 데이터를 불러오지 못했습니다.</h2><p>' + esc(state.err) + '</p><button type="button" class="btn-line" data-act="retry">다시 시도</button></section>';
      }
      return;
    }
    var snap = state.snap;
    var week = snap.week_start || "";
    var name = snap.name || state.key;
    var total = state.titles.length;
    var hasData = !!(snap.citations && (snap.citations.domains || []).length);
    if (!hasData || !total) { root.innerHTML = emptyHTML(name, week); return; }

    root.innerHTML = heroHTML(snap, name, week, total) + savedHTML() + '<div class="duo">' + labHTML() + questionsHTML() + '</div>' + gramHTML(total) + titlesHTML(total) + rawHTML(total) + srcLinksHTML(snap, name);
    renderChrome();
  }

  function heroHTML(snap, name, week, total) {
    var c = state.counts;
    var numPct = pct(c.num, total);
    var yearPct = pct(c.year, total);
    var ni = state.newInfo;
    var top = state.titles[0];
    var prevWeek = snap.prev_week_start || (snap.prev_citations && snap.prev_citations.week_start) || "";
    return '<section class="hero" data-cat="' + esc(state.key) + '">'
      + '<p class="kicker">01 — 이번 주 인용 제목</p>'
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
      + (function () { var ov = overlapInfo(snap); if (!ov) return ''; var ni = state.newInfo; return '<p class="hero-find"><span class="find-tag">발견</span>질문 ' + ov.q + '개에서 6개 AI가 인용한 제목 ' + ov.n + '개 가운데 <b>' + (ov.n - ov.shared) + '개(' + (100 - ov.pct) + '%)는 단 한 AI만 인용</b>했습니다. 가장 겹친 질문에서도 ' + ov.best.n + '개 중 ' + ov.best.shared + '개만 함께 인용됐고' + (ni ? ', 이번 주 인용 제목 ' + state.titles.length + '개 중 ' + ni.added + '개(' + pct(ni.added, state.titles.length) + '%)는 지난주에 없던 새 제목' : '') + '입니다.</p>'; })()
      + '</section>';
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
      var gram = it.match.map(function (id) {
        var g = GRAM_BY[id]; var c = state.counts[id] || 0;
        return '<span class="gchip">' + esc(g.label) + ' <b>' + c + '</b>개<span class="gp">' + pct(c, total) + '%</span></span>';
      }).join('');
      var ex = it.example;
      return '<article class="idea" data-i="' + i + '">'
        + '<span class="idea-no" aria-hidden="true">' + roman[i] + '</span>'
        + '<h3 class="idea-title">' + esc(it.title) + '</h3>'
        + '<p class="idea-gram"><span class="gram-lead">이 제목의 문법 · 인용 제목 ' + total + '개 중</span>' + gram + '</p>'
        + (ex ? '<blockquote class="idea-ex"><span class="ex-lead">실제 인용 예</span>“' + esc(ex.title) + '”<cite>' + esc(ex.domain) + ' · 인용 답변 ' + ex.responses + '</cite></blockquote>' : '')
        + '<div class="idea-acts">'
        + '<button type="button" data-act="copy" data-i="' + i + '">제목 복사</button>'
        + '<button type="button" data-act="ics" data-i="' + i + '">발행 캘린더 (.ics)</button>'
        + '<button type="button" data-act="save" data-i="' + i + '">' + (isSaved(it.title) ? '저장됨 ✓' : '제목 저장') + '</button>'
        + '</div></article>';
    }).join('');
  }

  /* 내 제목 문법 검사 — 입력한 제목이 이번 주 인용 제목의 문법 7가지 중 무엇을 쓰는지(숫자 포함) */
  function checkOutHTML(t) {
    t = (t || "").trim();
    if (!t) return '<p class="co-hint">제목을 넣으면 이번 주 인용 제목 77개가 쓰는 문법과 견주어 보여 드립니다. (위 문법 칩이 이 제목에 걸린 문법입니다)</p>';
    var ids = matchIds(t);
    var total = state.titles.length;
    if (!ids.length) return '<p class="co-none">이 제목은 이번 주 인용 제목 ' + total + '개가 쓰는 문법(추천·TOP, 최신·연도, 비교·차이, 후기·실사용, 가이드·정리, 가격·무료, 질문형, 숫자) 어디에도 걸리지 않습니다.</p>';
    return '<p class="co-res"><b>이 제목이 쓴 문법</b> ' + ids.map(function (id) {
      var c = state.counts[id] || 0;
      return '<span class="gchip">' + esc(GRAM_BY[id].label) + ' <b>' + c + '</b>개<span class="gp">' + pct(c, total) + '%</span></span>';
    }).join('') + '<span class="co-of">이번 주 인용 제목 ' + total + '개 중</span></p>';
  }

  function labHTML() {
    return '<section class="lab" id="lab">'
      + '<p class="kicker">02 — 내 제목 짓기</p>'
      + '<h2 class="sec-title">주제어를 넣으면, 이번 주 인용 제목의 문법으로 <em class="accent">제목 3안</em></h2>'
      + '<div class="kw-row"><label for="kw">내 글 주제어</label>'
      + '<input id="kw" type="text" maxlength="30" autocomplete="off" value="' + esc(state.kw) + '" placeholder="예: 소개팅 앱">'
      + '<button type="button" class="btn-line" data-act="reroll">다른 3안</button></div>'
      + '<div id="ideas" class="ideas">' + ideasHTML() + '</div>'
      + '<p class="lab-note">제목 3안은 아래 03의 ‘이번 주 인용 제목의 문법’을 조합해 지은 <b>작명 예시</b>입니다. 문법 개수와 실제 인용 예는 모두 GenRank.com 응답에서 계산한 값입니다.</p>'
      + '<div class="checker"><label for="myTitle">내 제목 문법 검사</label>'
      + '<input id="myTitle" type="text" maxlength="60" autocomplete="off" placeholder="지금 쓰려는 제목을 붙여넣어 보세요" value="' + esc(state.myTitle || '') + '">'
      + '<div id="checkOut" class="check-out">' + checkOutHTML(state.myTitle || '') + '</div></div>'
      + '<p class="revisit-line">이 제목을 <b>저장</b>해 두면, ' + esc(nextMeasureText()) + ' 새 측정 주가 나왔을 때 문법 개수가 어떻게 바뀌었는지 이 화면에서 바로 보여 드립니다.</p>'
      + '</section>';
  }

  function gramHTML(total) {
    var rows = GRAM.slice().sort(function (a, b) { return (state.counts[b.id] || 0) - (state.counts[a.id] || 0); }).map(function (g) {
      var c = state.counts[g.id] || 0;
      var ex = exampleFor(g.id);
      var w = pct(c, total);
      return '<li' + (g.id === 'num' ? ' class="is-num"' : '') + '>'
        + '<span class="gl-name">' + esc(g.label) + '<em>' + esc(g.tip) + '</em></span>'
        + '<span class="gl-count"><b>' + c + '</b>/' + total + '</span>'
        + '<span class="gl-bar"><i style="width:' + w + '%"></i></span>'
        + '<span class="gl-pct">' + w + '%</span>'
        + (ex ? '<span class="gl-ex">“' + esc(ex.title) + '”<cite>' + esc(ex.domain) + ' · 인용 답변 ' + ex.responses + '</cite></span>' : '')
        + '</li>';
    }).join('');
    return '<section class="gram" id="gram">'
      + '<p class="kicker">03 — 이번 주 인용 제목의 문법</p>'
      + '<h2 class="sec-title">인용 제목 ' + total + '개가 쓰는 문법 <span class="sec-sub">제목 하나가 여러 문법에 걸칠 수 있습니다 · 분모는 제목 있는 인용 페이지 ' + total + '개</span></h2>'
      + '<ol class="gram-list">' + rows + '</ol></section>';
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
      + '<p class="kicker">05 — 인용 제목 전체</p>'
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
    state.key = key; state.snap = null; state.source = "boot"; state.kw = ""; state.round = 0; state.filter = "all"; state.qslug = null; state.err = null;
    if (history.replaceState) { try { history.replaceState(null, "", "/?cat=" + encodeURIComponent(key)); } catch (e) { /* 무시 */ } }
    renderChrome();
    $("result").innerHTML = '<section class="empty"><p class="kicker">불러오는 중</p><p class="hero-lede">‘' + esc(key) + '’ 카테고리의 이번 주 인용 제목을 불러옵니다…</p></section>';
    refresh();
  }

  document.addEventListener("click", function (ev) {
    var t = ev.target;
    var el = t.closest ? t.closest("[data-act],[data-cat],[data-q],[data-filter]") : null;
    if (!el) return;

    if (el.hasAttribute("data-cat")) { goCategory(el.getAttribute("data-cat")); return; }
    if (el.hasAttribute("data-q")) { state.qslug = el.getAttribute("data-q"); state.qAll = false; render(); return; }
    if (el.hasAttribute("data-filter")) { state.filter = el.getAttribute("data-filter"); var sec = $("titles"); if (sec) { var y = window.scrollY; render(); var s2 = $("titles"); if (s2) window.scrollTo(0, y); } else render(); return; }

    var act = el.getAttribute("data-act");
    var i = parseInt(el.getAttribute("data-i") || "-1", 10);
    if (act === "copy") { if (state.ideas[i]) copyText(state.ideas[i].title); }
    else if (act === "ics") { if (state.ideas[i]) icsFor(state.ideas[i].title, state.snap.name || state.key); }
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
    }
    else if (act === "qall") { state.qAll = !state.qAll; render(); }
    else if (act === "retry") { refresh(); }
  });

  document.addEventListener("input", function (ev) {
    if (ev.target && ev.target.id === "kw") {
      state.kw = ev.target.value;
      state.ideas = buildIdeas();
      var box = $("ideas"); if (box) box.innerHTML = ideasHTML();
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
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
