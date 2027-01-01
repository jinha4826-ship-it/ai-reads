/* 「AI가 인용한 제목」 — 제목 생존 확인서 (/life/?t=제목&ch=올릴곳)
   lifespan.json(모델 계수·문법별 생존율·5주 장수 제목·주간 부고/장수)만으로 계산한다. 수치는 지어내지 않는다.
   데이터: GenRank.com 한국어 주간 지수 API v2 — 측정 주는 lifespan.json 의 week_start. */
(function () {
  "use strict";

  var BOOT = window.__AIREADS_BOOT__ || null;
  var BASE = "https://ai-reads.pages.dev";
  var GRQ = "https://www.genrank.com/ko-kr";
  var CH_ORDER = ["portal", "social", "community", "directory", "media", "shopping"];
  var CH_SHORT = { portal: "포털·블로그", social: "유튜브·인스타", community: "커뮤니티·카페", directory: "지도·앱스토어", media: "언론 매체", shopping: "쇼핑", public: "공공기관", other: "기업·기타" };

  /* app.js 와 같은 제목 문법 정규식 */
  var PATTERNS = [
    { id: "rec", label: "추천·TOP", rx: /추천|TOP|베스트|BEST|인기/i },
    { id: "year", label: "최신·연도", rx: /20\d{2}|최신|올해|최근/ },
    { id: "cmp", label: "비교·차이", rx: /비교|vs\.?|차이|순위|대결/i },
    { id: "rev", label: "후기·실사용", rx: /후기|리뷰|사용기|써\s?본|솔직|찐|내돈내산/ },
    { id: "guide", label: "가이드·정리", rx: /정리|가이드|방법|총정리|완벽|분석|노하우/ },
    { id: "price", label: "가격·무료", rx: /가격|비용|무료|할인|요금|멤버십/ },
    { id: "q", label: "질문형", rx: /\?|을까|일까|할까/ }
  ];
  var NUM = { id: "num", label: "숫자", rx: /\d/ };
  var GRAM = PATTERNS.concat([NUM]);
  var GRAM_BY = {};
  GRAM.forEach(function (g) { GRAM_BY[g.id] = g; });

  var state = { title: "", ch: "portal", life: (BOOT && BOOT.lifespan) || null, loaded: false };

  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]; }); }
  function fmtN(n) { return String(n == null ? "" : n).replace(/\B(?=(\d{3})+(?!\d))/g, ","); }
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function life() { return state.life; }
  function matchIds(title) { var ids = []; GRAM.forEach(function (g) { if (g.rx.test(title)) ids.push(g.id); }); return ids; }
  function gramSurv(id) { var l = life(); if (!l || !l.grammar) return null; for (var i = 0; i < l.grammar.length; i++) if (l.grammar[i].id === id) return l.grammar[i]; return null; }
  function chRow(id) { var l = life(); var bt = (l && l.byType) || []; for (var i = 0; i < bt.length; i++) if (bt[i].id === id) return bt[i]; return null; }
  function chLabel(id) { var r = chRow(id); return CH_SHORT[id] || (r && r.label) || String(id || ""); }

  /* app.js:390 predictPct 와 같은 식 — 로지스틱 주효과(문법 7 + 숫자 + 길이 구간 + 올릴 곳) */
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
    ch = ch || state.ch || "portal";
    if (ch !== "other") z += (m[ch] || 0);
    if (z > 30) return 99.9; if (z < -30) return 0;
    return Math.round(1000 / (1 + Math.exp(-z))) / 10;
  }
  function lifeDaysOf(p) { if (p == null || !isFinite(p) || p >= 100) return null; return Math.round(7 / (1 - p / 100) * 10) / 10; }
  function expiryISO(p) {
    var d = lifeDaysOf(p); if (d == null) return "";
    var k = new Date(Date.now() + 9 * 3600 * 1000);
    var base = Date.UTC(k.getUTCFullYear(), k.getUTCMonth(), k.getUTCDate());
    return new Date(base + Math.round(d) * 86400000).toISOString().slice(0, 10);
  }
  function lifeGrade(p) {
    if (p == null) return "";
    var base = (life() && life().pool && life().pool.survPct) || 28.2;
    if (p >= base * 1.25) return "장수형";
    if (p >= base) return "보통";
    return "단명형";
  }
  function afterWeeks(p, k) { var v = 1; for (var i = 0; i < k; i++) v *= (p / 100); return v * 100; }
  function halfDaysOf(p) { return (p && p < 100) ? Math.round(7 * Math.log(2) / Math.log(100 / p) * 10) / 10 : null; }
  function fmtSmall(x) { if (x > 0 && x < 0.01) return "<0.01"; return x >= 10 ? (Math.round(x * 10) / 10).toFixed(1) : x.toFixed(2); }
  function lifeURL(title, ch) { return BASE + "/life/?t=" + encodeURIComponent(String(title || "").trim()) + "&ch=" + encodeURIComponent(ch || state.ch || "portal"); }

  /* app.js lifeRewrites 와 같은 ‘한 단어만 바꾸면’ 교정안 (예상 1주 생존율 순) */
  function lifeRewrites(t) {
    var l = life(); if (!l) return [];
    var raw = String(t || "").replace(/[?？!！]+\s*$/g, "").replace(/\s+/g, " ").trim();
    if (!raw) return [];
    var out = [];
    function add(label, title, note) {
      var tt = String(title || "").replace(/\s+/g, " ").trim();
      if (!tt || tt === t.trim()) return;
      if (out.some(function (x) { return x.title === tt; })) return;
      var gp = predictPct(tt, state.ch);
      if (gp != null) out.push({ label: label, title: tt, pct: gp, note: note });
    }
    var base = raw;
    var hasQ = /[?？]|을까|일까|할까/.test(raw);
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

  function copyText(s, okMsg) {
    function fb() {
      var ta = document.createElement("textarea");
      ta.value = s; ta.setAttribute("readonly", ""); ta.style.position = "fixed"; ta.style.top = "-1000px";
      document.body.appendChild(ta); ta.select();
      try { document.execCommand("copy"); toast(okMsg); } catch (e) { toast("복사가 막혀 있습니다. 길게 눌러 복사해 주세요"); }
      document.body.removeChild(ta);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(s).then(function () { toast(okMsg); }, fb);
    } else fb();
  }
  var toastT = null;
  function toast(msg) {
    var t = $("toast"); if (!t) return;
    t.textContent = msg; t.classList.add("on");
    clearTimeout(toastT); toastT = setTimeout(function () { t.classList.remove("on"); }, 2200);
  }
  function setNote(msg, retry) {
    var n = $("netnote"); if (!n) return;
    if (!msg) { n.innerHTML = ""; n.className = "netnote"; return; }
    n.className = "netnote on" + (retry ? " warn" : "");
    n.innerHTML = '<span>' + esc(msg) + '</span>' + (retry ? ' <button type="button" data-act="retry">다시 시도</button>' : "");
  }

  function channelChips() {
    var l = life(); if (!l) return "";
    var rows = CH_ORDER.map(chRow).filter(function (x) { return !!x; });
    if (!rows.length) return "";
    var chips = rows.map(function (x) {
      var on = x.id === state.ch;
      return '<button type="button" class="ch-chip' + (on ? ' on' : '') + '" data-ch="' + esc(x.id) + '" aria-pressed="' + (on ? 'true' : 'false') + '">' + esc(CH_SHORT[x.id] || x.label) + ' <b>' + x.survPct + '%</b></button>';
    }).join("");
    return '<div class="ch-row" id="chRow" role="group" aria-label="올릴 곳 — 어디에 올리나"><span class="ch-lead">올릴 곳</span><div class="ch-chips">' + chips + '</div>'
      + '<p class="ch-note">바꾸면 이 제목의 1주 생존율·수명 시계·유통기한이 다시 계산됩니다</p></div>';
  }

  function clockHTML(p) {
    var l = life();
    var vals = [100]; for (var k = 1; k <= 5; k++) vals.push(afterWeeks(p, k));
    var bars = vals.map(function (v, k) {
      var w = Math.max(1.5, Math.min(100, v));
      return '<li' + (k === 5 ? ' class="on"' : '') + '><span class="ck-w">' + (k === 0 ? '지금' : k + '주 후') + '</span>'
        + '<span class="ck-bar"><i style="width:' + w.toFixed(1) + '%"></i></span>'
        + '<b class="ck-pct">' + (k === 0 ? '100%' : fmtSmall(v) + '%') + '</b></li>';
    }).join("");
    var p5 = vals[5];
    var pool = (l && l.pool) || {};
    return '<div class="clock" aria-label="5주 수명 시계">'
      + '<p class="clock-h"><b class="death-t">5주 수명 시계</b>1주 생존율 ' + p + '%가 매주 같다고 보면 — 주별 생존 확률</p>'
      + '<ol class="clock-bars">' + bars + '</ol>'
      + '<p class="clock-foot"><b>5주 뒤에도 AI가 이 제목을 인용하고 있을 확률 ' + fmtSmall(p5) + '%</b> — ' + (p5 >= 0.1 ? '같은 조건 제목 1,000개 중 약 ' + Math.round(p5 * 10) + '개' : '같은 조건 제목 10,000개 중 약 ' + (Math.round(p5 * 100 * 10) / 10) + '개') + '. '
      + '1주 생존율은 실측(측정 주 ' + ((l && l.weeks) || []).length + '개 · 직전 주 인용 제목 ' + fmtN(pool.prev) + '개 중 ' + fmtN(pool.kept) + '개 = ' + pool.survPct + '% 생존)이고, 2~5주 값은 매주 같은 확률이 유지된다고 본 기하분포 근사입니다.</p>'
      + '</div>';
  }

  function halfHTML(chR) {
    var l = life(); var hl = l && l.halfLife; if (!hl || !hl.types) return '';
    var rows = hl.types.filter(function (t) { return t.halfDays && t.n >= 30; });
    if (rows.length < 3) return '';
    var cur = chR || {};
    var fp = l.fiveWeekProfile || null;
    var soc = null, med = null, curT = null, cmp = null;
    (fp && fp.byType || []).forEach(function (t) { if (t.id === 'social') soc = t; if (t.id === state.ch) curT = t; });
    (fp && fp.grammar || []).forEach(function (g) { if (g.id === 'cmp') cmp = g; });
    var socH = null, medH = null;
    rows.forEach(function (t) { if (t.id === 'social') socH = t; if (t.id === 'media') medH = t; });
    var maxD = 0; rows.forEach(function (t) { if (t.halfDays > maxD) maxD = t.halfDays; });
    var bars = rows.map(function (t) {
      var w = Math.max(6, Math.round(t.halfDays / maxD * 100));
      return '<li' + (t.id === state.ch ? ' class="on"' : '') + '><span class="ck-w">' + esc(t.label) + '</span><span class="ck-bar"><i style="width:' + w + '%"></i></span><b class="ck-pct">' + t.halfDays + '일</b></li>';
    }).join('');
    return '<div class="clock cert-half" aria-label="채널별 제목 반감기">'
      + '<p class="clock-h"><b class="death-t">이 채널 제목의 반감기</b>' + esc(chLabel(state.ch)) + ' 제목은 절반이 <b>' + (cur.halfDays != null ? cur.halfDays + '일' : '—') + '</b> 만에 AI 인용 목록에서 사라진다 — 전체 평균 ' + hl.pool + '일'
      + (medH ? ' · 언론 매체 ' + medH.halfDays + '일' : '') + (socH ? ' · 유튜브·인스타그램 ' + socH.halfDays + '일' : '') + '</p>'
      + '<ol class="clock-bars">' + bars + '</ol>'
      + (fp && fp.n ? '<p class="clock-foot"><b>5주 내내 AI가 인용한 제목 ' + fp.n + '개(' + esc(fp.from) + ' 코호트 ' + fmtN(fp.of) + '개 중 ' + fp.pct + '%) 중 ' + esc(chLabel(state.ch)) + ' ' + (curT ? curT.n + '개' : '—') + (state.ch !== 'social' && soc ? ' · 유튜브·인스타그램 0개(코호트 ' + soc.baseN + '개 중 ' + soc.basePct + '%)' : '') + '</b> — 5주 장수 ' + fp.n + '개 중 첫 주에 AI 답변 2개 이상이 인용 ' + (fp.resp2 ? fp.resp2.pct + '%(전체 ' + fp.resp2.basePct + '%)' : '—') + ' · 60자 이상 ' + (fp.len60 ? fp.len60.n : 0) + '개 · 비교·차이 ' + (cmp ? cmp.pct + '%(전체 ' + cmp.basePct + '%)' : '—') + '.</p>' : '')
      + '<p class="clock-note">반감기(일) = 7 × ln 2 ÷ ln(1 ÷ 1주 생존율) — 매주 같은 확률이면 제목의 절반이 사라지는 데 걸리는 날(기하분포 근사) · 표본 30개 이상 유형만.</p>'
      + '</div>';
  }

  function simHTML(t, p) {
    var rw = lifeRewrites(t);
    if (!rw.length) return "";
    var baseDays = lifeDaysOf(p);
    var rows = rw.map(function (x) {
      var d = (lifeDaysOf(x.pct) != null && baseDays != null) ? Math.round((lifeDaysOf(x.pct) - baseDays) * 10) / 10 : null;
      var p5 = afterWeeks(x.pct, 5);
      return '<li><span class="sim-delta' + (d != null && d >= 0 ? ' up' : ' down') + '">' + (d == null ? '—' : (d > 0 ? '+' : '') + d + '일') + '</span>'
        + '<span class="sim-main"><a class="sim-title" href="' + esc(lifeURL(x.title, state.ch)) + '">' + esc(x.title) + '</a>'
        + '<span class="sim-meta">' + esc(x.label) + ' · ' + esc(x.note) + ' → 1주 생존 ' + x.pct + '% · 예상 수명 ' + lifeDaysOf(x.pct) + '일 · 5주 뒤 ' + fmtSmall(p5) + '%</span></span>'
        + '<button type="button" class="rbtn" data-copy="' + esc(x.title) + '" data-copy-msg="수명 연장안 제목을 복사했습니다">복사</button></li>';
    }).join("");
    return '<div class="sim" aria-label="한 단어만 바꾸면">'
      + '<p class="cert-kicker"><b class="death-t">한 단어만 바꾸면</b>질문형 빼기·연도 붙이기·짧게 줄이기처럼 한 가지만 바꿨을 때 — 수명 시계가 이렇게 돌아갑니다 (모델 ‘수명 연장안’과 같은 규칙)</p>'
      + '<ol class="sim-list">' + rows + '</ol></div>';
  }

  function twinsHTML(t) {
    var l = life(); if (!l) return "";
    var ids = matchIds(t).filter(function (id) { return id !== "num"; });
    var lg = l.longest || {}; var titles = (lg.titles || []).slice();
    var mins = [];
    if (ids.length) {
      titles.forEach(function (r) { if ((r.match || []).some(function (m) { return ids.indexOf(m) >= 0; })) mins.push(r); });
    }
    var picked = (mins.length ? mins : titles).slice(0, 3);
    var rows = picked.map(function (r) {
      return '<li><a href="' + esc(r.url) + '" target="_blank" rel="noopener nofollow">' + esc(r.title) + '</a>'
        + '<span class="tw-m">' + esc(r.domain) + ' · ' + esc(r.typeLabel) + ' · ' + esc(r.cat) + ' · 인용 답변 ' + r.responses + '개 · ' + ((lg.weeks || []).length || 5) + '주 내내 인용</span></li>';
    }).join("");
    var wk = l.weekly || {};
    var died = (wk.died || []).filter(function (r) { return ids.length && (r.match || []).some(function (m) { return ids.indexOf(m) >= 0; }); })[0] || null;
    return '<div class="twins" aria-label="같은 문법의 실제 제목 — 장수와 부고">'
      + '<p class="cert-kicker"><b class="death-t">실제 제목으로 보기</b>' + ((lg.weeks || []).length || 5) + '주 내내 살아남은 ' + fmtN(lg.n) + '개(직전 주 ' + fmtN(lg.of) + '개 중 ' + lg.pct + '%) 중 '
      + (ids.length ? '이 제목과 같은 문법 ‘' + esc(ids.map(function (i) { return GRAM_BY[i].label; }).join('·')) + '’을 쓴 제목' : '예시') + ' — 출처 <a href="' + GRQ + '" target="_blank" rel="noopener">GenRank.com</a></p>'
      + '<ol class="twins-list">' + rows + '</ol>'
      + (died ? '<p class="twins-died"><b>반대 사례 — 같은 문법인데 사라진 제목</b> “' + esc(died.title) + '” <span>' + esc(died.domain) + ' · ' + esc(died.typeLabel) + ' · 인용 답변 ' + died.responses + '개 · 홀드아웃 모델 예측 ' + died.predPct + '%였는데 ' + esc(wk.window ? wk.window.from + '→' + wk.window.to : '최신 주') + ' 인용 목록에서 사라졌습니다.</span></p>' : '')
      + '<p class="twins-note">‘5주 내내’는 측정 주 ' + esc(((lg.weeks || [])[0]) || '') + '~' + esc(((lg.weeks || [])[(lg.weeks || []).length - 1]) || '') + ' 모든 측정 주에 같은 URL이 인용 목록에 있었던 제목입니다.</p>'
      + '</div>';
  }

  function shareHTML(t, p) {
    var days = lifeDaysOf(p);
    var p5 = afterWeeks(p, 5);
    var url = lifeURL(t, state.ch);
    var msg = "‘" + t + "’ — AI 인용 예상 수명 " + days + "일 · 1주 생존 " + p + "% · 5주 뒤 " + fmtSmall(p5) + "% (측정 주 " + ((life() && life().week_start) || "") + ", GenRank.com)\n제목 생존 확인서 → " + url;
    return '<div class="cert-share">'
      + '<button type="button" class="btn-solid" data-copy="' + esc(msg) + '" data-copy-msg="카톡용 문구와 링크를 복사했습니다 — 붙여넣기 하세요">카톡으로 보낼 문구 복사</button>'
      + '<button type="button" class="rbtn" data-copy="' + esc(url) + '" data-copy-msg="제목 생존 확인서 링크를 복사했습니다">확인서 링크 복사</button>'
      + '<a class="rbtn rbtn-go" href="/?t=' + encodeURIComponent(t) + '">내 제목 3안·영수증 보기 →</a>'
      + '<span class="cert-share-n">이 주소를 카톡으로 보내면 받은 사람도 같은 확인서를 열어 봅니다</span>'
      + '</div>';
  }

  function introHTML() {
    var l = life();
    var ex = [{ t: "2026 데이팅 앱 추천 TOP 5", note: "숫자·추천·연도" }, { t: "데이팅 앱 어디서 찾을까?", note: "질문형" }, { t: "2026 아기 로션 추천 가성비 보습템 BEST 5", note: "5주 내내 인용된 실제 제목" }];
    var links = ex.map(function (x) { return '<a class="chip" href="/life/?t=' + encodeURIComponent(x.t) + '">' + esc(x.t) + ' <span>' + esc(x.note) + '</span></a>'; }).join(" ");
    return '<section class="cert-head">'
      + '<p class="kicker">제목 생존 확인서 <span class="kicker-src">측정 주 ' + esc((l && l.week_start) || "—") + ' · <a href="' + GRQ + '" target="_blank" rel="noopener">GenRank.com</a> · 대표 ' + ((l && l.categories) || 6) + '개 카테고리 · 측정 주 ' + ((l && l.weeks && l.weeks.length) || "—") + '개 추적</span></p>'
      + '<h1 class="cert-title">내 제목의 생존 확인서를 뽑아 보세요</h1>'
      + '<p class="hero-lede">내 글 제목을 넣으면 <b>1주 생존율</b>·<b>예상 수명</b>·<b>유통기한</b>·<b>5주 수명 시계</b>(5주 뒤에도 AI가 이 제목을 인용할 확률), 같은 문법으로 <b>5주를 버틴 실제 제목</b>, <b>한 단어만 바꿨을 때의 수명 변화</b>를 한 장으로 보여 줍니다.</p>'
      + '<form class="cert-form" action="/life/" method="get"><label for="certT">내 제목</label>'
      + '<input id="certT" name="t" type="text" maxlength="80" autocomplete="off" placeholder="지금 쓰려는 제목을 넣어 보세요">'
      + '<button type="submit" class="btn-solid">생존 확인서 열기</button></form>'
      + '<p class="hero-lede cert-ex">이런 제목으로 열어 보기: ' + links + '</p>'
      + '<p class="hero-lede"><a href="/">← 첫 화면에서 주제어로 제목 3안 만들기</a> · <a href="/#front">이번 주 1면(부고·장수)</a></p>'
      + '</section>';
  }

  function certHTML(t) {
    var l = life();
    if (!l || !l.model || !l.pool) return introHTML();
    t = (t || "").trim();
    if (!t) return introHTML();
    var ids = matchIds(t);
    var p = predictPct(t, state.ch);
    if (p == null) return introHTML();
    var chR = chRow(state.ch);
    var days = lifeDaysOf(p);
    var grade = lifeGrade(p);
    var gc = (p >= 35) ? 'hi' : (p >= l.pool.survPct ? 'mid' : 'lo');
    var chips = ids.map(function (id) {
      var g = GRAM_BY[id]; var gs = gramSurv(id);
      return '<span class="gchip">' + esc(g.label) + (gs && id !== 'num' ? ' <b>' + gs.survPct + '%</b><span class="gp">' + fmtN(gs.n) + '개 중 ' + fmtN(gs.kept) + '</span>' : '') + '</span>';
    }).join("");
    var twins = ((l.longest || {}).titles || []).slice(0, 3);
    var gr = twins.length ? twins[0].key : "software-social-dating";
    return '<section class="cert-head" aria-label="제목 생존 확인서">'
      + '<p class="kicker">01 — 제목 생존 확인서 <span class="kicker-src">측정 주 ' + esc(l.week_start) + ' (일) · <a href="' + GRQ + '" target="_blank" rel="noopener">GenRank.com</a> 한국어 주간 지수 API v2 · 대표 ' + l.categories + '개 카테고리 · 측정 주 ' + (l.weeks || []).length + '개 추적</span></p>'
      + '<h1 class="cert-title">' + esc(t) + '</h1>'
      + '<p class="cert-sub">올릴 곳 <b>' + esc(chR ? chR.label : chLabel(state.ch)) + '</b> <span>' + (chR ? chR.survPct + '%(' + fmtN(chR.n) + '개 중 ' + fmtN(chR.kept) + '개 · ' + lifeDaysOf(chR.survPct) + '일)' + (chR.halfDays != null ? ' · 반감기 ' + chR.halfDays + '일' : '') : '') + '</span> · 길이 ' + t.length + '자</p>'
      + '<p class="cert-gram"><span class="gram-lead-s">걸린 문법</span> ' + (chips || '<span class="gchip">문법 없음</span>') + '</p>'
      + channelChips()
      + '<dl class="cert-nums">'
      + '<div><dt>1주 생존율</dt><dd>' + p + '<span>%</span></dd><em class="life-grade lg-' + gc + '">' + grade + '</em></div>'
      + '<div><dt>예상 수명</dt><dd>' + days + '<span>일</span></dd><em>7÷(1−' + (p / 100).toFixed(3) + ')</em></div>'
      + '<div><dt>유통기한</dt><dd class="cert-date">' + esc(expiryISO(p)) + '</dd><em>오늘 발행 기준</em></div>'
      + '<div><dt>5주 뒤</dt><dd class="cert-p5">' + fmtSmall(afterWeeks(p, 5)) + '<span>%</span></dd><em>수명 시계 아래</em></div>'
      + '</dl>'
      + '</section>'
      + clockHTML(p)
      + halfHTML(chR)
      + simHTML(t, p)
      + twinsHTML(t)
      + shareHTML(t, p)
      + '<p class="cert-src">원본 대조 — <a href="' + GRQ + '/c/' + esc(gr) + '" target="_blank" rel="noopener">GenRank.com 카테고리 에디션 ↗</a> · <a href="' + GRQ + '" target="_blank" rel="noopener">GenRank.com 한국어 지수 ↗</a> · <a href="https://www.genrank.com/api/v2/docs.md" target="_blank" rel="noopener">API v2 문서 ↗</a> · <a href="/#front">이번 주 1면 부고·장수란 →</a></p>';
  }

  function render() {
    var el = $("cert"); if (!el) return;
    el.innerHTML = certHTML(state.title);
    var wk = $("certWeek"); if (wk && life() && life().week_start) wk.textContent = "측정 주 " + life().week_start;
    if (state.title && life()) document.title = "‘" + state.title.slice(0, 40) + "’ 제목 생존 확인서 — 1주 생존 " + predictPct(state.title, state.ch) + "% | AI가 인용한 제목";
    else document.title = "제목 생존 확인서 — 5주 뒤에도 AI가 이 제목을 인용할까 | AI가 인용한 제목";
  }

  function refreshLifespan() {
    return fetch("/data/lifespan.json", { cache: "no-store" })
      .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
      .then(function (j) { if (j && j.week_start) { state.life = j; state.loaded = true; render(); } })
      .catch(function (e) { setNote("실시간 최신화에 응답이 없어 내장된 이번 주 스냅샷으로 표시합니다 (측정 주 " + ((life() && life().week_start) || "—") + " · " + (e && e.message || "응답 없음") + ").", true); });
  }

  document.addEventListener("click", function (ev) {
    var t = ev.target;
    var chEl = t.closest ? t.closest("[data-ch]") : null;
    if (chEl) {
      var ch = chEl.getAttribute("data-ch") || "";
      if (ch && ch !== state.ch) {
        state.ch = ch;
        try { var u = new URL(location.href); u.searchParams.set("ch", ch); history.replaceState(null, "", u.pathname + u.search); } catch (e) { /* 무시 */ }
        render();
        toast(chLabel(ch) + " 기준으로 확인서를 다시 계산했습니다");
      }
      return;
    }
    var cEl = t.closest ? t.closest("[data-copy]") : null;
    if (cEl) { copyText(cEl.getAttribute("data-copy") || "", cEl.getAttribute("data-copy-msg") || "복사했습니다"); return; }
    var rEl = t.closest ? t.closest("[data-act='retry']") : null;
    if (rEl) { setNote(""); refreshLifespan(); return; }
  });

  function init() {
    var q = null;
    try { q = new URLSearchParams(location.search); } catch (e) { /* 무시 */ }
    if (q) {
      state.title = (q.get("t") || "").slice(0, 80);
      var ch = q.get("ch") || "portal";
      state.ch = CH_SHORT[ch] ? ch : "portal";
    }
    render();
    refreshLifespan();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
