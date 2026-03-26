/* ============================================================
   SUMMIT — Results Screen Renderer
   ============================================================
   Four-phase cinematic reveal:
     Phase 1: "The World We Built"    (10 sec)
     Phase 2: "The Leaderboard"       (15 sec)
     Phase 3: "The Awards Ceremony"   (20 sec)
     Phase 4: "Your Report Card"      (persistent, scrollable)
   ============================================================ */

import { calculateFinalScores } from '../scoring.js';
import { TOTAL_ROUNDS } from '../config.js';

// ---------------------------------------------------------------------------
// IB Economics Concepts
// ---------------------------------------------------------------------------
const IB_CONCEPTS = [
  { id: 'comparative_advantage',  label: 'Comparative Advantage' },
  { id: 'tariffs_quotas',         label: 'Tariffs & Quotas' },
  { id: 'trade_creation',         label: 'Trade Creation' },
  { id: 'trade_diversion',        label: 'Trade Diversion' },
  { id: 'terms_of_trade',         label: 'Terms of Trade' },
  { id: 'exchange_rates',         label: 'Exchange Rates' },
  { id: 'balance_of_payments',    label: 'Balance of Payments' },
  { id: 'economic_integration',   label: 'Economic Integration' },
  { id: 'protectionism',          label: 'Protectionism' },
  { id: 'free_trade',             label: 'Free Trade' },
  { id: 'fiscal_policy',          label: 'Fiscal Policy' },
  { id: 'monetary_policy',        label: 'Monetary Policy' },
  { id: 'supply_side_policies',   label: 'Supply-Side Policies' },
  { id: 'market_failure',         label: 'Market Failure' },
  { id: 'externalities',          label: 'Externalities' },
  { id: 'economic_development',   label: 'Economic Development' },
  { id: 'inequality',             label: 'Inequality' },
  { id: 'sustainability',         label: 'Sustainability' },
  { id: 'wto_role',               label: 'Role of the WTO' },
  { id: 'foreign_aid',            label: 'Foreign Aid' },
];

// Map action types to IB concepts they demonstrate
const ACTION_CONCEPT_MAP = {
  TARIFF:            ['tariffs_quotas', 'protectionism', 'terms_of_trade'],
  TRADE_DEAL:        ['free_trade', 'trade_creation', 'comparative_advantage'],
  SANCTION:          ['protectionism', 'trade_diversion'],
  FOREIGN_AID:       ['foreign_aid', 'economic_development'],
  CURRENCY_DEVALUE:  ['exchange_rates', 'balance_of_payments'],
  FISCAL_STIMULUS:   ['fiscal_policy', 'supply_side_policies'],
  RATE_CHANGE:       ['monetary_policy'],
  BLOC_FORM:         ['economic_integration', 'trade_creation'],
  BLOC_JOIN:         ['economic_integration'],
  WTO_COMPLAINT:     ['wto_role'],
  SUBSIDY:           ['market_failure', 'supply_side_policies'],
  INVEST_INDUSTRY:   ['supply_side_policies', 'economic_development'],
  ENVIRONMENTAL:     ['sustainability', 'externalities'],
  WELFARE:           ['inequality', 'market_failure'],
  BREAK_AGREEMENT:   ['trade_diversion'],
};

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * Render the full results experience into the given container.
 *
 * @param {HTMLElement} container — The root element to render into.
 * @param {object} finalData — Object with: { nations, history, playerNationId? }
 *   If finalData already contains scores/titles/globalStats, they are used directly.
 *   Otherwise calculateFinalScores is called.
 */
export function renderResults(container, finalData) {
  const nations = finalData.nations ?? [];
  const history = finalData.history ?? [];
  const playerNationId = finalData.playerNationId ?? nations[0]?.id;

  // Calculate or reuse scores
  let scores, titles, globalStats;
  if (finalData.scores && finalData.titles && finalData.globalStats) {
    ({ scores, titles, globalStats } = finalData);
  } else {
    ({ scores, titles, globalStats } = calculateFinalScores(nations, history));
  }

  // Clear container
  container.innerHTML = '';

  // Build the results wrapper
  const wrapper = el('div', 'results');

  // Confetti canvas (used during Phase 2 for top 3)
  const confettiCanvas = el('canvas', 'results__confetti');
  wrapper.appendChild(confettiCanvas);

  // Phase 1: The World We Built
  const phase1 = buildPhase1(globalStats);
  wrapper.appendChild(phase1);

  // Phase 2: The Leaderboard
  const phase2 = buildPhase2(scores);
  wrapper.appendChild(phase2);

  // Phase 3: The Awards Ceremony
  const phase3 = buildPhase3(titles);
  wrapper.appendChild(phase3);

  // Phase 4: Your Report Card
  const phase4 = buildPhase4(scores, titles, globalStats, nations, history, playerNationId);
  wrapper.appendChild(phase4);

  container.appendChild(wrapper);

  // Kick off the phased reveal
  startPhaseSequence(wrapper, confettiCanvas, scores, globalStats);
}

