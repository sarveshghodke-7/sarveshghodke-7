import { CONFIG, LANG_COLORS, THEME } from './config.mjs';
import {
  daysBetween,
  esc,
  formatRepoSize,
  parseRepoIdentity,
  shortDate,
  svgFrameOpen,
  todayIso,
  truncate,
  wrapLines,
} from './svg-utils.mjs';

const CARD_ACCENTS = [THEME.cyan, THEME.amber, THEME.violet, THEME.emerald, THEME.cyan, THEME.amber];
const LANG_FALLBACK = [THEME.cyan, THEME.amber, THEME.violet, THEME.emerald, '#38bdf8'];

function r1(n) {
  return Number(n.toFixed(1));
}

function resolveRepoViewModel(repo) {
  const override = (CONFIG.repoMeta && CONFIG.repoMeta[repo.name]) || {};
  const parsed = parseRepoIdentity(repo.name);
  const displayTitle = override.title || parsed.displayTitle;
  const eventBadge = override.tag || parsed.eventBadge;
  const pushedIso = repo.pushedAt ? repo.pushedAt.slice(0, 10) : '';
  const pushedLabel = pushedIso ? shortDate(pushedIso) : 'RECENT';
  const isActive = pushedIso ? daysBetween(pushedIso, todayIso()) <= 14 : false;

  const langs =
    repo.languageBreakdown && repo.languageBreakdown.length
      ? repo.languageBreakdown
      : repo.language
      ? [{ name: repo.language, share: 1 }]
      : [];

  const primaryLang = langs[0]?.name || repo.language || 'Polyglot';
  const fallbackDesc = `${eventBadge} · ${primaryLang} codebase · pushed ${pushedLabel}`;
  const description = override.description || repo.description || fallbackDesc;

  const rawTags =
    override.topics && override.topics.length
      ? override.topics
      : repo.topics && repo.topics.length
      ? repo.topics
      : langs.map((l) => l.name);

  return {
    displayTitle,
    eventBadge,
    pushedLabel,
    isActive,
    langs,
    primaryLang,
    description,
    tags: rawTags.slice(0, 3),
    sizeLabel: formatRepoSize(repo.sizeKb),
    spark: repo.weeklySpark || new Array(12).fill(0),
  };
}

function renderTopTracer(width, accent, durSec) {
  return `<g clip-path="url(#topBarClip)">
  <rect x="16" y="0" width="${width - 32}" height="2" fill="${accent}" fill-opacity="0.22"/>
  <rect x="-80" y="0" width="90" height="2" fill="${accent}">
    <animate attributeName="x" from="-90" to="${width}" dur="${durSec}s" repeatCount="indefinite"/>
  </rect>
</g>`;
}

function renderMultiLangBar(langs, x, y, totalW, clipId) {
  if (!langs.length) {
    return `<rect x="${x}" y="${y}" width="${totalW}" height="3.5" rx="1.75" fill="${THEME.border}"/>`;
  }
  let cursor = x;
  const segs = langs
    .map((l, idx) => {
      const remaining = x + totalW - cursor;
      const w = idx === langs.length - 1 ? remaining : Math.max(4, Math.round(l.share * totalW));
      const clamped = Math.max(0, Math.min(w, remaining));
      const color = LANG_COLORS[l.name] || LANG_FALLBACK[idx % LANG_FALLBACK.length];
      const rect = clamped > 0 ? `<rect x="${cursor}" y="${y}" width="${clamped}" height="3.5" fill="${color}"/>` : '';
      cursor += clamped;
      return rect;
    })
    .join('');

  return `<rect x="${x}" y="${y}" width="${totalW}" height="3.5" rx="1.75" fill="${THEME.panelAlt}"/>
<g clip-path="url(#${clipId})">${segs}</g>`;
}

function renderMiniSparkline(values, x, y, w, h, color) {
  const max = Math.max(1, ...values);
  const pts = values.map((v, idx) => [
    r1(x + (idx / Math.max(1, values.length - 1)) * w),
    r1(y + h - (v / max) * (h - 4) - 2),
  ]);
  const line = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p[0]} ${p[1]}`).join(' ');
  const area = `${line} L${x + w} ${y + h} L${x} ${y + h} Z`;
  const last = pts[pts.length - 1];
  return `<path d="${area}" fill="${color}" fill-opacity="0.14"/>
<path d="${line}" fill="none" stroke="${color}" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>
<circle cx="${last[0]}" cy="${last[1]}" r="2.2" fill="${color}">
  <animate attributeName="opacity" values="1;0.3;1" dur="2s" repeatCount="indefinite"/>
