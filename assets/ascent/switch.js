/*
  Ascent mode switch. Loaded (deferred) on every page and kept tiny.

  - Renders the mode switch, a REMOVE BEFORE FLIGHT tag drawn in SVG, as a
    real switch (role="switch", aria-checked, native button keyboard handling),
    docked at the top right of the header in both modes. Every few seconds the
    tag dips on its ring, the same way it does under the pointer, which is the
    only hint that it can be pulled.
  - Remembers the choice in localStorage ("ascent-mode"). ?mode=creative or
    ?mode=professional overrides it, so a resume can link straight in.
  - Imports ascent.js, and with it everything creative, only the first time
    creative mode turns on. Professional mode never downloads any of it.
*/
(() => {
  const me = document.currentScript;
  const BASE = (me && me.dataset.base) || "";
  const V = (me && me.dataset.v) || "";
  const KEY = "ascent-mode";
  const html = document.documentElement;

  const store = {
    get() {
      try {
        return localStorage.getItem(KEY);
      } catch (e) {
        return null;
      }
    },
    set(v) {
      try {
        localStorage.setItem(KEY, v);
      } catch (e) {}
    },
  };

  const param = new URLSearchParams(location.search).get("mode");
  if (param === "creative" || param === "professional") store.set(param);
  let creative = (param || store.get()) === "creative";

  // The switch is a REMOVE BEFORE FLIGHT tag, the red streamer pinned to an
  // aircraft or rocket on the ground. Pulling it (creative mode) slides the pin
  // out and swings the tag loose; the label underneath names the current mode.
  const PRO = me.dataset.labelPro || "Professional";
  const CRE = me.dataset.labelCre || "Creative";
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "ascent-switch";
  btn.setAttribute("role", "switch");
  btn.setAttribute("aria-label", `${CRE} mode`);
  btn.setAttribute("aria-checked", "false");
  btn.innerHTML =
    '<svg viewBox="0 0 216 52" aria-hidden="true" focusable="false">' +
    '<rect class="as-socket" x="200" y="18" width="14" height="16" rx="3"/>' +
    '<g class="as-pin"><rect x="176" y="23" width="32" height="6" rx="3"/><circle cx="176" cy="26" r="7"/></g>' +
    '<g class="as-tag">' +
    '<rect class="as-cloth" x="4" y="6" width="160" height="40" rx="2.5"/>' +
    '<rect class="as-stitch" x="8.5" y="10.5" width="151" height="31" rx="1.5"/>' +
    '<text class="as-words" x="16" y="30.5" textLength="136" lengthAdjust="spacingAndGlyphs">REMOVE BEFORE FLIGHT</text>' +
    '<circle class="as-grommet" cx="166" cy="26" r="5.5"/>' +
    "</g>" +
    "</svg>" +
    '<span class="ascent-switch-state"></span>';
  const state = btn.querySelector(".ascent-switch-state");
  const show = (on) => {
    btn.setAttribute("aria-checked", String(on));
    state.textContent = on ? CRE : PRO;
    btn.title = on ? `Back to the ${PRO.toLowerCase()} site` : `${CRE} mode`;
  };
  show(false);
  document.body.append(btn);

  // Dock the tag inside the theme's fixed navbar, at its right edge, the same
  // spot it holds in the creative header. If the nav links reach that far, they
  // slide left to make room. If there is no room to slide (a narrow window with
  // the full menu showing), the tag falls back to just below the navbar. On
  // phones the stylesheet places it beside the menu button instead.
  const place = () => {
    const nav = document.getElementById("navbar");
    const box = nav && nav.querySelector(".container, .container-fluid");
    if (box) box.style.paddingRight = "";
    btn.classList.remove("is-docked");
    const fixed = nav && getComputedStyle(nav).position === "fixed";
    const r = fixed ? nav.getBoundingClientRect() : null;
    btn.style.setProperty("--ascent-switch-top", `${Math.round((r ? r.bottom : 0) + 10)}px`);
    if (!r || !box || innerWidth <= 576) return;

    btn.classList.add("is-docked");
    const tag = btn.getBoundingClientRect();
    const items = [...nav.querySelectorAll(".navbar-brand, .nav-item, .navbar-nav > *, button")]
      .map((n) => n.getBoundingClientRect())
      .filter((b) => b.width > 0 && b.height > 0);
    const left = Math.min(...items.map((b) => b.left));
    const right = Math.max(...items.map((b) => b.right));
    const shift = Math.ceil(right - (tag.left - 14));
    if (items.length && shift > 0) {
      if (left - shift < box.getBoundingClientRect().left + 8) {
        btn.classList.remove("is-docked");
        return;
      }
      box.style.paddingRight = `${parseFloat(getComputedStyle(box).paddingRight) + shift}px`;
    }
    btn.style.setProperty("--ascent-switch-top", `${Math.max(0, Math.round(r.top + (r.height - tag.height) / 2))}px`);
  };
  addEventListener("resize", place, { passive: true });
  addEventListener("load", place, { once: true });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(place);
  place();

  let mod = null;
  const load = () => (mod ||= import(`${BASE}/assets/ascent/ascent.js?v=${V}`));

  // Mode changes run one at a time, so fast double clicks can't interleave.
  let queue = Promise.resolve();
  const apply = (on, animate) =>
    (queue = queue.then(async () => {
      show(on);
      try {
        if (on) await (await load()).enter({ base: BASE, v: V, animate });
        else if (mod) await (await mod).exit({ animate });
      } catch (e) {
        // If creative mode fails to load, stay on the professional site.
        creative = false;
        show(false);
      }
      html.classList.remove("ascent-boot");
    }));

  btn.addEventListener("click", () => {
    creative = !creative;
    store.set(creative ? "creative" : "professional");
    apply(creative, true);
  });

  if (creative) apply(true, false);
  else html.classList.remove("ascent-boot");
  // Never leave the page hidden, even if loading stalls.
  setTimeout(() => html.classList.remove("ascent-boot"), 6000);
})();