// ---------------------------------------------------------------------------
// Phase 1 — "The World We Built"
// ---------------------------------------------------------------------------

function buildPhase1(globalStats) {
  const phase = el('div', 'results__phase results__phase--phase1');
  phase.dataset.phase = '1';

  const title = el('h1', 'world-phase__title');
  title.textContent = 'The World We Built';
  phase.appendChild(title);

  // Charts grid
  const chartsGrid = el('div', 'world-phase__charts');

  // GDP chart card
  const gdpCard = el('div', 'world-phase__chart-card');
  gdpCard.innerHTML = '<h3>Global GDP</h3>';
  const gdpCanvas = el('canvas', '');
  gdpCanvas.dataset.chart = 'gdp';
  gdpCanvas.width = 400;
  gdpCanvas.height = 180;
  gdpCard.appendChild(gdpCanvas);
  chartsGrid.appendChild(gdpCard);

  // Trade volume chart card
  const tradeCard = el('div', 'world-phase__chart-card');
  tradeCard.innerHTML = '<h3>Trade Volume</h3>';
  const tradeCanvas = el('canvas', '');
  tradeCanvas.dataset.chart = 'trade';
  tradeCanvas.width = 400;
  tradeCanvas.height = 180;
  tradeCard.appendChild(tradeCanvas);
  chartsGrid.appendChild(tradeCard);

  phase.appendChild(chartsGrid);

  // Big center number
  const bigNum = el('div', 'world-phase__big-number');
  bigNum.classList.add(globalStats.gdpChange >= 0
    ? 'world-phase__big-number--positive'
    : 'world-phase__big-number--negative');
  bigNum.dataset.target = globalStats.totalGDP;
  bigNum.textContent = '$0.0T';
  phase.appendChild(bigNum);

  // Verdict
  const verdict = el('p', 'world-phase__verdict');
  const verdictWord = globalStats.verdict;
  verdict.innerHTML = `The summit <em>${verdictWord}</em> the global economy.`;
  phase.appendChild(verdict);

  return phase;
}

// ---------------------------------------------------------------------------
// Phase 2 — "The Leaderboard"
// ---------------------------------------------------------------------------

function buildPhase2(scores) {
  const phase = el('div', 'results__phase results__phase--phase2');
  phase.dataset.phase = '2';

  const title = el('h1', 'leaderboard-phase__title');
  title.textContent = 'The Leaderboard';
  phase.appendChild(title);

  const list = el('div', 'leaderboard__list');

  // Build cards in reverse order (worst → best) for reveal
  const sorted = [...scores].sort((a, b) => a.rank - b.rank);

  for (const s of sorted) {
    const card = el('div', 'leaderboard__card');
    card.dataset.rank = s.rank;
    if (s.rank <= 3) card.classList.add(`leaderboard__card--rank-${s.rank}`);

    const rank = el('div', 'leaderboard__rank');
    rank.textContent = `#${s.rank}`;

    const flag = el('div', 'leaderboard__flag');
    flag.textContent = s.flag;

    const name = el('div', 'leaderboard__name');
    name.textContent = s.name;

    const score = el('div', 'leaderboard__score font-data');
    score.textContent = s.total.toFixed(1);

    const stat = el('div', 'leaderboard__stat');
    const gdpSign = s.gdpGrowthPct >= 0 ? '+' : '';
    stat.textContent = `GDP ${gdpSign}${s.gdpGrowthPct.toFixed(1)}%`;

    card.append(rank, flag, name, score, stat);
    list.appendChild(card);
  }

  phase.appendChild(list);
  return phase;
}

// ---------------------------------------------------------------------------
// Phase 3 — "The Awards Ceremony"
// ---------------------------------------------------------------------------

