/* 「AI가 읽는 곳」 프런트엔드 — 의존성 없는 바닐라 JS
 * 데이터 출처: GenRank.com (한국어 주간 지수 API v2)
 *
 * - 첫 진입: data/bootstrap.js(window.__AIREADS_BOOT__)에 들어 있는 기본 카테고리
 *   (software-social-dating) 스냅샷을 네트워크 대기·로딩 화면 없이 동기 렌더하고,
 *   곧바로 백그라운드에서 /api/category/{key} 로 최신화한다.
 * - 대표 카테고리 6개는 정적 스냅샷(data/snapshots/*.json)을 먼저 보여 주고 API로 최신화한다.
 * - ★ 저장한 카테고리는 매주 월요일 새 측정 주마다 '내 채널 리포트'에서 변동을 다시 확인한다.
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
    { id: "newsletter", label: "뉴스레터", desc: "substack.com·stibee.com" },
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

  // 인용 페이지 제목 패턴 (API의 urls[].title 문자열만 키워드로 단순 집계 — 수치 가공 없음)
  var TITLE_PATTERNS = [
    { id: "recommend", label: "추천·TOP", re: /추천|top\s*\d+|베스트|best|인기/i },
    { id: "rank", label: "순위·비교", re: /순위|랭킹|ranking|비교|\bvs\b|차이/i },
    { id: "review", label: "후기·실사용", re: /후기|리뷰|사용기|실사용|체험|써 ?본/i },
    { id: "guide", label: "가이드·정리", re: /가이드|방법|어떻게|총정리|정리|완벽|꿀팁|체크리스트/i },
    { id: "question", label: "질문형", re: /\?|뭐야|무엇|어떤|어디|왜|얼마|있을까|될까/ },
    { id: "fresh", label: "최신·연도", re: /20\d\d|최신|업데이트|신규/ },
    { id: "price", label: "가격·비용", re: /가격|요금|비용|무료|할인/ }
  ];

  var LS_SAVED = "aireads.saved.v1";
  var LS_CHANNEL = "aireads.channel.v1";
  var LS_CUSTOM = "aireads.custom.v1";
  var LS_GOALS = "aireads.goals.v1";

  var state = {
    categories: [],
    catByKey: new Map(),
    models: [],
    meta: null,
    currentKey: null,
    data: null,
    source: null,          // "api" | "boot" | "snapshot" | "snapshot-stale"
    channel: "naver",
    customDomain: "",
    saved: [],
    loadToken: 0,
    reportToken: 0,
    qExpanded: false,
    view: "diagnose",      // "diagnose" | "report"
    bootSnapshots: {},     // key -> bundle (첫 페인트·리포트용 로컬 스냅샷)
    catalogLoaded: false,
    pendingHash: null,
    revisit: null,
    goals: {},             // key -> 다음 글 목표 (로컬 저장)
    report: { loading: false, items: [], before: null }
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

  /* API title에 섞여 오는 HTML 엔티티를 표시용으로만 되돌린다 */
  function cleanText(s) {
    return String(s === null || s === undefined ? "" : s)
      .replace(/&lt;/gi, "<").replace(/&gt;/gi, ">").replace(/&quot;/gi, '"')
      .replace(/&#0*39;/g, "'").replace(/&#x27;/gi, "'").replace(/&nbsp;/gi, " ")
      .replace(/&amp;/gi, "&");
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
    try {
      var g = JSON.parse(localStorage.getItem(LS_GOALS) || "{}");
      if (g && typeof g === "object" && !Array.isArray(g)) state.goals = g;
    } catch (e) { state.goals = {}; }
  }

  function persistGoals() {
    try { localStorage.setItem(LS_GOALS, JSON.stringify(state.goals || {})); } catch (e) {}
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

  function savedEntry(key) {
    for (var i = 0; i < state.saved.length; i++) if (state.saved[i].key === key) return state.saved[i];
    return null;
  }

  /* ───────── 초기화 ───────── */
  function init() {
    loadLocal();
    bindEvents();
    var boot = window.__AIREADS_BOOT__ || null;
    if (boot && boot.meta && boot.models && boot.snapshots && boot.snapshots[REPS[0]]) {
      applyBoot(boot);          // 첫 페인트: 스냅샷으로 동기 렌더 (네트워크 대기 없음)
      loadCatalog();             // 검색용 622개 카테고리 목록 (로컬 파일, 비동기)
      refreshMeta();             // /api/meta 로 측정 주 신선도 갱신
    } else {
      initFromFiles();           // 부트 파일이 없을 때의 예비 경로
    }
  }

  function applyBoot(boot) {
    state.meta = boot.meta || null;
    state.models = (boot.models && boot.models.models) || [];
    (boot.reps || []).forEach(function (c) { if (c && c.key) state.catByKey.set(c.key, c); });
    Object.keys(boot.snapshots || {}).forEach(function (k) {
      var b = snapshotToBundle(boot.snapshots[k]);
      b._source = "snapshot";
      state.bootSnapshots[k] = b;
    });

    renderWeekline();
    renderLoopline();
    renderRepChips();
    renderSaved();
    renderChannelChips();
    updateReportCount();
    applyView();

    var hashKey = decodeURIComponent((location.hash || "").replace(/^#/, ""));
    if (hashKey && !state.catByKey.has(hashKey)) state.pendingHash = hashKey;
    var initial = chooseInitial(hashKey && state.catByKey.has(hashKey) ? hashKey : null);
    selectCategory(initial, { fromHash: true });
  }

  function initFromFiles() {
    fetch("data/models.json").then(function (r) { if (!r.ok) throw new Error("models"); return r.json(); })
      .then(function (models) {
        state.models = (models && models.models) || [];
        return fetch("data/meta.json").then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; });
      })
      .then(function (meta) {
        state.meta = meta;
        return fetch("data/categories.json").then(function (r) { if (!r.ok) throw new Error("categories"); return r.json(); });
      })
      .then(function (cats) {
        state.categories = cats.categories || [];
        state.categories.forEach(function (c) { state.catByKey.set(c.key, c); });
        state.catalogLoaded = true;
        renderWeekline(); renderLoopline(); renderRepChips(); renderSaved(); renderChannelChips(); updateReportCount(); applyView();
        var hashKey = decodeURIComponent((location.hash || "").replace(/^#/, ""));
        var initial = chooseInitial(hashKey);
        selectCategory(initial, { fromHash: true });
        refreshMeta();
      })
      .catch(function () {
        $("stateBox").innerHTML = '<div class="card error-card"><h3>화면을 준비하지 못했습니다</h3><p>정적 데이터 파일을 불러오지 못했습니다. 새로고침해 주세요.</p><button class="btn" onclick="location.reload()">새로고침</button></div>';
      });
  }

  function chooseInitial(hashKey) {
    var last = state.saved.length ? state.saved[0].key : null;
    var initial = state.catByKey.has(hashKey) ? hashKey :
      (last && state.catByKey.has(last) && (state.catByKey.get(last).questions > 0) ? last : null);
    if (!initial) {
      var savedWithQ = null;
      for (var i = 0; i < state.saved.length; i++) {
        var c = state.catByKey.get(state.saved[i].key);
        if (c && c.questions > 0) { savedWithQ = state.saved[i]; break; }
      }
      initial = savedWithQ ? savedWithQ.key : REPS[0];
    }
    return initial;
  }

  function loadCatalog() {
    fetch("data/categories.json")
      .then(function (r) { if (!r.ok) throw new Error("categories"); return r.json(); })
      .then(function (cats) {
        state.categories = cats.categories || [];
        state.categories.forEach(function (c) { state.catByKey.set(c.key, c); });
        state.catalogLoaded = true;
        renderRepChips();
        renderSaved();
        if (state.pendingHash) {
          var k = state.pendingHash;
          state.pendingHash = null;
          if (state.catByKey.has(k)) selectCategory(k, { fromHash: true });
        }
        updateReportCount();
        renderLoopline();
      })
      .catch(function () {});
  }

  function refreshMeta() {
    fetch("/api/meta").then(function (r) { return r.ok ? r.json() : null; }).then(function (m) {
      if (m && m.ok && m.latest && m.latest.week_start) {
        state.meta = Object.assign({}, state.meta || {}, m);
        renderWeekline();
        renderSaved();
        renderLoopline();
        updateReportCount();
        if (state.view === "report" && state.report.items.length) renderReport();
      }
    }).catch(function () {});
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

  /* 주간 재방문 루프 안내 (첫 화면에 항상 보이는 한 줄) */
  function staleSavedCount() {
    var lw = latestWeek();
    if (!lw) return 0;
    return state.saved.filter(function (s) { return s.week && s.week < lw; }).length;
  }

  function renderLoopline() {
    var el = $("loopline");
    if (!el) return;
    var n = state.saved.length;
    var fresh = staleSavedCount();
    if (!n) {
      el.innerHTML = '<span class="lp-ico" aria-hidden="true">↻</span>매주 월요일 새 측정 주 갱신 — 카테고리를 <b>☆ 저장</b>하면 새 측정 주마다 내 채널 인용 변동을 알려 드립니다';
      return;
    }
    if (fresh > 0) {
      el.className = "loopline fresh";
      el.innerHTML = '<span class="lp-ico" aria-hidden="true">↻</span><b>새 측정 주 도착</b> — ★ 저장한 카테고리 ' + n + '곳 중 ' + fresh + '곳의 인용 변동을 다시 확인하세요';
    } else {
      el.className = "loopline";
      el.innerHTML = '<span class="lp-ico" aria-hidden="true">↻</span>★ 저장한 카테고리 ' + n + '곳 — 매주 월요일 새 측정 주마다 인용 변동을 다시 확인합니다';
    }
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
    var wrap = $("savedWrap"), box = $("savedChips"), hint = $("savedHint");
    if (!state.saved.length) { wrap.classList.add("hidden"); box.innerHTML = ""; if (hint) hint.textContent = ""; return; }
    wrap.classList.remove("hidden");
    var lw = latestWeek();
    box.innerHTML = state.saved.map(function (s) {
      var c = state.catByKey.get(s.key);
      var name = c ? c.name : (s.name || s.key);
      var isNew = s.week && lw && s.week < lw;
      return '<span class="chip saved-item' + (state.currentKey === s.key ? " active" : "") + '">' +
        '<button type="button" class="chip-main" data-cat="' + esc(s.key) + '"><span class="star" aria-hidden="true">★</span>' + esc(name) +
        (isNew ? '<span class="badge-new">새 측정 주</span>' : '') + '</button>' +
        '<button type="button" class="x" data-unsave="' + esc(s.key) + '" aria-label="' + esc(name) + ' 저장 취소">×</button></span>';
    }).join("");
    if (hint) {
      var fresh = staleSavedCount();
      hint.textContent = fresh > 0
        ? "새 측정 주가 온 " + fresh + "곳 — 눌러서 이번 주 변동을 확인하세요."
        : "매주 월요일 새 측정 주마다 변동을 다시 확인합니다.";
    }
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
      var applyBtn = $("customApply");
      if (applyBtn) applyBtn.disabled = !String(inp.value || "").trim();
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
    var raw = String(inp.value || "").trim();
    var err = $("customErr");
    if (!raw) {
      // 빈 칸이면 오류를 띄우지 않고 입력만 안내한다
      if (err) err.classList.add("hidden");
      inp.focus();
      return;
    }
    var d = normalizeDomain(raw);
    if (!d) {
      if (err) { err.textContent = "도메인 형식으로 입력해 주세요. 예: myblog.com"; err.classList.remove("hidden"); }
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
    if (state.view === "report") { renderReport(); }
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
      case "newsletter": return ["substack.com", "beehiiv.com", "stibee.com", "mailchi.mp", "convertkit.com", "ghost.io"].some(function (h) { return d === h || d.slice(-(h.length + 1)) === "." + h; });
      case "custom":
        var c = state.customDomain;
        return !!c && (d === c || d.slice(-(c.length + 1)) === "." + c);
      default: return false;
    }
  }

  /* ───────── 채널 인용 통계 (API 원시 카운트의 합·개수만 사용) ───────── */
  function modelAnswers(cit, modelId) {
    var a = ((cit && cit.answers) || []).filter(function (x) { return x.model_id === modelId; })[0];
    return a ? (a.answers || 0) : 0;
  }

  function channelMatch(cit) {
    return ((cit && cit.domains) || []).filter(function (d) { return channelMatches(d.domain); });
  }

  function channelPerModel(matched) {
    return (state.models || []).map(function (mo) {
      var total = 0;
      matched.forEach(function (d) {
        var b = (d.by_model || []).filter(function (x) { return x.model_id === mo.model_id; })[0];
        if (b) total += b.responses || 0;
      });
      return { label: mo.label, model_id: mo.model_id, n: total };
    });
  }

  function channelStatus(cit) {
    var matched = channelMatch(cit);
    var perModel = channelPerModel(matched);
    var active = (state.models || []).filter(function (mo) { return modelAnswers(cit, mo.model_id) > 0; });
    return {
      matched: matched,
      perModel: perModel,
      active: active,
      aiCount: perModel.filter(function (x) { return x.n > 0; }).length,
      respTotal: sum(matched.map(function (d) { return d.responses || 0; })),
      qMax: Math.max.apply(null, [0].concat(matched.map(function (d) { return d.questions || 0; })))
    };
  }

  function baselineOf(st) {
    return {
      channel: state.channel,
      domain: state.channel === "custom" ? state.customDomain : channelMeta(state.channel).desc,
      matched: st.matched.length > 0,
      aiCount: st.aiCount,
      respTotal: st.respTotal
    };
  }

  function diffCounts(cit, prev) {
    if (!prev || !cit) return null;
    var curMap = {}, prevMap = {};
    (cit.domains || []).forEach(function (d) { curMap[d.domain] = d.responses || 0; });
    (prev.domains || []).forEach(function (d) { prevMap[d.domain] = d.responses || 0; });
    var newN = 0, goneN = 0;
    Object.keys(curMap).forEach(function (k) { if (!(k in prevMap)) newN++; });
    Object.keys(prevMap).forEach(function (k) { if (!(k in curMap)) goneN++; });
    return { newN: newN, goneN: goneN };
  }

  /* 새 측정 주에 ★ 저장한 카테고리를 다시 열면: 지난 확인 대비 내 채널 변동을 1회 보여 주고 기준을 이번 주로 갱신 */
  function computeRevisit(cat, data, weekStart) {
    var s = savedEntry(cat.key);
    if (!s || !s.week || !weekStart) return null;
    if (s.week >= weekStart) return null;
    var st = channelStatus(data.citations || {});
    var base = baselineOf(st);
    var sameChannel = s.channel === base.channel && (base.channel !== "custom" || s.domain === base.domain);
    var rv = {
      key: cat.key,
      fromWeek: s.week,
      toWeek: weekStart,
      hasBaseline: typeof s.aiCount === "number" && sameChannel,
      channel: base.channel,
      domain: base.domain,
      before: { aiCount: s.aiCount || 0, respTotal: s.respTotal || 0, matched: !!s.matched }
    };
    s.week = weekStart;
    s.channel = base.channel;
    s.domain = base.domain;
    s.matched = base.matched;
    s.aiCount = base.aiCount;
    s.respTotal = base.respTotal;
    persistSaved();
    return rv;
  }

  function maybeRevisit(cat, data, weekStart) {
    if (state.revisit && state.revisit.key === cat.key) return state.revisit;
    var rv = computeRevisit(cat, data, weekStart);
    if (rv) state.revisit = rv;
    return state.revisit && state.revisit.key === cat.key ? state.revisit : null;
  }

  /* ───────── 최근 4주 추이 (이번 주 + 직전 주 + API history 과거 2주) ───────── */
  function trendWeeks(data) {
    var list = [];
    var hist = data.history || [];
    for (var i = hist.length - 1; i >= 0; i--) if (hist[i] && hist[i].week_start) list.push(hist[i]);
    if (data.prev_citations && data.prev_citations.week_start) list.push(data.prev_citations);
    if (data.citations && data.citations.week_start) list.push(data.citations);
    var seen = {};
    return list.filter(function (c) {
      var w = c.week_start; if (!w || seen[w]) return false; seen[w] = true; return true;
    }).sort(function (a, b) { return String(a.week_start).localeCompare(String(b.week_start)); });
  }

  function renderTrend(data) {
    var weeks = trendWeeks(data);
    if (weeks.length < 2) return "";
    var rows = weeks.map(function (c) {
      var st = channelStatus(c);
      return { week: c.week_start, ai: st.aiCount, resp: st.respTotal };
    });
    var maxResp = Math.max.apply(null, [1].concat(rows.map(function (r) { return r.resp; })));
    var out = '<div class="trend" aria-label="최근 ' + rows.length + '주 내 채널 인용 추이">' +
      '<div class="trend-title">최근 ' + rows.length + '주 · 내 채널 인용 추이 <span class="muted">(주별 인용 답변 수 · 인용 AI 수)</span></div><div class="trend-bars">';
    rows.forEach(function (r, i) {
      var last = i === rows.length - 1;
      var h = Math.max(6, Math.round((r.resp / maxResp) * 44));
      out += '<div class="tbar' + (last ? ' now' : '') + '">' +
        '<div class="tval">' + r.resp + '</div>' +
        '<div class="tcol"><i style="height:' + h + 'px"></i></div>' +
        '<div class="tweek">' + esc(String(r.week).slice(5)) + '</div>' +
        '<div class="tai">AI ' + r.ai + '/' + (state.models || []).length + '</div></div>';
    });
    out += '</div><p class="fine">고른 채널 도메인이 주별 citations에서 받은 인용 답변 합계와 인용한 AI 수(6곳 중)입니다. 최신 주는 이번 주 API 원시값, 과거 주는 직전 주(prev_citations)와 과거 주 citations(history)에서 계산했습니다. · 출처: GenRank.com</p></div>';
    return out;
  }

  /* ───────── 다음 글 목표 (저장 → 다음 새 측정 주에 결과 확인) ───────── */
  function goalFor(key) { return state.goals && state.goals[key] ? state.goals[key] : null; }

  function goalActiveChannel(goal) {
    var dom = state.channel === "custom" ? state.customDomain : channelMeta(state.channel).desc;
    return !!goal && goal.channel === state.channel && goal.domain === dom;
  }

  function evalGoal(goal, data) {
    if (!goal || !data || !data.citations) return null;
    if (!goalActiveChannel(goal)) return null;
    var st = channelStatus(data.citations);
    var items = [];
    var hit = 0;
    (goal.targets || []).forEach(function (t) {
      var now = 0;
      st.perModel.forEach(function (x) { if (x.model_id === t.model_id) now = x.n; });
      var before = (goal.baseModel && goal.baseModel[t.model_id]) || 0;
      if (now > before) hit++;
      items.push({ label: t.label, before: before, now: now, hit: now > before });
    });
    return { week: goal.week, hit: hit, total: items.length, items: items, pattern: goal.pattern || null, question: goal.question || null };
  }

  function goalEvalLine(ev) {
    var hits = ev.items.map(function (it) {
      return esc(it.label) + ' <b>' + it.before + '→' + it.now + '</b>' + (it.hit ? ' ✓' : '');
    }).join(' · ');
    return '목표 AI ' + ev.hit + '/' + ev.total + '곳에서 인용 — ' + hits;
  }

  function saveGoal() {
    var cat = state.catByKey.get(state.currentKey);
    if (!cat || !state.data || !state.data.citations) return;
    var cit = state.data.citations;
    var st = channelStatus(cit);
    var active = st.active || [];
    var missing = st.perModel.filter(function (x) {
      return x.n === 0 && active.some(function (mo) { return mo.model_id === x.model_id; });
    });
    if (!missing.length) return;
    var qbs = bestQuestionBreakdowns(state.data);
    var q = qbs.length ? { text: qbs[0].text } : pickQuestion(state.data.questions || {});
    var pats = patternCounts(collectCitedPages(cit));
    var baseModel = {};
    st.perModel.forEach(function (x) { baseModel[x.model_id] = x.n; });
    state.goals[cat.key] = {
      key: cat.key, name: cat.name,
      week: state.data.week_start || cit.week_start || null,
      channel: state.channel,
      domain: state.channel === "custom" ? state.customDomain : channelMeta(state.channel).desc,
      targets: missing.map(function (x) { return { model_id: x.model_id, label: x.label }; }),
      question: q ? q.text : null,
      pattern: pats[0] ? pats[0].label : null,
      baseAi: st.aiCount, baseResp: st.respTotal, baseModel: baseModel
    };
    persistGoals();
    rerenderCurrent();
  }

  function clearGoal() {
    var key = state.currentKey;
    if (state.goals && state.goals[key]) { delete state.goals[key]; persistGoals(); }
    rerenderCurrent();
  }

  /* ───────── 글쓰기 브리프 복사 (다음 글 메모에 붙여넣기용 텍스트) ───────── */
  function buildBriefText() {
    var cat = state.catByKey.get(state.currentKey);
    var data = state.data;
    if (!cat || !data || !data.citations) return "";
    var cit = data.citations;
    var st = channelStatus(cit);
    var active = st.active || [];
    var missing = st.perModel.filter(function (x) {
      return x.n === 0 && active.some(function (mo) { return mo.model_id === x.model_id; });
    });
    var prevSt = data.prev_citations ? channelStatus(data.prev_citations) : null;
    var prevById = {};
    if (prevSt) prevSt.perModel.forEach(function (x) { prevById[x.model_id] = x.n; });
    var persistent = prevSt ? missing.filter(function (x) {
      return modelAnswers(data.prev_citations, x.model_id) > 0 && (prevById[x.model_id] || 0) === 0;
    }).length : 0;
    var qbs = bestQuestionBreakdowns(data);
    var q = qbs.length ? qbs[0] : null;
    var pages = collectCitedPages(cit);
    var pats = patternCounts(pages);
    var week = data.week_start || cit.week_start || "";
    var lines = [];
    lines.push('[AI가 읽는 곳] 이번 주 글쓰기 브리프 — ' + cat.name + ' (' + week + ' 측정 주) · ' + channelDescriptor().label + ' (' + (state.channel === "custom" ? state.customDomain : channelMeta(state.channel).desc) + ')');
    if (missing.length) lines.push('① 빈틈 AI: ' + missing.map(function (x) { return x.label; }).join(' · ') + (persistent ? ' (2주 연속 빈틈 ' + persistent + '곳)' : ''));
    else lines.push('① 빈틈 AI: 이번 주 측정된 ' + active.length + '개 AI 모두 내 채널을 인용');
    if (q) lines.push('② 공략 질문: “' + q.text + '”' + (q.missing.length ? ' — 이 질문에서 내 채널 누락 ' + q.missing.length + '/' + q.asked + '곳 (' + q.missing.join('·') + ')' : ''));
    else { var qp = pickQuestion(data.questions || {}); if (qp) lines.push('② 공략 질문: “' + qp.text + '”'); }
    if (pats.length) lines.push('③ 제목 패턴: ' + pats.slice(0, 4).map(function (p) { return p.label + ' ' + p.n + '개(' + Math.round((p.n / pages.length) * 100) + '%)'; }).join(' · '));
    var examples = pages.filter(function (e) { return !isBareDomainTitle(e.title, e.domain); }).sort(function (a, b) { return b.responses - a.responses; }).slice(0, 2);
    if (examples.length) lines.push('④ 참고 인용 사례: ' + examples.map(function (e) { return '“' + cleanText(e.title) + '” (' + e.domain + ' · 인용 답변 ' + e.responses + '개)'; }).join(' / '));
    lines.push('출처: GenRank.com · 인용 보장 아님');
    return lines.join('\n');
  }

  function fallbackCopy(text) {
    try {
      var ta = document.createElement("textarea");
      ta.value = text; ta.setAttribute("readonly", ""); ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.appendChild(ta); ta.select();
      var ok = document.execCommand("copy");
      document.body.removeChild(ta);
      return ok;
    } catch (e) { return false; }
  }

  function copyBrief() {
    var text = buildBriefText();
    var msg = $("planCopyMsg");
    var done = function (ok) { if (msg) msg.textContent = ok ? "복사됨 ✓ 다음 글 메모에 붙여넣어 보세요" : "복사하지 못했습니다"; };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { done(true); }).catch(function () { done(fallbackCopy(text)); });
    } else {
      done(fallbackCopy(text));
    }
  }

  /* ───────── 카테고리 불러오기 (스냅샷 즉시 → API 최신화) ───────── */
  function selectCategory(key, opts) {
    opts = opts || {};
    var cat = state.catByKey.get(key);
    if (!cat) return;
    if (state.currentKey !== key) state.revisit = null;
    state.currentKey = key;
    state.qExpanded = false;
    if (state.view !== "diagnose") {
      state.view = "diagnose";
      applyView();
      try { window.scrollTo(0, 0); } catch (e) {}
    }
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
      state.source = null;
      showEmptyCategory(cat);
      return;
    }
    loadCategory(key);
  }

  function rerenderCurrent() {
    var cat = state.catByKey.get(state.currentKey);
    if (!cat) return;
    if (state.data) renderResult(cat, state.data, state.source || "api");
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

  function snapshotToBundle(s) {
    var cit = s.citations || {};
    var qs = s.questions || { total: 0, questions: [] };
    return {
      ok: true,
      source: s.source || "GenRank.com",
      generated_at: s.generated_at || null,
      key: s.key,
      name: s.name,
      week_start: s.week_start || cit.week_start || null,
      prev_week_start: s.prev_week_start || null,
      has_data: !!s.week_start && (cit.domains || []).length > 0,
      weeks: cit.weeks || [],
      citations: cit,
      prev_citations: s.prev_citations || null,
      history: s.history || [],
      questions: qs
    };
  }

  function getLocalSnapshot(key) {
    if (state.bootSnapshots[key]) return Promise.resolve(state.bootSnapshots[key]);
    if (REPS.indexOf(key) === -1) return Promise.resolve(null);
    return fetch("data/snapshots/" + key + ".json")
      .then(function (r) { if (!r.ok) throw new Error("snapshot"); return r.json(); })
      .then(function (s) {
        var b = snapshotToBundle(s);
        b._source = "snapshot";
        state.bootSnapshots[key] = b;
        return b;
      })
      .catch(function () { return null; });
  }

  function fetchApiCategory(key) {
    return fetch("/api/category/" + encodeURIComponent(key), { headers: { Accept: "application/json" } })
      .then(function (res) {
        return res.json().catch(function () { return null; }).then(function (body) {
          return { res: res, body: body };
        });
      })
      .catch(function () {
        return { res: { ok: false, status: 0 }, body: null };
      });
  }

  function loadCategory(key) {
    var cat = state.catByKey.get(key);
    var token = ++state.loadToken;

    // 1) 부트에 들어 있는 기본 카테고리 스냅샷 — 로딩 화면 없이 즉시 렌더
    if (state.bootSnapshots[key]) {
      state.data = state.bootSnapshots[key];
      state.source = "boot";
      renderResult(cat, state.data, "boot");
      refreshFromApi(key, token, cat);
      return;
    }
    // 2) 대표 카테고리: 정적 스냅샷 파일을 먼저 받아 렌더한 뒤 API로 최신화
    if (REPS.indexOf(key) > -1) {
      getLocalSnapshot(key).then(function (bundle) {
        if (token !== state.loadToken) return;
        if (bundle) {
          state.data = bundle;
          state.source = "snapshot";
          renderResult(cat, bundle, "snapshot");
          refreshFromApi(key, token, cat);
        } else {
          state.source = null;
          showLoading(cat);
          refreshFromApi(key, token, cat);
        }
      });
      return;
    }
    // 3) 그 밖의 카테고리: API 응답을 기다리며 스켈레톤
    state.source = null;
    showLoading(cat);
    refreshFromApi(key, token, cat);
  }

  function dataSig(d) {
    if (!d) return "";
    var c = d.citations || {}, p = d.prev_citations || {};
    var dom = function (x) { return (x || []).map(function (a) { return a.domain + ":" + (a.responses || 0); }).join(","); };
    var ans = function (x) { return (x || []).map(function (a) { return a.model_id + "=" + (a.answers || 0) + "/" + (a.cited_answers || 0); }).join(","); };
    var qs = (d.questions && d.questions.questions) || [];
    var hist = (d.history || []).map(function (h) { return (h.week_start || "") + ":" + dom(h.domains); }).join(";");
    var qres = (d.question_results || []).map(function (q) { return q.slug + ":" + ((q.data && q.data.responses) || []).length; }).join(",");
    return [d.week_start || "", d.prev_week_start || "", dom(c.domains), ans(c.answers), dom(p.domains), ans(p.answers), qs.length, (d.questions && d.questions.total) || 0, hist, qres].join("|");
  }

  function refreshFromApi(key, token, cat) {
    fetchApiCategory(key).then(function (r) {
      if (token !== state.loadToken) return;
      if (r.res && r.res.ok && r.body && r.body.ok) {
        r.body._source = "api";
        var same = (state.source === "boot" || state.source === "snapshot") && dataSig(state.data) === dataSig(r.body);
        state.data = r.body;
        state.source = "api";
        if (!same) renderResult(cat, r.body, "api");
        else renderSaved();
        return;
      }
      var err = r.body || {
        code: r.res && r.res.status ? "HTTP_" + r.res.status : "NETWORK",
        message: (r.res && r.res.status) ? "데이터를 불러오지 못했습니다." : "네트워크에 연결하지 못했습니다. 연결을 확인하고 다시 시도해 주세요."
      };
      if (r.body && r.body.retry_after) err.retry_after = r.body.retry_after;
      handleApiFailure(cat, err, token);
    });
  }

  function handleApiFailure(cat, err, token) {
    if (token !== state.loadToken) return;
    // 이미 이번 주 스냅샷을 보여 주고 있으면 그 화면을 유지하고 안내만 붙인다
    if (state.currentKey === cat.key && state.data && state.data.key === cat.key &&
      (state.source === "boot" || state.source === "snapshot" || state.source === "snapshot-stale")) {
      state.source = "snapshot-stale";
      state.data._fallback_reason = err.message || err.code || "";
      renderResult(cat, state.data, "snapshot-stale");
      return;
    }
    if (REPS.indexOf(cat.key) > -1) {
      getLocalSnapshot(cat.key).then(function (b) {
        if (token !== state.loadToken) return;
        if (b) {
          b._fallback_reason = err.message || err.code || "";
          state.data = b;
          state.source = "snapshot-stale";
          renderResult(cat, b, "snapshot-stale");
        } else {
          showError(cat, err);
        }
      }).catch(function () { if (token === state.loadToken) showError(cat, err); });
      return;
    }
    showError(cat, err);
  }

  function showError(cat, err) {
    state.data = null;
    state.source = null;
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
    if (!run && m.latest && m.latest.week_start === weekStart) run = m.latest;
    var done = run && run.completed_at ? fmtKstShort(run.completed_at) : "";

    var st = hasData ? channelStatus(cit) : null;
    var rv = hasData ? maybeRevisit(cat, data, weekStart) : null;
    var goal = hasData ? goalFor(cat.key) : null;

    var html = "";
    html += '<div class="result-head">' +
      '<div class="cat-row"><div><h2>' + esc(cat.name) + '</h2>' +
      '<div class="key">' + esc(cat.key) + ' · ' + esc(levelLabel(cat.level)) + '</div></div>' +
      '<button type="button" class="save-btn' + (isSaved ? " saved" : "") + '" id="saveBtn" data-action="save">' + (isSaved ? "★ 저장됨" : "☆ 저장") + '</button></div>' +
      '<div class="meta-line"><strong>출처: GenRank.com</strong> · 측정 주 <strong>' + esc(weekStart ? fmtWeek(weekStart) : "아직 없음") + '</strong>' +
      (done ? ' · 측정 완료 ' + esc(done) + ' KST' : '') +
      (m.methodology_version ? ' · 방법론 v' + esc(m.methodology_version) : '') + '<br>' +
      '이 카테고리와 하위 카테고리 질문의 주간 인용 데이터입니다.' +
      (data.weeks && data.weeks.length ? ' 보관 주 ' + data.weeks.length + '주.' : '') +
      ' <a class="extlink" href="https://www.genrank.com/ko-kr/c/' + encodeURIComponent(cat.key) + '" target="_blank" rel="noopener noreferrer">GenRank.com 공개 페이지↗</a></div></div>';
    if (source === "snapshot-stale") {
      html += '<div class="notice-stale">실시간 API 최신화에 응답이 없어 이번 주 정적 스냅샷으로 표시합니다.' +
        (data.generated_at ? ' (스냅샷 수집 ' + esc(fmtKstShort(data.generated_at)) + ' KST)' : '') +
        (data._fallback_reason ? ' · ' + esc(data._fallback_reason) : '') +
        ' <button type="button" class="linkbtn" data-retry="' + esc(cat.key) + '">다시 시도</button></div>';
    }
    if (data.stale) {
      html += '<div class="notice-stale">GenRank API가 일시적으로 응답하지 않아 직전에 받아 둔 데이터를 표시합니다.</div>';
    }

    if (!hasData) {
      html += '<div class="card empty-card"><div class="big">◎</div><h3>' + (weekStart ? "이번 주에는 인용 데이터가 없습니다" : "아직 인용 데이터가 없습니다") + '</h3>' +
        '<p>이 카테고리(하위 포함)는 이번 주 AI 답변에서 출처 인용이 확인되지 않았습니다. 다음 주 에디션에 다시 확인해 주세요.</p>' +
        '<p class="fine">인용 보장 아님 · 출처: GenRank.com</p></div>';
    } else {
      html += renderRevisit(rv, st, cit, prev, goal, data);
      html += renderPlanCard(cat, data, cit, prev, qs, qTotal, st, goal);
      html += '<div class="stat-row">' +
        '<div class="stat"><b>' + totalCited + ' / ' + totalAnswers + '</b><span>답변 중 출처 인용</span></div>' +
        '<div class="stat"><b>' + esc(qTotal) + '</b><span>질문 · 하위 포함</span></div>' +
        '<div class="stat"><b>' + ans.length + '곳</b><span>모델별 최대 ' + maxAsked + '답변</span></div>' +
        '</div>';
      html += renderChannelHero(data, cit, prev, prevWeek, qs, qTotal, st);
      html += renderDesignCard(cat, data, cit, prev, qs, qTotal, st, goal);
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
    if (hasData) html += renderVerify(data, cit, prev, st);

    $("stateBox").innerHTML = "";
    var box = $("result");
    box.innerHTML = html;
    box.classList.remove("hidden");

    if (rv) {
      renderSaved();
      renderLoopline();
      updateReportCount();
    }
  }

  /* ── 재방문 변동 스트립 ── */
  function renderRevisit(rv, st, cit, prev, goal, data) {
    if (!rv) return "";
    var d = diffCounts(cit, prev);
    var curChannel = state.channel === rv.channel && (state.channel !== "custom" || state.customDomain === rv.domain);
    var out = '<div class="revisit" role="status">' +
      '<div class="rv-top"><span class="rv-kicker">재방문 변동 · 새 측정 주</span><span class="rv-week">' + esc(rv.fromWeek) + ' 확인 → ' + esc(rv.toWeek) + ' 지금</span></div>';
    if (rv.hasBaseline && curChannel) {
      var dAi = st.aiCount - rv.before.aiCount;
      var dResp = st.respTotal - rv.before.respTotal;
      out += '<p class="rv-line">지난 확인 때 <b>인용 AI ' + rv.before.aiCount + '곳 · 인용 답변 ' + rv.before.respTotal + '개</b> → 이번 주 <b>인용 AI ' + st.aiCount + '곳 · 인용 답변 ' + st.respTotal + '개</b>';
      if (dAi || dResp) {
        out += ' <span class="' + ((dAi + dResp) >= 0 ? "rv-up" : "rv-down") + '">' +
          (dAi ? ((dAi > 0 ? "▲ AI +" : "▼ AI ") + Math.abs(dAi) + "곳") : "") +
          (dAi && dResp ? " · " : "") +
          (dResp ? ((dResp > 0 ? "▲ +" : "▼ ") + dResp + "개") : "") + '</span>';
      } else {
        out += ' <span class="rv-same">변동 없음</span>';
      }
      out += '</p>';
    } else {
      out += '<p class="rv-line">저장한 뒤 처음 맞는 새 측정 주입니다 — 이번 주(' + esc(rv.toWeek) + ') 결과를 기준으로 다시 확인을 시작합니다.</p>';
    }
    if (d) out += '<p class="rv-line">이번 주 새로 진입 <b>' + d.newN + '곳</b> · 상위 50곳 밖으로 이탈 <b>' + d.goneN + '곳</b> — 목록은 아래 “지난주와 달라진 점”</p>';
    if (goal && goal.week && rv.toWeek && goal.week < rv.toWeek) {
      var ev = evalGoal(goal, data);
      if (ev) out += '<p class="rv-line rv-goal"><b>지난주 다음 글 목표(' + esc(goal.week) + ') 결과</b> — ' + goalEvalLine(ev) + '</p>';
    }
    out += '<p class="rv-fine">이번 주를 확인한 것으로 기록했습니다. 다음 새 측정 주(월요일 갱신)에 다시 변동을 알려 드립니다.</p></div>';
    return out;
  }

  /* ── 질문별 AI 인용 (질문 결과 citations에 내 채널 도메인이 있는지) ── */
  function questionBreakdown(qr) {
    if (!qr || !qr.data || !qr.data.responses) return null;
    var responses = qr.data.responses || [];
    var rows = (state.models || []).map(function (mo) {
      var resp = responses.filter(function (x) { return x.model_id === mo.model_id; })[0];
      if (!resp || resp.status !== "ok") return { model_id: mo.model_id, label: mo.label, cited: null };
      var hit = (resp.citations || []).some(function (c) { return channelMatches(c.domain); });
      return { model_id: mo.model_id, label: mo.label, cited: hit };
    });
    var asked = rows.filter(function (r) { return r.cited !== null; });
    var missing = asked.filter(function (r) { return !r.cited; }).map(function (r) { return r.label; });
    return { slug: qr.slug, text: qr.text || qr.slug, intent: qr.intent || null, rows: rows, missing: missing, asked: asked.length };
  }

  /* 공략 질문: 이번 주 내 채널이 가장 많이 빠진 질문 순으로 정렬 */
  function bestQuestionBreakdowns(data) {
    var qrs = (data && data.question_results) || [];
    return qrs.map(function (qr) { return questionBreakdown(qr); }).filter(Boolean)
      .sort(function (a, b) { return (b.missing.length - a.missing.length) || (b.asked - a.asked); });
  }

  /* ── 이번 주 글쓰기 플랜 카드 (첫 화면: 빈틈 → 공략 질문 → 제목 패턴 → 목표 저장) ── */
  function renderPlanCard(cat, data, cit, prev, qs, qTotal, st, goal) {
    var active = st.active || [];
    var missing = st.perModel.filter(function (x) {
      return x.n === 0 && active.some(function (mo) { return mo.model_id === x.model_id; });
    });
    var prevSt = prev ? channelStatus(prev) : null;
    var prevById = {};
    if (prevSt) prevSt.perModel.forEach(function (x) { prevById[x.model_id] = x.n; });
    var persistent = prevSt ? missing.filter(function (x) {
      return modelAnswers(prev, x.model_id) > 0 && (prevById[x.model_id] || 0) === 0;
    }).map(function (x) { return x.label; }) : [];
    var qbs = bestQuestionBreakdowns(data);
    var target = qbs[0] || null;
    var qFallback = pickQuestion(qs);
    var pages = collectCitedPages(cit);
    var pats = patternCounts(pages);
    var weekNow = data.week_start || cit.week_start || null;
    var desc = channelDescriptor();

    var out = '<section class="card plan-card" aria-label="이번 주 글쓰기 플랜">' +
      '<div class="plan-head"><span class="plan-kicker">이번 주 글쓰기 플랜</span><span class="plan-week">' + esc(weekNow ? fmtWeek(weekNow) + ' 측정 주' : '') + ' · ' + esc(desc.label) + '</span></div>';

    // ① 빈틈 AI
    out += '<p class="plan-line"><b>① 빈틈 AI</b> ';
    if (missing.length) {
      out += esc(missing.map(function (x) { return x.label; }).join(' · '));
      if (persistent.length) out += ' <span class="dc-gap gap2">2주 연속 빈틈 ' + persistent.length + '곳</span>';
      var freshGap = missing.length - persistent.length;
      if (prevSt && freshGap > 0) out += ' <span class="dc-gap gapnew">이번 주 새로 빠짐 ' + freshGap + '곳</span>';
    } else {
      out += active.length + '개 AI 모두 내 채널을 인용했습니다.';
    }
    out += '</p>';

    // ② 공략 질문 (질문별 AI 인용)
    out += '<p class="plan-line"><b>② 공략 질문</b> ';
    if (target) {
      out += '“' + esc(target.text) + '”';
      out += ' <span class="plan-sub">이 질문에서 내 채널 누락 ' + target.missing.length + '/' + target.asked + '곳' +
        (target.missing.length ? ' — ' + esc(target.missing.join('·')) : ' (모두 인용)') + '</span>';
    } else if (qFallback) {
      out += '“' + esc(qFallback.text) + '”';
    } else {
      out += '<span class="muted">등록된 질문이 없습니다.</span>';
    }
    out += '</p>';

    // ③ 제목 패턴
    out += '<p class="plan-line"><b>③ 제목 패턴</b> ';
    if (pats.length) {
      out += pats.slice(0, 3).map(function (p) {
        return esc(p.label) + ' ' + p.n + '개(' + Math.round((p.n / pages.length) * 100) + '%)';
      }).join(' · ') + ' <span class="plan-sub">제목 있는 인용 페이지 ' + pages.length + '개 중</span>';
    } else {
      out += '<span class="muted">제목 있는 인용 페이지가 없습니다.</span>';
    }
    out += '</p>';

    // ④ 다음 글 목표 (저장 → 다음 새 측정 주에 결과 확인)
    out += '<div class="plan-goal">';
    if (goal && goal.week && weekNow && goal.week < weekNow) {
      var ev = evalGoal(goal, data);
      if (ev) out += '<p class="dc-goal-line"><span class="dc-goal-tag">지난주 목표 결과</span>' + esc(goal.week) + ' 저장 · ' + goalEvalLine(ev) + '</p>';
      else out += '<p class="dc-goal-line"><span class="dc-goal-tag">지난주 목표</span>' + esc(goal.week) + ' 저장 · 채널이 바뀐 뒤라 결과를 비교하지 않았습니다.</p>';
      if (missing.length) out += '<button type="button" class="btn small" data-action="goal">이번 주 설계로 목표 다시 저장</button> ';
      out += '<button type="button" class="btn secondary small" data-action="goal-clear">목표 해제</button>';
    } else if (goal && goal.week === weekNow) {
      out += '<p class="dc-goal-line"><span class="dc-goal-tag">목표 저장됨</span>' + esc(goal.week) + ' 목표 — ' +
        esc((goal.targets || []).map(function (t) { return t.label; }).join(' · ')) +
        (goal.question ? ' · 질문 “' + esc(goal.question) + '”' : '') + (goal.pattern ? ' · ' + esc(goal.pattern) + '형' : '') +
        '. 다음 새 측정 주에 이 AI들이 내 채널을 인용했는지 결과를 알려 드립니다.</p>' +
        '<button type="button" class="btn secondary small" data-action="goal-clear">목표 해제</button>';
    } else if (missing.length) {
      out += '<button type="button" class="btn small" data-action="goal">이 설계를 다음 글 목표로 저장</button>' +
        '<span class="plan-note">다음 새 측정 주에 타깃 AI가 내 채널을 인용했는지 결과를 알려 드립니다.</span>';
    }
    out += '</div>';
    out += '<div class="plan-copy"><button type="button" class="btn secondary small" data-action="copy">글쓰기 브리프 복사</button>' +
      '<span class="plan-copy-msg" id="planCopyMsg" aria-live="polite"></span></div>';
    out += '<p class="fine">측정 주 ' + esc(weekNow || '—') + ' · 출처: GenRank.com · 질문별 인용은 /questions/{slug}/results 응답의 모델별 citations 기준(최대 3개 질문) · 인용 보장 아님</p></section>';
    return out;
  }

  /* ── 내 채널 히어로 카드 ── */
  function renderChannelHero(data, cit, prev, prevWeek, qs, qTotal, st) {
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

    var matched = st.matched;
    var head = '<section class="hero card" aria-label="내 채널 진단">' +
      '<span class="kicker">내 채널</span><h3>' + esc(desc.label) + '</h3><div class="dom">' + esc(desc.dom) + '</div>';

    if (!matched.length) {
      return head +
        '<div class="hero-empty"><b>이번 주 상위 50개 인용 도메인 목록에 없음</b>' +
        '<p>' + esc(desc.dom) + ' 은(는) 이 카테고리의 이번 주 상위 50개 인용 도메인에 없습니다. 목록 밖 도메인이 인용되지 않았다는 뜻은 아니며, 인용을 보장하지 않습니다.</p></div>' +
        renderTrend(data) +
        renderHintLine(st, qs, qTotal, false) +
        '<p class="fine">기준: 이번 주 상위 50개 인용 도메인 · 출처: GenRank.com · 인용 보장 아님</p></section>';
    }

    var models = state.models;
    var perModel = st.perModel;
    var aiCount = st.aiCount;
    var respTotal = st.respTotal;
    var qMax = st.qMax;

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

    out += renderTrend(data);
    out += '<h4>이 채널에서 실제로 인용된 글' + (topPages.length ? ' (최대 5개)' : '') + '</h4>';    if (topPages.length) {
      out += '<div class="pages">' + topPages.map(function (p) {
        var isNew = prevExists && !prevUrls.has(p.url);
        return '<a class="page" href="' + esc(safeUrl(p.url)) + '" target="_blank" rel="noopener noreferrer">' +
          '<div class="ptitle">' + esc(cleanText(p.title)) + (isNew ? '<span class="badge-new">신규</span>' : '') + '</div>' +
          '<div class="pmeta">' + esc(p.domain) + ' · ' + esc(TYPE_LABELS[p.type] || p.type || "기타") + ' · 인용 답변 ' + p.responses + '개</div></a>';
      }).join("") + '</div>';
    } else {
      out += '<div class="hero-empty"><p>이 채널 도메인은 인용됐지만, 상위 페이지 제목·URL이 이번 주 응답에 포함되지 않았습니다.</p></div>';
    }

    out += renderHintLine(st, qs, qTotal, true);

    out += '<p class="fine">이번 주 상위 50개 인용 도메인 목록에서 찾은 결과입니다. 인용 보장 아님.' +
      (matched.length > 1 ? ' 여러 도메인의 합계라 같은 답변이 중복 집계될 수 있습니다.' : '') +
      (prevWeek ? ' “신규”는 지난주(' + esc(prevWeek) + ') 상위 목록에 없던 페이지입니다.' : '') + '</p>';
    out += '</section>';
    return out;
  }

  function pickQuestion(qs) {
    var list = (qs && qs.questions) || [];
    var active = list.filter(function (q) { return q && q.text && q.status !== "retired"; });
    return active[0] || list.filter(function (q) { return q && q.text; })[0] || null;
  }

  /* 다음 글 힌트 1줄 (히어로 카드 안) */
  function renderHintLine(st, qs, qTotal, matchedAny) {
    var q = pickQuestion(qs);
    var activeModels = st.active || [];
    var missing = st.perModel.filter(function (x) {
      return x.n === 0 && activeModels.some(function (mo) { return mo.model_id === x.model_id; });
    });
    var text;
    if (!matchedAny) {
      text = (activeModels.length ? '이번 주 ' + activeModels.length + '개 AI 중 어느 상위 50개 인용 도메인에도 내 채널이 없습니다. ' : '') +
        (q ? '“' + esc(q.text) + '”에 답하는 글부터 겨냥해 보세요.' : '') + ' → 위 ‘이번 주 글쓰기 플랜’ 참고.';
    } else if (missing.length) {
      text = esc(missing.map(function (x) { return x.label; }).join("·")) + ' ' + missing.length + '곳은 이번 주 내 채널을 인용하지 않았어요.' +
        (q ? ' “' + esc(q.text) + '”을 겨냥한 다음 글이 빈틈입니다.' : '') + ' → 위 ‘이번 주 글쓰기 플랜’ 참고.';
    } else {
      text = (activeModels.length ? activeModels.length + '개 AI 모두 이번 주 내 채널을 인용했습니다. ' : '') +
        (q ? '“' + esc(q.text) + '” 주제로 다음 글을 이어가 보세요.' : '인용 상위 제목 패턴을 참고해 다음 글을 이어가 보세요.');
    }
    return '<div class="hero-hint"><span class="hint-tag">다음 글 힌트</span><p>' + text + '</p></div>';
  }

  /* ── 인용 페이지 수집·제목 패턴 집계 (API 원시 title 문자열만 사용) ── */
  function collectCitedPages(cit, filterDomains) {
    var seen = new Map();
    (cit.domains || []).forEach(function (d) {
      if (filterDomains && !filterDomains.has(d.domain)) return;
      (d.urls || []).forEach(function (u) {
        if (!u || !u.url) return;
        var t = String(u.title || "").trim();
        if (!t) return;
        var cur = seen.get(u.url);
        if (!cur || (u.responses || 0) > cur.responses) {
          seen.set(u.url, { url: u.url, title: t, domain: d.domain, type: d.type, responses: u.responses || 0 });
        }
      });
    });
    return Array.from(seen.values());
  }

  function patternCounts(pages) {
    return TITLE_PATTERNS.map(function (p) {
      var n = 0, r = 0;
      pages.forEach(function (pg) { if (p.re.test(pg.title)) { n++; r += pg.responses; } });
      return { id: p.id, label: p.label, n: n, r: r };
    }).filter(function (x) { return x.n > 0; }).sort(function (a, b) { return b.n - a.n || b.r - a.r; });
  }

  function isBareDomainTitle(t, domain) {
    var s = String(t || "").trim();
    return !s || s === domain || /^[a-z0-9.-]+\.[a-z]{2,}$/i.test(s);
  }

  function modelGap(cit, modelId) {
    var doms = [];
    (cit.domains || []).forEach(function (d) {
      var b = (d.by_model || []).filter(function (x) { return x.model_id === modelId; })[0];
      if (b && b.responses > 0) doms.push({ domain: d.domain, responses: b.responses });
    });
    doms.sort(function (a, b) { return b.responses - a.responses; });
    var types = [];
    (cit.types || []).forEach(function (t) {
      var b = (t.by_model || []).filter(function (x) { return x.model_id === modelId; })[0];
      if (b && b.responses > 0) types.push({ type: t.type, responses: b.responses, answers: b.answers || 0 });
    });
    types.sort(function (a, b) { return b.responses - a.responses; });
    var domSet = new Set(doms.map(function (x) { return x.domain; }));
    var pages = collectCitedPages(cit, domSet);
    var topPage = pages.filter(function (e) { return e.title.length >= 8 && !isBareDomainTitle(e.title, e.domain); })
      .sort(function (a, b) { return b.responses - a.responses; })[0] || pages[0] || null;
    // ‘그 외’ 유형은 분류되지 않은 작은 사이트 묶음이라, 다른 유형이 있으면 그쪽을 대표 유형으로 보여 준다
    var nonOther = types.filter(function (t) { return t.type !== "other"; });
    return { topDomains: doms.slice(0, 2), domainCount: doms.length, topType: nonOther[0] || types[0] || null, topPage: topPage, pages: pages, patterns: patternCounts(pages) };
  }

  /* ── 다음 글 설계 카드 (빈틈 Gap 설계) ── */
  function renderDesignCard(cat, data, cit, prev, qs, qTotal, st, goal) {
    var active = st.active || [];
    var missing = st.perModel.filter(function (x) {
      return x.n === 0 && active.some(function (mo) { return mo.model_id === x.model_id; });
    });
    var prevSt = prev ? channelStatus(prev) : null;
    var prevById = {};
    if (prevSt) prevSt.perModel.forEach(function (x) { prevById[x.model_id] = x.n; });
    var entered = [];
    if (prevSt) {
      st.perModel.forEach(function (x) {
        var pn = prevById[x.model_id] || 0;
        if (x.n > 0 && pn === 0 && modelAnswers(cit, x.model_id) > 0 && modelAnswers(prev, x.model_id) > 0) entered.push(x.label);
      });
    }
    var allPages = collectCitedPages(cit);
    var pats = patternCounts(allPages);
    var qbs = bestQuestionBreakdowns(data);
    var q = qbs.length ? { text: qbs[0].text } : pickQuestion(qs);
    var qlist = ((qs && qs.questions) || []).filter(function (x) { return x && x.text && x.status !== "retired"; });

    var out = '<section class="card design-card" aria-label="다음 글 설계">' +
      '<h3>다음 글 설계 <span class="dc-sub">이번 주 인용에서 찾은 빈틈(Gap)</span></h3>';

    // ① 내 채널이 비어 있는 AI
    out += '<div class="dc-row"><div class="dc-label">① 내 채널이 비어 있는 AI</div>';
    if (!missing.length) {
      out += '<p class="dc-empty">이번 주 측정된 ' + active.length + '개 AI 모두 내 채널을 인용했습니다. 아래 인용 제목 패턴을 참고해 인용을 이어가 보세요.</p>';
    } else {
      out += '<div class="dc-ais">' + missing.map(function (x) {
        var g = modelGap(cit, x.model_id);
        var typeStr = g.topType
          ? esc(TYPE_LABELS[g.topType.type] || g.topType.type) + ' <b>' + g.topType.responses + '/' + g.topType.answers + '</b>'
          : '—';
        var domStr = g.topDomains.length
          ? g.topDomains.map(function (d) { return esc(d.domain) + ' <b>' + d.responses + '</b>'; }).join(' · ')
          : '—';
        var pats2 = g.patterns.slice(0, 3).map(function (p) { return esc(p.label) + ' <b>' + p.n + '</b>'; }).join(' · ');
        var gapTag = '';
        if (prevSt && modelAnswers(prev, x.model_id) > 0) {
          var prevN = prevById[x.model_id] || 0;
          gapTag = prevN === 0
            ? ' <span class="dc-gap gap2">2주 연속 빈틈</span>'
            : ' <span class="dc-gap gapnew">이번 주 새로 빠짐 (지난주 ' + prevN + ')</span>';
        }
        return '<div class="dc-ai">' +
          '<div class="dc-ai-head"><span class="dc-ai-name">' + esc(x.label) + '</span>' + gapTag +
          '<span class="dc-ai-meta">주로 읽은 유형("그 외" 제외) ' + typeStr + ' · 인용 상위 ' + domStr + '</span></div>' +
          (g.topPage ? '<div class="dc-ai-pats">대표 인용 제목 “' + esc(cleanText(g.topPage.title)) + '” <span class="muted">(' + esc(g.topPage.domain) + ' · 인용 답변 ' + g.topPage.responses + '개)</span></div>' : '') +
          (pats2 ? '<div class="dc-ai-pats">이 AI가 인용한 도메인 페이지 ' + g.pages.length + '개 제목 패턴: ' + pats2 + '</div>' : '') +
          '</div>';
      }).join("") + '</div>';
      if (entered.length) out += '<p class="fine">지난주에는 없었는데 이번 주 새로 인용한 AI: <b>' + esc(entered.join('·')) + '</b></p>';
    }
    out += '</div>';

    // ② 공략 질문 (질문별 AI 인용 표시)
    out += '<div class="dc-row"><div class="dc-label">② 공략 질문' +
      (qTotal ? ' <span class="dc-count">질문 ' + qTotal + '개 중 내 채널 인용 ' + (st.matched.length ? st.qMax + '개' : '0개') + '</span>' : '') + '</div>';
    if (qbs.length) {
      out += '<div class="dc-qlist">' + qbs.slice(0, 3).map(function (qb, i) {
        var label = INTENT_LABELS[qb.intent] || null;
        return '<div class="dc-qitem' + (i === 0 ? ' best' : '') + '">' +
          '<div class="dc-qtitle">' + (i === 0 ? '<span class="dc-qbadge">공략 질문</span>' : '') + '“' + esc(qb.text) + '”' + (label ? ' <em>' + esc(label) + '</em>' : '') +
          ' <a class="extlink" href="https://www.genrank.com/ko-kr/q/' + encodeURIComponent(qb.slug) + '" target="_blank" rel="noopener noreferrer" aria-label="GenRank.com에서 이 질문의 출처 보기">↗</a></div>' +
          '<div class="dc-qmodels">' + qb.rows.map(function (r) {
            var cls = r.cited === null ? 'na' : (r.cited ? 'hit' : 'miss');
            return '<span class="qm ' + cls + '">' + esc(r.label) + (r.cited === null ? '' : (r.cited ? ' ✓' : ' ✗')) + '</span>';
          }).join('') + '</div>' +
          '<div class="dc-qmeta">' + (qb.asked
            ? ('이 질문에서 내 채널 누락 ' + qb.missing.length + '/' + qb.asked + '곳' + (qb.missing.length ? ' — ' + esc(qb.missing.join('·')) : ' (모두 인용)'))
            : '이번 주 응답 없음') + '</div></div>';
      }).join("") + '</div>';
      out += '<p class="fine">질문별 내 채널 인용은 GenRank API /questions/{slug}/results의 모델별 citations에 내 채널 도메인이 있는지로 판정했습니다(이번 주 응답 기준 · 최대 3개 질문). ✓ 인용 · ✗ 누락 · · 이번 주 응답 없음.</p>';
    } else if (qlist.length) {
      out += '<div class="taglist">' + qlist.slice(0, 3).map(function (x, i) {
        var label = INTENT_LABELS[x.intent] || null;
        return '<span class="dc-qtag' + (i === 0 ? ' main' : '') + '">' + esc(x.text) + (label ? ' <em>' + esc(label) + '</em>' : '') + '</span>';
      }).join("") + '</div>';
      if (qlist.length > 3) out += '<p class="fine">외 ' + (qlist.length - 3) + '개 질문은 아래 “이 카테고리에서 AI가 받은 질문”에 있습니다.</p>';
    } else {
      out += '<p class="dc-empty">이 카테고리에는 아직 등록된 질문이 없습니다.</p>';
    }
    out += '</div>';

    // ③ 인용 제목 패턴
    out += '<div class="dc-row"><div class="dc-label">③ 이번 주 인용 페이지 제목 패턴 <span class="dc-count">제목 있는 인용 페이지 ' + allPages.length + '개 기준</span></div>';
    if (pats.length) {
      out += '<div class="taglist">' + pats.slice(0, 5).map(function (p) {
        var pct = Math.round((p.n / allPages.length) * 100);
        return '<span class="tag">' + esc(p.label) + ' <b>' + p.n + '</b> (' + pct + '%)</span>';
      }).join("") + '</div>';
      var examples = allPages.filter(function (e) { return e.title.length >= 10 && !isBareDomainTitle(e.title, e.domain); })
        .sort(function (a, b) { return b.responses - a.responses; }).slice(0, 2);
      if (examples.length) {
        out += '<div class="dc-examples">' + examples.map(function (e) {
          return '<span class="dc-ex">“' + esc(cleanText(e.title)) + '” <em>' + esc(e.domain) + ' · 인용 답변 ' + e.responses + '개</em></span>';
        }).join("") + '</div>';
      }
    } else {
      out += '<p class="dc-empty">제목이 포함된 인용 페이지가 없어 패턴을 집계하지 못했습니다.</p>';
    }
    out += '</div>';

    // ④ 다음 글 제안
    var topPat = pats[0] || null;
    var plan;
    if (missing.length && q) {
      plan = '“' + esc(q.text) + '”에 답하는 ' + (topPat ? '<b>' + esc(topPat.label) + '</b>형 ' : '') + '제목의 글을 ' +
        esc(channelDescriptor().label) + '에 쓰면, 이번 주 내 채널이 비어 있는 <b>' +
        esc(missing.map(function (x) { return x.label; }).join('·')) + ' ' + missing.length + '곳</b>을 겨냥할 수 있습니다.';
    } else if (q) {
      plan = '이번 주 ' + active.length + '개 AI 모두 내 채널을 인용했습니다. ' + (topPat ? '<b>' + esc(topPat.label) + '</b>형 ' : '') +
        '제목으로 “' + esc(q.text) + '”에 답하는 글을 이어가 보세요.';
    } else {
      plan = '이번 주 인용 상위 제목 패턴을 참고해 다음 글을 이어가 보세요.';
    }
    out += '<div class="dc-plan"><span class="dc-plan-tag">다음 글 제안</span><p>' + plan + '</p></div>';
    out += '<p class="fine">제목 패턴은 상위 50개 인용 도메인에 표시된 인용 페이지 제목을 키워드로 단순 집계한 수입니다(한 제목이 여러 패턴에 해당할 수 있음). ‘주로 읽은 유형’은 이번 주 그 AI 답변 중 해당 유형 출처를 인용한 답변 수(분모 = 그 AI의 답변 수). 제안은 인용을 보장하지 않습니다. · 출처: GenRank.com</p></section>';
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

  /* ── 제목 패턴별 참고 인용 사례 (순위 목록 대신 패턴별 대표 글) ── */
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
    var pages = Array.from(seen.values()).filter(function (p) { return !isBareDomainTitle(p.title, p.domain); });
    var byResp = function (a, b) { return b.responses - a.responses || (b.domain.length - a.domain.length) || 0; };

    var prevUrls = new Set();
    if (prev) (prev.domains || []).forEach(function (d) { (d.urls || []).forEach(function (u) { prevUrls.add(u.url); }); });

    var out = '<section class="card" aria-label="제목 패턴별 참고 인용 사례"><h3>제목 패턴별 참고 인용 사례</h3>' +
      '<p class="fine" style="margin:0 0 8px">이번 주 인용 페이지를 ‘다음 글 설계’와 같은 제목 키워드 패턴으로 묶어, 각 패턴에서 인용 답변 수가 가장 많은 글을 하나씩 골랐습니다. 다음 글 제목을 정할 때 참고하세요.</p>';
    if (!pages.length) {
      out += '<p class="diff-empty">이번 주 인용 페이지(제목·URL) 목록이 비어 있습니다.</p></section>';
      return out;
    }
    var groups = [];
    var used = new Set();
    var patList = patternCounts(pages);
    patList.forEach(function (pt) {
      var def = TITLE_PATTERNS.filter(function (x) { return x.id === pt.id; })[0];
      var ex = pages.filter(function (p) { return !used.has(p.url) && def.re.test(p.title); }).sort(byResp)[0];
      if (ex) { used.add(ex.url); groups.push({ label: pt.label, n: pt.n, p: ex }); }
    });
    if (groups.length < 3) {
      pages.slice().sort(byResp).forEach(function (p) {
        if (groups.length < 3 && !used.has(p.url)) { used.add(p.url); groups.push({ label: "그 밖의 인용 사례", n: null, p: p }); }
      });
    }
    out += '<ol class="page-list pattern-list">' + groups.slice(0, 5).map(function (g) {
      var p = g.p;
      var isNew = !!prev && !prevUrls.has(p.url);
      return '<li><span class="rank ptag-rank">' + esc(g.label) + (g.n !== null ? ' <b>' + g.n + '</b>' : '') + '</span><div style="min-width:0">' +
        '<a class="pt" href="' + esc(safeUrl(p.url)) + '" target="_blank" rel="noopener noreferrer"><span class="ttl">' + esc(cleanText(p.title)) + (isNew ? ' <span class="badge-new">신규</span>' : '') + '</span></a>' +
        '<div class="pmeta">' + esc(p.domain) + ' · ' + esc(TYPE_LABELS[p.type] || p.type || "기타") + ' · <b>인용 답변 ' + p.responses + '개</b></div></div></li>';
    }).join("") + '</ol>' +
      '<p class="fine">제목 패턴별 개수는 제목 있는 인용 페이지 ' + pages.length + '개의 제목 키워드 집계(한 제목이 여러 패턴에 해당 가능)이고, 각 패턴의 사례는 그 패턴에 해당하는 페이지 중 인용 답변 수 최상위 글입니다. ' + (prev ? '“신규”는 지난주(' + esc(prev.week_start || "") + ') 상위 목록에 없던 페이지' : '지난주 비교 데이터 없음') + ' · 출처: GenRank.com</p></section>';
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
          '<span class="npt">' + esc(cleanText(p.title)) + '</span>' +
          '<span class="npd">' + esc(p.domain) + ' · 인용 답변 ' + p.responses + '개</span></a>';
      }).join("") + (newPages.length > 3 ? '<span class="tag">+' + (newPages.length - 3) + '개 더</span>' : '') + '</div>';
    } else {
      out += '<p class="diff-empty">새로 등장한 페이지가 없습니다.</p>';
    }
    out += '</div>';

    out += '<p class="fine">지난주(' + esc(prevWeek || prev.week_start || "") + ') 상위 50개 도메인 목록과 비교했습니다. 목록 밖 페이지는 “신규”로 보일 수 있습니다. · 출처: GenRank.com</p></section>';
    return out;
  }

  /* ── 화면 수치의 API 원시값 (검증용 접기) ── */
  function renderVerify(data, cit, prev, st) {
    var ans = cit.answers || [];
    var rows = [];
    rows.push(['답변 중 출처 인용', 'citations.answers[].cited_answers 합계 ' + sum(ans.map(function (a) { return a.cited_answers; })) + ' / answers 합계 ' + sum(ans.map(function (a) { return a.answers; }))]);
    rows.push(['AI별 답변·출처 인용', ans.map(function (a) {
      var mo = (state.models || []).filter(function (m) { return m.model_id === a.model_id; })[0];
      return (mo ? mo.label : a.model_id) + ' ' + (a.cited_answers || 0) + '/' + (a.answers || 0);
    }).join(' · ')]);
    if (st && st.matched.length) {
      rows.push(['내 채널 도메인 원시값', st.matched.map(function (d) {
        var bm = (d.by_model || []).filter(function (b) { return (b.responses || 0) > 0; }).map(function (b) {
          var mo = (state.models || []).filter(function (m) { return m.model_id === b.model_id; })[0];
          return (mo ? mo.label : b.model_id) + ' ' + b.responses;
        }).join(' · ');
        return d.domain + ': responses ' + d.responses + ', questions ' + d.questions + ', by_model(' + bm + ')';
      }).join(' / ')]);
    } else {
      rows.push(['내 채널', '이번 주 상위 50개 인용 도메인에 없음']);
    }
    if (prev) {
      var d = diffCounts(cit, prev);
      rows.push(['지난주 비교', '직전 주 ' + (data.prev_week_start || '') + ' 도메인 ' + (prev.domains || []).length + '곳 vs 이번 주 ' + (cit.domains || []).length + '곳 → 신규 진입 ' + (d ? d.newN : 0) + '곳 · 이탈 ' + (d ? d.goneN : 0) + '곳']);
    }
    var pages = collectCitedPages(cit);
    var pats = patternCounts(pages);
    rows.push(['제목 패턴', '제목 있는 인용 페이지 ' + pages.length + '개 — ' + pats.slice(0, 5).map(function (p) { return p.label + ' ' + p.n; }).join(' · ')]);
    var tw = trendWeeks(data);
    if (tw.length > 1) {
      rows.push(['최근 ' + tw.length + '주 추이', tw.map(function (c) { var s = channelStatus(c); return c.week_start + ' AI ' + s.aiCount + '곳 · 답변 ' + s.respTotal + '개'; }).join(' → ')]);
    }
    rows.push(['독립 대조용 공개 페이지', '카테고리 https://www.genrank.com/ko-kr/c/' + data.key + ' · 질문 ' + (((data.questions && data.questions.questions) || []).slice(0, 3).map(function (q) { return q && q.slug ? 'https://www.genrank.com/ko-kr/q/' + q.slug : ''; }).filter(Boolean).join(' · ') || '—')]);
    var html = '<details class="verify"><summary>화면 수치의 API 원시값 보기 (검증용)</summary><ul>';
    rows.forEach(function (r) { html += '<li><b>' + esc(r[0]) + '</b> — ' + esc(r[1]) + '</li>'; });
    html += '</ul><p class="fine">모든 값은 이 카테고리의 GenRank API v2 응답(JSON)에서 그대로 읽어 표시했습니다. · 출처: GenRank.com</p></details>';
    return html;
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
      var qlink = q.slug ? ' <a class="qlink" href="https://www.genrank.com/ko-kr/q/' + encodeURIComponent(q.slug) + '" target="_blank" rel="noopener noreferrer" aria-label="GenRank.com에서 이 질문의 출처 보기">↗</a>' : "";
      return '<li><span class="qmark" aria-hidden="true">Q</span><span>' + esc(q.text || q.slug || "") + intent + retired + qlink + '</span></li>';
    }).join("") + '</ul>';
    if (list.length > 8) {
      out += '<button type="button" class="btn secondary more-btn" data-action="more-q">' + (state.qExpanded ? "접기" : (list.length - 8) + "개 더 보기") + '</button>';
    }
    out += '<p class="fine">질문 의도 라벨은 API에 값이 있는 질문에만 표시했습니다. 질문 단위 수치는 방향성 참고용입니다. · 출처: GenRank.com</p></section>';
    return out;
  }

  /* ───────── 화면 전환: 진단 ↔ ★ 내 채널 리포트 ───────── */
  function applyView() {
    var isReport = state.view === "report";
    $("diagPane").classList.toggle("hidden", isReport);
    $("reportView").classList.toggle("hidden", !isReport);
    var tabs = document.querySelectorAll("#viewTabs [data-view]");
    for (var i = 0; i < tabs.length; i++) {
      tabs[i].classList.toggle("active", tabs[i].getAttribute("data-view") === state.view);
    }
  }

  function updateReportCount() {
    var el = $("reportCount");
    if (!el) return;
    var fresh = staleSavedCount();
    el.textContent = String(state.saved.length);
    el.classList.toggle("new", fresh > 0);
  }

  function setView(v) {
    if (v === state.view) { if (v === "report") renderReport(); return; }
    state.view = v;
    applyView();
    if (v === "report") openReport();
    window.scrollTo(0, 0);
  }

  function openReport() {
    loadReportData();
  }

  function loadReportData() {
    var saved = state.saved.slice();
    var token = ++state.reportToken;
    var before = {};
    saved.forEach(function (s) {
      before[s.key] = { week: s.week || null, channel: s.channel || null, domain: s.domain || null, matched: !!s.matched, aiCount: typeof s.aiCount === "number" ? s.aiCount : null, respTotal: typeof s.respTotal === "number" ? s.respTotal : 0 };
    });
    state.report = { loading: saved.length > 0, items: [], before: before };
    if (!saved.length) { renderReport(); return; }
    renderReport();

    // 1) 대표 카테고리는 로컬 스냅샷으로 먼저 채운다
    Promise.all(saved.map(function (s) {
      return getLocalSnapshot(s.key).then(function (b) { return { key: s.key, name: s.name, bundle: b, final: false }; });
    })).then(function (items) {
      if (token !== state.reportToken) return;
      if (items.some(function (it) { return it.bundle; })) {
        state.report.items = items;
        renderReport();
      }
    });

    // 2) 모든 저장 카테고리를 API로 최신화
    Promise.all(saved.map(function (s) {
      return fetchApiCategory(s.key).then(function (r) {
        var b = (r.res && r.res.ok && r.body && r.body.ok) ? r.body : null;
        return { key: s.key, name: s.name, bundle: b, final: true };
      });
    })).then(function (finalItems) {
      if (token !== state.reportToken) return;
      var merged = finalItems.map(function (it, i) {
        if (it.bundle) return it;
        var prevIt = state.report.items[i];
        return (prevIt && prevIt.bundle) ? prevIt : it;
      });
      state.report.items = merged;
      state.report.loading = false;
      renderReport();
      commitReportBaselines();
      renderReport();
    });
  }

  function commitReportBaselines() {
    var items = state.report.items || [];
    var changed = false;
    items.forEach(function (it) {
      if (!it.bundle) return;
      var w = it.bundle.week_start || (it.bundle.citations || {}).week_start;
      var s = savedEntry(it.key);
      if (!s || !w) return;
      var st = channelStatus(it.bundle.citations || {});
      var base = baselineOf(st);
      if (s.week !== w || s.aiCount !== base.aiCount || s.respTotal !== base.respTotal || s.channel !== base.channel || s.domain !== base.domain) {
        s.week = w; s.channel = base.channel; s.domain = base.domain; s.matched = base.matched; s.aiCount = base.aiCount; s.respTotal = base.respTotal;
        changed = true;
      }
    });
    if (changed) {
      persistSaved();
      renderSaved();
      renderLoopline();
      updateReportCount();
    }
  }

  function buildReportRow(it, before) {
    var data = it.bundle;
    var cit = data.citations || {};
    var week = data.week_start || cit.week_start || null;
    var st = channelStatus(cit);
    var prev = data.prev_citations;
    var d = diffCounts(cit, prev);
    var newAis = [], dropAis = [];
    if (prev) {
      var prevSt = channelStatus(prev);
      st.perModel.forEach(function (x, i) {
        var pn = prevSt.perModel[i] ? prevSt.perModel[i].n : 0;
        var activeNow = modelAnswers(cit, x.model_id) > 0;
        if (activeNow && x.n > 0 && pn === 0) newAis.push(x.label);
        if (activeNow && x.n === 0 && pn > 0) dropAis.push(x.label);
      });
    }
    var curCh = state.channel;
    var curDom = state.channel === "custom" ? state.customDomain : channelMeta(state.channel).desc;
    var sameChannel = !!before && before.channel === curCh && (curCh !== "custom" || before.domain === curDom);
    return {
      key: it.key, name: it.name || (state.catByKey.get(it.key) || {}).name || it.key,
      week: week, hasData: !!week && (cit.domains || []).length > 0,
      aiCount: st.aiCount, activeCount: st.active.length, respTotal: st.respTotal, matched: st.matched.length > 0,
      newDomains: d ? d.newN : null, goneDomains: d ? d.goneN : null,
      hasPrev: !!prev, newAis: newAis, dropAis: dropAis,
      before: (sameChannel && before && typeof before.aiCount === "number" && before.week) ? before : null,
      activeModels: st.active.length
    };
  }

  function reportRowHtml(it) {
    if (!it.bundle) {
      var nm = it.name || (state.catByKey.get(it.key) || {}).name || it.key;
      return '<div class="report-card error"><b>' + esc(nm) + '</b><p class="fine">데이터를 불러오지 못했습니다. 잠시 후 리포트를 다시 열어 주세요.</p></div>';
    }
    var before = state.report.before ? state.report.before[it.key] : null;
    var row = buildReportRow(it, before);
    var isNewWeek = !!(row.before && row.before.week && row.week && row.before.week < row.week);
    var out = '<button type="button" class="report-card" data-cat="' + esc(it.key) + '">' +
      '<div class="rc-top"><b>' + esc(row.name) + '</b>' + (isNewWeek ? '<span class="badge-new">새 측정 주</span>' : '') + '</div>';

    if (!row.hasData) {
      out += '<p class="rc-line muted">이번 주(' + esc(row.week || "—") + ') 인용 데이터가 없습니다.</p>';
    } else if (!row.matched) {
      out += '<p class="rc-line">내 채널 <b>인용 없음</b> — 이번 주 상위 50개 인용 도메인에 없습니다.</p>';
    } else {
      out += '<p class="rc-line">이번 주 <b>인용 AI ' + row.aiCount + '/' + row.activeCount + '</b> · <b>인용 답변 ' + row.respTotal + '개</b></p>';
    }

    if (row.before && row.before.week && row.week) {
      var dAi = row.aiCount - row.before.aiCount, dRes = row.respTotal - row.before.respTotal;
      out += '<p class="rc-line rc-delta">지난 확인(' + esc(row.before.week) + ') 대비: AI ' + row.before.aiCount + '→' + row.aiCount + ' · 답변 ' + row.before.respTotal + '→' + row.respTotal;
      if (dAi || dRes) {
        out += ' <span class="' + ((dAi + dRes) >= 0 ? "rv-up" : "rv-down") + '">' +
          (dAi ? ((dAi > 0 ? "▲ AI +" : "▼ AI ") + Math.abs(dAi) + "곳") : "") +
          (dAi && dRes ? " · " : "") +
          (dRes ? ((dRes > 0 ? "▲ +" : "▼ ") + dRes + "개") : "") + '</span>';
      } else {
        out += ' <span class="rv-same">변동 없음</span>';
      }
      out += '</p>';
    }

    if (row.hasPrev) {
      var bits = [];
      if (row.newAis.length) bits.push('새로 인용된 AI <b>' + esc(row.newAis.join('·')) + '</b>');
      if (row.dropAis.length) bits.push('빠진 AI <b>' + esc(row.dropAis.join('·')) + '</b>');
      if (!bits.length) bits.push('AI 변동 없음');
      out += '<p class="rc-line">지난주 대비: ' + bits.join(' · ') +
        (row.newDomains !== null ? ' · 도메인 진입 <b>' + row.newDomains + '</b> / 이탈 <b>' + row.goneDomains + '</b>' : '') + '</p>';
    }
    var goal = goalFor(it.key);
    if (goal && goal.week && row.week && goal.week < row.week) {
      var ev = evalGoal(goal, it.bundle);
      if (ev) out += '<p class="rc-line rc-goal">다음 글 목표(' + esc(goal.week) + ') ' + esc((goal.targets || []).map(function (t) { return t.label; }).join('·')) + ' → ' + ev.hit + '/' + ev.total + '곳 인용' + (ev.hit ? ' ✓' : '') + '</p>';
    } else if (goal && goal.week === row.week) {
      out += '<p class="rc-line rc-goal">다음 글 목표(' + esc(goal.week) + ') ' + esc((goal.targets || []).map(function (t) { return t.label; }).join('·')) + ' 저장됨 — 다음 새 측정 주에 결과를 알려 드립니다</p>';
    }
    out += '<p class="rc-more">진단 열기 →</p></button>';
    return out;
  }

  function renderReport() {
    var box = $("reportView");
    var saved = state.saved;
    var ch = channelDescriptor();
    var lw = latestWeek();
    var html = '<div class="report-head">' +
      '<h2>내 채널 리포트</h2>' +
      '<div class="meta-line"><strong>출처: GenRank.com</strong> · 측정 주 <strong>' + esc(lw ? fmtWeek(lw) : "—") + '</strong> · 내 채널 <strong>' + esc(ch.label) + '</strong> (' + esc(ch.dom) + ')' +
      ' <button type="button" class="linkbtn" data-view-jump="diagnose">채널 바꾸기</button></div>' +
      '<p class="report-sub">★ 저장한 카테고리 ' + saved.length + '곳을 매주 월요일 새 측정 주마다 다시 확인하는 화면입니다. 지난 확인보다 내 채널 인용이 늘거나 빠진 곳을 한눈에 봅니다.</p>' +
      '</div>';

    if (!saved.length) {
      html += '<div class="card empty-card"><div class="big">★</div><h3>아직 저장한 카테고리가 없습니다</h3>' +
        '<p>진단 화면에서 카테고리의 ☆ 저장을 누르면 여기에 모입니다. 다음 주 월요일 새 측정 주가 나오면 내 채널 인용 변동을 이 화면에서 다시 확인하세요.</p>' +
        '<button type="button" class="btn" data-view-jump="diagnose">진단 화면으로 가기</button></div>';
      box.innerHTML = html;
      return;
    }

    var items = state.report.items || [];
    var rows = items.filter(function (it) { return it.bundle; }).map(function (it) {
      return buildReportRow(it, state.report.before ? state.report.before[it.key] : null);
    });
    var citedCats = rows.filter(function (r) { return r.matched; }).length;
    var changedCats = rows.filter(function (r) { return r.before && (r.before.aiCount !== r.aiCount || r.before.respTotal !== r.respTotal); }).length;
    var newAi = sum(rows.map(function (r) { return r.newAis.length; }));
    var dropAi = sum(rows.map(function (r) { return r.dropAis.length; }));

    if (state.report.loading && !rows.length) {
      html += '<div class="card"><div class="skeleton sk-line" style="width:50%;height:18px"></div><div class="skeleton sk-card"></div><div class="skeleton sk-card"></div></div>';
      box.innerHTML = html;
      return;
    }

    html += '<div class="stat-row">' +
      '<div class="stat"><b>' + citedCats + ' / ' + saved.length + '</b><span>내 채널 인용 카테고리</span></div>' +
      '<div class="stat"><b>' + changedCats + '곳</b><span>지난 확인 대비 변동</span></div>' +
      '<div class="stat"><b>+' + newAi + ' / ▼' + dropAi + '</b><span>지난주 대비 새 인용 · 빠진 AI</span></div>' +
      '</div>';

    html += '<section class="report-list" aria-label="저장한 카테고리 주간 변동">' + saved.map(function (s) {
      var it = null;
      for (var i = 0; i < items.length; i++) if (items[i].key === s.key) { it = items[i]; break; }
      return reportRowHtml(it || { key: s.key, name: s.name, bundle: null });
    }).join("") + '</section>';

    html += '<div class="notes">' +
      '<p><b>출처: GenRank.com</b> · 한국어 주간 지수 · ' + esc(lw ? fmtWeek(lw) + " 측정 주" : "측정 전") + '</p>' +
      '<p><b>지난 확인 대비</b> — 저장하거나 마지막으로 확인한 측정 주의 내 채널 인용 수와 이번 주 수치를 비교한 값입니다. 리포트를 열면 이번 주를 확인한 것으로 기록합니다.</p>' +
      '<p><b>지난주 대비</b> — GenRank API의 직전 주 citations와 비교한 새로 인용/빠진 AI와 도메인 진입·이탈 수입니다.</p>' +
      '<p><b>하위 카테고리 포함 · 상위 50개 인용 도메인 목록 기준 · 인용 보장 아님</b></p>' +
      '</div>';

    box.innerHTML = html;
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
      if (!t.closest) return;
      // 검색 결과 밖 클릭 시 닫기
      if (!t.closest(".picker")) {
        $("searchResults").classList.add("hidden");
      }
      var tab = t.closest("[data-view]");
      if (tab) {
        setView(tab.getAttribute("data-view"));
        return;
      }
      var jump = t.closest("[data-view-jump]");
      if (jump) {
        setView(jump.getAttribute("data-view-jump"));
        return;
      }
      var catBtn = t.closest("[data-cat]");
      if (catBtn) {
        selectCategory(catBtn.getAttribute("data-cat"));
        return;
      }
      var chBtn = t.closest("[data-channel]");
      if (chBtn) {
        state.channel = chBtn.getAttribute("data-channel");
        persistChannel();
        renderChannelChips();
        if (state.channel === "custom" && !state.customDomain) {
          var inp = $("customDomain");
          if (inp) inp.focus();
        }
        if (state.currentKey) rerenderCurrent();
        if (state.view === "report") { loadReportData(); }
        return;
      }
      var unsave = t.closest("[data-unsave]");
      if (unsave) {
        var k = unsave.getAttribute("data-unsave");
        state.saved = state.saved.filter(function (s) { return s.key !== k; });
        persistSaved();
        renderSaved();
        renderLoopline();
        updateReportCount();
        if (state.currentKey) rerenderCurrent();
        return;
      }
      var retry = t.closest("[data-retry]");
      if (retry) {
        loadCategory(retry.getAttribute("data-retry"));
        return;
      }
      var action = t.closest("[data-action]");
      if (action) {
        var act = action.getAttribute("data-action");
        if (act === "save") toggleSave();
        if (act === "goal") saveGoal();
        if (act === "goal-clear") clearGoal();
        if (act === "copy") copyBrief();
        if (act === "more-q") {
          state.qExpanded = !state.qExpanded;
          rerenderCurrent();
        }
        return;
      }
      if (t.closest("#openReportBtn")) {
        setView("report");
        return;
      }
    });
    $("customApply").addEventListener("click", applyCustomDomain);
    $("customDomain").addEventListener("keydown", function (ev) {
      if (ev.key === "Enter") { ev.preventDefault(); applyCustomDomain(); }
    });
    $("customDomain").addEventListener("input", function () {
      var err = $("customErr");
      if (err) err.classList.add("hidden");
      var btn = $("customApply");
      if (btn) btn.disabled = !String($("customDomain").value || "").trim();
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
      var entry = { key: cat.key, name: cat.name, week: (state.data && state.data.week_start) || null };
      if (state.data && state.data.citations) {
        var st = channelStatus(state.data.citations);
        var base = baselineOf(st);
        entry.channel = base.channel;
        entry.domain = base.domain;
        entry.matched = base.matched;
        entry.aiCount = base.aiCount;
        entry.respTotal = base.respTotal;
      }
      state.saved.unshift(entry);
    }
    persistSaved();
    renderSaved();
    renderLoopline();
    updateReportCount();
    var btn = $("saveBtn");
    if (btn) {
      var saved = idx < 0;
      btn.classList.toggle("saved", saved);
      btn.textContent = saved ? "★ 저장됨" : "☆ 저장";
    }
    if (state.view === "report") loadReportData();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
