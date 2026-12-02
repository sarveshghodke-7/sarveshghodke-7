import { CONFIG, THEME } from './config.mjs';
import { accentHex, esc, svgFrameOpen } from './svg-utils.mjs';

const SHORT_TITLES = {
  '01': 'Languages',
  '02': 'Web & Mobile',
  '03': 'AI & Vision',
  '04': 'Data & Web3',
  '05': 'Sec & Ops',
};

function flowPills(items, maxW) {
  const pillH = 26;
  const gapX = 6;
  const gapY = 7;
  const rows = [];
  let current = [];
  let cursorX = 0;

  for (const item of items) {
    const tagW = item.tag.length >= 3 ? 23 : 19;
    const textW = Math.round(item.name.length * 5.6);
    const pillW = Math.max(48, tagW + textW + 18);
    if (current.length > 0 && cursorX + pillW > maxW) {
      rows.push(current);
      current = [];
      cursorX = 0;
    }
    current.push({ ...item, x: cursorX, w: pillW, tagW });
    cursorX += pillW + gapX;
  }
  if (current.length) rows.push(current);
  return { rows, pillH, gapY };
}

export function renderTechStack() {
  const width = 880;
  const categories = CONFIG.techStack;
  const totalItems = categories.reduce((sum, c) => sum + c.items.length, 0);

  const stageX = 24;
  const stageW = 832;
  const leftPaneW = 164;
  const pillsX = stageX + leftPaneW + 14;
  const pillsMaxW = stageX + stageW - 14 - pillsX;
  const cardGap = 10;

  let cursorY = 60;
  const clips = [];
  const cards = [];

  categories.forEach((cat, idx) => {
    const accent = accentHex(cat.accent);
    const { rows, pillH, gapY } = flowPills(cat.items, pillsMaxW);
    const pillsBlockH = rows.length * pillH + (rows.length - 1) * gapY;
    const cardH = Math.max(58, pillsBlockH + 24);
    const y = cursorY;
    cursorY += cardH + cardGap;

    const dur = (3.8 + idx * 0.45).toFixed(2);
    clips.push(`<clipPath id="flowClip${idx}"><rect x="${stageX}" y="${y}" width="${stageW}" height="${cardH}" rx="8"/></clipPath>`);

    const pillsStartY = y + (cardH - pillsBlockH) / 2;
    let pillsMarkup = '';
    rows.forEach((row, rIdx) => {
      const py = Math.round(pillsStartY + rIdx * (pillH + gapY));
      row.forEach((pill, pIdx) => {
        const px = pillsX + pill.x;
        const delay = (((idx * 4 + rIdx * 3 + pIdx) * 0.17) % 2.4).toFixed(2);
        pillsMarkup += `<g>
  <rect x="${px}" y="${py}" width="${pill.w}" height="${pillH}" rx="13" fill="${THEME.panelAlt}" stroke="${THEME.border}"/>
  <rect x="${px + 4}" y="${py + 4}" width="${pill.tagW}" height="18" rx="9" fill="${THEME.bg}" stroke="${accent}" stroke-opacity="0.45" stroke-width="0.75"/>
  <text x="${px + 4 + pill.tagW / 2}" y="${py + 15.8}" text-anchor="middle" font-family="${THEME.mono}" font-size="6.8" font-weight="700" fill="${accent}">${esc(pill.tag)}</text>
  <text x="${px + pill.tagW + 10}" y="${py + 16.5}" font-family="${THEME.sans}" font-size="9.8" font-weight="600" fill="${THEME.ink}">${esc(pill.name)}</text>
  <circle cx="${px + pill.w - 8}" cy="${py + pillH / 2}" r="1.8" fill="${accent}">
    <animate attributeName="opacity" values="0.95;0.25;0.95" dur="2.5s" begin="${delay}s" repeatCount="indefinite"/>
  </circle>
</g>\n`;
      });
    });

    const shortTitle = SHORT_TITLES[cat.code] || cat.title;

    cards.push(`<g>
  <rect x="${stageX}" y="${y}" width="${stageW}" height="${cardH}" rx="8" fill="${THEME.panel}" stroke="${THEME.border}"/>
  <rect x="${stageX}" y="${y + 10}" width="3" height="${cardH - 20}" rx="1.5" fill="${accent}"/>
  <g clip-path="url(#flowClip${idx})">
    <rect x="${stageX - 90}" y="${y}" width="90" height="1.5" fill="${accent}" fill-opacity="0.8">
      <animate attributeName="x" from="${stageX - 90}" to="${stageX + stageW}" dur="${dur}s" repeatCount="indefinite"/>
    </rect>
  </g>
  <text x="${stageX + 16}" y="${y + cardH / 2 - 4}" font-family="${THEME.mono}" font-size="8" font-weight="700" letter-spacing="1.2" fill="${accent}">${esc(cat.code)} // ${esc(shortTitle.toUpperCase())}</text>
  <text x="${stageX + 16}" y="${y + cardH / 2 + 11}" font-family="${THEME.mono}" font-size="7.2" fill="${THEME.mute}">${cat.items.length} TECHNOLOGIES</text>
  <line x1="${stageX + leftPaneW}" y1="${y + 12}" x2="${stageX + leftPaneW}" y2="${y + cardH - 12}" stroke="${THEME.border}"/>
  ${pillsMarkup}
</g>`);
  });

  const height = cursorY + 14;

  return `${svgFrameOpen(
    width,
    height,
    'Personal Tech Stack — Airy Flowing Capsule Pills',
    `${totalItems} technologies across ${categories.length} engineering domains.`,
    clips.join('\n'),
    '',
    THEME.amber
  )}

<text x="32" y="38" font-family="${THEME.mono}" font-size="9" letter-spacing="2" fill="${THEME.amber}">05 // PERSONAL TECH ARSENAL</text>
<text x="848" y="38" text-anchor="end" font-family="${THEME.mono}" font-size="8" letter-spacing="0.8" fill="${THEME.mute}">${totalItems} TOOLS · ${categories.length} DOMAINS</text>
<line x1="32" y1="48" x2="848" y2="48" stroke="${THEME.border}"/>

${cards.join('\n')}
</svg>`;
}
