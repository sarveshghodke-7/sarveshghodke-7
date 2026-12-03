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
    slug: repo.fullName || `${CONFIG.username}/${repo.name}`,
    pushedLabel,
    isActive,
    hasLiveDemo: Boolean(repo.homepage),
    langs,
    primaryLang,
    description,
    tags: rawTags.slice(0, 4),
    sizeLabel: formatRepoSize(repo.sizeKb),
    spark: repo.weeklySpark || new Array(12).fill(0),
    recentCommits: repo.recentCommits || 0,
  };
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
    const pw = Math.round(label.length * 5.2 + 14);
    if (cursor + pw > startX + maxW) break;
    markup += `<g>
  <rect x="${cursor}" y="${y}" width="${pw}" height="16" rx="3" fill="${THEME.panelAlt}" stroke="${THEME.borderHi}" stroke-width="0.7"/>
  <text x="${cursor + pw / 2}" y="${y + 10.8}" text-anchor="middle" font-family="${THEME.mono}" font-size="6.6" letter-spacing="0.5" fill="${accent}">${esc(label)}</text>
</g>`;
    cursor += pw + 6;
  }
  return markup;
}

function renderTopTracer(width, accent, durSec) {
  return `<g clip-path="url(#topBarClip)">
  <rect x="16" y="0" width="${width - 32}" height="2" fill="${accent}" fill-opacity="0.22"/>
  <rect x="-80" y="0" width="90" height="2" fill="${accent}">
    <animate attributeName="x" from="-90" to="${width}" dur="${durSec}s" repeatCount="indefinite"/>
  </rect>
</g>`;
}

function renderSpotlightCard(repo, vm, accent) {
  const width = 880;
  const height = 170;
  const descLines = wrapLines(vm.description, 74, 2);
  const langColor = LANG_COLORS[vm.primaryLang] || accent;
  const langSummary = vm.langs.length
    ? vm.langs
        .slice(0, 3)
        .map((l) => `${l.name} ${Math.max(1, Math.round(l.share * 100))}%`)
        .join(' · ')
    : 'Polyglot';

  const extraDefs = `
  <clipPath id="topBarClip"><rect x="16" y="0" width="${width - 32}" height="2" rx="1"/></clipPath>
  <clipPath id="langBarClip0"><rect x="24" y="128" width="832" height="3.5" rx="1.75"/></clipPath>`;

  const badgeW = Math.round(vm.eventBadge.length * 5.3 + 14);

  return `${svgFrameOpen(
    width,
    height,
    `${vm.displayTitle} — Flagship Repository`,
    vm.description,
    extraDefs,
    '',
    accent
  )}

${renderTopTracer(width, accent, '4.2')}

<!-- Header Row -->
<circle cx="28" cy="26" r="3.2" fill="${accent}">
  <animate attributeName="opacity" values="1;0.3;1" dur="2s" repeatCount="indefinite"/>
</circle>
<text x="39" y="29" font-family="${THEME.mono}" font-size="8.4" font-weight="700" letter-spacing="1.5" fill="${accent}">FLAGSHIP // 01</text>
<rect x="142" y="18" width="${badgeW}" height="16" rx="3" fill="${THEME.panelAlt}" stroke="${accent}" stroke-opacity="0.4"/>
<text x="${142 + badgeW / 2}" y="28.8" text-anchor="middle" font-family="${THEME.mono}" font-size="6.8" font-weight="700" fill="${THEME.ink}">${esc(vm.eventBadge)}</text>

${
  vm.isActive
    ? `<circle cx="${160 + badgeW}" cy="26" r="2.6" fill="${THEME.emerald}">
  <animate attributeName="opacity" values="1;0.3;1" dur="1.6s" repeatCount="indefinite"/>
</circle>
<text x="${168 + badgeW}" y="28.8" font-family="${THEME.mono}" font-size="7" letter-spacing="0.8" fill="${THEME.emerald}">ACTIVE</text>`
    : ''
}
${
  vm.hasLiveDemo
    ? `<text x="720" y="28.8" text-anchor="end" font-family="${THEME.mono}" font-size="7.2" fill="${THEME.amberBright}">● LIVE DEMO</text>`
    : ''
}
<text x="854" y="28.8" text-anchor="end" font-family="${THEME.mono}" font-size="7.8" fill="${THEME.mute}">PUSHED ${vm.pushedLabel}</text>

<!-- Main Title, Slug & Description -->
<text x="24" y="57" font-family="${THEME.sans}" font-size="19" font-weight="700" fill="${THEME.ink}">${esc(truncate(vm.displayTitle, 32))}</text>
<text x="24" y="73" font-family="${THEME.mono}" font-size="7.8" fill="${THEME.mute}">${esc(truncate(vm.slug, 58))}</text>
${descLines
  .map(
    (line, li) =>
      `<text x="24" y="${91 + li * 14}" font-family="${THEME.sans}" font-size="10.5" fill="${THEME.dim}">${esc(line)}</text>`
  )
  .join('\n')}

${renderTagPills(vm.tags, 24, 106, 580, accent)}

<!-- Right Telemetry Box: 12-Week Commit Sparkline -->
<g>
  <rect x="652" y="42" width="204" height="74" rx="6" fill="${THEME.panelAlt}" stroke="${THEME.border}"/>
  <text x="664" y="57" font-family="${THEME.mono}" font-size="6.8" letter-spacing="1" fill="${THEME.mute}">RECENT CADENCE</text>
  <text x="844" y="57" text-anchor="end" font-family="${THEME.mono}" font-size="7" fill="${accent}">${vm.recentCommits || '—'} COMMITS</text>
  ${renderMiniSparkline(vm.spark, 664, 66, 180, 38, accent)}
</g>

<!-- Multi-language Composition Bar + Footer -->
${renderMultiLangBar(vm.langs, 24, 128, 832, 'langBarClip0')}
<circle cx="30" cy="150" r="3.6" fill="${langColor}"/>
<text x="41" y="153.5" font-family="${THEME.mono}" font-size="8.4" fill="${THEME.ink}">${esc(truncate(langSummary, 46))}</text>
<text x="540" y="153.5" font-family="${THEME.mono}" font-size="8" fill="${THEME.mute}">SIZE ${esc(vm.sizeLabel)}${
    repo.stars > 0 ? `  ·  ★ ${repo.stars}` : ''
  }${repo.forks > 0 ? `  ·  ⑂ ${repo.forks}` : ''}</text>
<text x="854" y="153.5" text-anchor="end" font-family="${THEME.mono}" font-size="8.2" font-weight="700" letter-spacing="1" fill="${accent}">OPEN REPOSITORY ↗</text>
</svg>`;
}

