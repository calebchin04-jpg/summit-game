/* ============================================================
   SUMMIT — Negotiation Phase UI Module
   ============================================================
   Renders the 2-minute negotiation/diplomacy chat interface.
   Players DM each other, propose deals, form blocs, threaten
   tariffs, and broadcast public statements.

   Exports: renderNegotiation(container, gameState, playerId)
   ============================================================ */

import { nations, getNationById } from '../../data/nations.js';
import { on, off, emit } from '../events.js';
import { TIMER_NEGOTIATION } from '../config.js';

// ─── Constants ───────────────────────────────────────────────
const GOODS = [
  'tech', 'services', 'agriculture', 'energy', 'manufacturing',
  'minerals', 'vehicles', 'consumer_goods', 'pharma', 'finance',
];

const GOOD_LABELS = {
  tech: 'Technology',
  services: 'Services',
  agriculture: 'Agriculture',
  energy: 'Energy',
  manufacturing: 'Manufacturing',
  minerals: 'Minerals',
  vehicles: 'Vehicles',
  consumer_goods: 'Consumer Goods',
  pharma: 'Pharmaceuticals',
  finance: 'Financial Services',
};

const PROPOSAL_TYPES = {
  FTA:              { label: 'Propose FTA',            icon: '\u{1F4DC}' },
  BLOC:             { label: 'Propose Bloc',           icon: '\u{1F310}' },
  THREATEN_TARIFF:  { label: 'Threaten Tariff',        icon: '\u{26A0}\uFE0F' },
  VOTE_SUPPORT:     { label: 'Request Vote Support',   icon: '\u{1F5F3}\uFE0F' },
  OFFER_AID:        { label: 'Offer Aid',              icon: '\u{1F4B0}' },
  NON_AGGRESSION:   { label: 'Non-Aggression Pact',    icon: '\u{1F54A}\uFE0F' },
};

// ─── State ───────────────────────────────────────────────────
/** @type {Map<string, Array>} nationId -> messages[] */
let chatHistories = new Map();

/** @type {Map<string, number>} nationId -> unread count */
let unreadCounts = new Map();

/** @type {string|null} currently open DM partner nation id, or 'broadcast' */
let activeChat = null;

/** @type {string|null} */
let currentPlayerId = null;

/** @type {object|null} */
let currentGameState = null;

/** @type {number} seconds remaining */
let timerSeconds = TIMER_NEGOTIATION;

/** @type {number|null} interval id */
let timerInterval = null;

/** @type {Map<string, object>} dealId -> deal record for betrayal tracking */
let agreedDeals = new Map();

/** @type {Map<string, number>} nationId -> trustworthiness score (0-100) */
let trustScores = new Map();

/** @type {Set<string>} nation ids currently "typing" */
let typingIndicators = new Set();

/** @type {Map<string, boolean>} nationId -> online status */
let onlineStatus = new Map();

/** @type {HTMLElement|null} */
let rootEl = null;

// ─── Utility ─────────────────────────────────────────────────

function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

function formatCurrency(billions) {
  if (billions >= 1000) return `$${(billions / 1000).toFixed(1)}T`;
  return `$${billions}B`;
}

function formatTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

function getPlayerNation() {
  return getNationById(currentPlayerId);
}

function getOtherNations() {
  return nations.filter(n => n.id !== currentPlayerId);
}

function getNationColor(nationId) {
  const n = getNationById(nationId);
  return n ? n.color : '#64748b';
}

function estimateFTAImpact(myNation, theirNation, goods) {
  let myExportGain = 0;
  let theirExportGain = 0;
  for (const good of goods) {
    const myExp = myNation.exports.byGood[good] || 0;
    const theirExp = theirNation.exports.byGood[good] || 0;
    // simplified: FTA boosts bilateral exports by ~12%
    myExportGain += Math.round(myExp * 0.12);
    theirExportGain += Math.round(theirExp * 0.12);
  }
  return { myExportGain, theirExportGain };
}

function estimateTariffCost(targetNation, good, tariffPct) {
  const exportVal = targetNation.exports.byGood[good] || 0;
  return Math.round(exportVal * (tariffPct / 100));
}

function estimateBlocGdp(nationIds) {
  return nationIds.reduce((sum, id) => {
    const n = getNationById(id);
    return sum + (n ? n.economy.gdp : 0);
  }, 0);
}

// ─── Message Model ───────────────────────────────────────────

/**
 * Create a chat message object.
 * @param {object} opts
 * @returns {object} message
 */
function createMessage({ from, to, type = 'text', text = '', proposal = null, round = 1 }) {
  return {
    id: uid(),
    from,
    to, // nationId or 'broadcast'
    type, // 'text' | 'proposal' | 'system'
    text,
    proposal, // null | { proposalType, params, status: 'pending'|'accepted'|'rejected'|'countered' }
    timestamp: Date.now(),
    round,
  };
}

// ─── Chat History Helpers ────────────────────────────────────

function getChatKey(partnerId) {
  return partnerId === 'broadcast' ? 'broadcast' : partnerId;
}

function getMessages(partnerId) {
  const key = getChatKey(partnerId);
  if (!chatHistories.has(key)) chatHistories.set(key, []);
  return chatHistories.get(key);
}

