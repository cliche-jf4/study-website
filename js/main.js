/* ============================================================
   StudyHub v3 — interactions (vanilla, no build step)
   • All counts rendered here are computed from js/data.js
   • Upload timestamps come from js/manifest.js (real mtimes)
   • Persistent student state lives in localStorage:
       studyhub.pins.v1    pinned subjects
       studyhub.status.v1  chapter progress (review / mastered)
       studyhub.dates.v1   real study-activity days (streak)
       studyhub.view.v1    filter + view mode
   ============================================================ */

/* ============================================================
   ICONS — consistent 24px line SVG set (no emoji as UI icons)
   ============================================================ */
const ICONS = {
  biology: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a9 9 0 0 0-6 3 4.5 4.5 0 0 0 3 7.5h1.5M12 3a9 9 0 0 1 6 3 4.5 4.5 0 0 1-3 7.5h-1.5M4.5 19.5h15M9 19.5v-6M15 19.5v-6M10 8h4M10 11h4"/></svg>',
  chemistry: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M10 3h4M11 3v6l-4.6 8.2A2.4 2.4 0 0 0 8.6 21h6.8a2.4 2.4 0 0 0 2.2-3.8L13 9V3M8 15h8"/></svg>',
  maths: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20 12 5l8 15H4z"/><path d="M9.5 20v-4.5M4.8 14.5 19.2 14.5" stroke-width="1.4"/></svg>',
  "mathematics-b": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20 12 5l8 15H4z"/><path d="M9.5 20v-4.5M4.8 14.5 19.2 14.5" stroke-width="1.4"/></svg>',
  "further-pure-maths": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20 12 5l8 15H4z"/><path d="M9.5 20v-4.5M4.8 14.5 19.2 14.5" stroke-width="1.4"/></svg>',
  physics: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><circle cx="12" cy="12" r="1.6" fill="currentColor" stroke="none"/><ellipse cx="12" cy="12" rx="9" ry="3.6"/><ellipse cx="12" cy="12" rx="9" ry="3.6" transform="rotate(60 12 12)"/><ellipse cx="12" cy="12" rx="9" ry="3.6" transform="rotate(120 12 12)"/></svg>',
  notes: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3h9l4 4v13a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z"/><path d="M15 3v4h4M9 12h6M9 16h6"/></svg>',
  customNotes: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3h9l4 4v13a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z"/><path d="M15 3v4h4"/><path d="M11 11.5l1 2.2 2.2 1-2.2 1-1 2.2-1-2.2-2.2-1 2.2-1 1-2.2z"/></svg>',
  solved: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M3 8.5 6 6l3.5 5L17 4"/></svg>',
  blank: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M17 3l4 4L8.5 19.5 4 20l.5-4.5L17 3z"/><path d="M14 6l4 4"/></svg>',
  yearwise: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4M8 14h3"/></svg>',
  custom: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3 3 8l9 5 9-5-9-5z"/><path d="M3 13l9 5 9-5"/></svg>',
  flashcards: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M13 2 4 14h6l-1 8 9-12h-6l1-8z"/></svg>',
  videos: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M10 9.2 16 12l-6 2.8V9.2z" fill="currentColor" stroke="none"/></svg>',
  chevron: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 4l4 4-4 4"/></svg>',
  arrow: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 8h9M8 3l5 5-5 5"/></svg>',
  /* v3 additions */
  star: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"><path d="M8 1.8l1.9 3.9 4.2.6-3 3 .7 4.2L8 11.5l-3.8 2 .7-4.2-3-3 4.2-.6L8 1.8z"/></svg>',
  gridIco: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="2" y="2" width="5" height="5" rx="1.4"/><rect x="9" y="2" width="5" height="5" rx="1.4"/><rect x="2" y="9" width="5" height="5" rx="1.4"/><rect x="9" y="9" width="5" height="5" rx="1.4"/></svg>',
  listRows: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M3 4h10M3 8h10M3 12h6"/></svg>',
  circle: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="8" cy="8" r="5.5"/></svg>',
  half: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M8 2.5v11M8 2.5a5.5 5.5 0 0 1 0 11"/></svg>',
  check: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 8.5 6.5 12 13 4.5"/></svg>',
  clock: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><circle cx="8" cy="8" r="5.8"/><path d="M8 4.6V8l2.3 1.6"/></svg>',
  flame: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"><path d="M8 1.6c.4 2.6 3 3.7 3 6.4a3.9 3.9 0 1 1-7.8 0c0-1.6.7-2.7 1.6-3.8.4 1 .8 1.5 1.7 2.1C6.9 4.5 7.3 3 8 1.6z"/></svg>',
  tabs: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4"><rect x="2" y="4" width="9" height="9" rx="1.6"/><path d="M5.5 4V3a1 1 0 0 1 1-1H13a1 1 0 0 1 1 1v6.5"/></svg>',
  music: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M6 12.6V3.8L14 2v8.6"/><ellipse cx="4.2" cy="12.6" rx="1.9" ry="1.7"/><ellipse cx="12.2" cy="10.6" rx="1.9" ry="1.7"/></svg>',
  play: '<svg viewBox="0 0 16 16" fill="currentColor" stroke="none"><path d="M5 3.2v9.6L12.5 8 5 3.2z"/></svg>',
  pause: '<svg viewBox="0 0 16 16" fill="currentColor" stroke="none"><rect x="4" y="3" width="2.8" height="10" rx="1"/><rect x="9.2" y="3" width="2.8" height="10" rx="1"/></svg>',
  question: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"><circle cx="8" cy="8" r="6"/><path d="M6.2 6.2A1.9 1.9 0 1 1 8 8.6v1"/><circle cx="8" cy="11.4" r=".4" fill="currentColor" stroke="none"/></svg>',
  x: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 4l8 8M12 4l-8 8"/></svg>',
  bulb: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18h6M10 22h4M12 2a7 7 0 0 0-4 12.7c.7.6 1 1.3 1 2.3h6c0-1 .3-1.7 1-2.3A7 7 0 0 0 12 2z"/></svg>',
  spark: '<svg viewBox="0 0 20 20" fill="currentColor" stroke="none"><path d="M10 1.5l1.9 5.1 5.1 1.9-5.1 1.9-1.9 5.1-1.9-5.1L3 8.5l5.1-1.9L10 1.5z"/><path d="M15.5 13l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8.8-2.2z"/></svg>',
};

/* ============================================================
   STORES + HELPERS
   ============================================================ */
const prefersReduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const META = window.FILE_META || {};

function escapeHtml(str) {
  return str.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}
function loadStore(key, fallback) {
  try { const v = JSON.parse(localStorage.getItem(key)); return v == null ? fallback : v; } catch { return fallback; }
}
function saveStore(key, val) { try { localStorage.setItem(key, JSON.stringify(val)); } catch { /* private mode */ } }

const PINS_KEY = "studyhub.pins.v1";
const ST_KEY  = "studyhub.status.v1";
const DATES_KEY = "studyhub.dates.v1";
const VIEW_KEY  = "studyhub.view.v1";
let PINS   = loadStore(PINS_KEY, []);
let STATUS = loadStore(ST_KEY, {});
let DATES  = loadStore(DATES_KEY, []);
let VIEW   = loadStore(VIEW_KEY, { filter: "all", view: "grid" });
if (!Array.isArray(PINS)) PINS = [];
if (typeof STATUS !== "object" || !STATUS) STATUS = {};
if (!Array.isArray(DATES)) DATES = [];
if (typeof VIEW !== "object" || !VIEW) VIEW = { filter: "all", view: "grid" };

function timeAgo(ms) {
  if (!ms) return "upload time not indexed";
  const s = Math.floor((Date.now() - ms) / 1000);
  if (s < 90) return "just now";
  const m = Math.floor(s / 60); if (m < 90) return `${m} min ago`;
  const h = Math.floor(m / 60); if (h < 36) return h === 1 ? "1 hr ago" : `${h} hrs ago`;
  const d = Math.floor(h / 24); if (d < 45) return d === 1 ? "1 day ago" : `${d} days ago`;
  const mo = Math.floor(d / 30.4); if (mo < 18) return mo <= 1 ? "1 mo ago" : `${mo} mo ago`;
  const y = Math.floor(d / 365); return y <= 1 ? "1 yr ago" : `${y} yrs ago`;
}
const dayKey = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

function markStreak() {
  const k = dayKey();
  if (!DATES.includes(k)) {
    DATES = [...DATES, k].sort();
    saveStore(DATES_KEY, DATES);
  }
  refreshStreak();
}

/* ============================================================
   LIVE LIBRARY AGGREGATES — every number on screen comes from here
   ============================================================ */
function papersFor(subject, resourceKey) {
  return (resourceKey === "custom" ? subject.customPapers : subject.yearwisePapers) || [];
}
function filesIn(subject, resourceKey) {
  if (resourceKey === "yearwise" || resourceKey === "custom") {
    return papersFor(subject, resourceKey).reduce(
      (n, p) => n + (p.qp ? 1 : 0) + (p.ms ? 1 : 0) + (p.er ? 1 : 0),
      0
    );
  }
  if (!subject.fileLinks || !subject.fileLinks[resourceKey]) return 0;
  return subject.fileLinks[resourceKey].reduce((n, arr) => n + (arr ? arr.length : 0), 0);
}
const LIB = {
  subjects: SUBJECTS.length,
  chapters: SUBJECTS.reduce((n, s) => n + s.chapters.length, 0),
  files: SUBJECTS.reduce((n, s) => n + RESOURCES.reduce((m, r) => m + filesIn(s, r.key), 0), 0),
  filesPerResource: Object.fromEntries(RESOURCES.map((r) => [
    r.key, SUBJECTS.reduce((n, s) => n + filesIn(s, r.key), 0),
  ])),
};
const totalFiles = (s) => RESOURCES.reduce((n, r) => n + filesIn(s, r.key), 0);
/* newest real upload touching this subject (from generated manifest) */
function newestUpload(s) {
  let latest = 0;
  RESOURCES.forEach((r) => (s.fileLinks?.[r.key] || []).flat().forEach((f) => {
    if (f && f.href && META[f.href] > latest) latest = META[f.href];
  }));
  [...(s.yearwisePapers || []), ...(s.customPapers || [])].forEach((p) => {
    [p.qp, p.ms, p.er].forEach((href) => {
      if (href && META[href] > latest) latest = META[href];
    });
  });
  return latest;
}

/* paint the live numbers (aria-live regions) — real immediately */
document.getElementById("statSubjects").textContent = LIB.subjects;
document.getElementById("statChapters").textContent = LIB.chapters;
document.getElementById("statFiles").textContent = LIB.files;
document.getElementById("statPerChapter").textContent = RESOURCES.length;
document.getElementById("navChip").innerHTML = `<b>${LIB.files}</b> files live`;
document.getElementById("footerNote").textContent = `${LIB.files} real files · ${LIB.chapters} chapters listed · counts update as the library grows`;
document.getElementById("footerBase").textContent = `© 2026 StudyHub · ${LIB.subjects} subjects · ${LIB.chapters} chapters with lists · ${LIB.files} live files · nothing padded`;

/* ============================================================
   SUBJECT CARDS — skeleton first, hydrated after fonts settle
   ============================================================ */
const subjectGrid = document.getElementById("subjectGrid");
const subjectsToolbar = document.getElementById("subjectsToolbar");
const filterPills = document.getElementById("filterPills");
const viewToggle = document.getElementById("viewToggle");

function detailHTML(s) {
  const blank = filesIn(s, "blank");
  const solved = filesIn(s, "solved");
  const yw = filesIn(s, "yearwise");
  const n = totalFiles(s);
  const mastered = s.chapters.filter((_, ci) => STATUS[`${s.slug}:${ci}`] === "mastered").length;
  const progress = mastered > 0 ? ` · <span class="d-ok mono">${mastered}</span>/${s.chapters.length} mastered` : "";
  if (n === 0) {
    return `no materials uploaded yet · <button type="button" class="rq-open" data-slug="${s.slug}" title="Copy a file request">＋ request files</button>`;
  }
  const tip = RESOURCES.map((r) => {
    const c = filesIn(s, r.key);
    return `${c ? "●" : "○"} ${r.name}: ${c}`;
  }).join("\n") + `\nnewest upload: ${timeAgo(newestUpload(s))}`;
  if (blank === 0 && solved === 0 && yw > 0) {
    return `<span class="d-ok mono">${n}</span> live files — <span class="d-ok mono">${(s.yearwisePapers || []).length}</span> past papers`;
  }
  return `<span class="d-ok mono">${n}</span> live files — <span class="d-ok mono">${blank}</span> practice · <span class="d-ok mono">${solved}</span> keys${progress}`;
}

function renderSubjects() {
  /* filter + pins, in priority order — honest counts only */
  const filtered = SUBJECTS.filter((s) =>
    VIEW.filter === "all" ? true :
    VIEW.filter === "active" ? totalFiles(s) > 0 : totalFiles(s) === 0);
  const ordered = filtered
    .filter((s) => PINS.includes(s.slug))
    .concat(filtered.filter((s) => !PINS.includes(s.slug)));

  subjectGrid.innerHTML = "";
  ordered.forEach((s, i) => {
    const card = document.createElement("article");
    card.className = "subject-card spot reveal";
    card.dataset.slug = s.slug;
    card.style.setProperty("--c", s.gradient[0]);
    card.style.transitionDelay = `${i * 70}ms`;
    card.tabIndex = 0;
    card.setAttribute("aria-label", `${s.name} — open chapter explorer`);

    const chapters = s.chapters.length;
    const papers = (s.yearwisePapers || []).length;
    const n = totalFiles(s);
    const pinned = PINS.includes(s.slug);

    card.innerHTML = `
      <div class="sc-top">
        <div class="sc-icon" aria-hidden="true">${ICONS[s.slug]}</div>
        <span class="sc-badge">${chapters > 0 ? `${chapters} chapters` : papers > 0 ? `${papers} papers` : "empty"}</span>
      </div>
      <div class="sc-idbox">
        <div class="sc-name">${s.name}</div>
        <div class="sc-tagline">${s.tagline}</div>
      </div>
      <div class="sc-countline">
        <big class="mono" data-n="${chapters}" data-counted="0" aria-label="${chapters} chapters listed">${chapters}</big>
        <span class="cl-label">${chapters === 1 ? "chapter" : "chapters"} listed</span>
      </div>
      <div class="sc-detail">${detailHTML(s)}</div>
      <div class="sc-foot">
        <span>${n > 0 ? "Open explorer" : "Preview structure"}</span>
        ${ICONS.arrow}
      </div>
      <div class="sc-actions">
        ${n > 0 ? `<button type="button" class="sc-quiz" title="Quiz me — rapid-fire on real papers" aria-label="Quiz me on ${s.name}">${ICONS.flashcards}</button>` : ""}
        <button type="button" class="sc-pin ${pinned ? "on" : ""}" title="${pinned ? "Unpin" : "Pin to top"}" aria-pressed="${pinned}" aria-label="${pinned ? "Unpin" : "Pin"} ${s.name}">${ICONS.star}</button>
      </div>
    `;

    const activate = () => openModal(s.slug);
    card.addEventListener("click", activate);
    card.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); activate(); } });

    card.querySelector(".sc-pin")?.addEventListener("click", (e) => {
      e.stopPropagation();
      if (PINS.includes(s.slug)) PINS = PINS.filter((x) => x !== s.slug);
      else PINS = [...PINS, s.slug];
      saveStore(PINS_KEY, PINS);
      flipSubject(subjectGrid, renderSubjects);
      showToast(pinned ? `${s.name} unpinned` : `${s.name} pinned to top`);
    });
    card.querySelector(".sc-quiz")?.addEventListener("click", (e) => {
      e.stopPropagation();
      openQuiz(s.slug);
    });
    card.querySelector(".rq-open")?.addEventListener("click", (e) => {
      e.stopPropagation();
      openRequest(s.slug);
    });

    subjectGrid.appendChild(card);
    io.observe(card);
  });
}

/* one targeted update — keeps chapter number animations intact */
function refreshSubjectCard(slug) {
  const s = SUBJECTS.find((x) => x.slug === slug);
  const card = subjectGrid.querySelector(`.subject-card[data-slug="${slug}"]`);
  if (!s || !card) return;
  card.querySelector(".sc-detail").innerHTML = detailHTML(s);
}

