#!/usr/bin/env node
/**
 * SG-07 profile card generator.
 *
 * Reads public GitHub data and renders the dashboard as SVG cards plus a
 * Markdown repository table, so the same design can live inside a GitHub
 * profile README (GitHub strips JavaScript and iframes, so a README cannot
 * host the interactive app).
 *
 * No dependencies. Node 18+ (global fetch).
 *
 *   node scripts/generate.mjs
 *
 * Optional env:
 *   GITHUB_TOKEN      raises the REST quota (Actions provides one)
 *   GITHUB_USERNAME   defaults to sarveshghodke-7
 */

import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const USERNAME = (process.env.GITHUB_USERNAME || 'sarveshghodke-7').replace(/[^a-zA-Z0-9-]/g, '');
const TOKEN = process.env.GITHUB_TOKEN || '';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ASSETS = path.join(ROOT, 'assets');
const UA = 'SG-07-Profile-Cards/1.0';

const INK = '#e8ecf1';
const DIM = '#a4adb9';
const MUTE = '#6e7885';
const FAINT = '#4b555f';
const AMBER = '#f5a524';
const AMBER_BRIGHT = '#ffc164';
const CYAN = '#4dd8e8';
const PANEL = '#0b0d10';
const PANEL_RAISED = '#0e1116';
const LINE = '#1b212a';
const GRID_EMPTY = '#171c23';
const LEVELS = [GRID_EMPTY, '#3e2e14', '#6d4c18', '#aa761e', AMBER];

const MONO = "'SFMono-Regular', ui-monospace, 'JetBrains Mono', Menlo, 'DejaVu Sans Mono', monospace";
const SANS = "-apple-system, BlinkMacSystemFont, 'Segoe UI', 'Helvetica Neue', Arial, sans-serif";

const today = new Date().toISOString().slice(0, 10);

/* ---------------------------------------------------------------- helpers */

function esc(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function addDays(iso, delta) {
  const date = new Date(`${iso}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + delta);
  return date.toISOString().slice(0, 10);
}

function daysBetween(a, b) {
  return Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86400000);
}

function weekdayOf(iso) {
  return new Date(`${iso}T00:00:00Z`).getUTCDay();
}

function shortDate(iso) {
  return new Date(`${iso}T00:00:00Z`)
    .toLocaleDateString('en-US', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' })
    .toUpperCase();
}

function monthShort(iso) {
  return new Date(`${iso}T00:00:00Z`)
    .toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' })
    .toUpperCase();
}

function truncate(text, max) {
  const clean = String(text).replace(/\s+/g, ' ').trim();
  return clean.length > max ? `${clean.slice(0, max - 1).trimEnd()}…` : clean;
}

/** Greedy word wrap, capped at maxLines so card text can never collide. */
function wrapLines(text, max, maxLines = 2) {
  const words = String(text).replace(/\s+/g, ' ').trim().split(' ');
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
    if (used < words.length) lines[maxLines - 1] = `${lines[maxLines - 1].slice(0, max - 1).trimEnd()}…`;
  }
  return lines;
}

function mdCell(text) {
  return String(text).replace(/\|/g, '\\|').replace(/\n/g, ' ');
}

/* -------------------------------------------------------------- data read */

async function ghJson(pathname) {
  const res = await fetch(`https://api.github.com${pathname}`, {
    headers: {
      Accept: 'application/vnd.github+json',
      'User-Agent': UA,
      ...(TOKEN ? { Authorization: `Bearer ${TOKEN}` } : {}),
    },
    signal: AbortSignal.timeout(20000),
  });
  if (!res.ok) {
    const err = new Error(`GitHub REST ${pathname} -> ${res.status}`);
    err.status = res.status;
    throw err;
  }
  return res.json();
}

