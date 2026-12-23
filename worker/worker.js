/**
 * 「AI가 인용한 제목」 API 프록시 (Cloudflare Pages Function / Worker)
 *
 * GenRank.com API v2는 브라우저에서 직접 부를 수 없다(CORS 없음 + 키 비공개).
 * 이 Worker가 같은 *.pages.dev 도메인의 /api/* 경로로 API를 대신 호출하고
 * KV·Cache API·ETag로 캐시하며 429/503을 처리한다.
 *
 * - GENRANK_API_KEY: Pages 프로젝트의 secret_text 환경변수 (코드·저장소에 값 없음)
 * - AI_READS_KV: KV 네임스페이스 바인딩
 * - 데이터 출처: GenRank.com
 */

const API_BASE = "https://www.genrank.com/api/v2";
const SOURCE = "GenRank.com";
const FRESH_MS = 6 * 60 * 60 * 1000; // KV 캐시를 그대로 쓸 시간 (6시간)
const KV_TTL = 8 * 24 * 60 * 60; // KV 만료(초). 주가 바뀌면 키가 바뀐다.
const EDGE_TTL = 3600; // Cache API 응답 캐시(초)
const PER_IP_HOURLY_MISS_LIMIT = 40; // 캐시 미스(실제 API 호출) 기준 IP당 시간당 상한
const MAX_WAIT_MS = 5000;

const QUESTION_KEYS = ["slug", "text", "intent", "topic", "status", "weeks_measured"];

let CATEGORY_INDEX = null; // { key: { questions, name } } — isolate 메모리 캐시

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (!url.pathname.startsWith("/api/")) {
      return env.ASSETS.fetch(request);
    }
    if (request.method !== "GET") {
      return json({ ok: false, code: "METHOD_NOT_ALLOWED", message: "GET 요청만 지원합니다." }, 405);
    }
    try {
      if (url.pathname === "/api/health") {
        return json({
          ok: true,
          service: "ai-reads-api",
          source: SOURCE,
          hasKey: typeof env.GENRANK_API_KEY === "string" && env.GENRANK_API_KEY.length > 0,
          hasKV: !!env.AI_READS_KV,
          time: new Date().toISOString(),
        });
      }
      if (url.pathname === "/api/meta") {
        return await handleMeta(env, ctx);
      }
      if (url.pathname === "/api/sources") {
        return await handleSources(env, ctx, url);
      }
      if (url.pathname === "/api/suggest") {
        return await handleSuggest(url, ctx);
      }
      const m = url.pathname.match(/^\/api\/category\/([^/]+)$/);
      if (m) {
        return await handleCategory(decodeURIComponent(m[1]), request, env, ctx, url);
      }
      return json({ ok: false, code: "NOT_FOUND", message: "알 수 없는 API 경로입니다." }, 404);
    } catch (err) {
      console.error("worker error", err && err.message ? err.message : String(err));
      return json({
        ok: false,
        code: "WORKER_ERROR",
        message: "서버에서 데이터를 정리하는 중 문제가 생겼습니다. 잠시 후 다시 시도해 주세요.",
      }, 500);
    }
  },
};

/* ───────────────────────── 공통 유틸 ───────────────────────── */

function json(obj, status = 200, headers = {}) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      ...headers,
    },
  });
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/** KST 기준 이번 주 시작 일요일 (YYYY-MM-DD) */
function kstWeekStart(now = Date.now()) {
  const kst = new Date(now + 9 * 3600 * 1000);
  const day = kst.getUTCDay(); // 0 = 일요일
  const sunday = new Date(Date.UTC(kst.getUTCFullYear(), kst.getUTCMonth(), kst.getUTCDate() - day));
  return sunday.toISOString().slice(0, 10);
}

function pickQuestion(q) {
  const out = {};
  for (const k of QUESTION_KEYS) out[k] = q[k] === undefined ? null : q[k];
  return out;
}

function trimCitations(c) {
  if (!c || typeof c !== "object") return null;
  return {
    category: c.category || null,
    week_start: c.week_start ?? null,
    weeks: c.weeks || [],
    answers: c.answers || [],
    types: c.types || [],
    domains: c.domains || [],
  };
}

