/* ============================================================
   SUMMIT — Voting Screen UI
   UN General Assembly-style resolution voting interface
   ============================================================ */

import { nations, getNationById } from '../../data/nations.js';
import { VOTES_TO_PASS } from '../config.js';
import { emit, on } from '../events.js';
import { calculateImpact, fmtB, fmtPct } from '../resolutions.js';

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const READING_DURATION = 5000;   // 5 seconds reading time
const VOTING_DURATION = 30000;   // 30 seconds voting window
const RESULT_DISPLAY = 4000;     // 4 seconds for result display
const AI_VOTE_MIN_DELAY = 3000;  // earliest AI vote
const AI_VOTE_MAX_DELAY = 25000; // latest AI vote

// ---------------------------------------------------------------------------
// Internal State
// ---------------------------------------------------------------------------

let votingState = null;

function resetVotingState() {
  votingState = {
    phase: 'reading',         // reading | voting | result
    resolution: null,
    playerId: null,
    gameState: null,
    votes: {},                // nationId → 'yes' | 'no' | 'abstain'
    estimates: [],            // predicted vote stances
    playerVote: null,
    timerStart: null,
    timerDuration: 0,
    timerHandle: null,
    aiTimers: [],
    onComplete: null,
  };
}

// ---------------------------------------------------------------------------
// Main Entry — renderVoting()
// ---------------------------------------------------------------------------

/**
 * Render the full voting screen into a container.
 *
 * @param {HTMLElement} container  — DOM element to render into.
 * @param {object}      resolution — Resolution definition from resolutions.js.
 * @param {object}      gameState  — Current game state snapshot.
 * @param {string}      playerId   — The human player's nation ID.
 * @param {object}     [options]   — { proposerId, onComplete }
 * @returns {{ destroy: Function }} — cleanup handle
 */
export function renderVoting(container, resolution, gameState, playerId, options = {}) {
  resetVotingState();

  const proposerId = options.proposerId || playerId;

  votingState.resolution = resolution;
  votingState.playerId = playerId;
  votingState.gameState = gameState;
  votingState.onComplete = options.onComplete || null;

  // Pre-calculate vote estimates for AI stance indicators
  votingState.estimates = resolution.estimateVotes(gameState);

  // Proposer auto-votes YES
  if (proposerId && proposerId !== playerId) {
    votingState.votes[proposerId] = 'yes';
  }

  // Build DOM
  container.innerHTML = '';
  const screen = el('div', 'voting-screen screen screen-enter');
  screen.innerHTML = buildScreenHTML(resolution, playerId, proposerId);
  container.appendChild(screen);

  // Bind events
  bindVoteButtons(screen);
  bindNationCards(screen);

  // Start the reading phase
  startReadingPhase(screen);

  return {
    destroy() {
      clearAllTimers();
      container.innerHTML = '';
    },
  };
}

// ---------------------------------------------------------------------------
// Screen HTML Builder
// ---------------------------------------------------------------------------

