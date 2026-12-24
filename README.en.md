# Liquid Glass for the Web

[中文](README.md)

A small, zero-build liquid-glass effect for the web: **real edge refraction** with CSS, an inline SVG filter and a little JavaScript. Includes HarmonyOS ArkWeb and Android WebView user-agent adapters.

> Not pure CSS. CSS gives you `backdrop-filter: blur()`. Bending the backdrop around the edges needs `backdrop-filter: url(#filter)` plus an SVG `feDisplacementMap`.
>
> **This is not a new refraction engine.** The edge refraction comes from Hyalite 0.5.0 (MIT, by VII-Cae). This repository contributes a reusable init wrapper, a light-glass theme and demo, and the HarmonyOS ArkWeb / Android WebView UA adapters. The wrapper, CSS, demo and artwork were written independently; no code or assets from "Liquid Glass Room" are included.

<table>
<tr>
<td><img src="docs/screenshot-liquid.png" width="310" alt="Liquid state"></td>
<td><img src="docs/screenshot-frosted.png" width="310" alt="Frosted fallback"></td>
</tr>
<tr>
<td align="center">Liquid · real refraction</td>
<td align="center">Frosted · CSS blur fallback</td>
</tr>
</table>

## Features

- Real refraction using Hyalite 0.5.0 (MIT): a displacement map is generated from each element geometry
- Bright glass surface, dark text, glowing top/bottom edges, outer glow and drop shadow
- Attach only when visible; detach offscreen, hidden or on another page
- Automatic CSS blur fallback on browsers without SVG backdrop filters
- ArkWeb / OpenHarmony and Android WebView detection for app WebViews that hide the Chromium UA token
- No build step or runtime dependencies; the main demo uses only self-drawn assets
- `LiquidGlass.presets`: panel, pill, bubble, mini

## Quick start

Copy `src/` and `vendor/` into your project, then:

```html
<link rel="stylesheet" href="src/liquid-glass.css">

<div class="lg-glass">Panel</div>
<div class="lg-glass lg-pill">Pill</div>
<p class="lg-glass lg-bubble">Bubble</p>
<button class="lg-glass lg-mini lg-circle" type="button">★</button>

<script src="vendor/hyalite.js"></script>
<script src="src/liquid-glass.js"></script>
<script>
  const glass = LiquidGlass.init({
    selector: ".lg-glass",
    options: (el) => {
      if (el.classList.contains("lg-pill")) return LiquidGlass.presets.pill;
      if (el.classList.contains("lg-bubble")) return LiquidGlass.presets.bubble;
      if (el.classList.contains("lg-mini")) return LiquidGlass.presets.mini;
      return LiquidGlass.presets.panel;
    }
  });
</script>
```

`hyalite.js` must load before `liquid-glass.js`. `.lg-glass` does not add padding or layout; style those yourself.

## Demo

Open `index.html` from a local HTTP server, or enable GitHub Pages on `main` / root:

A single-file version is also available: [`docs/demo-standalone.html`](docs/demo-standalone.html). CSS, JS, Hyalite and the wallpaper are all inlined, so it can be opened directly or shared as one file.

### Parameter playground

Open [`playground.html`](playground.html) at the repo root: a faux iOS lock screen where twelve glass cards of different shapes and sizes each control one Hyalite parameter (bevel, thickness, slope, blur, dispersion, shade, rim, edgeW, sat, edge, light, smooth). Moving any slider calls `Hyalite.setOpts()` and recomputes every attached glass card live; scroll the screen to see the refraction move across the wallpaper. At the bottom you can reset to the `panel` preset or copy the current options JSON for `LiquidGlass.init({ options })`; you can also open the `Current options` drawer to read the JSON.

The lock-screen wallpaper is `assets/lockscreen.jpg` — replace it with your own image if you like. The page uses `LiquidGlass.init()` for capability detection and the ArkWeb / Android UA adapter; browsers without SVG backdrop filters still get the sliders and copy button, but only the CSS blur fallback.

<img src="docs/screenshot-playground.png" width="330" alt="Parameter playground: faux iOS lock screen with glass sliders">

```bash
python -m http.server 8000
```

## Presets

| Preset | bevel | thickness | slope | blur | shade | rim | edgeW | edge |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `panel` | 34 | 86 | 3.05 | 0.5 | 0.28 | 2.45 | 3 | 0.52 |
| `pill` | 20 | 54 | 2.9 | 0.45 | 0.26 | 2.2 | 2.4 | 0.5 |
| `bubble` | 22 | 56 | 3.0 | 0.45 | 0.26 | 2.35 | 2.4 | 0.52 |
| `mini` | 14 | 34 | 2.8 | 0.4 | 0.26 | 2.0 | 2 | 0.5 |

