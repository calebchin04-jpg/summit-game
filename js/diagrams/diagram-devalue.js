/**
 * diagram-devalue.js
 * Builds an SVG string showing the J-Curve effect from currency devaluation.
 * Designed for the dark-themed Summit game UI.
 *
 * @param {Object} params
 * @param {number} [params.severity=0.5] - How severe the dip is (0–1 scale).
 * @returns {string} SVG markup string.
 */
export function buildDiagram(params = {}) {
  const severity = params.severity !== undefined ? params.severity : 0.5;

  // ── Coordinate system ──────────────────────────────────────────────────────
  // viewBox: 0 0 400 300
  // Axes origin (bottom-left corner of the plot area)
  const originX  = 60;
  const originY  = 240;   // bottom of y-axis (x-axis sits here)
  const axisTopY = 20;    // top of y-axis arrow
  const axisEndX = 370;   // right end of x-axis arrow

  // Zero trade-balance line — sits at 60% down the y-axis
  const zeroY    = 150;

  // Pre-devaluation start point (slight surplus)
  const startX   = originX;
  const startY   = 120;   // above zero line (surplus)

  // Devaluation event x-coordinate
  const devalX   = 110;

  // Trough (worst dip) — severity scales the depth
  const dipX     = 180;
  const dipY     = Math.round(zeroY + 40 + severity * 60);  // 190–250, clamped below axis

  // Zero-crossing point
  const crossX   = 250;

  // Long-run recovery peak
  const peakX    = 330;
  const peakY    = Math.round(zeroY - 30 - severity * 30);  // 90–120, above zero

  // ── J-curve cubic bezier path ──────────────────────────────────────────────
  // Segment 1: flat approach to devaluation event
  const seg1 = `M ${startX},${startY} C ${devalX - 20},${startY} ${devalX - 5},${startY + 8} ${devalX},${startY + 10}`;
  // Segment 2: sharp drop to trough
  const seg2 = `C ${devalX + 30},${Math.round(startY + (dipY - startY) * 0.7)} ${dipX - 20},${dipY} ${dipX},${dipY}`;
  // Segment 3: recovery through zero
  const seg3 = `C ${dipX + 40},${dipY} ${crossX - 20},${zeroY + 10} ${crossX},${zeroY}`;
  // Segment 4: rise to long-run peak
  const seg4 = `C ${crossX + 30},${zeroY - 20} ${peakX - 30},${peakY} ${peakX},${peakY}`;

  const curvePath = `${seg1} ${seg2} ${seg3} ${seg4}`;

  // ── Deficit shading (below zero line, red) ─────────────────────────────────
  // Approximate the shaded polygon: from devalX at zeroY, follow the curve to crossX,
  // then return along the zero line.
  const deficitPath = [
    `M ${devalX},${zeroY}`,
    // mirror of seg2 start — drop from devalX
    `C ${devalX + 30},${Math.round(zeroY + (dipY - zeroY) * 0.7)} ${dipX - 20},${dipY} ${dipX},${dipY}`,
    // recovery to cross
    `C ${dipX + 40},${dipY} ${crossX - 20},${zeroY + 10} ${crossX},${zeroY}`,
    `Z`,
  ].join(' ');

  // ── Surplus shading (above zero line, green) ───────────────────────────────
  const surplusPath = [
    `M ${crossX},${zeroY}`,
    `C ${crossX + 30},${zeroY - 20} ${peakX - 30},${peakY} ${peakX},${peakY}`,
    `L ${peakX},${zeroY}`,
    `Z`,
  ].join(' ');

  // ── Helpers ────────────────────────────────────────────────────────────────
  const line = (x1, y1, x2, y2, stroke, width = 1, extra = '') =>
    `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${stroke}" stroke-width="${width}"${extra}/>`;

  const text = (x, y, content, anchor = 'middle', fill = '#94a3b8', size = 10, extra = '') =>
    `<text x="${x}" y="${y}" text-anchor="${anchor}" font-size="${size}" font-family="sans-serif" fill="${fill}"${extra}>${content}</text>`;

  // ── Annotation arrow helper (simple line + arrowhead polygon) ─────────────
  // Draws a short arrow from (x1,y1) toward (x2,y2) using a small triangle.
  const arrowLine = (x1, y1, x2, y2, color = '#94a3b8') => {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.sqrt(dx * dx + dy * dy);
    const ux = dx / len;
    const uy = dy / len;
    // Arrowhead triangle at (x2,y2)
    const tipX = x2;
    const tipY = y2;
    const baseX = tipX - ux * 6;
    const baseY = tipY - uy * 6;
    const perpX = -uy * 3;
    const perpY =  ux * 3;
    const pts = `${tipX},${tipY} ${Math.round(baseX + perpX)},${Math.round(baseY + perpY)} ${Math.round(baseX - perpX)},${Math.round(baseY - perpY)}`;
    return `${line(x1, y1, x2, y2, color, 0.9)} <polygon points="${pts}" fill="${color}"/>`;
  };

  // ── Short-run label position ───────────────────────────────────────────────
  // Label sits below the trough; arrow points up to the trough point
  const srLabelX = dipX + 10;
  const srLabelY = Math.min(dipY + 28, originY - 18);
  const srArrowTipY = dipY + 4;

  // ── Long-run label position ────────────────────────────────────────────────
  // Label sits above the peak; arrow points down to the peak
  const lrLabelX = peakX - 10;
  const lrLabelY = peakY - 22;
  const lrArrowTipY = peakY - 4;

  return `<svg viewBox="0 0 400 300" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">

  <!-- ── Defs: no external dependencies ───────────────────────────────────── -->
  <defs>
    <!-- nothing needed; arrowheads are inlined polygons -->
  </defs>

  <!-- ── Title ─────────────────────────────────────────────────────────────── -->
  <text x="215" y="14" text-anchor="middle" font-size="12" font-weight="bold"
    font-family="sans-serif" fill="#e2e8f0">J-Curve: Currency Devaluation Effect</text>

  <!-- ── Shaded zones (drawn first so curves appear on top) ────────────────── -->
  <!-- Deficit area: below zero line, red semi-transparent -->
  <path d="${deficitPath}" fill="#f8717133" stroke="none"/>
  <!-- Surplus area: above zero line, green semi-transparent -->
  <path d="${surplusPath}" fill="#22c55e33" stroke="none"/>

  <!-- ── Zero line (trade balance = 0) ─────────────────────────────────────── -->
  ${line(originX, zeroY, axisEndX - 10, zeroY, '#475569', 1, ' stroke-dasharray="4,3"')}
  <!-- "0" label -->
  ${text(originX - 6, zeroY + 4, '0', 'end', '#94a3b8', 9)}

  <!-- ── Devaluation event — vertical dashed amber line ────────────────────── -->
  ${line(devalX, axisTopY + 10, devalX, originY, '#f59e0b', 1.2, ' stroke-dasharray="6,4"')}

  <!-- ── Axes ───────────────────────────────────────────────────────────────── -->
  <!-- Y-axis -->
  <line x1="${originX}" y1="${originY}" x2="${originX}" y2="${axisTopY}"
    stroke="#475569" stroke-width="1.5"/>
  <!-- X-axis -->
  <line x1="${originX}" y1="${originY}" x2="${axisEndX}" y2="${originY}"
    stroke="#475569" stroke-width="1.5"/>
  <!-- Y-axis arrowhead -->
  <polygon points="${originX - 4},${axisTopY + 2} ${originX},${axisTopY - 6} ${originX + 4},${axisTopY + 2}"
    fill="#475569"/>
  <!-- X-axis arrowhead -->
  <polygon points="${axisEndX - 4},${originY - 4} ${axisEndX + 6},${originY} ${axisEndX - 4},${originY + 4}"
    fill="#475569"/>

  <!-- ── Axis labels ────────────────────────────────────────────────────────── -->
  ${text(axisEndX + 2, originY + 4, 'Time', 'start', '#94a3b8', 10)}
  ${text(originX - 2, axisTopY - 2, 'Trade Balance', 'middle', '#94a3b8', 9)}

  <!-- + / − polarity markers on Y-axis -->
  ${text(originX - 10, zeroY - 35, '+', 'middle', '#94a3b8', 12)}
  ${text(originX - 10, zeroY + 45, '\u2212', 'middle', '#94a3b8', 12)}

  <!-- ── X-axis: "Devaluation" label ───────────────────────────────────────── -->
  <!-- Tick mark at devaluation x -->
  <line x1="${devalX}" y1="${originY - 3}" x2="${devalX}" y2="${originY + 3}"
    stroke="#f59e0b" stroke-width="1.2"/>
  ${text(devalX, originY + 14, 'Devaluation', 'middle', '#f59e0b', 8)}

  <!-- ── J-curve path ───────────────────────────────────────────────────────── -->
  <path d="${curvePath}"
    fill="none" stroke="#60a5fa" stroke-width="2.5"
    stroke-linecap="round" stroke-linejoin="round"/>

  <!-- ── Short-run annotation ───────────────────────────────────────────────── -->
  ${text(srLabelX, srLabelY, 'Short-run: worsens', 'middle', '#f87171', 8.5)}
  ${arrowLine(srLabelX, srLabelY - 3, dipX + 2, srArrowTipY, '#f87171')}

  <!-- ── Long-run annotation ────────────────────────────────────────────────── -->
  ${text(lrLabelX, lrLabelY, 'Long-run: improves', 'middle', '#22c55e', 8.5)}
  ${arrowLine(lrLabelX, lrLabelY + 4, peakX - 4, lrArrowTipY, '#22c55e')}

  <!-- ── Marshall-Lerner annotation ────────────────────────────────────────── -->
  ${text(devalX + (crossX - devalX) / 2, zeroY + 54, 'Marshall-Lerner Condition', 'middle', '#94a3b8', 7.5)}

</svg>`;
}

export default buildDiagram;
