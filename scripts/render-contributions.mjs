import { THEME } from './config.mjs';
import { levelFor } from './github.mjs';
import { addDays, daysBetween, esc, monthShort, shortDate, svgFrameOpen, weekdayOf } from './svg-utils.mjs';

const LEVEL_COLORS = ['#111926', '#155e75', '#0891b2', '#22d3ee', '#fbbf24'];

function r1(n) {
  return Number(n.toFixed(1));
}

function polar(cx, cy, radius, deg) {
  const rad = ((deg - 90) * Math.PI) / 180;
  return [r1(cx + radius * Math.cos(rad)), r1(cy + radius * Math.sin(rad))];
}

function arcSectorPath(cx, cy, rIn, rOut, aStart, aEnd) {
  const [x1, y1] = polar(cx, cy, rOut, aStart);
  const [x2, y2] = polar(cx, cy, rOut, aEnd);
  const [x3, y3] = polar(cx, cy, rIn, aEnd);
  const [x4, y4] = polar(cx, cy, rIn, aStart);
  return `M${x1} ${y1} A${rOut} ${rOut} 0 0 1 ${x2} ${y2} L${x3} ${y3} A${rIn} ${rIn} 0 0 0 ${x4} ${y4} Z`;
}

function wedgePath(cx, cy, rIn, rOut, aStart, aEnd) {
  return arcSectorPath(cx, cy, rIn, rOut, aStart, aEnd);
}