function parseContributionHtml(html) {
  const countsById = new Map();
  const tooltipRe = /<tool-tip\b[^>]*\bfor="([^"]+)"[^>]*>([\s\S]*?)<\/tool-tip>/g;
  let tip;
  while ((tip = tooltipRe.exec(html))) {
    const text = tip[2].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    const match = text.match(/([\d,]+)\s+contributions?/i);
    countsById.set(tip[1], match ? Number(match[1].replace(/,/g, '')) : 0);
  }

  const cellRe = /<td\b[^>]*class="[^"]*\bContributionCalendar-day\b[^"]*"[^>]*>/g;
  const days = [];
  let cell;
  while ((cell = cellRe.exec(html))) {
    const tag = cell[0];
    const date = (tag.match(/data-date="(\d{4}-\d{2}-\d{2})"/) || [])[1];
    if (!date) continue;
    const id = (tag.match(/\bid="([^"]+)"/) || [])[1];
    const count = id && countsById.has(id) ? countsById.get(id) : 0;
    days.push({ date, count });
  }
  days.sort((a, b) => a.date.localeCompare(b.date));
  return days;
}

async function fetchYear(year) {
  const url =
    `https://github.com/users/${encodeURIComponent(USERNAME)}/contributions` +
    `?from=${year}-01-01&to=${year}-12-31`;
  const delays = [1200, 3000, 6000];
  let lastError = null;
  for (let attempt = 0; attempt <= delays.length; attempt += 1) {
    try {
      const res = await fetch(url, {
        headers: { 'User-Agent': UA, Accept: 'text/html' },
        signal: AbortSignal.timeout(20000),
      });
      if (!res.ok) {
        const err = new Error(`contribution calendar ${year} -> ${res.status}`);
        err.status = res.status;
        throw err;
      }
      return parseContributionHtml(await res.text());
    } catch (error) {
      lastError = error;
      if (attempt < delays.length) {
        console.warn(`  ${year} failed (${error.status || error.message}); retrying in ${delays[attempt]}ms`);
        await new Promise((resolve) => setTimeout(resolve, delays[attempt]));
      }
    }
  }
  throw lastError;
}

async function loadData() {
  console.log(`Reading public GitHub data for @${USERNAME}`);
  const profile = await ghJson(`/users/${encodeURIComponent(USERNAME)}`);

  const repos = [];
  for (let page = 1; page <= 3; page += 1) {
    const batch = await ghJson(
      `/users/${encodeURIComponent(USERNAME)}/repos?per_page=100&page=${page}&sort=pushed&type=owner`
    );
    repos.push(
      ...batch.map((repo) => ({
        name: repo.name,
        fullName: repo.full_name,
        description: repo.description || '',
        language: repo.language || null,
        stars: repo.stargazers_count || 0,
        forks: repo.forks_count || 0,
        sizeKb: repo.size || 0,
        isFork: Boolean(repo.fork),
        archived: Boolean(repo.archived),
        htmlUrl: repo.html_url,
        createdAt: repo.created_at,
        pushedAt: repo.pushed_at || repo.updated_at,
      }))
    );
    if (batch.length < 100) break;
  }

  const from = addDays(today, -364);
  const accountStart = (profile.created_at || '').slice(0, 10) || from;
  const years = [];
  for (let year = Number(accountStart.slice(0, 4)); year <= Number(today.slice(0, 4)); year += 1) years.push(year);

  const byDate = new Map();
  for (const year of years) {
    const days = await fetchYear(year);
    for (const day of days) byDate.set(day.date, day.count);
  }
  const allSinceStart = [...byDate.entries()]
    .map(([date, count]) => ({ date, count }))
    .filter((day) => day.date >= accountStart && day.date <= today)
    .sort((a, b) => a.date.localeCompare(b.date));
  const windowDays = allSinceStart.filter((day) => day.date >= from);

  if (allSinceStart.length < daysBetween(accountStart, today) + 1 || windowDays.length < daysBetween(from, today) + 1) {
    throw new Error('Contribution calendar came back incomplete; keeping the previous cards.');
  }

  return { profile, repos, from, windowDays, allSinceStart };
}

/* ------------------------------------------------------------- analytics */