/* ============================================================
   FLIP — position-preserving reorder animation for the bento grid
   ============================================================ */
function flipSubject(grid, mutate) {
  const before = new Map();
  grid.querySelectorAll("[data-slug]").forEach((el) =>
    before.set(el.dataset.slug, el.getBoundingClientRect()));
  const wasH = grid.offsetHeight;

  mutate();

  grid.querySelectorAll("[data-slug]").forEach((el) => {
    el.classList.add("visible"); /* already seen — don't re-hide */
    el.style.transitionDelay = "";
    const b = before.get(el.dataset.slug);
    animateCardCounters(el); /* keep count-up settled, not re-zeroed */
    if (!b) { el.animate([{ opacity: 0, transform: "scale(.96)" }, { opacity: 1, transform: "none" }], { duration: 320, easing: "ease-out" }); return; }
    const a = el.getBoundingClientRect();
    const dx = b.left - a.left, dy = b.top - a.top;
    if (dx || dy) {
      el.style.transition = "none";
      el.style.transform = `translate(${dx}px, ${dy}px)`;
      requestAnimationFrame(() => {
        el.style.transition = "transform .5s cubic-bezier(.3,1.35,.35,1)";
        el.style.transform = "";
      });
      setTimeout(() => { el.style.transition = ""; }, 540);
    }
  });

  const nowH = grid.offsetHeight;
  if (wasH !== nowH && !prefersReduced) {
    grid.style.transition = "none";
    grid.style.height = `${wasH}px`;
    requestAnimationFrame(() => {
      grid.style.transition = "height .45s cubic-bezier(.3,1.35,.35,1)";
      grid.style.height = `${nowH}px`;
      setTimeout(() => { grid.style.height = ""; grid.style.transition = ""; }, 480);
    });
  }
}

/* ============================================================
   SPOTLIGHT TRACKER — one passive listener feeds --mx/--my to
   every .spot card on the page (incl. dynamically rendered ones)
   ============================================================ */
document.addEventListener("pointermove", (e) => {
  const card = e.target?.closest?.(".spot");
  if (!card) return;
  const r = card.getBoundingClientRect();
  card.style.setProperty("--mx", `${((e.clientX - r.left) / r.width) * 100}%`);
  card.style.setProperty("--my", `${((e.clientY - r.top) / r.height) * 100}%`);
}, { passive: true });

/* ============================================================
   LIBRARY CARDS — interactive: discoverable, click → explorer
   at that resource type, with a live-files badge
   ============================================================ */
function renderLibrary() {
  const resourceGrid = document.getElementById("resourceGrid");
  resourceGrid.innerHTML = "";
  RESOURCES.forEach((r, i) => {
    const n = LIB.filesPerResource[r.key];
    // open on the subject that actually holds the files
    const pick = [...SUBJECTS].sort((a, b) =>
      filesIn(b, r.key) - filesIn(a, r.key) || b.chapters.length - a.chapters.length)[0];

    const tile = document.createElement("button");
    tile.className = "library-card spot reveal";
    tile.type = "button";
    tile.style.setProperty("--c", ["#6ee7b7", "#c4b5fd", "#93c5fd", "#fdba74", "#f472b6", "#67e8f9", "#fde047", "#fca5a5"][i % 8]);
    tile.style.transitionDelay = `${i * 55}ms`;
    tile.setAttribute("aria-label", `${r.name}: open chapter-wise view`);
    tile.innerHTML = `
      <div class="lc-top">
        <span class="lc-icon" aria-hidden="true">${ICONS[r.key]}</span>
        <h3>${r.name}</h3>
        <span class="lc-badge ${n > 0 ? "live" : "idle"}" aria-live="polite">${n > 0 ? `${n} live` : "not yet"}</span>
      </div>
      <p>${r.desc}</p>
      <div class="lc-count" aria-live="polite">
        ${n > 0 ? `<b>${n}</b> file${n === 1 ? "" : "s"} live in the library` : "no files yet — opens once uploaded"}
      </div>
    `;
    tile.addEventListener("click", () => openModal(pick.slug, r.key));
    resourceGrid.appendChild(tile);
    io.observe(tile);
  });
}

/* ============================================================
   TOOLBAR — filter pills + bento/list toggle (persisted)
   ============================================================ */
function renderToolbar() {
  const counts = {
    all: SUBJECTS.length,
    active: SUBJECTS.filter((s) => totalFiles(s) > 0).length,
    empty: SUBJECTS.filter((s) => totalFiles(s) === 0).length,
  };
  const pill = (k, label, count) =>
    `<button type="button" class="pill ${VIEW.filter === k ? "active" : ""}" data-f="${k}" aria-pressed="${VIEW.filter === k}">${label} <span class="mini">${count}</span></button>`;
  filterPills.innerHTML =
    pill("all", "All", counts.all) +
    (counts.active ? pill("active", "Active", counts.active) : "") +
    (counts.empty ? pill("empty", "Empty", counts.empty) : "");
  viewToggle.innerHTML =
    `<button type="button" class="pill ${VIEW.view === "grid" ? "active" : ""}" data-v="grid" aria-pressed="${VIEW.view === "grid"}" title="Bento grid">${ICONS.gridIco}</button>
     <button type="button" class="pill ${VIEW.view === "list" ? "active" : ""}" data-v="list" aria-pressed="${VIEW.view === "list"}" title="Compact list">${ICONS.listRows}</button>`;

  filterPills.querySelectorAll(".pill").forEach((b) =>
    b.addEventListener("click", () => {
      if (VIEW.filter === b.dataset.f) return;
      VIEW.filter = b.dataset.f;
      saveStore(VIEW_KEY, VIEW);
      flipSubject(subjectGrid, renderSubjects);
      renderToolbar();
    }));
  viewToggle.querySelectorAll(".pill").forEach((b) =>
    b.addEventListener("click", () => {
      if (VIEW.view === b.dataset.v) return;
      VIEW.view = b.dataset.v;
      saveStore(VIEW_KEY, VIEW);
      subjectGrid.classList.toggle("list-view", VIEW.view === "list");
      flipSubject(subjectGrid, renderSubjects);
      renderToolbar();
    }));
}

/* ============================================================
   SKELETON → HYDRATION (fonts settle first, no layout snap)
   ============================================================ */
subjectGrid.innerHTML = Array(SUBJECTS.length).fill(`<div class="skel" aria-hidden="true"></div>`).join("");
const _skeletonLib = document.getElementById("resourceGrid");
_skeletonLib.innerHTML = Array(RESOURCES.length).fill(`<div class="skel" aria-hidden="true"></div>`).join("");

let hydrated = false;
function hydrate() {
  if (hydrated) return;
  hydrated = true;
  subjectGrid.classList.toggle("list-view", VIEW.view === "list");
  renderToolbar();
  renderSubjects();
  renderLibrary();
  subjectsToolbar.hidden = false;
  buildOverlays();
  buildFlashcardsOverlay();
  buildWidgets();
  renderRecents();
  renderTray();
  refreshStreak();
}
(document.fonts?.ready || Promise.resolve()).then(() => setTimeout(hydrate, 140));
setTimeout(hydrate, 1600); /* fonts may stall  — never trap the page */

/* ============================================================
   REVEAL ON SCROLL (+ count-up on card numbers)
   ============================================================ */
const animateNumber = (el, target, dur = 950) => {
  if (prefersReduced || target === 0) { el.textContent = target; return; }
  const t0 = performance.now();
  (function tick(now) {
    const p = Math.min((now - t0) / dur, 1);
    el.textContent = Math.round(target * (1 - Math.pow(1 - p, 3)));
    if (p < 1) requestAnimationFrame(tick);
  })(t0);
};
function animateCardCounters(scope) {
  scope.querySelectorAll(".sc-countline big[data-n]").forEach((el) => {
    if (el.dataset.counted === "1") return; /* keep FLIP re-renders stable */
    el.dataset.counted = "1";
    animateNumber(el, +el.dataset.n, 800 + Math.random() * 300);
  });
}

const io = new IntersectionObserver(
  (entries) => entries.forEach((en) => {
    if (!en.isIntersecting) return;
    en.target.classList.add("visible");
    setTimeout(() => { en.target.style.transitionDelay = ""; }, 800);
    animateCardCounters(en.target);
    io.unobserve(en.target);
  }),
  { threshold: 0.12 }
);
document.querySelectorAll(".reveal").forEach((el) => io.observe(el));

/* ============================================================
   TYPEWRITER — rotates the real subject names
   ============================================================ */
const typeWords = SUBJECTS.map((s) => s.name);
const typeEl = document.getElementById("typewriter");
let wIdx = 0, cIdx = 0, deleting = false;

(function type() {
  const word = typeWords[wIdx];
  typeEl.textContent = word.slice(0, cIdx);
  let delay = deleting ? 40 : 90;
  if (!deleting && cIdx === word.length) { deleting = true; delay = 1700; }
  else if (deleting && cIdx === 0) { deleting = false; wIdx = (wIdx + 1) % typeWords.length; delay = 380; }
  else cIdx += deleting ? -1 : 1;
  setTimeout(type, delay);
})();

/* ============================================================
   SCROLL PROGRESS + NAV STATE
   ============================================================ */
const nav = document.getElementById("nav");
const progress = document.getElementById("scrollProgress");
addEventListener("scroll", () => {
  nav.classList.toggle("scrolled", scrollY > 40);
  const max = document.documentElement.scrollHeight - innerHeight;
  progress.style.width = `${max > 0 ? (scrollY / max) * 100 : 0}%`;
}, { passive: true });

/* ============================================================
   MODAL EXPLORER (chapter-wise, drawer-style)
   ============================================================ */
const overlay = document.getElementById("modalOverlay");
const modalSubjectHeader = document.getElementById("modalSubjectHeader");
const resourceList = document.getElementById("resourceList");
const modalMainHead = document.getElementById("modalMainHead");
const chapterList = document.getElementById("chapterList");
const modalSearch = document.getElementById("modalSearch");

let currentSubject = null;
let currentResource = RESOURCES.findIndex((r) => r.key === "blank");

function openModal(slug, resourceKey = null) {
  currentSubject = SUBJECTS.find((s) => s.slug === slug);
  const resolvedKey = resourceKey || (
    currentSubject && filesIn(currentSubject, "blank") === 0 && filesIn(currentSubject, "yearwise") > 0
      ? "yearwise"
      : "blank"
  );
  const idx = RESOURCES.findIndex((r) => r.key === resolvedKey);
  currentResource = idx >= 0 ? idx : 0;
  modalSearch.value = "";
  renderModal();
  overlay.classList.add("open");
  overlay.setAttribute("aria-hidden", "false");
  document.body.classList.add("modal-open");
  /* dynamic theme accent shifter — the page tints to the subject */
  if (currentSubject) document.documentElement.style.setProperty("--accent", currentSubject.gradient[0]);
}

function getFiles(subject, resourceKey, chapterIdx) {
  return (subject.fileLinks && subject.fileLinks[resourceKey] && subject.fileLinks[resourceKey][chapterIdx]) || [];
}

function renderModal() {
  const s = currentSubject;
  modalSubjectHeader.parentElement.style.setProperty("--c", s.gradient[0]);
  const subjFiles = totalFiles(s);
  const latest = newestUpload(s);

  modalSubjectHeader.innerHTML = `
    <div class="ms-emoji" aria-hidden="true"></div>
    <h2>${s.name}</h2>
    <div class="ms-tagline">${s.tagline}</div>
    <div class="ms-numbers">
      <div class="ms-number"><b>${s.chapters.length}</b><span>chapters listed</span></div>
      <div class="ms-number"><b>${subjFiles}</b><span>files live</span></div>
    </div>
    ${subjFiles > 0 ? `<div class="ms-latest mono" title="from the real file manifest">newest upload ${timeAgo(latest)}</div>` : ""}
  `;

  resourceList.innerHTML = RESOURCES.map((r, i) => {
    const n = filesIn(s, r.key);
    return `<li data-i="${i}" class="${i === currentResource ? "active" : ""}" tabindex="0" role="button" aria-pressed="${i === currentResource}">
      ${ICONS[r.key]}<span>${r.name}</span>
      ${n > 0 ? `<span class="mrl-count" aria-label="${n} files">${n}</span>` : ""}
    </li>`;
  }).join("");

  resourceList.querySelectorAll("li").forEach((li) => {
    li.addEventListener("click", () => { currentResource = +li.dataset.i; renderModal(); });
    li.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); currentResource = +li.dataset.i; renderModal(); } });
  });

  const r = RESOURCES[currentResource];
  const subjResourceFiles = filesIn(s, r.key);
  const countLead = r.key === "yearwise"
    ? `${papersFor(s, r.key).length} papers`
    : r.key === "custom"
      ? `${papersFor(s, r.key).length} compilations`
      : `${s.chapters.length} chapters`;
  modalMainHead.innerHTML = `
    <span class="mr-icon" aria-hidden="true">${ICONS[r.key]}</span>
    <div>
      <div class="mr-name">${r.name}</div>
      <div class="mr-desc">${r.desc}</div>
    </div>
    <span class="mr-count">${countLead} · ${subjResourceFiles > 0 ? `${subjResourceFiles} file${subjResourceFiles === 1 ? "" : "s"} live` : "no files yet"}</span>
  `;

  renderChapters(currentResource);
}

/* resolved chapter progress for this subject, honest only */
function statusSummary(s) {
  let review = 0, mastered = 0;
  s.chapters.forEach((_, ci) => {
    if (STATUS[`${s.slug}:${ci}`] === "review") review++;
    else if (STATUS[`${s.slug}:${ci}`] === "mastered") mastered++;
  });
  return { review, mastered };
}

function solveButtonHtml(href, title, shortLabel = "Solve & Auto-Mark") {
  if (!window.StudySolver || !window.StudySolver.getQuiz(href)) return "";
  const st = window.StudySolver.stats(href);
  const badge = st ? `<span class="cc-best mono">Best ${Math.round(st.bestPct * 100)}%</span>` : "";
  return `<button type="button" class="cc-solve" data-href="${escapeHtml(href)}" data-title="${escapeHtml(title)}">${ICONS.blank}<span>${escapeHtml(shortLabel)}</span>${badge}</button>`;
}

function yearwisePaperOptions(paper) {
  return [
    { label: "Question Paper", href: paper.qp, icon: ICONS.yearwise },
    { label: "MarkScheme", href: paper.ms, icon: ICONS.solved },
    { label: "Examiner report", href: paper.er, icon: ICONS.notes },
  ];
}

/* a custom compilation has no examiner report */
function paperOptions(paper, resourceKey) {
  const opts = yearwisePaperOptions(paper);
  return resourceKey === "custom" ? opts.slice(0, 2) : opts;
}

