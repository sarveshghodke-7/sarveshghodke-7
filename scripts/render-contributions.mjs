import { THEME } from './config.mjs';
import { esc, monthShort, shortDate, svgFrameOpen, weekdayOf } from './svg-utils.mjs';

const WEEKDAYS = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];

function r1(n) {
  return Number(n.toFixed(1));
}

export function renderContributions({ today, days, from, stats, streaks }) {
  const width = 880;
  const height = 374;

  // 1. Cumulative curve points across the trailing 12 months
  let running = 0;
  const cumPoints = days.map((d, idx) => {
    running += d.count;
    return { idx, date: d.date, total: running };
  });
  const totalMax = Math.max(1, running);

  // Sample every ~4 days plus always include first and last point for clean smooth Bezier path
  const sampled = cumPoints.filter((_, idx) => idx === 0 || idx === cumPoints.length - 1 || idx % 4 === 0);

  const plotX = 50;
  const plotY = 148;
  const plotW = 448;
  const plotH = 166;
  const nTotal = Math.max(1, cumPoints.length - 1);

  const coords = sampled.map((pt) => [
    r1(plotX + (pt.idx / nTotal) * plotW),
    r1(plotY + plotH - (pt.total / totalMax) * plotH),
  ]);
  const curvePath = coords.map((p, i) => `${i === 0 ? 'M' : 'L'}${p[0]} ${p[1]}`).join(' ');
  const areaPath = `${curvePath} L${plotX + plotW} ${plotY + plotH} L${plotX} ${plotY + plotH} Z`;
  const lastPt = coords[coords.length - 1] || [plotX + plotW, plotY];

  // Monthly background sprint bars inside the left plot
  const byMonth = new Map();
  for (const d of days) {
    const ym = d.date.slice(0, 7);
    byMonth.set(ym, (byMonth.get(ym) || 0) + d.count);
  }
  const monthEntries = [...byMonth.entries()].sort((a, b) => a[0].localeCompare(b[0])).slice(-12);
  const maxMonthVal = Math.max(1, ...monthEntries.map((m) => m[1]));
  const mSlot = plotW / Math.max(1, monthEntries.length);
  const mBarW = Math.min(20, Math.floor(mSlot * 0.56));

  const monthBarsMarkup = monthEntries
    .map(([ym, total], idx) => {
      const bx = r1(plotX + idx * mSlot + (mSlot - mBarW) / 2);
      const bh = total > 0 ? Math.max(3, r1((total / maxMonthVal) * (plotH * 0.58))) : 0;
      const by = r1(plotY + plotH - bh);
      const isHot = total === maxMonthVal && total > 0;
      return `<g>
  ${
    bh > 0
      ? `<rect x="${bx}" y="${plotY + plotH}" width="${mBarW}" height="0" rx="2" fill="${
          isHot ? THEME.amber : THEME.violet
        }" fill-opacity="${isHot ? '0.32' : '0.20'}">
    <animate attributeName="y" from="${plotY + plotH}" to="${by}" dur="0.9s" begin="${(idx * 0.06).toFixed(2)}s" fill="freeze"/>
    <animate attributeName="height" from="0" to="${bh}" dur="0.9s" begin="${(idx * 0.06).toFixed(2)}s" fill="freeze"/>
  </rect>`
      : ''
  }
  <text x="${r1(bx + mBarW / 2)}" y="${plotY + plotH + 16}" text-anchor="middle" font-family="${THEME.mono}" font-size="6.8" fill="${
        isHot ? THEME.amberBright : THEME.mute
      }">${monthShort(`${ym}-01`)}</text>
</g>`;
    })
    .join('\n');

  // Y-axis grid ticks
  const gridTicks = [0.25, 0.5, 0.75, 1].map((frac) => {
    const gy = r1(plotY + plotH - frac * plotH);
    const val = Math.round(totalMax * frac);
    return `<line x1="${plotX}" y1="${gy}" x2="${plotX + plotW}" y2="${gy}" stroke="${THEME.border}" stroke-width="0.7" stroke-dasharray="3 3"/>
<text x="${plotX + plotW + 8}" y="${r1(gy + 2.5)}" font-family="${THEME.mono}" font-size="6.8" fill="${THEME.faint}">${val}</text>`;
  });

  // 2. Weekday Shipping DNA (SUN..SAT)
  const wdCounts = new Array(7).fill(0);
  for (const d of days) {
    wdCounts[weekdayOf(d.date)] += d.count;
  }
  const maxWd = Math.max(1, ...wdCounts);
  const topWdIdx = wdCounts.indexOf(Math.max(...wdCounts));
  const weekendCommits = wdCounts[0] + wdCounts[6];
  const weekendShare = stats.total > 0 ? Math.round((weekendCommits / stats.total) * 100) : 0;
  const avgActive = stats.activeDays > 0 ? (stats.total / stats.activeDays).toFixed(1) : '0.0';

  const wdBarsMarkup = WEEKDAYS.map((label, idx) => {
    const count = wdCounts[idx];
    const y = 148 + idx * 23;
    const barMax = 152;
    const barW = count > 0 ? Math.max(5, r1((count / maxWd) * barMax)) : 0;
    const isTop = idx === topWdIdx && count > 0;
    const color = isTop ? THEME.amberBright : idx === 0 || idx === 6 ? THEME.violet : THEME.cyan;
    const share = stats.total > 0 ? Math.round((count / stats.total) * 100) : 0;

    return `<g>
  <text x="584" y="${y + 8}" font-family="${THEME.mono}" font-size="7.8" font-weight="${isTop ? '700' : '400'}" fill="${
      isTop ? THEME.amberBright : THEME.dim
    }">${label}</text>
  <rect x="618" y="${y + 1}" width="${barMax}" height="7.5" rx="3.75" fill="${THEME.panelAlt}"/>
  ${
    barW > 0
      ? `<rect x="618" y="${y + 1}" width="0" height="7.5" rx="3.75" fill="${color}">
    <animate attributeName="width" from="0" to="${barW}" dur="1.0s" begin="${(idx * 0.08).toFixed(2)}s" fill="freeze"/>
  </rect>`
      : ''
  }
  <text x="838" y="${y + 8}" text-anchor="end" font-family="${THEME.mono}" font-size="7.4" fill="${
      isTop ? THEME.ink : THEME.mute
    }">${count} (${share}%)</text>
</g>`;
  }).join('\n');

  // Header KPIs
  const kpis = [
    { x: 32, val: stats.total, label: '12M COMMITS', color: THEME.ink },
    { x: 184, val: stats.activeDays, label: 'ACTIVE DAYS', color: THEME.ink },
    { x: 332, val: `${streaks.current}d`, label: 'CURRENT STREAK', color: THEME.amber },
    { x: 478, val: `${streaks.longest}d`, label: 'BEST STREAK', color: THEME.violet },
  ];
  const kpiMarkup = kpis
    .map(
      (k) => `<text x="${k.x}" y="80" font-family="${THEME.sans}" font-size="24" font-weight="700" fill="${k.color}">${esc(k.val)}</text>
<text x="${k.x + String(k.val).length * 14 + 8}" y="80" font-family="${THEME.mono}" font-size="7.6" letter-spacing="0.8" fill="${THEME.mute}">${k.label}</text>`
    )
    .join('\n');

  const peakLabel = stats.maxDate ? `PEAK ${stats.max} ON ${shortDate(stats.maxDate)}` : 'NO RECORDED PEAK';
  const rangeLabel = `${shortDate(from)} → ${shortDate(today)}`;

  const extraDefs = `
  <linearGradient id="cumAreaGrad" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0%" stop-color="${THEME.cyan}" stop-opacity="0.32"/>
    <stop offset="100%" stop-color="${THEME.cyan}" stop-opacity="0.01"/>
  </linearGradient>`;

  const extraCss = `
  @keyframes drawCum { 0% { stroke-dashoffset: 1200; } 100% { stroke-dashoffset: 0; } }
  .cumCurve { stroke-dasharray: 1200; stroke-dashoffset: 1200; animation: drawCum 2.2s ease-out forwards; }`;

  return `${svgFrameOpen(
    width,
    height,
    `Quant velocity and weekday DNA — ${stats.total} contributions in 12 months`,
    `Cumulative commit growth curve and 7-day shipping distribution across ${stats.activeDays} active days.`,
    extraDefs,
    extraCss
  )}

<text x="32" y="38" font-family="${THEME.mono}" font-size="9" letter-spacing="2" fill="${THEME.cyan}">02 // QUANT VELOCITY &amp; CADENCE</text>
<text x="848" y="38" text-anchor="end" font-family="${THEME.mono}" font-size="8" letter-spacing="0.8" fill="${THEME.mute}">${rangeLabel}</text>
<line x1="32" y1="48" x2="848" y2="48" stroke="${THEME.border}"/>

${kpiMarkup}
<circle cx="${r1(848 - peakLabel.length * 5.3 - 10)}" cy="74" r="2.8" fill="${THEME.amberBright}">
  <animate attributeName="opacity" values="1;0.3;1" dur="2s" repeatCount="indefinite"/>
</circle>
<text x="848" y="78" text-anchor="end" font-family="${THEME.mono}" font-size="8" letter-spacing="0.6" fill="${THEME.dim}">${esc(peakLabel)}</text>

<!-- Left Panel: Cumulative Growth Curve + Monthly Sprint Bars -->
<g>
  <rect x="24" y="96" width="524" height="258" rx="8" fill="${THEME.panel}" stroke="${THEME.border}"/>
  <text x="44" y="120" font-family="${THEME.mono}" font-size="8.2" letter-spacing="1.4" fill="${THEME.cyan}">CUMULATIVE GROWTH TRAJECTORY</text>
  <text x="528" y="120" text-anchor="end" font-family="${THEME.mono}" font-size="7.4" fill="${THEME.mute}">0 → ${stats.total} COMMITS</text>
  <line x1="44" y1="130" x2="528" y2="130" stroke="${THEME.border}"/>

  ${gridTicks.join('\n')}
  ${monthBarsMarkup}
  <line x1="${plotX}" y1="${plotY + plotH}" x2="${plotX + plotW}" y2="${plotY + plotH}" stroke="${THEME.borderHi}"/>

  <path d="${areaPath}" fill="url(#cumAreaGrad)"/>
  <path class="cumCurve" d="${curvePath}" fill="none" stroke="${THEME.cyan}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
  <circle cx="${lastPt[0]}" cy="${lastPt[1]}" r="3.4" fill="${THEME.cyan}" filter="url(#softGlow)"/>
  <circle cx="${lastPt[0]}" cy="${lastPt[1]}" r="3.4" fill="none" stroke="${THEME.cyan}" stroke-width="1.1">
    <animate attributeName="r" values="3.4;11" dur="2.2s" repeatCount="indefinite"/>
    <animate attributeName="opacity" values="0.85;0" dur="2.2s" repeatCount="indefinite"/>
  </circle>
</g>

<!-- Right Panel: Weekday Shipping DNA -->
<g>
  <rect x="564" y="96" width="292" height="258" rx="8" fill="${THEME.panel}" stroke="${THEME.border}"/>
  <text x="584" y="120" font-family="${THEME.mono}" font-size="8.2" letter-spacing="1.4" fill="${THEME.amber}">WEEKDAY DNA</text>
  <text x="838" y="120" text-anchor="end" font-family="${THEME.mono}" font-size="7.4" fill="${THEME.amberBright}">PEAK: ${WEEKDAYS[topWdIdx]}</text>
  <line x1="584" y1="130" x2="838" y2="130" stroke="${THEME.border}"/>

  ${wdBarsMarkup}

  <line x1="584" y1="312" x2="838" y2="312" stroke="${THEME.border}"/>
  <text x="584" y="330" font-family="${THEME.mono}" font-size="7" fill="${THEME.mute}">AVG / ACTIVE DAY</text>
  <text x="584" y="343" font-family="${THEME.mono}" font-size="10" font-weight="700" fill="${THEME.cyan}">${avgActive} commits</text>
  <text x="838" y="330" text-anchor="end" font-family="${THEME.mono}" font-size="7" fill="${THEME.mute}">WEEKEND SHARE</text>
  <text x="838" y="343" text-anchor="end" font-family="${THEME.mono}" font-size="10" font-weight="700" fill="${THEME.violet}">${weekendShare}%</text>
</g>

</svg>`;
}
