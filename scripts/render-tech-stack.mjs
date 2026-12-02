import { CONFIG, THEME } from './config.mjs';
import { accentHex, esc, svgFrameOpen, truncate } from './svg-utils.mjs';

function renderCategoryCard(cat, idx, { x, y, w, h, cols }) {
  const accent = accentHex(cat.accent);
  const padX = 14;
  const chipGap = 8;
  const chipW = Math.floor((w - padX * 2 - (cols - 1) * chipGap) / cols);
  const chipH = cols === 6 ? 34 : 30;
  const rowGap = 7;
  const chipsTop = y + 48;
  const dur = (3.8 + idx * 0.45).toFixed(2);

  const chips = cat.items
    .map((item, itemIdx) => {
      const col = itemIdx % cols;
      const row = Math.floor(itemIdx / cols);
      const cx = x + padX + col * (chipW + chipGap);
      const cy = chipsTop + row * (chipH + rowGap);
      const delay = (((idx * 5 + itemIdx) * 0.16) % 2.4).toFixed(2);
      const badgeW = item.tag.length >= 3 ? 28 : 24;
      const dx = cx + chipW - 11;
      const dy = cy + chipH / 2;

      return `<g>
  <rect x="${cx}" y="${cy}" width="${chipW}" height="${chipH}" rx="5" fill="${THEME.panelAlt}" stroke="${THEME.border}"/>
  <rect x="${cx + 5}" y="${cy + (chipH - 18) / 2}" width="${badgeW}" height="18" rx="3" fill="${THEME.bg}" stroke="${THEME.borderHi}" stroke-width="0.75"/>
  <text x="${cx + 5 + badgeW / 2}" y="${cy + chipH / 2 + 2.8}" text-anchor="middle" font-family="${THEME.mono}" font-size="7.2" font-weight="700" fill="${accent}">${esc(item.tag)}</text>
  <text x="${cx + badgeW + 11}" y="${cy + chipH / 2 + 3.2}" font-family="${THEME.sans}" font-size="9.4" font-weight="600" fill="${THEME.ink}">${esc(truncate(item.name, 14))}</text>
  <path d="M${dx} ${dy - 2.8} L${dx + 2.8} ${dy} L${dx} ${dy + 2.8} L${dx - 2.8} ${dy} Z" fill="${THEME.amberBright}">
    <animate attributeName="opacity" values="0.95;0.25;0.95" dur="2.6s" begin="${delay}s" repeatCount="indefinite"/>
  </path>
</g>`;
    })
    .join('\n');

  const extraFooter =
    cat.items.length <= 6 && cols === 3
      ? `<text x="${x + padX}" y="${y + h - 14}" font-family="${THEME.mono}" font-size="6.8" letter-spacing="0.8" fill="${THEME.faint}">PRODUCTION LEDGERS · VECTOR &amp; RELATIONAL DATA LAYERS</text>`
      : '';

  return `<g>
  <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" fill="${THEME.panel}" stroke="${THEME.border}"/>
  <g clip-path="url(#catClip${idx})">
    <rect x="${x}" y="${y}" width="${w}" height="1.8" fill="${accent}" fill-opacity="0.22"/>
    <rect x="${x - 90}" y="${y}" width="90" height="1.8" fill="${accent}">
      <animate attributeName="x" from="${x - 90}" to="${x + w}" dur="${dur}s" repeatCount="indefinite"/>
    </rect>
  </g>
  <text x="${x + padX}" y="${y + 22}" font-family="${THEME.mono}" font-size="8.6" font-weight="700" fill="${accent}">${esc(cat.code)}</text>
  <text x="${x + padX + 20}" y="${y + 22}" font-family="${THEME.sans}" font-size="13" font-weight="700" fill="${THEME.ink}">${esc(cat.title)}</text>
  <text x="${x + w - padX}" y="${y + 21}" text-anchor="end" font-family="${THEME.mono}" font-size="7.4" letter-spacing="0.9" fill="${THEME.mute}">${cat.items.length} ITEMS</text>
  <text x="${x + padX}" y="${y + 36}" font-family="${THEME.mono}" font-size="6.8" letter-spacing="0.7" fill="${THEME.faint}">${esc(cat.subtitle)}</text>
  ${chips}
  ${extraFooter}
</g>`;
}

export function renderTechStack() {
  const width = 880;
  const height = 548;
  const categories = CONFIG.techStack;

  const layout = [
    { x: 24, y: 60, w: 408, h: 168, cols: 3 },
    { x: 448, y: 60, w: 408, h: 168, cols: 3 },
    { x: 24, y: 242, w: 408, h: 168, cols: 3 },
    { x: 448, y: 242, w: 408, h: 168, cols: 3 },
    { x: 24, y: 424, w: 832, h: 100, cols: 6 },
  ];

  const cardsMarkup = categories
    .map((cat, idx) => renderCategoryCard(cat, idx, layout[idx] || layout[layout.length - 1]))
    .join('\n');

  const extraDefs = layout
    .map(
      (box, idx) => `<clipPath id="catClip${idx}">
  <rect x="${box.x}" y="${box.y}" width="${box.w}" height="${box.h}" rx="8"/>
</clipPath>`
    )
    .join('\n');

  const totalItems = categories.reduce((sum, c) => sum + c.items.length, 0);

  return `${svgFrameOpen(
    width,
    height,
    'Personal Tech Stack — SG-07 Arsenal',
    `${totalItems} technologies across ${categories.length} engineering categories.`,
    extraDefs,
    '',
    THEME.amber
  )}

<text x="32" y="38" font-family="${THEME.mono}" font-size="9" letter-spacing="2" fill="${THEME.amber}">05 // PERSONAL TECH ARSENAL</text>
<text x="848" y="38" text-anchor="end" font-family="${THEME.mono}" font-size="8" letter-spacing="0.8" fill="${THEME.mute}">${totalItems} TOOLS · ${categories.length} DOMAINS</text>
<line x1="32" y1="48" x2="848" y2="48" stroke="${THEME.border}"/>

${cardsMarkup}
</svg>`;
}