function renderYearwisePapers(s, r, filter) {
  const papers = papersFor(s, r.key).filter((p) => {
    if (!filter) return true;
    const hay = `${p.label} ${p.year} ${p.session} ${p.unit}`.toLowerCase();
    return hay.includes(filter);
  });

  const cards = papers.map((p) => {
    const opts = paperOptions(p, r.key);
    const avail = opts.filter((o) => o.href).length;
    const solveBtn = solveButtonHtml(p.qp, `${s.name} · ${p.label}`);
    const st = window.StudySolver ? window.StudySolver.stats(p.qp) : null;
    const bestTxt = st ? ` · <span class="ok">Best ${Math.round(st.bestPct * 100)}%</span>` : "";
    const fileBtns = opts.map((opt) => {
      if (!opt.href) {
        return `<button type="button" class="cc-file is-unavailable" disabled title="Not available for this session" data-tip="Not available for this session">${opt.icon}<span>${opt.label}</span></button>`;
      }
      const when = META[opt.href] ? `\nuploaded ${timeAgo(META[opt.href])}` : "";
      const fullTitle = `${p.label} · ${opt.label}`;
      return `<button type="button" class="cc-file tip-host" data-href="${escapeHtml(opt.href)}" data-title="${escapeHtml(fullTitle)}" data-tip="${escapeHtml(fullTitle)}${escapeHtml(when)}">${opt.icon}<span>${opt.label}</span></button>`;
    }).join("");
    const tags = [p.qp && "QP", p.ms && "MS", p.er && "ER"].filter(Boolean).join(" · ");
    return `
      <div class="chapter-card spot multi" data-slug="${s.slug}" tabindex="0" role="button" aria-expanded="false">
        <div class="cc-fab" aria-hidden="true">${ICONS[r.key]}</div>
        <div class="cc-body">
          <div class="cc-name">${escapeHtml(p.label)}</div>
          <div class="cc-meta"><span class="ok">${avail} ${avail === 1 ? "file" : "files"} ready</span> · ${tags}${bestTxt}</div>
        </div>
        <div class="cc-arrow" aria-hidden="true">${opts.length}▾</div>
        <div class="cc-files">${solveBtn}${fileBtns}</div>
      </div>`;
  });

  chapterList.innerHTML = cards.length
    ? cards.join("")
    : papersFor(s, r.key).length
      ? `<div class="chapter-list-empty">No papers match “${escapeHtml(filter)}”</div>`
      : `<div class="chapter-list-empty">No ${r.key === "custom" ? "custom papers" : "past papers"} uploaded yet for this subject.</div>`;

  chapterList.querySelectorAll(".chapter-card").forEach((card) => {
    const act = (e) => {
      const solveBtn = e.target.closest(".cc-solve");
      if (solveBtn) {
        e.preventDefault();
        window.StudySolver?.open(solveBtn.dataset.href, solveBtn.dataset.title);
        return;
      }
      const fileBtn = e.target.closest(".cc-file");
      if (fileBtn) {
        e.preventDefault();
        if (fileBtn.disabled || !fileBtn.dataset.href) return;
        markStreak();
        openFile(`${s.name} · ${fileBtn.dataset.title}`, fileBtn.dataset.href, {
          slug: s.slug, resKey: r.key, ci: -1, fileTitle: fileBtn.dataset.title,
        });
        return;
      }
      card.classList.toggle("expanded");
      card.setAttribute("aria-expanded", String(card.classList.contains("expanded")));
    };
    card.addEventListener("click", act);
    card.addEventListener("keydown", (e) => {
      if (e.target === card && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); act(e); }
    });
  });
}

function renderChapters(resIndex) {
  const s = currentSubject;
  const r = RESOURCES[resIndex != null ? resIndex : currentResource];
  const filter = modalSearch.value.trim().toLowerCase();

  if (r.key === "yearwise" || r.key === "custom") {
    renderYearwisePapers(s, r, filter);
    return;
  }

  const cards = s.chapters
    .map((name, ci) => ({ name, ci }))
    .filter(({ name }) => name.toLowerCase().includes(filter))
    .map(({ name, ci }) => {
      const files = getFiles(s, r.key, ci);
      const viewFiles = files.filter((f) => f.href && !f.href.toLowerCase().endsWith(".json"));
      const fcFiles   = files.filter((f) => f.href && f.href.toLowerCase().endsWith(".json"));
      const fileBtns = viewFiles.map((f) => {
        const when = META[f.href] ? `\nuploaded ${timeAgo(META[f.href])}` : "";
        return `<button type="button" class="cc-file tip-host" data-href="${escapeHtml(f.href)}" data-title="${escapeHtml(f.title)}"
                   data-tip="${escapeHtml(f.title)}${escapeHtml(when)}">
                  ${ICONS.notes}<span>${escapeHtml(f.title)}</span>
                </button>`;
      }).join("");
      const fcBtn = fcFiles.length
        ? `<button type="button" class="cc-fc" data-slug="${s.slug}" data-ch="${ci}" aria-label="Study flashcards — Chapter ${ci + 1}">${ICONS.flashcards}<span>Study flashcards</span></button>`
        : "";
      const solveBtns = (r.key === "blank" || r.key === "solved")
        ? viewFiles.map((f) => solveButtonHtml(f.href, `${s.name} · ${f.title}`, viewFiles.length > 1 ? `Solve: ${f.title}` : "Solve & Auto-Mark")).filter(Boolean).join("")
        : "";
      const meta = files.length
        ? `<span class="ok">${files.length} ${files.length === 1 ? "file" : "files"} ready</span>`
        : "no files yet";
      const st = STATUS[`${s.slug}:${ci}`] || "none";
      const stIcon = st === "mastered" ? ICONS.check : st === "review" ? ICONS.half : ICONS.circle;
      const stTip = st === "mastered" ? "Mastered — click to reset" : st === "review" ? "To review — click to mark Mastered" : "Mark progress: To review";
      const chev = viewFiles.length > 1 ? `${viewFiles.length}▾` : viewFiles.length === 1 ? ICONS.chevron : "";
      return `
        <div class="chapter-card spot ${files.length === 1 ? "single" : files.length > 1 ? "multi" : ""}"
             data-slug="${s.slug}" data-ch="${ci}" tabindex="0" role="button"
             aria-expanded="${files.length > 1 ? "false" : ""}">
          <div class="cc-fab" aria-hidden="true">${ICONS[r.key]}</div>
          <div class="cc-body">
            <div class="cc-name">${escapeHtml(name)}</div>
            <div class="cc-meta">${meta}</div>
          </div>
          <button type="button" class="cc-status ${st}" data-key="${s.slug}:${ci}" data-slug="${s.slug}" data-ch="${ci}"
                  title="${stTip}" data-tip="${stTip}" aria-label="Progress: ${st}">${stIcon}</button>
          <div class="cc-arrow" aria-hidden="true">${chev}</div>
          ${fileBtns ? `<div class="cc-files">${fileBtns}</div>` : ""}
          ${solveBtns ? `<div class="cc-solve-row">${solveBtns}</div>` : ""}
           ${fcBtn ? `<div class="cc-flashcards">${fcBtn}</div>` : ""}
        </div>`;
    });

  chapterList.innerHTML = cards.length
    ? cards.join("")
    : s.chapters.length
      ? `<div class="chapter-list-empty">No chapters match “${escapeHtml(filter)}”</div>`
      : `<div class="chapter-list-empty">This subject hasn't been set up yet.<br><span style="font-size:13px">Notes, worksheets &amp; papers appear here once uploaded — use the request files button on its card.</span></div>`;

  chapterList.querySelectorAll(".chapter-card").forEach((card) => {
    const act = (e) => {
      if (e.target.closest(".cc-status")) return; /* progress button handles itself */
      const solveBtn = e.target.closest(".cc-solve");
      if (solveBtn) {
        e.preventDefault();
        e.stopPropagation();
        window.StudySolver?.open(solveBtn.dataset.href, solveBtn.dataset.title);
        return;
      }
      const fileBtn = e.target.closest(".cc-file");
      if (fileBtn) {
        e.preventDefault();
        const chIdx = +card.dataset.ch;
        recordRecent(currentSubject.slug, Number.isNaN(chIdx) ? 0 : chIdx, r.key);
        openFile(`${currentSubject.name} · ${fileBtn.dataset.title}`, fileBtn.dataset.href);
        return;
      }
      if (currentSubject.slug !== card.dataset.slug) return;
      const ch = +card.dataset.ch;
      const files = getFiles(currentSubject, r.key, ch);
      const openables = files.filter((f) => f.href && !f.href.toLowerCase().endsWith(".json"));
      if (openables.length === 1) {
        recordRecent(currentSubject.slug, ch, r.key);
        openFile(`${currentSubject.name} · Chapter ${ch + 1} · ${openables[0].title}`, openables[0].href);
      } else if (openables.length > 1) {
        card.classList.toggle("expanded");
        card.setAttribute("aria-expanded", card.classList.contains("expanded"));
      } else if (files.some((f) => f.href?.toLowerCase().endsWith(".json"))) {
        window.__openFlashcards(currentSubject.slug, ch);
      } else {
        showToast(`Chapter ${ch + 1} — open a file above. Nothing fake here.`);
      }
    };
    card.addEventListener("click", act);
    card.addEventListener("keydown", (e) => { if (e.target === card && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); act(e); } });
    card.querySelectorAll(".cc-fc").forEach((btn) =>
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        if (window.__openFlashcards) {
          window.__openFlashcards(btn.dataset.slug, +btn.dataset.ch);
        } else {
          console.error("[fc] window.__openFlashcards not defined yet");
          showToast("Flashcard reviewer not loaded yet. Please wait a moment.");
        }
      })
    );
  });

  /* chapter progress cycling: none → review → mastered (+ burst) */
  chapterList.querySelectorAll(".cc-status").forEach((btn) =>
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      const key = btn.dataset.key;
      const sub = SUBJECTS.find((x) => x.slug === btn.dataset.slug);
      const chIdx = +btn.dataset.ch;
      const cur = STATUS[key] || "none";
      const next = cur === "none" ? "review" : cur === "review" ? "mastered" : "none";
      if (next === "none") delete STATUS[key]; else STATUS[key] = next;
      saveStore(ST_KEY, STATUS);
      markStreak();

      btn.className = `cc-status ${next}`;
      btn.title = "Progress: " + next.replace("review", "To review").replace("mastered", "Mastered");
      btn.setAttribute("aria-label", btn.title);
      btn.innerHTML = next === "mastered" ? ICONS.check : next === "review" ? ICONS.half : ICONS.circle;
      refreshSubjectCard(btn.dataset.slug);

      if (next === "mastered") {
        burstOn(btn.closest(".chapter-card"));
        showToast(`Chapter ${chIdx + 1} mastered — real paper, real progress`);
        /* whole subject complete? */
        if (sub && sub.chapters.every((_, ci) => STATUS[`${sub.slug}:${ci}`] === "mastered")) {
          const subjectCard = subjectGrid.querySelector(`.subject-card[data-slug="${sub.slug}"]`);
          burstOn(subjectCard);
          showToast(`🎉 ${sub.name}: every listed chapter is mastered`);
        }
      }
    }));
}

function closeModal() {
  overlay.classList.remove("open");
  overlay.setAttribute("aria-hidden", "true");
  document.body.classList.remove("modal-open");
  document.documentElement.style.setProperty("--accent", ""); /* accent un-shifts */
}
document.getElementById("modalClose").addEventListener("click", closeModal);
overlay.addEventListener("click", (e) => { if (e.target === overlay) closeModal(); });

document.querySelectorAll("[data-open]").forEach((btn) =>
  btn.addEventListener("click", () => openModal(btn.dataset.open, "blank"))
);

/* ============================================================
   IN-APP WORKSPACE FILE VIEWER
   Split-view curriculum sidebar + Native Revision Cards + PDF/Media/Text + Safe Fallback
   ============================================================ */
const FILE_KINDS = {
  pdf: ["pdf"],
  image: ["png", "jpg", "jpeg", "gif", "webp", "svg", "avif"],
  audio: ["mp3", "wav", "ogg", "m4a"],
  video: ["mp4", "webm"],
  text: ["txt", "md", "csv"],
};