/** 질문 하나의 모델별 인용 응답을 공략 질문 카드용으로 줄인다 */
function trimQuestionResults(r) {
  return {
    week_start: (r && r.week_start) || null,
    responses: ((r && r.responses) || []).map((x) => ({
      model_id: x.model_id,
      status: x.status || "ok",
      entities: (x.entities || []).slice(0, 5).map((e) => e.name),
      citations: (x.citations || []).slice(0, 20).map((c) => ({
        domain: c.domain || "",
        url: c.url || "",
        title: c.title || "",
      })),
    })),
  };
}

async function loadCategoryIndex(env, origin) {
  if (CATEGORY_INDEX) return CATEGORY_INDEX;
  if (!env.ASSETS) return null;
  try {
    const res = await env.ASSETS.fetch(new Request(origin + "/data/categories.json", { method: "GET" }));
    if (!res.ok) return null;
    const data = await res.json();
    const idx = {};
    for (const c of data.categories || []) {
      idx[c.key] = { questions: c.questions || 0, name: c.name || "" };
    }
    CATEGORY_INDEX = idx;
    return idx;
  } catch {
    return null;
  }
}

/* ───────────────────────── GenRank API 호출 ───────────────────────── */

/**
 * GenRank API GET. ETag 재검증과 429/503 재시도를 처리한다.
 * 반환: { kind: "ok", data, etag } | { kind: "not_modified" } | { kind: "fail", status, code, message, retryAfter }
 */
async function upstream(path, env, etag) {
  if (!env.GENRANK_API_KEY) {
    return { kind: "fail", status: 500, code: "KEY_MISSING", message: "API 키가 설정되지 않았습니다." };
  }
  const url = API_BASE + path;
  for (let attempt = 0; attempt < 2; attempt++) {
    let res;
    try {
      const headers = {
        Authorization: "Bearer " + env.GENRANK_API_KEY,
        Accept: "application/json",
        "User-Agent": "ai-reads-worker/1.0",
      };
      if (etag) headers["If-None-Match"] = etag;
      res = await fetch(url, { headers });
    } catch {
      if (attempt === 0) {
        await sleep(800);
        continue;
      }
      return { kind: "fail", status: 503, code: "UPSTREAM_UNREACHABLE", message: "GenRank API에 연결하지 못했습니다." };
    }

    if (res.status === 304) return { kind: "not_modified" };
    if (res.ok) {
      let data;
      try {
        data = await res.json();
      } catch {
        return { kind: "fail", status: 502, code: "BAD_UPSTREAM_JSON", message: "API 응답을 읽지 못했습니다." };
      }
      return { kind: "ok", data, etag: res.headers.get("ETag") || null };
    }

    let body = {};
    try {
      body = await res.json();
    } catch {
      /* 본문이 JSON이 아닐 수 있음 */
    }
    const retryAfter = parseInt(res.headers.get("Retry-After") || body.retry_after_seconds || "0", 10) || 0;

    if (res.status === 429) {
      const code = body.code || "RATE_LIMITED";
      // 분당 한도(RATE_LIMITED)이고 대기가 짧으면 한 번만 기다렸다가 재시도
      if (code === "RATE_LIMITED" && attempt === 0 && retryAfter * 1000 <= MAX_WAIT_MS) {
        await sleep(retryAfter * 1000 + 250);
        continue;
      }
      return {
        kind: "fail",
        status: 429,
        code,
        message: code === "QUOTA_EXCEEDED"
          ? "GenRank API 조회 한도를 다 썼습니다. 잠시 후 다시 시도해 주세요."
          : "GenRank API 분당 요청 한도에 걸렸습니다. 잠시 후 다시 시도해 주세요.",
        retryAfter,
      };
    }
    if (res.status === 503) {
      if (attempt === 0 && (retryAfter === 0 || retryAfter * 1000 <= MAX_WAIT_MS)) {
        await sleep(Math.max(retryAfter, 1) * 1000);
        continue;
      }
      return {
        kind: "fail",
        status: 503,
        code: "UNAVAILABLE",
        message: "GenRank 지수가 지금 응답하지 않습니다. 잠시 후 다시 시도해 주세요.",
        retryAfter,
      };
    }
    if (res.status === 404) {
      return { kind: "fail", status: 404, code: body.code || "NOT_FOUND", message: "이 카테고리의 데이터를 찾을 수 없습니다.", retryAfter };
    }
    if (res.status === 401 || res.status === 403) {
      return { kind: "fail", status: 502, code: "UPSTREAM_AUTH", message: "데이터 제공처 인증에 문제가 있습니다.", retryAfter };
    }
    return {
      kind: "fail",
      status: res.status === 400 ? 400 : 502,
      code: body.code || "UPSTREAM_ERROR",
      message: "GenRank API가 요청을 처리하지 못했습니다.",
      retryAfter,
    };
  }
  return { kind: "fail", status: 503, code: "UNAVAILABLE", message: "GenRank API가 응답하지 않습니다.", retryAfter: 5 };
}

