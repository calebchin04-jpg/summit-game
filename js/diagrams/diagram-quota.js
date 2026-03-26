/**
 * diagram-quota.js
 * Builds an SVG string showing the standard IB Economics import quota diagram.
 * Designed for the dark-themed Summit game UI.
 *
 * @param {Object} params
 * @param {number} [params.quotaSize=0.3] - How restrictive the quota is (0–1).
 *   Higher value = tighter quota = bigger price wedge.
 * @returns {string} SVG markup string.
 */
export function buildDiagram(params = {}) {
  const quotaSize = Math.max(0.05, Math.min(0.9, params.quotaSize ?? 0.3));

  // ── Layout constants ──────────────────────────────────────────────────────
  const W = 400;
  const H = 300;

  // Axis boundaries (SVG coords)
  const originX = 55;   // left edge of plot area
  const originY = 240;  // bottom of plot area (x-axis)
  const topY    = 25;   // top of plot area (y-axis top)
  const rightX  = 360;  // right edge of plot area

  // ── Supply line: from (originX, originY) to (rightX, topY) ───────────────
  // Parametric: supplyX(y) = originX + (originY - y) * (rightX - originX) / (originY - topY)
  const plotH = originY - topY;           // 215
  const plotW = rightX - originX;         // 305
  function supplyX(y) {
    return originX + (originY - y) * (plotW / plotH);
  }

  // ── Demand line: from (originX, topY) to (rightX, originY) ───────────────
  // Parametric: demandX(y) = originX + (y - topY) * (plotW / plotH)
  function demandX(y) {
    return originX + (y - topY) * (plotW / plotH);
  }

  // ── Key price y-coordinates ───────────────────────────────────────────────
  // P_world sits at ~60% down the plot height
  const P_world_y = topY + plotH * 0.60;   // ~154

  // P_quota is above P_world; quotaSize controls how far above
  // Max upward shift = 45% of plotH; min = 10%
  const priceShift = plotH * (0.10 + quotaSize * 0.38);
  const P_quota_y  = P_world_y - priceShift;

  // ── Quantity x-coordinates ────────────────────────────────────────────────
  // Q_s1: domestic supply at P_world
  const Qs1_x = supplyX(P_world_y);

  // Q_s2: domestic supply at P_quota (left edge of kinked section)
  const Qs2_x = supplyX(P_quota_y);

  // Q_d: domestic demand at P_quota (total consumption under quota)
  const Qd_x  = demandX(P_quota_y);

  // Q_d_world: domestic demand at P_world
  const Qd_world_x = demandX(P_world_y);

  // ── Kinked supply path ────────────────────────────────────────────────────
  // Segment 1: normal upward-sloping domestic supply from bottom to (Qs2_x, P_quota_y)
  // Segment 2: vertical line up from (Qs2_x, P_quota_y) — the quota ceiling adds
  //            perfectly elastic supply at the quota amount; shown as a vertical
  //            step rightward to (Qd_x, P_quota_y) (the horizontal kink)
  // Segment 3: continue original supply slope from (Qd_x, P_quota_y) upward
  const slopeDyDx = (topY - originY) / (rightX - originX); // negative
  const contEndX  = Math.min(rightX + 10, Qd_x + (topY - P_quota_y) / slopeDyDx);
  const contEndY  = topY;

  const supplyPath = [
    `M ${originX.toFixed(1)} ${originY.toFixed(1)}`,
    `L ${Qs2_x.toFixed(1)} ${P_quota_y.toFixed(1)}`,
    // Vertical section — horizontal at P_quota_y from Qs2_x to Qd_x
    `L ${Qd_x.toFixed(1)} ${P_quota_y.toFixed(1)}`,
    // Resume slope from Qd_x upward
    `L ${Math.min(contEndX, rightX + 5).toFixed(1)} ${contEndY.toFixed(1)}`,
  ].join(' ');

  // ── Original domestic supply for reference label ──────────────────────────
  // We draw the full domestic supply as a lighter ghost line to clarify the kink
  const S_dom_x2 = supplyX(topY);
  const S_dom_path = `M ${originX.toFixed(1)} ${originY.toFixed(1)} L ${Math.min(S_dom_x2, rightX + 5).toFixed(1)} ${topY.toFixed(1)}`;

  // ── Shaded area polygons ──────────────────────────────────────────────────

  // 1. Consumer surplus loss (red) — total trapezoid above P_world, below demand
  //    from Qs2_x to Qd_x at top (P_quota_y) and Qs1_x to Qd_world_x at bottom (P_world_y)
  const consumerLossPoly = [
    `${Qs2_x.toFixed(1)},${P_quota_y.toFixed(1)}`,
    `${Qd_x.toFixed(1)},${P_quota_y.toFixed(1)}`,
    `${Qd_world_x.toFixed(1)},${P_world_y.toFixed(1)}`,
    `${Qs1_x.toFixed(1)},${P_world_y.toFixed(1)}`,
  ].join(' ');

  // 2. Producer gain (green) — trapezoid left of supply between P_world and P_quota
  //    Points follow the supply curve left edge
  const producerGainPoly = [
    `${originX.toFixed(1)},${P_world_y.toFixed(1)}`,
    `${Qs1_x.toFixed(1)},${P_world_y.toFixed(1)}`,
    `${Qs2_x.toFixed(1)},${P_quota_y.toFixed(1)}`,
    `${originX.toFixed(1)},${P_quota_y.toFixed(1)}`,
  ].join(' ');

  // 3. Quota rent (blue) — rectangle between Qs2_x and Qd_x, between P_world and P_quota
  const quotaRentPoly = [
    `${Qs2_x.toFixed(1)},${P_world_y.toFixed(1)}`,
    `${Qd_x.toFixed(1)},${P_world_y.toFixed(1)}`,
    `${Qd_x.toFixed(1)},${P_quota_y.toFixed(1)}`,
    `${Qs2_x.toFixed(1)},${P_quota_y.toFixed(1)}`,
  ].join(' ');

  // 4. DWL left triangle — between Qs1_x and Qs2_x at price levels
  //    Vertices: (Qs1_x, P_world_y), (Qs2_x, P_world_y), (Qs2_x, P_quota_y)
  const dwlLeftPoly = [
    `${Qs1_x.toFixed(1)},${P_world_y.toFixed(1)}`,
    `${Qs2_x.toFixed(1)},${P_world_y.toFixed(1)}`,
    `${Qs2_x.toFixed(1)},${P_quota_y.toFixed(1)}`,
  ].join(' ');

  // 5. DWL right triangle — between Qd_x and Qd_world_x
  //    Vertices: (Qd_x, P_quota_y), (Qd_x, P_world_y), (Qd_world_x, P_world_y)
  const dwlRightPoly = [
    `${Qd_x.toFixed(1)},${P_quota_y.toFixed(1)}`,
    `${Qd_x.toFixed(1)},${P_world_y.toFixed(1)}`,
    `${Qd_world_x.toFixed(1)},${P_world_y.toFixed(1)}`,
  ].join(' ');

  // ── Label helper positions ────────────────────────────────────────────────
  const priceMidY      = (P_world_y + P_quota_y) / 2;
  const quotaRentMidX  = (Qs2_x + Qd_x) / 2;
  const dwlLeftMidX    = (Qs1_x + Qs2_x) / 2;
  const dwlRightMidX   = (Qd_x + Qd_world_x) / 2;
  const prodGainMidX   = (originX + Qs1_x) / 2 + 5;

  // Quota bracket: shown below x-axis
  const bracketY   = originY + 18;
  const bracketMidX = (Qs2_x + Qd_x) / 2;

  // ── Demand curve end point ────────────────────────────────────────────────
  const demandStartX = originX;
  const demandStartY = topY;
  const demandEndX   = rightX;
  const demandEndY   = originY;

  // ── SVG ──────────────────────────────────────────────────────────────────
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="100%" height="100%" font-family="sans-serif">

  <!-- ── Title ─────────────────────────────────────────────────────────── -->
  <text x="${W / 2}" y="17" text-anchor="middle" font-size="12" font-weight="bold"
        fill="#e2e8f0">Import Quota Effect</text>

  <!-- ── Axes ──────────────────────────────────────────────────────────── -->
  <!-- Y-axis -->
  <line x1="${originX}" y1="${originY}" x2="${originX}" y2="${topY - 8}"
        stroke="#475569" stroke-width="1.5"/>
  <!-- X-axis -->
  <line x1="${originX}" y1="${originY}" x2="${rightX + 10}" y2="${originY}"
        stroke="#475569" stroke-width="1.5"/>
  <!-- Arrowheads -->
  <polygon points="${rightX + 10},${originY - 4} ${rightX + 17},${originY} ${rightX + 10},${originY + 4}"
           fill="#475569"/>
  <polygon points="${originX - 4},${topY - 8} ${originX},${topY - 15} ${originX + 4},${topY - 8}"
           fill="#475569"/>
  <!-- Axis labels -->
  <text x="${rightX + 19}" y="${originY + 4}" text-anchor="start" font-size="11" fill="#94a3b8">Q</text>
  <text x="${originX}" y="${topY - 18}" text-anchor="middle" font-size="11" fill="#94a3b8">P</text>

  <!-- ── Shaded areas (drawn before curves) ────────────────────────────── -->

  <!-- Consumer surplus loss (red) -->
  <polygon points="${consumerLossPoly}"
           fill="rgba(239,68,68,0.18)" stroke="rgba(239,68,68,0.45)" stroke-width="0.5"/>

  <!-- Producer gain (green) -->
  <polygon points="${producerGainPoly}"
           fill="rgba(34,197,94,0.18)" stroke="rgba(34,197,94,0.45)" stroke-width="0.5"/>

  <!-- Quota rent (blue) -->
  <polygon points="${quotaRentPoly}"
           fill="rgba(59,130,246,0.25)" stroke="rgba(59,130,246,0.55)" stroke-width="0.5"/>

  <!-- DWL left triangle (orange) -->
  <polygon points="${dwlLeftPoly}"
           fill="rgba(245,158,11,0.40)" stroke="rgba(245,158,11,0.7)" stroke-width="0.5"/>

  <!-- DWL right triangle (orange) -->
  <polygon points="${dwlRightPoly}"
           fill="rgba(245,158,11,0.40)" stroke="rgba(245,158,11,0.7)" stroke-width="0.5"/>

  <!-- ── Domestic supply ghost (dashed, shows original S without quota) ── -->
  <path d="${S_dom_path}" fill="none" stroke="#22c55e" stroke-width="1.2"
        stroke-dasharray="5,4" opacity="0.35"/>

  <!-- ── Kinked supply curve S_domestic + Quota (solid green) ──────────── -->
  <path d="${supplyPath}" fill="none" stroke="#22c55e" stroke-width="2.2"
        stroke-linejoin="round" stroke-linecap="round"/>

  <!-- ── Demand curve D (red) ───────────────────────────────────────────── -->
  <line x1="${demandStartX}" y1="${demandStartY}" x2="${demandEndX}" y2="${demandEndY}"
        stroke="#f87171" stroke-width="2.2" stroke-linecap="round"/>

  <!-- ── World price P_world (dashed horizontal, full width) ───────────── -->
  <line x1="${originX}" y1="${P_world_y.toFixed(1)}" x2="${rightX}" y2="${P_world_y.toFixed(1)}"
        stroke="#f59e0b" stroke-width="1.4" stroke-dasharray="6,4"/>

  <!-- ── Quota price P_quota (dashed to demand intersection) ──────────── -->
  <line x1="${originX}" y1="${P_quota_y.toFixed(1)}" x2="${Qd_x.toFixed(1)}" y2="${P_quota_y.toFixed(1)}"
        stroke="#f59e0b" stroke-width="1.4" stroke-dasharray="6,4"/>

  <!-- ── Vertical guide lines from quantities to price levels ──────────── -->
  <!-- Q_s1 -->
  <line x1="${Qs1_x.toFixed(1)}" y1="${originY}" x2="${Qs1_x.toFixed(1)}" y2="${P_world_y.toFixed(1)}"
        stroke="#475569" stroke-width="0.8" stroke-dasharray="3,3"/>
  <!-- Q_quota = Q_s1 + quota (= Qs2_x) -->
  <line x1="${Qs2_x.toFixed(1)}" y1="${originY}" x2="${Qs2_x.toFixed(1)}" y2="${P_quota_y.toFixed(1)}"
        stroke="#475569" stroke-width="0.8" stroke-dasharray="3,3"/>
  <!-- Q_d -->
  <line x1="${Qd_x.toFixed(1)}" y1="${originY}" x2="${Qd_x.toFixed(1)}" y2="${P_quota_y.toFixed(1)}"
        stroke="#475569" stroke-width="0.8" stroke-dasharray="3,3"/>
  <!-- Q_d at world price -->
  <line x1="${Qd_world_x.toFixed(1)}" y1="${originY}" x2="${Qd_world_x.toFixed(1)}" y2="${P_world_y.toFixed(1)}"
        stroke="#475569" stroke-width="0.8" stroke-dasharray="3,3"/>

  <!-- ── Tick marks on x-axis ──────────────────────────────────────────── -->
  <line x1="${Qs1_x.toFixed(1)}" y1="${originY - 4}" x2="${Qs1_x.toFixed(1)}" y2="${originY + 4}"
        stroke="#475569" stroke-width="1"/>
  <line x1="${Qs2_x.toFixed(1)}" y1="${originY - 4}" x2="${Qs2_x.toFixed(1)}" y2="${originY + 4}"
        stroke="#475569" stroke-width="1"/>
  <line x1="${Qd_x.toFixed(1)}" y1="${originY - 4}" x2="${Qd_x.toFixed(1)}" y2="${originY + 4}"
        stroke="#475569" stroke-width="1"/>
  <line x1="${Qd_world_x.toFixed(1)}" y1="${originY - 4}" x2="${Qd_world_x.toFixed(1)}" y2="${originY + 4}"
        stroke="#475569" stroke-width="1"/>

  <!-- ── Quantity labels on x-axis — staggered to avoid crowding ───────── -->
  <!-- Qs1 and Qd may be very close; alternate row heights to prevent overlap -->
  <text x="${Qs1_x.toFixed(1)}" y="${originY + 14}" text-anchor="middle"
        font-size="9" fill="#94a3b8">Q<tspan dy="3" font-size="6.5">s1</tspan></text>
  <text x="${Qs2_x.toFixed(1)}" y="${originY + 24}" text-anchor="middle"
        font-size="9" fill="#94a3b8">Q<tspan dy="3" font-size="6.5">s2</tspan></text>
  <text x="${Qd_x.toFixed(1)}" y="${originY + 24}" text-anchor="middle"
        font-size="9" fill="#94a3b8">Q<tspan dy="3" font-size="6.5">d</tspan></text>

  <!-- ── Price labels on y-axis ────────────────────────────────────────── -->
  <rect x="${(originX - 36).toFixed(1)}" y="${(P_world_y - 7).toFixed(1)}" width="30" height="11" rx="2" fill="rgba(15,23,42,0.75)"/>
  <text x="${(originX - 7).toFixed(1)}" y="${(P_world_y + 4).toFixed(1)}" text-anchor="end"
        font-size="9" fill="#f59e0b">P<tspan dy="3" font-size="6.5">world</tspan></text>
  <rect x="${(originX - 34).toFixed(1)}" y="${(P_quota_y - 7).toFixed(1)}" width="28" height="11" rx="2" fill="rgba(15,23,42,0.75)"/>
  <text x="${(originX - 7).toFixed(1)}" y="${(P_quota_y + 4).toFixed(1)}" text-anchor="end"
        font-size="9" fill="#f59e0b">P<tspan dy="3" font-size="6.5">quota</tspan></text>

  <!-- ── Curve labels ───────────────────────────────────────────────────── -->
  <!-- Demand label -->
  <text x="${(rightX + 2).toFixed(1)}" y="${(originY + 1).toFixed(1)}" text-anchor="start"
        font-size="11" font-weight="bold" fill="#f87171">D</text>
  <!-- Kinked supply label — at top-right end of kinked supply path -->
  <text x="${Math.min(contEndX + 4, rightX + 4).toFixed(1)}" y="${(topY + 8).toFixed(1)}"
        text-anchor="start" font-size="10" font-weight="bold" fill="#22c55e">S+Q</text>
  <!-- Ghost domestic supply label — at top-right end, above kinked label -->
  <text x="${Math.min(S_dom_x2 + 4, rightX + 4).toFixed(1)}" y="${(topY + 20).toFixed(1)}"
        text-anchor="start" font-size="9" fill="#22c55e" opacity="0.55">S<tspan dy="3" font-size="6.5">d</tspan></text>

  <!-- ── Quota bracket below x-axis ────────────────────────────────────── -->
  <line x1="${Qs2_x.toFixed(1)}" y1="${(bracketY - 4).toFixed(1)}"
        x2="${Qs2_x.toFixed(1)}" y2="${(bracketY + 4).toFixed(1)}"
        stroke="#3b82f6" stroke-width="1.2"/>
  <line x1="${Qd_x.toFixed(1)}" y1="${(bracketY - 4).toFixed(1)}"
        x2="${Qd_x.toFixed(1)}" y2="${(bracketY + 4).toFixed(1)}"
        stroke="#3b82f6" stroke-width="1.2"/>
  <line x1="${Qs2_x.toFixed(1)}" y1="${bracketY.toFixed(1)}"
        x2="${Qd_x.toFixed(1)}" y2="${bracketY.toFixed(1)}"
        stroke="#3b82f6" stroke-width="1.2"/>
  <text x="${bracketMidX.toFixed(1)}" y="${(bracketY + 11).toFixed(1)}"
        text-anchor="middle" font-size="7.5" fill="#60a5fa">← quota →</text>

  <!-- ── Area labels ────────────────────────────────────────────────────── -->

  <!-- Consumer loss label — placed above the P_quota line to avoid crowding -->
  <text x="${((Qs2_x + Qd_x) / 2).toFixed(1)}" y="${(P_quota_y - 18).toFixed(1)}"
        text-anchor="middle" font-size="9" fill="#fca5a5">Consumer</text>
  <text x="${((Qs2_x + Qd_x) / 2).toFixed(1)}" y="${(P_quota_y - 7).toFixed(1)}"
        text-anchor="middle" font-size="9" fill="#fca5a5">Loss</text>

  <!-- Producer gain label -->
  <text x="${prodGainMidX.toFixed(1)}" y="${(priceMidY - 3).toFixed(1)}"
        text-anchor="middle" font-size="8.5" fill="#86efac">Producer</text>
  <text x="${prodGainMidX.toFixed(1)}" y="${(priceMidY + 8).toFixed(1)}"
        text-anchor="middle" font-size="8.5" fill="#86efac">Gain</text>

  <!-- Quota rent label (inside blue rectangle if wide enough) -->
  ${(Qd_x - Qs2_x) > 30
    ? `<text x="${quotaRentMidX.toFixed(1)}" y="${(priceMidY - 3).toFixed(1)}"
             text-anchor="middle" font-size="8.5" fill="#93c5fd">Quota</text>
       <text x="${quotaRentMidX.toFixed(1)}" y="${(priceMidY + 8).toFixed(1)}"
             text-anchor="middle" font-size="8.5" fill="#93c5fd">Rent</text>`
    : `<text x="${(Qd_x + 8).toFixed(1)}" y="${(priceMidY + 2).toFixed(1)}"
             text-anchor="start" font-size="8.5" fill="#93c5fd">Quota Rent</text>`
  }

  <!-- DWL labels — staggered vertically since triangles may be narrow and close -->
  <text x="${dwlLeftMidX.toFixed(1)}" y="${(priceMidY - 8).toFixed(1)}"
        text-anchor="middle" font-size="8" fill="#fbbf24">DWL</text>
  <text x="${dwlRightMidX.toFixed(1)}" y="${(priceMidY + 14).toFixed(1)}"
        text-anchor="middle" font-size="8" fill="#fbbf24">DWL</text>

</svg>`;
}

export default buildDiagram;
