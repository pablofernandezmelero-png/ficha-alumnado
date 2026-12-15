if ("https://pablofernandezmelero-png.github.io" !== location.origin || window.top !== window.self) { document.documentElement.textContent = "Esta no es la web oficial."; throw new Error("origen"); }
/* ═══════════════ Utilidades ═══════════════ */
const CFG = window.OH_CONFIG || {};
const LIVE = !!(CFG.supabaseUrl && CFG.supabaseAnonKey);
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const norm = s => String(s ?? "").normalize("NFKC").toLowerCase().replace(/[’‘]/g, "'").replace(/\s+/g, " ").trim()
  .replace(/^[^\p{L}\p{N}_]+|[^\p{L}\p{N}_]+$/gu, "");
const words = s => (String(s).trim().match(/[\p{L}\p{N}'’-]+/gu) || []).length;
async function sha24(s) { const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join("").slice(0, 24); }
function toast(msg, ms = 2600) { window.Tel?.add("msg", msg); const t = document.createElement("div"); t.className = "toast"; t.textContent = msg; document.body.append(t); setTimeout(() => t.remove(), ms); }
/* ═══════════════ Telemetría local (diagnóstico de fallos) ═══════════════
   Registro de lo que pasa en la app: errores, fallos de carga, entregas, navegación y avisos.
   NO guarda respuestas, contraseñas ni códigos de asistencia. No se envía a ningún sitio:
   va dentro del autosave y en el «Problem report» en PDF que el alumno entrega al profesor. */
const APP_V = "2026-11-26";
const Tel = {
  MAX: 200, log: [], shown: 0,
  add(kind, msg) {
    this.log.push([new Date().toISOString(), kind, String(msg ?? "").replace(/\s+/g, " ").slice(0, 300)]);
    if (this.log.length > this.MAX) this.log.splice(0, this.log.length - this.MAX);
    if (kind === "error" && Date.now() - this.shown > 60000) { this.shown = Date.now(); setTimeout(problemBar, 0); }
  },
  merge(old) { const seen = new Set(this.log.map(e => e.join("|"))); this.log = [...old.filter(e => !seen.has(e.join("|"))), ...this.log].sort((a, b) => a[0] < b[0] ? -1 : 1).slice(-this.MAX); }
};
window.Tel = Tel;
addEventListener("error", e => {
  const t = e.target;
  if (t && t !== window && (t.src || t.href)) Tel.add("load", `${t.tagName.toLowerCase()} failed: ${String(t.currentSrc || t.src || t.href).split("?")[0].replace(location.origin, "")}`);
  else Tel.add("error", `${e.message} @ ${String(e.filename || "").split("/").pop().split("?")[0]}:${e.lineno}:${e.colno}`);
}, true);
addEventListener("unhandledrejection", e => Tel.add("error", "promise: " + (e.reason?.message || e.reason)));
addEventListener("securitypolicyviolation", e => Tel.add("error", `blocked by CSP: ${e.violatedDirective} ${String(e.blockedURI).slice(0, 80)}`));
addEventListener("online", () => Tel.add("net", "online")); addEventListener("offline", () => Tel.add("net", "offline"));
Tel.add("start", `app ${APP_V} · ${LIVE ? "online (Supabase)" : "home/test mode"} · ${navigator.userAgent}`);

const store = {
  get(k, d) { try { const v = localStorage.getItem("oh1:" + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem("oh1:" + k, JSON.stringify(v)); } catch {} },
  del(k) { try { localStorage.removeItem("oh1:" + k); } catch {} }
};

/* Catálogo: XP máximo y modo de cada actividad (igual que la tabla activities) */
/* Catálogo: se construye desde el contenido (xp, modo y tipo de entrega de cada actividad) */
const PTYPE = { quiz: "answers", game: "answers", vocab: "answers", deepdive: "answers", write: "text", wlab: "text", shadow: "audio_url", speak: "audio_url", duel: "rubric", form: "ticket" };
const ACT = {};
function buildACT() {
  for (const n in window.OH_SESSIONS) for (const st of window.OH_SESSIONS[n].steps) if (st.code)
    ACT[st.code] = { xp: st.xp, s: +n, type: st.ptype || PTYPE[st.type], b2: st.mode === "b2" || /-X\d$/.test(st.code),
      mode: st.mode === "class" || st.mode === "b2" ? "individual" : st.mode };
  const d = window.OH_DEEPDIVE; if (d) { ACT[d.code] = { xp: d.xp, s: d.session, type: "answers", b2: false, mode: "self" }; if (d.speakCode) ACT[d.speakCode] = { xp: d.speakXp, s: d.session, type: "audio_url", b2: false, mode: "self" }; }
}
const LEVELS = [[0, "Trainee"], [200, "Tier 1 Agent"], [450, "Tier 2 Specialist"], [700, "Helpdesk Hero"]];
const BADGES = [["The Translator", "🗣️"], ["Bug Hunter", "🐞"], ["Field Agent", "🧭"], ["Golden Voice", "🎙️"], ["Message Master", "✉️"], ["Chat Ninja", "💬"], ["Switchboard", "☎️"], ["De-escalator", "🧯"]];
const MODES = { class: "Whole class · Clase", individual: "Individual", pair: "Pair · Pareja", team: "Team · Squad", self: "Self-paced · En casa", b2: "B2 challenge" };
const SESSIONS_META = [
  [1, "The Translator", "Unit 5 · Troubleshooting"], [2, "Bug Hunter", "Unit 5 · Troubleshooting"], [3, "Field Agent", "Unit 5 · Repairs on site"],
  [4, "Golden Voice", "Unit 6 · IT Helpline"], [5, "Message Master", "Unit 6 · Taking messages"], [6, "Chat Ninja", "Review 3 · Live chat"],
  [7, "Switchboard", "Unit 7 · Transferring calls"], [8, "De-escalator", "Unit 7 · Complaints"]
];

/* ═══════════════ Estado ═══════════════ */
const S = { me: null, sub: {}, att: {}, ui: {}, xpServer: null, srv: false }; // srv: con cuenta del portal, el servidor corrige y guarda las entregas
/* ═══════════════ Guardado automático cifrado ═══════════════
   El trabajo se guarda en el navegador (autosave) y se puede llevar a otro dispositivo en un archivo .ohw.
   Formato binario: "OHW1" + indicador de compresión + IV + AES-GCM(gzip(datos)). No es texto legible ni editable.
   shortcut: la clave está en el código de la app (no puede ser secreta en el navegador): protege contra curiosear
   y editar a mano, no contra alguien que lea el código. Por eso NADA de lo guardado cuenta como nota: se recalcula. */
const PEPPER = "oh-2026-a91f7c3e5b0d48c2916e";
const MAGIC = [79, 72, 87, 49]; // "OHW1"
const enc = t => new TextEncoder().encode(t);
const b64 = u => { let s = ""; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s); };
const unb64 = t => Uint8Array.from(atob(t), c => c.charCodeAt(0));
const pipe = async (u, T) => new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(new T("gzip"))).arrayBuffer());
const Vault = {
  async key() { return this._k ??= await crypto.subtle.deriveKey({ name: "PBKDF2", hash: "SHA-256", salt: enc("oh-vault-1"), iterations: 100000 },
    await crypto.subtle.importKey("raw", enc(PEPPER), "PBKDF2", false, ["deriveKey"]), { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]); },
  async seal(obj) {
    let raw = enc(JSON.stringify(obj)), z = 0;
    if (window.CompressionStream) { raw = await pipe(raw, CompressionStream); z = 1; }
    const head = new Uint8Array([...MAGIC, z]), iv = crypto.getRandomValues(new Uint8Array(12));
    const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv, additionalData: head }, await this.key(), raw));
    const out = new Uint8Array(head.length + 12 + ct.length); out.set(head); out.set(iv, 5); out.set(ct, 17); return out;
  },
  async open(u) {
    if (u.length < 40 || u.length > 8e6 || MAGIC.some((m, i) => u[i] !== m)) throw new Error("This is not an Operation Helpdesk work file.");
    const head = u.slice(0, 5);
    let raw; try { raw = new Uint8Array(await crypto.subtle.decrypt({ name: "AES-GCM", iv: u.slice(5, 17), additionalData: head }, await this.key(), u.slice(17))); }
    catch { throw new Error("The file is damaged or has been changed, so it can’t be opened."); }
    if (head[4]) { if (!window.DecompressionStream) throw new Error("Please use an updated Chrome, Edge or Safari."); raw = await pipe(raw, DecompressionStream); }
    return JSON.parse(new TextDecoder().decode(raw));
  }
};
/* Solo se aceptan datos con la forma esperada: sirve igual para el autosave y para un archivo abierto */
const BAD = /^(__proto__|constructor|prototype)$/;
const CODE_RE = /^[A-Z0-9]{1,6}(-[A-Z0-9]{1,6}){2,4}$/;
const str = (v, n) => typeof v === "string" ? v.slice(0, n) : "";
const obj = (v, n = 30000) => { try { return v && typeof v === "object" && !Array.isArray(v) && JSON.stringify(v).length <= n ? JSON.parse(JSON.stringify(v, (k, x) => BAD.test(k) ? undefined : x)) : {}; } catch { return {}; } };
function sanitize(d) {
  d = obj(d, 6e6); const out = { saved: str(d.saved, 40), sub: {}, att: {}, ui: obj(d.ui), tel: (Array.isArray(d.tel) ? d.tel : []).slice(-200).map(e => [str(e?.[0], 30), str(e?.[1], 12), str(e?.[2], 300)]) };
  for (const c of Object.keys(obj(d.sub, 6e6)).slice(0, 200)) {
    if (!CODE_RE.test(c)) continue; const x = d.sub[c], y = { attempts: [], checked: x.checked === true };
    for (const a of (Array.isArray(x.attempts) ? x.attempts : []).slice(0, 2))
      y.attempts.push({ payload: obj(a?.payload, 60000), score: typeof a?.score === "number" ? a.score : null, xp: typeof a?.xp === "number" ? a.xp : 0, at: str(a?.at, 40), afterReveal: a?.afterReveal === true });
    for (const k of ["draft", "draftO", "draftF", "draftPlan", "reveal"]) if (x[k]) y[k] = obj(x[k], 20000);
    for (const k of ["draftT", "draftN"]) if (x[k]) y[k] = str(x[k], 20000);
    if (x.draftP) y.draftP = Array.isArray(x.draftP) ? x.draftP.slice(0, 10).map(v => str(v, 2000)) : str(x.draftP, 200);
    if (x.retry === true) y.retry = true; out.sub[c] = y;
  }
  for (let n = 1; n <= 8; n++) { const a = obj(d.att)[n]; if (!a) continue;
    out.att[n] = { in: a.in === true, out: a.out === true, excused: a.excused === true, inAt: str(a.inAt, 40), pauses: {} };
    for (const p of [1, 2]) if (a.pauses?.[p]) out.att[n].pauses[p] = str(a.pauses[p], 2000); }
  return out;
}
const vkey = () => "oh1:v:" + S.me.key;
const snapshot = () => ({ app: "oh", v: 1, me: { name: S.me.name, grupo: S.me.grupo }, saved: new Date().toISOString(), tel: Tel.log.slice(-Tel.MAX), sub: S.sub, att: S.att, ui: S.ui });
let _t = null, lastSaved = null;
function persist() { if (S.me) { clearTimeout(_t); _t = setTimeout(flush, 300); } } // autosave: espera 0,3 s y guarda
async function flush() {
  clearTimeout(_t); _t = null; if (!S.me) return;
  try { localStorage.setItem(vkey(), b64(await Vault.seal(snapshot()))); lastSaved = new Date(); paintSaved(); }
  catch (e) { Tel.add("error", "autosave: " + (e?.message || e)); toast("Autosave failed (storage full?). Save your work file now.", 6000); }
}
const hhmm = d => d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
function paintSaved() { for (const [id, pre] of [["sv", " · 💾 "], ["svd", "Last autosave: "]]) { const e = $("#" + id); if (e) e.textContent = lastSaved ? pre + hhmm(lastSaved) : ""; } }
addEventListener("visibilitychange", () => { if (document.hidden && _t) flush(); }); addEventListener("pagehide", () => { if (_t) flush(); });
async function hydrate() {
  let d = null; const raw = localStorage.getItem(vkey());
  if (raw) { try { d = await Vault.open(unb64(raw)); } catch (e) { toast("Your saved work couldn’t be read. If you have a work file, open it.", 7000); } }
  else { d = store.get("st:" + S.me.key, null); if (d) { store.del("st:" + S.me.key); setTimeout(persist, 0); } } // versión anterior (JSON en claro): se migra y se borra
  const c = sanitize(d || {}); Tel.merge(c.tel); S.sub = c.sub; S.att = c.att; S.ui = c.ui; if (raw && d?.saved) lastSaved = new Date(d.saved);
  await regradeAll();
}
const subOf = code => (S.sub[code] ??= { attempts: [], checked: false });
const att = n => (S.att[n] ??= { in: false, out: false, excused: false, pauses: {} });

/* Recuperar grabaciones del modo prueba (IndexedDB) */
const IDB = {
  db: null,
  open() { return this.db || (this.db = new Promise((res, rej) => { const r = indexedDB.open("oh-audio", 1); r.onupgradeneeded = () => r.result.createObjectStore("a"); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); })); },
  async put(k, v) { try { const db = await this.open(); return new Promise(r => { const t = db.transaction("a", "readwrite"); t.objectStore("a").put(v, k); t.oncomplete = r; t.onerror = r; }); } catch {} },
  async get(k) { try { const db = await this.open(); return new Promise(r => { const q = db.transaction("a").objectStore("a").get(k); q.onsuccess = () => r(q.result); q.onerror = () => r(null); }); } catch { return null; } }
};

/* ═══════════════ Capa de datos: Supabase o modo prueba ═══════════════ */
let sb = null;
/* Acceso por clase: quién es el alumno y su grupo lo decide la cuenta del portal (código de clase), no lo que escriba. */
const PORTAL = { url: "https://kqwatdxzgfrssgcwexvv.supabase.co", key: "sb_publishable_pD45Pp03c048X22Dqfmthg_6-OdU5oO", pend: null };
const GRUPOS = { "2SMRB-INGLES": "2SMR-B", "2SMRC-INGLES": "2SMR-C" };
const jget = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
function ptok() {
  const t = jget("fa_session"); if (!t || !t.refresh_token) return Promise.resolve(null);
  if (t.expires_at && t.expires_at * 1e3 - Date.now() > 6e4) return Promise.resolve(t.access_token);
  return PORTAL.pend || (PORTAL.pend = fetch(PORTAL.url + "/auth/v1/token?grant_type=refresh_token", { method: "POST", headers: { apikey: PORTAL.key, "Content-Type": "application/json" }, body: JSON.stringify({ refresh_token: t.refresh_token }) })
    .then(r => r.ok ? r.json() : Promise.reject(r.status))
    .then(d => { try { localStorage.setItem("fa_session", JSON.stringify({ access_token: d.access_token, refresh_token: d.refresh_token, expires_at: d.expires_at })); } catch {} PORTAL.pend = null; return d.access_token; })
    .catch(() => { PORTAL.pend = null; return null; }));
}
async function prpc(fn, args) {
  const t = await ptok(); if (!t) return { ok: false, status: 401, data: null };
  try {
    const r = await fetch(PORTAL.url + "/rest/v1/rpc/" + fn, { method: "POST", headers: { apikey: PORTAL.key, Authorization: "Bearer " + t, "Content-Type": "application/json" }, body: JSON.stringify(args || {}) });
    return { ok: r.ok, status: r.status, data: await r.json().catch(() => null) };
  } catch { return { ok: false, status: 0, data: null }; }
}
function loadScript(src) { return new Promise((res, rej) => { const s = document.createElement("script"); s.src = src; s.onload = res; s.onerror = () => rej(new Error("No se pudo cargar " + src)); document.head.append(s); }); }

/* Freno a los intentos de adivinar códigos: desde el 3.º error, espera creciente (30 s, 1 min, 2 min… hasta 10 min).
   shortcut: es solo del navegador (borrar los datos lo reinicia); con Supabase el freno real lo pone el servidor. */
