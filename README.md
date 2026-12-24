# Liquid Glass for the Web

[English](README.en.md)

让网页玻璃拥有**真实边缘折射**的轻量方案：CSS + 内联 SVG 滤镜 + 一点点 JS。带鸿蒙 ArkWeb / 安卓应用 WebView 的 UA 适配。

> 不是纯 CSS。纯 CSS 只能做到 `backdrop-filter: blur()` 的毛玻璃；让背景在玻璃边缘弯折，靠的是 `backdrop-filter: url(#...)` 引用一个 SVG `feDisplacementMap` 滤镜。
>
> **这不是一个新的折射引擎。** 边缘折射由 Hyalite 0.5.0（MIT，VII-Cae）完成；本仓库做的是可复用的初始化封装、亮面玻璃主题与 demo，以及鸿蒙 ArkWeb / 安卓应用 WebView 的 UA 适配。实现代码、CSS、demo 和背景均为独立编写，没有复制「液态玻璃房间」的代码或素材。

<table>
<tr>
<td><img src="docs/screenshot-liquid.png" width="310" alt="Liquid state"></td>
<td><img src="docs/screenshot-frosted.png" width="310" alt="Frosted fallback"></td>
</tr>
<tr>
<td align="center">Liquid · Hyalite 真折射</td>
<td align="center">Frosted · CSS blur 回退</td>
</tr>
</table>

## 特性

- **真折射**：Hyalite 0.5.0 按每块玻璃的尺寸和圆角生成位移图，CSS `backdrop-filter` 在边缘弯折背景
- **亮面玻璃**：半透明白玻璃、深色文字、上下两条发光边、外发光、投影
- **按可见性工作**：IntersectionObserver，只给进入视口的玻璃挂滤镜；滚出、切走、隐藏页面会自动卸载
- **自动回退**：不支持 SVG backdrop filter 的浏览器只保留 CSS blur 和玻璃外观
- **ArkWeb / OpenHarmony 与安卓应用 WebView 适配**：修正应用 WebView 自定义 UA 导致 Hyalite 误判的问题（见下）
- **开箱即用**：无构建步骤、无运行时依赖；主 demo 只用自绘素材。`LiquidGlass.presets` 提供四档参数
- **可开关并记忆**：默认用 localStorage 记住 Liquid / Frosted

## Demo

仓库根目录的 `index.html` 是自包含 demo，背景 `assets/wallpaper.svg` 为自绘。

```bash
# 任选一种本地 HTTP 服务，然后打开 http://localhost:8000/
python -m http.server 8000
# 或：py -m http.server 8000
```

GitHub Pages：仓库 Settings → Pages → Build and deployment → Deploy from a branch → `main` / `(root)`。

也提供单文件版 [`docs/demo-standalone.html`](docs/demo-standalone.html)：CSS、JS、Hyalite 和背景全部内联，双击即可打开，或直接发给别人看。

### 参数调试页（Playground）

打开根目录的 [`playground.html`](playground.html)：伪 iOS 锁屏里放了 12 个不同大小、不同形状的玻璃框，每个框负责一个 Hyalite 参数（倒角、厚度、斜率、中心雾化、色散、边缘暗部、边缘回光、光带宽度、边缘饱和、外圈高光、光照角度、边缘平滑）。拖动任意滑块后，所有已挂载的玻璃会通过 `Hyalite.setOpts()` 实时重算；滑动屏幕可以看到玻璃在不同壁纸内容上的折射。底部可以一键回到 `panel` 预设，或复制当前 options JSON，直接贴进 `LiquidGlass.init({ options })`；也可以展开底部的 `Current options` 直接查看 JSON。

锁屏壁纸在 `assets/lockscreen.jpg`，可直接替换成自己的图片。页面沿用 `LiquidGlass.init()` 的能力检测与 ArkWeb / Android UA 适配；不支持 SVG backdrop filter 的浏览器仍可拖动滑块和复制参数，但只显示 CSS 毛玻璃回退。

<img src="docs/screenshot-playground.png" width="330" alt="参数调试页：伪 iOS 锁屏与玻璃滑块">

## 快速开始

