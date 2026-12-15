/* SEC website app. Plain JavaScript, no build step.
 * Data lives in Firebase (Auth + Firestore). Paste the Firebase keys into js/config.js (see SETUP.md). */

const CFG = window.SEC_CONFIG || {};
const FB_VERSION = "12.12.0";
// Only Towson addresses can request membership (also enforced in firestore.rules).
const TOWSON_EMAIL = /@(students\.)?towson\.edu$/i;
const NOT_CONFIGURED = !CFG.firebase || !CFG.firebase.apiKey || CFG.firebase.apiKey.startsWith("PASTE");

/* ---------------------------------------------------------------- helpers */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const safeUrl = (u) => {
  const s = String(u || "").trim();
  if (/^https?:\/\//i.test(s) || /^mailto:/i.test(s)) return s;
  if (/^files\/[\w.\-\/]+$/.test(s)) return s; // files hosted with the site
  return "";
};
const nl2br = (s) => esc(s).replace(/\n/g, "<br>");
const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
const initials = (n) => (n || "?").split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase();
const byOrder = (a, b) => (a.order ?? 999) - (b.order ?? 999) || String(a.title).localeCompare(String(b.title));

function toast(msg) {
  const t = $("#toast");
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(toast._t);
  toast._t = setTimeout(() => t.classList.remove("show"), 2800);
}

// Dates are stored as local "YYYY-MM-DDTHH:MM" strings. Empty = TBA.
const parseDate = (s) => (s ? new Date(s) : null);
const isPast = (m) => { const d = parseDate(m.date); return d ? d.getTime() + 2 * 3600e3 < Date.now() : false; };
const fmtDate = (s, opts) => { const d = parseDate(s); return d ? d.toLocaleString("en-US", opts) : "Date TBA"; };
const fmtLong = (s) => fmtDate(s, { weekday: "long", month: "long", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" });

const ICONS = {
  calendar: '<path d="M7 3v3M17 3v3M4 9h16M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Z"/>',
  pin: '<path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21Z"/><circle cx="12" cy="9.5" r="2.5"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  code: '<path d="m8 8-4 4 4 4M16 8l4 4-4 4M14 5l-4 14"/>',
  briefcase: '<path d="M4 8h16v11H4zM9 8V5h6v3M4 13h16"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 7M18 14a6 6 0 0 1 3.5 6"/>',
  bolt: '<path d="M13 2 4 14h7l-1 8 9-12h-7l1-8Z"/>',
  link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  discord: '<path d="M8 7.5a14 14 0 0 1 8 0M7 17c3 1.3 7 1.3 10 0M8.5 4.5 7 4C5 4.6 3.6 5.6 3 6.6 1.6 10 1.5 13.5 2 17c1.4 1.2 3 2 4.6 2.4l1-2M15.5 4.5 17 4c2 .6 3.4 1.6 4 2.6 1.4 3.4 1.5 6.9 1 10.4-1.4 1.2-3 2-4.6 2.4l-1-2"/><circle cx="9" cy="12.5" r="1.3"/><circle cx="15" cy="12.5" r="1.3"/>',
  github: '<path d="M9 19c-4 1.3-4-2-6-2.5M15 21v-3.5c0-1 .1-1.4-.5-2 2.8-.3 5.5-1.4 5.5-6a4.6 4.6 0 0 0-1.3-3.2 4.2 4.2 0 0 0-.1-3.2s-1-.3-3.3 1.3a11.4 11.4 0 0 0-6 0C7 2.8 6 3.1 6 3.1a4.2 4.2 0 0 0-.1 3.2A4.6 4.6 0 0 0 4.6 9.5c0 4.6 2.7 5.7 5.5 6-.6.6-.6 1.2-.5 2V21"/>',
  mail: '<path d="M3 6h18v12H3z"/><path d="m3 7 9 6 9-6"/>',
  instagram: '<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r=".8"/>',
  linkedin: '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M8 10v7M8 7v.01M12 17v-4a2 2 0 0 1 4 0v4M12 10v7"/>',
  school: '<path d="m2 9 10-5 10 5-10 5L2 9Z"/><path d="M6 11v5c3 2 9 2 12 0v-5"/>',
  slides: '<rect x="3" y="4" width="18" height="12" rx="1"/><path d="M12 16v4M8 20h8"/>',
  file: '<path d="M14 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8l-5-5Z"/><path d="M14 3v5h5"/>',
  video: '<rect x="3" y="6" width="13" height="12" rx="2"/><path d="m16 10 5-3v10l-5-3"/>',
  download: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  megaphone: '<path d="M3 10v4l11 5V5L3 10ZM14 8a4 4 0 0 1 0 8M6 15l1 5h3l-1-4"/>',
  check: '<path d="m5 12 5 5 9-10"/>',
  star: '<path d="m12 3 2.8 5.8 6.2.9-4.5 4.4 1 6.3L12 17.4 6.5 20.4l1-6.3L3 9.7l6.2-.9L12 3Z"/>'
};
const icon = (n, cls = "icon") => `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[n] || ICONS.link}</svg>`;

/* ---------------------------------------------------------------- starter content
 * Real club material from Fall 2026. Board members can edit or delete any of it from Admin. */
const STARTER = {
  meetings: [
    { id: "appsheet-tracker", title: "Build an Internship Tracker with Google Sheets + AppSheet", type: "Workshop", date: "", location: "Room TBA · bring a laptop",
      description: "Hands-on, 1 hour. Everyone builds their own internship tracker app from a Google Sheet with AppSheet's free tier, using a personal Gmail account. Stretch goal: auto-import application emails from Gmail with Apps Script.",
      tags: "no-code, google sheets, appsheet, internships", recap: "" },
    { id: "github-portfolio", title: "Build Your Portfolio Site with GitHub Pages", type: "Workshop", date: "", location: "Room TBA · bring a laptop",
      description: "Hands-on, 1 hour, all in the browser. Start from the SEC portfolio template, make it yours, and publish it for free at yourname.github.io. Stretch goal: add a GitHub Action that checks your HTML on every push.",
      tags: "github, html, css, portfolio", recap: "" }
  ],
  resources: [
    { title: "Internship Tracker workshop slides", url: "https://canva.link/4126jbmharexyz4", kind: "Slides", meetingId: "appsheet-tracker", description: "The 15-slide deck from the workshop." },
    { title: "Internship Tracker starter sheet (.xlsx)", url: "files/Internship-Tracker-Template.xlsx", kind: "Template", meetingId: "appsheet-tracker", description: "Upload to Google Drive and open with Google Sheets, then build your AppSheet app from it." },
    { title: "Gmail auto-import script (Apps Script)", url: "files/AutoImportApplications.gs", kind: "Code", meetingId: "appsheet-tracker", description: "Stretch goal: pulls application emails into your tracker every hour." },
    { title: "Internship Tracker workshop flyer", url: "https://canva.link/yd0j49rsg98brrw", kind: "Link", meetingId: "appsheet-tracker", description: "" },
    { title: "GitHub Pages workshop slides", url: "https://canva.link/jhjo0z5qit1wmat", kind: "Slides", meetingId: "github-portfolio", description: "The deck from the workshop." },
    { title: "SEC portfolio template (.zip)", url: "files/portfolio-template.zip", kind: "Template", meetingId: "github-portfolio", description: "index.html + style.css starter. Unzip, upload to a repo named yourname.github.io, and edit." }
  ],
  links: [
    { title: "SEC Discord", url: "https://discord.gg/Jaay6mVzAs", icon: "discord", description: "Where meeting times, rooms and Zoom links are posted first.", order: 1 },
    { title: "SEC on Involved@TU", url: "https://involved.towson.edu/organization/softwareengineeringclub", icon: "school", description: "Official roster, events and documents.", order: 2 }
  ],
  announcements: [
    { title: "Welcome to the new SEC website!", body: "This is the members hub. You'll find slides and starter files from every workshop under Resources, and our Discord under Club links. Board members post updates here, so check back before each meeting.", pinned: true, createdAt: "" }
  ],
  projects: [
    { title: "SEC Portfolio Template", description: "A clean, dark starter portfolio that members turn into their own site on GitHub Pages during the portfolio workshop.", url: "", repo: "", tags: "html, css, github pages", builtBy: "SEC board" },
    { title: "Internship Tracker", description: "A no-code app on Google Sheets + AppSheet that tracks applications, deadlines and interview stages, with an optional Gmail auto-import script.", url: "", repo: "", tags: "appsheet, apps script, no-code", builtBy: "SEC board" },
    { title: "SEC Website", description: "The site you're on: public pages, member login with board approval, a members hub with slides and RSVPs, and an admin dashboard. Plain JavaScript on GitHub Pages with Firebase.", url: "https://jociejanowich.github.io/SEC-Website/", repo: "https://github.com/jociejanowich/SEC-Website", tags: "javascript, firebase, github pages", builtBy: "SEC board" }
  ]
};
const COLLECTIONS = ["meetings", "projects", "announcements", "resources", "links"];
const PUBLIC_COLS = ["meetings", "projects"];

/* ---------------------------------------------------------------- backend: Firebase (real, shared data) */
function firebaseBackend() {
  let A, F, auth, db, user = null, pendingProfile = null;
  const base = `https://www.gstatic.com/firebasejs/${FB_VERSION}`;
  const friendly = (e) => {
    const c = e?.code || "";
    const map = {
      "auth/invalid-credential": "Wrong email or password.", "auth/wrong-password": "Wrong email or password.",
      "auth/user-not-found": "No account with that email.", "auth/email-already-in-use": "That email already has an account. Try signing in.",
      "auth/weak-password": "Password should be at least 6 characters.", "auth/invalid-email": "That email address doesn't look right.",
      "auth/popup-closed-by-user": "Sign-in window was closed.", "auth/unauthorized-domain": "This web address isn't authorized in Firebase yet (see SETUP.md, step 3).",
      "auth/too-many-requests": "Too many tries. Wait a minute and try again.", "permission-denied": "You don't have access to that."
    };
    return new Error(map[c] || e?.message || "Something went wrong.");
  };
  const wrap = (fn) => async (...a) => { try { return await fn(...a); } catch (e) { throw friendly(e); } };
  const snapList = (snap) => snap.docs.map((d) => ({ ...d.data(), id: d.id }));
  let listener = () => {};

  async function loadProfile(fbUser) {
    const ref = F.doc(db, "users", fbUser.uid);
    let snap = await F.getDoc(ref);
    if (!snap.exists()) {
      const extra = pendingProfile || {};
      await F.setDoc(ref, {
        name: extra.name || fbUser.displayName || fbUser.email.split("@")[0],
        email: fbUser.email, major: extra.major || "", gradYear: extra.gradYear || "", reason: extra.reason || "",
        status: "pending", role: "member", createdAt: F.serverTimestamp()
      });
      pendingProfile = null;
      snap = await F.getDoc(ref);
    }
    const p = snap.data();
    return { ...p, uid: fbUser.uid, id: fbUser.uid, createdAt: p.createdAt?.toDate?.().toISOString() || "" };
  }
  const emit = async () => {
    const fbUser = auth.currentUser;
    if (!fbUser) { user = null; return listener(null); }
    try { user = await loadProfile(fbUser); } catch (e) { console.error(e); user = { uid: fbUser.uid, email: fbUser.email, name: fbUser.email, status: "pending", role: "member" }; }
    listener(user);
  };

  return {
    async init() {
      const [appMod, authMod, fsMod] = await Promise.all([
        import(`${base}/firebase-app.js`), import(`${base}/firebase-auth.js`), import(`${base}/firebase-firestore.js`)
      ]);
      A = authMod; F = fsMod;
      const app = appMod.initializeApp(CFG.firebase);
      auth = A.getAuth(app);
      db = F.getFirestore(app);
      // For local testing only: set emulators: true in config.js and run `firebase emulators:start`.
      if (CFG.emulators) { A.connectAuthEmulator(auth, "http://127.0.0.1:9099"); F.connectFirestoreEmulator(db, "127.0.0.1", 8089); }
    },
    onAuth(cb) { listener = cb; A.onAuthStateChanged(auth, emit); },
    signUp: wrap(async ({ name, email, password, major, gradYear, reason }) => {
      if (!TOWSON_EMAIL.test(email.trim())) throw new Error("Please use your Towson email (@students.towson.edu or @towson.edu).");
      pendingProfile = { name, major, gradYear, reason };
      const cred = await A.createUserWithEmailAndPassword(auth, email.trim(), password);
      await A.updateProfile(cred.user, { displayName: name });
    }),
    signIn: wrap((email, pw) => A.signInWithEmailAndPassword(auth, email.trim(), pw)),
    reset: wrap(async (email) => { await A.sendPasswordResetEmail(auth, email.trim()); return "Check your inbox for a reset link."; }),
    signOut: wrap(() => A.signOut(auth)),
    updateProfile: wrap(async (patch) => { await F.updateDoc(F.doc(db, "users", user.uid), { name: patch.name, major: patch.major, gradYear: patch.gradYear }); await emit(); }),
    list: wrap(async (col) => snapList(await F.getDocs(F.collection(db, col)))),
    add: wrap(async (col, data) => (await F.addDoc(F.collection(db, col), data)).id),
    update: wrap((col, id, data) => F.updateDoc(F.doc(db, col, id), data)),
    remove: wrap((col, id) => F.deleteDoc(F.doc(db, col, id))),
    users: wrap(async () => snapList(await F.getDocs(F.collection(db, "users"))).map((u) => ({ ...u, uid: u.id, createdAt: u.createdAt?.toDate?.().toISOString() || "" }))),
    setUser: wrap(async (id, patch) => { await F.updateDoc(F.doc(db, "users", id), patch); if (id === user?.uid) await emit(); }),
    deleteUser: wrap((id) => F.deleteDoc(F.doc(db, "users", id))),
    rsvps: wrap(async () => snapList(await F.getDocs(F.collection(db, "rsvps")))),
    setRsvp: wrap(async (meetingId, on) => {
      const ref = F.doc(db, "rsvps", `${meetingId}_${user.uid}`);
      if (on) await F.setDoc(ref, { meetingId, uid: user.uid, name: user.name }); else await F.deleteDoc(ref);
    }),
    // Starter content keeps fixed ids for meetings so resources can point at them.
    seed: wrap(async () => {
      for (const c of COLLECTIONS) for (const x of STARTER[c]) {
        const { id, ...data } = x;
        if (c === "announcements") data.createdAt = new Date().toISOString();
        if (id) await F.setDoc(F.doc(db, c, id), data); else await F.addDoc(F.collection(db, c), data);
      }
    })
  };
}

/* ---------------------------------------------------------------- state */
const api = firebaseBackend();
const state = { user: null, ready: false, cache: {}, pendingCount: 0 };
const isMember = () => state.user?.status === "approved";
const isAdmin = () => isMember() && state.user.role === "admin";

async function get(col, force) {
  if (!force && state.cache[col]) return state.cache[col];
  const rows = await api.list(col);
  state.cache[col] = rows;
  return rows;
}
const invalidate = (...cols) => cols.forEach((c) => delete state.cache[c]);

/* ---------------------------------------------------------------- shell: nav, routing */
function renderNav() {
  const r = location.hash.replace(/^#\/?/, "").split(/[/?]/)[0] || "home";
  const links = [["home", "Home", "#/"], ["events", "Events", "#/events"], ["projects", "Projects", "#/projects"], ["contact", "Contact", "#/contact"]];
  if (isMember()) links.push(["members", "Members hub", "#/members"]);
  if (isAdmin()) links.push(["admin", `Admin${state.pendingCount + (state.newMessages || 0) ? ` <span class="badge" title="Pending requests and new messages">${state.pendingCount + (state.newMessages || 0)}</span>` : ""}`, "#/admin"]);
  let html = links.map(([k, label, href]) => `<a href="${href}" class="${r === k ? "active" : ""}">${label}</a>`).join("");
  html += state.user
    ? `<a href="#/account" class="${r === "account" ? "active" : ""}">${esc(state.user.name?.split(" ")[0] || "Account")}</a><a href="#" data-signout>Sign out</a>`
    : `<a href="#/login" class="${r === "login" ? "active" : ""}">Member login</a>`;
  html += `<a class="btn primary sm" href="${esc(CFG.joinUrl)}" target="_blank" rel="noopener">Join SEC</a>`;
  $("#nav-links").innerHTML = html;
  $("[data-signout]")?.addEventListener("click", async (e) => { e.preventDefault(); await api.signOut(); location.hash = "#/"; toast("Signed out."); });
}

const routes = { home: pageHome, events: pageEvents, projects: pageProjects, login: pageLogin, members: pageMembers, admin: pageAdmin, account: pageAccount, contact: pageContact };
async function route() {
  const [name, ...rest] = location.hash.replace(/^#\/?/, "").split("?")[0].split("/");
  const fn = routes[name || "home"] || pageHome;
  renderNav();
  $("#nav-links").classList.remove("open");
  $(".nav-toggle").setAttribute("aria-expanded", "false");
  const main = $("#main");
  stopHero();
  main.innerHTML = '<div class="spinner" aria-label="Loading"></div>';
  try { await fn(main, rest); } catch (e) { console.error(e); main.innerHTML = `<div class="wrap page-head"><h1>Hmm.</h1><p>${esc(e.message)}</p><a class="btn" href="#/">Back home</a></div>`; }
  window.scrollTo(0, 0);
  document.title = { home: "SEC at Towson", events: "Events · SEC", projects: "Projects · SEC", login: "Member login · SEC", members: "Members hub · SEC", admin: "Admin · SEC", account: "Account · SEC", contact: "Contact · SEC" }[name || "home"] || "SEC at Towson";
}

/* ---------------------------------------------------------------- hero: binary rain + typing */
let heroStop = null;
function stopHero() { if (heroStop) { heroStop(); heroStop = null; } }
function startHero(root) {
  const canvas = $("canvas", root), typed = $(".typed-text", root);
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const ctx = canvas.getContext("2d");
  let cols = [], raf, w, h, timer;
  const size = 16;
  const resize = () => {
    w = canvas.width = canvas.offsetWidth; h = canvas.height = canvas.offsetHeight;
    cols = Array.from({ length: Math.ceil(w / size) }, () => Math.random() * -h / size);
  };
  resize();
  const draw = () => {
    ctx.fillStyle = "rgba(10,10,10,0.18)"; ctx.fillRect(0, 0, w, h);
    ctx.font = `${size - 2}px JetBrains Mono, monospace`;
    cols.forEach((y, i) => {
      ctx.fillStyle = Math.random() > 0.975 ? "#ffbb00" : "#3a3a3a";
      ctx.fillText(Math.random() > 0.5 ? "1" : "0", i * size, y * size);
      cols[i] = y * size > h && Math.random() > 0.975 ? 0 : y + 0.5;
    });
  };
  if (reduce) { for (let i = 0; i < 120; i++) draw(); }
  else { let last = 0; const loop = (t) => { if (t - last > 50) { draw(); last = t; } raf = requestAnimationFrame(loop); }; raf = requestAnimationFrame(loop); }
  addEventListener("resize", resize);

  const words = ["build real projects.", "learn new frameworks.", "land internships.", "ship at hackathons.", "find your people."];
  let wi = 0, ci = 0, del = false;
  const tick = () => {
    const word = words[wi];
    typed.textContent = word.slice(0, ci);
    if (!del && ci === word.length) { del = true; timer = setTimeout(tick, 1600); return; }
    if (del && ci === 0) { del = false; wi = (wi + 1) % words.length; }
    ci += del ? -1 : 1;
    timer = setTimeout(tick, del ? 35 : 70);
  };
  if (reduce) typed.textContent = words[0]; else tick();
  heroStop = () => { cancelAnimationFrame(raf); clearTimeout(timer); removeEventListener("resize", resize); };
}

/* ---------------------------------------------------------------- shared pieces */
function datebox(m) {
  const d = parseDate(m.date);
  if (!d) return `<div class="datebox tba"><div class="m">Date</div><div class="d">TBA</div></div>`;
  return `<div class="datebox"><div class="m">${d.toLocaleString("en-US", { month: "short" })}</div><div class="d">${d.getDate()}</div><div class="w">${d.toLocaleString("en-US", { weekday: "short" })}</div></div>`;
}
const tags = (s, cls = "") => String(s || "").split(",").map((t) => t.trim()).filter(Boolean).map((t) => `<span class="tag ${cls}">${esc(t)}</span>`).join("");

function calLinks(m) {
  const d = parseDate(m.date); if (!d) return "";
  const end = new Date(d.getTime() + 3600e3);
  const f = (x) => `${x.getFullYear()}${String(x.getMonth() + 1).padStart(2, "0")}${String(x.getDate()).padStart(2, "0")}T${String(x.getHours()).padStart(2, "0")}${String(x.getMinutes()).padStart(2, "0")}00`;
  const g = new URL("https://calendar.google.com/calendar/render");
  g.searchParams.set("action", "TEMPLATE"); g.searchParams.set("text", `SEC: ${m.title}`);
  g.searchParams.set("dates", `${f(d)}/${f(end)}`); g.searchParams.set("ctz", CFG.timeZone || "America/New_York");
  g.searchParams.set("details", m.description || ""); g.searchParams.set("location", m.location || "");
  return `<a class="btn sm ghost" href="${esc(g.toString())}" target="_blank" rel="noopener">${icon("calendar")} Google Calendar</a>
          <button class="btn sm ghost" data-ics="${esc(m.id)}">${icon("download")} .ics</button>`;
}
function downloadIcs(m) {
  const d = parseDate(m.date); const end = new Date(d.getTime() + 3600e3);
  const f = (x) => x.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const clean = (s) => String(s || "").replace(/[\\,;]/g, (c) => "\\" + c).replace(/\n/g, "\\n");
  const ics = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//SEC Towson//Website//EN", "BEGIN:VEVENT", `UID:${m.id}@sec-towson`, `DTSTAMP:${f(new Date())}`,
    `DTSTART:${f(d)}`, `DTEND:${f(end)}`, `SUMMARY:${clean("SEC: " + m.title)}`, `DESCRIPTION:${clean(m.description)}`, `LOCATION:${clean(m.location)}`, "END:VEVENT", "END:VCALENDAR"].join("\r\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([ics], { type: "text/calendar" }));
  a.download = `sec-${m.id}.ics`; a.click();
}

// Instagram post/reel links -> embed URLs. Only instagram.com links are accepted.
function instaEmbeds(text) {
  const ids = [...String(text || "").matchAll(/instagram\.com\/(?:[\w.]+\/)?(p|reel|tv)\/([A-Za-z0-9_-]+)/g)].map((x) => `${x[1]}/${x[2]}`);
  return [...new Set(ids)].slice(0, 6);
}
function instaBlock(m) {
  const posts = instaEmbeds(m.instagram);
  if (!posts.length) return "";
  return `<div class="insta">${posts.map((id) => `<iframe src="https://www.instagram.com/${esc(id)}/embed/captioned/" loading="lazy" title="Instagram post from ${esc(m.title)}" allowtransparency="true" scrolling="no"></iframe>`).join("")}</div>`;
}
function eventCard(m, { rsvps = [], resourcesCount = 0, photos = false } = {}) {
  const past = isPast(m);
  const going = rsvps.filter((r) => r.meetingId === m.id);
  const mine = going.some((r) => r.uid === state.user?.uid);
  return `<article class="card event" id="ev-${esc(m.id)}">
    ${datebox(m)}
    <div>
      <div>${m.type ? `<span class="tag gold">${esc(m.type)}</span>` : ""}${past ? '<span class="tag">Past</span>' : ""}</div>
      <h3>${esc(m.title)}</h3>
      <div class="meta">
        <span>${icon("clock")} ${esc(m.date ? fmtDate(m.date, { hour: "numeric", minute: "2-digit", month: "short", day: "numeric", year: "numeric" }) : "Date TBA, watch Discord")}</span>
        ${m.location ? `<span>${icon("pin")} ${esc(m.location)}</span>` : ""}
        ${isMember() && going.length ? `<span>${icon("users")} ${going.length} going</span>` : ""}
      </div>
      <p>${nl2br(m.description)}</p>
      ${past && m.recap ? `<p class="recap">${nl2br(m.recap)}</p>` : ""}
      ${photos ? instaBlock(m) : ""}
      <div>${tags(m.tags)}</div>
      <div class="actions">
        ${!past ? calLinks(m) : ""}
        ${isMember() && !past ? `<button class="btn sm ${mine ? "ok" : "primary"}" data-rsvp="${esc(m.id)}" data-on="${mine ? 0 : 1}">${mine ? icon("check") + " You're going" : "RSVP"}</button>` : ""}
        ${isMember() && resourcesCount ? `<a class="btn sm" href="#/members/resources">${icon("file")} ${resourcesCount} resource${resourcesCount > 1 ? "s" : ""}</a>` : ""}
        ${!isMember() && past ? `<a class="btn sm ghost" href="#/login">${icon("file")} Slides &amp; files for members</a>` : ""}
      </div>
    </div>
  </article>`;
}
function wireEventActions(root, meetings, rerender) {
  $$("[data-ics]", root).forEach((b) => b.addEventListener("click", () => downloadIcs(meetings.find((m) => m.id === b.dataset.ics))));
  $$("[data-rsvp]", root).forEach((b) => b.addEventListener("click", async () => {
    b.disabled = true;
    try { await api.setRsvp(b.dataset.rsvp, b.dataset.on === "1"); invalidate("rsvps"); toast(b.dataset.on === "1" ? "You're on the list!" : "RSVP removed."); rerender(); }
    catch (e) { toast(e.message); b.disabled = false; }
  }));
}
async function memberExtras() {
  if (!isMember()) return { rsvps: [], resources: [] };
  const [rsvps, resources] = await Promise.all([api.rsvps().catch(() => []), get("resources").catch(() => [])]);
  return { rsvps, resources };
}
const sortMeetings = (ms) => {
  const up = ms.filter((m) => !isPast(m)).sort((a, b) => (a.date || "9999") < (b.date || "9999") ? -1 : 1);
  const past = ms.filter(isPast).sort((a, b) => (a.date < b.date ? 1 : -1));
  return { up, past };
};

function countdown(el, date) {
  const tick = () => {
    const ms = parseDate(date) - Date.now();
    if (ms <= 0) { el.innerHTML = '<div><b>Now</b><span>happening</span></div>'; return; }
    const d = Math.floor(ms / 864e5), h = Math.floor(ms / 36e5) % 24, mi = Math.floor(ms / 6e4) % 60, s = Math.floor(ms / 1e3) % 60;
    el.innerHTML = [[d, "days"], [h, "hrs"], [mi, "min"], [s, "sec"]].map(([v, l]) => `<div><b>${String(v).padStart(2, "0")}</b><span>${l}</span></div>`).join("");
  };
  tick();
  const t = setInterval(() => { if (!document.body.contains(el)) return clearInterval(t); tick(); }, 1000);
}

function emptyState(cmd, text) { return `<div class="empty"><span class="mono">$ ${esc(cmd)}</span>${esc(text)}</div>`; }

/* ---------------------------------------------------------------- page: home */
async function pageHome(main) {
  const [meetings, projects] = await Promise.all([get("meetings"), get("projects")]);
  const { up, past } = sortMeetings(meetings);
  const next = up.find((m) => m.date) || up[0];
  main.innerHTML = `
  <section class="hero">
    <canvas aria-hidden="true"></canvas>
    <div class="wrap">
      <div>
        <span class="eyebrow">Towson University · Student organization</span>
        <h1><span class="s">S</span><span class="ec">oftware E</span><span class="s">ngineering</span> <span class="ec">C</span>lub</h1>
        <p class="typed"><span class="prompt">&gt;</span> we <span class="typed-text"></span><span class="cursor">&nbsp;</span></p>
        <p class="dim" style="max-width:560px">A social and collaborative community for Towson students into computer science and software, at every experience level, from your first line of code to your first offer.</p>
        <div class="btn-row">
          <a class="btn primary" href="${esc(CFG.joinUrl)}" target="_blank" rel="noopener">${icon("school")} Join on Involved@TU</a>
          <a class="btn" href="#/events">${icon("calendar")} See events</a>
          ${state.user ? `<a class="btn ghost" href="#/members">Members hub →</a>` : `<a class="btn ghost" href="#/login">Member login →</a>`}
        </div>
      </div>
      <div class="hero-art">
        <img class="tiger" src="img/tiger.svg" alt="SEC's Towson tiger: a geometric gold tiger head with circuit-board stripes" width="400" height="420">
        <img class="hero-badge" src="img/logo.png" alt="SEC logo" width="96" height="96">
      </div>
    </div>
  </section>

  <section>
    <div class="wrap">
      <span class="eyebrow">// what we do</span>
      <h2>Hands-on skills, real connections.</h2>
      <p class="dim" style="max-width:640px">Every meeting is built around doing, not just watching: a short intro, then you build. Open to all majors and all skill levels.</p>
      <div class="grid g4" style="margin-top:28px">
        ${[["code", "Workshops", "Tutorials on common frameworks, tools and popular APIs. You leave with something working."],
           ["briefcase", "Career connections", "We keep relationships with top local software companies so members can meet recruiters."],
           ["bolt", "Hackathons", "Team up, build fast, and demo what you made. Great first resume projects."],
           ["users", "Speakers & community", "Speaker events, study buddies and a Discord full of people learning the same things."]]
          .map(([ic, t, d], i) => `<div class="card pillar hover">${icon(ic)}<div class="num">0${i + 1}</div><h3>${t}</h3><p class="dim">${d}</p></div>`).join("")}
      </div>
    </div>
  </section>

  <section class="band">
    <div class="wrap">
      <div class="grid ${next ? "g2" : ""}" style="align-items:center">
        ${next ? `<div class="card next-card">
          <span class="eyebrow">Next up</span>
          <h3 style="font-size:1.4rem">${esc(next.title)}</h3>
          <p class="dim">${icon("clock")} ${esc(fmtLong(next.date))}${next.location ? ` · ${esc(next.location)}` : ""}</p>
          ${next.date ? `<div class="countdown" id="cd"></div>` : `<p class="dim">Date coming soon. Join the Discord or check back here.</p>`}
          <a class="btn primary sm" href="#/events">Details →</a>
        </div>` : ""}
        <div class="grid g3">
          <div class="stat"><b data-count="${meetings.length}">0</b><span class="dim">meetings &amp; workshops</span></div>
          <div class="stat"><b data-count="${projects.length}">0</b><span class="dim">club projects</span></div>
          <div class="stat"><b>All</b><span class="dim">skill levels welcome</span></div>
        </div>
      </div>
    </div>
  </section>

  <section>
    <div class="wrap">
      <div class="section-head"><div><span class="eyebrow">// git log</span><h2>Recent &amp; upcoming meetings</h2></div><a class="btn sm" href="#/events">All events →</a></div>
      <div class="grid g2">${[...up, ...past].slice(0, 4).map((m) => eventCard(m)).join("") || emptyState("ls meetings/", "Meetings will show up here soon.")}</div>
    </div>
  </section>

  <section class="band">
    <div class="wrap">
      <div class="section-head"><div><span class="eyebrow">// showcase</span><h2>What we've built</h2></div><a class="btn sm" href="#/projects">All projects →</a></div>
      <div class="grid g3">${projects.slice(0, 3).map(projectCard).join("") || emptyState("ls projects/", "Projects coming soon.")}</div>
    </div>
  </section>

  <section>
    <div class="wrap">
      <div class="cta">
        <div><h2>Ready to build with us?</h2><p class="dim">Sign up on Involved@TU, then create a member account here to unlock slides, starter files and the club Discord.</p></div>
        <div class="btn-row"><a class="btn primary" href="${esc(CFG.joinUrl)}" target="_blank" rel="noopener">Join on Involved@TU</a><a class="btn" href="#/login?signup">Create member account</a><a class="btn ghost" href="#/contact">${icon("briefcase")} Recruiters: contact us</a></div>
      </div>
    </div>
  </section>`;
  startHero(main);
  if (next?.date) countdown($("#cd", main), next.date);
  wireEventActions(main, meetings, route);
  $$("[data-count]", main).forEach((el) => {
    const n = +el.dataset.count; let i = 0;
    const step = () => { el.textContent = Math.round((++i / 20) * n); if (i < 20) requestAnimationFrame(step); };
    n ? step() : (el.textContent = "0");
  });
}

/* ---------------------------------------------------------------- page: events */
async function pageEvents(main) {
  const meetings = await get("meetings");
  const extras = await memberExtras();
  const { up, past } = sortMeetings(meetings);
  const view = sessionStore("events-view") || "upcoming";
  const resCount = (id) => extras.resources.filter((r) => r.meetingId === id).length;
  const card = (m) => eventCard(m, { rsvps: extras.rsvps, resourcesCount: resCount(m.id), photos: true });
  main.innerHTML = `
  <div class="wrap page-head">
    <span class="eyebrow">// events</span>
    <h1>Meetings &amp; workshops</h1>
    <p>Every session is open to all experience levels. Times and rooms are confirmed on our Discord and Involved@TU. Members can RSVP and get the slides afterwards.</p>
    <div class="tabs" role="tablist">
      <button data-v="upcoming" class="${view === "upcoming" ? "on" : ""}">Upcoming <span class="badge">${up.length}</span></button>
      <button data-v="past" class="${view === "past" ? "on" : ""}">Past <span class="badge">${past.length}</span></button>
      <button data-v="calendar" class="${view === "calendar" ? "on" : ""}">${icon("calendar")} Calendar</button>
    </div>
  </div>
  <div class="wrap" id="ev-body"></div>`;
  const body = $("#ev-body", main);
  const show = (v) => {
    sessionStore("events-view", v);
    $$(".tabs button", main).forEach((b) => b.classList.toggle("on", b.dataset.v === v));
    if (v === "calendar") return renderCalendar(body, meetings, card);
    const list = v === "past" ? past : up;
    body.innerHTML = `<div class="grid">${list.map(card).join("") || emptyState(v === "past" ? "git log --meetings" : "ls upcoming/", v === "past" ? "Past meetings will be archived here with recaps." : "Nothing scheduled yet. Check Discord for what's next.")}</div>`;
    wireEventActions(body, meetings, route);
  };
  $$(".tabs button", main).forEach((b) => b.addEventListener("click", () => show(b.dataset.v)));
  show(view);
}
function sessionStore(k, v) { try { if (v === undefined) return sessionStorage.getItem(k); sessionStorage.setItem(k, v); } catch { return null; } }

function renderCalendar(body, meetings, card) {
  const first = meetings.filter((m) => m.date && !isPast(m)).sort((a, b) => (a.date < b.date ? -1 : 1))[0];
  let cur = first ? parseDate(first.date) : new Date();
  cur = new Date(cur.getFullYear(), cur.getMonth(), 1);
  const draw = () => {
    const y = cur.getFullYear(), mo = cur.getMonth();
    const start = new Date(y, mo, 1 - new Date(y, mo, 1).getDay());
    const today = new Date().toDateString();
    let cells = "";
    for (let i = 0; i < 42; i++) {
      const d = new Date(start); d.setDate(start.getDate() + i);
      const evs = meetings.filter((m) => m.date && parseDate(m.date).toDateString() === d.toDateString());
      cells += `<div class="cal-day ${d.getMonth() !== mo ? "out" : ""} ${d.toDateString() === today ? "today" : ""}"><span class="n">${d.getDate()}</span>${evs.map((m) => `<button class="cal-ev" data-ev="${esc(m.id)}" title="${esc(m.title)}">${esc(m.title)}</button>`).join("")}</div>`;
    }
    const tba = meetings.filter((m) => !m.date);
    body.innerHTML = `<div class="cal">
      <div class="cal-head"><button class="btn sm" data-mv="-1" aria-label="Previous month">←</button><h3 style="margin:0">${cur.toLocaleString("en-US", { month: "long", year: "numeric" })}</h3><button class="btn sm" data-mv="1" aria-label="Next month">→</button></div>
      <div class="cal-grid">${["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => `<div class="dow">${d}</div>`).join("")}${cells}</div>
    </div>
    ${tba.length ? `<p class="dim small" style="margin-top:12px">Date TBA: ${tba.map((m) => esc(m.title)).join(" · ")}</p>` : ""}
    <div id="cal-detail" style="margin-top:16px"></div>`;
    $$("[data-mv]", body).forEach((b) => b.addEventListener("click", () => { cur.setMonth(cur.getMonth() + +b.dataset.mv); draw(); }));
    $$("[data-ev]", body).forEach((b) => b.addEventListener("click", () => {
      const det = $("#cal-detail", body); det.innerHTML = card(meetings.find((m) => m.id === b.dataset.ev));
      wireEventActions(det, meetings, route); det.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }));
  };
  draw();
}

/* ---------------------------------------------------------------- page: projects */
function projectCard(p) {
  const url = safeUrl(p.url), repo = safeUrl(p.repo);
  return `<article class="card project hover"><div class="bar"></div>
    <h3>${esc(p.title)}</h3>
    ${p.builtBy ? `<p class="by">${icon("users")} ${esc(p.builtBy)}</p>` : ""}
    <p class="dim">${nl2br(p.description)}</p>
    <div>${tags(p.tags)}</div>
    ${url || repo ? `<div class="btn-row" style="margin-top:12px">${url ? `<a class="btn sm" href="${esc(url)}" target="_blank" rel="noopener">${icon("link")} Live</a>` : ""}${repo ? `<a class="btn sm ghost" href="${esc(repo)}" target="_blank" rel="noopener">${icon("github")} Code</a>` : ""}</div>` : ""}
  </article>`;
}
async function pageProjects(main) {
  const projects = await get("projects");
  const allTags = [...new Set(projects.flatMap((p) => String(p.tags || "").split(",").map((t) => t.trim().toLowerCase()).filter(Boolean)))].sort();
  main.innerHTML = `
  <div class="wrap page-head">
    <span class="eyebrow">// showcase</span>
    <h1>Project showcase</h1>
    <p>Things SEC members and the board have built, from workshop templates to hackathon demos. Built something? Tell a board member and we'll feature it.</p>
  </div>
  <div class="wrap">
    <div class="toolbar"><input class="search grow" type="search" placeholder="Search projects…" aria-label="Search projects">
      <div class="tabs" id="tagf"><button class="on" data-t="">All</button>${allTags.slice(0, 8).map((t) => `<button data-t="${esc(t)}">${esc(t)}</button>`).join("")}</div></div>
    <div class="grid g3" id="plist"></div>
  </div>`;
  let tag = "", q = "";
  const draw = () => {
    const list = projects.filter((p) => (!tag || String(p.tags).toLowerCase().includes(tag)) && (!q || JSON.stringify(p).toLowerCase().includes(q)));
    $("#plist", main).innerHTML = list.map(projectCard).join("") || emptyState("grep -r project", "No projects match that yet.");
  };
  $(".search", main).addEventListener("input", (e) => { q = e.target.value.toLowerCase(); draw(); });
  $$("#tagf button", main).forEach((b) => b.addEventListener("click", () => { tag = b.dataset.t; $$("#tagf button", main).forEach((x) => x.classList.toggle("on", x === b)); draw(); }));
  draw();
}

/* ---------------------------------------------------------------- page: login / signup */
async function pageLogin(main) {
  if (state.user) { location.hash = isMember() ? "#/members" : "#/account"; return; }
  let mode = location.hash.includes("signup") ? "signup" : "signin";
  const draw = () => {
    main.innerHTML = `<div class="wrap page-head"><div class="auth">
      <span class="eyebrow">// members</span>
      <h1>${mode === "signup" ? "Request member access" : mode === "reset" ? "Reset password" : "Member login"}</h1>
      <p>${mode === "signup" ? "Create an account and a board member will approve you, usually within a few days. Make sure you've also joined SEC on Involved@TU." : mode === "reset" ? "We'll email you a link to set a new password." : "Members get workshop slides, starter files, RSVPs and club links."}</p>
      <div class="card">
        <form class="form" novalidate>
          ${mode === "signup" ? `<div class="field"><label for="f-name">Full name</label><input id="f-name" name="name" required autocomplete="name"></div>
            <div class="grid g2"><div class="field"><label for="f-major">Major</label><input id="f-major" name="major" placeholder="Computer Science"></div>
            <div class="field"><label for="f-grad">Grad year</label><input id="f-grad" name="gradYear" inputmode="numeric" placeholder="2028"></div></div>` : ""}
          <div class="field"><label for="f-email">Email</label><input id="f-email" name="email" type="email" required autocomplete="email" placeholder="you@students.towson.edu"></div>
          ${mode !== "reset" ? `<div class="field"><label for="f-pw">Password</label><input id="f-pw" name="password" type="password" required minlength="6" autocomplete="${mode === "signup" ? "new-password" : "current-password"}"></div>` : ""}
          ${mode === "signup" ? `<div class="field"><label for="f-why">Anything the board should know? (optional)</label><input id="f-why" name="reason" placeholder="How you heard about SEC, what you want to learn…"></div>` : ""}
          <p class="form-msg" aria-live="polite"></p>
          <button class="btn primary" type="submit" style="justify-content:center">${mode === "signup" ? "Request access" : mode === "reset" ? "Send reset link" : "Sign in"}</button>
        </form>
        <p class="small dim" style="margin:14px 0 0">
          ${mode === "signin" ? `New here? <a href="#" data-m="signup">Request member access</a> · <a href="#" data-m="reset">Forgot password?</a>` : `<a href="#" data-m="signin">← Back to sign in</a>`}
        </p>
      </div></div></div>`;
    const msg = $(".form-msg", main);
    const err = (e) => { msg.className = "form-msg err"; msg.textContent = e.message; };
    $$("[data-m]", main).forEach((a) => a.addEventListener("click", (e) => { e.preventDefault(); mode = a.dataset.m; draw(); }));
    $("form", main).addEventListener("submit", async (e) => {
      e.preventDefault();
      const f = Object.fromEntries(new FormData(e.target));
      if (!f.email || (mode !== "reset" && !f.password) || (mode === "signup" && !f.name?.trim())) return err(new Error("Please fill in the required fields."));
      const btn = $("button[type=submit]", main); btn.disabled = true;
      try {
        if (mode === "signup") await api.signUp(f);
        else if (mode === "reset") { msg.className = "form-msg ok"; msg.textContent = await api.reset(f.email); }
        else await api.signIn(f.email, f.password);
      } catch (x) { err(x); } finally { btn.disabled = false; }
    });
  };
  draw();
}

/* ---------------------------------------------------------------- page: account (profile + pending status) */
async function pageAccount(main) {
  if (!state.user) { location.hash = "#/login"; return; }
  const u = state.user;
  const status = { approved: '<span class="tag ok">Approved member</span>', pending: '<span class="tag gold">Waiting for board approval</span>', denied: '<span class="tag bad">Not approved</span>' }[u.status] || "";
  main.innerHTML = `<div class="wrap page-head"><div class="auth" style="max-width:560px">
    <div class="welcome"><div class="avatar">${esc(initials(u.name))}</div><div><h1 style="font-size:2rem;margin:0">${esc(u.name)}</h1><div>${status}${u.role === "admin" ? '<span class="tag gold">Board / admin</span>' : ""}</div></div></div>
    ${u.status === "pending" ? `<div class="notice" style="margin-top:20px"><b>Thanks for signing up!</b> A board member will review your request soon. Meanwhile, make sure you've joined us on <a href="${esc(CFG.joinUrl)}" target="_blank" rel="noopener">Involved@TU</a>. This page updates once you're approved.</div>` : ""}
    ${u.status === "denied" ? `<div class="notice" style="margin-top:20px">Your request wasn't approved. If you think that's a mistake, reach out to the board through <a href="${esc(CFG.joinUrl)}" target="_blank" rel="noopener">Involved@TU</a>.</div>` : ""}
    <div class="card" style="margin-top:20px"><h3>Your profile</h3>
      <form class="form">
        <div class="field"><label for="p-name">Name</label><input id="p-name" name="name" value="${esc(u.name)}" required></div>
        <div class="grid g2"><div class="field"><label for="p-major">Major</label><input id="p-major" name="major" value="${esc(u.major)}"></div>
        <div class="field"><label for="p-grad">Grad year</label><input id="p-grad" name="gradYear" value="${esc(u.gradYear)}"></div></div>
        <p class="small dim" style="margin:0">Signed in as ${esc(u.email)}</p>
        <p class="form-msg"></p>
        <button class="btn primary" type="submit" style="justify-self:start">Save</button>
      </form></div>
    ${isMember() ? `<p style="margin-top:20px"><a class="btn" href="#/members">Go to the members hub →</a></p>` : ""}
  </div></div>`;
  $("form", main).addEventListener("submit", async (e) => {
    e.preventDefault(); const f = Object.fromEntries(new FormData(e.target)); const m = $(".form-msg", main);
    try { await api.updateProfile(f); toast("Profile saved."); } catch (x) { m.className = "form-msg err"; m.textContent = x.message; }
  });
}

/* ---------------------------------------------------------------- page: members hub */
async function pageMembers(main, rest) {
  if (!state.user) { location.hash = "#/login"; return; }
  if (!isMember()) { location.hash = "#/account"; return; }
  const [ann, links, resources, meetings, rsvps] = await Promise.all([get("announcements"), get("links"), get("resources"), get("meetings"), api.rsvps()]);
  const { up, past } = sortMeetings(meetings);
  const myRsvps = new Set(rsvps.filter((r) => r.uid === state.user.uid).map((r) => r.meetingId));
  ann.sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0) || String(b.createdAt).localeCompare(String(a.createdAt)));
  const kindIcon = { Slides: "slides", Template: "download", Code: "code", Doc: "file", Video: "video", Link: "link" };
  main.innerHTML = `
  <div class="wrap page-head">
    <div class="welcome"><div class="avatar">${esc(initials(state.user.name))}</div>
      <div><span class="eyebrow" style="margin:0">// members hub</span><h1 style="font-size:2rem;margin:0">Hey, ${esc(state.user.name.split(" ")[0])} 👋</h1></div></div>
  </div>
  <div class="wrap hub">
    <div>
      <h2 style="font-size:1.4rem">${icon("megaphone")} Announcements</h2>
      ${ann.map((a) => `<div class="card announce ${a.pinned ? "pinned" : ""}" style="margin-bottom:12px">
        <div>${a.pinned ? '<span class="tag gold">Pinned</span>' : ""}<span class="tag">${esc(a.createdAt ? new Date(a.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric" }) : "")}</span></div>
        <h3>${esc(a.title)}</h3><p class="dim">${nl2br(a.body)}</p></div>`).join("") || emptyState("cat announcements", "No announcements right now.")}

      <h2 style="font-size:1.4rem;margin-top:36px" id="resources">${icon("file")} Resources from meetings</h2>
      <input class="search" type="search" placeholder="Search slides, templates, code…" aria-label="Search resources" style="margin-bottom:16px">
      <div id="res-list"></div>
    </div>
    <aside>
      <div class="card" style="margin-bottom:16px"><h3>Club links</h3>
        ${links.sort(byOrder).map((l) => { const u = safeUrl(l.url); return u ? `<a class="link-tile" href="${esc(u)}" target="_blank" rel="noopener"><span class="ico">${icon(l.icon)}</span><span><b>${esc(l.title)}</b><small>${esc(l.description)}</small></span></a>` : ""; }).join("") || '<p class="dim">No links yet.</p>'}
      </div>
      <div class="card"><h3>Coming up</h3>
        ${up.slice(0, 4).map((m) => `<div style="display:flex;gap:12px;align-items:center;margin-bottom:12px">${datebox(m)}<div style="min-width:0"><b>${esc(m.title)}</b><br>
          <button class="btn sm ${myRsvps.has(m.id) ? "ok" : ""}" style="margin-top:6px" data-rsvp="${esc(m.id)}" data-on="${myRsvps.has(m.id) ? 0 : 1}">${myRsvps.has(m.id) ? icon("check") + " Going" : "RSVP"}</button></div></div>`).join("") || '<p class="dim">Nothing scheduled yet.</p>'}
        <a class="btn sm ghost" href="#/events">Full calendar →</a>
      </div>
    </aside>
  </div>`;
  const draw = (q = "") => {
    const groups = [...up, ...past].map((m) => ({ m, items: resources.filter((r) => r.meetingId === m.id) }));
    const loose = resources.filter((r) => !meetings.some((m) => m.id === r.meetingId));
    if (loose.length) groups.push({ m: { title: "General resources" }, items: loose });
    const match = (r) => !q || `${r.title} ${r.description} ${r.kind}`.toLowerCase().includes(q);
    $("#res-list", main).innerHTML = groups.map(({ m, items }) => { const it = items.filter(match); if (!it.length) return "";
      return `<div class="res-group"><h3>${esc(m.title)} ${m.date ? `<span class="tag">${esc(fmtDate(m.date, { month: "short", day: "numeric", year: "numeric" }))}</span>` : ""}</h3>
        ${it.map((r) => { const u = safeUrl(r.url); return `<a class="res" href="${esc(u || "#")}" target="_blank" rel="noopener" ${u.startsWith("files/") ? "download" : ""}><span class="ico">${icon(kindIcon[r.kind] || "link")}</span><div><b>${esc(r.title)}</b><small>${esc(r.kind || "")}${r.description ? " · " + esc(r.description) : ""}</small></div></a>`; }).join("")}</div>`; }).join("")
      || emptyState("find . -name '*slides*'", q ? "Nothing matches that search." : "Resources will appear here after each meeting.");
  };
  $(".search", main).addEventListener("input", (e) => draw(e.target.value.toLowerCase()));
  draw();
  wireEventActions(main, meetings, () => pageMembers(main, rest));
  if (rest[0] === "resources") $("#resources", main).scrollIntoView();
}

/* ---------------------------------------------------------------- page: admin */
const SCHEMAS = {
  meetings: { label: "Meetings", one: "meeting", fields: [
    { k: "title", label: "Title", req: true },
    { k: "date", label: "Date & time (leave blank for TBA)", type: "datetime-local" },
    { k: "type", label: "Type", type: "select", options: ["Workshop", "Meeting", "Speaker", "Hackathon", "Social", "Info session"] },
    { k: "location", label: "Location", placeholder: "YR 401 or Zoom" },
    { k: "description", label: "Description", type: "textarea" },
    { k: "recap", label: "Recap (shown once it's in the past)", type: "textarea" },
    { k: "instagram", label: "Instagram post links (one per line, shown on the Events page)", type: "textarea", placeholder: "https://www.instagram.com/p/..." },
    { k: "tags", label: "Tags (comma separated)", placeholder: "python, beginner" }],
    cols: (m) => [esc(m.title), esc(m.date ? fmtDate(m.date, { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" }) : "TBA"), esc(m.type)], head: ["Title", "When", "Type"] },
  resources: { label: "Resources", one: "resource", fields: [
    { k: "title", label: "Title", req: true },
    { k: "url", label: "Link (https://…, or files/name.ext for files in the site's files folder)", req: true },
    { k: "kind", label: "Kind", type: "select", options: ["Slides", "Template", "Code", "Doc", "Video", "Link"] },
    { k: "meetingId", label: "From meeting", type: "meeting" },
    { k: "description", label: "Short description" }],
    cols: (r, ctx) => [esc(r.title), esc(ctx.meetings.find((m) => m.id === r.meetingId)?.title || "General"), esc(r.kind)], head: ["Title", "Meeting", "Kind"] },
  links: { label: "Club links", one: "link", fields: [
    { k: "title", label: "Title", req: true }, { k: "url", label: "URL", req: true },
    { k: "icon", label: "Icon", type: "select", options: ["discord", "school", "github", "instagram", "linkedin", "mail", "link"] },
    { k: "description", label: "Short description" }, { k: "order", label: "Order (1 = first)", type: "number" }],
    cols: (l) => [esc(l.title), `<span class="small dim">${esc(l.url)}</span>`, esc(l.order ?? "")], head: ["Title", "URL", "Order"] },
  announcements: { label: "Announcements", one: "announcement", fields: [
    { k: "title", label: "Title", req: true }, { k: "body", label: "Message", type: "textarea" }, { k: "pinned", label: "Pin to top", type: "checkbox" }],
    cols: (a) => [esc(a.title), a.pinned ? '<span class="tag gold">Pinned</span>' : "", esc(a.createdAt ? new Date(a.createdAt).toLocaleDateString() : "")], head: ["Title", "", "Posted"] },
  projects: { label: "Projects", one: "project", fields: [
    { k: "title", label: "Title", req: true }, { k: "description", label: "Description", type: "textarea" }, { k: "builtBy", label: "Built by" },
    { k: "url", label: "Live link (optional)" }, { k: "repo", label: "Code link (optional)" }, { k: "tags", label: "Tags (comma separated)" }],
    cols: (p) => [esc(p.title), esc(p.builtBy), tags(p.tags)], head: ["Title", "Built by", "Tags"] }
};

async function pageAdmin(main) {
  if (!isAdmin()) { location.hash = state.user ? "#/account" : "#/login"; return; }
  const tab = sessionStore("admin-tab") || "people";
  const users = await api.users();
  state.pendingCount = users.filter((u) => u.status === "pending").length;
  state.newMessages = (await api.list("messages").catch(() => [])).filter((m) => m.status === "new").length; renderNav();
  main.innerHTML = `<div class="wrap page-head">
      <span class="eyebrow">// sudo</span><h1>Board admin</h1>
      <p>Approve new members, and keep meetings, resources, links and announcements up to date. Changes go live for everyone right away.</p>
      <div class="tabs" id="atabs">
        <button data-t="people">${icon("users")} People ${state.pendingCount ? `<span class="badge">${state.pendingCount}</span>` : ""}</button>
        <button data-t="inbox">${icon("mail")} Inbox ${state.newMessages ? `<span class="badge">${state.newMessages}</span>` : ""}</button>
        ${Object.entries(SCHEMAS).map(([k, s]) => `<button data-t="${k}">${s.label}</button>`).join("")}
      </div></div>
    <div class="wrap" id="abody"></div>`;
  const body = $("#abody", main);
  const show = async (t) => {
    sessionStore("admin-tab", t);
    $$("#atabs button", main).forEach((b) => b.classList.toggle("on", b.dataset.t === t));
    body.innerHTML = '<div class="spinner"></div>';
    if (t === "people") await adminPeople(body, () => pageAdmin(main));
    else if (t === "inbox") await adminInbox(body, () => pageAdmin(main));
    else await adminCrud(body, t);
  };
  $$("#atabs button", main).forEach((b) => b.addEventListener("click", () => show(b.dataset.t)));
  await show(tab);
}

async function adminPeople(body, refresh) {
  const users = await api.users();
  let filter = sessionStore("people-filter") || "pending", q = "";
  const counts = { pending: 0, approved: 0, denied: 0 }; users.forEach((u) => (counts[u.status] = (counts[u.status] || 0) + 1));
  body.innerHTML = `<div class="toolbar">
      <div class="tabs" id="pf">${["pending", "approved", "denied", "all"].map((f) => `<button data-f="${f}">${f[0].toUpperCase() + f.slice(1)} ${f !== "all" ? `<span class="badge">${counts[f]}</span>` : ""}</button>`).join("")}</div>
      <input class="search grow" type="search" placeholder="Search name or email…" aria-label="Search people">
      <button class="btn sm" data-csv>${icon("download")} Export CSV</button></div>
    <div id="ptable"></div>
    <p class="small dim" style="margin-top:14px">Approving gives access to the members hub. "Make admin" lets that person use this page too. Removing deletes their club profile; they can sign up again.</p>`;
  const draw = () => {
    $$("#pf button", body).forEach((b) => b.classList.toggle("on", b.dataset.f === filter));
    const list = users.filter((u) => (filter === "all" || u.status === filter) && (!q || `${u.name} ${u.email}`.toLowerCase().includes(q)))
      .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
    $("#ptable", body).innerHTML = list.length ? `<div class="table-wrap"><table><thead><tr><th>Person</th><th>Details</th><th>Status</th><th>Actions</th></tr></thead><tbody>
      ${list.map((u) => { const self = u.uid === state.user.uid; return `<tr>
        <td><b>${esc(u.name)}</b><br><span class="small dim">${esc(u.email)}</span></td>
        <td class="small">${[esc([u.major, u.gradYear && "’" + String(u.gradYear).slice(-2)].filter(Boolean).join(" ")), u.reason ? `<span class="dim">“${esc(u.reason)}”</span>` : "", u.createdAt ? `<span class="dim">Joined ${esc(new Date(u.createdAt).toLocaleDateString())}</span>` : ""].filter(Boolean).join("<br>")}</td>
        <td><span class="tag ${u.status === "approved" ? "ok" : u.status === "denied" ? "bad" : "gold"}">${esc(u.status)}</span>${u.role === "admin" ? '<span class="tag gold">admin</span>' : ""}</td>
        <td><div class="btn-row">
          ${u.status !== "approved" ? `<button class="btn sm ok" data-act="approve" data-id="${esc(u.uid)}">${icon("check")} Approve</button>` : ""}
          ${u.status === "pending" ? `<button class="btn sm danger" data-act="deny" data-id="${esc(u.uid)}">Deny</button>` : ""}
          ${u.status === "approved" && !self ? (u.role === "admin" ? `<button class="btn sm" data-act="unadmin" data-id="${esc(u.uid)}">Remove admin</button>` : `<button class="btn sm" data-act="admin" data-id="${esc(u.uid)}">${icon("star")} Make admin</button>`) : ""}
          ${!self ? `<button class="btn sm danger ghost" data-act="remove" data-id="${esc(u.uid)}">Remove</button>` : '<span class="small dim">(you)</span>'}
        </div></td></tr>`; }).join("")}</tbody></table></div>` : emptyState(filter === "pending" ? "ls requests/" : "whoami", filter === "pending" ? "No pending requests. You're all caught up!" : "Nobody here yet.");
    $$("[data-act]", body).forEach((b) => b.addEventListener("click", async () => {
      const u = users.find((x) => x.uid === b.dataset.id), act = b.dataset.act;
      const patch = { approve: { status: "approved" }, deny: { status: "denied" }, admin: { role: "admin" }, unadmin: { role: "member" } }[act];
      if (act === "remove" && !(await confirmBox(`Remove ${u.name}?`, "Their club profile is deleted and they lose member access. They can request access again later."))) return;
      if (act === "admin" && !(await confirmBox(`Make ${u.name} an admin?`, "Admins can approve members and edit everything on the site."))) return;
      b.disabled = true;
      try {
        if (act === "remove") await api.deleteUser(u.uid); else await api.setUser(u.uid, patch);
        toast({ approve: `${u.name} approved ✓`, deny: `${u.name} denied.`, admin: `${u.name} is now an admin.`, unadmin: "Admin removed.", remove: `${u.name} removed.` }[act]);
        refresh();
      } catch (e) { toast(e.message); b.disabled = false; }
    }));
  };
  $$("#pf button", body).forEach((b) => b.addEventListener("click", () => { filter = b.dataset.f; sessionStore("people-filter", filter); draw(); }));
  $(".search", body).addEventListener("input", (e) => { q = e.target.value.toLowerCase(); draw(); });
  $("[data-csv]", body).addEventListener("click", () => {
    const rows = [["Name", "Email", "Major", "Grad year", "Status", "Role", "Joined"], ...users.map((u) => [u.name, u.email, u.major, u.gradYear, u.status, u.role, u.createdAt])];
    const csv = rows.map((r) => r.map((c) => `"${String(c ?? "").replace(/"/g, '""')}"`).join(",")).join("\n");
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" })); a.download = "sec-members.csv"; a.click();
  });
  draw();
}

async function adminCrud(body, col) {
  const s = SCHEMAS[col];
  invalidate(col);
  const [rows, meetings] = await Promise.all([get(col, true), get("meetings")]);
  if (col === "meetings") rows.sort((a, b) => String(b.date || "9999").localeCompare(String(a.date || "9999")));
  if (col === "announcements") rows.sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
  if (col === "links") rows.sort(byOrder);
  const allEmpty = col === "meetings" && rows.length === 0;
  body.innerHTML = `<div class="toolbar"><button class="btn primary" data-new>${icon("plus")} New ${s.one}</button>
      ${allEmpty ? `<button class="btn" data-seed>Load SEC starter content</button>` : ""}</div>
    ${rows.length ? `<div class="table-wrap"><table><thead><tr>${s.head.map((h) => `<th>${h}</th>`).join("")}<th></th></tr></thead><tbody>
      ${rows.map((r) => `<tr>${s.cols(r, { meetings }).map((c) => `<td>${c}</td>`).join("")}<td><div class="btn-row"><button class="btn sm" data-edit="${esc(r.id)}">Edit</button><button class="btn sm danger ghost" data-del="${esc(r.id)}">Delete</button></div></td></tr>`).join("")}
    </tbody></table></div>` : emptyState(`ls ${col}/`, `No ${s.label.toLowerCase()} yet. Add the first one.`)}`;
  const refresh = () => { invalidate(col); adminCrud(body, col); };
  $("[data-new]", body).addEventListener("click", () => editForm(col, null, meetings, refresh));
  $("[data-seed]", body)?.addEventListener("click", async (e) => {
    e.target.disabled = true;
    try { await api.seed(); invalidate(...COLLECTIONS); toast("Starter content loaded."); refresh(); } catch (x) { toast(x.message); e.target.disabled = false; }
  });
  $$("[data-edit]", body).forEach((b) => b.addEventListener("click", () => editForm(col, rows.find((r) => r.id === b.dataset.edit), meetings, refresh)));
  $$("[data-del]", body).forEach((b) => b.addEventListener("click", async () => {
    const r = rows.find((x) => x.id === b.dataset.del);
    if (!(await confirmBox(`Delete “${r.title}”?`, "This can't be undone."))) return;
    try { await api.remove(col, r.id); invalidate(col); toast("Deleted."); refresh(); } catch (e) { toast(e.message); }
  }));
}

function editForm(col, row, meetings, done) {
  const s = SCHEMAS[col], v = row || {};
  const field = (f) => {
    const id = "e-" + f.k, val = v[f.k] ?? "";
    if (f.type === "textarea") return `<div class="field"><label for="${id}">${f.label}</label><textarea id="${id}" name="${f.k}" placeholder="${esc(f.placeholder || "")}">${esc(val)}</textarea></div>`;
    if (f.type === "checkbox") return `<div class="field check"><input type="checkbox" id="${id}" name="${f.k}" ${val ? "checked" : ""}><label for="${id}">${f.label}</label></div>`;
    if (f.type === "select") return `<div class="field"><label for="${id}">${f.label}</label><select id="${id}" name="${f.k}">${f.options.map((o) => `<option ${o === val ? "selected" : ""}>${esc(o)}</option>`).join("")}</select></div>`;
    if (f.type === "meeting") return `<div class="field"><label for="${id}">${f.label}</label><select id="${id}" name="${f.k}"><option value="">General (no meeting)</option>${meetings.map((m) => `<option value="${esc(m.id)}" ${m.id === val ? "selected" : ""}>${esc(m.title)}</option>`).join("")}</select></div>`;
    return `<div class="field"><label for="${id}">${f.label}</label><input id="${id}" name="${f.k}" type="${f.type || "text"}" value="${esc(val)}" placeholder="${esc(f.placeholder || "")}" ${f.req ? "required" : ""}></div>`;
  };
  const close = modal(`${row ? "Edit" : "New"} ${s.one}`, `<form class="form">${s.fields.map(field).join("")}<p class="form-msg"></p>
    <div class="btn-row"><button class="btn primary" type="submit">${row ? "Save changes" : "Add " + s.one}</button><button class="btn ghost" type="button" data-cancel>Cancel</button></div></form>`);
  const form = $("#modal-root form");
  $("[data-cancel]", form).addEventListener("click", close);
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const data = {};
    s.fields.forEach((f) => {
      const el = form.elements[f.k];
      data[f.k] = f.type === "checkbox" ? el.checked : f.type === "number" ? (el.value === "" ? null : +el.value) : el.value.trim();
    });
    const msg = $(".form-msg", form);
    const missing = s.fields.find((f) => f.req && !data[f.k]);
    if (missing) { msg.className = "form-msg err"; msg.textContent = `${missing.label.split(" (")[0]} is required.`; return; }
    for (const k of ["url", "repo"]) if (data[k] && !safeUrl(data[k])) { msg.className = "form-msg err"; msg.textContent = "Links must start with https:// (or files/ for site files)."; return; }
    if (col === "announcements" && !row) data.createdAt = new Date().toISOString();
    try { if (row) await api.update(col, row.id, data); else await api.add(col, data); invalidate(col); toast(row ? "Saved." : "Added."); close(); done(); }
    catch (x) { msg.className = "form-msg err"; msg.textContent = x.message; }
  });
}

function modal(title, html) {
  const root = $("#modal-root");
  root.innerHTML = `<div class="modal-bg"><div class="modal" role="dialog" aria-modal="true" aria-label="${esc(title)}"><div class="modal-head"><h2>${esc(title)}</h2><button class="x" aria-label="Close">×</button></div>${html}</div></div>`;
  const close = () => { root.innerHTML = ""; removeEventListener("keydown", onKey); };
  const onKey = (e) => e.key === "Escape" && close();
  addEventListener("keydown", onKey);
  $(".x", root).addEventListener("click", close);
  $(".modal-bg", root).addEventListener("click", (e) => e.target.classList.contains("modal-bg") && close());
  setTimeout(() => $("input, textarea, select, button", $(".modal", root))?.focus(), 30);
  return close;
}
function confirmBox(title, text) {
  return new Promise((res) => {
    const close = modal(title, `<p class="dim">${esc(text)}</p><div class="btn-row"><button class="btn primary" data-y>Yes, continue</button><button class="btn ghost" data-n>Cancel</button></div>`);
    $("[data-y]", $("#modal-root")).addEventListener("click", () => { close(); res(true); });
    $("[data-n]", $("#modal-root")).addEventListener("click", () => { close(); res(false); });
  });
}


/* ---------------------------------------------------------------- page: contact
 * Each message is saved to Firestore (Admin > Inbox) and also emailed through FormSubmit
 * (config.js > contactFormEndpoint). If one of the two fails, the other still gets it. */
async function pageContact(main) {
  const u = state.user;
  main.innerHTML = `
  <div class="wrap page-head"><span class="eyebrow">// contact</span><h1>Get in touch</h1>
    <p>Questions about SEC, a company or recruiter who wants to work with our members, or a speaker or workshop idea? Send us a message and the board will get back to you by email.</p></div>
  <div class="wrap contact">
    <form class="card form" novalidate>
      <div class="grid g2">
        <div class="field"><label for="c-name">Name</label><input id="c-name" name="name" required maxlength="100" autocomplete="name" value="${esc(u?.name || "")}"></div>
        <div class="field"><label for="c-email">Email</label><input id="c-email" name="email" type="email" required maxlength="200" autocomplete="email" value="${esc(u?.email || "")}"></div>
      </div>
      <div class="grid g2">
        <div class="field"><label for="c-who">I'm a…</label><select id="c-who" name="who">${["Student", "Recruiter / company", "Faculty or staff", "Speaker or partner", "Other"].map((o) => `<option>${o}</option>`).join("")}</select></div>
        <div class="field"><label for="c-org">Company or organization (optional)</label><input id="c-org" name="org" maxlength="150" autocomplete="organization"></div>
      </div>
      <div class="field"><label for="c-subject">Subject</label><input id="c-subject" name="subject" required maxlength="150"></div>
      <div class="field"><label for="c-msg">Message</label><textarea id="c-msg" name="message" required maxlength="4000"></textarea></div>
      <div class="hp" aria-hidden="true"><label for="c-web">Leave this empty</label><input id="c-web" name="website" tabindex="-1" autocomplete="off"></div>
      <p class="form-msg" aria-live="polite"></p>
      <button class="btn primary" type="submit" style="justify-self:start">${icon("mail")} Send message</button>
    </form>
    <aside>
      <div class="card" style="margin-bottom:16px"><h3>${icon("briefcase")} Recruiters &amp; companies</h3>
        <p class="dim">We'd love to host info sessions, tech talks, resume reviews and workshops. Tell us what you have in mind and when you're available.</p></div>
      <div class="card"><h3>${icon("school")} Students</h3>
        <p class="dim">Want to join? Sign up on <a href="${esc(CFG.joinUrl)}" target="_blank" rel="noopener">Involved@TU</a>, then <a href="#/login?signup">request member access</a> here for slides, files and our Discord.</p></div>
    </aside>
  </div>`;
  const form = $("form", main), msg = $(".form-msg", main), btn = $("button[type=submit]", main);
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(form));
    Object.keys(f).forEach((k) => (f[k] = String(f[k]).trim()));
    const fail = (t) => { msg.className = "form-msg err"; msg.textContent = t; };
    if (f.website) return; // bot filled the hidden field
    if (!f.name || !f.email || !f.subject || !f.message) return fail("Please fill in your name, email, subject and message.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email)) return fail("That email address doesn't look right.");
    let last = 0; try { last = +localStorage.getItem("sec-contact-at") || 0; } catch {}
    if (Date.now() - last < 60e3) return fail("Thanks! Please wait a minute before sending another message.");
    btn.disabled = true; msg.className = "form-msg"; msg.textContent = "Sending…";
    const data = { name: f.name, email: f.email, who: f.who, org: f.org, subject: f.subject, message: f.message, status: "new", createdAt: new Date().toISOString() };
    const results = await Promise.allSettled([
      api.add("messages", data),
      CFG.contactFormEndpoint ? fetch(CFG.contactFormEndpoint, {
        method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ _subject: `SEC website: ${f.subject}`, _template: "table", _captcha: "false", _replyto: f.email,
          Name: f.name, Email: f.email, From: f.who, Organization: f.org || "-", Subject: f.subject, Message: f.message })
      }).then((r) => { if (!r.ok) throw new Error("email " + r.status); }) : Promise.reject(new Error("no endpoint"))
    ]);
    results.forEach((r) => r.status === "rejected" && console.warn("contact:", r.reason));
    if (results.some((r) => r.status === "fulfilled")) {
      try { localStorage.setItem("sec-contact-at", String(Date.now())); } catch {}
      form.innerHTML = `<div class="empty" style="border:0"><span class="mono">$ message --sent ✓</span>Thanks, ${esc(f.name.split(" ")[0])}! The SEC board will reply to ${esc(f.email)} soon.</div>`;
    } else { btn.disabled = false; fail("Sorry, that didn't send. Please try again in a minute, or reach us through Involved@TU."); }
  });
}

/* ---------------------------------------------------------------- admin: inbox */
async function adminInbox(body, refresh) {
  const rows = (await api.list("messages")).sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
  body.innerHTML = rows.length ? rows.map((m) => `<article class="card msg ${m.status === "new" ? "new" : ""}" style="margin-bottom:12px">
      <div>${m.status === "new" ? '<span class="tag gold">New</span>' : '<span class="tag">Read</span>'}<span class="tag">${esc(m.who)}</span>${m.org ? `<span class="tag">${esc(m.org)}</span>` : ""}<span class="tag">${esc(m.createdAt ? new Date(m.createdAt).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }) : "")}</span></div>
      <h3>${esc(m.subject)}</h3>
      <p class="small dim">${esc(m.name)} · ${esc(m.email)}</p>
      <p>${nl2br(m.message)}</p>
      <div class="btn-row">
        <a class="btn sm primary" href="mailto:${esc(encodeURIComponent(m.email).replace(/%40/g, "@"))}?subject=${esc(encodeURIComponent("Re: " + m.subject))}">${icon("mail")} Reply by email</a>
        <button class="btn sm" data-mark="${esc(m.id)}" data-to="${m.status === "new" ? "read" : "new"}">Mark ${m.status === "new" ? "read" : "unread"}</button>
        <button class="btn sm danger ghost" data-delmsg="${esc(m.id)}">Delete</button>
      </div></article>`).join("") : emptyState("cat inbox", "No messages yet. They'll show up here when someone uses the Contact page.");
  $$("[data-mark]", body).forEach((b) => b.addEventListener("click", async () => { try { await api.update("messages", b.dataset.mark, { status: b.dataset.to }); refresh(); } catch (e) { toast(e.message); } }));
  $$("[data-delmsg]", body).forEach((b) => b.addEventListener("click", async () => {
    if (!(await confirmBox("Delete this message?", "This can't be undone."))) return;
    try { await api.remove("messages", b.dataset.delmsg); toast("Deleted."); refresh(); } catch (e) { toast(e.message); }
  }));
}

/* ---------------------------------------------------------------- boot */
async function boot() {
  $("#year").textContent = `© ${new Date().getFullYear()} SEC at Towson University`;
  $("#footer-links").innerHTML = `<a href="#/events">Events</a><a href="#/projects">Projects</a><a href="#/contact">Contact</a><a href="${esc(CFG.joinUrl)}" target="_blank" rel="noopener">Involved@TU</a><a href="#/login">Member login</a>`;
  $(".nav-toggle").addEventListener("click", (e) => { const o = $("#nav-links").classList.toggle("open"); e.currentTarget.setAttribute("aria-expanded", o); });
  if (NOT_CONFIGURED) {
    $("#main").innerHTML = `<div class="wrap page-head"><span class="eyebrow">// setup</span><h1>Almost there.</h1>
      <p>This site isn't connected to its database yet. A board member needs to paste the Firebase keys into <code>js/config.js</code>. Steps are in <code>SETUP.md</code>, step 2.</p>
      <a class="btn primary" href="${esc(CFG.joinUrl)}" target="_blank" rel="noopener">Join SEC on Involved@TU</a></div>`;
    return;
  }
  try { await api.init(); }
  catch (e) { $("#main").innerHTML = `<div class="wrap page-head"><h1>Couldn't connect.</h1><p>${esc(e.message)}</p></div>`; return; }
  addEventListener("hashchange", route);
  api.onAuth(async (user) => {
    const wasMember = isMember(), before = state.user?.uid, firstLoad = !state.ready;
    state.user = user; state.ready = true;
    invalidate("announcements", "resources", "links", "rsvps");
    state.pendingCount = 0;
    if (isAdmin()) { try { state.pendingCount = (await api.users()).filter((u) => u.status === "pending").length; state.newMessages = (await api.list("messages")).filter((m) => m.status === "new").length; } catch {} }
    const page = location.hash.replace(/^#\/?/, "").split(/[/?]/)[0];
    if (!firstLoad && user && user.uid !== before) { location.hash = isMember() ? (isAdmin() && state.pendingCount ? "#/admin" : "#/members") : "#/account"; toast(isMember() ? `Welcome back, ${user.name.split(" ")[0]}!` : "Account created. Waiting for board approval."); if (page === "members" || page === "admin" || page === "account") route(); return; }
    if (firstLoad || page !== "home" || wasMember !== isMember()) route(); else renderNav();
  });
}
console.log("%cSEC%c  Software Engineering Club @ Towson. Curious how this works? Join us and help build it.", "background:#000;color:#ffbb00;font:700 16px monospace;padding:4px 8px", "color:#999");
boot();