const Lock = {
  async check(ok) {
    const l = store.get("lock", { n: 0, until: 0 }), w = Math.ceil((l.until - Date.now()) / 1000);
    if (w > 0) throw new Error(`Too many wrong codes. Wait ${w} s and try again.`);
    if (ok) return store.del("lock");
    l.n++; if (l.n >= 3) l.until = Date.now() + Math.min(30 * 2 ** (l.n - 3), 600) * 1000; store.set("lock", l);
    throw new Error("Wrong code. Check the letters and numbers.");
  }
};
const api = {
  async init() {
    if (LIVE) {
      await loadScript("vendor/supabase.js"); // copia propia (v2.119.2): no depende de ningún CDN
      sb = window.supabase.createClient(CFG.supabaseUrl, CFG.supabaseAnonKey);
      window.OH_KEYS = {}; // con Supabase las soluciones solo están en el servidor
      const { data } = await sb.auth.getSession();
      if (data.session) { try { await this.loadMe(); } catch (e) { toast(e.message, 5000); } }
    } else {
      window.OH_KEYS = {}; // las respuestas no se publican: aquí no hay nota automática
      const r = await prpc("mi_perfil");
      if (!r.data) throw Object.assign(new Error("gate"), { gate: r.status === 401 || r.status === 0 ? "signin" : "noclass" });
      const g = GRUPOS[r.data.clase]; if (!g) throw Object.assign(new Error("gate"), { gate: "noclass" });
      S.me = cleanMe({ name: r.data.nombre, grupo: g }); S.srv = true; await hydrate(); await syncSrv();
    }
  },
  async signIn(email, pw) {
    const { error } = await sb.auth.signInWithPassword({ email: email.trim(), password: pw });
    if (error) throw new Error("Wrong email or password.");
    await this.loadMe();
  },
  async demoSignIn(name, grupo) { S.me = cleanMe({ name, grupo }); store.set("me", S.me); await hydrate(); },
  async signOut() { await flush(); if (LIVE) await sb.auth.signOut(); store.del("me"); S.me = null; S.sub = {}; S.att = {}; S.ui = {}; },
  async loadMe() {
    const { data: { user } } = await sb.auth.getUser();
    const { data, error } = await sb.from("students").select("id,full_name,grupo,squad_id").eq("auth_user_id", user.id).single();
    if (error || !data) throw new Error("Your account is not in the class list. Please tell your teacher.");
    S.me = { id: data.id, key: data.id, name: data.full_name, grupo: data.grupo, squad: data.squad_id };
    await hydrate(); await this.sync();
  },
  /* Trae del servidor lo ya entregado; el servidor manda sobre lo local */
  async sync() {
    if (!LIVE) return;
    const id = S.me.id;
    const [subs, chk, at, pa, lb] = await Promise.all([
      sb.from("submissions").select("activity_code,payload,score,xp_awarded,attempt,submitted_at").eq("student_id", id).order("submitted_at"),
      sb.from("answer_checks").select("activity_code").eq("student_id", id),
      sb.from("attendance").select("session,entry_at,exit_at,excused").eq("student_id", id),
      sb.from("pause_answers").select("session,pause,answer").eq("student_id", id),
      sb.from("leaderboard").select("xp").eq("id", id).maybeSingle()
    ]);
    if (!subs.error) {
      const keep = {}; for (const c in S.sub) { const { attempts, ...rest } = S.sub[c]; keep[c] = rest; }
      S.sub = {};
      for (const r of subs.data) subOf(r.activity_code).attempts.push({ payload: r.payload, score: r.score, xp: r.xp_awarded, at: r.submitted_at });
      for (const c in keep) Object.assign(subOf(c), keep[c]);
    }
    if (!chk.error) for (const r of chk.data) subOf(r.activity_code).checked = true;
    if (!at.error) for (const r of at.data) Object.assign(att(r.session), { in: !!r.entry_at || r.excused, out: !!r.exit_at, excused: !!r.excused });
    if (!pa.error) for (const r of pa.data) att(r.session).pauses[r.pause] = r.answer;
    if (!lb.error && lb.data) S.xpServer = lb.data.xp;
    persist();
  },
  /* Entrega: el servidor pone hora, intento, nota y XP */
  async submit(code, payload, extra = {}) {
    const s = subOf(code);
    if (s.attempts.length >= 2) throw new Error("You have already used your 2 tries for this activity.");
    if (LIVE) {
      const { error } = await sb.from("submissions").insert({ activity_code: code, student_id: S.me.id, payload, ...extra });
      if (error) throw new Error(error.message.includes("intentos") ? "You have already used your 2 tries." : "We couldn’t save it: " + error.message);
      await this.sync();
      const cur = subOf(code);
      if (!cur.attempts.length) cur.attempts.push({ payload, score: null, xp: 0 }); // sin permiso de lectura: lo damos por entregado
      persist(); return cur.attempts.at(-1);
    }
    if (S.srv) {
      const r = await prpc("fa_entregar", { p_codigo: code, p_payload: payload });
      if (!r.ok) throw new Error(srvErr(r));
      await syncSrv(); return subOf(code).attempts.at(-1);
    }
    const g = await grade(code, payload, s.attempts.length + 1, s.attempts.reduce((t, x) => t + (x.xp || 0), 0), s.checked);
    const rec = { payload, score: g.score, xp: g.xp, at: new Date().toISOString(), afterReveal: s.checked };
    s.attempts.push(rec); persist(); return rec;
  },
  /* Check answers: solo después de entregar */
  async check(code) {
    const s = subOf(code);
    if (!s.attempts.length) throw new Error("Submit the exercise before you check the answers.");
    if (LIVE) {
      const { data, error } = await sb.rpc("check_answers", { code });
      if (error) throw new Error(error.message);
      const rev = {}; for (const r of data) rev[r.item] = r.correct;
      s.checked = true; s.reveal = rev; persist(); return rev;
    }
    if (S.srv) {
      const r = await prpc("fa_corregir", { p_codigo: code });
      if (!r.ok || !Array.isArray(r.data)) throw new Error(srvErr(r));
      const rev = {}; for (const x of r.data) rev[x.item] = x.correct === true;
      s.checked = true; s.reveal = rev; persist(); return rev;
    }
    const keys = window.OH_KEYS[code] || {}, last = s.attempts.at(-1).payload.items || {}, rev = {};
    for (const k in keys) rev[k] = keys[k].includes(await sha24(`${code}|${k}|${norm(last[k])}`));
    s.checked = true; s.reveal = rev; persist(); return rev;
  },
  /* Asistencia */
  async localCode(n, kind, code) {
    const list = (window.OH_CODES?.codes || []).filter(c => c.session === n && c.grupo === S.me.grupo && c.kind === kind);
    if (!list.length) return true; // sin datos locales: decide el servidor
    const c = list[0], clean = String(code).toUpperCase().replace(/[^A-Z0-9]/g, "");
    const salt = Uint8Array.from(atob(c.salt), ch => ch.charCodeAt(0));
    const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(`${n}|${S.me.grupo}|${kind}|${clean}`), "PBKDF2", false, ["deriveBits"]);
    const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt, iterations: window.OH_CODES.iterations }, key, 256);
    return btoa(String.fromCharCode(...new Uint8Array(bits))) === c.hash;
  },
  async checkIn(n, code) {
    await Lock.check(await this.localCode(n, "entry", code));
    if (LIVE) { const { data, error } = await sb.rpc("check_in", { p_session: n, p_code: code }); if (error) throw new Error(error.message); if (data !== "ok") throw new Error(data); await this.sync(); }
    else { Object.assign(att(n), { in: true, inAt: new Date().toISOString() }); persist(); }
  },
  async checkOut(n, code) {
    const a = att(n);
    if (!a.in) throw new Error("First, clock in with the entry code.");
    if (!a.pauses[1] || !a.pauses[2]) throw new Error("Answer the two pause questions before the closing code.");
    await Lock.check(await this.localCode(n, "exit", code));
    if (LIVE) { const { data, error } = await sb.rpc("check_out", { p_session: n, p_code: code }); if (error) throw new Error(error.message); if (data !== "ok") throw new Error(data); await this.sync(); }
    else { a.out = true; persist(); }
  },
  async pause(n, p, answer) {
    if (answer.trim().length < 3) throw new Error("Write a longer answer, please.");
    if (LIVE) {
      const { error } = await sb.from("pause_answers").insert({ session: n, pause: p, answer: answer.trim() });
      if (error) throw new Error(error.code === "23505" ? "You have already answered this pause." : error.code === "42501" ? "First, clock in with the entry code." : error.message);
      await this.sync();
    } else {
      if (!att(n).in && !att(n).excused) throw new Error("First, clock in with the entry code.");
      const a = att(n); a.pauses[p] = answer.trim();
      if (a.excused && a.pauses[1] && a.pauses[2]) a.out = true; // falta justificada: las dos pausas en casa dan el +10 de cierre
      persist();
    }
  },
  /* Audio: Storage privado (speaking/<actividad>/<alumno>/<archivo>) */
  async upload(code, name, rec) {
    if (LIVE) {
      const path = `${code}/${S.me.id}/${name}.${rec.ext}`;
      const { error } = await sb.storage.from(CFG.storageBucket || "speaking").upload(path, rec.blob, { contentType: rec.blob.type, upsert: true });
      if (error) throw new Error("We couldn’t upload the audio: " + error.message);
      return path;
    }
    const key = `${S.me.key}/${code}/${name}`; await IDB.put(key, rec.blob); return "local:" + key;
  },
  async classmates() {
    if (!LIVE) return null;
    const { data, error } = await sb.from("students").select("id,full_name").eq("grupo", S.me.grupo).neq("id", S.me.id).order("full_name");
    return error ? null : data;
  }
};

/* Entregas en el servidor (cuenta del portal): el servidor corrige, da la nota y el XP; aquí solo se muestran. */
function srvErr(r) {
  const m = String(r.data?.message || "");
  if (r.status === 401 || r.status === 403 && !m) return "Your session has expired. Sign in again on the school portal.";
  if (m === "locked") return "This shift is locked by your teacher.";
  if (m === "tries") return "You have already used your 2 tries for this activity.";
  if (m === "bad payload") return "Your answer is too long to save.";
  if (m === "not authorised") return "Your account can’t save work here.";
  return r.status === 0 ? "No connection. Your answer is still on this screen: try again." : "We couldn’t save it. Try again in a moment.";
}
async function syncSrv() {
  const r = await prpc("fa_estado");
  if (!r.ok || !r.data || !Array.isArray(r.data.entregas)) { Tel.add("fail", "sync: fa_estado " + r.status); return; } // sin respuesta: se queda lo que había
  const rev = r.data.revisadas || {}, keep = {};
  for (const c in S.sub) { const { attempts, ...rest } = S.sub[c]; keep[c] = rest; }
  S.sub = {};
  for (const e of r.data.entregas) {
    if (!CODE_RE.test(e.codigo)) continue;
    subOf(e.codigo).attempts.push({ payload: obj(e.payload, 60000), score: typeof e.score === "number" ? e.score : null, xp: +e.xp || 0, at: str(e.at, 40), afterReveal: !!rev[e.codigo] && e.at > rev[e.codigo] });
  }
  for (const c in keep) Object.assign(subOf(c), keep[c], { attempts: S.sub[c]?.attempts || [] });
  for (const c in S.sub) S.sub[c].checked = !!rev[c];
  for (const c in S.sub) if (S.sub[c].checked && !S.sub[c].reveal) { // otro dispositivo: se vuelve a pedir qué estaba bien
    const q = await prpc("fa_corregir", { p_codigo: c });
    if (q.ok && Array.isArray(q.data)) { S.sub[c].reveal = {}; for (const x of q.data) S.sub[c].reveal[x.item] = x.correct === true; }
  }
  persist();
}

/* Telemetría de las llamadas: acción, actividad/sesión, resultado y tiempo. Nunca los argumentos (pueden ser códigos o respuestas). */
for (const k of ["submit", "check", "checkIn", "checkOut", "pause", "upload", "signIn", "sync"]) {
  const f = api[k];
  api[k] = async function (...a) { const t0 = performance.now(), id = k === "signIn" ? "" : typeof a[0] === "string" || typeof a[0] === "number" ? " " + a[0] : "";
    try { const r = await f.apply(this, a); Tel.add("api", `${k}${id} ok ${Math.round(performance.now() - t0)} ms`); return r; }
    catch (e) { Tel.add("fail", `${k}${id}: ${e.message}`); throw e; } };
}

/* Nota y XP de un intento (modo sin base de datos). Se calcula SIEMPRE aquí a partir de las respuestas:
   lo que venga guardado en el navegador o en un archivo .ohw nunca se da por bueno. Sin keys.js (copia del alumnado) no hay nota. */
async function grade(code, payload, attemptNo, prev, afterReveal) {
  const a = ACT[code]; let score = null;
  if (a.type === "answers" && window.OH_KEYS?.[code]) {
    const keys = window.OH_KEYS[code]; let ok = 0, tot = 0;
    for (const k in keys) { tot++; if (keys[k].includes(await sha24(`${code}|${k}|${norm(payload.items?.[k])}`))) ok++; }
    score = Math.round(100 * ok / tot) / 10;
  }
  const needsClass = a.mode !== "self" && !a.b2; let xp = 0;
  if (score != null && !afterReveal && !(needsClass && !att(a.s).in)) xp = score >= 5 ? Math.max(a.xp - prev, 0) : attemptNo === 1 ? 5 : 0;
  return { score, xp };
}
async function regradeAll() {
  if (LIVE || S.srv) return; // con Supabase manda el servidor
  for (const c in S.sub) { const a = S.sub[c]; let prev = 0;
    if (!ACT[c]) { for (const t of a.attempts) { t.score = null; t.xp = 0; } continue; }
    for (let i = 0; i < a.attempts.length; i++) { const t = a.attempts[i], g = await grade(c, t.payload, i + 1, prev, t.afterReveal); t.score = g.score; t.xp = g.xp; prev += g.xp; } }
}
const cleanMe = m => { const name = str(m?.name, 80).trim() || "Student", grupo = /^[0-9A-Za-z-]{1,20}$/.test(m?.grupo) ? m.grupo : "2SMR-B"; return { id: null, key: norm(name) + "|" + grupo, name, grupo }; };

/* XP y nivel */
function xpTotal() {
  if (LIVE && S.xpServer != null) return S.xpServer;
  let t = 0; for (const c in S.sub) for (const a of S.sub[c].attempts) t += a.xp || 0;
  for (const n in S.att) t += (S.att[n].in && !S.att[n].excused ? 10 : 0) + (S.att[n].out ? 10 : 0);
  return t;
}
function levelOf(xp) { let i = 0; LEVELS.forEach((l, j) => { if (xp >= l[0]) i = j; }); const next = LEVELS[i + 1]; return { name: LEVELS[i][1], from: LEVELS[i][0], to: next ? next[0] : LEVELS[i][0], next: next?.[1] }; }

/* ═══════════════ Audio: reproductor de fragmentos, voz británica, grabadora ═══════════════ */
/* El audio se descarga entero una vez: así saltar a cada frase es instantáneo en cualquier servidor */
const Media = { cache: {}, async url(src) {
  if (!this.cache[src]) this.cache[src] = fetch(src).then(r => { if (!r.ok) throw 0; return r.blob(); }).then(b => URL.createObjectURL(b)).catch(() => src);
  return this.cache[src]; } };
const Clip = {
  a: new Audio(), iv: null, cur: null,
  async play(src, s, e, rate = 1) {
    this.stop(); const a = this.a, u = await Media.url(src);
    if (this.cur !== u) { this.cur = u; a.src = u; await new Promise(r => { if (a.readyState >= 1) r(); else { a.addEventListener("loadedmetadata", r, { once: true }); setTimeout(r, 4000); } }); }
    a.playbackRate = rate; a.currentTime = Math.max(0, s - 0.08);
    try { await a.play(); } catch { return; }
    const limit = Date.now() + ((e - s) / rate) * 1000 + 2500; // seguridad: nunca se queda colgado
    return new Promise(res => { this.done = res; this.iv = setInterval(() => { if (a.currentTime >= e + 0.15 || a.ended || Date.now() > limit) this.stop(); }, 25); });
  },
  stop() { clearInterval(this.iv); this.a.pause(); if (this.done) { const d = this.done; this.done = null; d(); } }
};
const TTS = {
  v: null,
  pick() {
    if (!("speechSynthesis" in window)) return;
    const vs = speechSynthesis.getVoices(), gb = vs.filter(v => /en[-_]GB/i.test(v.lang));
    const pref = ["Google UK English Female", "Google UK English Male", "Sonia", "Libby", "Ryan", "Daniel", "Serena", "Kate", "Arthur", "Martha", "Oliver"];
    this.v = pref.map(n => gb.find(v => v.name.includes(n))).find(Boolean) || gb[0] || null;
  },
  say(t, rate = 0.9) {
    if (!("speechSynthesis" in window)) return toast("This browser has no computer voice.");
    speechSynthesis.cancel(); if (!this.v) this.pick();
    const u = new SpeechSynthesisUtterance(t.replace(/<[^>]+>/g, "").replace(/[‿↗↘]/g, ""));
    if (this.v) { u.voice = this.v; u.lang = this.v.lang; } else u.lang = "en-GB";
    u.rate = rate; speechSynthesis.speak(u);
  },
  // Dos voces británicas distintas si el dispositivo las tiene; si no, la misma con otro tono.
  voice2() { const gb = speechSynthesis.getVoices().filter(v => /en[-_]GB/i.test(v.lang) && v !== this.v); return gb.find(v => /Male|Ryan|Daniel|Arthur|Oliver/i.test(v.name)) || gb[0] || null; },
  speak(t, rate = 0.95, who = "A") {
    return new Promise(res => {
      if (!("speechSynthesis" in window)) { toast("This browser has no computer voice."); return res(); }
      if (!this.v) this.pick();
      const u = new SpeechSynthesisUtterance(String(t).replace(/<[^>]+>/g, "").replace(/[‿↗↘*]/g, ""));
      const v2 = who === "B" ? this.voice2() : null, v = v2 || this.v;
      if (v) { u.voice = v; u.lang = v.lang; } else u.lang = "en-GB";
      if (who === "B" && !v2) u.pitch = 0.7; if (who === "N") u.pitch = 1.15;
      u.rate = rate;
      const to = setTimeout(() => done(), 2000 + String(t).split(/\s+/).length * 700 / rate); // seguridad: nunca se queda colgado
      const done = () => { clearTimeout(to); res(); };
      u.onend = u.onerror = done; speechSynthesis.speak(u);
    });
  },
  label() { this.pick(); return this.v ? `${this.v.name} (en-GB)` : "English (UK). If it doesn’t sound British, install an English (United Kingdom) voice on your device."; }
};
if ("speechSynthesis" in window) speechSynthesis.onvoiceschanged = () => { TTS.pick(); const v = document.getElementById("vn"); if (v) v.textContent = TTS.label(); };

const Rec = {
  stream: null, mr: null,
  async start(meterEl) {
    if (!navigator.mediaDevices?.getUserMedia) throw new Error("You can’t record in this browser. Please use an updated Chrome, Edge or Safari.");
    try { this.stream ??= await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }); }
    catch { throw new Error("Please allow the microphone to record."); }
    const mt = ["audio/webm;codecs=opus", "audio/mp4", "audio/webm", "audio/ogg"].find(t => window.MediaRecorder?.isTypeSupported?.(t)) || "";
    this.mr = new MediaRecorder(this.stream, { ...(mt ? { mimeType: mt } : {}), audioBitsPerSecond: 32000 }); // voz: 32 kbps ≈ 240 KB/min
    this.chunks = []; this.mr.ondataavailable = e => e.data.size && this.chunks.push(e.data);
    this.mr.start(); this.t0 = Date.now();
    if (meterEl) this.meter(meterEl);
  },
  meter(el) {
    try {
      const ctx = this.ctx ??= new (window.AudioContext || window.webkitAudioContext)();
      const an = ctx.createAnalyser(); an.fftSize = 512; ctx.createMediaStreamSource(this.stream).connect(an);
      const buf = new Uint8Array(an.fftSize);
      const tick = () => { if (!this.mr || this.mr.state !== "recording") { el.style.width = "0"; return; } an.getByteTimeDomainData(buf); let m = 0; for (const v of buf) m = Math.max(m, Math.abs(v - 128)); el.style.width = Math.min(100, m * 1.6) + "%"; requestAnimationFrame(tick); };
      tick();
    } catch {}
  },
  stop() {
    return new Promise(res => {
      if (!this.mr || this.mr.state === "inactive") return res(null);
      this.mr.onstop = () => { const type = this.mr.mimeType || "audio/webm"; res({ blob: new Blob(this.chunks, { type }), dur: Math.round((Date.now() - this.t0) / 100) / 10, ext: type.includes("mp4") ? "m4a" : type.includes("ogg") ? "ogg" : "webm" }); };
      this.mr.stop();
    });
  },
  get on() { return this.mr?.state === "recording"; }
};
const Mine = { a: new Audio(), play(blob) { return new Promise(r => { this.a.src = URL.createObjectURL(blob); this.a.onended = r; this.a.play().catch(r); }); } };

