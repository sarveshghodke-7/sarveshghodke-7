import { CONFIG, THEME } from './config.mjs';
import { PORTRAIT_ASCII, PORTRAIT_AVATAR_DATA_URI } from './neofetch-portrait.mjs';
import { esc, formatCompactCount, formatUptime, truncate, wrapLines } from './svg-utils.mjs';

const CHAR_WIDTH = 6.7;

/**
 * Renders a single key .......... value row with dynamic dotted leader line.
 */
function renderDotRow({ x, rightX, y, label, value, labelColor = '#38bdf8', valueColor = '#e2e8f0' }) {
  const safeLabel = String(label);
  const safeValue = String(value);
  const dotStart = x + (safeLabel.length + 3) * CHAR_WIDTH + 6;
  const dotEnd = rightX - safeValue.length * CHAR_WIDTH - 8;
  const leader =
    dotEnd > dotStart + 8
      ? `<line x1="${dotStart.toFixed(1)}" y1="${y - 3}" x2="${dotEnd.toFixed(1)}" y2="${y - 3}" stroke="#475569" stroke-width="1.35" stroke-dasharray="1.3 5.2" stroke-linecap="round"/>`
      : '';

  return `<g font-family="${THEME.mono}" font-size="11.2">
  <circle cx="${x + 3}" cy="${y - 3.5}" r="1.4" fill="#64748b"/>
  <text x="${x + 11}" y="${y}" font-weight="600" fill="${labelColor}">${esc(safeLabel)}:</text>
  ${leader}
  <text x="${rightX}" y="${y}" text-anchor="end" fill="${valueColor}">${esc(safeValue)}</text>
</g>`;
}

/**
 * Renders a section title (- Title ───────) inside the right Neofetch readout.
 */
function renderSectionHeader(x, rightX, y, title) {
  const lineStart = x + (title.length + 2) * CHAR_WIDTH + 10;
  return `<g>
  <text x="${x}" y="${y}" font-family="${THEME.mono}" font-size="11.4" font-weight="700" fill="#cbd5e1">- ${esc(title)}</text>
  <line x1="${lineStart.toFixed(1)}" y1="${y - 3.5}" x2="${rightX}" y2="${y - 3.5}" stroke="#334155" stroke-width="1"/>
</g>`;
}

