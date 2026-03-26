/**
 * diagram-aid.js
 * ES module — exports buildDiagram(params) returning an SVG string
 * showing the Keynesian multiplier effect of foreign aid as a bar chart
 * with a connecting multiplier trajectory line.
 *
 * @param {{ multiplier?: number, aidAmount?: number }} params
 * @returns {string} SVG markup
 */
export function buildDiagram(params = {}) {
  const multiplier = (params && params.multiplier != null) ? params.multiplier : 1.5;
  const aidAmount  = (params && params.aidAmount  != null) ? params.aidAmount  : 100;

  // ── Compute bar values for periods 0–5 ──────────────────────────────────────
  // Period 0: initial aid injection (blue)
  // Periods 1–5: multiplied GDP effects (green, growing)
  const periods = 6; // 0 through 5
  const values = [];
  for (let i = 0; i < periods; i++) {
    values.push(aidAmount * Math.pow(multiplier, i));
  }

  const totalImpact = values.reduce((sum, v) => sum + v, 0);

  // ── Layout constants ────────────────────────────────────────────────────────
  const VW = 400, VH = 300;

  // Chart area
  const chartLeft   = 52;
  const chartRight  = 300;
  const chartTop    = 40;
  const chartBottom = 210;
  const chartWidth  = chartRight - chartLeft;
  const chartHeight = chartBottom - chartTop;

  // ── Scale ───────────────────────────────────────────────────────────────────
  const maxValue = values[values.length - 1] * 1.08; // a little headroom
  const scaleY = (v) => chartBottom - (v / maxValue) * chartHeight;

  // Bar geometry
  const barAreaW = chartWidth / periods;
  const barW     = barAreaW * 0.55;
  const barCX    = (i) => chartLeft + barAreaW * i + barAreaW / 2;
  const barX     = (i) => barCX(i) - barW / 2;

  // ── Y-axis tick values ───────────────────────────────────────────────────────
  const numTicks = 4;
  const tickStep = maxValue / numTicks;
  const yTicks = [];
  for (let t = 1; t <= numTicks; t++) {
    yTicks.push(t * tickStep);
  }

  // ── Build SVG elements as strings ───────────────────────────────────────────

  // Y-axis ticks and gridlines
  let gridLines = '';
  for (const tv of yTicks) {
    const ty = scaleY(tv);
    const label = tv >= 1000
      ? `$${(tv / 1000).toFixed(1)}k`
      : `$${Math.round(tv)}`;
    gridLines += `
  <line x1="${chartLeft}" y1="${ty.toFixed(1)}" x2="${chartRight}" y2="${ty.toFixed(1)}"
        stroke="#334155" stroke-width="0.8" stroke-dasharray="3,3"/>
  <text x="${chartLeft - 4}" y="${(ty + 3.5).toFixed(1)}"
        text-anchor="end" font-family="sans-serif" font-size="7" fill="#94a3b8">${label}</text>`;
  }

  // Bars
  let bars = '';
  for (let i = 0; i < periods; i++) {
    const v   = values[i];
    const bx  = barX(i);
    const by  = scaleY(v);
    const bh  = chartBottom - by;
    const cx  = barCX(i);

    if (i === 0) {
      // Initial aid: blue bar
      bars += `
  <rect x="${bx.toFixed(1)}" y="${by.toFixed(1)}"
        width="${barW.toFixed(1)}" height="${bh.toFixed(1)}"
        fill="#60a5fa" rx="2" opacity="0.92"/>`;
    } else {
      // Multiplier periods: green bars, increasing opacity
      const opacity = (0.55 + 0.09 * i).toFixed(2);
      bars += `
  <rect x="${bx.toFixed(1)}" y="${by.toFixed(1)}"
        width="${barW.toFixed(1)}" height="${bh.toFixed(1)}"
        fill="#22c55e" rx="2" opacity="${opacity}"/>`;
    }

    // X-axis period label
    bars += `
  <text x="${cx.toFixed(1)}" y="${(chartBottom + 12).toFixed(1)}"
        text-anchor="middle" font-family="sans-serif" font-size="7.5" fill="#94a3b8">${i}</text>`;
  }

  // Multiplier trajectory line connecting bar tops
  const linePoints = values
    .map((v, i) => `${barCX(i).toFixed(1)},${scaleY(v).toFixed(1)}`)
    .join(' ');

  // Line segments with arrowhead at end
  let lineSegs = '';
  for (let i = 0; i < periods - 1; i++) {
    const x1 = barCX(i),  y1 = scaleY(values[i]);
    const x2 = barCX(i+1), y2 = scaleY(values[i+1]);
    lineSegs += `
  <line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}"
        x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}"
        stroke="#f59e0b" stroke-width="1.6" stroke-linejoin="round"/>`;
  }

  // Small circle markers on the trajectory line
  let dots = '';
  for (let i = 0; i < periods; i++) {
    const cx = barCX(i), cy = scaleY(values[i]);
    dots += `
  <circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="2.5"
          fill="#f59e0b" stroke="#1e293b" stroke-width="0.8"/>`;
  }

  // Arrow annotation — "Direct effect" pointing at bar 0
  const directX = barCX(0);
  const directY = scaleY(values[0]) - 6;
  const directAnnotation = `
  <!-- "Direct effect" annotation -->
  <line x1="${directX.toFixed(1)}" y1="${(directY - 2).toFixed(1)}"
        x2="${directX.toFixed(1)}" y2="${(directY - 14).toFixed(1)}"
        stroke="#60a5fa" stroke-width="1.2"/>
  <polygon points="${directX.toFixed(1)},${(directY - 2).toFixed(1)} ${(directX - 3).toFixed(1)},${(directY - 9).toFixed(1)} ${(directX + 3).toFixed(1)},${(directY - 9).toFixed(1)}"
           fill="#60a5fa"/>
  <text x="${directX.toFixed(1)}" y="${(directY - 17).toFixed(1)}"
        text-anchor="middle" font-family="sans-serif" font-size="7" fill="#60a5fa">Direct</text>
  <text x="${directX.toFixed(1)}" y="${(directY - 9).toFixed(1)}"
        text-anchor="middle" font-family="sans-serif" font-size="7" fill="#60a5fa">effect</text>`;

  // Arrow annotation — "Multiplier effect" pointing at the line above bar 3
  const multBarIdx = 3;
  const multX = barCX(multBarIdx);
  const multY = scaleY(values[multBarIdx]) - 6;
  const multiplierAnnotation = `
  <!-- "Multiplier effect" annotation -->
  <line x1="${multX.toFixed(1)}" y1="${(multY - 2).toFixed(1)}"
        x2="${multX.toFixed(1)}" y2="${(multY - 14).toFixed(1)}"
        stroke="#22c55e" stroke-width="1.2"/>
  <polygon points="${multX.toFixed(1)},${(multY - 2).toFixed(1)} ${(multX - 3).toFixed(1)},${(multY - 9).toFixed(1)} ${(multX + 3).toFixed(1)},${(multY - 9).toFixed(1)}"
           fill="#22c55e"/>
  <text x="${multX.toFixed(1)}" y="${(multY - 17).toFixed(1)}"
        text-anchor="middle" font-family="sans-serif" font-size="7" fill="#22c55e">Multiplier</text>
  <text x="${multX.toFixed(1)}" y="${(multY - 9).toFixed(1)}"
        text-anchor="middle" font-family="sans-serif" font-size="7" fill="#22c55e">effect</text>`;

  // ── Aid allocation mini-breakdown (text box, top-right) ─────────────────────
  const boxX = 308, boxY = 42, boxW = 84, boxH = 76;
  const allocations = [
    { label: 'Infrastructure', pct: 45, color: '#60a5fa' },
    { label: 'Education',      pct: 30, color: '#a78bfa' },
    { label: 'Healthcare',     pct: 25, color: '#34d399' },
  ];
  let allocBox = `
  <!-- Aid allocation breakdown -->
  <rect x="${boxX}" y="${boxY}" width="${boxW}" height="${boxH}"
        fill="#1e293b" rx="4" stroke="#334155" stroke-width="0.8"/>
  <text x="${boxX + boxW / 2}" y="${boxY + 11}"
        text-anchor="middle" font-family="sans-serif" font-size="7.5" font-weight="600"
        fill="#cbd5e1">Aid Allocation</text>`;

  let allocY = boxY + 23;
  for (const a of allocations) {
    // Mini color swatch + label
    allocBox += `
  <rect x="${boxX + 7}" y="${allocY - 6}" width="7" height="7"
        fill="${a.color}" rx="1"/>
  <text x="${boxX + 18}" y="${allocY + 0.5}"
        font-family="sans-serif" font-size="6.8" fill="#94a3b8">${a.label}</text>
  <text x="${boxX + boxW - 7}" y="${allocY + 0.5}"
        text-anchor="end" font-family="sans-serif" font-size="6.8" font-weight="600"
        fill="${a.color}">${a.pct}%</text>`;
    allocY += 15;
  }

  // ── Summary labels (bottom-right of chart area) ──────────────────────────────
  const initialLabel  = `Initial Aid: $${aidAmount}`;
  const totalLabel    = `Total Impact: $${Math.round(totalImpact)}`;
  const multiplierLabel = `Multiplier: ×${multiplier}`;

  const summaryX = 308, summaryY = 130, summaryW = 84, summaryH = 58;
  const summaryBox = `
  <!-- Summary box -->
  <rect x="${summaryX}" y="${summaryY}" width="${summaryW}" height="${summaryH}"
        fill="#1e293b" rx="4" stroke="#334155" stroke-width="0.8"/>
  <text x="${summaryX + summaryW / 2}" y="${summaryY + 11}"
        text-anchor="middle" font-family="sans-serif" font-size="7.5" font-weight="600"
        fill="#cbd5e1">Summary</text>
  <text x="${summaryX + 8}" y="${summaryY + 24}"
        font-family="sans-serif" font-size="6.8" fill="#60a5fa">${initialLabel}</text>
  <text x="${summaryX + 8}" y="${summaryY + 38}"
        font-family="sans-serif" font-size="6.8" fill="#22c55e">${totalLabel}</text>
  <text x="${summaryX + 8}" y="${summaryY + 52}"
        font-family="sans-serif" font-size="6.8" fill="#f59e0b">${multiplierLabel}</text>`;

  // ── Legend (bottom strip) ────────────────────────────────────────────────────
  const legendY = 270;
  const legend = `
  <!-- Legend -->
  <rect x="52"  y="${legendY - 7}" width="9" height="9" fill="#60a5fa" rx="1.5"/>
  <text x="65"  y="${legendY + 1}" font-family="sans-serif" font-size="7.5" fill="#94a3b8">Initial Aid</text>
  <rect x="128" y="${legendY - 7}" width="9" height="9" fill="#22c55e" rx="1.5"/>
  <text x="141" y="${legendY + 1}" font-family="sans-serif" font-size="7.5" fill="#94a3b8">Multiplied GDP</text>
  <line x1="232" y1="${legendY - 3}" x2="246" y2="${legendY - 3}"
        stroke="#f59e0b" stroke-width="1.8"/>
  <circle cx="239" cy="${legendY - 3}" r="2.2" fill="#f59e0b"/>
  <text x="250" y="${legendY + 1}" font-family="sans-serif" font-size="7.5" fill="#94a3b8">Trajectory</text>`;

  // ── Assemble SVG ─────────────────────────────────────────────────────────────
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${VW} ${VH}" width="100%" height="100%">

  <!-- Title -->
  <text x="176" y="22" text-anchor="middle"
        font-family="sans-serif" font-size="11" font-weight="700"
        fill="#e2e8f0">Foreign Aid: Multiplier Effect</text>

  <!-- X-axis label -->
  <text x="176" y="${VH - 8}" text-anchor="middle"
        font-family="sans-serif" font-size="8" fill="#94a3b8">Time Period</text>

  <!-- Y-axis label -->
  <text x="10" y="${(chartTop + chartHeight / 2).toFixed(1)}" text-anchor="middle"
        font-family="sans-serif" font-size="8" fill="#94a3b8"
        transform="rotate(-90, 10, ${(chartTop + chartHeight / 2).toFixed(1)})">GDP / Economic Output</text>

  <!-- Chart axes -->
  <line x1="${chartLeft}" y1="${chartTop}" x2="${chartLeft}" y2="${chartBottom}"
        stroke="#475569" stroke-width="1.4"/>
  <line x1="${chartLeft}" y1="${chartBottom}" x2="${chartRight}" y2="${chartBottom}"
        stroke="#475569" stroke-width="1.4"/>

  <!-- Gridlines and Y-axis ticks -->
${gridLines}

  <!-- Bars -->
${bars}

  <!-- Multiplier trajectory line -->
${lineSegs}
${dots}

  <!-- Annotations -->
${directAnnotation}
${multiplierAnnotation}

  <!-- Aid allocation box -->
${allocBox}

  <!-- Summary box -->
${summaryBox}

  <!-- Legend -->
${legend}

</svg>`;
}