/* ───────────────────────── /api/meta ───────────────────────── */

async function handleMeta(env, ctx) {
  const kv = env.AI_READS_KV;
  const kvKey = "v1:meta";
  let entry = null;
  if (kv) {
    try {
      entry = await kv.get(kvKey, "json");
    } catch {
      entry = null;
    }
  }
  if (entry && Date.now() - entry.savedAt < 60 * 60 * 1000) {
    return json({ ok: true, source: SOURCE, ...entry.payload, cached: true }, 200, {
      "Cache-Control": "public, max-age=300",
      "X-Cache": "KV_HIT",
    });
  }
  const r = await upstream("/runs?language=ko&weeks=4", env);
  if (r.kind === "ok") {
    const runs = (r.data.runs || [])
      .filter((x) => x.scope === "national" && x.language === "ko" && x.status)
      .map((x) => ({
        week_start: x.week_start,
        status: x.status,
        started_at: x.started_at,
        completed_at: x.completed_at,
        questions_total: x.questions_total,
        questions_completed: x.questions_completed,
      }))
      .sort((a, b) => String(b.week_start).localeCompare(String(a.week_start)));
    const payload = {
      methodology_version: (r.data.meta || {}).methodology_version || null,
      latest: runs.find((x) => x.status === "completed") || runs[0] || null,
      runs,
    };
    if (kv) {
      ctx.waitUntil(kv.put(kvKey, JSON.stringify({ savedAt: Date.now(), payload }), { expirationTtl: 3600 }).catch(() => {}));
    }
    return json({ ok: true, source: SOURCE, ...payload, cached: false }, 200, {
      "Cache-Control": "public, max-age=300",
      "X-Cache": "MISS",
    });
  }
  if (entry) {
    return json({ ok: true, source: SOURCE, ...entry.payload, cached: true, stale: true }, 200, {
      "Cache-Control": "public, max-age=60",
      "X-Cache": "STALE",
    });
  }
  return json({ ok: false, source: SOURCE, code: r.code, message: r.message, retry_after: r.retryAfter || null }, r.status || 503);
}

/* ───────────────────────── /api/category/{key} ───────────────────────── */

