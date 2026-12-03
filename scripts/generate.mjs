#!/usr/bin/env node
/**
 * SG-07 Animated Profile Telemetry Generator.
 *
 * Fetches public GitHub data and renders pure-SVG animated cards (CSS keyframes + SMIL)
 * compatible with GitHub's sanitized README image proxy.
 *
 * Zero external dependencies. Requires Node 18+.
 */

import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { CONFIG } from './config.mjs';
import { computeAnalytics, enrichFeaturedRepos, loadGitHubData } from './github.mjs';
import { renderContributions } from './render-contributions.mjs';
import { renderHero } from './render-hero.mjs';
import { renderRepoCard } from './render-projects.mjs';
import { renderSocialBadge } from './render-socials.mjs';
import { renderStack } from './render-stack.mjs';
import { renderTechStack } from './render-tech-stack.mjs';
import { esc } from './svg-utils.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ASSETS = path.join(ROOT, 'assets');

function buildSocialsMarkup(stamp) {
  const pills = CONFIG.socials
    .map(
      (s) =>
        `  <a href="${esc(s.url)}"><img src="assets/badge-${esc(s.id)}.svg?v=${stamp}" alt="${esc(s.label)} — ${esc(s.sub)}" width="206" /></a>`
    )
    .join('&nbsp;&nbsp;\n');
  return `<p align="center">\n${pills}\n</p>`;
}

function buildProjectsMarkup(featuredRepos, stamp) {
  const rows = [];
  if (featuredRepos[0]) {
    rows.push(
      `<p align="center">\n  <a href="${esc(featuredRepos[0].htmlUrl)}"><img src="assets/repo-1.svg?v=${stamp}" alt="${esc(featuredRepos[0].name)}" width="880" /></a>\n</p>`
    );
  }
  const mid = featuredRepos.slice(1, 3);
  if (mid.length) {
    const links = mid
      .map(
        (repo, offset) =>
          `  <a href="${esc(repo.htmlUrl)}"><img src="assets/repo-${offset + 2}.svg?v=${stamp}" alt="${esc(repo.name)}" width="432" /></a>`
      )
      .join('&nbsp;&nbsp;\n');
    rows.push(`<p align="center">\n${links}\n</p>`);
  }
  const compact = featuredRepos.slice(3, 6);
  if (compact.length) {
    const links = compact
      .map(
        (repo, offset) =>
          `  <a href="${esc(repo.htmlUrl)}"><img src="assets/repo-${offset + 4}.svg?v=${stamp}" alt="${esc(repo.name)}" width="284" /></a>`
      )
      .join('&nbsp;&nbsp;\n');
    rows.push(`<p align="center">\n${links}\n</p>`);
  }
  return rows.join('\n\n');
}

function replaceBlock(content, startMarker, endMarker, replacement) {
  if (!content.includes(startMarker) || !content.includes(endMarker)) {
    return content;
  }
  return content.replace(
    new RegExp(`${startMarker}[\\s\\S]*?${endMarker}`),
    `${startMarker}\n${replacement}\n${endMarker}`
  );
}

async function updateReadme(featuredRepos, today) {
  const file = path.join(ROOT, 'README.md');
  let readme;
  try {
    readme = await readFile(file, 'utf8');
  } catch {
    console.warn('README.md not found; skipping README sync.');
    return;
  }

  const stamp = new Date().toISOString().replace(/\D/g, '').slice(0, 12);
  let next = readme;
  next = replaceBlock(next, '<!-- SG07:SOCIALS:START -->', '<!-- SG07:SOCIALS:END -->', buildSocialsMarkup(stamp));
  next = replaceBlock(
    next,
    '<!-- SG07:PROJECTS:START -->',
    '<!-- SG07:PROJECTS:END -->',
    buildProjectsMarkup(featuredRepos, stamp)
  );
  next = next.replace(/assets\/([a-z0-9-]+)\.svg(?:\?v=\d+)?/g, `assets/$1.svg?v=${stamp}`);

  await writeFile(file, next, 'utf8');
  console.log('Updated README.md with animated cards and cache-busted links');
}

async function main() {
  const raw = await loadGitHubData();
  const analytics = computeAnalytics(raw);
  const { stats, thresholds, streaks, languages } = analytics;
  const featuredRepos = await enrichFeaturedRepos(analytics.featuredRepos, raw.today);

  await mkdir(ASSETS, { recursive: true });

  await writeFile(
    path.join(ASSETS, 'hero.svg'),
    renderHero({ today: raw.today, profile: raw.profile, stats, streaks, languages }),
    'utf8'
  );
  await writeFile(
    path.join(ASSETS, 'contributions.svg'),
    renderContributions({
      today: raw.today,
      days: raw.windowDays,
      from: raw.from,
      thresholds,
      stats,
      streaks,
    }),
    'utf8'
  );
  await writeFile(
    path.join(ASSETS, 'stack.svg'),
    renderStack({ languages, repos: raw.repos }),
    'utf8'
  );
  await writeFile(
    path.join(ASSETS, 'tech-stack.svg'),
    renderTechStack(),
    'utf8'
  );

  for (let i = 0; i < featuredRepos.length; i += 1) {
    await writeFile(
      path.join(ASSETS, `repo-${i + 1}.svg`),
      renderRepoCard(featuredRepos[i], i),
      'utf8'
    );
  }

  for (let i = 0; i < CONFIG.socials.length; i += 1) {
    const item = CONFIG.socials[i];
    await writeFile(
      path.join(ASSETS, `badge-${item.id}.svg`),
      renderSocialBadge(item, i),
      'utf8'
    );
  }

  await updateReadme(featuredRepos, raw.today);

  console.log(
    `Rendered SG-07 telemetry: ${raw.windowDays.length} days · ${stats.total} 12m commits · ` +
      `${languages.length} langs · ${featuredRepos.length} project cards`
  );
}

main().catch((error) => {
  console.error(`FAILED: ${error.message}`);
  process.exitCode = 1;
});
