/**
 * diagram-wto.js
 * Builds an SVG string showing the WTO dispute settlement process and
 * a before/after trade impact bar chart — IB Economics HL.
 *
 * @param {Object} params
 * @param {string} [params.outcome='comply'] - 'comply' or 'retaliate'
 * @returns {string} SVG markup string.
 */
export function buildDiagram(params = {}) {
  const outcome = params.outcome === 'retaliate' ? 'retaliate' : 'comply';

  // ── Layout constants ────────────────────────────────────────────────────
  const boxW  = 130;   // box width
  const boxH  = 22;    // box height
  const boxRx = 4;     // corner radius
  const colL  = 35;    // left column x (box left edge)
  const colC  = colL + boxW / 2; // center of left column boxes

  // Y positions for each step box (top edge)
  const y1 = 30;   // Step 1: Consultations
  const y2 = 78;   // Step 2: Panel established
  const y3 = 126;  // Step 3: Panel report
  const y4 = 174;  // Step 4: Appellate Body (optional)
  const y5 = 222;  // Step 5: Ruling & Compliance

  // Outcome box positions (split from step 5)
  const splitY    = y5 + boxH + 12;   // top of outcome boxes
  const complyX   = 20;               // left of comply box
  const retaliateX= 210;              // left of retaliate box
  const outBoxW   = 110;
  const outBoxH   = 22;

  // ── Colors ──────────────────────────────────────────────────────────────
  const boxFill    = '#1e293b';
  const boxStroke  = '#334155';
  const arrowColor = '#475569';
  const complyColor   = '#22c55e';
  const retaliateColor= '#f87171';
  const stepNumColor  = '#f59e0b';
  const textColor     = '#94a3b8';
  const titleColor    = '#e2e8f0';
  const timelineColor = '#64748b';

  // Highlight active outcome
  const complyStroke   = outcome === 'comply'    ? complyColor    : boxStroke;
  const retStroke      = outcome === 'retaliate' ? retaliateColor : boxStroke;
  const complyOpacity  = outcome === 'comply'    ? '1'   : '0.45';
  const retOpacity     = outcome === 'retaliate' ? '1'   : '0.45';

  // ── Defs: arrow marker ───────────────────────────────────────────────────
  const defs = `
  <defs>
    <marker id="arr" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto">
      <path d="M0,0.5 L6,3.5 L0,6.5 Z" fill="${arrowColor}"/>
    </marker>
    <marker id="arr-comply" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto">
      <path d="M0,0.5 L6,3.5 L0,6.5 Z" fill="${complyColor}"/>
    </marker>
    <marker id="arr-retaliate" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto">
      <path d="M0,0.5 L6,3.5 L0,6.5 Z" fill="${retaliateColor}"/>
    </marker>
  </defs>`;

  // ── Helper: step box ─────────────────────────────────────────────────────
  const stepBox = (x, y, num, labelLine1, labelLine2 = '', timeLabel = '') => {
    const midX = x + boxW / 2;
    const midY = y + boxH / 2;
    return `
    <rect x="${x}" y="${y}" width="${boxW}" height="${boxH}" rx="${boxRx}"
      fill="${boxFill}" stroke="${boxStroke}" stroke-width="1.2"/>
    <text x="${x + 7}" y="${midY + 1}" text-anchor="start"
      font-size="8" font-family="sans-serif" font-weight="bold"
      fill="${stepNumColor}">${num}</text>
    <text x="${midX + 5}" y="${midY + (labelLine2 ? -3 : 1)}" text-anchor="middle"
      font-size="8.5" font-family="sans-serif" fill="${textColor}">${labelLine1}</text>
    ${labelLine2 ? `<text x="${midX + 5}" y="${midY + 7}" text-anchor="middle"
      font-size="8.5" font-family="sans-serif" fill="${textColor}">${labelLine2}</text>` : ''}
    ${timeLabel ? `<text x="${x + boxW + 4}" y="${midY + 1}" text-anchor="start"
      font-size="7.5" font-style="italic" font-family="sans-serif"
      fill="${timelineColor}">${timeLabel}</text>` : ''}`;
  };

  // ── Helper: vertical arrow ───────────────────────────────────────────────
  const vArrow = (x, y1a, y2a, markerId = 'arr') =>
    `<line x1="${x}" y1="${y1a}" x2="${x}" y2="${y2a - 5}"
      stroke="${arrowColor}" stroke-width="1.3" marker-end="url(#${markerId})"/>`;

  // ── Step boxes ───────────────────────────────────────────────────────────
  const boxes = `
  ${stepBox(colL, y1, '1', 'Consultations', '(bilateral talks)', '60 days')}
  ${stepBox(colL, y2, '2', 'Panel Established', '', '6 months')}
  ${stepBox(colL, y3, '3', 'Panel Report', '', '')}
  ${stepBox(colL, y4, '4', 'Appellate Body', '(optional review)', 'Appeals: 90 days')}
  ${stepBox(colL, y5, '5', 'Ruling & Compliance', '', '')}`;

  // ── Vertical arrows connecting steps ─────────────────────────────────────
  const arrows = `
  ${vArrow(colC, y1 + boxH, y2)}
  ${vArrow(colC, y2 + boxH, y3)}
  ${vArrow(colC, y3 + boxH, y4)}
  ${vArrow(colC, y4 + boxH, y5)}`;

  // ── Split arrows from Step 5 to outcome boxes ────────────────────────────
  const splitBaseY  = y5 + boxH;
  const splitMidY   = splitY - 6;
  const complyMidX  = complyX + outBoxW / 2;
  const retMidX     = retaliateX + outBoxW / 2;

  const splitLines = `
  <!-- Trunk down from step 5 -->
  <line x1="${colC}" y1="${splitBaseY}" x2="${colC}" y2="${splitMidY}"
    stroke="${arrowColor}" stroke-width="1.3"/>
  <!-- Horizontal branch -->
  <line x1="${complyMidX}" y1="${splitMidY}" x2="${retMidX}" y2="${splitMidY}"
    stroke="${arrowColor}" stroke-width="1.3"/>
  <!-- Down to comply -->
  <line x1="${complyMidX}" y1="${splitMidY}" x2="${complyMidX}" y2="${splitY - 5}"
    stroke="${complyColor}" stroke-width="1.3" marker-end="url(#arr-comply)"/>
  <!-- Down to retaliate -->
  <line x1="${retMidX}" y1="${splitMidY}" x2="${retMidX}" y2="${splitY - 5}"
    stroke="${retaliateColor}" stroke-width="1.3" marker-end="url(#arr-retaliate)"/>`;

  // ── Outcome boxes ────────────────────────────────────────────────────────
  const outcomeBoxes = `
  <!-- Comply box -->
  <rect x="${complyX}" y="${splitY}" width="${outBoxW}" height="${outBoxH}" rx="${boxRx}"
    fill="${boxFill}" stroke="${complyStroke}" stroke-width="1.5" opacity="${complyOpacity}"/>
  <text x="${complyMidX}" y="${splitY + outBoxH / 2 + 4}" text-anchor="middle"
    font-size="9" font-weight="bold" font-family="sans-serif"
    fill="${complyColor}" opacity="${complyOpacity}">Comply</text>

  <!-- Retaliate box -->
  <rect x="${retaliateX}" y="${splitY}" width="${outBoxW}" height="${outBoxH}" rx="${boxRx}"
    fill="${boxFill}" stroke="${retStroke}" stroke-width="1.5" opacity="${retOpacity}"/>
  <text x="${retMidX}" y="${splitY + outBoxH / 2 + 4}" text-anchor="middle"
    font-size="9" font-weight="bold" font-family="sans-serif"
    fill="${retaliateColor}" opacity="${retOpacity}">Retaliate</text>`;

  // ── Small bar chart: trade impact before / after ruling ──────────────────
  // Positioned at bottom-right of viewBox
  const chartX   = 230;   // left edge of chart area
  const chartY   = 30;    // top edge of chart area
  const chartW   = 140;
  const chartH   = 75;
  const barAreaH = 45;
  const barAreaY = chartY + 22;

  // Bar values (display only — fixed illustrative data)
  const beforeH = 35;  // px height representing "before" trade volume
  const afterH  = outcome === 'comply' ? 38 : 22;  // higher if comply, lower if retaliate
  const maxBarH = barAreaH;

  const barW    = 22;
  const gap     = 16;
  const totalW  = barW * 2 + gap;
  const barStartX = chartX + (chartW - totalW) / 2;

  const beforeBarY = barAreaY + maxBarH - beforeH;
  const afterBarY  = barAreaY + maxBarH - afterH;
  const afterColor = outcome === 'comply' ? complyColor : retaliateColor;

  const barChart = `
  <!-- Bar chart background -->
  <rect x="${chartX}" y="${chartY}" width="${chartW}" height="${chartH}" rx="4"
    fill="#0f172a" stroke="${boxStroke}" stroke-width="1"/>

  <!-- Chart title -->
  <text x="${chartX + chartW / 2}" y="${chartY + 13}" text-anchor="middle"
    font-size="8" font-weight="bold" font-family="sans-serif"
    fill="${textColor}">Trade Impact</text>

  <!-- Baseline -->
  <line x1="${chartX + 8}" y1="${barAreaY + maxBarH}" x2="${chartX + chartW - 8}" y2="${barAreaY + maxBarH}"
    stroke="${boxStroke}" stroke-width="1"/>

  <!-- Before bar -->
  <rect x="${barStartX}" y="${beforeBarY}" width="${barW}" height="${beforeH}"
    rx="2" fill="#334155"/>
  <text x="${barStartX + barW / 2}" y="${barAreaY + maxBarH + 9}" text-anchor="middle"
    font-size="7" font-family="sans-serif" fill="${timelineColor}">Before</text>

  <!-- After bar -->
  <rect x="${barStartX + barW + gap}" y="${afterBarY}" width="${barW}" height="${afterH}"
    rx="2" fill="${afterColor}" opacity="0.8"/>
  <text x="${barStartX + barW + gap + barW / 2}" y="${barAreaY + maxBarH + 9}" text-anchor="middle"
    font-size="7" font-family="sans-serif" fill="${timelineColor}">After</text>

  <!-- Outcome label -->
  <text x="${chartX + chartW / 2}" y="${chartY + chartH - 4}" text-anchor="middle"
    font-size="7" font-style="italic" font-family="sans-serif"
    fill="${afterColor}">${outcome === 'comply' ? 'Trade restored' : 'Trade disrupted'}</text>`;

  // ── Title ────────────────────────────────────────────────────────────────
  const title = `
  <text x="100" y="16" text-anchor="middle"
    font-size="11" font-weight="bold" font-family="sans-serif"
    fill="${titleColor}">WTO Dispute Settlement</text>`;

  // ── Assemble SVG ─────────────────────────────────────────────────────────
  return `<svg viewBox="0 0 400 300" xmlns="http://www.w3.org/2000/svg" width="100%" height="100%">
  ${defs}

  <!-- Title -->
  ${title}

  <!-- Flowchart steps -->
  ${boxes}

  <!-- Step connector arrows -->
  ${arrows}

  <!-- Split to outcome paths -->
  ${splitLines}

  <!-- Outcome boxes -->
  ${outcomeBoxes}

  <!-- Trade impact bar chart -->
  ${barChart}

</svg>`;
}

export default buildDiagram;