function addMessage(partnerId, msg) {
  const key = getChatKey(partnerId);
  if (!chatHistories.has(key)) chatHistories.set(key, []);
  chatHistories.get(key).push(msg);

  // Track unread if this chat is not active
  if (activeChat !== key && msg.from !== currentPlayerId) {
    unreadCounts.set(key, (unreadCounts.get(key) || 0) + 1);
  }

  // Emit for WebSocket relay
  emit('negotiation:message', msg);
}

function clearUnread(partnerId) {
  unreadCounts.set(getChatKey(partnerId), 0);
}

// ─── Deal / Betrayal Tracking ────────────────────────────────

function recordDeal(deal) {
  agreedDeals.set(deal.id, deal);
  emit('negotiation:dealAgreed', deal);
}

function initTrustScores() {
  for (const n of nations) {
    if (!trustScores.has(n.id)) trustScores.set(n.id, 50); // neutral start
  }
}

/**
 * Call after action phase to check for betrayals.
 * @param {string} nationId
 * @param {Array} actionsTaken — array of action objects from action phase
 * @returns {Array} list of betrayed deal descriptions
 */
export function checkBetrayals(nationId, actionsTaken) {
  const betrayals = [];
  for (const [dealId, deal] of agreedDeals) {
    if (deal.status !== 'accepted') continue;
    if (deal.parties.indexOf(nationId) === -1) continue;

    let betrayed = false;
    if (deal.proposalType === 'FTA') {
      // Betrayal: imposing tariff on goods covered by FTA
      for (const action of actionsTaken) {
        if (action.type === 'tariff' && deal.params.goods.includes(action.good)) {
          if (deal.parties.includes(action.target)) {
            betrayed = true;
          }
        }
      }
    } else if (deal.proposalType === 'NON_AGGRESSION') {
      for (const action of actionsTaken) {
        if (['tariff', 'quota', 'sanction'].includes(action.type)) {
          if (deal.parties.includes(action.target)) {
            betrayed = true;
          }
        }
      }
    }

    if (betrayed) {
      deal.betrayedBy = nationId;
      deal.status = 'betrayed';
      const score = trustScores.get(nationId) || 50;
      trustScores.set(nationId, Math.max(0, score - 15));
      betrayals.push(deal);
      emit('negotiation:betrayal', { nationId, deal });
    }
  }
  return betrayals;
}

/**
 * Get trustworthiness score for a nation.
 */
export function getTrustScore(nationId) {
  return trustScores.get(nationId) ?? 50;
}

// ─── Timer ───────────────────────────────────────────────────

function startTimer() {
  stopTimer();
  timerSeconds = TIMER_NEGOTIATION;
  timerInterval = setInterval(() => {
    timerSeconds = Math.max(0, timerSeconds - 1);
    renderTimerBar();
    if (timerSeconds === 0) {
      stopTimer();
      emit('negotiation:timeUp');
    }
  }, 1000);
}

function stopTimer() {
  if (timerInterval !== null) {
    clearInterval(timerInterval);
    timerInterval = null;
  }
}

function renderTimerBar() {
  const bar = rootEl?.querySelector('.neg-timer__fill');
  const label = rootEl?.querySelector('.neg-timer__label');
  if (!bar || !label) return;

  const pct = (timerSeconds / TIMER_NEGOTIATION) * 100;
  bar.style.width = `${pct}%`;
  label.textContent = formatTime(timerSeconds);

  const container = rootEl?.querySelector('.neg-timer');
  if (!container) return;

  bar.className = 'neg-timer__fill';
  container.classList.remove('neg-timer--warning', 'neg-timer--critical');

  if (timerSeconds <= 30) {
    bar.classList.add('neg-timer__fill--critical');
    container.classList.add('neg-timer--critical');
  } else if (timerSeconds <= 60) {
    bar.classList.add('neg-timer__fill--warning');
    container.classList.add('neg-timer--warning');
  }
}

// ─── Rendering: Main Entry ───────────────────────────────────

/**
 * Render the full negotiation UI into the provided container.
 * @param {HTMLElement} container — parent DOM node to render into
 * @param {object} gameState — current game state
 * @param {string} playerId — current player's nation id
 */
export function renderNegotiation(container, gameState, playerId) {
  currentPlayerId = playerId;
  currentGameState = gameState;
  rootEl = container;

  initTrustScores();

  // Initialize online status for all nations
  for (const n of nations) {
    if (!onlineStatus.has(n.id)) onlineStatus.set(n.id, n.id !== currentPlayerId);
  }

  container.innerHTML = '';
  container.classList.add('negotiation-screen', 'screen-enter');

  // Timer bar at top
  container.appendChild(buildTimerBar());

  // Main layout: 3-column
  const layout = document.createElement('div');
  layout.className = 'neg-layout';

  layout.appendChild(buildLeftSidebar());
  layout.appendChild(buildCenterChat());
  layout.appendChild(buildRightSidebar());

  container.appendChild(layout);

  // Default: open first other nation's DM
  const others = getOtherNations();
  if (others.length > 0) {
    openChat(others[0].id);
  }

  // Start countdown
  startTimer();

  // Listen for incoming messages from event bus
  on('negotiation:incomingMessage', handleIncomingMessage);
  on('negotiation:typingStart', handleTypingStart);
  on('negotiation:typingStop', handleTypingStop);
  on('negotiation:statusChange', handleStatusChange);
}

