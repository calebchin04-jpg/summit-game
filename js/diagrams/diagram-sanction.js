/**
 * diagram-sanction.js
 * Builds an SVG string showing the economic impact of trade sanctions.
 * Dual horizontal-bar chart: "Sanctioning Country" vs "Sanctioned Country".
 * Bars extend left (negative) or right (positive) from a center axis.
 *
 * @param {Object} params
 * @param {number} [params.severity=0.6] - Sanction severity 0–1; scales bar magnitudes.
 * @returns {string} SVG markup string.
 */
export function buildDiagram(params = {}) {
  const severity = Math.max(0, Math.min(1, params.severity !== undefined ? params.severity : 0.6));

  // ── Layout ────────────────────────────────────────────────────────────────
  // viewBox: 0 0 400 300
  // Center divider x:
  const cx = 200;

  // Sections: top half = Sanctioning Country, bottom half = Sanctioned Country
  // Section header y positions:
  const topHeaderY   = 28;   // "Sanctioning Country" label y
  const botHeaderY   = 168;  // "Sanctioned Country"  label y

  // Row definitions within each section (4 metrics each)
  // Rows start at y = header + 20, spaced 28px apart
  const topRowStartY = 48;
  const botRowStartY = 188;
  const rowSpacing   = 28;

  // Max bar half-width (px) at severity = 1
  const maxBarPx = 88;

  // ── Metric definitions ────────────────────────────────────────────────────
  // Each metric: { label, icon, sanctionerImpact, sanctionedImpact }
  // Impact values are fractions in [-1, 1] (relative direction/magnitude).
  // Sanctioner: small negative to neutral. Sanctioned: large negative (some inflation +).
  const metrics = [
    { label: 'GDP',        icon: '▼', sanctioner: -0.12, sanctioned: -0.85 },
    { label: 'Trade Vol.', icon: '▼', sanctioner: -0.20, sanctioned: -0.90 },
    { label: 'Inflation',  icon: '▲', sanctioner:  0.05, sanctioned:  0.75 },
    { label: 'Employment', icon: '▼', sanctioner: -0.10, sanctioned: -0.70 },
  ];

  // ── Color helpers ─────────────────────────────────────────────────────────
  const RED    = '#f87171';
  const AMBER  = '#f59e0b';
  const GREEN  = '#22c55e';
  const NEUTRAL= '#94a3b8';
  const TEXT   = '#94a3b8';
  const TITLE  = '#e2e8f0';
  const AXIS   = '#475569';

  function barColor(impact, isSanctioned) {
    if (Math.abs(impact) < 0.04) return NEUTRAL;
    if (impact > 0) return isSanctioned ? RED : GREEN;   // inflation up = bad for sanctioned
    return isSanctioned ? RED : AMBER;
  }

  // ── SVG helpers ───────────────────────────────────────────────────────────
  const txt = (x, y, text, anchor = 'middle', fill = TEXT, size = 9, extra = '') =>
    `<text x="${x}" y="${y}" text-anchor="${anchor}" font-size="${size}" font-family="sans-serif" fill="${fill}"${extra ? ' ' + extra : ''}>${text}</text>`;

  // Render one horizontal bar row
  // isSanctioned: true = bottom section, false = top section
  function barRow(rowY, metric, isSanctioned) {
    const rawImpact = isSanctioned ? metric.sanctioned : metric.sanctioner;
    const scaledPx  = rawImpact * severity * maxBarPx;

    const barH   = 12;
    const barY   = rowY - barH / 2;
    const absLen = Math.abs(scaledPx);
    const color  = barColor(rawImpact, isSanctioned);

    // Bar rect: extends left (negative) or right (positive) from cx
    const barX   = scaledPx < 0 ? cx + scaledPx : cx;
    const barW   = Math.max(absLen, 1);

    // Percentage label text
    const pctVal = (rawImpact * severity * 100).toFixed(1);
    const pctTxt = rawImpact >= 0 ? `+${pctVal}%` : `${pctVal}%`;

    // Label placement: outside bar end
    const labelX = scaledPx < 0 ? cx + scaledPx - 3 : cx + scaledPx + 3;
    const labelAnchor = scaledPx < 0 ? 'end' : 'start';

    // Metric name: left margin for sanctioner, right margin for sanctioned
    const nameX      = isSanctioned ? cx + maxBarPx + 8  : cx - maxBarPx - 8;
    const nameAnchor = isSanctioned ? 'start'              : 'end';

    return [
      `<rect x="${barX.toFixed(1)}" y="${barY.toFixed(1)}" width="${barW.toFixed(1)}" height="${barH}" fill="${color}" rx="2" opacity="0.85"/>`,
      txt(nameX, rowY + 4, metric.label, nameAnchor, TEXT, 9),
      txt(labelX, rowY + 4, pctTxt, labelAnchor, color, 8, 'font-weight="bold"'),
    ].join('\n  ');
  }

  // ── Grid lines on center axis ─────────────────────────────────────────────
  function gridTick(xOffset) {
    const x = cx + xOffset;
    return `<line x1="${x}" y1="36" x2="${x}" y2="280" stroke="${AXIS}" stroke-width="0.5" stroke-dasharray="3,4"/>`;
  }

  const tickOffsets = [-maxBarPx, -maxBarPx * 0.5, 0, maxBarPx * 0.5, maxBarPx];

  // ── Scale labels (% along bottom) ────────────────────────────────────────
  function scalePct(xOffset) {
    const pct = Math.round(xOffset / maxBarPx * 100 * severity);
    const label = pct === 0 ? '0%' : (pct > 0 ? `+${pct}%` : `${pct}%`);
    return txt(cx + xOffset, 292, label, 'middle', AXIS, 7);
  }

  // ── Section separator line ────────────────────────────────────────────────
  const sepY = 158;

  // ── Short-run / Long-run note ─────────────────────────────────────────────
  // Placed as a small badge in the top-right corner
  const noteX = 388;
  const noteY = 14;

  // ── Build SVG ─────────────────────────────────────────────────────────────
  const topRows = metrics.map((m, i) => barRow(topRowStartY + i * rowSpacing, m, false)).join('\n  ');
  const botRows = metrics.map((m, i) => barRow(botRowStartY + i * rowSpacing, m, true)).join('\n  ');
  const ticks   = tickOffsets.map(gridTick).join('\n  ');
  const scales  = tickOffsets.map(scalePct).join('\n  ');

  return `<svg viewBox="0 0 400 300" xmlns="http://www.w3.org/2000/svg" width="100%" height="100%">

  <!-- ── Title ────────────────────────────────────────────────────────────── -->
  ${txt(200, 14, 'Economic Sanctions Impact', 'middle', TITLE, 12, 'font-weight="bold"')}

  <!-- ── Short-run note ───────────────────────────────────────────────────── -->
  <rect x="296" y="4" width="98" height="14" rx="3" fill="rgba(71,85,105,0.4)"/>
  ${txt(345, 14, 'Short-run impact', 'middle', NEUTRAL, 7.5)}

  <!-- ── Grid ticks (background) ──────────────────────────────────────────── -->
  ${ticks}

  <!-- ── Center axis (vertical) ───────────────────────────────────────────── -->
  <line x1="${cx}" y1="36" x2="${cx}" y2="280" stroke="${AXIS}" stroke-width="1.5"/>

  <!-- ── Section: Sanctioning Country ────────────────────────────────────── -->
  <rect x="4" y="34" width="392" height="118" rx="4" fill="rgba(245,158,11,0.04)" stroke="rgba(245,158,11,0.15)" stroke-width="0.8"/>
  ${txt(cx, topHeaderY, 'Sanctioning Country', 'middle', AMBER, 10, 'font-weight="bold"')}
  ${topRows}

  <!-- ── Divider ───────────────────────────────────────────────────────────── -->
  <line x1="4" y1="${sepY}" x2="396" y2="${sepY}" stroke="${AXIS}" stroke-width="1" stroke-dasharray="6,4"/>

  <!-- ── Section: Sanctioned Country ─────────────────────────────────────── -->
  <rect x="4" y="${sepY + 2}" width="392" height="118" rx="4" fill="rgba(248,113,113,0.04)" stroke="rgba(248,113,113,0.15)" stroke-width="0.8"/>
  ${txt(cx, botHeaderY, 'Sanctioned Country', 'middle', RED, 10, 'font-weight="bold"')}
  ${botRows}

  <!-- ── Scale labels ──────────────────────────────────────────────────────── -->
  <line x1="4" y1="281" x2="396" y2="281" stroke="${AXIS}" stroke-width="0.8"/>
  ${scales}

  <!-- ── Legend ────────────────────────────────────────────────────────────── -->
  <rect x="10" y="4" width="8" height="8" rx="1" fill="${RED}"/>
  ${txt(21, 12, 'Negative', 'start', NEUTRAL, 7.5)}
  <rect x="70" y="4" width="8" height="8" rx="1" fill="${GREEN}"/>
  ${txt(81, 12, 'Positive', 'start', NEUTRAL, 7.5)}
  <rect x="130" y="4" width="8" height="8" rx="1" fill="${NEUTRAL}"/>
  ${txt(141, 12, 'Neutral', 'start', NEUTRAL, 7.5)}

</svg>`;
}

export default buildDiagram;
