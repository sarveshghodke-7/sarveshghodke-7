import { CONFIG, THEME } from './config.mjs';
import { esc, shortDate, svgFrameOpen, truncate } from './svg-utils.mjs';

export function renderHero({ today, profile, stats, streaks, languages }) {
  const width = 880;
  const height = 310;
  const name = profile.name || CONFIG.headline;
  const langCount = languages.length;

  const extraDefs = `
  <clipPath id="termClip">
    <rect x="24" y="50" width="484" height="238" rx="6"/>
  </clipPath>
  <linearGradient id="scanGrad" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0%" stop-color="${THEME.cyan}" stop-opacity="0"/>
    <stop offset="50%" stop-color="${THEME.cyan}" stop-opacity="0.06"/>
    <stop offset="100%" stop-color="${THEME.cyan}" stop-opacity="0"/>
  </linearGradient>
  <path id="traceClientToCore" d="M 622 58 C 655 58, 655 96, 668 104" fill="none"/>
  <path id="traceCoreToApi" d="M 712 104 C 725 96, 725 58, 758 58" fill="none"/>
  <path id="traceCoreToAi" d="M 668 128 C 655 136, 655 176, 622 176" fill="none"/>
  <path id="traceAiToDb" d="M 622 182 C 680 198, 700 198, 758 182" fill="none"/>
  <path id="traceDbToCore" d="M 758 172 C 725 166, 725 136, 712 128" fill="none"/>`;

  const extraCss = `
  @keyframes blinkCursor { 0%, 49% { opacity: 1; } 50%, 100% { opacity: 0; } }
  @keyframes lineReveal1 { 0%, 4% { opacity: 0; } 12%, 100% { opacity: 1; } }
  @keyframes lineReveal2 { 0%, 16% { opacity: 0; } 26%, 100% { opacity: 1; } }
  @keyframes lineReveal3 { 0%, 30% { opacity: 0; } 40%, 100% { opacity: 1; } }
  @keyframes lineReveal4 { 0%, 44% { opacity: 0; } 56%, 100% { opacity: 1; } }
  @keyframes scanSweep { 0% { transform: translateY(40px); } 100% { transform: translateY(290px); } }
  .cursor { animation: blinkCursor 1.05s infinite; }
  .t1 { animation: lineReveal1 6s ease-out infinite alternate; }
  .t2 { animation: lineReveal2 6s ease-out infinite alternate; }
  .t3 { animation: lineReveal3 6s ease-out infinite alternate; }
  .t4 { animation: lineReveal4 6s ease-out infinite alternate; }
  .scan { animation: scanSweep 5.5s linear infinite; }`;

  const kpis = [
    { val: stats.lifetimeTotal, label: 'LIFETIME COMMITS', color: THEME.cyan },
    { val: `${streaks.current}d`, label: 'ACTIVE STREAK', color: THEME.amber },
    { val: stats.publicRepos, label: 'PUBLIC REPOS', color: THEME.violet },
  ];

  const kpiCards = kpis
    .map((item, i) => {
      const x = 524 + i * 114;
      const w = 104;
      return `<g>
  <rect x="${x}" y="220" width="${w}" height="68" rx="6" fill="${THEME.panel}" stroke="${THEME.border}"/>
  <rect x="${x}" y="220" width="${w}" height="2" rx="1" fill="${item.color}" fill-opacity="0.75"/>
  <text x="${x + 12}" y="252" font-family="${THEME.sans}" font-size="22" font-weight="700" fill="${THEME.ink}">${esc(item.val)}</text>
  <text x="${x + 12}" y="272" font-family="${THEME.mono}" font-size="7.5" letter-spacing="0.8" fill="${THEME.mute}">${esc(item.label)}</text>
</g>`;
    })
    .join('\n');

  const nodes = [
    { x: 542, y: 44, label: 'CLIENT', color: THEME.cyan },
    { x: 758, y: 44, label: 'API GW', color: THEME.emerald },
    { x: 542, y: 162, label: 'AI CORE', color: THEME.violet },
    { x: 758, y: 162, label: 'DATA DB', color: THEME.amber },
  ];

  const nodeMarkup = nodes
    .map(
      (n) => `<g>
  <rect x="${n.x}" y="${n.y}" width="80" height="28" rx="5" fill="${THEME.panelAlt}" stroke="${n.color}" stroke-opacity="0.45"/>
  <circle cx="${n.x + 12}" cy="${n.y + 14}" r="2.8" fill="${n.color}">
    <animate attributeName="opacity" values="1;0.35;1" dur="2.4s" repeatCount="indefinite"/>
  </circle>
  <text x="${n.x + 22}" y="${n.y + 17.5}" font-family="${THEME.mono}" font-size="8.5" font-weight="600" letter-spacing="0.7" fill="${THEME.ink}">${n.label}</text>
</g>`
    )
    .join('\n');

  const summaryLine = `> ${stats.publicRepos} repos · ${langCount} langs · ${stats.total} commits (12m) · ${streaks.current}d streak`;

  return `${svgFrameOpen(
    width,
    height,
    `${name} — SG-07 Telemetry Profile`,
    `${CONFIG.roleLine}. ${stats.publicRepos} repositories, ${stats.lifetimeTotal} lifetime contributions.`,
    extraDefs,
    extraCss
  )}

<!-- Left Terminal Console Panel -->
<g>
  <rect x="24" y="22" width="484" height="266" rx="8" fill="${THEME.panel}" stroke="${THEME.border}"/>
  <path d="M24 30 a8 8 0 0 1 8 -8 h468 a8 8 0 0 1 8 8 v20 h-484 z" fill="${THEME.panelAlt}"/>
  <line x1="24" y1="50" x2="508" y2="50" stroke="${THEME.border}"/>
  <circle cx="42" cy="36" r="4.2" fill="#ef4444" fill-opacity="0.85"/>
  <circle cx="56" cy="36" r="4.2" fill="#f59e0b" fill-opacity="0.85"/>
  <circle cx="70" cy="36" r="4.2" fill="#10b981" fill-opacity="0.85"/>
  <text x="88" y="39" font-family="${THEME.mono}" font-size="9" fill="${THEME.mute}">zsh — ${esc(CONFIG.terminalHost)}:~</text>

  <circle cx="442" cy="36" r="3" fill="${THEME.emerald}">
    <animate attributeName="opacity" values="1;0.3;1" dur="1.8s" repeatCount="indefinite"/>
  </circle>
  <text x="450" y="39" font-family="${THEME.mono}" font-size="8" letter-spacing="1" fill="${THEME.emerald}">ONLINE</text>

  <!-- Subtle CRT scanline inside terminal -->
  <g clip-path="url(#termClip)">
    <rect class="scan" x="24" y="0" width="484" height="36" fill="url(#scanGrad)"/>
  </g>

  <text x="44" y="76" font-family="${THEME.mono}" font-size="9" letter-spacing="2" fill="${THEME.cyan}">${esc(CONFIG.brandTag)}</text>
  <text x="44" y="112" font-family="${THEME.sans}" font-size="31" font-weight="700" letter-spacing="-0.8" fill="${THEME.ink}">${esc(truncate(name, 24))}</text>
  <text x="44" y="133" font-family="${THEME.mono}" font-size="8.6" letter-spacing="1.1" fill="${THEME.amber}">${esc(CONFIG.roleLine)}</text>
  <line x1="44" y1="147" x2="488" y2="147" stroke="${THEME.border}" stroke-dasharray="3 3"/>

  <g font-family="${THEME.mono}" font-size="10.5">
    <g class="t1">
      <text x="44" y="171" fill="${THEME.cyan}">$</text>
      <text x="58" y="171" fill="${THEME.dim}">whoami --focus</text>
    </g>
    <g class="t2">
      <text x="44" y="191" fill="${THEME.ink}">${esc(truncate(`> ${CONFIG.focusLine}`, 58))}</text>
    </g>
    <g class="t3">
      <text x="44" y="218" fill="${THEME.cyan}">$</text>
      <text x="58" y="218" fill="${THEME.dim}">telemetry --github --live</text>
    </g>
    <g class="t4">
      <text x="44" y="238" fill="${THEME.amberBright}">${esc(truncate(summaryLine, 58))}</text>
    </g>
    <text x="44" y="266" fill="${THEME.cyan}">$</text>
    <rect class="cursor" x="58" y="255" width="7" height="13" rx="1" fill="${THEME.cyan}"/>
    <text x="488" y="266" text-anchor="end" font-size="8" letter-spacing="0.6" fill="${THEME.faint}">SYNC ${shortDate(today)}</text>
  </g>
</g>

<!-- Right Architecture Topology + Orbital Reactor Panel -->
<g>
  <rect x="524" y="22" width="332" height="188" rx="8" fill="${THEME.panel}" stroke="${THEME.border}"/>
  <text x="542" y="34" font-family="${THEME.mono}" font-size="7.5" letter-spacing="1.4" fill="${THEME.mute}">SYSTEM TOPOLOGY</text>
  <circle cx="834" cy="31" r="3" fill="${THEME.cyan}"/>
  <circle cx="834" cy="31" r="3" fill="none" stroke="${THEME.cyan}" stroke-width="1">
    <animate attributeName="r" values="3;9" dur="2s" repeatCount="indefinite"/>
    <animate attributeName="opacity" values="0.9;0" dur="2s" repeatCount="indefinite"/>
  </circle>

  <!-- Circuit traces -->
  <g stroke="${THEME.borderHi}" stroke-width="1.4" fill="none">
    <use href="#traceClientToCore"/>
    <use href="#traceCoreToApi"/>
    <use href="#traceCoreToAi"/>
    <use href="#traceAiToDb"/>
    <use href="#traceDbToCore"/>
  </g>

  <!-- Animated data packets along traces -->
  <circle r="2.6" fill="${THEME.cyan}" filter="url(#softGlow)">
    <animateMotion dur="2.6s" repeatCount="indefinite"><mpath href="#traceClientToCore"/></animateMotion>
  </circle>
  <circle r="2.6" fill="${THEME.emerald}" filter="url(#softGlow)">
    <animateMotion dur="2.4s" begin="0.5s" repeatCount="indefinite"><mpath href="#traceCoreToApi"/></animateMotion>
  </circle>
  <circle r="2.6" fill="${THEME.violet}" filter="url(#softGlow)">
    <animateMotion dur="2.8s" begin="0.9s" repeatCount="indefinite"><mpath href="#traceCoreToAi"/></animateMotion>
  </circle>
  <circle r="2.6" fill="${THEME.amber}" filter="url(#softGlow)">
    <animateMotion dur="3.1s" begin="0.3s" repeatCount="indefinite"><mpath href="#traceAiToDb"/></animateMotion>
  </circle>
  <circle r="2.4" fill="${THEME.cyan}" filter="url(#softGlow)">
    <animateMotion dur="2.5s" begin="1.2s" repeatCount="indefinite"><mpath href="#traceDbToCore"/></animateMotion>
  </circle>

  <!-- Central Orbital HUD Reactor -->
  <g transform="translate(690, 116)">
    <circle r="38" fill="${THEME.panelAlt}" stroke="${THEME.border}"/>
    <circle r="34" fill="none" stroke="${THEME.cyan}" stroke-width="1.2" stroke-dasharray="8 5 2 5" stroke-opacity="0.7">
      <animateTransform attributeName="transform" type="rotate" from="0" to="360" dur="18s" repeatCount="indefinite"/>
    </circle>
    <circle r="25" fill="none" stroke="${THEME.amber}" stroke-width="1.1" stroke-dasharray="4 4" stroke-opacity="0.75">
      <animateTransform attributeName="transform" type="rotate" from="360" to="0" dur="12s" repeatCount="indefinite"/>
    </circle>
    <text y="4" text-anchor="middle" font-family="${THEME.mono}" font-size="11" font-weight="700" letter-spacing="1.2" fill="${THEME.ink}">SG-07</text>
  </g>

  ${nodeMarkup}
</g>

<!-- Bottom KPI Tiles -->
${kpiCards}

</svg>`;
}