function buildPhase3(titles) {
  const phase = el('div', 'results__phase results__phase--phase3');
  phase.dataset.phase = '3';

  const heading = el('h1', 'awards-phase__title');
  heading.textContent = 'The Awards Ceremony';
  phase.appendChild(heading);

  const list = el('div', 'awards__list');

  for (const t of titles) {
    const card = el('div', 'award__card');

    const emoji = el('div', 'award__emoji');
    emoji.textContent = t.emoji;

    const titleName = el('div', 'award__title-name');
    titleName.textContent = t.titleName;

    const recipient = el('div', 'award__recipient');
    recipient.textContent = `${t.flag} ${t.name}`;

    const quip = el('div', 'award__quip');
    quip.textContent = t.quip;

    card.append(emoji, titleName, recipient, quip);
    list.appendChild(card);
  }

  phase.appendChild(list);
  return phase;
}

// ---------------------------------------------------------------------------
// Phase 4 — "Your Report Card"
// ---------------------------------------------------------------------------

function buildPhase4(scores, titles, globalStats, nations, history, playerNationId) {
  const phase = el('div', 'results__phase report-phase results__phase--phase4');
  phase.dataset.phase = '4';

  const heading = el('h1', 'report-phase__title');
  heading.textContent = 'Your Report Card';
  phase.appendChild(heading);

  const container = el('div', 'report__container');

  // 1) Timeline of actions
  container.appendChild(buildTimeline(history, playerNationId));

  // 2) Key decisions with analysis
  container.appendChild(buildKeyDecisions(history, playerNationId, nations));

  // 3) Relationship matrix
  container.appendChild(buildRelationshipMatrix(nations, history, playerNationId));

  // 4) IB Economics Concepts Checklist
  container.appendChild(buildConceptsChecklist(history, playerNationId));

  // 5) Action buttons
  const actions = el('div', 'report__actions');
  const playBtn = el('button', 'btn--results btn--play-again');
  playBtn.textContent = 'Play Again';
  playBtn.addEventListener('click', () => {
    window.location.reload();
  });

  const shareBtn = el('button', 'btn--results btn--share');
  shareBtn.textContent = 'Share Results';
  shareBtn.addEventListener('click', () => {
    shareResults(scores, titles, globalStats, playerNationId);
  });

  actions.append(playBtn, shareBtn);
  container.appendChild(actions);

  phase.appendChild(container);
  return phase;
}

function buildTimeline(history, playerNationId) {
  const section = el('div', 'report__section');
  const title = el('h3', 'report__section-title');
  title.textContent = 'Your Timeline';
  section.appendChild(title);

  const timeline = el('div', 'report__timeline');

  for (let i = 0; i < history.length; i++) {
    const snap = history[i];
    const playerActions = (snap.actions ?? []).filter(a => a.nationId === playerNationId);

    if (playerActions.length === 0) continue;

    for (const action of playerActions) {
      const item = el('div', 'timeline__item');

      const round = el('div', 'timeline__round');
      round.textContent = `Round ${i + 1}`;

      const actionText = el('div', 'timeline__action');
      actionText.textContent = formatAction(action);

      const outcome = el('div', 'timeline__outcome');
      outcome.textContent = action.outcome ?? '';

      item.append(round, actionText);
      if (action.outcome) item.appendChild(outcome);
      timeline.appendChild(item);
    }
  }

  if (timeline.children.length === 0) {
    const empty = el('p', 'text-secondary');
    empty.textContent = 'No actions recorded.';
    empty.style.padding = 'var(--space-md)';
    timeline.appendChild(empty);
  }

  section.appendChild(timeline);
  return section;
}

function buildKeyDecisions(history, playerNationId, nations) {
  const section = el('div', 'report__section');
  const title = el('h3', 'report__section-title');
  title.textContent = 'Key Decisions';
  section.appendChild(title);

  const decisions = el('div', 'report__decisions');

  // Find impactful actions: trade deals, sanctions, resolutions
  const keyTypes = new Set(['TRADE_DEAL', 'SANCTION', 'BLOC_FORM', 'BLOC_JOIN', 'FOREIGN_AID', 'TARIFF', 'BREAK_AGREEMENT']);

  for (let i = 0; i < history.length; i++) {
    const snap = history[i];
    const playerActions = (snap.actions ?? [])
      .filter(a => a.nationId === playerNationId && keyTypes.has(a.type));

    for (const action of playerActions) {
      const card = el('div', 'decision__card');

      const label = el('div', 'decision__label');
      label.textContent = `Round ${i + 1}`;

      const text = el('div', 'decision__text');
      text.textContent = formatAction(action);

      const analysis = el('div', 'decision__analysis');
      analysis.textContent = analyzeDecision(action, nations);

      card.append(label, text, analysis);
      decisions.appendChild(card);
    }
  }

  if (decisions.children.length === 0) {
    const empty = el('p', 'text-secondary');
    empty.textContent = 'No key decisions recorded.';
    decisions.appendChild(empty);
  }

  section.appendChild(decisions);
  return section;
}