/* ═══════════════ Vistas ═══════════════ */
const app = $("#app");
function topbar() {
  const xp = xpTotal(), lv = levelOf(xp), pct = lv.to > lv.from ? Math.min(100, 100 * (xp - lv.from) / (lv.to - lv.from)) : 100;
  return `<div class="top glass"><div style="min-width:0"><div class="who">${esc(S.me.name)} · ${esc(S.me.grupo.replace("2SMR-", "2º SMR "))}</div><div class="lvl">${lv.name}${lv.next ? " → " + lv.next + " at " + lv.to + " XP" : ""}<span id="sv">${lastSaved ? " · 💾 " + hhmm(lastSaved) : ""}</span></div></div>
    <div class="xpbar" title="${xp} XP"><i style="width:${pct}%"></i></div><span class="xpnum">${xp} XP</span>
    <button class="btn sm" data-act="work" aria-label="My work: save, PDF report" title="My work">💾</button><button class="btn sm" data-act="home" aria-label="Mission map">⌂</button></div>`;
}

function renderLogin() {
  if (!LIVE) return renderGate("signin");
  app.innerHTML = `<section class="glass hero">
    <div class="small muted" style="font-family:var(--mono)">NOVABYTE SOLUTIONS · HELPDESK</div>
    <h1>Operation Helpdesk</h1>
    <p class="muted" style="max-width:56ch">Your first week as a helpdesk agent. Clock in, complete your missions, earn XP and badges.</p>
    <form id="login" style="display:grid;gap:4px;max-width:380px;margin-top:10px">
      ${LIVE ? `<label class="lb" for="em">Email</label><input class="field" id="em" type="email" autocomplete="username" required>
        <label class="lb" for="pw">Password</label><input class="field" id="pw" type="password" autocomplete="current-password" required>`
      : `<label class="lb" for="nm">Your name</label><input class="field" id="nm" required autocomplete="name">
        <label class="lb" for="gr">Group · Grupo</label><select class="field" id="gr"><option value="2SMR-B">2º SMR B</option><option value="2SMR-C">2º SMR C</option></select>`}
      <button class="btn primary" style="margin-top:12px;justify-content:center">Start shift →</button>
      <div id="lmsg"></div>
    </form>
    ${LIVE ? "" : `<p class="small muted" style="max-width:380px;margin-top:14px">🏠 <b>At home?</b> Continue on another device with your work file (.ohw):</p>
    <button class="btn" id="lopen" type="button">Open my work file</button>`}
    <p class="small" style="margin-top:14px"><button class="btn sm" type="button" data-act="problem">🆘 Report a problem</button></p></section>`;
  if (!LIVE) $("#lopen").onclick = () => pickFile();
  $("#login").onsubmit = async e => {
    e.preventDefault(); const m = $("#lmsg");
    try {
      if (LIVE) { m.innerHTML = `<p class="small"><span class="spin"></span> Connecting…</p>`; await api.signIn($("#em").value, $("#pw").value); }
      else await api.demoSignIn($("#nm").value, $("#gr").value);
      route();
    } catch (err) { m.innerHTML = `<div class="note bad">${esc(err.message)}</div>`; }
  };
}

function renderMap() {
  const xp = xpTotal();
  app.innerHTML = topbar() + `<section class="glass hero">
    <div class="small muted" style="font-family:var(--mono)">MISSION MAP · UNITS 5–7</div>
    <h2>Hi ${esc(S.me.name.split(" ")[0])}, ready for your shift?</h2>
    <p class="muted">Each shift is one class. Activities marked <span class="chip mode m-self">Self-paced</span> and the <span class="chip mode m-b2">B2 challenge</span> also score at home.</p>
    <p class="small"><a class="btn sm" href="../2smr-actividad-interactiva/">🎮 Interactive activity (quizzes)</a></p>
    </section>
    <section class="tiles">${SESSIONS_META.map(([n, t, u]) => { const ok = !!window.OH_SESSIONS[n];
      return `<button class="tile glass ${ok ? "" : "locked"}" ${ok ? `data-go="${n}"` : "disabled"}><span class="n">SHIFT ${n}</span><b>${t}</b><span class="small muted">${u}</span><span class="small">${!ok ? "🔒 Coming soon" : window.OH_SESSIONS[n].flippedOnly ? "🏠 Before class: get ready" : "▶ Open"}</span></button>`; }).join("")}</section>
    ${window.OH_DEEPDIVE && window.OH_SESSIONS[window.OH_DEEPDIVE.session] ? `<button class="tile glass" data-dd style="width:100%;background:linear-gradient(135deg,rgba(214,228,255,.8),rgba(255,255,255,.5))"><span class="n">VIDEO LAB · BBC · BRITISH ENGLISH</span><b>🎬 ${esc(window.OH_DEEPDIVE.title)}</b><span class="small">A real video: Anna calls IT support. Vocabulary, phrases, shadowing, writing and your own voice note.</span></button>` : ""}
    <button class="tile glass wl" data-wl style="width:100%"><span class="n">ALWAYS OPEN</span><b>✍️ Writing Lab</b><span class="small">Techniques for clear writing and storytelling, with examples and practice.</span></button>
    <section class="glass pad"><h3 style="margin-bottom:10px">Badges</h3><div class="badges">${BADGES.map(([b, e], i) => `<div class="bdg ${badgeEarned(i + 1) ? "on" : ""}" title="${b}">${e}</div>`).join("")}</div>
    <p class="small muted" style="margin-top:10px">Levels: Trainee · Tier 1 Agent (200 XP) · Tier 2 Specialist (450) · Helpdesk Hero (700). ${LIVE ? "XP from the server." : "XP estimado (modo prueba)."}</p>
    <div class="row" style="margin-top:8px"><button class="btn sm" data-act="logout">Sign out</button></div></section>`;
}
function badgeEarned(n) {
  const sess = window.OH_SESSIONS[n]; if (!sess || !att(n).in) return false;
  return sess.steps.filter(s => s.code && ACT[s.code] && ACT[s.code].type === "answers" && ACT[s.code].mode !== "self")
    .every(s => subOf(s.code).attempts.some(a => (a.score ?? 0) >= 5));
}

/* ── Sesión ── */
function stepDone(n, st) {
  if (st.type === "checkin") return att(n).in;
  if (st.type === "story") return !!S.ui["story" + n];
  if (st.type === "video") return att(n).out;
  if (st.type === "home") return !!S.ui["home" + n];
  return st.code ? subOf(st.code).attempts.length > 0 : false;
}
function renderSession(n) {
  const ss = window.OH_SESSIONS[n]; const open = S.ui["open" + n] ?? 0;
  app.innerHTML = topbar() + `<section class="glass shead">
      <div class="small muted" style="font-family:var(--mono)">SHIFT ${n} · ${esc(ss.unit.toUpperCase())}</div>
      <h1 style="margin:4px 0 8px">${esc(ss.title)}</h1>
      <ul style="margin:0;padding-left:18px">${ss.goals.map(g => `<li>${g}</li>`).join("")}</ul>
      ${!att(n).in && !ss.flippedOnly ? `<div class="note warn" style="margin-top:10px">No entry code yet: class activities are practice only (0 XP). Self-paced activities and the B2 challenge still give XP.</div>` : ""}
    </section>
    <nav class="rail glass" aria-label="Steps">${ss.steps.map((st, i) => `<a href="#" data-jump="${i}" class="${stepDone(n, st) ? "done" : ""} ${i === open ? "cur" : ""}" title="${esc(st.title)}">${i + 1}</a>`).join("")}</nav>
    ${ss.steps.map((st, i) => `<section class="glass step ${i === open ? "open" : ""} ${stepDone(n, st) ? "done" : ""}" id="st${i}" data-i="${i}">
      <header data-toggle="${i}"><span class="num">${stepDone(n, st) ? "✓" : i + 1}</span><span class="t"><h3>${esc(st.title)}</h3>
      <span class="row"><span class="chip mode m-${st.mode}">${MODES[st.mode]}</span>${st.code ? `<span class="chip" style="font-family:var(--mono)">${st.code}</span>` : ""}${st.code && ACT[st.code] ? `<span class="chip">${ACT[st.code].xp} XP</span>` : ""}<span class="time">${esc(st.min)}</span></span></span><span class="chev">▾</span></header>
      <div class="body" id="b${i}"></div></section>`).join("")}`;
  ss.steps.forEach((st, i) => { if (i === open) mountStep(n, i); });
}
function mountStep(n, i) {
  const st = window.OH_SESSIONS[n].steps[i], el = $("#b" + i);
  if (!el || el.dataset.m) return; el.dataset.m = 1;
  const intro = st.how ? `<p class="how">${st.how}</p>` : "";
  (R[st.type] || (() => el.innerHTML = intro))(n, st, el, intro, i);
}
function refreshHead(n, i) {
  const st = window.OH_SESSIONS[n].steps[i], sec = $("#st" + i), d = stepDone(n, st);
  sec.classList.toggle("done", d); $(".num", sec).textContent = d ? "✓" : i + 1;
  $$(".rail a")[i].classList.toggle("done", d);
  const old = $(".top"); if (old) old.outerHTML = topbar();
}
function nextBtn(i) { return `<div class="row" style="justify-content:flex-end"><button class="btn sm" data-next="${i}">Next step →</button></div>`; }

/* ═══════════════ Tipos de paso ═══════════════ */
const R = {};

R.checkin = (n, st, el, intro, i) => {
  const a = att(n);
  if (a.in) { el.innerHTML = `<div class="note ok">✓ Clocked in${a.excused ? " (excused absence: no entry XP, but answer the two video pauses at home to get the +10 closing XP)" : " · +10 XP"}. Welcome to the team.</div>` + nextBtn(i); return; }
  el.innerHTML = intro + `<form class="row" id="ci"><input class="field code" maxlength="8" placeholder="ABC-123" aria-label="Entry code" autocomplete="off"><button class="btn primary">Clock in</button></form><div id="cim"></div>
    <p class="small muted">Are you late for a good reason? Ask your teacher for the code privately. If you miss the whole class for a good reason, your teacher will register it and you can do the activities at home.</p>`;
  $("#ci", el).onsubmit = async e => {
    e.preventDefault(); const f = $("input", el), m = $("#cim", el);
    m.innerHTML = `<p class="small"><span class="spin"></span> Checking…</p>`;
    try { await api.checkIn(n, f.value); toast("Clocked in · +10 XP"); el.dataset.m = ""; mountStep(n, i); refreshHead(n, i); }
    catch (err) { f.classList.add("bad"); m.innerHTML = `<div class="note bad">${esc(err.message)}</div>`; }
  };
};

R.story = (n, st, el, intro, i) => {
  el.innerHTML = `<div class="chat" id="chat"></div><div id="sc"></div>`;
  const chat = $("#chat", el); let k = 0;
  const bub = m => m.who === "ticket" ? `<div class="bub ticket"><div class="small" style="font-family:var(--mono)">${esc(m.from)}</div><b>${esc(m.subject)}</b><div>“${esc(m.text)}”</div></div>`
    : `<div class="bub ${m.who}">${m.text}</div>`;
  const show = () => {
    if (S.ui["story" + n]) { chat.innerHTML = st.chat.map(bub).join(""); return choice(true); }
    if (k < st.chat.length) { chat.insertAdjacentHTML("beforeend", bub(st.chat[k++])); setTimeout(show, k === 1 ? 300 : 1100); }
    else choice(false);
  };
  const choice = done => {
    const sc = $("#sc", el);
    sc.innerHTML = st.choice.options.map((o, j) => `<button class="opt" data-c="${j}">${esc(o.t)}</button>`).join("") + `<div id="fb"></div>`;
    $$(".opt", sc).forEach(b => b.onclick = () => {
      const o = st.choice.options[+b.dataset.c];
      $$(".opt", sc).forEach(x => x.classList.remove("right", "wrong")); b.classList.add(o.ok ? "right" : "wrong");
      $("#fb", sc).innerHTML = `<div class="note ${o.ok ? "ok" : "bad"}">${esc(o.fb)}</div>` + (o.ok ? `<p style="margin-top:10px"><i>${esc(st.outro)}</i></p>` + nextBtn(i) : "");
      if (o.ok && !S.ui["story" + n]) { S.ui["story" + n] = true; persist(); refreshHead(n, i); }
    });
  };
  show();
};

R.video = (n, st, el, intro, i) => {
  const a = att(n);
  el.innerHTML = intro + `<div class="vidwrap"><video id="vid" src="${st.src}" controls playsinline preload="metadata"></video><div id="ov"></div></div>
    <div class="grid2">${st.pauses.map(p => `<div class="item" id="p${p.n}"><div class="small muted" style="font-family:var(--mono)">PAUSE ${p.n} · ${p.at == null ? esc(p.when || "in class") : Math.floor(p.at / 60) + ":" + String(Math.floor(p.at % 60)).padStart(2, "0")}</div>
      <div class="q"><b style="background:none">${esc(p.q)}</b></div><div class="small muted">💡 ${esc(p.hint)}</div><div class="pa"></div></div>`).join("")}</div>
    <div class="item"><b>Closing code</b><p class="small muted" style="margin:0">Your teacher says it at the end of the explanation. First, answer the two pause questions (+10 XP).</p><div id="co"></div></div>`;
  const paint = () => {
    for (const p of st.pauses) {
      const box = $(`#p${p.n} .pa`, el), ans = a.pauses[p.n];
      box.innerHTML = ans ? `<div class="note ok">✓ ${esc(ans)}</div>` : `<textarea class="field" style="min-height:70px" placeholder="Your answer…"></textarea><button class="btn sm primary">Save answer</button><div class="m"></div>`;
      if (!ans) $("button", box).onclick = async () => { try { await api.pause(n, p.n, $("textarea", box).value); paint(); toast(a.out && a.excused ? "Both pauses answered · +10 XP" : "Saved"); refreshHead(n, i); } catch (err) { $(".m", box).innerHTML = `<div class="note bad">${esc(err.message)}</div>`; } };
    }
    const co = $("#co", el);
    co.innerHTML = a.out ? `<div class="note ok">✓ ${a.excused ? "Both pauses answered at home" : "Closing code accepted"} · +10 XP</div>` + nextBtn(i)
      : a.excused ? `<div class="note">Excused absence: you don’t need the closing code. Watch the video at home and answer the two pause questions to get +10 XP.</div>`
      : `<form class="row"><input class="field code" maxlength="8" placeholder="ABC-123" aria-label="Closing code" autocomplete="off"><button class="btn primary">Send</button></form><div class="m"></div>`;
    if (!a.out && !a.excused) $("form", co).onsubmit = async e => {
      e.preventDefault(); $(".m", co).innerHTML = `<p class="small"><span class="spin"></span> Checking…</p>`;
      try { await api.checkOut(n, $("input", co).value); toast("Shift briefing complete · +10 XP"); paint(); refreshHead(n, i); }
      catch (err) { $(".m", co).innerHTML = `<div class="note bad">${esc(err.message)}</div>`; }
    };
  };
  paint();
  // Pausas automáticas para quien ve el vídeo en casa
  const v = $("#vid", el), shown = new Set();
  v.addEventListener("timeupdate", () => {
    for (const p of st.pauses) if (p.at != null && !shown.has(p.n) && v.currentTime >= p.at && v.currentTime < p.at + 2) {
      shown.add(p.n); v.pause();
      $("#ov", el).innerHTML = `<div class="overlay"><div class="card"><div class="small muted" style="font-family:var(--mono)">PAUSE ${p.n}</div><b>${esc(p.q)}</b><div class="small muted">Answer below the video, then continue.</div><button class="btn primary sm">Continue ▶</button></div></div>`;
      $("#ov button", el).onclick = () => { $("#ov", el).innerHTML = ""; $(`#p${p.n}`, el).scrollIntoView({ behavior: "smooth", block: "center" }); };
    }
  });
};

/* Resultado + Check answers, común a quiz, juego y vocabulario */
function resultBox(code, onCheck, onRetry) {
  const s = subOf(code), last = s.attempts.at(-1); if (!last) return "";
  const xpTxt = last.afterReveal ? "0 XP (after checking answers)" : `${last.xp ?? 0} XP`;
  return `<div class="note ${last.score == null ? "" : last.score >= 5 ? "ok" : "warn"}">
    <div class="row" style="justify-content:space-between"><span>${last.score == null ? "Submitted ✓" : `<span class="score">${last.score}/10</span>`} · ${xpTxt}${!att(ACT[code].s).in && ACT[code].mode !== "self" && !ACT[code].b2 ? " · practice only (no entry code)" : ""}</span>
    <span class="row">${s.checked ? "" : `<button class="btn sm" data-check>Check answers</button>`}${s.checked && s.attempts.length < 2 ? `<button class="btn sm" data-retry>Try again · 0 XP</button>` : ""}</span></div>
    ${s.checked && !LIVE && !S.srv ? `<p class="small" style="margin:6px 0 0">Test mode: you can see right and wrong answers, but not the solutions.</p>` : ""}</div>`;
}
function wireResult(box, code, rerender) {
  const c = $("[data-check]", box), r = $("[data-retry]", box);
  if (c) c.onclick = async () => { try { await api.check(code); rerender(); } catch (e) { toast(e.message, 4000); } };
  if (r) r.onclick = () => { subOf(code).retry = true; persist(); rerender(); };
}
function markItem(code, k) {
  const s = subOf(code); if (!s.checked || !s.reveal || s.retry) return "";
  const v = s.reveal[k], given = norm(s.attempts.at(-1)?.payload?.items?.[k]);
  const ok = Array.isArray(v) ? v.includes(given) : !!v;
  return `<span class="mark ${ok ? "ok" : "bad"}">${ok ? "✓" : "✗"}</span>${Array.isArray(v) && !ok ? ` <span class="sol">→ ${esc(v[0])}</span>` : ""}`;
}