function aggregate(days) {
  let total = 0;
  let activeDays = 0;
  let max = 0;
  let maxDate = null;
  for (const day of days) {
    total += day.count;
    if (day.count > 0) activeDays += 1;
    if (day.count > max) {
      max = day.count;
      maxDate = day.date;
    }
  }
  return { total, activeDays, max, maxDate };
}

function thresholdsFor(days) {
  const positive = days.map((day) => day.count).filter((count) => count > 0).sort((a, b) => a - b);
  if (!positive.length) return [1, 2, 3, 4];
  const q = (p) => positive[Math.min(positive.length - 1, Math.floor(positive.length * p))];
  const max = positive[positive.length - 1];
  if (max <= 4) return [1, 2, 3, 4];
  const thresholds = [q(0.25), q(0.55), q(0.8), max];
  for (let i = 1; i < thresholds.length; i += 1) {
    if (thresholds[i] <= thresholds[i - 1]) thresholds[i] = thresholds[i - 1] + 1;
  }
  return thresholds;
}

function levelFor(count, thresholds) {
  if (count <= 0) return 0;
  for (let i = 0; i < thresholds.length; i += 1) if (count <= thresholds[i]) return i + 1;
  return 4;
}

function streaksFor(days) {
  const byDate = new Map(days.map((day) => [day.date, day.count]));
  let longest = 0;
  let longestEnd = null;
  let run = 0;
  let previous = null;
  for (const day of days) {
    if (day.count > 0) {
      run = previous && daysBetween(previous, day.date) === 1 ? run + 1 : 1;
      if (run > longest) {
        longest = run;
        longestEnd = day.date;
      }
    } else {
      run = 0;
    }
    previous = day.date;
  }

  let cursor = today;
  if ((byDate.get(cursor) || 0) === 0) cursor = addDays(cursor, -1);
  let current = 0;
  while ((byDate.get(cursor) || 0) > 0) {
    current += 1;
    cursor = addDays(cursor, -1);
  }
  return { current, longest, longestEnd };
}

function buildLanguages(repos) {
  const map = new Map();
  for (const repo of repos) {
    if (!repo.language) continue;
    const entry = map.get(repo.language) || { name: repo.language, repos: 0, sizeKb: 0 };
    entry.repos += 1;
    entry.sizeKb += repo.sizeKb;
    map.set(repo.language, entry);
  }
  const list = [...map.values()].sort((a, b) => b.sizeKb - a.sizeKb || b.repos - a.repos);
  const total = list.reduce((sum, item) => sum + item.sizeKb, 0) || 1;
  return list.map((item) => ({ ...item, share: item.sizeKb / total }));
}

/* ------------------------------------------------------------------- SVG */

function svgOpen(width, height, title, desc) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-labelledby="t d">
<title id="t">${esc(title)}</title>
<desc id="d">${esc(desc)}</desc>
<rect width="${width}" height="${height}" rx="3" fill="${PANEL}"/>
<rect x="0.5" y="0.5" width="${width - 1}" height="${height - 1}" rx="2.5" fill="none" stroke="${LINE}"/>
`;
}

function chip(x, y, label, accent = false) {
  const width = Math.round(label.length * 5.4 + 16);
  return {
    width,
    markup: `<g>
