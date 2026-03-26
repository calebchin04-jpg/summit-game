/**
 * diagram-subsidy.js
 * ES module — exports buildDiagram(params) returning an SVG string
 * showing the standard IB Economics domestic subsidy diagram.
 *
 * @param {{ subsidyRate?: number }} params
 *   subsidyRate: 0–1 scale controlling the size of the subsidy (default 0.25)
 * @returns {string} SVG markup
 */
export function buildDiagram(params = {}) {
  const subsidyRate = (params && params.subsidyRate != null)
    ? Math.max(0, Math.min(1, params.subsidyRate))
    : 0.25;

  // ── Canvas & axes ────────────────────────────────────────────────────────
  const W = 400, H = 300;
  const ox = 60,  oy = 245; // axes origin (bottom-left)
  const xEnd = 370, yEnd = 20;

  // ── Supply line S: upward-sloping ────────────────────────────────────────
  // From (80, 220) to (330, 50) — rise/run slope
  const Sx1 = 80,  Sy1 = 220;
  const Sx2 = 330, Sy2 = 50;

  // ── Demand line D: downward-sloping ──────────────────────────────────────
  // From (80, 50) to (330, 220)
  const Dx1 = 80,  Dy1 = 50;
  const Dx2 = 330, Dy2 = 220;

  // ── Original equilibrium (S ∩ D): midpoint of both lines ─────────────────
  // Both lines cross at x=205, y=135
  const Q1x = 205, P1y = 135;

  // ── Subsidy shift (in pixels) ─────────────────────────────────────────────
  // subsidyRate 0→1 maps to 0→80 px shift downward for S2
  const shift = subsidyRate * 80;

  // ── S2: subsidised supply (S shifted down by `shift` px) ─────────────────
  const S2x1 = Sx1, S2y1 = Sy1 + shift;
  const S2x2 = Sx2, S2y2 = Sy2 + shift;

  // ── New equilibrium: S2 ∩ D ──────────────────────────────────────────────
  // S slope in y/x: (Sy2-Sy1)/(Sx2-Sx1) = (50-220)/(330-80) = -170/250 = -0.68
  // D slope in y/x: (Dy2-Dy1)/(Dx2-Dx1) = (220-50)/(330-80) =  170/250 =  0.68
  // S2 line: y = S2y1 + sSlope*(x - S2x1)  where sSlope = -0.68
  // D  line: y = Dy1  + dSlope*(x - Dx1)   where dSlope =  0.68
  // Intersection: S2y1 + sSlope*(x - S2x1) = Dy1 + dSlope*(x - Dx1)
  const sSlope = (Sy2 - Sy1) / (Sx2 - Sx1); // -0.68
  const dSlope = (Dy2 - Dy1) / (Dx2 - Dx1); //  0.68
  // S2y1 + sSlope*(x - S2x1) = Dy1 + dSlope*(x - Dx1)
  // (sSlope - dSlope)*x = Dy1 - S2y1 + sSlope*S2x1 - dSlope*Dx1 ... wait:
  // S2y1 - sSlope*S2x1 + sSlope*x = Dy1 - dSlope*Dx1 + dSlope*x
  // (sSlope - dSlope)*x = (Dy1 - dSlope*Dx1) - (S2y1 - sSlope*S2x1)
  const S2b = S2y1 - sSlope * S2x1;
  const Db  = Dy1  - dSlope * Dx1;
  const Q2x = (Db - S2b) / (sSlope - dSlope);
  const P2y = Db + dSlope * Q2x; // consumer price (lower in value = higher price? No — lower SVG y = higher price)

  // Producer price: on S curve at Q2x quantity
  // (or equivalently P2y + shift, since S2 is S shifted down by shift)
  const Pprod_y = P2y - shift; // producer receives higher price (lower SVG y)

  // Clamp Q2 to axis range
  const Q2xClamped = Math.min(Q2x, xEnd - 10);

  // ── Shaded areas ──────────────────────────────────────────────────────────
  // All areas bounded between horizontal price lines and vertical quantity lines.
  // SVG y increases downward, so:
  //   P1y  = original price (intermediate y)
  //   P2y  = consumer price after subsidy (higher y = lower price paid by consumers)
  //   Pprod_y = producer price after subsidy (lower y = higher price received by producers)

  // 1. Consumer surplus gain (green):
  //    Rectangle from ox to Q1x, between P2y (new) and P1y (old).
  //    Consumers pay less → gain the band between P2y and P1y for Q1 units,
  //    plus the triangle from Q1 to Q2 (approximated as the rectangle here).
  //    Classic IB diagram: CS gain = trapezoid bounded by P2y, P1y, ox, Q2xClamped.
  const csPoints = [
    `${ox},${P1y}`,
    `${Q2xClamped},${P1y}`,
    `${Q2xClamped},${P2y}`,
    `${ox},${P2y}`,
  ].join(' ');

  // 2. Producer surplus gain (blue):
  //    Band between P1y and Pprod_y for output from ox to Q1x.
  //    Producers receive a higher effective price → gain band above P1.
  const psPoints = [
    `${ox},${Pprod_y}`,
    `${Q1x},${Pprod_y}`,
    `${Q1x},${P1y}`,
    `${ox},${P1y}`,
  ].join(' ');

  // 3. Government cost (red):
  //    Full subsidy rectangle = subsidy_per_unit × Q2
  //    = vertical distance (Pprod_y to P2y) × horizontal (ox to Q2xClamped)
  const govtPoints = [
    `${ox},${Pprod_y}`,
    `${Q2xClamped},${Pprod_y}`,
    `${Q2xClamped},${P2y}`,
    `${ox},${P2y}`,
  ].join(' ');

  // 4. DWL triangle (orange):
  //    Triangle between Q1 and Q2, between the subsidy band — represents
  //    efficiency loss from over-production.
  //    Vertices: (Q1x, P1y), (Q1x, P2y), (Q2xClamped, P2y)
  const dwlPoints = [
    `${Q1x},${P1y}`,
    `${Q1x},${P2y}`,
    `${Q2xClamped},${P2y}`,
  ].join(' ');

  // ── Axis tick helpers ─────────────────────────────────────────────────────
  const vDash = (x, yTop, yBot) =>
    `<line x1="${x}" y1="${yTop}" x2="${x}" y2="${yBot}" stroke="#f59e0b" stroke-width="1" stroke-dasharray="4,3"/>`;
  const hDash = (y, xLeft, xRight) =>
    `<line x1="${xLeft}" y1="${y}" x2="${xRight}" y2="${y}" stroke="#f59e0b" stroke-width="1" stroke-dasharray="4,3"/>`;

  // ── Label positions ───────────────────────────────────────────────────────
  // Three shaded areas share horizontal space so we use three distinct x columns
  // to prevent label bounding-box collisions at all subsidy rates:
  //
  //   LEFT   (~22% of ox→Q1x): Producer Surplus Gain (band Pprod_y → P1y)
  //   CENTRE (~60% of ox→Q1x): Consumer Surplus Gain (band P2y → P1y)
  //   RIGHT  (beyond Q1x):     Govt Cost (band Pprod_y → P2y, full width)
  //
  // DWL is placed above its triangle (just right of Q2x).

  // CS gain — centre column, at midpoint of its own price band
  const csLabelX  = ox + (Q1x - ox) * 0.60;
  const csLabelY  = (Pprod_y + P2y) / 2 - 6;

  // PS label — left column, upper half between Pprod and P1
  const psLabelX  = ox + (Q1x - ox) * 0.22;
  const psLabelY  = Pprod_y + (P1y - Pprod_y) * 0.40;

  // Govt cost — rightmost column: centred in x between Q1x and right edge of chart
  const govtLabelX = Q1x + (xEnd - Q1x) * 0.30;
  const govtLabelY = (Pprod_y + P2y) / 2 - 4;

  // DWL — small triangle at (Q1x,P1y)→(Q1x,P2y)→(Q2x,P2y); label sits above it
  const dwlLabelX  = Q1x + (Q2xClamped - Q1x) * 0.5;
  const dwlLabelY  = Math.min(P1y - 6, P2y - 2);

  // Pprod label — clamp to stay inside viewBox
  const PprodLabelY = Math.max(Pprod_y + 3, yEnd + 8);

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="100%" height="100%">

  <!-- Title -->
  <text x="${W / 2}" y="14" text-anchor="middle"
        font-family="sans-serif" font-size="11" font-weight="600"
        fill="#e2e8f0">Subsidy Effect</text>

  <!-- ── Shaded areas (drawn before curves) ─────────────────────────────── -->

  <!-- Government cost rectangle (red, semi-transparent) — full subsidy spend -->
  <polygon points="${govtPoints}"
           fill="rgba(239,68,68,0.22)" stroke="none"/>

  <!-- Consumer surplus gain (green, semi-transparent) -->
  <polygon points="${csPoints}"
           fill="rgba(34,197,94,0.22)" stroke="none"/>

  <!-- Producer surplus gain (blue, semi-transparent) -->
  <polygon points="${psPoints}"
           fill="rgba(96,165,250,0.25)" stroke="none"/>

  <!-- DWL triangle (orange, semi-transparent) -->
  <polygon points="${dwlPoints}"
           fill="rgba(249,115,22,0.38)" stroke="none"/>

  <!-- ── Axes ───────────────────────────────────────────────────────────── -->
  <!-- Y-axis -->
  <line x1="${ox}" y1="${oy}" x2="${ox}" y2="${yEnd}"
        stroke="#475569" stroke-width="1.5"/>
  <!-- X-axis -->
  <line x1="${ox}" y1="${oy}" x2="${xEnd}" y2="${oy}"
        stroke="#475569" stroke-width="1.5"/>

  <!-- Arrowheads -->
  <polygon points="${xEnd},${oy - 4} ${xEnd + 7},${oy} ${xEnd},${oy + 4}"
           fill="#475569"/>
  <polygon points="${ox - 4},${yEnd} ${ox},${yEnd - 7} ${ox + 4},${yEnd}"
           fill="#475569"/>

  <!-- Axis labels -->
  <text x="${xEnd + 10}" y="${oy + 4}" font-family="sans-serif" font-size="11"
        fill="#94a3b8">Q</text>
  <text x="${ox}" y="${yEnd - 9}" font-family="sans-serif" font-size="11"
        text-anchor="middle" fill="#94a3b8">P</text>

  <!-- ── Supply curve S (solid green) ──────────────────────────────────── -->
  <line x1="${Sx1}" y1="${Sy1}" x2="${Sx2}" y2="${Sy2}"
        stroke="#22c55e" stroke-width="2" stroke-linecap="round"/>
  <text x="${Sx2 - 14}" y="${Sy2 - 8}" font-family="sans-serif" font-size="10" font-weight="bold"
        fill="#22c55e">S</text>

  <!-- ── Supply curve S2 / S+subsidy (dashed, lighter green) ───────────── -->
  <line x1="${S2x1}" y1="${S2y1}" x2="${S2x2}" y2="${S2y2}"
        stroke="#4ade80" stroke-width="1.8" stroke-dasharray="6,3"
        stroke-linecap="round"/>
  <text x="${S2x2 + 4}" y="${Math.min(S2y2 + 4, 236).toFixed(1)}" font-family="sans-serif" font-size="10" font-weight="bold"
        fill="#4ade80">S<tspan dy="3" font-size="7">2</tspan></text>

  <!-- ── Demand curve D (red) ───────────────────────────────────────────── -->
  <line x1="${Dx1}" y1="${Dy1}" x2="${Dx2}" y2="${Dy2}"
        stroke="#f87171" stroke-width="2" stroke-linecap="round"/>
  <text x="${Dx2 + 4}" y="${Dy2 - 4}" font-family="sans-serif" font-size="10" font-weight="bold"
        fill="#f87171">D</text>

  <!-- ── Price lines (dashed amber) ────────────────────────────────────── -->
  <!-- P1 (original equilibrium price) -->
  ${hDash(P1y, ox, Q1x)}
  <!-- P2 (consumer price after subsidy) -->
  ${hDash(P2y, ox, Q2xClamped)}
  <!-- Pprod (producer price after subsidy) -->
  <line x1="${ox}" y1="${Pprod_y}" x2="${Q2xClamped}" y2="${Pprod_y}"
        stroke="#f59e0b" stroke-width="0.9" stroke-dasharray="3,3" opacity="0.7"/>

  <!-- ── Quantity guide lines (dashed) ─────────────────────────────────── -->
  <!-- Q1 vertical -->
  ${vDash(Q1x, P1y, oy)}
  <!-- Q2 vertical -->
  ${vDash(Q2xClamped, P2y, oy)}

  <!-- ── Y-axis tick labels ─────────────────────────────────────────────── -->
  <!-- Ensure at least 12px vertical clearance between stacked price labels -->
  <text x="${ox - 5}" y="${Math.min(P1y + 4, P2y - 10)}" font-family="sans-serif" font-size="9"
        text-anchor="end" fill="#94a3b8">P₁</text>
  <text x="${ox - 5}" y="${Math.max(P2y + 4, P1y + 15)}" font-family="sans-serif" font-size="9"
        text-anchor="end" fill="#94a3b8">P₂</text>
  <text x="${ox - 5}" y="${Math.min(PprodLabelY, P1y - 14)}" font-family="sans-serif" font-size="9"
        text-anchor="end" fill="#94a3b8">P<tspan dy="3" font-size="6.5">prod</tspan></text>

  <!-- ── X-axis tick labels ─────────────────────────────────────────────── -->
  <text x="${Q1x}" y="${oy + 13}" font-family="sans-serif" font-size="9"
        text-anchor="middle" fill="#94a3b8">Q₁</text>
  <text x="${Q2xClamped}" y="${oy + 13}" font-family="sans-serif" font-size="9"
        text-anchor="middle" fill="#94a3b8">Q₂</text>

  <!-- ── Area labels ────────────────────────────────────────────────────── -->
  <!-- Consumer surplus gain -->
  <text x="${csLabelX}" y="${csLabelY}" font-family="sans-serif" font-size="9"
        text-anchor="middle" fill="#4ade80">Consumer</text>
  <text x="${csLabelX}" y="${csLabelY + 11}" font-family="sans-serif" font-size="9"
        text-anchor="middle" fill="#4ade80">Surplus Gain</text>

  <!-- Producer surplus gain -->
  <text x="${psLabelX}" y="${psLabelY}" font-family="sans-serif" font-size="9"
        text-anchor="middle" fill="#93c5fd">Producer</text>
  <text x="${psLabelX}" y="${psLabelY + 11}" font-family="sans-serif" font-size="9"
        text-anchor="middle" fill="#93c5fd">Surplus Gain</text>

  <!-- Government cost -->
  <text x="${govtLabelX}" y="${govtLabelY}" font-family="sans-serif" font-size="9"
        text-anchor="middle" fill="#fca5a5">Govt</text>
  <text x="${govtLabelX}" y="${govtLabelY + 11}" font-family="sans-serif" font-size="9"
        text-anchor="middle" fill="#fca5a5">Cost</text>

  <!-- DWL -->
  <text x="${dwlLabelX}" y="${dwlLabelY}" font-family="sans-serif" font-size="8.5"
        text-anchor="middle" fill="#fb923c">DWL</text>

</svg>`;
}

export default buildDiagram;
