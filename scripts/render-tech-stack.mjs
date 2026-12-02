import { CONFIG, THEME } from './config.mjs';
import { accentHex, esc, svgFrameOpen, truncate } from './svg-utils.mjs';

const SHORT_DOMAINS = {
  '01': 'LANGUAGE',
  '02': 'FRAMEWORK',
  '03': 'AI / DATA',
  '04': 'DATA / WEB3',
  '05': 'SEC / OPS',
};

function flattenItems(categories) {
  return categories.flatMap((cat) =>
    cat.items.map((item) => ({
      ...item,
      accent: accentHex(cat.accent),
      domain: SHORT_DOMAINS[cat.code] || cat.title.toUpperCase(),
    }))
  );
}

function renderMarqueeRow(items, { y, direction, durSec }) {
  const pillW = 148;
  const pillH = 44;
  const gap = 12;
  const slotW = pillW + gap;
  const loopW = items.length * slotW;

  const drawCopy = (offsetX) =>
    items
      .map((item, idx) => {
        const px = offsetX + idx * slotW;
        const badgeW = item.tag.length >= 3 ? 30 : 26;
        return `<g>
  <rect x="${px}" y="${y}" width="${pillW}" height="${pillH}" rx="7" fill="${THEME.panelAlt}" stroke="${THEME.border}"/>
  <rect x="${px}" y="${y + 8}" width="2.5" height="${pillH - 16}" rx="1.2" fill="${item.accent}"/>
  <rect x="${px + 10}" y="${y + 10}" width="${badgeW}" height="24" rx="4" fill="${THEME.bg}" stroke="${THEME.borderHi}" stroke-width="0.8"/>
  <text x="${px + 10 + badgeW / 2}" y="${y + 25.5}" text-anchor="middle" font-family="${THEME.mono}" font-size="8" font-weight="700" fill="${item.accent}">${esc(item.tag)}</text>
  <text x="${px + 17 + badgeW}" y="${y + 21}" font-family="${THEME.sans}" font-size="10.5" font-weight="700" fill="${THEME.ink}">${esc(truncate(item.name, 14))}</text>
  <text x="${px + 17 + badgeW}" y="${y + 33}" font-family="${THEME.mono}" font-size="6.6" letter-spacing="0.8" fill="${THEME.mute}">${esc(item.domain)}</text>
</g>`;
      })
      .join('\n');

  const fromX = direction === 'left' ? 0 : -loopW;
  const toX = direction === 'left' ? -loopW : 0;

  return `<g>
  ${drawCopy(0)}
  ${drawCopy(loopW)}
  <animateTransform attributeName="transform" type="translate" from="${fromX} 0" to="${toX} 0" dur="${durSec}s" repeatCount="indefinite"/>
</g>`;
}

export function renderTechStack() {
  const width = 880;
  const height = 278;
  const categories = CONFIG.techStack;
  const totalItems = categories.reduce((sum, c) => sum + c.items.length, 0);

  const row1Items = flattenItems(categories.slice(0, 2)); // 15 items: Languages + Web/Mobile
  const row2Items = flattenItems(categories.slice(2)); // 19 items: AI/CV + Data/Web3 + Security

  const stageX = 24;
  const stageY = 60;
  const stageW = 832;
  const stageH = 132;

  const domainPills = categories
    .map((cat, idx) => {
      const pw = 158;
      const gap = 10.5;
      const px = Math.round(24 + idx * (pw + gap));
      const py = 208;
      const accent = accentHex(cat.accent);
      const shortTitle = SHORT_DOMAINS[cat.code] || cat.code;
      return `<g>
  <rect x="${px}" y="${py}" width="${pw}" height="46" rx="7" fill="${THEME.panel}" stroke="${THEME.border}"/>
  <rect x="${px}" y="${py}" width="${pw}" height="1.8" rx="1" fill="${accent}" fill-opacity="0.75"/>
  <circle cx="${px + 14}" cy="${py + 18}" r="2.8" fill="${accent}">
    <animate attributeName="opacity" values="1;0.3;1" dur="${(2.0 + idx * 0.35).toFixed(2)}s" repeatCount="indefinite"/>
  </circle>
  <text x="${px + 24}" y="${py + 21}" font-family="${THEME.mono}" font-size="8" font-weight="700" letter-spacing="0.9" fill="${THEME.ink}">${esc(cat.code)} // ${esc(shortTitle)}</text>
  <text x="${px + 14}" y="${py + 36}" font-family="${THEME.mono}" font-size="7.2" fill="${THEME.mute}">${cat.items.length} TECHNOLOGIES</text>
</g>`;
    })
    .join('\n');

  const extraDefs = `
  <clipPath id="marqueeClip">
    <rect x="${stageX}" y="${stageY}" width="${stageW}" height="${stageH}" rx="8"/>
  </clipPath>
  <linearGradient id="fadeLeft" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0%" stop-color="${THEME.panel}" stop-opacity="1"/>
    <stop offset="100%" stop-color="${THEME.panel}" stop-opacity="0"/>
  </linearGradient>
  <linearGradient id="fadeRight" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0%" stop-color="${THEME.panel}" stop-opacity="0"/>
    <stop offset="100%" stop-color="${THEME.panel}" stop-opacity="1"/>
  </linearGradient>`;

  return `${svgFrameOpen(
    width,
    height,
    'Personal Tech Stack — Kinetic Dual-Track Arsenal',
    `${totalItems} technologies across ${categories.length} engineering domains in a dual-track marquee.`,
    extraDefs,
    '',
    THEME.amber
  )}

<text x="32" y="38" font-family="${THEME.mono}" font-size="9" letter-spacing="2" fill="${THEME.amber}">05 // PERSONAL TECH ARSENAL</text>
<text x="848" y="38" text-anchor="end" font-family="${THEME.mono}" font-size="8" letter-spacing="0.8" fill="${THEME.mute}">${totalItems} TOOLS · LIVE MARQUEE</text>
<line x1="32" y1="48" x2="848" y2="48" stroke="${THEME.border}"/>

<!-- Marquee Stage -->
<rect x="${stageX}" y="${stageY}" width="${stageW}" height="${stageH}" rx="8" fill="${THEME.panel}" stroke="${THEME.border}"/>
<g clip-path="url(#marqueeClip)">
  ${renderMarqueeRow(row1Items, { y: 74, direction: 'left', durSec: 36 })}
  ${renderMarqueeRow(row2Items, { y: 132, direction: 'right', durSec: 44 })}

  <!-- Smooth edge fade masks -->
  <rect x="${stageX}" y="${stageY}" width="84" height="${stageH}" fill="url(#fadeLeft)"/>
  <rect x="${stageX + stageW - 84}" y="${stageY}" width="84" height="${stageH}" fill="url(#fadeRight)"/>
</g>

<!-- Domain Summary Strip -->
${domainPills}

</svg>`;
}
