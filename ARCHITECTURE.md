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

---

## 4. Visual Telemetry Sections & SVG Animations

All cards are aligned to an **880px** master width (with `406px` × 2 cards or `206px` × 4 badges fitting cleanly inside GitHub's profile column without unwanted wrapping):

1. **Hero Telemetry Console (`scripts/render-hero.mjs` → `assets/hero.svg`, `880×310`):**
   - **Left:** Terminal console (`zsh — sarvesh@iitm:~`) with CSS `@keyframes` staggered line reveal, blinking cyan cursor, and sweeping CRT scanline.
   - **Right:** System topology connecting `CLIENT`, `API GW`, `AI CORE`, and `DATA DB` to a central `SG-07` core with counter-rotating dashed orbital HUD rings (`<animateTransform type="rotate">`), glowing data packets (`<animateMotion>`), and 3 live KPI tiles.
2. **Social Action Pills (`scripts/render-socials.mjs` → `assets/badge-*.svg`, `206×42`):**
   - Four individually clickable SVG pills (`GITHUB`, `LINKEDIN`, `PORTFOLIO`, `EMAIL`) with pulsing status LEDs.
3. **Phosphor Data-Cascade Matrix (`scripts/render-contributions.mjs` → `assets/contributions.svg`, `880×374`):**
   - 53×7 CRT-styled contribution grid with vertical falling phosphor cascade beams (`<animate attributeName="y">`) on active weeks and an aligned 53-week commit spectrum strip beneath.
4. **Language Telemetry & System Pillars (`scripts/render-stack.mjs` → `assets/stack.svg`, `880×274`):**
   - Multi-segment language spectrum bar with sweeping sheen highlight, SMIL fill-in progress rows for top 6 languages, and 3 core capability pillar cards (`01`–`03`).
5. **Personal Tech Arsenal (`scripts/render-tech-stack.mjs` → `assets/tech-stack.svg`, `880×414`):**
   - 5 horizontal domain strips rendered with variable-width capsule pills (`flowPills`), animated top border tracers, and pulsing indicator dots across 34 tools.
6. **Featured Repositories 2×3 Grid (`scripts/render-projects.mjs` → `assets/repo-1..6.svg`, `406×152`):**
   - Six uniform, individually clickable cards displaying parsed display titles & event badges (`parseRepoIdentity`), 12-week commit sparklines, stack/topic pills, multi-language composition bars, repository size, and pulsing `ACTIVE` badges for repos pushed within 14 days.

---

## 5. Configuration & Customization (`scripts/config.mjs`)

All user-facing preferences live in `CONFIG` inside `scripts/config.mjs`:

- **`pinnedRepos`:** Leave `[]` for automatic sorting (`stars` → `pushedAt`), or provide exact repository names to lock the order of featured cards:
  ```js
  pinnedRepos: ['ArthaSarthi_MIT_CSN_Hackathon', 'IP_Shakti_Sahayak_SIH2026'],
  ```
- **`repoMeta`:** Optional per-repository overrides (`title`, `tag`, `description`, `topics`) that take precedence over fallback summaries while keeping live stats current:
  ```js
  repoMeta: {
    ArthaSarthi_MIT_CSN_Hackathon: {
      title: 'ArthaSarthi',
      tag: 'MIT CSN',
      description: 'Short 1–2 line summary of the project.',
      topics: ['JavaScript', 'Node.js', 'AI'],
    },
  },
  ```
- **`socials`:** Controls the 4 clickable social badges (`github`, `linkedin`, `portfolio`, `email`) and their `<!-- SG07:SOCIALS:START -->` block in `README.md`.
- **`techStack`:** Defines the 5 engineering domains (`01`–`05`) and tool tags rendered in `assets/tech-stack.svg`.
- **`pillars`:** Controls the 3 capability cards rendered in the right panel of `assets/stack.svg`.

---

## 6. Automation & Cache-Busting (`.github/workflows/profile-cards.yml`)

1. **Scheduled Refresh:**
   - Runs daily at **03:17 UTC (08:47 AM IST)** via `cron: '17 3 * * *'`, plus manual runs via `workflow_dispatch`.
   - Uses `GITHUB_TOKEN` (higher REST API rate limit than unauthenticated local runs) on `ubuntu-latest` with Node 20.
   - Commits updated `assets/` and `README.md` as `github-actions[bot]` only when `git diff --cached --quiet` reports changes.
2. **Preventing Bot Push Collisions:**
   - The `push` trigger is intentionally omitted so local pushes to `scripts/` do not immediately trigger a competing bot commit on `origin/main`.
3. **Cache-Busting (`scripts/generate.mjs`):**
   - `updateReadme` stamps every `assets/*.svg` reference in `README.md` with a minute-precision UTC query parameter (`?v=YYYYMMDDHHMM`), ensuring GitHub's `raw` / `camo` image proxy fetches the latest rendered SVG immediately instead of serving stale same-day caches.

---

## 7. Local Execution, Verification & Troubleshooting

### Running Locally

```powershell
# Optional: set GITHUB_TOKEN to raise REST API rate limits
node scripts/generate.mjs
```

### Validating Generated SVGs (Windows PowerShell)

```powershell
Get-ChildItem assets\*.svg | ForEach-Object {
  $null = [xml](Get-Content $_.FullName -Raw)
  "$($_.Name) : VALID"
}
```

### Common Notes

- **`git push` rejected (`fetch first`):** The daily GitHub Actions workflow may have committed refreshed cards to `origin/main`. Run `git pull --rebase origin main` before pushing local changes.
- **Profile shows stale SVG after push:** GitHub's edge / browser cache can lag by 1–2 minutes; perform a hard refresh (`Ctrl+F5`) once the new `?v=YYYYMMDDHHMM` stamp lands on `main`.
- **Two side-by-side cards wrapping onto separate rows:** GitHub's profile column renders ~`836–864px` wide; keep 2-column cards at `width="406"` (`406 × 2 + spacing ≈ 820px`) so rows never wrap on desktop.
