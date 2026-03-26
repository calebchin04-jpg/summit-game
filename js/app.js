/* ============================================================
   SUMMIT — Entry Point / Scene Manager / Game Loop Coordinator
   ============================================================
   Wires together all UI modules, state, events, and provides
   a single-player local mode with AI opponents.
   ============================================================ */

import { TOTAL_ROUNDS, ROUND_PHASES, ACTIONS_PER_TURN } from './config.js';
import * as mp from './multiplayer.js';
import { getState, updateState, subscribe } from './state.js';
import { emit, on, off } from './events.js';
import { nations as allNationsData } from '../data/nations.js';
import { renderBriefing } from './ui/briefing.js';
import { renderNegotiation, destroyNegotiation } from './ui/negotiation.js';
import { render as renderActions, actionsBus, destroy as destroyActions } from './ui/actions.js';
import { renderVoting } from './ui/voting.js';
import { renderPressConference } from './ui/pressConference.js';
import { renderResults } from './ui/results.js';
import { pickRandomResolution } from './resolutions.js';
import { getRandomScenarioPool } from '../data/scenarios.js';
import { applyScenarioEffects } from './scenarios.js';

// ---------------------------------------------------------------------------
// DOM Reference
// ---------------------------------------------------------------------------
const appRoot = document.getElementById('app');

// ---------------------------------------------------------------------------
// Event Trigger Banner
// ---------------------------------------------------------------------------

/**
 * Show a dismissible event-trigger banner at the top of the screen.
 * Auto-dismisses after 12 seconds if not manually closed.
 *
 * @param {string} text — The trigger text to display.
 */
export function showEventTrigger(text) {
  // Remove any existing banner
  const existing = document.getElementById('event-trigger-banner');
  if (existing) existing.remove();

  const banner = document.createElement('div');
  banner.id = 'event-trigger-banner';
  banner.className = 'event-trigger-banner';
  banner.innerHTML = `
    <span class="event-trigger-banner__icon">&#x26A1;</span>
    <span class="event-trigger-banner__text">${text}</span>
    <button class="event-trigger-banner__close" aria-label="Dismiss">&#x00D7;</button>
  `;

  document.body.insertBefore(banner, document.body.firstChild);

  // Animate in
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      banner.classList.add('event-trigger-banner--visible');
    });
  });

  const dismiss = () => {
    banner.classList.remove('event-trigger-banner--visible');
    setTimeout(() => banner.remove(), 300);
  };

  banner.querySelector('.event-trigger-banner__close').addEventListener('click', dismiss);

  // Auto-dismiss after 12 seconds
  const timer = setTimeout(dismiss, 12000);
  banner.addEventListener('click', (e) => {
    if (e.target.closest('.event-trigger-banner__close')) return;
    clearTimeout(timer);
    dismiss();
  });
}

// ---------------------------------------------------------------------------
// Phase Renderers Registry
// ---------------------------------------------------------------------------
const phaseRenderers = new Map();

export function registerPhaseRenderer(phase, renderer) {
  phaseRenderers.set(phase, renderer);
}

// ---------------------------------------------------------------------------
// Nation metadata (used by multiplayer lobby)
// ---------------------------------------------------------------------------
const NATIONS_META = [
  { id: 'united_republic',    name: 'United Republic',     flag: '🇺🇸' },
  { id: 'peoples_federation', name: "People's Federation", flag: '🇨🇳' },
  { id: 'europa_alliance',    name: 'Europa Alliance',     flag: '🇪🇺' },
  { id: 'nihon_state',        name: 'Nihon State',         flag: '🇯🇵' },
  { id: 'bharat_republic',    name: 'Bharat Republic',     flag: '🇮🇳' },
  { id: 'amazonia',           name: 'Amazonia',            flag: '🇧🇷' },
  { id: 'petro_gulf',         name: 'Petro Gulf States',   flag: '🇸🇦' },
  { id: 'afria_union',        name: 'Afria Union',         flag: '🇳🇬' },
  { id: 'southern_cross',     name: 'Southern Cross',      flag: '🇦🇺' },
  { id: 'norseland',          name: 'Norseland',           flag: '🇳🇴' },
];

// ---------------------------------------------------------------------------
// Solo / Multiplayer Mode State
// ---------------------------------------------------------------------------
let soloMode = false;
let multiplayerMode = false;
let playerId = 'united_republic';
let roundReport = null;
let activeEffects = [];
let currentPhaseCleanup = null;

// ---------------------------------------------------------------------------
// Scene Manager
// ---------------------------------------------------------------------------
let currentPhase = null;

function renderPhase(phase, state) {
  // Clean up previous phase
  if (currentPhaseCleanup) {
    try { currentPhaseCleanup(); } catch(e) { console.warn('[SUMMIT] Cleanup error:', e); }
    currentPhaseCleanup = null;
  }

  if (phase === currentPhase && phase !== 'LOBBY') return;
  currentPhase = phase;

  // Exit animation on existing content
  if (appRoot.children.length > 0) {
    appRoot.firstElementChild?.classList.add('screen-exit');
  }

  setTimeout(() => {
    appRoot.innerHTML = '';
    // Reset any classes added directly to appRoot by previous phase renderers
    // (e.g. actions.js adds 'screen screen-enter', negotiation.js adds 'negotiation-screen screen-enter')
    appRoot.className = '';

    const renderer = phaseRenderers.get(phase);
    if (renderer) {
      renderer(appRoot, state);
    } else {
      appRoot.innerHTML = `
        <div class="screen screen--centered screen-enter">
          <h2>${phase.replace(/_/g, ' ')}</h2>
          <p class="text-secondary" style="margin-top: var(--space-md);">
            Round ${state.round} of ${TOTAL_ROUNDS}
          </p>
        </div>
      `;
    }

    if (appRoot.firstElementChild) {
      appRoot.firstElementChild.classList.add('screen-enter');
    }

    emit('phase:rendered', { phase, round: state.round });
  }, 260);
}