function buildRelationshipMatrix(nations, history, playerNationId) {
  const section = el('div', 'report__section');
  const title = el('h3', 'report__section-title');
  title.textContent = 'Relationship Matrix';
  section.appendChild(title);

  const scrollWrapper = el('div', 'report__matrix');
  const table = document.createElement('table');
  table.className = 'matrix__table';

  // Build relationship scores
  const relationships = computeRelationships(nations, history);

  // Header row
  const thead = document.createElement('thead');
  const headerRow = document.createElement('tr');
  headerRow.appendChild(elTh(''));
  for (const n of nations) {
    headerRow.appendChild(elTh(`${n.flag}`));
  }
  thead.appendChild(headerRow);
  table.appendChild(thead);

  // Body
  const tbody = document.createElement('tbody');
  for (const nA of nations) {
    const row = document.createElement('tr');
    const labelCell = document.createElement('th');
    labelCell.textContent = `${nA.flag}`;
    row.appendChild(labelCell);

    for (const nB of nations) {
      const td = document.createElement('td');
      if (nA.id === nB.id) {
        td.className = 'matrix__cell--self';
        td.textContent = '--';
      } else {
        const score = relationships[nA.id]?.[nB.id] ?? 0;
        if (score > 2) {
          td.className = 'matrix__cell--trust';
          td.textContent = `+${score}`;
        } else if (score < -2) {
          td.className = 'matrix__cell--hostile';
          td.textContent = `${score}`;
        } else {
          td.className = 'matrix__cell--neutral';
          td.textContent = `${score}`;
        }
      }
      row.appendChild(td);
    }
    tbody.appendChild(row);
  }
  table.appendChild(tbody);
  scrollWrapper.appendChild(table);
  section.appendChild(scrollWrapper);

  return section;
}

function buildConceptsChecklist(history, playerNationId) {
  const section = el('div', 'report__section');
  const title = el('h3', 'report__section-title');
  title.textContent = 'IB Economics Concepts';
  section.appendChild(title);

  // Determine demonstrated concepts
  const demonstrated = new Set();
  for (const snap of history) {
    for (const action of (snap.actions ?? [])) {
      if (action.nationId === playerNationId) {
        const concepts = ACTION_CONCEPT_MAP[action.type] ?? [];
        for (const c of concepts) demonstrated.add(c);
      }
    }
    // Resolutions proposed
    for (const res of (snap.resolutions ?? [])) {
      if (res.proposedBy === playerNationId) {
        demonstrated.add('wto_role');
      }
    }
    // WTO complaints
    for (const wto of (snap.wtoComplaints ?? [])) {
      if (wto.filedBy === playerNationId) {
        demonstrated.add('wto_role');
      }
    }
  }

  const grid = el('div', 'report__concepts');
  for (const concept of IB_CONCEPTS) {
    const isDone = demonstrated.has(concept.id);
    const item = el('div', `concept__item${isDone ? ' concept__item--demonstrated' : ''}`);

    const check = el('span', 'concept__check');
    check.textContent = isDone ? '\u2705' : '\u2B1C';

    const label = el('span', '');
    label.textContent = concept.label;

    item.append(check, label);
    grid.appendChild(item);
  }

  section.appendChild(grid);
  return section;
}

// ---------------------------------------------------------------------------
// Phase Sequence Orchestrator
// ---------------------------------------------------------------------------