function renderSecondaryCard(repo, vm, index, accent) {
  const width = 432;
  const height = 148;
  const num = String(index + 1).padStart(2, '0');
  const descLines = wrapLines(vm.description, 58, 2);
  const langColor = LANG_COLORS[vm.primaryLang] || accent;
  const badgeW = Math.round(vm.eventBadge.length * 5.2 + 14);

  const extraDefs = `
  <clipPath id="topBarClip"><rect x="16" y="0" width="${width - 32}" height="2" rx="1"/></clipPath>
  <clipPath id="langBarClip${index}"><rect x="18" y="112" width="${width - 36}" height="3.5" rx="1.75"/></clipPath>`;

  return `${svgFrameOpen(
    width,
    height,
    `${vm.displayTitle} — featured repository`,
    vm.description,
    extraDefs,
    '',
    accent
  )}

${renderTopTracer(width, accent, (3.4 + index * 0.45).toFixed(2))}

<!-- Header Row -->
<circle cx="24" cy="23" r="2.8" fill="${accent}">
  <animate attributeName="opacity" values="1;0.3;1" dur="2.2s" begin="${(index * 0.3).toFixed(1)}s" repeatCount="indefinite"/>
</circle>
<text x="34" y="26" font-family="${THEME.mono}" font-size="7.8" letter-spacing="1.3" fill="${accent}">MODULE // ${num}</text>
<rect x="108" y="15.5" width="${badgeW}" height="15" rx="3" fill="${THEME.panelAlt}" stroke="${accent}" stroke-opacity="0.38"/>
<text x="${108 + badgeW / 2}" y="25.5" text-anchor="middle" font-family="${THEME.mono}" font-size="6.5" font-weight="700" fill="${THEME.ink}">${esc(truncate(vm.eventBadge, 18))}</text>
<text x="${width - 18}" y="25.5" text-anchor="end" font-family="${THEME.mono}" font-size="7.4" fill="${THEME.mute}">PUSHED ${vm.pushedLabel}</text>

<!-- Title + Mini Sparkline -->
<text x="18" y="51" font-family="${THEME.sans}" font-size="15.5" font-weight="700" fill="${THEME.ink}">${esc(truncate(vm.displayTitle, 26))}</text>
<text x="18" y="65" font-family="${THEME.mono}" font-size="7.2" fill="${THEME.mute}">${esc(truncate(repo.name, 38))}</text>

<g>
  <rect x="${width - 106}" y="37" width="88" height="28" rx="4" fill="${THEME.panelAlt}" stroke="${THEME.border}"/>
  ${renderMiniSparkline(vm.spark, width - 100, 41, 76, 20, accent)}
</g>

${descLines
  .map(
    (line, li) =>
      `<text x="18" y="${81 + li * 13}" font-family="${THEME.sans}" font-size="10" fill="${THEME.dim}">${esc(line)}</text>`
  )
  .join('\n')}
${descLines.length === 1 ? renderTagPills(vm.tags.slice(0, 3), 18, 91, width - 36, accent) : ''}

${renderMultiLangBar(vm.langs, 18, 112, width - 36, `langBarClip${index}`)}

<circle cx="24" cy="131" r="3.4" fill="${langColor}"/>
<text x="34" y="134.5" font-family="${THEME.mono}" font-size="8.2" fill="${THEME.ink}">${esc(vm.primaryLang)}</text>
<text x="135" y="134.5" font-family="${THEME.mono}" font-size="7.6" fill="${THEME.mute}">${esc(vm.sizeLabel)}${
    repo.stars > 0 ? ` · ★ ${repo.stars}` : ''
  }</text>
${
  vm.isActive
    ? `<circle cx="295" cy="131" r="2.2" fill="${THEME.emerald}"/>
<text x="302" y="134.5" font-family="${THEME.mono}" font-size="7" fill="${THEME.emerald}">ACTIVE</text>`
    : ''
}
<text x="${width - 18}" y="134.5" text-anchor="end" font-family="${THEME.mono}" font-size="7.8" letter-spacing="0.8" fill="${accent}">VIEW REPO ↗</text>
</svg>`;
}