/**
 * Tear down event listeners and timer. Call when leaving negotiation phase.
 */
export function destroyNegotiation() {
  stopTimer();
  off('negotiation:incomingMessage', handleIncomingMessage);
  off('negotiation:typingStart', handleTypingStart);
  off('negotiation:typingStop', handleTypingStop);
  off('negotiation:statusChange', handleStatusChange);
}

// ─── Rendering: Timer Bar ────────────────────────────────────

function buildTimerBar() {
  const wrap = document.createElement('div');
  wrap.className = 'neg-timer';
  wrap.innerHTML = `
    <div class="neg-timer__header">
      <span class="neg-timer__phase">NEGOTIATION PHASE</span>
      <span class="neg-timer__label">${formatTime(TIMER_NEGOTIATION)}</span>
    </div>
    <div class="neg-timer__track">
      <div class="neg-timer__fill" style="width:100%"></div>
    </div>
  `;
  return wrap;
}

// ─── Rendering: Left Sidebar ─────────────────────────────────

function buildLeftSidebar() {
  const sidebar = document.createElement('aside');
  sidebar.className = 'neg-sidebar-left';

  // Header
  const header = document.createElement('div');
  header.className = 'neg-sidebar-left__header';
  header.innerHTML = `<h3 class="neg-sidebar-left__title">NATIONS</h3>`;
  sidebar.appendChild(header);

  // Broadcast tab
  const broadcastBtn = document.createElement('button');
  broadcastBtn.className = 'neg-nation-item neg-nation-item--broadcast';
  broadcastBtn.innerHTML = `
    <span class="neg-nation-item__flag">\u{1F4E2}</span>
    <div class="neg-nation-item__info">
      <span class="neg-nation-item__name">Public Broadcast</span>
      <span class="neg-nation-item__gdp">All Nations</span>
    </div>
    <span class="neg-nation-item__unread" style="display:none">0</span>
  `;
  broadcastBtn.addEventListener('click', () => openChat('broadcast'));
  sidebar.appendChild(broadcastBtn);

  // Divider
  const divider = document.createElement('div');
  divider.className = 'neg-sidebar-divider';
  sidebar.appendChild(divider);

  // Nation list
  const list = document.createElement('div');
  list.className = 'neg-nation-list';

  for (const nation of getOtherNations()) {
    const item = document.createElement('button');
    item.className = 'neg-nation-item';
    item.dataset.nationId = nation.id;

    const isOnline = onlineStatus.get(nation.id) !== false;
    const unread = unreadCounts.get(nation.id) || 0;
    const trust = trustScores.get(nation.id) ?? 50;
    let trustClass = 'neutral';
    if (trust >= 70) trustClass = 'high';
    else if (trust <= 30) trustClass = 'low';

    item.innerHTML = `
      <span class="neg-nation-item__status neg-nation-item__status--${isOnline ? 'online' : 'offline'}"></span>
      <span class="neg-nation-item__flag">${nation.flag}</span>
      <div class="neg-nation-item__info">
        <span class="neg-nation-item__name">${escapeHtml(nation.name)}</span>
        <span class="neg-nation-item__gdp">${formatCurrency(nation.economy.gdp)} GDP</span>
      </div>
      <span class="neg-nation-item__trust neg-nation-item__trust--${trustClass}" title="Trust: ${trust}"></span>
      <span class="neg-nation-item__unread" style="display:${unread > 0 ? 'flex' : 'none'}">${unread}</span>
    `;
    item.addEventListener('click', () => openChat(nation.id));
    list.appendChild(item);
  }

  sidebar.appendChild(list);
  return sidebar;
}

function refreshLeftSidebar() {
  const sidebar = rootEl?.querySelector('.neg-sidebar-left');
  if (!sidebar) return;

  // Update each nation item
  for (const nation of getOtherNations()) {
    const item = sidebar.querySelector(`[data-nation-id="${nation.id}"]`);
    if (!item) continue;

    const unread = unreadCounts.get(nation.id) || 0;
    const badge = item.querySelector('.neg-nation-item__unread');
    if (badge) {
      badge.textContent = unread;
      badge.style.display = unread > 0 ? 'flex' : 'none';
    }

    const isOnline = onlineStatus.get(nation.id) !== false;
    const dot = item.querySelector('.neg-nation-item__status');
    if (dot) {
      dot.className = `neg-nation-item__status neg-nation-item__status--${isOnline ? 'online' : 'offline'}`;
    }

    // Active state
    item.classList.toggle('neg-nation-item--active', activeChat === nation.id);
  }

  // Broadcast active state
  const broadcastBtn = sidebar.querySelector('.neg-nation-item--broadcast');
  if (broadcastBtn) {
    broadcastBtn.classList.toggle('neg-nation-item--active', activeChat === 'broadcast');
    const badge = broadcastBtn.querySelector('.neg-nation-item__unread');
    const unread = unreadCounts.get('broadcast') || 0;
    if (badge) {
      badge.textContent = unread;
      badge.style.display = unread > 0 ? 'flex' : 'none';
    }
  }
}

// ─── Rendering: Center Chat ──────────────────────────────────