function fileKind(href = "") {
  const clean = href.split(/[?#]/)[0];
  const dot = clean.lastIndexOf(".");
  const ext = dot >= 0 ? clean.slice(dot + 1).toLowerCase() : "";
  for (const [kind, exts] of Object.entries(FILE_KINDS)) {
    if (exts.includes(ext)) return { kind, ext };
  }
  return { kind: "other", ext };
}

const pdfOverlay = document.getElementById("pdfOverlay");
const pdfWindow = document.getElementById("pdfWindow") || pdfOverlay.querySelector(".pdf-window");
const pdfFrame = document.getElementById("pdfFrame");
const pdfMedia = document.getElementById("pdfMedia");
const pdfCardsView = document.getElementById("pdfCardsView");
const pdfCardsContainer = document.getElementById("pdfCardsContainer");
const pdfViewToggle = document.getElementById("pdfViewToggle");
const pdfKind = document.getElementById("pdfKind");
const pdfTitle = document.getElementById("pdfTitle");
const pdfDownload = document.getElementById("pdfDownload");
const pdfClose = document.getElementById("pdfClose");
const pdfFallback = document.getElementById("pdfFallback");
const pdfFallbackTitle = document.getElementById("pdfFallbackTitle");
const pdfFallbackMsg = document.getElementById("pdfFallbackMsg");
const pdfFallbackDownload = document.getElementById("pdfFallbackDownload");
const pdfFallbackClose = document.getElementById("pdfFallbackClose");

const wsSidebar = document.getElementById("wsSidebar");
const wsSubjDot = document.getElementById("wsSubjDot");
const wsSubjectName = document.getElementById("wsSubjectName");
const wsResourceSelect = document.getElementById("wsResourceSelect");
const wsAllTopics = document.getElementById("wsAllTopics");
const wsSearchInput = document.getElementById("wsSearchInput");
const wsChapterTree = document.getElementById("wsChapterTree");
const wsSidebarToggle = document.getElementById("wsSidebarToggle");
const wsSidebarClose = document.getElementById("wsSidebarClose");
const wsChapterStatus = document.getElementById("wsChapterStatus");
const wsStatusIco = document.getElementById("wsStatusIco");
const wsStatusLabel = document.getElementById("wsStatusLabel");
const wsAiPill = document.getElementById("wsAiPill");
const wsLightbox = document.getElementById("wsLightbox");
const wsLightboxImg = document.getElementById("wsLightboxImg");
const wsLightboxClose = document.getElementById("wsLightboxClose");

let fileReturnFocus = null;
let fileLoadSeq = 0;

const wsContext = {
  slug: "biology",
  resKey: "notes",
  ci: -1,
  href: "",
  title: "",
  fileTitle: "",
  mode: "cards",
  hasCards: false,
  expandedChapters: new Set(),
};

function getPdfNotes(href) {
  const store = window.PDF_NOTES;
  if (!store || !href) return null;
  if (store[href]) return store[href];
  try {
    const decoded = decodeURIComponent(href);
    if (store[decoded]) return store[decoded];
  } catch { /* ignore */ }
  return null;
}

function inferFileContext(href, explicit = null) {
  if (explicit && explicit.slug) return explicit;
  let decoded = href;
  try { decoded = decodeURIComponent(href); } catch { /* ignore */ }
  for (const s of SUBJECTS) {
    if (s.fileLinks) {
      for (const r of RESOURCES) {
        const chLists = s.fileLinks[r.key] || [];
        for (let ci = 0; ci < chLists.length; ci++) {
          for (const f of (chLists[ci] || [])) {
            if (f.href === href || f.href === decoded) {
              return { slug: s.slug, resKey: r.key, ci, fileTitle: f.title };
            }
          }
        }
      }
    }
    for (const key of ["yearwise", "custom"]) {
      for (const p of papersFor(s, key)) {
        const opt = paperOptions(p, key).find((o) => o.href && (o.href === href || o.href === decoded));
        if (opt) {
          return { slug: s.slug, resKey: key, ci: -1, fileTitle: `${p.label} · ${opt.label}` };
        }
      }
    }
  }
  const fallbackSlug = currentSubject?.slug || SUBJECTS.find((s) => s.chapters.length)?.slug || "biology";
  const fallbackRes = RESOURCES[currentResource]?.key || "notes";
  return { slug: fallbackSlug, resKey: fallbackRes, ci: -1, fileTitle: "" };
}

function cycleChapterStatus(slug, ci) {
  if (ci < 0) return;
  const key = `${slug}:${ci}`;
  const cur = STATUS[key] || "none";
  const next = cur === "none" ? "review" : cur === "review" ? "mastered" : "none";
  if (next === "none") delete STATUS[key];
  else STATUS[key] = next;
  saveStore(ST_KEY, STATUS);
  markStreak();
  refreshSubjectCard(slug);
  syncWsHeaderStatus();
  renderWorkspaceTree();
  if (overlay.classList.contains("open") && currentSubject?.slug === slug) {
    renderChapters(currentResource);
  }
  if (next === "mastered") {
    showToast(`Chapter ${ci + 1} mastered — real paper, real progress`);
  }
}

function syncWsHeaderStatus() {
  if (!wsChapterStatus) return;
  if (wsContext.ci < 0) {
    wsChapterStatus.hidden = true;
    return;
  }
  wsChapterStatus.hidden = false;
  const st = STATUS[`${wsContext.slug}:${wsContext.ci}`] || "none";
  wsChapterStatus.className = `pdf-btn ws-status-btn ${st}`;
  wsStatusIco.innerHTML = st === "mastered" ? ICONS.check : st === "review" ? ICONS.half : ICONS.circle;
  wsStatusLabel.textContent = st === "mastered" ? "Mastered" : st === "review" ? "To review" : "Mark done";
  wsChapterStatus.setAttribute("aria-label", `Chapter progress: ${wsStatusLabel.textContent}`);
}

function renderWorkspaceSidebar() {
  const s = SUBJECTS.find((x) => x.slug === wsContext.slug) || SUBJECTS[0];
  if (!s) return;
  if (wsSubjectName) wsSubjectName.textContent = s.name;
  if (wsSubjDot) wsSubjDot.style.background = s.gradient[0];
  if (wsResourceSelect) {
    wsResourceSelect.innerHTML = RESOURCES.map((r) => {
      const n = filesIn(s, r.key);
      return `<option value="${r.key}" ${r.key === wsContext.resKey ? "selected" : ""}>${escapeHtml(r.name)} (${n})</option>`;
    }).join("");
  }
  renderWorkspaceTree();
}

function renderWorkspaceTree() {
  if (!wsChapterTree) return;
  const s = SUBJECTS.find((x) => x.slug === wsContext.slug);
  if (!s) {
    wsChapterTree.innerHTML = `<div class="ws-tree-empty">No subject selected.</div>`;
    return;
  }
  const q = (wsSearchInput?.value || "").trim().toLowerCase();
  const prevScroll = wsChapterTree.scrollTop;

  if (wsContext.resKey === "yearwise" || wsContext.resKey === "custom") {
    const kind = wsContext.resKey === "custom" ? "Custom Papers" : "Yearwise QPs";
    const papers = papersFor(s, wsContext.resKey).filter((p) =>
      !q || `${p.label} ${p.year} ${p.session} ${p.unit}`.toLowerCase().includes(q)
    );
    wsChapterTree.innerHTML = papers.length
      ? papers.map((p, idx) => {
          const opts = paperOptions(p, wsContext.resKey).filter((o) => o.href);
          const hasCur = opts.some((o) => o.href === wsContext.href);
          const key = `yw:${idx}`;
          const expanded = Boolean(q) || hasCur || wsContext.expandedChapters.has(key);
          const subItems = expanded
            ? `<div class="ws-tree-files">${opts.map((o) => {
                const isCur = o.href === wsContext.href;
                const fullTitle = `${p.label} · ${o.label}`;
                return `<button type="button" class="ws-file-item ${isCur ? "active" : ""}"
                                data-href="${escapeHtml(o.href)}" data-title="${escapeHtml(fullTitle)}" data-ci="-1">
                          <span class="ws-dot" aria-hidden="true">${isCur ? ICONS.check : ""}</span>
                          <span class="ws-ftitle">${escapeHtml(o.label)}</span>
                        </button>`;
              }).join("")}</div>`
            : "";
          return `
            <div class="ws-ch-group ${expanded ? "open" : ""} ${hasCur ? "current" : ""}">
              <div class="ws-ch-row">
                <button type="button" class="ws-ch-toggle" data-yw="${key}" aria-expanded="${expanded}">
                  <span class="ws-ch-title">${escapeHtml(p.label)}</span>
                  <span class="ws-ch-sub mono">${opts.length} files · ${kind}</span>
                </button>
                <span class="ws-ch-chev" aria-hidden="true">${ICONS.chevron}</span>
              </div>
              ${subItems}
            </div>`;
        }).join("")
      : `<div class="ws-tree-empty">${papersFor(s, wsContext.resKey).length ? `No papers match “${escapeHtml(q)}”` : "No files uploaded yet for this subject."}</div>`;
    wsChapterTree.scrollTop = prevScroll;
    wsChapterTree.querySelectorAll(".ws-ch-toggle[data-yw]").forEach((btn) =>
      btn.addEventListener("click", () => {
        const key = btn.dataset.yw;
        if (wsContext.expandedChapters.has(key)) wsContext.expandedChapters.delete(key);
        else wsContext.expandedChapters.add(key);
        renderWorkspaceTree();
      })
    );
    wsChapterTree.querySelectorAll(".ws-file-item").forEach((btn) =>
      btn.addEventListener("click", () => {
        markStreak();
        openFile(`${s.name} · ${btn.dataset.title}`, btn.dataset.href, {
          slug: s.slug, resKey: wsContext.resKey, ci: -1, fileTitle: btn.dataset.title,
        });
        if (window.innerWidth <= 860) pdfWindow.classList.remove("ws-side-open");
      })
    );
    return;
  }

  if (!s.chapters.length) {
    wsChapterTree.innerHTML = `<div class="ws-tree-empty">No chapters listed yet for this subject.</div>`;
    return;
  }
  const rObj = RESOURCES.find((x) => x.key === wsContext.resKey) || RESOURCES[0];

  const html = s.chapters.map((chName, ci) => {
    const files = getFiles(s, wsContext.resKey, ci);
    const chMatches = !q
      || chName.toLowerCase().includes(q)
      || `chapter ${ci + 1}`.includes(q)
      || files.some((f) => f.title.toLowerCase().includes(q));
    if (!chMatches) return "";

    const expanded = q ? true : wsContext.expandedChapters.has(ci);
    const isActiveChapter = ci === wsContext.ci;
    const st = STATUS[`${s.slug}:${ci}`] || "none";
    const stIcon = st === "mastered" ? ICONS.check : st === "review" ? ICONS.half : ICONS.circle;

    const subItems = (expanded && files.length)
      ? `<div class="ws-tree-files">${files.map((f) => {
          const isCur = f.href === wsContext.href;
          const isJson = f.href.toLowerCase().endsWith(".json");
          return `<button type="button" class="ws-file-item ${isCur ? "active" : ""} ${st === "mastered" ? "done" : ""}"
                          data-href="${escapeHtml(f.href)}" data-title="${escapeHtml(f.title)}" data-ci="${ci}">
                    <span class="ws-dot" aria-hidden="true">${(isCur || st === "mastered") ? ICONS.check : ""}</span>
                    <span class="ws-ftitle">${escapeHtml(f.title)}</span>
                    ${isJson ? `<span class="ws-ftag mono">DECK</span>` : ""}
                  </button>`;
        }).join("")}</div>`
      : "";

    return `
      <div class="ws-ch-group ${expanded ? "open" : ""} ${isActiveChapter ? "current" : ""}">
        <div class="ws-ch-row">
          <button type="button" class="ws-ch-st ${st}" data-ci="${ci}" title="Toggle chapter progress" aria-label="Chapter ${ci + 1} status: ${st}">${stIcon}</button>
          <button type="button" class="ws-ch-toggle" data-ci="${ci}" aria-expanded="${expanded}">
            <span class="ws-ch-title">${ci + 1}. ${escapeHtml(chName)}</span>
            <span class="ws-ch-sub mono">${files.length ? `${files.length} ${files.length === 1 ? "file" : "files"} · ${escapeHtml(rObj.name)}` : "no files"}</span>
          </button>
          ${files.length ? `<span class="ws-ch-chev" aria-hidden="true">${ICONS.chevron}</span>` : ""}
        </div>
        ${subItems}
      </div>`;
  }).join("");

  wsChapterTree.innerHTML = html || `<div class="ws-tree-empty">No topics match “${escapeHtml(q)}”</div>`;
  wsChapterTree.scrollTop = prevScroll;

  wsChapterTree.querySelectorAll(".ws-ch-st").forEach((btn) =>
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      cycleChapterStatus(s.slug, +btn.dataset.ci);
    })
  );
  wsChapterTree.querySelectorAll(".ws-ch-toggle").forEach((btn) =>
    btn.addEventListener("click", () => {
      const ci = +btn.dataset.ci;
      if (wsContext.expandedChapters.has(ci)) wsContext.expandedChapters.delete(ci);
      else wsContext.expandedChapters.add(ci);
      renderWorkspaceTree();
    })
  );
  wsChapterTree.querySelectorAll(".ws-file-item").forEach((btn) =>
    btn.addEventListener("click", () => {
      const ci = +btn.dataset.ci;
      const href = btn.dataset.href;
      const fTitle = btn.dataset.title;
      if (href.toLowerCase().endsWith(".json")) {
        if (window.__openFlashcards) window.__openFlashcards(s.slug, ci);
        return;
      }
      recordRecent(s.slug, ci, wsContext.resKey);
      openFile(`${s.name} · ${fTitle}`, href, { slug: s.slug, resKey: wsContext.resKey, ci, fileTitle: fTitle });
      if (window.innerWidth <= 860) pdfWindow.classList.remove("ws-side-open");
    })
  );
}

function getOrderedFiles(slug, resKey) {
  const s = SUBJECTS.find((x) => x.slug === slug);
  if (!s) return [];
  const out = [];
  s.chapters.forEach((chName, ci) => {
    getFiles(s, resKey, ci).forEach((f) => {
      if (f.href && !f.href.toLowerCase().endsWith(".json")) {
        out.push({ s, ci, chName, file: f });
      }
    });
  });
  return out;
}

function renderPdfCards(href, title, notesData) {
  if (!pdfCardsContainer) return;
  const s = SUBJECTS.find((x) => x.slug === wsContext.slug);
  const r = RESOURCES.find((x) => x.key === wsContext.resKey);
  const ci = wsContext.ci;
  const chName = (s && ci >= 0 && s.chapters[ci]) ? s.chapters[ci] : "";

  // Sibling resources in the exact same chapter (e.g. Answer Key <-> Blank Worksheet <-> Notes)
  const siblings = (s && ci >= 0)
    ? RESOURCES.filter((res) => res.key !== wsContext.resKey).flatMap((res) =>
        getFiles(s, res.key, ci).map((f) => ({ res, file: f }))
      )
    : [];

  const siblingHtml = siblings.length
    ? `<div class="rev-siblings">
        ${siblings.map(({ res, file }) => `
          <button type="button" class="rev-sib-btn" data-href="${escapeHtml(file.href)}"
                  data-title="${escapeHtml(file.title)}" data-res="${escapeHtml(res.key)}">
            ${ICONS[res.key] || ""}
            <span>${escapeHtml(res.name)}: ${escapeHtml(file.title)}</span>
          </button>`).join("")}
      </div>`
    : "";

  const cardsHtml = notesData.cards.length
    ? notesData.cards.map((card, idx) => {
        const blocksHtml = card.blocks.map((b) => {
          if (b.type === "p") {
            return `<p class="rev-p">${escapeHtml(b.text)}</p>`;
          }
          if (b.type === "list") {
            return `<ul class="rev-list">${b.items.map((it) => `<li>${escapeHtml(it)}</li>`).join("")}</ul>`;
          }
          if (b.type === "callout") {
            const ico = b.variant === "solution" ? ICONS.check : b.variant === "formula" ? ICONS.spark : ICONS.bulb;
            return `
              <div class="rev-callout rev-callout-${escapeHtml(b.variant)}">
                <div class="rev-co-head">
                  <span class="rev-co-ico" aria-hidden="true">${ico}</span>
                  <strong>${escapeHtml(b.title)}</strong>
                </div>
                <div class="rev-co-body">${escapeHtml(b.text).replace(/\n/g, "<br>")}</div>
              </div>`;
          }
          if (b.type === "table" && b.rows?.length) {
            const [headRow, ...bodyRows] = b.rows;
            return `
              <div class="rev-table-wrap">
                <table class="rev-table">
                  <thead><tr>${headRow.map((cell) => `<th>${escapeHtml(cell)}</th>`).join("")}</tr></thead>
                  <tbody>${bodyRows.map((row) => `<tr>${row.map((cell) => `<td>${escapeHtml(cell)}</td>`).join("")}</tr>`).join("")}</tbody>
                </table>
              </div>`;
          }
          if (b.type === "img") {
            return `
              <figure class="rev-figure">
                <button type="button" class="rev-img-btn" data-src="${escapeHtml(b.src)}" aria-label="Zoom diagram from ${escapeHtml(card.title)}">
                  <img src="${escapeHtml(b.src)}" alt="${escapeHtml(card.title)} diagram" loading="lazy" />
                  <span class="rev-zoom-badge mono">Click to zoom</span>
                </button>
              </figure>`;
          }
          return "";
        }).join("");

        return `
          <article class="rev-card rev-kind-${escapeHtml(card.kind || "topic")}" data-card-idx="${idx}">
            <div class="rev-card-head">
              <span class="rev-page-pill mono">p.${card.page || 1}</span>
              <h3>${escapeHtml(card.title)}</h3>
              <button type="button" class="rev-ask-ai" data-idx="${idx}" title="Ask AI about this section">
                ${ICONS.spark}<span>Ask AI</span>
              </button>
            </div>
            <div class="rev-card-body">${blocksHtml}</div>
          </article>`;
      }).join("")
    : `<div class="rev-empty-cards">
        <p>This document has no extractable text or diagrams for Revision Cards.</p>
        <button type="button" class="btn btn-primary" id="revSwitchPdfBtn">Open Original PDF</button>
      </div>`;

  // Prev / Next file navigation inside same subject & resource
  const ordered = getOrderedFiles(wsContext.slug, wsContext.resKey);
  const curIdx = ordered.findIndex((it) => it.file.href === href);
  const prevItem = curIdx > 0 ? ordered[curIdx - 1] : null;
  const nextItem = (curIdx >= 0 && curIdx < ordered.length - 1) ? ordered[curIdx + 1] : null;
  const pagerHtml = (prevItem || nextItem)
    ? `<nav class="rev-pager" aria-label="Topic navigation">
        ${prevItem
          ? `<button type="button" class="rev-nav-btn prev" data-nav="prev">
              <span class="mono">← Previous</span>
              <strong>${escapeHtml(prevItem.file.title)}</strong>
            </button>`
          : `<span></span>`}
        ${nextItem
          ? `<button type="button" class="rev-nav-btn next" data-nav="next">
              <span class="mono">Next →</span>
              <strong>${escapeHtml(nextItem.file.title)}</strong>
            </button>`
          : `<span></span>`}
      </nav>`
    : "";

  pdfCardsContainer.innerHTML = `
    <header class="rev-hero" style="--c:${s ? s.gradient[0] : "var(--purple)"}">
      <div class="rev-hero-pills">
        ${s ? `<span class="rev-pill rev-subj">${escapeHtml(s.name)}</span>` : ""}
        ${r ? `<span class="rev-pill">${escapeHtml(r.name)}</span>` : ""}
        ${chName ? `<span class="rev-pill">Ch. ${ci + 1} · ${escapeHtml(chName)}</span>` : ""}
        <span class="rev-pill mono">${notesData.pages} ${notesData.pages === 1 ? "page" : "pages"} · ${notesData.cards.length} ${notesData.cards.length === 1 ? "card" : "cards"}</span>
      </div>
      <h2>${escapeHtml(wsContext.fileTitle || title)}</h2>
      ${siblingHtml}
    </header>
    <div class="rev-stack">${cardsHtml}</div>
    ${pagerHtml}
  `;

  pdfCardsView.scrollTop = 0;

  pdfCardsContainer.querySelectorAll(".rev-sib-btn").forEach((btn) =>
    btn.addEventListener("click", () => {
      const sibHref = btn.dataset.href;
      const sibTitle = btn.dataset.title;
      const sibRes = btn.dataset.res;
      if (sibHref.toLowerCase().endsWith(".json")) {
        if (window.__openFlashcards) window.__openFlashcards(wsContext.slug, ci);
        return;
      }
      recordRecent(wsContext.slug, ci, sibRes);
      openFile(`${s.name} · ${sibTitle}`, sibHref, { slug: wsContext.slug, resKey: sibRes, ci, fileTitle: sibTitle });
    })
  );

  pdfCardsContainer.querySelectorAll(".rev-img-btn").forEach((btn) =>
    btn.addEventListener("click", () => {
      if (!wsLightbox || !wsLightboxImg) return;
      wsLightboxImg.src = btn.dataset.src;
      wsLightbox.hidden = false;
      wsLightboxClose?.focus();
    })
  );

  pdfCardsContainer.querySelectorAll(".rev-ask-ai").forEach((btn) =>
    btn.addEventListener("click", () => {
      const card = notesData.cards[+btn.dataset.idx];
      if (!card) return;
      const snippet = card.blocks
        .map((b) => b.text || (b.items ? b.items.join("; ") : ""))
        .filter(Boolean)
        .join("\n")
        .slice(0, 500);
      const q = `Explain "${card.title}" (${s ? s.name : ""} - ${chName || wsContext.fileTitle}) clearly with key exam points:\n${snippet}`;
      if (window.__askAI) window.__askAI(q);
    })
  );

  pdfCardsContainer.querySelector("#revSwitchPdfBtn")?.addEventListener("click", () => setWorkspaceMode("pdf"));

  pdfCardsContainer.querySelectorAll(".rev-nav-btn").forEach((btn) =>
    btn.addEventListener("click", () => {
      const target = btn.dataset.nav === "prev" ? prevItem : nextItem;
      if (!target) return;
      recordRecent(target.s.slug, target.ci, wsContext.resKey);
      openFile(`${target.s.name} · ${target.file.title}`, target.file.href, {
        slug: target.s.slug, resKey: wsContext.resKey, ci: target.ci, fileTitle: target.file.title,
      });
    })
  );
}

