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

---

## 2. Repository Structure & Module Map

```text
sg07-github-profile/
├── .github/workflows/
│   └── profile-cards.yml        # Daily scheduled telemetry refresh (03:17 UTC)
├── assets/                      # Generated pure-SVG animated cards (14 files)
│   ├── hero.svg                 # 880×310 Terminal console & backend topology
│   ├── badge-github.svg         # 206×42 Social link pill
│   ├── badge-linkedin.svg       # 206×42 Social link pill
│   ├── badge-portfolio.svg      # 206×42 Social link pill
│   ├── badge-email.svg          # 206×42 Social link pill
│   ├── contributions.svg        # 880×374 Phosphor Data-Cascade matrix
│   ├── stack.svg                # 880×274 Language telemetry & system pillars
│   ├── tech-stack.svg           # 880×414 Personal tech arsenal (capsule pills)
│   └── repo-1.svg .. repo-6.svg # 406×152 Clickable featured repository cards
├── scripts/
│   ├── config.mjs               # User config: identity, pillars, socials, techStack, repoMeta
│   ├── svg-utils.mjs            # Date helpers, escaping, text wrap, SVG frame & corner brackets
│   ├── github.mjs               # GitHub REST + contribution calendar fetcher & analytics
│   ├── render-hero.mjs          # Hero terminal + SMIL system topology renderer
│   ├── render-socials.mjs       # Social pill SVG renderer
│   ├── render-contributions.mjs # Phosphor Data-Cascade + weekly spectrum renderer
│   ├── render-stack.mjs         # Live language spectrum + system pillars renderer
│   ├── render-tech-stack.mjs    # Flowing capsule pills personal tech arsenal renderer
│   ├── render-projects.mjs      # 2×3 featured repository Bento card renderer
│   └── generate.mjs             # Orchestrator: loads data, writes SVGs, updates README.md
├── README.md                    # Public GitHub profile layout
└── ARCHITECTURE.md              # Technical documentation (this file)
```

### Zero-Dependency Constraint

All scripts run natively on **Node.js 18+** (built-in `fetch`, `node:fs/promises`, `node:path`, `node:url`) with no `package.json` or `node_modules` required. This keeps GitHub Actions fast and avoids dependency supply-chain maintenance.

---

## 3. GitHub Data Pipeline & Analytics (`scripts/github.mjs`)

Every figure displayed on the profile comes from live public GitHub data:

1. **Profile & Repository Fetch (`loadGitHubData`):**
   - Calls `/users/{username}` for profile metadata (`public_repos`, `created_at`, `name`, `login`).
   - Paginates `/users/{username}/repos?per_page=100&sort=pushed&type=owner` (up to 3 pages), extracting `topics`, `homepage`, `language`, `sizeKb`, `stars`, `forks`, `isFork`, and `pushedAt`.
2. **Multi-Year Contribution Calendar (`fetchYear` + `parseContributionHtml`):**
   - Fetches `https://github.com/users/{username}/contributions?from={year}-01-01&to={year}-12-31` for every calendar year from account creation through today, with exponential retry (`1200ms`, `3000ms`, `6000ms`).
   - Parses `<td class="ContributionCalendar-day">` and matching `<tool-tip>` elements to build both the trailing 365-day `windowDays` and lifetime `allSinceStart` series.
   - Guardrail: if the returned calendar has fewer days than expected, `loadGitHubData` aborts before overwriting existing SVGs.
3. **Analytics (`computeAnalytics`):**
   - Computes 12-month totals, active day count, peak day/date, lifetime commit sum, current active streak, and longest streak.
   - Computes quartile intensity thresholds (`thresholds`) across non-zero days (`25%`, `55%`, `80%`, `max`).
   - Aggregates public repository byte sizes (`sizeKb`) into normalized language shares (`languages`).
   - Selects up to **6** non-fork featured repositories (`featuredRepos`), prioritizing `CONFIG.pinnedRepos` order, then `stars`, then `pushedAt`.
4. **Per-Repo Enrichment (`enrichFeaturedRepos`):**
   - For each of the 6 featured repositories, queries `/repos/{fullName}/languages` (top 5 language byte shares) and `/repos/{fullName}/commits?per_page=30` (bucketed into a 12-week activity sparkline).
   - Wrapped in `try/catch` per repository so unauthenticated rate limits degrade gracefully without breaking generation.
