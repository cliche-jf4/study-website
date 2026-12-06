/* ============================================================
   StudyHub Solver — solve worksheets / past papers in the site and
   auto-mark them against the mark scheme (js/marker.js).
   Public API: window.StudySolver = { getQuiz(href), stats(href), open(href, title) }
   Data: window.QUIZ_DATA (worksheets), window.PASTPAPER_QUIZ (past papers, keyed by QP href)
   Storage: studyhub.attempts.v1 (results), studyhub.quizDraft.v1:<id> (unfinished attempts)
   ============================================================ */
(function () {
  "use strict";
  const M = window.Marker;
  const ATT_KEY = "studyhub.attempts.v1";
  const DRAFT_KEY = "studyhub.quizDraft.v1:";

  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  const jget = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
  const jset = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage full/unavailable */ } };
  const fmt = (n) => (Math.round(n * 100) / 100).toString();

  /* ---------- lookup ---------- */
  function decode(h) { try { return decodeURIComponent(h); } catch { return h; } }
  function getQuiz(href) {
    if (!href) return null;
    const h = decode(href);
    for (const q of Object.values(window.QUIZ_DATA || {})) if ((q.files || []).some((f) => f === href || f === h)) return q;
    const pp = window.PASTPAPER_QUIZ || {};
    return pp[href] || pp[h] || null;
  }

  /* ---------- attempts ---------- */
  const loadAtt = () => jget(ATT_KEY, {});
  function stats(href) { const q = getQuiz(href); return q ? loadAtt()[q.id] || null : null; }
  function recordAttempt(quiz, res, durationSec) {
    const all = loadAtt();
    const rec = all[quiz.id] || { best: 0, max: res.max, bestPct: 0, count: 0, history: [] };
    const pct = res.max ? res.total / res.max : 0;
    rec.history.unshift({ ts: Date.now(), awarded: res.awarded, selfAwarded: res.selfAwarded, total: res.total, max: res.max, durationSec });
    rec.history = rec.history.slice(0, 20);
    rec.count += 1; rec.max = res.max; rec.lastTs = Date.now();
    if (pct >= rec.bestPct) { rec.bestPct = pct; rec.best = res.total; }
    all[quiz.id] = rec; jset(ATT_KEY, all);
  }
  function updateLastAttempt(quiz, res) {
    const all = loadAtt(); const rec = all[quiz.id]; if (!rec || !rec.history.length) return;
    Object.assign(rec.history[0], { awarded: res.awarded, selfAwarded: res.selfAwarded, total: res.total });
    rec.bestPct = Math.max(...rec.history.map((h) => (h.max ? h.total / h.max : 0)));
    rec.best = Math.max(...rec.history.map((h) => h.total));
    jset(ATT_KEY, all);
  }

  /* ---------- overlay shell ---------- */
  let root, st = null, timerId = null;

  function build() {
    if (root) return;
    root = document.createElement("div");
    root.className = "sv-overlay"; root.id = "svOverlay"; root.setAttribute("aria-hidden", "true");
    root.innerHTML = `
      <div class="sv-window" role="dialog" aria-modal="true" aria-labelledby="svTitle">
        <header class="sv-top">
          <div class="sv-heading"><span class="sv-pill" id="svSubject"></span><h2 id="svTitle"></h2></div>
          <div class="sv-progress mono" id="svProgress" aria-live="polite"></div>
          <div class="sv-actions">
            <span class="sv-timer mono" id="svTimer" hidden>00:00</span>
            <button type="button" class="sv-btn" id="svTimerBtn" title="Show or hide the stopwatch">Timer</button>
            <button type="button" class="sv-btn" id="svPdfBtn" hidden>Show paper PDF</button>
            <button type="button" class="sv-btn" id="svHistBtn">History</button>
            <button type="button" class="sv-btn sv-primary" id="svSubmit">Submit &amp; mark</button>
            <button type="button" class="sv-btn sv-close" id="svClose" aria-label="Close">✕</button>
          </div>
        </header>
        <div class="sv-body">
          <nav class="sv-nav" id="svNav" aria-label="Questions"></nav>
          <section class="sv-pdfpane" id="svPdfPane" hidden><iframe id="svPdfFrame" title="Question paper PDF"></iframe></section>
          <main class="sv-sheet" id="svSheet"></main>
        </div>
        <div class="sv-modal" id="svModal" hidden><div class="sv-modal-card" id="svModalCard"></div></div>
      </div>`;
    document.body.appendChild(root);
    $("#svClose").addEventListener("click", close);
    $("#svSubmit").addEventListener("click", trySubmit);
    $("#svHistBtn").addEventListener("click", showHistory);
    $("#svTimerBtn").addEventListener("click", () => { const t = $("#svTimer"); t.hidden = !t.hidden; });
    $("#svPdfBtn").addEventListener("click", () => {
      const pane = $("#svPdfPane"); pane.hidden = !pane.hidden;
      $("#svPdfBtn").textContent = pane.hidden ? "Show paper PDF" : "Hide paper PDF";
      if (!pane.hidden && !$("#svPdfFrame").src.includes(st.pdf)) $("#svPdfFrame").src = st.pdf;
    });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && root.classList.contains("open")) { if (!$("#svModal").hidden) $("#svModal").hidden = true; else close(); } });
  }

  function modal(html) { $("#svModalCard").innerHTML = html; $("#svModal").hidden = false; return $("#svModalCard"); }
  function closeModal() { $("#svModal").hidden = true; }

  /* ---------- open / close ---------- */
  function open(href, title) {
    const quiz = getQuiz(href);
    if (!quiz) { if (window.showToast) window.showToast("No interactive version of this paper yet."); return; }
    build();
    const draft = jget(DRAFT_KEY + quiz.id, null);
    st = { quiz, resp: {}, overrides: {}, submitted: false, result: null, elapsed: 0, reviewOnly: false, revealed: new Set(),
           pdf: quiz.qpPdf || (quiz.files || [])[0] || "", restored: false };
    if (draft && draft.resp && Object.keys(draft.resp).length) {
      st.resp = draft.resp; st.elapsed = draft.elapsed || 0; st.revealed = new Set(draft.revealed || []); st.restored = true;
    }
    $("#svTitle").textContent = title || quiz.title;
    $("#svSubject").textContent = quiz.subject.replace(/-/g, " ");
    $("#svPdfBtn").hidden = !st.pdf; $("#svPdfPane").hidden = true; $("#svPdfBtn").textContent = "Show paper PDF"; $("#svPdfFrame").src = "about:blank";
    root.classList.add("open"); root.setAttribute("aria-hidden", "false"); document.body.classList.add("modal-open");
    renderSheet();
    startTimer();
  }

  function close() {
    stopTimer(); saveDraft();
    root.classList.remove("open"); root.setAttribute("aria-hidden", "true");
    if (!document.querySelector(".modal-overlay.open, .pdf-overlay.open")) document.body.classList.remove("modal-open");
    $("#svPdfFrame").src = "about:blank";
    document.dispatchEvent(new CustomEvent("studysolver:closed"));
    st = null;
  }

  function startTimer() {
    stopTimer();
    const tick = () => { if (!st || st.submitted) return; st.elapsed += 1; const m = Math.floor(st.elapsed / 60), s = st.elapsed % 60; $("#svTimer").textContent = String(m).padStart(2, "0") + ":" + String(s).padStart(2, "0"); };
    tick(); st.elapsed -= 1; tick();
    timerId = setInterval(tick, 1000);
  }
  function stopTimer() { if (timerId) clearInterval(timerId); timerId = null; }

  function saveDraft() {
    if (!st || st.submitted) return;
    const has = Object.keys(st.resp).length;
    if (!has) { try { localStorage.removeItem(DRAFT_KEY + st.quiz.id); } catch {} return; }
    jset(DRAFT_KEY + st.quiz.id, { resp: st.resp, elapsed: st.elapsed, revealed: [...st.revealed], ts: Date.now() });
  }
  let saveT = null;
  function changed() { updateProgress(); clearTimeout(saveT); saveT = setTimeout(saveDraft, 250); }

  /* ---------- answered? ---------- */
  function answered(part) {
    const r = st.resp[part.id];
    switch (part.type) {
      case "mcq": return !!r;
      case "multi": return Array.isArray(r) && r.length > 0;
      case "numeric": return !!(r && (r.answer || "").trim());
      case "table": return !!r && Object.values(r).some((v) => String(v).trim());
      case "graph": return !!(r && r.points && r.points.length);
      case "draw": case "selfmark": return !!(r && (r.confirmed || (r.strokes && r.strokes.length) || (r.note || "").trim()));
      default: return typeof r === "string" && r.trim().length > 0;
    }
  }
  function updateProgress() {
    const parts = M.flattenParts(st.quiz);
    const done = parts.filter((p) => answered(p.part)).length;
    const marks = parts.reduce((n, p) => n + p.part.marks, 0);
    $("#svProgress").textContent = st.submitted && st.result
      ? `Marked · ${fmt(st.result.total)} / ${st.result.max}`
      : `Answered ${done} / ${parts.length} · ${marks} marks`;
  }

  /* ---------- sheet ---------- */
  function renderSheet() {
    const q = st.quiz, sheet = $("#svSheet");
    const groups = q.groups.map((g, gi) => {
      const figs = (g.figures || []).map((f) => `<img class="sv-fig" src="${esc(f)}" alt="Figure for ${esc(g.title)}" loading="lazy">`).join("");
      return `<section class="sv-group" id="svg-${gi}" data-g="${gi}">
        <h3 class="sv-gtitle"><span>${esc(g.title)}</span>${g.declaredMarks ? `<span class="sv-gmarks mono">${g.declaredMarks} marks</span>` : ""}</h3>
        ${g.context ? `<div class="sv-context">${esc(g.context)}</div>` : ""}
        ${figs ? `<div class="sv-figs">${figs}</div>` : ""}
        ${g.parts.map((p) => `<div class="sv-part" id="svp-${esc(p.id)}" data-id="${esc(p.id)}" data-type="${p.type}">
            <div class="sv-phead"><span class="sv-ref mono">${esc(g.parts.length > 1 || !/^\d/.test(p.ref) ? p.ref : p.ref)}</span><span class="sv-marks mono">[${p.marks} mark${p.marks === 1 ? "" : "s"}]</span></div>
            <div class="sv-prompt">${esc(p.prompt)}</div>
            ${(p.figures || []).map((f) => `<img class="sv-fig" src="${esc(f)}" alt="" loading="lazy">`).join("")}
            <div class="sv-widget"></div>
            <div class="sv-feedback" hidden></div>
          </div>`).join("")}
      </section>`;
    }).join("");
    sheet.innerHTML = (st.restored ? `<div class="sv-banner" id="svRestored">Restored your unfinished attempt. <button type="button" class="sv-link" id="svFresh">Start fresh</button></div>` : "") +
      `<div id="svSummary"></div>` + groups;
    $("#svNav").innerHTML = q.groups.map((g, gi) => `<button type="button" class="sv-navpill mono" data-g="${gi}" title="${esc(g.title)}">${esc((g.title.match(/\d+/) || [gi + 1])[0])}</button>`).join("");
    $$(".sv-navpill").forEach((b) => b.addEventListener("click", () => $("#svg-" + b.dataset.g).scrollIntoView({ behavior: "smooth", block: "start" })));
    $("#svFresh")?.addEventListener("click", () => { try { localStorage.removeItem(DRAFT_KEY + q.id); } catch {} st.resp = {}; st.elapsed = 0; st.revealed = new Set(); st.restored = false; renderSheet(); });
    M.flattenParts(q).forEach(({ part }) => mountWidget(part, $("#svp-" + CSS.escape(part.id) + " .sv-widget")));
    $("#svSubmit").disabled = false; $("#svSubmit").textContent = "Submit & mark";
    updateProgress();
  }

  /* ---------- widgets ---------- */
  function mountWidget(part, host) {
    const set = (v) => { st.resp[part.id] = v; changed(); };
    const get = () => st.resp[part.id];
    switch (part.type) {
      case "mcq": {
        host.innerHTML = `<div class="sv-opts">${part.options.map((o) => `<label class="sv-opt"><input type="radio" name="mcq-${esc(part.id)}" value="${esc(o.key)}" ${get() === o.key ? "checked" : ""}><b class="mono">${esc(o.key)}</b><span>${esc(o.text)}</span></label>`).join("")}</div>`;
        $$("input", host).forEach((i) => i.addEventListener("change", () => set(i.value)));
        break;
      }
      case "multi": {
        const n = part.answer.keys.length;
        host.innerHTML = `<div class="sv-hint mono">Select ${n}</div><div class="sv-opts">${part.options.map((o) => `<label class="sv-opt"><input type="checkbox" value="${esc(o.key)}" ${(get() || []).includes(o.key) ? "checked" : ""}><b class="mono">${esc(o.key)}</b><span>${esc(o.text)}</span></label>`).join("")}</div>`;
        $$("input", host).forEach((i) => i.addEventListener("change", () => set($$("input:checked", host).map((x) => x.value))));
        break;
      }
      case "numeric": {
        const r = get() || {};
        const u = part.answer.units && part.answer.units[0];
        host.innerHTML = `<div class="sv-numrow"><input class="sv-input" type="text" inputmode="decimal" placeholder="Your answer" value="${esc(r.answer || "")}" aria-label="Answer">${u ? `<span class="sv-unit mono">${esc(u)}</span>` : ""}</div>
          <details class="sv-working" ${r.working ? "open" : ""}><summary>Show working (earns method marks if your answer is wrong)</summary><textarea class="sv-text" rows="3" placeholder="Write the formula and substitution…">${esc(r.working || "")}</textarea></details>`;
        const upd = () => set({ answer: $("input", host).value, working: $("textarea", host).value });
        $("input", host).addEventListener("input", upd); $("textarea", host).addEventListener("input", upd);
        break;
      }
      case "table": {
        const t = part.table, r = get() || {};
        host.innerHTML = `<div class="sv-tablewrap"><table class="sv-table"><thead><tr>${(t.headers || []).map((h) => `<th>${esc(h)}</th>`).join("")}</tr></thead><tbody>${
          t.rows.map((row, ri) => `<tr>${row.map((c, ci) => (c && typeof c === "object" && c.input)
            ? `<td><input class="sv-input" data-k="${ri},${ci}" type="text" value="${esc(r[ri + "," + ci] || "")}" aria-label="Row ${ri + 1} column ${ci + 1}"></td>`
            : `<td>${esc(c)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
        $$("input", host).forEach((i) => i.addEventListener("input", () => { const o = Object.assign({}, get() || {}); o[i.dataset.k] = i.value; set(o); }));
        break;
      }
      case "graph": mountGraph(part, host, set, get); break;
      case "draw": mountDraw(part, host, set, get); break;
      case "selfmark": mountSelf(part, host, set, get, false); break;
      default: {
        host.innerHTML = `<textarea class="sv-text" rows="${Math.min(9, 2 + part.marks)}" placeholder="Type your answer…">${esc(get() || "")}</textarea>`;
        $("textarea", host).addEventListener("input", (e) => set(e.target.value));
      }
    }
  }

  /* ----- self-mark checklist (selfmark + under draw) ----- */
  function selfChecklist(part, host, get, set, locked) {
    const r = get() || {}; const pts = part.answer.points;
    host.innerHTML = `<div class="sv-self"><div class="sv-hint">Tick every mark-scheme point your answer achieves:</div>${pts.map((p, i) =>
      `<label class="sv-opt sv-selfopt"><input type="checkbox" data-i="${i}" ${(r.checked || [])[i] ? "checked" : ""}><span>${esc(p.label || p.alts[0])} <em class="mono">(${p.marks == null ? 1 : p.marks})</em></span></label>`).join("")}</div>`;
    $$("input", host).forEach((cb) => cb.addEventListener("change", () => {
      const cur = Object.assign({}, get() || {});
      cur.checked = pts.map((_, i) => !!$(`input[data-i="${i}"]`, host).checked); cur.confirmed = true; set(cur);
    }));
  }
  function mountSelf(part, host, set, get) {
    const r = get() || {};
    host.innerHTML = `<textarea class="sv-text" rows="4" placeholder="Write or describe your answer / working here…">${esc(r.note || "")}</textarea>
      <button type="button" class="sv-btn sv-reveal">${st.revealed.has(part.id) || r.confirmed ? "Mark-scheme points" : "Check against mark scheme"}</button><div class="sv-selfbox"></div>`;
    const box = $(".sv-selfbox", host);
    const showList = () => { st.revealed.add(part.id); selfChecklist(part, box, get, set); };
    if (st.revealed.has(part.id) || r.confirmed) showList();
    $("textarea", host).addEventListener("input", (e) => { const cur = Object.assign({}, get() || {}); cur.note = e.target.value; set(cur); });
    $(".sv-reveal", host).addEventListener("click", showList);
  }

  /* ----- graph plotter ----- */
  function niceCeil(v) { if (!isFinite(v) || v <= 0) return 10; const m = Math.pow(10, Math.floor(Math.log10(v))); return Math.ceil(v / m) * m; }
  function mountGraph(part, host, set, get) {
    const g = part.graph, exp = g.expected;
    const saved = get() || {};
    const xs = exp.map((p) => p[0]), ys = exp.map((p) => p[1]);
    const def = g.defaultAxis || {
      xmin: Math.min(0, Math.floor(Math.min(...xs))), xmax: niceCeil(Math.max(...xs) * 3),
      ymin: Math.min(0, Math.floor(Math.min(...ys))), ymax: niceCeil(Math.max(...ys) * 3) };
    const S = { axis: saved.axis || def, points: (saved.points || []).slice(), segments: (saved.segments || []).slice(),
                xLabel: saved.xLabel || "", yLabel: saved.yLabel || "", mode: "plot", pick: null, lineBuf: [] };
    const W = 560, H = 380, L = 58, R = 18, T = 14, B = 46;
    const id = esc(part.id);
    host.innerHTML = `
      <div class="sv-graph">
        <div class="sv-gctl">
          <label>X label <input class="sv-input sv-sm" data-f="xLabel" value="${esc(S.xLabel)}" placeholder="e.g. Time (months)"></label>
          <label>Y label <input class="sv-input sv-sm" data-f="yLabel" value="${esc(S.yLabel)}" placeholder="e.g. Mass (g)"></label>
        </div>
        <div class="sv-gctl sv-axes mono">
          <span>x:</span><input class="sv-input sv-xs" data-a="xmin" type="number" step="any" value="${S.axis.xmin}"><span>to</span><input class="sv-input sv-xs" data-a="xmax" type="number" step="any" value="${S.axis.xmax}">
          <span>y:</span><input class="sv-input sv-xs" data-a="ymin" type="number" step="any" value="${S.axis.ymin}"><span>to</span><input class="sv-input sv-xs" data-a="ymax" type="number" step="any" value="${S.axis.ymax}">
        </div>
        <div class="sv-gtools">
          ${[["plot", "Plot point ×"], ["join", "Join two points"], ["line", "Draw straight line"], ["erase", "Erase point"]].map(([m, l]) => `<button type="button" class="sv-tool ${m === "plot" ? "on" : ""}" data-m="${m}">${l}</button>`).join("")}
          <button type="button" class="sv-tool" data-m="undo">Undo</button><button type="button" class="sv-tool" data-m="clear">Clear</button>
          <span class="sv-readout mono" id="rd-${id}">x, y</span>
        </div>
        <canvas class="sv-canvas" width="${W}" height="${H}" aria-label="Graph plotting area for ${id}"></canvas>
        <div class="sv-hint">Set the axis range first — choose a scale that makes your data fill more than half the grid. Then plot, join and label.</div>
      </div>`;
    const cv = $("canvas", host), ctx = cv.getContext("2d");
    const ax = () => S.axis;
    const px = (x) => L + ((x - ax().xmin) / ((ax().xmax - ax().xmin) || 1)) * (W - L - R);
    const py = (y) => H - B - ((y - ax().ymin) / ((ax().ymax - ax().ymin) || 1)) * (H - T - B);
    const dx = (X) => ax().xmin + ((X - L) / (W - L - R)) * (ax().xmax - ax().xmin);
    const dy = (Y) => ax().ymin + ((H - B - Y) / (H - T - B)) * (ax().ymax - ax().ymin);
    const num = (v) => (Math.abs(v) >= 1000 || (Math.abs(v) < 0.01 && v !== 0)) ? v.toExponential(1) : String(Math.round(v * 1000) / 1000);
    function draw() {
      ctx.clearRect(0, 0, W, H); ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, W, H);
      ctx.lineWidth = 1; ctx.font = "11px 'JetBrains Mono', monospace"; ctx.fillStyle = "#333"; ctx.textAlign = "center";
      for (let i = 0; i <= 10; i++) {
        const X = L + (i / 10) * (W - L - R), Y = H - B - (i / 10) * (H - T - B);
        ctx.strokeStyle = i % 5 === 0 ? "#999" : "#ddd"; ctx.beginPath(); ctx.moveTo(X, T); ctx.lineTo(X, H - B); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(L, Y); ctx.lineTo(W - R, Y); ctx.stroke();
        ctx.fillText(num(ax().xmin + (i / 10) * (ax().xmax - ax().xmin)), X, H - B + 14);
        ctx.textAlign = "right"; ctx.fillText(num(ax().ymin + (i / 10) * (ax().ymax - ax().ymin)), L - 6, Y + 4); ctx.textAlign = "center";
      }
      ctx.strokeStyle = "#111"; ctx.lineWidth = 2; ctx.strokeRect(L, T, W - L - R, H - T - B);
      ctx.fillStyle = "#111"; ctx.font = "12px 'DM Sans', sans-serif";
      ctx.fillText(S.xLabel || "x-axis label", L + (W - L - R) / 2, H - 8);
      ctx.save(); ctx.translate(14, T + (H - T - B) / 2); ctx.rotate(-Math.PI / 2); ctx.fillText(S.yLabel || "y-axis label", 0, 0); ctx.restore();
      ctx.lineWidth = 2; ctx.strokeStyle = "#2563eb";
      S.segments.forEach(([a, b]) => { const p = S.points[a], q = S.points[b]; if (!p || !q) return; ctx.beginPath(); ctx.moveTo(px(p.x), py(p.y)); ctx.lineTo(px(q.x), py(q.y)); ctx.stroke(); });
      S.points.forEach((p, i) => {
        const X = px(p.x), Y = py(p.y), sel = S.pick === i || S.lineBuf.includes(i);
        ctx.strokeStyle = sel ? "#e11d48" : "#111"; ctx.lineWidth = 2; ctx.beginPath();
        ctx.moveTo(X - 5, Y - 5); ctx.lineTo(X + 5, Y + 5); ctx.moveTo(X + 5, Y - 5); ctx.lineTo(X - 5, Y + 5); ctx.stroke();
      });
      if (st && st.submitted) {
        ctx.strokeStyle = "#059669"; ctx.lineWidth = 2;
        exp.forEach(([x, y]) => { ctx.beginPath(); ctx.arc(px(x), py(y), 9, 0, 7); ctx.stroke(); });
      }
    }
    const save = () => set({ points: S.points, segments: S.segments, axis: S.axis, xLabel: S.xLabel, yLabel: S.yLabel });
    const near = (X, Y) => { let best = -1, bd = 14; S.points.forEach((p, i) => { const d = Math.hypot(px(p.x) - X, py(p.y) - Y); if (d < bd) { bd = d; best = i; } }); return best; };
    const evt = (e) => { const r = cv.getBoundingClientRect(); return [((e.clientX - r.left) * W) / r.width, ((e.clientY - r.top) * H) / r.height]; };
    const rnd = (v, range) => { const d = Math.pow(10, Math.floor(Math.log10(Math.abs(range) || 1)) - 3); return Math.round(v / d) * d; };
    cv.addEventListener("mousemove", (e) => { const [X, Y] = evt(e); $(".sv-readout", host).textContent = `${num(dx(X))}, ${num(dy(Y))}`; });
    cv.addEventListener("click", (e) => {
      if (st.submitted) return;
      const [X, Y] = evt(e);
      if (X < L || X > W - R || Y < T || Y > H - B) return;
      const pt = { x: rnd(dx(X), ax().xmax - ax().xmin), y: rnd(dy(Y), ax().ymax - ax().ymin) };
      if (S.mode === "plot") S.points.push(pt);
      else if (S.mode === "join") {
        const i = near(X, Y); if (i < 0) return;
        if (S.pick == null) S.pick = i; else { if (S.pick !== i && !S.segments.some(([a, b]) => (a === S.pick && b === i) || (a === i && b === S.pick))) S.segments.push([S.pick, i]); S.pick = null; }
      } else if (S.mode === "line") {
        S.points.push(pt); S.lineBuf.push(S.points.length - 1);
        if (S.lineBuf.length === 2) { S.segments.push([S.lineBuf[0], S.lineBuf[1]]); S.lineBuf = []; }
      } else if (S.mode === "erase") {
        const i = near(X, Y); if (i < 0) return;
        S.points.splice(i, 1);
        S.segments = S.segments.filter(([a, b]) => a !== i && b !== i).map(([a, b]) => [a > i ? a - 1 : a, b > i ? b - 1 : b]);
      }
      save(); draw();
    });
    $$(".sv-tool", host).forEach((b) => b.addEventListener("click", () => {
      if (st.submitted) return;
      const m = b.dataset.m;
      if (m === "undo") { if (S.segments.length && S.mode !== "plot") S.segments.pop(); else S.points.pop(); S.segments = S.segments.filter(([a, c]) => S.points[a] && S.points[c]); S.pick = null; S.lineBuf = []; save(); draw(); return; }
      if (m === "clear") { S.points = []; S.segments = []; S.pick = null; S.lineBuf = []; save(); draw(); return; }
      S.mode = m; S.pick = null; S.lineBuf = []; $$(".sv-tool", host).forEach((x) => x.classList.toggle("on", x === b)); draw();
    }));
    $$("[data-f]", host).forEach((i) => i.addEventListener("input", () => { S[i.dataset.f] = i.value; save(); draw(); }));
    $$("[data-a]", host).forEach((i) => i.addEventListener("input", () => { const v = parseFloat(i.value); if (isFinite(v)) { S.axis[i.dataset.a] = v; save(); draw(); } }));
    host._redraw = draw; draw();
  }

  /* ----- drawing pad ----- */
  function mountDraw(part, host, set, get) {
    const saved = get() || {};
    const strokes = (saved.strokes || []).slice();
    const fig = (part.figures || [])[0];
    const W = 560, H = 340;
    host.innerHTML = `
      <div class="sv-draw">
        <div class="sv-gtools">
          <button type="button" class="sv-tool on" data-t="pen">Pen</button><button type="button" class="sv-tool" data-t="erase">Eraser</button>
          <input type="color" class="sv-color" value="#111111" aria-label="Pen colour">
          <select class="sv-size" aria-label="Pen size"><option value="2">Thin</option><option value="4" selected>Medium</option><option value="8">Thick</option></select>
          <button type="button" class="sv-tool" data-t="undo">Undo</button><button type="button" class="sv-tool" data-t="clear">Clear</button>
          <button type="button" class="sv-btn sv-ai">Check with AI</button>
        </div>
        <div class="sv-canvaswrap" style="aspect-ratio:${W}/${H}">${fig ? `<img src="${esc(fig)}" alt="" draggable="false">` : ""}<canvas width="${W}" height="${H}" aria-label="Drawing area"></canvas></div>
        <div class="sv-aimsg mono" hidden></div>
        <div class="sv-hint">Draw or label your answer, then tick the mark-scheme points it achieves. Drawings are marked by you against the mark scheme (or AI, if available).</div>
        <div class="sv-selfbox"></div>
      </div>`;
    const cv = $("canvas", host), ctx = cv.getContext("2d");
    let tool = "pen", drawing = null;
    const paint = (s) => {
      ctx.save(); ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.lineWidth = s.w; ctx.strokeStyle = s.c;
      ctx.globalCompositeOperation = s.m === "erase" ? "destination-out" : "source-over";
      ctx.beginPath(); s.pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      if (s.pts.length === 1) ctx.lineTo(s.pts[0][0] + 0.1, s.pts[0][1]); ctx.stroke(); ctx.restore();
    };
    const redraw = () => { ctx.clearRect(0, 0, W, H); strokes.forEach(paint); };
    const persist = () => { const cur = Object.assign({}, get() || {}); cur.strokes = strokes; set(cur); };
    const pos = (e) => { const r = cv.getBoundingClientRect(); return [Math.round(((e.clientX - r.left) * W) / r.width), Math.round(((e.clientY - r.top) * H) / r.height)]; };
    cv.style.touchAction = "none";
    cv.addEventListener("pointerdown", (e) => { if (st.submitted) return; cv.setPointerCapture(e.pointerId); drawing = { m: tool, c: $(".sv-color", host).value, w: +$(".sv-size", host).value * (tool === "erase" ? 3 : 1), pts: [pos(e)] }; strokes.push(drawing); redraw(); });
    cv.addEventListener("pointermove", (e) => { if (!drawing) return; drawing.pts.push(pos(e)); redraw(); });
    const end = () => { if (drawing) { drawing = null; persist(); } };
    cv.addEventListener("pointerup", end); cv.addEventListener("pointercancel", end);
    $$(".sv-tool", host).forEach((b) => b.addEventListener("click", () => {
      const t = b.dataset.t;
      if (t === "undo") { strokes.pop(); redraw(); persist(); return; }
      if (t === "clear") { strokes.length = 0; redraw(); persist(); return; }
      tool = t; $$(".sv-tool[data-t=pen],.sv-tool[data-t=erase]", host).forEach((x) => x.classList.toggle("on", x === b));
    }));
    const box = $(".sv-selfbox", host);
    selfChecklist(part, box, get, (v) => { v.strokes = strokes; set(v); });
    st.revealed.add(part.id);
    redraw();
    const cfg = window.STUDYHUB_AI;
    const aiBtn = $(".sv-ai", host), msg = $(".sv-aimsg", host);
    if (!(cfg && cfg.url && cfg.key)) { aiBtn.disabled = true; aiBtn.title = "AI checking isn't configured on this site — tick the points yourself."; }
    aiBtn.addEventListener("click", async () => {
      msg.hidden = false; msg.textContent = "Asking the AI to check your drawing…";
      try {
        const tmp = document.createElement("canvas"); tmp.width = W; tmp.height = H; const t = tmp.getContext("2d");
        t.fillStyle = "#fff"; t.fillRect(0, 0, W, H);
        const img = $("img", host); if (img && img.complete) { const s = Math.min(W / img.naturalWidth, H / img.naturalHeight); t.drawImage(img, (W - img.naturalWidth * s) / 2, (H - img.naturalHeight * s) / 2, img.naturalWidth * s, img.naturalHeight * s); }
        t.drawImage(cv, 0, 0);
        const pts = part.answer.points.map((p, i) => `${i}: ${p.label || p.alts[0]}`).join("\n");
        const r = await fetch(cfg.url, { method: "POST", headers: { Authorization: "Bearer " + cfg.key, "Content-Type": "application/json" },
          body: JSON.stringify({ model: cfg.model, temperature: 0, messages: [
            { role: "system", content: 'You are a strict exam marker. Reply ONLY with JSON: {"matched":[indices of mark points clearly achieved],"comment":"one short sentence"}.' },
            { role: "user", content: [{ type: "text", text: `Question: ${part.prompt}\nMark-scheme points:\n${pts}` }, { type: "image_url", image_url: { url: tmp.toDataURL("image/png") } }] }] }) });
        if (!r.ok) throw new Error("HTTP " + r.status);
        const j = await r.json(); const txt = (j.choices?.[0]?.message?.content || "").replace(/```json|```/g, "").trim();
        const out = JSON.parse(txt.slice(txt.indexOf("{"), txt.lastIndexOf("}") + 1));
        const cur = Object.assign({}, get() || {}); cur.checked = part.answer.points.map((_, i) => (out.matched || []).includes(i)); cur.confirmed = true; cur.strokes = strokes; set(cur);
        selfChecklist(part, box, get, (v) => { v.strokes = strokes; set(v); });
        msg.textContent = "AI suggestion applied (you can change the ticks): " + (out.comment || "");
      } catch (err) { msg.textContent = "AI check unavailable (" + err.message + ") — tick the mark-scheme points your drawing covers."; }
    });
  }

  /* ---------- submit ---------- */
  function selfPending() {
    return M.flattenParts(st.quiz).filter(({ part }) => (part.type === "draw" || part.type === "selfmark") && !(st.resp[part.id] && st.resp[part.id].confirmed));
  }
  function trySubmit() {
    if (!st || st.submitted) return;
    const pending = selfPending();
    const blanks = M.flattenParts(st.quiz).filter(({ part }) => !answered(part) && part.type !== "draw" && part.type !== "selfmark");
    if (pending.length || blanks.length) {
      const card = modal(`<h3>Submit now?</h3>
        ${blanks.length ? `<p>${blanks.length} question part${blanks.length === 1 ? " is" : "s are"} unanswered and will score 0.</p>` : ""}
        ${pending.length ? `<p>${pending.length} drawing / self-mark part${pending.length === 1 ? " hasn't" : "s haven't"} been checked against the mark scheme yet (they score 0 until you tick the points you achieved).</p>` : ""}
        <div class="sv-modal-actions"><button type="button" class="sv-btn" id="svBack">Go back</button><button type="button" class="sv-btn sv-primary" id="svGo">Submit anyway</button></div>`);
      $("#svBack", card).addEventListener("click", closeModal);
      $("#svGo", card).addEventListener("click", () => { closeModal(); submit(); });
      return;
    }
    submit();
  }
  function submit() {
    st.submitted = true; stopTimer();
    st.result = M.markQuiz(st.quiz, st.resp, st.overrides);
    try { localStorage.removeItem(DRAFT_KEY + st.quiz.id); } catch {}
    recordAttempt(st.quiz, st.result, st.elapsed);
    if (typeof window.markStreak === "function") { try { window.markStreak(); } catch {} }
    $$(".sv-widget input, .sv-widget textarea, .sv-widget select, .sv-widget button").forEach((el) => { if (!el.classList.contains("sv-keep")) el.disabled = true; });
    $$(".sv-widget").forEach((w) => w._redraw && w._redraw());
    renderResults();
    $("#svSubmit").disabled = true; $("#svSubmit").textContent = "Marked";
    $("#svSheet").scrollTo({ top: 0, behavior: "smooth" });
    document.dispatchEvent(new CustomEvent("studysolver:submitted", { detail: { id: st.quiz.id } }));
  }

  /* ---------- results ---------- */
  function renderResults() {
    const res = st.result, q = st.quiz;
    const pct = res.max ? Math.round((res.total / res.max) * 100) : 0;
    const mm = Math.floor(st.elapsed / 60), ss = st.elapsed % 60;
    $("#svSummary").innerHTML = `<div class="sv-summary ${pct >= 70 ? "good" : pct >= 40 ? "mid" : "low"}">
      <div class="sv-score"><b>${fmt(res.total)}</b><span>/ ${res.max}</span><em class="mono">${pct}%</em></div>
      <div class="sv-bar"><i style="width:${pct}%"></i></div>
      <div class="sv-sub mono">${fmt(res.awarded)} auto-marked${res.selfAwarded ? ` + ${fmt(res.selfAwarded)} self-awarded` : ""} · time ${mm}m ${String(ss).padStart(2, "0")}s</div>
      <div class="sv-sumactions">
        <button type="button" class="sv-btn sv-primary" id="svRetry">Retry</button>
        <button type="button" class="sv-btn" id="svMistakes">Review mistakes only</button>
        ${q.msPdf ? `<a class="sv-btn" href="${esc(q.msPdf)}" target="_blank" rel="noopener">Official mark scheme PDF</a>` : ""}
        <button type="button" class="sv-btn" id="svHist2">History</button>
      </div></div>`;
    $("#svRetry").addEventListener("click", () => { try { localStorage.removeItem(DRAFT_KEY + q.id); } catch {} st.resp = {}; st.overrides = {}; st.submitted = false; st.result = null; st.elapsed = 0; st.revealed = new Set(); st.restored = false; renderSheet(); startTimer(); $("#svSheet").scrollTo({ top: 0 }); });
    $("#svMistakes").addEventListener("click", () => { st.reviewOnly = !st.reviewOnly; $("#svMistakes").textContent = st.reviewOnly ? "Show all questions" : "Review mistakes only"; applyFilter(); });
    $("#svHist2").addEventListener("click", showHistory);
    res.rows.forEach((row) => paintFeedback(row));
    paintNav(); applyFilter(); updateProgress();
  }

  function rowFor(id) { return st.result.rows.find((r) => r.partId === id); }
  function paintFeedback(row) {
    const part = M.flattenParts(st.quiz).find((x) => x.part.id === row.partId).part;
    const el = $("#svp-" + CSS.escape(row.partId)), fb = $(".sv-feedback", el);
    const r = row.result, full = row.final >= part.marks, none = row.final <= 0;
    el.classList.remove("full", "part", "zero"); el.classList.add(full ? "full" : none ? "zero" : "part");
    const canOverride = !["mcq", "multi", "draw", "selfmark", "graph"].includes(part.type) && row.auto < part.marks;
    fb.hidden = false;
    fb.innerHTML = `
      <div class="sv-fbhead"><span class="sv-chip ${full ? "ok" : none ? "no" : "mid"}">${fmt(row.final)} / ${part.marks}</span>${row.overridden ? `<span class="sv-chip self">self-awarded</span>` : ""}${r.note ? `<span class="sv-note">${esc(r.note)}</span>` : ""}</div>
      ${r.matched.length ? `<ul class="sv-pts ok">${r.matched.map((m) => `<li>✓ ${esc(m)}</li>`).join("")}</ul>` : ""}
      ${r.missed.length && !full ? `<ul class="sv-pts no">${r.missed.map((m) => `<li>✗ ${esc(m)}</li>`).join("")}</ul>` : ""}
      <details class="sv-scheme" ${full ? "" : "open"}><summary>Mark scheme</summary><pre>${esc(part.scheme || "")}</pre></details>
      ${canOverride ? `<button type="button" class="sv-btn sv-keep sv-override">${row.overridden ? "Undo self-award" : "I disagree — award myself full marks"}</button>` : ""}`;
    $(".sv-override", fb)?.addEventListener("click", () => {
      if (st.overrides[row.partId] != null) delete st.overrides[row.partId]; else st.overrides[row.partId] = part.marks;
      st.result = M.markQuiz(st.quiz, st.resp, st.overrides);
      updateLastAttempt(st.quiz, st.result);
      renderResults();
    });
  }
  function paintNav() {
    $$(".sv-navpill").forEach((b) => {
      const g = st.quiz.groups[+b.dataset.g];
      const rows = st.result.rows.filter((r) => r.groupId === g.id);
      const got = rows.reduce((n, r) => n + r.final, 0), max = rows.reduce((n, r) => n + r.marks, 0);
      b.classList.remove("full", "part", "zero"); b.classList.add(got >= max ? "full" : got <= 0 ? "zero" : "part");
      b.title = `${g.title}: ${fmt(got)}/${max}`;
    });
  }
  function applyFilter() {
    $$(".sv-part").forEach((el) => { const row = rowFor(el.dataset.id); el.hidden = !!(st.reviewOnly && row && row.final >= row.marks); });
    $$(".sv-group").forEach((g) => { g.hidden = $$(".sv-part", g).every((p) => p.hidden); });
  }

  /* ---------- history ---------- */
  function showHistory() {
    const rec = st && loadAtt()[st.quiz.id];
    const rows = rec ? rec.history : [];
    const card = modal(`<h3>Attempt history</h3>${rows.length ? `<p class="mono">Best ${fmt(rec.best)} / ${rec.max} (${Math.round(rec.bestPct * 100)}%) · ${rec.count} attempt${rec.count === 1 ? "" : "s"}</p>
      <table class="sv-table"><thead><tr><th>Date</th><th>Score</th><th>%</th><th>Time</th></tr></thead><tbody>${rows.map((h) =>
        `<tr><td>${new Date(h.ts).toLocaleString()}</td><td>${fmt(h.total)} / ${h.max}${h.selfAwarded ? ` <em>(${fmt(h.selfAwarded)} self)</em>` : ""}</td><td>${h.max ? Math.round((h.total / h.max) * 100) : 0}%</td><td>${Math.floor(h.durationSec / 60)}m ${String(h.durationSec % 60).padStart(2, "0")}s</td></tr>`).join("")}</tbody></table>` : "<p>No attempts yet — submit this paper to record a score.</p>"}
      <div class="sv-modal-actions"><button type="button" class="sv-btn sv-primary" id="svHClose">Close</button></div>`);
    $("#svHClose", card).addEventListener("click", closeModal);
  }

  window.StudySolver = { getQuiz, stats, open };
})();