function setWorkspaceMode(mode) {
  wsContext.mode = mode;
  pdfViewToggle?.querySelectorAll(".ws-mode-btn").forEach((b) => {
    const on = b.dataset.mode === mode;
    b.classList.toggle("active", on);
    b.setAttribute("aria-pressed", String(on));
  });

  if (mode === "cards" && wsContext.hasCards) {
    if (pdfCardsView) {
      pdfCardsView.hidden = false;
      pdfCardsView.scrollTop = 0;
    }
    pdfFrame.hidden = true;
    pdfFrame.src = "about:blank";
    pdfFallback.hidden = true;
  } else {
    if (pdfCardsView) pdfCardsView.hidden = true;
    if (navigator.pdfViewerEnabled === false) {
      pdfFrame.hidden = true;
      pdfFallbackTitle.textContent = "Inline PDF preview isn't available here";
      pdfFallbackMsg.textContent = "Your browser can't show PDFs inside the page (common on phones). Download it to read — you'll stay right here.";
      pdfFallback.hidden = false;
    } else {
      pdfFallback.hidden = true;
      pdfFrame.hidden = false;
      pdfFrame.src = wsContext.href;
    }
  }
}

function openFile(title, href, explicitCtx = null) {
  const seq = ++fileLoadSeq;
  fileReturnFocus = document.activeElement;

  const ctx = inferFileContext(href, explicitCtx);
  wsContext.slug = ctx.slug;
  wsContext.resKey = ctx.resKey;
  wsContext.ci = ctx.ci;
  wsContext.href = href;
  wsContext.title = title || "Document";
  wsContext.fileTitle = ctx.fileTitle || title || "Document";
  if (ctx.ci >= 0) wsContext.expandedChapters.add(ctx.ci);

  pdfFrame.hidden = true;
  pdfFrame.src = "about:blank";
  pdfMedia.hidden = true;
  pdfMedia.replaceChildren();
  if (pdfCardsView) pdfCardsView.hidden = true;
  if (pdfCardsContainer) pdfCardsContainer.replaceChildren();
  if (wsLightbox) wsLightbox.hidden = true;
  pdfFallback.hidden = true;
  if (pdfViewToggle) pdfViewToggle.hidden = true;

  const { kind, ext } = fileKind(href);
  pdfTitle.textContent = title || "Document";
  pdfKind.textContent = ext ? ext.toUpperCase() : "FILE";

  const fname = href.split(/[?#]/)[0].split("/").pop() || "download";
  pdfDownload.href = href;
  pdfDownload.setAttribute("download", fname);
  pdfFallbackDownload.href = href;
  pdfFallbackDownload.setAttribute("download", fname);

  const notesData = kind === "pdf" ? getPdfNotes(href) : null;
  wsContext.hasCards = Boolean(notesData);

  renderWorkspaceSidebar();
  syncWsHeaderStatus();
  const pdfSolveBtn = document.getElementById("pdfSolveBtn");
  if (pdfSolveBtn) {
    pdfSolveBtn.hidden = !(window.StudySolver && window.StudySolver.getQuiz(href));
  }

  if (kind === "pdf") {
    if (notesData && pdfCardsView) {
      if (pdfViewToggle) pdfViewToggle.hidden = false;
      renderPdfCards(href, title, notesData);
      setWorkspaceMode("cards");
    } else {
      setWorkspaceMode("pdf");
    }
    if (wsAiPill) wsAiPill.hidden = false;
  } else if (kind === "image") {
    const img = document.createElement("img");
    img.alt = title || fname;
    img.src = href;
    img.addEventListener("error", () => {
      if (seq !== fileLoadSeq) return;
      pdfMedia.hidden = true;
      pdfMedia.replaceChildren();
      pdfFallbackTitle.textContent = "Couldn't preview this image";
      pdfFallbackMsg.textContent = "The image couldn't be loaded here. Download it to check on your device — StudyHub stays open.";
      pdfFallback.hidden = false;
    });
    pdfMedia.appendChild(img);
    pdfMedia.hidden = false;
    if (wsAiPill) wsAiPill.hidden = false;
  } else if (kind === "audio") {
    const audio = document.createElement("audio");
    audio.controls = true;
    audio.src = href;
    pdfMedia.appendChild(audio);
    pdfMedia.hidden = false;
    if (wsAiPill) wsAiPill.hidden = false;
  } else if (kind === "video") {
    const fileEntry = SUBJECTS.find((s) => s.slug === ctx.slug)?.fileLinks?.[ctx.resKey]?.[ctx.ci]?.find((f) => f.href === href);
    const wrap = document.createElement("div");
    wrap.className = "video-stage";
    const video = document.createElement("video");
    video.controls = true;
    video.preload = "metadata";
    video.playsInline = true;
    if (fileEntry?.poster) video.poster = fileEntry.poster;
    video.src = href;
    video.addEventListener("error", () => {
      if (seq !== fileLoadSeq) return;
      pdfMedia.hidden = true;
      pdfMedia.replaceChildren();
      pdfFallbackTitle.textContent = "Couldn't play this video here";
      pdfFallbackMsg.textContent = "The video couldn't be loaded in this view. Download it to watch on your device — StudyHub stays open.";
      pdfFallback.hidden = false;
    });
    wrap.appendChild(video);
    pdfMedia.appendChild(wrap);
    pdfMedia.hidden = false;
    if (wsAiPill) wsAiPill.hidden = false;
  } else if (kind === "text") {
    const pre = document.createElement("pre");
    pre.textContent = "Loading…";
    pdfMedia.appendChild(pre);
    pdfMedia.hidden = false;
    if (wsAiPill) wsAiPill.hidden = false;
    fetch(href)
      .then((res) => { if (!res.ok) throw new Error("HTTP " + res.status); return res.text(); })
      .then((txt) => {
        if (seq !== fileLoadSeq) return;
        pre.textContent = txt.length > 200000
          ? txt.slice(0, 200000) + "\n\n… (truncated at 200,000 characters — download for full file)"
          : txt;
      })
      .catch(() => {
        if (seq !== fileLoadSeq) return;
        pdfMedia.hidden = true;
        pdfMedia.replaceChildren();
        pdfFallbackTitle.textContent = "Couldn't load this file's text";
        pdfFallbackMsg.textContent = "This text file couldn't be read in the viewer. Download it to open on your device — StudyHub stays open.";
        pdfFallback.hidden = false;
      });
  } else {
    pdfFallbackTitle.textContent = "This file can't be previewed here";
    pdfFallbackMsg.textContent = `${ext ? "." + ext.toUpperCase() : "These"} files can't be previewed in the browser. Download it to open on your device — StudyHub stays open.`;
    pdfFallback.hidden = false;
    if (wsAiPill) wsAiPill.hidden = true;
  }

  pdfOverlay.classList.add("open");
  pdfOverlay.setAttribute("aria-hidden", "false");
  document.body.classList.add("modal-open");
  pdfClose.focus();
}

function closeFile() {
  fileLoadSeq++;
  pdfOverlay.classList.remove("open");
  pdfOverlay.setAttribute("aria-hidden", "true");
  pdfMedia.replaceChildren();
  pdfMedia.hidden = true;
  if (pdfCardsView) pdfCardsView.hidden = true;
  if (pdfCardsContainer) pdfCardsContainer.replaceChildren();
  if (wsLightbox) wsLightbox.hidden = true;
  if (wsAiPill) wsAiPill.hidden = true;
  pdfFallback.hidden = true;
  if (!overlay.classList.contains("open") && !document.querySelector(".flashcards-overlay.open")) {
    document.body.classList.remove("modal-open");
  }
  setTimeout(() => {
    if (!pdfOverlay.classList.contains("open")) {
      pdfFrame.hidden = true;
      pdfFrame.src = "about:blank";
    }
  }, 300);
  fileReturnFocus?.focus();
  fileReturnFocus = null;
}

pdfClose.addEventListener("click", closeFile);
pdfFallbackClose.addEventListener("click", closeFile);
pdfOverlay.addEventListener("click", (e) => { if (e.target === pdfOverlay) closeFile(); });
document.getElementById("pdfSolveBtn")?.addEventListener("click", () => {
  const href = wsContext.href, title = wsContext.title;
  closeFile();
  window.StudySolver?.open(href, title);
});
document.addEventListener("studysolver:submitted", () => {
  if (overlay.classList.contains("open") && currentSubject) renderChapters(currentResource);
});

pdfViewToggle?.querySelectorAll(".ws-mode-btn").forEach((btn) =>
  btn.addEventListener("click", () => setWorkspaceMode(btn.dataset.mode))
);

wsResourceSelect?.addEventListener("change", () => {
  wsContext.resKey = wsResourceSelect.value;
  renderWorkspaceTree();
});

wsSearchInput?.addEventListener("input", renderWorkspaceTree);

wsAllTopics?.addEventListener("click", () => {
  const slug = wsContext.slug;
  const resKey = wsContext.resKey;
  closeFile();
  if (!overlay.classList.contains("open") || currentSubject?.slug !== slug) {
    openModal(slug, resKey);
  }
});

wsSidebarToggle?.addEventListener("click", () => {
  if (window.innerWidth <= 860) {
    const open = pdfWindow.classList.toggle("ws-side-open");
    wsSidebarToggle.setAttribute("aria-expanded", String(open));
  } else {
    const collapsed = pdfWindow.classList.toggle("ws-collapsed");
    wsSidebarToggle.setAttribute("aria-expanded", String(!collapsed));
  }
});

wsSidebarClose?.addEventListener("click", () => {
  if (window.innerWidth <= 860) {
    pdfWindow.classList.remove("ws-side-open");
    wsSidebarToggle?.setAttribute("aria-expanded", "false");
  } else {
    pdfWindow.classList.add("ws-collapsed");
    wsSidebarToggle?.setAttribute("aria-expanded", "false");
  }
});

wsChapterStatus?.addEventListener("click", () => cycleChapterStatus(wsContext.slug, wsContext.ci));

wsAiPill?.addEventListener("click", () => {
  const s = SUBJECTS.find((x) => x.slug === wsContext.slug);
  const chName = (s && wsContext.ci >= 0) ? s.chapters[wsContext.ci] : "";
  const notes = getPdfNotes(wsContext.href);
  const firstText = notes?.cards?.slice(0, 2).flatMap((c) =>
    c.blocks.map((b) => b.text || (b.items ? b.items.join("; ") : ""))
  ).filter(Boolean).join(" ").slice(0, 450) || "";
  const prompt = `Help me understand "${wsContext.fileTitle || wsContext.title}" (${s ? s.name : ""}${chName ? " · " + chName : ""}) in simple steps with exam tips.${firstText ? "\n\nTopic summary: " + firstText : ""}`;
  if (window.__askAI) window.__askAI(prompt);
});

wsLightboxClose?.addEventListener("click", () => { wsLightbox.hidden = true; });
wsLightbox?.addEventListener("click", (e) => { if (e.target === wsLightbox) wsLightbox.hidden = true; });

addEventListener("keydown", (e) => {
  if (!pdfOverlay.classList.contains("open") || e.key !== "Tab") return;
  if (paletteOverlay.classList.contains("open")) return;
  const focusables = [...pdfWindow.querySelectorAll("a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), iframe:not([hidden]), audio, video")]
    .filter((el) => el.offsetParent !== null);
  if (!focusables.length) return;
  const first = focusables[0], last = focusables[focusables.length - 1];
  if (e.shiftKey && (document.activeElement === first || !pdfWindow.contains(document.activeElement))) {
    e.preventDefault();
    last.focus();
  } else if (!e.shiftKey && (document.activeElement === last || !pdfWindow.contains(document.activeElement))) {
    e.preventDefault();
    first.focus();
  }
});

/* ============================================================
   GLOBAL CHAPTER SEARCH
   ============================================================ */
const globalSearch = document.getElementById("globalSearch");
const searchResults = document.getElementById("searchResults");
let hlIndex = -1;

globalSearch.addEventListener("input", () => {
  const q = globalSearch.value.trim().toLowerCase();
  hlIndex = -1;
  if (!q) { hideGlobalResults(); return; }

  const matches = [];
  SUBJECTS.forEach((s) => s.chapters.forEach((ch, ci) => {
    if (ch.toLowerCase().includes(q)) matches.push({ subject: s, chapter: ch });
  }));

  searchResults.innerHTML = matches.length
    ? matches.slice(0, 12).map((m) => `
      <div class="search-result" data-slug="${m.subject.slug}">
        <span class="sr-chapter">${escapeHtml(m.chapter)}</span>
        <span class="sr-subject">${m.subject.name}</span>
      </div>`).join("")
    : `<div class="search-empty">No chapters found for “${escapeHtml(q)}”</div>`;

  searchResults.classList.add("active");
  searchResults.querySelectorAll(".search-result").forEach((row) =>
    row.addEventListener("click", () => {
      hideGlobalResults();
      globalSearch.value = "";
      openModal(row.dataset.slug, "blank");
    })
  );
});

function hideGlobalResults() { searchResults.classList.remove("active"); }

document.addEventListener("click", (e) => {
  if (!document.getElementById("heroSearch").contains(e.target)) hideGlobalResults();
});

/* ============================================================
   TOAST
   ============================================================ */
const toast = document.getElementById("toast");
let toastTimer;
function showToast(msg) {
  toast.textContent = msg;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 2600);
}

/* ============================================================
   COMPLETION EFFECT — minimal particle burst on a card
   ============================================================ */
function burstOn(el) {
  if (!el || prefersReduced) return;
  const b = document.createElement("div");
  b.className = "burst";
  b.setAttribute("aria-hidden", "true");
  for (let i = 0; i < 12; i++) {
    const p = document.createElement("i");
    const ang = (Math.PI * 2 * i) / 12 + Math.random() * 0.4;
    const r = 42 + Math.random() * 34;
    p.style.setProperty("--tx", `${Math.cos(ang) * r}px`);
    p.style.setProperty("--ty", `${Math.sin(ang) * r}px`);
    b.appendChild(p);
  }
  el.appendChild(b);
  setTimeout(() => b.remove(), 900);
}

/* ============================================================
   COUNT-UP — live stats animate once when they scroll into view
   (presentation only: values are the real LIB numbers)
   ============================================================ */
const statTargets = new Map([
  ["statSubjects", LIB.subjects],
  ["statChapters", LIB.chapters],
  ["statFiles", LIB.files],
  ["statPerChapter", RESOURCES.length],
]);
const statsIO = new IntersectionObserver((entries) => {
  entries.forEach((en) => {
    if (!en.isIntersecting) return;
    statsIO.disconnect();
    statTargets.forEach((target, id) => {
      const el = document.getElementById(id);
      if (prefersReduced || target === 0) { el.textContent = target; return; }
      const t0 = performance.now(), dur = 950;
      (function tick(now) {
        const p = Math.min((now - t0) / dur, 1);
        el.textContent = Math.round(target * (1 - Math.pow(1 - p, 3)));
        if (p < 1) requestAnimationFrame(tick);
      })(t0);
    });
  });
}, { threshold: 0.5 });
statsIO.observe(document.querySelector(".hero-bento"));

/* ============================================================
   STREAK + PRESENCE — real data: your activity days + open tabs
   ============================================================ */
function streakCount() {
  const set = new Set(DATES);
  let d = new Date();
  if (!set.has(dayKey(d))) d.setDate(d.getDate() - 1); /* streak alive if yesterday */
  let n = 0;
  while (set.has(dayKey(d))) { n++; d.setDate(d.getDate() - 1); }
  return n;
}

function initStreak() {
  const row = document.createElement("div");
  row.className = "streak-row";
  row.style.position = "relative";
  row.innerHTML = `
    <button type="button" class="streak-chip" id="streakChip" aria-expanded="false" title="Your real study log on this device">
      <span class="streak-flame" aria-hidden="true">${ICONS.flame}</span><span id="streakTxt">study log</span>
      <span class="mono" aria-hidden="true" style="display:inline-flex;opacity:.7">${ICONS.question}</span>
    </button>
    <div class="streak-pop" id="streakPop" hidden aria-live="polite"></div>
  `;
  document.getElementById("streakCell").appendChild(row);

  document.getElementById("streakChip").addEventListener("click", () => {
    const pop = document.getElementById("streakPop");
    pop.hidden = !pop.hidden;
    if (!pop.hidden) renderStreakPop();
  });

  const presence = document.createElement("span");
  presence.className = "presence";
  presence.title = "Real count of StudyHub tabs open on this device — no server, no fake numbers";
  presence.innerHTML = `<i aria-hidden="true"></i><span id="presenceTxt">…</span>`;
  row.appendChild(presence);

  initPresence();
}

function renderStreakPop() {
  const pop = document.getElementById("streakPop");
  const set = new Set(DATES);
  /* last 14 days, oldest first */
  const days = [];
  for (let i = 13; i >= 0; i--) {
    const d = new Date(); d.setDate(d.getDate() - i);
    days.push({ key: dayKey(d), label: d.toLocaleDateString(undefined, { weekday: "narrow" }) });
  }
  const n = streakCount();
  pop.innerHTML = `
    <div style="display:flex;gap:7px;align-items:center">
      ${days.map((d) => `<span class="sd ${set.has(d.key) ? "on" : ""} ${d.key === dayKey() ? "today" : ""}" title="${d.key}"></span>`).join("")}
    </div>
    <span style="font-size:11px">${n > 0 ? `${n}-day streak` : "no streak yet"} — days you actually opened files here</span>
  `;
}

function refreshStreak() {
  const txt = document.getElementById("streakTxt");
  if (!txt) return;
  const n = streakCount();
  txt.textContent = n > 0 ? `${n}-day streak` : `start a streak — ${LIB.files} real files waiting`;
  const pop = document.getElementById("streakPop");
  if (pop && !pop.hidden) renderStreakPop();
}

function initPresence() {
  let bc;
  try { bc = new BroadcastChannel("studyhub.presence.v1"); } catch { return; }
  const id = `t${Math.random().toString(36).slice(2)}`;
  const live = new Map([[id, Date.now()]]); /* this tab counts as present */
  const txt = document.getElementById("presenceTxt");

  const render = () => {
    const now = Date.now();
    [...live.entries()].forEach(([k, ts]) => { if (now - ts > 13000) live.delete(k); });
    txt.textContent = `${live.size} tab${live.size === 1 ? "" : "s"} studying here`;
  };
  bc.onmessage = (e) => {
    const { t, k } = e.data || {};
    if (!t) return;
    if (k === "bye") { live.delete(t); render(); }
    else { live.set(t, Date.now()); render(); }
  };
  const ping = () => { live.set(id, Date.now()); bc.postMessage({ t: id, k: "hb" }); render(); };
  ping(); /* count this tab instantly, then every 5s */
  setInterval(ping, 5000);
  addEventListener("pagehide", () => { try { bc.postMessage({ t: id, k: "bye" }); } catch {} });
}

/* ============================================================
   SESSION TRAY (bottom-right) — floating last 3 opens
   ============================================================ */
const tray = document.createElement("div");
tray.className = "tray";
tray.innerHTML = `
  <div class="tray-list" id="trayList"></div>
  <button type="button" class="tray-toggle mono" id="trayToggle" aria-expanded="false" title="Pick up where you left off">
    <span aria-hidden="true">${ICONS.clock}</span> Last sessions · <b>0</b>
  </button>
`;
document.body.appendChild(tray);

function renderTray() {
  const list = document.getElementById("trayList");
  const items = loadRecents().slice(0, 3);
  tray.style.display = items.length ? "" : "none";
  tray.querySelector("b").textContent = String(items.length);
  list.innerHTML = items.map((r, i) => {
    const s = SUBJECTS.find((x) => x.slug === r.slug);
    if (!s || !s.chapters[r.ci]) return "";
    const files = getFiles(s, r.res, r.ci);
    return `
      <button type="button" class="tray-item" data-slug="${s.slug}" data-res="${r.res}" data-name="${escapeHtml(s.chapters[r.ci])}"
              style="--c:${s.gradient[0]}; animation-delay:${i * 60}ms">
        <span class="tray-ico" aria-hidden="true">${ICONS[s.slug]}</span>
        <span style="min-width:0">
          <span class="ti-title">Chapter ${r.ci + 1} · ${escapeHtml(s.chapters[r.ci])}</span>
          <span class="ti-sub">${s.name} · ${files[0] ? escapeHtml(files[0].title) : r.res}</span>
        </span>
      </button>`;
  }).join("");
  list.querySelectorAll(".tray-item").forEach((btn) =>
    btn.addEventListener("click", () => {
      TrayEl.classList.remove("open");
      openChapter(btn.dataset.slug, btn.dataset.res, btn.dataset.name);
    }));
}
const TrayEl = tray;
document.getElementById("trayToggle").addEventListener("click", () => {
  const open = tray.classList.toggle("open");
  document.getElementById("trayToggle").setAttribute("aria-expanded", String(open));
});

/* ============================================================
   AMBIENT AUDIO WIDGET — WebAudio synthesised, zero assets
   ============================================================ */
function buildWidgets() {
  initStreak();

  const w = document.createElement("div");
  w.className = "audio-widget";
  w.innerHTML = `
    <div class="audio-panel" id="audioPanel">
      <div class="ap-row">
        <button type="button" class="audio-btn" id="audioPlay" aria-label="Play" aria-pressed="false">${ICONS.play}</button>
        <div class="audio-meta"><b id="audioName">Ambience</b><span>synthesised in-browser — no audio files</span></div>
      </div>
      <div class="ap-track" role="group" aria-label="Sound type">
        <button type="button" data-track="drone">Drone</button>
        <button type="button" data-track="rain">Rain</button>
      </div>
      <input class="ap-vol" type="range" id="audioVol" min="0" max="1" step="0.01" value="0.7" aria-label="Volume" />
    </div>
    <button type="button" class="audio-fab" id="audioFab" aria-expanded="false" title="Ambient focus sound" aria-label="Ambient focus sound">${ICONS.music}</button>
  `;
  document.body.appendChild(w);

  document.getElementById("audioFab").addEventListener("click", () => {
    const open = w.classList.toggle("open");
    document.getElementById("audioFab").setAttribute("aria-expanded", String(open));
  });

  /* WebAudio world */
  let actx = null, master = null, handle = null;
  let track = loadStore("studyhub.audio.v1", "drone");
  const VKEY = "studyhub.audio.v1.vol";
  let vol = loadStore(VKEY, 0.7);
  const playBtn = document.getElementById("audioPlay");
  const nameEl = document.getElementById("audioName");
  const volEl = document.getElementById("audioVol");
  volEl.value = String(vol);

  const syncTrackBtns = () =>
    w.querySelectorAll(".ap-track button").forEach((b) => {
      b.classList.toggle("sel", b.dataset.track === track);
      b.addEventListener("click", () => {
        track = b.dataset.track;
        saveStore("studyhub.audio.v1", track);
        syncTrackBtns();
        if (handle) { start(); } /* retune live */
        nameEl.textContent = track === "drone" ? "Drone" : "Rain";
      });
    });
  syncTrackBtns();
  nameEl.textContent = track === "drone" ? "Drone" : "Rain";

  function buildDrone(ctx, out) {
    const g = ctx.createGain(); g.gain.value = 0.0001; g.connect(out);
    const filt = ctx.createBiquadFilter(); filt.type = "lowpass"; filt.frequency.value = 330; filt.Q.value = 0.8; filt.connect(g);
    const oG = ctx.createGain(); oG.gain.value = 0.075; oG.connect(filt);
    const o1 = ctx.createOscillator(); o1.type = "sine"; o1.frequency.value = 110; o1.connect(oG);
    const o2 = ctx.createOscillator(); o2.type = "sawtooth"; o2.frequency.value = 55.4; o2.connect(oG);
    const lfo = ctx.createOscillator(); lfo.frequency.value = 0.07;
    const lfoG = ctx.createGain(); lfoG.gain.value = 130;
    lfo.connect(lfoG); lfoG.connect(filt.frequency);
    o1.start(); o2.start(); lfo.start();
    g.gain.linearRampToValueAtTime(1, ctx.currentTime + 1.2);
    return { stop: () => { try {
      g.gain.cancelScheduledValues(ctx.currentTime);
      g.gain.linearRampToValueAtTime(0.0001, ctx.currentTime + 0.4);
      setTimeout(() => { o1.stop(); o2.stop(); lfo.stop(); }, 600);
    } catch {} } };
  }

  function buildRain(ctx, out) {
    const len = 2 * ctx.sampleRate;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * 0.5;
    const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
    const filt = ctx.createBiquadFilter(); filt.type = "lowpass"; filt.frequency.value = 850;
    const g = ctx.createGain(); g.gain.value = 0.0001;
    src.connect(filt); filt.connect(g); g.connect(out);
    const lfo = ctx.createOscillator(); lfo.frequency.value = 0.16;
    const lfoG = ctx.createGain(); lfoG.gain.value = 0.07;
    lfo.connect(lfoG); lfoG.connect(g.gain);
    src.start(); lfo.start();
    g.gain.linearRampToValueAtTime(0.17, ctx.currentTime + 1.2);
    return { stop: () => { try {
      g.gain.cancelScheduledValues(ctx.currentTime);
      g.gain.linearRampToValueAtTime(0.0001, ctx.currentTime + 0.4);
      setTimeout(() => { src.stop(); lfo.stop(); }, 600);
    } catch {} } };
  }

  function stopAll() {
    if (handle) { handle.stop(); handle = null; }
    playBtn.innerHTML = ICONS.play;
    playBtn.setAttribute("aria-pressed", "false");
    document.getElementById("audioFab").classList.remove("playing");
  }
  function start() {
    stopAll();
    if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)();
    if (actx.state === "suspended") actx.resume();
    if (!master) { master = actx.createGain(); master.gain.value = vol; master.connect(actx.destination); }
    handle = track === "drone" ? buildDrone(actx, master) : buildRain(actx, master);
    playBtn.innerHTML = ICONS.pause;
    playBtn.setAttribute("aria-pressed", "true");
    document.getElementById("audioFab").classList.add("playing");
  }
  playBtn.addEventListener("click", () => (handle ? stopAll() : start()));
  volEl.addEventListener("input", () => {
    vol = +volEl.value;
    saveStore(VKEY, vol);
    if (master) master.gain.linearRampToValueAtTime(vol, actx.currentTime + 0.1);
  });
}

