/**
 * diagram-trade-bloc.js
 * Builds an SVG string showing Trade Creation vs Trade Diversion effects
 * of a trade bloc / customs union — IB Economics HL.
 *
 * Two side-by-side mini supply/demand panels:
 *   Left  — Trade Creation: domestic high-cost producer replaced by
 *            efficient bloc partner (net welfare gain).
 *   Right — Trade Diversion: efficient world supplier replaced by
 *            less-efficient bloc partner due to common external tariff
 *            (net welfare cost).
 *
 * @param {Object} params
 * @param {number} [params.blocSize=0.5] - Size/influence of the bloc (0–1).
 *   Scales how large the price gaps appear in each panel.
 * @returns {string} SVG markup string.
 */
export function buildDiagram(params = {}) {
  const blocSize = Math.min(1, Math.max(0, params.blocSize ?? 0.5));

  // ── Color tokens ────────────────────────────────────────────────────────────
  const C = {
    axis:    '#475569',
    gain:    '#22c55e',
    loss:    '#f87171',
    neutral: '#60a5fa',
    text:    '#94a3b8',
    title:   '#e2e8f0',
    amber:   '#f59e0b',
  };

  // ── SVG helpers ─────────────────────────────────────────────────────────────
  const line = (x1, y1, x2, y2, stroke, sw = 1.5, extra = '') =>
    `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${stroke}" stroke-width="${sw}" ${extra}/>`;

  const dashed = (x1, y1, x2, y2, stroke, sw = 1.2) =>
    line(x1, y1, x2, y2, stroke, sw, 'stroke-dasharray="5,3"');

  const txt = (x, y, content, anchor = 'middle', fill = C.text, fs = 9, fw = 'normal') =>
    `<text x="${x}" y="${y}" text-anchor="${anchor}" font-size="${fs}" font-family="sans-serif" fill="${fill}" font-weight="${fw}">${content}</text>`;

  const poly = (points, fill, stroke, sw = 0.75) =>
    `<polygon points="${points}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`;

  // ── Panel factory ────────────────────────────────────────────────────────────
  // Renders one mini supply/demand diagram into a 180×210 coordinate space,
  // then translated via a <g> to the correct panel position.
  //
  // priceHigh  — y-coord of the higher price line  (small y = high on screen)
  // priceLow   — y-coord of the lower  price line
  // supplyColor — color of the domestic supply line (shown for reference)
  // areaFill   — fill color for the welfare change area
  // areaLabel  — short label for the shaded area
  // lines      — array of { y, color, label } for horizontal price lines
  // isGain     — true → green badge, false → red badge

  function panel({
    ox, oy,          // panel origin in the master SVG
    pw, ph,          // panel width & height
    title,
    pDomestic,       // y for domestic / protected price
    pBloc,           // y for bloc-partner price
    pWorld,          // y for world price (only in diversion panel)
    showWorld,       // boolean
    gainColor,
    gainLabel,
    costColor,
    costLabel,
    netLabel,
    netColor,
  }) {
    // Axis layout within panel
    const ax0 = 28, ay0 = ph - 28;   // axis origin (bottom-left of data area)
    const axE = pw - 8;               // axis end x
    const ayT = 26;                   // axis top y

    // Supply/Demand lines cross at equilibrium (midpoint)
    const eqX = (ax0 + axE) / 2;
    const eqY = (ay0 + ayT) / 2;

    // Slope: lines span the full axis range
    const dx = axE - ax0;
    const dy = ay0 - ayT;

    // Supply: bottom-left → top-right  (y decreases as x increases)
    // S: y = ay0 - (x - ax0) * dy/dx  →  x = ax0 + (ay0 - y) * dx/dy
    const sX = y => ax0 + (ay0 - y) * dx / dy;

    // Demand: top-left → bottom-right
    // D: y = ayT + (x - ax0) * dy/dx  →  x = ax0 + (y - ayT) * dx/dy
    const dX = y => ax0 + (y - ayT) * dx / dy;

    // ── Quantities at each price ──────────────────────────────────────────
    const qsDom  = sX(pDomestic);   // domestic supply at protected price
    const qdDom  = dX(pDomestic);   // domestic demand at protected price
    const qsBloc = sX(pBloc);       // domestic supply at bloc price
    const qdBloc = dX(pBloc);       // domestic demand at bloc price

    let qsWorld, qdWorld;
    if (showWorld) {
      qsWorld = sX(pWorld);
      qdWorld = dX(pWorld);
    }

    // ── Shaded areas ─────────────────────────────────────────────────────
    let areas = '';

    if (!showWorld) {
      // Trade Creation panel
      // Consumer surplus gain: trapezoid above P_bloc, below P_domestic
      // from qsBloc to qdBloc (full consumer gain strip)
      areas += poly(
        `${qsBloc},${pDomestic} ${qdDom},${pDomestic} ${qdBloc},${pBloc} ${qsBloc},${pBloc}`,
        `rgba(34,197,94,0.22)`, `rgba(34,197,94,0.5)`
      );
      // Production efficiency gain (left triangle): supply saved
      areas += poly(
        `${qsDom},${pDomestic} ${qsBloc},${pDomestic} ${qsBloc},${pBloc}`,
        `rgba(34,197,94,0.35)`, `rgba(34,197,94,0.65)`
      );
      // Consumption gain (right triangle)
      areas += poly(
        `${qdDom},${pDomestic} ${qdBloc},${pBloc} ${qdDom},${pBloc}`,
        `rgba(34,197,94,0.35)`, `rgba(34,197,94,0.65)`
      );
    } else {
      // Trade Diversion panel
      // Consumer gains from moving from P_domestic to P_bloc (green)
      areas += poly(
        `${qsDom},${pDomestic} ${qdDom},${pDomestic} ${qdBloc},${pBloc} ${qsBloc},${pBloc}`,
        `rgba(34,197,94,0.15)`, `rgba(34,197,94,0.35)`
      );
      // Trade diversion cost strip between P_world and P_bloc (red/amber)
      // = extra cost of buying from bloc partner vs cheap world supplier
      const importQs = qsBloc;
      const importQd = qdBloc;
      areas += poly(
        `${importQs},${pBloc} ${importQd},${pBloc} ${importQd},${pWorld} ${importQs},${pWorld}`,
        `rgba(248,113,113,0.30)`, `rgba(248,113,113,0.60)`
      );
    }

    // ── Price lines ───────────────────────────────────────────────────────
    const priceLines = [
      dashed(ax0, pDomestic, axE, pDomestic, C.axis, 1.0),
      dashed(ax0, pBloc,     axE, pBloc,     C.neutral, 1.2),
      ...(showWorld ? [dashed(ax0, pWorld, axE, pWorld, C.loss, 1.0)] : []),
    ];

    // ── Vertical quantity guides ──────────────────────────────────────────
    const vGuides = [
      dashed(qsDom,  pDomestic, qsDom,  ay0, C.axis, 0.6),
      dashed(qdDom,  pDomestic, qdDom,  ay0, C.axis, 0.6),
      dashed(qsBloc, pBloc,     qsBloc, ay0, C.axis, 0.6),
      dashed(qdBloc, pBloc,     qdBloc, ay0, C.axis, 0.6),
    ];

    // ── Net welfare badge ─────────────────────────────────────────────────
    const badgeFill  = netColor === 'gain' ? 'rgba(34,197,94,0.20)' : 'rgba(248,113,113,0.20)';
    const badgeStroke = netColor === 'gain' ? 'rgba(34,197,94,0.60)' : 'rgba(248,113,113,0.60)';
    const badgeTxt   = netColor === 'gain' ? C.gain : C.loss;
    const badge = `
      <rect x="${ax0}" y="${ph - 24}" width="${axE - ax0}" height="14"
        fill="${badgeFill}" stroke="${badgeStroke}" stroke-width="0.75" rx="3"/>
      ${txt((ax0 + axE) / 2, ph - 13, netLabel, 'middle', badgeTxt, 8, 'bold')}`;

    // ── Price labels ──────────────────────────────────────────────────────
    const priceLabels = [
      txt(ax0 - 2, pDomestic + 3.5, 'P<tspan dy="3" font-size="5.5">dom</tspan>', 'end', C.axis, 8),
      txt(ax0 - 2, pBloc     + 3.5, 'P<tspan dy="3" font-size="5.5">bloc</tspan>','end', C.neutral, 8),
      ...(showWorld ? [txt(ax0 - 2, pWorld + 3.5, 'P<tspan dy="3" font-size="5.5">world</tspan>', 'end', C.loss, 8)] : []),
    ];

    // ── Quantity labels — alternating row heights to prevent crowding ─────
    const qLabels = [
      txt(qdDom,  ay0 + 10, 'Qd₀', 'middle', C.text, 7),
      txt(qsBloc, ay0 + 18, 'Qs₁', 'middle', C.text, 7),
      txt(qdBloc, ay0 + 10, 'Qd₁', 'middle', C.text, 7),
      txt(qsDom,  ay0 + 18, 'Qs₀', 'middle', C.text, 7),
    ];

    const svgContent = `
  <!-- ── Panel: ${title} ── -->
  <g transform="translate(${ox},${oy})">

    <!-- Title -->
    ${txt(pw / 2, 16, title, 'middle', C.title, 9.5, 'bold')}

    <!-- Shaded areas -->
    ${areas}

    <!-- Axes -->
    ${line(ax0, ay0, ax0, ayT, C.axis, 1.2)}
    ${line(ax0, ay0, axE, ay0, C.axis, 1.2)}
    <!-- Axis arrows -->
    <polygon points="${axE},${ay0 - 3} ${axE + 5},${ay0} ${axE},${ay0 + 3}" fill="${C.axis}"/>
    <polygon points="${ax0 - 3},${ayT} ${ax0},${ayT - 5} ${ax0 + 3},${ayT}" fill="${C.axis}"/>
    ${txt(axE + 7, ay0 + 3.5, 'Q', 'middle', C.text, 10)}
    ${txt(ax0 - 5, ayT - 1, 'P', 'middle', C.text, 10)}

    <!-- Price lines -->
    ${priceLines.join('\n    ')}

    <!-- Vertical guides -->
    ${vGuides.join('\n    ')}

    <!-- Supply curve S -->
    ${line(ax0, ay0, axE, ayT, C.gain, 1.8, 'stroke-linecap="round"')}
    ${txt(axE + 2, ayT + 3, 'S', 'start', C.gain, 9)}

    <!-- Demand curve D -->
    ${line(ax0, ayT, axE, ay0, C.loss, 1.8, 'stroke-linecap="round"')}
    ${txt(axE + 2, ay0 - 1, 'D', 'start', C.loss, 9)}

    <!-- Bloc partner supply line (flat / lower) -->
    ${line(ax0, pBloc, axE, pBloc, C.neutral, 1.4, 'stroke-linecap="round"')}

    <!-- Price & quantity labels -->
    ${priceLabels.join('\n    ')}
    ${qLabels.join('\n    ')}

    <!-- Net welfare badge -->
    ${badge}
  </g>`;

    return svgContent;
  }

  // ── Compute price y-coords from blocSize ────────────────────────────────────
  // Panel dimensions (within the 400×300 viewBox)
  const panelW  = 175;
  const panelH  = 255;
  const leftOX  = 8;
  const rightOX = 214;
  const panelOY = 32;   // leave room for main title

  // Vertical range for prices (ay0 = panelH-28, ayT = 26, midpoint ≈ 120)
  const ay0 = panelH - 28;
  const ayT = 26;
  const mid = (ay0 + ayT) / 2;  // ≈ 111.5

  // Trade Creation panel: domestic price is high, bloc price is lower
  // blocSize scales the gap
  const tcGap       = 30 + blocSize * 40;   // gap between P_dom and P_bloc
  const tcPDomestic = mid - tcGap * 0.45;   // above midpoint
  const tcPBloc     = mid + tcGap * 0.55;   // below midpoint

  // Trade Diversion panel: P_dom (with tariff) > P_bloc (partner) > P_world
  const tdGapDomBloc  = 20 + blocSize * 25;
  const tdGapBlocWorld = 18 + blocSize * 20;
  const tdPDomestic   = mid - tdGapDomBloc * 0.6;
  const tdPBloc       = mid + tdGapDomBloc * 0.4;
  const tdPWorld      = Math.min(tdPBloc + tdGapBlocWorld, ay0 - 12);

  // ── Build panels ────────────────────────────────────────────────────────────
  const leftPanel = panel({
    ox: leftOX, oy: panelOY,
    pw: panelW, ph: panelH,
    title: 'Trade Creation',
    pDomestic: tcPDomestic,
    pBloc:     tcPBloc,
    showWorld: false,
    netLabel:  'Net Effect: + (Welfare Gain)',
    netColor:  'gain',
  });

  const rightPanel = panel({
    ox: rightOX, oy: panelOY,
    pw: panelW,  ph: panelH,
    title: 'Trade Diversion',
    pDomestic: tdPDomestic,
    pBloc:     tdPBloc,
    pWorld:    tdPWorld,
    showWorld: true,
    netLabel:  'Net Effect: \u2212 (Welfare Loss)',
    netColor:  'loss',
  });

  // ── Vertical separator ───────────────────────────────────────────────────────
  const separator = dashed(200, 36, 200, panelOY + panelH - 4, C.axis, 0.8);

  // ── Legend row at bottom ─────────────────────────────────────────────────────
  const legY   = panelOY + panelH + 3;
  const legend = `
  <!-- Legend -->
  <rect x="14"  y="${legY}"     width="10" height="8" fill="rgba(34,197,94,0.30)"  stroke="rgba(34,197,94,0.6)"  stroke-width="0.5" rx="1"/>
  ${txt(26, legY + 7, 'Consumer gain', 'start', C.gain,    7.5)}
  <rect x="105" y="${legY}"     width="10" height="8" fill="rgba(248,113,113,0.30)" stroke="rgba(248,113,113,0.6)" stroke-width="0.5" rx="1"/>
  ${txt(117, legY + 7, 'Diversion cost', 'start', C.loss,  7.5)}
  <rect x="200" y="${legY}"     width="10" height="8" fill="rgba(34,197,94,0.18)"  stroke="rgba(34,197,94,0.4)"  stroke-width="0.5" rx="1"/>
  ${txt(212, legY + 7, 'Efficiency gain', 'start', C.gain, 7.5)}
  <line x1="310" y1="${legY + 4}" x2="320" y2="${legY + 4}" stroke="${C.neutral}" stroke-width="1.4"/>
  ${txt(322, legY + 7, 'P<tspan dy="3" font-size="5.5">bloc</tspan>', 'start', C.neutral, 8)}`;

  // ── Assemble full SVG ────────────────────────────────────────────────────────
  return `<svg viewBox="0 0 400 300" xmlns="http://www.w3.org/2000/svg" width="100%" height="100%">

  <!-- ── Main title ──────────────────────────────────────────────────────── -->
  <text x="200" y="20" text-anchor="middle" font-size="13" font-weight="bold"
    font-family="sans-serif" fill="${C.title}">Trade Bloc Effects</text>
  <text x="200" y="30" text-anchor="middle" font-size="8" font-family="sans-serif"
    fill="${C.text}">Trade Creation vs Trade Diversion (bloc size: ${Math.round(blocSize * 100)}%)</text>

  <!-- ── Panel separator ─────────────────────────────────────────────────── -->
  ${separator}

  <!-- ── Left panel: Trade Creation ─────────────────────────────────────── -->
  ${leftPanel}

  <!-- ── Right panel: Trade Diversion ──────────────────────────────────── -->
  ${rightPanel}

  <!-- ── Legend ──────────────────────────────────────────────────────────── -->
  ${legend}

</svg>`;
}

export default buildDiagram;