</circle>`;
}

function renderTagPills(tags, startX, y, maxW, accent) {
  let cursor = startX;
  let markup = '';
  for (const tag of tags) {
    const label = truncate(String(tag).toUpperCase(), 14);
    const pw = Math.round(label.length * 5.1 + 14);
    if (cursor + pw > startX + maxW) break;
    markup += `<g>
  <rect x="${cursor}" y="${y}" width="${pw}" height="15" rx="3" fill="${THEME.panelAlt}" stroke="${THEME.borderHi}" stroke-width="0.7"/>
  <text x="${cursor + pw / 2}" y="${y + 10.2}" text-anchor="middle" font-family="${THEME.mono}" font-size="6.4" letter-spacing="0.5" fill="${accent}">${esc(label)}</text>
</g>`;
    cursor += pw + 6;
  }
  return markup;
}

export function renderRepoCard(repo, index) {
  const width = 406;
  const height = 152;
  const accent = CARD_ACCENTS[index % CARD_ACCENTS.length];
  const vm = resolveRepoViewModel(repo);
  const num = String(index + 1).padStart(2, '0');
  const descLines = wrapLines(vm.description, 54, 2);
  const langColor = LANG_COLORS[vm.primaryLang] || accent;
  const badgeText = truncate(vm.eventBadge, 16);
  const badgeW = Math.round(badgeText.length * 5.0 + 14);

  const extraDefs = `
  <clipPath id="topBarClip"><rect x="16" y="0" width="${width - 32}" height="2" rx="1"/></clipPath>
  <clipPath id="langBarClip${index}"><rect x="18" y="116" width="${width - 36}" height="3.5" rx="1.75"/></clipPath>`;

  return `${svgFrameOpen(
    width,
    height,
    `${vm.displayTitle} — featured repository`,
    vm.description,
    extraDefs,
    '',
    accent
  )}

${renderTopTracer(width, accent, (3.4 + index * 0.4).toFixed(2))}

<!-- Header Row -->
<circle cx="24" cy="23" r="2.8" fill="${accent}">
  <animate attributeName="opacity" values="1;0.3;1" dur="2.2s" begin="${(index * 0.25).toFixed(2)}s" repeatCount="indefinite"/>
</circle>
<text x="34" y="26" font-family="${THEME.mono}" font-size="7.6" letter-spacing="1.2" fill="${accent}">REPO // ${num}</text>
<rect x="98" y="15.5" width="${badgeW}" height="15" rx="3" fill="${THEME.panelAlt}" stroke="${accent}" stroke-opacity="0.38"/>
<text x="${98 + badgeW / 2}" y="25.5" text-anchor="middle" font-family="${THEME.mono}" font-size="6.4" font-weight="700" fill="${THEME.ink}">${esc(badgeText)}</text>
<text x="${width - 18}" y="25.5" text-anchor="end" font-family="${THEME.mono}" font-size="7.2" fill="${THEME.mute}">PUSHED ${vm.pushedLabel}</text>

<!-- Title, Slug + Mini Sparkline -->
<text x="18" y="51" font-family="${THEME.sans}" font-size="15" font-weight="700" fill="${THEME.ink}">${esc(truncate(vm.displayTitle, 24))}</text>
<text x="18" y="65" font-family="${THEME.mono}" font-size="7" fill="${THEME.mute}">${esc(truncate(repo.name, 36))}</text>

<g>
  <rect x="${width - 102}" y="37" width="84" height="28" rx="4" fill="${THEME.panelAlt}" stroke="${THEME.border}"/>
  ${renderMiniSparkline(vm.spark, width - 96, 41, 72, 20, accent)}
</g>

<!-- Description & Stack Pills -->
${descLines
  .map(
    (line, li) =>
      `<text x="18" y="${83 + li * 13}" font-family="${THEME.sans}" font-size="9.8" fill="${THEME.dim}">${esc(line)}</text>`
  )
  .join('\n')}
${descLines.length === 1 ? renderTagPills(vm.tags, 18, 93, width - 36, accent) : ''}

<!-- Multi-Language Bar + Footer -->
${renderMultiLangBar(vm.langs, 18, 116, width - 36, `langBarClip${index}`)}

<circle cx="24" cy="135" r="3.4" fill="${langColor}"/>
<text x="34" y="138.5" font-family="${THEME.mono}" font-size="8" fill="${THEME.ink}">${esc(vm.primaryLang)}</text>
<text x="128" y="138.5" font-family="${THEME.mono}" font-size="7.4" fill="${THEME.mute}">${esc(vm.sizeLabel)}${
    repo.stars > 0 ? ` · ★ ${repo.stars}` : ''
  }</text>
${
  vm.isActive
    ? `<circle cx="272" cy="135" r="2.2" fill="${THEME.emerald}">
  <animate attributeName="opacity" values="1;0.3;1" dur="1.8s" repeatCount="indefinite"/>
</circle>
<text x="279" y="138.5" font-family="${THEME.mono}" font-size="6.8" fill="${THEME.emerald}">ACTIVE</text>`
    : ''
}
<text x="${width - 18}" y="138.5" text-anchor="end" font-family="${THEME.mono}" font-size="7.6" font-weight="700" letter-spacing="0.8" fill="${accent}">VIEW REPO ↗</text>
</svg>`;
}