<rect x="${x}" y="${y}" width="${width}" height="18" rx="2" fill="${accent ? 'rgba(245,165,36,0.10)' : PANEL_RAISED}" stroke="${accent ? 'rgba(245,165,36,0.34)' : LINE}"/>
<text x="${x + width / 2}" y="${y + 12}" text-anchor="middle" font-family="${MONO}" font-size="8" letter-spacing="0.8" fill="${accent ? AMBER_BRIGHT : DIM}">${esc(label)}</text>
</g>`,
  };
}

function renderHero({ profile, repos, stats, streaks }) {
  const width = 880;
  const height = 236;
  const bioLines = wrapLines((profile.bio || '').replace(/\s*\|\s*/g, ' · '), 64, 2);
  const name = profile.name || profile.login;
  const langs = new Set(repos.map((repo) => repo.language).filter(Boolean)).size;
  const joined = (profile.created_at || '').slice(0, 4);

  const labels = [
    { text: `EST ${joined}`, accent: false },
    { text: `${profile.public_repos} PUBLIC REPOS`, accent: false },
    { text: `${langs} LANGUAGES`, accent: false },
    { text: 'PUBLIC DATA ONLY', accent: true },
  ];
  let cursorX = 36;
  let chips = '';
  for (const label of labels) {
    const built = chip(cursorX, 174, label.text, label.accent);
    chips += built.markup;
    cursorX += built.width + 8;
  }

  const panelX = 596;
  const panelY = 26;
  const panelW = 248;
  const panelH = 184;

  const statRows = [
    { value: stats.lifetimeTotal, label: 'LIFETIME CONTRIBUTIONS' },
    { value: streaks.current, label: 'DAY CURRENT STREAK' },
    { value: stats.historyDays, label: 'DAYS OF HISTORY' },
  ];

  let statMarkup = '';
  statRows.forEach((row, index) => {
    const y = panelY + 92 + index * 32;
    statMarkup += `
<text x="${panelX + 20}" y="${y}" font-family="${SANS}" font-size="19" font-weight="600" fill="${INK}">${row.value}</text>
<text x="${panelX + 20}" y="${y + 12}" font-family="${MONO}" font-size="7.4" letter-spacing="1" fill="${MUTE}">${esc(row.label)}</text>`;
  });

  return `${svgOpen(
    width,
    height,
    `${name} — SG-07 engineering profile`,
    `${profile.public_repos} public repositories, ${langs} languages, ${stats.lifetimeTotal} contributions since ${joined}.`
  )}
<g opacity="0.5" stroke="${LINE}">
<path d="M0 96 H880"/><path d="M36 0 V236"/>
</g>
<rect x="36" y="40" width="7" height="7" fill="${AMBER}"/>
<text x="52" y="47" font-family="${MONO}" font-size="9" letter-spacing="2.4" fill="${AMBER}">SG-07 / OPERATOR PROFILE</text>
<text x="36" y="104" font-family="${SANS}" font-size="46" font-weight="700" letter-spacing="-1.8" fill="${INK}">THE ARCHITECT.</text>
${bioLines
  .map(
    (line, index) =>
      `<text x="36" y="${134 + index * 18}" font-family="${SANS}" font-size="13" fill="${DIM}">${esc(line)}</text>`
  )
  .join('\n')}
${chips}
<text x="36" y="216" font-family="${MONO}" font-size="8" letter-spacing="0.6" fill="${FAINT}">github.com/${esc(profile.login)} · ${esc(profile.location || 'PUBLIC PROFILE')} · UPDATED ${shortDate(today)}</text>

