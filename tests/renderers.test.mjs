import assert from 'node:assert/strict';
import test from 'node:test';

import { renderContributions } from '../scripts/render-contributions.mjs';
import { renderHero } from '../scripts/render-hero.mjs';
import { renderRepoCard } from '../scripts/render-projects.mjs';
import { renderSocialBadge } from '../scripts/render-socials.mjs';
import { renderStack } from '../scripts/render-stack.mjs';
import { renderTechStack } from '../scripts/render-tech-stack.mjs';

function assertCleanSvg(svg, expectedWidth, expectedHeight) {
  assert.ok(svg.startsWith('<svg '), 'SVG must start with <svg');
  assert.ok(svg.trimEnd().endsWith('</svg>'), 'SVG must end with </svg>');
  assert.ok(svg.includes(`width="${expectedWidth}"`), `Expected width ${expectedWidth}`);
  if (expectedHeight) {
    assert.ok(svg.includes(`height="${expectedHeight}"`), `Expected height ${expectedHeight}`);
  }
  const withoutComments = svg.replace(/<!--[\s\S]*?-->/g, '');
  const bareAmpersands = withoutComments.match(/&(?!(?:amp|lt|gt|quot|apos|#\d+|#x[\da-fA-F]+);)/g);
  assert.equal(bareAmpersands, null, `Found unescaped ampersands: ${bareAmpersands}`);
}

const SAMPLE_DAYS = [
  { date: '2026-12-01', count: 3 },
  { date: '2026-12-02', count: 0 },
  { date: '2026-12-03', count: 7 },
  { date: '2026-12-04', count: 12 },
  { date: '2026-12-05', count: 4 },
];

const SAMPLE_STATS = {
  total: 26,
  activeDays: 4,
  max: 12,
  maxDate: '2026-12-04',
  lifetimeTotal: 150,
  historyDays: 365,
  publicRepos: 12,
};

const SAMPLE_STREAKS = { current: 3, longest: 5 };

const SAMPLE_LANGS = [
  { name: 'TypeScript', repos: 4, sizeKb: 600, share: 0.6 },
  { name: 'Python', repos: 2, sizeKb: 400, share: 0.4 },
];

test('renderHero produces valid 880x558 Glass Neofetch SVG with portrait and stats', () => {
  const svg = renderHero({
    today: '2026-12-30',
    profile: {
      name: 'Sarvesh & Test',
      login: 'sarveshghodke-7',
      public_repos: 12,
      followers: 14,
      following: 8,
      created_at: '2024-09-18T00:00:00Z',
    },
    stats: { ...SAMPLE_STATS, totalStars: 25 },
    streaks: SAMPLE_STREAKS,
    languages: SAMPLE_LANGS,
  });
  assertCleanSvg(svg, 880, 558);
  assert.ok(svg.includes('README.md'));
  assert.ok(svg.includes('sarveshghodke-7@github'));
  assert.ok(svg.includes('data:image/jpeg;base64,'));
  assert.ok(svg.includes('- About'));
  assert.ok(svg.includes('JNEC,'));
  assert.ok(svg.includes('MGM University'));
  assert.ok(svg.includes('Python, Java, JavaScript, C++'));
  assert.ok(svg.includes('- Contact'));
  assert.ok(svg.includes('- GitHub Stats'));
  assert.ok(svg.includes('sarveshghodke.vercel.app'));
  assert.ok(svg.includes('Sarvesh &amp; Test'));
});

test('renderContributions produces valid 880x374 SVG', () => {
  const svg = renderContributions({
    today: '2026-12-05',
    days: SAMPLE_DAYS,
    from: '2025-12-06',
    thresholds: [2, 5, 10, 12],
    stats: SAMPLE_STATS,
    streaks: SAMPLE_STREAKS,
  });
  assertCleanSvg(svg, 880, 374);
  assert.ok(svg.includes('PHOSPHOR DATA CASCADE'));
});

test('renderStack and renderTechStack produce valid SVGs', () => {
  const stackSvg = renderStack({ languages: SAMPLE_LANGS, repos: [{}, {}] });
  assertCleanSvg(stackSvg, 880, 274);
  const arsenalSvg = renderTechStack();
  assertCleanSvg(arsenalSvg, 880, 414);
});

test('renderRepoCard escapes XML entities and matches 406x152 dimensions', () => {
  const svg = renderRepoCard(
    {
      name: 'Demo_SIH2026',
      fullName: 'sarveshghodke-7/Demo_SIH2026',
      description: 'AI & ERP <pipeline> "v2"',
      language: 'TypeScript',
      topics: ['ai', 'erp'],
      sizeKb: 2048,
      stars: 3,
      pushedAt: '2026-12-04T10:00:00Z',
      languageBreakdown: [
        { name: 'TypeScript', share: 0.7 },
        { name: 'Python', share: 0.3 },
      ],
      weeklySpark: [0, 1, 2, 0, 3, 4, 1, 0, 2, 5, 3, 6],
    },
    0
  );
  assertCleanSvg(svg, 406, 152);
  assert.ok(svg.includes('AI &amp; ERP &lt;pipeline&gt; &quot;v2&quot;'));
});

test('renderSocialBadge handles long subtitles cleanly', () => {
  const svg = renderSocialBadge(
    {
      id: 'email',
      label: 'EMAIL',
      sub: 'sarvesh07ghodke@gmail.com',
      accent: 'cyan',
    },
    3
  );
  assertCleanSvg(svg, 206, 42);
  assert.ok(svg.includes('sarvesh07ghodke@gmail.com'));
});