function buildScreenHTML(resolution, playerId, proposerId) {
  const proposer = getNationById(proposerId);
  const player = getNationById(playerId);
  const playerImpact = calculateImpact(resolution, playerId, 'yes', votingState.gameState);
  const playerNoImpact = calculateImpact(resolution, playerId, 'no', votingState.gameState);

  return `
    <!-- Header -->
    <div class="voting-header">
      <div class="voting-header__badge">${getCategoryIcon(resolution.category)} RESOLUTION</div>
      <h1 class="voting-header__title">${resolution.name}</h1>
      <p class="voting-header__description">${resolution.description}</p>
      <div class="voting-header__proposer">
        Proposed by <span class="voting-header__proposer-name">${proposer?.flag || ''} ${proposer?.name || 'Unknown'}</span>
        <span class="voting-header__duration">Duration: ${resolution.duration} rounds</span>
      </div>
    </div>

    <!-- Timer Bar -->
    <div class="voting-timer">
      <div class="voting-timer__label">
        <span class="voting-timer__phase" id="voting-phase-label">Reading Resolution...</span>
        <span class="voting-timer__countdown font-data" id="voting-countdown"></span>
      </div>
      <div class="timer-bar">
        <div class="timer-bar__fill" id="voting-timer-fill" style="width: 100%"></div>
      </div>
    </div>

    <!-- Impact Preview -->
    <div class="voting-impact surface-elevated" id="voting-impact">
      <h3 class="voting-impact__title">How This Affects ${player?.flag || ''} ${player?.name || 'YOU'}</h3>
      <div class="voting-impact__grid">
        <div class="voting-impact__column voting-impact__column--yes">
          <h4>If You Vote YES</h4>
          <div class="voting-impact__stat ${playerImpact.gdpDelta >= 0 ? 'text-positive' : 'text-negative'}">
            <span class="voting-impact__stat-label">GDP Impact</span>
            <span class="voting-impact__stat-value font-data">${fmtPct(playerImpact.gdpDelta)}</span>
          </div>
          <div class="voting-impact__stat ${playerImpact.tradeDelta >= 0 ? 'text-positive' : 'text-negative'}">
            <span class="voting-impact__stat-label">Trade</span>
            <span class="voting-impact__stat-value font-data">${fmtB(playerImpact.tradeDelta)}</span>
          </div>
          <div class="voting-impact__stat ${playerImpact.approvalDelta >= 0 ? 'text-positive' : 'text-negative'}">
            <span class="voting-impact__stat-label">Approval</span>
            <span class="voting-impact__stat-value font-data">${playerImpact.approvalDelta >= 0 ? '+' : ''}${playerImpact.approvalDelta}</span>
          </div>
          <ul class="voting-impact__details">
            ${playerImpact.summary.map(s => `<li>${s}</li>`).join('')}
          </ul>
        </div>
        <div class="voting-impact__divider"></div>
        <div class="voting-impact__column voting-impact__column--no">
          <h4>If You Vote NO</h4>
          <div class="voting-impact__stat ${playerNoImpact.gdpDelta >= 0 ? 'text-positive' : 'text-negative'}">
            <span class="voting-impact__stat-label">GDP Impact</span>
            <span class="voting-impact__stat-value font-data">${fmtPct(playerNoImpact.gdpDelta)}</span>
          </div>
          <div class="voting-impact__stat ${playerNoImpact.tradeDelta >= 0 ? 'text-positive' : 'text-negative'}">
            <span class="voting-impact__stat-label">Trade</span>
            <span class="voting-impact__stat-value font-data">${fmtB(playerNoImpact.tradeDelta)}</span>
          </div>
          <div class="voting-impact__stat ${playerNoImpact.approvalDelta >= 0 ? 'text-positive' : 'text-negative'}">
            <span class="voting-impact__stat-label">Approval</span>
            <span class="voting-impact__stat-value font-data">${playerNoImpact.approvalDelta >= 0 ? '+' : ''}${playerNoImpact.approvalDelta}</span>
          </div>
          <ul class="voting-impact__details">
            ${playerNoImpact.summary.map(s => `<li>${s}</li>`).join('')}
          </ul>
        </div>
      </div>
    </div>

    <!-- Nation Cards Semi-Circle -->
    <div class="voting-assembly" id="voting-assembly">
      ${buildNationCards(resolution, proposerId)}
    </div>

    <!-- Tally Bar -->
    <div class="voting-tally" id="voting-tally">
      <div class="voting-tally__labels">
        <span class="voting-tally__label text-positive">YES: <span id="tally-yes" class="font-data">0</span></span>
        <span class="voting-tally__threshold">Threshold: ${VOTES_TO_PASS}</span>
        <span class="voting-tally__label text-negative">NO: <span id="tally-no" class="font-data">0</span></span>
      </div>
      <div class="voting-tally__bar">
        <div class="voting-tally__bar-yes" id="tally-bar-yes" style="width: 0%"></div>
        <div class="voting-tally__bar-no" id="tally-bar-no" style="width: 0%"></div>
        <div class="voting-tally__threshold-line" style="left: ${(VOTES_TO_PASS / 10) * 100}%"></div>
      </div>
      <div class="voting-tally__abstain text-muted">Abstain: <span id="tally-abstain" class="font-data">0</span></div>
    </div>

    <!-- Player Vote Buttons -->
    <div class="voting-controls" id="voting-controls">
      <h3 class="voting-controls__label">YOUR VOTE</h3>
      <div class="voting-controls__buttons">
        <button class="btn btn--vote btn--vote-yes" id="btn-vote-yes" disabled>
          <span class="btn--vote__icon">&#x2705;</span>
          <span>YES</span>
        </button>
        <button class="btn btn--vote btn--vote-no" id="btn-vote-no" disabled>
          <span class="btn--vote__icon">&#x274C;</span>
          <span>NO</span>
        </button>
        <button class="btn btn--vote btn--vote-abstain" id="btn-vote-abstain" disabled>
          <span class="btn--vote__icon">&#x2B1C;</span>
          <span>ABSTAIN</span>
        </button>
      </div>
    </div>

    <!-- Result Overlay (hidden initially) -->
    <div class="voting-result-overlay" id="voting-result-overlay" style="display:none;">
      <div class="voting-result-overlay__content" id="voting-result-content"></div>
    </div>
  `;
}