function startPhaseSequence(wrapper, confettiCanvas, scores, globalStats) {
  const phases = wrapper.querySelectorAll('.results__phase');

  // Start with Phase 1
  showPhase(phases, 0);

  // Draw charts in Phase 1
  const gdpCanvas = wrapper.querySelector('[data-chart="gdp"]');
  const tradeCanvas = wrapper.querySelector('[data-chart="trade"]');
  if (gdpCanvas) drawLineChart(gdpCanvas, globalStats.gdpByRound, 'totalGDP', '#22c55e');
  if (tradeCanvas) drawLineChart(tradeCanvas, globalStats.tradeByRound, 'volume', '#3b82f6');

  // Animate the big number
  const bigNum = wrapper.querySelector('.world-phase__big-number');
  if (bigNum) {
    animateCounter(bigNum, 0, globalStats.totalGDP, 3000, v => {
      const trillions = v / 1000;
      return `GLOBAL GDP: $${trillions.toFixed(1)}T`;
    });
  }

  // Phase 1 → Phase 2 after 10s
  setTimeout(() => {
    showPhase(phases, 1);
    revealLeaderboard(wrapper, scores, confettiCanvas);
  }, 10000);

  // Phase 2 → Phase 3 after 10 + 15 = 25s
  setTimeout(() => {
    showPhase(phases, 2);
    revealAwards(wrapper);
  }, 25000);

  // Phase 3 → Phase 4 after 25 + 20 = 45s
  setTimeout(() => {
    showPhase(phases, 3);
    stopConfetti();
  }, 45000);
}

function showPhase(phases, index) {
  phases.forEach((p, i) => {
    p.classList.toggle('results__phase--active', i === index);
  });
}

// ---------------------------------------------------------------------------
// Leaderboard Reveal Animation
// ---------------------------------------------------------------------------

function revealLeaderboard(wrapper, scores, confettiCanvas) {
  const cards = wrapper.querySelectorAll('.leaderboard__card');
  const totalCards = cards.length;

  // Reveal from last place to first
  const sortedCards = Array.from(cards).sort(
    (a, b) => Number(b.dataset.rank) - Number(a.dataset.rank)
  );

  sortedCards.forEach((card, i) => {
    setTimeout(() => {
      card.classList.add('leaderboard__card--revealed');

      // Start confetti when revealing top 3
      const rank = Number(card.dataset.rank);
      if (rank === 3) {
        startConfetti(confettiCanvas, 'bronze');
      } else if (rank === 2) {
        startConfetti(confettiCanvas, 'silver');
      } else if (rank === 1) {
        startConfetti(confettiCanvas, 'gold');
      }
    }, i * 1500);
  });
}

// ---------------------------------------------------------------------------
// Awards Reveal Animation
// ---------------------------------------------------------------------------

function revealAwards(wrapper) {
  const cards = wrapper.querySelectorAll('.award__card');
  cards.forEach((card, i) => {
    setTimeout(() => {
      card.classList.add('award__card--revealed');
    }, i * 2000);
  });
}

// ---------------------------------------------------------------------------
// Canvas Line Chart
// ---------------------------------------------------------------------------

function drawLineChart(canvas, data, key, color) {
  if (!data || data.length === 0) return;

  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  const padding = { top: 10, right: 20, bottom: 30, left: 60 };

  const plotW = w - padding.left - padding.right;
  const plotH = h - padding.top - padding.bottom;

  const values = data.map(d => d[key] ?? 0);
  const minVal = Math.min(...values) * 0.95;
  const maxVal = Math.max(...values) * 1.05;
  const range = maxVal - minVal || 1;

  ctx.clearRect(0, 0, w, h);

  // Grid lines
  ctx.strokeStyle = 'rgba(42, 54, 84, 0.5)';
  ctx.lineWidth = 0.5;
  for (let i = 0; i <= 4; i++) {
    const y = padding.top + (plotH / 4) * i;
    ctx.beginPath();
    ctx.moveTo(padding.left, y);
    ctx.lineTo(w - padding.right, y);
    ctx.stroke();
  }

  // Axis labels
  ctx.fillStyle = '#64748b';
  ctx.font = '10px Inter, sans-serif';
  ctx.textAlign = 'right';
  for (let i = 0; i <= 4; i++) {
    const y = padding.top + (plotH / 4) * i;
    const val = maxVal - (range / 4) * i;
    ctx.fillText(formatCompact(val), padding.left - 8, y + 3);
  }

  // Round labels
  ctx.textAlign = 'center';
  data.forEach((d, i) => {
    const x = padding.left + (plotW / Math.max(data.length - 1, 1)) * i;
    ctx.fillText(`R${d.round}`, x, h - 6);
  });

  // Line
  const points = data.map((d, i) => ({
    x: padding.left + (plotW / Math.max(data.length - 1, 1)) * i,
    y: padding.top + plotH - ((d[key] - minVal) / range) * plotH,
  }));

  // Animated draw using requestAnimationFrame
  animateLineDraw(ctx, points, color, 1500);
}