function renderCompactCard(repo, vm, index, accent) {
  const width = 284;
  const height = 142;
  const num = String(index + 1).padStart(2, '0');
  const descLines = wrapLines(vm.description, 38, 2);
  const langColor = LANG_COLORS[vm.primaryLang] || accent;
  const badgeText = truncate(vm.eventBadge, 14);
  const badgeW = Math.round(badgeText.length * 4.9 + 12);

  const extraDefs = `
  <clipPath id="topBarClip"><rect x="14" y="0" width="${width - 28}" height="2" rx="1"/></clipPath>
  <clipPath id="langBarClip${index}"><rect x="16" y="106" width="${width - 32}" height="3" rx="1.5"/></clipPath>`;

  return `${svgFrameOpen(
    width,
    height,
    `${vm.displayTitle} — featured repository`,
    vm.description,
    extraDefs,
    '',
    accent
  )}

${renderTopTracer(width, accent, (3.3 + index * 0.35).toFixed(2))}

<!-- Header Row -->
<circle cx="22" cy="22" r="2.6" fill="${accent}">
  <animate attributeName="opacity" values="1;0.3;1" dur="2.2s" begin="${(index * 0.3).toFixed(1)}s" repeatCount="indefinite"/>
</circle>
<text x="31" y="24.5" font-family="${THEME.mono}" font-size="7.4" letter-spacing="1.1" fill="${accent}">${num}</text>
<rect x="49" y="14.5" width="${badgeW}" height="14.5" rx="3" fill="${THEME.panelAlt}" stroke="${accent}" stroke-opacity="0.38"/>
<text x="${49 + badgeW / 2}" y="24" text-anchor="middle" font-family="${THEME.mono}" font-size="6.2" font-weight="700" fill="${THEME.ink}">${esc(badgeText)}</text>
${
  vm.isActive
    ? `<circle cx="${width - 52}" cy="22" r="2.1" fill="${THEME.emerald}">
  <animate attributeName="opacity" values="1;0.3;1" dur="1.6s" repeatCount="indefinite"/>
</circle>`
    : ''
}
<text x="${width - 16}" y="24.5" text-anchor="end" font-family="${THEME.mono}" font-size="6.8" fill="${THEME.mute}">${vm.pushedLabel.slice(0, 6)}</text>

<!-- Title & Slug -->
<text x="16" y="48" font-family="${THEME.sans}" font-size="14" font-weight="700" fill="${THEME.ink}">${esc(truncate(vm.displayTitle, 20))}</text>
<text x="16" y="61" font-family="${THEME.mono}" font-size="6.8" fill="${THEME.mute}">${esc(truncate(repo.name, 33))}</text>

${descLines
  .map(
    (line, li) =>
      `<text x="16" y="${78 + li * 12}" font-family="${THEME.sans}" font-size="9.2" fill="${THEME.dim}">${esc(line)}</text>`
  )
  .join('\n')}

${renderMultiLangBar(vm.langs, 16, 106, width - 32, `langBarClip${index}`)}

<circle cx="21" cy="125" r="3" fill="${langColor}"/>
<text x="29" y="128" font-family="${THEME.mono}" font-size="7.6" fill="${THEME.ink}">${esc(truncate(vm.primaryLang, 12))}</text>
<text x="122" y="128" font-family="${THEME.mono}" font-size="7.2" fill="${THEME.mute}">${esc(vm.sizeLabel)}</text>
<text x="${width - 16}" y="128" text-anchor="end" font-family="${THEME.mono}" font-size="7.4" font-weight="700" fill="${accent}">OPEN ↗</text>
</svg>`;
}

export function renderRepoCard(repo, index) {
  const accent = CARD_ACCENTS[index % CARD_ACCENTS.length];
  const vm = resolveRepoViewModel(repo);
  if (index === 0) return renderSpotlightCard(repo, vm, accent);
  if (index <= 2) return renderSecondaryCard(repo, vm, index, accent);
  return renderCompactCard(repo, vm, index, accent);
}