// ---------------------------------------------------------------------------
// Nation Cards
// ---------------------------------------------------------------------------

function buildNationCards(resolution, proposerId) {
  const allNations = nations;
  return `<div class="voting-assembly__arc">
    ${allNations.map((nation, i) => {
      const estimate = votingState.estimates.find(e => e.nationId === nation.id);
      const stance = estimate?.stance || 'undecided';
      const stanceIcon = getStanceIcon(stance);
      const isProposer = nation.id === proposerId;
      const isPlayer = nation.id === votingState.playerId;

      return `
        <div class="voting-card stagger-item"
             style="--stagger-index: ${i}; --nation-color: ${nation.color}"
             data-nation-id="${nation.id}"
             data-voted="false">
          <div class="voting-card__inner">
            <div class="voting-card__front">
              <span class="voting-card__flag">${nation.flag}</span>
              <span class="voting-card__name">${nation.name}</span>
              <span class="voting-card__stance">${stanceIcon}</span>
              ${isProposer ? '<span class="voting-card__badge">PROPOSER</span>' : ''}
              ${isPlayer ? '<span class="voting-card__badge voting-card__badge--you">YOU</span>' : ''}
            </div>
            <div class="voting-card__back">
              <span class="voting-card__flag">${nation.flag}</span>
              <span class="voting-card__name">${nation.name}</span>
              <span class="voting-card__vote-result" id="vote-result-${nation.id}"></span>
            </div>
          </div>
        </div>
      `;
    }).join('')}
  </div>`;
}

function getStanceIcon(stance) {
  switch (stance) {
    case 'yes': return '<span class="stance-icon stance-icon--yes" title="Likely YES">&#x1F7E2;</span>';
    case 'lean_yes': return '<span class="stance-icon stance-icon--lean-yes" title="Leaning YES">&#x1F7E2;</span>';
    case 'no': return '<span class="stance-icon stance-icon--no" title="Likely NO">&#x1F534;</span>';
    case 'lean_no': return '<span class="stance-icon stance-icon--lean-no" title="Leaning NO">&#x1F534;</span>';
    default: return '<span class="stance-icon stance-icon--undecided" title="Undecided">&#x1F7E1;</span>';
  }
}

function getCategoryIcon(category) {
  switch (category) {
    case 'trade': return '&#x1F4E6;';
    case 'environment': return '&#x1F30D;';
    case 'development': return '&#x1F3D7;';
    case 'finance': return '&#x1F4B1;';
    case 'humanitarian': return '&#x1F91D;';
    default: return '&#x1F3DB;';
  }
}

// ---------------------------------------------------------------------------
// Voting Flow Phases
// ---------------------------------------------------------------------------

function startReadingPhase(screen) {
  votingState.phase = 'reading';
  startTimer(screen, READING_DURATION, () => {
    startVotingPhase(screen);
  });
}

function startVotingPhase(screen) {
  votingState.phase = 'voting';

  // Update UI label
  const label = screen.querySelector('#voting-phase-label');
  if (label) {
    label.textContent = 'VOTING IS NOW OPEN';
    label.classList.add('voting-timer__phase--active');
  }

  // Flash the announcement
  const timerRow = screen.querySelector('.voting-timer');
  if (timerRow) {
    timerRow.classList.add('voting-timer--flash');
    setTimeout(() => timerRow.classList.remove('voting-timer--flash'), 1500);
  }

  // Enable player buttons (unless proposer auto-YES'd them)
  enableVoteButtons(screen);

  // Schedule AI votes
  scheduleAIVotes(screen);

  // Start countdown
  startTimer(screen, VOTING_DURATION, () => {
    endVoting(screen);
  });
}

function endVoting(screen) {
  votingState.phase = 'result';
  clearAllTimers();

  // Force any missing AI votes
  forceRemainingAIVotes(screen);

  // If player hasn't voted, they abstain
  if (!votingState.playerVote) {
    castVote(screen, votingState.playerId, 'abstain');
  }

  // Disable buttons
  disableVoteButtons(screen);

  // Calculate result
  const tally = getTally();
  const passed = tally.yes >= VOTES_TO_PASS;

  // Show result overlay
  showResult(screen, passed, tally);
}

