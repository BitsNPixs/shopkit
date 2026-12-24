// ═══════════════════════════════════════════════════════════════════════════
// ShopKit — Floating Theme Customizer
// ───────────────────────────────────────────────────────────────────────────
// A self-contained, drop-in widget. Include it on ANY page that links
// dist/shopkit.css and it injects a floating button + panel that re-skins the
// page live (mode · brand · radius · gutter · section rhythm · motion · dir),
// persists the choice to localStorage, and hands back a paste-ready :root block.
//
//     <script src="customizer.js"></script>          (in <head>, NOT deferred)
//
// Load it as a plain blocking script in <head> so the saved theme is applied
// before first paint (no flash of the default theme); the UI itself is injected
// once the DOM is ready. Add `data-ui="none"` to apply + persist the theme
// without the floating button — for pages that render their own controls
// through the small API below:
//
//     ShopKitCustomizer.get()            → { state, touched }
//     ShopKitCustomizer.set(key, value)  → validate, apply, persist
//     ShopKitCustomizer.reset()
//     document.addEventListener("shopkit:themechange", …)   // fired after every change
//
// It only writes attributes on <html> (data-theme / data-brand / data-motion /
// dir) and a handful of semantic CSS variables — exactly the public runtime
// theming surface — so nothing here is ShopKit-internal. Zero dependencies.
// ═══════════════════════════════════════════════════════════════════════════
(function () {
  "use strict";

  var KEY = "shopkit-customizer";
  var root = document.documentElement;
  var script = document.currentScript;
  var showUi = !(script && script.getAttribute("data-ui") === "none");

  // Defaults mirror the library's own defaults (see tokens/_semantic.scss).
  // NOTE: `section` here is only the slider's starting position — the library's
  // real default is a fluid clamp(), so we must never force this onto <html>
  // unless the user has actually moved the knob (see `touched` below).
  var DEFAULTS = {
    mode: "system",   // light · dark · system
    brand: "aurora",  // aurora · verde · ember
    radius: 10,       // px  → --sk-radius
    gutter: 24,       // px  → --sk-space-gutter
    section: 72,      // px  → --sk-space-section
    motion: "on",     // on · off
    dir: "ltr",       // ltr · rtl
  };

  // Validation surface for every knob — used to sanitise anything read back
  // from localStorage before it can reach the DOM / an innerHTML string.
  var KNOBS = {
    mode:    { type: "enum", values: ["light", "dark", "system"] },
    brand:   { type: "enum", values: ["aurora", "verde", "ember"] },
    radius:  { type: "num", min: 0, max: 24 },
    gutter:  { type: "num", min: 8, max: 48 },
    section: { type: "num", min: 32, max: 128 },
    motion:  { type: "enum", values: ["on", "off"] },
    dir:     { type: "enum", values: ["ltr", "rtl"] },
  };

  var state;         // current values (all keys present, defaults for untouched)
  var touched;       // { key: true } for knobs the user has explicitly set
  load();

  // Coerce one persisted value to a safe primitive, or null if unusable.
  function sanitize(key, raw) {
    var k = KNOBS[key];
    if (!k) return null;
    if (k.type === "enum") {
      return k.values.indexOf(raw) !== -1 ? raw : null;
    }
    var n = parseInt(raw, 10);
    if (isNaN(n)) return null;
    if (n < k.min) n = k.min;
    if (n > k.max) n = k.max;
    return n;
  }

  // ── Persistence ──
  // Only keys the user actually touched are persisted; on load only those keys
  // are marked touched, so untouched knobs fall back to the stylesheet default
  // instead of being pinned to the JS defaults (esp. the fluid `section`).
  function load() {
    state = {};
    touched = {};
    var saved = {};
    try { saved = JSON.parse(localStorage.getItem(KEY) || "{}"); } catch (e) { saved = {}; }
    if (!saved || typeof saved !== "object") saved = {};
    Object.keys(KNOBS).forEach(function (key) {
      state[key] = DEFAULTS[key];
      if (!Object.prototype.hasOwnProperty.call(saved, key)) return;
      var v = sanitize(key, saved[key]);
      if (v === null) return;           // invalid/unknown → keep default, untouched
      state[key] = v;
      touched[key] = true;
    });
  }
  function save() {
    try {
      var out = {};
      Object.keys(touched).forEach(function (k) { out[k] = state[k]; });
      localStorage.setItem(KEY, JSON.stringify(out));
    } catch (e) { /* ignore */ }
  }

  // ── Apply state → the page (only public theming hooks) ──
  function apply() {
    if (state.mode === "system") root.removeAttribute("data-theme");
    else root.setAttribute("data-theme", state.mode);

    // Only write what differs from the page's own defaults: aurora is the
    // un-attributed default brand, and `dir` is left alone until chosen.
    if (state.brand === "aurora") root.removeAttribute("data-brand");
    else root.setAttribute("data-brand", state.brand);
    if (touched.dir) root.setAttribute("dir", state.dir);

    if (state.motion === "off") root.setAttribute("data-motion", "off");
    else root.removeAttribute("data-motion");

    // Custom properties are inline overrides: only write them for knobs the
    // user has actually changed. Untouched knobs are removed so the library's
    // own default (a fluid clamp for section) stays in force.
    applyVar("--sk-radius", "radius", state.radius + "px");
    applyVar("--sk-space-gutter", "gutter", state.gutter + "px");
    applyVar("--sk-space-section", "section", state.section + "px");
  }
  function applyVar(prop, key, val) {
    if (touched[key]) root.style.setProperty(prop, val);
    else root.style.removeProperty(prop);
  }

  // ── Public API: one source of truth for every control surface on the page ──
  function notify() {
    document.dispatchEvent(new CustomEvent("shopkit:themechange", {
      detail: { state: Object.assign({}, state), touched: Object.assign({}, touched) },
    }));
  }
  function setKnob(key, raw) {
    var v = sanitize(key, raw);
    if (v === null) return false;
    state[key] = v;
    touched[key] = true;
    apply(); save(); notify();
    return true;
  }
  function resetAll() {
    var hadDir = touched.dir;
    state = Object.assign({}, DEFAULTS);
    touched = {};
    if (hadDir) root.setAttribute("dir", DEFAULTS.dir);
    apply(); save(); notify();
  }
  window.ShopKitCustomizer = {
    get: function () {
      return { state: Object.assign({}, state), touched: Object.assign({}, touched) };
    },
    set: setKnob,
    reset: resetAll,
  };

  // The paste-ready override block. Variables are listed for every knob the
  // user has set (`touched`) — the same test `apply()` uses — so the block
  // always matches what is actually applied to the page.
  function themeCss() {
    var lines = [];
    if (state.mode !== "system") lines.push('/* set data-theme="' + state.mode + '" on <html> */');
    if (state.brand !== "aurora") lines.push('/* set data-brand="' + state.brand + '" on <html> */');
    if (state.dir !== "ltr") lines.push('/* set dir="' + state.dir + '" on <html> */');
    if (state.motion !== "on") lines.push('/* set data-motion="off" on <html> */');
    var vars = [];
    if (touched.radius) vars.push("  --sk-radius: " + state.radius + "px;");
    if (touched.gutter) vars.push("  --sk-space-gutter: " + state.gutter + "px;");
    if (touched.section) vars.push("  --sk-space-section: " + state.section + "px;");
    var css = lines.join("\n");
    if (vars.length) css += (css ? "\n" : "") + ":root {\n" + vars.join("\n") + "\n}";
    return css || ":root { /* defaults — nothing to override */ }";
  }

  // ── Injected styles (panel chrome only; controls reuse sk- classes) ──
  var CSS = [
    ".skc-fab{position:fixed;inset-block-end:1.25rem;inset-inline-end:1.25rem;z-index:2147483000;",
    "inline-size:3.25rem;block-size:3.25rem;border-radius:50%;border:0;cursor:pointer;",
    "display:inline-flex;align-items:center;justify-content:center;",
    "background:var(--sk-color-primary);color:var(--sk-color-primary-contrast);",
    "box-shadow:var(--sk-shadow-lg);transition:transform var(--sk-dur-fast) var(--sk-ease-standard)}",
    ".skc-fab:hover{transform:translateY(-2px)}",
    ".skc-fab:focus-visible{outline:3px solid var(--sk-color-primary);outline-offset:2px}",
    ".skc-fab svg{inline-size:1.5rem;block-size:1.5rem}",
    ".skc-panel{position:fixed;inset-block-end:5.25rem;inset-inline-end:1.25rem;z-index:2147483001;",
    "inline-size:min(20rem,calc(100vw - 2rem));max-block-size:min(38rem,calc(100dvh - 6.5rem));overflow-y:auto;",
    "display:none;flex-direction:column;gap:var(--sk-space-4);padding:var(--sk-space-5);",
    "background:var(--sk-color-surface);color:var(--sk-color-text);border:1px solid var(--sk-color-border);",
    "border-radius:var(--sk-radius-lg);box-shadow:var(--sk-shadow-xl);font-family:var(--sk-font-body)}",
    ".skc-panel[data-open]{display:flex}",
    ".skc-head{display:flex;align-items:center;justify-content:space-between;gap:var(--sk-space-3)}",
    ".skc-head h2{margin:0;font-size:var(--sk-text-md);font-weight:var(--sk-weight-semibold);font-family:var(--sk-font-heading)}",
    ".skc-x{border:0;background:transparent;color:var(--sk-color-text-muted);cursor:pointer;font-size:1.1rem;line-height:1;padding:.25rem;border-radius:var(--sk-radius-sm)}",
    ".skc-x:hover{background:var(--sk-color-surface-sunken);color:var(--sk-color-text)}",
    ".skc-row{display:flex;flex-direction:column;gap:var(--sk-space-2)}",
    ".skc-row>.skc-lbl{display:flex;align-items:baseline;justify-content:space-between;font-size:var(--sk-text-sm);font-weight:var(--sk-weight-medium)}",
    ".skc-row .skc-val{color:var(--sk-color-text-muted);font-family:var(--sk-font-mono);font-size:var(--sk-text-xs)}",
    ".skc-seg{display:flex;gap:.25rem}",
    ".skc-seg button{flex:1;min-block-size:2rem;padding-inline:var(--sk-space-2);border:1px solid var(--sk-color-border);",
    "background:var(--sk-color-surface);color:var(--sk-color-text-muted);border-radius:var(--sk-radius-sm);cursor:pointer;",
    "font:inherit;font-size:var(--sk-text-xs)}",
    ".skc-seg button:hover{background:var(--sk-color-surface-sunken)}",
    ".skc-seg button[aria-pressed=true]{background:var(--sk-color-primary);color:var(--sk-color-primary-contrast);border-color:var(--sk-color-primary)}",
    ".skc-seg button:focus-visible{outline:3px solid var(--sk-color-primary);outline-offset:1px}",
    ".skc-range{inline-size:100%;accent-color:var(--sk-color-primary)}",
    ".skc-out{margin:0;padding:var(--sk-space-3);background:var(--sk-color-surface-sunken);border-radius:var(--sk-radius-sm);",
    "font-family:var(--sk-font-mono);font-size:var(--sk-text-2xs);color:var(--sk-color-text);white-space:pre-wrap;word-break:break-word;max-block-size:9rem;overflow:auto}",
    ".skc-actions{display:flex;gap:var(--sk-space-2)}",
    ".skc-actions button{flex:1}",
  ].join("");

  // ── Build the DOM ──
  function seg(label, valId, options, key) {
    var buttons = options.map(function (o) {
      return '<button type="button" data-key="' + key + '" data-value="' + o.v + '" aria-pressed="' +
        (state[key] === o.v) + '">' + o.t + "</button>";
    }).join("");
    return '<div class="skc-row"><div class="skc-lbl"><span>' + label +
      "</span></div><div class=\"skc-seg\" role=\"group\" aria-label=\"" + label + '">' + buttons + "</div></div>";
  }
  function range(label, key, min, max, unit) {
    return '<div class="skc-row"><div class="skc-lbl"><span>' + label +
      '</span><span class="skc-val" data-out="' + key + '">' + state[key] + unit + "</span></div>" +
      '<input class="skc-range" type="range" min="' + min + '" max="' + max + '" value="' + state[key] +
      '" data-range="' + key + '" aria-label="' + label + '"></div>';
  }

  function build() {
    var style = document.createElement("style");
    style.textContent = CSS;
    document.head.appendChild(style);

    var fab = document.createElement("button");
    fab.className = "skc-fab";
    fab.type = "button";
    fab.setAttribute("aria-label", "Theme customizer");
    fab.setAttribute("aria-expanded", "false");
    fab.setAttribute("aria-controls", "skc-panel");
    fab.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">' +
      '<circle cx="13.5" cy="6.5" r="2.5"/><circle cx="6.5" cy="12" r="2.5"/><circle cx="17" cy="14.5" r="2.5"/>' +
      '<circle cx="9.5" cy="18.5" r="2.5"/><path d="M12 2a10 10 0 1 0 0 20"/></svg>';

    var panel = document.createElement("section");
    panel.className = "skc-panel";
    panel.id = "skc-panel";
    panel.setAttribute("aria-label", "Theme customizer");
    panel.innerHTML =
      '<div class="skc-head"><h2>Customize</h2><button type="button" class="skc-x" aria-label="Close">✕</button></div>' +
      seg("Mode", null, [{ v: "light", t: "Light" }, { v: "dark", t: "Dark" }, { v: "system", t: "System" }], "mode") +
      seg("Brand", null, [{ v: "aurora", t: "Aurora" }, { v: "verde", t: "Verde" }, { v: "ember", t: "Ember" }], "brand") +
      range("Radius", "radius", 0, 24, "px") +
      range("Gutter", "gutter", 8, 48, "px") +
      range("Section rhythm", "section", 32, 128, "px") +
      seg("Motion", null, [{ v: "on", t: "On" }, { v: "off", t: "Off" }], "motion") +
      seg("Direction", null, [{ v: "ltr", t: "LTR" }, { v: "rtl", t: "RTL" }], "dir") +
      '<div class="skc-row"><div class="skc-lbl"><span>Your theme</span></div><pre class="skc-out" id="skc-out"></pre></div>' +
      '<div class="skc-actions"><button type="button" class="sk-btn sk-btn--sm" data-act="copy">Copy CSS</button>' +
      '<button type="button" class="sk-btn sk-btn--ghost sk-btn--sm" data-act="reset">Reset</button></div>';

    document.body.appendChild(fab);
    document.body.appendChild(panel);
    wire(fab, panel);
    refreshOut(panel);
  }

  function refreshSegs(panel) {
    panel.querySelectorAll(".skc-seg button").forEach(function (b) {
      b.setAttribute("aria-pressed", String(state[b.dataset.key] === b.dataset.value));
    });
  }
  function refreshOut(panel) {
    var out = panel.querySelector("#skc-out");
    if (out) out.textContent = themeCss();
  }

  // Best-effort synchronous copy for insecure / file:// contexts with no
  // Clipboard API. Returns true only if the copy actually succeeded.
  function legacyCopy(text) {
    try {
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.insetBlockStart = "-9999px";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      ta.setSelectionRange(0, text.length);
      var ok = document.execCommand("copy");
      document.body.removeChild(ta);
      return ok;
    } catch (e) { return false; }
  }

  function refreshRanges(panel) {
    panel.querySelectorAll("input[data-range]").forEach(function (r) {
      var key = r.dataset.range;
      r.value = state[key];
      var out = panel.querySelector('[data-out="' + key + '"]');
      if (out) out.textContent = state[key] + "px";
    });
  }

  function wire(fab, panel) {
    function isOpen() { return panel.hasAttribute("data-open"); }
    function open(o, returnFocus) {
      if (o) {
        panel.setAttribute("data-open", "");
        fab.setAttribute("aria-expanded", "true");
        // Move focus into the panel. The FAB stays visible beneath it (the
        // panel sits above, not over, the button) and acts as the toggle.
        var first = panel.querySelector(".skc-x");
        if (first) first.focus();
      } else {
        panel.removeAttribute("data-open");
        fab.setAttribute("aria-expanded", "false");
        if (returnFocus !== false) fab.focus();
      }
    }
    fab.addEventListener("click", function () { open(!isOpen()); });
    panel.querySelector(".skc-x").addEventListener("click", function () { open(false); });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && isOpen()) open(false);
    });
    // Click outside the panel (and not on the toggle) dismisses it; focus is
    // left wherever the user clicked.
    document.addEventListener("pointerdown", function (e) {
      if (!isOpen() || panel.contains(e.target) || fab.contains(e.target)) return;
      open(false, false);
    });

    // Controls write through the shared API; the panel repaints from the
    // change event, so it also follows changes made by other controls on the
    // page (or another tab's UI via ShopKitCustomizer.set).
    panel.querySelectorAll(".skc-seg button").forEach(function (b) {
      b.addEventListener("click", function () { setKnob(b.dataset.key, b.dataset.value); });
    });
    panel.querySelectorAll("input[data-range]").forEach(function (r) {
      r.addEventListener("input", function () { setKnob(r.dataset.range, r.value); });
    });
    document.addEventListener("shopkit:themechange", function () {
      refreshSegs(panel); refreshRanges(panel); refreshOut(panel);
    });

    // Actions
    panel.querySelector('[data-act="copy"]').addEventListener("click", function (e) {
      var btn = e.currentTarget;
      var txt = themeCss();
      var done = function () { btn.textContent = "Copied ✓"; setTimeout(function () { btn.textContent = "Copy CSS"; }, 1400); };
      var fail = function () { btn.textContent = "Press Ctrl+C"; setTimeout(function () { btn.textContent = "Copy CSS"; }, 1800); };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(txt).then(done, function () {
          if (legacyCopy(txt)) done(); else fail();
        });
      } else {
        if (legacyCopy(txt)) done(); else fail();
      }
    });
    panel.querySelector('[data-act="reset"]').addEventListener("click", resetAll);
  }

  // ── Boot: apply saved state immediately, then inject the UI ──
  apply();
  if (showUi) {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", build);
    } else {
      build();
    }
  }
})();