All presets use `shape: "squircle"`, `dispersion: 0`, `sat: 1`, `light: -45`, `smooth: 1`.

## API

```js
const glass = LiquidGlass.init(options);
glass.supported;      // engine + browser capability
glass.androidShell;   // detected Android WebView shell
glass.isEnabled();
glass.setEnabled(false); // detach → CSS blur fallback; persists in localStorage
glass.refresh();
glass.info();
glass.destroy();
```

Options: `selector` (default `.lg-glass`), `scope`, `root`, `rootMargin` (`60px 0px`), `threshold`, `storageKey` (`liquid-glass`), `defaultEnabled` (`true`), `arkForce` (`true`), `androidForce` (`true`), `forceEngine` (`false`), `options` (object or `function(el)`), `onStateChange`, `watchMutations` (`true`).

CSS modifiers: `.lg-glass`, `.lg-pill`, `.lg-bubble`, `.lg-bubble--accent`, `.lg-mini`, `.lg-circle`. Variables: `--lg-radius`, `--lg-frost`, `--lg-bg`, `--lg-text`. Hyalite writes `--hyalite` and `--hyalite-edge` on attached elements.

## HarmonyOS ArkWeb / Android WebView

Some app WebViews replace the user agent with a custom string and expose an empty `navigator.userAgentData.brands`. Hyalite then assumes SVG refraction is unsupported. This wrapper:

1. Matches `OpenHarmony` / `ArkWeb` / `HarmonyOS` in the UA
2. Detects Android WebView shells: the UA contains `Android` and either `navigator.vendor` contains `Google Inc.` or the UA contains `; wv)`; Gecko / Firefox are excluded
3. Confirms `CSS.supports("backdrop-filter", "url(#x)")`, `ResizeObserver` and `IntersectionObserver`
4. Only then calls `Hyalite.force(true)`

Anything else keeps the CSS blur fallback. Use `forceEngine: true` only for a WebView you know is Chromium but whose UA hides every hint. Do not force unconditionally.

Verified in UA simulation: OpenHarmony 7.0 / Chrome 144 with empty Chromium brands → force, 8/8 glass elements attached; a custom Android app UA (vendor `Google Inc.`, no Chrome brand) → force; an Android Firefox UA → no force, CSS fallback; a Safari UA → CSS fallback. The same adapter approach was verified on a HarmonyOS 7 device running ArkWeb 7.0.0.40. Please check your own device and WebView version.

## Browser support

| Environment | Result |
| --- | --- |
| Chrome / Edge / Chromium / Android Chrome | Real refraction |
| Android app WebView (custom UA, Chromium engine) | Real refraction after auto force; `forceEngine: true` is available when it cannot be detected |
| HarmonyOS ArkWeb / WeChat XWeb (Chromium 144) | Real refraction after the adapter forces the engine |
| Safari / Firefox | CSS blur fallback |
| No IntersectionObserver / ResizeObserver | CSS blur fallback |

## Performance and limits

- Only visible elements are attached; offscreen, hidden and other-page elements are detached
- Attach is deferred while finite animations are running
- Default `dispersion: 0` avoids the extra colour-pass work
- Each glass element is its own backdrop filter. Measure on your target phone; 6 or more simultaneous filters may be heavy
- **Nested glass does not work.** If an ancestor has `backdrop-filter` (a frosted bar, for example), the child cannot sample beyond that backdrop root. Small controls inside a frosted bar should use a CSS-only glass look or a different structure
- Ongoing transforms or animations on ancestors can disturb sampling
- Safari / Firefox do not render SVG backdrop filters

## Credits and license

- **Hyalite 0.5.0** by VII-Cae (VII), MIT — <https://github.com/VII-Cae/hyalite--liquid-glass>
- Inspired by ["Liquid Glass Room"](https://github.com/Vuslat-Y/liquid-glass-room) (虎虎 · 应许之地, 2026). Its tutorial is CC BY-NC 4.0 and its demo/source code is non-commercial. No code, text or images from that project are included here; the implementation and presets in this repository are independent.
- Wrapper, CSS, demo, background SVG and screenshots: MIT, see [LICENSE](LICENSE) and [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).