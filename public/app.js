/* 「AI가 읽는 곳」 프런트엔드 — 의존성 없는 바닐라 JS
 * 데이터 출처: GenRank.com (한국어 주간 지수 API v2)
 * 같은 *.pages.dev 도메인의 /api/category/{key} Workers 프록시를 통해 불러온다.
 */
(function () {
  "use strict";

  var REPS = [
    "software-social-dating",
    "services-rental",
    "places-cafes",
    "activities-learning",
    "products-baby-care",
    "services-restaurant-brands"
  ];

  // 대표 칩용 짧은 표시 이름 (정식 이름은 결과 화면 제목에 그대로 표시)
  var REP_SHORT = {
    "software-social-dating": "데이팅 앱",
    "services-rental": "가전 렌탈",
    "places-cafes": "카페·베이커리",
    "activities-learning": "학습·스킬",
    "products-baby-care": "베이비 스킨케어",
    "services-restaurant-brands": "외식 프랜차이즈"
  };

  var CHANNELS = [
    { id: "naver", label: "네이버 블로그", desc: "blog.naver.com" },
    { id: "tistory", label: "티스토리", desc: "*.tistory.com" },
    { id: "brunch", label: "브런치", desc: "brunch.co.kr" },
    { id: "youtube", label: "유튜브", desc: "youtube.com" },
    { id: "instagram", label: "인스타그램", desc: "instagram.com" },
    { id: "custom", label: "내 홈페이지", desc: "직접 입력" }
  ];

  var TYPE_LABELS = {
    portal: "포털",
    social: "소셜",
    community: "커뮤니티",
    directory: "리뷰·중개",
    shopping: "쇼핑",
    media: "언론",
    reference: "참고 자료",
    public: "공공 기관",
    other: "그 외"
  };

  var INTENT_LABELS = {
    best: "최적 선택",
    compare: "비교",
    choose: "고르기",
    transactional: "이용·거래"
  };

  var MODEL_COLORS = ["#2563eb", "#03c55a", "#b45309", "#7c3aed", "#ea580c", "#0e7490"];

  var LS_SAVED = "aireads.saved.v1";
  var LS_CHANNEL = "aireads.channel.v1";
  var LS_CUSTOM = "aireads.custom.v1";

  var state = {
    categories: [],
    catByKey: new Map(),
    models: [],
    meta: null,
    currentKey: null,
    data: null,
    channel: "naver",
    customDomain: "",
    saved: [],
    loadToken: 0,
    qExpanded: false
  };

  function $(id) { return document.getElementById(id); }

  function esc(v) {
    return String(v === null || v === undefined ? "" : v).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function safeUrl(u) {
    try {
      var x = new URL(u);
      return x.protocol === "http:" || x.protocol === "https:" ? x.href : "#";
    } catch (e) { return "#"; }
  }

  function sum(arr) { return arr.reduce(function (a, b) { return a + (b || 0); }, 0); }

  function levelLabel(level) {
    if (level === 1) return "최상위 카테고리";
    if (level === 2) return "중분류 카테고리";
    if (level === 3) return "소분류 카테고리";
    return "카테고리";
  }

  function fmtWeek(d) {
    if (!d) return "";
    var p = String(d).split("-").map(Number);
    if (p.length < 3) return d;
    var dt = new Date(Date.UTC(p[0], p[1] - 1, p[2]));
    var wd = "일월화수목금토".charAt(dt.getUTCDay());
    return d + " (" + wd + ")";
  }

  function fmtKst(iso) {
    if (!iso) return "";
    try {
      var d = new Date(iso);
      if (isNaN(d.getTime())) return "";
      return new Intl.DateTimeFormat("ko-KR", {
        timeZone: "Asia/Seoul", month: "long", day: "numeric",
        hour: "2-digit", minute: "2-digit", hour12: false
      }).format(d);
    } catch (e) { return ""; }
  }

  function fmtKstShort(iso) {
    if (!iso) return "";
    try {
      var d = new Date(iso);
      if (isNaN(d.getTime())) return "";
      var parts = new Intl.DateTimeFormat("ko-KR", {
        timeZone: "Asia/Seoul", month: "2-digit", day: "2-digit",
        hour: "2-digit", minute: "2-digit", hour12: false
      }).formatToParts(d);
      var o = {};
      parts.forEach(function (p) { o[p.type] = p.value; });
      return (o.month || "") + "." + (o.day || "") + " " + (o.hour || "") + ":" + (o.minute || "");
    } catch (e) { return ""; }
  }

  /* ───────── 저장(localStorage) ───────── */
  function loadLocal() {
    try {
      var s = JSON.parse(localStorage.getItem(LS_SAVED) || "[]");
      if (Array.isArray(s)) state.saved = s.filter(function (x) { return x && x.key; });
    } catch (e) { state.saved = []; }
    try {
      var c = localStorage.getItem(LS_CHANNEL);
      if (c && CHANNELS.some(function (x) { return x.id === c; })) state.channel = c;
    } catch (e) {}
    try {
      state.customDomain = localStorage.getItem(LS_CUSTOM) || "";
    } catch (e) {}
  }

  function persistSaved() {
    try { localStorage.setItem(LS_SAVED, JSON.stringify(state.saved)); } catch (e) {}
  }
  function persistChannel() {
    try {
      localStorage.setItem(LS_CHANNEL, state.channel);
      localStorage.setItem(LS_CUSTOM, state.customDomain);
    } catch (e) {}
  }

  function latestWeek() {
    return state.meta && state.meta.latest ? state.meta.latest.week_start : null;
  }

  /* ───────── 초기화 ───────── */
  function init() {
    loadLocal();
    bindEvents();

    Promise.all([
      fetch("data/categories.json").then(function (r) { if (!r.ok) throw new Error("categories"); return r.json(); }),
      fetch("data/models.json").then(function (r) { if (!r.ok) throw new Error("models"); return r.json(); }),
      fetch("data/meta.json").then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; })
    ]).then(function (res) {
      var cats = res[0], models = res[1], meta = res[2];
      state.categories = cats.categories || [];
      state.categories.forEach(function (c) { state.catByKey.set(c.key, c); });
      state.models = (models && models.models) || [];
      state.meta = meta;

      renderWeekline();
      renderRepChips();
      renderSaved();
      renderChannelChips();

      var hashKey = decodeURIComponent((location.hash || "").replace(/^#/, ""));
      var last = state.saved.length ? state.saved[0].key : null;
      var initial = state.catByKey.has(hashKey) ? hashKey :
        (last && state.catByKey.has(last) && state.catByKey.get(last).questions > 0 ? last : null);
      if (!initial) {
        // 저장한 카테고리 중 질문이 있는 첫 항목, 없으면 대표 1번
        var savedWithQ = state.saved.find(function (s) { var c = state.catByKey.get(s.key); return c && c.questions > 0; });
        initial = savedWithQ ? savedWithQ.key : REPS[0];
      }
      selectCategory(initial, { fromHash: true });

      // 측정 주 신선도: /api/meta로 최신 완료 시각을 조용히 갱신
      fetch("/api/meta").then(function (r) { return r.ok ? r.json() : null; }).then(function (m) {
        if (m && m.ok && m.latest && m.latest.week_start) {
          state.meta = Object.assign({}, state.meta || {}, m);
          renderWeekline();
          renderSaved();
        }
      }).catch(function () {});
    }).catch(function () {
      $("stateBox").innerHTML = '<div class="card error-card"><h3>화면을 준비하지 못했습니다</h3><p>정적 데이터 파일을 불러오지 못했습니다. 새로고침해 주세요.</p><button class="btn" onclick="location.reload()">새로고침</button></div>';
    });
  }

  function renderWeekline() {
    var m = state.meta;
    var el = $("weekline");
    if (!m || !m.latest) {
      el.innerHTML = '<span class="dot" aria-hidden="true"></span><span>출처: GenRank.com · 측정 주 정보를 불러오지 못했습니다</span>';
      return;
    }
    var l = m.latest;
    var done = fmtKstShort(l.completed_at);
    el.innerHTML = '<span class="dot" aria-hidden="true"></span><span>출처: GenRank.com · 측정 주 <strong>' + esc(fmtWeek(l.week_start)) + '</strong>' +
      (done ? ' · 완료 ' + esc(done) + ' KST' : (l.status === "running" ? ' · 집계 중' : '')) + '</span>';
  }

  /* ───────── 카테고리 칩 · 검색 ───────── */
  function renderRepChips() {
    var box = $("repChips");
    box.innerHTML = REPS.map(function (key) {
      var c = state.catByKey.get(key);
      var name = REP_SHORT[key] || (c ? c.name : key);
      return '<button type="button" class="chip' + (state.currentKey === key ? " active" : "") + '" data-cat="' + esc(key) + '" title="' + esc(c ? c.name : key) + '">' + esc(name) + '</button>';
    }).join("");
  }

  function renderSaved() {
    var wrap = $("savedWrap"), box = $("savedChips");
    if (!state.saved.length) { wrap.classList.add("hidden"); box.innerHTML = ""; return; }
    wrap.classList.remove("hidden");
    var lw = latestWeek();
    box.innerHTML = state.saved.map(function (s) {
      var c = state.catByKey.get(s.key);
      var name = c ? c.name : (s.name || s.key);
      var isNew = s.week && lw && s.week < lw;
      return '<span class="chip saved-item' + (state.currentKey === s.key ? " active" : "") + '">' +
        '<button type="button" class="chip-main" data-cat="' + esc(s.key) + '"><span class="star" aria-hidden="true">★</span>' + esc(name) +
        (isNew ? '<span class="badge-new">새 에디션</span>' : '') + '</button>' +
        '<button type="button" class="x" data-unsave="' + esc(s.key) + '" aria-label="' + esc(name) + ' 저장 취소">×</button></span>';
    }).join("");
  }

  function filterCategories(q) {
    var query = q.trim().toLowerCase();
    if (!query) return [];
    var starts = [], contains = [];
    for (var i = 0; i < state.categories.length; i++) {
      var c = state.categories[i];
      var n = (c.name || "").toLowerCase();
      var k = (c.key || "").toLowerCase();
      var en = (c.name_en || "").toLowerCase();
      if (n.indexOf(query) === 0) starts.push(c);
      else if (n.indexOf(query) > -1 || k.indexOf(query) > -1 || en.indexOf(query) > -1) contains.push(c);
    }
    starts.sort(function (a, b) { return b.questions - a.questions; });
    contains.sort(function (a, b) { return b.questions - a.questions; });
    return starts.concat(contains).slice(0, 24);
  }

  function renderSearch(q) {
    var box = $("searchResults");
    var clearBtn = $("clearSearch");
    if (!q.trim()) { box.classList.add("hidden"); box.innerHTML = ""; clearBtn.classList.add("hidden"); return; }
    clearBtn.classList.remove("hidden");
    var list = filterCategories(q);
    if (!list.length) {
      box.innerHTML = '<li class="none">일치하는 카테고리가 없습니다. (전체 ' + state.categories.length + '개)</li>';
      box.classList.remove("hidden");
      return;
    }
    box.innerHTML = list.map(function (c) {
      var meta = c.questions > 0 ? '질문 ' + c.questions + ' · 브랜드 ' + c.brands : '질문 없음';
      return '<li role="option"><button type="button" data-cat="' + esc(c.key) + '">' +
        '<span class="rname">' + esc(c.name) + '<span class="rkey">' + esc(c.key) + '</span></span>' +
        '<span class="rmeta">' + esc(meta) + '</span></button></li>';
    }).join("");
    box.classList.remove("hidden");
  }

  /* ───────── 내 채널 ───────── */
  function renderChannelChips() {
    var box = $("channelChips");
    box.innerHTML = CHANNELS.map(function (c) {
      var sub = "";
      if (c.id === "custom" && state.customDomain) sub = '<span class="chip-sub">' + esc(state.customDomain) + '</span>';
      return '<button type="button" class="chip' + (state.channel === c.id ? " active" : "") + '" data-channel="' + c.id + '" title="' + esc(c.desc) + '">' + esc(c.label) + sub + '</button>';
    }).join("");
    var row = $("customRow");
    var err = $("customErr");
    if (state.channel === "custom") {
      row.classList.remove("hidden");
      var inp = $("customDomain");
      if (document.activeElement !== inp) inp.value = state.customDomain;
    } else {
      row.classList.add("hidden");
      if (err) err.classList.add("hidden");
    }
  }

  function normalizeDomain(input) {
    var s = String(input || "").trim().toLowerCase();
    if (!s) return "";
    s = s.replace(/^https?:\/\//, "").replace(/^www\./, "");
    s = s.split("/")[0].split("?")[0].split("#")[0].split(":")[0];
    if (!/^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+$/.test(s)) return "";
    return s;
  }

  function applyCustomDomain() {
    var inp = $("customDomain");
    var d = normalizeDomain(inp.value);
    var err = $("customErr");
    if (!d) {
      if (err) err.classList.remove("hidden");
      inp.focus();
      return;
    }
    if (err) err.classList.add("hidden");
    state.customDomain = d;
    state.channel = "custom";
    persistChannel();
    inp.value = d;
    renderChannelChips();
    if (state.currentKey) rerenderCurrent();
  }

  function channelMeta(id) {
    for (var i = 0; i < CHANNELS.length; i++) if (CHANNELS[i].id === id) return CHANNELS[i];
    return CHANNELS[0];
  }

  function channelDescriptor() {
    if (state.channel === "custom") {
      return { label: "내 홈페이지", dom: state.customDomain || "도메인을 입력해 주세요" };
    }
    var c = channelMeta(state.channel);
    return { label: c.label, dom: c.desc };
  }

  function channelMatches(domain) {
    var d = String(domain || "").toLowerCase();
    switch (state.channel) {
      case "naver": return d === "blog.naver.com" || d === "m.blog.naver.com";
      case "tistory": return d === "tistory.com" || d.slice(-12) === ".tistory.com";
      case "brunch": return d === "brunch.co.kr" || d === "m.brunch.co.kr";
      case "youtube": return d === "youtube.com" || d === "youtu.be" || d.slice(-12) === ".youtube.com";
      case "instagram": return d === "instagram.com" || d.slice(-14) === ".instagram.com";
      case "custom":
        var c = state.customDomain;
        return !!c && (d === c || d.slice(-(c.length + 1)) === "." + c);
      default: return false;
    }
  }

  /* ───────── 카테고리 불러오기 ───────── */
  function selectCategory(key, opts) {
    opts = opts || {};
    var cat = state.catByKey.get(key);
    if (!cat) return;
    state.currentKey = key;
    state.qExpanded = false;
    if (!opts.fromHash) {
      try { history.replaceState(null, "", "#" + encodeURIComponent(key)); } catch (e) {}
    }
    renderRepChips();
    renderSaved();
    $("searchResults").classList.add("hidden");
    $("catSearch").value = "";
    $("clearSearch").classList.add("hidden");

    // 질문이 0개인 카테고리(61개): API 호출 없이 빈 상태 안내
    if (!cat.questions) {
      state.data = null;
      showEmptyCategory(cat);
      return;
    }
    loadCategory(key);
  }

  function rerenderCurrent() {
    var cat = state.catByKey.get(state.currentKey);
    if (!cat) return;
    if (state.data) renderResult(cat, state.data, state.data._source || "api");
    else if (!cat.questions) showEmptyCategory(cat);
  }

  function showLoading(cat) {
    $("result").classList.add("hidden");
    $("result").innerHTML = "";
    $("stateBox").innerHTML =
      '<div class="card">' +
      '<div class="skeleton sk-line" style="width:42%;height:22px"></div>' +
      '<div class="skeleton sk-line" style="width:78%"></div>' +
      '<div class="skeleton sk-card" style="height:150px"></div>' +
      '<div class="skeleton sk-card"></div>' +
      '</div>' +
      '<p class="fine" style="text-align:center">' + esc(cat.name) + ' · 이번 주 인용 데이터를 불러오는 중…</p>';
  }

  function loadCategory(key) {
    var cat = state.catByKey.get(key);
    var token = ++state.loadToken;
    showLoading(cat);

    fetch("/api/category/" + encodeURIComponent(key), { headers: { Accept: "application/json" } })
      .then(function (res) {
        return res.json().catch(function () { return null; }).then(function (body) {
          return { res: res, body: body };
        });
      })
      .then(function (r) {
        if (token !== state.loadToken) return;
        if (r.res.ok && r.body && r.body.ok) {
          r.body._source = "api";
          state.data = r.body;
          renderResult(cat, r.body, "api");
          return;
        }
        var err = r.body || { code: "HTTP_" + r.res.status, message: "데이터를 불러오지 못했습니다." };
        if (r.body && r.body.retry_after) err.retry_after = r.body.retry_after;
        fallbackOrError(cat, err, token);
      })
      .catch(function () {
        if (token !== state.loadToken) return;
        fallbackOrError(cat, { code: "NETWORK", message: "네트워크에 연결하지 못했습니다. 연결을 확인하고 다시 시도해 주세요." }, token);
      });
  }

  function fallbackOrError(cat, err, token) {
    // 대표 6개 카테고리는 정적 스냅샷(같은 주 데이터)으로 대체 표시
    if (REPS.indexOf(cat.key) > -1) {
      fetch("data/snapshots/" + cat.key + ".json")
        .then(function (r) { if (!r.ok) throw new Error("snapshot"); return r.json(); })
        .then(function (s) {
          if (token !== state.loadToken) return;
          var bundle = snapshotToBundle(s);
          bundle._source = "snapshot";
          bundle._fallback_reason = err.message || err.code || "";
          state.data = bundle;
          renderResult(cat, bundle, "snapshot");
        })
        .catch(function () {
          if (token !== state.loadToken) return;
          showError(cat, err);
        });
      return;
    }
    showError(cat, err);
  }

  function snapshotToBundle(s) {
    var cit = s.citations || {};
    var qs = s.questions || { total: 0, questions: [] };
    return {
      ok: true,
      source: s.source || "GenRank.com",
      key: s.key,
      name: s.name,
      week_start: s.week_start || cit.week_start || null,
      prev_week_start: s.prev_week_start || null,
      has_data: !!s.week_start && (cit.domains || []).length > 0,
      weeks: cit.weeks || [],
      citations: cit,
      prev_citations: s.prev_citations || null,
      questions: qs
    };
  }

  function showError(cat, err) {
    state.data = null;
    $("result").classList.add("hidden");
    $("result").innerHTML = "";
    var retry = "";
    if (err && err.retry_after) {
      var sec = Number(err.retry_after);
      retry = '<p class="fine">약 ' + (sec >= 60 ? Math.ceil(sec / 60) + '분' : sec + '초') + ' 뒤에 다시 시도할 수 있습니다.</p>';
    }
    $("stateBox").innerHTML =
      '<div class="cat-row" style="margin-top:14px"><div><h2 style="font-size:22px;margin:0;font-weight:800">' + esc(cat.name) + '</h2><div class="key" style="font-size:11px;color:var(--faint)">' + esc(cat.key) + '</div></div></div>' +
      '<div class="card error-card"><h3>데이터를 불러오지 못했습니다</h3><p>' + esc((err && err.message) || "잠시 후 다시 시도해 주세요.") + '</p>' + retry +
      '<button type="button" class="btn" data-retry="' + esc(cat.key) + '">다시 시도</button></div>' +
      '<p class="fine">출처: GenRank.com · 이 화면은 실시간 API 조회 결과를 표시합니다.</p>';
  }

  function showEmptyCategory(cat) {
    $("result").classList.add("hidden");
    $("result").innerHTML = "";
    $("stateBox").innerHTML =
      '<div class="cat-row" style="margin-top:14px"><div><h2 style="font-size:22px;margin:0;font-weight:800">' + esc(cat.name) + '</h2>' +
      '<div class="key" style="font-size:11px;color:var(--faint)">' + esc(cat.key) + ' · ' + esc(levelLabel(cat.level)) + '</div></div></div>' +
      '<div class="card empty-card"><div class="big">◎</div><h3>아직 측정된 질문·브랜드가 없습니다</h3>' +
      '<p>이 카테고리는 GenRank.com 지수에 아직 질문과 브랜드가 등록되지 않아 인용 데이터를 만들 수 없습니다. 다른 카테고리를 골라 주세요.</p></div>' +
      '<p class="fine">출처: GenRank.com · 카테고리 목록은 주 1회 정적 스냅샷입니다. (질문 0개 카테고리 ' + state.categories.filter(function (c) { return !c.questions; }).length + '곳)</p>';
  }

  /* ───────── 결과 렌더링 ───────── */
  function renderResult(cat, data, source) {
    var cit = data.citations || {};
    var weekStart = data.week_start || cit.week_start || null;
    var domains = cit.domains || [];
    var hasData = !!weekStart && domains.length > 0;
    var prev = data.prev_citations && data.prev_week_start ? data.prev_citations : null;
    var prevWeek = prev ? data.prev_week_start : null;
    var qs = data.questions || { total: 0, questions: [] };
    var qTotal = qs.total !== undefined ? qs.total : (cat.questions || 0);

    var ans = cit.answers || [];
    var totalAnswers = sum(ans.map(function (a) { return a.answers; }));
    var totalCited = sum(ans.map(function (a) { return a.cited_answers; }));
    var maxAsked = Math.max.apply(null, [0].concat(ans.map(function (a) { return a.asked; })));
    var isSaved = state.saved.some(function (s) { return s.key === cat.key; });

    var m = state.meta || {};
    var run = null;
    if (m.runs) run = m.runs.filter(function (r) { return r.week_start === weekStart; })[0] || null;
    var done = run && run.completed_at ? fmtKstShort(run.completed_at) : "";

    var html = "";
    html += '<div class="result-head">' +
      '<div class="cat-row"><div><h2>' + esc(cat.name) + '</h2>' +
      '<div class="key">' + esc(cat.key) + ' · ' + esc(levelLabel(cat.level)) + '</div></div>' +
      '<button type="button" class="save-btn' + (isSaved ? " saved" : "") + '" id="saveBtn" data-action="save">' + (isSaved ? "★ 저장됨" : "☆ 저장") + '</button></div>' +
      '<div class="meta-line"><strong>출처: GenRank.com</strong> · 측정 주 <strong>' + esc(weekStart ? fmtWeek(weekStart) : "아직 없음") + '</strong>' +
      (done ? ' · 측정 완료 ' + esc(done) + ' KST' : '') +
      (m.methodology_version ? ' · 방법론 v' + esc(m.methodology_version) : '') + '<br>' +
      '이 카테고리와 하위 카테고리 질문의 주간 인용 데이터입니다.' +
      (data.weeks && data.weeks.length ? ' 보관 주 ' + data.weeks.length + '주.' : '') + '</div></div>';
    if (source === "snapshot") {
      html += '<div class="notice-stale">실시간 API 대신 이번 주 정적 스냅샷(1차 수집분)을 표시합니다.' +
        (data._fallback_reason ? ' (' + esc(data._fallback_reason) + ')' : '') + '</div>';
    }
    if (data.stale) {
      html += '<div class="notice-stale">GenRank API가 일시적으로 응답하지 않아 직전에 받아 둔 데이터를 표시합니다.</div>';
    }

    if (!hasData) {
      html += '<div class="card empty-card"><div class="big">◎</div><h3>' + (weekStart ? "이번 주에는 인용 데이터가 없습니다" : "아직 인용 데이터가 없습니다") + '</h3>' +
        '<p>이 카테고리(하위 포함)는 이번 주 AI 답변에서 출처 인용이 확인되지 않았습니다. 다음 주 에디션에 다시 확인해 주세요.</p>' +
        '<p class="fine">인용 보장 아님 · 출처: GenRank.com</p></div>';
    } else {
      html += '<div class="stat-row">' +
        '<div class="stat"><b>' + totalCited + ' / ' + totalAnswers + '</b><span>답변 중 출처 인용</span></div>' +
        '<div class="stat"><b>' + esc(qTotal) + '</b><span>질문 · 하위 포함</span></div>' +
        '<div class="stat"><b>' + ans.length + '곳</b><span>모델별 최대 ' + maxAsked + '답변</span></div>' +
        '</div>';
      html += renderChannelHero(data, cit, prev, prevWeek);
      html += renderAiCards(cit);
      html += renderTopPages(cit, prev);
      html += renderDiff(cit, prev, prevWeek);
    }

    html += renderQuestions(qs, qTotal);
    html += '<div class="notes">' +
      '<p><b>출처: GenRank.com</b> · 한국어 주간 지수 · ' + (weekStart ? esc(fmtWeek(weekStart)) + ' 측정 주' : '측정 전') + '</p>' +
      '<p><b>하위 카테고리 포함</b> — 이 카테고리와 하위 카테고리 질문의 인용을 합산한 주간 수치입니다.</p>' +
      '<p><b>인용 보장 아님</b> — 이번 주 AI 답변이 실제로 인용한 곳을 보여 줄 뿐, 글을 쓰면 인용·노출된다는 뜻이 아닙니다.</p>' +
      '<p><b>상위 50개 인용 도메인 목록 기준</b> — 목록에 없다고 해서 인용되지 않았다는 뜻은 아닙니다.</p>' +
      '<p><b>질문 단위 수치는 방향성</b> 참고용이며, 모델별 답변 수(최대 4개)가 적은 주에는 흔들릴 수 있습니다.</p>' +
      '</div>';

    $("stateBox").innerHTML = "";
    var box = $("result");
    box.innerHTML = html;
    box.classList.remove("hidden");
  }

  /* ── 내 채널 히어로 카드 ── */
  function renderChannelHero(data, cit, prev, prevWeek) {
    var desc = channelDescriptor();
    var domains = cit.domains || [];
    var prevUrls = new Set();
    if (prev) (prev.domains || []).forEach(function (d) { (d.urls || []).forEach(function (u) { prevUrls.add(u.url); }); });
    var prevExists = !!prev;

    if (state.channel === "custom" && !state.customDomain) {
      return '<section class="hero card" aria-label="내 채널 진단">' +
        '<span class="kicker">내 채널</span><h3>내 홈페이지</h3><div class="dom">도메인을 입력해 주세요</div>' +
        '<div class="hero-empty"><b>어떤 도메인을 찾을까요?</b><p>위 “내 홈페이지” 칸에 도메인(예: myblog.com)을 입력하면, 이번 주 상위 50개 인용 도메인에서 내 채널이 어느 AI에게 인용됐는지 찾아 드립니다.</p></div></section>';
    }

    var matched = domains.filter(function (d) { return channelMatches(d.domain); });
    var head = '<section class="hero card" aria-label="내 채널 진단">' +
      '<span class="kicker">내 채널</span><h3>' + esc(desc.label) + '</h3><div class="dom">' + esc(desc.dom) + '</div>';

    if (!matched.length) {
      return head +
        '<div class="hero-empty"><b>이번 주 상위 50개 인용 도메인 목록에 없음</b>' +
        '<p>' + esc(desc.dom) + ' 은(는) 이 카테고리의 이번 주 상위 50개 인용 도메인에 없습니다. 목록 밖 도메인이 인용되지 않았다는 뜻은 아니며, 인용을 보장하지 않습니다.</p></div>' +
        '<p class="fine">기준: 이번 주 상위 50개 인용 도메인 · 출처: GenRank.com · 인용 보장 아님</p></section>';
    }

    var models = state.models;
    var perModel = models.map(function (mo) {
      var total = 0;
      matched.forEach(function (d) {
        var b = (d.by_model || []).filter(function (x) { return x.model_id === mo.model_id; })[0];
        if (b) total += b.responses || 0;
      });
      return { label: mo.label, model_id: mo.model_id, n: total };
    });
    var aiCount = perModel.filter(function (x) { return x.n > 0; }).length;
    var respTotal = sum(matched.map(function (d) { return d.responses; }));
    var qMax = Math.max.apply(null, [0].concat(matched.map(function (d) { return d.questions || 0; })));

    var pages = [];
    matched.forEach(function (d) {
      (d.urls || []).forEach(function (u) {
        pages.push({ url: u.url, title: u.title || u.url, responses: u.responses || 0, domain: d.domain, type: d.type });
      });
    });
    pages.sort(function (a, b) { return b.responses - a.responses; });
    var topPages = pages.slice(0, 5);

    var out = head;
    out += '<div class="hero-numbers">' +
      '<div><b>' + aiCount + ' / ' + models.length + '</b><span>인용한 AI</span></div>' +
      '<div><b>' + respTotal + '</b><span>인용 답변 합계</span></div>' +
      '<div><b>' + qMax + '</b><span>질문</span></div>' +
      '</div>';

    out += '<div class="model-row">' + perModel.map(function (x) {
      return '<span class="mpill' + (x.n ? "" : " zero") + '">' + esc(x.label) + ' <b>' + x.n + '</b></span>';
    }).join("") + '</div>';

    if (matched.length > 1) {
      out += '<div class="model-row">' + matched.map(function (d) {
        return '<span class="mpill">' + esc(d.domain) + ' <b>' + d.responses + '</b></span>';
      }).join("") + '</div>';
    }

    out += '<h4>이 채널에서 실제로 인용된 글' + (topPages.length ? ' (최대 5개)' : '') + '</h4>';
    if (topPages.length) {
      out += '<div class="pages">' + topPages.map(function (p) {
        var isNew = prevExists && !prevUrls.has(p.url);
        return '<a class="page" href="' + esc(safeUrl(p.url)) + '" target="_blank" rel="noopener noreferrer">' +
          '<div class="ptitle">' + esc(p.title) + (isNew ? '<span class="badge-new">신규</span>' : '') + '</div>' +
          '<div class="pmeta">' + esc(p.domain) + ' · ' + esc(TYPE_LABELS[p.type] || p.type || "기타") + ' · 인용 답변 ' + p.responses + '개</div></a>';
      }).join("") + '</div>';
    } else {
      out += '<div class="hero-empty"><p>이 채널 도메인은 인용됐지만, 상위 페이지 제목·URL이 이번 주 응답에 포함되지 않았습니다.</p></div>';
    }

    out += '<p class="fine">이번 주 상위 50개 인용 도메인 목록에서 찾은 결과입니다. 인용 보장 아님.' +
      (matched.length > 1 ? ' 여러 도메인의 합계라 같은 답변이 중복 집계될 수 있습니다.' : '') +
      (prevWeek ? ' “신규”는 지난주(' + esc(prevWeek) + ') 상위 목록에 없던 페이지입니다.' : '') + '</p>';
    out += '</section>';
    return out;
  }

  /* ── 6개 AI 매체 식성 카드 ── */
  function renderAiCards(cit) {
    var models = state.models;
    var out = '<section aria-label="6개 AI 매체 식성"><div class="section-label">6개 AI, 이번 주에 뭘 읽었나 <span class="line"></span></div><div class="ai-grid">';
    models.forEach(function (m, i) {
      var color = MODEL_COLORS[i % MODEL_COLORS.length];
      var a = (cit.answers || []).filter(function (x) { return x.model_id === m.model_id; })[0] || { asked: 0, answers: 0, cited_answers: 0 };
      var ans = a.answers || 0, cited = a.cited_answers || 0;
      var pct = ans ? Math.round((cited / ans) * 100) : 0;

      var types = (cit.types || []).map(function (t) {
        var b = (t.by_model || []).filter(function (x) { return x.model_id === m.model_id; })[0];
        return { type: t.type, r: b ? b.responses : 0, a: b ? b.answers : ans };
      }).filter(function (x) { return x.r > 0; }).sort(function (x, y) { return y.r - x.r; });
      var top = types[0];

      var doms = (cit.domains || []).map(function (d) {
        var b = (d.by_model || []).filter(function (x) { return x.model_id === m.model_id; })[0];
        return { domain: d.domain, r: b ? b.responses : 0 };
      }).filter(function (x) { return x.r > 0; }).sort(function (x, y) { return y.r - x.r; }).slice(0, 3);

      out += '<div class="ai-card">' +
        '<div class="ai-top"><span class="ai-dot" style="background:' + color + '"></span><div>' +
        '<div class="ai-name">' + esc(m.label) + '</div><div class="ai-api">' + esc(m.api_name || m.model_id) + '</div></div></div>';

      if (!ans) {
        out += '<div class="ai-none">이번 주 이 AI의 답변이 없습니다.</div></div>';
        return;
      }
      out += '<div class="ai-ratio"><b>' + cited + ' / ' + ans + '</b> 답변에서 출처 인용</div>' +
        '<div class="bar"><i style="width:' + Math.max(pct, cited ? 4 : 0) + '%;background:' + color + '"></i></div>';
      if (top) {
        var typeHtml = types.slice(0, 2).map(function (t) {
          var tpct = t.a ? Math.round((t.r / t.a) * 100) : 0;
          return '<b>' + esc(TYPE_LABELS[t.type] || t.type) + '</b> ' + t.r + '/' + t.a + ' (' + tpct + '%)';
        }).join(' <span>·</span> ');
        out += '<div class="ai-type"><span>주로 읽은 유형</span><br>' + typeHtml + '</div>';
      } else {
        out += '<div class="ai-type"><span>출처 유형 없음</span></div>';
      }
      if (doms.length) {
        out += '<div class="ai-domains">' + doms.map(function (d) {
          return '<span class="dchip" title="' + esc(d.domain) + '">' + esc(d.domain) + ' <b>' + d.r + '</b></span>';
        }).join("") + '</div>';
      }
      out += '</div>';
    });
    out += '</div><p class="fine">각 AI가 이번 주 이 카테고리에서 낸 답변 중 출처를 인용한 답변 수(분모 = 그 AI의 답변 수) · 유형 비율의 분모도 같은 답변 수입니다. 한 답변이 여러 유형을 인용하면 유형별 합계는 답변 수보다 클 수 있습니다.</p></section>';
    return out;
  }

  /* ── 이번 주 실제 인용 글 TOP 5 ── */
  function renderTopPages(cit, prev) {
    var seen = new Map();
    (cit.domains || []).forEach(function (d) {
      (d.urls || []).forEach(function (u) {
        if (!u.url) return;
        var cur = seen.get(u.url);
        if (!cur || (u.responses || 0) > cur.responses) {
          seen.set(u.url, { url: u.url, title: u.title || u.url, responses: u.responses || 0, domain: d.domain, type: d.type });
        }
      });
    });
    var pages = Array.from(seen.values()).sort(function (a, b) {
      return b.responses - a.responses || (b.domain.length - a.domain.length) || 0;
    }).slice(0, 5);

    var prevUrls = new Set();
    if (prev) (prev.domains || []).forEach(function (d) { (d.urls || []).forEach(function (u) { prevUrls.add(u.url); }); });

    var out = '<section class="card" aria-label="이번 주 인용 글 TOP 5"><h3>이번 주 AI가 실제로 인용한 글 TOP 5</h3>';
    if (!pages.length) {
      out += '<p class="diff-empty">이번 주 인용 페이지(제목·URL) 목록이 비어 있습니다.</p></section>';
      return out;
    }
    out += '<ol class="page-list">' + pages.map(function (p, i) {
      var isNew = !!prev && !prevUrls.has(p.url);
      return '<li><span class="rank">' + (i + 1) + '</span><div style="min-width:0">' +
        '<a class="pt" href="' + esc(safeUrl(p.url)) + '" target="_blank" rel="noopener noreferrer"><span class="ttl">' + esc(p.title) + (isNew ? ' <span class="badge-new">신규</span>' : '') + '</span></a>' +
        '<div class="pmeta">' + esc(p.domain) + ' · ' + esc(TYPE_LABELS[p.type] || p.type || "기타") + ' · <b>인용 답변 ' + p.responses + '개</b></div></div></li>';
    }).join("") + '</ol>' +
      '<p class="fine">도메인마다 가장 많이 인용된 페이지(최대 10개) 중 인용 답변 수 상위 5개 · ' + (prev ? '“신규”는 지난주(' + esc(prev.week_start || "") + ') 상위 목록에 없던 페이지' : '지난주 비교 데이터 없음') + ' · 출처: GenRank.com</p></section>';
    return out;
  }

  /* ── 지난주 대비 변동 ── */
  function renderDiff(cit, prev, prevWeek) {
    var out = '<section class="card" aria-label="지난주 대비 변동"><h3>지난주와 달라진 점</h3>';
    if (!prev) {
      out += '<p class="diff-empty">지난주 비교 데이터가 없어 변동을 계산할 수 없습니다.</p></section>';
      return out;
    }
    var curMap = new Map(), prevMap = new Map();
    (cit.domains || []).forEach(function (d) { curMap.set(d.domain, d.responses || 0); });
    (prev.domains || []).forEach(function (d) { prevMap.set(d.domain, d.responses || 0); });

    var newD = [], goneD = [], movers = [];
    curMap.forEach(function (r, k) {
      if (!prevMap.has(k)) newD.push({ domain: k, r: r });
      else if (prevMap.get(k) !== r) movers.push({ domain: k, from: prevMap.get(k), to: r, d: r - prevMap.get(k) });
    });
    prevMap.forEach(function (r, k) { if (!curMap.has(k)) goneD.push({ domain: k, r: r }); });
    newD.sort(function (a, b) { return b.r - a.r; });
    goneD.sort(function (a, b) { return b.r - a.r; });
    movers.sort(function (a, b) { return Math.abs(b.d) - Math.abs(a.d); });

    var prevUrls = new Set();
    (prev.domains || []).forEach(function (d) { (d.urls || []).forEach(function (u) { prevUrls.add(u.url); }); });
    var newPages = [];
    var curSeen = new Set();
    (cit.domains || []).forEach(function (d) {
      (d.urls || []).forEach(function (u) {
        if (u.url && !prevUrls.has(u.url) && !curSeen.has(u.url)) {
          curSeen.add(u.url);
          newPages.push({ url: u.url, title: u.title || u.url, domain: d.domain, responses: u.responses || 0 });
        }
      });
    });
    newPages.sort(function (a, b) { return b.responses - a.responses; });

    out += '<div class="diff-row"><div class="dl">새로 진입한 도메인 <b>' + newD.length + '곳</b></div>';
    if (newD.length) {
      out += '<div class="taglist">' + newD.slice(0, 6).map(function (x) {
        return '<span class="tag new">' + esc(x.domain) + ' <b>+' + x.r + '</b></span>';
      }).join("") + (newD.length > 6 ? '<span class="tag">+' + (newD.length - 6) + '곳</span>' : '') + '</div>';
    } else {
      out += '<p class="diff-empty">새로 진입한 도메인이 없습니다.</p>';
    }
    out += '</div>';

    out += '<div class="diff-row"><div class="dl">상위 50개 밖으로 빠진 도메인 <b>' + goneD.length + '곳</b></div>';
    if (goneD.length) {
      out += '<div class="taglist">' + goneD.slice(0, 4).map(function (x) {
        return '<span class="tag">' + esc(x.domain) + '</span>';
      }).join("") + (goneD.length > 4 ? '<span class="tag">+' + (goneD.length - 4) + '곳</span>' : '') + '</div>';
    } else {
      out += '<p class="diff-empty">빠진 도메인이 없습니다.</p>';
    }
    out += '</div>';

    out += '<div class="diff-row"><div class="dl">인용 답변 수 변동 <b>' + movers.length + '곳</b></div>';
    if (movers.length) {
      out += '<div class="taglist">' + movers.slice(0, 5).map(function (x) {
        var up = x.d > 0;
        return '<span class="tag ' + (up ? "up" : "down") + '">' + esc(x.domain) + ' <b>' + (up ? "▲+" : "▼") + x.d + '</b> (' + x.from + '→' + x.to + ')</span>';
      }).join("") + (movers.length > 5 ? '<span class="tag">+' + (movers.length - 5) + '곳</span>' : '') + '</div>';
    } else {
      out += '<p class="diff-empty">인용 답변 수가 바뀐 도메인이 없습니다.</p>';
    }
    out += '</div>';

    out += '<div class="diff-row"><div class="dl">새로 등장한 인용 페이지 <b>' + newPages.length + '개</b></div>';
    if (newPages.length) {
      out += '<div class="newpages">' + newPages.slice(0, 3).map(function (p) {
        return '<a class="newpage" href="' + esc(safeUrl(p.url)) + '" target="_blank" rel="noopener noreferrer">' +
          '<span class="npt">' + esc(p.title) + '</span>' +
          '<span class="npd">' + esc(p.domain) + ' · 인용 답변 ' + p.responses + '개</span></a>';
      }).join("") + (newPages.length > 3 ? '<span class="tag">+' + (newPages.length - 3) + '개 더</span>' : '') + '</div>';
    } else {
      out += '<p class="diff-empty">새로 등장한 페이지가 없습니다.</p>';
    }
    out += '</div>';

    out += '<p class="fine">지난주(' + esc(prevWeek || prev.week_start || "") + ') 상위 50개 도메인 목록과 비교했습니다. 목록 밖 페이지는 “신규”로 보일 수 있습니다. · 출처: GenRank.com</p></section>';
    return out;
  }

  /* ── 질문 목록 ── */
  function renderQuestions(qs, qTotal) {
    var list = qs.questions || [];
    var total = qs.total !== undefined ? qs.total : list.length;
    var out = '<section class="card" aria-label="이 카테고리의 질문"><h3>이 카테고리에서 AI가 받은 질문 <span class="muted" style="font-weight:600;font-size:12px">' + esc(total) + '개</span></h3>';
    if (!list.length) {
      out += '<p class="diff-empty">' + (qs.unavailable ? "질문 목록을 불러오지 못했습니다. 잠시 후 다시 시도해 주세요." : "이 카테고리에는 아직 등록된 질문이 없습니다.") + '</p></section>';
      return out;
    }
    var limit = state.qExpanded ? list.length : Math.min(list.length, 8);
    out += '<ul class="q-list">' + list.slice(0, limit).map(function (q) {
      var intent = q.intent ? '<span class="badge-intent" title="API intent: ' + esc(q.intent) + '">' + esc(INTENT_LABELS[q.intent] || q.intent) + '</span>' : "";
      var retired = q.status === "retired" ? '<span class="badge-intent badge-retired">종료</span>' : "";
      return '<li><span class="qmark" aria-hidden="true">Q</span><span>' + esc(q.text || q.slug || "") + intent + retired + '</span></li>';
    }).join("") + '</ul>';
    if (list.length > 8) {
      out += '<button type="button" class="btn secondary more-btn" data-action="more-q">' + (state.qExpanded ? "접기" : (list.length - 8) + "개 더 보기") + '</button>';
    }
    out += '<p class="fine">질문 의도 라벨은 API에 값이 있는 질문에만 표시했습니다. 질문 단위 수치는 방향성 참고용입니다. · 출처: GenRank.com</p></section>';
    return out;
  }

  /* ───────── 이벤트 ───────── */
  function bindEvents() {
    var search = $("catSearch");
    search.addEventListener("input", function () { renderSearch(search.value); });
    search.addEventListener("focus", function () { if (search.value.trim()) renderSearch(search.value); });
    $("clearSearch").addEventListener("click", function () {
      search.value = "";
      renderSearch("");
      search.focus();
    });
    document.addEventListener("click", function (ev) {
      var t = ev.target;
      // 검색 결과 밖 클릭 시 닫기
      if (!t.closest || !t.closest(".picker")) {
        $("searchResults").classList.add("hidden");
      }
      var catBtn = t.closest && t.closest("[data-cat]");
      if (catBtn) {
        selectCategory(catBtn.getAttribute("data-cat"));
        return;
      }
      var chBtn = t.closest && t.closest("[data-channel]");
      if (chBtn) {
        state.channel = chBtn.getAttribute("data-channel");
        persistChannel();
        renderChannelChips();
        if (state.channel === "custom" && !state.customDomain) {
          var inp = $("customDomain");
          if (inp) inp.focus();
        }
        if (state.currentKey) rerenderCurrent();
        return;
      }
      var unsave = t.closest && t.closest("[data-unsave]");
      if (unsave) {
        var k = unsave.getAttribute("data-unsave");
        state.saved = state.saved.filter(function (s) { return s.key !== k; });
        persistSaved();
        renderSaved();
        if (state.currentKey) rerenderCurrent();
        return;
      }
      var retry = t.closest && t.closest("[data-retry]");
      if (retry) {
        loadCategory(retry.getAttribute("data-retry"));
        return;
      }
      var action = t.closest && t.closest("[data-action]");
      if (action) {
        var act = action.getAttribute("data-action");
        if (act === "save") toggleSave();
        if (act === "more-q") {
          state.qExpanded = !state.qExpanded;
          rerenderCurrent();
        }
      }
    });
    $("customApply").addEventListener("click", applyCustomDomain);
    $("customDomain").addEventListener("keydown", function (ev) {
      if (ev.key === "Enter") { ev.preventDefault(); applyCustomDomain(); }
    });
    $("customDomain").addEventListener("input", function () {
      var err = $("customErr");
      if (err) err.classList.add("hidden");
    });
    window.addEventListener("hashchange", function () {
      var k = decodeURIComponent((location.hash || "").replace(/^#/, ""));
      if (k && k !== state.currentKey && state.catByKey.has(k)) selectCategory(k, { fromHash: true });
    });
  }

  function toggleSave() {
    var cat = state.catByKey.get(state.currentKey);
    if (!cat) return;
    var idx = -1;
    for (var i = 0; i < state.saved.length; i++) if (state.saved[i].key === cat.key) { idx = i; break; }
    if (idx >= 0) {
      state.saved.splice(idx, 1);
    } else {
      state.saved.unshift({ key: cat.key, name: cat.name, week: (state.data && state.data.week_start) || null });
    }
    persistSaved();
    renderSaved();
    // 저장 버튼만 갱신
    var btn = $("saveBtn");
    if (btn) {
      var saved = idx < 0;
      btn.classList.toggle("saved", saved);
      btn.textContent = saved ? "★ 저장됨" : "☆ 저장";
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
