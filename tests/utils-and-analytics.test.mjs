import assert from 'node:assert/strict';
import test from 'node:test';

import { computeAnalytics, levelFor } from '../scripts/github.mjs';
import {
  addDays,
  buildDotLeader,
  daysBetween,
  esc,
  formatCompactCount,
  formatRepoSize,
  formatUptime,
  parseRepoIdentity,
  truncate,
  weekdayOf,
  wrapLines,
} from '../scripts/svg-utils.mjs';

test('esc escapes XML special characters', () => {
  assert.equal(esc('A & B <tag> "quote"'), 'A &amp; B &lt;tag&gt; &quot;quote&quot;');
});

test('date helpers compute UTC offsets, differences, and weekdays', () => {
  assert.equal(addDays('2026-12-01', 4), '2026-12-05');
  assert.equal(daysBetween('2026-12-01', '2026-12-05'), 4);
  assert.equal(weekdayOf('2026-12-05'), 6); // Saturday
});

test('truncate and wrapLines respect max length and max lines', () => {
  assert.equal(truncate('hello   world', 20), 'hello world');
  assert.equal(truncate('abcdefghij', 6), 'abcde…');
  const wrapped = wrapLines('alpha beta gamma delta epsilon', 11, 2);
  assert.equal(wrapped.length, 2);
  assert.ok(wrapped[0].length <= 11);
  assert.ok(wrapped[1].endsWith('…'));
});

test('formatRepoSize formats KB and MB cleanly', () => {
  assert.equal(formatRepoSize(0), '—');
  assert.equal(formatRepoSize(480), '480 KB');
  assert.equal(formatRepoSize(3133), '3.1 MB');
});

test('formatCompactCount, formatUptime, and buildDotLeader format Neofetch strings', () => {
  assert.equal(formatCompactCount(4129), '4,129');
  assert.equal(formatCompactCount(64200), '64.2K');
  assert.equal(formatUptime('2024-09-18T12:00:00Z', '2026-12-30'), '2 years, 3 months on GitHub');
  assert.equal(formatUptime('2025-11-01T00:00:00Z', '2026-12-01'), '1 year, 1 month on GitHub');
  assert.equal(buildDotLeader(4, 10, 24), '......');
});

test('parseRepoIdentity splits hackathon suffixes cleanly', () => {
  assert.deepEqual(parseRepoIdentity('ArthaSarthi_MIT_CSN_Hackathon'), {
    displayTitle: 'ArthaSarthi',
    eventBadge: 'MIT CSN',
  });
  assert.deepEqual(parseRepoIdentity('IP_Shakti_Sahayak_SIH2026'), {
    displayTitle: 'IP Shakti Sahayak',
    eventBadge: 'SIH 2026',
  });
  assert.deepEqual(parseRepoIdentity('DevMate_GECA_CodeWings_Hackathon'), {
    displayTitle: 'DevMate',
    eventBadge: 'GECA CODEWINGS',
  });
  assert.deepEqual(parseRepoIdentity('standalone'), {
    displayTitle: 'standalone',
    eventBadge: 'PROJECT',
  });
});

test('levelFor maps contribution counts against thresholds', () => {
  const thresholds = [2, 5, 10, 20];
  assert.equal(levelFor(0, thresholds), 0);
  assert.equal(levelFor(1, thresholds), 1);
  assert.equal(levelFor(5, thresholds), 2);
  assert.equal(levelFor(9, thresholds), 3);
  assert.equal(levelFor(25, thresholds), 4);
});

test('computeAnalytics aggregates totals, streaks, languages, and excludes forks', () => {
  const today = '2026-12-05';
  const windowDays = [
    { date: '2026-12-02', count: 0 },
    { date: '2026-12-03', count: 4 },
    { date: '2026-12-04', count: 8 },
    { date: '2026-12-05', count: 2 },
  ];
  const repos = [
    {
      name: 'alpha',
      language: 'TypeScript',
      sizeKb: 300,
      stars: 2,
      forks: 0,
      isFork: false,
      pushedAt: '2026-12-04T00:00:00Z',
    },
    {
      name: 'beta',
      language: 'Python',
      sizeKb: 100,
      stars: 5,
      forks: 0,
      isFork: false,
      pushedAt: '2026-12-01T00:00:00Z',
    },
    {
      name: 'forked-repo',
      language: 'Go',
      sizeKb: 900,
      stars: 99,
      forks: 0,
      isFork: true,
      pushedAt: '2026-12-05T00:00:00Z',
    },
  ];

  const res = computeAnalytics({
    today,
    profile: { public_repos: 3 },
    repos,
    windowDays,
    allSinceStart: windowDays,
  });

  assert.equal(res.stats.total, 14);
  assert.equal(res.stats.activeDays, 3);
  assert.equal(res.stats.max, 8);
  assert.equal(res.stats.maxDate, '2026-12-04');
  assert.deepEqual(res.streaks, { current: 3, longest: 3 });
  assert.equal(res.featuredRepos[0].name, 'beta'); // higher stars first
  assert.ok(res.featuredRepos.every((r) => !r.isFork));
});