R.quiz = (n, st, el, intro, i) => {
  const code = st.code, s = subOf(code);
  const locked = s.attempts.length && !s.retry, prev = locked ? s.attempts.at(-1).payload.items : (s.draft || {});
  let lastHead = "";
  const pred = s.prediction || (locked ? s.attempts.at(-1).payload.prediction : null);
  if (st.predict && !pred) return R.predict(n, st, el, intro, i);
  el.innerHTML = intro + ((st.mode === "team" || st.mode === "pair") && !locked ? groupField(st) : "") + (st.predict ? predictReview(st, pred) : "") + (st.text ? readerHTML(st.text, true) : "") + (st.audio ? audioHTML(st, locked) : "")
    + (st.glossary ? `<div class="item"><b>📚 Key words</b><table class="gl">${st.glossary.map(([e, w, d]) => `<tr><td>${e}</td><td><b>${esc(w)}</b> <button type="button" class="say" data-sayw="${esc(w)}">🔊</button></td><td class="small">${esc(d)}</td></tr>`).join("")}</table></div>` : "")
    + `<form id="qf" style="display:grid;gap:10px">${st.items.map(it => {
      const head = it.head && it.head !== lastHead ? (lastHead = it.head, `<h3 style="margin-top:6px">${esc(it.head)}</h3>`) : "";
      const v = prev[it.k] ?? "";
      const bank = it.bank || st.bank;
      const inner = it.type === "mc"
        ? Object.entries(it.options).map(([o, t]) => `<label class="opt ${v === o ? "sel" : ""}"><input type="radio" name="${it.k}" value="${o}" ${v === o ? "checked" : ""} ${locked ? "disabled" : ""} style="margin-right:8px">${st.letters === false ? "" : o + ") "}${esc(t)}</label>`).join("")
        : it.type === "bank" ? `<select class="field" name="${it.k}" ${locked ? "disabled" : ""}><option value="">— choose —</option>${bank.map(b => `<option ${norm(v) === norm(b) ? "selected" : ""}>${esc(b)}</option>`).join("")}</select>`
        : `<input class="field" name="${it.k}" value="${esc(v)}" ${locked ? "disabled" : ""} autocomplete="off" placeholder="${esc(it.ph || st.ph || "Your answer…")}">`;
      return head + `<div class="item"><div class="q"><b style="background:none">${st.items.indexOf(it) + 1}.</b> ${it.q}</div>${inner}<div>${markItem(code, it.k)}</div></div>`;
    }).join("")}
    ${(st.open || []).map((o, j) => `${j ? "" : `<h3 style="margin-top:6px">C · Your opinion</h3>`}<div class="item"><div>${j + 1}. ${o.q}</div><textarea class="field" name="o-${o.k}" ${locked ? "disabled" : ""} style="min-height:100px" placeholder="${o.min}+ words">${esc((locked ? s.attempts.at(-1).payload.open?.[o.k] : s.draftO?.[o.k]) || "")}</textarea><div class="small muted" data-wc="${o.k}"></div></div>`).join("")}
    ${st.think ? `<div class="item">💭 <b>Think before class:</b> ${esc(st.think)}</div>` : ""}
    ${locked ? "" : `<button class="btn primary" style="justify-self:start">Submit</button>`}</form><div id="res"></div>`;
  if (st.audio) wireAudio(el, st);
  $$("[data-sayw]", el).forEach(b => b.onclick = () => TTS.say(b.dataset.sayw, 0.85));
  const form = $("#qf", el);
  const wc = () => (st.open || []).forEach(o => { const w = $(`[data-wc="${o.k}"]`, el); if (w) w.textContent = `${words(form.elements["o-" + o.k].value)}/${o.min} words`; }); wc();
  form.addEventListener("input", () => { s.draft = Object.fromEntries(st.items.map(it => [it.k, new FormData(form).get(it.k) || ""])); if (st.open) s.draftO = Object.fromEntries(st.open.map(o => [o.k, new FormData(form).get("o-" + o.k) || ""])); wc(); persist(); $$(".opt", form).forEach(l => l.classList.toggle("sel", $("input", l).checked)); });
  form.onsubmit = async e => {
    e.preventDefault(); const items = {};
    for (const it of st.items) items[it.k] = norm(new FormData(form).get(it.k) || "");
    const empty = st.items.filter(it => !items[it.k]).length;
    if (empty) return toast(`Please answer all the questions (${empty} missing).`);
    const open = st.open ? Object.fromEntries(st.open.map(o => [o.k, String(new FormData(form).get("o-" + o.k) || "").trim()])) : null;
    const short = (st.open || []).find(o => words(open[o.k]) < o.min);
    if (short) return toast(`Write a bit more: minimum ${short.min} words in each answer.`);
    try { const g = readGroup(el, st); await api.submit(code, { items, ...(open ? { open } : {}), ...(st.predict ? { prediction: pred } : {}), ...g.payload }, g.extra); s.draftO = {}; s.retry = false; s.draft = {}; persist(); el.dataset.m = ""; mountStep(n, i); refreshHead(n, i); }
    catch (err) { toast(err.message, 4000); }
  };
  if (st.text) wireReader(el, st.text);
  if ((st.mode === "team" || st.mode === "pair") && !locked) wireGroup(el, st);
  const res = $("#res", el); res.innerHTML = locked ? resultBox(code) + nextBtn(i) : "";
  wireResult(res, code, () => { el.dataset.m = ""; mountStep(n, i); });
};

/* Listening con guion: si hay mp3 (grabado por el alumnado) se usa; si no, voces británicas del navegador */
const Talk = { tok: 0, stop() { this.tok++; speechSynthesis?.cancel(); },
  async play(script, rate = 1, onLine) { const tok = ++this.tok; speechSynthesis?.cancel();
    for (const [j, l] of script.entries()) { if (tok !== this.tok) return; onLine?.(j); await TTS.speak(l.t, 0.92 * rate, l.who); await new Promise(r => setTimeout(r, l.who === "N" ? 600 : 300)); } onLine?.(-1); } };
const estSec = t => 1.2 + String(t).split(/\s+/).length * 0.42; // duración aproximada de una frase hablada
function audioHTML(st, locked) {
  const a = st.audio;
  if (a.src) return `<div class="item"><b>🎧 ${esc(a.label)}</b><audio controls preload="none" src="${a.src}"></audio>
      <div class="row small"><span class="muted">Speed:</span>${[0.8, 1].map(r => `<button class="btn sm" data-rate="${r}">${r}×</button>`).join("")}</div></div>`;
  return `<div class="item"><b>🎧 ${esc(a.label)}</b><div class="small muted">British computer voices · ${esc(Object.values(a.voices || {}).join(" · "))}</div>
      <div class="row"><button class="btn primary sm" data-talk="1">▶ Play</button><button class="btn sm" data-talk="0.8">🐢 0.8×</button><button class="btn sm" data-talkstop>■ Stop</button><span class="small muted" data-talkpos></span></div>
      ${locked ? `<details><summary class="small" style="cursor:pointer">📄 Transcript</summary><div class="small" style="display:grid;gap:4px;margin-top:6px">${a.script.map(l => `<div><b>${esc(l.who === "N" ? "" : (a.voices?.[l.who] || l.who).split(" · ")[0] + ":")}</b> ${esc(l.t)}</div>`).join("")}</div></details>` : ""}</div>`;
}
function wireAudio(el, st) {
  $$("[data-rate]", el).forEach(b => b.onclick = () => { $("audio", el).playbackRate = +b.dataset.rate; toast("Speed " + b.dataset.rate + "×"); });
  const pos = $("[data-talkpos]", el);
  $$("[data-talk]", el).forEach(b => b.onclick = () => Talk.play(st.audio.script, +b.dataset.talk, j => { if (pos) pos.textContent = j < 0 ? "" : `${j + 1}/${st.audio.script.length}`; }));
  const sp = $("[data-talkstop]", el); if (sp) sp.onclick = () => Talk.stop();
}

/* Reading: predicción antes de leer, texto en la app, voz UK y modo proyector */
function readerHTML(t, tools) {
  return `<div class="reader"><div class="site">${esc(t.site)}</div><h3>${esc(t.title)}</h3><p style="margin:0">${esc(t.intro)}</p>
    ${t.faqs.map((f, j) => `<div class="faq">${f.q ? `<b>${t.numbered === false ? "" : j + 1 + ". "}${esc(f.q)}</b>` : ""}${f.html || esc(f.a)} ${tools ? `<button class="say" data-sayp="${j}">🔊</button>` : ""}</div>`).join("")}</div>
    ${tools ? `<div class="row"><button class="btn sm" data-readall>🔊 Listen to the text (UK voice)</button><button class="btn sm" data-stop>■ Stop</button><button class="btn sm" data-proj>⛶ Projector</button></div>` : ""}`;
}
function wireReader(el, t) {
  const full = [t.title, t.intro, ...t.faqs.flatMap(f => [f.q || "", f.a])].join(" ");
  $$("[data-sayp]", el).forEach(b => b.onclick = () => TTS.say((t.faqs[+b.dataset.sayp].q || "") + " " + t.faqs[+b.dataset.sayp].a, 0.9));
  const ra = $("[data-readall]", el); if (ra) ra.onclick = () => TTS.say(full, 0.9);
  const sp = $("[data-stop]", el); if (sp) sp.onclick = () => speechSynthesis?.cancel();
  const pj = $("[data-proj]", el); if (pj) pj.onclick = () => {
    const d = document.createElement("div"); d.className = "proj"; d.innerHTML = readerHTML(t, false) + `<button class="btn x">✕ Close</button>`;
    document.body.append(d); d.requestFullscreen?.().catch(() => {});
    const close = () => { if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); d.remove(); };
    $(".x", d).onclick = close; d.addEventListener("keydown", e => e.key === "Escape" && close());
  };
}
function predictReview(st, pred) {
  const P = st.predict, hits = pred.filter(j => P.inText.includes(j)).length, where = P.where || "the text";
  return `<div class="item"><b>Your prediction: ${hits}/${pred.length} correct</b><div class="pred">${P.options.map((o, j) => pred.includes(j)
    ? `<div class="opt ${P.inText.includes(j) ? "hit" : "miss"}">${P.inText.includes(j) ? "✓" : "✗"} ${esc(o)}</div>` : "").join("")}</div>
    <div class="small muted">Green: it is in ${where}. Yellow: it isn’t in ${where}.</div></div>`;
}
R.predict = (n, st, el, intro, i) => {
  const s = subOf(st.code), sel = new Set(), P = st.predict, k = P.n || P.inText.length;
  el.innerHTML = intro + `<div class="item pred"><span class="chip" style="justify-self:start">${P.label || "BEFORE YOU READ"} · Prediction</span><div>${P.q}</div>
    ${P.options.map((o, j) => `<label class="opt"><input type="checkbox" value="${j}"> ${esc(o)}</label>`).join("")}
    <div class="row"><span class="small muted" id="pc">0/${k} chosen</span><button class="btn primary" id="pgo" disabled>${P.go || "Read the text →"}</button></div></div>`;
  $$("input", el).forEach(c => c.onchange = () => {
    c.checked ? sel.add(+c.value) : sel.delete(+c.value);
    if (sel.size > k) { c.checked = false; sel.delete(+c.value); toast(`Choose only ${k}.`); }
    $("#pc", el).textContent = `${sel.size}/${k} chosen`; $("#pgo", el).disabled = sel.size !== k;
    $$(".opt", el).forEach(l => l.classList.toggle("sel", $("input", l).checked));
  });
  $("#pgo", el).onclick = () => { s.prediction = [...sel].sort((a, b) => a - b); persist(); el.dataset.m = ""; mountStep(n, i); };
};