/* ============================================================
   OVERLAYS — quiz drawer / request modal / shortcut sheet
   ============================================================ */
function buildOverlays() {
  /* ---------- SHORTCUT CHEAT-SHEET (?) ---------- */
  const kbd = document.createElement("div");
  kbd.className = "kbd-overlay";
  kbd.innerHTML = `
    <div class="kbd-panel" role="dialog" aria-modal="true" aria-label="Keyboard shortcuts">
      <button type="button" class="modal-close" id="kbdClose" aria-label="Close">${ICONS.x}</button>
      <h3>Every shortcut, on one sheet</h3>
      <div class="kbd-list">
        <div class="kbd-row"><span>Search chapters</span><kbd>/</kbd></div>
        <div class="kbd-row"><span>Command palette</span><kbd>Ctrl/⌘K</kbd></div>
        <div class="kbd-row"><span>This cheat sheet</span><kbd>?</kbd></div>
        <div class="kbd-row"><span>Close topmost panel</span><kbd>Esc</kbd></div>
        <div class="kbd-row"><span>Open focused card</span><kbd>Enter / Space</kbd></div>
        <div class="kbd-row"><span>Filter: All / Active / Empty</span><kbd>click pills</kbd></div>
      </div>
      <p style="margin-top:14px;color:var(--text-3);font-size:12.5px">
        Honest note: these are all the shortcuts that exist — no hidden ones.
      </p>
    </div>`;
  document.body.appendChild(kbd);
  kbd.addEventListener("click", (e) => { if (e.target === kbd) closeKbd(); });
  document.getElementById("kbdClose").addEventListener("click", closeKbd);
  function closeKbd() { kbd.classList.remove("open"); kbd.setAttribute("aria-hidden", "true"); }
  window.__openKbd = () => { kbd.classList.add("open"); kbd.setAttribute("aria-hidden", "false"); };
  kbd.setAttribute("aria-hidden", "true");

  /* ---------- REQUEST MISSING FILE ---------- */
  const rq = document.createElement("div");
  rq.className = "request-overlay";
  rq.innerHTML = `
    <div class="request-panel" role="dialog" aria-modal="true" aria-label="Request a missing file">
      <button type="button" class="modal-close" id="rqClose" aria-label="Close">${ICONS.x}</button>
      <h3>Request a missing file</h3>
      <p class="rq-sub">There's no server here — instead, Copy builds a clear request
        you can paste to whoever uploads the files.</p>
      <div class="rq-grid">
        <label>Subject
          <select id="rqSubject">${SUBJECTS.map((s) => `<option>${s.name}</option>`).join("")}</select>
        </label>
        <label>Resource type
          <select id="rqResource">${RESOURCES.map((r) => `<option>${r.name}</option>`).join("")}</select>
        </label>
        <label class="full">What exactly?
          <textarea id="rqNote" placeholder="e.g. Chapter 3 — solved past-paper questions from the last 5 years"></textarea>
        </label>
      </div>
      <div class="rq-actions">
        <button type="button" class="btn btn-ghost" id="rqCancel">Cancel</button>
        <button type="button" class="btn btn-primary" id="rqCopy">Copy request</button>
      </div>
    </div>`;
  document.body.appendChild(rq);
  rq.addEventListener("click", (e) => { if (e.target === rq) closeRequest(); });
  document.getElementById("rqClose").addEventListener("click", closeRequest);
  document.getElementById("rqCancel").addEventListener("click", closeRequest);
  function closeRequest() { rq.classList.remove("open"); rq.setAttribute("aria-hidden", "true"); }
  rq.setAttribute("aria-hidden", "true");

  document.getElementById("rqCopy").addEventListener("click", async () => {
    const sName = document.getElementById("rqSubject").value;
    const rName = document.getElementById("rqResource").value;
    const note = document.getElementById("rqNote").value.trim();
    const text =
      `StudyHub request\nSubject: ${sName}\nResource: ${rName}\n` +
      (note ? `Details: ${note}\n` : "") +
      `(from StudyHub — counts are honest, this request is real)`;
    const btn = document.getElementById("rqCopy");
    const done = () => { btn.textContent = "Copied ✓"; setTimeout(() => (btn.textContent = "Copy request"), 1600); closeRequest(); showToast("Request copied — paste it to whoever uploads files"); };
    try { await navigator.clipboard.writeText(text); done(); }
    catch {
      const ta = document.createElement("textarea");
      ta.value = text; document.body.appendChild(ta); ta.select();
      try { document.execCommand("copy"); done(); }
      catch { showToast("Copy blocked — open DevTools-less browsers, type & screenshot instead"); }
      ta.remove();
    }
  });

  /* ---------- QUIZ DRAWER (rapid-fire) ---------- */
  const qz = document.createElement("div");
  qz.className = "quiz-overlay";
  qz.innerHTML = `
    <div class="quiz-panel" role="dialog" aria-modal="true" aria-label="Quiz me — rapid fire">
      <button type="button" class="modal-close" id="quizClose" aria-label="Close">${ICONS.x}</button>
      <div class="quiz-head">
        <h3>Rapid-fire</h3>
        <span class="quiz-timer mono" id="quizTimer">30</span>
      </div>
      <div class="quiz-rounds" id="quizRounds"></div>
      <div class="quiz-card" id="quizCard"></div>
    </div>`;
  document.body.appendChild(qz);
  qz.setAttribute("aria-hidden", "true");
  qz.addEventListener("click", (e) => { if (e.target === qz) closeQuiz(); });
  document.getElementById("quizClose").addEventListener("click", closeQuiz);
}
/* shims used before buildOverlays runs — safe no-ops */
function openRequest(slug = "") {
  if (!document.querySelector(".request-overlay")) return;
  const rq = document.querySelector(".request-overlay");
  if (slug) {
    const s = SUBJECTS.find((x) => x.slug === slug);
    if (s) document.getElementById("rqSubject").value = s.name;
  }
  document.getElementById("rqNote").value = "";
  rq.classList.add("open"); rq.setAttribute("aria-hidden", "false");
}
function openKbdSheet() { if (window.__openKbd) window.__openKbd(); }