<rect x="${panelX}" y="${panelY}" width="${panelW}" height="${panelH}" rx="2" fill="${PANEL_RAISED}" stroke="${LINE}"/>
<rect x="${panelX}" y="${panelY}" width="${panelW}" height="2" fill="${AMBER}"/>
<text x="${panelX + panelW - 14}" y="${panelY + 18}" text-anchor="end" font-family="${MONO}" font-size="7" letter-spacing="1" fill="${CYAN}">● LIVE FEED</text>
<rect x="${panelX + 20}" y="${panelY + 30}" width="44" height="44" rx="2" fill="${PANEL}" stroke="${LINE}"/>
<text x="${panelX + 42}" y="${panelY + 59}" text-anchor="middle" font-family="${MONO}" font-size="16" font-weight="600" letter-spacing="1" fill="${AMBER}">SG</text>
<text x="${panelX + 76}" y="${panelY + 49}" font-family="${SANS}" font-size="14" font-weight="600" fill="${INK}">${esc(truncate(name, 22))}</text>
<text x="${panelX + 76}" y="${panelY + 64}" font-family="${MONO}" font-size="8" fill="${MUTE}">@${esc(profile.login)}</text>
<path d="M${panelX} ${panelY + 84} H${panelX + panelW}" stroke="${LINE}"/>
${statMarkup}
</svg>`;
}

function renderContributions({ days, from, thresholds, stats, streaks }) {
  const width = 880;
  const height = 292;
  const cell = 10;
  const gap = 3;
  const pitch = cell + gap;
  const gridX = 62;
  const gridY = 132;
  const gridStart = addDays(from, -weekdayOf(from));
  const columns = Math.ceil((daysBetween(gridStart, today) + 1) / 7);
  const gridWidth = columns * pitch - gap;

  const byDate = new Map(days.map((day) => [day.date, day.count]));
  let cells = '';
  let monthLabels = '';
  let previousMonth = '';

  for (let col = 0; col < columns; col += 1) {
    for (let row = 0; row < 7; row += 1) {
      const date = addDays(gridStart, col * 7 + row);
      const inRange = date >= from && date <= today;
      if (!inRange) continue;
      const count = byDate.get(date) || 0;
      const level = levelFor(count, thresholds);
      cells += `<rect x="${gridX + col * pitch}" y="${gridY + row * pitch}" width="${cell}" height="${cell}" rx="1.5" fill="${LEVELS[level]}"/>`;
    }

    const columnDate = addDays(gridStart, col * 7);
    const monthKey = columnDate.slice(0, 7);
    if (monthKey !== previousMonth) {
      previousMonth = monthKey;
      if (col > 0 && col * pitch + gridX < gridX + gridWidth - 18) {
        monthLabels += `<text x="${gridX + col * pitch}" y="${gridY - 12}" font-family="${MONO}" font-size="8" letter-spacing="0.6" fill="${MUTE}">${monthShort(columnDate)}</text>`;
      }
    }
  }

  const weekdayLabels = ['', 'MON', '', 'WED', '', 'FRI', '']
    .map((label, row) =>
      label
        ? `<text x="${gridX - 12}" y="${gridY + row * pitch + 9}" text-anchor="end" font-family="${MONO}" font-size="7.5" letter-spacing="0.5" fill="${MUTE}">${label}</text>`
        : ''
    )
    .join('');

  const legendRanges = [0, 1, 2, 3, 4].map((level) => {
    if (level === 0) return '0';
    const low = level === 1 ? 1 : thresholds[level - 2] + 1;
    const high = thresholds[level - 1];
    return level === 4 ? `${low}+` : low === high ? String(low) : `${low}–${high}`;
  });

  let legend = '';
  legendRanges.forEach((label, index) => {
    const x = 62 + index * 62;
    legend += `<rect x="${x}" y="${height - 52}" width="9" height="9" rx="1.4" fill="${LEVELS[index]}"/>
<text x="${x + 14}" y="${height - 44}" font-family="${MONO}" font-size="7.5" fill="${MUTE}">${index === 0 ? '0' : esc(label)}</text>`;
  });

  const peak = stats.maxDate
    ? `${stats.max} ON ${shortDate(stats.maxDate)}`
    : 'NO RECORDED ACTIVITY';
  const rangeLabel = `${shortDate(from)} → ${shortDate(today)}`;

  return `${svgOpen(
    width,
    height,
    `Contribution history — ${stats.total} contributions in the last 12 months`,
    `${stats.total} contributions across ${stats.activeDays} active days from ${from} to ${today}. Current streak ${streaks.current} days, longest ${streaks.longest} days.`
  )}
<text x="36" y="42" font-family="${MONO}" font-size="9" letter-spacing="2.2" fill="${AMBER}">02 / CONTRIBUTION HISTORY</text>
<text x="${width - 36}" y="42" text-anchor="end" font-family="${MONO}" font-size="8" letter-spacing="0.8" fill="${MUTE}">TRAILING 12 MONTHS · ${rangeLabel}</text>
<path d="M36 54 H${width - 36}" stroke="${LINE}"/>

