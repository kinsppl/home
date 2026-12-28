/* Accounts, on every page: the sign up sheet, the profile button with its menu, and what this browser remembers.
   PREVIEW: there is no server yet. No account is made, no email is sent and no password is kept. Set PREVIEW to false when the back end is connected. */
window.KP = (() => {
  const PREVIEW = true;
  const KEY = "kp_preview_v1";
  const EMPTY = { me: null, bookings: [], chat: [], host: null, offers: [], asks: [] };
  const load = () => { try { return { ...EMPTY, ...JSON.parse(localStorage.getItem(KEY)) }; } catch { return { ...EMPTY }; } };
  const state = load();
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); return true; } catch { return false; /* kept for this visit only */ } };
  const reset = () => { try { for (const key of [KEY, "kp_saved", "kp_wishlists_v2"]) localStorage.removeItem(key); } catch { /* nothing kept */ } Object.assign(state, structuredClone(EMPTY)); };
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
  const note = PREVIEW ? '<p class="k-note kp-preview">Preview: no account is made, and your password is not kept.</p>' : "";
  const field = (icon, attrs) => `<label class="k-field">${ICON[icon]}<input ${attrs}></label><span class="k-field-error" role="alert" hidden></span>`;
  function wrong(input, text) {
    const out = input.closest(".k-field").nextElementSibling;
    input.setAttribute("aria-invalid", Boolean(text)); out.textContent = text; out.hidden = !text;
    if (text) input.focus();
    return Boolean(text);
  }
  /** Sign up or sign in, over the page you are on. `then` runs after it, so you land exactly where you were. */
  function signUp(then = () => location.reload()) {
    const s = sheet("Sign up or sign in", `${LOGO}<h2>Sign up or sign in</h2><p>Browsing is open to everyone. Sign up to message and book.</p>
      <button type="button" class="k-btn k-google k-tap" data-google>${GOOGLE}<span class="k-t">Continue with Google</span></button><div class="k-or">or</div>
      <form novalidate>${field("mail", 'type="email" name="email" autocomplete="email" placeholder="you@email.com" aria-label="Email"')}${field("lock", 'type="password" name="password" autocomplete="off" placeholder="Password (8 or more characters)" aria-label="Password"')}
      <button type="button" class="kp-link" data-forgot>Forgot password?</button>
      <button class="k-btn k-primary k-wide k-tap"><span class="k-t">Continue with email</span></button></form>
      <p class="k-note">New here? The same button makes your account.</p>${note}
      <p class="k-note">By continuing you agree to the <a href="https://www.kinsppl.ca/community-guidelines">Community Guidelines</a>, <a href="terms.html">Terms</a> and <a href="privacy.html">Privacy Policy</a>. Kinsppl is strictly platonic and for people 18 and over.</p>`, "", true);
    const enter = () => { closeSheet(); if (state.me) return then(); state.me = { ready: false }; save(); if (location.pathname.endsWith("my.html")) { then(); } else { sessionStorage.setItem("kp_back", location.href); location.href = "my.html#setup"; } };
    s.querySelector("[data-google]").onclick = enter;
    s.querySelector("[data-forgot]").onclick = () => forgot(then, s.querySelector("[name=email]").value);
    s.querySelector("form").onsubmit = (e) => {
      e.preventDefault();
      const { email, password } = e.target.elements;
      const badMail = wrong(email, /^\S+@\S+\.\S+$/.test(email.value.trim()) ? "" : "Please check your email address.");
      if (badMail) return;
      if (wrong(password, password.value.length >= 8 ? "" : "Use 8 or more characters.")) return;
      password.value = "";
      enter();
    };
  }
  function forgot(then, email) {
    const s = sheet("Forgot password", `${LOGO}<h2>Forgot password?</h2><p>We'll email you a link to make a new one.</p><form novalidate>${field("mail", 'type="email" name="email" autocomplete="email" placeholder="you@email.com" aria-label="Email"')}<button class="k-btn k-primary k-wide k-tap"><span class="k-t">Send the link</span></button></form>${PREVIEW ? '<p class="k-note kp-preview">Preview: no email is sent.</p>' : ""}<button type="button" class="kp-link" data-back>Back to sign in</button>`, "", true);
    s.querySelector("[name=email]").value = email;
    s.querySelector("[data-back]").onclick = () => signUp(then);
    s.querySelector("form").onsubmit = (e) => {
      e.preventDefault();
      const input = e.target.elements.email, to = input.value.trim();
      if (wrong(input, /^\S+@\S+\.\S+$/.test(to) ? "" : "Please check your email address.")) return;
      const d = sheet("Check your email", `${LOGO}<h2>Check your email</h2><p>If ${esc(to)} has an account, the link is on its way. Look in spam too.</p>${PREVIEW ? '<p class="k-note kp-preview">Preview: no email was sent.</p>' : ""}<div class="kp-gap">${btn("Back to sign in", "primary k-wide", "data-back")}</div>`, "", true);
      d.querySelector("[data-back]").onclick = () => signUp(then);
    };
  }

  /* --------------------- profile button and menu (top right) --------------------- */
  const MENU = [["my.html#profile", "person", "Profile"], ["./", "home", "Home"], ["my.html#saved", "heart", "Saved"], ["my.html#messages", "chat", "Messages"], ["my.html#bookings", "cal", "Bookings"]];
  function topRight() {
    for (const cta of document.querySelectorAll(".ws-cta")) {
      if (!state.me) { cta.onclick = (e) => { e.preventDefault(); signUp(); }; continue; }
      const box = document.createElement("div");
      box.className = "kp-me";
      box.innerHTML = `<button type="button" class="k-profile-pill k-gl1 k-tap" aria-expanded="false" aria-label="Your account"><span class="k-finder">${ICON.person}</span>${ICON.down}</button><nav class="k-menu" aria-label="Your account" hidden>${(state.host ? [...MENU, ["my.html#hosting", "people", "Hosting"]] : MENU).map(([h, i, t]) => `<a href="${h}"${t === "Home" ? ' aria-current="page"' : ""}>${ICON[i]}${t}</a>`).join("")}</nav>`;
      cta.replaceWith(box);
      const [b, m] = box.children;
      const set = (on) => { m.hidden = !on; b.setAttribute("aria-expanded", on); };
      b.onclick = () => set(m.hidden);
      document.addEventListener("click", (e) => { if (!box.contains(e.target)) set(false); });
      document.addEventListener("keydown", (e) => { if (e.key === "Escape") set(false); });
    }
  }
  topRight();
  return { PREVIEW, state, save, reset, esc, contact, ICON, btn, sheet, closeSheet, signUp };
})();