// ---------------------------------------------------------------------------
// Timer
// ---------------------------------------------------------------------------

function startTimer(screen, duration, onComplete) {
  if (votingState.timerHandle) clearInterval(votingState.timerHandle);

  votingState.timerStart = Date.now();
  votingState.timerDuration = duration;

  const fill = screen.querySelector('#voting-timer-fill');
  const countdown = screen.querySelector('#voting-countdown');

  const tick = () => {
    const elapsed = Date.now() - votingState.timerStart;
    const remaining = Math.max(0, duration - elapsed);
    const pct = (remaining / duration) * 100;

    if (fill) {
      fill.style.width = `${pct}%`;
      // Color changes
      if (pct < 20) {
        fill.className = 'timer-bar__fill timer-bar__fill--critical';
      } else if (pct < 40) {
        fill.className = 'timer-bar__fill timer-bar__fill--warning';
      } else {
        fill.className = 'timer-bar__fill';
      }
    }

    if (countdown) {
      const secs = Math.ceil(remaining / 1000);
      countdown.textContent = `${secs}s`;
    }

    if (remaining <= 0) {
      clearInterval(votingState.timerHandle);
      votingState.timerHandle = null;
      onComplete();
    }
  };

  tick();
  votingState.timerHandle = setInterval(tick, 100);
}

// ---------------------------------------------------------------------------
// AI Vote Scheduling
// ---------------------------------------------------------------------------

function scheduleAIVotes(screen) {
  const aiNations = nations.filter(n =>
    n.id !== votingState.playerId && !votingState.votes[n.id]
  );

  for (const nation of aiNations) {
    const delay = AI_VOTE_MIN_DELAY + Math.random() * (AI_VOTE_MAX_DELAY - AI_VOTE_MIN_DELAY);
    const handle = setTimeout(() => {
      if (votingState.phase !== 'voting') return;
      const estimate = votingState.estimates.find(e => e.nationId === nation.id);
      const vote = resolveAIVote(estimate);
      castVote(screen, nation.id, vote);
    }, delay);
    votingState.aiTimers.push(handle);
  }
}

/**
 * Determine actual AI vote from the estimate.
 * YES if utility > 0.2, NO if < -0.2, else weighted random.
 */
function resolveAIVote(estimate) {
  if (!estimate) return 'abstain';

  const u = estimate.utility;
  if (u > 0.2) return 'yes';
  if (u < -0.2) return 'no';

  // Undecided range: weighted coin flip
  // Map utility from [-0.2, 0.2] to a yes-probability [0.3, 0.7]
  const yesProbability = 0.5 + (u / 0.4);
  const roll = Math.random();
  if (roll < yesProbability * 0.7) return 'yes';
  if (roll < yesProbability * 0.7 + (1 - yesProbability) * 0.7) return 'no';
  return 'abstain';
}

function forceRemainingAIVotes(screen) {
  for (const handle of votingState.aiTimers) {
    clearTimeout(handle);
  }
  votingState.aiTimers = [];

  const allNationIds = nations.map(n => n.id);
  for (const nId of allNationIds) {
    if (votingState.votes[nId]) continue;
    if (nId === votingState.playerId) continue;
    const estimate = votingState.estimates.find(e => e.nationId === nId);
    const vote = resolveAIVote(estimate);
    castVote(screen, nId, vote);
  }
}

// ---------------------------------------------------------------------------
// Cast Vote & Update UI
// ---------------------------------------------------------------------------

function castVote(screen, nationId, vote) {
  votingState.votes[nationId] = vote;

  // Flip the nation card
  const card = screen.querySelector(`.voting-card[data-nation-id="${nationId}"]`);
  if (card) {
    card.setAttribute('data-voted', 'true');
    card.classList.add('voting-card--flipped');

    const resultEl = card.querySelector(`#vote-result-${nationId}`);
    if (resultEl) {
      resultEl.textContent = getVoteDisplay(vote);
      resultEl.className = `voting-card__vote-result voting-card__vote-result--${vote}`;
    }
  }

  // Update tally
  updateTally(screen);

  // Emit event
  emit('resolution:vote', { nationId, vote, resolutionId: votingState.resolution.id });
}

