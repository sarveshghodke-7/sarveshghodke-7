import { THEME } from './config.mjs';
import { levelFor } from './github.mjs';
import { addDays, daysBetween, esc, monthShort, shortDate, svgFrameOpen, weekdayOf } from './svg-utils.mjs';

const LED_COLORS = ['#111824', '#155e75', '#0891b2', '#22d3ee', '#fbbf24'];

function r1(n) {
  return Number(n.toFixed(1));
}

export function renderContributions({ today, days, from, thresholds, stats, streaks }) {
  const width = 880;
  const height = 374;

  const gridStart = addDays(from, -weekdayOf(from));
  const cols = Math.ceil((daysBetween(gridStart, today) + 1) / 7);
  const byDate = new Map(days.map((d) => [d.date, d.count]));

  // Identify exact dates in the current active streak
  const streakDates = new Set();
  if (streaks.current > 0) {
    let cursor = today;
    if ((byDate.get(cursor) || 0) === 0) cursor = addDays(cursor, -1);
    for (let i = 0; i < streaks.current; i += 1) {
      streakDates.add(cursor);
      cursor = addDays(cursor, -1);
    }
  }

  const cell = 11.4;
  const gap = 3.2;
  const pitch = cell + gap;
  const gridX = 64;
  const gridY = 126;

  let monthLabels = '';
  let prevMonth = '';
  let columnsMarkup = '';
  const weeklySums = [];

  for (let col = 0; col < cols; col += 1) {
    const rawColDate = addDays(gridStart, col * 7);
    const colDate = rawColDate < from ? from : rawColDate;
    const monthKey = colDate.slice(0, 7);
    if (monthKey !== prevMonth) {
      prevMonth = monthKey;
      if (col < cols - 2) {
        monthLabels += `<text x="${r1(gridX + col * pitch)}" y="${gridY - 9}" font-family="${THEME.mono}" font-size="7.4" letter-spacing="0.6" fill="${THEME.mute}">${monthShort(colDate)}</text>`;
      }
    }

    let colCells = '';
    let weekSum = 0;
    for (let row = 0; row < 7; row += 1) {
      const date = addDays(gridStart, col * 7 + row);
      if (date < from || date > today) continue;
      const count = byDate.get(date) || 0;
      weekSum += count;
      const level = levelFor(count, thresholds);
      const x = r1(gridX + col * pitch);
      const y = r1(gridY + row * pitch);
      const fill = LED_COLORS[level];
      const inStreak = streakDates.has(date);

      colCells += `<rect x="${x}" y="${y}" width="${cell}" height="${cell}" rx="2.3" fill="${fill}" stroke="${
        inStreak ? THEME.amberBright : level === 0 ? '#1b2535' : fill
      }" stroke-width="${inStreak ? '1.15' : '0.45'}"${level === 4 ? ' filter="url(#softGlow)"' : ''}/>`;

      if (level > 0) {
        colCells += `<line x1="${r1(x + 2)}" y1="${r1(y + 1.5)}" x2="${r1(x + cell - 2)}" y2="${r1(y + 1.5)}" stroke="#ffffff" stroke-opacity="${
          level >= 3 ? '0.42' : '0.2'
        }" stroke-width="0.9" stroke-linecap="round"/>`;
      }
    }
    weeklySums.push({ col, sum: weekSum });

    const phase = ((col % 22) * 0.14).toFixed(2);
    columnsMarkup += `<g>
  <animate attributeName="opacity" values="0.78;1;0.78" dur="3.8s" begin="${phase}s" repeatCount="indefinite"/>
  ${colCells}
</g>\n`;
  }

  const weekdayLabels = ['', 'MON', '', 'WED', '', 'FRI', '']
    .map((label, row) =>
      label
        ? `<text x="${gridX - 10}" y="${r1(gridY + row * pitch + 9)}" text-anchor="end" font-family="${THEME.mono}" font-size="7.2" letter-spacing="0.5" fill="${THEME.mute}">${label}</text>`
        : ''
    )
    .join('\n');

  // PCB Circuit Highway below the LED matrix connecting top sprint weeks into a bottom Telemetry Bus
  const busY = 294;
  const busStartX = gridX;
  const busEndX = r1(gridX + (cols - 1) * pitch + cell);
  const gridBottom = r1(gridY + 7 * pitch - gap);
  const topSprintWeeks = [...weeklySums]
    .filter((w) => w.sum > 0)
    .sort((a, b) => b.sum - a.sum)
    .slice(0, 5)
    .sort((a, b) => a.col - b.col);

  let traceDefs = '';
  let traceLines = '';
  let tracePackets = '';

  topSprintWeeks.forEach((w, idx) => {
    const cx = r1(gridX + w.col * pitch + cell / 2);
    const kneeY = r1(gridBottom + 16 + (idx % 3) * 9);
    const targetX = cx > busEndX - 170 ? r1(cx - 44 - idx * 8) : r1(cx + 32);
    const d = `M${cx} ${gridBottom + 4} V${kneeY} L${targetX} ${busY}`;
    const isMaxWeek = w.sum === Math.max(...topSprintWeeks.map((x) => x.sum));
    const color = isMaxWeek ? THEME.amberBright : THEME.cyan;
    const dur = (2.4 + idx * 0.35).toFixed(2);

    traceDefs += `<path id="pcbTrace${idx}" d="${d}" fill="none"/>\n`;
    traceLines += `<circle cx="${cx}" cy="${gridBottom + 4}" r="2.2" fill="${color}"/>
<path d="${d}" fill="none" stroke="${THEME.borderHi}" stroke-width="1.3"/>
<text x="${r1(cx + 5)}" y="${gridBottom + 14}" font-family="${THEME.mono}" font-size="6.4" fill="${color}">${w.sum}</text>\n`;
    tracePackets += `<circle r="2.5" fill="${color}" filter="url(#softGlow)">
  <animateMotion dur="${dur}s" begin="${(idx * 0.4).toFixed(2)}s" repeatCount="indefinite"><mpath href="#pcbTrace${idx}"/></animateMotion>
</circle>\n`;
  });

  // Main horizontal telemetry bus trace
  const mainBusPath = `M${busStartX} ${busY} H${busEndX - 134}`;
  traceDefs += `<path id="pcbMainBus" d="${mainBusPath}" fill="none"/>\n`;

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

  const legendCells = LED_COLORS.map((c, idx) => {
    const lx = 96 + idx * 16;
    return `<rect x="${lx}" y="330" width="10" height="10" rx="2" fill="${c}" stroke="${idx === 0 ? '#1b2535' : c}" stroke-width="0.5"/>`;
  }).join('\n');

  const extraDefs = `
  ${traceDefs}
  <linearGradient id="waveSweep" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0%" stop-color="${THEME.cyan}" stop-opacity="0"/>
    <stop offset="50%" stop-color="${THEME.cyan}" stop-opacity="0.14"/>
    <stop offset="100%" stop-color="${THEME.cyan}" stop-opacity="0"/>
  </linearGradient>
  <clipPath id="ledStageClip">
    <rect x="24" y="96" width="832" height="258" rx="8"/>
  </clipPath>`;

  const extraCss = `
  @keyframes matrixSweep { 0% { transform: translateX(-110px); } 100% { transform: translateX(920px); } }
  .ledSweep { animation: matrixSweep 6.8s ease-in-out infinite; }`;

  return `${svgFrameOpen(
    width,
    height,
    `LED circuit contribution matrix — ${stats.total} contributions in 12 months`,
    `53-week LED matrix with sprint PCB telemetry traces across ${stats.activeDays} active days.`,
    extraDefs,
    extraCss
  )}

<text x="32" y="38" font-family="${THEME.mono}" font-size="9" letter-spacing="2" fill="${THEME.cyan}">02 // LED CIRCUIT MATRIX</text>
<text x="848" y="38" text-anchor="end" font-family="${THEME.mono}" font-size="8" letter-spacing="0.8" fill="${THEME.mute}">${rangeLabel}</text>
<line x1="32" y1="48" x2="848" y2="48" stroke="${THEME.border}"/>

${kpiMarkup}
<circle cx="${r1(848 - peakLabel.length * 5.3 - 10)}" cy="74" r="2.8" fill="${THEME.amberBright}">
  <animate attributeName="opacity" values="1;0.3;1" dur="2s" repeatCount="indefinite"/>
</circle>
<text x="848" y="78" text-anchor="end" font-family="${THEME.mono}" font-size="8" letter-spacing="0.6" fill="${THEME.dim}">${esc(peakLabel)}</text>

<!-- Main LED Matrix & PCB Highway Stage -->
<rect x="24" y="96" width="832" height="258" rx="8" fill="${THEME.panel}" stroke="${THEME.border}"/>
<g clip-path="url(#ledStageClip)">
  ${monthLabels}
  ${weekdayLabels}
  ${columnsMarkup}

  <!-- Subtle left-to-right cyber wave across LED cells -->
  <rect class="ledSweep" x="0" y="${gridY - 4}" width="90" height="${r1(7 * pitch + 4)}" fill="url(#waveSweep)"/>

  <!-- PCB Neural Highway -->
  <line x1="${busStartX}" y1="${busY}" x2="${busEndX - 134}" y2="${busY}" stroke="${THEME.borderHi}" stroke-width="1.6"/>
  ${traceLines}
  ${tracePackets}
  <circle r="2.8" fill="${THEME.cyan}" filter="url(#softGlow)">
    <animateMotion dur="3.6s" repeatCount="indefinite"><mpath href="#pcbMainBus"/></animateMotion>
  </circle>

  <!-- Right Bus Hub Chip -->
  <rect x="${busEndX - 134}" y="${busY - 12}" width="134" height="24" rx="4" fill="${THEME.panelAlt}" stroke="${THEME.amber}" stroke-opacity="0.55"/>
  <circle cx="${busEndX - 122}" cy="${busY}" r="2.6" fill="${THEME.amberBright}">
    <animate attributeName="opacity" values="1;0.3;1" dur="1.8s" repeatCount="indefinite"/>
  </circle>
  <text x="${busEndX - 113}" y="${busY + 3}" font-family="${THEME.mono}" font-size="7.4" font-weight="700" letter-spacing="0.8" fill="${THEME.ink}">STREAK: ${streaks.current}D ACTIVE</text>

  <!-- Bottom Legend -->
  <text x="64" y="338" font-family="${THEME.mono}" font-size="7" fill="${THEME.mute}">LESS</text>
  ${legendCells}
  <text x="184" y="338" font-family="${THEME.mono}" font-size="7" fill="${THEME.mute}">MORE</text>
  <rect x="234" y="330" width="10" height="10" rx="2" fill="none" stroke="${THEME.amberBright}" stroke-width="1.15"/>
  <text x="250" y="338" font-family="${THEME.mono}" font-size="7" fill="${THEME.dim}">ACTIVE STREAK CELL</text>
  <text x="${busEndX}" y="338" text-anchor="end" font-family="${THEME.mono}" font-size="7" fill="${THEME.faint}">SPRINT NODES CONNECTED TO TELEMETRY BUS</text>
</g>

</svg>`;
}