async function handleCategory(key, request, env, ctx, url) {
  if (!/^[a-z0-9][a-z0-9-]{0,79}$/.test(key)) {
    return json({ ok: false, source: SOURCE, code: "INVALID_KEY", message: "올바른 카테고리 key가 아닙니다." }, 400);
  }
  const index = await loadCategoryIndex(env, url.origin);
  if (index && !index[key]) {
    return json({ ok: false, source: SOURCE, code: "NOT_FOUND", message: "등록되지 않은 카테고리입니다." }, 404);
  }
  const knownQuestions = index ? (index[key].questions || 0) : null;
  const weekBucket = kstWeekStart();

  // 1) Cache API (엣지) 확인
  const cache = typeof caches !== "undefined" && caches.default ? caches.default : null;
  const cacheKey = new Request(url.origin + "/api/category/" + key + "?w=" + weekBucket + "&v=4", { method: "GET" });
  if (cache) {
    try {
      const hit = await cache.match(cacheKey);
      if (hit) {
        const headers = new Headers(hit.headers);
        headers.set("X-Cache", "EDGE_HIT");
        return new Response(hit.body, { status: hit.status, headers });
      }
    } catch {
      /* Cache API 미지원 환경은 무시 */
    }
  }

  // 2) KV 캐시
  const kv = env.AI_READS_KV;
  const kvKey = `v4:cat:${weekBucket}:${key}`;
  let entry = null;
  if (kv) {
    try {
      entry = await kv.get(kvKey, "json");
    } catch {
      entry = null;
    }
  }
  if (entry && entry.citations && Date.now() - entry.savedAt < FRESH_MS) {
    return okResponse(entry.payload, { cacheState: "KV_HIT", ctx, cache, cacheKey });
  }

  // 3) 캐시 미스 시 IP별 호출 상한 (과도한 신규 조회로 일일 쿼터 소진 방지)
  if (kv) {
    try {
      const ip = request.headers.get("CF-Connecting-IP") || "unknown";
      const rlKey = `v1:rl:${ip}:${Math.floor(Date.now() / 3600000)}`;
      const cur = parseInt((await kv.get(rlKey)) || "0", 10) || 0;
      if (cur >= PER_IP_HOURLY_MISS_LIMIT) {
        const retry = 3600 - Math.floor((Date.now() % 3600000) / 1000);
        return json({
          ok: false, source: SOURCE, code: "RATE_LIMITED",
          message: "새 카테고리를 너무 많이 조회했습니다. 잠시 후 다시 시도해 주세요.",
          retry_after: retry,
        }, 429, { "Retry-After": String(retry) });
      }
      ctx.waitUntil(kv.put(rlKey, String(cur + 1), { expirationTtl: 3600 }).catch(() => {}));
    } catch {
      /* KV 오류 시 상한 검사는 건너뛴다 */
    }
  }

  // 4) GenRank API 호출 (필요한 것만, ETag 재검증 포함)
  const etags = (entry && entry.etags) || {};
  const newEtags = { ...etags };
  let usedLive = false;

  // 4-1) 이번 주 citations (주간 제목·도메인·페이지·유형별 분포)
  const citRes = await upstream(
    `/categories/${encodeURIComponent(key)}/citations?language=ko&limit=50&urls=10`,
    env, entry ? etags.citations : undefined
  );
  let citations;
  if (citRes.kind === "ok") {
    citations = trimCitations(citRes.data);
    newEtags.citations = citRes.etag;
    usedLive = true;
  } else if (citRes.kind === "not_modified" && entry && entry.citations) {
    citations = entry.citations;
  } else if (citRes.kind === "fail" && entry && entry.citations) {
    // 일시 오류(429·503 포함)엔 직전에 받아 둔 데이터를 보여 준다
    return okResponse(entry.payload, {
      cacheState: "STALE", ctx, cache, cacheKey,
      extra: { stale: true, stale_reason: citRes.code },
    });
  } else {
    const fail = citRes.kind === "fail" ? citRes : { status: 502, code: "UPSTREAM_ERROR", message: "GenRank API 응답을 처리하지 못했습니다.", retryAfter: 0 };
    return json({
      ok: false, source: SOURCE, code: fail.code, message: fail.message, retry_after: fail.retryAfter || null,
    }, fail.status || 503);
  }

  const weekStart = citations.week_start || null;
  const weeks = citations.weeks || [];
  const prevWeek = weekStart && weeks.length > 1 ? weeks[1] : null;
  const hasData = !!weekStart && (citations.domains || []).length > 0;

  // 4-2) 지난주 citations — 한 번 발행된 과거 주는 바뀌지 않으므로 캐시가 있으면 재사용
  let prevCitations = null;
  if (prevWeek && hasData) {
    if (entry && entry.prev_week === prevWeek && entry.prev_citations) {
      prevCitations = entry.prev_citations;
    } else {
      const prevRes = await upstream(
        `/categories/${encodeURIComponent(key)}/citations?language=ko&limit=50&urls=10&week=${encodeURIComponent(prevWeek)}`,
        env, undefined
      );
      if (prevRes.kind === "ok") {
        prevCitations = trimCitations(prevRes.data);
        newEtags.prev = prevRes.etag;
        usedLive = true;
      }
    }
  }

  // 4-2b) 최근 4주 추이용 과거 2주 (직전 주 이전) — urls=0 으로 가볍게 받아 둔다. 실패하면 추이만 생략.
  let history = [];
  // 「AI가 인용한 제목」은 직전 주(prev_citations)만 비교에 쓴다 — 과거 2주 history 호출은 생략해 새 카테고리 조회를 가볍게.
  const historyWeeks = [];
  if (historyWeeks.length) {
    if (entry && entry.history_weeks === historyWeeks.join(",") && Array.isArray(entry.history) && entry.history.length) {
      history = entry.history;
    } else {
      let allOk = true;
      const acc = [];
      for (const w of historyWeeks) {
        const hRes = await upstream(
          `/categories/${encodeURIComponent(key)}/citations?language=ko&limit=50&urls=0&week=${encodeURIComponent(w)}`,
          env, undefined
        );
        if (hRes.kind === "ok") {
          acc.push(trimCitations(hRes.data));
        } else {
          allOk = false;
          break;
        }
      }
      if (allOk) {
        history = acc;
        usedLive = true;
      }
    }
  }

  // 4-3) questions (질문이 있는 카테고리만)
  let questions = entry && entry.questions_week === weekStart ? entry.questions : null;
  const needQuestions = knownQuestions === null ? true : knownQuestions > 0;
  if (needQuestions && !questions) {
    const qRes = await upstream(
      `/categories/${encodeURIComponent(key)}/questions?language=ko&limit=100`,
      env, undefined
    );
    if (qRes.kind === "ok") {
      const list = qRes.data.questions || [];
      questions = {
        total: qRes.data.total !== undefined ? qRes.data.total : list.length,
        questions: list.map(pickQuestion),
      };
      newEtags.questions = qRes.etag;
      usedLive = true;
    } else {
      questions = { total: knownQuestions || 0, questions: [], unavailable: true };
    }
  }
  if (!questions) {
    questions = { total: knownQuestions === null ? 0 : knownQuestions, questions: [] };
  }

  // 4-4) 질문별 인용 제목 (질문 결과) — 활성 질문 최대 4개. 실패해도 핵심 흐름은 계속.
  let questionResults = [];
  let qresSlugs = "";
  let qresReq = "";
  const qList = questions.questions || [];
  const qSlugs = qList.filter((q) => q && q.slug && q.status !== "retired").slice(0, 8).map((q) => q.slug);
  if (qSlugs.length) {
    qresReq = qSlugs.join(",");
    if (entry && entry.qres_req === qresReq && Array.isArray(entry.question_results) && entry.question_results.length) {
      questionResults = entry.question_results;
      qresSlugs = entry.qres_slugs || qresReq;
    } else {
      const acc = [];
      for (const slug of qSlugs) {
        const qr = await upstream(`/questions/${encodeURIComponent(slug)}/results?language=ko`, env, undefined);
        if (qr.kind === "ok") {
          const meta = qList.filter((q) => q.slug === slug)[0] || {};
          acc.push({
            slug,
            text: meta.text || (qr.data.question || {}).text || slug,
            intent: meta.intent || null,
            data: trimQuestionResults(qr.data),
          });
          usedLive = true;
        }
      }
      questionResults = acc;
      qresSlugs = acc.map((x) => x.slug).join(","); // 실제로 받은 질문만 기록(일부 실패 시 다음 요청에서 다시 시도)
    }
  }

  const payload = {
    source: SOURCE,
    key,
    name: (citations.category || {}).name_ko || (index && index[key] && index[key].name) || key,
    week_start: weekStart,
    prev_week_start: prevCitations ? prevWeek : null,
    has_data: hasData,
    weeks,
    citations,
    prev_citations: prevCitations,
    history,
    questions,
    question_results: questionResults,
  };

  const newEntry = {
    savedAt: Date.now(),
    week_start: weekStart,
    prev_week: prevCitations ? prevWeek : null,
    citations,
    prev_citations: prevCitations,
    history,
    history_weeks: historyWeeks.join(","),
    questions,
    questions_week: weekStart,
    question_results: questionResults,
    qres_slugs: qresSlugs,
    qres_req: qresReq,
    etags: newEtags,
    payload,
  };
  if (kv) {
    ctx.waitUntil(kv.put(kvKey, JSON.stringify(newEntry), { expirationTtl: KV_TTL }).catch(() => {}));
  }
  return okResponse(payload, { cacheState: usedLive ? "MISS" : "REVALIDATED", ctx, cache, cacheKey });
}