function getVoteDisplay(vote) {
  switch (vote) {
    case 'yes': return 'YES';
    case 'no': return 'NO';
    case 'abstain': return 'ABSTAIN';
    default: return '?';
  }
}

// ---------------------------------------------------------------------------
// Tally
// ---------------------------------------------------------------------------

function getTally() {
  const votes = Object.values(votingState.votes);
  return {
    yes: votes.filter(v => v === 'yes').length,
    no: votes.filter(v => v === 'no').length,
    abstain: votes.filter(v => v === 'abstain').length,
    total: votes.length,
  };
}

function updateTally(screen) {
  const tally = getTally();
  const totalNations = nations.length;

  const yesEl = screen.querySelector('#tally-yes');
  const noEl = screen.querySelector('#tally-no');
  const abstainEl = screen.querySelector('#tally-abstain');
  const yesBar = screen.querySelector('#tally-bar-yes');
  const noBar = screen.querySelector('#tally-bar-no');

  if (yesEl) yesEl.textContent = tally.yes;
  if (noEl) noEl.textContent = tally.no;
  if (abstainEl) abstainEl.textContent = tally.abstain;

  if (yesBar) yesBar.style.width = `${(tally.yes / totalNations) * 100}%`;
  if (noBar) noBar.style.width = `${(tally.no / totalNations) * 100}%`;
}

// ---------------------------------------------------------------------------
// Result Display
// ---------------------------------------------------------------------------

function showResult(screen, passed, tally) {
  const overlay = screen.querySelector('#voting-result-overlay');
  const content = screen.querySelector('#voting-result-content');
  if (!overlay || !content) return;

  // Build effects summary
  const resolution = votingState.resolution;
  const effectsList = passed ? [
    `<strong>Global:</strong> ${resolution.effects.global}`,
    `<strong>YES voters:</strong> ${resolution.effects.onYesVoters}`,
    `<strong>NO voters:</strong> ${resolution.effects.onNoVoters}`,
    `<strong>Duration:</strong> ${resolution.duration} rounds`,
  ] : [
    'The resolution has been defeated.',
    'No global effects take place.',
    'Nations may propose a revised version in future rounds.',
  ];

  content.innerHTML = `
    <div class="voting-result ${passed ? 'voting-result--passed' : 'voting-result--failed'}">
      <div class="voting-result__icon">${passed ? '&#x2705;' : '&#x274C;'}</div>
      <h2 class="voting-result__title">${passed ? 'RESOLUTION PASSED' : 'RESOLUTION FAILED'}</h2>
      <div class="voting-result__tally font-data">
        <span class="text-positive">${tally.yes} YES</span>
        <span class="text-muted">&mdash;</span>
        <span class="text-negative">${tally.no} NO</span>
        <span class="text-muted">&mdash;</span>
        <span class="text-muted">${tally.abstain} ABSTAIN</span>
      </div>
      <div class="voting-result__votes">
        ${buildVoteSummaryTable()}
      </div>
      <div class="voting-result__effects">
        <h4>Effects</h4>
        <ul>${effectsList.map(e => `<li>${e}</li>`).join('')}</ul>
      </div>
      <button class="btn btn--primary btn--lg voting-result__continue" id="btn-result-continue">
        Continue
      </button>
    </div>
  `;

  // Passed = confetti particles + green flash; Failed = red flash + buzzer
  overlay.style.display = 'flex';
  overlay.classList.add(passed ? 'voting-result-overlay--passed' : 'voting-result-overlay--failed');

  if (passed) {
    spawnConfetti(overlay);
  }

  // Continue button
  const continueBtn = overlay.querySelector('#btn-result-continue');
  if (continueBtn) {
    continueBtn.addEventListener('click', () => {
      overlay.style.display = 'none';
      const result = {
        resolutionId: resolution.id,
        passed,
        tally,
        votes: { ...votingState.votes },
      };
      emit('resolution:complete', result);
      if (votingState.onComplete) votingState.onComplete(result);
    });
  }
}

function buildVoteSummaryTable() {
  return `<div class="voting-result__vote-list">
    ${nations.map(n => {
      const vote = votingState.votes[n.id] || 'abstain';
      const icon = vote === 'yes' ? '&#x2705;' : vote === 'no' ? '&#x274C;' : '&#x2B1C;';
      return `<span class="voting-result__vote-entry voting-result__vote-entry--${vote}">${n.flag} ${icon}</span>`;
    }).join('')}
  </div>`;
}

// ---------------------------------------------------------------------------
// Confetti
// ---------------------------------------------------------------------------