function animateLineDraw(ctx, points, color, duration) {
  if (points.length < 2) return;

  const startTime = performance.now();

  // Calculate total path length
  let totalLength = 0;
  for (let i = 1; i < points.length; i++) {
    const dx = points[i].x - points[i - 1].x;
    const dy = points[i].y - points[i - 1].y;
    totalLength += Math.sqrt(dx * dx + dy * dy);
  }

  function frame(now) {
    const elapsed = now - startTime;
    const progress = Math.min(elapsed / duration, 1);
    const drawLength = totalLength * easeOutCubic(progress);

    // Clear only the line area (preserve grid/labels by redrawing from partial)
    // Actually just draw the line on top
    ctx.beginPath();
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.5;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    let accumulated = 0;
    ctx.moveTo(points[0].x, points[0].y);

    for (let i = 1; i < points.length; i++) {
      const dx = points[i].x - points[i - 1].x;
      const dy = points[i].y - points[i - 1].y;
      const segLen = Math.sqrt(dx * dx + dy * dy);

      if (accumulated + segLen <= drawLength) {
        ctx.lineTo(points[i].x, points[i].y);
        accumulated += segLen;
      } else {
        const remaining = drawLength - accumulated;
        const t = remaining / segLen;
        const px = points[i - 1].x + dx * t;
        const py = points[i - 1].y + dy * t;
        ctx.lineTo(px, py);
        break;
      }
    }

    ctx.stroke();

    // Glow effect
    ctx.save();
    ctx.strokeStyle = color;
    ctx.globalAlpha = 0.2;
    ctx.lineWidth = 8;
    ctx.stroke();
    ctx.restore();

    // Draw dots for completed segments
    accumulated = 0;
    for (let i = 0; i < points.length; i++) {
      if (i === 0 || accumulated <= drawLength) {
        ctx.beginPath();
        ctx.fillStyle = color;
        ctx.arc(points[i].x, points[i].y, 3, 0, Math.PI * 2);
        ctx.fill();
      }
      if (i > 0) {
        const dx = points[i].x - points[i - 1].x;
        const dy = points[i].y - points[i - 1].y;
        accumulated += Math.sqrt(dx * dx + dy * dy);
      }
    }

    if (progress < 1) {
      requestAnimationFrame(frame);
    }
  }

  requestAnimationFrame(frame);
}

// ---------------------------------------------------------------------------
// Animated Counter
// ---------------------------------------------------------------------------

function animateCounter(element, from, to, duration, formatter) {
  const startTime = performance.now();

  function tick(now) {
    const elapsed = now - startTime;
    const progress = Math.min(elapsed / duration, 1);
    const value = from + (to - from) * easeOutCubic(progress);
    element.textContent = formatter(value);

    if (progress < 1) {
      requestAnimationFrame(tick);
    }
  }

  requestAnimationFrame(tick);
}

// ---------------------------------------------------------------------------
// Confetti System
// ---------------------------------------------------------------------------

let confettiAnimationId = null;
let confettiParticles = [];

function startConfetti(canvas, tier) {
  const ctx = canvas.getContext('2d');
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;

  const colors = {
    gold:   ['#fbbf24', '#fcd34d', '#f59e0b', '#ffffff', '#fef3c7'],
    silver: ['#cbd5e1', '#e2e8f0', '#94a3b8', '#ffffff', '#f1f5f9'],
    bronze: ['#d97706', '#f59e0b', '#b45309', '#ffffff', '#fef3c7'],
  };

  const palette = colors[tier] ?? colors.gold;

  // Add new particles
  for (let i = 0; i < 60; i++) {
    confettiParticles.push({
      x: Math.random() * canvas.width,
      y: -20 - Math.random() * 200,
      w: 6 + Math.random() * 6,
      h: 4 + Math.random() * 4,
      color: palette[Math.floor(Math.random() * palette.length)],
      vx: (Math.random() - 0.5) * 4,
      vy: 2 + Math.random() * 4,
      rotation: Math.random() * 360,
      rotationSpeed: (Math.random() - 0.5) * 10,
      opacity: 1,
    });
  }

  if (confettiAnimationId) return; // already running

  function animate() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    for (let i = confettiParticles.length - 1; i >= 0; i--) {
      const p = confettiParticles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.05; // gravity
      p.rotation += p.rotationSpeed;

      // Fade out near bottom
      if (p.y > canvas.height - 100) {
        p.opacity -= 0.02;
      }

      if (p.opacity <= 0 || p.y > canvas.height + 20) {
        confettiParticles.splice(i, 1);
        continue;
      }

      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate((p.rotation * Math.PI) / 180);
      ctx.globalAlpha = p.opacity;
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      ctx.restore();
    }

    if (confettiParticles.length > 0) {
      confettiAnimationId = requestAnimationFrame(animate);
    } else {
      confettiAnimationId = null;
    }
  }

  confettiAnimationId = requestAnimationFrame(animate);
}