/* ───────────────────────── /api/sources (한국어 지수 전체 출처) ───────────────────────── */

/** GET /sources?language=ko&limit=100 원본 응답에서 화면에 쓰는 값만 그대로 옮긴다 */
function trimSources(d) {
  return {
    week_start: d.week_start || null,
    scope: d.scope || null,
    surfaces: (d.surfaces || []).map((s) => ({
      model_id: s.model_id, asked: s.asked, answers: s.answers, cited_answers: s.cited_answers,
    })),
    types: (d.types || []).map((t) => ({
      type: t.type,
      by_model: (t.by_model || []).map((m) => ({ model_id: m.model_id, responses: m.responses, questions: m.questions })),
    })),
    domains: (d.domains || []).map((x) => ({
      domain: x.domain, type: x.type, responses: x.responses, questions: x.questions,
      by_model: (x.by_model || []).map((m) => ({ model_id: m.model_id, responses: m.responses, questions: m.questions })),
    })),
  };
}

async function handleSources(env, ctx, url) {
  const weekBucket = kstWeekStart();
  const cache = typeof caches !== "undefined" && caches.default ? caches.default : null;
  const cacheKey = new Request(url.origin + "/api/sources?w=" + weekBucket + "&v=1", { method: "GET" });
  if (cache) {
    try {
      const hit = await cache.match(cacheKey);
      if (hit) {
        const headers = new Headers(hit.headers);
        headers.set("X-Cache", "EDGE_HIT");
        return new Response(hit.body, { status: hit.status, headers });
      }
    } catch { /* Cache API 미지원 환경은 무시 */ }
  }
  const kv = env.AI_READS_KV;
  const kvKey = `v4:src:${weekBucket}`;
  let entry = null;
  if (kv) {
    try { entry = await kv.get(kvKey, "json"); } catch { entry = null; }
  }
  if (entry && entry.payload && Date.now() - entry.savedAt < FRESH_MS) {
    return okResponse(entry.payload, { cacheState: "KV_HIT", ctx, cache, cacheKey });
  }

  // 1) 이번 주 /sources → 2) 직전 주 /sources (주 비교: 구글 AI 개요 출처 표기율)
  const curRes = await upstream("/sources?language=ko&limit=100", env);
  if (curRes.kind === "ok") {
    const data = curRes.data || {};
    const weeks = data.weeks || [];
    const prevWeek = weeks.length > 1 ? weeks[1] : null;
    let prev = null;
    if (prevWeek) {
      const pRes = await upstream(`/sources?language=ko&limit=100&week=${encodeURIComponent(prevWeek)}`, env);
      if (pRes.kind === "ok") prev = trimSources(pRes.data);
    }
    const payload = { source: SOURCE, week_start: data.week_start || null, prev_week_start: prevWeek, current: trimSources(data), prev };
    if (kv) {
      ctx.waitUntil(kv.put(kvKey, JSON.stringify({ savedAt: Date.now(), payload }), { expirationTtl: KV_TTL }).catch(() => {}));
    }
    return okResponse(payload, { cacheState: "MISS", ctx, cache, cacheKey });
  }
  if (entry && entry.payload) {
    return okResponse(entry.payload, { cacheState: "STALE", ctx, cache, cacheKey, extra: { stale: true, stale_reason: curRes.code } });
  }
  const fail = curRes.kind === "fail" ? curRes : { status: 502, code: "UPSTREAM_ERROR", message: "GenRank API 응답을 처리하지 못했습니다.", retryAfter: 0 };
  return json({ ok: false, source: SOURCE, code: fail.code, message: fail.message, retry_after: fail.retryAfter || null }, fail.status || 503);
}

