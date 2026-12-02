import { THEME } from './config.mjs';
import { levelFor } from './github.mjs';
import { addDays, daysBetween, esc, monthShort, shortDate, svgFrameOpen, weekdayOf } from './svg-utils.mjs';

// 3-face shaded palettes for isometric voxel levels 0..4
const VOXEL_PALETTE = [
  { top: '#131c29', left: '#0e1520', right: '#090e16', stroke: '#1b2638' },
  { top: '#164e63', left: '#0e3a4b', right: '#082633', stroke: '#155e75' },
  { top: '#0891b2', left: '#0e7490', right: '#155e75', stroke: '#22d3ee' },
  { top: '#22d3ee', left: '#06b6d4', right: '#0891b2', stroke: '#67e8f9' },
  { top: '#fbbf24', left: '#f59e0b', right: '#b45309', stroke: '#fde68a' },
];

function r1(n) {
  return Number(n.toFixed(1));
}

function drawVoxel(cx, cy, dx, dy, h, pal, isPeak) {
  const topY = r1(cy - h);
  const xL = r1(cx - dx);
  const xR = r1(cx + dx);
  const yT = r1(topY - dy);
  const yB = r1(topY + dy);
  const yBase = r1(cy + dy);
  const topFace = `${cx},${yT} ${xR},${topY} ${cx},${yB} ${xL},${topY}`;
  const leftFace = `${xL},${topY} ${cx},${yB} ${cx},${yBase} ${xL},${cy}`;
  const rightFace = `${cx},${yB} ${xR},${topY} ${xR},${cy} ${cx},${yBase}`;

  let markup = `<polygon points="${leftFace}" fill="${pal.left}"/>
<polygon points="${rightFace}" fill="${pal.right}"/>
<polygon points="${topFace}" fill="${pal.top}" stroke="${pal.stroke}" stroke-width="0.45"/>`;

  if (isPeak) {
    const beaconY = r1(topY - 14);
    markup += `<line x1="${cx}" y1="${topY}" x2="${cx}" y2="${beaconY}" stroke="${THEME.amberBright}" stroke-width="1.1" stroke-opacity="0.75"/>
<circle cx="${cx}" cy="${beaconY}" r="2.1" fill="${THEME.amberBright}" filter="url(#softGlow)">
  <animate attributeName="opacity" values="1;0.3;1" dur="2.2s" repeatCount="indefinite"/>
</circle>`;
  }
  return markup;
}

