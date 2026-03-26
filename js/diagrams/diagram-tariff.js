/**
 * diagram-tariff.js
 * Builds an SVG string showing the standard IB Economics tariff diagram.
 * Designed for the dark-themed Summit game UI.
 *
 * @param {Object} params
 * @param {number} [params.tariffRate=0.3] - Tariff rate on a 0–1 scale; scales
 *   the vertical gap between P_world and P_tariff.
 * @returns {string} SVG markup string.
 */
export function buildDiagram(params = {}) {
  const tariffRate = params.tariffRate ?? 0.3;

  // ── Canvas layout ───────────────────────────────────────────────────────────
  // viewBox: 400 × 300
  // Axes origin at (55, 250); axis end-X at 360; axis top-Y at 20
  const ox  = 55;   // x of y-axis
  const oy  = 250;  // y of x-axis (bottom)
  const xEnd = 360; // right end of x-axis
  const yTop = 20;  // top of y-axis

  // ── Price coordinates (SVG y increases downward) ────────────────────────────
  // P_world sits at roughly 55% of the vertical chart space.
  // Tariff lifts the price by tariffRate * maxShift pixels upward (lower y).
  const chartH   = oy - yTop;          // 230 px total chart height
  const maxShift = chartH * 0.38;      // maximum tariff band height
  const shift    = tariffRate * maxShift; // actual band height in px

  const yPworld  = yTop + chartH * 0.58; // ~184
  const yPtariff = yPworld - shift;       // higher price → lower y

  // ── Quantity x-coordinates ──────────────────────────────────────────────────
  // Supply curve: upward sloping  (low x → high y, high x → low y)
  //   passes through (ox, oy) at leftmost and (xEnd, yTop) at rightmost.
  //   parametric: ySup(x) = oy - (oy - yTop) * (x - ox) / (xEnd - ox)
  // Demand curve: downward sloping
  //   parametric: yDem(x) = yTop + (oy - yTop) * (x - ox) / (xEnd - ox)
  //
  // Equilibrium (S ∩ D) is at the centre x by symmetry.

  const slope = (oy - yTop) / (xEnd - ox); // magnitude of slope for both lines

  // For a horizontal price line at yP, find x where supply/demand intersect it:
  //   ySup(x) = yP  =>  x = ox + (oy - yP) / slope
  //   yDem(x) = yP  =>  x = ox + (yP - yTop) / slope

  const supplyX = (yP) => ox + (oy - yP) / slope;
  const demandX = (yP) => ox + (yP - yTop) / slope;

  const xQ1 = supplyX(yPworld);   // domestic supply at P_world
  const xQ2 = supplyX(yPtariff);  // domestic supply at P_tariff
  const xQ3 = demandX(yPtariff);  // domestic demand at P_tariff
  const xQ4 = demandX(yPworld);   // domestic demand at P_world

  // ── Welfare area polygons ───────────────────────────────────────────────────

  // 1. Consumer surplus loss (red): trapezoid Q1→Q4 between P_world and P_tariff
  //    Consumers pay more over the entire quantity they still buy (Q4 is the
  //    demand quantity at the lower world price).
  //    Shape: (xQ1,yPtariff)–(xQ4,yPtariff)–(xQ4,yPworld)–(xQ1,yPworld)
  const consumerLossPts =
    `${xQ1},${yPtariff} ${xQ4},${yPtariff} ${xQ4},${yPworld} ${xQ1},${yPworld}`;

  // 2. Producer gain (green): trapezoid from ox→xQ1/xQ2 between P_world and P_tariff
  //    Domestic producers gain the band between P_world and P_tariff on output 0–Q2.
  //    Left edge at ox (y-axis), right edges follow the supply curve.
  //    Shape: (ox,yPworld)–(xQ1,yPworld)–(xQ2,yPtariff)–(ox,yPtariff)
  const producerGainPts =
    `${ox},${yPworld} ${xQ1},${yPworld} ${xQ2},${yPtariff} ${ox},${yPtariff}`;

  // 3. Government revenue (blue): rectangle Q2→Q3, P_world→P_tariff
  const govtRevPts =
    `${xQ2},${yPtariff} ${xQ3},${yPtariff} ${xQ3},${yPworld} ${xQ2},${yPworld}`;

  // 4. DWL left triangle (orange): (xQ1,yPworld)–(xQ2,yPworld)–(xQ2,yPtariff)
  const dwlLeftPts =
    `${xQ1},${yPworld} ${xQ2},${yPworld} ${xQ2},${yPtariff}`;

  // 5. DWL right triangle (orange): (xQ3,yPtariff)–(xQ3,yPworld)–(xQ4,yPworld)
  const dwlRightPts =
    `${xQ3},${yPtariff} ${xQ3},${yPworld} ${xQ4},${yPworld}`;

  // ── Area label positions ────────────────────────────────────────────────────
  const midY          = (yPtariff + yPworld) / 2;

  // Consumer loss: label in the far-right of the diagram, well clear of DWL labels.
  // Clamped so it doesn't go outside viewBox (xEnd=360).
  const csLabelX      = Math.min(xQ4 + 22, xEnd - 30);
  const csLabelY      = midY + 2;

  // Producer gain: label centred in the trapezoid
  const psLabelX      = (ox + xQ1) / 2 + (xQ2 - xQ1) / 4;
  const psLabelY      = midY;

  // Govt revenue: label in the upper portion of the rectangle (near P_tariff),
  // so it's clearly separated from DWL labels near P_world.
  const govtLabelX    = (xQ2 + xQ3) / 2;
  const govtLabelY    = yPtariff + 8;
  const govtRectWide  = (xQ3 - xQ2) > 30;

  // DWL labels: staggered — left triangle label lower, right triangle label higher.
  // The two triangles share the Q2/Q3 boundary, so offset by alternating y.
  const dwlLLabelX    = (xQ1 + xQ2) / 2;
  const dwlLLabelY    = yPworld - 5;
  const dwlRLabelX    = (xQ3 + xQ4) / 2;
  const dwlRLabelY    = yPtariff + 6;

  // ── Legend geometry ─────────────────────────────────────────────────────────
  const lgX = 62;   // left edge of legend box
  const lgY = 26;   // top edge of legend box
  const lgW = 126;
  const lgH = 72;
  const lgSw = 10;  // swatch width
  const lgSh = 8;   // swatch height

  const legendItems = [
    { color: 'rgba(239,68,68,0.45)',   label: 'Consumer loss'    },
    { color: 'rgba(34,197,94,0.40)',   label: 'Producer gain'    },
    { color: 'rgba(59,130,246,0.45)',  label: 'Govt revenue'     },
    { color: 'rgba(245,158,11,0.55)',  label: 'DWL'              },
  ];

  const legendSVG = legendItems.map((item, i) => {
    const iy = lgY + 10 + i * 15;
    return `<rect x="${lgX + 4}" y="${iy - lgSh + 1}" width="${lgSw}" height="${lgSh}"
      fill="${item.color}" rx="1"/>
    <text x="${lgX + 4 + lgSw + 5}" y="${iy}" font-family="sans-serif" font-size="7.5"
      fill="#94a3b8">${item.label}</text>`;
  }).join('\n  ');

  // ── Helper functions ────────────────────────────────────────────────────────
  const dashed = (x1, y1, x2, y2, color = '#475569', w = 1) =>
    `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}"
      stroke="${color}" stroke-width="${w}" stroke-dasharray="5,3"/>`;

  const solid = (x1, y1, x2, y2, color, w = 2) =>
    `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}"
      stroke="${color}" stroke-width="${w}" stroke-linecap="round"/>`;

  const txt = (x, y, content, anchor = 'middle', fill = '#94a3b8', size = 9, bold = false) =>
    `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="${anchor}"
      font-family="sans-serif" font-size="${size}" fill="${fill}"${bold ? ' font-weight="600"' : ''}>${content}</text>`;

  // ── Build SVG ───────────────────────────────────────────────────────────────
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300" width="100%" height="100%">

  <!-- ── Title ── -->
  ${txt(228, 14, 'Tariff Effect', 'middle', '#e2e8f0', 12, true)}

  <!-- ── Legend box ── -->
  <rect x="${lgX}" y="${lgY}" width="${lgW}" height="${lgH}"
    fill="rgba(15,23,42,0.55)" rx="4" stroke="#334155" stroke-width="0.8"/>
  <text x="${lgX + lgW / 2}" y="${lgY + 9}" text-anchor="middle"
    font-family="sans-serif" font-size="7" fill="#64748b">LEGEND</text>
  ${legendSVG}

  <!-- ── Shaded areas (drawn before curves) ── -->

  <!-- Consumer surplus loss (red) -->
  <polygon points="${consumerLossPts}"
    fill="rgba(239,68,68,0.22)" stroke="rgba(239,68,68,0.55)" stroke-width="0.6"/>

  <!-- Producer gain (green) -->
  <polygon points="${producerGainPts}"
    fill="rgba(34,197,94,0.22)" stroke="rgba(34,197,94,0.55)" stroke-width="0.6"/>

  <!-- Government revenue (blue) -->
  <polygon points="${govtRevPts}"
    fill="rgba(59,130,246,0.25)" stroke="rgba(59,130,246,0.55)" stroke-width="0.6"/>

  <!-- DWL left triangle (orange) -->
  <polygon points="${dwlLeftPts}"
    fill="rgba(245,158,11,0.38)" stroke="rgba(245,158,11,0.65)" stroke-width="0.6"/>

  <!-- DWL right triangle (orange) -->
  <polygon points="${dwlRightPts}"
    fill="rgba(245,158,11,0.38)" stroke="rgba(245,158,11,0.65)" stroke-width="0.6"/>

  <!-- ── Axes ── -->
  <!-- Y-axis -->
  <line x1="${ox}" y1="${oy}" x2="${ox}" y2="${yTop}"
    stroke="#475569" stroke-width="1.5"/>
  <!-- X-axis -->
  <line x1="${ox}" y1="${oy}" x2="${xEnd}" y2="${oy}"
    stroke="#475569" stroke-width="1.5"/>
  <!-- Arrowheads -->
  <polygon points="${xEnd},${oy - 4} ${xEnd + 7},${oy} ${xEnd},${oy + 4}"
    fill="#475569"/>
  <polygon points="${ox - 4},${yTop} ${ox},${yTop - 7} ${ox + 4},${yTop}"
    fill="#475569"/>
  <!-- Axis labels -->
  ${txt(xEnd + 12, oy + 4, 'Q', 'middle', '#94a3b8', 11)}
  ${txt(ox - 8, yTop - 4, 'P', 'middle', '#94a3b8', 11)}

  <!-- ── Supply curve S (green, upward sloping) ── -->
  ${solid(ox, oy, xEnd, yTop, '#22c55e', 2.2)}
  <text x="${(xEnd + 4).toFixed(1)}" y="${(yTop + 5).toFixed(1)}" text-anchor="start"
    font-family="sans-serif" font-size="10" font-weight="bold" fill="#22c55e">S</text>

  <!-- ── Demand curve D (red, downward sloping) ── -->
  ${solid(ox, yTop, xEnd, oy, '#f87171', 2.2)}
  <text x="${(xEnd + 4).toFixed(1)}" y="${(oy - 3).toFixed(1)}" text-anchor="start"
    font-family="sans-serif" font-size="10" font-weight="bold" fill="#f87171">D</text>

  <!-- ── Price lines ── -->
  <!-- P_world (slate dashed) -->
  ${dashed(ox, yPworld, xEnd, yPworld, '#64748b', 1.4)}
  <rect x="${(ox - 34).toFixed(1)}" y="${(yPworld - 7).toFixed(1)}" width="28" height="11" rx="2" fill="rgba(15,23,42,0.7)"/>
  <text x="${(ox - 6).toFixed(1)}" y="${(yPworld + 4).toFixed(1)}" text-anchor="end" font-family="sans-serif" font-size="9" fill="#94a3b8">P<tspan dy="3" font-size="6.5">w</tspan></text>

  <!-- P_tariff (amber dashed) -->
  ${dashed(ox, yPtariff, xEnd, yPtariff, '#f59e0b', 1.6)}
  <rect x="${(ox - 30).toFixed(1)}" y="${(yPtariff - 7).toFixed(1)}" width="24" height="11" rx="2" fill="rgba(15,23,42,0.7)"/>
  <text x="${(ox - 6).toFixed(1)}" y="${(yPtariff + 4).toFixed(1)}" text-anchor="end" font-family="sans-serif" font-size="9" fill="#f59e0b">P<tspan dy="3" font-size="6.5">t</tspan></text>

  <!-- ── Vertical quantity guide lines ── -->
  ${dashed(xQ1, oy, xQ1, yPworld, '#475569', 0.8)}
  ${dashed(xQ2, oy, xQ2, yPtariff, '#475569', 0.8)}
  ${dashed(xQ3, oy, xQ3, yPtariff, '#475569', 0.8)}
  ${dashed(xQ4, oy, xQ4, yPworld, '#475569', 0.8)}

  <!-- ── Quantity tick marks ── -->
  <line x1="${xQ1.toFixed(1)}" y1="${oy - 4}" x2="${xQ1.toFixed(1)}" y2="${oy + 4}" stroke="#475569" stroke-width="1"/>
  <line x1="${xQ2.toFixed(1)}" y1="${oy - 4}" x2="${xQ2.toFixed(1)}" y2="${oy + 4}" stroke="#475569" stroke-width="1"/>
  <line x1="${xQ3.toFixed(1)}" y1="${oy - 4}" x2="${xQ3.toFixed(1)}" y2="${oy + 4}" stroke="#475569" stroke-width="1"/>
  <line x1="${xQ4.toFixed(1)}" y1="${oy - 4}" x2="${xQ4.toFixed(1)}" y2="${oy + 4}" stroke="#475569" stroke-width="1"/>

  <!-- Quantity labels — Q2 and Q3 staggered vertically when close together -->
  ${txt(xQ1, oy + 14, 'Q\u2081', 'middle', '#94a3b8', 9)}
  ${txt(xQ2, oy + 23, 'Q\u2082', 'middle', '#94a3b8', 9)}
  ${txt(xQ3, oy + 14, 'Q\u2083', 'middle', '#94a3b8', 9)}
  ${txt(xQ4, oy + 23, 'Q\u2084', 'middle', '#94a3b8', 9)}

  <!-- ── Area labels ── -->

  <!-- Consumer loss label -->
  ${txt(csLabelX, csLabelY - 5, 'Consumer', 'middle', 'rgba(239,100,100,0.95)', 8.5)}
  ${txt(csLabelX, csLabelY + 6, 'Loss', 'middle', 'rgba(239,100,100,0.95)', 8.5)}

  <!-- Producer gain label -->
  ${txt(psLabelX, psLabelY - 5, 'Producer', 'middle', 'rgba(74,222,128,0.95)', 8.5)}
  ${txt(psLabelX, psLabelY + 6, 'Gain', 'middle', 'rgba(74,222,128,0.95)', 8.5)}

  <!-- Govt revenue label (only if rectangle is wide enough) -->
  ${govtRectWide
    ? txt(govtLabelX, govtLabelY - 5, 'Govt', 'middle', '#93c5fd', 8.5) +
      txt(govtLabelX, govtLabelY + 6, 'Revenue', 'middle', '#93c5fd', 8.5)
    : ''}

  <!-- DWL labels -->
  ${txt(dwlLLabelX, dwlLLabelY, 'DWL', 'middle', '#fbbf24', 8)}
  ${txt(dwlRLabelX, dwlRLabelY, 'DWL', 'middle', '#fbbf24', 8)}

</svg>`;

  return svg;
}

export default buildDiagram;