/* ---------- QUIZ LOGIC (honest: real chapters, real papers) ---------- */
let quiz = null;
function quizPool(slug = null) {
  let pool = SUBJECTS
    .filter((s) => !slug || s.slug === slug)
    .flatMap((s) => s.chapters.map((ch, ci) => ({ s, ch, ci })))
    .filter((x) => RESOURCES.some((r) => getFiles(x.s, r.key, x.ci).length));
  /* shuffle — every round is a random real chapter, never an invented question */
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool;
}
function pickRevealFile(s, ci) {
  const pref = ["blank", "solved", ...RESOURCES.map((r) => r.key).filter((k) => k !== "blank" && k !== "solved")];
  for (const k of pref) {
    const files = getFiles(s, k, ci);
    if (files.length) return { res: k, file: files[Math.floor(Math.random() * files.length)] };
  }
  return null;
}
function openQuiz(slug = null) {
  const qz = document.querySelector(".quiz-overlay");
  if (!qz) return;
  const pool = quizPool(slug);
  if (!pool.length) {
    showToast(slug ? `${SUBJECTS.find((s) => s.slug === slug)?.name}: no real papers uploaded yet — quiz needs actual files`
                   : `No real papers uploaded yet — quiz needs actual files`);
    return;
  }
  quiz = { pool: pool.slice(0, 5), idx: 0, opened: 0, timer: null, left: 30 };
  qz.classList.add("open");
  qz.setAttribute("aria-hidden", "false");
  quizRender();
}
function closeQuiz() {
  const qz = document.querySelector(".quiz-overlay");
  if (!qz) return;
  if (quiz?.timer) clearInterval(quiz.timer);
  if (quiz && quiz.idx > 0) showToast(`Rapid-fire done — ${quiz.opened} real paper${quiz.opened === 1 ? "" : "s"} checked`);
  quiz = null;
  qz.classList.remove("open");
  qz.setAttribute("aria-hidden", "true");
}
function quizRender() {
  const qz = document.querySelector(".quiz-overlay");
  const rounds = document.getElementById("quizRounds");
  const card = document.getElementById("quizCard");
  const timer = document.getElementById("quizTimer");
  const total = quiz.pool.length;
  const i = quiz.idx;

  rounds.innerHTML = quiz.pool.map((_, k) =>
    `<i class="${k < i ? "done" : k === i ? "now" : ""}"></i>`).join("");

  if (i >= total) {
    clearInterval(quiz.timer);
    timer.textContent = "—";
    card.innerHTML = `
      <div class="quiz-done" style="display:flex">
        <div class="qbig">${quiz.opened}<span style="font-size:18px;color:var(--text-3)">/${total}</span></div>
        <div style="color:var(--text-2);font-size:14px">real papers checked against your recall</div>
        <div style="color:var(--text-3);font-size:12.5px">every question was yours — StudyHub only ever opens real files</div>
        <button type="button" class="btn btn-primary" id="quizAgain" style="margin-top:6px">Play another 5</button>
      </div>`;
    document.getElementById("quizAgain").addEventListener("click", () => {
      const pool = quizPool(null);
      quiz = { pool: pool.slice(0, 5), idx: 0, opened: 0, timer: null, left: 30 };
      quizRender();
    });
    return;
  }

  const { s, ch, ci } = quiz.pool[i];
  const reveal = pickRevealFile(s, ci);
  card.innerHTML = `
    <div class="quiz-ch-no">Round ${i + 1} of ${total} · ${s.name} · from the chapter list</div>
    <div class="quiz-ch-name">Chapter ${ci + 1}<br>${escapeHtml(ch)}</div>
    <div class="quiz-ask">Say what you remember out loud or on paper, then check yourself against the real paper.</div>
    <div class="quiz-actions">
      <button type="button" class="btn btn-primary" id="quizReveal">${reveal ? "Reveal the paper" : "No file — skip"}</button>
      <button type="button" class="btn btn-ghost" id="quizSkip">Skip round</button>
    </div>
  `;

  document.getElementById("quizReveal").addEventListener("click", () => {
    if (!reveal) { quizAdvance(false, true); return; }
    const r = RESOURCES.find((x) => x.key === reveal.res);
    recordRecent(s.slug, ci, r.key);
    openFile(`${s.name} · Chapter ${ci + 1} · ${reveal.file.title}`, reveal.file.href);
    quizAdvance(true);
  });
  document.getElementById("quizSkip").addEventListener("click", () => quizAdvance(false));

  /* per-round 30s countdown, honest — it just ends the round */
  quiz.left = 30;
  clearInterval(quiz.timer);
  timer.textContent = "30";
  timer.classList.remove("warn");
  quiz.timer = setInterval(() => {
    quiz.left -= 1;
    timer.textContent = String(Math.max(quiz.left, 0));
    if (quiz.left <= 5) timer.classList.add("warn");
    if (quiz.left <= 0) { showToast("Time — round ended"); quizAdvance(false, true); }
  }, 1000);
}
function quizAdvance(opened = false, silent = false) {
  if (!quiz) return;
  clearInterval(quiz.timer);
  if (opened) quiz.opened += 1;
  quiz.idx += 1;
  quizRender();
}

/* ============================================================
   CONTINUE STUDYING — your real open history (localStorage)
   ============================================================ */
const RECENT_KEY = "studyhub.recent.v1";
const continueSection = document.getElementById("continueSection");
const continueRow = document.getElementById("continueRow");

function loadRecents() {
  try { return JSON.parse(localStorage.getItem(RECENT_KEY)) || []; } catch { return []; }
}

function recordRecent(slug, chapterIdx, resKey) {
  const subject = SUBJECTS.find((s) => s.slug === slug);
  if (!subject || !getFiles(subject, resKey, chapterIdx).length) return; // only real opens
  markStreak(); /* studying = the streak's source of truth */
  try {
    const list = loadRecents().filter((r) => !(r.slug === slug && r.ci === chapterIdx));
    list.unshift({ slug, ci: chapterIdx, res: resKey, ts: Date.now() });
    localStorage.setItem(RECENT_KEY, JSON.stringify(list.slice(0, 4)));
    renderRecents();
    renderTray();
  } catch { /* storage unavailable — strip simply stays hidden */ }
}

function renderRecents() {
  const list = loadRecents();
  if (!list.length) {
    continueSection.hidden = true;
    continueRow.innerHTML = "";
    return;
  }
  continueSection.hidden = false;
  continueRow.innerHTML = list.map((r, i) => {
    const subject = SUBJECTS.find((s) => s.slug === r.slug);
    if (!subject || !subject.chapters[r.ci]) return "";
    const files = getFiles(subject, r.res, r.ci);
    const first = files[0];
    return `
      <button class="cont-card spot" data-slug="${subject.slug}" data-res="${r.res}" data-name="${escapeHtml(subject.chapters[r.ci])}"
              style="--c:${subject.gradient[0]}; animation-delay:${i * 70}ms; margin:0">
        <span class="cont-icon" aria-hidden="true">${ICONS[subject.slug]}</span>
        <span class="cont-body">
          <span class="cont-subject">${subject.name}</span>
          <span class="cont-title">Chapter ${r.ci + 1} · ${escapeHtml(subject.chapters[r.ci])}</span>
          <span class="cont-meta">${first ? escapeHtml(first.title) : ""}</span>
        </span>
        <span class="cont-go" aria-hidden="true">${ICONS.arrow}</span>
      </button>`;
  }).join("");

  continueRow.querySelectorAll(".cont-card").forEach((btn) =>
    btn.addEventListener("click", () => openChapter(btn.dataset.slug, btn.dataset.res, btn.dataset.name))
  );
}

function openChapter(slug, resKey, chapterName) {
  openModal(slug, resKey);
  modalSearch.value = chapterName;   // pre-filtered to that chapter
  renderChapters(currentResource);
}
document.getElementById("clearRecentsBtn")?.addEventListener("click", () => {
  try { localStorage.removeItem(RECENT_KEY); } catch { /* ignore */ }
  renderRecents();
  renderTray();
  showToast("Continue studying cleared");
});
renderRecents();

/* ============================================================
   COMMAND PALETTE — Ctrl/⌘+K everywhere
   ============================================================ */
const paletteOverlay = document.getElementById("paletteOverlay");
const paletteInput = document.getElementById("paletteInput");
const paletteResults = document.getElementById("paletteResults");
let palAll = [], palFiltered = [], palSel = 0;

function buildPaletteItems() {
  palAll = [
    ...SUBJECTS.map((s) => {
      const files = totalFiles(s);
      return {
        group: "subjects",
        icon: ICONS[s.slug],
        title: `Open ${s.name} explorer`,
        sub: `${s.chapters.length} chapters · ${files} files live`,
        action: () => openModal(s.slug),
      };
    }),
    { group: "commands", icon: ICONS.flashcards, title: "Quiz me — rapid-fire", sub: "random chapters · real papers", action: () => openQuiz() },
    { group: "commands", icon: ICONS.question, title: "Keyboard shortcuts", sub: "? cheat sheet", action: () => openKbdSheet() },
    ...SUBJECTS.flatMap((s) => s.chapters.map((ch, ci) => {
      const files = RESOURCES.reduce((n, r) => n + getFiles(s, r.key, ci).length, 0);
      return {
        group: "chapters",
        icon: ICONS.notes,
        title: ch,
        sub: `${s.name}${files ? ` · ${files} file${files === 1 ? "" : "s"} live` : ""}`,
        action: () => openChapter(s.slug, "blank", ch),
      };
    })),
  ];
}

function renderPalette(filter = "") {
  const q = filter.trim().toLowerCase();
  palFiltered = palAll.filter((it) => !q || it.title.toLowerCase().includes(q) || it.sub.toLowerCase().includes(q));
  palSel = 0;

  if (!palFiltered.length) {
    paletteResults.innerHTML = `<div class="pal-empty">Nothing matches “${escapeHtml(filter)}”</div>`;
    return;
  }

  let html = "", lastGroup = "";
  palFiltered.forEach((it, i) => {
    if (it.group !== lastGroup) {
      html += `<div class="pal-group">${it.group}</div>`;
      lastGroup = it.group;
    }
    html += `
      <div class="pal-item ${i === palSel ? "hl" : ""}" data-i="${i}" role="option" aria-selected="${i === palSel}">
        ${it.icon}<span class="pi-title">${escapeHtml(it.title)}</span><span class="pi-sub mono">${escapeHtml(it.sub)}</span>
      </div>`;
  });
  paletteResults.innerHTML = html;

  paletteResults.querySelectorAll(".pal-item").forEach((el) => {
    el.addEventListener("mouseenter", () => { palSel = +el.dataset.i; highlightPal(); });
    el.addEventListener("click", () => { const item = palFiltered[+el.dataset.i]; closePalette(); item.action(); });
  });
}

function highlightPal() {
  paletteResults.querySelectorAll(".pal-item").forEach((el, i) => {
    el.classList.toggle("hl", i === palSel);
    el.setAttribute("aria-selected", i === palSel);
  });
  paletteResults.querySelector(".pal-item.hl")?.scrollIntoView({ block: "nearest" });
}

function palMove(dir) {
  if (!palFiltered.length) return;
  palSel = Math.min(Math.max(palSel + dir, 0), palFiltered.length - 1);
  highlightPal();
}

function togglePalette() {
  paletteOverlay.classList.contains("open") ? closePalette() : openPalette();
}
function openPalette() {
  buildPaletteItems();
  renderPalette();
  paletteInput.value = "";
  paletteOverlay.classList.add("open");
  paletteOverlay.setAttribute("aria-hidden", "false");
  setTimeout(() => paletteInput.focus(), 30);
}
function closePalette() {
  paletteOverlay.classList.remove("open");
  paletteOverlay.setAttribute("aria-hidden", "true");
}

paletteInput.addEventListener("input", () => renderPalette(paletteInput.value));
paletteOverlay.addEventListener("click", (e) => { if (e.target === paletteOverlay) closePalette(); });
document.getElementById("navChip").addEventListener("click", openPalette);
document.getElementById("navPal").addEventListener("click", openPalette);

/* ============================================================
   GLOBAL KEYBOARD
   ============================================================ */
addEventListener("keydown", (e) => {
  /* ---- command palette (Ctrl/⌘+K) ---- */
  if ((e.ctrlKey || e.metaKey) && (e.key === "k" || e.key === "K")) {
    e.preventDefault();
    togglePalette();
    return;
  }
  if (paletteOverlay.classList.contains("open")) {
    if (e.key === "Escape") { closePalette(); return; }
    if (e.key === "ArrowDown") { e.preventDefault(); palMove(1); return; }
    if (e.key === "ArrowUp") { e.preventDefault(); palMove(-1); return; }
    if (e.key === "Enter") {
      e.preventDefault();
      const item = palFiltered[palSel];
      if (item) { closePalette(); item.action(); }
      return;
    }
    return;
  }

  if (e.key === "Escape") {
    if (document.querySelector(".ai-widget.open")) {
      document.querySelector(".ai-widget").classList.remove("open");
      document.getElementById("aiFab")?.setAttribute("aria-expanded", "false");
      return;
    }
    if (wsLightbox && !wsLightbox.hidden) { wsLightbox.hidden = true; return; }
    if (document.querySelector(".flashcards-overlay.open")) { window.__closeFlashcards(); return; }
    if (pdfOverlay.classList.contains("open")) closeFile();
    else if (document.querySelector(".quiz-overlay.open")) closeQuiz();
    else if (document.querySelector(".request-overlay.open")) document.querySelector(".request-overlay").classList.remove("open");
    else if (document.querySelector(".kbd-overlay.open")) document.querySelector(".kbd-overlay").classList.remove("open");
    else if (document.querySelector(".audio-widget.open")) document.querySelector(".audio-widget").classList.remove("open");
    else { closeModal(); hideGlobalResults(); }
    return;
  }
  if (e.key === "?" && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) {
    e.preventDefault();
    openKbdSheet();
    return;
  }
  if (e.key === "/" && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) {
    e.preventDefault();
    globalSearch.focus();
    return;
  }
  if (!searchResults.classList.contains("active")) return;
  const rows = [...searchResults.querySelectorAll(".search-result")];
  if (e.key === "ArrowDown") { e.preventDefault(); hlIndex = Math.min(hlIndex + 1, rows.length - 1); }
  else if (e.key === "ArrowUp") { e.preventDefault(); hlIndex = Math.max(hlIndex - 1, 0); }
  else if (e.key === "Enter" && rows[hlIndex]) { rows[hlIndex].click(); return; }
  else return;
  rows.forEach((r, i) => r.classList.toggle("hl", i === hlIndex));
  rows[hlIndex]?.scrollIntoView({ block: "nearest" });
});

/* ============================================================
   AI STUDY ASSISTANT — Coarena Model API (OpenAI-compatible)
   ============================================================ */