function spawnConfetti(container) {
  const colors = ['#22c55e', '#3b82f6', '#f59e0b', '#ef4444', '#a855f7', '#ec4899'];
  const frag = document.createDocumentFragment();

  for (let i = 0; i < 60; i++) {
    const piece = document.createElement('div');
    piece.className = 'confetti-piece';
    piece.style.setProperty('--x', `${(Math.random() - 0.5) * 600}px`);
    piece.style.setProperty('--r', `${Math.random() * 720 - 360}deg`);
    piece.style.setProperty('--delay', `${Math.random() * 0.5}s`);
    piece.style.backgroundColor = colors[Math.floor(Math.random() * colors.length)];
    piece.style.left = `${40 + Math.random() * 20}%`;
    frag.appendChild(piece);
  }

  container.appendChild(frag);

  // Clean up confetti after animation
  setTimeout(() => {
    container.querySelectorAll('.confetti-piece').forEach(p => p.remove());
  }, 3000);
}

// ---------------------------------------------------------------------------
// Button Event Binding
// ---------------------------------------------------------------------------

function bindVoteButtons(screen) {
  const yesBtn = screen.querySelector('#btn-vote-yes');
  const noBtn = screen.querySelector('#btn-vote-no');
  const abstainBtn = screen.querySelector('#btn-vote-abstain');

  if (yesBtn) {
    yesBtn.addEventListener('click', () => {
      if (votingState.phase !== 'voting' || votingState.playerVote) return;
      votingState.playerVote = 'yes';
      castVote(screen, votingState.playerId, 'yes');
      highlightChosenButton(screen, 'yes');
      disableVoteButtons(screen);
    });
  }

  if (noBtn) {
    noBtn.addEventListener('click', () => {
      if (votingState.phase !== 'voting' || votingState.playerVote) return;
      votingState.playerVote = 'no';
      castVote(screen, votingState.playerId, 'no');
      highlightChosenButton(screen, 'no');
      disableVoteButtons(screen);
    });
  }

  if (abstainBtn) {
    abstainBtn.addEventListener('click', () => {
      if (votingState.phase !== 'voting' || votingState.playerVote) return;
      votingState.playerVote = 'abstain';
      castVote(screen, votingState.playerId, 'abstain');
      highlightChosenButton(screen, 'abstain');
      disableVoteButtons(screen);
    });
  }
}

function enableVoteButtons(screen) {
  // If the player is the proposer and already auto-voted, don't enable
  if (votingState.votes[votingState.playerId]) return;

  screen.querySelectorAll('.btn--vote').forEach(btn => {
    btn.disabled = false;
  });
}

function disableVoteButtons(screen) {
  screen.querySelectorAll('.btn--vote').forEach(btn => {
    btn.disabled = true;
  });
}

function highlightChosenButton(screen, vote) {
  screen.querySelectorAll('.btn--vote').forEach(btn => {
    btn.classList.remove('btn--vote--selected');
  });
  const map = { yes: '#btn-vote-yes', no: '#btn-vote-no', abstain: '#btn-vote-abstain' };
  const chosen = screen.querySelector(map[vote]);
  if (chosen) chosen.classList.add('btn--vote--selected');
}

// ---------------------------------------------------------------------------
// Nation Card Hover (tooltip with impact preview)
// ---------------------------------------------------------------------------

function bindNationCards(screen) {
  screen.querySelectorAll('.voting-card').forEach(card => {
    card.addEventListener('mouseenter', () => {
      const nId = card.getAttribute('data-nation-id');
      if (!nId || nId === votingState.playerId) return;
      const estimate = votingState.estimates.find(e => e.nationId === nId);
      if (estimate) {
        card.title = `Utility: ${estimate.utility.toFixed(2)} — Stance: ${estimate.stance.replace('_', ' ')}`;
      }
    });
  });
}

// ---------------------------------------------------------------------------
// Cleanup
// ---------------------------------------------------------------------------

function clearAllTimers() {
  if (votingState.timerHandle) {
    clearInterval(votingState.timerHandle);
    votingState.timerHandle = null;
  }
  for (const h of votingState.aiTimers) {
    clearTimeout(h);
  }
  votingState.aiTimers = [];
}

// ---------------------------------------------------------------------------
// Utility
// ---------------------------------------------------------------------------

function el(tag, className) {
  const e = document.createElement(tag);
  if (className) e.className = className;
  return e;
}

export default renderVoting;