export function renderHero({ today, profile, stats, streaks, languages }) {
  const width = 880;
  const height = 558;
  const username = profile.login || CONFIG.username;
  const name = profile.name || CONFIG.headline;
  const meta = CONFIG.neofetch || {};

  const liveTopLangs =
    languages && languages.length
      ? languages
          .slice(0, 4)
          .map((l) => l.name)
          .join(', ')
      : 'Python, Java, JavaScript, C++';
  const topLangs = meta.languages || liveTopLangs;

  const identityRows = [
    { label: 'Name', value: truncate(name, 34) },
    { label: 'Role', value: truncate(meta.role || CONFIG.roleLine, 34) },
    { label: 'Host', value: truncate(profile.company || meta.host || CONFIG.terminalHost, 34) },
    { label: 'Location', value: truncate(profile.location || meta.location || CONFIG.locationFallback, 34) },
    { label: 'Uptime', value: formatUptime(profile.created_at, today) },
    { label: 'Languages', value: truncate(topLangs, 36) },
  ];

  const aboutLines = Array.isArray(meta.about)
    ? meta.about.slice(0, 5)
    : wrapLines(meta.about || profile.bio || CONFIG.focusLine, 68, 5);

  const contactHeaderY = 248 + Math.max(2, aboutLines.length) * 16.5 + 14;
  const statsHeaderY = contactHeaderY + 100;

  const contactItems =
    Array.isArray(meta.contact) && meta.contact.length
      ? meta.contact.slice(0, 4)
      : [
          { label: 'GitHub', value: `github.com/${username}` },
          { label: 'Website', value: 'sarveshghodke.vercel.app' },
        ];

  const leftStats = [
    { label: 'Repos', value: formatCompactCount(stats.publicRepos) },
    { label: 'Followers', value: formatCompactCount(profile.followers ?? 0) },
    { label: 'Contributions', value: formatCompactCount(stats.lifetimeTotal ?? stats.total) },
    { label: 'Streak', value: `${streaks.current ?? 0}d` },
  ];

  const rightStats = [
    { label: 'Stars', value: formatCompactCount(stats.totalStars ?? 0) },
    { label: 'Following', value: formatCompactCount(profile.following ?? 0) },
    { label: 'Active days', value: formatCompactCount(stats.activeDays ?? 0) },
    { label: 'Best streak', value: `${streaks.longest ?? 0}d` },
  ];

  const asciiMarkup = PORTRAIT_ASCII.map((line, idx) => {
    const y = 85 + idx * 13.6;
    const delay = (idx * 0.03).toFixed(2);
    return `<text x="39" y="${y.toFixed(1)}" class="ln" style="animation-delay:${delay}s">${esc(line)}</text>`;
  }).join('\n  ');

  const identityMarkup = identityRows
    .map((row, idx) =>
      renderDotRow({
        x: 384,
        rightX: 846,
        y: 110 + idx * 18.5,
        label: row.label,
        value: row.value,
      })
    )
    .join('\n');

  const aboutMarkup = aboutLines
    .map(
      (line, idx) =>
        `<text x="384" y="${248 + idx * 16.5}" font-family="${THEME.mono}" font-size="10.7" fill="#e2e8f0">${esc(line)}</text>`
    )
    .join('\n');

  const contactMarkup = contactItems
    .map((item, idx) =>
      renderDotRow({
        x: 384,
        rightX: 846,
        y: contactHeaderY + 20 + idx * 18,
        label: item.label,
        value: item.value,
        labelColor: '#22d3ee',
      })
    )
    .join('\n');

  const leftStatsMarkup = leftStats
    .map((item, idx) =>
      renderDotRow({
        x: 384,
        rightX: 602,
        y: statsHeaderY + 24 + idx * 18.5,
        label: item.label,
        value: item.value,
        labelColor: '#38bdf8',
      })
    )
    .join('\n');

  const rightStatsMarkup = rightStats
    .map((item, idx) =>
      renderDotRow({
        x: 628,
        rightX: 846,
        y: statsHeaderY + 24 + idx * 18.5,
        label: item.label,
        value: item.value,
        labelColor: '#38bdf8',
      })
    )
    .join('\n');

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-labelledby="t d">
<title id="t">${esc(name)} — Glass Neofetch Profile</title>
<desc id="d">${esc(meta.role || CONFIG.roleLine)}. ${stats.publicRepos} repositories, ${stats.lifetimeTotal} lifetime contributions.</desc>
<defs>
  <linearGradient id="auroraBg" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0%" stop-color="#0d1326"/>
    <stop offset="50%" stop-color="#0b101d"/>
    <stop offset="100%" stop-color="#071a20"/>
  </linearGradient>
  <radialGradient id="glowMagenta" cx="0.48" cy="0.16" r="0.52">
    <stop offset="0%" stop-color="#be185d" stop-opacity="0.34"/>
    <stop offset="55%" stop-color="#6b21a8" stop-opacity="0.16"/>
    <stop offset="100%" stop-color="#0b101d" stop-opacity="0"/>
  </radialGradient>
  <radialGradient id="glowTeal" cx="0.88" cy="0.84" r="0.56">
    <stop offset="0%" stop-color="#0d9488" stop-opacity="0.34"/>
    <stop offset="55%" stop-color="#0369a1" stop-opacity="0.14"/>
    <stop offset="100%" stop-color="#0b101d" stop-opacity="0"/>
  </radialGradient>
  <radialGradient id="glowIndigo" cx="0.14" cy="0.22" r="0.45">
    <stop offset="0%" stop-color="#4338ca" stop-opacity="0.26"/>
    <stop offset="100%" stop-color="#0b101d" stop-opacity="0"/>
  </radialGradient>
  <linearGradient id="glassBorder" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0%" stop-color="#94a3b8" stop-opacity="0.42"/>
    <stop offset="50%" stop-color="#2dd4bf" stop-opacity="0.24"/>
    <stop offset="100%" stop-color="#38bdf8" stop-opacity="0.35"/>
  </linearGradient>
  <linearGradient id="asciiInk" x1="0" y1="0" x2="0.4" y2="1">
    <stop offset="0%" stop-color="#c4b5fd"/>
    <stop offset="48%" stop-color="#93c5fd"/>
    <stop offset="100%" stop-color="#67e8f9"/>
  </linearGradient>
  <linearGradient id="scanLine" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0%" stop-color="#22d3ee" stop-opacity="0"/>
    <stop offset="15%" stop-color="#22d3ee" stop-opacity="0.95"/>
    <stop offset="85%" stop-color="#22d3ee" stop-opacity="0.95"/>
    <stop offset="100%" stop-color="#22d3ee" stop-opacity="0"/>
  </linearGradient>
  <linearGradient id="scanGlow" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0%" stop-color="#22d3ee" stop-opacity="0"/>
    <stop offset="50%" stop-color="#22d3ee" stop-opacity="0.16"/>
    <stop offset="100%" stop-color="#22d3ee" stop-opacity="0"/>
  </linearGradient>
  <clipPath id="asciiPanelClip">
    <rect x="22" y="64" width="338" height="470" rx="10"/>
  </clipPath>
  <clipPath id="avatarClip">
    <circle cx="316" cy="490" r="31"/>
  </clipPath>
</defs>
<style>
  @keyframes fadeInRow { from { opacity: 0; } to { opacity: 0.92; } }
  @keyframes scanSweep { 0% { transform: translateY(68px); } 100% { transform: translateY(522px); } }
  .ln { opacity: 0; animation: fadeInRow 0.45s ease-out forwards; }
  .scan { animation: scanSweep 5.5s linear infinite; }
  @media (prefers-reduced-motion: reduce) {
    .ln { animation: none; opacity: 0.92; }
    .scan { display: none; }
  }
</style>

<!-- Aurora Glass Outer Frame -->
<rect width="${width}" height="${height}" rx="12" fill="url(#auroraBg)"/>
<rect width="${width}" height="${height}" rx="12" fill="url(#glowIndigo)"/>
<rect width="${width}" height="${height}" rx="12" fill="url(#glowMagenta)"/>
<rect width="${width}" height="${height}" rx="12" fill="url(#glowTeal)"/>
<rect x="0.75" y="0.75" width="${width - 1.5}" height="${height - 1.5}" rx="11.25" fill="none" stroke="url(#glassBorder)" stroke-width="1.2"/>

<!-- macOS Title Bar -->
<g>
  <circle cx="28" cy="24" r="5.5" fill="#ff5f57"/>
  <circle cx="46" cy="24" r="5.5" fill="#febc2e"/>
  <circle cx="64" cy="24" r="5.5" fill="#28c840"/>
  <rect x="88" y="12" width="112" height="24" rx="6" fill="#ffffff" fill-opacity="0.08" stroke="#ffffff" stroke-opacity="0.14"/>
  <rect x="97" y="17.5" width="15" height="13" rx="2.5" fill="none" stroke="#94a3b8" stroke-width="1.2"/>
  <text x="104.5" y="27" text-anchor="middle" font-family="${THEME.mono}" font-size="8.2" font-weight="700" fill="#cbd5e1">M</text>
  <text x="120" y="27.5" font-family="${THEME.mono}" font-size="11" fill="#e2e8f0">README.md</text>
  <text x="854" y="27.5" text-anchor="end" font-family="${THEME.mono}" font-size="11" fill="#94a3b8">~/${esc(username)}</text>
  <line x1="1" y1="47" x2="${width - 1}" y2="47" stroke="#ffffff" stroke-opacity="0.09"/>
</g>

<!-- Left Frosted ASCII Portrait Panel -->
<g>
  <rect x="22" y="64" width="338" height="470" rx="10" fill="#060913" fill-opacity="0.62" stroke="#ffffff" stroke-opacity="0.12"/>
  <g font-family="${THEME.mono}" font-size="10.8" fill="url(#asciiInk)" xml:space="preserve" clip-path="url(#asciiPanelClip)">
  ${asciiMarkup}
  </g>
  <g clip-path="url(#asciiPanelClip)">
    <g class="scan">
      <rect x="22" y="-10" width="338" height="20" fill="url(#scanGlow)"/>
      <rect x="22" y="0" width="338" height="1.8" fill="url(#scanLine)"/>
    </g>
  </g>
  <!-- Bottom-Right Circular Avatar Badge -->
  <circle cx="316" cy="490" r="33" fill="#0b101d" stroke="#f8fafc" stroke-opacity="0.9" stroke-width="2"/>
  <image href="${PORTRAIT_AVATAR_DATA_URI}" x="285" y="459" width="62" height="62" preserveAspectRatio="xMidYMid slice" clip-path="url(#avatarClip)"/>
</g>

<!-- Right Telemetry Readout Panel -->
<g>
  <text x="384" y="84" font-family="${THEME.mono}" font-size="12.5" font-weight="700" fill="#c084fc">${esc(username)}@github</text>
  <line x1="${384 + (`${username}@github`.length * 7.5 + 14).toFixed(1)}" y1="80" x2="846" y2="80" stroke="#334155" stroke-width="1"/>

${identityMarkup}

${renderSectionHeader(384, 846, 228, 'About')}
${aboutMarkup}

${renderSectionHeader(384, 846, contactHeaderY, 'Contact')}
${contactMarkup}

${renderSectionHeader(384, 846, statsHeaderY, 'GitHub Stats')}
  <line x1="615" y1="${statsHeaderY + 12}" x2="615" y2="${statsHeaderY + 90}" stroke="#334155" stroke-width="1"/>
${leftStatsMarkup}
${rightStatsMarkup}
</g>

</svg>`;
}