/* Squad y compañero: campos comunes */
function groupField(st) {
  if (st.mode === "team") return `<div class="item"><label class="lb" style="margin:0" for="sq">Your squad</label><div class="sqw"><input class="field" id="sq" placeholder="Squad name"></div>
    <label class="lb" for="mem">Squad members (names)</label><input class="field" id="mem" placeholder="e.g. Ana, Iván, Lucía, Marcos"><div class="small muted">One person submits for the whole squad.</div></div>`;
  if (st.mode === "pair") return `<div class="item"><label class="lb" style="margin:0" for="pn">Your partner</label><div class="pw"><input class="field" id="pn" placeholder="Name"></div></div>`;
  return "";
}
async function wireGroup(el, st) {
  if (st.mode === "team" && LIVE) { const { data } = await sb.from("squads").select("id,name").eq("grupo", S.me.grupo).order("name"); if (data?.length) $(".sqw", el).innerHTML = `<select class="field" id="sq"><option value="">— choose —</option>${data.map(q => `<option value="${q.id}">${esc(q.name)}</option>`).join("")}</select>`; }
  if (st.mode === "pair") { const list = await api.classmates(); if (list?.length) $(".pw", el).innerHTML = `<select class="field" id="pn"><option value="">— choose —</option>${list.map(c => `<option value="${c.id}">${esc(c.full_name)}</option>`).join("")}</select>`; }
}
function readGroup(el, st) {
  if (st.mode === "team") { const q = $("#sq", el); if (!q.value) throw new Error("Write or choose your squad."); const sel = q.tagName === "SELECT";
    return { payload: { squad: sel ? q.selectedOptions[0].text : q.value.trim(), members: $("#mem", el).value.trim() }, extra: sel ? { squad_id: q.value } : {} }; }
  if (st.mode === "pair") { const q = $("#pn", el); if (!q.value) throw new Error("Write or choose your partner’s name."); const sel = q.tagName === "SELECT";
    return { payload: { partner_name: sel ? q.selectedOptions[0].text : q.value.trim() }, extra: sel ? { partner_id: q.value } : {} }; }
  return { payload: {}, extra: {} };
}
function timerHTML(sec) { return `<div class="item" style="text-align:center"><div class="big-timer" data-tleft>${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}</div><div><button class="btn sm" data-tgo="${sec}">⏱ Start</button></div></div>`; }
function wireTimer(el) {
  const b = $("[data-tgo]", el); if (!b) return; let iv;
  b.onclick = () => { clearInterval(iv); let left = +b.dataset.tgo; const out = $("[data-tleft]", el);
    iv = setInterval(() => { left--; out.textContent = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`; if (left <= 0) { clearInterval(iv); toast("Time is up!"); } }, 1000); };
}

const GAME_CATS = [{ v: "jargon", t: "🤖 Jargon", bg: "#ffe3d1" }, { v: "plain", t: "🙂 Plain English", bg: "#d9f5e8" }];
R.game = (n, st, el, intro, i) => {
  const code = st.code, s = subOf(code), cats = st.cats || GAME_CATS, rw = st.rewrites || [], secs = st.secs || 6;
  const catName = v => (cats.find(c => c.v === v) || { t: v }).t;
  if (s.attempts.length && !s.retry) {
    const it = s.attempts.at(-1).payload.items;
    el.innerHTML = intro + `<div class="grid2">${st.cards.map(c => `<div class="item"><div>${esc(c.t)}</div><div class="small">You said: <b>${esc(catName(it[c.k]))}</b> ${markItem(code, c.k)}</div></div>`).join("")}</div>
      ${rw.map(r => `<div class="item"><div class="small muted">${esc(r.jargon)}</div><div>Your choice: <b>${esc(r.options[it[r.k]] || "")}</b> ${markItem(code, r.k)}</div></div>`).join("")}<div id="res"></div>`;
    const res = $("#res", el); res.innerHTML = resultBox(code) + nextBtn(i); wireResult(res, code, () => { el.dataset.m = ""; mountStep(n, i); }); return;
  }
  const ans = {}; let k = 0, t0, iv;
  el.innerHTML = intro + `<div class="item" style="text-align:center"><b>${st.cards.length} cards · ${secs} seconds each.</b><p class="small muted">${st.rule || "Jargon = technical words a user doesn’t understand. Plain = clear, about the impact."}</p><button class="btn primary" id="go">Start ▶</button></div><div id="g"></div>`;
  const g = $("#g", el);
  const card = () => {
    if (k >= st.cards.length) return rw.length ? rewrites() : finish();
    const c = st.cards[k];
    g.innerHTML = `<div class="small muted" style="text-align:center">${k + 1}/${st.cards.length}</div><div class="timer"><i style="width:100%"></i></div><div class="gcard">${esc(c.t)}</div>
      <div class="gbtns" style="grid-template-columns:repeat(${Math.min(cats.length, 3)},1fr)">${cats.map(c => `<button class="btn" data-a="${c.v}" style="background:${c.bg || "#fff"}">${esc(c.t)}</button>`).join("")}</div>`;
    t0 = Date.now(); clearInterval(iv);
    iv = setInterval(() => { const p = 1 - (Date.now() - t0) / (secs * 1000); $(".timer i", g).style.width = Math.max(0, p * 100) + "%"; if (p <= 0) pick(""); }, 80);
    $$("[data-a]", g).forEach(b => b.onclick = () => pick(b.dataset.a));
    function pick(v) { clearInterval(iv); ans[c.k] = v || "none"; k++; card(); }
  };
  const finish = async () => { try { await api.submit(code, { items: ans }); s.retry = false; persist(); el.dataset.m = ""; mountStep(n, i); refreshHead(n, i); } catch (err) { toast(err.message, 4000); } };
  const rewrites = () => {
    g.innerHTML = `<h3>${esc(st.rewriteHead || "Translate for the user")}</h3><p class="es">${esc(st.rewriteHow || "Choose the best message for a non-technical user: what is the problem for them, and what happens now?")}</p>` + rw.map(r => `<div class="item"><div><span class="chip">${esc(st.rewriteTag || "JARGON")}</span> ${esc(r.jargon)}</div>
      ${Object.entries(r.options).map(([o, t]) => `<label class="opt"><input type="radio" name="${r.k}" value="${o}" style="margin-right:8px">${esc(t)}</label>`).join("")}</div>`).join("") + `<button class="btn primary" id="gs">Submit</button>`;
    $("#gs", g).onclick = async () => {
      for (const r of rw) { const c = $(`input[name=${r.k}]:checked`, g); if (!c) return toast("Choose one option for each sentence."); ans[r.k] = c.value; }
      finish();
    };
  };
  $("#go", el).onclick = () => { $("#go", el).closest(".item").remove(); card(); };
};

R.vocab = (n, st, el, intro, i) => {
  const code = st.code, s = subOf(code), locked = s.attempts.length && !s.retry;
  const prev = locked ? s.attempts.at(-1).payload : { items: s.draft || {}, production: s.draftP || [] };
  const it = prev.items || {};
  const sel = (k, bank) => `<select class="field" name="${k}" ${locked ? "disabled" : ""}><option value="">—</option>${bank.map(b => `<option ${norm(it[k]) === norm(b) ? "selected" : ""}>${esc(b)}</option>`).join("")}</select>`;
  el.innerHTML = intro + `<div class="note small">🔊 British voice: <b id="vn">${esc(TTS.label())}</b></div>
    <div class="row"><b>1 · Study the cards</b><span class="small muted">Tap a card to flip it.</span></div>
    <div class="vcards">${st.cards.map((c, j) => `<div class="vc" data-f="${j}"><div class="in">
      <div class="f"><b>${esc(c.w)}</b><span class="ipa">${esc(c.ipa)}</span><span class="small muted">${esc(c.pos)}</span><span><button class="say" data-say="${esc(c.w)}">🔊 word</button></span></div>
      <div class="b"><div>${esc(c.mean)} <i class="muted">(${esc(c.es)})</i></div>
        ${c.syn.length ? `<div><span>Synonyms</span><br>${c.syn.map(esc).join(" · ")}</div>` : ""}
        ${c.ant.length ? `<div><span>Antonyms</span><br>${c.ant.map(esc).join(" · ")}</div>` : ""}
        <div><span>Collocations</span><br>${c.col.map(esc).join(" · ")}</div>
        <div><span>Example</span><br><i>${esc(c.ex)}</i> <button class="say" data-say="${esc(c.ex)}">🔊</button></div></div></div></div>`).join("")}</div>
    <form id="vf" style="display:grid;gap:12px">
    ${st.parts.map(p => `<div class="item"><h3>${esc(p.head)}</h3><p class="es" style="margin:0">${esc(p.how)}</p>
      ${p.bank ? `<div class="bankrow">${p.bank.map(b => `<span class="chip">${esc(b)}</span>`).join("")}</div>` : ""}
      <div class="grid2">${p.items.map(x => `<div><div style="margin-bottom:4px"><b>${esc(x.q)}</b> ${markItem(code, x.k)}</div>
        ${p.bank ? sel(x.k, p.bank) : x.options ? Object.entries(x.options).map(([o, t]) => `<label class="opt ${it[x.k] === o ? "sel" : ""}" style="margin-bottom:4px"><input type="radio" name="${x.k}" value="${o}" ${it[x.k] === o ? "checked" : ""} ${locked ? "disabled" : ""} style="margin-right:6px">${esc(t)}</label>`).join("")
          : `<input class="field" name="${x.k}" value="${esc(it[x.k] || "")}" ${locked ? "disabled" : ""} autocomplete="off">`}</div>`).join("")}</div></div>`).join("")}
    <div class="item"><h3>E · Your sentences</h3><p style="margin:0">${st.produce.q}</p>
      ${Array.from({ length: st.produce.n }, (_, j) => `<input class="field" name="p${j}" value="${esc(prev.production?.[j] || "")}" ${locked ? "disabled" : ""} placeholder="Sentence ${j + 1}">`).join("")}</div>
    ${locked ? "" : `<button class="btn primary" style="justify-self:start">Submit</button>`}</form><div id="res"></div>`;
  $$(".vc", el).forEach(c => c.onclick = e => { if (!e.target.closest(".say")) c.classList.toggle("flip"); });
  $$("[data-say]", el).forEach(b => b.onclick = e => { e.stopPropagation(); TTS.say(b.dataset.say, 0.85); });
  const form = $("#vf", el), keys = st.parts.flatMap(p => p.items.map(x => x.k));
  form.addEventListener("input", () => { const fd = new FormData(form); s.draft = Object.fromEntries(keys.map(k => [k, fd.get(k) || ""])); s.draftP = Array.from({ length: st.produce.n }, (_, j) => fd.get("p" + j) || ""); persist();
    $$(".opt", form).forEach(l => l.classList.toggle("sel", $("input", l).checked)); });
  form.onsubmit = async e => {
    e.preventDefault(); const fd = new FormData(form), items = {};
    for (const k of keys) items[k] = norm(fd.get(k) || "");
    const production = Array.from({ length: st.produce.n }, (_, j) => String(fd.get("p" + j) || "").trim());
    const miss = keys.filter(k => !items[k]).length + production.filter(p => words(p) < 4).length;
    if (miss) return toast(`Please complete everything (${miss} missing). Each sentence needs 4 words or more.`);
    try { await api.submit(code, { items, production }); s.retry = false; s.draft = {}; s.draftP = []; persist(); el.dataset.m = ""; mountStep(n, i); refreshHead(n, i); } catch (err) { toast(err.message, 4000); }
  };
  const res = $("#res", el); res.innerHTML = locked ? resultBox(code) + nextBtn(i) : ""; wireResult(res, code, () => { el.dataset.m = ""; mountStep(n, i); });
};

R.shadow = (n, st, el, intro, i) => {
  const code = st.code, s = subOf(code), done = s.attempts.length > 0;
  const takes = S.ui["takes" + code] ??= {}; // línea -> {rating}
  const blobs = R.shadow.blobs ??= {}; // línea -> rec (memoria)
  R.shadow.tok ??= 0;
  let mode = S.ui.shMode || "echo", who = S.ui.shWho || "A";
  const lines = () => st.lines.filter(l => who === "all" || l.who === "A");
  const nA = st.voices.A.split(" · ")[0], nB = st.voices.B.split(" · ")[0];
  // shortcut: sin mp3 el modelo es la voz del navegador; cuando el alumnado grabe, añadir src + s/e por línea
  const model = (l, rate = 1) => st.src && l.s != null ? Clip.play(st.src, l.s, l.e, rate) : TTS.speak(l.t, 0.92 * rate, l.who);
  const dur = l => l.s != null ? l.e - l.s : estSec(l.t);
  el.innerHTML = intro + `<div class="grid2">${st.focus.map(f => `<div class="item"><b>${esc(f.t)}</b><div class="small">${f.d}</div></div>`).join("")}</div>
    <div class="item"><b>How to shadow</b><ol class="small" style="margin:0;padding-left:18px">
      <li><b>Listen</b> twice to the model. Look at the <b style="color:#c2334a">stressed</b> syllables.</li>
      <li><b>Mumble</b>: whisper along with the model, copying the rhythm.</li>
      <li><b>Echo</b>: listen, then repeat and record. · <b>Shadow</b>: speak <i>at the same time</i> as the model (use headphones 🎧).</li>
      <li><b>Compare</b> your take with the model and rate yourself. Repeat until you are happy.</li></ol>
      <div class="small muted">🔊 Slow British voice: ${esc(TTS.label())}</div></div>
    <div class="row"><div class="seg" id="mode"><button data-m="echo">Echo</button><button data-m="shadow">Shadow 🎧</button></div>
      <div class="seg" id="who"><button data-w="A">${esc(nA)}’s lines</button><button data-w="all">All lines</button></div></div>
    <div id="lines" style="display:grid;gap:8px"></div>
    <div class="item"><h3>Final performance · Role-play the call</h3><p class="small" style="margin:0">You are ${esc(nA)}. The app plays ${esc(nB)}’s lines; when your line appears in yellow, say it. The whole call is recorded.</p>
      <div id="kara"></div></div>
    <div id="sub"></div>`;
  const seg = (id, attr, val) => $$(`#${id} button`, el).forEach(b => b.classList.toggle("on", b.dataset[attr] === val));
  seg("mode", "m", mode); seg("who", "w", who);
  $$("#mode button", el).forEach(b => b.onclick = () => { mode = S.ui.shMode = b.dataset.m; seg("mode", "m", mode); persist(); });
  $$("#who button", el).forEach(b => b.onclick = () => { who = S.ui.shWho = b.dataset.w; seg("who", "w", who); persist(); paintLines(); });
  const paintLines = () => {
    $("#lines", el).innerHTML = lines().map(l => `<div class="line ${l.who} ${blobs[l.k] || takes[l.k]?.saved ? "has" : ""}" data-k="${l.k}">
      <div class="who">${esc(st.voices[l.who])}</div><div class="txt">${l.m || esc(l.t)}</div>
      <div class="row"><button class="btn sm" data-p="1">▶ Model</button><button class="btn sm" data-p="0.75">🐢 0.75×</button><button class="btn sm" data-tts>🔊 UK voice</button>
        <button class="btn sm rec" data-rec>● Record</button><span class="meter"><i></i></span>
        <button class="btn sm" data-mine ${blobs[l.k] ? "" : "disabled"}>▶ Mine</button><button class="btn sm" data-cmp ${blobs[l.k] ? "" : "disabled"}>⇄ Compare</button>
        <span class="stars" aria-label="Self rating">${[1, 2, 3].map(r => `<button data-r="${r}" class="${(takes[l.k]?.rating || 0) >= r ? "on" : ""}" title="${["Not yet", "Close", "Very close"][r - 1]}">★</button>`).join("")}</span></div></div>`).join("");
    $$(".line", el).forEach(row => {
      const l = st.lines.find(x => x.k === row.dataset.k);
      $$("[data-p]", row).forEach(b => b.onclick = () => model(l, +b.dataset.p));
      $("[data-tts]", row).onclick = () => TTS.say(l.t, 0.8);
      $("[data-mine]", row).onclick = () => blobs[l.k] && Mine.play(blobs[l.k].blob);
      $("[data-cmp]", row).onclick = async () => { await model(l); await new Promise(r => setTimeout(r, 300)); blobs[l.k] && Mine.play(blobs[l.k].blob); };
      $$("[data-r]", row).forEach(b => b.onclick = () => { (takes[l.k] ??= {}).rating = +b.dataset.r; persist(); paintLines(); });
      const rb = $("[data-rec]", row);
      rb.onclick = async () => {
        if (Rec.on && rb.classList.contains("on")) { const r = await Rec.stop(); Clip.stop(); if (r) { blobs[l.k] = r; (takes[l.k] ??= {}).dur = r.dur; persist(); } paintLines(); paintSub(); return; }
        if (Rec.on) return toast("You are already recording. Stop it first.");
        try {
          if (mode === "echo") { rb.disabled = true; await model(l); rb.disabled = false; }
          const tok = ++R.shadow.tok;
          await Rec.start($(".meter i", row)); rb.classList.add("on"); rb.textContent = "■ Stop";
          const auto = () => { if (Rec.on && tok === R.shadow.tok && rb.isConnected && rb.classList.contains("on")) rb.click(); };
          if (mode === "shadow") { await model(l); setTimeout(auto, 700); }
          else setTimeout(auto, dur(l) * 1000 * 2 + 2500);
        } catch (err) { rb.disabled = false; toast(err.message, 4000); }
      };
    });
  };
  paintLines();
  // Karaoke: actuación final
  const kara = $("#kara", el);
  const paintKara = () => {
    kara.innerHTML = `<div class="karaoke" id="kbox"><div class="small" style="opacity:.7">Ready? Use headphones if you can.</div><div class="big">📞 ${esc(nB)} is on the line…</div></div>
      <div class="row" style="margin-top:8px"><button class="btn rec" id="kgo">● Start call</button><span class="meter"><i></i></span>${blobs.PERF ? `<button class="btn sm" id="kplay">▶ My call</button><span class="small muted">${blobs.PERF.dur}s</span>` : ""}</div>`;
    $("#kgo", kara).onclick = async () => {
      if (Rec.on) return;
      const box = $("#kbox", kara);
      try { await Rec.start($(".meter i", kara)); } catch (err) { return toast(err.message, 4000); }
      $("#kgo", kara).disabled = true;
      for (const l of st.lines) {
        if (l.who === "B") { box.innerHTML = `<div class="small" style="opacity:.7">${esc(nB)}</div><div class="big">${esc(l.t)}</div>`; await model(l); await new Promise(r => setTimeout(r, 250)); }
        else {
          const ms = dur(l) * 1300 + 1200;
          box.innerHTML = `<div class="small" style="opacity:.7">YOU · ${esc(nA)}</div><div class="big you">${l.m || esc(l.t)}</div><div class="timer" style="background:rgba(255,255,255,.2)"><i style="width:100%;background:#ffd166"></i></div>`;
          const bar = $(".timer i", box), t0 = Date.now();
          await new Promise(r => { const iv = setInterval(() => { const p = 1 - (Date.now() - t0) / ms; bar.style.width = Math.max(0, p * 100) + "%"; if (p <= 0) { clearInterval(iv); r(); } }, 60); });
        }
      }
      const r = await Rec.stop(); if (r) { blobs.PERF = r; S.ui["perf" + code] = r.dur; persist(); }
      box.innerHTML = `<div class="big">✅ Call finished</div>`; paintKara(); paintSub();
    };
    if (blobs.PERF) $("#kplay", kara).onclick = () => Mine.play(blobs.PERF.blob);
  };
  paintKara();
  // Entrega
  const sub = $("#sub", el);
  const paintSub = () => {
    const tomLines = st.lines.filter(l => l.who === "A"), have = tomLines.filter(l => blobs[l.k]).length;
    if (done) { sub.innerHTML = `<div class="note ok">✓ Recordings submitted. Your teacher will listen and grade them. You can keep practising.</div>` + nextBtn(i); return; }
    const ready = have >= 5 && blobs.PERF;
    sub.innerHTML = `<div class="item"><div class="row" style="justify-content:space-between"><span>${esc(nA)}’s lines recorded: <b>${have}/${tomLines.length}</b> (min. 5) · Final call: <b>${blobs.PERF ? "✓" : "—"}</b></span>
      <button class="btn primary" id="shs" ${ready ? "" : "disabled"}>Submit recordings</button></div><div class="small muted">Your recordings stay only in this tab until you submit them.</div><div id="shm"></div></div>`;
    if (ready) $("#shs", sub).onclick = async () => {
      const m = $("#shm", sub); m.innerHTML = `<p class="small"><span class="spin"></span> Uploading…</p>`;
      try {
        const out = [];
        for (const l of tomLines) if (blobs[l.k]) out.push({ line: l.k, text: l.t, url: await api.upload(code, l.k, blobs[l.k]), duration_s: blobs[l.k].dur, self_rating: takes[l.k]?.rating || null });
        const perf = await api.upload(code, "call", blobs.PERF);
        await api.submit(code, { url: perf, duration_s: blobs.PERF.dur, kind: "shadowing", takes: out });
        persist(); el.dataset.m = ""; mountStep(n, i); refreshHead(n, i); toast("Recordings saved");
      } catch (err) { m.innerHTML = `<div class="note bad">${esc(err.message)}</div>`; }
    };
  };
  paintSub();
};

R.duel = (n, st, el, intro, i) => {
  const code = st.code, s = subOf(code), max = 3 * st.rubric.length, secs = st.secs || 120;
  if (s.attempts.length) { const p = s.attempts.at(-1).payload; el.innerHTML = intro + `<div class="note ok">✓ Submitted with ${esc(p.partner_name || "your partner")} · partner score ${p.total}/${p.max || max}. Your teacher will listen to the recording.</div>` + nextBtn(i); return; }
  const sc = {}; let rec = null, deck = st.deck ? [...st.deck].sort(() => Math.random() - .5) : null, di = 0, tv, left = secs, role = "A";
  const fmt = x => `${Math.floor(x / 60)}:${String(x % 60).padStart(2, "0")}`;
  const roleHTML = r => st.roles ? `<div class="item"><b>${esc(st.roles[r].title)}</b><div class="small">${st.roles[r].card}</div></div>` : "";
  el.innerHTML = intro + `<div class="grid2"><div class="item"><label class="lb" for="pn" style="margin:0">Your partner</label><div id="pw"><input class="field" id="pn" placeholder="Name"></div></div>
      ${st.phrases ? `<div class="item"><b>Useful Language</b><div class="bankrow">${st.phrases.map(p => `<span class="chip">${esc(p)}</span>`).join("")}</div></div>` : ""}</div>
    ${st.roles ? `<div class="item"><b>Choose your role card</b><div class="row"><div class="seg" id="rsel"><button data-r="A" class="on">${esc(st.roles.A.short || "Student A")}</button><button data-r="B">${esc(st.roles.B.short || "Student B")}</button></div><span class="small muted">Don’t look at your partner’s card!</span></div><div id="rcard">${roleHTML("A")}</div></div>` : ""}
    <div class="item"><div class="row" style="justify-content:space-between"><b>1 · Record the conversation</b><span class="small muted">Each of you records on your own phone.</span></div>
      <div class="row"><button class="btn rec" id="drec">● Record</button><span class="meter"><i></i></span><span id="dlen" class="small muted"></span><button class="btn sm" id="dplay" disabled>▶ Listen</button></div></div>
    <div class="item"><div class="row" style="justify-content:space-between"><b>2 · Speak</b>${deck ? `<span class="chip" id="role">${esc(st.deckRoles?.[0] || "Student A reads · B answers")}</span>` : ""}</div>
      ${deck ? `<div class="gcard" id="dcard">Tap “New card”</div>` : ""}<div class="big-timer" id="dt">${fmt(secs)}</div>
      <div class="row" style="justify-content:center">${deck ? `<button class="btn" id="dnew">🃏 New card</button>` : ""}<button class="btn" id="dtime">⏱ Start ${fmt(secs)}</button><button class="btn" id="dswap">⇄ Swap roles</button></div></div>
    <div class="item"><b>3 · ${esc(st.scorer || "Your partner scores you")} (0–3)</b><p class="es" style="margin:0">Give your phone to your partner. They choose your points.</p>
      <div class="rubric">${st.rubric.map(r => `<div class="r"><span>${esc(r.t)}</span><span class="pts" data-k="${r.k}">${[0, 1, 2, 3].map(v => `<button type="button" data-v="${v}">${v}</button>`).join("")}</span></div>`).join("")}</div></div>
    <button class="btn primary" id="dsub" style="justify-self:start">Submit</button><div id="dm"></div>`;
  api.classmates().then(list => { if (list?.length) $("#pw", el).innerHTML = `<select class="field" id="pn"><option value="">— choose —</option>${list.map(c => `<option value="${c.id}">${esc(c.full_name)}</option>`).join("")}</select>`; });
  $$("#rsel button", el).forEach(b => b.onclick = () => { $$("#rsel button", el).forEach(x => x.classList.toggle("on", x === b)); $("#rcard", el).innerHTML = roleHTML(b.dataset.r); });
  if (deck) $("#dnew", el).onclick = () => { $("#dcard", el).textContent = deck[di++ % deck.length]; };
  $("#dswap", el).onclick = () => { role = role === "A" ? "B" : "A"; if (deck) $("#role", el).textContent = (st.deckRoles || ["Student A reads · B answers", "Student B reads · A answers"])[role === "A" ? 0 : 1]; left = secs; $("#dt", el).textContent = fmt(secs); clearInterval(tv); };
  $("#dtime", el).onclick = () => { clearInterval(tv); left = secs; tv = setInterval(() => { left--; $("#dt", el).textContent = fmt(left); if (left <= 0) { clearInterval(tv); toast("Time! Swap roles ⇄"); } }, 1000); };
  $("#drec", el).onclick = async () => {
    const b = $("#drec", el);
    if (Rec.on) { rec = await Rec.stop(); b.classList.remove("on"); b.textContent = "● Record again"; $("#dlen", el).textContent = rec ? rec.dur + "s" : ""; $("#dplay", el).disabled = !rec; return; }
    try { await Rec.start($(".meter i", el)); b.classList.add("on"); b.textContent = "■ Stop"; } catch (err) { toast(err.message, 4000); }
  };
  $("#dplay", el).onclick = () => rec && Mine.play(rec.blob);
  $$(".pts", el).forEach(g => $$("button", g).forEach(b => b.onclick = () => { sc[g.dataset.k] = +b.dataset.v; $$("button", g).forEach(x => x.classList.toggle("on", x === b)); }));
  $("#dsub", el).onclick = async () => {
    const pn = $("#pn", el), m = $("#dm", el);
    if (!pn.value) return toast("Write or choose your partner’s name.");
    if (st.rubric.some(r => sc[r.k] == null)) return toast(`Your partner must give points for all ${st.rubric.length} criteria.`);
    if (!rec) return toast("Record the conversation before you submit.");
    m.innerHTML = `<p class="small"><span class="spin"></span> Uploading…</p>`;
    try {
      const url = await api.upload(code, "pair", rec);
      const isId = pn.tagName === "SELECT", total = Object.values(sc).reduce((a, b) => a + b, 0);
      await api.submit(code, { criteria: sc, total, max, scored_by: "partner", partner_name: isId ? pn.selectedOptions[0].text : pn.value.trim(), audio_url: url, duration_s: rec.dur },
        isId ? { partner_id: pn.value } : {});
      el.dataset.m = ""; mountStep(n, i); refreshHead(n, i); toast("Saved");
    } catch (err) { m.innerHTML = `<div class="note bad">${esc(err.message)}</div>`; }
  };
};

R.write = (n, st, el, intro, i) => {
  const code = st.code, s = subOf(code), done = s.attempts.length > 0, checks = st.checks || [];
  const text = done ? s.attempts.at(-1).payload.text : (s.draftT || "");
  el.innerHTML = intro + (done ? "" : groupField(st)) + `<div class="item"><div>${st.prompt}</div><a href="#writing-lab" class="small">✍️ Need help? Open the Writing Lab</a>${st.banned ? `<div class="small">Forbidden words: ${st.banned.map(b => `<span class="chip">${esc(b)}</span>`).join(" ")}</div>` : ""}${st.mode === "b2" && window.OH_DEEPDIVE ? `<a href="#deep-dive" class="small">🎬 Want more? Video Lab</a>` : ""}</div>
    ${st.timer && !done ? timerHTML(st.timer) : ""}
    <textarea class="field" id="wt" style="min-height:${st.minWords > 50 ? 200 : 130}px" ${done ? "disabled" : ""} placeholder="${esc(st.ph || "Write here…")}">${esc(text)}</textarea>
    <div class="row" style="justify-content:space-between"><span class="wc" id="wc"></span><span id="ban" class="small"></span></div>
    <div id="checks" style="display:grid;gap:4px"></div>
    ${done ? `<div class="note ok">✓ Submitted. Your teacher will grade it${ACT[code].b2 ? " (B2 challenge · up to " + ACT[code].xp + " XP)" : ""}.</div>` + nextBtn(i) : `<button class="btn primary" id="ws" style="justify-self:start">Submit</button>`}<div id="wm"></div>`;
  const ta = $("#wt", el);
  const upd = () => {
    const t = ta.value, w = words(t);
    $("#wc", el).innerHTML = `${w} words <span class="muted">(${st.minWords}–${st.maxWords})</span>`;
    $("#wc", el).style.color = w >= st.minWords && w <= st.maxWords ? "var(--ok)" : "var(--warn)";
    if (st.banned) { const found = st.banned.filter(b => new RegExp(`\\b${b}\\b`, "i").test(t)); $("#ban", el).innerHTML = found.length ? `<span class="banned">✗ Remove: ${found.join(", ")}</span>` : `<span style="color:var(--ok)">✓ No forbidden words</span>`; }
    $("#checks", el).innerHTML = checks.map(c => { const m = new RegExp(c.re, "i").test(t.trim()); const ok = c.neg ? !m && t.trim() : m; return `<div class="chk"><i>${ok ? "✅" : "⬜"}</i><span>${c.t}</span></div>`; }).join("");
    if (!done) { s.draftT = t; persist(); }
  };
  ta.addEventListener("input", upd); upd();
  if (!done) { wireGroup(el, st); wireTimer(el); }
  if (!done) $("#ws", el).onclick = async () => {
    const t = ta.value.trim(), w = words(t);
    if (w < st.minWords) return toast(`Write at least ${st.minWords} words.`);
    if (st.banned && st.banned.some(b => new RegExp(`\\b${b}\\b`, "i").test(t))) return toast("Remove the forbidden words before you submit.");
    try { const g = readGroup(el, st); await api.submit(code, { text: t, word_count: w, ...g.payload }, g.extra); s.draftT = ""; persist(); el.dataset.m = ""; mountStep(n, i); refreshHead(n, i); } catch (err) { $("#wm", el).innerHTML = `<div class="note bad">${esc(err.message)}</div>`; }
  };
};

/* Formulario de mensaje / ticket (payload_type ticket) */
R.form = (n, st, el, intro, i) => {
  const code = st.code, s = subOf(code), done = s.attempts.length > 0;
  const prev = done ? s.attempts.at(-1).payload.fields : (s.draftF ||= {});
  el.innerHTML = intro + (done ? "" : groupField(st)) + (st.roles ? `<div class="grid2">${["A", "B"].map(r => `<details class="item"><summary style="cursor:pointer"><b>${esc(st.roles[r].title)}</b></summary><div class="small">${st.roles[r].card}</div></details>`).join("")}</div>` : "")
    + `<div class="item"><div>${st.prompt}</div></div>
    <div class="item" style="background:#fff"><div class="small muted" style="font-family:var(--mono)">${esc(st.formTitle || "MESSAGE FORM")}</div>
      ${st.fields.map(f => `<label class="lb" for="f-${f.k}">${esc(f.t)}</label>${f.long ? `<textarea class="field" id="f-${f.k}" data-f="${f.k}" ${done ? "disabled" : ""} placeholder="${esc(f.ph || "")}">${esc(prev[f.k] || "")}</textarea>` : `<input class="field" id="f-${f.k}" data-f="${f.k}" value="${esc(prev[f.k] || "")}" ${done ? "disabled" : ""} placeholder="${esc(f.ph || "")}">`}`).join("")}</div>
    ${done ? `<div class="note ok">✓ Submitted. Your teacher will check it.</div>` + nextBtn(i) : `<button class="btn primary" id="fs" style="justify-self:start">Submit</button>`}<div id="fm"></div>`;
  $$("[data-f]", el).forEach(f => f.oninput = () => { prev[f.dataset.f] = f.value; persist(); });
  if (done) return;
  wireGroup(el, st);
  $("#fs", el).onclick = async () => {
    const fields = {}; for (const f of st.fields) fields[f.k] = ($(`#f-${f.k}`, el).value || "").trim();
    const miss = st.fields.filter(f => !f.optional && !fields[f.k]).length;
    if (miss) return toast(`Please complete all the fields (${miss} missing).`);
    try { const g = readGroup(el, st); await api.submit(code, { fields, ...g.payload }, g.extra); s.draftF = {}; persist(); el.dataset.m = ""; mountStep(n, i); refreshHead(n, i); }
    catch (err) { $("#fm", el).innerHTML = `<div class="note bad">${esc(err.message)}</div>`; }
  };
};

/* Nota de voz (payload_type audio_url) */
R.speak = (n, st, el, intro, i) => {
  const code = st.code, s = subOf(code), done = s.attempts.length > 0; let rec = null;
  el.innerHTML = intro + `<div class="item"><div>${st.prompt}</div>${st.mode === "b2" && window.OH_DEEPDIVE ? `<a href="#deep-dive" class="small">🎬 Want more? Video Lab</a>` : ""}</div>
    ${st.checklist ? `<div class="item"><b>Checklist</b>${st.checklist.map(c => `<label class="chk"><input type="checkbox"> <span>${c}</span></label>`).join("")}</div>` : ""}
    <div class="item"><label class="lb" for="sn" style="margin:0">1 · Your notes (keywords only, don’t write the whole text)</label><textarea class="field" id="sn" style="min-height:90px" ${done ? "disabled" : ""}>${esc(done ? s.attempts.at(-1).payload.notes || "" : s.draftN || "")}</textarea></div>
    ${done ? `<div class="note ok">✓ Recording submitted. Your teacher will listen to it.</div>` + nextBtn(i) : `<div class="item"><b>2 · Record (${esc(st.length || "60–90 seconds")})</b><div class="row"><button class="btn rec" id="srec">● Record</button><span class="meter"><i></i></span><span id="slen" class="small muted"></span><button class="btn sm" id="splay" disabled>▶ Listen</button></div></div>
      <button class="btn primary" id="ssub" style="justify-self:start">Submit</button><div id="sm"></div>`}`;
  if (done) return;
  $("#sn", el).oninput = e => { s.draftN = e.target.value; persist(); };
  $("#srec", el).onclick = async () => {
    const b = $("#srec", el);
    if (Rec.on) { rec = await Rec.stop(); b.classList.remove("on"); b.textContent = "● Record again"; $("#slen", el).textContent = rec ? rec.dur + "s" : ""; $("#splay", el).disabled = !rec; return; }
    try { await Rec.start($(".meter i", el)); b.classList.add("on"); b.textContent = "■ Stop"; } catch (err) { toast(err.message, 4000); }
  };
  $("#splay", el).onclick = () => rec && Mine.play(rec.blob);
  $("#ssub", el).onclick = async () => {
    if (!rec) return toast("Record your answer first.");
    if (st.minSec && rec.dur < st.minSec) return toast(`Your recording is too short (minimum ${st.minSec} seconds).`);
    $("#sm", el).innerHTML = `<p class="small"><span class="spin"></span> Uploading…</p>`;
    try { const url = await api.upload(code, "voice", rec); await api.submit(code, { url, duration_s: rec.dur, notes: $("#sn", el).value.trim() }); s.draftN = ""; persist(); el.dataset.m = ""; mountStep(n, i); refreshHead(n, i); toast("Recording saved"); }
    catch (err) { $("#sm", el).innerHTML = `<div class="note bad">${esc(err.message)}</div>`; }
  };
};

/* Video Lab (Deep Dive): vídeo de YouTube trabajado por partes */
function renderDeepDive() {
  const D = window.OH_DEEPDIVE, code = D.code, s = subOf(code), locked = s.attempts.length && !s.retry;
  const prev = locked ? s.attempts.at(-1).payload : { items: s.draft || {}, open: s.draftO || {} };
  const P = D.predict, pred = (prev.open?.predict || s.draftP || "").split(",").filter(x => x !== "").map(Number), predDone = pred.length === P.inVideo.length;
  const dis = locked ? "disabled" : "";
  const itemHTML = (it, j, part) => {
    const v = prev.items?.[it.k] || "";
    if (it.type === "mc" || it.type === "tf") {
      const opts = it.type === "tf" ? { true: "True", false: "False" } : it.options;
      return `<div class="item"><div class="q"><b style="background:none">${j + 1}.</b> ${it.q}</div>${Object.entries(opts).map(([o, t]) => `<label class="opt ${v === o ? "sel" : ""}"><input type="radio" name="${it.k}" value="${o}" ${v === o ? "checked" : ""} ${dis} style="margin-right:8px">${it.type === "tf" ? "" : o + ") "}${t}</label>`).join("")}<div>${markItem(code, it.k)}</div></div>`;
    }
    if (it.type === "match") return `<div class="item" style="display:grid;grid-template-columns:minmax(7em,auto) 1fr;gap:10px;align-items:center"><b>${esc(it.q)}</b><select class="field" name="${it.k}" ${dis} style="width:100%;min-width:0"><option value="">— choose —</option>${Object.entries(part.shared).map(([o, t]) => `<option value="${o}" ${v === o ? "selected" : ""}>${o}) ${esc(t)}</option>`).join("")}</select><div style="grid-column:1/-1">${markItem(code, it.k)}</div></div>`;
    const [a, b] = it.q.split("____");
    return `<div class="item"><div>${j + 1}. ${esc(a)}<input class="field" name="${it.k}" value="${esc(v)}" ${dis} autocomplete="off" style="display:inline-block;width:9em;margin:0 6px">${esc(b)}</div><div>${markItem(code, it.k)}</div></div>`;
  };
  app.innerHTML = topbar() + `<section class="glass hero"><div class="small muted" style="font-family:var(--mono)">VIDEO LAB · BRITISH ENGLISH · ${D.length} · ${D.xp + D.speakXp} XP</div>
    <h1>🎬 ${esc(D.title)}</h1><p style="max-width:62ch">${D.intro}</p></section><section class="glass pad" id="dd" style="display:grid;gap:14px"></section>`;
  const el = $("#dd");
  el.innerHTML = `<div class="item pred"><span class="chip" style="justify-self:start">BEFORE YOU WATCH · Prediction</span><div>${P.q}</div>
      ${P.options.map((o, j) => `<label class="opt ${pred.includes(j) ? "sel" : ""} ${locked ? (P.inVideo.includes(j) ? "hit" : pred.includes(j) ? "miss" : "") : ""}"><input type="checkbox" value="${j}" ${pred.includes(j) ? "checked" : ""} ${predDone ? "disabled" : ""}> ${esc(o)}</label>`).join("")}
      ${predDone ? "" : `<div class="row"><span class="small muted" id="pc">${pred.length}/${P.inVideo.length} chosen</span><button class="btn primary" id="pgo" disabled>Watch the video →</button></div>`}
      ${locked ? `<div class="small"><b>Your prediction: ${pred.filter(j => P.inVideo.includes(j)).length}/${P.inVideo.length} correct.</b> Green = it happens in the video.</div>` : ""}</div>
    <div id="vid" ${predDone ? "" : "hidden"}>
      <div class="vidwrap" style="aspect-ratio:16/9"><iframe src="https://www.youtube-nocookie.com/embed/${D.youtube}?cc_load_policy=1&cc_lang_pref=en&hl=en&rel=0" title="${esc(D.title)}" style="width:100%;height:100%;border:0;border-radius:16px" allow="encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe></div>
      <div class="small muted" style="margin-top:6px">${esc(D.source)} · <a href="https://www.youtube.com/watch?v=${D.youtube}" target="_blank" rel="noopener">Open on YouTube ↗</a></div>
      <form id="ddf" style="display:grid;gap:12px;margin-top:12px">
        ${D.parts.map(part => `<h3 style="margin-bottom:0">${esc(part.title)}</h3><div class="small muted">${esc(part.tip)}</div>
          ${part.shared ? `<div class="item"><b>Meanings</b>${Object.entries(part.shared).map(([o, t]) => `<div><b>${o})</b> ${esc(t)}</div>`).join("")}</div>` : ""}
          ${part.items.map((it, j) => itemHTML(it, j, part)).join("")}
          ${part.extra ? `<div class="item">${part.extra.map(x => `<div>${x}</div>`).join("")}</div>` : ""}
          ${part.tech ? `<div class="item"><b>And the technician? Dave’s questions and instructions:</b>${part.tech.map(t => `<div>🎧 <button type="button" class="btn sm" data-say="${esc(t)}">🔊</button> ${esc(t)}</div>`).join("")}</div>` : ""}`).join("")}
        <h3 style="margin-bottom:0">${esc(D.shadow.title)}</h3><div class="small muted">${esc(D.shadow.tip)} Voice: <span id="vn">${esc(TTS.label())}</span></div>
        <div class="item" id="shd">${D.shadow.lines.map((t, j) => `<div class="row" style="gap:6px;flex-wrap:wrap"><span style="flex:1;min-width:16em">${j + 1}. ${esc(t)}</span><button type="button" class="btn sm" data-say="${esc(t)}">🔊 Listen</button><button type="button" class="btn sm" data-slow="${esc(t)}">🐢 Slow</button><button type="button" class="btn sm rec" data-rl="${j}">● Me</button><button type="button" class="btn sm" data-pl="${j}" disabled>▶ Me</button></div>`).join("")}<span class="meter"><i></i></span></div>
        <h3 style="margin-bottom:0">After you watch · Write</h3>
        ${D.open.map(o => `<div class="item"><div>${o.q}</div><textarea class="field" name="o-${o.k}" ${dis} style="min-height:120px" placeholder="${o.min}+ words">${esc(prev.open?.[o.k] || "")}</textarea><div class="small muted" data-wc="${o.k}"></div></div>`).join("")}
        <a href="#writing-lab" class="small">✍️ Need help? Open the Writing Lab</a>
        ${locked ? "" : `<button class="btn primary" style="justify-self:start">Submit answers</button>`}</form><div id="res"></div>
      <div id="spk" style="margin-top:14px"></div></div>`;
  // predicción
  if (!predDone) {
    const sel = new Set(pred), k = P.inVideo.length;
    $$(".pred input", el).forEach(c => c.onchange = () => {
      c.checked ? sel.add(+c.value) : sel.delete(+c.value);
      if (sel.size > k) { c.checked = false; sel.delete(+c.value); toast(`Choose only ${k}.`); }
      $("#pc", el).textContent = `${sel.size}/${k} chosen`; $("#pgo", el).disabled = sel.size !== k;
      $$(".pred .opt", el).forEach(l => l.classList.toggle("sel", $("input", l).checked));
    });
    $("#pgo", el).onclick = () => { s.draftP = [...sel].sort().join(","); persist(); renderDeepDive(); };
  }
  // voz británica y grabaciones de práctica (no se suben)
  const mine = {};
  el.addEventListener("click", async e => {
    const b = e.target.closest("button"); if (!b) return;
    if (b.dataset.say) return TTS.say(b.dataset.say, 0.9);
    if (b.dataset.slow) return TTS.say(b.dataset.slow, 0.65);
    if (b.dataset.pl) return mine[b.dataset.pl] && Mine.play(mine[b.dataset.pl].blob);
    if (b.dataset.rl !== undefined) {
      const j = b.dataset.rl;
      if (Rec.on) { if (b.classList.contains("on")) { mine[j] = await Rec.stop(); b.classList.remove("on"); b.textContent = "● Me"; $(`[data-pl="${j}"]`, el).disabled = !mine[j]; } return; }
      try { await Rec.start($("#shd .meter i", el)); b.classList.add("on"); b.textContent = "■ Stop"; } catch (err) { toast(err.message, 4000); }
    }
  });
  const form = $("#ddf", el), all = D.parts.flatMap(p => p.items);
  const wc = () => D.open.forEach(o => { const n = words(form.elements["o-" + o.k].value); $(`[data-wc="${o.k}"]`, el).textContent = `${n}/${o.min} words`; });
  wc();
  form.addEventListener("input", () => { const fd = new FormData(form); s.draft = Object.fromEntries(all.map(it => [it.k, fd.get(it.k) || ""])); s.draftO = Object.fromEntries(D.open.map(o => [o.k, fd.get("o-" + o.k) || ""])); persist(); wc(); $$("#ddf .opt", el).forEach(l => l.classList.toggle("sel", $("input", l).checked)); });
  form.onsubmit = async e => {
    e.preventDefault(); const fd = new FormData(form), items = {}, open = { predict: s.draftP || prev.open?.predict || "" };
    for (const it of all) items[it.k] = norm(fd.get(it.k) || "");
    for (const o of D.open) open[o.k] = String(fd.get("o-" + o.k) || "").trim();
    if (all.some(it => !items[it.k])) return toast("Please answer all the questions.");
    const short = D.open.filter(o => words(open[o.k]) < o.min);
    if (short.length) return toast(`Your texts need more words (minimum ${short[0].min}).`);
    try { await api.submit(code, { items, open }); s.retry = false; s.draft = {}; s.draftO = {}; persist(); renderDeepDive(); } catch (err) { toast(err.message, 4000); }
  };
  const res = $("#res", el); res.innerHTML = locked ? resultBox(code) : ""; wireResult(res, code, renderDeepDive);
  // nota de voz (actividad aparte, se guarda en Supabase Storage)
  const sc = D.speakCode, ss = subOf(sc), sdone = ss.attempts.length > 0, SP = D.speak, spk = $("#spk", el); let rec = null;
  spk.innerHTML = `<h3>🎙️ ${esc(SP.title)} · ${D.speakXp} XP</h3><div class="item"><div>${SP.prompt}</div></div>
    <div class="item"><b>Checklist</b>${SP.checklist.map(c => `<label class="chk"><input type="checkbox"> <span>${c}</span></label>`).join("")}</div>
    <div class="item"><label class="lb" for="sn" style="margin:0">1 · Your notes (keywords only)</label><textarea class="field" id="sn" style="min-height:80px" ${sdone ? "disabled" : ""}>${esc(sdone ? ss.attempts.at(-1).payload.notes || "" : ss.draftN || "")}</textarea></div>
    ${sdone ? `<div class="note ok">✓ Voice note submitted. Your teacher will listen to it.</div>` : `<div class="item"><b>2 · Record (45–90 seconds)</b><div class="row"><button class="btn rec" id="srec">● Record</button><span class="meter"><i></i></span><span id="slen" class="small muted"></span><button class="btn sm" id="splay" disabled>▶ Listen</button></div></div>
    <button class="btn primary" id="ssub" style="justify-self:start">Submit voice note</button><div id="sm"></div>`}`;
  if (sdone) return;
  $("#sn", spk).oninput = e => { ss.draftN = e.target.value; persist(); };
  $("#srec", spk).onclick = async () => {
    const b = $("#srec", spk);
    if (Rec.on) { rec = await Rec.stop(); b.classList.remove("on"); b.textContent = "● Record again"; $("#slen", spk).textContent = rec ? rec.dur + "s" : ""; $("#splay", spk).disabled = !rec; return; }
    try { await Rec.start($(".meter i", spk)); b.classList.add("on"); b.textContent = "■ Stop"; } catch (err) { toast(err.message, 4000); }
  };
  $("#splay", spk).onclick = () => rec && Mine.play(rec.blob);
  $("#ssub", spk).onclick = async () => {
    if (!rec) return toast("Record your voice note first.");
    if (rec.dur < SP.minSec) return toast(`Your recording is too short (minimum ${SP.minSec} seconds).`);
    $("#sm", spk).innerHTML = `<p class="small"><span class="spin"></span> Uploading…</p>`;
    try { const url = await api.upload(sc, "voice", rec); await api.submit(sc, { url, duration_s: rec.dur, notes: $("#sn", spk).value.trim() }); ss.draftN = ""; persist(); renderDeepDive(); toast("Voice note saved"); }
    catch (err) { $("#sm", spk).innerHTML = `<div class="note bad">${esc(err.message)}</div>`; }
  };
}

/* Writing Lab: prácticas */
function wlPractice(id, t, box) {
  const pr = t.practice;
  if (pr.type === "choose") {
    box.innerHTML = `<div>${pr.q}</div>` + pr.options.map((o, j) => `<button class="opt" data-o="${j}">${esc(o.t)}</button>`).join("") + `<div class="fb"></div>`;
    $$("[data-o]", box).forEach(b => b.onclick = () => {
      const o = pr.options[+b.dataset.o]; $$("[data-o]", box).forEach(x => x.classList.remove("right", "wrong")); b.classList.add(o.ok ? "right" : "wrong");
      $(".fb", box).innerHTML = `<div class="note ${o.ok ? "ok" : "bad"}">${esc(o.fb)}</div>`;
      if (o.ok) { (S.ui.wl ??= {})[id] = true; persist(); }
    });
  } else {
    let order = pr.items.map((_, j) => j).sort(() => Math.random() - .5);
    if (order.every((v, j) => v === j)) order.reverse();
    const paint = (msg) => {
      box.innerHTML = `<div>${pr.q}</div><div class="ord">${order.map((j, k) => `<div class="o"><b>${k + 1}</b><span>${esc(pr.items[j])}</span><button data-up="${k}" aria-label="Move up">↑</button><button data-dn="${k}" aria-label="Move down">↓</button></div>`).join("")}</div>
        <div class="row"><button class="btn sm primary" data-chk>Check order</button></div><div class="fb">${msg || ""}</div>`;
      $$("[data-up]", box).forEach(b => b.onclick = () => { const k = +b.dataset.up; if (k > 0) [order[k - 1], order[k]] = [order[k], order[k - 1]]; paint(); });
      $$("[data-dn]", box).forEach(b => b.onclick = () => { const k = +b.dataset.dn; if (k < order.length - 1) [order[k + 1], order[k]] = [order[k], order[k + 1]]; paint(); });
      $("[data-chk]", box).onclick = () => { const ok = order.every((v, j) => v === j); if (ok) { (S.ui.wl ??= {})[id] = true; persist(); }
        paint(`<div class="note ${ok ? "ok" : "bad"}">${ok ? "Perfect order! The story is easy to follow." : "Not yet. Look for the situation first, then the problem."}</div>`); };
    };
    paint();
  }
}
function techHTML(id, t, open) {
  return `<details class="item wl-tech" ${open ? "open" : ""} data-tech="${id}"><summary style="cursor:pointer"><b>${t.icon} ${esc(t.title)}</b> ${t.story ? `<span class="chip story">Story</span>` : ""} ${S.ui.wl?.[id] ? "✅" : ""}</summary>
    <p style="margin:6px 0 0">${t.idea}</p><ul class="small" style="margin:0;padding-left:18px">${t.steps.map(x => `<li>${x}</li>`).join("")}</ul>
    <div class="wl-ex"><div class="bad"><span>✗ Weak</span>${esc(t.bad)}</div><div class="good"><span>✓ Strong</span>${esc(t.good)}</div></div>
    <div class="practice" style="display:grid;gap:6px"></div></details>`;
}
function wireTechs(root) {
  $$("[data-tech]", root).forEach(d => { const id = d.dataset.tech, box = $(".practice", d); const go = () => { if (!box.dataset.m) { box.dataset.m = 1; wlPractice(id, window.OH_WRITING_LAB.techniques[id], box); } }; if (d.open) go(); d.addEventListener("toggle", () => d.open && go()); });
}
function renderWritingLab() {
  const L = window.OH_WRITING_LAB, done = Object.keys(S.ui.wl || {}).length, total = Object.keys(L.techniques).length;
  app.innerHTML = topbar() + `<section class="glass hero"><div class="small muted" style="font-family:var(--mono)">WRITING LAB · ${done}/${total} TECHNIQUES PRACTISED</div>
    <h1>✍️ Writing Lab</h1><p style="max-width:62ch">${L.intro}</p>
    <p class="small muted">Each shift has a Writing Lab task. Your texts are saved there.</p></section>`
    + L.groups.map(g => `<section class="glass pad" style="display:grid;gap:10px"><h2>${esc(g.name)}</h2>${g.ids.map(id => techHTML(id, L.techniques[id], false)).join("")}</section>`).join("");
  wireTechs(app);
}
R.wlab = (n, st, el, intro, i) => {
  const code = st.code, s = subOf(code), done = s.attempts.length > 0, L = window.OH_WRITING_LAB;
  const plan = done ? (s.attempts.at(-1).payload.plan || {}) : (s.draftPlan ||= {});
  const text = done ? s.attempts.at(-1).payload.text : (s.draftT || "");
  el.innerHTML = intro + `<div class="item"><div>${st.task}</div><div class="row small">Techniques: ${st.techniques.map(id => `<a href="#" data-tk="${id}" class="chip">${L.techniques[id].icon} ${esc(L.techniques[id].title)}</a>`).join("")} <a href="#writing-lab" class="small">Open the Writing Lab →</a></div></div>
    <div id="tk"></div>
    <div class="item"><h3>1 · Plan your story</h3>${st.plan.map(f => `<label class="lb" for="pl-${f.k}">${esc(f.t)}</label><input class="field" id="pl-${f.k}" data-pl="${f.k}" value="${esc(plan[f.k] || "")}" placeholder="${esc(f.hint)}" ${done ? "disabled" : ""}>`).join("")}
      ${done ? "" : `<div class="row" style="margin-top:8px"><button class="btn sm" id="build">↓ Put my plan in the text box</button></div>`}</div>
    <div class="item"><h3>2 · Write and improve</h3><textarea class="field" id="wt" style="min-height:220px" ${done ? "disabled" : ""} placeholder="Write your blog post here…">${esc(text)}</textarea>
      <div class="row" style="justify-content:space-between"><span class="wc" id="wc"></span></div><div id="checks" style="display:grid;gap:4px"></div></div>
    ${done ? `<div class="note ok">✓ Submitted. Your teacher will read your story and give you feedback.</div>` + nextBtn(i) : `<button class="btn primary" id="ws" style="justify-self:start">Submit</button>`}<div id="wm"></div>`;
  $$("[data-tk]", el).forEach(a => a.onclick = e => { e.preventDefault(); const id = a.dataset.tk; $("#tk", el).innerHTML = techHTML(id, L.techniques[id], true); wireTechs($("#tk", el)); });
  const ta = $("#wt", el);
  const upd = () => {
    const t = ta.value, w = words(t);
    $("#wc", el).innerHTML = `${w} words <span class="muted">(${st.minWords}–${st.maxWords})</span>`; $("#wc", el).style.color = w >= st.minWords && w <= st.maxWords ? "var(--ok)" : "var(--warn)";
    $("#checks", el).innerHTML = st.checks.map(c => `<div class="chk"><i>${new RegExp(c.re, "i").test(t.trim()) ? "✅" : "⬜"}</i><span>${c.t}</span></div>`).join("");
    if (!done) { s.draftT = t; persist(); }
  };
  ta.addEventListener("input", upd); upd();
  $$("[data-pl]", el).forEach(f => f.oninput = () => { plan[f.dataset.pl] = f.value; persist(); });
  if (done) return;
  $("#build", el).onclick = () => { const parts = st.plan.map(f => (plan[f.k] || "").trim()).filter(Boolean); if (!parts.length) return toast("Write your plan first.");
    ta.value = (ta.value.trim() ? ta.value.trim() + "\n\n" : "") + parts.map(p => /[.!?]$/.test(p) ? p : p + ".").join(" "); upd(); ta.focus(); toast("Now improve it: add linkers and details."); };
  $("#ws", el).onclick = async () => {
    const t = ta.value.trim(), w = words(t);
    if (w < st.minWords) return toast(`Write at least ${st.minWords} words.`);
    try { await api.submit(code, { plan: { ...plan }, text: t, word_count: w }); s.draftT = ""; s.draftPlan = {}; persist(); el.dataset.m = ""; mountStep(n, i); refreshHead(n, i); }
    catch (err) { $("#wm", el).innerHTML = `<div class="note bad">${esc(err.message)}</div>`; }
  };
};

R.home = (n, st, el, intro, i) => {
  el.innerHTML = intro + (st.link ? `<a class="btn primary" href="${esc(st.link)}" target="_blank" rel="noopener">Open Kahoot ↗</a>` : `<div class="note">The Kahoot link will appear here when your teacher posts it.</div>`)
    + `<label class="chk" style="cursor:pointer"><input type="checkbox" id="hk" ${S.ui["home" + n] ? "checked" : ""}> I played the Kahoot</label>`
    + `<div class="item"><b>Shift ${n} summary</b><div id="sum" class="small"></div></div>`
    + `<div class="row"><button class="btn" data-act="pdf">📄 PDF report</button>${LIVE ? "" : `<button class="btn" data-act="savefile">💾 Save work file</button>`}</div>`;
  $("#hk", el).onchange = e => { S.ui["home" + n] = e.target.checked; persist(); refreshHead(n, i); };
  const ss = window.OH_SESSIONS[n];
  $("#sum", el).innerHTML = ss.steps.map(x => `${stepDone(n, x) ? "✅" : "⬜"} ${esc(x.title)}`).join("<br>") + `<br><br>${badgeEarned(n) ? `🏅 Badge unlocked: <b>${esc(ss.badge)}</b>` : `🏅 Badge <b>${esc(ss.badge)}</b>: clock in and score 5+ in every class exercise.`}`;
};

/* ═══════════════ Mi trabajo: archivo .ohw, informe PDF, modo casa ═══════════════ */
const run = fn => fn().catch(e => toast(e.message || "Something went wrong.", 5000));
const slug = t => norm(t).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 30) || "student";
const stamp = () => { const d = new Date(), p = n => String(n).padStart(2, "0"); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}_${p(d.getHours())}${p(d.getMinutes())}`; };
function download(blob, name) { const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }
async function saveFile() { await flush(); download(new Blob([await Vault.seal(snapshot())], { type: "application/octet-stream" }), `OperationHelpdesk_${slug(S.me.name)}_${stamp()}.ohw`); toast("Work file saved. Keep it safe (and upload it if your teacher asks)."); }
function pickFile() { let i = $("#wf"); if (!i) { i = document.createElement("input"); i.type = "file"; i.id = "wf"; i.accept = ".ohw"; i.hidden = true; document.body.append(i); i.onchange = () => { const f = i.files[0]; i.value = ""; run(() => importFile(f)); }; } i.click(); }
async function importFile(f) {
  if (!f) return; if (f.size > 8e6) throw new Error("This file is too big to be a work file.");
  const d = await Vault.open(new Uint8Array(await f.arrayBuffer()));
  if (d?.app !== "oh") throw new Error("This is not an Operation Helpdesk work file.");
  const me = cleanMe(d.me), inc = sanitize(d);
  if (S.me && S.me.key !== me.key && !confirm(`This file belongs to ${me.name} (${me.grupo}). Open it and switch to that student on this device?`)) return;
  if (!S.me || S.me.key !== me.key) { await flush(); S.me = me; store.set("me", me); await hydrate(); }
  const newer = inc.saved > (lastSaved ? lastSaved.toISOString() : "");
  for (const c in inc.sub) { const a = S.sub[c], b = inc.sub[c]; if (!a || b.attempts.length > a.attempts.length || (b.attempts.length === a.attempts.length && newer)) S.sub[c] = b; } // gana lo más avanzado
  for (const n in inc.att) { const a = att(+n), b = inc.att[n]; a.in ||= b.in; a.out ||= b.out; a.excused ||= b.excused; a.inAt ||= b.inAt; a.pauses = { ...b.pauses, ...a.pauses }; }
  S.ui = newer ? { ...S.ui, ...inc.ui } : { ...inc.ui, ...S.ui };
  await regradeAll(); if (S.srv) await syncSrv(); await flush(); $("#wk")?.close(); toast("Work restored ✓"); route();
}
function openWork() {
  let d = $("#wk"); if (!d) { d = document.createElement("dialog"); d.id = "wk"; document.body.append(d); d.addEventListener("click", e => { if (e.target === d) d.close(); }); }
  d.innerHTML = `<h3 style="margin:0 0 6px">💾 My work</h3>
    <p class="small" style="margin:0 0 4px"><b>Autosave is on.</b> <span id="svd">${lastSaved ? "Last autosave: " + hhmm(lastSaved) : ""}</span></p>
    <p class="small muted" style="margin:0 0 12px">${LIVE || S.srv ? "Your submitted answers are saved online: your teacher can see your progress. Drafts autosave in this browser." : "Your work is saved (encrypted) in this browser. To keep working on another device or at home, save a work file and open it there."}</p>
    <div style="display:grid;gap:8px">
      <button class="btn primary" data-act="pdf" style="justify-content:center">📄 Download PDF report</button>
      ${LIVE ? "" : `<button class="btn" data-act="savefile" style="justify-content:center">💾 Save work file (.ohw)</button><button class="btn" data-act="openfile" style="justify-content:center">📂 Open a work file</button>`}
      <button class="btn" data-act="problem" style="justify-content:center">🆘 Report a problem</button>
      <button class="btn sm" data-act="closework" style="justify-content:center">Close</button></div>
    <p class="small muted" style="margin:12px 0 0">The PDF shows your answers so far and updates every time you download it. ${LIVE ? "" : "Audio recordings stay on the device where you made them."}</p>`;
  d.showModal();
}

/* Informe PDF: se escribe a mano (sin librerías) con Helvetica; las letras con tilde y la ñ se ven bien, los emojis se omiten */
const CP = { "’": 146, "‘": 145, "“": 147, "”": 148, "–": 150, "—": 151, "…": 133, "•": 149, "€": 128 }, SUB = { "→": "->", "←": "<-", "✓": "ok", "×": "x" };
function win(t) { let o = ""; for (const ch of String(t)) { const c = ch.codePointAt(0);
  if (CP[ch]) o += String.fromCharCode(CP[ch]); else if (SUB[ch]) o += SUB[ch]; else if (c < 32) o += " "; else if (c < 256) o += ch;
  else if (c >= 0x1F000 || (c >= 0x2190 && c < 0x2C00) || c === 0xFE0F || c === 0x200D) o += ""; else o += "?"; } return o; }
function pdfFrom(items, foot) {
  const W = 595, H = 842, M = 48, CW = W - 2 * M, pages = [[]]; let y = M;
  const cv = document.createElement("canvas").getContext("2d");
  const wid = (t, sz, b) => { cv.font = `${b ? "bold " : ""}${sz}px Helvetica, Arial, "Liberation Sans", sans-serif`; return cv.measureText(t).width; };
  const wrap = (t, sz, b, w) => { const out = []; for (const para of t.split("\n")) { let line = "";
    for (const word of para.split(" ")) { const x = line ? line + " " + word : word; if (wid(x, sz, b) <= w) { line = x; continue; } if (line) out.push(line); line = word;
      while (wid(line, sz, b) > w) { let k = line.length; while (k > 1 && wid(line.slice(0, k), sz, b) > w) k--; out.push(line.slice(0, k)); line = line.slice(k); } }
    out.push(line); } return out; };
  const esc2 = t => t.replace(/[\\()]/g, m => "\\" + m);
  const text = (raw, x, sz, b, col, gap = 0) => { for (const l of wrap(win(raw), sz, b, CW - (x - M))) {
    if (y + sz * 1.4 > H - M - 14) { pages.push([]); y = M; } y += sz * 1.35; pages.at(-1).push(`BT /F${b ? 2 : 1} ${sz} Tf ${col} rg ${x} ${(H - y).toFixed(1)} Td (${esc2(l)}) Tj ET`); } y += gap; };
  for (const [kind, a, b2] of items) {
    if (kind === "h1") text(a, M, 18, 1, "0.05 0.11 0.25", 4);
    else if (kind === "h2") { y += 8; text(a, M, 12.5, 1, "0.05 0.11 0.25", 2); pages.at(-1).push(`0.8 0.84 0.9 RG 0.6 w ${M} ${(H - y).toFixed(1)} m ${W - M} ${(H - y).toFixed(1)} l S`); y += 4; }
    else if (kind === "p") text(a, M, 9.5, 0, "0.33 0.36 0.42", 1);
    else if (kind === "t") text(a, M, 10.5, 1, "0.1 0.1 0.15", 1);
    else if (kind === "q") { text(a, M + 6, 9, 1, "0.38 0.42 0.5", 0); text(b2, M + 14, 10, 0, "0.05 0.05 0.1", 4); } }
  pages.forEach((ops, i) => ops.push(`BT /F1 8 Tf 0.5 0.5 0.55 rg ${M} 26 Td (${esc2(win(foot))}  -  page ${i + 1}/${pages.length}) Tj ET`));
  let out = "%PDF-1.4\n"; const off = [], add = s => { off.push(out.length); out += `${off.length} 0 obj\n${s}\nendobj\n`; };
  add("<< /Type /Catalog /Pages 2 0 R >>");
  add(`<< /Type /Pages /Kids [${pages.map((_, i) => `${7 + 2 * i} 0 R`).join(" ")}] /Count ${pages.length} >>`);
  add("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>");
  add("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>");
  add(`<< /Title (Operation Helpdesk work report) /Producer (Operation Helpdesk) >>`);
  pages.forEach((ops, i) => { const c = ops.join("\n"); add(`<< /Length ${c.length} >>\nstream\n${c}\nendstream`);
    add(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${6 + 2 * i} 0 R >>`); });
  // objetos 1-5 fijos; después, por cada página: contenido (6+2i) y página (7+2i)
  const x = out.length; out += `xref\n0 ${off.length + 1}\n0000000000 65535 f \n` + off.map(o => String(o).padStart(10, "0") + " 00000 n \n").join("") + `trailer\n<< /Size ${off.length + 1} /Root 1 0 R /Info 5 0 R >>\nstartxref\n${x}\n%%EOF`;
  return new Blob([Uint8Array.from(out, c => c.charCodeAt(0))], { type: "application/pdf" });
}
const plain = t => String(t ?? "").replace(/<[^>]+>/g, "").replace(/&nbsp;/g, " ").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
let QM = null; // pregunta de cada respuesta, sacada del propio contenido
function qmap() { if (QM) return QM; QM = { _t: {} };
  const walk = (o, code) => { if (!o || typeof o !== "object") return; if (Array.isArray(o)) return o.forEach(x => walk(x, code)); if (typeof o.k === "string" && code) QM[code + "|" + o.k] ??= o; for (const v of Object.values(o)) walk(v, code); };
  for (const n in window.OH_SESSIONS) for (const st of window.OH_SESSIONS[n].steps) { if (st.code) QM._t[st.code] = st.title; walk(st, st.code || st.id); }
  const d = window.OH_DEEPDIVE; if (d) { QM._t[d.code] = "Video Lab: " + d.title; if (d.speakCode) QM._t[d.speakCode] = "Video Lab: speaking"; walk(d.parts, d.code); walk(d.open, d.code); }
  return QM; }