<text x="36" y="92" font-family="${SANS}" font-size="30" font-weight="700" letter-spacing="-0.8" fill="${INK}">${stats.total}</text>
<text x="${36 + String(stats.total).length * 18 + 8}" y="92" font-family="${MONO}" font-size="8" letter-spacing="0.8" fill="${MUTE}">CONTRIBUTIONS</text>
<text x="200" y="92" font-family="${SANS}" font-size="30" font-weight="700" letter-spacing="-0.8" fill="${INK}">${stats.activeDays}</text>
<text x="${200 + String(stats.activeDays).length * 18 + 8}" y="92" font-family="${MONO}" font-size="8" letter-spacing="0.8" fill="${MUTE}">ACTIVE DAYS</text>
<text x="364" y="92" font-family="${SANS}" font-size="30" font-weight="700" letter-spacing="-0.8" fill="${INK}">${streaks.current}</text>
<text x="${364 + String(streaks.current).length * 18 + 8}" y="92" font-family="${MONO}" font-size="8" letter-spacing="0.8" fill="${MUTE}">DAY STREAK</text>
<text x="${width - 36}" y="88" text-anchor="end" font-family="${MONO}" font-size="8" letter-spacing="0.6" fill="${DIM}">PEAK ${peak}</text>

${monthLabels}
${weekdayLabels}
${cells}

<text x="36" y="${height - 44}" font-family="${MONO}" font-size="7.5" letter-spacing="0.6" fill="${MUTE}">LESS</text>
${legend}
<text x="${62 + 5 * 62 + 8}" y="${height - 44}" font-family="${MONO}" font-size="7.5" letter-spacing="0.6" fill="${MUTE}">MORE</text>
<text x="${width - 36}" y="${height - 44}" text-anchor="end" font-family="${MONO}" font-size="7.5" letter-spacing="0.6" fill="${FAINT}">PUBLIC DATA · UPDATED ${shortDate(today)}</text>
<text x="36" y="${height - 20}" font-family="${MONO}" font-size="7.4" letter-spacing="0.4" fill="${FAINT}">Each cell is one reported day · GitHub aggregates commits, pull requests, issues and reviews · no values are estimated</text>
</svg>`;
}

function renderLanguages({ languages, repos }) {
  const width = 880;
  const height = 278;
  const top = languages.slice(0, 6);
  const totalKb = languages.reduce((sum, language) => sum + language.sizeKb, 0);
  const rows = top
    .map((language, index) => {
      const y = 102 + index * 24;
      const share = Math.max(0.012, language.share);
      const outro = (1 - share) * 520;
      return `<text x="36" y="${y + 7}" font-family="${SANS}" font-size="11" font-weight="600" fill="${INK}">${esc(language.name)}</text>
<rect x="196" y="${y}" width="520" height="7" rx="1" fill="${PANEL_RAISED}"/>
<rect x="196" y="${y}" width="${(share * 520).toFixed(1)}" height="7" rx="1" fill="${AMBER}" fill-opacity="${(1 - index * 0.14).toFixed(2)}"/>
<text x="${width - 36}" y="${y + 7}" text-anchor="end" font-family="${MONO}" font-size="8" letter-spacing="0.4" fill="${DIM}">${Math.round(language.share * 100)}% · ${language.repos} REPO${language.repos === 1 ? '' : 'S'}</text>`;
    })
    .join('\n');

  return `${svgOpen(
    width,
    height,
    `Language composition — ${top.map((language) => language.name).join(', ')}`,
    `${languages.length} languages across ${repos.length} repositories, weighted by repository size. ${top
      .map((language) => `${language.name} ${Math.round(language.share * 100)} percent`)
      .join(', ')}.`
  )}