// ---------------------------------------------------------------------------
// Phase State Machine
// ---------------------------------------------------------------------------

export function advancePhase() {
  const { phase, round } = getState();

  if (phase === 'GAME_OVER') return;

  if (phase === 'LOBBY') {
    updateState('round', 1);
    updateState('phase', 'BRIEFING');
    emit('phase:changed', { phase: 'BRIEFING', round: 1 });
    return;
  }

  const idx = ROUND_PHASES.indexOf(phase);

  if (idx < ROUND_PHASES.length - 1) {
    const nextPhase = ROUND_PHASES[idx + 1];
    updateState('phase', nextPhase);
    emit('phase:changed', { phase: nextPhase, round });
  } else {
    if (round >= TOTAL_ROUNDS) {
      updateState('phase', 'GAME_OVER');
      emit('phase:changed', { phase: 'GAME_OVER', round });
    } else {
      const nextRound = round + 1;
      updateState('round', nextRound);
      updateState('phase', 'BRIEFING');
      emit('phase:changed', { phase: 'BRIEFING', round: nextRound });
    }
  }
}

// ---------------------------------------------------------------------------
// React to state changes
// ---------------------------------------------------------------------------
subscribe((newState) => {
  if (newState.phase !== currentPhase) {
    renderPhase(newState.phase, newState);
  }
});

// ---------------------------------------------------------------------------
// Solo Mode: AI Heuristics
// ---------------------------------------------------------------------------

function aiSelectActions(nationData, gameState) {
  const actions = [];
  const others = gameState.nations.filter(n => n.id !== nationData.id);

  // Simple heuristic: protect top industry, occasionally do trade deals
  const topIndustry = nationData.industries
    ? [...nationData.industries].sort((a, b) => (b.output || 0) - (a.output || 0))[0]
    : null;

  const roll = Math.random();

  if (roll < 0.35 && topIndustry) {
    // Subsidize top industry
    actions.push({
      actionId: 'subsidy',
      params: {
        industry: topIndustry.id || 'manufacturing',
        amountB: [10, 25, 50][Math.floor(Math.random() * 3)],
      }
    });
  } else if (roll < 0.6) {
    // Propose trade deal with a random partner
    const partner = others[Math.floor(Math.random() * others.length)];
    if (partner) {
      actions.push({
        actionId: 'trade_deal',
        params: {
          targetNation: partner.id,
          goods: ['Agriculture', 'Technology', 'Manufacturing'].slice(0, 1 + Math.floor(Math.random() * 2)),
        }
      });
    }
  } else if (roll < 0.8) {
    // Impose tariff on a competitor
    const target = others[Math.floor(Math.random() * others.length)];
    if (target) {
      actions.push({
        actionId: 'tariff',
        params: {
          targetNation: target.id,
          good: ['Agriculture', 'Technology', 'Manufacturing', 'Energy'][Math.floor(Math.random() * 4)],
          ratePercent: [10, 25][Math.floor(Math.random() * 2)],
        }
      });
    }
  } else {
    // Foreign aid to a smaller nation
    const developing = others.filter(n => (n.economy?.gdp || 0) < 2000);
    const target = developing.length > 0
      ? developing[Math.floor(Math.random() * developing.length)]
      : others[Math.floor(Math.random() * others.length)];
    if (target) {
      actions.push({
        actionId: 'aid',
        params: {
          targetNation: target.id,
          amountB: [5, 10][Math.floor(Math.random() * 2)],
        }
      });
    }
  }

  // Fill second slot
  if (actions.length < ACTIONS_PER_TURN) {
    const partner2 = others[Math.floor(Math.random() * others.length)];
    if (partner2) {
      actions.push({
        actionId: 'trade_deal',
        params: {
          targetNation: partner2.id,
          goods: ['Energy', 'Agriculture'].slice(0, 1),
        }
      });
    }
  }

  return actions;
}

// ---------------------------------------------------------------------------
// Solo Mode: Process Round with Simple Simulation
// ---------------------------------------------------------------------------

