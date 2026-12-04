import { THEME } from './config.mjs';
import { accentHex, esc, truncate } from './svg-utils.mjs';

export function renderSocialBadge(item, index) {
  const width = 206;
  const height = 42;
  const color = accentHex(item.accent);
  const dur = (2.8 + index * 0.4).toFixed(1);

  const subSize = item.sub.length > 22 ? '8.6' : '9.5';

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${esc(item.label)}: ${esc(item.sub)}">
<rect width="${width}" height="${height}" rx="7" fill="${THEME.panel}"/>
<rect x="0.5" y="0.5" width="${width - 1}" height="${height - 1}" rx="6.5" fill="none" stroke="${THEME.border}"/>
<rect x="0" y="8" width="2.5" height="${height - 16}" rx="1.2" fill="${color}"/>
<circle cx="18" cy="21" r="3.2" fill="${color}">
  <animate attributeName="opacity" values="1;0.3;1" dur="${dur}s" repeatCount="indefinite"/>
</circle>
<text x="30" y="18" font-family="${THEME.mono}" font-size="8.5" font-weight="700" letter-spacing="1.3" fill="${THEME.ink}">${esc(item.label)}</text>
<text x="30" y="31" font-family="${THEME.sans}" font-size="${subSize}" fill="${THEME.dim}">${esc(truncate(item.sub, 26))}</text>
<text x="${width - 14}" y="24" text-anchor="end" font-family="${THEME.mono}" font-size="10" fill="${color}">↗</text>
</svg>`;
}