function buildCenterChat() {
  const center = document.createElement('main');
  center.className = 'neg-chat';

  // Chat header
  const header = document.createElement('div');
  header.className = 'neg-chat__header';
  header.innerHTML = `
    <div class="neg-chat__header-info">
      <span class="neg-chat__header-flag"></span>
      <span class="neg-chat__header-name">Select a nation</span>
    </div>
    <div class="neg-chat__header-meta"></div>
  `;
  center.appendChild(header);

  // Messages area
  const messages = document.createElement('div');
  messages.className = 'neg-chat__messages';
  center.appendChild(messages);

  // Typing indicator
  const typing = document.createElement('div');
  typing.className = 'neg-chat__typing';
  typing.style.display = 'none';
  typing.innerHTML = `
    <div class="neg-typing-indicator">
      <span class="neg-typing-dot"></span>
      <span class="neg-typing-dot"></span>
      <span class="neg-typing-dot"></span>
    </div>
    <span class="neg-typing-label"></span>
  `;
  center.appendChild(typing);

  // Input area
  const inputArea = document.createElement('div');
  inputArea.className = 'neg-chat__input-area';
  inputArea.innerHTML = `
    <div class="neg-chat__input-wrap">
      <textarea class="neg-chat__input" placeholder="Type a diplomatic message..." rows="1"></textarea>
      <button class="neg-chat__send-btn btn btn--primary" title="Send message">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M22 2L11 13"></path>
          <path d="M22 2L15 22L11 13L2 9L22 2Z"></path>
        </svg>
      </button>
    </div>
  `;
  center.appendChild(inputArea);

  // Wire up input
  const textarea = inputArea.querySelector('.neg-chat__input');
  const sendBtn = inputArea.querySelector('.neg-chat__send-btn');

  textarea.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendTextMessage();
    }
  });

  textarea.addEventListener('input', () => {
    // Auto-resize
    textarea.style.height = 'auto';
    textarea.style.height = Math.min(textarea.scrollHeight, 120) + 'px';
    // Emit typing indicator
    emit('negotiation:typingStart', { from: currentPlayerId, to: activeChat });
  });

  sendBtn.addEventListener('click', sendTextMessage);

  return center;
}

function sendTextMessage() {
  if (!activeChat) return;
  const textarea = rootEl?.querySelector('.neg-chat__input');
  if (!textarea) return;

  const text = textarea.value.trim();
  if (!text) return;

  const round = currentGameState?.round ?? 1;
  const msg = createMessage({
    from: currentPlayerId,
    to: activeChat,
    type: 'text',
    text,
    round,
  });

  addMessage(activeChat, msg);
  textarea.value = '';
  textarea.style.height = 'auto';
  renderMessages();
  emit('negotiation:typingStop', { from: currentPlayerId, to: activeChat });
}

function openChat(partnerId) {
  activeChat = partnerId;
  clearUnread(partnerId);
  refreshLeftSidebar();
  updateChatHeader();
  renderMessages();
  updateTypingIndicator();

  // Focus input
  const textarea = rootEl?.querySelector('.neg-chat__input');
  if (textarea) textarea.focus();
}

function updateChatHeader() {
  const header = rootEl?.querySelector('.neg-chat__header');
  if (!header) return;

  const flagEl = header.querySelector('.neg-chat__header-flag');
  const nameEl = header.querySelector('.neg-chat__header-name');
  const metaEl = header.querySelector('.neg-chat__header-meta');

  if (activeChat === 'broadcast') {
    flagEl.textContent = '\u{1F4E2}';
    nameEl.textContent = 'PUBLIC BROADCAST';
    metaEl.innerHTML = '<span class="neg-chat__header-badge neg-chat__header-badge--broadcast">All Nations</span>';
  } else if (activeChat) {
    const nation = getNationById(activeChat);
    if (nation) {
      flagEl.textContent = nation.flag;
      nameEl.textContent = nation.name.toUpperCase();
      const trust = trustScores.get(nation.id) ?? 50;
      metaEl.innerHTML = `
        <span class="neg-chat__header-gdp">${formatCurrency(nation.economy.gdp)} GDP</span>
        <span class="neg-chat__header-divider">|</span>
        <span class="neg-chat__header-trust" title="Trustworthiness">Trust: ${trust}/100</span>
      `;
    }
  }
}

function renderMessages() {
  const container = rootEl?.querySelector('.neg-chat__messages');
  if (!container || !activeChat) return;

  const messages = getMessages(activeChat);
  container.innerHTML = '';

  if (messages.length === 0) {
    container.innerHTML = `
      <div class="neg-chat__empty">
        <div class="neg-chat__empty-icon">${activeChat === 'broadcast' ? '\u{1F4E1}' : '\u{1F4AC}'}</div>
        <p class="neg-chat__empty-text">
          ${activeChat === 'broadcast'
            ? 'Send a public statement visible to all nations.'
            : 'Begin diplomatic communication. All messages are private between you and this nation.'}
        </p>
        <p class="neg-chat__empty-hint">Messages are NON-BINDING. Trust is earned, not guaranteed.</p>
      </div>
    `;
    return;
  }

  let lastRound = null;
  for (const msg of messages) {
    // Round divider
    if (msg.round !== lastRound) {
      const divider = document.createElement('div');
      divider.className = 'neg-msg-round-divider';
      divider.innerHTML = `<span>Round ${msg.round}</span>`;
      container.appendChild(divider);
      lastRound = msg.round;
    }

    container.appendChild(renderMessageBubble(msg));
  }

  // Scroll to bottom
  requestAnimationFrame(() => {
    container.scrollTop = container.scrollHeight;
  });
}