function soloProcessRound(playerActions) {
  const state = getState();
  const nations = state.nations;
  const round = state.round;

  // Build a simple round report
  const events = [];
  const nationChanges = {};

  // Apply simple effects for each action
  for (const nation of nations) {
    const prevGdp = nation.economy.gdp;

    // Base GDP growth
    const growthRate = (nation.economy.gdpGrowthRate || 2) / 100;
    nation.economy.gdp *= (1 + growthRate * 0.5); // half a year per round

    // Slight random variation
    nation.economy.gdp *= (0.995 + Math.random() * 0.01);

    // Approval drift toward 50
    if (nation.economy.politicalApproval > 50) {
      nation.economy.politicalApproval = Math.max(50, nation.economy.politicalApproval - 1);
    } else if (nation.economy.politicalApproval < 50) {
      nation.economy.politicalApproval = Math.min(50, nation.economy.politicalApproval + 1);
    }

    // Inflation drift
    if (nation.economy.inflation > 2.5) {
      nation.economy.inflation -= 0.1;
    }

    // Record changes
    const gdpChange = ((nation.economy.gdp - prevGdp) / prevGdp) * 100;
    nationChanges[nation.id] = {
      name: nation.name,
      gdpChange,
      unemploymentChange: (Math.random() - 0.5) * 0.3,
    };
  }

  // Process player actions (simplified)
  if (playerActions && playerActions.length > 0) {
    const playerNation = nations.find(n => n.id === playerId);
    for (const action of playerActions) {
      if (action.actionId === 'tariff' && action.params.targetNation) {
        const target = nations.find(n => n.id === action.params.targetNation);
        if (target && playerNation) {
          const rate = (action.params.ratePercent || 10) / 100;
          playerNation.economy.treasury = (playerNation.economy.treasury || 0) + target.exports.total * rate * 0.02;
          target.economy.gdp *= (1 - rate * 0.005);
          playerNation.economy.inflation += rate * 0.5;
          events.push({
            type: 'tariff_imposed',
            source: playerNation.name,
            target: target.name,
            sourceId: playerNation.id,
            targetId: target.id,
            rate: action.params.ratePercent,
            good: action.params.good || 'goods',
          });
        }
      } else if (action.actionId === 'trade_deal' && action.params.targetNation) {
        const target = nations.find(n => n.id === action.params.targetNation);
        if (target && playerNation) {
          playerNation.economy.gdp *= 1.003;
          target.economy.gdp *= 1.002;
          playerNation.economy.politicalApproval = Math.min(100, playerNation.economy.politicalApproval + 2);
          events.push({
            type: 'deal_signed',
            parties: [playerNation.name, target.name],
            partyIds: [playerNation.id, target.id],
          });
          // Track in tradeDeals for relationship matrix
          const currentDeals = getState().tradeDeals || [];
          updateState('tradeDeals', [...currentDeals, {
            parties: [playerNation.id, target.id],
            goods: action.params.goods || [],
            round,
          }]);
        }
      } else if (action.actionId === 'subsidy') {
        if (playerNation) {
          const amount = action.params.amountB || 10;
          playerNation.economy.treasury -= amount;
          playerNation.economy.gdp *= (1 + amount * 0.0002);
          playerNation.economy.unemployment = Math.max(0, playerNation.economy.unemployment - 0.2);
        }
      } else if (action.actionId === 'aid' && action.params.targetNation) {
        const target = nations.find(n => n.id === action.params.targetNation);
        if (target && playerNation) {
          const amount = action.params.amountB || 5;
          playerNation.economy.treasury -= amount;
          target.economy.gdp *= (1 + amount * 0.001);
          playerNation.economy.politicalApproval = Math.min(100, playerNation.economy.politicalApproval + 3);
        }
      } else if (action.actionId === 'sanction' && action.params.targetNation) {
        const target = nations.find(n => n.id === action.params.targetNation);
        if (target && playerNation) {
          target.economy.gdp *= 0.97;
          playerNation.economy.gdp *= 0.995;
          events.push({
            type: 'sanction',
            source: playerNation.name,
            target: target.name,
            sourceId: playerNation.id,
            targetId: target.id,
          });
        }
      }
    }
  }

  // Process AI actions (simplified - just GDP nudges)
  for (const nation of nations) {
    if (nation.id === playerId) continue;
    // AI just gets small random effects
    nation.economy.gdp *= (0.998 + Math.random() * 0.006);
    nation.economy.unemployment = Math.max(1, nation.economy.unemployment + (Math.random() - 0.5) * 0.3);
  }

  // Normalize player actions to the format scoring.js expects:
  //   { type: 'TRADE_DEAL', nationId, targetId, amount?, rate? }
  const normalizedActions = (playerActions || []).map(a => ({
    type: (a.actionId || '').toUpperCase() === 'AID' ? 'FOREIGN_AID' : (a.actionId || '').toUpperCase(),
    nationId: playerId,
    targetId: a.params?.targetNation || null,
    amount: a.params?.amountB || null,
    rate: a.params?.ratePercent || null,
    goods: a.params?.goods || null,
    industry: a.params?.industry || null,
    raw: a,
  }));

  // Save to history
  const historySnap = {
    round,
    nations: JSON.parse(JSON.stringify(nations)),
    actions: normalizedActions,
    tradeDeals: state.tradeDeals || [],
    blocs: state.blocs || [],
    resolutions: state.resolutions || [],
    wtoComplaints: state.wtoComplaints || [],
    events,
    nationChanges,
  };

  const history = [...(state.history || []), historySnap];

  // Update state
  updateState('nations', nations);
  updateState('history', history);

  roundReport = {
    round,
    events,
    nationChanges,
    nations,
  };

  return roundReport;
}

// ---------------------------------------------------------------------------
// Multiplayer: Room Lobby Renderer
// ---------------------------------------------------------------------------

