/* Everything after "Choose a time": setup, booking, messages, meeting, feedback and account. One page, one view per #name.
   Bookings and messages go to Jaywhy's Telegram, and the server (kinsppl/data) keeps how each booking is now.
   Payments follow the server: state.pay is "" (off, nothing is charged), "test" or "live". The card is only ever typed on Stripe's page. */
(() => {
  const { PREVIEW, state, save, reset, esc, contact, ICON, btn, sheet, closeSheet, signUp, meBox, signOut, PEOPLE, isBlocked, unblock, talk, forget, recount } = KP;
  const view = document.getElementById("view");
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];

  /* ------------------------------ the experience ------------------------------ */
  const X = { title: "A Curious Afternoon", href: "a-curious-afternoon.html", place: "Starbucks, downtown Toronto", price: 25, minutes: 60, guests: 2 };
  const HOST = "Jaywhy", paying = () => Boolean(state.pay);
  const TIMES = ["10:00", "11:00", "12:00", "13:00", "14:00", "15:00", "16:00", "17:00"];
  const TILE = '<span class="k-host"><img alt="Jaywhy Kim" src="assets/people/jaywhy-kim.jpg"><img alt="Verified" class="k-seal" src="assets/icons/verified-badge.png"></span>';
  const HEART = document.createElement("div"); HEART.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 20.500 4.200 12.800a5 5 0 0 1 7.100-7.100l.7.7.7-.7a5 5 0 0 1 7.100 7.100z"/></svg>';

  /** The usual plan. A guest can change it, and the changed plan goes with the request. */
  const PLAN = [["Meet at a public cafe", "A busy Starbucks in downtown Toronto."], ["Order what you like", "Drinks are on you. No pressure to buy anything else."], ["Talk about anything", "Share stories, ask questions and swap recommendations."], ["Decide what happens next", "If you both want more time, plan another stop together."]];
  const STOPS = 6, HOST_ID = "jaywhy-kim";
  const planList = (list) => panel(k("Your itinerary"), `<ol class="kp-plan">${list.map(([t, s]) => `<li><b>${esc(t)}</b><span class="k-n">${esc(s)}</span></li>`).join("")}</ol>`);

  /* ----------------------------------- dates ----------------------------------- */
  const TZ = "America/Toronto";   // every plan is there, also when the phone is not
  const clock = (d) => d.toLocaleTimeString("en-CA", { timeZone: TZ, hour: "numeric", minute: "2-digit", hour12: true }).replaceAll(".", "");
  const day = (d) => d.toLocaleDateString("en-CA", { timeZone: TZ, weekday: "short", month: "short", day: "numeric" });
  const at = (offset, time) => {
    if (offset == null || !time) return new Date(NaN);
    const [y, mo, d] = new Date().toLocaleDateString("en-CA", { timeZone: TZ }).split("-").map(Number), [h, m] = time.split(":").map(Number), want = Date.UTC(y, mo - 1, d + offset, h, m);
    const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: TZ, hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric" }).formatToParts(want).map((x) => [x.type, +x.value]));
    return new Date(want + (want - Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute)));
  };
  const endOf = (b) => new Date(new Date(b.start).getTime() + ((b.minutes ?? X.minutes) + (b.extra || 0)) * 6e4);
  const when = (b) => { const s = new Date(b.start); return `${day(s)}, ${clock(s)} to ${clock(endOf(b))}`; };
  const newTime = (b, m = b.minutes) => when({ start: b.move.start, minutes: m });
  const money = (n) => `$${n.toFixed(2)} CAD`;
  const DAY = 864e5, free = (b) => !b.fixed && new Date(b.start) - Date.now() >= DAY;   // 24 hours or more before: full refund
  const freeUntil = (b) => { const d = new Date(new Date(b.start) - DAY); return `Free to cancel until ${day(d)}, ${clock(d)}.`; };
  /** Jaywhy has 24 hours to answer, so a time has to be more than 24 hours away. */
  const OPEN_PLAN = ["waiting", "offered", "confirmed", "live"];
  const clash = (start, minutes, skip) => state.bookings.some((b) => b.id !== skip && OPEN_PLAN.includes(b.status) && +start < +endOf(b) && +start + minutes * 6e4 > +new Date(b.start)) || state.busy.some(([s, e]) => !(skip && s === +new Date(get(skip)?.start)) && +start < e && +start + minutes * 6e4 > s);
  const bookable = (d, t, minutes = X.minutes, skip) => at(d, t) - Date.now() > DAY && !clash(at(d, t), minutes, skip), DAYS = [1, 2, 3, 4, 5, 6, 7], dayOn = (d) => TIMES.some((t) => bookable(d, t));
  /** What time alone changes: no answer in 24 hours, a plan nobody started, a time that ran out. Works for bookings and for a host's requests. */
  const sweep = (list, wait, end) => { let changed = false; for (const b of list) { if (b.move && Date.now() > Math.min(+new Date(b.start), b.move.created + DAY)) { delete b.move; b.said = "Nobody answered about the new time, so the time stays the same."; changed = true; } const to = b.status === wait && Date.now() > Math.min(+new Date(b.start), (b.created ?? Date.now()) + DAY) ? "expired" : b.status === "offered" && Date.now() > b.created + DAY ? "expired" : b.status === "confirmed" && Date.now() > end(b) ? "missed" : b.status === "live" && Date.now() > b.liveEnd ? "feedback" : ""; if (to) { b.status = to; changed = true; } } if (changed) save(); };

  /* ----------------------------------- parts ----------------------------------- */
  const panel = (...x) => `<div class="k-panel">${x.join("")}</div>`;
  const h = (t) => `<h2>${t}</h2>`, k = (t) => `<h3 class="k-k">${t}</h3>`, p = (t) => `<p class="k-b">${t}</p>`, q = (t) => `<p class="k-q">${t}</p>`;
  const center = (t, s) => `<div class="k-center kp-top"><h2>${t}</h2>${s ? q(s) : ""}</div>`;
  const row = (t, v = "", attrs = "", c = "") => `<button type="button" class="k-row k-tap ${c}" ${attrs}><span class="k-t">${t}</span>${v ? `<small>${v}</small>` : ""}</button>`;
  const rows = (...x) => `<div class="k-rows">${x.join("")}</div>`;
  const choice = (t, on, attrs = "", off = false) => `<button type="button" class="k-btn k-secondary k-choice k-tap" aria-pressed="${on}" ${off ? "disabled" : ""} ${attrs}><span class="k-t">${t}</span></button>`;
  const choices = (name, list, on = [], many = false) => `<div class="k-choices" data-name="${name}" ${many ? `data-many="${many}"` : ""}>${list.map((t) => choice(esc(t), on.includes(t), `data-v="${esc(t)}"`)).join("")}</div>`;
  const picked = (name, r = document) => $$(`[data-name="${name}"] [aria-pressed="true"]`, r).map((b) => b.dataset.v);
  const area = (label, name, value = "", hint = "", max = 300) => `<label class="k-lab">${label}<textarea name="${name}" maxlength="${max}">${esc(value)}</textarea>${hint ? `<small>${hint}</small>` : ""}</label>`;
  const input = (label, name, value, attrs = "") => `<label class="k-lab">${label}<input name="${name}" value="${esc(value)}" ${attrs}></label>`;
  const TAG = { waiting: ["Waiting for Jaywhy", "wait"], offered: ["Jaywhy sent a price", "wait"], confirmed: ["Confirmed", "good"], live: ["You are together", "good"], feedback: ["Feedback needed", "wait"], done: ["Done", ""], cancelled: ["Cancelled", ""], declined: ["Declined", "bad"], expired: ["No answer in time", ""], missed: ["Not started", ""] };
  const tag = (s) => `<span class="k-tag ${TAG[s][1] ? "k-" + TAG[s][1] : ""}">${TAG[s][0]}</span>`;
  const booking = (b, extra = "", status = true) => `${status ? `<div class="kp-tag">${tag(b.status)}</div>` : ""}<div class="k-booking">${TILE}<div><b>${esc(b.title ?? X.title)}</b><span class="k-n">with ${HOST} Kim</span></div></div><ul class="k-facts"><li>${ICON.cal}${when(b)}</li><li>${ICON.pin}${esc(b.place ?? X.place)}</li><li>${ICON.people}${b.guests} ${b.guests > 1 ? "guests" : "guest"}</li>${extra}</ul>`;
  const hold = (b) => (b.status === "offered" ? "" : `<li>${ICON.card}${b.total == null ? `${HOST} sends a price with his answer` : `${money(b.total)}${{ held: " on hold, not charged", charged: " paid", kept: " paid", returning: b.got === "hold" ? ", not charged" : ", refund on its way", returned: b.got === "hold" ? ", not charged" : " refunded" }[b.pay] ?? ", not charged"}`}</li>`);
  /** What is done and what is left of a profile. Gone when everything is done. Each part is [name, done, page]. */
  const progress = (title, parts) => { const n = parts.filter((x) => x[1]).length, all = parts.length; return n === all ? "" : panel(`<div class="kp-done"><h3 class="k-k">${title}</h3><small class="k-n">${n} of ${all} done</small></div><div class="kp-track" aria-hidden="true"><i style="width:${(n / all) * 100}%"></i></div><div class="kp-tags">${parts.map(([t, on, to]) => (on ? `<span class="k-tag k-good">${t}<span class="sr-only">, done</span></span>` : `<button type="button" class="k-btn k-secondary k-own k-tap" data-go="${to}"><span class="k-t">${t}</span></button>`)).join("")}</div>`); };
  const REPORT = 'data-href="contact.html?topic=safety"';
  const preview = (t = "Preview: nothing is sent or charged.") => (PREVIEW ? `<p class="k-q k-center kp-preview">${t}</p>` : "");
  const unpaid = (b) => { const t = b?.pay || (b && b.total == null && paying()) ? "" : !paying() ? "Payments aren't open yet. No card is asked for and nothing is charged." : ""; return (t ? `<p class="k-q k-center kp-preview">${t}</p>` : "") + (state.pay === "test" ? '<p class="k-q k-center kp-preview">Test mode: no real money moves.</p>' : ""); };
  const ROBOT = "We couldn't check that you're a person. Please try again.";
  const WHY = { robot: ROBOT, signin: "Please sign out, sign in again, and try once more.", offline: "Not sent. Please check your connection and try again.", taken: "Someone just took that time. Please pick another one.", time: "That time is too soon now. Please pick another one.", contact: "Phone numbers, emails and links are blocked. Please take them out.", slow: "That's a lot of tries. Please wait an hour and try again.", stopped: `${HOST} isn't taking requests from you.`, late: "This booking has changed. It now shows how it is.", early: "You can start up to 1 hour before your time.", pin: `That isn't ${HOST}'s PIN. Please look again.`, stripe: "The payment page didn't open. You were not charged. Please try again in a minute.", moment: "One moment, your payment is moving. Please try again.", pay: "This has a price now. Please open it again to pay.", bad: "Something is missing. Please check and try again." };
  /** Runs one booking action: the button is off meanwhile, and a problem is said where you are. */
  let busy = false;
  const run = async (id, act, more, root = view) => {
    if (busy) return false; busy = true;
    const why = await talk.act(id, act, more).finally(() => (busy = false)); if (!why) return true;
    if (root === view && why === "late") { draw(); }
    say(WHY[why] ?? WHY.offline, root); return false;
  };
  const say = (text, root = view) => { let e = $(".kp-say", root); if (!e) { e = document.createElement("p"); e.className = "k-q k-center kp-bad kp-say"; e.setAttribute("role", "alert"); ($(".k-page", root) ?? $(".kp-gap", root) ?? root).append(e); } e.textContent = text; e.scrollIntoView({ block: "center" }); };
  const get = (id) => state.bookings.find((b) => b.id === id);
  /** The booking, only when this screen is right for it. If not, its own page opens instead (an old link, or the Back button). */
  const is = (id, ...status) => { const b = get(id); if (b && !status.includes(b.status)) { location.replace("#booking/" + id); return null; } return b; };
  const both = (id) => get(id) ?? state.asks.find((a) => a.id === id);
  const go = (to) => { if (location.hash === "#" + to) draw(); else location.hash = to; };
  const draft = (() => { try { return JSON.parse(sessionStorage.getItem("kp_draft")) || {}; } catch { return {}; } })();
  const keep = () => { try { sessionStorage.setItem("kp_draft", JSON.stringify(draft)); } catch { /* this page only */ } };

  /* --------------------------- pick a day and a time --------------------------- */
  let W;   // what is being picked now: o keeps the answer, times(day) lists the free start times
  const guestTimes = (minutes, skip) => (d) => TIMES.filter((t) => bookable(d, t, minutes, skip));
  const whenHtml = () => {
    const { o, times } = W, ok = DAYS.filter((d) => times(d).length);
    if (!ok.includes(o.day)) o.day = ok[0]; if (!ok.length || !times(o.day).includes(o.time)) delete o.time;
    if (!ok.length) return panel(k("No free times"), p("Nothing is free in the next 7 days. Please look again tomorrow."));
    return `${panel(k("Day"), `<div class="k-choices" data-name="wday">${DAYS.map((d) => choice(day(at(d, "12:00")), d === o.day, `data-v="${d}"`, !ok.includes(d))).join("")}</div>`)}${panel(k("Start"), `<div class="k-choices" data-name="wtime">${times(o.day).map((t) => choice(clock(at(o.day, t)), t === o.time, `data-v="${t}"`)).join("")}</div>`)}`;
  };
  const pickWhen = (o, times) => { W = { o, times }; return `<div data-when>${whenHtml()}</div>`; };
  const again = () => { const x = $("[data-when]", view); if (x) x.innerHTML = whenHtml(); const b = $("[data-timed]", view); if (b) b.disabled = !W.o.time || (b.hasAttribute("data-agree") && !$("#kagree").checked); keep(); };
  /** The time can pass while the page is open, so it is checked again when sending. */
  const still = () => { const yes = W.times(W.o.day).includes(W.o.time); if (!yes) again(); return yes; };

  /* ----------------------------------- views ----------------------------------- */
  /** The chat itself, and why you can or can't write now. */
  const mayWrite = () => !state.stopped && state.left !== 0;
  const chatNote = () => (state.stopped ? "This chat is closed." : state.left === null ? "" : state.left > 0 ? `You can send ${state.left} ${state.left > 1 ? "messages" : "message"} before ${HOST} replies.` : `You sent 3 messages. You can write again when ${HOST} replies.`);
  const bubbles = () => `<div class="k-talk kp-gap"><p>Keep chats here and meet only in public places. Phone numbers, emails and links are blocked. ${HOST} reads and answers in Telegram. <a href="privacy.html#messages">Privacy Policy</a></p>${state.chat.map((m) => `<div class="k-msg${m.by === "guest" ? " k-me" : ""}"><span class="sr-only">${m.by === "guest" ? "You" : HOST}: </span>${esc(m.text)}</div>`).join("")}<p role="status">${chatNote()}</p></div>`;
  const chatBox = () => { const i = $("[name=msg]", view), on = mayWrite(); if (!i) return; i.disabled = !on; $('[data-do="say"]', view).disabled = !on; i.placeholder = on ? "Message" : state.stopped ? "Closed" : `Waiting for ${HOST}`; };
  const V = {
    /* ---- setup ---- */
    setup: () => ({ bar: state.me.ready ? "Edit profile" : "Welcome", back: state.me.ready ? "#profile" : "./", html: `${steps(1)}${panel(`<div class="k-two">${input("First name", "first", state.me.first, 'autocomplete="given-name"')}${input("Last name", "last", state.me.last, 'autocomplete="family-name"')}</div>${state.me.ready ? "" : input("Date of birth", "dob", "", `type="date" max="${new Date().toLocaleDateString("en-CA")}" autocomplete="bday"`)}${input("City", "city", state.me.city ?? "Toronto", 'autocomplete="address-level2"')}<p class="k-field-error" role="alert" hidden></p>`, q(`Others see your first name, the first letter of your last name, and your city.${state.me.ready ? "" : " Your date of birth stays private."}`))}`, dock: btn("Next", "primary", 'data-do="setup1"') }),
    setup2: () => ({ bar: "What are you into?", back: "#setup", html: `${steps(2)}${panel(k("Languages you can chat in"), choices("langs", ["English", "Korean", "French", "Spanish", "Mandarin", "Cantonese", "Hindi", "Punjabi", "Tamil", "Arabic", "Persian"], state.me.langs ?? ["English"], 9))}${panel(k("Things you like doing"), choices("likes", ["Coffee and chat", "Walks", "Language practice", "Board games", "Museums"], state.me.likes ?? [], 5))}`, dock: btn("Next", "primary", 'data-do="setup2"') }),
    setup3: () => ({ bar: "Say hello", back: "#setup2", html: `${steps(3)}${panel(area("About you", "about", state.me.about, "Kinspeople read this before they answer you. No phone numbers, emails or links."), '<p class="k-field-error" role="alert" hidden></p>')}`, dock: btn("Skip", "secondary", 'data-do="finish"') + btn("Finish", "primary", 'data-do="setup3"') }),

    /* ---- booking ---- */
    plan: (from) => {
      const o = (draft.edit ??= structuredClone(draft.plan ?? PLAN)), back = from ? "#request" : X.href;
      const tool = (icon, act, i, label, off) => `<button type="button" class="k-btn k-secondary k-round k-tap" data-do="${act}" data-i="${i}" aria-label="${label}" ${off ? "disabled" : ""}>${ICON[icon]}</button>`;
      return { bar: "Edit itinerary", back, html: `${q("Every stop has to be a public place. Jaywhy can say yes or suggest something else.")}<div class="kp-gap">${o.map(([t, s], i) => panel(`<div class="kp-stop"><h3 class="k-k">Stop ${i + 1}</h3>${tool("up", "stopup", i, `Move stop ${i + 1} up`, !i)}${tool("down", "stopdown", i, `Move stop ${i + 1} down`, i === o.length - 1)}${tool("x", "stopdrop", i, `Remove stop ${i + 1}`, o.length === 1)}</div>`, input("Name", `pt${i}`, t, 'maxlength="60"'), area("What you'll do", `ps${i}`, s, "", 200))).join("")}</div><p class="k-field-error" role="alert" hidden></p><div class="kp-gap">${rows(o.length < STOPS ? row("Add a stop", "", 'data-do="stopadd"') : "", row("Go back to the usual plan", "", 'data-do="stopreset"'))}</div>`, dock: btn("Save and choose a time", "primary", 'data-do="stopsave"') };
    },
    request: () => {
      if (!dayOn(draft.day)) draft.day = DAYS.find(dayOn); if (draft.time && !bookable(draft.day, draft.time)) delete draft.time;
      const d = draft.day, g = (draft.guests ??= 1);
      return { bar: "Choose a time", back: X.href, html: `${panel(k("Day"), `<div class="k-choices" data-name="day">${DAYS.map((i) => choice(day(at(i, "12:00")), i === d, `data-v="${i}"`, !dayOn(i))).join("")}</div>`, q(`Book 1 to 7 days ahead, so ${HOST} has time to answer. All times are Toronto time.`))}${panel(k("Start"), `<div class="k-choices" data-name="time">${TIMES.map((t) => choice(clock(at(d, t)), t === draft.time, `data-v="${t}"`, !bookable(d, t))).join("")}</div>`, `<p class="k-q" data-ends>${ends()}</p>`)}${panel(k("Guests"), choices("guests", ["1", "2"], [String(g)]))}<div class="kp-gap">${rows(row("Itinerary", draft.plan ? "Your own" : "The usual plan", 'data-go="plan/request"'))}</div>${panel(area(`Note for ${HOST} (optional)`, "note", draft.note, "No phone numbers, emails or links."), '<p class="k-field-error" role="alert" hidden></p>')}`, dock: `<div class="k-cost">Total<b data-total>$${X.price * g} <small>CAD</small></b></div>${btn(paying() ? "Review and pay" : "Review", "primary", `data-do="review" ${draft.time ? "" : "disabled"}`)}` };
    },
    pay: () => {
      if (!draft.time || !bookable(draft.day, draft.time)) return go("request");
      const b = { start: at(draft.day, draft.time), guests: draft.guests, total: X.price * draft.guests };
      return { bar: paying() ? "Review and pay" : "Review", back: "#request", html: `${panel(booking(b, `<li class="k-sum k-total"><span>Total</span><span>${money(b.total)}</span></li>`, false))}${draft.plan ? planList(draft.plan) : ""}${draft.note ? panel(k("Your note"), p(esc(draft.note))) : ""}${panel(...(paying() ? [k("You pay only if he says yes"), p(`Your card is held now. ${HOST} has 24 hours to answer. You are charged when he says yes. If he says no or doesn't answer, the hold ends and you pay nothing.`), q(`${freeUntil(b)} After that, there is no refund.`)] : [k("You pay nothing now"), p(`Payments aren't open yet, so no card is asked for. ${HOST} has 24 hours to say yes or no.`), q("If your plans change, please cancel early so someone else can have the time.")]))}<label class="k-check kp-gap"><input type="checkbox" id="agree"><span>I agree to the <a href="terms.html">Terms</a> and <a href="community-guidelines.html">Community Guidelines</a>, and will meet only at this public place.</span></label>${state.pay === "test" ? unpaid() : ""}`, dock: btn(paying() ? "Continue to payment" : "Send request", "primary", 'data-do="send" disabled') };
    },
    /** Back from Stripe. The server asks Stripe whether the card went through. */
    paid: (id) => ({ bar: "Payment", back: "#bookings", html: `${center("Checking your payment", "This takes a few seconds.")}<p class="k-q k-center" role="status"></p>` }),
    sent: (id) => { const b = is(id, "waiting"); return b && { bar: "Request sent", back: "#bookings", html: `${center(`${HOST} has 24 hours to reply`, b.custom ? "You'll see his answer and his price in Bookings. You decide after that." : "You'll see his answer here and in Bookings.")}${panel(booking(b, hold(b)))}${unpaid(b)}`, dock: btn("See my bookings", "primary", 'data-go="bookings"') }; },
    accepted: (id) => { const b = is(id, "confirmed"); return b && { bar: "Confirmed", back: "#bookings", html: `${center(`${HOST} said yes!`, `See you on ${day(new Date(b.start))} at ${clock(new Date(b.start))}.`)}${panel(booking(b, hold(b)))}${unpaid(b)}`, dock: btn(`Message ${HOST}`, "secondary", 'data-go="chat"') + btn("View booking", "primary", `data-go="booking/${b.id}"`) }; },
    bookings: () => {
      const tabs = { Upcoming: ["waiting", "offered", "confirmed", "live", "feedback"], Past: ["done", "missed"], Cancelled: ["cancelled", "declined", "expired"] }, t = (V.tab ??= "Upcoming");
      const list = state.bookings.filter((b) => tabs[t].includes(b.status));
      return { bar: "Bookings", back: "./", html: `<div class="k-tabs">${Object.keys(tabs).map((x) => `<button type="button" data-tab="${x}" aria-pressed="${x === t}">${x}</button>`).join("")}</div><div class="kp-gap">${list.map((b) => `<button type="button" class="k-panel kp-open" data-go="booking/${b.id}">${booking(b)}</button>`).join("") || panel(center(t === "Upcoming" ? "No plans yet" : "Nothing here", t === "Upcoming" ? "When you book something, it shows up here." : ""))}</div>`, dock: list.length && t === "Upcoming" ? "" : btn("Find something to do", "primary", 'data-href="./"') };
    },
    booking: (id) => {
      const b = get(id); if (!b) return;
      const on = b.status === "confirmed", open = on || b.status === "waiting";
      if (b.hv > (state.looked[id] ?? 0)) { state.looked[id] = b.hv; save(); setTimeout(recount); }   // you have seen his answer
      const paid = `You paid ${money(b.total ?? 0)}.`, mine = b.move?.by === "guest"; let told = { offered: [`${HOST} can do it for ${money(b.total ?? 0)}`, "If you accept, your card is held, not charged. You have 24 hours to answer."], waiting: [`${HOST} has 24 hours to answer`, "You can cancel for free until he says yes."], confirmed: [free(b) ? "You can still cancel for free" : "It is too late to cancel for free", free(b) ? freeUntil(b) : `${b.fixed ? "You asked for a new time less than 24 hours before the old one. " : ""}There is no refund if you cancel or don't come.`], cancelled: b.late ? ["You cancelled less than 24 hours before", paid] : ["You cancelled", "You were not charged."], declined: [`${HOST} can't make it`, "You were not charged. You can pick another time."], expired: b.custom && b.total != null ? ["This price has ended", "You didn't answer in 24 hours. You were not charged."] : [`${HOST} didn't answer in 24 hours`, "You were not charged. You can pick another time."], missed: ["This time has passed", "Nobody started it with a PIN. If something went wrong, tell us below."], done: ["Thanks for your feedback", `${HOST} can read it now.`] }[b.status];
      const cash = b.pay && b.pay !== "", back = b.got === "hold" ? "The hold on your card ends. You pay nothing. Your bank may show it for a few more days." : `Your ${money(b.total ?? 0)} is on its way back to your card. Banks usually take 5 to 10 business days.`;
      if (told && cash) told = { waiting: told, confirmed: told, cancelled: b.by === "taken" ? ["Someone just took that time", `${back} You can pick another time.`] : b.by === "host" ? [`${HOST} had to cancel`, `Sorry about that. ${back}`] : b.pay === "kept" ? told : ["You cancelled", back], declined: [told[0], `${back} You can pick another time.`], expired: [told[0], `${back} You can pick another time.`], missed: ["This time has passed", b.got ? back : told[1]] }[b.status] ?? told;
      else if (told) told = { offered: [told[0], paying() && b.total ? "You pay when you accept, and that confirms it. Full refund if you cancel 24 hours or more before. You have 24 hours to answer." : "Nothing is charged now. You have 24 hours to answer."], waiting: [told[0], "You can cancel at any time."], confirmed: ["You can still cancel", free(b) ? "Please do it early, so someone else can have the time." : `It's soon. Please cancel only if you have to, and write to ${HOST}.`], cancelled: [b.by === "host" ? `${HOST} had to cancel` : "You cancelled", b.by === "host" ? "Sorry about that. You can pick another time." : "Nothing was charged."], declined: [told[0], "You can pick another time."], expired: [told[0], "Nothing was charged. You can pick another time."] }[b.status] ?? told;
      return { bar: "Booking", back: "#bookings", html: `${panel(booking(b, open ? hold(b) : ""))}${b.move ? panel(k(mine ? "You asked for a new time" : `${HOST} asks for a new time`), p(newTime(b)), q(mine ? "Your time stays the same until he says yes." : "Your time stays the same unless you say yes.")) : b.said ? panel(p(b.said)) : ""}${told ? panel(k(told[0]), p(told[1])) : ""}${b.plan ? planList(b.plan) : ""}${b.note ? panel(k(b.custom ? "What you want to do" : "Your note"), p(esc(b.note))) : ""}<div class="kp-gap">${rows(row(`Message ${HOST}`, "", 'data-go="chat"'), !open ? "" : mine ? row("Take back the new time", "", `data-do="moveno" data-id="${b.id}"`) : b.move ? "" : row("Change the time", "", `data-go="change/${b.id}"`), open ? row(on ? "Cancel booking" : "Cancel request", "", `data-do="cancel" data-id="${b.id}"`, "k-danger") : "", row("Report a problem", "", REPORT, "k-danger"))}</div>${open || b.status === "offered" ? unpaid(b) : ""}`, dock: b.status === "offered" ? btn("Decline", "secondary", `data-do="offerno" data-id="${b.id}"`) + btn(paying() && b.total ? "Accept and pay" : "Accept", "primary", `data-do="offeryes" data-id="${b.id}"`) : b.move && !mine ? btn("Keep the old time", "secondary", `data-do="moveno" data-id="${b.id}"`) + btn("Accept", "primary", `data-do="moveyes" data-id="${b.id}"`) : on ? btn("Start when you meet", "primary", `data-go="start/${b.id}"`) : b.status === "live" ? btn("Back to your time", "primary", `data-go="live/${b.id}"`) : b.status === "feedback" ? btn("Leave feedback", "primary", `data-go="end/${b.id}"`) : open ? "" : btn("Book again", "primary", `data-go="${b.custom ? "create" : "request"}"`) };
    },

    change: (id) => {
      const b = is(id, "waiting", "confirmed"); if (!b) return b; if (b.move) return location.replace("#booking/" + id), null;
      if (draft.mv?.id !== id) draft.mv = { id };
      return { bar: "Change the time", back: `#booking/${id}`, html: `${panel(k("Your time now"), p(when(b)))}${pickWhen(draft.mv, guestTimes(b.minutes ?? X.minutes, id))}${panel(p(b.status === "waiting" ? `${HOST} hasn't answered yet, so your request simply gets the new time. He has 24 hours again.` : `${HOST} has to say yes. Until then, your time stays the same. The price doesn't change.`), b.pay && b.status === "confirmed" && !free(b) ? q("It is less than 24 hours before your time. You can still ask, but there is no refund if you cancel later.") : "")}`, dock: btn(b.status === "waiting" ? "Change my request" : `Ask ${HOST}`, "primary", `data-do="change" data-timed data-id="${id}" ${draft.mv.time ? "" : "disabled"}`) };
    },
    create: () => {
      const o = (draft.mk ??= {}); o.mins ??= "60"; o.guests ??= "1";
      return { bar: "Create your own", back: "./", html: `${panel(input("Name", "mktitle", o.title, 'maxlength="60" placeholder="Sketching by the lake"'), area("What do you want to do?", "mkwhat", o.what, "No phone numbers, emails or links."))}${panel(input("Where? A public place", "mkplace", o.place, 'maxlength="60" placeholder="High Park, by the main gate"'), q("A cafe, library, museum or park. Never a home, hotel or other private place. We check it before you meet."))}${panel(k("How long?"), `<div class="k-choices" data-name="mkmins">${[60, 90, 120, 180].map((m) => choice(m % 60 ? `${Math.floor(m / 60)} hr ${m % 60} min` : `${m / 60} hr`, +o.mins === m, `data-v="${m}"`)).join("")}</div>`, '<div class="kp-gap"></div>', k("Guests"), choices("mkguests", ["1", "2"], [o.guests]))}${pickWhen(o, guestTimes(+o.mins))}${panel(k("Who you go with"), `<div class="k-booking">${TILE}<div><b>${HOST} Kim</b><span class="k-n">English, Korean</span></div></div>`)}${panel(k("Asking is free"), p(`${HOST} has 24 hours to answer, and sends you a price. You then say yes or no.`))}<label class="k-check kp-gap"><input type="checkbox" id="agree"><span>I agree to the <a href="terms.html">Terms</a> and <a href="community-guidelines.html">Community Guidelines</a>, and will meet only at this public place.</span></label><p class="k-field-error" role="alert" hidden></p>${unpaid()}`, dock: btn("Send request", "primary", 'data-do="mksend"') };
    },

    /* ---- the day ---- */
    start: (id) => { const b = is(id, "confirmed"); return b && { bar: "Start", back: `#booking/${id}`, html: `${center(`Swap PINs with ${HOST}`, "It proves you met the right person. No PIN, no start.")}${panel(`<h3 class="k-k k-center">Show ${HOST} your PIN</h3><div class="k-pin" role="img" aria-label="Your PIN is ${b.pin.split("").join(" ")}">${[...b.pin].map((n) => `<i>${n}</i>`).join("")}</div><p class="k-q k-center">Show it in person. Don't send it in chat.</p>`)}${panel(`<label><span class="k-k kp-lab k-center">Type the PIN ${HOST} shows you</span><input class="kp-pin" name="pin" inputmode="numeric" autocomplete="off" maxlength="4" aria-label="${HOST}'s PIN"></label>`)}`, dock: btn("Start our time", "primary", `data-do="begin" data-id="${id}" disabled`) }; },
    live: (id) => { const b = is(id, "live"); return b && { bar: `With ${HOST}`, back: `#booking/${id}`, html: `<div class="k-center kp-top"><div class="k-clock" data-clock></div>${q(`left, until ${clock(new Date(b.liveEnd))}`)}</div>${panel(booking(b, "", false))}<div class="kp-gap">${rows(row("Ask for more time", b.asked ? `Asked for ${b.asked}` : "", `data-do="more" data-id="${id}"`), row("Leave early", "", `data-do="leave" data-id="${id}"`), row("Report a problem", "", REPORT, "k-danger"))}</div>` }; },
    end: (id) => { const b = is(id, "feedback"); return b && { bar: "Feedback", back: "#bookings", html: `${center(`How was your time with ${HOST}?`)}${panel(`<div class="k-hearts" role="group" aria-label="Rating">${[1, 2, 3, 4, 5].map((n) => `<button type="button" data-heart-n="${n}" aria-label="${n} of 5" aria-pressed="false">${HEART.innerHTML}</button>`).join("")}</div>`)}${panel(k("What was good?"), choices("good", ["Friendly", "Easy to talk to", "On time", "I felt safe", "Matched the description", "Great place"], [], 6))}${panel(area("Add a few words (optional)", "words", "", `${HOST} and others can read this. No phone numbers, emails or links.`), '<p class="k-field-error" role="alert" hidden></p>')}<div class="kp-gap">${rows(row("Something felt wrong", "", REPORT, "k-danger"))}</div>`, dock: btn("Send feedback", "primary", `data-do="feedback" data-id="${id}" disabled`) }; },

    /* ---- messages ---- */
    messages: () => ({ bar: "Messages", back: "./", html: state.chat.length ? rows(`<button type="button" class="k-row kp-who k-tap" data-go="chat"><span class="k-booking">${TILE}<span><b>${HOST} Kim</b><span class="k-n">${talk.unread() ? "New: " : ""}${esc(state.chat.at(-1).text.slice(0, 60))}</span></span></span>${ICON.next}</button>`) : panel(center("No messages yet", "Write to a Kinsperson from their profile.")), dock: state.chat.length ? "" : btn("Find a Kinsperson", "primary", 'data-href="./?tab=people"') }),
    chat: () => ({ bar: `${HOST} Kim`, back: "#messages", html: `<a class="k-row kp-who k-tap" href="jaywhy-kim.html"><span class="k-booking">${TILE}<span><b>${HOST} Kim</b><span class="k-n">See his profile</span></span></span>${ICON.next}</a>${bubbles()}`, dock: `<input class="k-write" name="msg" maxlength="500" autocomplete="off" aria-label="Message"><button type="button" class="k-btn k-primary k-round k-tap kp-send" data-do="say" aria-label="Send">${ICON.send}</button>` }),

    /* ---- you ---- */
    profile: () => { const m = state.me; return { bar: "Profile", back: "./", html: `${KP.hostProgress?.() || progress("Finish your profile", [["Name and city", Boolean(m.first && m.city), "setup"], ["Languages", Boolean(m.langs?.length), "setup2"], ["Likes", Boolean(m.likes?.length), "setup2"], ["About you", Boolean(m.about), "setup3"]])}${panel(`<div class="k-center"><span class="k-finder kp-face">${ICON.person}</span><h2>${esc(m.first || "You")} ${esc((m.last || "").slice(0, 1))}${m.last ? "." : ""}</h2>${q(esc(m.city || "Toronto"))}<div class="kp-gap">${btn("Edit profile", "secondary", 'data-go="setup"')}</div></div>`)}${panel(k("About me"), p(esc(m.about) || "Add a few words, so Kinspeople know who is writing."))}${panel(k("Languages"), p(esc((m.langs || []).join(", ")) || "Not added yet"))}${panel(k("Likes doing"), p(esc((m.likes || []).join(", ")) || "Not added yet"))}<div class="kp-gap">${rows(row("Account settings", "", 'data-go="account"'))}</div>${q("Only Kinspeople you write to can see your profile.")}` }; },
    saved: () => {
      const read = (key, f) => { try { return JSON.parse(localStorage.getItem(key)) ?? f; } catch { return f; } };
      const lists = read("kp_wishlists_v2", { lists: [] }).lists ?? [], kin = read("kp_saved", []), has = (key) => lists.some((l) => l.items.includes(key));
      const item = (href, img, t, s) => `<a class="k-row kp-who k-tap" href="${href}"><span class="k-booking"><span class="k-host"><img alt="" src="assets/${img}"></span><span><b>${t}</b><span class="k-n">${s}</span></span></span>${ICON.next}</a>`;
      const all = [has("exp:revival") && item("listing.html", "artwork/revival-featured.jpg", "Revival", "The Surrender Room, free"), has("exp:a-curious-afternoon") && item(X.href, "images/place-cafe.jpg", X.title, "1 hr, Starbucks"), has("act:english-conversation-practice") && item("jaywhy-kim.html#activities", "artwork/cat-08.jpg", "English conversation practice", "1 hr, Mel Lastman Square"), has("act:north-york-game-night") && item("jaywhy-kim.html#activities", "artwork/cat-02.jpg", "Board game night in North York", "2 hr, Mel Lastman Square"), (kin.includes("jaywhy-kim") || has("kin:jaywhy-kim")) && item("jaywhy-kim.html", "people/jaywhy-kim.jpg", "Jaywhy Kim", "A patient listener")].filter(Boolean);
      return { bar: "Saved", back: "./", html: all.length ? rows(...all) : panel(center("Nothing saved yet", "Tap a heart to keep something here.")), dock: all.length ? "" : btn("Find something to do", "primary", 'data-href="./"') };
    },
    blocked: () => ({ bar: "Blocked people", back: "#account", html: state.blocked.length ? `${rows(...state.blocked.map((x) => row(PEOPLE[x], "Unblock", `data-do="unblock" data-who="${x}"`)))}${q("They can't message you, and you don't see them on Home.")}` : panel(center("Nobody is blocked", "To block someone, open their page and tap Report or block.")) }),
    account: () => ({ bar: "Account settings", back: "#profile", html: `${h("Safety and help")}${rows(row("Help and safety", "", 'data-href="safety.html"'), row("Contact us", "", 'data-href="contact.html"'), row("Terms", "", 'data-href="terms.html"'), row("Privacy Policy", "", 'data-href="privacy.html"'))}${h("Your account")}${rows(row("Blocked people", state.blocked.length ? String(state.blocked.length) : "None", 'data-go="blocked"'), row("Sign out", "", 'data-do="out"'), row("Delete account", "", 'data-do="delete"', "k-danger"))}${q(`Your profile is saved in your account. A request shares it with ${HOST}.`)}` }),
  };
  const steps = (n) => `<div class="k-steps" role="img" aria-label="Step ${n} of 3">${[1, 2, 3].map((i) => `<i class="${i <= n ? "k-on" : ""}"></i>`).join("")}</div>`;
  const ends = () => (draft.time ? `Ends at ${clock(new Date(at(draft.day, draft.time).getTime() + X.minutes * 6e4))}.` : "Pick a start time.");
  const OPEN = ["request", "become", "create", "plan"];   // you can look at these without an account

  /** When enough is picked, the rest of the list is off, so a tap never does nothing. */
  const full = (g) => { const n = $$('[aria-pressed="true"]', g).length >= +g.dataset.many; for (const c of $$(".k-choice", g)) c.disabled = n && c.getAttribute("aria-pressed") !== "true"; };

  let shown = "";
  function draw() {
    const [name, id] = (location.hash.slice(1) || "bookings").split("/");
    if (!V[name] || name === "tab") return go("bookings");
    if (state.me && !state.me.ready && !OPEN.includes(name) && !/^setup/.test(name)) { draft.next = location.hash.slice(1) || "bookings"; keep(); return location.replace("#setup"); }
    if (!state.me && !OPEN.includes(name)) { document.title = "Sign in | Kinsppl"; view.innerHTML = frame({ bar: "Kinsppl", back: "./", html: panel(center("Sign in to see this", "It takes less than a minute.")), dock: btn("Sign up or sign in", "primary", 'data-do="signin"') }); return; }
    sweep(state.bookings, "waiting", endOf);
    const v = ["request", "pay", "create", "chat", "plan", "change"].includes(name) && isBlocked(HOST_ID) ? { bar: `${HOST} is blocked`, back: name === "chat" ? "#messages" : "./", html: panel(center(`You blocked ${HOST}`, "You can't message or book him.")), dock: btn(`Unblock ${HOST}`, "primary", `data-do="unblock" data-who="${HOST_ID}"`) } : V[name](id);
    if (v === null) return;
    if (!v) return location.hash.slice(1).split("/")[0] === name ? go("bookings") : undefined;
    view.innerHTML = frame(v);
    document.title = `${v.bar} | Kinsppl`;
    scrollTo({ top: 0, behavior: "instant" });
    $$("[data-many]", view).forEach(full);
    if (name === "live") tick();
    if (name === "paid") A.paid(id);
    talk.open = name === "chat" && Boolean(state.me?.ready) && !isBlocked(HOST_ID);
    if (talk.open) { chatBox(); seen(); talk.load(); }
    talk.near = ["bookings", "booking", "sent"].includes(name);
    if (name !== shown) { shown = name; if (talk.near) talk.load(); if (["request", "create", "change"].includes(name)) talk.free().then((x) => { if (x && location.hash.slice(1).startsWith(name)) name === "request" ? redraw() : again(); }); }
    window.kinsSlide?.();
    KP.drawn?.(name, id);
  }
  const seen = () => { const n = state.chat.at(-1)?.n ?? 0; if (n > state.seen) { state.seen = n; save(); recount(); } };
  const toEnd = () => scrollTo({ top: document.body.scrollHeight, behavior: "instant" });
  // A message came or went: only the chat is drawn again, so what you are typing stays.
  document.addEventListener("kp-chat", () => {
    if (talk.open) { $(".k-talk", view).outerHTML = bubbles(); chatBox(); if (!document.hidden) seen(); toEnd(); } else if (location.hash === "#messages") draw();
  });
  // Jaywhy answered, or time changed something: the page follows, unless a question is open.
  document.addEventListener("kp-books", () => { if (!busy && talk.near && !$(".k-sheet")) redraw(); });
  const frame = (v) => `<div class="k-bar"><a class="k-circle k-gl1 k-tap" href="${v.back}" aria-label="Back">${ICON.back}</a><h1>${v.bar}</h1>${state.me?.ready ? meBox(true) : "<span></span>"}</div><div class="k-page">${v.html}</div>${v.dock ? `<div class="k-dock">${v.dock}</div>` : ""}`;

  /* ---------------------------------- actions ---------------------------------- */
  const err = (text) => { const e = $(".k-field-error", view); e.textContent = text; e.hidden = false; e.scrollIntoView({ block: "center" }); };
  const redraw = () => { const y = scrollY; draw(); scrollTo({ top: y, behavior: "instant" }); };   // stay where you are on the page
  const A = {
    signin: () => signUp(),
    setup1: () => {
      const f = (n) => $(`[name=${n}]`, view)?.value.trim(), dob = f("dob");
      if (!f("first") || !f("last")) return err("Please add your first and last name.");
      if (!f("city")) return err("Please add your city.");
      if (contact([f("first"), f("last"), f("city")].join(" "))) return err("Please take out phone numbers, emails and links.");
      const b = new Date(dob + "T12:00"), min = new Date(); min.setFullYear(min.getFullYear() - 18);
      if (!state.me.ready) { if (!dob || isNaN(b)) return err("Please add your date of birth.");
      if (b > min) return err("Kinsppl is only for people 18 and over."); }
      Object.assign(state.me, { first: f("first"), last: f("last"), city: f("city") }); save(); if (state.me.ready) talk.profile(); go("setup2");   // the date of birth is checked, not kept
    },
    setup2: () => { Object.assign(state.me, { langs: picked("langs"), likes: picked("likes") }); save(); if (state.me.ready) talk.profile(); go("setup3"); },
    setup3: () => { if (contact($("[name=about]", view).value)) return err("Please take out phone numbers, emails and links."); state.me.about = $("[name=about]", view).value.trim(); A.finish(); },
    finish: () => {
      if (state.me.ready) { talk.profile(); return go("profile"); }
      if (!state.me.first) return go("setup");
      state.me.ready = true; talk.profile();
      let back = null; try { back = sessionStorage.getItem("kp_back"); sessionStorage.removeItem("kp_back"); } catch { /* go home */ }
      if (draft.next) { const n = draft.next; delete draft.next; keep(); return go(n); }
      location.href = back && back.startsWith(location.origin) ? back : "./";
    },
    review: () => { if (contact($("[name=note]", view).value)) { err("Please take out phone numbers, emails and links."); return $("[name=note]", view).focus(); } draft.note = $("[name=note]", view).value.trim(); if (!state.me?.ready) { draft.next = "pay"; keep(); return state.me ? go("setup") : signUp(() => go("setup")); } keep(); go("pay"); },
    send: async ({ }, b) => {
      if (busy) return; busy = true; b.disabled = true;
      const o = { start: at(draft.day, draft.time).toISOString(), guests: draft.guests, note: draft.note || "", ...(draft.plan && { plan: draft.plan }) };
      const x = await talk.book(o).finally(() => (busy = false));
      if (x.error) { if (b.isConnected) { b.disabled = false; say(WHY[x.error] ?? WHY.offline); } return; }
      if (x.url) return void (location.href = x.url);   // the request is sent when the card is held
      for (const key of ["time", "note", "plan", "edit"]) delete draft[key]; keep(); location.replace("#sent/" + x.id);
    },
    offeryes: async ({ id }, b) => {
      if (paying() && get(id)?.total) {
        if (busy) return; busy = true; b.disabled = true; const x = await talk.pay(id).finally(() => (busy = false));
        if (x.url) return void (location.href = x.url);
        if (b.isConnected) { b.disabled = false; say(WHY[x.error] ?? WHY.offline); } return;
      }
      if (await run(id, "offeryes")) go("accepted/" + id);
    },
    /** Asks a few times, because a bank can take a moment. */
    paid: async (id, n = 0) => {
      const here = () => location.hash === "#paid/" + id; if (!here()) return;
      const now = await talk.check(id); if (!here()) return;
      if (["waiting", "confirmed", "cancelled", "expired", "declined"].includes(now)) { for (const key of ["time", "note", "plan", "edit"]) delete draft[key]; keep(); return location.replace(now === "waiting" ? "#sent/" + id : now === "confirmed" ? "#accepted/" + id : "#booking/" + id); }
      if (n < 8) return void setTimeout(() => A.paid(id, n + 1), 3000);
      const s = $("[role=status]", view); if (s) s.textContent = "This is taking longer than usual. If your card went through, your booking shows up in Bookings in a few minutes. You don't need to pay again.";
    },
    offerno: async ({ id }) => { if (await run(id, "offerno")) { V.tab = "Cancelled"; go("bookings"); } },
    /* a new time: one person asks, the other says yes or no. It works for a booking and for a host's request. */
    change: async ({ id }) => {
      if (!still()) return;
      if (await run(id, "change", { start: at(draft.mv.day, draft.mv.time).toISOString() })) { delete draft.mv; keep(); location.replace("#booking/" + id); }
    },
    moveyes: ({ id }) => { const b = both(id); if (b.move.late) b.fixed = true; Object.assign(b, { start: b.move.start, said: "The new time is agreed." }); delete b.move; if (b.status === "ask") b.status = "confirmed"; save(); draw(); },
    moveno: async ({ id }) => { if (get(id)) { if (await run(id, "moveno")) draw(); return; } const b = both(id); delete b.move; b.said = "The time stays the same."; save(); draw(); },
    /* create your own */
    mksend: async ({ }, btn) => {
      const o = draft.mk;
      if ((o.title || "").trim().length < 5) return err("Please give it a name.");
      if ((o.what || "").trim().length < 20) return err("Please say a little more about what you want to do.");
      if (!(o.place || "").trim()) return err("Please add the name of a public place.");
      if (contact([o.title, o.what, o.place].join(" "))) return err("Please take out phone numbers, emails and links.");
      if (!o.time || !still()) return err("Please pick a day and a start time.");
      if (!$("#agree").checked) return err("Please agree to the Terms and Community Guidelines.");
      if (!state.me?.ready) { draft.next = "create"; keep(); return state.me ? go("setup") : signUp(() => go("setup")); }
      if (busy) return; busy = true; btn.disabled = true;
      const x = await talk.book({ custom: true, title: o.title.trim(), place: o.place.trim(), minutes: +o.mins, start: at(o.day, o.time).toISOString(), guests: +o.guests, note: o.what.trim() }).finally(() => (busy = false));
      if (x.error) { if (btn.isConnected) { btn.disabled = false; err(WHY[x.error] ?? WHY.offline); } return; }
      delete draft.mk; keep(); location.replace("#sent/" + x.id);
    },
    cancel: ({ id }) => {
      const b = get(id), s = sheet(b.status === "waiting" ? "Cancel this request?" : "Cancel this booking?", `${panel(booking(b, "", false))}${panel(k(!b.pay || b.status === "waiting" || free(b) ? (b.pay === "charged" ? "Full refund" : "You won't be charged") : "Less than 24 hours to go"), p(!b.pay ? `${HOST} is told right away.` : b.status === "waiting" ? "The hold on your card ends, and you pay nothing." : free(b) ? "You get all your money back. Banks usually take 5 to 10 business days." : "It is too late for a refund."))}<div class="kp-gap"></div>${k("Why? (optional)")}${choices("why", ["My plans changed", "I found another time", "I feel unsure", "Something else"])}<div class="kp-gap"></div>`, btn("Cancel it", "secondary k-danger", "data-yes") + btn("Keep it", "primary", "data-x"));
      $("[data-yes]", s).onclick = async () => { if (await run(id, "cancel", {}, s)) { closeSheet(); V.tab = "Cancelled"; go("bookings"); } };
    },
    begin: async ({ id }) => { if (await run(id, "begin", { pin: $("[name=pin]", view).value })) location.replace("#live/" + id); },
    more: ({ id }) => { const s = sheet(`More time with ${HOST}`, `${k("Add")}${choices("add", ["15 min", "30 min", "45 min", "1 hr"], ["30 min"])}${panel(p(`${HOST} has to say yes. Your time keeps running until he does.`), q("Please ask him in person too.")).replace("k-panel", "k-panel kp-gap")}<div class="kp-gap"></div>`, btn(`Ask ${HOST}`, "primary", "data-yes")); $("[data-yes]", s).onclick = async () => { if (await run(id, "more", { add: picked("add", s)[0] }, s)) { closeSheet(); draw(); } }; },
    leave: ({ id }) => {
      const s = sheet("Leave early?", `${panel(p(`You can leave at any time. ${get(id).pay ? "There is no refund for the time left." : ""}`), q(`${HOST} is told that your time has ended. If something went wrong, use Report a problem.`))}<div class="kp-gap"></div>`, btn("Leave now", "secondary k-danger", "data-yes") + btn("Stay", "primary", "data-x"));
      $("[data-yes]", s).onclick = async () => { if (await run(id, "leave", {}, s)) { closeSheet(); location.replace("#end/" + id); } };
    },
    over: (id) => { const b = get(id); if (b) b.status = "feedback"; save(); location.replace("#end/" + id); talk.load(); },
    feedback: async ({ id }) => { if (contact($("[name=words]", view).value)) return err("Please take out phone numbers, emails and links."); if (await run(id, "feedback", { rating: $$(".k-hearts .k-on", view).length, good: picked("good"), words: $("[name=words]", view).value })) { V.tab = "Past"; go("bookings"); } },
    say: async () => {
      const i = $("[name=msg]", view), text = i.value.trim(), b = $('[data-do="say"]', view); if (!text || b.disabled) return;
      const tell = (t) => { const s = $(".k-talk [role=status]", view); if (s) { s.textContent = t; s.classList.add("kp-bad"); } };
      const NO = { robot: ROBOT, contact: "Phone numbers, emails and links are blocked. Please take them out.", slow: "That's a lot of messages. Please try again in an hour.", wait: `You can write again when ${HOST} replies.`, stopped: "This chat is closed." };
      if (contact(text)) { tell(NO.contact); return i.focus(); }
      b.disabled = true;
      const why = await talk.send(text);
      if (!i.isConnected) return;   // another page was opened meanwhile
      if (!why) i.value = "";
      chatBox(); if (why) tell(NO[why] ?? "Not sent. Please check your connection and try again.");
      if (!i.disabled) i.focus();
    },
    out: signOut,
    unblock: ({ who }) => unblock(who),
    /* edit itinerary: what is typed is kept at once, and used only after Save */
    stopup: ({ i }) => { const o = draft.edit; o.splice(+i - 1, 0, ...o.splice(+i, 1)); keep(); redraw(); },
    stopdown: ({ i }) => { const o = draft.edit; o.splice(+i + 1, 0, ...o.splice(+i, 1)); keep(); redraw(); },
    stopdrop: ({ i }) => { draft.edit.splice(+i, 1); keep(); redraw(); },
    stopadd: () => { draft.edit.push(["", ""]); keep(); redraw(); $(`[name=pt${draft.edit.length - 1}]`, view).focus(); },
    stopreset: () => { draft.edit = structuredClone(PLAN); keep(); redraw(); },
    stopsave: () => {
      const o = draft.edit.map((s) => s.map((t) => t.trim()));
      if (o.some(([t, s]) => t.length < 3 || s.length < 3)) return err("Give every stop a name and a few words, or remove it.");
      if (contact(o.flat().join(" \n "))) return err("Please take out phone numbers, emails and links.");
      if (JSON.stringify(o) === JSON.stringify(PLAN)) delete draft.plan; else draft.plan = o;
      delete draft.edit; keep(); go("request");
    },
    delete: () => {
      if (state.bookings.some((b) => [...OPEN_PLAN, "feedback"].includes(b.status)) || state.asks.some((a) => ["confirmed", "live", "feedback"].includes(a.status))) return void sheet("Finish your plans first", `${panel(p("You have a plan that is still open. Cancel it or finish it, then you can delete your account."))}<div class="kp-gap"></div>`, btn("OK", "primary", "data-x"));
      const s = sheet("Delete your account?", `${panel(`<ul class="k-facts k-bare"><li>Your profile is hidden right away.</li><li>Your information is deleted within 90 days.</li><li>We keep only what the law asks for.</li></ul>`)}<label class="k-lab kp-gap">Type DELETE to confirm<input name="word" autocomplete="off" autocapitalize="characters"></label><p class="k-field-error" role="alert" hidden>Not deleted. Please check your connection and try again.</p>`, btn("Delete", "secondary k-danger", "data-yes disabled") + btn("Keep my account", "primary", "data-x"));
      const y = $("[data-yes]", s); $("[name=word]", s).oninput = (e) => (y.disabled = e.target.value.trim().toUpperCase() !== "DELETE"); y.onclick = async () => { if (!(await forget())) return void ($(".k-field-error", s).hidden = false); reset(); try { sessionStorage.removeItem("kp_draft"); } catch { /* nothing kept */ } location.href = "./"; };
    },
  };

  /* ----------------------------------- wiring ----------------------------------- */
  document.addEventListener("click", (e) => {
    const c = e.target.closest(".k-choice");
    if (c) {
      const g = c.parentElement, on = c.getAttribute("aria-pressed") !== "true", max = +g.dataset.many, name = g.dataset.name, must = ["day", "time", "guests", "add", "wday", "wtime", "mkmins", "mkguests"].includes(name);
      if (max) { if (on && $$('[aria-pressed="true"]', g).length >= max) return; c.setAttribute("aria-pressed", on); full(g); return; }
      for (const x of g.children) x.setAttribute("aria-pressed", x === c && (on || must));
      if (["day", "time", "guests"].includes(name) && view.contains(c)) {
        draft[name] = name === "time" ? c.dataset.v : +c.dataset.v;
        if (name === "day") { if (draft.time && !bookable(draft.day, draft.time)) delete draft.time; for (const x of $$('[data-name="time"] .k-choice', view)) { x.disabled = !bookable(draft.day, x.dataset.v); x.setAttribute("aria-pressed", x.dataset.v === draft.time); } }
        keep();
        $("[data-ends]").textContent = ends(); $("[data-total]").firstChild.textContent = `$${X.price * draft.guests} `; $('[data-do="review"]').disabled = !draft.time;
      }
      if (name === "wday") { W.o.day = +c.dataset.v; again(); } else if (name === "wtime") { W.o.time = c.dataset.v; again(); }
      if (name === "mkmins") { draft.mk.mins = c.dataset.v; W.times = guestTimes(+c.dataset.v); again(); } else if (name === "mkguests") { draft.mk.guests = c.dataset.v; keep(); }
      return;
    }
    const heart = e.target.closest("[data-heart-n]");
    if (heart) { for (const x of heart.parentElement.children) { const on = +x.dataset.heartN <= +heart.dataset.heartN; x.classList.toggle("k-on", on); x.setAttribute("aria-pressed", on); } $('[data-do="feedback"]').disabled = false; return; }
    const tab = e.target.closest("[data-tab]"); if (tab) { V.tab = tab.dataset.tab; return draw(); }
    const b = e.target.closest("[data-do], [data-go], [data-href]"); if (!b || b.disabled) return;
    if (b.dataset.do) A[b.dataset.do](b.dataset, b); else if (b.dataset.go) go(b.dataset.go); else location.href = b.dataset.href;
  });
  document.addEventListener("input", (e) => {
    if (e.target.name === "pin") { e.target.value = e.target.value.replace(/\D/g, ""); const b = $('[data-do="begin"]'); if (b) b.disabled = e.target.value.length !== 4; }
    if (e.target.id === "agree") { const b = $('[data-do="send"]'); if (b) b.disabled = !e.target.checked; }
    if (/^mk/.test(e.target.name) && draft.mk) { draft.mk[e.target.name.slice(2)] = e.target.value; keep(); }
    if (/^p[ts]\d$/.test(e.target.name) && draft.edit) { draft.edit[+e.target.name[2]][e.target.name[1] === "t" ? 0 : 1] = e.target.value; keep(); }
    if (e.target.name === "note") { draft.note = e.target.value; keep(); }
  });
  document.addEventListener("keydown", (e) => { if (e.key === "Enter" && e.target.name === "msg") A.say(); });
  let timer;
  function tick() {
    clearInterval(timer);
    const id = location.hash.split("/")[1], b = get(id);
    const paint = () => { const el = $("[data-clock]"); if (!el) return clearInterval(timer); const s = Math.max(0, Math.round((b.liveEnd - Date.now()) / 1000)); el.textContent = `${Math.floor(s / 3600)}:${String(Math.floor(s / 60) % 60).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`; if (!s) { clearInterval(timer); A.over(id); } };
    paint(); timer = setInterval(paint, 1000);
  }
  addEventListener("hashchange", () => { closeSheet(); draw(); });
  KP.ui = { progress, sweep, pickWhen, still, when, newTime, DAY, DAYS, REPORT, V, A, go, draw, draft, keep, view, $, $$, X, at, clock, day, money, panel, h, k, p, q, center, row, rows, choice, choices, picked, area, input, tag, TAG, preview, HEART: HEART.innerHTML };
  // kinsperson.js adds its views before the first one is drawn
  document.addEventListener("DOMContentLoaded", () => { if (KP.arrival) return arrive(); if (state.me && !state.me.ready && !location.hash) location.hash = "setup"; else draw(); });
  /** Back from Google: wait a moment, then set up the profile, or go on where you were. */
  async function arrive() {
    document.title = "Signing you in | Kinsppl"; view.innerHTML = `<div class="k-bar"><a class="k-circle k-gl1 k-tap" href="./" aria-label="Back">${ICON.back}</a><h1>Kinsppl</h1><span></span></div><div class="k-page">${panel(center("Signing you in", "This takes a few seconds."))}</div>`;
    const { back, trouble } = await KP.arrival;
    if (trouble) { draw(); return signUp(undefined, trouble); }
    if (state.me.ready) { if (draft.next) { const n = draft.next; delete draft.next; keep(); return location.hash === "#" + n ? draw() : go(n); } if (back.split("#")[0] === location.href.split("#")[0]) { const n = back.split("#")[1] || "bookings"; return go(n); } return location.replace(back); }
    try { sessionStorage.setItem("kp_back", back); } catch { /* go home */ }
    go("setup");
  }
})();