把 `src/` 与 `vendor/` 复制进项目，按下面顺序加载：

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

  // 关掉真折射，只留 CSS 磨砂；状态会写入 localStorage
  // glass.setEnabled(false);
</script>
```

注意：

- `hyalite.js` 必须在 `liquid-glass.js` 之前加载
- `.lg-glass` 不负责 padding / 排列，布局交给你的页面
- 不要把它放进另一个带 `backdrop-filter`、`filter`、遮罩或 `opacity` 的祖先里（见「已知限制」）
- 与已有站点的主题类冲突时，在你的样式里覆盖 `background` / `box-shadow` / `backdrop-filter` 即可

## 玻璃修饰类

| 类 | 作用 |
| --- | --- |
| `.lg-glass` | 玻璃基底：白玻璃渐变、边框、上下发光边、光斑、外发光、投影、`backdrop-filter` |
| `.lg-pill` | 胶囊圆角；回退模糊 4px；稍亮的玻璃底色 |
| `.lg-bubble` | 气泡圆角 22px；回退模糊 3px |
| `.lg-bubble--accent` | 给气泡换成淡蓝色玻璃底，可与 `.lg-bubble` 组合 |
| `.lg-mini` | 小卡片 / 圆形按钮：18px 圆角、回退模糊 4px |
| `.lg-circle` | 把圆角设为 50%（配合 `.lg-mini` 即可做圆形按钮） |

颜色、模糊、圆角都可以通过 CSS 变量改：

| 变量 | 含义 |
| --- | --- |
| `--lg-radius` | 圆角 |
| `--lg-frost` | 没有 Hyalite 时的 CSS 模糊（例如 `blur(9px) saturate(1.12)`） |
| `--lg-bg` | 玻璃底色（渐变） |
| `--lg-text` | 玻璃里的文字颜色 |

Hyalite 挂上后会写入 `--hyalite` 和 `--hyalite-edge`，CSS 通过 `var(--hyalite, var(--lg-frost))` 自动切换。

## 预设参数

`LiquidGlass.presets` 有四档；下面只列主要字段，其余为 `shape: "squircle"`、`dispersion: 0`、`sat: 1`、`light: -45`、`smooth: 1`。

| 预设 | bevel | thickness | slope | blur | shade | rim | edgeW | edge |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| `panel` | 34 | 86 | 3.05 | 0.5 | 0.28 | 2.45 | 3 | 0.52 |
| `pill` | 20 | 54 | 2.9 | 0.45 | 0.26 | 2.2 | 2.4 | 0.5 |
| `bubble` | 22 | 56 | 3.0 | 0.45 | 0.26 | 2.35 | 2.4 | 0.52 |
| `mini` | 14 | 34 | 2.8 | 0.4 | 0.26 | 2.0 | 2 | 0.5 |

`dispersion` 故意设为 0：去掉分色多趟处理，手机更省电；需要色散可以自己传 `dispersion: 0.6` 左右的值。

## API

```js
const glass = LiquidGlass.init({ /* 选项见下表 */ });

