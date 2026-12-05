import { THEME } from './config.mjs';
import { levelFor } from './github.mjs';
import { addDays, daysBetween, esc, monthShort, shortDate, svgFrameOpen, weekdayOf } from './svg-utils.mjs';

const PHOSPHOR_LEVELS = ['#0e1722', '#065f46', '#10b981', '#22d3ee', '#fbbf24'];

function r1(n) {
  return Number(n.toFixed(1));
}

export function renderContributions({ today, days, from, thresholds, stats, streaks }) {
  const width = 880;
  const height = 374;

  const gridStart = addDays(from, -weekdayOf(from));
  const cols = Math.ceil((daysBetween(gridStart, today) + 1) / 7);
  const byDate = new Map(days.map((d) => [d.date, d.count]));

  const cellW = 10.6;
  const cellH = 12.6;
  const colPitch = 14.6;
  const rowPitch = 16.0;
  const gridX = 64;
  const gridY = 132;
  const gridH = r1(7 * rowPitch - (rowPitch - cellH));

  // Precompute weekly totals for spectrum bars & cascade intensity
  const weekTotals = [];
  for (let col = 0; col < cols; col += 1) {
    let sum = 0;
    for (let row = 0; row < 7; row += 1) {
      const date = addDays(gridStart, col * 7 + row);
      if (date >= from && date <= today) sum += byDate.get(date) || 0;
    }
    weekTotals.push(sum);
  }
  const maxWeek = Math.max(1, ...weekTotals);
  const activeWeeks = weekTotals.filter((s) => s > 0).length;

  let monthLabels = '';
  let prevMonth = '';
  let cellsMarkup = '';
  let cascadesMarkup = '';
  let spectrumMarkup = '';

  const specBaseY = 304;
  const specMaxH = 38;

  for (let col = 0; col < cols; col += 1) {
    const rawColDate = addDays(gridStart, col * 7);
    const colDate = rawColDate < from ? from : rawColDate;
    const monthKey = colDate.slice(0, 7);
    if (monthKey !== prevMonth) {
      prevMonth = monthKey;
      if (col < cols - 2) {
        monthLabels += `<text x="${r1(gridX + col * colPitch)}" y="${gridY - 10}" font-family="${THEME.mono}" font-size="7.4" letter-spacing="0.6" fill="${THEME.mute}">${monthShort(colDate)}</text>`;
      }
    }

    const x = r1(gridX + col * colPitch);
    const weekSum = weekTotals[col];

    // Faint vertical data rail for active weeks
    if (weekSum > 0) {
      cascadesMarkup += `<line x1="${r1(x + cellW / 2)}" y1="${gridY}" x2="${r1(x + cellW / 2)}" y2="${r1(gridY + gridH)}" stroke="${THEME.emerald}" stroke-opacity="0.16" stroke-width="1"/>`;
    }

    for (let row = 0; row < 7; row += 1) {
      const date = addDays(gridStart, col * 7 + row);
      if (date < from || date > today) continue;
      const count = byDate.get(date) || 0;
      const level = levelFor(count, thresholds);
      const y = r1(gridY + row * rowPitch);
      const fill = PHOSPHOR_LEVELS[level];

      if (level === 0) {
        cellsMarkup += `<rect x="${r1(x + 2.3)}" y="${r1(y + 3.3)}" width="6" height="6" rx="1.2" fill="${fill}" stroke="#172434" stroke-width="0.5"/>`;
      } else {
        cellsMarkup += `<rect x="${x}" y="${y}" width="${cellW}" height="${cellH}" rx="2" fill="${fill}"${
          level >= 3 ? ' filter="url(#softGlow)"' : ''
        }/>`;
      }
    }

    // Falling vertical phosphor cascade beam ONLY on active weeks
    if (weekSum > 0) {
      const dur = (2.2 + (col % 5) * 0.35).toFixed(2);
      const begin = ((col * 0.19) % 2.4).toFixed(2);
      const isPeakWeek = weekSum >= maxWeek * 0.6;
      const dropColor = isPeakWeek ? THEME.amberBright : THEME.cyan;

      cascadesMarkup += `<rect x="${r1(x + 1.3)}" y="${gridY - 22}" width="${r1(cellW - 2.6)}" height="22" rx="2" fill="url(#${
        isPeakWeek ? 'amberDrop' : 'cyanDrop'
      })">
  <animate attributeName="y" from="${gridY - 24}" to="${r1(gridY + gridH + 4)}" dur="${dur}s" begin="${begin}s" repeatCount="indefinite"/>
</rect>\n`;

      // Aligned weekly spectrum bar below matrix
      const sh = Math.max(4, r1((weekSum / maxWeek) * specMaxH));
      const sy = r1(specBaseY - sh);
      spectrumMarkup += `<rect x="${r1(x + 1.5)}" y="${specBaseY}" width="${r1(cellW - 3)}" height="0" rx="1.5" fill="${dropColor}" fill-opacity="0.85">
  <animate attributeName="y" from="${specBaseY}" to="${sy}" dur="0.9s" begin="${(col * 0.015).toFixed(2)}s" fill="freeze"/>
  <animate attributeName="height" from="0" to="${sh}" dur="0.9s" begin="${(col * 0.015).toFixed(2)}s" fill="freeze"/>
</rect>\n`;
    } else {
      spectrumMarkup += `<rect x="${r1(x + 1.5)}" y="${specBaseY - 2}" width="${r1(cellW - 3)}" height="2" rx="1" fill="#13202e"/>\n`;
    }
  }

  const weekdayLabels = ['', 'MON', '', 'WED', '', 'FRI', '']
    .map((label, row) =>
      label
        ? `<text x="${gridX - 10}" y="${r1(gridY + row * rowPitch + 9.5)}" text-anchor="end" font-family="${THEME.mono}" font-size="8" font-weight="700" letter-spacing="0.5" fill="${THEME.dim}">${label}</text>`
        : ''
    )
    .join('\n');

  const kpis = [
    { x: 32, val: stats.total, label: '12M COMMITS', color: THEME.ink },
    { x: 180, val: stats.activeDays, label: 'ACTIVE DAYS', color: THEME.ink },
    { x: 320, val: `${streaks.current}d`, label: 'CURRENT STREAK', color: THEME.amber },
    { x: 486, val: `${streaks.longest}d`, label: 'BEST STREAK', color: THEME.emerald },
  ];
  const kpiMarkup = kpis
    .map(
      (k) => `<text x="${k.x}" y="80" font-family="${THEME.sans}" font-size="24" font-weight="700" fill="${k.color}">${esc(k.val)}</text>
<text x="${k.x + String(k.val).length * 14 + 8}" y="80" font-family="${THEME.mono}" font-size="9" font-weight="700" letter-spacing="0.7" fill="#cbd5e1">${k.label}</text>`
    )
    .join('\n');

  const peakLabel = stats.maxDate ? `PEAK ${stats.max} ON ${shortDate(stats.maxDate)}` : 'NO RECORDED PEAK';
  const rangeLabel = `${shortDate(from)} → ${shortDate(today)}`;

  const legendCells = PHOSPHOR_LEVELS.map((c, idx) => {
    const lx = 96 + idx * 16;
    return `<rect x="${lx}" y="330" width="10" height="10" rx="2" fill="${c}" stroke="${idx === 0 ? '#172434' : c}" stroke-width="0.5"/>`;
  }).join('\n');

  const extraDefs = `
  <linearGradient id="cyanDrop" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0%" stop-color="${THEME.cyan}" stop-opacity="0"/>
    <stop offset="65%" stop-color="${THEME.emerald}" stop-opacity="0.35"/>
    <stop offset="100%" stop-color="${THEME.cyan}" stop-opacity="0.85"/>
  </linearGradient>
  <linearGradient id="amberDrop" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0%" stop-color="${THEME.amber}" stop-opacity="0"/>
    <stop offset="65%" stop-color="${THEME.amber}" stop-opacity="0.35"/>
    <stop offset="100%" stop-color="${THEME.amberBright}" stop-opacity="0.9"/>
  </linearGradient>
  <pattern id="crtLines" width="4" height="4" patternUnits="userSpaceOnUse">
    <line x1="0" y1="0" x2="4" y2="0" stroke="#000000" stroke-width="1" stroke-opacity="0.22"/>
  </pattern>
  <clipPath id="cascadeClip">
    <rect x="${gridX - 2}" y="${gridY - 2}" width="${r1(cols * colPitch + 4)}" height="${r1(gridH + 4)}"/>
  </clipPath>`;

  return `${svgFrameOpen(
    width,
    height,
    `Phosphor data-cascade matrix — ${stats.total} contributions in 12 months`,
    `53-week phosphor column cascade and weekly spectrum analyzer across ${stats.activeDays} active days.`,
    extraDefs
  )}

<text x="32" y="38" font-family="${THEME.mono}" font-size="9.4" font-weight="700" letter-spacing="2" fill="${THEME.emerald}">02 // PHOSPHOR DATA CASCADE</text>
<text x="848" y="38" text-anchor="end" font-family="${THEME.mono}" font-size="8.4" font-weight="600" letter-spacing="0.8" fill="${THEME.dim}">${rangeLabel}</text>
<line x1="32" y1="48" x2="848" y2="48" stroke="${THEME.border}"/>

${kpiMarkup}
<circle cx="${r1(848 - peakLabel.length * 5.8 - 12)}" cy="74" r="3" fill="${THEME.amberBright}">
  <animate attributeName="opacity" values="1;0.3;1" dur="2s" repeatCount="indefinite"/>
</circle>
<text x="848" y="78" text-anchor="end" font-family="${THEME.mono}" font-size="8.8" font-weight="700" letter-spacing="0.5" fill="#cbd5e1">${esc(peakLabel)}</text>

<!-- Main Phosphor Monitor Stage -->
<rect x="24" y="96" width="832" height="258" rx="8" fill="#060b10" stroke="${THEME.border}"/>
<rect x="24" y="96" width="832" height="258" rx="8" fill="url(#crtLines)"/>

${monthLabels}
${weekdayLabels}
${cellsMarkup}
<g clip-path="url(#cascadeClip)">
  ${cascadesMarkup}
</g>

<!-- Weekly Commit Spectrum Strip -->
<text x="54" y="294" text-anchor="end" font-family="${THEME.mono}" font-size="6.8" fill="${THEME.faint}">WK</text>
<line x1="${gridX}" y1="${specBaseY + 2}" x2="${r1(gridX + cols * colPitch - 4)}" y2="${specBaseY + 2}" stroke="${THEME.border}"/>
${spectrumMarkup}

<!-- Footer Legend -->
<text x="64" y="338" font-family="${THEME.mono}" font-size="8" font-weight="700" fill="${THEME.dim}">IDLE</text>
${legendCells}
<text x="184" y="338" font-family="${THEME.mono}" font-size="8" font-weight="700" fill="${THEME.dim}">PEAK</text>
<text x="836" y="338" text-anchor="end" font-family="${THEME.mono}" font-size="8" font-weight="700" fill="${THEME.emerald}">● ${activeWeeks} / ${cols} ACTIVE WEEKS CASCADING</text>

</svg>`;
}
