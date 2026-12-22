/* Opens and closes the Kins products menu behind the logo. It is a native dialog, so Escape closes it too. */
(function () {
  var pill = document.getElementById("ks-open");
  var menu = document.getElementById("ks-menu");
  if (!pill || !menu || !menu.showModal) return;
  var calm = window.matchMedia("(prefers-reduced-motion: reduce)");
  var wide = window.matchMedia("(min-width: 768px)");

  pill.addEventListener("click", function () {
    var r = pill.getBoundingClientRect();
    menu.style.setProperty("--ks-top", r.bottom + 10 + "px");
    menu.style.setProperty("--ks-left", r.left + "px");
    menu.showModal();
    menu.focus({ preventScroll: true }); // the menu itself, so no box is drawn around its first button
    pill.setAttribute("aria-expanded", "true");
    document.body.style.overflow = "hidden";
    if (!wide.matches && !calm.matches) {
      menu.animate([{ transform: "translateY(100%)" }, { transform: "translateY(0)" }], { duration: 320, easing: "cubic-bezier(0.22, 1, 0.36, 1)" });
    }
  });
  menu.addEventListener("close", function () {
    pill.setAttribute("aria-expanded", "false");
    document.body.style.overflow = "";
  });
  menu.addEventListener("click", function (e) {
    if (e.target === menu) {
      var r = menu.getBoundingClientRect(); // a tap outside the menu lands on the dialog too
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) menu.close();
    } else if (e.target.closest("[data-ks-close]")) menu.close();
  });
  wide.addEventListener("change", function () { if (menu.open) menu.close(); });

  // Swipe the top of the sheet down to close it, like the sheets in Kinsmusic.
  var top = menu.querySelector(".ks-top");
  var drag = null;
  top.addEventListener("pointerdown", function (e) {
    if (e.target.closest("button")) return;
    drag = { y: e.clientY, t: performance.now(), dy: 0 };
    top.setPointerCapture(e.pointerId);
  });
  top.addEventListener("pointermove", function (e) {
    if (!drag) return;
    drag.dy = Math.max(0, e.clientY - drag.y);
    menu.style.transform = "translateY(" + drag.dy + "px)";
  });
  function drop(e) {
    if (!drag) return;
    var d = drag;
    drag = null;
    menu.style.transform = "";
    var fast = d.dy / Math.max(1, performance.now() - d.t) > 0.5;
    if (e.type === "pointerup" && (d.dy > 110 || (fast && d.dy > 30))) menu.close();
  }
  top.addEventListener("pointerup", drop);
  top.addEventListener("pointercancel", drop);
})();