glass.supported     // boolean：当前环境能不能用 SVG backdrop filter
glass.arkWeb        // boolean：是否识别到 OpenHarmony / ArkWeb / HarmonyOS UA
glass.androidShell  // boolean：是否识别到安卓 WebView 外壳
glass.forced        // boolean：是否调用了 Hyalite.force(true)
glass.isEnabled()   // 当前是否开启折射
glass.setEnabled(false); // 关闭折射 → CSS 磨砂；写入 localStorage，并通知其他窗口/iframe
glass.refresh();    // 重新扫描 DOM 并挂载当前可见元素（一般不需要）
glass.info();       // { enabled, supported, attached, visible, observed, arkWeb, forced }
glass.destroy();    // 摘掉全部滤镜、断开监听（再次 init 会先销毁上一个实例）
```

### init 选项

| 选项 | 默认值 | 说明 |
| --- | --- | --- |
| `selector` | `.lg-glass` | 要处理的元素选择器 |
| `scope` | `root` 或 `document` | 在哪个根节点里 `querySelectorAll` |
| `root` | `null`（视口） | IntersectionObserver 的 root；滚动容器里渲染时传入容器 |
| `rootMargin` | `60px 0px` | 提前挂载的视口外边距 |
| `threshold` | `0` | IntersectionObserver 阈值 |
| `storageKey` | `liquid-glass` | localStorage 键名；`0` / `off` / `false` 表示关闭 |
| `defaultEnabled` | `true` | 没有记录时的初始状态 |
| `arkForce` | `true` | 是否在鸿蒙 ArkWeb 上自动 `Hyalite.force(true)` |
| `androidForce` | `true` | 是否在安卓 WebView 外壳上自动 `Hyalite.force(true)` |
| `forceEngine` | `false` | 手动强制使用引擎（仍需 CSS 支持 `url(#x)` 等条件）；默认关闭 |
| `options` | `presets.panel` | Hyalite 参数对象，或 `function(el)` 按元素返回参数 |
| `onStateChange` | `null` | 状态变化回调 `(enabled) => void` |
| `watchMutations` | `true` | 是否监听新加入的玻璃元素（流式聊天等场景会用到） |

## 原理

1. **CSS**：`.lg-glass` 画亮面玻璃；`backdrop-filter: var(--hyalite, var(--lg-frost))`
2. **SVG 滤镜**：Hyalite 根据元素的宽高、圆角、倒角和厚度，在 canvas 上生成位移图；构造内联 `<filter>`（`feImage` + `feDisplacementMap`），然后给元素写 `--hyalite: url(#...)`
3. **JS 包装层**：只做三件事——能力检测与 ArkWeb / 安卓适配、可见性挂载/卸载、状态与持久化

```css
.lg-glass {
  -webkit-backdrop-filter: var(--hyalite, var(--lg-frost));
  backdrop-filter: var(--hyalite, var(--lg-frost));
}
```

## 鸿蒙 ArkWeb / 安卓应用 WebView 适配

`Hyalite.supported()` 判断“能不能折射”的方式是：`navigator.userAgentData.brands` 里有 Chromium，或者 UA 里有 `Chrome/数字` 且 `navigator.vendor` 含 `Google Inc.`。

但部分 App WebView 会把 UA 改成自定义字符串，同时 `navigator.userAgentData.brands` 返回空数组——于是 Hyalite 误判为「不支持」，手机只剩毛玻璃。典型例子是鸿蒙应用里的 `Mozilla/5.0 (Phone; OpenHarmony 7.0) App`；安卓应用 WebView 也可能自定义 UA。

本项目在初始化时：

1. 识别鸿蒙 UA：`/OpenHarmony|ArkWeb|HarmonyOS/i`
2. 识别安卓 WebView 外壳：UA 含 `Android`，`navigator.vendor` 含 `Google Inc.` 或 UA 含 `; wv)`；Gecko / Firefox 会被排除，避免把安卓 Firefox 误判成 Chromium
3. 再用 `CSS.supports("backdrop-filter", "url(#x)")`、`ResizeObserver`、`IntersectionObserver` 确认环境真的具备条件
4. 满足时才调用 `Hyalite.force(true)`

不满足条件时不 force，继续使用 CSS 磨砂回退。`forceEngine: true` 是给“确认是 Chromium、但 UA 被改得完全认不出来”的壳留的手动开关；**不要无条件 force**。

已验证：

- 本机 Chrome 158（Windows）和 Linux headless Chromium 160，390×844 视口：真折射正常
- OpenHarmony 7.0 / ArkWeb 7.0.0.40 / Chrome 144 UA（`userAgentData.brands` 为空）下，适配器会 force，demo 的 8 块玻璃全部挂载，开关可切换
- 模拟安卓应用自定义 UA（`Android 14`、不含 Chrome 品牌、vendor 为 `Google Inc.`）时会自动 force；模拟安卓 Firefox UA 时不会 force，落到回退
- 模拟 Safari UA 时落到 CSS 毛玻璃回退
- 这个适配思路已在 HarmonyOS 7 真机 ArkWeb 上确认过可用；真机版本不同时以实际画面为准

## 浏览器支持

| 环境 | 结果 |
| --- | --- |
| Chrome / Edge / 其他 Chromium 桌面与 Android Chrome | 真折射 |
| 安卓应用 WebView（自定义 UA，Chromium 内核） | 适配器 force 后真折射；识别不到时可用 `forceEngine` 手动开启 |
| HarmonyOS ArkWeb / 微信 XWeb（Chromium 144 内核） | 适配器 force 后真折射；不支持时自动回退 |
| Safari / Firefox | `backdrop-filter: url()` 不可用或不完整，使用 CSS 模糊回退 |
| 没有 `IntersectionObserver` / `ResizeObserver` | 使用 CSS 回退，不挂滤镜 |

WebKit 对 SVG backdrop filter 的支持会随版本变化；不支持时页面仍可直接使用。

## 性能与限制

**性能**

- 只挂可见元素；滚出、隐藏页面、切页时会自动卸载
- 等待元素上的有限动画结束后再挂载（减少动画期间的错位与重绘）
- 预设把 `dispersion` 设为 0，关闭分色多趟处理；`sat: 1` 也会跳过额外节点
- 每块玻璃都是一个独立滤镜。同屏数量、元素面积比参数更影响性能；6 块以上时请在目标手机上实测
- 密集聊天建议只给可见气泡挂载（用 `scope` / `root` 指向消息容器），或接受更多毛玻璃回退

**已知限制**

- **嵌套的玻璃不行**：如果祖先本身有 `backdrop-filter`（例如一条毛玻璃导航栏），子元素的 `backdrop-filter: url()` 会被浏览器的 backdrop root 挡住，表现为没有折射。栏内小控件可以只做亮面玻璃外观，或调整栏的结构；本项目不绕过这个限制
- 祖先有 `transform`、持续动画或遮罩时，边缘采样可能暂时失效；库只在有限动画期间延迟挂载，不处理手写拖拽/持续变换
- 不同 GPU / WebView 版本对模糊、采样质量和性能有差异
- 适配靠 UA + `navigator.vendor` 的启发式识别（鸿蒙 / 安卓 WebView）；如果壳把这两者都隐藏了，可能需要 `forceEngine: true` 或更新匹配规则

## 验证记录

- 桌面 Chromium（158）和 Linux headless Chromium（160），390×844 视口：demo 8/8 挂载，`backdrop-filter` 为 `url("#hyalite-1")`；切换到 Frosted 后 `attached` 变为 0，计算样式回退到 `blur(...)`
- 模拟 ArkWeb UA（OpenHarmony 7.0、Chrome/144、`userAgentData.brands` 不含 Chromium）：`isArkWeb()` 为真，force 后 8/8 挂载
- 模拟 Safari UA：`supported` 为假，toggle 被禁用，状态显示 CSS 回退
- 模拟安卓应用自定义 UA（Android 14、vendor `Google Inc.`、无 Chrome 品牌）：自动 force，8/8 挂载；模拟安卓 Firefox UA：不 force，走 CSS 回退
- 开关状态写入 localStorage；库监听 `storage` 事件，用于同源窗口 / iframe 之间同步

## 致谢与许可

- **Hyalite 0.5.0** — VII-Cae (VII)，MIT。这是真正的折射引擎，请保留 `vendor/hyalite.js` 的版权声明与 MIT 许可全文（[`vendor/HYALITE-LICENSE.txt`](vendor/HYALITE-LICENSE.txt)）。<https://github.com/VII-Cae/hyalite--liquid-glass>
- **灵感来源**：["液态玻璃房间"](https://github.com/Vuslat-Y/liquid-glass-room)（虎虎 · 应许之地，2026）。它的教程正文是 CC BY-NC 4.0，demo / source 代码为非商业许可。**本仓库不包含那个项目的代码、文字或图片**；参数和实现是本仓库独立编写的。如果你要复用那个项目的素材，请先阅读它的许可。
- 本仓库的包装层、CSS、demo、背景 SVG 与截图由本项目贡献者编写/绘制，采用 [MIT License](LICENSE)。

## 许可

本仓库自有代码与 demo 采用 MIT（见 [LICENSE](LICENSE)）。第三方文件见 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。

> LICENSE 的版权行目前是 `Liquid Glass contributors`；发布前可以改成你的名字或 GitHub 用户名。