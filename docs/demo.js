// ═══════════════════════════════════════════════════════════════════════════
// ShopKit docs — demo behaviours
// ───────────────────────────────────────────────────────────────────────────
// ShopKit is CSS-only: state lives in real DOM signals (aria-pressed,
// aria-expanded, [hidden], <dialog open>) and the AUTHOR flips them. This file
// is the ~100 lines of glue the docs pages use to do that, written as plain
// delegated handlers so it is easy to copy into a project. Nothing here is
// required by the library.
//
//   .sk-wishlist                     click → toggle aria-pressed
//   .sk-swatches > .sk-swatch        click → single-select within the group
//   .sk-stepper                      −/+ buttons step the number input (min/max)
//   [aria-controls][aria-expanded]   toggles its target: <dialog> → showModal(),
//                                    anything else → the `hidden` attribute
//   [data-close]                     closes the nearest <dialog>
//   .sk-announcement__close          hides its announcement bar
//   .sk-tabs                         ARIA tabs: roving tabindex, arrows (RTL-aware)
// ═══════════════════════════════════════════════════════════════════════════
(function () {
  "use strict";

  function isDisabled(el) {
    return el.disabled || el.getAttribute("aria-disabled") === "true";
  }

  // ── Disclosure triggers (drawer, mega-menu, …) ──
  function target(trigger) {
    return document.getElementById(trigger.getAttribute("aria-controls"));
  }
  function setExpanded(trigger, on) {
    trigger.setAttribute("aria-expanded", on ? "true" : "false");
  }
  function closePopup(trigger) {
    var t = target(trigger);
    if (!t || t.tagName === "DIALOG") return;
    t.hidden = true;
    setExpanded(trigger, false);
  }
  function openTriggers() {
    return document.querySelectorAll('[aria-controls][aria-expanded="true"]');
  }

  document.addEventListener("click", function (e) {
    var el;

    if ((el = e.target.closest(".sk-wishlist"))) {
      if (!isDisabled(el)) {
        el.setAttribute("aria-pressed", el.getAttribute("aria-pressed") === "true" ? "false" : "true");
      }
      return;
    }

    if ((el = e.target.closest(".sk-swatches .sk-swatch"))) {
      if (isDisabled(el)) return;
      el.closest(".sk-swatches").querySelectorAll(".sk-swatch").forEach(function (s) {
        s.setAttribute("aria-pressed", s === el ? "true" : "false");
      });
      return;
    }

    if ((el = e.target.closest(".sk-stepper__btn"))) {
      var stepper = el.closest(".sk-stepper");
      var input = stepper.querySelector(".sk-stepper__input");
      var buttons = stepper.querySelectorAll(".sk-stepper__btn");
      var min = input.min === "" ? 1 : Number(input.min);
      var max = input.max === "" ? Infinity : Number(input.max);
      var next = (Number(input.value) || min) + (el === buttons[0] ? -1 : 1);
      input.value = Math.min(max, Math.max(min, next));
      buttons[0].disabled = Number(input.value) <= min;
      buttons[buttons.length - 1].disabled = Number(input.value) >= max;
      return;
    }

    if ((el = e.target.closest("[data-close]"))) {
      var dlg = el.closest("dialog");
      if (dlg) dlg.close();
      return;
    }

    if ((el = e.target.closest(".sk-announcement__close"))) {
      el.closest(".sk-announcement").hidden = true;
      return;
    }

    var trigger = e.target.closest("[aria-controls][aria-expanded]");
    // Any click outside an open popup (and not on its trigger) dismisses it.
    openTriggers().forEach(function (t) {
      var panel = target(t);
      if (t !== trigger && panel && !panel.contains(e.target)) closePopup(t);
    });
    if (!trigger) return;
    var t = target(trigger);
    if (!t) return;
    if (t.tagName === "DIALOG") {
      t.showModal();
      setExpanded(trigger, true);
      t.addEventListener("close", function () {
        setExpanded(trigger, false);
        trigger.focus();
      }, { once: true });
    } else {
      var open = t.hidden;
      t.hidden = !open;
      setExpanded(trigger, open);
    }
  });

  // Escape closes a non-modal popup and returns focus to its trigger
  // (<dialog> handles Escape natively).
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape") return;
    openTriggers().forEach(function (t) {
      var panel = target(t);
      if (!panel || panel.tagName === "DIALOG") return;
      closePopup(t);
      t.focus();
    });
  });

  // A modal <dialog> does not close on backdrop click by itself.
  document.addEventListener("click", function (e) {
    var d = e.target;
    if (d.tagName !== "DIALOG" || !d.open) return;
    var r = d.getBoundingClientRect();
    var inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
    if (!inside) d.close();
  });

  // ── ARIA tabs: roving tabindex + panel toggle (works for any .sk-tabs) ──
  document.querySelectorAll(".sk-tabs").forEach(function (tabs) {
    var list = tabs.querySelector('[role="tablist"]');
    if (!list) return;
    var tabEls = Array.prototype.slice.call(list.querySelectorAll('[role="tab"]'));
    function select(tab) {
      tabEls.forEach(function (t) {
        var on = t === tab;
        t.setAttribute("aria-selected", on ? "true" : "false");
        t.tabIndex = on ? 0 : -1;
        var panel = document.getElementById(t.getAttribute("aria-controls"));
        if (panel) panel.hidden = !on;
      });
    }
    list.addEventListener("click", function (e) {
      var tab = e.target.closest('[role="tab"]');
      if (tab && !isDisabled(tab)) select(tab);
    });
    list.addEventListener("keydown", function (e) {
      var enabled = tabEls.filter(function (t) { return !isDisabled(t); });
      var i = enabled.indexOf(document.activeElement);
      if (i < 0) return;
      // Arrow keys follow the VISUAL order, so they swap under dir="rtl".
      var rtl = getComputedStyle(list).direction === "rtl";
      var fwd = rtl ? "ArrowLeft" : "ArrowRight", back = rtl ? "ArrowRight" : "ArrowLeft";
      var next;
      if (e.key === fwd) next = enabled[(i + 1) % enabled.length];
      else if (e.key === back) next = enabled[(i - 1 + enabled.length) % enabled.length];
      else if (e.key === "Home") next = enabled[0];
      else if (e.key === "End") next = enabled[enabled.length - 1];
      if (next) { e.preventDefault(); select(next); next.focus(); }
    });
  });
})();
