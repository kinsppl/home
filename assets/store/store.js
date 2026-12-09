/* Store pages: products, bag and checkout with Kinscoins. Plain JavaScript, no build step.
   This is a demo: no real payment is taken, and the Kinscoins balance is a sample number.
   Prices and the Kinscoins rule (100 Kinscoins = $1.00, up to 20% of each item) are placeholders until approved. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const money = (n) => "$" + n.toFixed(2);
  const read = (key, fallback) => {
    try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; }
  };
  const write = (key, value) => {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* kept for this visit only */ }
  };

  const COIN_BALANCE = 1250; // sample balance for the demo
  const COINS_PER_DOLLAR = 100;
  const COIN_SHARE = 0.2; // Kinscoins can pay up to 20% of each item
  const HST = 0.13; // Ontario
  const SHIPPING = 8;

  const IMG = "assets/store/products/";
  const C = ["XS", "S", "M", "L", "XL"];
  // Prices are placeholders until approved.
  const PRODUCTS = [
    { id: "revival-leather-jacket", name: "Revival leather jacket", price: 260, cat: "Clothing", sizes: C, shots: 3, popular: true,
      about: "A heavy leather jacket with silver crosses on the sleeves and Revival across the back. Made to be worn hard and kept for years." },
    { id: "chrome-star-sunglasses", name: "Chrome star sunglasses", price: 85, cat: "Accessories", shots: 3, popular: true,
      about: "Liquid chrome frames with a star at the bridge and dark lenses." },
    { id: "dove-hoodie", name: "Dove hoodie", price: 90, cat: "Clothing", sizes: C, shots: 3, popular: true,
      about: "A washed black hoodie with a crown of thorns on the front and a rising dove across the back." },
    { id: "revival-dove-cap", name: "Revival dove cap", price: 55, cat: "Accessories", shots: 3, popular: true,
      about: "A black cap with a crystal dove, silver crosses and a tied bandana at the back. Revival stitched above the strap." },
    { id: "reborn-wings-tee", name: "Reborn wings tee", price: 55, cat: "Clothing", sizes: C, shots: 3, popular: true,
      about: "An oversized washed tee with REBORN in studs and wings that open across the front and back." },
    { id: "gothic-cross-pendant", name: "Gothic cross pendant", price: 95, cat: "Jewellery", shots: 3, popular: true,
      about: "A detailed silver cross on a star link chain." },
    { id: "revival-rhinestone-zip-hoodie", name: "Revival rhinestone zip hoodie", price: 110, cat: "Clothing", sizes: C, shots: 3,
      about: "A cropped zip hoodie with Revival in rhinestones, a cross on the back and small cross studs around the hood." },
    { id: "cross-jewellery-set", name: "Cross jewellery set", price: 220, cat: "Jewellery", shots: 4,
      about: "Two cross necklaces, three rings, drop earrings and a link bracelet, as one set." },
    { id: "bunny-star-windbreaker", name: "Bunny star windbreaker", price: 150, cat: "Clothing", sizes: C, shots: 3,
      about: "A navy windbreaker with bunny ears on the hood, silver panels and a star on the back." },
    { id: "crystal-marble-headpiece", name: "Crystal marble headpiece", price: 240, cat: "Accessories", shots: 3,
      about: "A sculpted headpiece that looks like broken marble with crystals growing through it. A statement piece for events and shoots." },
    { id: "starlight-hoodie", name: "Starlight hoodie", price: 95, cat: "Clothing", sizes: C, look: "starlight-set-look.jpg", shots: 0,
      about: "A black hoodie with a burst of starlight across the chest." },
    { id: "ghost-cargo-pants", name: "Ghost cargo pants", price: 110, cat: "Clothing", sizes: C, look: "starlight-set-look.jpg", shots: 0,
      about: "Wide cargo pants with a soft white print of people walking into the light." },
  ];
  const look = (p) => IMG + (p.look || p.id + "-look.jpg");
  const thumb = (p) => (p.shots ? IMG + p.id + "-1.jpg" : look(p));
  const photos = (p) => [look(p), ...Array.from({ length: p.shots }, (_, i) => IMG + p.id + "-" + (i + 1) + ".jpg")];
  const byId = (id) => PRODUCTS.find((p) => p.id === id);

  /* bag, kept in this browser */
  const BAG_KEY = "kp_store_bag_v1";
  const getBag = () => read(BAG_KEY, []).filter((l) => byId(l.id));
  const setBag = (bag) => { write(BAG_KEY, bag); paintBadge(); };
  const bagCount = () => getBag().reduce((n, l) => n + l.qty, 0);
  const paintBadge = () => $$("[data-bag-count]").forEach((el) => { const n = bagCount(); el.textContent = n; el.hidden = n === 0; });
  const maxCoins = (bag) => Math.min(COIN_BALANCE, Math.floor(bag.reduce((s, l) => s + byId(l.id).price * l.qty, 0) * COIN_SHARE * COINS_PER_DOLLAR / 50) * 50);

  const page = document.body.dataset.page;
  paintBadge();

  /* ---------- store ---------- */
  if (page === "store") {
    const grid = $("#grid");
    grid.innerHTML = PRODUCTS.map((p) => `<a class="p-card" href="product.html?id=${p.id}" data-cat="${p.cat}"><div class="p-art"><img src="${thumb(p)}" alt="" loading="lazy"></div><span class="p-name">${p.name}</span><span class="p-price">${money(p.price)}</span><span class="p-coins">Kinscoins accepted</span></a>`).join("");
    $("#popular").innerHTML = PRODUCTS.filter((p) => p.popular).map((p) => `<a class="st-pop-card" role="listitem" href="product.html?id=${p.id}"><img src="${look(p)}" alt="" loading="lazy"><span class="st-pop-text"><span class="glass-pill small">${p.cat === "Clothing" ? "Clothing" : p.cat}</span><b>${p.name}</b><span>${money(p.price)}</span></span></a>`).join("");
    const count = $("#count");
    $$("#filters .lit-pill").forEach((btn) => btn.addEventListener("click", () => {
      $$("#filters .lit-pill").forEach((b) => b.setAttribute("aria-pressed", String(b === btn)));
      const cat = btn.dataset.cat;
      let shown = 0;
      $$(".p-card", grid).forEach((c) => { c.hidden = cat !== "All" && c.dataset.cat !== cat; if (!c.hidden) shown++; });
      count.textContent = shown + (shown === 1 ? " item" : " items");
      $("#list-title").textContent = cat === "All" ? "All items" : cat;
      $("#popular-block").hidden = cat !== "All";
    }));
    $("#balance").textContent = COIN_BALANCE.toLocaleString("en-CA") + " Kinscoins";
    $("#balance-worth").textContent = "Worth up to " + money(COIN_BALANCE / COINS_PER_DOLLAR) + " off at checkout";
  }

  /* ---------- product ---------- */
  if (page === "product") {
    const p = byId(new URLSearchParams(location.search).get("id")) || PRODUCTS[0];
    let size = p.sizes ? "M" : null;
    document.title = p.name + " · Kinsppl store";
    $("#name").textContent = p.name;
    $("#kind").textContent = p.cat === "Clothing" ? "Revival collection · Clothing" : "Revival collection · " + p.cat;
    $("#price").textContent = money(p.price);
    $("#bar-price").textContent = money(p.price);
    $("#about").textContent = p.about;
    const coins = Math.min(COIN_BALANCE, Math.floor(p.price * COIN_SHARE * COINS_PER_DOLLAR / 50) * 50);
    $("#coin-title").textContent = "As low as " + money(p.price - coins / COINS_PER_DOLLAR) + " with Kinscoins";
    $("#coin-sub").textContent = "Use " + coins.toLocaleString("en-CA") + " of your " + COIN_BALANCE.toLocaleString("en-CA") + " Kinscoins at checkout";
    const pics = photos(p);
    const main = $("#photo");
    const count = $("#photo-count");
    const show = (i) => {
      main.src = pics[i];
      main.style.objectPosition = i === 0 ? "50% 20%" : "50% 50%";
      count.textContent = (i + 1) + " / " + pics.length;
      $$("#thumbs button").forEach((t, j) => t.setAttribute("aria-pressed", String(j === i)));
    };
    $("#photo-alt").textContent = p.name;
    main.alt = p.name;
    if (pics.length > 1) {
      $("#thumbs").innerHTML = pics.map((src, i) => `<button type="button" aria-label="Photo ${i + 1}" aria-pressed="${!i}"><img src="${src}" alt=""></button>`).join("");
      $$("#thumbs button").forEach((t, i) => t.addEventListener("click", () => show(i)));
    } else { $("#thumbs").hidden = true; count.hidden = true; }
    show(0);
    const paint = () => { $("#bar-sub").textContent = size ? "Size " + size : "One size"; };
    if (p.sizes) {
      $("#sizes").innerHTML = p.sizes.map((s) => `<button class="lit-pill filter" type="button" aria-pressed="${s === size}" style="flex:1;padding:0">${s}</button>`).join("");
      $$("#sizes .lit-pill").forEach((b) => b.addEventListener("click", () => {
        size = b.textContent;
        $$("#sizes .lit-pill").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
        paint();
      }));
    } else $("#size-block").hidden = true;
    paint();
    $("#add").addEventListener("click", () => {
      const bag = getBag();
      const line = bag.find((l) => l.id === p.id && l.size === size);
      if (line) line.qty++; else bag.push({ id: p.id, size, qty: 1 });
      setBag(bag);
      location.href = "bag.html";
    });
  }

  /* ---------- bag and checkout ---------- */
  if (page === "bag") {
    let ship = "pickup";
    let coins = null; // null = use the most allowed
    const render = () => {
      const bag = getBag();
      $("#full").hidden = !bag.length;
      $("#empty").hidden = !!bag.length;
      $("#bar").hidden = !bag.length;
      if (!bag.length) return;
      $("#lines").innerHTML = bag.map((l, i) => {
        const p = byId(l.id);
        return `<div class="kp-card" style="display:flex;gap:12px;align-items:center"><img src="${thumb(p)}" alt="" style="width:76px;height:76px;border-radius:14px;object-fit:cover;flex:none;background:#E9E9EE"><div style="flex:1;min-width:0"><div style="font:600 15px/20px var(--font-sans)">${p.name}</div><div class="kp-mut">${l.size ? "Size " + l.size : "One size"}</div><div style="font:400 14px/20px var(--font-sans);margin-top:4px">${money(p.price * l.qty)}</div></div><div style="display:flex;align-items:center;gap:6px"><button class="kp-ib light" data-minus="${i}" aria-label="Remove one ${p.name}" style="width:36px;height:36px"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M5 12h14"/></svg></button><span style="font:600 15px/20px var(--font-sans);width:14px;text-align:center">${l.qty}</span><button class="kp-ib light" data-plus="${i}" aria-label="Add one ${p.name}" style="width:36px;height:36px"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></button></div></div>`;
      }).join("");
      $$("[data-minus]").forEach((b) => b.addEventListener("click", () => { const bg = getBag(); const l = bg[+b.dataset.minus]; l.qty--; setBag(bg.filter((x) => x.qty > 0)); render(); }));
      $$("[data-plus]").forEach((b) => b.addEventListener("click", () => { const bg = getBag(); bg[+b.dataset.plus].qty++; setBag(bg); render(); }));

      const subtotal = bag.reduce((s, l) => s + byId(l.id).price * l.qty, 0);
      const most = maxCoins(bag);
      const half = Math.floor(most / 2 / 50) * 50;
      const opts = [{ v: 0, top: "None", sub: "Keep them" }, ...(half > 0 && half < most ? [{ v: half, top: half.toLocaleString("en-CA"), sub: money(half / 100) + " off" }] : []), ...(most > 0 ? [{ v: most, top: most.toLocaleString("en-CA"), sub: money(most / 100) + " off" }] : [])];
      if (coins === null || !opts.some((o) => o.v === coins)) coins = most;
      $("#coin-opts").innerHTML = opts.map((o) => `<button class="lit-pill filter st-coinpill" type="button" data-coins="${o.v}" aria-pressed="${o.v === coins}"><b>${o.top}</b><small>${o.sub}</small></button>`).join("");
      $$("[data-coins]").forEach((b) => b.addEventListener("click", () => { coins = +b.dataset.coins; render(); }));
      $("#coins-left").textContent = "You keep " + (COIN_BALANCE - coins).toLocaleString("en-CA") + " Kinscoins for next time.";
      $$("[data-ship]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.ship === ship)));
      $("#ship-title").textContent = ship === "pickup" ? "Lobby desk, event night" : "Ships in Canada";
      $("#ship-sub").textContent = ship === "pickup" ? "Show your order code to pick it up" : "Arrives in 3 to 7 business days";
      const off = coins / COINS_PER_DOLLAR;
      const shipCost = ship === "pickup" ? 0 : SHIPPING;
      const taxed = subtotal - off + shipCost;
      const tax = Math.round(taxed * HST * 100) / 100;
      const total = taxed + tax;
      $("#s-sub").textContent = money(subtotal);
      $("#s-coins").textContent = coins ? "−" + money(off) : "$0.00";
      $("#s-ship-label").textContent = ship === "pickup" ? "Pickup" : "Shipping";
      $("#s-ship").textContent = shipCost ? money(shipCost) : "Free";
      $("#s-tax").textContent = money(tax);
      $("#s-total").textContent = money(total);
      $("#pay").textContent = "Pay " + money(total);
      $("#pay").onclick = () => {
        write("kp_store_last_order", { bag, coins, ship, subtotal, off, shipCost, tax, total, code: "K" + Math.random().toString(36).slice(2, 5).toUpperCase() });
        setBag([]);
        location.href = "order.html";
      };
    };
    $$("[data-ship]").forEach((b) => b.addEventListener("click", () => { ship = b.dataset.ship; render(); }));
    $("#coin-rule").textContent = "100 Kinscoins = $1.00. They can pay up to 20% of each item.";
    $("#coin-balance").textContent = "You have " + COIN_BALANCE.toLocaleString("en-CA") + " Kinscoins";
    render();
  }

  /* ---------- order placed ---------- */
  if (page === "order") {
    const o = read("kp_store_last_order", null);
    if (!o) { location.replace("store.html"); return; }
    $("#code").textContent = o.code;
    $("#lines").innerHTML = o.bag.map((l) => { const p = byId(l.id); return `<div class="kp-line"><span>${p.name}${l.size ? ", " + l.size : ""}${l.qty > 1 ? " × " + l.qty : ""}</span><span>${money(p.price * l.qty)}</span></div>`; }).join("")
      + (o.coins ? `<div class="kp-line"><span>Kinscoins used (${o.coins.toLocaleString("en-CA")})</span><span>−${money(o.off)}</span></div>` : "")
      + `<div class="kp-line"><span>${o.ship === "pickup" ? "Pickup" : "Shipping"}</span><span>${o.shipCost ? money(o.shipCost) : "Free"}</span></div>`
      + `<div class="kp-line"><span>HST (13%)</span><span>${money(o.tax)}</span></div>`;
    $("#total").textContent = money(o.total);
    $("#left").textContent = (COIN_BALANCE - o.coins).toLocaleString("en-CA") + " Kinscoins left.";
    $("#lead").textContent = o.ship === "pickup" ? "Your order is set aside for you. Show this code at the lobby desk on event night." : "Your order will ship soon. Keep this code to track it.";
  }
})();
