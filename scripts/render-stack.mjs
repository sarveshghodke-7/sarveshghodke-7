import { CONFIG, LANG_COLORS, THEME } from './config.mjs';
import { accentHex, esc, svgFrameOpen, truncate } from './svg-utils.mjs';

const FALLBACK_PALETTE = [THEME.cyan, THEME.amber, THEME.violet, THEME.emerald, '#38bdf8', '#fb7185'];

export function renderStack({ languages, repos }) {
  const width = 880;
  const height = 274;
  const top = languages.slice(0, 6);
  const totalKb = languages.reduce((sum, l) => sum + l.sizeKb, 0);

  // Unified segmented spectrum bar (x = 44..466 -> width = 422)
  const specW = 422;
  let specX = 44;
  let segments = '';
  top.forEach((lang, idx) => {
    const color = LANG_COLORS[lang.name] || FALLBACK_PALETTE[idx % FALLBACK_PALETTE.length];
    const remaining = 44 + specW - specX;
    const segW = idx === top.length - 1 ? remaining : Math.max(8, Math.round(lang.share * specW));
    const clampedW = Math.max(0, Math.min(segW, remaining));
    if (clampedW > 0) {
      segments += `<rect x="${specX}" y="72" width="${clampedW}" height="8" fill="${color}"/>\n`;
    }
    specX += clampedW;
  });

  const extraDefs = `
  <clipPath id="specClip">
    <rect x="44" y="72" width="${specW}" height="8" rx="4"/>
  </clipPath>
  <linearGradient id="specSheen" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0%" stop-color="#ffffff" stop-opacity="0"/>
    <stop offset="50%" stop-color="#ffffff" stop-opacity="0.48"/>
    <stop offset="100%" stop-color="#ffffff" stop-opacity="0"/>
  </linearGradient>`;

  const langRows = top
    .map((lang, idx) => {
      const y = 104 + idx * 25;
      const color = LANG_COLORS[lang.name] || FALLBACK_PALETTE[idx % FALLBACK_PALETTE.length];
      const pct = Math.max(1, Math.round(lang.share * 100));
      const barMax = 210;
      const barW = Math.max(6, Number((lang.share * barMax).toFixed(1)));
      const delay = (idx * 0.12).toFixed(2);
      return `<g>
  <circle cx="50" cy="${y + 4}" r="3.5" fill="${color}"/>
  <text x="62" y="${y + 7.5}" font-family="${THEME.sans}" font-size="11" font-weight="600" fill="${THEME.ink}">${esc(truncate(lang.name, 14))}</text>
  <rect x="170" y="${y + 1}" width="${barMax}" height="6" rx="3" fill="${THEME.panelAlt}"/>
  <rect x="170" y="${y + 1}" width="0" height="6" rx="3" fill="${color}" fill-opacity="0.9">
    <animate attributeName="width" from="0" to="${barW}" dur="1.1s" begin="${delay}s" fill="freeze"/>
  </rect>
  <text x="466" y="${y + 7.5}" text-anchor="end" font-family="${THEME.mono}" font-size="8.2" fill="${THEME.dim}">${pct}% · ${lang.repos}R</text>
</g>`;
    })
    .join('\n');

  const pillarCards = CONFIG.pillars
    .map((pillar, idx) => {
      const y = 66 + idx * 64;
      const color = accentHex(pillar.accent);
      const trackW = 290;
      const fillW = Math.round(trackW * pillar.level);
      return `<g>
  <rect x="520" y="${y}" width="318" height="54" rx="6" fill="${THEME.panelAlt}" stroke="${THEME.border}"/>
  <rect x="520" y="${y}" width="3" height="54" rx="1.5" fill="${color}"/>
  <circle cx="538" cy="${y + 18}" r="2.6" fill="${color}">
    <animate attributeName="opacity" values="1;0.3;1" dur="${(2.1 + idx * 0.4).toFixed(1)}s" repeatCount="indefinite"/>
  </circle>
  <text x="548" y="${y + 21}" font-family="${THEME.mono}" font-size="9.2" font-weight="700" letter-spacing="1.1" fill="${THEME.ink}">${esc(pillar.code)} // ${esc(pillar.title)}</text>
  <text x="534" y="${y + 36}" font-family="${THEME.sans}" font-size="9.5" fill="${THEME.dim}">${esc(truncate(pillar.detail, 46))}</text>
  <rect x="534" y="${y + 43}" width="${trackW}" height="3" rx="1.5" fill="${THEME.bg}"/>
  <rect x="534" y="${y + 43}" width="0" height="3" rx="1.5" fill="${color}">
    <animate attributeName="width" from="0" to="${fillW}" dur="1.2s" begin="${(idx * 0.18).toFixed(2)}s" fill="freeze"/>
  </rect>
</g>`;
    })
    .join('\n');

  return `${svgFrameOpen(
    width,
    height,
    `Language telemetry and architecture matrix — ${top.map((l) => l.name).join(', ')}`,
    `${languages.length} languages tracked across ${repos.length} repositories.`,
    extraDefs
  )}

<!-- Left Panel: Language Telemetry -->
<rect x="24" y="22" width="462" height="230" rx="8" fill="${THEME.panel}" stroke="${THEME.border}"/>
<text x="44" y="46" font-family="${THEME.mono}" font-size="9" letter-spacing="2" fill="${THEME.cyan}">03 // LANGUAGE TELEMETRY</text>
<text x="466" y="46" text-anchor="end" font-family="${THEME.mono}" font-size="7.8" fill="${THEME.mute}">${languages.length} LANGS · ${Math.max(1, Math.round(totalKb / 1024))} MB</text>
<line x1="44" y1="56" x2="466" y2="56" stroke="${THEME.border}"/>

<rect x="44" y="72" width="${specW}" height="8" rx="4" fill="${THEME.panelAlt}"/>
<g clip-path="url(#specClip)">
  ${segments}
  <rect class="sheen" x="-120" y="72" width="120" height="8" fill="url(#specSheen)">
    <animate attributeName="x" from="-120" to="${44 + specW + 60}" dur="3.8s" repeatCount="indefinite"/>
  </rect>
</g>

${langRows}

<!-- Right Panel: Engineering Architecture Matrix -->
<rect x="502" y="22" width="354" height="230" rx="8" fill="${THEME.panel}" stroke="${THEME.border}"/>
<text x="520" y="46" font-family="${THEME.mono}" font-size="9" letter-spacing="2" fill="${THEME.amber}">04 // SYSTEM PILLARS</text>
<text x="838" y="46" text-anchor="end" font-family="${THEME.mono}" font-size="7.8" fill="${THEME.mute}">CORE FOCUS</text>
<line x1="520" y1="56" x2="838" y2="56" stroke="${THEME.border}"/>

${pillarCards}

<text x="44" y="264" font-family="${THEME.mono}" font-size="7.4" letter-spacing="0.5" fill="${THEME.faint}">LANGUAGE WEIGHTS COMPUTED FROM PUBLIC REPOSITORY CONTENT · FORKS EXCLUDED FROM FEATURED PROJECTS</text>
</svg>`;
}

