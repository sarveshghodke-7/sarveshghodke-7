import { LANG_COLORS, THEME } from './config.mjs';
import { esc, shortDate, svgFrameOpen, truncate, wrapLines } from './svg-utils.mjs';

const CARD_ACCENTS = [THEME.cyan, THEME.amber, THEME.violet, THEME.emerald, THEME.cyan, THEME.amber];

export function renderRepoCard(repo, index) {
  const width = 432;
  const height = 134;
  const accent = CARD_ACCENTS[index % CARD_ACCENTS.length];
  const langColor = (repo.language && LANG_COLORS[repo.language]) || accent;
  const num = String(index + 1).padStart(2, '0');
  const pushed = repo.pushedAt ? shortDate(repo.pushedAt.slice(0, 10)) : 'RECENT';
  const fallbackDesc = repo.language
    ? `${repo.language} engineering project · updated ${pushed}`
    : `Engineering repository · updated ${pushed}`;
  const descLines = wrapLines(repo.description || fallbackDesc, 64, 2);
  const dur = (3.4 + index * 0.45).toFixed(2);

  const extraDefs = `
  <clipPath id="topBarClip">
    <rect x="16" y="0" width="${width - 32}" height="2" rx="1"/>
  </clipPath>`;

  return `${svgFrameOpen(
    width,
    height,
    `${repo.name} — featured repository`,
    repo.description || fallbackDesc,
    extraDefs,
    '',
    accent
  )}

<!-- Animated top border tracer -->
<g clip-path="url(#topBarClip)">
  <rect x="16" y="0" width="${width - 32}" height="2" fill="${accent}" fill-opacity="0.22"/>
  <rect x="-80" y="0" width="90" height="2" fill="${accent}">
    <animate attributeName="x" from="-90" to="${width}" dur="${dur}s" repeatCount="indefinite"/>
  </rect>
</g>

<!-- Header Row -->
<circle cx="24" cy="24" r="3" fill="${accent}">
  <animate attributeName="opacity" values="1;0.3;1" dur="2.2s" begin="${(index * 0.3).toFixed(1)}s" repeatCount="indefinite"/>
</circle>
<text x="34" y="27" font-family="${THEME.mono}" font-size="8" letter-spacing="1.4" fill="${accent}">MODULE // ${num}</text>
<text x="${width - 20}" y="27" text-anchor="end" font-family="${THEME.mono}" font-size="7.8" fill="${THEME.mute}">PUSHED ${pushed}</text>

<!-- Title & Description -->
<text x="20" y="52" font-family="${THEME.sans}" font-size="14.5" font-weight="700" fill="${THEME.ink}">${esc(truncate(repo.name, 40))}</text>
${descLines
  .map(
    (line, li) =>
      `<text x="20" y="${72 + li * 16}" font-family="${THEME.sans}" font-size="10.5" fill="${THEME.dim}">${esc(line)}</text>`
  )
  .join('\n')}

<!-- Bottom Metadata Bar -->
<line x1="20" y1="102" x2="${width - 20}" y2="102" stroke="${THEME.border}"/>
<circle cx="26" cy="117" r="3.6" fill="${langColor}"/>
<text x="36" y="120.5" font-family="${THEME.mono}" font-size="8.6" fill="${THEME.ink}">${esc(repo.language || 'Polyglot')}</text>
${
  repo.stars > 0
    ? `<text x="160" y="120.5" font-family="${THEME.mono}" font-size="8.4" fill="${THEME.amber}">★ ${repo.stars}</text>`
    : ''
}
<text x="${width - 20}" y="120.5" text-anchor="end" font-family="${THEME.mono}" font-size="8" letter-spacing="0.9" fill="${accent}">VIEW REPO ↗</text>
</svg>`;
}
