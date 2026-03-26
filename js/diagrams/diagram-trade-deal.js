/**
 * diagram-trade-deal.js
 * Builds an SVG string showing the standard IB Economics free trade deal diagram.
 * Designed for the dark-themed Summit game UI.
 *
 * @param {Object} params
 * @param {number} [params.openness=0.5] - How much prices differ (0–1); higher = larger P gap.
 * @returns {string} SVG markup string.
 */
export function buildDiagram(params = {}) {
  const openness = Math.min(1, Math.max(0, params.openness ?? 0.5));

  // ── Geometry constants ────────────────────────────────────────────────────
  // viewBox: 400 × 300
  // Chart area: x in [70, 340], y in [25, 240]
  // Supply S: (70, 220) → (340, 45)   upward sloping
  // Demand D: (70, 45)  → (340, 220)  downward sloping
  // Both lines have the same absolute slope: (220-45)/(340-70) = 175/270

  const SX1 = 70,  SY1 = 220, SX2 = 340, SY2 = 45;   // supply endpoints
  const DX1 = 70,  DY1 = 45,  DX2 = 340, DY2 = 220;   // demand endpoints

  // Intersection (autarky equilibrium) — midpoint since slopes are symmetric
  const xAuto = (SX1 + SX2) / 2;   // 205
  const yAuto = (SY1 + SY2) / 2;   // 132.5

  // World price sits below autarky price.
  // openness=0 => P_world almost equals P_auto (yWorld ≈ yAuto)
  // openness=1 => P_world much lower (yWorld larger in SVG coords)
  const maxDrop = 65;   // max vertical separation in SVG units
  const yWorld = Math.round(yAuto + openness * maxDrop);

  // Slope helpers
  function supplyY(x) {
    return SY1 + (SY2 - SY1) / (SX2 - SX1) * (x - SX1);
  }
  function supplyX(y) {
    return SX1 + (y - SY1) * (SX2 - SX1) / (SY2 - SY1);
  }
  function demandX(y) {
    return DX1 + (y - DY1) * (DX2 - DX1) / (DY2 - DY1);
  }

  // At P_world: Q_s is where supply curve hits yWorld; Q_d is where demand hits yWorld
  const xQs = Math.round(supplyX(yWorld));
  const xQd = Math.round(demandX(yWorld));

  // ── Layout ────────────────────────────────────────────────────────────────
  const axisOriginX = 60;   // y-axis x position
  const axisOriginY = 245;  // x-axis y position
  const axisEndX    = 355;  // x-axis right end
  const axisTopY    = 22;   // y-axis top

  // ── Shaded welfare areas ──────────────────────────────────────────────────

  // 1. Consumer surplus gain (green trapezoid):
  //    Area between P_autarky and P_world, under the demand curve.
  //    Vertices: (axisOriginX, yAuto) → (xAuto, yAuto) → (xQd, yWorld) → (axisOriginX, yWorld)
  const csGainPoints = [
    [axisOriginX, yAuto],
    [xAuto,       yAuto],
    [xQd,         yWorld],
    [axisOriginX, yWorld],
  ].map(([x, y]) => `${x},${y}`).join(' ');

  // 2. Producer surplus loss (red trapezoid):
  //    Area between P_autarky and P_world, above the supply curve on the left.
  //    Vertices: (axisOriginX, yWorld) → (xQs, yWorld) → (xAuto, yAuto) → (axisOriginX, yAuto)
  const psLossPoints = [
    [axisOriginX, yWorld],
    [xQs,         yWorld],
    [xAuto,       yAuto],
    [axisOriginX, yAuto],
  ].map(([x, y]) => `${x},${y}`).join(' ');

  // 3. Net welfare gain — two blue Harberger triangles (DWL eliminated):
  //    Left triangle (production side): (xQs, yWorld) — (xAuto, yWorld) — (xAuto, yAuto)
  //    Right triangle (consumption side): (xAuto, yWorld) — (xQd, yWorld) — (xAuto, yAuto)
  const netGainLeftPts = [
    [xQs,   yWorld],
    [xAuto, yWorld],
    [xAuto, yAuto],
  ].map(([x, y]) => `${x},${y}`).join(' ');

  const netGainRightPts = [
    [xAuto, yWorld],
    [xQd,   yWorld],
    [xAuto, yAuto],
  ].map(([x, y]) => `${x},${y}`).join(' ');

  // ── Imports bracket ───────────────────────────────────────────────────────
  const arrowY       = yWorld;           // sits on the world price line
  const bracketLiftY = arrowY + 18;      // arrow drawn below the line to avoid clutter
  const xImportsMid  = Math.round((xQs + xQd) / 2);

  // ── Area label positions ──────────────────────────────────────────────────
  // Consumer gain: biased further right/up within the large trapezoid to avoid PS label
  const csLabelX = Math.round(axisOriginX + (xAuto - axisOriginX) * 0.62);
  const csLabelY = Math.round((yAuto + yWorld) / 2) - 8;

  // Producer loss: biased left toward y-axis, lower in its trapezoid
  const psLabelX = Math.round(axisOriginX + (xQs - axisOriginX) * 0.45);
  const psLabelY = Math.round(yAuto + (yWorld - yAuto) * 0.78);

  // Net gain: centred between the two blue triangles, just above world price line
  const ngLabelX = xAuto;
  const ngLabelY = Math.round(yWorld - 10);

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300" width="100%" height="100%" font-family="sans-serif">

  <!-- ── Title ──────────────────────────────────────────────────────────── -->
  <text x="200" y="16" text-anchor="middle" font-size="12" font-weight="bold"
    fill="#e2e8f0">Free Trade Deal Effect</text>

  <!-- ── Shaded areas (drawn behind curves) ─────────────────────────────── -->

  <!-- Consumer surplus gain (green) -->
  <polygon points="${csGainPoints}"
    fill="rgba(34,197,94,0.22)" stroke="rgba(34,197,94,0.45)" stroke-width="0.5"/>

  <!-- Producer surplus loss (red) -->
  <polygon points="${psLossPoints}"
    fill="rgba(248,113,113,0.22)" stroke="rgba(248,113,113,0.45)" stroke-width="0.5"/>

  <!-- Net welfare gain — left triangle (blue) -->
  <polygon points="${netGainLeftPts}"
    fill="rgba(59,130,246,0.30)" stroke="rgba(59,130,246,0.55)" stroke-width="0.5"/>

  <!-- Net welfare gain — right triangle (blue) -->
  <polygon points="${netGainRightPts}"
    fill="rgba(59,130,246,0.30)" stroke="rgba(59,130,246,0.55)" stroke-width="0.5"/>

  <!-- ── Axes ────────────────────────────────────────────────────────────── -->
  <!-- Y-axis -->
  <line x1="${axisOriginX}" y1="${axisOriginY}" x2="${axisOriginX}" y2="${axisTopY}"
    stroke="#475569" stroke-width="1.5"/>
  <!-- X-axis -->
  <line x1="${axisOriginX}" y1="${axisOriginY}" x2="${axisEndX}" y2="${axisOriginY}"
    stroke="#475569" stroke-width="1.5"/>
  <!-- Y-axis arrowhead -->
  <polygon points="${axisOriginX - 4},${axisTopY + 2} ${axisOriginX},${axisTopY - 6} ${axisOriginX + 4},${axisTopY + 2}"
    fill="#475569"/>
  <!-- X-axis arrowhead -->
  <polygon points="${axisEndX - 2},${axisOriginY - 4} ${axisEndX + 6},${axisOriginY} ${axisEndX - 2},${axisOriginY + 4}"
    fill="#475569"/>
  <!-- Axis labels -->
  <text x="${axisOriginX}" y="${axisTopY - 8}" text-anchor="middle" font-size="11"
    fill="#94a3b8">P</text>
  <text x="${axisEndX + 10}" y="${axisOriginY + 4}" text-anchor="middle" font-size="11"
    fill="#94a3b8">Q</text>

  <!-- ── Supply curve (S) — green, upward sloping ─────────────────────── -->
  <line x1="${SX1}" y1="${SY1}" x2="${SX2}" y2="${SY2}"
    stroke="#22c55e" stroke-width="2" stroke-linecap="round"/>
  <text x="${SX2 + 4}" y="${SY2 + 5}" fill="#22c55e" font-size="10" font-weight="bold">S</text>

  <!-- ── Demand curve (D) — red, downward sloping ───────────────────────── -->
  <line x1="${DX1}" y1="${DY1}" x2="${DX2}" y2="${DY2}"
    stroke="#f87171" stroke-width="2" stroke-linecap="round"/>
  <text x="${DX2 + 4}" y="${DY2 - 4}" fill="#f87171" font-size="10" font-weight="bold">D</text>

  <!-- ── Autarky equilibrium dashed guides ──────────────────────────────── -->
  <!-- Horizontal: y-axis → equilibrium point -->
  <line x1="${axisOriginX}" y1="${yAuto}" x2="${xAuto}" y2="${yAuto}"
    stroke="#475569" stroke-width="1" stroke-dasharray="4,3"/>
  <!-- Vertical: equilibrium → x-axis -->
  <line x1="${xAuto}" y1="${yAuto}" x2="${xAuto}" y2="${axisOriginY}"
    stroke="#475569" stroke-width="1" stroke-dasharray="4,3"/>
  <!-- Equilibrium dot -->
  <circle cx="${xAuto}" cy="${yAuto}" r="3.5" fill="#94a3b8"/>

  <!-- ── P_autarky label on y-axis ──────────────────────────────────────── -->
  <line x1="${axisOriginX - 4}" y1="${yAuto}" x2="${axisOriginX}" y2="${yAuto}"
    stroke="#f59e0b" stroke-width="1"/>
  <rect x="${axisOriginX - 36}" y="${yAuto - 7}" width="30" height="11" rx="2" fill="rgba(15,23,42,0.75)"/>
  <text x="${axisOriginX - 7}" y="${yAuto + 4}" text-anchor="end" font-size="9"
    fill="#f59e0b">P<tspan dy="3" font-size="6.5">auto</tspan></text>

  <!-- ── World price line (dashed amber) ────────────────────────────────── -->
  <line x1="${axisOriginX}" y1="${yWorld}" x2="${xQd}" y2="${yWorld}"
    stroke="#f59e0b" stroke-width="1.5" stroke-dasharray="5,3"/>

  <!-- ── P_world label on y-axis ────────────────────────────────────────── -->
  <line x1="${axisOriginX - 4}" y1="${yWorld}" x2="${axisOriginX}" y2="${yWorld}"
    stroke="#f59e0b" stroke-width="1"/>
  <rect x="${axisOriginX - 36}" y="${yWorld - 7}" width="30" height="11" rx="2" fill="rgba(15,23,42,0.75)"/>
  <text x="${axisOriginX - 7}" y="${yWorld + 4}" text-anchor="end" font-size="9"
    fill="#f59e0b">P<tspan dy="3" font-size="6.5">world</tspan></text>

  <!-- ── Vertical dashed guides for Q_s and Q_d ────────────────────────── -->
  <line x1="${xQs}" y1="${yWorld}" x2="${xQs}" y2="${axisOriginY}"
    stroke="#475569" stroke-width="1" stroke-dasharray="3,3"/>
  <line x1="${xQd}" y1="${yWorld}" x2="${xQd}" y2="${axisOriginY}"
    stroke="#475569" stroke-width="1" stroke-dasharray="3,3"/>

  <!-- Dots at Q_s and Q_d on the world price line -->
  <circle cx="${xQs}" cy="${yWorld}" r="3" fill="#22c55e"/>
  <circle cx="${xQd}" cy="${yWorld}" r="3" fill="#f87171"/>

  <!-- ── X-axis quantity tick labels ────────────────────────────────────── -->
  <!-- Q_s -->
  <line x1="${xQs}" y1="${axisOriginY}" x2="${xQs}" y2="${axisOriginY + 4}"
    stroke="#475569" stroke-width="1"/>
  <text x="${xQs}" y="${axisOriginY + 14}" text-anchor="middle" font-size="9"
    fill="#94a3b8">Q<tspan dy="3" font-size="6.5">s</tspan></text>

  <!-- Q_auto (autarky equilibrium quantity) -->
  <line x1="${xAuto}" y1="${axisOriginY}" x2="${xAuto}" y2="${axisOriginY + 4}"
    stroke="#475569" stroke-width="1"/>
  <text x="${xAuto}" y="${axisOriginY + 14}" text-anchor="middle" font-size="9"
    fill="#94a3b8">Q<tspan dy="3" font-size="6.5">a</tspan></text>

  <!-- Q_d -->
  <line x1="${xQd}" y1="${axisOriginY}" x2="${xQd}" y2="${axisOriginY + 4}"
    stroke="#475569" stroke-width="1"/>
  <text x="${xQd}" y="${axisOriginY + 14}" text-anchor="middle" font-size="9"
    fill="#94a3b8">Q<tspan dy="3" font-size="6.5">d</tspan></text>

  <!-- ── Imports bracket: horizontal arrow from Q_s to Q_d ──────────────── -->
  <!-- Main horizontal line of the bracket -->
  <line x1="${xQs}" y1="${bracketLiftY}" x2="${xQd}" y2="${bracketLiftY}"
    stroke="#f59e0b" stroke-width="1.5"/>
  <!-- Left arrowhead (pointing left toward Q_s) -->
  <polygon points="${xQs},${bracketLiftY} ${xQs + 7},${bracketLiftY - 3.5} ${xQs + 7},${bracketLiftY + 3.5}"
    fill="#f59e0b"/>
  <!-- Right arrowhead (pointing right toward Q_d) -->
  <polygon points="${xQd},${bracketLiftY} ${xQd - 7},${bracketLiftY - 3.5} ${xQd - 7},${bracketLiftY + 3.5}"
    fill="#f59e0b"/>
  <!-- Vertical serifs at Q_s and Q_d -->
  <line x1="${xQs}" y1="${bracketLiftY - 5}" x2="${xQs}" y2="${bracketLiftY + 5}"
    stroke="#f59e0b" stroke-width="1"/>
  <line x1="${xQd}" y1="${bracketLiftY - 5}" x2="${xQd}" y2="${bracketLiftY + 5}"
    stroke="#f59e0b" stroke-width="1"/>
  <!-- Imports label -->
  <text x="${xImportsMid}" y="${bracketLiftY + 15}" text-anchor="middle" font-size="9"
    fill="#f59e0b">Imports</text>

  <!-- ── Area labels ────────────────────────────────────────────────────── -->
  <!-- Consumer surplus gain label (green) -->
  <text x="${csLabelX}" y="${csLabelY - 5}" text-anchor="middle" font-size="9"
    fill="#4ade80">Consumer</text>
  <text x="${csLabelX}" y="${csLabelY + 7}" text-anchor="middle" font-size="9"
    fill="#4ade80">Surplus Gain</text>

  <!-- Producer surplus loss label (red) — only if area is large enough -->
  ${(xQs - axisOriginX) > 30 ? `
  <text x="${psLabelX}" y="${psLabelY - 4}" text-anchor="middle" font-size="9"
    fill="#f87171">Producer</text>
  <text x="${psLabelX}" y="${psLabelY + 8}" text-anchor="middle" font-size="9"
    fill="#f87171">Loss</text>` : ''}

  <!-- Net welfare gain labels (blue) on the two triangles -->
  ${(xQd - xQs) > 30 ? `
  <text x="${ngLabelX}" y="${ngLabelY}" text-anchor="middle" font-size="9"
    fill="#60a5fa">Net Gain</text>` : ''}

</svg>`;
}

export default buildDiagram;