function payLines(code, p) { const M = qmap(), L = [], o = k => M[code + "|" + k], lab = k => { const x = o(k); return x ? plain(x.q || x.head || x.prompt || x.label || k) : k; };
  for (const [k, v] of Object.entries(p.items || {})) { if (v === "" || v == null) continue; const op = o(k)?.options; L.push([lab(k), op && !Array.isArray(op) && op[v] ? `${v}) ${plain(op[v])}` : String(v)]); }
  for (const [k, v] of Object.entries(p.open || {})) if (v) L.push([lab(k), String(v)]);
  if (p.text) L.push(["Your text" + (p.word_count ? ` (${p.word_count} words)` : ""), String(p.text)]);
  for (const [k, v] of Object.entries(p.fields || {})) if (v) L.push([lab(k), String(v)]);
  for (const [k, v] of Object.entries(p.plan || {})) if (v) L.push(["Plan · " + k, String(v)]);
  (Array.isArray(p.production) ? p.production : []).forEach((v, i) => { if (v) L.push(["Your sentence " + (i + 1), String(v)]); });
  if (p.url) L.push(["Recording", "Audio recording saved" + (p.duration_s ? ` (${p.duration_s} s)` : "") + ". Audio is not included in this report."]);
  return L; }
function reportItems() {
  const M = qmap(), it = [], marked = LIVE || Object.keys(window.OH_KEYS || {}).length > 0;
  it.push(["h1", "Operation Helpdesk · Work report"], ["p", `${S.me.name} · ${S.me.grupo.replace("2SMR-", "2º SMR ")}`], ["p", "Created: " + new Date().toLocaleString()]);
  it.push(["p", marked ? `Total XP: ${xpTotal()}` : "Marks and XP: your teacher marks your work. This report shows your answers so far."]);
  for (const n of Object.keys(window.OH_SESSIONS).sort()) { const ss = window.OH_SESSIONS[n], a = S.att[n], rows = [];
    for (const st of ss.steps) { if (!st.code) continue; rows.push(st.code); } const dd = window.OH_DEEPDIVE; if (dd && dd.session == n) rows.push(dd.code, dd.speakCode);
    const parts = [];
    for (const c of rows) { const s = S.sub[c]; if (!s) continue; const last = s.attempts.at(-1);
      const pay = last ? last.payload : { items: s.draft, open: s.draftO, text: s.draftT, fields: s.draftF, plan: s.draftPlan }, L = payLines(c, pay); if (!last && !L.length) continue;
      const stat = last ? `Attempt ${s.attempts.length} of 2${marked && last.score != null ? ` · score ${last.score}/10 · ${last.xp} XP` : " · submitted"}` : "In progress (not submitted yet)";
      parts.push(["t", `${M._t[c] || c}`], ["p", `${c} · ${stat}`]); for (const [q, v] of L) parts.push(["q", q, v]); }
    const pa = a && Object.entries(a.pauses || {}); if (a && (a.in || a.excused || pa.length)) { parts.push(["t", "Class check-in and video pauses"], ["p", `Clocked in: ${a.in ? "yes" : "no"} · Closing code: ${a.out ? "yes" : "no"}${a.excused ? " · Excused absence" : ""}`]); for (const [p, v] of pa) parts.push(["q", "Pause " + p, v]); }
    if (parts.length) it.push(["h2", `Shift ${n} · ${ss.badge || ss.title}`], ...parts); }
  if (it.length <= 4) it.push(["p", "No answers yet. Complete an activity and download the report again."]);
  return it;
}
function problemBar() {
  if ($("#pbar")) return; const b = document.createElement("div"); b.id = "pbar"; b.className = "toast"; b.style.cssText = "bottom:70px;display:flex;gap:10px;align-items:center;border-radius:16px";
  b.innerHTML = `<span>⚠️ Something went wrong.</span><button class="btn sm" data-act="problem">🆘 Problem report</button><button class="btn sm" aria-label="Close" data-x>✕</button>`;
  document.body.append(b); $("[data-x]", b).onclick = () => b.remove(); setTimeout(() => b.remove(), 20000);
}
function openProblem() {
  $("#wk")?.close(); let d = $("#pr"); if (!d) { d = document.createElement("dialog"); d.id = "pr"; document.body.append(d); d.addEventListener("click", e => { if (e.target === d) d.close(); }); }
  d.innerHTML = `<h3 style="margin:0 0 6px">🆘 Report a problem</h3>
    <p class="small muted" style="margin:0 0 8px">This PDF tells your teacher what happened on your device and includes your work so far. Send it in Classroom. It has no passwords or codes.</p>
    <label class="lb" for="prd">What happened? (Spanish is OK)</label><textarea class="field" id="prd" style="min-height:90px" maxlength="1500" placeholder="e.g. I pressed Submit in the Listening and nothing happened."></textarea>
    <div style="display:grid;gap:8px;margin-top:10px"><button class="btn primary" id="prgo" style="justify-content:center">📄 Download problem report (PDF)</button>
    <button class="btn sm" id="prx" style="justify-content:center">Close</button></div>`;
  $("#prx", d).onclick = () => d.close();
  $("#prgo", d).onclick = () => run(async () => { await downloadProblem($("#prd", d).value.trim()); d.close(); });
  d.showModal();
}
async function deviceLines() {
  const st = await navigator.storage?.estimate?.().catch(() => null), mb = x => (x / 1048576).toFixed(1) + " MB";
  const v = "speechSynthesis" in window ? speechSynthesis.getVoices() : [];
  return [["App", `${APP_V} · ${LIVE ? "online (Supabase)" : "home/test mode"} · marks file: ${Object.keys(window.OH_KEYS || {}).length ? "yes" : "no"}`],
    ["Address", location.href.split("#")[0].split("?")[0] + " · page: " + (location.hash || "#map")],
    ["Browser", navigator.userAgent], ["Language · time zone", `${navigator.language} · ${Intl.DateTimeFormat().resolvedOptions().timeZone}`],
    ["Screen · window", `${screen.width}x${screen.height} · ${innerWidth}x${innerHeight} · zoom ${devicePixelRatio}`],
    ["Internet", navigator.onLine ? "online" : "offline"], ["Storage", st ? `${mb(st.usage || 0)} used of ${mb(st.quota || 0)}` : "unknown"],
    ["Sessions loaded", Object.keys(window.OH_SESSIONS || {}).join(", ") || "none"],
    ["Last autosave", lastSaved ? lastSaved.toLocaleString() : "never"],
    ["Features", `mic ${!!navigator.mediaDevices?.getUserMedia} · recorder ${!!window.MediaRecorder} · voices ${v.length} (en-GB ${v.filter(x => /en[-_]GB/i.test(x.lang)).length}) · compression ${!!window.CompressionStream}`]];
}
async function downloadProblem(desc) {
  if (S.me) await flush();
  const it = [["h1", "Operation Helpdesk · Problem report"], ["p", S.me ? `${S.me.name} · ${S.me.grupo.replace("2SMR-", "2º SMR ")}` : "Not signed in"], ["p", "Created: " + new Date().toLocaleString()],
    ["h2", "What happened"], ["q", "Student’s description", desc || "(no description)"], ["h2", "Device"]];
  for (const [k, v] of await deviceLines()) it.push(["q", k, v]);
  const errs = Tel.log.filter(e => e[1] === "error" || e[1] === "fail" || e[1] === "load");
  it.push(["h2", `Errors (${errs.length})`]); if (!errs.length) it.push(["p", "No errors recorded."]);
  for (const [t, k, m] of errs.slice(-40)) it.push(["q", `${new Date(t).toLocaleString()} · ${k}`, m]);
  it.push(["h2", "Last events"]); for (const [t, k, m] of Tel.log.slice(-60)) it.push(["p", `${new Date(t).toLocaleTimeString()} · ${k} · ${m}`]);
  if (S.me) it.push(["h2", "Work so far"], ...reportItems().slice(4)); // sin cabecera: nombre, fecha y XP ya están arriba
  download(pdfFrom(it, `${S.me?.name || "Student"} - problem report`), `OperationHelpdesk_PROBLEM_${slug(S.me?.name || "student")}_${stamp()}.pdf`);
  Tel.add("report", "problem report downloaded"); toast("Problem report downloaded. Send it to your teacher.");
}
async function downloadPdf() { await flush(); download(pdfFrom(reportItems(), `${S.me.name} - Operation Helpdesk`), `OperationHelpdesk_${slug(S.me.name)}_${stamp()}.pdf`); toast("PDF report downloaded"); }

