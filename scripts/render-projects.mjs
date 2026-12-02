import { LANG_COLORS, THEME } from './config.mjs';
import { esc, shortDate, svgFrameOpen, truncate, wrapLines } from './svg-utils.mjs';

const CARD_ACCENTS = [THEME.cyan, THEME.amber, THEME.violet, THEME.emerald, THEME.cyan, THEME.amber];

export function renderRepoCard(repo, index) {
  const width = 412;
  const height = 114;
  const accent = CARD_ACCENTS[index % CARD_ACCENTS.length];
  const langColor = (repo.language && LANG_COLORS[repo.language]) || accent;
  const num = String(index + 1).padStart(2, '0');
  const pushed = repo.pushedAt ? shortDate(repo.pushedAt.slice(0, 10)) : 'RECENT';
  const fallbackDesc = repo.language
    ? `${repo.language} engineering project · updated ${pushed}`
    : `Engineering repository · updated ${pushed}`;
  const descLines = wrapLines(repo.description || fallbackDesc, 60, 2);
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
<circle cx="22" cy="21" r="2.8" fill="${accent}">
  <animate attributeName="opacity" values="1;0.3;1" dur="2.2s" begin="${(index * 0.3).toFixed(1)}s" repeatCount="indefinite"/>
</circle>
<text x="32" y="24" font-family="${THEME.mono}" font-size="7.8" letter-spacing="1.3" fill="${accent}">MODULE // ${num}</text>
<text x="${width - 18}" y="24" text-anchor="end" font-family="${THEME.mono}" font-size="7.5" fill="${THEME.mute}">PUSHED ${pushed}</text>

<!-- Title & Description -->
<text x="18" y="45" font-family="${THEME.sans}" font-size="13.5" font-weight="700" fill="${THEME.ink}">${esc(truncate(repo.name, 40))}</text>
${descLines
  .map(
    (line, li) =>
      `<text x="18" y="${62 + li * 13}" font-family="${THEME.sans}" font-size="10" fill="${THEME.dim}">${esc(line)}</text>`
  )
  .join('\n')}

<!-- Bottom Metadata Bar -->
<line x1="18" y1="86" x2="${width - 18}" y2="86" stroke="${THEME.border}"/>
<circle cx="24" cy="100" r="3.3" fill="${langColor}"/>
<text x="34" y="103" font-family="${THEME.mono}" font-size="8.2" fill="${THEME.ink}">${esc(repo.language || 'Polyglot')}</text>
${
  repo.stars > 0
    ? `<text x="150" y="103" font-family="${THEME.mono}" font-size="8" fill="${THEME.amber}">★ ${repo.stars}</text>`
    : ''
}
<text x="${width - 18}" y="103" text-anchor="end" font-family="${THEME.mono}" font-size="7.8" letter-spacing="0.9" fill="${accent}">VIEW REPO ↗</text>
</svg>`;
}
