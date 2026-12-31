/* Home and the detail pages: tabs, card animations, hearts, wishlists, sharing and Revival's times. Plain JavaScript, no build step. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const tpl = (id) => $("#" + id).content.cloneNode(true);

  const bar = $("nav[aria-label=Sections] > div");
  const main = bar ? $("main") : document.body;
  const pill = bar && $(":scope > span[aria-hidden]", bar); // only Home has the tabs
  const hover = window.matchMedia("(hover: hover)");

  /* ---------------- saved things (kept in this browser only) ---------------- */
  const read = (key, fallback) => {
    try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; }
  };
  const write = (key, value) => {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* kept for this visit only */ }
  };
  let lists = read("kp_wishlists_v2", { lists: [] }).lists ?? [];
  let savedKin = read("kp_saved", []);
  const saveLists = () => write("kp_wishlists_v2", { lists });

  const HEARTS = [
    { key: "exp:revival", label: "Revival", match: "Revival" },
    { key: "act:english-conversation-practice", label: "English conversation practice", match: "English conversation practice" },
    { key: "act:north-york-game-night", label: "Board game night in North York", match: "Board game night in North York" },
    { key: "exp:a-curious-afternoon", label: "A Curious Afternoon", match: "A Curious Afternoon" },
    { key: "kin:jaywhy-kim", label: "Jaywhy Kim", match: "Jaywhy Kim", slug: "jaywhy-kim" },
  ];
  const isSaved = (h) => (h.slug ? savedKin.includes(h.slug) : lists.some((l) => l.items.includes(h.key)));
  const toggleKin = (slug) => {
    savedKin = savedKin.includes(slug) ? savedKin.filter((x) => x !== slug) : [...savedKin, slug];
    write("kp_saved", savedKin);
  };

  function paintHearts() {
    for (const button of $$("button[aria-pressed][aria-label]", main)) {
      const h = HEARTS.find((x) => button.getAttribute("aria-label").includes(x.match));
      if (!h) continue;
      const saved = isSaved(h);
      button.dataset.heart = h.key;
      button.setAttribute("aria-pressed", saved);
      button.setAttribute("aria-label", saved ? `${h.label} is in your wishlist` : `Add ${h.label} to a wishlist`);
      button.replaceChildren(tpl(saved ? "heart-on" : "heart-off"));
    }
  }

  /* ----------------------------- wishlist popup ----------------------------- */
  let modal = null;
  const closeModal = () => { modal?.remove(); modal = null; document.body.style.overflow = ""; paintHearts(); };
  const button = (text) => $$("button", modal).find((b) => b.textContent.trim() === text);

  function show(id) {
    modal?.remove();
    document.body.append(tpl(id));
    modal = document.body.lastElementChild;
    document.body.style.overflow = "hidden"; // the page behind stays still
    modal.addEventListener("mousedown", (e) => e.target.matches(".k-sheet-back") && closeModal());
    $("button[aria-label=Close]", modal).onclick = closeModal;
  }

  function createView(h, name) {
    show("m-create");
    const input = $("input", modal);
    const create = button("Create");
    input.value = name;
    const check = () => (create.disabled = !input.value.trim());
    const submit = () => {
      if (!input.value.trim()) return;
      lists.push({ id: "wl-" + Date.now(), name: input.value.trim(), items: [h.key] });
      saveLists();
      if (h.slug && !isSaved(h)) toggleKin(h.slug);
      closeModal();
    };
    input.oninput = check;
    input.onkeydown = (e) => e.key === "Enter" && submit();
    create.onclick = submit;
    button("Cancel").onclick = () => (lists.length ? pickView(h) : closeModal());
    check();
    input.focus();
  }

  function pickView(h) {
    show("m-pick");
    const ul = $("ul", modal);
    const [rowTpl, newRow] = [ul.firstElementChild, ul.lastElementChild];
    const check = $("svg", rowTpl).cloneNode(true);
    const on = ["is-on"];
    const off = ["is-off"];
    ul.replaceChildren();
    for (const list of lists) {
      const li = rowTpl.cloneNode(true);
      const row = $("button", li);
      const inList = list.items.includes(h.key);
      row.classList.remove(...on, ...off);
      row.classList.add(...(inList ? on : off));
      row.setAttribute("aria-pressed", inList);
      const [title, count] = $$("span > span", row);
      title.textContent = list.name;
      count.textContent = `${list.items.length} saved`;
      $("svg", row)?.remove();
      if (inList) row.append(check.cloneNode(true));
      row.onclick = () => {
        list.items = inList ? list.items.filter((x) => x !== h.key) : [...list.items, h.key];
        saveLists();
        if (!inList && h.slug && !isSaved(h)) toggleKin(h.slug);
        paintHearts();
        pickView(h);
      };
      ul.append(li);
    }
    ul.append(newRow);
    $("button", newRow).onclick = () => createView(h, "");
    button("Done").onclick = closeModal;
    const remove = button("Remove from saved");
    if (!isSaved(h)) remove.remove();
    else remove.onclick = () => {
      lists.forEach((l) => (l.items = l.items.filter((x) => x !== h.key)));
      saveLists();
      if (h.slug) toggleKin(h.slug);
      closeModal();
    };
  }

  /* ----- card animations: on hover with a mouse, always on touch screens ----- */
  const GIFS = {
    "glowing-blue-purple.jpg": "assets/artwork/glowing-blue-purple.gif",
    "flowing-teal-arc.jpg": "assets/artwork/flowing-teal-arc.gif",
    "card-03.jpg": "assets/artwork/bg-01.webp",
  };

  function animateCards() {
    for (const card of $$("article", main)) {
      const still = $("img", card);
      if (!still) continue;
      const gif = GIFS[still.getAttribute("src").split("/").pop()];
      if (!gif) continue;
      // The picture itself, or the box around it, is the card's first layer.
      const layer = still.parentElement === card ? still : still.parentElement;
      let moving = null;
      const play = () => {
        if (moving) return;
        moving = still.cloneNode();
        moving.className = "object-cover transition-opacity duration-300 opacity-0";
        const img = moving;
        img.onload = () => img.classList.replace("opacity-0", "opacity-100");
        img.src = gif;
        layer.after(img);
      };
      const stop = () => { moving?.remove(); moving = null; };
      card.onpointerenter = play;
      card.onpointerleave = () => hover.matches && stop();
      if (hover.matches) stop(); else play();
    }
  }

  /* ---------------------------------- tabs ---------------------------------- */
  const TABS = ["activities", "people"];
  const asked = new URLSearchParams(location.search).get("tab");
  let tab = TABS.includes(asked) ? asked : "activities";

  function placePill() {
    const selected = $(`[data-section="${tab}"]`, bar);
    pill.style.width = `${selected.offsetWidth}px`;
    pill.style.transform = `translateX(${selected.offsetLeft}px)`;
    if (!pill.dataset.ready) requestAnimationFrame(() => (pill.dataset.ready = "1"));
  }

  /** Someone you blocked, and what they offer, is not shown. The number read to screen readers follows. */
  function hideBlocked() {
    const gone = $$("[data-by]", main).filter((c) => KP.isBlocked(c.dataset.by));
    if (!gone.length) return;
    gone.forEach((c) => c.remove());
    const n = $$("[data-count]", main).length, say = $("[aria-live]", main);
    say.textContent = tab === "people" ? (n ? `${n} people in Toronto and the GTA` : "Nobody to show in Toronto and the GTA yet") : `${n} ${n === 1 ? "experience" : "experiences"} in Toronto and the GTA`;
  }

  function setTab(next) {
    const changed = next !== tab || !main.dataset.tab;
    tab = next;
    for (const b of $$("[data-section]", bar)) b.setAttribute("aria-pressed", b.dataset.section === tab);
    if (changed) {
      main.dataset.tab = tab;
      main.replaceChildren(tpl("tab-" + tab));
      hideBlocked();
      paintHearts();
      animateCards();
      window.kinsSlide?.(); // long titles and pill rows slide by themselves
    }
    placePill();
  }

  /* --------------------------------- clicks --------------------------------- */
  document.addEventListener("click", (e) => {
    const section = e.target.closest("button[data-section]");
    if (section) return setTab(section.dataset.section);
    const heart = e.target.closest("[data-heart]");
    if (heart) {
      const h = HEARTS.find((x) => x.key === heart.dataset.heart);
      return lists.length ? pickView(h) : createView(h, h.slug ? "Kinspeople in Toronto" : "Experiences in Toronto");
    }
    if (e.target.closest("[data-home]")) { e.preventDefault(); return setTab("activities"); }
    // A tap anywhere on a card opens it. Links and buttons on the card keep their own job.
    const card = e.target.closest("[data-href]");
    if (card && !e.target.closest("a, button")) { location.href = card.dataset.href; return; }
    // Pages that have not been moved over yet.
    if (e.target.closest("[data-later]")) e.preventDefault();
  });
  document.addEventListener("keydown", (e) => e.key === "Escape" && modal && closeModal());
  hover.addEventListener("change", animateCards);
  if (bar) {
    new ResizeObserver(placePill).observe(bar);
    setTab(tab);
  } else {
    paintHearts();
    animateCards();
  }

  /* ------------------------------ detail pages ------------------------------ */
  for (const share of $$("[data-share]")) share.onclick = async () => {
    try {
      if (navigator.share) return await navigator.share({ title: document.title, url: location.href });
      await navigator.clipboard.writeText(location.href);
      share.setAttribute("aria-label", "Link copied");
      share.classList.add("is-done");
      setTimeout(() => { share.classList.remove("is-done"); share.setAttribute("aria-label", "Share"); }, 1500);
    } catch { /* closed without sharing */ }
  };

  // Revival: the phone, tablet and desktop layouts each have their own time buttons, so they stay in step.
  const times = $$("[data-t]");
  const setTimeText = (text, root = document) => $$("[data-time]", root).forEach((x) => (x.textContent = text));
  const chosen = () => times.find((b) => b.getAttribute("aria-pressed") === "true").textContent.trim();
  for (const b of times) b.onclick = () => {
    for (const x of times) x.setAttribute("aria-pressed", x.textContent.trim() === b.textContent.trim());
    setTimeText(chosen());
  };
  for (const b of $$("[data-reserve]")) b.onclick = () => {
    show("m-reserve");
    setTimeText(chosen(), modal);
    $("[data-close]", modal).onclick = closeModal;
  };
})();