function stopConfetti() {
  // Let existing particles finish falling; don't add more
  // They will naturally expire
}

// ---------------------------------------------------------------------------
// Relationship Computation
// ---------------------------------------------------------------------------

function computeRelationships(nations, history) {
  const rel = {};
  for (const a of nations) {
    rel[a.id] = {};
    for (const b of nations) {
      rel[a.id][b.id] = 0;
    }
  }

  for (const snap of history) {
    // Trade deals improve relationships
    for (const deal of (snap.tradeDeals ?? [])) {
      const parties = deal.parties ?? [deal.from, deal.to].filter(Boolean);
      for (let i = 0; i < parties.length; i++) {
        for (let j = i + 1; j < parties.length; j++) {
          if (rel[parties[i]] && rel[parties[j]]) {
            rel[parties[i]][parties[j]] += 3;
            rel[parties[j]][parties[i]] += 3;
          }
        }
      }
    }

    // Blocs improve relationships
    for (const bloc of (snap.blocs ?? [])) {
      const members = bloc.members ?? [];
      for (let i = 0; i < members.length; i++) {
        for (let j = i + 1; j < members.length; j++) {
          if (rel[members[i]] && rel[members[j]]) {
            rel[members[i]][members[j]] += 2;
            rel[members[j]][members[i]] += 2;
          }
        }
      }
    }

    // Actions that affect relationships
    for (const action of (snap.actions ?? [])) {
      if (action.type === 'TRADE_DEAL' && action.targetId) {
        if (rel[action.nationId]?.[action.targetId] !== undefined) {
          rel[action.nationId][action.targetId] += 3;
          rel[action.targetId][action.nationId] += 3;
        }
      }
      if (action.type === 'SANCTION' && action.targetId) {
        if (rel[action.nationId]?.[action.targetId] !== undefined) {
          rel[action.nationId][action.targetId] -= 5;
          rel[action.targetId][action.nationId] -= 5;
        }
      }
      if (action.type === 'TARIFF' && action.targetId) {
        if (rel[action.nationId]?.[action.targetId] !== undefined) {
          rel[action.nationId][action.targetId] -= 3;
          rel[action.targetId][action.nationId] -= 3;
        }
      }
      if (action.type === 'FOREIGN_AID' && action.targetId) {
        if (rel[action.nationId]?.[action.targetId] !== undefined) {
          rel[action.nationId][action.targetId] += 4;
          rel[action.targetId][action.nationId] += 4;
        }
      }
      if (action.type === 'BREAK_AGREEMENT' && action.targetId) {
        if (rel[action.nationId]?.[action.targetId] !== undefined) {
          rel[action.nationId][action.targetId] -= 8;
          rel[action.targetId][action.nationId] -= 6;
        }
      }
    }
  }

  return rel;
}

// ---------------------------------------------------------------------------
// Share Results
// ---------------------------------------------------------------------------

function shareResults(scores, titles, globalStats, playerNationId) {
  const playerScore = scores.find(s => s.nationId === playerNationId);
  const playerTitle = titles.find(t => t.nationId === playerNationId);

  let text = `SUMMIT Results\n`;
  text += `---\n`;
  if (playerScore) {
    text += `${playerScore.flag} ${playerScore.name}\n`;
    text += `Rank: #${playerScore.rank} | Score: ${playerScore.total.toFixed(1)}\n`;
    text += `GDP Growth: ${playerScore.gdpGrowthPct >= 0 ? '+' : ''}${playerScore.gdpGrowthPct.toFixed(1)}%\n`;
  }
  if (playerTitle) {
    text += `${playerTitle.emoji} ${playerTitle.titleName}\n`;
  }
  text += `---\n`;
  text += `Global GDP: $${(globalStats.totalGDP / 1000).toFixed(1)}T (${globalStats.gdpChange >= 0 ? '+' : ''}${globalStats.gdpChange.toFixed(1)}%)\n`;
  text += `The summit ${globalStats.verdict} the global economy.`;

  if (navigator.clipboard) {
    navigator.clipboard.writeText(text).then(() => {
      showToast('Results copied to clipboard!');
    }).catch(() => {
      fallbackCopy(text);
    });
  } else {
    fallbackCopy(text);
  }
}

