import { CONFIG, THEME } from './config.mjs';
import { accentHex, esc, svgFrameOpen, truncate } from './svg-utils.mjs';

export function renderTechStack() {
  const width = 412;
  const categories = CONFIG.techStack;

  // Compute dynamic height to align cleanly with 6 stacked repo cards (~746px)
  const cardX = 12;
  const cardW = 388;
  const cols = 3;
  const chipGap = 6;
  const chipW = Math.floor((cardW - 20 - (cols - 1) * chipGap) / cols); // 118px
  const chipH = 26;
  const rowGap = 6;
  const cardHeaderH = 42;
  const cardPadBottom = 8;
  const cardGap = 10;

  let cursorY = 42;
  const blocks = categories.map((cat, catIdx) => {
    const rows = Math.ceil(cat.items.length / cols);
    const cardH = cardHeaderH + rows * chipH + (rows - 1) * rowGap + cardPadBottom;
    const y = cursorY;
    cursorY += cardH + cardGap;

    const accent = accentHex(cat.accent);
    const dur = (3.8 + catIdx * 0.5).toFixed(1);

    const chips = cat.items
      .map((item, itemIdx) => {
        const col = itemIdx % cols;
        const row = Math.floor(itemIdx / cols);
        const cx = cardX + 10 + col * (chipW + chipGap);
        const cy = y + cardHeaderH + row * (chipH + rowGap);
        const delay = ((catIdx * 4 + itemIdx) * 0.18 % 2.4).toFixed(2);
        const badgeW = item.tag.length >= 3 ? 25 : 22;
        const dx = cx + chipW - 10;
        const dy = cy + chipH / 2;

        return `<g>
  <rect x="${cx}" y="${cy}" width="${chipW}" height="${chipH}" rx="4" fill="${THEME.panelAlt}" stroke="${THEME.border}"/>
  <rect x="${cx + 4}" y="${cy + 5}" width="${badgeW}" height="16" rx="2.5" fill="${THEME.bg}" stroke="${THEME.borderHi}" stroke-width="0.7"/>
  <text x="${cx + 4 + badgeW / 2}" y="${cy + 15.8}" text-anchor="middle" font-family="${THEME.mono}" font-size="6.8" font-weight="700" fill="${accent}">${esc(item.tag)}</text>
  <text x="${cx + badgeW + 9}" y="${cy + 16}" font-family="${THEME.sans}" font-size="8.4" font-weight="600" fill="${THEME.ink}">${esc(truncate(item.name, 13))}</text>
  <path d="M${dx} ${dy - 2.6} L${dx + 2.6} ${dy} L${dx} ${dy + 2.6} L${dx - 2.6} ${dy} Z" fill="${THEME.amberBright}">
    <animate attributeName="opacity" values="0.95;0.25;0.95" dur="2.6s" begin="${delay}s" repeatCount="indefinite"/>
  </path>
</g>`;
      })
      .join('\n');

    return `<g>
  <rect x="${cardX}" y="${y}" width="${cardW}" height="${cardH}" rx="7" fill="${THEME.panel}" stroke="${THEME.border}"/>
  <g clip-path="url(#catClip${catIdx})">
    <rect x="${cardX}" y="${y}" width="${cardW}" height="1.5" fill="${accent}" fill-opacity="0.22"/>
    <rect x="-80" y="${y}" width="80" height="1.5" fill="${accent}">
      <animate attributeName="x" from="-80" to="${cardX + cardW}" dur="${dur}s" repeatCount="indefinite"/>
    </rect>
  </g>
  <text x="${cardX + 12}" y="${y + 19}" font-family="${THEME.mono}" font-size="8" font-weight="700" fill="${accent}">${esc(cat.code)}</text>
  <text x="${cardX + 29}" y="${y + 19}" font-family="${THEME.sans}" font-size="11.5" font-weight="700" fill="${THEME.ink}">${esc(cat.title)}</text>
  <text x="${cardX + cardW - 12}" y="${y + 18.5}" text-anchor="end" font-family="${THEME.mono}" font-size="7" letter-spacing="0.8" fill="${THEME.mute}">${cat.items.length} ITEMS</text>
  <text x="${cardX + 12}" y="${y + 32}" font-family="${THEME.mono}" font-size="6.4" letter-spacing="0.6" fill="${THEME.faint}">${esc(cat.subtitle)}</text>
  ${chips}
</g>`;
  });

  const height = cursorY + 8;

  const extraDefs = categories
    .map(
      (_, idx) => `<clipPath id="catClip${idx}">
  <rect x="${cardX}" y="0" width="${cardW}" height="${height}" rx="7"/>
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

<text x="16" y="26" font-family="${THEME.mono}" font-size="8.8" letter-spacing="1.8" fill="${THEME.amber}">05 // TECH STACK MATRIX</text>
<text x="${width - 16}" y="26" text-anchor="end" font-family="${THEME.mono}" font-size="7.5" fill="${THEME.mute}">${totalItems} TOOLS · 5 DOMAINS</text>
<line x1="16" y1="33" x2="${width - 16}" y2="33" stroke="${THEME.border}"/>

${blocks.join('\n')}
</svg>`;
}