/* ───────────────────────── /api/suggest — 사람들이 실제로 검색하는 말(자동완성) ─────────────────────────
 * GenRank.com 데이터가 아닌 ‘다른 데이터’(네이버·구글 검색 자동완성 공개 응답)를 엮어
 * 제목 3안에 사람 검색어를 결합한다. 키·로그인 없이 공개 엔드포인트만 호출하며,
 * 실패하면 화면은 기존 3안을 그대로 보여 준다(빈 목록). */
async function handleSuggest(url, ctx) {
  const q = (url.searchParams.get("q") || "").trim().slice(0, 40);
  if (q.length < 2) {
    return json({ ok: false, code: "BAD_QUERY", message: "주제어를 두 글자 이상 넣어 주세요." }, 400);
  }
  const cache = typeof caches !== "undefined" && caches.default ? caches.default : null;
  const cacheKey = new Request(url.origin + "/api/suggest?q=" + encodeURIComponent(q), { method: "GET" });
  if (cache) {
    try {
      const hit = await cache.match(cacheKey);
      if (hit) {
        const headers = new Headers(hit.headers);
        headers.set("X-Cache", "EDGE_HIT");
        return new Response(hit.body, { status: hit.status, headers });
      }
    } catch { /* Cache API 미지원은 무시 */ }
  }
  let suggestions = [];
  let source = null;
  // 1) 네이버 검색 자동완성 (한국어 지수에서 가장 많이 인용되는 출처가 blog.naver.com — 같은 검색창의 실제 검색어)
  try {
    const u = "https://ac.search.naver.com/nx/ac?q=" + encodeURIComponent(q) +
      "&con=1&frm=nv&ans=2&r_format=json&r_enc=UTF-8&r_unicode=0&t_koreng=1&run=2&rev=4&q_enc=UTF-8&st=100";
    const res = await fetch(u, {
      headers: {
        "User-Agent": "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1",
        "Referer": "https://www.naver.com/",
        "Accept": "application/json, text/plain, */*",
      },
    });
    if (res.ok) {
      const j = await res.json();
      const items = (((j || {}).items || [])[0]) || [];
      suggestions = items.map((x) => (Array.isArray(x) ? x[0] : x)).filter((s) => typeof s === "string" && s.trim()).map((s) => s.trim());
      if (suggestions.length) source = "네이버 검색 자동완성";
    }
  } catch { /* 아래 구글 자동완성으로 대체 */ }
  // 2) 구글 검색 자동완성 (대체)
  if (!suggestions.length) {
    try {
      const res = await fetch("https://suggestqueries.google.com/complete/search?client=firefox&hl=ko&q=" + encodeURIComponent(q), {
        headers: { "User-Agent": "Mozilla/5.0" },
      });
      if (res.ok) {
        const j = await res.json();
        const arr = Array.isArray(j) && Array.isArray(j[1]) ? j[1] : [];
        suggestions = arr.filter((s) => typeof s === "string").map((s) => s.trim()).filter(Boolean);
        if (suggestions.length) source = "구글 검색 자동완성";
      }
    } catch { /* 실패 시 빈 목록 */ }
  }
  suggestions = Array.from(new Set(suggestions)).slice(0, 10);
  const payload = { ok: suggestions.length > 0, q, source: source || null, suggestions };
  const response = new Response(JSON.stringify(payload), {
    status: 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "public, max-age=21600",
      "X-Cache": "MISS",
    },
  });
  if (cache && suggestions.length) ctx.waitUntil(cache.put(cacheKey, response.clone()).catch(() => {}));
  return response;
}

function okResponse(payload, { cacheState, ctx, cache, cacheKey, extra }) {
  const body = { ok: true, ...payload, ...(extra || {}) };
  const response = new Response(JSON.stringify(body), {
    status: 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": `public, max-age=${EDGE_TTL}, stale-while-revalidate=600`,
      "X-Source": SOURCE,
      "X-Cache": cacheState,
    },
  });
  if (cache && cacheState !== "STALE" && !(extra && extra.stale)) {
    ctx.waitUntil(cache.put(cacheKey, response.clone()).catch(() => {}));
  }
  return response;
}
