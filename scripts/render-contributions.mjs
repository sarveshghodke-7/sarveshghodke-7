import { THEME } from './config.mjs';
import { esc, monthShort, shortDate, svgFrameOpen } from './svg-utils.mjs';

function r1(n) {
  return Number(n.toFixed(1));
}

function buildSmoothCurve(points) {
  if (!points.length) return '';
  if (points.length === 1) return `M${points[0][0]} ${points[0][1]}`;
  let d = `M${points[0][0]} ${points[0][1]}`;
  for (let i = 0; i < points.length - 1; i += 1) {
    const [x0, y0] = points[i];
    const [x1, y1] = points[i + 1];
    const mx = r1((x0 + x1) / 2);
    d += ` C${mx} ${y0}, ${mx} ${y1}, ${x1} ${y1}`;
  }
  return d;
}

const RIDGE_STROKES = [
  '#4f46e5',
  '#6366f1',
  '#0e7490',
  '#0891b2',
  '#06b6d4',
  '#22d3ee',
  '#38bdf8',
  '#22d3ee',
  '#a78bfa',
  '#22d3ee',
  '#f59e0b',
  '#fbbf24',
];

export function renderContributions({ today, days, from, stats, streaks }) {
  const width = 880;
  const height = 374;

  // Bucket trailing days into the latest 12 calendar months
  const byMonth = new Map();
  for (const day of days) {
    const ym = day.date.slice(0, 7);
    if (!byMonth.has(ym)) byMonth.set(ym, new Array(31).fill(0));
    const dom = Number(day.date.slice(8, 10)) - 1;
    if (dom >= 0 && dom < 31) byMonth.get(ym)[dom] = day.count;
  }
  const monthEntries = [...byMonth.entries()].sort((a, b) => a[0].localeCompare(b[0])).slice(-12);
  const maxDaily = Math.max(1, stats.max);

  const stageX = 24;
  const stageY = 96;
  const stageW = 832;
  const stageH = 258;
  const plotLeft = 104;
  const plotRight = 836;
  const plotW = plotRight - plotLeft;
  const baseStartY = 144;
  const rowStep = 16.5;
  const maxPeakH = 44;

  let ridgesMarkup = '';
  let peakBeacon = '';
  let maxRidgeY = Infinity;
  let maxRidgeX = plotLeft;

  monthEntries.forEach(([ym, counts], idx) => {
    const baseY = r1(baseStartY + idx * rowStep);
    const monthTotal = counts.reduce((s, c) => s + c, 0);
    const stroke = RIDGE_STROKES[idx % RIDGE_STROKES.length];
    const isHotMonth = monthTotal >= 30;
    const lineColor = isHotMonth && idx >= 8 ? THEME.amberBright : stroke;

    // Gentle local smoothing so peaks form clean alpine ridges while preserving true maxima
    const pts = counts.map((count, dIdx) => {
      const prev = counts[Math.max(0, dIdx - 1)] || 0;
      const next = counts[Math.min(30, dIdx + 1)] || 0;
      const blended = count > 0 ? count : (prev + next) * 0.14;
      const norm = blended > 0 ? Math.sqrt(blended / maxDaily) : 0;
      const x = r1(plotLeft + (dIdx / 30) * plotW);
      const y = r1(baseY - norm * maxPeakH);
      if (count === maxDaily && count > 0 && y < maxRidgeY) {
        maxRidgeY = y;
        maxRidgeX = x;
      }
      return [x, y];
    });

    const curve = buildSmoothCurve(pts);
    const occludePoly = `${curve} L${plotRight} ${stageY + stageH} L${plotLeft} ${stageY + stageH} Z`;
    const delay = (idx * 0.09).toFixed(2);
    const label = monthShort(`${ym}-01`);

    ridgesMarkup += `<g>
  <path d="${occludePoly}" fill="#080c12" fill-opacity="0.96"/>
  <path d="${curve} L${plotRight} ${baseY} L${plotLeft} ${baseY} Z" fill="${lineColor}" fill-opacity="0.08"/>
  <path class="ridgeLine" d="${curve}" fill="none" stroke="${lineColor}" stroke-width="${isHotMonth ? '1.65' : '1.2'}" stroke-opacity="0.92" style="animation-delay:${delay}s"/>
  <text x="40" y="${r1(baseY + 2)}" font-family="${THEME.mono}" font-size="7.4" font-weight="${isHotMonth ? '700' : '400'}" fill="${
      isHotMonth ? THEME.ink : THEME.mute
    }">${label}</text>
  <text x="92" y="${r1(baseY + 2)}" text-anchor="end" font-family="${THEME.mono}" font-size="7" fill="${
      isHotMonth ? lineColor : THEME.faint
    }">${monthTotal > 0 ? monthTotal : '·'}</text>
</g>\n`;
  });

  if (stats.maxDate && maxRidgeY < Infinity) {
    peakBeacon = `<g>
  <line x1="${maxRidgeX}" y1="${maxRidgeY}" x2="${maxRidgeX}" y2="${r1(maxRidgeY - 16)}" stroke="${THEME.amberBright}" stroke-width="1" stroke-dasharray="2 2"/>
  <circle cx="${maxRidgeX}" cy="${r1(maxRidgeY - 16)}" r="3" fill="${THEME.amberBright}" filter="url(#softGlow)">
    <animate attributeName="opacity" values="1;0.3;1" dur="1.8s" repeatCount="indefinite"/>
  </circle>
  <text x="${r1(Math.min(760, maxRidgeX + 7))}" y="${r1(maxRidgeY - 13)}" font-family="${THEME.mono}" font-size="7" fill="${THEME.amberBright}">PEAK ${stats.max}</text>
</g>`;
  }

  // Day-of-month ticks along bottom of stage
  const dayTicks = [1, 5, 10, 15, 20, 25, 30]
    .map((d) => {
      const tx = r1(plotLeft + ((d - 1) / 30) * plotW);
      return `<text x="${tx}" y="346" text-anchor="middle" font-family="${THEME.mono}" font-size="7" fill="${THEME.faint}">D${String(d).padStart(2, '0')}</text>`;
    })
    .join('\n');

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

  const extraDefs = `
  <clipPath id="terrainClip">
    <rect x="${stageX}" y="${stageY}" width="${stageW}" height="${stageH}" rx="8"/>
  </clipPath>
  <linearGradient id="scanLaser" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0%" stop-color="${THEME.cyan}" stop-opacity="0"/>
    <stop offset="50%" stop-color="${THEME.cyan}" stop-opacity="0.22"/>
    <stop offset="100%" stop-color="${THEME.cyan}" stop-opacity="0"/>
  </linearGradient>`;

  const extraCss = `
  @keyframes drawRidge { 0% { stroke-dashoffset: 1100; } 100% { stroke-dashoffset: 0; } }
  @keyframes laserGlide { 0% { transform: translateX(60px); } 100% { transform: translateX(850px); } }
  .ridgeLine { stroke-dasharray: 1100; stroke-dashoffset: 1100; animation: drawRidge 1.8s ease-out forwards; }
  .laser { animation: laserGlide 7.2s ease-in-out infinite; }`;

  const peakLabel = stats.maxDate ? `PEAK ${stats.max} ON ${shortDate(stats.maxDate)}` : 'NO RECORDED PEAK';
  const rangeLabel = `${shortDate(from)} → ${shortDate(today)}`;

  return `${svgFrameOpen(
    width,
    height,
    `Commit topography — ${stats.total} contributions in 12 months`,
    `12-month stacked topographic ridgeline of ${stats.total} contributions across ${stats.activeDays} active days.`,
    extraDefs,
    extraCss
  )}

<text x="32" y="38" font-family="${THEME.mono}" font-size="9" letter-spacing="2" fill="${THEME.cyan}">02 // COMMIT TOPOGRAPHY</text>
<text x="848" y="38" text-anchor="end" font-family="${THEME.mono}" font-size="8" letter-spacing="0.8" fill="${THEME.mute}">${rangeLabel}</text>
<line x1="32" y1="48" x2="848" y2="48" stroke="${THEME.border}"/>

${kpiMarkup}
<circle cx="${r1(848 - peakLabel.length * 5.3 - 10)}" cy="74" r="2.8" fill="${THEME.amberBright}">
  <animate attributeName="opacity" values="1;0.3;1" dur="2s" repeatCount="indefinite"/>
</circle>
<text x="848" y="78" text-anchor="end" font-family="${THEME.mono}" font-size="8" letter-spacing="0.6" fill="${THEME.dim}">${esc(peakLabel)}</text>

<!-- Terrain Stage -->
<rect x="${stageX}" y="${stageY}" width="${stageW}" height="${stageH}" rx="8" fill="${THEME.panel}" stroke="${THEME.border}"/>
<g clip-path="url(#terrainClip)">
  ${ridgesMarkup}
  ${peakBeacon}
  <g class="laser">
    <rect x="-24" y="${stageY}" width="48" height="${stageH}" fill="url(#scanLaser)"/>
    <line x1="0" y1="${stageY}" x2="0" y2="${stageY + stageH}" stroke="${THEME.cyan}" stroke-width="0.9" stroke-opacity="0.45"/>
  </g>
  <line x1="${plotLeft}" y1="335" x2="${plotRight}" y2="335" stroke="${THEME.border}"/>
  ${dayTicks}
</g>

</svg>`;
}