function renderMultiplayerLobby(root, roomState, myPlayerId) {
  multiplayerMode = true;

  const myPlayer = roomState.players.find(p => p.id === myPlayerId);
  const isHost = myPlayer?.isHost || false;
  const humanPlayers = roomState.players.filter(p => !p.isAI);
  const botPlayers = roomState.players.filter(p => p.isAI);
  const botCount = botPlayers.length;
  const totalPlayers = roomState.players.length;

  root.innerHTML = `
    <div class="screen screen-enter mp-lobby">
      <div class="mp-lobby__room-header">
        <span class="mp-lobby__code-label">ROOM CODE</span>
        <span class="mp-lobby__code">${roomState.code}</span>
        <button class="mp-lobby__copy-btn" id="copy-code-btn">Copy</button>
        <span class="mp-lobby__player-count">${totalPlayers}/10 players</span>
      </div>

      <div class="mp-lobby__body">
        <!-- Players list -->
        <div class="mp-lobby__panel mp-lobby__players-panel">
          <div class="mp-lobby__panel-title">Players</div>
          ${humanPlayers.map(p => {
            const nation = NATIONS_META.find(n => n.id === p.nationId);
            return `
              <div class="mp-lobby__player-row${p.id === myPlayerId ? ' mp-lobby__player-row--me' : ''}">
                <span class="mp-lobby__player-name">${p.isHost ? '&#x1F451; ' : ''}${p.name}${p.id === myPlayerId ? ' (you)' : ''}</span>
                <span class="mp-lobby__player-nation">${nation ? nation.flag + ' ' + nation.name : '<em>choosing...</em>'}</span>
              </div>
            `;
          }).join('')}
          ${botPlayers.map(p => {
            const nation = NATIONS_META.find(n => n.id === p.nationId);
            return `
              <div class="mp-lobby__player-row mp-lobby__player-row--bot">
                <span class="mp-lobby__player-name">&#x1F916; Bot</span>
                <span class="mp-lobby__player-nation">${nation ? nation.flag + ' ' + nation.name : ''}</span>
              </div>
            `;
          }).join('')}
        </div>

        <!-- Settings panel (bot count controls for host) -->
        <div class="mp-lobby__panel mp-lobby__settings-panel">
          <div class="mp-lobby__panel-title">Bots</div>
          <div class="mp-lobby__bot-counter">
            ${isHost ? `<button class="mp-lobby__bot-btn" id="bot-minus">&#x2212;</button>` : ''}
            <span class="mp-lobby__bot-num">${botCount}</span>
            ${isHost ? `<button class="mp-lobby__bot-btn" id="bot-plus">+</button>` : ''}
          </div>
          <div class="mp-lobby__bot-summary">
            ${humanPlayers.length} human${humanPlayers.length !== 1 ? 's' : ''}<br>
            ${botCount} bot${botCount !== 1 ? 's' : ''}<br>
            <strong>${totalPlayers}/10 total</strong>
          </div>
        </div>
      </div>

      <!-- Nation picker -->
      <div class="mp-lobby__section-title">Choose Your Nation</div>
      <div class="mp-lobby__nations-grid">
        ${NATIONS_META.map(n => {
          const claimer = roomState.players.find(p => p.nationId === n.id);
          const isMine = myPlayer?.nationId === n.id;
          const isBot = claimer?.isAI;
          const isClaimed = !!claimer && !isMine;
          return `
            <button
              class="mp-lobby__nation-card${isMine ? ' mp-lobby__nation-card--mine' : ''}${isClaimed ? ' mp-lobby__nation-card--claimed' : ''}${isBot ? ' mp-lobby__nation-card--ai' : ''}"
              data-nation-id="${n.id}"
              ${isClaimed && !isMine ? 'disabled' : ''}
            >
              <span class="mp-lobby__nation-flag">${n.flag}</span>
              <span class="mp-lobby__nation-name">${n.name}</span>
              ${claimer ? `<span class="mp-lobby__nation-claimer">${isBot ? '&#x1F916; Bot' : (isMine ? 'You' : claimer.name)}</span>` : ''}
            </button>
          `;
        }).join('')}
      </div>

      <div class="mp-lobby__footer">
        ${isHost
          ? `<button class="btn btn--primary btn--lg mp-lobby__start-btn" id="start-game-btn">Start Game &#9654;</button>`
          : '<p class="text-secondary">Waiting for host to start...</p>'
        }
        <div id="mp-lobby-error" class="mp-lobby__error" style="display: none;"></div>
      </div>
    </div>
  `;

  // Copy room code to clipboard
  root.querySelector('#copy-code-btn')?.addEventListener('click', () => {
    navigator.clipboard.writeText(roomState.code).catch(() => {});
    const btn = root.querySelector('#copy-code-btn');
    if (btn) {
      btn.textContent = 'Copied!';
      setTimeout(() => { if (btn) btn.textContent = 'Copy'; }, 2000);
    }
  });

  // Nation picker clicks
  root.querySelectorAll('.mp-lobby__nation-card:not([disabled])').forEach(card => {
    card.addEventListener('click', async () => {
      const nationId = card.dataset.nationId;
      try {
        await mp.selectNation(nationId);
      } catch (e) {
        console.warn('[SUMMIT] selectNation failed:', e);
      }
    });
  });

  // Bot controls (host only)
  if (isHost) {
    root.querySelector('#bot-minus')?.addEventListener('click', async () => {
      const newCount = Math.max(0, botCount - 1);
      try {
        const res = await mp.setBots(newCount);
        renderMultiplayerLobby(root, res.roomState || res, myPlayerId);
      } catch (e) {
        console.warn('[SUMMIT] setBots failed:', e);
      }
    });

    root.querySelector('#bot-plus')?.addEventListener('click', async () => {
      const maxBots = 10 - humanPlayers.length;
      const newCount = Math.min(maxBots, botCount + 1);
      try {
        const res = await mp.setBots(newCount);
        renderMultiplayerLobby(root, res.roomState || res, myPlayerId);
      } catch (e) {
        console.warn('[SUMMIT] setBots failed:', e);
      }
    });

    root.querySelector('#start-game-btn')?.addEventListener('click', async () => {
      const errEl = root.querySelector('#mp-lobby-error');
      try {
        await mp.startGame();
        // Server will push game_state — the gameStateHandler below handles the transition
      } catch (e) {
        errEl.textContent = e.message || 'Could not start game.';
        errEl.style.display = 'block';
      }
    });
  }

  // Listen for room updates from other players joining, picking nations, etc.
  const roomUpdateHandler = (newRoomState) => {
    if (newRoomState.status === 'in_game') {
      mp.offRoomUpdated(roomUpdateHandler);
      return; // game_state event handles transition
    }
    renderMultiplayerLobby(root, newRoomState, myPlayerId);
  };

  mp.offRoomUpdated(roomUpdateHandler); // clear any stale listener before re-adding
  mp.onRoomUpdated(roomUpdateHandler);

  // Listen for the game_state event that fires when the host starts the game
  const gameStateHandler = (gameState) => {
    mp.offGameState(gameStateHandler);
    mp.offRoomUpdated(roomUpdateHandler);
    startMultiplayerGame(gameState, mp.getMyNationId() || myPlayer?.nationId);
  };
  mp.offGameState(gameStateHandler);
  mp.onGameState(gameStateHandler);
}

// ---------------------------------------------------------------------------
// Multiplayer: Transition Into In-Game Mode
// ---------------------------------------------------------------------------

function startMultiplayerGame(serverGameState, myNationId) {
  multiplayerMode = true;
  soloMode = false;
  playerId = myNationId || 'united_republic';

  const syncState = (serverData) => {
    if (!serverData) return;
    updateState('nations', serverData.nations || []);
    if (serverData.round) updateState('round', serverData.round);
    updateState('tradeDeals', serverData.tradeDeals || []);
    if (serverData.blocs) updateState('blocs', serverData.blocs);
    if (serverData.resolutions) updateState('resolutions', serverData.resolutions);
    if (serverData.wtoComplaints) updateState('wtoComplaints', serverData.wtoComplaints);
    if (serverData.history) updateState('history', serverData.history);
  };

  syncState(serverGameState);
  if (serverGameState.roundScenarios) updateState('roundScenarios', serverGameState.roundScenarios);

  mp.offPhaseChanged(); // just in case
  mp.onPhaseChanged((payload) => {
    syncState(payload.data);
    updateState('round', payload.round);
    renderPhase(payload.phase, getState());
  });

  mp.offTimerTick(); // just in case
  mp.onTimerTick((remaining) => {
    const timerEls = document.querySelectorAll('.timer, .briefing__timer-value, .press__timer-value, #voting-countdown');
    const mins = Math.floor(remaining / 60);
    const secs = remaining % 60;
    const formatted = `${mins}:${secs.toString().padStart(2, '0')}`;
    
    timerEls.forEach(el => {
      if (el.id === 'voting-countdown') {
        el.textContent = `${remaining}s`;
      } else {
        el.textContent = formatted;
      }
    });
  });

  renderPhase(serverGameState.phase || 'BRIEFING', getState());
}

// ---------------------------------------------------------------------------
// Register Phase Renderers
// ---------------------------------------------------------------------------

function registerAllRenderers() {

  // ---- LOBBY ----
  registerPhaseRenderer('LOBBY', (root, state) => {
    // Reset solo/multiplayer mode flags so controls don't bleed into the next session
    soloMode = false;
    multiplayerMode = false;
    window.SUMMIT_SOLO = false;

    let playerName = localStorage.getItem('summit_player_name') || '';

    root.innerHTML = `
      <div class="screen screen--centered screen-enter main-lobby">
        <div class="main-lobby__inner">
          <div class="main-lobby__wordmark">
            <h1 class="main-lobby__title">SUMMIT</h1>
            <span class="main-lobby__subtitle">Economic Diplomacy</span>
          </div>
          <p class="main-lobby__desc">Lead a nation through 10 rounds of diplomacy, trade, and crisis management.</p>

          <div class="main-lobby__actions">
            <button class="btn btn--primary btn--xl main-lobby__solo-btn" id="btn-solo">
              &#9654; Play Solo (vs AI)
            </button>
            <span class="main-lobby__solo-hint">Play as the United Republic against 9 AI nations</span>
          </div>

          <div class="main-lobby__divider">Multiplayer</div>

          <div class="main-lobby__mp-section">
            <input
              type="text"
              id="mp-name-input"
              class="main-lobby__name-input"
              placeholder="Your name..."
              maxlength="24"
              value="${playerName.replace(/"/g, '&quot;')}"
            />
            <div class="main-lobby__mp-buttons">
              <button class="btn btn--secondary btn--lg" id="btn-host">Host Game</button>
              <button class="btn btn--secondary btn--lg" id="btn-join-show">Join Game</button>
            </div>
            <div id="join-code-area" class="main-lobby__join-area" style="display: none;">
              <input
                type="text"
                id="mp-code-input"
                class="main-lobby__name-input main-lobby__code-input"
                placeholder="Room code (e.g. ABC123)"
                maxlength="6"
              />
              <button class="btn btn--primary" id="btn-join-confirm">Join Room</button>
            </div>
            <div id="mp-lobby-error" class="mp-lobby__error" style="display: none;"></div>
          </div>
        </div>
      </div>
    `;

    const nameInput = root.querySelector('#mp-name-input');
    nameInput.addEventListener('input', () => {
      playerName = nameInput.value.trim();
      localStorage.setItem('summit_player_name', playerName);
    });

    root.querySelector('#btn-solo').addEventListener('click', () => startSoloGame());

    root.querySelector('#btn-host').addEventListener('click', async () => {
      const name = nameInput.value.trim() || 'Host';
      const errEl = root.querySelector('#mp-lobby-error');
      errEl.style.display = 'none';
      try {
        await mp.connect();
        const res = await mp.createRoom(name, 0);
        renderMultiplayerLobby(root, res.roomState, res.playerId);
      } catch (e) {
        errEl.textContent = e.message || 'Could not connect to server.';
        errEl.style.display = 'block';
      }
    });

    const joinShowBtn = root.querySelector('#btn-join-show');
    const joinArea = root.querySelector('#join-code-area');
    joinShowBtn.addEventListener('click', () => {
      const isHidden = joinArea.style.display === 'none' || joinArea.style.display === '';
      joinArea.style.display = isHidden ? 'flex' : 'none';
    });

    root.querySelector('#btn-join-confirm').addEventListener('click', async () => {
      const name = nameInput.value.trim() || 'Player';
      const code = root.querySelector('#mp-code-input').value.trim().toUpperCase();
      const errEl = root.querySelector('#mp-lobby-error');
      errEl.style.display = 'none';
      if (!code) {
        errEl.textContent = 'Enter a room code.';
        errEl.style.display = 'block';
        return;
      }
      try {
        await mp.connect();
        const res = await mp.joinRoom(code, name);
        renderMultiplayerLobby(root, res.roomState, res.playerId);
      } catch (e) {
        errEl.textContent = e.message || 'Could not join room.';
        errEl.style.display = 'block';
      }
    });
  });

  // ---- BRIEFING ----
  registerPhaseRenderer('BRIEFING', (root, state) => {
    // In solo mode, use shortened briefing timer
    const report = roundReport || {};

    // Get the scenario for this round (0-indexed into the selected pool)
    const roundScenarios = state.roundScenarios || [];
    const scenario = roundScenarios[state.round - 1] || null;
    console.log('[SUMMIT] BRIEFING round', state.round, '| scenario:', scenario?.title ?? 'NONE', '| roundScenarios.length:', roundScenarios.length);

    // Apply scenario starting modifiers to nations and trade matrix if available
    if (scenario) {
      const tradeMatrix = state.tradeMatrix || {};
      const { nations: modifiedNations, tradeMatrix: modifiedMatrix } =
        applyScenarioEffects(state.nations, tradeMatrix, scenario);
      updateState('nations', modifiedNations);
      if (Object.keys(modifiedMatrix).length > 0) {
        updateState('tradeMatrix', modifiedMatrix);
      }
    }

    renderBriefing(root, getState(), playerId, report, scenario);

    if (soloMode) {
      // Override the 30s timer: enable continue after 3s
      setTimeout(() => {
        const btn = root.querySelector('#briefing-continue');
        if (btn) {
          btn.disabled = false;
          btn.classList.add('briefing__continue-btn--ready');
        }
        const timerEl = root.querySelector('#briefing-timer');
        if (timerEl) timerEl.textContent = 'READY';
      }, 2000);
    } else if (multiplayerMode) {
      const btn = root.querySelector('#briefing-continue');
      if (btn) btn.style.display = 'none'; // Server advances phase
    }

    const handler = () => {
      off('briefing:continue', handler);
      if (soloMode) advancePhase();
    };
    on('briefing:continue', handler);
    currentPhaseCleanup = () => off('briefing:continue', handler);
  });

  // ---- NEGOTIATION ----
  registerPhaseRenderer('NEGOTIATION', (root, state) => {
    if (soloMode) {
      // In solo mode, show a brief "negotiations underway" screen then auto-advance
      root.innerHTML = `
        <div class="screen screen--centered">
          <h2 style="font-size: var(--text-3xl);">Negotiations Underway</h2>
          <p class="text-secondary" style="margin-top: var(--space-md);">
            AI nations are conducting back-channel diplomacy...
          </p>
          <div style="margin-top: var(--space-xl);">
            <div class="spinner" style="width: 40px; height: 40px; border: 3px solid var(--color-border); border-top-color: var(--color-alliance); border-radius: 50%; animation: spin 1s linear infinite; margin: 0 auto;"></div>
          </div>
          <p class="text-secondary" style="margin-top: var(--space-lg); font-size: var(--text-sm);">
            Round ${state.round} of ${TOTAL_ROUNDS}
          </p>
        </div>
      `;

      const timer = setTimeout(() => {
        advancePhase();
      }, 3000);

      currentPhaseCleanup = () => clearTimeout(timer);
    } else {
      renderNegotiation(root, state, playerId);
      const handler = () => {
        off('negotiation:timeUp', handler);
        destroyNegotiation();
        if (soloMode) advancePhase();
      };
      on('negotiation:timeUp', handler);
      currentPhaseCleanup = () => {
        off('negotiation:timeUp', handler);
        destroyNegotiation();
      };
    }
  });

  // ---- ACTION_SELECT ----
  registerPhaseRenderer('ACTION_SELECT', (root, state) => {
    // Get current scenario
    const roundScenarios = state.roundScenarios || [];
    const scenario = roundScenarios[state.round - 1] || null;
    const featuredActions = scenario ? (scenario.featuredActions || []) : [];

    // Prepare state for the actions module
    const actionState = {
      ...state,
      myNationId: playerId,
      totalRounds: TOTAL_ROUNDS,
      playersReady: 1,
      featuredActions,
      scenarioId: scenario ? scenario.id : null,
      scenarioTitle: scenario ? scenario.title : null,
      scenarioSubtitle: scenario ? scenario.subtitle : null,
      scenarioBackground: scenario ? (scenario.backgroundText || '').split(/\n\n+/).filter(p => p.trim()).slice(0, 3).join('\n\n') : null,
      scenarioUrgency: scenario ? scenario.urgencyLevel : null,
      scenarioIbConcepts: scenario ? (scenario.ibConcepts || []) : [],
    };

    // Flatten nation data for the stats panel
    const myNation = state.nations.find(n => n.id === playerId);
    if (myNation) {
      actionState.nations = state.nations.map(n => ({
        ...n,
        id: n.id,
        name: n.name,
        flag: n.flag,
        color: n.color,
        gdp: n.economy?.gdp ?? 0,
        treasury: n.economy?.treasury ?? 0,
        unemployment: n.economy?.unemployment ?? 0,
        inflation: n.economy?.inflation ?? 0,
        approval: n.economy?.politicalApproval ?? 50,
        tradeBalance: n.tradeBalance ?? 0,
        activePolicies: n.activePolicies || [],
      }));
    }

    renderActions(root, actionState);

    // Schedule mid-round event trigger at ~30 seconds (halfway through 60s timer)
    // We read triggers directly from the scenario object to handle both the
    // `eventTriggers` (array) and `eventTrigger` (singular) shapes used by the
    // two data files, and to skip the round-number guard in getScenarioEventTriggers
    // (scenarios are randomly assigned to rounds, so they won't have a matching .round).
    let midTriggerTimeout = null;
    if (scenario) {
      const rawTriggers = Array.isArray(scenario.eventTriggers)
        ? scenario.eventTriggers
        : scenario.eventTrigger
          ? [scenario.eventTrigger]
          : [];
      const midTriggers = rawTriggers.filter(t => t.timing === 'mid_round');
      if (midTriggers.length > 0) {
        const tryMidTrigger = () => {
          if (window.GAME_PAUSED) {
            midTriggerTimeout = setTimeout(tryMidTrigger, 500);
            return;
          }
          showEventTrigger(midTriggers[0].text);
        };
        midTriggerTimeout = setTimeout(tryMidTrigger, 30000);
      }
    }

    const handler = async (payload) => {
      actionsBus.off('actions:lockedIn', handler);

      if (soloMode) {
        // Process the round locally
        soloProcessRound(payload);
        // Short delay then advance — respects GAME_PAUSED by polling every 500ms
        // until the game is no longer paused before actually advancing.
        let postLockTimeout = null;
        const tryAdvance = () => {
          if (window.GAME_PAUSED) {
            postLockTimeout = setTimeout(tryAdvance, 500);
            return;
          }
          advancePhase();
        };
        postLockTimeout = setTimeout(tryAdvance, 1500);
        // Register cleanup so currentPhaseCleanup can cancel this if the phase
        // is torn down (e.g. fast navigation) before the delay fires.
        const prevCleanup = currentPhaseCleanup;
        currentPhaseCleanup = () => {
          clearTimeout(postLockTimeout);
          if (prevCleanup) prevCleanup();
        };
      } else if (multiplayerMode) {
        try {
          await mp.submitActions(payload);
        } catch (e) {
          console.warn('[SUMMIT] submit_actions failed:', e);
        }
        // Server will push the next phase via game_state event — do not advance locally
      } else {
        advancePhase();
      }
    };

    actionsBus.on('actions:lockedIn', handler);

    // In solo mode, shorten the timer: auto-click Lock In after 20 seconds
    // if the player hasn't locked in yet. This avoids a full 60-second wait.
    // Respects current GAME_SPEED so faster speeds auto-lock sooner.
    let soloAutoLockTimeout = null;
    if (soloMode) {
      const autoLockDelay = Math.round(20000 / (window.GAME_SPEED || 1));
      const tryAutoLock = () => {
        // Don't fire while the player has paused the game — retry in 500ms
        if (window.GAME_PAUSED) {
          soloAutoLockTimeout = setTimeout(tryAutoLock, 500);
          return;
        }
        if (!root.querySelector('.actions-waiting')) {
          // Trigger auto-lock by clicking the Lock In button if available,
          // otherwise simulate the timer expiry by clicking it programmatically.
          const lockBtn = root.querySelector('.lockin-btn:not([disabled])');
          if (lockBtn) {
            lockBtn.click();
          } else {
            // Selections incomplete — fire with empty payload so the round still advances
            actionsBus.emit('actions:lockedIn', []);
          }
        }
      };
      soloAutoLockTimeout = setTimeout(tryAutoLock, autoLockDelay);
    }

    currentPhaseCleanup = () => {
      clearTimeout(midTriggerTimeout);
      clearTimeout(soloAutoLockTimeout);
      actionsBus.off('actions:lockedIn', handler);
      destroyActions();
    };
  });

  // ---- RESOLUTION (Solo: Voting / MP: Processing) ----
  registerPhaseRenderer('RESOLUTION', (root, state) => {
    if (multiplayerMode) {
      root.innerHTML = `
        <div class="screen screen--centered screen-enter">
          <h2 style="font-size: var(--text-3xl);">Processing Actions</h2>
          <p class="text-secondary" style="margin-top: var(--space-md);">
            The economic engine is resolving this round's events...
          </p>
          <div style="margin-top: var(--space-xl);">
            <div class="spinner" style="width: 40px; height: 40px; border: 3px solid var(--color-border); border-top-color: var(--color-alliance); border-radius: 50%; animation: spin 1s linear infinite; margin: 0 auto;"></div>
          </div>
        </div>
      `;
      return;
    }

    const resolution = pickRandomResolution(state);

    // Pick a random proposer (could be player or AI)
    const proposerIdx = Math.floor(Math.random() * state.nations.length);
    const proposerId = state.nations[proposerIdx]?.id || playerId;

    const handle = renderVoting(root, resolution, state, playerId, {
      proposerId,
      onComplete: (result) => {
        // Store resolution result
        const resolutions = [...(getState().resolutions || []), {
          id: resolution.id,
          name: resolution.name,
          proposedBy: proposerId,
          status: result.passed ? 'passed' : 'failed',
          votes: result.votes,
          tally: result.tally,
          round: state.round,
        }];
        updateState('resolutions', resolutions);

        // Apply effects if passed
        if (result.passed && soloMode) {
          try {
            const nations = getState().nations;
            for (const nation of nations) {
              const vote = result.votes[nation.id] || 'abstain';
              const impact = resolution.calculateImpact(nation, vote, getState());
              if (nation.economy) {
                nation.economy.gdp = (nation.economy.gdp || 0) * (1 + (impact.gdpDelta || 0) / 100);
                nation.economy.politicalApproval = Math.max(0, Math.min(100,
                  (nation.economy.politicalApproval || 50) + (impact.approvalDelta || 0)
                ));
              }
            }
            updateState('nations', nations);
          } catch (e) {
            console.warn('[SUMMIT] Resolution impact apply error:', e);
          }
        }

        setTimeout(() => advancePhase(), 500);
      }
    });

    currentPhaseCleanup = () => handle.destroy();
  });

  // ---- VOTE (Multiplayer Only) ----
  registerPhaseRenderer('VOTE', (root, state) => {
    const pendingResolutions = state.resolutions?.filter(r => r.round === state.round && r.status === 'pending') || [];
    const resolution = pendingResolutions[0]; // Take the first pending resolution
    
    if (!resolution) {
      root.innerHTML = `
        <div class="screen screen--centered screen-enter">
          <h2 style="font-size: var(--text-3xl);">No Voting Required</h2>
          <p class="text-secondary" style="margin-top: var(--space-md);">
            Waiting for other nations...
          </p>
        </div>
      `;
      return;
    }

    const voteHandler = (payload) => {
      try {
        mp.submitVote(payload.resolutionId, payload.vote);
      } catch (e) {
        console.warn('[SUMMIT] submitVote error:', e);
      }
    };
    on('resolution:vote', voteHandler);

    // We pass a dummy onComplete because the server will transition the phase anyway
    const handle = renderVoting(root, resolution, state, playerId, {
      proposerId: resolution.proposedBy,
      onComplete: () => {} 
    });

    currentPhaseCleanup = () => {
      off('resolution:vote', voteHandler);
      handle.destroy();
    };
  });

  // ---- PRESS_CONFERENCE ----
  registerPhaseRenderer('PRESS_CONFERENCE', (root, state) => {
    const report = roundReport || {
      round: state.round,
      nations: state.nations,
      events: [],
      nationChanges: {},
      headlines: state.headlines?.filter(h => h.round === state.round) || []
    };
    report.nations = state.nations;
    report.round = state.round;
    // Add headlines to report if provided by server
    if (multiplayerMode && state.headlines) {
      report.headlines = state.headlines.filter(h => h.round === state.round);
    }

    renderPressConference(root, report);

    if (soloMode) {
      // Shorten the timer
      setTimeout(() => {
        const btn = root.querySelector('#press-continue');
        if (btn) {
          btn.disabled = false;
          btn.classList.add('press__continue-btn--ready');
        }
        const timerEl = root.querySelector('#press-timer');
        if (timerEl) timerEl.textContent = 'READY';
      }, 2000);
    } else if (multiplayerMode) {
      const btn = root.querySelector('#press-continue');
      if (btn) btn.style.display = 'none'; // Server advances phase
    }

    const handler = () => {
      off('press:continue', handler);
      if (soloMode) advancePhase();
    };
    on('press:continue', handler);
    currentPhaseCleanup = () => off('press:continue', handler);
  });

  // ---- GAME_OVER ----
  registerPhaseRenderer('GAME_OVER', (root, state) => {
    const finalData = {
      nations: state.nations,
      history: state.history || [],
      playerNationId: playerId,
    };

    try {
      renderResults(root, finalData);
    } catch (e) {
      console.error('[SUMMIT] Results render error:', e);
      // Fallback
      root.innerHTML = `
        <div class="screen screen--centered">
          <h1 style="font-size: var(--text-4xl);">Summit Concluded</h1>
          <p class="text-secondary" style="margin-top: var(--space-lg);">
            ${TOTAL_ROUNDS} rounds completed. The global economy has been reshaped.
          </p>
          <button class="btn btn--primary btn--lg" style="margin-top: var(--space-2xl);"
            onclick="window.location.reload()">
            Play Again
          </button>
        </div>
      `;
    }
  });
}

// ---------------------------------------------------------------------------
// Solo Game Initialization
// ---------------------------------------------------------------------------

function startSoloGame() {
  console.log('[SUMMIT] Starting solo game...');
  soloMode = true;
  window.SUMMIT_SOLO = true;
  window.GAME_SPEED = 1;
  playerId = 'united_republic';
  roundReport = null;
  activeEffects = [];

  // Deep clone nation data for mutable game state
  const gameNations = JSON.parse(JSON.stringify(allNationsData));

  // Select 8 random scenarios for the 8 rounds
  const roundScenarios = getRandomScenarioPool(8);
  console.log('[SUMMIT] Loaded scenarios:', roundScenarios.length, roundScenarios.map(s => s?.title));

  // Initialize state — do NOT set phase to LOBBY here; that would re-render the lobby
  // and cause a visible flicker before advancePhase() transitions to BRIEFING.
  updateState('nations', gameNations);
  updateState('round', 0);
  updateState('actions', []);
  updateState('tradeDeals', []);
  updateState('blocs', []);
  updateState('resolutions', []);
  updateState('wtoComplaints', []);
  updateState('history', []);
  updateState('roundScenarios', roundScenarios);
  updateState('tradeMatrix', {});

  // Advance directly to first round (LOBBY → BRIEFING)
  advancePhase();
}

// ---------------------------------------------------------------------------
// Boot
// ---------------------------------------------------------------------------

function boot() {
  console.log('[SUMMIT] Booting...');

  registerAllRenderers();

  // Render initial state
  const initial = getState();
  renderPhase(initial.phase, initial);

  emit('app:ready', {});
  console.log('[SUMMIT] Ready.');
}

// Expose for debugging
window.__SUMMIT__ = { advancePhase, getState, updateState, startSoloGame: () => startSoloGame() };

// Kick off
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot);
} else {
  boot();
}