function renderMessageBubble(msg) {
  const isOwn = msg.from === currentPlayerId;
  const senderNation = getNationById(msg.from);

  const bubble = document.createElement('div');
  bubble.className = `neg-msg ${isOwn ? 'neg-msg--own' : 'neg-msg--other'}`;
  if (msg.type === 'system') bubble.classList.add('neg-msg--system');

  const senderColor = senderNation ? senderNation.color : '#64748b';

  if (msg.type === 'system') {
    bubble.innerHTML = `<div class="neg-msg__system-text">${escapeHtml(msg.text)}</div>`;
    return bubble;
  }

  const header = `
    <div class="neg-msg__header" style="--nation-color: ${senderColor}">
      <span class="neg-msg__sender-flag">${senderNation?.flag ?? ''}</span>
      <span class="neg-msg__sender-name">${escapeHtml(senderNation?.name ?? 'Unknown')}</span>
      <span class="neg-msg__time">${new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
    </div>
  `;

  if (msg.type === 'proposal' && msg.proposal) {
    bubble.classList.add('neg-msg--proposal');
    bubble.innerHTML = header + renderProposalCard(msg);
  } else {
    bubble.innerHTML = header + `<div class="neg-msg__body">${escapeHtml(msg.text)}</div>`;
  }

  return bubble;
}

function renderProposalCard(msg) {
  const p = msg.proposal;
  const meta = PROPOSAL_TYPES[p.proposalType] || { label: p.proposalType, icon: '\u{1F4C4}' };
  const isOwn = msg.from === currentPlayerId;

  let statusBadge = '';
  if (p.status === 'accepted') {
    statusBadge = '<span class="neg-proposal__status neg-proposal__status--accepted">AGREED \u2713</span>';
  } else if (p.status === 'rejected') {
    statusBadge = '<span class="neg-proposal__status neg-proposal__status--rejected">REJECTED \u2717</span>';
  } else if (p.status === 'countered') {
    statusBadge = '<span class="neg-proposal__status neg-proposal__status--countered">COUNTERED \u21BB</span>';
  } else if (p.status === 'betrayed') {
    statusBadge = '<span class="neg-proposal__status neg-proposal__status--betrayed">BETRAYED \u26A0</span>';
  }

  const actions = p.status === 'pending' && !isOwn
    ? `<div class="neg-proposal__actions">
         <button class="btn btn--success neg-proposal__btn" data-action="accept" data-msg-id="${msg.id}">Accept</button>
         <button class="btn btn--danger neg-proposal__btn" data-action="reject" data-msg-id="${msg.id}">Reject</button>
         <button class="btn btn--ghost neg-proposal__btn" data-action="counter" data-msg-id="${msg.id}">Counter</button>
       </div>`
    : '';

  const card = `
    <div class="neg-proposal" style="--nation-color: ${getNationColor(msg.from)}">
      <div class="neg-proposal__header">
        <span class="neg-proposal__icon">${meta.icon}</span>
        <span class="neg-proposal__type">${escapeHtml(meta.label)}</span>
        ${statusBadge}
      </div>
      <div class="neg-proposal__body">
        <p class="neg-proposal__text">${escapeHtml(msg.text)}</p>
      </div>
      ${actions}
      <div class="neg-proposal__disclaimer">NON-BINDING AGREEMENT</div>
    </div>
  `;

  return card;
}

// Delegate clicks on proposal action buttons
function setupProposalDelegation() {
  const messagesEl = rootEl?.querySelector('.neg-chat__messages');
  if (!messagesEl) return;

  messagesEl.addEventListener('click', (e) => {
    const btn = e.target.closest('.neg-proposal__btn');
    if (!btn) return;

    const action = btn.dataset.action;
    const msgId = btn.dataset.msgId;
    handleProposalAction(msgId, action);
  });
}

function handleProposalAction(msgId, action) {
  // Find the message across all chats
  for (const [key, messages] of chatHistories) {
    const msg = messages.find(m => m.id === msgId);
    if (!msg || !msg.proposal) continue;

    if (action === 'accept') {
      msg.proposal.status = 'accepted';
      // Record the deal for betrayal tracking
      recordDeal({
        id: msg.id,
        proposalType: msg.proposal.proposalType,
        params: msg.proposal.params,
        parties: [msg.from, msg.to],
        status: 'accepted',
        round: msg.round,
        timestamp: Date.now(),
      });
      // Send system message
      const sysMsg = createMessage({
        from: 'system',
        to: key,
        type: 'system',
        text: `Deal accepted. This agreement is NON-BINDING.`,
        round: currentGameState?.round ?? 1,
      });
      addMessage(key, sysMsg);
      // Boost trust slightly
      const score = trustScores.get(msg.from) ?? 50;
      trustScores.set(msg.from, Math.min(100, score + 3));
    } else if (action === 'reject') {
      msg.proposal.status = 'rejected';
      const sysMsg = createMessage({
        from: 'system',
        to: key,
        type: 'system',
        text: `Proposal rejected.`,
        round: currentGameState?.round ?? 1,
      });
      addMessage(key, sysMsg);
    } else if (action === 'counter') {
      msg.proposal.status = 'countered';
      // Open the proposal builder with same type pre-filled
      openProposalBuilder(msg.proposal.proposalType, key);
    }

    emit('negotiation:proposalResponse', { msgId, action, from: currentPlayerId, to: msg.from });
    renderMessages();
    return;
  }
}

