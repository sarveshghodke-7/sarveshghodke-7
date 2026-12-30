import { THEME } from './config.mjs';

export function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

export function esc(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function addDays(iso, delta) {
  const date = new Date(`${iso}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + delta);
  return date.toISOString().slice(0, 10);
}

export function daysBetween(a, b) {
  return Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86400000);
}

export function weekdayOf(iso) {
  return new Date(`${iso}T00:00:00Z`).getUTCDay();
}

export function shortDate(iso) {
  return new Date(`${iso}T00:00:00Z`)
    .toLocaleDateString('en-US', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' })
    .toUpperCase();
}

export function monthShort(iso) {
  return new Date(`${iso}T00:00:00Z`)
    .toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' })
    .toUpperCase();
}

export function truncate(text, max) {
  const clean = String(text).replace(/\s+/g, ' ').trim();
  return clean.length > max ? `${clean.slice(0, max - 1).trimEnd()}…` : clean;
}

export function wrapLines(text, max, maxLines = 2) {
  const words = String(text).replace(/\s+/g, ' ').trim().split(' ').filter(Boolean);
  if (!words.length) return [];
  const lines = [];
  let current = '';
  for (const word of words) {
    if (!current) current = word;
    else if (`${current} ${word}`.length <= max) current += ` ${word}`;
    else {
      lines.push(current);
      current = word;
    }
    if (lines.length === maxLines) break;
  }
  if (lines.length < maxLines && current) lines.push(current);
  if (lines.length === maxLines) {
    const used = lines.join(' ').split(' ').length;
    if (used < words.length) {
      lines[maxLines - 1] = `${lines[maxLines - 1].slice(0, Math.max(1, max - 1)).trimEnd()}…`;
    }
  }
  return lines;
}

export function accentHex(name) {
  if (name === 'amber') return THEME.amber;
  if (name === 'violet') return THEME.violet;
  if (name === 'emerald') return THEME.emerald;
  return THEME.cyan;
}

export function formatRepoSize(kb) {
  if (!kb || kb <= 0) return '—';
  if (kb >= 1024) return `${(kb / 1024).toFixed(1)} MB`;
  return `${kb} KB`;
}

/**
 * Formats integer counts concisely for metric tables (e.g. 4129 -> "4,129", 64200 -> "64.2K").
 */
export function formatCompactCount(value) {
  const num = Number(value) || 0;
  if (num >= 10000) {
    return `${(num / 1000).toFixed(num >= 100000 ? 0 : 1)}K`;
  }
  return num.toLocaleString('en-US');
}

/**
 * Formats account tenure between an ISO creation timestamp and todayIso (e.g. "2 years, 3 months on GitHub").
 */
export function formatUptime(createdAt, today) {
  if (!createdAt || !today) return 'Active on GitHub';
  const start = new Date(createdAt);
  const end = new Date(`${today}T23:59:59Z`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return 'Active on GitHub';

  let months = (end.getUTCFullYear() - start.getUTCFullYear()) * 12 + (end.getUTCMonth() - start.getUTCMonth());
  if (end.getUTCDate() < start.getUTCDate()) months -= 1;
  months = Math.max(0, months);

  const years = Math.floor(months / 12);
  const remMonths = months % 12;
  const parts = [];
  if (years > 0) parts.push(`${years} ${years === 1 ? 'year' : 'years'}`);
  if (remMonths > 0 || parts.length === 0) parts.push(`${remMonths} ${remMonths === 1 ? 'month' : 'months'}`);
  return `${parts.join(', ')} on GitHub`;
}

/**
 * Computes dot-leader padding string between a Neofetch key and right-aligned value.
 */
export function buildDotLeader(labelLength, valueLength, totalCols = 52) {
  const dots = Math.max(2, totalCols - labelLength - valueLength - 4);
  return '.'.repeat(dots);
}

/**
 * Splits hackathon/event suffixes from repository slugs into crisp display titles & badges.
 */
export function parseRepoIdentity(name) {
  const parts = String(name).split('_').filter(Boolean);
  if (parts.length <= 1) {
    return { displayTitle: name, eventBadge: 'PROJECT' };
  }
  const eventPatterns = /^(SIH\d*|MIT|CSN|GECA|MST|HackTheGap.*|CodeWings|Hackathon|Buildathon)$/i;
  const splitIdx = parts.findIndex((p, idx) => idx > 0 && eventPatterns.test(p));
  if (splitIdx > 0) {
    const title = parts.slice(0, splitIdx).join(' ');
    const eventParts = parts.slice(splitIdx);
    const cleaned =
      eventParts.length > 1 && /^hackathon$/i.test(eventParts[eventParts.length - 1])
        ? eventParts.slice(0, -1)
        : eventParts;
    const badge = cleaned
      .join(' ')
      .replace(/^SIH(\d{4})$/i, 'SIH $1')
      .replace(/HackTheGap(\d)/i, 'HACKTHEGAP $1')
      .toUpperCase();
    return { displayTitle: title, eventBadge: badge };
  }
  return {
    displayTitle: parts.slice(0, -1).join(' '),
    eventBadge: parts[parts.length - 1].toUpperCase(),
  };
}

/**
 * Opens an SVG document with dark obsidian backdrop, subtle blueprint grid,
 * corner telemetry brackets, and shared defs.
 */
export function svgFrameOpen(width, height, title, desc, extraDefs = '', extraCss = '', bracketColor = THEME.cyan) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-labelledby="t d">
<title id="t">${esc(title)}</title>
<desc id="d">${esc(desc)}</desc>
<defs>
  <linearGradient id="bgGrad" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0%" stop-color="#080c12"/>
    <stop offset="55%" stop-color="#070a0f"/>
    <stop offset="100%" stop-color="#0a0e17"/>
  </linearGradient>
  <linearGradient id="topAccent" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0%" stop-color="${THEME.cyan}" stop-opacity="0"/>
    <stop offset="25%" stop-color="${THEME.cyan}" stop-opacity="0.75"/>
    <stop offset="65%" stop-color="${THEME.violet}" stop-opacity="0.65"/>
    <stop offset="100%" stop-color="${THEME.amber}" stop-opacity="0"/>
  </linearGradient>
  <pattern id="microGrid" width="28" height="28" patternUnits="userSpaceOnUse">
    <path d="M 28 0 L 0 0 0 28" fill="none" stroke="${THEME.border}" stroke-width="0.6" stroke-opacity="0.32"/>
  </pattern>
  <filter id="softGlow" x="-30%" y="-30%" width="160%" height="160%">
    <feGaussianBlur stdDeviation="2.4" result="blur"/>
    <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>
  </filter>
  ${extraDefs}
</defs>
<style>
  @keyframes pulseDot { 0%, 100% { opacity: 1; } 50% { opacity: 0.25; } }
  @keyframes pingRing { 0% { r: 3; opacity: 0.85; } 100% { r: 10; opacity: 0; } }
  @keyframes sheenSlide { 0% { transform: translateX(-220px); } 100% { transform: translateX(960px); } }
  ${extraCss}
</style>
<rect width="${width}" height="${height}" rx="10" fill="url(#bgGrad)"/>
<rect width="${width}" height="${height}" rx="10" fill="url(#microGrid)"/>
<rect x="0.5" y="0.5" width="${width - 1}" height="${height - 1}" rx="9.5" fill="none" stroke="${THEME.border}"/>
<rect x="24" y="0" width="${width - 48}" height="1.5" fill="url(#topAccent)"/>
${cornerBrackets(width, height, 10, 10, bracketColor)}
`;
}

export function cornerBrackets(width, height, inset = 10, len = 10, color = THEME.cyan) {
  return `<g fill="none" stroke="${color}" stroke-width="1.2" stroke-opacity="0.55">
  <path d="M${inset} ${inset + len} V${inset} H${inset + len}"/>
  <path d="M${width - inset - len} ${inset} H${width - inset} V${inset + len}"/>
  <path d="M${inset} ${height - inset - len} V${height - inset} H${inset + len}"/>
  <path d="M${width - inset - len} ${height - inset} H${width - inset} V${height - inset - len}"/>
</g>`;
}
