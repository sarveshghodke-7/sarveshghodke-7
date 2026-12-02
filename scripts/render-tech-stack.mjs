import { CONFIG, THEME } from './config.mjs';
import { accentHex, esc, svgFrameOpen } from './svg-utils.mjs';

const YAML_KEYS = {
  '01': { key: 'languages', short: 'LANGUAGES' },
  '02': { key: 'frameworks', short: 'FRAMEWORKS' },
  '03': { key: 'ai_cv_data', short: 'AI & VISION' },
  '04': { key: 'data_web3', short: 'DATA & WEB3' },
  '05': { key: 'sec_tools', short: 'SEC & OPS' },
};

export function renderTechStack() {
  const width = 880;
  const height = 328;
  const categories = CONFIG.techStack;
  const totalItems = categories.reduce((sum, c) => sum + c.items.length, 0);

  // Build syntax-highlighted lines for the left IDE console
  const lines = [{ type: 'comment', text: '# SG-07 Personal Engineering Arsenal (34 modules)' }];
  categories.forEach((cat) => {
    const meta = YAML_KEYS[cat.code] || { key: cat.title.toLowerCase().replace(/\W+/g, '_'), short: cat.title };
    const accent = accentHex(cat.accent);
    lines.push({ type: 'key', text: `${meta.key}:`, accent });
    const vals = cat.items.map((i) => `"${i.name}"`).join(', ');
    lines.push({ type: 'array', text: `  [${vals}]`, accent });
  });

  const codeRows = lines
    .map((line, idx) => {
      const y = 104 + idx * 17.2;
      const lineNum = String(idx + 1).padStart(2, '0');
      const delay = (idx * 0.08).toFixed(2);
      const fill =
        line.type === 'comment'
          ? THEME.mute
          : line.type === 'key'
          ? line.accent
          : THEME.ink;
      const weight = line.type === 'key' ? '700' : '400';

      return `<g opacity="0">
  <animate attributeName="opacity" from="0" to="1" dur="0.45s" begin="${delay}s" fill="freeze"/>
  <text x="48" y="${y}" text-anchor="end" font-family="${THEME.mono}" font-size="8.2" fill="${THEME.faint}">${lineNum}</text>
  <text x="66" y="${y}" font-family="${THEME.mono}" font-size="9" font-weight="${weight}" fill="${fill}">${esc(line.text)}</text>
</g>`;
    })
    .join('\n');

  const cursorY = 104 + lines.length * 17.2;

  // Right Panel: 5 Domain Telemetry Rows
  const maxCount = Math.max(1, ...categories.map((c) => c.items.length));
  const domainRows = categories
    .map((cat, idx) => {
      const y = 96 + idx * 41;
      const accent = accentHex(cat.accent);
      const meta = YAML_KEYS[cat.code] || { short: cat.title.toUpperCase() };
      const barMax = 186;
      const barW = Math.round((cat.items.length / maxCount) * barMax);
      return `<g>
  <rect x="634" y="${y}" width="208" height="33" rx="5" fill="${THEME.panelAlt}" stroke="${THEME.border}"/>
  <rect x="634" y="${y}" width="2.5" height="33" rx="1.2" fill="${accent}"/>
  <text x="646" y="${y + 15}" font-family="${THEME.mono}" font-size="8" font-weight="700" letter-spacing="0.8" fill="${THEME.ink}">${esc(cat.code)} // ${esc(meta.short)}</text>
  <text x="832" y="${y + 15}" text-anchor="end" font-family="${THEME.mono}" font-size="8" font-weight="700" fill="${accent}">${cat.items.length}</text>
  <rect x="646" y="${y + 22}" width="${barMax}" height="3.5" rx="1.75" fill="${THEME.bg}"/>
  <rect x="646" y="${y + 22}" width="0" height="3.5" rx="1.75" fill="${accent}">
    <animate attributeName="width" from="0" to="${barW}" dur="1.0s" begin="${(idx * 0.12).toFixed(2)}s" fill="freeze"/>
  </rect>
</g>`;
    })
    .join('\n');

  const extraDefs = `
  <clipPath id="ideClip">
    <rect x="24" y="84" width="580" height="226" rx="6"/>
  </clipPath>
  <linearGradient id="ideScan" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0%" stop-color="${THEME.cyan}" stop-opacity="0"/>
    <stop offset="50%" stop-color="${THEME.cyan}" stop-opacity="0.06"/>
    <stop offset="100%" stop-color="${THEME.cyan}" stop-opacity="0"/>
  </linearGradient>`;

  const extraCss = `
  @keyframes ideBlink { 0%, 49% { opacity: 1; } 50%, 100% { opacity: 0; } }
  @keyframes ideSweep { 0% { transform: translateY(70px); } 100% { transform: translateY(315px); } }
  .ideCursor { animation: ideBlink 1.05s infinite; }
  .ideScan { animation: ideSweep 5.8s linear infinite; }`;

  return `${svgFrameOpen(
    width,
    height,
    'Personal Tech Stack — stack.yaml Code Console',
    `${totalItems} technologies across ${categories.length} domains in YAML console format.`,
    extraDefs,
    extraCss,
    THEME.amber
  )}

<text x="32" y="38" font-family="${THEME.mono}" font-size="9" letter-spacing="2" fill="${THEME.amber}">05 // PERSONAL TECH ARSENAL</text>
<text x="848" y="38" text-anchor="end" font-family="${THEME.mono}" font-size="8" letter-spacing="0.8" fill="${THEME.mute}">~/ARSENAL/STACK.YAML · ${totalItems} MODULES</text>
<line x1="32" y1="48" x2="848" y2="48" stroke="${THEME.border}"/>

<!-- Left IDE Console -->
<g>
  <rect x="24" y="58" width="580" height="252" rx="8" fill="${THEME.panel}" stroke="${THEME.border}"/>
  <path d="M24 66 a8 8 0 0 1 8 -8 h564 a8 8 0 0 1 8 8 v18 h-580 z" fill="${THEME.panelAlt}"/>
  <line x1="24" y1="84" x2="604" y2="84" stroke="${THEME.border}"/>
  <circle cx="40" cy="71" r="3.8" fill="#ef4444" fill-opacity="0.85"/>
  <circle cx="53" cy="71" r="3.8" fill="#f59e0b" fill-opacity="0.85"/>
  <circle cx="66" cy="71" r="3.8" fill="#10b981" fill-opacity="0.85"/>

  <rect x="84" y="62" width="110" height="22" rx="4" fill="${THEME.panel}" stroke="${THEME.border}"/>
  <rect x="84" y="62" width="110" height="1.8" rx="1" fill="${THEME.amber}"/>
  <text x="139" y="76" text-anchor="middle" font-family="${THEME.mono}" font-size="8" fill="${THEME.ink}">stack.yaml</text>
  <text x="588" y="75" text-anchor="end" font-family="${THEME.mono}" font-size="7.4" fill="${THEME.mute}">UTF-8 · YAML</text>

  <line x1="56" y1="84" x2="56" y2="310" stroke="${THEME.border}" stroke-opacity="0.65"/>
  <g clip-path="url(#ideClip)">
    <rect class="ideScan" x="24" y="0" width="580" height="32" fill="url(#ideScan)"/>
  </g>

  ${codeRows}

  <text x="48" y="${cursorY}" text-anchor="end" font-family="${THEME.mono}" font-size="8.2" fill="${THEME.faint}">${String(lines.length + 1).padStart(2, '0')}</text>
  <rect class="ideCursor" x="66" y="${cursorY - 9}" width="6.5" height="11" rx="1" fill="${THEME.cyan}"/>
  <text x="588" y="${cursorY}" text-anchor="end" font-family="${THEME.mono}" font-size="7.2" fill="${THEME.emerald}">✓ ${totalItems} modules indexed</text>
</g>

<!-- Right Domain Index -->
<g>
  <rect x="620" y="58" width="236" height="252" rx="8" fill="${THEME.panel}" stroke="${THEME.border}"/>
  <text x="636" y="77" font-family="${THEME.mono}" font-size="8" letter-spacing="1.3" fill="${THEME.cyan}">DOMAIN INDEX</text>
  <circle cx="804" cy="74" r="2.6" fill="${THEME.emerald}">
    <animate attributeName="opacity" values="1;0.3;1" dur="1.8s" repeatCount="indefinite"/>
  </circle>
  <text x="842" y="77" text-anchor="end" font-family="${THEME.mono}" font-size="7.2" fill="${THEME.emerald}">READY</text>
  <line x1="634" y1="86" x2="842" y2="86" stroke="${THEME.border}"/>

  ${domainRows}
</g>

</svg>`;
}