// ─── Rendering: Right Sidebar (Quick Proposals) ──────────────

function buildRightSidebar() {
  const sidebar = document.createElement('aside');
  sidebar.className = 'neg-sidebar-right';

  const header = document.createElement('div');
  header.className = 'neg-sidebar-right__header';
  header.innerHTML = `<h3 class="neg-sidebar-right__title">QUICK PROPOSALS</h3>`;
  sidebar.appendChild(header);

  const list = document.createElement('div');
  list.className = 'neg-proposal-templates';

  for (const [type, meta] of Object.entries(PROPOSAL_TYPES)) {
    const card = document.createElement('button');
    card.className = 'neg-template-card';
    card.dataset.proposalType = type;
    card.innerHTML = `
      <span class="neg-template-card__icon">${meta.icon}</span>
      <div class="neg-template-card__info">
        <span class="neg-template-card__label">${escapeHtml(meta.label)}</span>
        <span class="neg-template-card__desc">${getTemplateDescription(type)}</span>
      </div>
    `;
    card.addEventListener('click', () => openProposalBuilder(type));
    list.appendChild(card);
  }

  sidebar.appendChild(list);

  // Proposal builder overlay (hidden by default)
  const builder = document.createElement('div');
  builder.className = 'neg-proposal-builder';
  builder.style.display = 'none';
  sidebar.appendChild(builder);

  return sidebar;
}

function getTemplateDescription(type) {
  switch (type) {
    case 'FTA': return 'Free trade on selected goods';
    case 'BLOC': return 'Form a trading bloc';
    case 'THREATEN_TARIFF': return 'Conditional tariff threat';
    case 'VOTE_SUPPORT': return 'Request support for a resolution';
    case 'OFFER_AID': return 'Economic investment offer';
    case 'NON_AGGRESSION': return 'Mutual non-aggression pact';
    default: return '';
  }
}

function openProposalBuilder(type, prefilledTarget) {
  if (!activeChat && !prefilledTarget) return;

  const builder = rootEl?.querySelector('.neg-proposal-builder');
  if (!builder) return;

  builder.style.display = 'flex';
  builder.innerHTML = '';

  const target = prefilledTarget || activeChat;
  const targetNation = target === 'broadcast' ? null : getNationById(target);
  const playerNation = getPlayerNation();

  // Header
  const header = document.createElement('div');
  header.className = 'neg-builder__header';
  header.innerHTML = `
    <h4 class="neg-builder__title">${PROPOSAL_TYPES[type]?.icon ?? ''} ${PROPOSAL_TYPES[type]?.label ?? type}</h4>
    <button class="neg-builder__close">\u2715</button>
  `;
  header.querySelector('.neg-builder__close').addEventListener('click', () => {
    builder.style.display = 'none';
  });
  builder.appendChild(header);

  const form = document.createElement('div');
  form.className = 'neg-builder__form';

  switch (type) {
    case 'FTA':
      form.appendChild(buildGoodsSelector('Select goods for free trade:'));
      form.appendChild(buildPreview(() => {
        const goods = getSelectedGoods(form);
        if (!goods.length || !targetNation || !playerNation) return 'Select goods to see preview.';
        const impact = estimateFTAImpact(playerNation, targetNation, goods);
        return `Your exports: +${formatCurrency(impact.myExportGain)} | Their exports: +${formatCurrency(impact.theirExportGain)}`;
      }));
      break;

    case 'BLOC':
      form.appendChild(buildNationSelector('Select nations for bloc:'));
      form.appendChild(buildTextInput('Bloc Name:', 'neg-bloc-name', 'e.g. Pacific Alliance'));
      form.appendChild(buildPreview(() => {
        const selected = getSelectedNations(form);
        selected.push(currentPlayerId);
        if (target !== 'broadcast' && !selected.includes(target)) selected.push(target);
        return `Combined GDP: ${formatCurrency(estimateBlocGdp(selected))}`;
      }));
      break;

    case 'THREATEN_TARIFF':
      form.appendChild(buildGoodSelector('Select good to tariff:'));
      form.appendChild(buildRangeInput('Tariff Rate:', 'neg-tariff-rate', 5, 100, 25, '%'));
      form.appendChild(buildTextInput('Condition:', 'neg-tariff-condition', 'e.g. Lower your subsidies on tech'));
      form.appendChild(buildPreview(() => {
        const good = form.querySelector('.neg-good-select')?.value;
        const rate = parseInt(form.querySelector('#neg-tariff-rate')?.value ?? 25);
        if (!good || !targetNation) return 'Select a good to see impact.';
        const cost = estimateTariffCost(targetNation, good, rate);
        return `Cost to them: ${formatCurrency(cost)}/round`;
      }));
      break;

    case 'VOTE_SUPPORT':
      form.appendChild(buildTextInput('Resolution:', 'neg-resolution', 'e.g. Global Carbon Tax of 10%'));
      form.appendChild(buildTextInput('Impact on them:', 'neg-vote-impact', 'e.g. +$5B green energy revenue'));
      break;

    case 'OFFER_AID':
      form.appendChild(buildRangeInput('Investment Amount:', 'neg-aid-amount', 1, 500, 50, 'B'));
      form.appendChild(buildTextInput('In return:', 'neg-aid-return', 'e.g. Preferential trade terms on minerals'));
      break;

    case 'NON_AGGRESSION':
      form.appendChild(buildRangeInput('Duration:', 'neg-nap-rounds', 1, 8, 3, ' rounds'));
      break;
  }

  builder.appendChild(form);

  // Send button
  const sendBtn = document.createElement('button');
  sendBtn.className = 'btn btn--primary neg-builder__send';
  sendBtn.textContent = 'Send Proposal';
  sendBtn.addEventListener('click', () => {
    sendProposal(type, form, target);
    builder.style.display = 'none';
  });
  builder.appendChild(sendBtn);
}

