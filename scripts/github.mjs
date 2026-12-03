import { CONFIG } from './config.mjs';
import { addDays, daysBetween, todayIso } from './svg-utils.mjs';

const UA = 'SG-07-Telemetry-Profile/2.0';
const TOKEN = process.env.GITHUB_TOKEN || '';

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

async function fetchYear(username, year) {
  const url =
    `https://github.com/users/${encodeURIComponent(username)}/contributions` +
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

export async function loadGitHubData(username = CONFIG.username) {
  const today = todayIso();
  console.log(`Reading public GitHub data for @${username}`);
  const profile = await ghJson(`/users/${encodeURIComponent(username)}`);

  const repos = [];
  for (let page = 1; page <= 3; page += 1) {
    const batch = await ghJson(
      `/users/${encodeURIComponent(username)}/repos?per_page=100&page=${page}&sort=pushed&type=owner`
    );
    repos.push(
      ...batch.map((repo) => ({
        name: repo.name,
        fullName: repo.full_name,
        description: repo.description || '',
        language: repo.language || null,
        topics: Array.isArray(repo.topics) ? repo.topics : [],
        homepage: repo.homepage || '',
        defaultBranch: repo.default_branch || 'main',
        openIssues: repo.open_issues_count || 0,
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
  for (let year = Number(accountStart.slice(0, 4)); year <= Number(today.slice(0, 4)); year += 1) {
    years.push(year);
  }

  const byDate = new Map();
  for (const year of years) {
    const days = await fetchYear(username, year);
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

  return { today, profile, repos, from, windowDays, allSinceStart };
}

export function computeAnalytics({ today, profile, repos, windowDays, allSinceStart }) {
  let total = 0;
  let activeDays = 0;
  let max = 0;
  let maxDate = null;
  for (const day of windowDays) {
    total += day.count;
    if (day.count > 0) activeDays += 1;
    if (day.count > max) {
      max = day.count;
      maxDate = day.date;
    }
  }
  const lifetimeTotal = allSinceStart.reduce((sum, day) => sum + day.count, 0);

  const positive = windowDays.map((d) => d.count).filter((c) => c > 0).sort((a, b) => a - b);
  let thresholds = [1, 2, 3, 4];
  if (positive.length) {
    const q = (p) => positive[Math.min(positive.length - 1, Math.floor(positive.length * p))];
    const peak = positive[positive.length - 1];
    if (peak > 4) {
      thresholds = [q(0.25), q(0.55), q(0.8), peak];
      for (let i = 1; i < thresholds.length; i += 1) {
        if (thresholds[i] <= thresholds[i - 1]) thresholds[i] = thresholds[i - 1] + 1;
      }
    }
  }

  const byDate = new Map(allSinceStart.map((d) => [d.date, d.count]));
  let longest = 0;
  let run = 0;
  let prev = null;
  for (const day of allSinceStart) {
    if (day.count > 0) {
      run = prev && daysBetween(prev, day.date) === 1 ? run + 1 : 1;
      if (run > longest) longest = run;
    } else {
      run = 0;
    }
    prev = day.date;
  }

  let cursor = today;
  if ((byDate.get(cursor) || 0) === 0) cursor = addDays(cursor, -1);
  let current = 0;
  while ((byDate.get(cursor) || 0) > 0) {
    current += 1;
    cursor = addDays(cursor, -1);
  }

  const langMap = new Map();
  for (const repo of repos) {
    if (!repo.language) continue;
    const entry = langMap.get(repo.language) || { name: repo.language, repos: 0, sizeKb: 0 };
    entry.repos += 1;
    entry.sizeKb += repo.sizeKb;
    langMap.set(repo.language, entry);
  }
  const langList = [...langMap.values()].sort((a, b) => b.sizeKb - a.sizeKb || b.repos - a.repos);
  const totalKb = langList.reduce((sum, item) => sum + item.sizeKb, 0) || 1;
  const languages = langList.map((item) => ({ ...item, share: item.sizeKb / totalKb }));

  const pinRank = (repo) => {
    const idx = CONFIG.pinnedRepos.indexOf(repo.name);
    return idx === -1 ? Number.MAX_SAFE_INTEGER : idx;
  };
  const featuredRepos = repos
    .filter((repo) => !repo.isFork && repo.name !== CONFIG.username && repo.name !== 'sg07-github-profile')
    .sort(
      (a, b) =>
        pinRank(a) - pinRank(b) ||
        b.stars - a.stars ||
        (b.pushedAt || '').localeCompare(a.pushedAt || '')
    )
    .slice(0, 6);

  return {
    stats: {
      total,
      activeDays,
      max,
      maxDate,
      lifetimeTotal,
      historyDays: allSinceStart.length,
      publicRepos: profile.public_repos || repos.length,
      totalStars: repos.reduce((s, r) => s + r.stars, 0),
    },
    thresholds,
    streaks: { current, longest },
    languages,
    featuredRepos,
  };
}

export function levelFor(count, thresholds) {
  if (count <= 0) return 0;
  for (let i = 0; i < thresholds.length; i += 1) if (count <= thresholds[i]) return i + 1;
  return 4;
}

/**
 * Fetches per-repo language breakdown and recent commit cadence for featured cards.
 * Gracefully degrades if unauthenticated REST calls hit rate limits.
 */
export async function enrichFeaturedRepos(featuredRepos, today) {
  const enriched = [];
  for (const repo of featuredRepos) {
    let languageBreakdown = [];
    let weeklySpark = new Array(12).fill(0);
    let recentCommits = 0;

    try {
      const langs = await ghJson(`/repos/${repo.fullName}/languages`);
      const entries = Object.entries(langs).sort((a, b) => b[1] - a[1]);
      const totalBytes = entries.reduce((sum, [, b]) => sum + b, 0) || 1;
      languageBreakdown = entries.slice(0, 5).map(([name, bytes]) => ({
        name,
        share: bytes / totalBytes,
      }));
    } catch (err) {
      console.warn(`  languages fallback for ${repo.name}: ${err.message}`);
    }

    try {
      const commits = await ghJson(`/repos/${repo.fullName}/commits?per_page=30`);
      if (Array.isArray(commits)) {
        recentCommits = commits.length;
        for (const c of commits) {
          const iso = c?.commit?.author?.date?.slice(0, 10);
          if (!iso) continue;
          const ageDays = daysBetween(iso, today);
          if (ageDays >= 0 && ageDays < 84) {
            const bucket = 11 - Math.floor(ageDays / 7);
            if (bucket >= 0 && bucket < 12) weeklySpark[bucket] += 1;
          }
        }
      }
    } catch (err) {
      console.warn(`  commits fallback for ${repo.name}: ${err.message}`);
    }

    enriched.push({
      ...repo,
      languageBreakdown,
      weeklySpark,
      recentCommits,
    });
  }
  return enriched;
}

