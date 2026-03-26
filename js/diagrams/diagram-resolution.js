/**
 * diagram-resolution.js
 * ES module — exports buildDiagram(params) returning an SVG string.
 *
 * Shows a UN Security Council resolution voting diagram (semicircle of 15 seats)
 * and geopolitical impact bars.
 *
 * params:
 *   yesVotes  {number}  — number of yes votes (default 12)
 *   noVotes   {number}  — number of no votes (default 2)
 *   abstain   {number}  — number of abstentions (default 1)
 *   vetoed    {boolean} — whether a P5 member vetoed (default false)
 */

export function buildDiagram(params = {}) {
  const yesVotes = params.yesVotes  ?? 12;
  const noVotes  = params.noVotes   ?? 2;
  const abstain  = params.abstain   ?? 1;
  const vetoed   = params.vetoed    ?? false;

  // Clamp total to 15
  const total = 15;

  // Determine if vetoed: if any P5 member votes no, it's a veto
  // P5 seats are indices 0-4 in our seat array
  // Distribute votes: yes first, then no, then abstain across 15 seats
  // P5 = first 5 seats, non-permanent = next 10

  // Build seat vote assignments (array of 15 vote types)
  const votes = [];
  let yRemain = yesVotes;
  let nRemain = noVotes;
  let aRemain = abstain;
  for (let i = 0; i < total; i++) {
    if (yRemain > 0) { votes.push('yes'); yRemain--; }
    else if (nRemain > 0) { votes.push('no'); nRemain--; }
    else if (aRemain > 0) { votes.push('abstain'); aRemain--; }
    else { votes.push('abstain'); }
  }

  // Check if any P5 (first 5 seats) voted no => veto
  const hasVeto = vetoed || votes.slice(0, 5).some(v => v === 'no');

  // ── Semicircle seat geometry ───────────────────────────────────────────────
  // Semicircle arc: seats placed from 180° to 360° (left to right, opening upward)
  // Center of semicircle in the top half of the viewBox
  const cx = 200;
  const cy = 145; // arc center (y); seats arc upward from here

  // Two rings: inner ring (non-permanent, 10 seats) and outer ring (P5, 5 seats)
  // Actually lay out all 15 in a single arc with two radii for visual distinction.
  // P5 = outer ring (larger radius), non-permanent = inner ring (smaller radius).
  const rInner = 72;  // non-permanent (10 seats)
  const rOuter = 98;  // P5 (5 seats)

  // Generate seat positions
  // Inner ring: 10 non-permanent seats evenly from 180° to 360°
  const innerSeats = [];
  for (let i = 0; i < 10; i++) {
    const angle = Math.PI + (i / 9) * Math.PI; // 180° to 360°
    const x = cx + rInner * Math.cos(angle);
    const y = cy + rInner * Math.sin(angle);
    innerSeats.push({ x, y, isP5: false, voteIndex: i + 5 }); // votes[5..14]
  }

  // Outer ring: 5 P5 seats evenly from 180° to 360°
  const outerSeats = [];
  for (let i = 0; i < 5; i++) {
    const angle = Math.PI + (i / 4) * Math.PI; // 180° to 360°
    const x = cx + rOuter * Math.cos(angle);
    const y = cy + rOuter * Math.sin(angle);
    outerSeats.push({ x, y, isP5: true, voteIndex: i }); // votes[0..4]
  }

  const allSeats = [...outerSeats, ...innerSeats];

  // Color mapping
  const voteColor = { yes: '#22c55e', no: '#f87171', abstain: '#475569' };
  const voteStroke = { yes: '#16a34a', no: '#dc2626', abstain: '#334155' };

  // ── Impact bars ────────────────────────────────────────────────────────────
  // Fill level based on vote margin: unanimous (15-0) = 100%, barely passed (9-6) ≈ 20%
  // Passed if yesVotes >= 9 AND no veto
  const passed = yesVotes >= 9 && !hasVeto;
  const margin = passed ? Math.max(0, (yesVotes - 9) / 6) : 0; // 0 to 1
  const fillPct = passed ? 0.2 + margin * 0.8 : 0; // 20% min if passed

  const BAR_LABELS = ['Diplomatic Pressure', 'Economic Impact', 'Military Deterrence'];
  const BAR_X      = 40;
  const BAR_MAX_W  = 220;
  const BAR_H      = 14;
  const BAR_YS     = [205, 227, 249];

  // ── Render SVG elements ────────────────────────────────────────────────────

  // Seat SVG
  const seatSVG = allSeats.map(({ x, y, isP5, voteIndex }) => {
    const vote = votes[voteIndex] || 'abstain';
    const fill   = voteColor[vote];
    const stroke = voteStroke[vote];
    const r = isP5 ? 10 : 8;
    const ring = isP5
      ? `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r + 3}" fill="none" stroke="#f59e0b" stroke-width="1.5"/>`
      : '';
    const label = isP5
      ? `<text x="${x.toFixed(1)}" y="${(y + 3).toFixed(1)}" text-anchor="middle" fill="#0f172a" font-size="7" font-weight="bold">P</text>`
      : '';
    return `${ring}
    <circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="1.5"/>
    ${label}`;
  }).join('\n  ');

  // Bar SVG
  const barSVG = BAR_LABELS.map((label, i) => {
    const fillW = Math.round(fillPct * BAR_MAX_W);
    const barY  = BAR_YS[i];
    return `
  <text x="${BAR_X}" y="${barY - 3}" fill="#94a3b8" font-size="9">${label}</text>
  <rect x="${BAR_X}" y="${barY}" width="${BAR_MAX_W}" height="${BAR_H}" rx="3" fill="#1e293b"/>
  <rect x="${BAR_X}" y="${barY}" width="${fillW}" height="${BAR_H}" rx="3" fill="#60a5fa" opacity="0.9"/>
  <text x="${BAR_X + BAR_MAX_W + 5}" y="${barY + 10}" fill="#94a3b8" font-size="8">${Math.round(fillPct * 100)}%</text>`;
  }).join('');

  // VETO banner
  const vetoBanner = hasVeto ? `
  <!-- VETO banner -->
  <rect x="120" y="58" width="160" height="32" rx="4" fill="#7f1d1d" stroke="#ef4444" stroke-width="2"/>
  <text x="200" y="80" text-anchor="middle" font-size="20" font-weight="bold" fill="#ef4444" letter-spacing="4">VETO</text>` : '';

  // Vote tally
  const tallyText = `${yesVotes} Yes  |  ${noVotes} No  |  ${abstain} Abstain`;

  // Decorative chamber outline arcs
  const chamberArc1 = `M ${(cx - rInner - 12).toFixed(1)},${cy} A ${rInner + 12},${rInner + 12} 0 0,1 ${(cx + rInner + 12).toFixed(1)},${cy}`;
  const chamberArc2 = `M ${(cx - rOuter - 12).toFixed(1)},${cy} A ${rOuter + 12},${rOuter + 12} 0 0,1 ${(cx + rOuter + 12).toFixed(1)},${cy}`;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300" width="100%" height="100%" font-family="sans-serif">

  <!-- Title -->
  <text x="200" y="22" text-anchor="middle" font-size="13" font-weight="bold" fill="#e2e8f0">UN Security Council Resolution</text>

  <!-- Chamber outlines (decorative) -->
  <path d="${chamberArc2}" fill="none" stroke="#1e293b" stroke-width="1.5"/>
  <path d="${chamberArc1}" fill="none" stroke="#1e293b" stroke-width="1.5"/>

  <!-- Podium base line -->
  <line x1="60" y1="${cy}" x2="340" y2="${cy}" stroke="#1e293b" stroke-width="1.5"/>

  <!-- Seats -->
  ${seatSVG}

  ${vetoBanner}

  <!-- Vote tally -->
  <text x="200" y="${hasVeto ? 110 : 48}" text-anchor="middle" font-size="10" fill="#94a3b8">${tallyText}</text>

  <!-- Legend -->
  <circle cx="108" cy="168" r="5" fill="#22c55e"/>
  <text x="116" y="172" fill="#94a3b8" font-size="9">Yes</text>
  <circle cx="148" cy="168" r="5" fill="#f87171"/>
  <text x="156" y="172" fill="#94a3b8" font-size="9">No</text>
  <circle cx="188" cy="168" r="5" fill="#475569"/>
  <text x="196" y="172" fill="#94a3b8" font-size="9">Abstain</text>
  <circle cx="240" cy="168" r="5" fill="none" stroke="#f59e0b" stroke-width="1.5"/>
  <text x="248" y="172" fill="#94a3b8" font-size="9">P5 Member</text>

  <!-- Divider -->
  <line x1="20" y1="183" x2="380" y2="183" stroke="#1e293b" stroke-width="1.5"/>

  <!-- Impact section label -->
  <text x="40" y="198" fill="#e2e8f0" font-size="10" font-weight="bold">Geopolitical Impact</text>

  <!-- Impact bars -->
  ${barSVG}

</svg>`;
}