/* ═══════════════ Navegación ═══════════════ */
function route() {
  Tel.add("nav", location.hash || "#map");
  $("#demo").innerHTML = LIVE ? "" : S.srv ? `<div class="demo">Your submitted answers are saved online and your teacher can see your progress. Drafts autosave on this device.</div>` : `<div class="demo">Your work autosaves (encrypted) on this device. Use 💾 to save a work file or a PDF report for your teacher.</div>`;
  if (!S.me) return renderLogin();
  const m = location.hash.match(/^#shift-(\d)$/);
  if (location.hash === "#writing-lab") renderWritingLab();
  else if (location.hash === "#deep-dive" && window.OH_DEEPDIVE) renderDeepDive();
  else if (m && window.OH_SESSIONS[+m[1]]) renderSession(+m[1]); else renderMap();
  window.scrollTo(0, 0);
}
document.addEventListener("click", async e => {
  if (e.target.closest("[data-wl]")) { location.hash = "writing-lab"; return; }
  if (e.target.closest("[data-dd]")) { location.hash = "deep-dive"; return; }
  const t = e.target.closest("[data-go],[data-act],[data-toggle],[data-jump],[data-next]"); if (!t) return;
  const n = +(location.hash.match(/^#shift-(\d)/)?.[1] || 0);
  if (t.dataset.go) location.hash = "shift-" + t.dataset.go;
  else if (t.dataset.act === "home") location.hash = "";
  else if (t.dataset.act === "work") openWork();
  else if (t.dataset.act === "pdf") run(downloadPdf);
  else if (t.dataset.act === "problem") openProblem();
  else if (t.dataset.act === "savefile") run(saveFile);
  else if (t.dataset.act === "openfile") pickFile();
  else if (t.dataset.act === "closework") $("#wk")?.close();
  else if (t.dataset.act === "logout") { await api.signOut(); try { localStorage.removeItem("fa_session"); localStorage.removeItem("fa_perfil"); } catch {} location.href = "../../"; }
  else if (t.dataset.toggle != null || t.dataset.jump != null || t.dataset.next != null) {
    e.preventDefault();
    const i = t.dataset.next != null ? +t.dataset.next + 1 : +(t.dataset.toggle ?? t.dataset.jump);
    const sec = $("#st" + i); if (!sec) return;
    const opening = t.dataset.toggle != null ? !sec.classList.contains("open") : true;
    $$(".step.open").forEach(x => x.classList.remove("open")); $$(".rail a").forEach(a => a.classList.remove("cur"));
    if (opening) { sec.classList.add("open"); $$(".rail a")[i].classList.add("cur"); mountStep(n, i); S.ui["open" + n] = i; persist(); sec.scrollIntoView({ behavior: "smooth", block: "start" }); }
  }
});
window.addEventListener("hashchange", route);
/* Cada sesión se carga solo si su archivo está subido al hosting (content/sN.js).
   Lo que no se ha subido no existe para el alumno: el mapa lo muestra como «Coming soon». */
window.OH_SESSIONS = window.OH_SESSIONS || {};
function loadOpt(src) { return new Promise(r => { const sc = document.createElement("script"); sc.src = src + "?v=" + Math.floor(Date.now() / 36e5); sc.onload = sc.onerror = () => r(); document.head.appendChild(sc); }); }
const AUDIOS = { 1: ["2SMR-U5-S1-L1"], 7: ["2SMR-U7-S7-L2"] }; // listenings grabados, por sesión
async function loadSessions() {
  const b64 = x => Uint8Array.from(atob(x), c => c.charCodeAt(0));
  const dec = async (n, tipo, file) => {
    const k = await prpc("medios_clave", { p_sesion: n, p_tipo: tipo }); if (!k.ok || typeof k.data !== "string") return null; // sin clave: no es de la clase o está bloqueada
    const key = await crypto.subtle.importKey("raw", b64(k.data), "AES-GCM", false, ["decrypt"]);
    const buf = new Uint8Array(await fetch(file).then(r => r.ok ? r.arrayBuffer() : Promise.reject(new Error(file + " " + r.status))));
    return crypto.subtle.decrypt({ name: "AES-GCM", iv: buf.slice(0, 12) }, key, buf.slice(12));
  };
  window.OH_FLIPPED = {}; window.OH_SESSIONS = {};
  await Promise.all([1, 2, 3, 4, 5, 6, 7, 8].map(async n => {
    try {
      const c = await dec(n, "contenido", `content/s${n}.bin`); if (!c) return;
      let txt = new TextDecoder().decode(c);
      const v = await dec(n, "medios", `media/s${n}-briefing.bin`);
      if (v) txt = txt.split(`media/s${n}-briefing.mp4`).join(URL.createObjectURL(new Blob([v], { type: "video/mp4" })));
      const B = JSON.parse(txt);
      for (const code of AUDIOS[n] || []) {
        const a = await dec(n, "medios", `media/${code}.bin`); if (!a) continue;
        const u = URL.createObjectURL(new Blob([a], { type: "audio/mpeg" }));
        for (const st of B.s?.steps || []) if (st.code === code && st.audio) st.audio.src = u;
      }
      if (B.s) window.OH_SESSIONS[n] = B.s;
      if (B.f) window.OH_FLIPPED[n] = B.f;
      if (B.d) window.OH_DEEPDIVE = B.d;
    } catch (e) { Tel.add("error", `session ${n}: ${e.message}`); }
  }));
}
function renderGate(kind) {
  app.innerHTML = `<section class="glass hero"><div class="small muted" style="font-family:var(--mono)">NOVABYTE SOLUTIONS · HELPDESK</div><h1>Operation Helpdesk</h1>
    <p class="muted" style="max-width:56ch">${kind === "signin" ? "Sign in on the school portal first, then open this worksheet from there." : "This worksheet is for 2º SMR students. Your account is not in one of those classes. Ask your teacher."}</p>
    <a class="btn primary" href="../../">Go to the portal</a></section>`;
}
function mergeFlipped() {
  for (const n in window.OH_FLIPPED || {}) {
    const f = window.OH_FLIPPED[n], ss = window.OH_SESSIONS[n];
    if (ss) { if (!ss.steps.some(x => x.id === "flipped")) ss.steps.unshift(f.step); }
    else window.OH_SESSIONS[n] = { n: +n, title: f.title, unit: f.unit, badge: f.badge, flippedOnly: true, goals: ["Get ready at home for the next class."], steps: [f.step] };
  }
}
loadSessions()
  .then(() => { mergeFlipped(); buildACT(); return api.init(); }).then(route).catch(err => {
  if (err.gate) return renderGate(err.gate); Tel.add("error", "startup: " + err.message); app.innerHTML = `<div class="glass pad"><div class="note bad">${esc(err.message)}</div><button class="btn" data-act="problem">🆘 Report a problem</button></div>`; });