// ─── Builder Form Components ─────────────────────────────────

function buildGoodsSelector(label) {
  const wrap = document.createElement('div');
  wrap.className = 'neg-builder__field';
  wrap.innerHTML = `<label class="neg-builder__label">${escapeHtml(label)}</label>`;
  const grid = document.createElement('div');
  grid.className = 'neg-builder__goods-grid';

  for (const good of GOODS) {
    const chip = document.createElement('label');
    chip.className = 'neg-builder__chip';
    chip.innerHTML = `
      <input type="checkbox" class="neg-good-checkbox" value="${good}">
      <span class="neg-builder__chip-label">${GOOD_LABELS[good] ?? good}</span>
    `;
    // Update preview on change
    chip.querySelector('input').addEventListener('change', () => {
      updatePreview(wrap.closest('.neg-builder__form'));
    });
    grid.appendChild(chip);
  }

  wrap.appendChild(grid);
  return wrap;
}

function buildGoodSelector(label) {
  const wrap = document.createElement('div');
  wrap.className = 'neg-builder__field';
  const select = document.createElement('select');
  select.className = 'neg-good-select';
  select.innerHTML = `<option value="">-- Select good --</option>` +
    GOODS.map(g => `<option value="${g}">${GOOD_LABELS[g] ?? g}</option>`).join('');
  select.addEventListener('change', () => {
    updatePreview(wrap.closest('.neg-builder__form'));
  });
  wrap.innerHTML = `<label class="neg-builder__label">${escapeHtml(label)}</label>`;
  wrap.appendChild(select);
  return wrap;
}

function buildNationSelector(label) {
  const wrap = document.createElement('div');
  wrap.className = 'neg-builder__field';
  wrap.innerHTML = `<label class="neg-builder__label">${escapeHtml(label)}</label>`;
  const grid = document.createElement('div');
  grid.className = 'neg-builder__nations-grid';

  for (const n of getOtherNations()) {
    const chip = document.createElement('label');
    chip.className = 'neg-builder__chip';
    chip.innerHTML = `
      <input type="checkbox" class="neg-nation-checkbox" value="${n.id}">
      <span class="neg-builder__chip-label">${n.flag} ${escapeHtml(n.name)}</span>
    `;
    chip.querySelector('input').addEventListener('change', () => {
      updatePreview(wrap.closest('.neg-builder__form'));
    });
    grid.appendChild(chip);
  }

  wrap.appendChild(grid);
  return wrap;
}

function buildTextInput(label, id, placeholder) {
  const wrap = document.createElement('div');
  wrap.className = 'neg-builder__field';
  wrap.innerHTML = `
    <label class="neg-builder__label" for="${id}">${escapeHtml(label)}</label>
    <input type="text" id="${id}" class="neg-builder__input" placeholder="${escapeHtml(placeholder)}">
  `;
  return wrap;
}

function buildRangeInput(label, id, min, max, value, unit) {
  const wrap = document.createElement('div');
  wrap.className = 'neg-builder__field';
  wrap.innerHTML = `
    <label class="neg-builder__label" for="${id}">${escapeHtml(label)}</label>
    <div class="neg-builder__range-wrap">
      <input type="range" id="${id}" min="${min}" max="${max}" value="${value}" class="neg-builder__range">
      <span class="neg-builder__range-value">${value}${escapeHtml(unit)}</span>
    </div>
  `;
  const range = wrap.querySelector('input[type=range]');
  const display = wrap.querySelector('.neg-builder__range-value');
  range.addEventListener('input', () => {
    display.textContent = `${range.value}${unit}`;
    updatePreview(wrap.closest('.neg-builder__form'));
  });
  return wrap;
}

function buildPreview(computeFn) {
  const wrap = document.createElement('div');
  wrap.className = 'neg-builder__preview';
  wrap.dataset.previewFn = 'true';
  wrap._computePreview = computeFn;
  wrap.innerHTML = `<span class="neg-builder__preview-label">IMPACT PREVIEW</span><p class="neg-builder__preview-text">${computeFn()}</p>`;
  return wrap;
}

function updatePreview(form) {
  if (!form) return;
  const previewEl = form.querySelector('.neg-builder__preview');
  if (!previewEl || !previewEl._computePreview) return;
  const textEl = previewEl.querySelector('.neg-builder__preview-text');
  if (textEl) textEl.textContent = previewEl._computePreview();
}

function getSelectedGoods(form) {
  return Array.from(form.querySelectorAll('.neg-good-checkbox:checked')).map(cb => cb.value);
}

function getSelectedNations(form) {
  return Array.from(form.querySelectorAll('.neg-nation-checkbox:checked')).map(cb => cb.value);
}