function fallbackCopy(text) {
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.style.position = 'fixed';
  textarea.style.left = '-9999px';
  document.body.appendChild(textarea);
  textarea.select();
  try {
    document.execCommand('copy');
    showToast('Results copied to clipboard!');
  } catch {
    showToast('Could not copy. Check console for results.');
    console.log(text);
  }
  document.body.removeChild(textarea);
}

function showToast(message) {
  const toast = el('div', '');
  toast.style.cssText = `
    position: fixed; bottom: 24px; left: 50%; transform: translateX(-50%);
    background: var(--color-surface-elevated); color: var(--color-text);
    padding: 12px 24px; border-radius: 8px; font-size: 14px;
    border: 1px solid var(--color-border); z-index: 1000;
    animation: toastIn 300ms ease forwards;
  `;
  toast.textContent = message;
  document.body.appendChild(toast);
  setTimeout(() => {
    toast.style.animation = 'toastOut 300ms ease forwards';
    setTimeout(() => toast.remove(), 300);
  }, 2500);
}

// ---------------------------------------------------------------------------
// Decision Analysis
// ---------------------------------------------------------------------------

function analyzeDecision(action, nations) {
  const target = nations.find(n => n.id === action.targetId);
  const targetName = target?.name ?? 'another nation';

  switch (action.type) {
    case 'TRADE_DEAL':
      return `Establishing trade with ${targetName} increased market access and GDP potential. This demonstrates the principle of comparative advantage.`;
    case 'SANCTION':
      return `Sanctions against ${targetName} restricted their trade but may have also impacted your own import costs. A tool of political leverage with economic trade-offs.`;
    case 'TARIFF':
      return `Tariffs on ${targetName}'s goods protected domestic industries but raised consumer prices. Classic protectionism with deadweight loss implications.`;
    case 'FOREIGN_AID':
      return `Aid to ${targetName} built diplomatic goodwill and may have stabilized a key trading partner. Development economics in action.`;
    case 'BLOC_FORM':
      return `Forming an economic bloc created a preferential trade zone — trade creation within, potential trade diversion outside.`;
    case 'BLOC_JOIN':
      return `Joining this bloc expanded your trade network. Economic integration at work.`;
    case 'BREAK_AGREEMENT':
      return `Breaking this agreement damaged trust but may have freed you from unfavorable terms. Reputation costs are real in repeated games.`;
    default:
      return `This decision shaped your nation's economic trajectory.`;
  }
}

// ---------------------------------------------------------------------------
// Formatting Helpers
// ---------------------------------------------------------------------------

function formatAction(action) {
  const type = (action.type ?? 'ACTION').replace(/_/g, ' ');
  const target = action.targetName ?? action.targetId ?? '';
  const amount = action.amount ? ` ($${action.amount}B)` : '';
  const rate = action.rate ? ` (${action.rate}%)` : '';
  return `${type}${target ? ` → ${target}` : ''}${amount}${rate}`;
}

function formatCompact(n) {
  if (n >= 1e12) return `$${(n / 1e12).toFixed(1)}T`;
  if (n >= 1e9) return `$${(n / 1e9).toFixed(1)}B`;
  if (n >= 1e6) return `$${(n / 1e6).toFixed(1)}M`;
  if (n >= 1e3) return `$${(n / 1e3).toFixed(0)}B`;
  return `$${n.toFixed(0)}B`;
}

// ---------------------------------------------------------------------------
// DOM Helpers
// ---------------------------------------------------------------------------

function el(tag, className) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  return element;
}

function elTh(text) {
  const th = document.createElement('th');
  th.textContent = text;
  return th;
}

// ---------------------------------------------------------------------------
// Easing
// ---------------------------------------------------------------------------

function easeOutCubic(t) {
  return 1 - Math.pow(1 - t, 3);
}
