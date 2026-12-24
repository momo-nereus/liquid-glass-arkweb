/*!
 * Liquid Glass for the Web
 * CSS + SVG refraction with HarmonyOS ArkWeb and Android WebView adapters.
 *
 * Refraction engine: Hyalite 0.5.0 (MIT) (c) 2026 VII-Cae (VII)
 * https://github.com/VII-Cae/hyalite--liquid-glass
 * License for this wrapper: MIT. See LICENSE and vendor/HYALITE-LICENSE.txt.
 */
(function (global) {
  "use strict";

  var VERSION = "1.1.0";

  /* Tuned presets. Values are intentionally modest on dispersion (0) for mobile GPUs. */
  var PRESETS = {
    panel: { bevel: 34, thickness: 86, slope: 3.05, shape: "squircle", blur: 0.5, dispersion: 0, shade: 0.28, rim: 2.45, edgeW: 3, sat: 1, edge: 0.52, light: -45, smooth: 1 },
    pill: { bevel: 20, thickness: 54, slope: 2.9, shape: "squircle", blur: 0.45, dispersion: 0, shade: 0.26, rim: 2.2, edgeW: 2.4, sat: 1, edge: 0.5, light: -45, smooth: 1 },
    bubble: { bevel: 22, thickness: 56, slope: 3.0, shape: "squircle", blur: 0.45, dispersion: 0, shade: 0.26, rim: 2.35, edgeW: 2.4, sat: 1, edge: 0.52, light: -45, smooth: 1 },
    mini: { bevel: 14, thickness: 34, slope: 2.8, shape: "squircle", blur: 0.4, dispersion: 0, shade: 0.26, rim: 2.0, edgeW: 2, sat: 1, edge: 0.5, light: -45, smooth: 1 }
  };

  var DEFAULTS = {
    selector: ".lg-glass",
    scope: null,
    root: null,
    rootMargin: "60px 0px",
    threshold: 0,
    storageKey: "liquid-glass",
    defaultEnabled: true,
    arkForce: true,
    androidForce: true,
    forceEngine: false,
    options: PRESETS.panel,
    onStateChange: null,
    watchMutations: true
  };

  var active = null;

  function isArkWeb() {
    var ua = (global.navigator && global.navigator.userAgent) || "";
    return /OpenHarmony|ArkWeb|HarmonyOS/i.test(ua);
  }

  /* Android WebView / in-app shell. Kept conservative: Gecko/Firefox and WebKit-style UAs are excluded. */
  function isAndroidShell() {
    var nav = global.navigator || {};
    var ua = nav.userAgent || "";
    var vendor = String(nav.vendor || "");
    if (!/Android/i.test(ua)) return false;
    if (/Firefox\/|Gecko\/\d+/i.test(ua) && !/Chrome\/|Chromium\//i.test(ua)) return false;
    return /Google Inc/i.test(vendor) || /;\s*wv\)/i.test(ua);
  }

  function assign(target, source) {
    if (!source) return target;
    for (var key in source) {
      if (Object.prototype.hasOwnProperty.call(source, key)) target[key] = source[key];
    }
    return target;
  }

  function init(opts) {
    if (active) { try { active.destroy(); } catch (e) {} active = null; }
    var cfg = assign(assign({}, DEFAULTS), opts || {});
    var doc = global.document;
    var html = doc.documentElement;
    var engine = global.Hyalite;
    var scope = cfg.scope || cfg.root || doc;
    var ark = isArkWeb();
    var androidShell = isAndroidShell();
    var cssUrl = !!(global.CSS && (global.CSS.supports("backdrop-filter", "url(#x)") || global.CSS.supports("-webkit-backdrop-filter", "url(#x)")));
    var hasRO = !!global.ResizeObserver;
    var hasIO = !!global.IntersectionObserver;
    var supported = false;
    var forced = false;

    if (engine && typeof engine.supported === "function") {
      var ok = !!engine.supported();
      var forceShell = (cfg.arkForce && ark) || (cfg.androidForce && androidShell) || !!cfg.forceEngine;
      if (!ok && forceShell && cssUrl && hasRO && hasIO) {
        try { engine.force(true); forced = true; } catch (e) {}
        ok = !!engine.supported();
      }
      supported = !!(ok && hasRO && hasIO);
    }

    var state = readState();
    var observed = new Set();
    var visible = new Set();
    var attached = new Set();
    var pending = new Map();
    var io = null;
    var mo = null;
    var scanTimer = 0;
    var destroyed = false;

    function readState() {
      try {
        var raw = global.localStorage.getItem(cfg.storageKey);
        if (raw === null || raw === undefined) return !!cfg.defaultEnabled;
        return raw !== "0" && raw !== "off" && raw !== "false";
      } catch (e) { return !!cfg.defaultEnabled; }
    }
    function writeState(on) {
      try { global.localStorage.setItem(cfg.storageKey, on ? "1" : "0"); } catch (e) {}
    }
    function reflectState() {
      try { html.classList.toggle("lg-on", state); } catch (e) {}
      try { html.classList.toggle("lg-fallback", !supported); } catch (e) {}
    }
    function notify() {
      if (typeof cfg.onStateChange === "function") {
        try { cfg.onStateChange(state); } catch (e) {}
      }
    }
    function optionsFor(el) {
      try {
        return typeof cfg.options === "function" ? cfg.options(el) : cfg.options;
      } catch (e) { return PRESETS.panel; }
    }
    function isBusy(el) {
      try {
        var node = el;
        var depth = 0;
        while (node && node.nodeType === 1 && depth < 5) {
          if (node.getAnimations) {
            var anims = node.getAnimations();
            for (var i = 0; i < anims.length; i++) {
              var anim = anims[i];
              var timing = anim.effect && anim.effect.getTiming ? anim.effect.getTiming() : null;
              var iters = timing ? timing.iterations : 1;
              if (anim.playState === "running" && iters !== Infinity) return true;
            }
          }
          node = node.parentElement;
          depth++;
        }
      } catch (e) {}
      return false;
    }
    function cancelPending(el) {
      var timer = pending.get(el);
      if (timer) { global.clearTimeout(timer); pending.delete(el); }
    }
    function detach(el) {
      cancelPending(el);
      if (!attached.has(el)) return;
      attached.delete(el);
      try { engine.detach(el); } catch (e) {}
    }
    function attachNow(el) {
      if (!state || !supported || !visible.has(el) || attached.has(el) || !el.isConnected || doc.hidden) return;
      var w = el.offsetWidth;
      var h = el.offsetHeight;
      if (w < 2 || h < 2) return;
      if (isBusy(el)) {
        if (!pending.has(el)) {
          pending.set(el, global.setTimeout(function () { pending.delete(el); if (visible.has(el)) attachNow(el); }, 430));
        }
        return;
      }
      try { engine.attach(el, optionsFor(el)); attached.add(el); } catch (e) {}
    }
    function onIntersect(entries) {
      for (var i = 0; i < entries.length; i++) {
        var en = entries[i];
        var el = en.target;
        if (en.isIntersecting) { visible.add(el); attachNow(el); }
        else { visible.delete(el); cancelPending(el); detach(el); }
      }
    }
    function observe(el) {
      if (!el || observed.has(el) || !io) return;
      observed.add(el);
      io.observe(el);
    }
    function scan() {
      if (destroyed) return;
      var els;
      try { els = scope.querySelectorAll ? scope.querySelectorAll(cfg.selector) : []; } catch (e) { return; }
      for (var i = 0; i < els.length; i++) observe(els[i]);
    }
    function queueScan() {
      if (scanTimer || destroyed) return;
      scanTimer = global.setTimeout(function () { scanTimer = 0; scan(); }, 120);
    }
    function setEnabled(on) {
      state = !!on;
      writeState(state);
      reflectState();
      if (!state) {
        Array.from(attached).forEach(detach);
      } else if (supported) {
        visible.forEach(attachNow);
      }
      notify();
    }
    function refresh() {
      scan();
      if (state && supported) visible.forEach(attachNow);
    }
    function onVisibility() {
      if (doc.hidden) {
        Array.from(attached).forEach(detach);
      } else if (state && supported) {
        visible.forEach(attachNow);
      }
    }
    function onStorage(ev) {
      if (ev.key === cfg.storageKey || ev.key === null) {
        var next = readState();
        if (next !== state) {
          state = next;
          reflectState();
          if (!state) Array.from(attached).forEach(detach);
          else if (supported) visible.forEach(attachNow);
          notify();
        }
      }
    }
    function destroy() {
      if (destroyed) return;
      destroyed = true;
      if (scanTimer) { global.clearTimeout(scanTimer); scanTimer = 0; }
      Array.from(attached).forEach(detach);
      if (io) { io.disconnect(); io = null; }
      if (mo) { mo.disconnect(); mo = null; }
      doc.removeEventListener("visibilitychange", onVisibility);
      global.removeEventListener("storage", onStorage);
      if (active === api) active = null;
    }

    reflectState();

    if (supported) {
      io = new global.IntersectionObserver(onIntersect, {
        root: cfg.root || null,
        rootMargin: cfg.rootMargin,
        threshold: cfg.threshold
      });
      scan();
      if (cfg.watchMutations && scope && global.MutationObserver) {
        mo = new global.MutationObserver(function (muts) {
          var hit = false;
          for (var i = 0; i < muts.length && !hit; i++) {
            var m = muts[i];
            if (m.type === "childList" && m.addedNodes && m.addedNodes.length) {
              for (var j = 0; j < m.addedNodes.length; j++) {
                var n = m.addedNodes[j];
                if (n.nodeType === 1 && n.matches && (n.matches(cfg.selector) || n.querySelector(cfg.selector))) { hit = true; break; }
              }
            }
          }
          if (hit) queueScan();
        });
        mo.observe(scope === doc ? doc.documentElement : scope, { childList: true, subtree: true });
      }
    }
    doc.addEventListener("visibilitychange", onVisibility);
    global.addEventListener("storage", onStorage);

    var api = {
      version: VERSION,
      supported: supported,
      arkWeb: ark,
      androidShell: androidShell,
      forced: forced,
      isEnabled: function () { return state; },
      setEnabled: setEnabled,
      refresh: refresh,
      destroy: destroy,
      info: function () {
        return {
          enabled: state,
          supported: supported,
          attached: attached.size,
          visible: visible.size,
          observed: observed.size,
          arkWeb: ark,
          androidShell: androidShell,
          forced: forced
        };
      }
    };
    active = api;
    return api;
  }

  global.LiquidGlass = {
    version: VERSION,
    presets: PRESETS,
    init: init,
    isArkWeb: isArkWeb,
    isAndroidShell: isAndroidShell
  };
})(window);