export function renderContributions({ today, days, from, thresholds, stats, streaks }) {
  const width = 880;
  const height = 374;

  const gridStart = addDays(from, -weekdayOf(from));
  const cols = Math.ceil((daysBetween(gridStart, today) + 1) / 7);
  const byDate = new Map(days.map((d) => [d.date, d.count]));

  // Weekly totals for the top-right oscilloscope cadence waveform
  const weeklyTotals = [];
  for (let col = 0; col < cols; col += 1) {
    let sum = 0;
    for (let row = 0; row < 7; row += 1) {
      const date = addDays(gridStart, col * 7 + row);
      if (date >= from && date <= today) sum += byDate.get(date) || 0;
    }
    weeklyTotals.push(sum);
  }
  const maxWeek = Math.max(1, ...weeklyTotals);
  const waveX = 626;
  const waveY = 58;
  const waveW = 222;
  const waveH = 26;
  const wavePoints = weeklyTotals.map((val, idx) => {
    const x = waveX + (idx / Math.max(1, cols - 1)) * waveW;
    const y = waveY + waveH - (val / maxWeek) * (waveH - 4) - 2;
    return [Number(x.toFixed(1)), Number(y.toFixed(1))];
  });
  const wavePath = wavePoints.map((pt, idx) => `${idx === 0 ? 'M' : 'L'}${pt[0]} ${pt[1]}`).join(' ');
  const waveArea = `${wavePath} L${waveX + waveW} ${waveY + waveH} L${waveX} ${waveY + waveH} Z`;
  const lastPt = wavePoints[wavePoints.length - 1] || [waveX + waveW, waveY + waveH];

  // Isometric skyline projection parameters
  const sx = 12.1;
  const sy = 3.15;
  const k = 0.78;
  const dx = Number((sx * k).toFixed(2));
  const dy = Number((sy * k).toFixed(2));
  const originX = Number((440 - ((cols - 7) * sx) / 2).toFixed(1));
  const originY = 148;
  const maxCount = Math.max(1, stats.max);

  let skyline = '';
  let monthMarkers = '';
  let prevMonth = '';

  for (let col = 0; col < cols; col += 1) {
    let colMarkup = '';
    const colDate = addDays(gridStart, col * 7);
    const monthKey = colDate.slice(0, 7);
    if (monthKey !== prevMonth) {
      prevMonth = monthKey;
      if (col > 0 && col < cols - 2) {
        const mx = Number((originX + col * sx + 8).toFixed(1));
        const my = Number((originY + col * sy - 16).toFixed(1));
        monthMarkers += `<text x="${mx}" y="${my}" font-family="${THEME.mono}" font-size="7.2" letter-spacing="0.6" fill="${THEME.mute}">${monthShort(colDate)}</text>`;
      }
    }

    for (let row = 0; row < 7; row += 1) {
      const date = addDays(gridStart, col * 7 + row);
      if (date < from || date > today) continue;
      const count = byDate.get(date) || 0;
      const level = levelFor(count, thresholds);
      const pal = VOXEL_PALETTE[level];
      const cx = Number((originX + (col - row) * sx).toFixed(1));
      const cy = Number((originY + (col + row) * sy).toFixed(1));

      let h = 1.6;
      if (count > 0) {
        const norm = Math.sqrt(count / maxCount);
        h = Number((6 + norm * 38).toFixed(1));
      }
      const isPeak = Boolean(stats.maxDate && date === stats.maxDate && count > 0);
      colMarkup += drawVoxel(cx, cy, dx, dy, h, pal, isPeak);
    }

    const phase = ((col % 14) * 0.22).toFixed(2);
    skyline += `<g opacity="0.96">
  <animate attributeName="opacity" values="0.72;1;0.72" dur="4.2s" begin="${phase}s" repeatCount="indefinite"/>
  ${colMarkup}
</g>\n`;
  }

  const extraDefs = `
  <linearGradient id="waveFill" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0%" stop-color="${THEME.cyan}" stop-opacity="0.28"/>
    <stop offset="100%" stop-color="${THEME.cyan}" stop-opacity="0"/>
  </linearGradient>
  <linearGradient id="beamGrad" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0%" stop-color="${THEME.cyan}" stop-opacity="0"/>
    <stop offset="50%" stop-color="${THEME.cyan}" stop-opacity="0.14"/>
    <stop offset="100%" stop-color="${THEME.cyan}" stop-opacity="0"/>
  </linearGradient>
  <clipPath id="skyClip">
    <rect x="24" y="102" width="832" height="238" rx="6"/>
  </clipPath>`;

  const extraCss = `
  @keyframes drawWave { 0% { stroke-dashoffset: 600; } 100% { stroke-dashoffset: 0; } }
  @keyframes beamSweep { 0% { transform: translateX(-160px); } 100% { transform: translateX(960px); } }
  .waveLine { stroke-dasharray: 600; stroke-dashoffset: 600; animation: drawWave 2.6s ease-out forwards; }
  .beam { animation: beamSweep 7s ease-in-out infinite; }`;

  const kpis = [
    { x: 32, val: stats.total, label: '12M COMMITS', color: THEME.ink },
    { x: 184, val: stats.activeDays, label: 'ACTIVE DAYS', color: THEME.ink },
    { x: 332, val: `${streaks.current}d`, label: 'CURRENT STREAK', color: THEME.amber },
    { x: 478, val: `${streaks.longest}d`, label: 'BEST STREAK', color: THEME.cyan },
  ];

  const kpiMarkup = kpis
    .map(
      (kItem) => `<text x="${kItem.x}" y="82" font-family="${THEME.sans}" font-size="25" font-weight="700" fill="${kItem.color}">${esc(kItem.val)}</text>
<text x="${kItem.x + String(kItem.val).length * 14 + 8}" y="82" font-family="${THEME.mono}" font-size="7.8" letter-spacing="0.8" fill="${THEME.mute}">${kItem.label}</text>`
    )
    .join('\n');

  const legendItems = ['IDLE', 'LOW', 'MED', 'HIGH', 'PEAK'].map((label, idx) => {
    const lx = 74 + idx * 60;
    return `<rect x="${lx}" y="350" width="9" height="9" rx="2" fill="${VOXEL_PALETTE[idx].top}"/>
<text x="${lx + 14}" y="357.5" font-family="${THEME.mono}" font-size="7.5" fill="${THEME.mute}">${label}</text>`;
  });

  const peakText = stats.maxDate ? `PEAK ${stats.max} ON ${shortDate(stats.maxDate)}` : 'NO RECORDED PEAK';
  const rangeLabel = `${shortDate(from)} → ${shortDate(today)}`;

  return `${svgFrameOpen(
    width,
    height,
    `Contribution skyline — ${stats.total} contributions in 12 months`,
    `Isometric 3D skyline of ${stats.total} contributions across ${stats.activeDays} active days.`,
    extraDefs,
    extraCss
  )}

<text x="32" y="38" font-family="${THEME.mono}" font-size="9" letter-spacing="2" fill="${THEME.cyan}">02 // CONTRIBUTION SKYLINE</text>
<text x="848" y="38" text-anchor="end" font-family="${THEME.mono}" font-size="8" letter-spacing="0.8" fill="${THEME.mute}">${rangeLabel}</text>
<line x1="32" y1="48" x2="848" y2="48" stroke="${THEME.border}"/>

${kpiMarkup}

<!-- Weekly Cadence Oscilloscope -->
<g>
  <text x="626" y="56" font-family="${THEME.mono}" font-size="7" letter-spacing="1" fill="${THEME.mute}">WEEKLY VELOCITY</text>
  <path d="${waveArea}" fill="url(#waveFill)"/>
  <path class="waveLine" d="${wavePath}" fill="none" stroke="${THEME.cyan}" stroke-width="1.5" stroke-linecap="round"/>
  <circle cx="${lastPt[0]}" cy="${lastPt[1]}" r="2.6" fill="${THEME.cyan}" filter="url(#softGlow)">
    <animate attributeName="opacity" values="1;0.3;1" dur="1.6s" repeatCount="indefinite"/>
  </circle>
</g>

<!-- Isometric Skyline Stage -->
<rect x="24" y="102" width="832" height="238" rx="6" fill="${THEME.panel}" fill-opacity="0.72" stroke="${THEME.border}"/>
<g clip-path="url(#skyClip)">
  ${monthMarkers}
  ${skyline}
  <polygon class="beam" points="0,102 95,102 45,340 -50,340" fill="url(#beamGrad)"/>
</g>

<!-- Footer Legend -->
<text x="32" y="357.5" font-family="${THEME.mono}" font-size="7.5" letter-spacing="0.8" fill="${THEME.faint}">DEPTH</text>
${legendItems.join('\n')}
<text x="848" y="357.5" text-anchor="end" font-family="${THEME.mono}" font-size="7.5" letter-spacing="0.6" fill="${THEME.dim}">${esc(peakText)}</text>

</svg>`;
}