// ─── Sending Proposals ───────────────────────────────────────

function sendProposal(type, form, target) {
  const playerNation = getPlayerNation();
  const targetNation = target === 'broadcast' ? null : getNationById(target);
  const round = currentGameState?.round ?? 1;

  let text = '';
  let params = {};

  switch (type) {
    case 'FTA': {
      const goods = getSelectedGoods(form);
      if (!goods.length) return;
      params = { goods };
      if (targetNation && playerNation) {
        const impact = estimateFTAImpact(playerNation, targetNation, goods);
        text = `I propose a Free Trade Agreement on ${goods.map(g => GOOD_LABELS[g] ?? g).join(', ')}. Your exports +${formatCurrency(impact.theirExportGain)}, my exports +${formatCurrency(impact.myExportGain)}.`;
      } else {
        text = `I propose FTA on ${goods.map(g => GOOD_LABELS[g] ?? g).join(', ')}.`;
      }
      break;
    }
    case 'BLOC': {
      const selectedNations = getSelectedNations(form);
      const blocName = form.querySelector('#neg-bloc-name')?.value || 'New Trade Bloc';
      const allMembers = [...new Set([currentPlayerId, ...selectedNations, ...(target !== 'broadcast' ? [target] : [])])];
      params = { nations: allMembers, blocName };
      text = `Join "${blocName}." Internal free trade. Combined GDP: ${formatCurrency(estimateBlocGdp(allMembers))}.`;
      break;
    }
    case 'THREATEN_TARIFF': {
      const good = form.querySelector('.neg-good-select')?.value;
      const rate = parseInt(form.querySelector('#neg-tariff-rate')?.value ?? 25);
      const condition = form.querySelector('#neg-tariff-condition')?.value || 'comply with my demands';
      if (!good) return;
      params = { good, rate, condition };
      const cost = targetNation ? estimateTariffCost(targetNation, good, rate) : 0;
      text = `If you don't ${condition}, I impose ${rate}% tariff on your ${GOOD_LABELS[good] ?? good}. Cost: ${formatCurrency(cost)}/round.`;
      break;
    }
    case 'VOTE_SUPPORT': {
      const resolution = form.querySelector('#neg-resolution')?.value || 'my proposed resolution';
      const impact = form.querySelector('#neg-vote-impact')?.value || 'to be discussed';
      params = { resolution, impact };
      text = `I'm proposing "${resolution}." Will you vote yes? Impact on you: ${impact}.`;
      break;
    }
    case 'OFFER_AID': {
      const amount = parseInt(form.querySelector('#neg-aid-amount')?.value ?? 50);
      const returnTerms = form.querySelector('#neg-aid-return')?.value || 'favorable terms';
      params = { amount, returnTerms };
      text = `I'll invest ${formatCurrency(amount)} in your economy. In return: ${returnTerms}.`;
      break;
    }
    case 'NON_AGGRESSION': {
      const rounds = parseInt(form.querySelector('#neg-nap-rounds')?.value ?? 3);
      params = { rounds };
      text = `No tariffs, quotas, or sanctions between us for ${rounds} rounds.`;
      break;
    }
  }

  const msg = createMessage({
    from: currentPlayerId,
    to: target,
    type: 'proposal',
    text,
    proposal: {
      proposalType: type,
      params,
      status: 'pending',
    },
    round,
  });

  addMessage(target, msg);
  renderMessages();
}

// ─── Event Handlers ──────────────────────────────────────────

function handleIncomingMessage(msg) {
  if (!msg) return;
  // Determine which chat this belongs to
  const partnerId = msg.to === 'broadcast' ? 'broadcast'
    : (msg.from === currentPlayerId ? msg.to : msg.from);

  addMessage(partnerId, msg);
  refreshLeftSidebar();

  if (activeChat === partnerId) {
    renderMessages();
  }
}

function handleTypingStart({ from }) {
  if (from === currentPlayerId) return;
  typingIndicators.add(from);
  updateTypingIndicator();
}

function handleTypingStop({ from }) {
  typingIndicators.delete(from);
  updateTypingIndicator();
}

function handleStatusChange({ nationId, online }) {
  onlineStatus.set(nationId, online);
  refreshLeftSidebar();
}

function updateTypingIndicator() {
  const typingEl = rootEl?.querySelector('.neg-chat__typing');
  if (!typingEl) return;

  if (activeChat && activeChat !== 'broadcast' && typingIndicators.has(activeChat)) {
    const nation = getNationById(activeChat);
    typingEl.style.display = 'flex';
    const label = typingEl.querySelector('.neg-typing-label');
    if (label) label.textContent = `${nation?.name ?? 'Someone'} is typing...`;
  } else {
    typingEl.style.display = 'none';
  }
}

// ─── Global Event Delegation ─────────────────────────────────
// Proposal Accept/Reject/Counter buttons are rendered dynamically inside
// the chat message list. Rather than re-attaching listeners after every
// render, we use a single document-level delegate that matches the
// `.neg-proposal__btn` selector. This fires regardless of DOM timing.

document.addEventListener('click', (e) => {
  const btn = e.target.closest('.neg-proposal__btn');
  if (!btn) return;
  const action = btn.dataset.action;
  const msgId = btn.dataset.msgId;
  if (action && msgId) {
    handleProposalAction(msgId, action);
  }
});
