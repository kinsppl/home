/* Accounts, on every page: the sign up sheet, the profile button with its menu, and what this browser remembers.
   Accounts, messages, bookings and Kinsperson applications are real: the server (src/chat.js and src/accounts.js in kinsppl/data) keeps them, and Jaywhy answers in Telegram.
   Sign in is with Google only. The server finishes it, so no Google token is kept here: only the key of this browser.
   PREVIEW: the tools of a Kinsperson have no server yet. Set PREVIEW to false when they do. */
window.KP = (() => {
  const PREVIEW = true;
  const KEY = "kp_preview_v1";
  const EMPTY = { me: null, bookings: [], chat: [], host: null, offers: [], asks: [], blocked: [], chatKey: "", seen: 0, left: 3, stopped: false, busy: [], looked: {}, pay: "", account: false, dirty: false, was: null };
  const load = () => { try { return { ...structuredClone(EMPTY), ...JSON.parse(localStorage.getItem(KEY)) }; } catch { return structuredClone(EMPTY); } };
  const state = load();
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); return true; } catch { return false; /* kept for this visit only */ } };
  const reset = () => { try { for (const key of [KEY, "kp_saved", "kp_wishlists_v2"]) localStorage.removeItem(key); } catch { /* nothing kept */ } Object.assign(state, structuredClone(EMPTY)); };

  /* --------------------------- messages with Jaywhy --------------------------- */
  // The key opens the chat and the account on this browser, so it never leaves it. Signing out makes it worthless.
  const CHAT = ["https://jaywhynot-server.kinsppl.workers.dev/chat", "https://data.kinsppl.workers.dev/chat"];   // the second is the old name: remove it some days after the rename (Dec 31, 2026)
  const hex = (n) => [...crypto.getRandomValues(new Uint8Array(n))].map((b) => b.toString(16).padStart(2, "0")).join("");
  if (!state.chatKey && state.chat.length) state.chat = [];   // from the preview: these were never sent
  state.bookings = state.bookings.filter((b) => b.hv !== undefined);   // the same
  if (state.me && !state.account) { state.was = state.me; state.me = null; save(); }   // from before there were accounts: what they wrote and booked moves in when they sign in
  /* Is this a person? Cloudflare's quiet check, loaded only when something is sent. It shows a box only if it wants a tap.
     Returns a pass that works once, or "" when the check can't run. The server decides what to do with that (src/person.js in kinsppl/data). */
  const pass = () => new Promise((done) => {
    const box = document.createElement("div"); box.style.cssText = "position:fixed;left:50%;bottom:calc(96px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:9999"; document.body.append(box);
    let id, timer; const end = (v = "") => { clearTimeout(timer); try { if (id !== undefined) window.turnstile.remove(id); } catch { /* already gone */ } box.remove(); done(v); };
    const wait = (ms) => { clearTimeout(timer); timer = setTimeout(end, ms); }; wait(12000);
    const show = () => { try { id = window.turnstile.render(box, { sitekey: "0x4AAAAAAGsP_Bq3CLZTl_D0", appearance: "interaction-only", theme: "light", callback: end, "error-callback": () => { end(); return true; }, "before-interactive-callback": () => wait(120000) }); } catch { end(); } };
    if (window.turnstile) return show();
    const s = document.createElement("script"); s.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"; s.onload = show; s.onerror = () => { s.remove(); end(); }; document.head.append(s);
  });
  const PEOPLE = { "jaywhy-kim": "Jaywhy" };   // everyone who can be blocked, by page name
  const talk = {
    open: false,   // the chat is on screen
    near: false,   // a booking is on screen
    unread: () => state.chat.filter((m) => m.by === "host" && m.n > state.seen).length,
    async call(what, more = {}) {
      for (let i = 0; i < 2; i++) {
        const stop = new AbortController(), timer = setTimeout(() => stop.abort(), 12000);
        try { const r = await fetch(CHAT[0], { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ do: what, key: state.chatKey, ...more }), signal: stop.signal, keepalive: what === "profile" }); return { ok: r.ok, ...(await r.json().catch(() => ({}))) }; } catch { CHAT.reverse(); } finally { clearTimeout(timer); }   // no answer: try the other name
      }
      return { ok: false, error: "offline" };
    },
    /** Every answer of the server holds all bookings of this chat, as they are now. */
    books(r) {
      if (r.busy) state.busy = r.busy; if (r.pay !== undefined) state.pay = r.pay;
      if (!r.bookings || JSON.stringify(r.bookings) === JSON.stringify(state.bookings)) return save();
      state.bookings = r.bookings; save(); document.dispatchEvent(new Event("kp-books"));
    },
    take(r) {
      if (state.account && r.account === false) { wipe(); return void (location.href = "./"); }   // deleted on another phone
      talk.books(r);
      const have = new Set(state.chat.map((m) => m.n)), fresh = r.messages.filter((m) => !have.has(m.n)), changed = fresh.length || r.left !== state.left || r.stopped !== state.stopped;
      if (!changed) return;
      state.chat = [...state.chat, ...fresh].sort((a, b) => a.n - b.n); state.left = r.left; state.stopped = r.stopped; save();
      document.dispatchEvent(new Event("kp-chat"));
    },
    async load() { const key = state.chatKey; if (!key || !state.me) return; if (state.dirty) talk.profile(); const r = await talk.call("read", { after: state.chat.at(-1)?.n ?? 0 }); if (r.ok && key === state.chatKey) talk.take(r); },
    /** Saves the profile in the account. What doesn't arrive is sent again on the next page. */
    async profile() { state.dirty = true; save(); const me = JSON.stringify(state.me), r = await talk.call("profile", { more: { me: state.me } }); if ((r.ok && me === JSON.stringify(state.me)) || ["bad", "contact", "signin"].includes(r.error)) { state.dirty = false; save(); } },
    /** The times that are gone. Works without an account too. */
    async free() { const r = await talk.call("busy", { key: state.chatKey || hex(32) }); if (r.ok && JSON.stringify([r.busy, r.pay]) !== JSON.stringify([state.busy, state.pay])) { state.busy = r.busy; state.pay = r.pay ?? ""; save(); return true; } return false; },
    key() { if (!state.chatKey) { state.chatKey = hex(32); save(); } },
    name: () => `${state.me.first} ${(state.me.last || "").slice(0, 1)}${state.me.last ? "." : ""}`.trim(),
    /** Asks for a booking. Returns { id }, with { url } when the card comes first, or { error }. */
    async book(booking) {
      talk.key(); const same = JSON.stringify(booking);
      if (talk.asked?.same !== same) talk.asked = { same, cid: hex(16) };   // trying again never asks twice
      const r = await talk.call("book", { booking: { ...booking, about: state.me.about || "", langs: state.me.langs || [] }, cid: talk.asked.cid, name: talk.name(), more: { pass: await pass() } });
      if (r.bookings) talk.take(r); if (!r.ok) return { error: r.error || "offline" };
      if (!r.url) delete talk.asked; return { id: r.id, url: r.url };
    },
    /** Sends an application to become a Kinsperson. Returns "" when it arrived, or why not. Photos stay in this browser. */
    async apply(x) { talk.key(); const r = await talk.call("host", { name: talk.name(), host: { phone: x.phone, about: x.about, traits: x.traits, strengths: x.strengths, does: x.does, hour: x.hour, langs: x.langs }, more: { pass: await pass() } }); return r.ok ? "" : r.error || "offline"; },
    /** Does something with a booking. Returns "" or why not. */
    async act(id, act, more) { const r = await talk.call("act", { id, act, more }); if (r.bookings) talk.take(r); return r.ok ? "" : r.error || "offline"; },
    /** Opens the payment page for a price he sent. Returns { url } or { error }. */
    async pay(id) { const r = await talk.call("act", { id, act: "pay" }); if (r.bookings) talk.take(r); return r.ok ? { url: r.url } : { error: r.error || "offline" }; },
    /** Back from the payment page: how is the booking now? */
    async check(id) { const r = await talk.call("act", { id, act: "check" }); if (r.bookings) talk.take(r); return r.ok ? r.now : r.error || "offline"; },
    /** Returns "" when it arrived, or why not. */
    async send(text) {
      talk.key();
      if (talk.last?.text !== text) talk.last = { text, cid: hex(16) };   // trying again never sends it twice
      const r = await talk.call("send", { text, cid: talk.last.cid, name: talk.name(), ...(state.left !== null && { more: { pass: await pass() } }) });   // after his first answer there is no check
      if (!r.ok) return r.error || "offline";
      delete talk.last; talk.take(r); return "";
    },
  };
  /** Every 4 seconds while the chat or a booking is open, every 30 on other pages, never in the background. */
  let looked = 0;
  const listen = async () => { if (!document.hidden && (talk.open || talk.near || Date.now() - looked > 29000)) { looked = Date.now(); await talk.load(); } setTimeout(listen, 4000); };
  document.addEventListener("visibilitychange", () => { if (!document.hidden) talk.load(); });

  /** Phone numbers, emails and links never go into anything another person reads. */
  const contact = (t) => /\S+@\S+\.\S+|https?:|www\.|(\d[\s().-]*){7,}/i.test(t || "");
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  const line = (d, w = 2) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const ICON = {
    x: line('<path d="M6 6l12 12M18 6L6 18"/>', 2.2), down: line('<path d="M6 9l6 6 6-6"/>', 2.2),
    person: line('<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>'), home: line('<path d="M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>'),
    heart: line('<path d="M12 20.500 4.200 12.800a5 5 0 0 1 7.100-7.100l.7.7.7-.7a5 5 0 0 1 7.100 7.100z"/>'), chat: line('<path d="M21 12a8 8 0 0 1-11.600 7.100L3 21l1.900-6.400A8 8 0 1 1 21 12z"/>'),
    cal: line('<rect x="3" y="4" width="18" height="17" rx="3"/><path d="M8 2v4M16 2v4M3 10h18"/>'), mail: line('<rect x="2.500" y="4.500" width="19" height="15" rx="3"/><path d="m3 7 9 6 9-6"/>'), lock: line('<rect x="4" y="11" width="16" height="10" rx="3"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>'),
    pin: line('<path d="M12 21s7-6.200 7-11.500a7 7 0 0 0-14 0C5 14.800 12 21 12 21z"/><circle cx="12" cy="9.500" r="2.500"/>'), card: line('<rect x="2.500" y="5" width="19" height="14" rx="3"/><path d="M2.500 10h19"/>'), people: line('<circle cx="9" cy="8" r="3.500"/><path d="M2.500 20a6.500 6.500 0 0 1 13 0M16 4.800a3.500 3.500 0 0 1 0 6.400M18 14.200a6.500 6.500 0 0 1 3.500 5.800"/>'),
    back: line('<path d="M15 5l-7 7 7 7"/>'), next: line('<path d="M9 5l7 7-7 7"/>'), send: line('<path d="M12 19V5M6 11l6-6 6 6"/>'),
    up: line('<path d="M6 15l6-6 6 6"/>', 2.2), out: line('<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>'), coin: line('<circle cx="12" cy="12" r="9"/><path d="M9.500 7.500v9M15 7.500l-5 4.500 5 4.500"/>'),
  };
  const GOOGLE = `<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.500c3.540 0 6.710 1.220 9.210 3.600l6.850-6.850C35.900 2.380 30.470 0 24 0 14.620 0 6.510 5.380 2.560 13.220l7.980 6.190C12.430 13.720 17.740 9.500 24 9.500z"/><path fill="#4285F4" d="M46.980 24.550c0-1.570-.15-3.090-.38-4.550H24v9.020h12.940c-.58 2.960-2.260 5.480-4.780 7.180l7.730 6c4.510-4.180 7.090-10.360 7.090-17.650z"/><path fill="#FBBC05" d="M10.530 28.590c-.48-1.450-.76-2.990-.76-4.590s.27-3.140.76-4.590l-7.980-6.190C.92 16.460 0 20.120 0 24c0 3.880.92 7.540 2.560 10.780l7.970-6.190z"/><path fill="#34A853" d="M24 48c6.480 0 11.930-2.130 15.890-5.810l-7.730-6c-2.150 1.450-4.920 2.300-8.160 2.300-6.260 0-11.570-4.220-13.470-9.910l-7.980 6.190C6.510 42.620 14.620 48 24 48z"/></svg>`;
  const btn = (text, kind = "primary", attrs = "") => `<button type="button" class="k-btn k-${kind} k-tap" ${attrs}><span class="k-t">${text}</span></button>`;

  /* ---------------------------------- sheets ---------------------------------- */
  let open = null, before = null;
  /** While a sheet is open, the keyboard and screen readers stay inside it. */
  const behind = (on) => { for (const x of document.body.children) if (x !== open) x.inert = on; };
  function closeSheet() { open?.remove(); open = null; behind(false); document.body.style.overflow = ""; before?.focus?.({ preventScroll: true }); }
  /** S1 Sheet. `body` is ready HTML. Returns the sheet, to wire its buttons. */
  function sheet(title, body, actions = "", form = false) {
    if (!open) before = document.activeElement;
    open?.remove();
    open = document.createElement("div");
    open.className = "kp-layer";
    open.innerHTML = `<div class="k-sheet-back"></div><div role="dialog" aria-modal="true" aria-label="${title}" tabindex="-1" class="k-sheet${form ? " k-form" : ""}">${form ? `<button type="button" aria-label="Close" data-x class="k-btn k-secondary k-round k-tap">${ICON.x}</button>` : `<header><h2>${title}</h2><button type="button" aria-label="Close" data-x class="k-btn k-secondary k-round k-tap">${ICON.x}</button></header>`}${body}${actions ? `<div class="k-actions">${actions}</div>` : ""}</div>`;
    document.body.append(open); behind(true);
    document.body.style.overflow = "hidden";
    open.addEventListener("click", (e) => { if (e.target.matches(".k-sheet-back") || e.target.closest("[data-x]")) closeSheet(); });
    const box = open.querySelector(".k-sheet");
    box.focus({ preventScroll: true });
    return box;
  }
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && open) closeSheet(); });

  /* --------------------------------- sign up ---------------------------------- */
  const LOGO = '<img class="k-logo" src="assets/icons/kinsppl-wordmark-pill.png" alt="Kinsppl">';
  const AUTH = "https://ihjjqusduetdpordcwpb.supabase.co/auth/v1/authorize";
  const b64 = (bytes) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=/g, "");
  /** Goes to Google. It comes back to my.html with a code that only works together with the word kept here. */
  async function google() {
    const verifier = b64(crypto.getRandomValues(new Uint8Array(48))), challenge = b64(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier))));
    localStorage.setItem("kp_sign", JSON.stringify({ verifier, at: Date.now(), back: location.href }));
    location.href = `${AUTH}?${new URLSearchParams({ provider: "google", redirect_to: new URL("my.html", location.href).href.split(/[?#]/)[0], code_challenge: challenge, code_challenge_method: "s256", prompt: "select_account" })}`;
  }
  const TROUBLE = { off: "Sign-in isn't open yet. Please try again later.", slow: "Too many tries. Please try again in an hour.", offline: "Please check your connection and try again.", code: "Google didn't finish the sign-in. Please try again.", no: "You didn't finish with Google. You can try again." };
  /** Sign up or sign in, over the page you are on. You come back to where you were. `then` runs when you are signed in already. */
  function signUp(then = () => location.reload(), trouble = "") {
    if (state.me) return then();
    const s = sheet("Sign up or sign in", `${LOGO}<h2>Sign up or sign in</h2><p>Browsing is open to everyone. Sign up to message and book.</p>
      <button type="button" class="k-btn k-google k-tap" data-google>${GOOGLE}<span class="k-t">Continue with Google</span></button><p class="k-field-error" role="alert"${trouble ? "" : " hidden"}>${TROUBLE[trouble] ?? (trouble && TROUBLE.code)}</p>
      <p class="k-note">New here? The same button makes your account.</p>
      <p class="k-note">By continuing you agree to the <a href="community-guidelines.html">Community Guidelines</a>, <a href="terms.html">Terms</a> and <a href="privacy.html">Privacy Policy</a>. Kinsppl is strictly platonic and for people 18 and over.</p>`, "", true);
    const b = s.querySelector("[data-google]");
    b.onclick = () => { b.disabled = true; google().catch(() => { b.disabled = false; const e = s.querySelector("[role=alert]"); e.textContent = "Your browser blocks sign-in here. Please open kinsppl.com in Safari or Chrome."; e.hidden = false; }); };
  }
  addEventListener("pageshow", (e) => { if (e.persisted) for (const b of document.querySelectorAll("[data-google]")) b.disabled = false; });   // back from Google with the Back button

  /** Back from Google. Resolves to { back } when signed in, or { trouble }. Null on every other visit. */
  const arrival = (() => {
    if (!location.pathname.endsWith("my.html")) return null;
    const q = new URLSearchParams(location.search), h = new URLSearchParams(location.hash.slice(1)), code = q.get("code"), failed = q.get("error") || h.get("error");
    if (!code && !failed) return null;
    let kept = null; try { kept = JSON.parse(localStorage.getItem("kp_sign")); localStorage.removeItem("kp_sign"); } catch { /* not started here */ }
    history.replaceState(null, "", location.pathname);   // the code never stays in the address
    const back = kept?.back?.startsWith(location.origin + "/") ? kept.back : "./";
    if (state.me) return Promise.resolve({ back });
    if (!code || !kept?.verifier || Date.now() - kept.at > 36e5) return Promise.resolve({ trouble: failed === "access_denied" ? "no" : "code" });
    return (async () => {
      talk.key(); const old = state.chat.length || state.bookings.length, r = await talk.call("enter", { more: { code, verifier: kept.verifier } });
      if (!r.ok) return { trouble: r.error || "offline" };
      const w = state.was ?? {}, ready = Boolean(w.ready && w.first && w.last && w.city);
      Object.assign(state, { account: true, was: null, chat: [], bookings: [], blocked: r.blocked ? Object.keys(PEOPLE) : [], me: r.me ? { ...r.me, ready: true } : { ...w, first: w.first || r.name?.first || "", last: w.last || r.name?.last || "", ready } });
      if (r.host && !["pending", "approved"].includes(state.host?.status)) state.host = { ...r.host, photos: state.host?.photos ?? [], status: "pending" };
      if (!old) { state.seen = r.messages.at(-1)?.n ?? 0; state.looked = Object.fromEntries(r.bookings.map((b) => [b.id, b.hv ?? 0])); }   // a new phone: nothing here is news
      talk.take(r); save(); if (!r.me && ready) talk.profile();
      return { back };
    })();
  })();

  /* --------------------- profile button and menu (top right) --------------------- */
  const MENU = [["my.html#profile", "person", "Profile"], ["./", "home", "Home"], ["my.html#saved", "heart", "Saved"], ["my.html#messages", "chat", "Messages"], ["my.html#bookings", "cal", "Bookings"]];
  /** How many plans wait for this person: news from Jaywhy, a price to answer, or feedback to give. */
  const waiting = () => ({
    Messages: state.blocked.length ? 0 : talk.unread(),
    Bookings: state.bookings.filter((b) => ["offered", "feedback"].includes(b.status) || b.hv > (state.looked[b.id] ?? 0)).length,
    Hosting: state.asks.filter((a) => (a.status === "ask" && a.move?.by !== "host") || a.status === "feedback" || a.move?.by === "guest").length,
  });
  const count = (n) => (n ? `<span class="kp-count">${n}<span class="sr-only"> waiting for you</span></span>` : "");
  /** The menu row for the page you are on, if it has one. */
  const here = () => {
    const file = location.pathname.split("/").pop(), name = location.hash.slice(1).split("/")[0] || "bookings";
    if (!file || file === "index.html") return "Home";
    if (file !== "my.html") return "";
    return { profile: "Profile", saved: "Saved", messages: "Messages", chat: "Messages", bookings: "Bookings", booking: "Bookings", hosting: "Hosting", become: "Become a Kinsperson" }[name] || "";
  };
  /** The profile button with its menu. `round` is the small one beside Share on pages with a Back button. */
  function meBox(round = false) {
    const n = waiting(), now = here(), all = n.Messages + n.Bookings + n.Hosting;
    const link = ([href, icon, text]) => `<a href="${href}"${text === now ? ' aria-current="page"' : ""}>${ICON[icon]}${text}${count(n[text])}</a>`;
    const hosting = state.host ? ["my.html#hosting", "people", "Hosting"] : ["my.html#become", "people", "Become a Kinsperson"];
    return `<div class="kp-me"><button type="button" class="${round ? "k-circle" : "k-profile-pill"} k-gl1 k-tap" data-me aria-expanded="false" aria-label="Your account${all ? `, ${all} waiting for you` : ""}">${round ? ICON.person : `<span class="k-finder">${ICON.person}</span>${ICON.down}`}${all ? `<span class="kp-count kp-on" aria-hidden="true">${all}</span>` : ""}</button><nav class="k-menu" aria-label="Your account" hidden>${MENU.map(link).join("")}<hr>${link(hosting)}${link(["https://kinship.kinsppl.com/", "coin", "Earn Kinscoins"])}<hr><button type="button" data-signout>${ICON.out}Sign out</button></nav></div>`;
  }
  /** Takes everything of this account off this browser. Saved hearts stay: they work without an account. */
  function wipe() {
    Object.assign(state, structuredClone(EMPTY), { pay: state.pay, busy: state.busy }); save();
    try { for (const k of ["kp_draft", "kp_back"]) sessionStorage.removeItem(k); localStorage.removeItem("kp_sign"); } catch { /* nothing kept */ }
  }
  function signOut() {
    const leave = async () => { if (state.dirty) await talk.profile(); await talk.call("leave"); wipe(); location.href = "./"; };
    if (!state.host || (state.host.status !== "draft" && !state.host.photos?.length)) return void leave();
    const s = sheet("Sign out", `<div class="k-panel"><p class="k-b">Your bookings and messages are safe in your account. ${state.host.status === "draft" ? "Your unfinished Kinsperson profile is only on this phone" : "The photos of your Kinsperson profile are only on this phone"}, and signing out removes ${state.host.status === "draft" ? "it" : "them"}.</p></div><div class="kp-gap"></div>`, btn("Sign out", "secondary", "data-yes") + btn("Stay signed in", "primary", "data-x"));
    const y = s.querySelector("[data-yes]"); y.onclick = () => { y.disabled = true; leave(); };
  }
  /** Deletes the account with its chat and bookings on the server first, then here. False when the server could not be reached. */
  async function forget() { if (state.chatKey && !(await talk.call("delete")).ok) return false; wipe(); return true; }
  /** New number, same menu. An open menu is left alone. */
  function recount() { for (const x of document.querySelectorAll(".kp-me")) if (x.lastElementChild.hidden) x.outerHTML = meBox(x.firstElementChild.classList.contains("k-circle")); }
  document.addEventListener("kp-chat", recount);
  document.addEventListener("kp-books", recount);
  function menus(but) {
    for (const box of document.querySelectorAll(".kp-me")) if (box !== but) { box.lastElementChild.hidden = true; box.firstElementChild.setAttribute("aria-expanded", false); }
  }
  document.addEventListener("click", (e) => {
    const box = e.target.closest(".kp-me");
    menus(box);
    if (e.target.closest("[data-signin]")) return signUp();
    if (!box) return;
    if (e.target.closest("[data-signout]")) return signOut();
    const [b, m] = box.children;
    if (b.contains(e.target)) { m.hidden = !m.hidden; b.setAttribute("aria-expanded", !m.hidden); } else if (e.target.closest("a")) menus();
  });
  document.addEventListener("keydown", (e) => { if (e.key !== "Escape") return; const b = document.querySelector('.kp-me [aria-expanded="true"]'); if (b) { menus(); b.focus(); } });
  function topRight() {
    for (const cta of document.querySelectorAll(".ws-cta")) {
      if (state.me) cta.outerHTML = meBox(); else cta.onclick = (e) => { e.preventDefault(); signUp(); };
    }
    // Pages with a Back button: the same menu beside Share. Signed out, the button opens sign up.
    for (const share of document.querySelectorAll(".k-bar > [data-share]")) {
      const side = document.createElement("div"); side.className = "kp-side"; share.replaceWith(side);
      side.innerHTML = state.me ? meBox(true) : `<button type="button" class="k-circle k-gl1 k-tap" data-signin aria-label="Sign up or sign in">${ICON.person}</button>`;
      side.prepend(share);
    }
  }
  topRight();
  listen();

  /* ------------------------------- report or block ------------------------------- */
  const isBlocked = (slug) => state.blocked.includes(slug);
  const unblock = async (slug) => { state.blocked = state.blocked.filter((x) => x !== slug); save(); if (state.chatKey) await talk.call("unblock"); location.reload(); };
  function block(slug) {
    const name = PEOPLE[slug], open = state.bookings.some((b) => ["confirmed", "live"].includes(b.status));
    const s = sheet(`Block ${name}?`, `<div class="k-panel"><ul class="k-facts k-bare"><li>${name} can't message you, and you can't message him.</li><li>You won't see him or his experiences on Home.</li><li>Requests he hasn't said yes to are cancelled. You pay nothing.</li></ul></div>${open ? `<div class="k-panel"><p class="k-b">You still have a booking with ${name}. Blocking doesn't cancel it. You can cancel it in Bookings.</p></div>` : ""}<p class="k-q">We don't send ${name} a notice. In an emergency, call 911 first.</p><div class="kp-gap"></div>`, btn(`Block ${name}`, "secondary k-danger", "data-yes") + btn("Go back", "primary", "data-x"));
    s.querySelector("[data-yes]").onclick = async () => {
      if (!isBlocked(slug)) state.blocked.push(slug);
      save(); if (state.chatKey) { await talk.call("block"); await talk.load(); } location.reload();
    };
  }
  function reportOrBlock(slug) {
    const name = PEOPLE[slug], on = isBlocked(slug);
    const s = sheet("Report or block", `<div class="k-rows"><a class="k-row k-tap" href="contact.html?topic=safety"><span class="k-t">Report a problem</span>${ICON.next}</a><button type="button" class="k-row k-tap${on ? "" : " k-danger"}" data-block><span class="k-t">${on ? "Unblock" : "Block"} ${name}</span></button></div><p class="k-q">Our team reads every report.</p><div class="kp-gap"></div>`);
    s.querySelector("[data-block]").onclick = () => { if (on) return unblock(slug); if (state.me) return block(slug); signUp(); };
  }
  for (const x of document.querySelectorAll("[data-report]")) x.onclick = (e) => { e.preventDefault(); reportOrBlock(x.dataset.report); };
  // A blocked person's own page: say so, and take away what no longer works.
  for (const x of document.querySelectorAll("[data-person]")) if (isBlocked(x.dataset.person)) {
    const name = PEOPLE[x.dataset.person];
    x.insertAdjacentHTML("afterbegin", `<div class="k-panel kp-blocked"><h3 class="k-k">You blocked ${name}</h3><p class="k-b">You can't message or book him.</p><div class="kp-gap">${btn(`Unblock ${name}`, "secondary", "data-unblock")}</div></div>`);
    x.querySelector("[data-unblock]").onclick = () => unblock(x.dataset.person);
    for (const y of document.querySelectorAll('.k-float, a.k-btn[href="my.html#chat"], [href="my.html#plan"]')) y.remove();
  }
  return { PREVIEW, arrival, state, save, reset, esc, contact, ICON, btn, sheet, closeSheet, signUp, meBox, signOut, PEOPLE, isBlocked, unblock, talk, forget, recount };
})();
