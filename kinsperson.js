/* The Kinsperson side: become a Kinsperson (6 steps), get checked, add experiences, answer requests, meet.
   The application is real: it goes to Jaywhy's Telegram (src/hosts.js in kinsppl/data), without the photos.
   PREVIEW (see account.js): the rest stays in this browser. */
(() => {
  const { state, save, esc, contact, ICON, btn, sheet, closeSheet, signUp, PREVIEW, talk, ui } = KP;
  const { progress, sweep, pickWhen, still, when, newTime, DAY, DAYS, REPORT, V, A, go, draw, draft, keep, view, $, $$, at, clock, day, money, panel, h, k, p, q, center, row, rows, choice, choices, picked, area, input, tag, TAG, preview, HEART } = ui;
  const LIST = {
    traits: ["Outgoing", "Calm and quiet", "Curious", "Grounded", "Organized", "Easygoing", "Warm and gentle", "Direct and honest"],
    strengths: ["Good listener", "Patient", "Encouraging", "Gives good ideas", "Makes people laugh", "Explains things clearly", "Knows the city", "Easy to be quiet with"],
    does: ["Coffee and chat", "Walks", "Language practice", "Board games", "Museums"],
    langs: ["English", "Korean", "French", "Spanish", "Mandarin", "Cantonese", "Hindi", "Punjabi", "Tamil", "Arabic", "Persian"],
  };
  const MAX = { traits: 3, strengths: 3, does: 5, langs: 9 };
  const GTA = ["416", "647", "437", "942", "905", "289", "365", "742"];
  const PHOTOS = 6;
  Object.assign(TAG, { pending: ["Verification pending", "wait"], verified: ["Verified", "good"], checking: ["Checking the place", "wait"], online: ["Live", "good"], ask: ["Needs your answer", "wait"], no: ["You declined", ""], expired: ["No answer in time", ""], missed: ["Not started", ""] });
  const long = (t) => { const n = (t || "").trim().length; return n >= 50 && n <= 300 && !contact(t); };
  const phone = (t) => { const d = (t || "").replace(/\D/g, "").replace(/^1(?=\d{10}$)/, ""); return d.length === 10 ? d : ""; };
  const H = () => state.host;

  /* --------------------------------- the 6 steps --------------------------------- */
  const OK = {
    k1: (x) => x.photos.length >= 3,
    k2: (x) => x.traits.length === 3 && long(x.about),
    k3: (x) => x.strengths.length >= 2 && x.does.length >= 1,
    k4: (x) => long(x.hour),
    k5: (x) => x.langs.length >= 1 && GTA.includes(phone(x.phone).slice(0, 3)),
  };
  const bars = (n) => `<div class="k-steps" role="img" aria-label="Step ${n} of 6">${[1, 2, 3, 4, 5, 6].map((i) => `<i class="${i <= n ? "k-on" : ""}"></i>`).join("")}</div>`;
  const step = (n, bar, html) => ({ bar, back: n === 1 ? "#become" : `#k${n - 1}`, html: bars(n) + html, dock: btn("Next", "primary", `data-do="knext" data-n="${n}" ${OK["k" + n](H()) ? "" : "disabled"}`) });
  /** A list to pick from, with "Add your own". What they add looks the same as the rest. */
  const pick = (name) => { const mine = H()[name], all = [...LIST[name], ...mine.filter((t) => !LIST[name].includes(t))]; return choices(name, all, mine, MAX[name]).replace(/<\/div>$/, `<button type="button" class="k-btn k-secondary k-own k-tap" data-do="own" data-list="${name}"><span class="k-t">+ Add your own</span></button></div>`); };
  const text = (label, name, hint) => `${area(label, name, H()[name])}<p class="k-q" data-count="${name}">${count(name, hint)}</p>`;
  const count = (name) => { const v = (H()[name] || "").trim(); return contact(v) ? "Please take out phone numbers, emails and links." : v.length < 50 ? `Write at least 50 characters. ${50 - v.length} to go.` : `${v.length} of 300 characters.`; };
  const need = (n) => { if (!state.me?.ready || !H()) { go("become"); return true; } for (let i = 1; i < n; i++) if (!OK["k" + i](H())) { go("k" + i); return true; } return false; };

  /** Started, but not sent yet: shown on Profile until all 5 parts are done and sent. */
  KP.hostProgress = () => { if (H()?.status !== "draft") return ""; const x = H(); return progress("Finish your Kinsperson profile", [["Photos", OK.k1(x), "k1"], ["What you're like", OK.k2(x), "k2"], ["What you offer", OK.k3(x), "k3"], ["Time with you", OK.k4(x), "k4"], ["The basics", OK.k5(x), "k5"], ["Check and send", false, "k6"]]); };

  V.become = () => ({ bar: "Become a Kinsperson", back: "./?tab=people", html: `${center("Earn money as a professional friend", "Share your time and what you enjoy, at public places in Toronto and the GTA.")}${panel(`<ol class="kp-steps">${[["people", "Make your profile", "Photos, what you're like, and what you offer. About 5 minutes."], ["card", "Have a short video call", "Show your photo ID on camera. We don't keep a copy."], ["pin", "Add an experience", "At a public place. A person checks each place."], ["cal", "Say yes to requests", "You choose. You are paid after you both leave feedback."]].map(([i, t, s]) => `<li class="k-booking"><span class="kp-dot">${ICON[i]}</span><div><b>${t}</b><span class="k-n">${s}</span></div></li>`).join("")}</ol>`)}${panel(k("What you need"), `<ul class="k-facts k-bare"><li>You are 18 or older</li><li>A Toronto or GTA mobile number</li><li>Your photo ID, for the call</li></ul>`)}`, dock: btn(H() ? (H().status === "draft" ? "Continue" : "Go to Hosting") : "Start", "primary", 'data-do="kstart0"') });
  V.k1 = () => need(1) ? null : step(1, "Your photos", panel(k("Add at least 3 photos"), `<div class="k-photos">${H().photos.map((s, i) => `<div><button type="button" class="kp-main" data-do="kmain" data-i="${i}" aria-label="${i ? `Make photo ${i + 1} the main photo` : "Main photo"}"><img src="${s}" alt=""></button><button type="button" class="k-circle k-gl2 k-tap" data-do="kdrop" data-i="${i}" aria-label="Take out photo ${i + 1}">${ICON.x}</button>${i ? "" : '<span class="k-pill k-gl2">Main</span>'}</div>`).join("")}${H().photos.length < PHOTOS ? `<label class="k-add"><input type="file" accept="image/*" multiple data-photos class="sr-only"><b>+</b><span>Add</span></label>` : ""}</div>`, `<p class="k-q" role="status" data-photo-note>${H().photos.length > 1 ? "The main photo has to show your face clearly. Tap a photo to make it the main one." : "First, a clear photo of your face. Then photos of you doing things you offer."}</p>`));
  V.k2 = () => need(2) ? null : step(2, "What you're like", panel(k("Pick 3 that fit you"), pick("traits")) + panel(text("About me", "about")));
  V.k3 = () => need(3) ? null : step(3, "What you offer", panel(k("Pick 2 or 3 strengths"), pick("strengths")) + panel(k("Things you like doing with people"), pick("does")));
  V.k4 = () => need(4) ? null : step(4, "Time with you", panel(text("An hour with me feels like...", "hour"), q("Help people imagine it. For example, what you'd talk about, and the pace.")));
  V.k5 = () => need(5) ? null : step(5, "The basics", panel(k("Languages you speak"), pick("langs")) + panel(input("Mobile number", "phone", H().phone, 'type="tel" inputmode="tel" autocomplete="tel" placeholder="416 555 0123"'), `<p class="k-field-error" role="alert" data-phone hidden></p>`, q("Toronto or GTA numbers only. Only Kinsppl sees it.")));
  const profile = () => {
    const x = H(), m = state.me, mine = state.offers.filter((o) => o.status === "online" && !o.gone), name = `${esc(m.first)}${m.last ? ` ${esc(m.last.slice(0, 1))}.` : ""}`, pill = (t) => `<li class="k-pill k-gl2">${esc(t)}</li>`, tags = (a) => `<div class="kp-tags">${a.map((t) => `<span class="k-tag">${esc(t)}</span>`).join("")}</div>`;
    return `<article class="kp-big k-card k-person"><span class="k-back" style="background-image:url(${x.photos[0]})"></span><img alt="${name}" class="k-photo" src="${x.photos[0]}"><h3 data-lines="2">${name}</h3><p class="k-about k-slide">${esc(x.strengths[0])}</p><ul class="k-pill-row k-slide">${x.status === "approved" ? '<li class="k-verified"><img alt="Verified" src="assets/icons/verified-badge.png"></li>' : ""}<li class="k-pill k-gl2">New</li>${x.langs.map(pill).join("")}</ul>${mine.length ? `<div class="k-does k-slide" role="group" aria-label="My experiences">${mine.map((o) => `<a href="#kexp/${o.id}" aria-label="${esc(o.title)}"><img alt="" src="assets/images/${pic(o)}.jpg"${at0(pic(o))}></a>`).join("")}</div>` : ""}</article>
    <div class="kp-row3">${x.photos.slice(1).map((s) => `<img alt="" src="${s}">`).join("")}</div>${panel(k("What I'm like"), tags(x.traits))}${panel(k("Strengths"), tags(x.strengths))}${panel(k("An hour with me feels like..."), p(esc(x.hour)))}${panel(k("About me"), p(esc(x.about)))}${panel(k("Things I like doing"), tags(x.does))}${panel(k("Languages"), p(esc(x.langs.join(", "))))}`;
  };
  V.k6 = () => need(6) ? null : ({ bar: "Check your profile", back: "#k5", html: `${bars(6)}${q(H().status === "approved" ? "This is what people see." : "This is what people see. Until you are checked, it says Verification pending and stays hidden.")}<div class="kp-gap"></div>${profile()}${panel(k("The house rules"), `<ul class="k-facts k-bare"><li>Platonic only. Never romantic or sexual.</li><li>Meet only at the booked public place. Never at a home, hotel or other private place.</li><li>Messages and payment stay on Kinsppl.</li><li>Your photos, name and number are really yours.</li><li>You are responsible for your own taxes.</li></ul>`)}<label class="k-check kp-gap"><input type="checkbox" id="krules"><span>I agree to the house rules, the <a href="terms.html">Terms</a> and the <a href="community-guidelines.html">Community Guidelines</a>.</span></label><p class="k-field-error" role="alert" hidden></p>${q("Your answers and mobile number go to Kinsppl. Your photos stay on this phone for now.")}`, dock: btn(H().status === "draft" ? "Submit" : "Save", "primary", 'data-do="ksubmit" disabled') });

  /* ---------------------------------- when I'm free ---------------------------------- */
  // hours: { 1: [[600, 840]] } is Monday, 10 am to 2 pm. dates: one day that is different, off or with extra hours.
  const WEEK = [[1, "Monday"], [2, "Tuesday"], [3, "Wednesday"], [4, "Thursday"], [5, "Friday"], [6, "Saturday"], [0, "Sunday"]];
  const hm = (m) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`, say = (m) => clock(at(0, hm(m)));
  const iso = (d) => d.toLocaleDateString("en-CA"), span = (r) => r.map(([a, b]) => `${say(a)} to ${say(b)}`.replaceAll(":00", "")).join(", ");
  const anyHours = () => Object.values(H()?.hours ?? {}).some((r) => r.length) || (H()?.dates ?? []).some((d) => !d.off);
  /** The free hours on one date: the week, then the dates that are different. */
  const freeOn = (d) => { const x = H(), mine = (x.dates ?? []).filter((q) => q.date === iso(d)); if (mine.some((q) => q.off)) return []; return [...(x.hours?.[d.getDay()] ?? []), ...mine.map((q) => [q.from, q.to])].sort((a, b) => a[0] - b[0]); };
  const taken = (start, m, skip) => state.asks.some((a) => a.id !== skip && ["confirmed", "live"].includes(a.status) && +start < +until(a) && +start + m * 6e4 > +new Date(a.start));
  /** Start times a guest can pick: every 30 minutes, more than 24 hours away, inside the free hours, not booked. */
  const slots = (d, m, skip) => [...new Set(freeOn(at(d, "12:00")).flatMap(([a, b]) => { const out = []; for (let t = a; t + m <= b; t += 30) out.push(hm(t)); return out; }))].filter((t) => at(d, t) - Date.now() > DAY && !taken(at(d, t), m, skip));
  const TIMES = Array.from({ length: 33 }, (_, i) => 420 + i * 30);   // 7 am to 11 pm
  const pickTime = (label, name, v) => `<label class="k-lab">${label}<select name="${name}">${TIMES.map((t) => `<option value="${t}" ${t === v ? "selected" : ""}>${say(t)}</option>`).join("")}</select></label>`;
  const ERR = '<p class="k-field-error" role="alert" hidden></p>', wrong = (s, t) => { const e = $(".k-field-error", s); e.textContent = t; e.hidden = false; };
  const badHours = (r) => (r.some(([a, b]) => b - a < 60) ? "Each time has to be at least 1 hour, and end after it starts." : r.some((x, i) => r.some((y, j) => i < j && x[0] < y[1] && y[0] < x[1])) ? "Two of these times overlap." : "");
  V.khours = () => {
    if (H()?.status !== "approved") return go("hosting"), null;
    const x = H(); x.hours ??= {}; x.dates = (x.dates ?? []).filter((d) => d.date >= iso(new Date()));
    return { bar: "When I'm free", back: "#hosting", html: `${h("Every week")}${rows(...WEEK.map(([d, n]) => row(n, x.hours[d]?.length ? span(x.hours[d]) : "Not free", `data-do="hday" data-d="${d}"`)))}<div class="kp-gap"></div>${h("Days that are different")}${x.dates.length ? rows(...x.dates.map((d, i) => row(day(new Date(d.date + "T12:00")), d.off ? "Day off" : `Extra: ${span([[d.from, d.to]])}`, `data-do="hdrop" data-i="${i}"`))) : panel(p("A holiday, or a day with extra hours. It never changes your week."))}<div class="kp-gap">${btn("Add a day", "secondary k-wide", 'data-do="hdate"')}</div>${panel(k("What guests can pick, next 7 days"), `<ul class="k-facts k-bare">${DAYS.map((d) => { const f = freeOn(at(d, "12:00")); return `<li class="k-sum"><span>${day(at(d, "12:00"))}</span><span>${f.length ? span(f) : "Not free"}</span></li>`; }).join("")}</ul>`, q("Booked times disappear by themselves. Guests book at least 24 hours ahead."))}${preview("Preview: your hours stay on this phone.")}` };
  };
  V.kchange = (id) => {
    const a = right(id, "ask", "confirmed"); if (!a) return a; if (a.move) return location.replace("#kask/" + id), null;
    const m = offer(a.offer).minutes, first = a.status === "ask"; if (draft.kmv?.id !== id) draft.kmv = { id };
    return { bar: first ? "Suggest another time" : "Change the time", back: `#kask/${id}`, html: `${panel(k(first ? "They asked for" : "The time now"), p(when({ start: a.start, minutes: m })))}${anyHours() ? pickWhen(draft.kmv, (d) => slots(d, m, id)) : panel(k("Say when you're free first"), `<div class="kp-gap">${btn("Set my hours", "secondary", 'data-go="khours"')}</div>`)}${panel(p(`${esc(a.who)} has 24 hours to say yes.${first ? "" : " Until then, the time stays the same."}`))}${first ? '<label class="k-check kp-gap"><input type="checkbox" id="kagree"><span>I\'ll keep it platonic and meet only at this public place.</span></label>' : ""}`, dock: btn(first ? "Send this time" : "Ask for this time", "primary", `data-do="kmove" ${first ? "data-agree" : ""} data-timed data-id="${id}" ${!first && draft.kmv.time ? "" : "disabled"}`) };
  };

  /* ------------------------------------ hosting ------------------------------------ */
  const offer = (id) => state.offers.find((o) => o.id === id), ask = (id) => state.asks.find((a) => a.id === id);
  /** The request, only when this screen is right for it. If not, its own page opens instead. */
  const right = (id, ...status) => { const a = ask(id); if (a && !status.includes(a.status)) { location.replace("#kask/" + id); return null; } return a; };
  const busy = (id) => state.asks.some((a) => a.offer === id && ["ask", "confirmed", "live"].includes(a.status));
  const until = (a) => new Date(new Date(a.start).getTime() + offer(a.offer).minutes * 6e4);
  const block = (a, extra = "", status = true) => { const o = offer(a.offer), s = new Date(a.start); return `${status ? `<div class="kp-tag">${tag(a.status)}</div>` : ""}<div class="k-booking"><span class="k-finder">${ICON.person}</span><div><b>${esc(a.who)}</b><span class="k-n">${esc(o.title)}</span></div></div><ul class="k-facts"><li>${ICON.cal}${day(s)}, ${clock(s)} to ${clock(until(a))}</li><li>${ICON.pin}${esc(o.place)}</li><li>${ICON.people}${a.guests} ${a.guests > 1 ? "guests" : "guest"}</li>${extra}</ul>`; };
  const pays = (a) => `<li>${ICON.card}${money(offer(a.offer).price * a.guests)}, on hold</li>`;
  const mins = (m) => (m % 60 ? `${m >= 60 ? Math.floor(m / 60) + " hr " : ""}${m % 60} min` : `${m / 60} hr`);
  const next = (what, id = "") => (PREVIEW ? `<div class="kp-gap">${rows(row("See what happens next", "Preview", `data-do="${what}" data-id="${id}"`))}</div>` : "");
  V.hosting = () => {
    const x = H(); if (!x) return go("become"); if (x.status === "draft") return go("k1");
    sweep(state.asks, "ask", until);
    if (x.status === "pending") return { bar: "Hosting", back: "./", html: `${center("Next, a short video call", "Your application is in. We'll call or text you to choose a time.")}${panel(`<div class="kp-tag">${tag("pending")}</div>`, k("On the call"), p("Show your photo ID on camera, so we know it's you. We don't keep a copy or the number."), q("Your profile stays hidden until then."))}<div class="kp-gap">${rows(row("See my profile", "", 'data-go="kprofile"'), row("Edit my profile", "", 'data-go="k1"'))}</div>` };
    const tabs = { Requests: ["ask"], Plans: ["confirmed", "live", "feedback"], Experiences: [], Past: ["done", "missed", "no", "cancelled", "expired"] }, t = (V.ktab ??= state.asks.some((a) => a.status === "ask") ? "Requests" : "Experiences");
    const list = t === "Experiences" ? state.offers.filter((o) => !o.gone).map((o) => `<button type="button" class="k-panel kp-open" data-go="kexp/${o.id}"><div class="kp-tag">${tag(o.status)}</div><div class="k-booking"><span class="k-host"><img alt="" src="assets/images/${pic(o)}.jpg"${at0(pic(o))}></span><div><b>${esc(o.title)}</b><span class="k-n">${mins(o.minutes)} · ${esc(o.place)} · $${o.price} CAD per guest</span></div></div></button>`) : state.asks.filter((a) => tabs[t].includes(a.status)).map((a) => `<button type="button" class="k-panel kp-open" data-go="kask/${a.id}">${block(a)}</button>`);
    const none = { Requests: ["No requests yet", "They show up here. You have 24 hours to answer each one."], Plans: ["No plans yet", "When you say yes, the plan shows up here."], Experiences: ["Add your first experience", "People book what you offer, so this is where it starts."], Past: ["Nothing here", ""] }[t];
    return { bar: "Hosting", back: "./", html: `<div class="k-tabs">${Object.keys(tabs).map((x) => `<button type="button" data-ktab="${x}" aria-pressed="${x === t}">${x}</button>`).join("")}</div>${!anyHours() && state.offers.some((o) => !o.gone) ? panel(k("Say when you're free"), p("People can't pick a time until you do."), `<div class="kp-gap">${btn("Set my hours", "secondary", 'data-go="khours"')}</div>`) : ""}<div class="kp-gap">${list.join("") || panel(center(...none))}</div><div class="kp-gap">${rows(row("When I'm free", anyHours() ? "" : "Not set yet", 'data-go="khours"'), row("See my profile", "", 'data-go="kprofile"'))}</div>`, dock: btn("Add an experience", "primary", 'data-do="kadd"') };
  };
  V.kprofile = () => (H() && !need(6) ? { bar: "My Kinsperson profile", back: "#hosting", html: `<div class="kp-tag">${tag(H().status === "approved" ? "verified" : "pending")}</div>${profile()}`, dock: btn("Edit", "secondary k-wide", 'data-go="k1"') } : null);

  /* ---- card pictures: the design system's I1 Place Drawing and I2 Light Art. No photos of people: guests would think they are you. ---- */
  const PICS = { "place-park": "Park", "place-waterfront": "Waterfront", "place-cafe": "Cafe", "place-food-hall": "Food hall", "place-library": "Library", "place-gallery": "Gallery", "light-01": "Game board shapes", "light-02": "Orange and purple cards", "light-03": "Golden squares", "light-04": "Soft pink circles", "light-05": "Warm orange swirl", "light-06": "Warm glow", "light-07": "Teal and coral waves", "light-08": "Blue and orange ribbons", "light-09": "Blue and purple rings", "light-10": "Stone arches", "light-11": "Golden frame", "light-12": "Purple hall", "light-13": "Pale green stream", "light-14": "Green hills", "light-15": "Forest light" };
  const FITS = { "Coffee and chat": ["place-cafe", "place-library", "place-food-hall", "light-04", "light-05", "light-06"], Walks: ["place-park", "place-waterfront", "light-13", "light-14", "light-15", "light-08"], "Language practice": ["place-library", "place-food-hall", "place-cafe", "light-08", "light-09", "light-04"], "Board games": ["light-01", "light-02", "light-03", "place-food-hall", "place-cafe", "place-library"], Museums: ["place-gallery", "light-10", "light-11", "light-12", "light-07", "place-library"] };
  const DARK = ["light-02", "light-03", "light-05", "light-06", "light-08", "light-09", "light-11", "light-12", "light-15"]; // the rest are light pictures, so they need the shade
  const fits = (kind) => FITS[kind] || Object.keys(PICS).slice(0, 6), pic = (o) => (PICS[o.pic] ? o.pic : fits(o.kind)[0]);
  const at0 = (n) => ({ "place-waterfront": ' style="object-position:72% 50%"', "place-library": ' style="object-position:62% 50%"', "place-gallery": ' style="object-position:14% 50%"' })[n] || "";
  const pickPic = (o) => { const now = pic(o), first = fits(o.kind), list = o.allPics ? Object.keys(PICS) : first.includes(now) ? first : [now, ...first.slice(0, 5)]; return `<div class="k-photos k-pick" role="group" aria-label="Card picture">${list.map((n) => `<button type="button" class="k-tap" data-pic="${n}" aria-pressed="${n === now}" aria-label="${PICS[n]}"><img src="assets/images/${n}.jpg" alt=""${at0(n)}></button>`).join("")}</div>${o.allPics ? "" : `<div class="kp-gap">${btn(`See all ${Object.keys(PICS).length} pictures`, "secondary k-wide", 'data-all-pics')}</div>`}`; };
  const face = (o) => `<article class="kp-big k-card ${DARK.includes(pic(o)) ? "" : "k-drawn"}"><img alt="" src="assets/images/${pic(o)}.jpg"${at0(pic(o))}><h3 data-lines="2">${esc(o.title)}</h3><ul class="k-pill-row k-slide"><li class="k-pill k-gl2"><span class="k-t">${mins(o.minutes)}</span></li><li class="k-pill k-gl2"><span class="k-t">${esc(o.place)}</span></li></ul><div class="k-end"><p class="k-price">Starting price<b>$${o.price}<small>CAD</small></b></p></div></article>`;

  /* ---- experiences ---- */
  V.knew = () => { if (H()?.status !== "approved") return go("hosting"); const o = (draft.offer ??= {}); return { bar: o.edit ? "Edit experience" : "New experience", back: o.edit ? `#kexp/${o.edit}` : "#hosting", html: `${panel(input("Title", "title", o.title, 'maxlength="60" placeholder="Coffee and a walk by the lake"'), k("What kind?"), choices("kind", LIST.does, o.kind ? [o.kind] : []))}${panel(k("Choose a picture"), `<div data-pics>${pickPic(o)}</div>`, q("Pick one that fits your place. It goes on your card."))}${panel(area("What you'll do", "what", o.what, "No phone numbers, emails or links."))}${panel(k("How long?"), `<div class="k-choices" data-name="mins">${[60, 90, 120, 180].map((m) => choice(mins(m), m === +(o.mins ??= 60), `data-v="${m}"`)).join("")}</div>`, `<div class="kp-gap"></div>`, k("Guests, at most"), choices("max", ["1", "2", "3", "4"], [o.max ??= "2"]), `<div class="kp-gap"></div>`, input("Price per guest, for the whole time", "price", o.price, 'inputmode="numeric" maxlength="4" placeholder="$ CAD"'))}${panel(input("Name of the public place", "place", o.place, 'maxlength="60" placeholder="Starbucks, downtown Toronto"'), input("Google Maps link", "map", o.map, 'type="url" inputmode="url" placeholder="https://maps.app.goo.gl/..."'), q("A cafe, library, museum or park. Never a home, hotel or other private place."))}<label class="k-check kp-gap"><input type="checkbox" id="kplace"><span>It is platonic, and happens only at this public place.</span></label><p class="k-field-error" role="alert" hidden></p>${preview("Preview: nothing is sent.")}`, dock: btn(o.edit ? "Save" : "Send for a check", "primary", 'data-do="koffer"') }; };
  V.kexp = (id) => { const o = offer(id); return o && !o.gone && { bar: "Experience", back: "#hosting", html: `<div class="kp-tag">${tag(o.status)}</div>${face(o)}<div class="kp-gap"></div>${panel(`<ul class="k-facts k-bare"><li>${ICON.cal}${mins(o.minutes)}</li><li>${ICON.pin}${esc(o.place)}</li><li>${ICON.people}Up to ${o.max} ${o.max > 1 ? "guests" : "guest"}</li><li>${ICON.card}$${o.price} CAD per guest</li></ul>`)}${panel(k("What you'll do"), p(esc(o.what)))}${o.status === "checking" ? panel(k("A person is checking the place"), p("We open your Google Maps link and make sure it is clearly public. Then your experience goes live.")) + next("klive0", id) : ""}<div class="kp-gap">${rows(row("Edit", "", `data-do="kedit" data-id="${id}"`), row("Take it down", "", `data-do="kdown" data-id="${id}"`, "k-danger"))}</div>` }; };

  /* ---- requests and the day ---- */
  V.kask = (id) => {
    const a = ask(id); if (!a) return;
    sweep([a], "ask", until);
    const open = a.status === "ask", on = a.status === "confirmed", mine = a.move?.by === "host", length = offer(a.offer).minutes;
    const moving = a.move ? `${panel(k(mine ? "You asked for a new time" : `${esc(a.who)} asks for a new time`), p(newTime(a, length)), q(mine ? "They have 24 hours to answer." : "The time stays the same unless you say yes."))}${mine && PREVIEW ? `<div class="kp-gap">${rows(row("See what happens next", "Preview", `data-do="moveyes" data-id="${id}"`))}</div>` : ""}` : a.said ? panel(p(a.said)) : "";
    return { bar: open ? "Request" : "Plan", back: "#hosting", html: `${panel(block(a, ["done", "no", "cancelled", "expired", "missed"].includes(a.status) ? "" : pays(a)))}${moving}${a.note ? panel(k("Their note"), p(esc(a.note))) : ""}${open && !a.move ? `${panel(k("You have 24 hours to answer"), p("After that, the request ends and they can ask someone else."))}<label class="k-check kp-gap"><input type="checkbox" id="kagree"><span>I'll keep it platonic and meet only at this public place.</span></label><div class="kp-gap">${rows(row("Suggest another time", "", `data-go="kchange/${id}"`))}</div>` : ""}${on ? `<div class="kp-gap">${rows(row(`Message ${esc(a.who)}`, "", `data-go="kchat/${id}"`), mine ? row("Take back the new time", "", `data-do="moveno" data-id="${id}"`) : a.move ? "" : row("Change the time", "", `data-go="kchange/${id}"`), row("Cancel this plan", "", `data-do="kcancel" data-id="${id}"`, "k-danger"), row("Report a problem", "", REPORT, "k-danger"))}</div>${!a.move && PREVIEW ? `<div class="kp-gap">${rows(row("See a guest ask for a new time", "Preview", `data-do="kguestask" data-id="${id}"`))}</div>` : ""}` : ""}${preview(a.sample ? "Preview: this is a sample request, not a real person." : "Preview: nothing is sent.")}`, dock: open && mine ? btn("Take back the new time", "secondary k-wide", `data-do="moveno" data-id="${id}"`) : a.move && !mine ? btn("Keep the old time", "secondary", `data-do="moveno" data-id="${id}"`) + btn("Accept", "primary", `data-do="moveyes" data-id="${id}"`) : open ? btn("Decline", "secondary", `data-do="kno" data-id="${id}"`) + btn("Accept", "primary", `data-do="kyes" data-agree data-id="${id}" disabled`) : on ? btn("Start when you meet", "primary", `data-go="kstart/${id}"`) : a.status === "live" ? btn("Back to your time", "primary", `data-go="klive/${id}"`) : a.status === "feedback" ? btn("Leave feedback", "primary", `data-go="kend/${id}"`) : "" };
  };
  V.kchat = (id) => { const a = right(id, "confirmed", "live", "feedback", "done"); return a && { bar: esc(a.who), back: `#kask/${id}`, html: `<div class="k-talk"><p>Keep chats here and meet only in public places. Phone numbers, emails and links are blocked.</p>${a.note ? `<div class="k-msg">${esc(a.note)}</div>` : ""}${(a.chat || []).map((m) => `<div class="k-msg k-me">${esc(m)}</div>`).join("")}<p role="status"></p></div>${preview("Preview: messages stay on this phone.")}`, dock: `<input class="k-write" name="kmsg" maxlength="500" placeholder="Message" aria-label="Message"><button type="button" class="k-btn k-primary k-round k-tap kp-send" data-do="ksay" data-id="${id}" aria-label="Send">${ICON.send}</button>` }; };
  V.kstart = (id) => { const a = right(id, "confirmed"); return a && { bar: "Start", back: `#kask/${id}`, html: `${center(`Swap PINs with ${esc(a.who)}`, "It proves you met the right person. No PIN, no start.")}${panel(`<h3 class="k-k k-center">Show them your PIN</h3><div class="k-pin" role="img" aria-label="Your PIN is ${[...a.pin].join(" ")}">${[...a.pin].map((n) => `<i>${n}</i>`).join("")}</div><p class="k-q k-center">Show it in person. Don't send it in chat.</p>`)}${panel(`<label><span class="k-k kp-lab k-center">Type the PIN they show you</span><input class="kp-pin" name="pin" inputmode="numeric" autocomplete="off" maxlength="4" aria-label="Their PIN"></label>`)}${preview("Preview: any 4 numbers work.")}`, dock: btn("Start our time", "primary", `data-do="kbegin" data-pin-ok data-id="${id}" disabled`) }; };
  V.klive = (id) => { const a = right(id, "live"); return a && { bar: `With ${esc(a.who)}`, back: `#kask/${id}`, html: `<div class="k-center kp-top"><div class="k-clock" data-kclock></div>${q(`left, until ${clock(new Date(a.liveEnd))}`)}</div>${panel(block(a, "", false))}<div class="kp-gap">${rows(row("End early", "", `data-do="kleave" data-id="${id}"`), row("Report a problem", "", REPORT, "k-danger"))}</div>` }; };
  V.kend = (id) => { const a = right(id, "feedback"); return a && { bar: "Feedback", back: "#hosting", html: `${center(`How was your time with ${esc(a.who)}?`)}${panel(`<div class="k-hearts" role="group" aria-label="Rating">${[1, 2, 3, 4, 5].map((n) => `<button type="button" data-heart-n="${n}" aria-label="${n} of 5" aria-pressed="false">${HEART}</button>`).join("")}</div>`)}${panel(k("What was good?"), choices("good", ["Friendly", "On time", "Respectful", "Easy to talk to", "I felt safe"], [], 5))}${panel(area("Add a few words (optional)", "words", "", "No phone numbers, emails or links."), '<p class="k-field-error" role="alert" hidden></p>')}<div class="kp-gap">${rows(row("Something felt wrong", "", REPORT, "k-danger"))}</div>${q("You are paid after you both leave feedback.")}`, dock: btn("Send feedback", "primary", `data-do="feedback" data-host data-id="${id}" disabled`) }; };

  /* ------------------------------------ actions ------------------------------------ */
  const error = (t) => { const e = $(".k-field-error", view); e.textContent = t; e.hidden = false; e.scrollIntoView({ block: "center" }); };
  const guest = A.feedback;
  Object.assign(A, {
    kstart0: () => {
      const on = () => { state.host ??= { status: "draft", photos: [], traits: [], about: state.me.about || "", strengths: [], does: [...(state.me.likes || [])], hour: "", langs: [...(state.me.langs || [])], phone: "" }; save(); go(H().status === "draft" ? "k1" : "hosting"); };
      if (state.me?.ready) return on();
      draft.next = "become"; keep();
      state.me ? go("setup") : signUp(() => go("setup"));
    },
    kmain: ({ i }) => { const f = H().photos; f.unshift(...f.splice(+i, 1)); save(); draw(); },
    kdrop: ({ i }) => { H().photos.splice(+i, 1); save(); draw(); },
    knext: ({ n }) => { if (OK["k" + n](H())) go("k" + (+n + 1)); },
    own: ({ list }) => {
      const s = sheet("Add your own", `<label class="k-lab">In a few words<input name="own" maxlength="30" autocomplete="off"><small>30 characters at most</small></label><p class="k-field-error" role="alert" hidden></p>`, btn("Add", "primary", "data-yes"));
      const i = $("[name=own]", s), bad = (t) => { const e = $(".k-field-error", s); e.textContent = t; e.hidden = false; };
      const add = () => { const t = i.value.trim(); if (!t) return; if (contact(t)) return bad("No phone numbers, emails or links."); if (H()[list].includes(t)) return closeSheet(); if (H()[list].length >= MAX[list]) return bad(`You can pick ${MAX[list]}. Take one out first.`); H()[list].push(t); save(); closeSheet(); draw(); };
      $("[data-yes]", s).onclick = add; i.onkeydown = (e) => { if (e.key === "Enter") add(); }; i.focus();
    },
    ksubmit: async () => {
      const b = $('[data-do="ksubmit"]'); if (b.disabled) return; b.disabled = true;
      const why = await talk.apply(H()); b.disabled = false;
      if (why) return error({ robot: "We couldn't check that you're a person. Please try again.", offline: "Not sent. Please check your connection and try again.", phone: "Please check your mobile number in step 5.", contact: "Please take out phone numbers, emails and links from what you wrote.", stopped: "You can't apply right now.", slow: "Too many tries. Please wait an hour and try again." }[why] || "Not sent. Please try again in a minute.");
      Object.assign(H(), { status: H().status === "approved" ? "approved" : "pending", agreed: new Date().toISOString() }); save(); go("hosting");
    },
    kapprove: () => { H().status = "approved"; save(); draw(); },
    koffer: () => {
      const o = draft.offer, f = (n) => $(`[name=${n}]`, view).value.trim();
      Object.assign(o, { title: f("title"), what: f("what"), price: f("price").replace(/[^\d]/g, ""), place: f("place"), map: f("map") }); keep();
      if (o.title.length < 5) return error("Please add a title.");
      if (!o.kind) return error("Please pick what kind it is.");
      if (o.what.length < 20) return error("Please say a little more about what you'll do.");
      if (contact([o.title, o.what, o.place].join(" "))) return error("Please take out phone numbers, emails and links.");
      if (!+o.price) return error("Please add a price per guest.");
      if (!o.place) return error("Please add the name of the place.");
      if (!/^https:\/\/((www\.)?google\.[a-z.]+\/maps|maps\.google\.[a-z.]+|maps\.app\.goo\.gl|goo\.gl\/maps)/i.test(o.map)) return error("Please paste a Google Maps link to the place.");
      if (!$("#kplace").checked) return error("Please confirm it is platonic and at this public place.");
      const was = offer(o.edit), id = was?.id ?? Date.now().toString(36), moved = !was || was.place !== o.place || was.map !== o.map;   // a new place is checked again
      const made = { id, title: o.title, kind: o.kind, pic: pic(o), what: o.what, minutes: +o.mins, max: +o.max, price: +o.price, place: o.place, map: o.map, status: moved ? "checking" : was.status };
      if (was) Object.assign(was, made); else state.offers.unshift(made);
      save(); delete draft.offer; keep(); V.ktab = "Experiences"; location.replace("#kexp/" + id);
    },
    klive0: ({ id }) => { offer(id).status = "online"; state.asks.unshift({ id: "s" + id, sample: true, offer: id, who: "Sample Guest", start: (DAYS.flatMap((d) => slots(d, offer(id).minutes).map((t) => at(d, t)))[0] ?? at(3, "14:00")).toISOString(), guests: 1, note: "Hi! This sounds nice. Is it quiet there in the afternoon?", status: "ask", created: Date.now(), pin: String(1000 + Math.floor(Math.random() * 9000)) }); save(); V.ktab = "Requests"; go("hosting"); },
    kadd: () => { if (draft.offer?.edit) delete draft.offer; keep(); go("knew"); },
    kedit: ({ id }) => {
      const o = offer(id);
      if (busy(id)) return void sheet("You have a plan or a request", `${panel(p("Answer or finish it first. Then you can change this experience, so nobody gets something different from what they booked."))}<div class="kp-gap"></div>`, btn("OK", "primary", "data-x"));
      draft.offer = { ...o, mins: String(o.minutes), max: String(o.max), price: String(o.price), edit: id }; keep(); go("knew");
    },
    kmove: ({ id }) => { const a = ask(id); if (!draft.kmv?.time || !still()) return; delete a.said; a.move = { start: at(draft.kmv.day, draft.kmv.time).toISOString(), by: "host", created: Date.now() }; delete draft.kmv; keep(); save(); location.replace("#kask/" + id); },
    kguestask: ({ id }) => { const a = ask(id); delete a.said; a.move = { start: new Date(+new Date(a.start) + DAY).toISOString(), by: "guest", created: Date.now() }; save(); draw(); },
    hday: ({ d }) => {
      const x = H(), name = WEEK.find((w) => w[0] === +d)[1], now = structuredClone(x.hours[d]?.length ? x.hours[d] : [[600, 840]]);
      const s = sheet(name, `<div data-blocks></div>${ERR}<div class="kp-gap"></div>${k("Use the same hours on")}${choices("same", WEEK.filter((w) => w[0] !== +d).map((w) => w[1].slice(0, 3)), [], 6)}<div class="kp-gap"></div>`, (x.hours[d]?.length ? btn("Not free", "secondary", "data-off") : "") + btn("Save", "primary", "data-yes"));
      const box = $("[data-blocks]", s), read = () => { now.forEach((r, i) => { r[0] = +$(`[name=f${i}]`, s).value; r[1] = +$(`[name=t${i}]`, s).value; }); };
      const show = () => { box.innerHTML = `${now.map((r, i) => `<div class="k-two">${pickTime(i ? "Also from" : "From", `f${i}`, r[0])}${pickTime("To", `t${i}`, r[1])}</div>`).join("")}<div class="k-choices">${now.length < 3 ? btn("+ Add more hours", "secondary k-own", "data-more") : ""}${now.length > 1 ? btn("Take out the last", "secondary k-own", "data-less") : ""}</div>`; };
      const put = (r) => { for (const w of WEEK) if (w[0] === +d || picked("same", s).includes(w[1].slice(0, 3))) x.hours[w[0]] = structuredClone(r); save(); closeSheet(); draw(); };
      box.onclick = (e) => { if (e.target.closest("[data-more]")) { read(); const from = Math.min(now.at(-1)[1] + 60, 1320); now.push([from, Math.min(from + 120, 1380)]); show(); } else if (e.target.closest("[data-less]")) { read(); now.pop(); show(); } };
      $("[data-yes]", s).onclick = () => { read(); const bad = badHours(now); bad ? wrong(s, bad) : put(now.sort((a, b) => a[0] - b[0])); };
      if ($("[data-off]", s)) $("[data-off]", s).onclick = () => put([]);
      show();
    },
    hdate: () => {
      const s = sheet("Add a day", `<label class="k-lab">Date<input type="date" name="date" min="${iso(new Date())}"></label>${choices("what", ["Day off", "Extra hours"], ["Day off"])}<div class="kp-gap" data-extra hidden><div class="k-two">${pickTime("From", "f0", 600)}${pickTime("To", "t0", 840)}</div></div>${ERR}<div class="kp-gap"></div>`, btn("Add", "primary", "data-yes"));
      s.addEventListener("click", () => setTimeout(() => { $("[data-extra]", s).hidden = picked("what", s)[0] !== "Extra hours"; }));
      $("[data-yes]", s).onclick = () => {
        const date = $("[name=date]", s).value, what = picked("what", s)[0], r = [+$("[name=f0]", s).value, +$("[name=t0]", s).value], x = H();
        if (!date || date < iso(new Date())) return wrong(s, "Please pick a date from today.");
        if (!what) return wrong(s, "Please pick a day off or extra hours.");
        const on = new Date(date + "T12:00"), bad = what === "Extra hours" && badHours([...(x.hours[on.getDay()] ?? []), ...x.dates.filter((q) => q.date === date && !q.off).map((q) => [q.from, q.to]), r]);
        if (bad) return wrong(s, bad);
        x.dates = x.dates.filter((q) => q.date !== date || (what === "Extra hours" && !q.off)); x.dates.push(what === "Day off" ? { date, off: true } : { date, from: r[0], to: r[1] }); x.dates.sort((a, b) => a.date.localeCompare(b.date)); save();
        const plan = what === "Day off" && state.asks.some((a) => a.status === "confirmed" && iso(new Date(a.start)) === date);
        if (plan) sheet("You have a plan that day", `${panel(p("The day off is saved. It doesn't cancel the plan you already said yes to. Open Plans to change or cancel it."))}<div class="kp-gap"></div>`, btn("OK", "primary", "data-x")); else closeSheet();
        draw();
      };
    },
    hdrop: ({ i }) => { const s = sheet("Take this day out?", `${panel(p("Your normal week is used again."))}<div class="kp-gap"></div>`, btn("Take it out", "secondary k-danger", "data-yes") + btn("Keep it", "primary", "data-x")); $("[data-yes]", s).onclick = () => { H().dates.splice(+i, 1); save(); closeSheet(); draw(); }; },
    kdown: ({ id }) => {
      const plan = state.asks.some((a) => a.offer === id && ["confirmed", "live"].includes(a.status));
      const s = sheet("Take it down?", `${panel(p(plan ? "You have a plan for this one. Cancel or finish the plan first." : "People can't find or book it any more. Open requests end."))}<div class="kp-gap"></div>`, plan ? btn("OK", "primary", "data-x") : btn("Take it down", "secondary k-danger", "data-yes") + btn("Keep it", "primary", "data-x"));
      if (!plan) $("[data-yes]", s).onclick = () => { offer(id).gone = true; for (const a of state.asks) if (a.offer === id && a.status === "ask") a.status = "expired"; save(); closeSheet(); go("hosting"); };
    },
    kyes: ({ id }) => { ask(id).status = "confirmed"; save(); V.ktab = "Plans"; draw(); },
    kno: ({ id }) => {
      const s = sheet("Decline this request?", `${panel(p("They are told you can't make it, and they are not charged."))}<div class="kp-gap"></div>${k("Why? (optional)")}${choices("why", ["I'm busy then", "Not the right fit", "I feel unsure", "Something else"])}${q("They don't see your reason.")}<div class="kp-gap"></div>`, btn("Decline", "secondary k-danger", "data-yes") + btn("Go back", "primary", "data-x"));
      $("[data-yes]", s).onclick = () => { ask(id).status = "no"; save(); closeSheet(); V.ktab = "Past"; go("hosting"); };
    },
    kcancel: ({ id }) => {
      const s = sheet("Cancel this plan?", `${panel(p(`${esc(ask(id).who)} is told right away and pays nothing.`), q("Cancelling often makes it harder for people to trust you."))}<div class="kp-gap"></div>`, btn("Cancel it", "secondary k-danger", "data-yes") + btn("Keep it", "primary", "data-x"));
      $("[data-yes]", s).onclick = () => { ask(id).status = "cancelled"; save(); closeSheet(); V.ktab = "Past"; go("hosting"); };
    },
    ksay: ({ id }) => { const i = $("[name=kmsg]", view), t = i.value.trim(); if (!t) return; if (contact(t)) { const s = $(".k-talk [role=status]", view); s.textContent = "Phone numbers, emails and links are blocked. Please take them out."; s.classList.add("kp-bad"); return i.focus(); } (ask(id).chat ??= []).push(t); save(); draw(); },
    kbegin: ({ id }) => { const a = ask(id); delete a.move; a.status = "live"; a.liveEnd = Date.now() + offer(a.offer).minutes * 6e4; save(); location.replace("#klive/" + id); },
    kleave: ({ id }) => { const s = sheet("End early?", `${panel(p("You can end at any time."), q(`${esc(ask(id).who)} is told, and gets the money back for the time left.`))}<div class="kp-gap"></div>`, btn("End now", "secondary k-danger", "data-yes") + btn("Stay", "primary", "data-x")); $("[data-yes]", s).onclick = () => { closeSheet(); over(id); }; },
    feedback: (d) => { if (!("host" in d)) return guest(d); if (contact($("[name=words]", view).value)) return error("Please take out phone numbers, emails and links."); const a = ask(d.id); Object.assign(a, { status: "done", rating: $$(".k-hearts .k-on", view).length }); save(); V.ktab = "Past"; go("hosting"); },
  });
  const over = (id) => { ask(id).status = "feedback"; save(); location.replace("#kend/" + id); };

  /* ------------------------------------- wiring ------------------------------------- */
  const ready = () => { const b = $('[data-do="knext"]', view); if (b) b.disabled = !OK["k" + b.dataset.n](H()); };
  document.addEventListener("click", (e) => {
    const im = e.target.closest("[data-pic]"), all = e.target.closest("[data-all-pics]");
    if (draft.offer && (im || all)) { if (im) draft.offer.pic = im.dataset.pic; else draft.offer.allPics = true; keep(); const box = $("[data-pics]", view); if (all) box.innerHTML = pickPic(draft.offer); else for (const b of $$("[data-pic]", box)) b.setAttribute("aria-pressed", b === im); return; }
    const t = e.target.closest("[data-ktab]"); if (t) { V.ktab = t.dataset.ktab; return draw(); }
    const c = e.target.closest(".k-choice"), g = c?.parentElement; if (!g || !view.contains(g)) return;
    const n = g.dataset.name;
    if (LIST[n] && H()) { H()[n] = picked(n); save(); ready(); }
    if (draft.offer && ["kind", "mins", "max"].includes(n)) { if (n !== "kind") for (const x of g.children) x.setAttribute("aria-pressed", x === c); draft.offer[n] = picked(n)[0]; if (n === "kind") $("[data-pics]", view).innerHTML = pickPic(draft.offer); keep(); }
  });
  document.addEventListener("input", (e) => {
    const { name, id, value } = e.target;
    if (["about", "hour"].includes(name) && $("[data-count]", view)) { H()[name] = value; save(); $(`[data-count="${name}"]`).textContent = count(name); ready(); }
    if (name === "phone") { H().phone = value; save(); const d = phone(value), bad = d && !GTA.includes(d.slice(0, 3)), out = $("[data-phone]"); out.hidden = !bad; out.textContent = "Please use a Toronto or GTA mobile number for now."; ready(); }
    if (name === "pin") { const b = $("[data-pin-ok]", view); if (b) b.disabled = value.length !== 4; }
    if (id === "krules") $('[data-do="ksubmit"]').disabled = !e.target.checked;
    if (id === "kagree") { const b = $("[data-agree]", view); b.disabled = !e.target.checked || (b.hasAttribute("data-timed") && !draft.kmv?.time); }
    if (draft.offer && ["title", "what", "price", "place", "map"].includes(name)) { draft.offer[name] = value; keep(); }
  });
  document.addEventListener("keydown", (e) => { if (e.key === "Enter" && e.target.name === "kmsg") $('[data-do="ksay"]').click(); });
  /** Photos are made smaller here, so they fit in this browser. */
  document.addEventListener("change", async (e) => {
    if (!e.target.matches("[data-photos]")) return;
    const note = $("[data-photo-note]"); let bad = 0;
    for (const f of [...e.target.files].slice(0, PHOTOS - H().photos.length)) {
      try {
        const b = await createImageBitmap(f), r = Math.min(1, 720 / Math.max(b.width, b.height)), c = document.createElement("canvas");
        c.width = b.width * r; c.height = b.height * r; c.getContext("2d").drawImage(b, 0, 0, c.width, c.height);
        H().photos.push(c.toDataURL("image/jpeg", 0.8));
        if (!save()) { H().photos.pop(); save(); bad++; }
      } catch { bad++; }
    }
    draw(); if (bad) $("[data-photo-note]").textContent = "One photo could not be added. Please try another one.";
  });
  let timer;
  KP.drawn = (name, id) => {
    clearInterval(timer); if (name !== "klive") return;
    const a = ask(id), paint = () => { const el = $("[data-kclock]"); if (!el) return clearInterval(timer); const s = Math.max(0, Math.round((a.liveEnd - Date.now()) / 1000)); el.textContent = `${Math.floor(s / 3600)}:${String(Math.floor(s / 60) % 60).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`; if (!s) { clearInterval(timer); over(id); } };
    paint(); timer = setInterval(paint, 1000);
  };
})();