<text x="36" y="42" font-family="${MONO}" font-size="9" letter-spacing="2.2" fill="${AMBER}">03 / LANGUAGE INTELLIGENCE</text>
<text x="${width - 36}" y="42" text-anchor="end" font-family="${MONO}" font-size="8" letter-spacing="0.8" fill="${MUTE}">${languages.length} LANGUAGES · ${Math.round(totalKb / 1024)} MB TRACKED</text>
<path d="M36 54 H${width - 36}" stroke="${LINE}"/>
<text x="36" y="76" font-family="${MONO}" font-size="7.5" letter-spacing="0.7" fill="${FAINT}">WEIGHTED BY REPOSITORY SIZE — CONTENT COMPOSITION, NOT HOURS OR PROFICIENCY</text>
${rows}
<text x="36" y="${height - 16}" font-family="${MONO}" font-size="7.4" letter-spacing="0.4" fill="${FAINT}">GitHub's primary language per public repository · forks excluded from headline metrics elsewhere</text>
</svg>`;
}

/* -------------------------------------------------------------- markdown */

// Pin repositories here (exact names) to force the order on your profile.
const PINNED = [];

function repoTable(repos) {
  const pinRank = (repo) => {
    const index = PINNED.indexOf(repo.name);
    return index === -1 ? Number.MAX_SAFE_INTEGER : index;
  };
  const candidates = repos
    .filter((repo) => !repo.isFork && repo.name !== USERNAME)
    .sort(
      (a, b) =>
        pinRank(a) - pinRank(b) ||
        b.stars - a.stars ||
        (b.pushedAt || '').localeCompare(a.pushedAt || '')
    )
    .slice(0, 6);

  const rows = candidates.map((repo) => {
    const description = repo.description ? `<br><sub>${mdCell(truncate(repo.description, 84))}</sub>` : '';
    const pushed = repo.pushedAt ? shortDate(repo.pushedAt.slice(0, 10)) : '—';
    return `| **[${mdCell(repo.name)}](${repo.htmlUrl})**${description} | ${mdCell(
      repo.language || '—'
    )} | ${repo.stars || '—'} | ${pushed} |`;
  });

  return ['| Repository | Stack | Stars | Last push |', '| :--- | :--- | ---: | ---: |', ...rows].join('\n');
}

async function updateReadme(table) {
  const file = path.join(ROOT, 'README.md');
  let readme;
  try {
    readme = await readFile(file, 'utf8');
  } catch {
    console.warn('README.md not found; skipping repository table update.');
    return;
  }
  const start = '<!-- SG07:REPOS:START -->';
  const end = '<!-- SG07:REPOS:END -->';
  if (!readme.includes(start) || !readme.includes(end)) {
    console.warn('README.md is missing the SG07:REPOS markers; skipping table update.');
    return;
  }
  let next = readme.replace(
    new RegExp(`${start}[\\s\\S]*?${end}`),
    `${start}\n${table}\n${end}`
  );
  // Cache-bust the SVG URLs so GitHub's image proxy picks up fresh cards.
  const stamp = today.replace(/-/g, '');
  next = next.replace(
    /assets\/(hero|contributions|languages)\.svg(?:\?v=\d{8})?/g,
    `assets/$1.svg?v=${stamp}`
  );
  await writeFile(file, next);
  console.log('Updated README.md repository table');
}

/* ------------------------------------------------------------------- run */

async function main() {
  const { profile, repos, from, windowDays, allSinceStart } = await loadData();

  const lifetimeTotal = allSinceStart.reduce((sum, day) => sum + day.count, 0);
  const stats = { ...aggregate(windowDays), lifetimeTotal, historyDays: allSinceStart.length };
  const thresholds = thresholdsFor(windowDays);
  const streaks = streaksFor(windowDays);
  const languages = buildLanguages(repos);

  await mkdir(ASSETS, { recursive: true });
  await writeFile(path.join(ASSETS, 'hero.svg'), renderHero({ profile, repos, stats, streaks }));
  await writeFile(
    path.join(ASSETS, 'contributions.svg'),
    renderContributions({ days: windowDays, from, thresholds, stats, streaks })
  );
  await writeFile(path.join(ASSETS, 'languages.svg'), renderLanguages({ languages, repos }));

  await updateReadme(repoTable(repos));

  console.log(
    `Rendered ${windowDays.length} days · ${stats.total} contributions · ${stats.activeDays} active days · ` +
      `${languages.length} languages · ${repos.length} repositories`
  );
  console.log(`Peak ${stats.max} on ${stats.maxDate}; streak ${streaks.current} (longest ${streaks.longest}).`);
}

main().catch((error) => {
  console.error(`FAILED: ${error.message}`);
  process.exitCode = 1;
});