(function initAI() {
  const AI_KEY_STORAGE = "studyhub.ai.key";
  const AI_URL = "https://coarena.ai/api/v1/chat/completions";
  const AI_FEEDBACK = "https://coarena.ai/api/v1/feedback";
  const AI_MODEL = "deepseek-v4-1-flash-1017";
  const AI_HISTORY_KEY = "studyhub.ai.v1";

  function getApiKey() {
    let key = localStorage.getItem(AI_KEY_STORAGE) || "";
    if (!key) {
      key = (window.prompt("Enter your Coarena API key:") || "").trim();
      if (key) localStorage.setItem(AI_KEY_STORAGE, key);
    }
    return key;
  }
  const AI_SYSTEM = "You are StudyHub's study assistant. You help students with Biology, Chemistry, Maths, and Physics. Be concise, accurate, and encouraging. Use markdown-style formatting (bold with **, lists with -, code with backticks). If you don't know something, say so honestly. Never invent facts.";

  const w = document.createElement("div");
  w.className = "ai-widget";
  w.innerHTML = `
    <div class="ai-panel" id="aiPanel">
      <div class="ai-head">
        <h3>Study Assistant</h3>
        <span class="ai-model">${AI_MODEL}</span>
        <button type="button" class="modal-close" id="aiClose" aria-label="Close">${ICONS.x}</button>
      </div>
      <div class="ai-msgs" id="aiMsgs"></div>
      <div class="ai-input-row">
        <input type="text" id="aiInput" placeholder="Ask about any topic…" autocomplete="off" />
        <button type="button" id="aiSend">Send</button>
      </div>
    </div>
    <button type="button" class="ai-fab" id="aiFab" aria-expanded="false" title="AI study assistant" aria-label="AI study assistant">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/><path d="M9 10h6M9 14h4"/></svg>
    </button>
  `;
  document.body.appendChild(w);

  const panel = document.getElementById("aiPanel");
  const msgs = document.getElementById("aiMsgs");
  const input = document.getElementById("aiInput");
  const sendBtn = document.getElementById("aiSend");
  const fab = document.getElementById("aiFab");
  const closeBtn = document.getElementById("aiClose");

  let history = loadStore(AI_HISTORY_KEY, []);
  let busy = false;

  function saveHistory() { saveStore(AI_HISTORY_KEY, history.slice(-40)); }

  function renderMessages() {
    if (!history.length) {
      msgs.innerHTML = `
        <div class="ai-empty">
          <b>Study Assistant</b>
          Ask me anything about Biology, Chemistry, Maths, or Physics.
          <div class="ai-suggest">
            <button data-q="Explain osmoregulation in simple terms">Osmoregulation</button>
            <button data-q="What is the difference between mitosis and meiosis?">Mitosis vs meiosis</button>
            <button data-q="Explain Newton's second law with an example">Newton's 2nd law</button>
            <button data-q="What are the key differences between acids and bases?">Acids vs bases</button>
          </div>
        </div>`;
      msgs.querySelectorAll(".ai-suggest button").forEach((b) =>
        b.addEventListener("click", () => { input.value = b.dataset.q; send(); })
      );
      return;
    }
    msgs.innerHTML = history.map((m, i) => {
      if (m.role === "user") {
        return `<div class="ai-msg user">${escapeHtml(m.content)}</div>`;
      }
      const requestId = m.request_id || "";
      return `<div class="ai-msg assistant" data-rid="${escapeHtml(requestId)}">
        ${formatAI(m.content)}
        ${requestId ? `<div class="ai-feedback">
          <button type="button" class="ai-up ${m.voted === "up" ? "voted" : ""}" data-i="${i}">👍 helpful</button>
          <button type="button" class="ai-down ${m.voted === "down" ? "voted" : ""}" data-i="${i}">👎 not helpful</button>
        </div>` : ""}
        <div class="ai-meta">${AI_MODEL}</div>
      </div>`;
    }).join("");
    // wire feedback buttons
    msgs.querySelectorAll(".ai-up, .ai-down").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = +btn.dataset.i;
        const msg = history[idx];
        if (!msg || !msg.request_id || msg.voted) return;
        const rating = btn.classList.contains("ai-up") ? 1 : -1;
        msg.voted = btn.classList.contains("ai-up") ? "up" : "down";
        saveHistory();
        // update UI
        const fb = btn.parentElement;
        fb.querySelectorAll("button").forEach((b) => b.classList.remove("voted"));
        btn.classList.add("voted");
        // send feedback
        fetch(AI_FEEDBACK, {
          method: "POST",
          headers: { "Content-Type": "application/json", "Authorization": "Bearer " + getApiKey() },
          body: JSON.stringify({ request_id: msg.request_id, rating, note: null, tags: [] }),
        }).catch(() => {});
      });
    });
    msgs.scrollTop = msgs.scrollHeight;
  }

  function formatAI(text) {
    // lightweight markdown: bold, italic, code, lists
    let html = escapeHtml(text);
    html = html.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
    html = html.replace(/`([^`]+)`/g, "<code style='background:#FFE566;border:1px solid #111;padding:0 4px;border-radius:4px;font-family:var(--font-mono);font-size:12px'>$1</code>");
    html = html.replace(/\n/g, "<br>");
    return html;
  }

  async function send() {
    const text = input.value.trim();
    if (!text || busy) return;
    busy = true;
    sendBtn.disabled = true;
    input.value = "";
    history.push({ role: "user", content: text });
    renderMessages();
    // typing indicator
    const typing = document.createElement("div");
    typing.className = "ai-typing";
    typing.id = "aiTyping";
    typing.innerHTML = "<i></i><i></i><i></i>";
    msgs.appendChild(typing);
    msgs.scrollTop = msgs.scrollHeight;

    try {
      const res = await fetch(AI_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json", "Authorization": "Bearer " + getApiKey() },
        body: JSON.stringify({
          model: AI_MODEL,
          messages: [{ role: "system", content: AI_SYSTEM }].concat(history.map((m) => ({ role: m.role, content: m.content }))),
          max_tokens: 600,
          temperature: 0.7,
        }),
      });
      if (!res.ok) throw new Error("API " + res.status);
      const data = await res.json();
      const reply = data?.choices?.[0]?.message?.content || "Sorry, I couldn't generate a response.";
      const requestId = data?.id || null;
      history.push({ role: "assistant", content: reply, request_id: requestId });
      saveHistory();
    } catch (e) {
      history.push({ role: "assistant", content: "Sorry, I ran into an error: " + (e.message || "network issue").replace(/</g, "&lt;") });
      saveHistory();
    } finally {
      busy = false;
      sendBtn.disabled = false;
      const t = document.getElementById("aiTyping");
      if (t) t.remove();
      renderMessages();
      input.focus();
    }
  }

  function toggle() {
    const open = w.classList.toggle("open");
    fab.setAttribute("aria-expanded", String(open));
    if (open) { input.focus(); renderMessages(); }
  }
  window.__askAI = (promptText) => {
    w.classList.add("open");
    fab.setAttribute("aria-expanded", "true");
    renderMessages();
    input.value = promptText;
    if (!busy) send();
    else input.focus();
  };
  fab.addEventListener("click", toggle);
  closeBtn.addEventListener("click", () => { w.classList.remove("open"); fab.setAttribute("aria-expanded", "false"); });
  sendBtn.addEventListener("click", send);
  input.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } });
  renderMessages();
})();

/* ============================================================
   END
   ============================================================ */

/* ============================================================
   FLASHCARD REVIEWER — real JSON decks, flip-to-reveal
   Progress (known cards) stored honestly in localStorage
   ============================================================ */
const FC_KEY = "studyhub.fc.v1";
let FC = loadStore(FC_KEY, {});
function fcKey(slug, ci) { return `${slug}:${ci}`; }
function fcState(slug, ci) {
  const k = fcKey(slug, ci);
  if (!FC[k]) FC[k] = { known: [], idx: 0 };
  return FC[k];
}
function saveFC() { saveStore(FC_KEY, FC); }

function buildFlashcardsOverlay() {
  if (document.querySelector(".flashcards-overlay")) return;
  const fo = document.createElement("div");
  fo.className = "flashcards-overlay";
  fo.innerHTML = `
    <div class="flashcards-panel" role="dialog" aria-modal="true" aria-label="Flashcard reviewer">
      <button type="button" class="modal-close" id="fcClose" aria-label="Close">${ICONS.x}</button>
      <div class="flc-head">
        <h3 id="fcTitle">Flashcards</h3>
        <span id="fcTopic" class="flc-topic"></span>
      </div>
      <div class="flc-pills" id="fcPills"></div>
      <div class="flc-track">
        <span id="fcProgress">0 / 0</span>
        <b id="fcKnown">0 known</b>
      </div>
      <div class="flc-card" id="fcCard" role="button" tabindex="0" aria-label="Flip card">
        <div class="flc-inner" id="fcInner">
          <div class="flc-face front" id="fcFront">
            <span class="flc-topic-badge" id="fcFaceTopic"></span>
            <div class="flc-front" id="fcFrontText"></div>
          </div>
          <div class="flc-face back" id="fcBack">
            <div class="flc-back" id="fcBackText"></div>
          </div>
        </div>
      </div>
      <div class="flc-hint" id="fcHint"><b>Hint:</b> <span id="fcHintText"></span></div>
      <div class="flc-nav">
        <button type="button" class="flc-btn" id="fcPrev">Previous</button>
        <button type="button" class="flc-btn primary" id="fcFlip">Flip card</button>
        <button type="button" class="flc-btn" id="fcNext">Next</button>
      </div>
      <div class="flc-actions">
        <button type="button" class="flc-btn" id="fcHintBtn">Show hint</button>
        <button type="button" class="flc-btn" id="fcKnownBtn">I knew it</button>
        <button type="button" class="flc-btn" id="fcReset">Reset deck</button>
      </div>
    </div>`;
  document.body.appendChild(fo);
  fo.setAttribute("aria-hidden", "true");
  fo.addEventListener("click", (e) => { if (e.target === fo) closeFlashcards(); });
  document.getElementById("fcClose").addEventListener("click", closeFlashcards);

  let current = null; /* {slug, ci, allCards, cards, idx, topicFilter, flipped} */
  let returnFocus = null;

  const elTitle = document.getElementById("fcTitle");
  const elTopic = document.getElementById("fcTopic");
  const elPills = document.getElementById("fcPills");
  const elProgress = document.getElementById("fcProgress");
  const elKnown = document.getElementById("fcKnown");
  const elInner = document.getElementById("fcInner");
  const elFront = document.getElementById("fcFrontText");
  const elBack = document.getElementById("fcBackText");
  const elFaceTopic = document.getElementById("fcFaceTopic");
  const elHint = document.getElementById("fcHint");
  const elHintText = document.getElementById("fcHintText");

  function renderCard() {
    if (!current) return;
    const { cards, idx } = current;
    const c = cards[idx];
    elFaceTopic.textContent = c.topic;
    elFront.textContent = c.front;
    elBack.textContent = c.back;
    elHintText.textContent = c.hint;
    elHint.classList.remove("show");
    document.getElementById("fcHintBtn").textContent = "Show hint";
    elInner.classList.remove("flipped");
    current.flipped = false;
    const st = fcState(current.slug, current.ci);
    if (!current.topicFilter) { st.idx = idx; saveFC(); }
    const known = new Set(st.known);
    elProgress.textContent = `${idx + 1} / ${cards.length}`;
    elKnown.textContent = `${known.size} known`;
    document.getElementById("fcKnownBtn").textContent = known.has(c.id) ? "✓ Known" : "I knew it";
    document.getElementById("fcPrev").disabled = idx === 0;
    document.getElementById("fcNext").disabled = idx === cards.length - 1;
  }

  function renderPills() {
    if (!current) return;
    const topics = ["All", ...new Set(current.allCards.map((c) => c.topic))];
    elPills.innerHTML = topics.map((t) =>
      `<button type="button" class="flc-pill ${current.topicFilter === t ? "sel" : (t === "All" && !current.topicFilter ? "sel" : "")}" data-t="${escapeHtml(t)}">${escapeHtml(t)}</button>`
    ).join("");
    elPills.querySelectorAll(".flc-pill").forEach((b) =>
      b.addEventListener("click", () => {
        elPills.querySelectorAll(".flc-pill").forEach((x) => x.classList.remove("sel"));
        b.classList.add("sel");
        applyFilter();
      })
    );
  }

  function applyFilter() {
    if (!current) return;
    const sel = elPills.querySelector(".flc-pill.sel");
    current.topicFilter = (sel && sel.dataset.t !== "All") ? sel.dataset.t : null;
    current.cards = current.allCards.filter((c) => !current.topicFilter || c.topic === current.topicFilter);
    current.idx = 0;
    renderPills();
    renderCard();
  }

  async function openFlashcards(slug, ci) {
    const s = SUBJECTS.find((x) => x.slug === slug);
    if (!s || !s.fileLinks?.flashcards?.[ci]?.length) { showToast("No flashcard deck for this chapter."); return; }
    const href = s.fileLinks.flashcards[ci][0].href;
    let cards;
    try {
      const res = await fetch(href);
      if (!res.ok) throw new Error("deck load failed");
      cards = await res.json();
      const ok = Array.isArray(cards) && cards.length > 0 && cards.every((c) =>
        c && (typeof c.id === "string" || typeof c.id === "number") && typeof c.front === "string" && typeof c.back === "string"
      );
      if (!ok) throw new Error("Invalid flashcard deck");
    } catch (e) {
      showToast("Could not load flashcard deck.");
      document.body.classList.remove("modal-open");
      return;
    }
    returnFocus = document.activeElement;
    const savedIndex = fcState(slug, ci).idx;
    current = { slug, ci, allCards: cards, cards: [...cards], idx: Number.isInteger(savedIndex) ? Math.max(0, Math.min(savedIndex, cards.length - 1)) : 0, topicFilter: null, flipped: false };
    elTitle.textContent = `${s.name} · ${s.chapters[ci]}`;
    renderPills();
    renderCard();
    fo.classList.add("open");
    fo.setAttribute("aria-hidden", "false");
    document.body.classList.add("modal-open");
    document.getElementById("fcCard").focus();
  }

  function closeFlashcards() {
    fo.classList.remove("open");
    fo.setAttribute("aria-hidden", "true");
    if (!overlay.classList.contains("open") && !pdfOverlay.classList.contains("open")) document.body.classList.remove("modal-open");
    current = null;
    returnFocus?.focus();
  }

  document.getElementById("fcFlip").addEventListener("click", () => {
    if (!current) return;
    current.flipped = !current.flipped;
    elInner.classList.toggle("flipped", current.flipped);
  });
  document.getElementById("fcCard").addEventListener("click", () => {
    if (!current) return;
    current.flipped = !current.flipped;
    elInner.classList.toggle("flipped", current.flipped);
  });
  document.getElementById("fcNext").addEventListener("click", () => {
    if (!current) return;
    current.idx = Math.min(current.idx + 1, current.cards.length - 1);
    renderCard();
  });
  document.getElementById("fcPrev").addEventListener("click", () => {
    if (!current) return;
    current.idx = Math.max(current.idx - 1, 0);
    renderCard();
  });
  document.getElementById("fcHintBtn").addEventListener("click", () => {
    elHint.classList.toggle("show");
    document.getElementById("fcHintBtn").textContent = elHint.classList.contains("show") ? "Hide hint" : "Show hint";
  });
  document.getElementById("fcKnownBtn").addEventListener("click", () => {
    if (!current) return;
    const st = fcState(current.slug, current.ci);
    const c = current.cards[current.idx];
    const known = new Set(st.known);
    if (known.has(c.id)) known.delete(c.id);
    else known.add(c.id);
    st.known = [...known];
    saveFC();
    renderCard();
  });
  document.getElementById("fcReset").addEventListener("click", () => {
    if (!current) return;
    FC[fcKey(current.slug, current.ci)] = { known: [], idx: 0 };
    current.idx = 0;
    saveFC();
    renderCard();
    showToast("Deck progress reset.");
  });
  addEventListener("keydown", (e) => {
    if (!fo.classList.contains("open") || !current || paletteOverlay.classList.contains("open")) return;
    if (e.key === "Tab") {
      const controls = [...fo.querySelectorAll('button:not(:disabled), [tabindex="0"]')];
      const first = controls[0], last = controls[controls.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      return;
    }
    if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
    if ((e.key === " " || e.key === "Enter") && e.target.id === "fcCard") { e.preventDefault(); current.flipped = !current.flipped; elInner.classList.toggle("flipped", current.flipped); return; }
    if (e.key === "ArrowRight") { if (current) { current.idx = Math.min(current.idx + 1, current.cards.length - 1); renderCard(); } return; }
    if (e.key === "ArrowLeft") { if (current) { current.idx = Math.max(current.idx - 1, 0); renderCard(); } return; }
    if (e.key === "h") { document.getElementById("fcHintBtn").click(); }
  });
  window.__openFlashcards = openFlashcards;
  window.__closeFlashcards = closeFlashcards;
}
