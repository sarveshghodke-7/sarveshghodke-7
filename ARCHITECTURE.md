# SG-07 GitHub Profile Telemetry Architecture

This repository powers the dynamic, animated GitHub profile for **Sarvesh Ghodke** (`@sarveshghodke-7`) using a zero-dependency Node.js SVG generation pipeline and GitHub Actions.

> [!NOTE]
> `README.md` is reserved strictly for the public GitHub profile layout. All technical documentation lives here so visitors only see the visual telemetry dashboard.

---

## 1. Design Philosophy & GitHub Sandbox Constraints

GitHub sanitizes profile READMEs aggressively before rendering them in the browser:

| Feature / Mechanism | GitHub README Behavior | SG-07 Approach |
| :--- | :--- | :--- |
| `<script>` / `<iframe>` | Stripped completely | Zero client-side JS; all state computed at build time in Node.js |
| Inline `<svg>` in Markdown | Stripped by HTML sanitizer | All visuals rendered to standalone `.svg` files and embedded via `<img>` |
| External Web Fonts (`@import`) | Blocked inside `<img>` image contexts | Uses system monospace & geometric sans-serif stacks (`THEME.mono`, `THEME.sans`) |
| CSS `@keyframes` inside SVG | Supported inside `<img>` tags | Used for blinking cursors, scanlines, and opacity pulses |
| SVG SMIL (`<animate>`, `<animateMotion>`, `<animateTransform>`) | Supported across modern browsers | Used for circuit data packets, progress meters, and phosphor cascades |
| GitHub CDN / `camo` caching | Caches identical asset URLs | Minute-precision `?v=YYYYMMDDHHMM` query stamps updated in `README.md` |

### Visual Identity (`THEME` in `scripts/config.mjs`)

- **Surface Palette:** Deep obsidian `#070a0f` (`bg`), `#0b1018` (`panel`), `#0f1622` (`panelAlt`), with `1px` hairline borders (`#1c2636`).
- **Accent Hierarchy:** Electric Cyan (`#22d3ee`), Precision Amber (`#f59e0b` / `#fbbf24`), Neural Violet (`#a78bfa`), and Emerald (`#34d399`).
- **Frame Primitives:** Every card opens via `svgFrameOpen` in `scripts/svg-utils.mjs` with a micro-grid pattern, top gradient highlight, and corner telemetry brackets.