export function renderContributions({ today, days, from, thresholds, stats, streaks }) {
  const width = 880;
  const height = 374;

  const gridStart = addDays(from, -weekdayOf(from));
  const cols = Math.ceil((daysBetween(gridStart, today) + 1) / 7);
  const byDate = new Map(days.map((d) => [d.date, d.count]));

  // Left: Polar Radar Wheel centered at (200, 218)
  const cx = 200;
  const cy = 218;
  const rInnerBase = 42;
  const ringPitch = 10.2;
  const ringThickness = 8.0;
  const angleStep = 360 / cols;
  const anglePad = 0.85;

  let ringGuides = '';
  for (let ring = 0; ring <= 7; ring += 1) {
    const r = rInnerBase + ring * ringPitch - 1.1;
    ringGuides += `<circle cx="${cx}" cy="${cy}" r="${r1(r)}" fill="none" stroke="${THEME.border}" stroke-width="0.6" stroke-opacity="0.55"/>\n`;
  }

  let radarCells = '';
  let monthTicks = '';
  let peakBeacon = '';
  let prevMonth = '';

  for (let col = 0; col < cols; col += 1) {
    const aStart = col * angleStep + anglePad * 0.5;
    const aEnd = (col + 1) * angleStep - anglePad * 0.5;
    const colMidAngle = col * angleStep + angleStep * 0.5;
    const rawColDate = addDays(gridStart, col * 7);
    const colDate = rawColDate < from ? from : rawColDate;
    const monthKey = colDate.slice(0, 7);

    if (monthKey !== prevMonth) {
      prevMonth = monthKey;
      const [sx1, sy1] = polar(cx, cy, rInnerBase - 2, col * angleStep);
      const [sx2, sy2] = polar(cx, cy, rInnerBase + 7 * ringPitch + 2, col * angleStep);
      monthTicks += `<line x1="${sx1}" y1="${sy1}" x2="${sx2}" y2="${sy2}" stroke="${THEME.borderHi}" stroke-width="0.7" stroke-opacity="0.7"/>\n`;

      if (col < cols - 2) {
        const [lx, ly] = polar(cx, cy, rInnerBase + 7 * ringPitch + 12, colMidAngle);
        monthTicks += `<text x="${lx}" y="${r1(ly + 2.5)}" text-anchor="middle" font-family="${THEME.mono}" font-size="6.8" letter-spacing="0.5" fill="${THEME.mute}">${monthShort(colDate)}</text>\n`;
      }
    }

    for (let row = 0; row < 7; row += 1) {
      const date = addDays(gridStart, col * 7 + row);
      if (date < from || date > today) continue;
      const count = byDate.get(date) || 0;
      const level = levelFor(count, thresholds);
      const rIn = rInnerBase + row * ringPitch;
      const rOut = rIn + ringThickness;
      const d = arcSectorPath(cx, cy, rIn, rOut, aStart, aEnd);
      const isPeak = Boolean(stats.maxDate && date === stats.maxDate && count > 0);
      const fill = LEVEL_COLORS[level];

      radarCells += `<path d="${d}" fill="${fill}"${level > 0 ? ' fill-opacity="0.95"' : ' fill-opacity="0.85"'}${
        level >= 3 ? ` stroke="${fill}" stroke-width="0.35"` : ''
      }/>`;

      if (isPeak) {
        const [bx, by] = polar(cx, cy, rInnerBase + 7 * ringPitch + 3, colMidAngle);
        peakBeacon = `<circle cx="${bx}" cy="${by}" r="3" fill="${THEME.amberBright}" filter="url(#softGlow)">
  <animate attributeName="r" values="2.5;4.5;2.5" dur="1.8s" repeatCount="indefinite"/>
  <animate attributeName="opacity" values="1;0.45;1" dur="1.8s" repeatCount="indefinite"/>
</circle>`;
      }
    }
  }

  // Monthly totals for the right-side velocity bar chart (last 12 calendar months in window)
  const monthlyMap = new Map();
  for (const d of days) {
    const key = d.date.slice(0, 7);
    monthlyMap.set(key, (monthlyMap.get(key) || 0) + d.count);
  }
  const monthlyEntries = [...monthlyMap.entries()].sort((a, b) => a[0].localeCompare(b[0])).slice(-12);
  const maxMonthVal = Math.max(1, ...monthlyEntries.map((m) => m[1]));
  const avgMonthVal = monthlyEntries.reduce((s, m) => s + m[1], 0) / Math.max(1, monthlyEntries.length);

  const chartX = 414;
  const chartY = 170;
  const chartW = 422;
  const chartH = 92;
  const barSlot = chartW / Math.max(1, monthlyEntries.length);
  const barW = Math.min(22, Math.floor(barSlot * 0.58));

  const avgY = r1(chartY + chartH - (avgMonthVal / maxMonthVal) * chartH);

  const monthBars = monthlyEntries
    .map(([ym, total], idx) => {
      const bx = r1(chartX + idx * barSlot + (barSlot - barW) / 2);
      const bh = total > 0 ? Math.max(4, r1((total / maxMonthVal) * chartH)) : 2;
      const by = r1(chartY + chartH - bh);
      const isTopMonth = total === maxMonthVal && total > 0;
      const barColor = isTopMonth ? THEME.amber : total >= avgMonthVal ? THEME.cyan : '#1e5f74';
      const delay = (idx * 0.07).toFixed(2);
      const label = monthShort(`${ym}-01`);

      return `<g>
  <rect x="${bx}" y="${chartY}" width="${barW}" height="${chartH}" rx="2.5" fill="${THEME.panelAlt}" fill-opacity="0.5"/>
  <rect x="${bx}" y="${chartY + chartH}" width="${barW}" height="0" rx="2.5" fill="${barColor}">
    <animate attributeName="y" from="${chartY + chartH}" to="${by}" dur="0.9s" begin="${delay}s" fill="freeze"/>
    <animate attributeName="height" from="0" to="${bh}" dur="0.9s" begin="${delay}s" fill="freeze"/>
  </rect>
  ${
    total > 0
      ? `<text x="${r1(bx + barW / 2)}" y="${r1(by - 5)}" text-anchor="middle" font-family="${THEME.mono}" font-size="6.8" fill="${
          isTopMonth ? THEME.amberBright : THEME.dim
        }">${total}</text>`
      : ''
  }
  <text x="${r1(bx + barW / 2)}" y="${chartY + chartH + 14}" text-anchor="middle" font-family="${THEME.mono}" font-size="7.2" fill="${THEME.mute}">${label}</text>
</g>`;
    })
    .join('\n');

  // Right Top KPIs (4 tiles across x = 394..856 -> width 462)
  const kpis = [
    { val: stats.total, label: '12M COMMITS', color: THEME.cyan },
    { val: stats.activeDays, label: 'ACTIVE DAYS', color: THEME.ink },
    { val: `${streaks.current}d`, label: 'STREAK', color: THEME.amber },
    { val: `${streaks.longest}d`, label: 'BEST STREAK', color: THEME.violet },
  ];
  const kpiMarkup = kpis
    .map((k, idx) => {
      const kx = 394 + idx * 118;
      const kw = 108;
      return `<g>
  <rect x="${kx}" y="60" width="${kw}" height="64" rx="6" fill="${THEME.panel}" stroke="${THEME.border}"/>
  <rect x="${kx}" y="60" width="${kw}" height="2" rx="1" fill="${k.color}" fill-opacity="0.8"/>
  <text x="${kx + 12}" y="92" font-family="${THEME.sans}" font-size="22" font-weight="700" fill="${k.color === THEME.ink ? THEME.ink : k.color}">${esc(k.val)}</text>
  <text x="${kx + 12}" y="110" font-family="${THEME.mono}" font-size="7.2" letter-spacing="0.8" fill="${THEME.mute}">${k.label}</text>
</g>`;
    })
    .join('\n');

  // Bottom Legend
  const legendSquares = LEVEL_COLORS.map((c, idx) => {
    const lx = 708 + idx * 16;
    return `<rect x="${lx}" y="325" width="10" height="10" rx="2" fill="${c}"/>`;
  }).join('\n');

  const extraDefs = `
  <linearGradient id="radarSweepGrad" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0%" stop-color="${THEME.cyan}" stop-opacity="0.34"/>
    <stop offset="100%" stop-color="${THEME.cyan}" stop-opacity="0"/>
  </linearGradient>`;

  const sweepWedge = wedgePath(cx, cy, 42, rInnerBase + 7 * ringPitch + 4, 0, 32);
  const peakText = stats.maxDate ? `${stats.max} COMMITS ON ${shortDate(stats.maxDate)}` : 'NO RECORDED PEAK';
  const rangeLabel = `${shortDate(from)} → ${shortDate(today)}`;

  return `${svgFrameOpen(
    width,
    height,
    `Orbital contribution radar — ${stats.total} contributions in 12 months`,
    `Polar 365-day radar and monthly velocity breakdown of ${stats.total} contributions.`,
    extraDefs
  )}

<text x="32" y="38" font-family="${THEME.mono}" font-size="9" letter-spacing="2" fill="${THEME.cyan}">02 // ORBITAL CONTRIBUTION RADAR</text>
<text x="848" y="38" text-anchor="end" font-family="${THEME.mono}" font-size="8" letter-spacing="0.8" fill="${THEME.mute}">${rangeLabel}</text>
<line x1="32" y1="48" x2="848" y2="48" stroke="${THEME.border}"/>

<!-- Left Panel: 365-Day Polar Radar Wheel -->
<g>
  <rect x="24" y="60" width="352" height="296" rx="8" fill="${THEME.panel}" stroke="${THEME.border}"/>
  <text x="40" y="79" font-family="${THEME.mono}" font-size="7.2" letter-spacing="1.2" fill="${THEME.mute}">365D POLAR MATRIX</text>
  <text x="360" y="79" text-anchor="end" font-family="${THEME.mono}" font-size="7.2" fill="${THEME.cyan}">SUN → SAT RINGS</text>

  ${ringGuides}
  ${monthTicks}
  ${radarCells}
  ${peakBeacon}

  <!-- Rotating Radar Sweep Wedge -->
  <g>
    <path d="${sweepWedge}" fill="url(#radarSweepGrad)"/>
    <line x1="${cx}" y1="${cy - 42}" x2="${cx}" y2="${cy - (rInnerBase + 7 * ringPitch + 4)}" stroke="${THEME.cyan}" stroke-width="1.2" stroke-opacity="0.8"/>
    <animateTransform attributeName="transform" type="rotate" from="0 ${cx} ${cy}" to="360 ${cx} ${cy}" dur="8.5s" repeatCount="indefinite"/>
  </g>

  <!-- Center Core Hub -->
  <circle cx="${cx}" cy="${cy}" r="35" fill="${THEME.bg}" stroke="${THEME.borderHi}"/>
  <circle cx="${cx}" cy="${cy}" r="31" fill="none" stroke="${THEME.cyan}" stroke-width="1" stroke-dasharray="6 4 2 4" stroke-opacity="0.65">
    <animateTransform attributeName="transform" type="rotate" from="360 ${cx} ${cy}" to="0 ${cx} ${cy}" dur="16s" repeatCount="indefinite"/>
  </circle>
  <text x="${cx}" y="${cy + 4}" text-anchor="middle" font-family="${THEME.sans}" font-size="19" font-weight="700" fill="${THEME.ink}">${stats.total}</text>
  <text x="${cx}" y="${cy + 16}" text-anchor="middle" font-family="${THEME.mono}" font-size="6.6" letter-spacing="1.2" fill="${THEME.cyan}">COMMITS</text>
</g>

<!-- Right Top: 4 KPI Bento Tiles -->
${kpiMarkup}

<!-- Right Middle: Monthly Velocity Chart -->
<g>
  <rect x="394" y="136" width="462" height="156" rx="8" fill="${THEME.panel}" stroke="${THEME.border}"/>
  <text x="414" y="156" font-family="${THEME.mono}" font-size="7.8" letter-spacing="1.4" fill="${THEME.amber}">MONTHLY VELOCITY</text>
  <text x="836" y="156" text-anchor="end" font-family="${THEME.mono}" font-size="7.2" fill="${THEME.mute}">AVG ${Math.round(avgMonthVal)} / MO</text>
  <line x1="414" y1="${avgY}" x2="836" y2="${avgY}" stroke="${THEME.borderHi}" stroke-width="0.9" stroke-dasharray="3 3"/>
  ${monthBars}
</g>

<!-- Right Bottom: Peak & Legend Strip -->
<g>
  <rect x="394" y="304" width="462" height="52" rx="8" fill="${THEME.panel}" stroke="${THEME.border}"/>
  <circle cx="414" cy="330" r="3" fill="${THEME.amberBright}">
    <animate attributeName="opacity" values="1;0.3;1" dur="2s" repeatCount="indefinite"/>
  </circle>
  <text x="424" y="325" font-family="${THEME.mono}" font-size="7" letter-spacing="1" fill="${THEME.mute}">PEAK OUTPUT DAY</text>
  <text x="424" y="339" font-family="${THEME.mono}" font-size="8.6" font-weight="600" fill="${THEME.ink}">${esc(peakText)}</text>

  <text x="698" y="333.5" text-anchor="end" font-family="${THEME.mono}" font-size="7" fill="${THEME.mute}">LESS</text>
  ${legendSquares}
  <text x="794" y="333.5" font-family="${THEME.mono}" font-size="7" fill="${THEME.mute}">MORE</text>
</g>

</svg>`;
}
