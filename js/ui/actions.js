/* ============================================================
   SUMMIT — Action Selection Screen
   ============================================================
   Exports: render(container, gameState)
   Uses event-bus pattern for communication with other modules.
   ============================================================ */

import { ACTIONS_PER_TURN, TIMER_ACTION, PLAYER_COUNT } from '../config.js';
import { SIMPLIFIED } from '../../data/simplified-text.js';
import { buildDiagram as tariffDiagram }    from '../diagrams/diagram-tariff.js';
import { buildDiagram as subsidyDiagram }   from '../diagrams/diagram-subsidy.js';
import { buildDiagram as tradeDealDiagram } from '../diagrams/diagram-trade-deal.js';
import { buildDiagram as quotaDiagram }     from '../diagrams/diagram-quota.js';
import { buildDiagram as devalueDiagram }   from '../diagrams/diagram-devalue.js';
import { buildDiagram as tradeBlocDiagram } from '../diagrams/diagram-trade-bloc.js';
import { buildDiagram as sanctionDiagram }  from '../diagrams/diagram-sanction.js';
import { buildDiagram as wtoDiagram }       from '../diagrams/diagram-wto.js';
import { buildDiagram as aidDiagram }       from '../diagrams/diagram-aid.js';
import { buildDiagram as resolutionDiagram } from '../diagrams/diagram-resolution.js';

const ACTION_DIAGRAMS = {
  tariff:     tariffDiagram,
  trade_deal: tradeDealDiagram,
  subsidy:    subsidyDiagram,
  quota:      quotaDiagram,
  bloc:       tradeBlocDiagram,
  devalue:    devalueDiagram,
  sanction:   sanctionDiagram,
  wto:        wtoDiagram,
  aid:        aidDiagram,
  resolution: resolutionDiagram,
};

// ─── Event Bus ────────────────────────────────────────────────
const bus = {
  _listeners: {},
  on(event, fn) {
    (this._listeners[event] ||= []).push(fn);
  },
  off(event, fn) {
    const list = this._listeners[event];
    if (list) this._listeners[event] = list.filter(f => f !== fn);
  },
  emit(event, data) {
    (this._listeners[event] || []).forEach(fn => fn(data));
  },
};

export { bus as actionsBus };

// ─── Action Definitions ───────────────────────────────────────
const ACTIONS = [
  {
    id: 'tariff',
    icon: '\u{1F3DB}\uFE0F',
    name: 'Tariff',
    desc: 'Impose import tariffs on a rival nation\'s goods',
    params: ['targetNation', 'good', 'ratePercent'],
  },
  {
    id: 'trade_deal',
    icon: '\u{1F91D}',
    name: 'Trade Deal',
    desc: 'Negotiate bilateral trade agreement for mutual benefit',
    params: ['targetNation', 'goods'],
  },
  {
    id: 'subsidy',
    icon: '\u{1F4B0}',
    name: 'Subsidy',
    desc: 'Fund domestic industries to boost output',
    params: ['industry', 'amountB'],
  },
  {
    id: 'quota',
    icon: '\u{1F6A7}',
    name: 'Quota',
    desc: 'Restrict import volumes from a target nation',
    params: ['targetNation', 'good', 'limitPercent'],
  },
  {
    id: 'bloc',
    icon: '\u{1F310}',
    name: 'Trade Bloc',
    desc: 'Form or join a multilateral trade bloc',
    params: ['nations'],
  },
  {
    id: 'devalue',
    icon: '\u{1F4B1}',
    name: 'Devalue Currency',
    desc: 'Weaken your currency to boost export competitiveness',
    params: ['devaluePercent'],
  },
  {
    id: 'sanction',
    icon: '\u26D4',
    name: 'Sanction',
    desc: 'Impose economic sanctions on a target nation',
    params: ['targetNation'],
  },
  {
    id: 'wto',
    icon: '\u2696\uFE0F',
    name: 'WTO Complaint',
    desc: 'File a World Trade Organization dispute',
    params: ['targetNation', 'policy'],
  },
  {
    id: 'aid',
    icon: '\u{1F932}',
    name: 'Foreign Aid',
    desc: 'Provide economic assistance to a developing nation',
    params: ['targetNation', 'amountB'],
  },
  {
    id: 'resolution',
    icon: '\u{1F4DC}',
    name: 'UN Resolution',
    desc: 'Propose a binding multilateral resolution',
    params: ['resolutionType'],
  },
];

const GOODS = [
  'Agriculture', 'Energy', 'Technology', 'Manufacturing',
  'Raw Materials', 'Pharmaceuticals', 'Automobiles', 'Textiles',
];

const INDUSTRIES = [
  'Agriculture', 'Energy', 'Technology', 'Manufacturing',
  'Defense', 'Healthcare', 'Finance', 'Infrastructure',
];

const RESOLUTION_TYPES = [
  { value: 'climate', label: 'Climate Accord' },
  { value: 'trade_liberalization', label: 'Trade Liberalization' },
  { value: 'sanctions_package', label: 'Multilateral Sanctions' },
  { value: 'development_fund', label: 'Development Fund' },
  { value: 'arms_reduction', label: 'Arms Reduction' },
];

const TARIFF_RATES = [10, 25, 50, 100];
const QUOTA_LIMITS = [75, 50, 25];
const SUBSIDY_AMOUNTS = [10, 25, 50];
const AID_AMOUNTS = [5, 10, 25, 50];
const DEVALUE_RATES = [5, 15, 30];

// ─── Simplified Mode ──────────────────────────────────────────
if (typeof window.SIMPLIFIED_MODE === 'undefined') {
  window.SIMPLIFIED_MODE = false;
}

// ─── State ────────────────────────────────────────────────────
let _state = null;        // external game state reference
let _container = null;
let _expandedId = null;
let _selections = [null, null];  // 2 action slots
let _paramValues = {};    // { actionId: { param: value } }
let _timerSeconds = TIMER_ACTION;
let _timerInterval = null;
let _lockedIn = false;
let _speed = 1;    // 1, 2, or 5
let _paused = false;
let _draggingActionId = null;  // currently dragged action id
let _scenarioExpanded = false; // collapsible scenario banner state
let _gameControlsEl = null;   // direct ref to .game-controls, avoids stale querySelector

// ─── Helpers ──────────────────────────────────────────────────

/** Return list of other nations from game state. */
function getOtherNations() {
  if (!_state || !_state.nations) return [];
  const myId = _state.myNationId;
  return _state.nations.filter(n => n.id !== myId);
}

/** Return list of all nations from game state. */
function getAllNations() {
  return (_state && _state.nations) ? _state.nations : [];
}

/** Get my nation data. */
function getMyNation() {
  if (!_state || !_state.nations) return null;
  return _state.nations.find(n => n.id === _state.myNationId) || null;
}

/** Determine delta direction. */
function deltaClass(val) {
  if (val > 0) return 'positive';
  if (val < 0) return 'negative';
  return 'neutral';
}

/** Format currency in billions. */
function fmtB(val) {
  if (val == null) return '--';
  const abs = Math.abs(val);
  const sign = val >= 0 ? '+' : '-';
  return `${sign}$${abs.toFixed(1)}B`;
}

/** Format percentage. */
function fmtPct(val) {
  if (val == null) return '--';
  const sign = val >= 0 ? '+' : '';
  return `${sign}${val.toFixed(1)}%`;
}

/** Format whole number with sign. */
function fmtNum(val, suffix = '') {
  if (val == null) return '--';
  const sign = val >= 0 ? '+' : '';
  return `${sign}${Math.round(val)}${suffix}`;
}

/** Get param value with fallback. */
function getParam(actionId, param, fallback) {
  if (!_paramValues[actionId]) _paramValues[actionId] = {};
  return _paramValues[actionId][param] ?? fallback;
}

/** Set param value and re-render the expanded card's preview. */
function setParam(actionId, param, value) {
  if (!_paramValues[actionId]) _paramValues[actionId] = {};
  _paramValues[actionId][param] = value;
  renderPreview(actionId);
}

// ─── Preview Calculations ─────────────────────────────────────
// These produce estimated impact numbers from the current game state.
// They use simplified economic models; the server calculates actual outcomes.

function calcPreview(actionId) {
  const my = getMyNation();
  const gdp = my ? my.gdp : 1000;
  const p = _paramValues[actionId] || {};

  switch (actionId) {
    case 'tariff': {
      const rate = (p.ratePercent || 10) / 100;
      const targetN = getOtherNations().find(n => n.id === p.targetNation);
      const tradeVol = targetN ? (targetN.tradeWith?.[_state.myNationId] || gdp * 0.04) : gdp * 0.04;
      const revenue = tradeVol * rate * 0.6;
      const priceRise = rate * 3.2;
      const theirLoss = tradeVol * rate * 0.45;
      const jobs = Math.round(revenue * 12);
      return [
        { label: 'Revenue', value: fmtB(revenue), cls: 'positive' },
        { label: 'Prices', value: fmtPct(priceRise), cls: 'negative' },
        { label: 'Their loss', value: fmtB(-theirLoss), cls: 'negative' },
        { label: 'Jobs', value: fmtNum(jobs, 'K'), cls: 'positive' },
      ];
    }
    case 'trade_deal': {
      const goods = p.goods || [];
      const goodCount = Math.max(goods.length, 1);
      const yourExports = gdp * 0.005 * goodCount;
      const theirExports = gdp * 0.004 * goodCount;
      return [
        { label: 'Your exports', value: fmtB(yourExports), cls: 'positive' },
        { label: 'Their exports', value: fmtB(theirExports), cls: 'neutral' },
      ];
    }
    case 'subsidy': {
      const amount = p.amountB || 10;
      const outputBoost = amount * 0.8;
      return [
        { label: 'Output', value: fmtPct(outputBoost), cls: 'positive' },
        { label: 'Treasury', value: fmtB(-amount), cls: 'negative' },
      ];
    }
    case 'quota': {
      const limit = (p.limitPercent || 75) / 100;
      const cut = gdp * 0.03 * (1 - limit);
      const priceRise = (1 - limit) * 8;
      return [
        { label: 'Import cut', value: fmtB(-cut), cls: 'neutral' },
        { label: 'Price rise', value: fmtPct(priceRise), cls: 'negative' },
      ];
    }
    case 'bloc': {
      const nations = p.nations || [];
      const memberCount = Math.max(nations.length, 1);
      const internalTrade = gdp * 0.008 * memberCount;
      const totalGdp = getAllNations().reduce((s, n) => s + (n.gdp || 0), 0) || 10000;
      const blocGdp = nations.reduce((s, nid) => {
        const n = getAllNations().find(x => x.id === nid);
        return s + (n ? n.gdp : 0);
      }, gdp);
      const share = (blocGdp / totalGdp) * 100;
      return [
        { label: 'Internal trade', value: fmtB(internalTrade), cls: 'positive' },
        { label: 'GDP share', value: `${share.toFixed(1)}%`, cls: 'neutral' },
      ];
    }
    case 'devalue': {
      const pct = (p.devaluePercent || 5) / 100;
      const shortTermLoss = gdp * pct * 0.3;
      const inflation = pct * 120;
      const longTermGain = gdp * pct * 0.5;
      return [
        { label: 'Turn 1: balance', value: fmtB(-shortTermLoss), cls: 'negative' },
        { label: 'Inflation', value: fmtPct(inflation), cls: 'negative' },
        { label: 'Turn 2-3', value: fmtB(longTermGain), cls: 'positive' },
      ];
    }
    case 'sanction': {
      const targetN = getOtherNations().find(n => n.id === p.targetNation);
      const tradeRatio = targetN ? (targetN.tradeWith?.[_state.myNationId] || gdp * 0.02) / gdp : 0.02;
      const theirGdpHit = tradeRatio * 100 * 1.8;
      const yourGdpHit = tradeRatio * 100 * 0.4;
      return [
        { label: 'Their GDP', value: fmtPct(-theirGdpHit), cls: 'negative' },
        { label: 'Your GDP', value: fmtPct(-yourGdpHit), cls: 'negative' },
      ];
    }
    case 'wto': {
      const successRate = 55 + Math.random() * 20;
      const penalty = gdp * 0.01 + Math.random() * gdp * 0.02;
      return [
        { label: 'Success', value: `${successRate.toFixed(0)}%`, cls: 'neutral' },
        { label: 'Penalty', value: `$${penalty.toFixed(1)}B`, cls: 'positive' },
      ];
    }
    case 'aid': {
      const amount = p.amountB || 5;
      const targetN = getOtherNations().find(n => n.id === p.targetNation);
      const isDeveloping = targetN ? (targetN.developing === true) : false;
      const theirBoost = isDeveloping ? amount * 1.2 : amount * 0.5;
      const approvalBoost = isDeveloping ? amount * 0.8 : amount * 0.3;
      return [
        { label: 'Their GDP', value: fmtPct(theirBoost), cls: 'positive' },
        { label: 'Your approval', value: fmtPct(approvalBoost), cls: 'positive' },
      ];
    }
    case 'resolution': {
      const yesVotes = Math.floor(4 + Math.random() * 4);
      const noVotes = PLAYER_COUNT - yesVotes;
      return [
        { label: 'Est. votes', value: `${yesVotes} Yes / ${noVotes} No`, cls: 'neutral' },
      ];
    }
    default:
      return [];
  }
}

// ─── Rendering Helpers ────────────────────────────────────────

function el(tag, cls, attrs) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (attrs) {
    for (const [k, v] of Object.entries(attrs)) {
      if (k === 'textContent') e.textContent = v;
      else if (k === 'innerHTML') e.innerHTML = v;
      else e.setAttribute(k, v);
    }
  }
  return e;
}

function isSelected(actionId) {
  return _selections.some(s => s && s.actionId === actionId);
}

function selectionSlotIndex(actionId) {
  return _selections.findIndex(s => s && s.actionId === actionId);
}

// ─── Timer ────────────────────────────────────────────────────

function startTimer() {
  _timerSeconds = TIMER_ACTION;
  _paused = false;
  restartInterval();
}

function restartInterval() {
  clearInterval(_timerInterval);
  if (_paused) return;
  _timerInterval = setInterval(() => {
    _timerSeconds = Math.max(0, _timerSeconds - 1);
    updateTimerUI();
    if (_timerSeconds <= 0) {
      clearInterval(_timerInterval);
      if (!_lockedIn) autoLockIn();
    }
  }, Math.round(1000 / _speed));
}

function togglePause() {
  _paused = !_paused;
  window.GAME_PAUSED = _paused;
  if (_paused) {
    clearInterval(_timerInterval);
  } else {
    restartInterval();
  }
  updateSpeedControlUI();
}

function setSpeed(n) {
  _speed = n;
  window.GAME_SPEED = n;
  if (!_paused) restartInterval();
  updateSpeedControlUI();
}

function updateSpeedControlUI() {
  // Prefer the direct element reference captured in buildGameControls().
  // Fall back to a DOM query only as a safety net.
  const ctrl = _gameControlsEl || (_container && _container.querySelector('.game-controls'));
  if (!ctrl) return;
  const pauseBtn = ctrl.querySelector('.game-controls__pause');
  if (pauseBtn) pauseBtn.textContent = _paused ? '▶' : '⏸';
  ctrl.querySelectorAll('.game-controls__speed-btn').forEach(btn => {
    btn.classList.toggle('game-controls__speed-btn--active', Number(btn.dataset.speed) === _speed);
  });
}

function updateTimerUI() {
  const label = _container.querySelector('.actions-timer__label');
  const fill = _container.querySelector('.actions-timer__fill');
  if (!label || !fill) return;

  const pct = (_timerSeconds / TIMER_ACTION) * 100;
  label.textContent = `${_timerSeconds}s`;

  fill.style.width = `${pct}%`;

  // Remove all modifier classes
  fill.classList.remove('actions-timer__fill--warning', 'actions-timer__fill--critical');
  label.classList.remove('actions-timer__label--urgent');

  if (_timerSeconds <= 10) {
    fill.classList.add('actions-timer__fill--critical');
    label.classList.add('actions-timer__label--urgent');
  } else if (_timerSeconds <= 20) {
    fill.classList.add('actions-timer__fill--warning');
  }
}

function autoLockIn() {
  if (_lockedIn) return;
  lockIn();
}

// ─── Scoring ──────────────────────────────────────────────────

const PROTECTIONIST = ['tariff', 'quota', 'sanction'];
const DIPLOMATIC    = ['trade_deal', 'bloc', 'aid', 'resolution'];
const MONETARY      = ['devalue', 'subsidy'];
const LEGAL         = ['wto'];

function getCategory(actionId) {
  if (PROTECTIONIST.includes(actionId)) return 'protectionist';
  if (DIPLOMATIC.includes(actionId))    return 'diplomatic';
  if (MONETARY.includes(actionId))      return 'monetary';
  if (LEGAL.includes(actionId))         return 'legal';
  return 'other';
}

function hasConfiguredParam(actionId) {
  const p = _paramValues[actionId] || {};
  if (p.targetNation && p.targetNation !== '') return true;
  if (p.good && p.good !== '')                  return true;
  if (p.goods && p.goods.length > 0)            return true;
  if (p.industry && p.industry !== '')          return true;
  if (p.nations && p.nations.length > 0)        return true;
  if (p.resolutionType && p.resolutionType !== '') return true;
  if (p.policy && p.policy !== '')              return true;
  if (p.ratePercent != null)                    return true;
  if (p.limitPercent != null)                   return true;
  if (p.amountB != null)                        return true;
  if (p.devaluePercent != null)                 return true;
  return false;
}

function scorePlayerActions(selections, paramValues, gameState) {
  const selected = selections.filter(Boolean);
  const ids = selected.map(s => s.actionId);
  const featured = Array.isArray(gameState.featuredActions) ? gameState.featuredActions : [];

  let score = 0;
  const reasons = [];

  // ── Featured action usage (4 pts) ──
  const featuredCount = ids.filter(id => featured.includes(id)).length;
  if (featuredCount === 2) {
    score += 4;
    reasons.push('Both actions match the scenario priorities (+4)');
  } else if (featuredCount === 1) {
    score += 2;
    reasons.push('One action matches the scenario priorities (+2)');
  } else if (featured.length > 0) {
    reasons.push('Neither action matches the scenario priorities (+0)');
  } else {
    score += 2;
    reasons.push('No scenario context — featured action bonus neutral (+2)');
  }

  // ── Action diversity (2 pts) ──
  if (ids.length === 2) {
    const [catA, catB] = ids.map(getCategory);
    if (catA !== catB) {
      score += 2;
      reasons.push('Actions span different policy categories (+2)');
    } else if (featuredCount === 2) {
      score += 1;
      reasons.push('Same category but both are scenario-relevant (+1)');
    } else {
      reasons.push('Both actions are in the same policy category (+0)');
    }
  }

  // ── Parameters configured (2 pts) ──
  let paramScore = 0;
  for (const id of ids) {
    if (hasConfiguredParam(id)) paramScore++;
  }
  score += paramScore;
  if (paramScore === 2) {
    reasons.push('Both actions have parameters configured (+2)');
  } else if (paramScore === 1) {
    reasons.push('One action has parameters configured (+1)');
  } else {
    reasons.push('No action parameters were configured (+0)');
  }

  // ── Urgency match (2 pts) ──
  const urgency = gameState.scenarioUrgency;
  const AGGRESSIVE  = ['tariff', 'sanction', 'quota', 'devalue'];
  const COOPERATIVE = ['trade_deal', 'bloc', 'aid', 'subsidy', 'resolution'];

  if (urgency === 'critical' || urgency === 'high') {
    const hasAggressive = ids.some(id => AGGRESSIVE.includes(id));
    if (hasAggressive) {
      score += 2;
      reasons.push('High-urgency scenario matched with decisive action (+2)');
    } else {
      reasons.push('High-urgency scenario not matched with decisive action (+0)');
    }
  } else if (urgency === 'low' || urgency === 'medium') {
    const hasCooperative = ids.some(id => COOPERATIVE.includes(id));
    if (hasCooperative) {
      score += 2;
      reasons.push('Low-urgency scenario matched with cooperative approach (+2)');
    } else {
      reasons.push('Low-urgency scenario not matched with cooperative approach (+0)');
    }
  } else {
    score += 1;
    reasons.push('No urgency context available (+1)');
  }

  score = Math.max(1, Math.min(10, score));

  let verdict, verdictClass;
  if (score >= 9) {
    verdict = 'Exceptional'; verdictClass = 'exceptional';
  } else if (score >= 7) {
    verdict = 'Strong';      verdictClass = 'strong';
  } else if (score >= 5) {
    verdict = 'Adequate';    verdictClass = 'adequate';
  } else if (score >= 3) {
    verdict = 'Weak';        verdictClass = 'weak';
  } else {
    verdict = 'Poor';        verdictClass = 'poor';
  }

  return { score, verdict, verdictClass, reasons };
}

// ─── Rating Overlay ───────────────────────────────────────────

function showRatingOverlay(rating, onDone) {
  const overlay = el('div', 'actions-rating-overlay');

  // Score display
  const scoreWrap  = el('div', 'rating-score-wrap');
  const scoreNum   = el('div', 'rating-score-num',   { textContent: String(rating.score) });
  const scoreLabel = el('div', 'rating-score-label', { textContent: 'out of 10' });
  const verdictEl  = el('div', `rating-verdict rating-verdict--${rating.verdictClass}`, { textContent: rating.verdict });
  scoreWrap.append(scoreNum, scoreLabel, verdictEl);

  // Score bar
  const barWrap = el('div', 'rating-bar-wrap');
  const bar  = el('div', 'rating-bar');
  const fill = el('div', 'rating-bar__fill');
  fill.style.width      = '0%';
  fill.style.background = rating.score >= 7 ? '#22c55e' : rating.score >= 5 ? '#f59e0b' : '#ef4444';
  bar.appendChild(fill);
  barWrap.appendChild(bar);

  // Selected actions summary
  const actionsRow = el('div', 'rating-actions-summary');
  for (const sel of _selections.filter(Boolean)) {
    const action     = ACTIONS.find(a => a.id === sel.actionId);
    const isFeatured = (_state.featuredActions || []).includes(sel.actionId);
    const chip = el('span', `rating-action-chip${isFeatured ? ' rating-action-chip--featured' : ''}`, {
      textContent: `${action?.icon || ''} ${action?.name || sel.actionId}${isFeatured ? ' \u2605' : ''}`,
    });
    actionsRow.appendChild(chip);
  }

  // Reasons list
  const reasonsList = el('ul', 'rating-reasons');
  for (const r of rating.reasons) {
    reasonsList.appendChild(el('li', 'rating-reason', { textContent: r }));
  }

  // Footer: continue button + countdown
  const footer      = el('div', 'rating-footer');
  const continueBtn = el('button', 'btn btn--primary', { textContent: 'Continue' });
  const countdown   = el('span',  'rating-countdown',  { textContent: '4' });
  footer.append(continueBtn, countdown);

  overlay.append(scoreWrap, barWrap, actionsRow, reasonsList, footer);

  // Attach to screen
  const screen = _container.querySelector('.actions-screen') || _container;
  screen.style.position = 'relative';
  screen.appendChild(overlay);

  // Animate bar fill after a brief paint delay
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      fill.style.width = `${rating.score * 10}%`;
    });
  });

  let done = false;
  const finish = () => {
    if (done) return;
    done = true;
    clearInterval(countdownInterval);
    overlay.remove();
    onDone();
  };

  continueBtn.addEventListener('click', finish);

  let secs = 4;
  const countdownInterval = setInterval(() => {
    secs--;
    countdown.textContent = String(secs);
    if (secs <= 0) finish();
  }, 1000);
}

// ─── Lock In ──────────────────────────────────────────────────

function lockIn() {
  _lockedIn = true;
  clearInterval(_timerInterval);

  // Package selections with their parameters
  const payload = _selections
    .filter(Boolean)
    .map(s => ({
      actionId: s.actionId,
      params: _paramValues[s.actionId] || {},
    }));

  // Score the choices then show rating overlay before advancing
  const rating = scorePlayerActions(_selections, _paramValues, _state);

  showRatingOverlay(rating, () => {
    renderWaiting();
    bus.emit('actions:lockedIn', payload);
  });
}

// ─── Build: Scenario Banner (collapsible) ─────────────────────

function buildScenarioBanner() {
  const { scenarioTitle, scenarioSubtitle, scenarioBackground, scenarioUrgency, scenarioIbConcepts, featuredActions } = _state || {};
  if (!scenarioTitle) return null;

  // Resolve simplified overrides when mode is active
  const scenarioId = (_state || {}).scenarioId;
  const simplified = window.SIMPLIFIED_MODE && SIMPLIFIED && scenarioId && SIMPLIFIED.scenarios && SIMPLIFIED.scenarios[scenarioId]
    ? SIMPLIFIED.scenarios[scenarioId]
    : null;
  const displayTitle      = (simplified && simplified.title)      || scenarioTitle;
  const displaySubtitle   = (simplified && simplified.subtitle)   || scenarioSubtitle;
  const displayBackground = (simplified && simplified.background) || scenarioBackground;
  const displayIbConcepts = (simplified && simplified.ibConcepts) || scenarioIbConcepts;

  const banner = el('div', `scenario-banner${_scenarioExpanded ? ' scenario-banner--expanded' : ''}`);

  // Always-visible header row
  const header = el('div', 'scenario-banner__header');
  const left = el('div', 'scenario-banner__header-left');
  left.appendChild(el('span', 'scenario-banner__label', { textContent: 'ROUND SCENARIO' }));
  left.appendChild(el('span', 'scenario-banner__title', { textContent: displayTitle }));

  const toggle = el('button', 'scenario-banner__toggle', { textContent: _scenarioExpanded ? 'Hide \u25B2' : 'View Scenario \u25BC' });
  toggle.addEventListener('click', () => {
    _scenarioExpanded = !_scenarioExpanded;
    const existing = _container.querySelector('.scenario-banner');
    if (existing) {
      const newBanner = buildScenarioBanner();
      existing.replaceWith(newBanner);
    }
  });

  header.append(left, toggle);
  banner.appendChild(header);

  // Expanded body
  if (_scenarioExpanded) {
    const body = el('div', 'scenario-banner__body');

    if (scenarioUrgency) {
      const urgColor = { critical: '#ef4444', high: '#f97316', medium: '#f59e0b', low: '#22c55e' }[scenarioUrgency] || '#94a3b8';
      const urgBadge = el('span', 'scenario-banner__urgency', { textContent: `${scenarioUrgency.toUpperCase()} URGENCY` });
      urgBadge.style.color = urgColor;
      urgBadge.style.background = `${urgColor}22`;
      urgBadge.style.border = `1px solid ${urgColor}44`;
      body.appendChild(urgBadge);
    }

    if (displaySubtitle) {
      body.appendChild(el('p', 'scenario-banner__subtitle', { textContent: displaySubtitle }));
    }

    if (displayBackground) {
      const paras = displayBackground.split(/\n\n+/).filter(p => p.trim());
      for (const p of paras) {
        body.appendChild(el('p', 'scenario-banner__para', { textContent: p.trim() }));
      }
    }

    if (displayIbConcepts && displayIbConcepts.length) {
      const tagsRow = el('div', 'scenario-banner__tags');
      tagsRow.appendChild(el('span', 'scenario-banner__tags-label', { textContent: 'IB Concepts:' }));
      for (const c of displayIbConcepts) {
        tagsRow.appendChild(el('span', 'scenario-banner__concept-tag', { textContent: c.replace(/_/g, ' ') }));
      }
      body.appendChild(tagsRow);
    }

    if (featuredActions && featuredActions.length) {
      const actRow = el('div', 'scenario-banner__tags');
      actRow.appendChild(el('span', 'scenario-banner__tags-label', { textContent: '\u2605 Featured Actions:' }));
      for (const a of featuredActions) {
        actRow.appendChild(el('span', 'scenario-banner__action-tag', { textContent: a.replace(/_/g, ' ') }));
      }
      body.appendChild(actRow);
    }

    banner.appendChild(body);
  }

  return banner;
}

// ─── Build: Timer Bar ─────────────────────────────────────────

function buildTimer() {
  const wrap = el('div', 'actions-timer');
  const lbl = el('span', 'actions-timer__label', { textContent: `${TIMER_ACTION}s` });
  const bar = el('div', 'actions-timer__bar');
  const fill = el('div', 'actions-timer__fill');
  fill.style.width = '100%';
  bar.appendChild(fill);
  wrap.appendChild(lbl);
  wrap.appendChild(bar);
  return wrap;
}

// ─── Build: Game Speed Controls (Solo Only) ───────────────────

function buildGameControls() {
  const wrap = el('div', 'game-controls');
  _gameControlsEl = wrap;  // store direct ref so updateSpeedControlUI never misses it

  const title = el('div', 'game-controls__title', { textContent: 'Game Speed' });
  wrap.appendChild(title);

  const row = el('div', 'game-controls__row');

  // Pause / Play button
  const pauseBtn = el('button', 'game-controls__pause', { textContent: '⏸', title: 'Pause / Resume' });
  pauseBtn.addEventListener('click', () => togglePause());
  row.appendChild(pauseBtn);

  // Speed buttons
  const speeds = [1, 2, 5];
  for (const s of speeds) {
    const btn = el('button', 'game-controls__speed-btn', { textContent: `${s}×` });
    btn.dataset.speed = s;
    if (s === _speed) btn.classList.add('game-controls__speed-btn--active');
    btn.addEventListener('click', () => setSpeed(s));
    row.appendChild(btn);
  }

  wrap.appendChild(row);

  // Second row: Simplified text toggle
  const row2 = el('div', 'game-controls__row');
  const simplifiedBtn = el(
    'button',
    `game-controls__simplified-btn${window.SIMPLIFIED_MODE ? ' game-controls__simplified-btn--active' : ''}`,
    { textContent: 'Simplified Text', title: 'Toggle simplified text for scenario and actions' },
  );
  simplifiedBtn.addEventListener('click', () => {
    window.SIMPLIFIED_MODE = !window.SIMPLIFIED_MODE;
    simplifiedBtn.classList.toggle('game-controls__simplified-btn--active', window.SIMPLIFIED_MODE);
    // Re-render scenario banner and action grid with updated text
    const existingBanner = _container && _container.querySelector('.scenario-banner');
    if (existingBanner) {
      const newBanner = buildScenarioBanner();
      if (newBanner) {
        existingBanner.replaceWith(newBanner);
      }
    }
    renderGrid();
  });
  row2.appendChild(simplifiedBtn);
  wrap.appendChild(row2);

  return wrap;
}

// ─── Build: Stats Panel (Left) ───────────────────────────────

function buildStatsPanel() {
  const panel = el('div', 'stats-panel');
  const my = getMyNation();

  // Header
  const header = el('div', 'stats-panel__header');
  const flag = el('span', 'stats-panel__flag', { textContent: my ? my.flag : '\u{1F3F3}\uFE0F' });
  const name = el('span', 'stats-panel__nation-name', { textContent: my ? my.name : 'Your Nation' });
  const round = el('span', 'stats-panel__round', { textContent: `R${_state.round || 1}/${_state.totalRounds || 8}` });
  header.append(flag, name, round);
  panel.appendChild(header);

  // Stats
  const stats = [
    { icon: '\u{1F4C8}', label: 'GDP',            key: 'gdp',           fmt: v => `$${v.toLocaleString()}B`, deltaKey: 'gdpDelta' },
    { icon: '\u{1F3E6}', label: 'Treasury',        key: 'treasury',      fmt: v => `$${v.toLocaleString()}B`, deltaKey: 'treasuryDelta' },
    { icon: '\u{1F4BC}', label: 'Unemployment',    key: 'unemployment',  fmt: v => `${v.toFixed(1)}%`,        deltaKey: 'unemploymentDelta', invertColor: true },
    { icon: '\u{1F4B9}', label: 'Inflation',       key: 'inflation',     fmt: v => `${v.toFixed(1)}%`,        deltaKey: 'inflationDelta',   invertColor: true },
    { icon: '\u2B50',    label: 'Approval',        key: 'approval',      fmt: v => `${v.toFixed(0)}%`,        deltaKey: 'approvalDelta' },
    { icon: '\u2696\uFE0F', label: 'Trade Balance', key: 'tradeBalance', fmt: v => `${v >= 0 ? '+' : ''}$${Math.abs(v).toFixed(1)}B`, deltaKey: 'tradeBalanceDelta' },
  ];

  for (const stat of stats) {
    const row = el('div', 'stat-row');

    const labelWrap = el('div', 'stat-row__label');
    const iconEl = el('span', 'stat-row__icon', { textContent: stat.icon });
    const labelEl = el('span', null, { textContent: stat.label });
    labelWrap.append(iconEl, labelEl);

    const valueWrap = el('div', 'stat-row__value');
    const rawVal = my ? my[stat.key] : 0;
    const rawDelta = my ? (my[stat.deltaKey] || 0) : 0;

    // Color-code: for unemployment/inflation, improving = going down = negative delta
    let improving;
    if (stat.invertColor) {
      improving = rawDelta < 0 ? 'positive' : rawDelta > 0 ? 'negative' : 'neutral';
    } else {
      improving = rawDelta > 0 ? 'positive' : rawDelta < 0 ? 'negative' : 'neutral';
    }

    const valEl = el('span', `stat-value--${improving}`, { textContent: stat.fmt(rawVal) });
    valueWrap.appendChild(valEl);

    if (rawDelta !== 0) {
      const sign = rawDelta > 0 ? '+' : '';
      const deltaEl = el('span', `stat-row__delta stat-row__delta--${improving}`, {
        textContent: `${sign}${typeof rawDelta === 'number' && !Number.isInteger(rawDelta) ? rawDelta.toFixed(1) : rawDelta}`,
      });
      valueWrap.appendChild(deltaEl);
    }

    row.append(labelWrap, valueWrap);
    panel.appendChild(row);
  }

  // Active policies
  const policies = my && my.activePolicies ? my.activePolicies : [];
  if (policies.length > 0) {
    const polSection = el('div', 'stats-panel__policies');
    const polTitle = el('div', 'stats-panel__policies-title', { textContent: 'Active Policies' });
    polSection.appendChild(polTitle);
    for (const pol of policies) {
      const tag = el('span', 'policy-tag', { textContent: pol.label || pol.id });
      polSection.appendChild(tag);
    }
    panel.appendChild(polSection);
  }

  // Game speed controls — solo mode only
  if (window.SUMMIT_SOLO) {
    panel.appendChild(buildGameControls());
  }

  return panel;
}

// ─── Build: Action Card ──────────────────────────────────────

function buildActionCard(action) {
  const selected = isSelected(action.id);
  const expanded = _expandedId === action.id;
  const slotsAvail = _selections.filter(s => s === null).length;
  const disabled = _lockedIn || (!selected && slotsAvail === 0);
  const featured = Array.isArray(_state && _state.featuredActions)
    && _state.featuredActions.includes(action.id);

  let cls = 'action-card';
  if (expanded) cls += ' action-card--expanded';
  if (selected) cls += ' action-card--selected';
  if (disabled && !selected) cls += ' action-card--disabled';
  if (featured && !disabled) cls += ' action-card--featured';

  const card = el('div', cls);
  card.dataset.actionId = action.id;
  card.setAttribute('draggable', _lockedIn ? 'false' : 'true');

  // Drag events
  card.addEventListener('dragstart', (e) => {
    if (_lockedIn || disabled) { e.preventDefault(); return; }
    _draggingActionId = action.id;
    card.classList.add('action-card--dragging');
    e.dataTransfer.effectAllowed = 'copy';
    e.dataTransfer.setData('text/plain', action.id);
  });
  card.addEventListener('dragend', () => {
    _draggingActionId = null;
    card.classList.remove('action-card--dragging');
  });

  // Header row
  const header = el('div', 'action-card__header');
  const icon = el('span', 'action-card__icon', { textContent: action.icon });
  const info = el('div', 'action-card__info');
  const nameEl = el('span', 'action-card__name', { textContent: action.name });
  const simplifiedDesc = window.SIMPLIFIED_MODE && SIMPLIFIED && SIMPLIFIED.actions && SIMPLIFIED.actions[action.id] && SIMPLIFIED.actions[action.id].desc;
  const descEl = el('span', 'action-card__desc', { textContent: simplifiedDesc || action.desc });
  info.append(nameEl, descEl);

  const badge = el('span', 'action-card__select-badge');
  const slotIdx = selectionSlotIndex(action.id);
  if (selected) badge.textContent = String(slotIdx + 1);

  header.append(icon, info, badge);
  card.appendChild(header);

  // Click header to expand/collapse
  header.addEventListener('click', (e) => {
    e.stopPropagation();
    if (_lockedIn) return;
    _expandedId = expanded ? null : action.id;
    renderGrid();
  });

  // Expanded body
  if (expanded) {
    const body = el('div', 'action-card__body');
    body.appendChild(buildParamsUI(action));

    // Preview
    const previewWrap = el('div', 'action-preview');
    previewWrap.id = `preview-${action.id}`;
    const previewTitle = el('div', 'action-preview__title', { textContent: 'Estimated Impact' });
    previewWrap.appendChild(previewTitle);
    body.appendChild(previewWrap);
    renderPreviewInto(previewWrap, action.id);

    // Select / Deselect button
    const confirmBtn = el('button', `btn ${selected ? 'btn--danger' : 'btn--success'} action-card__confirm`, {
      textContent: selected ? 'Remove' : 'Select Action',
    });
    confirmBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (_lockedIn) return;
      if (selected) {
        removeSelection(action.id);
      } else {
        addSelection(action.id);
      }
    });
    if (!selected && slotsAvail === 0) confirmBtn.disabled = true;
    body.appendChild(confirmBtn);

    // Economic diagram — rendered below button at bottom of expanded card
    const diagramFn = ACTION_DIAGRAMS[action.id];
    if (diagramFn) {
      const diagramWrap = el('div', 'action-diagram-wrap');
      const diagramHeader = el('div', 'action-diagram-header');
      diagramHeader.appendChild(el('span', 'action-diagram-label', { textContent: 'Expected Economic Effect' }));
      diagramWrap.appendChild(diagramHeader);
      const svgContainer = el('div', 'action-diagram-svg');
      try {
        svgContainer.innerHTML = diagramFn({});
      } catch (err) {
        console.error(`[actions] diagram render failed for "${action.id}":`, err);
        svgContainer.textContent = 'Diagram unavailable.';
        svgContainer.style.display = 'flex';
        svgContainer.style.alignItems = 'center';
        svgContainer.style.justifyContent = 'center';
        svgContainer.style.color = 'var(--color-text-muted)';
        svgContainer.style.fontSize = 'var(--text-sm)';
      }
      diagramWrap.appendChild(svgContainer);
      body.appendChild(diagramWrap);
    }

    card.appendChild(body);
  }

  return card;
}

// ─── Build: Param UI per action ──────────────────────────────

function buildParamsUI(action) {
  const wrap = el('div', null);
  wrap.style.display = 'flex';
  wrap.style.flexDirection = 'column';
  wrap.style.gap = 'var(--space-md)';

  switch (action.id) {
    case 'tariff':
      wrap.append(
        buildNationDropdown(action.id, 'targetNation', 'Target Nation'),
        buildGoodDropdown(action.id, 'good', 'Good'),
        buildSlider(action.id, 'ratePercent', 'Tariff Rate', TARIFF_RATES, '%'),
      );
      break;

    case 'trade_deal':
      wrap.append(
        buildNationDropdown(action.id, 'targetNation', 'Partner Nation'),
        buildMultiSelect(action.id, 'goods', 'Goods to Trade', GOODS),
      );
      break;

    case 'subsidy':
      wrap.append(
        buildIndustryDropdown(action.id, 'industry', 'Industry'),
        buildSlider(action.id, 'amountB', 'Amount', SUBSIDY_AMOUNTS, 'B'),
      );
      break;

    case 'quota':
      wrap.append(
        buildNationDropdown(action.id, 'targetNation', 'Target Nation'),
        buildGoodDropdown(action.id, 'good', 'Good'),
        buildSlider(action.id, 'limitPercent', 'Import Limit', QUOTA_LIMITS, '%'),
      );
      break;

    case 'bloc':
      wrap.append(
        buildMultiSelectNations(action.id, 'nations', 'Invite Nations'),
      );
      break;

    case 'devalue':
      wrap.append(
        buildSlider(action.id, 'devaluePercent', 'Devaluation', DEVALUE_RATES, '%'),
      );
      break;

    case 'sanction':
      wrap.append(
        buildNationDropdown(action.id, 'targetNation', 'Target Nation'),
      );
      break;

    case 'wto':
      wrap.append(
        buildNationDropdown(action.id, 'targetNation', 'Target Nation'),
        buildPolicyDropdown(action.id, 'policy', 'Their Active Policy'),
      );
      break;

    case 'aid': {
      wrap.append(
        buildNationDropdown(action.id, 'targetNation', 'Recipient Nation', true),
        buildSlider(action.id, 'amountB', 'Amount', AID_AMOUNTS, 'B'),
      );
      break;
    }

    case 'resolution':
      wrap.append(
        buildResolutionDropdown(action.id, 'resolutionType', 'Resolution Type'),
      );
      break;
  }

  return wrap;
}

// ─── Param Builder Helpers ────────────────────────────────────

function buildNationDropdown(actionId, param, label, highlightDeveloping = false) {
  const group = el('div', 'action-param');
  group.appendChild(el('label', 'action-param__label', { textContent: label }));

  const select = document.createElement('select');
  select.appendChild(new Option('-- Select --', ''));

  for (const n of getOtherNations()) {
    const opt = new Option(
      `${n.flag || ''} ${n.name}${highlightDeveloping && n.developing ? ' *' : ''}`,
      n.id,
    );
    if (highlightDeveloping && n.developing) {
      opt.style.color = '#22c55e';
    }
    select.appendChild(opt);
  }

  select.value = getParam(actionId, param, '');
  select.addEventListener('change', () => setParam(actionId, param, select.value));
  group.appendChild(select);

  if (highlightDeveloping) {
    const hint = el('span', null, { textContent: '* = developing nation (higher impact)' });
    hint.style.fontSize = 'var(--text-xs)';
    hint.style.color = 'var(--color-text-muted)';
    hint.style.marginTop = '2px';
    group.appendChild(hint);
  }

  return group;
}

function buildGoodDropdown(actionId, param, label) {
  const group = el('div', 'action-param');
  group.appendChild(el('label', 'action-param__label', { textContent: label }));

  const select = document.createElement('select');
  select.appendChild(new Option('-- Select --', ''));
  for (const g of GOODS) {
    select.appendChild(new Option(g, g));
  }

  select.value = getParam(actionId, param, '');
  select.addEventListener('change', () => setParam(actionId, param, select.value));
  group.appendChild(select);
  return group;
}

function buildIndustryDropdown(actionId, param, label) {
  const group = el('div', 'action-param');
  group.appendChild(el('label', 'action-param__label', { textContent: label }));

  const select = document.createElement('select');
  select.appendChild(new Option('-- Select --', ''));
  for (const ind of INDUSTRIES) {
    select.appendChild(new Option(ind, ind));
  }

  select.value = getParam(actionId, param, '');
  select.addEventListener('change', () => setParam(actionId, param, select.value));
  group.appendChild(select);
  return group;
}

function buildPolicyDropdown(actionId, param, label) {
  const group = el('div', 'action-param');
  group.appendChild(el('label', 'action-param__label', { textContent: label }));

  const select = document.createElement('select');
  select.appendChild(new Option('-- Select --', ''));

  // Show active policies of the selected target nation
  const targetId = getParam(actionId, 'targetNation', '');
  const targetNation = getAllNations().find(n => n.id === targetId);
  const policies = targetNation && targetNation.activePolicies ? targetNation.activePolicies : [];

  if (policies.length > 0) {
    for (const pol of policies) {
      select.appendChild(new Option(pol.label || pol.id, pol.id));
    }
  } else {
    select.appendChild(new Option('(select target first)', ''));
  }

  select.value = getParam(actionId, param, '');
  select.addEventListener('change', () => setParam(actionId, param, select.value));
  group.appendChild(select);
  return group;
}

function buildResolutionDropdown(actionId, param, label) {
  const group = el('div', 'action-param');
  group.appendChild(el('label', 'action-param__label', { textContent: label }));

  const select = document.createElement('select');
  select.appendChild(new Option('-- Select --', ''));
  for (const r of RESOLUTION_TYPES) {
    select.appendChild(new Option(r.label, r.value));
  }

  select.value = getParam(actionId, param, '');
  select.addEventListener('change', () => setParam(actionId, param, select.value));
  group.appendChild(select);
  return group;
}

function buildSlider(actionId, param, label, stops, unit) {
  const group = el('div', 'action-param');
  group.appendChild(el('label', 'action-param__label', { textContent: label }));

  const sliderWrap = el('div', 'action-param__slider-wrap');

  const input = document.createElement('input');
  input.type = 'range';
  input.className = 'action-slider';
  input.min = 0;
  input.max = stops.length - 1;
  input.step = 1;

  const currentVal = getParam(actionId, param, stops[0]);
  const currentIdx = stops.indexOf(currentVal);
  input.value = currentIdx >= 0 ? currentIdx : 0;

  const display = el('span', 'action-param__slider-value', {
    textContent: `${stops[input.value]}${unit}`,
  });

  input.addEventListener('input', () => {
    const val = stops[input.value];
    display.textContent = `${val}${unit}`;
    setParam(actionId, param, val);
  });

  sliderWrap.append(input, display);
  group.appendChild(sliderWrap);

  // Ticks
  const ticks = el('div', 'action-param__ticks');
  for (const s of stops) {
    ticks.appendChild(el('span', 'action-param__tick', { textContent: `${s}${unit}` }));
  }
  group.appendChild(ticks);

  // Initialize param if not set
  if (getParam(actionId, param, null) === null) {
    setParam(actionId, param, stops[0]);
  }

  return group;
}

function buildMultiSelect(actionId, param, label, options) {
  const group = el('div', 'action-param');
  group.appendChild(el('label', 'action-param__label', { textContent: label }));

  const multi = el('div', 'action-param__multi');
  const current = getParam(actionId, param, []);

  for (const opt of options) {
    const active = current.includes(opt);
    const chip = el('button', `action-param__chip${active ? ' action-param__chip--active' : ''}`, {
      textContent: opt,
    });
    chip.addEventListener('click', (e) => {
      e.stopPropagation();
      const arr = getParam(actionId, param, []);
      const idx = arr.indexOf(opt);
      if (idx >= 0) {
        arr.splice(idx, 1);
      } else {
        arr.push(opt);
      }
      setParam(actionId, param, [...arr]);
      // Re-render chips
      renderGrid();
    });
    multi.appendChild(chip);
  }

  group.appendChild(multi);

  if (getParam(actionId, param, null) === null) {
    _paramValues[actionId] = _paramValues[actionId] || {};
    _paramValues[actionId][param] = [];
  }

  return group;
}

function buildMultiSelectNations(actionId, param, label) {
  const group = el('div', 'action-param');
  group.appendChild(el('label', 'action-param__label', { textContent: label }));

  const multi = el('div', 'action-param__multi');
  const current = getParam(actionId, param, []);

  for (const n of getOtherNations()) {
    const active = current.includes(n.id);
    const chip = el('button', `action-param__chip${active ? ' action-param__chip--active' : ''}`, {
      textContent: `${n.flag || ''} ${n.name}`,
    });
    chip.addEventListener('click', (e) => {
      e.stopPropagation();
      const arr = getParam(actionId, param, []);
      const idx = arr.indexOf(n.id);
      if (idx >= 0) {
        arr.splice(idx, 1);
      } else {
        arr.push(n.id);
      }
      setParam(actionId, param, [...arr]);
      renderGrid();
    });
    multi.appendChild(chip);
  }

  group.appendChild(multi);

  if (getParam(actionId, param, null) === null) {
    _paramValues[actionId] = _paramValues[actionId] || {};
    _paramValues[actionId][param] = [];
  }

  return group;
}

// ─── Preview Rendering ───────────────────────────────────────

function renderPreview(actionId) {
  const wrap = _container.querySelector(`#preview-${actionId}`);
  if (!wrap) return;
  renderPreviewInto(wrap, actionId);
}

function renderPreviewInto(wrap, actionId) {
  // Keep the title, clear the rest
  const title = wrap.querySelector('.action-preview__title');
  wrap.innerHTML = '';
  if (title) {
    wrap.appendChild(title);
  } else {
    wrap.appendChild(el('div', 'action-preview__title', { textContent: 'Estimated Impact' }));
  }

  const items = calcPreview(actionId);
  for (const item of items) {
    const itemEl = el('div', 'action-preview__item');
    itemEl.appendChild(el('span', 'action-preview__item-label', { textContent: item.label }));
    itemEl.appendChild(el('span', `action-preview__item-value action-preview__item-value--${item.cls}`, { textContent: item.value }));
    wrap.appendChild(itemEl);
  }
}

// ─── Build: Selections Panel (Right) ─────────────────────────

function buildSelectionsPanel() {
  const panel = el('div', 'selections-panel');

  // Header
  const header = el('div', 'selections-panel__header');
  header.appendChild(el('span', 'selections-panel__title', { textContent: 'Your Selections' }));
  const filledCount = _selections.filter(Boolean).length;
  header.appendChild(el('span', 'selections-panel__count', { textContent: `${filledCount}/${ACTIONS_PER_TURN}` }));
  panel.appendChild(header);

  // Slots
  const slots = el('div', 'selection-slots');
  for (let i = 0; i < ACTIONS_PER_TURN; i++) {
    const sel = _selections[i];
    if (sel) {
      const action = ACTIONS.find(a => a.id === sel.actionId);
      const slot = el('div', 'selection-slot selection-slot--filled');
      slot.dataset.slotIndex = i;

      // Allow dragging a new action onto a filled slot to replace it
      slot.addEventListener('dragover', (e) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'copy';
        slot.classList.add('selection-slot--drag-over');
      });
      slot.addEventListener('dragleave', () => slot.classList.remove('selection-slot--drag-over'));
      slot.addEventListener('drop', (e) => {
        e.preventDefault();
        slot.classList.remove('selection-slot--drag-over');
        const actionId = e.dataTransfer.getData('text/plain') || _draggingActionId;
        if (!actionId || _lockedIn || actionId === sel.actionId) return;
        _selections[i] = { actionId };
        bus.emit('actions:selectionChanged', { selections: [..._selections] });
        renderGrid();
        renderSelectionsPanel();
      });

      const num = el('span', 'selection-slot__number', { textContent: `Action ${i + 1}` });
      const iconEl = el('span', 'selection-slot__icon', { textContent: action ? action.icon : '?' });
      const infoEl = el('div', 'selection-slot__info');
      infoEl.appendChild(el('div', 'selection-slot__name', { textContent: action ? action.name : sel.actionId }));

      // Build a short summary of params
      const summary = buildParamSummary(sel.actionId);
      infoEl.appendChild(el('div', 'selection-slot__detail', { textContent: summary }));

      slot.append(num, iconEl, infoEl);

      if (!_lockedIn) {
        const removeBtn = el('button', 'selection-slot__remove', { textContent: '\u00D7' });
        removeBtn.addEventListener('click', () => removeSelection(sel.actionId));
        slot.appendChild(removeBtn);
      }

      slots.appendChild(slot);
    } else {
      const slot = el('div', 'selection-slot selection-slot--empty');
      slot.dataset.slotIndex = i;
      const num = el('span', 'selection-slot__number', { textContent: `Action ${i + 1}` });
      slot.appendChild(num);
      slot.appendChild(el('span', null, { textContent: 'Click an action to assign' }));
      slot.appendChild(el('span', 'slot-drag-hint', { textContent: 'or drag one here' }));

      // Drop target events
      slot.addEventListener('dragover', (e) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'copy';
        slot.classList.add('selection-slot--drag-over');
      });
      slot.addEventListener('dragleave', () => {
        slot.classList.remove('selection-slot--drag-over');
      });
      slot.addEventListener('drop', (e) => {
        e.preventDefault();
        slot.classList.remove('selection-slot--drag-over');
        const actionId = e.dataTransfer.getData('text/plain') || _draggingActionId;
        if (!actionId || _lockedIn) return;
        if (isSelected(actionId)) return; // already selected
        // Put into this specific slot
        _selections[i] = { actionId };
        bus.emit('actions:selectionChanged', { selections: [..._selections] });
        renderGrid();
        renderSelectionsPanel();
      });

      slots.appendChild(slot);
    }
  }
  panel.appendChild(slots);

  // Lock-in button
  const lockBtn = el('button', 'lockin-btn', { textContent: 'Lock In' });
  const lockIcon = el('span', 'lockin-btn__icon', { textContent: '\u{1F512}' });
  lockBtn.prepend(lockIcon);
  lockBtn.disabled = filledCount < ACTIONS_PER_TURN || _lockedIn;
  lockBtn.addEventListener('click', () => {
    if (!lockBtn.disabled) lockIn();
  });
  panel.appendChild(lockBtn);

  return panel;
}

function buildParamSummary(actionId) {
  const p = _paramValues[actionId] || {};
  const parts = [];

  if (p.targetNation) {
    const n = getAllNations().find(x => x.id === p.targetNation);
    parts.push(n ? n.name : p.targetNation);
  }
  if (p.good) parts.push(p.good);
  if (p.goods && p.goods.length) parts.push(`${p.goods.length} goods`);
  if (p.industry) parts.push(p.industry);
  if (p.ratePercent != null) parts.push(`${p.ratePercent}%`);
  if (p.limitPercent != null) parts.push(`limit ${p.limitPercent}%`);
  if (p.amountB != null) parts.push(`$${p.amountB}B`);
  if (p.devaluePercent != null) parts.push(`${p.devaluePercent}%`);
  if (p.nations && p.nations.length) parts.push(`${p.nations.length} nations`);
  if (p.resolutionType) {
    const r = RESOLUTION_TYPES.find(x => x.value === p.resolutionType);
    parts.push(r ? r.label : p.resolutionType);
  }
  if (p.policy) parts.push(`policy: ${p.policy}`);

  return parts.join(' | ') || 'Configure parameters...';
}

// ─── Selection Management ─────────────────────────────────────

function addSelection(actionId) {
  const emptyIdx = _selections.indexOf(null);
  if (emptyIdx < 0) return; // No slots available
  _selections[emptyIdx] = { actionId };
  bus.emit('actions:selectionChanged', { selections: [..._selections] });
  renderGrid();
  renderSelectionsPanel();
}

function removeSelection(actionId) {
  const idx = _selections.findIndex(s => s && s.actionId === actionId);
  if (idx >= 0) {
    _selections[idx] = null;
    bus.emit('actions:selectionChanged', { selections: [..._selections] });
    renderGrid();
    renderSelectionsPanel();
  }
}

// ─── Partial Re-renders ───────────────────────────────────────

function renderGrid() {
  const gridEl = _container.querySelector('.actions-grid');
  if (!gridEl) return;
  gridEl.innerHTML = '';
  for (let i = 0; i < ACTIONS.length; i++) {
    const card = buildActionCard(ACTIONS[i]);
    card.style.setProperty('--stagger-index', i);
    gridEl.appendChild(card);
  }
}

function renderSelectionsPanel() {
  const old = _container.querySelector('.selections-panel');
  if (!old) return;
  const newPanel = buildSelectionsPanel();
  old.replaceWith(newPanel);
}

// ─── Waiting State ────────────────────────────────────────────

function renderWaiting() {
  // Overlay on top of the screen
  const existing = _container.querySelector('.actions-waiting');
  if (existing) return;

  const overlay = el('div', 'actions-waiting');

  const spinner = el('div', 'spinner');
  overlay.appendChild(spinner);

  overlay.appendChild(el('div', 'actions-waiting__text', { textContent: 'Waiting for other players...' }));

  const filledCount = _selections.filter(Boolean).length;
  overlay.appendChild(el('div', 'actions-waiting__subtext', {
    textContent: `You selected ${filledCount} action${filledCount !== 1 ? 's' : ''}. Results will be revealed soon.`,
  }));

  // Player ready dots
  const dots = el('div', 'actions-waiting__players');
  const readyCount = _state.playersReady || 1; // at least us
  for (let i = 0; i < PLAYER_COUNT; i++) {
    const dot = el('div', `actions-waiting__dot${i < readyCount ? ' actions-waiting__dot--ready' : ''}`);
    dots.appendChild(dot);
  }
  overlay.appendChild(dots);

  // Make the screen container relative for absolute overlay positioning
  const screen = _container.querySelector('.actions-screen') || _container;
  screen.style.position = 'relative';
  screen.appendChild(overlay);

  // Disable all interactive elements beneath
  _container.querySelectorAll('button, select, input').forEach(el => {
    el.disabled = true;
  });
}

// ─── Main Render ──────────────────────────────────────────────

/**
 * Render the complete Action Selection screen into the given container.
 * @param {HTMLElement} container - DOM element to render into
 * @param {object} gameState - Current game state object
 */
export function render(container, gameState) {
  // Defensive: clear any lingering interval from a previous render cycle
  clearInterval(_timerInterval);
  _timerInterval = null;

  _container = container;
  _state = gameState;
  _lockedIn = false;
  _expandedId = null;
  _selections = [null, null];
  _paramValues = {};
  _timerSeconds = TIMER_ACTION;
  _speed = 1;
  _paused = false;
  _gameControlsEl = null;
  window.GAME_SPEED = 1;
  window.GAME_PAUSED = false;

  container.innerHTML = '';
  container.classList.add('screen', 'screen-enter');

  // Scenario banner (collapsible, at top of screen)
  _scenarioExpanded = false;  // reset on each render
  const scenarioBanner = buildScenarioBanner();
  if (scenarioBanner) container.appendChild(scenarioBanner);

  // Timer bar
  container.appendChild(buildTimer());

  // Three-panel layout
  const screen = el('div', 'actions-screen');

  // Left: Stats
  screen.appendChild(buildStatsPanel());

  // Center: Action grid
  const gridPanel = el('div', 'actions-grid-panel');

  gridPanel.appendChild(el('h3', 'actions-grid-panel__title', { textContent: 'Choose Your Actions' }));
  const grid = el('div', 'actions-grid');
  for (let i = 0; i < ACTIONS.length; i++) {
    const card = buildActionCard(ACTIONS[i]);
    card.style.setProperty('--stagger-index', i);
    card.classList.add('stagger-item');
    grid.appendChild(card);
  }
  gridPanel.appendChild(grid);
  screen.appendChild(gridPanel);

  // Right: Selections
  screen.appendChild(buildSelectionsPanel());

  container.appendChild(screen);

  // Start countdown
  startTimer();
}

/**
 * Update the screen with new game state (e.g. player-ready count changes).
 * Does NOT reset selections or timer.
 * @param {object} gameState - Updated game state
 */
export function update(gameState) {
  _state = gameState;
  // Re-render player dots in waiting overlay if present
  const dots = _container && _container.querySelector('.actions-waiting__players');
  if (dots && _lockedIn) {
    const readyCount = _state.playersReady || 1;
    dots.querySelectorAll('.actions-waiting__dot').forEach((dot, i) => {
      dot.classList.toggle('actions-waiting__dot--ready', i < readyCount);
    });
  }
}

/** Clean up timers when leaving this screen. */
export function destroy() {
  clearInterval(_timerInterval);
  _timerInterval = null;
  _gameControlsEl = null;
  _speed = 1;
  _paused = false;
  window.GAME_SPEED = 1;
  window.GAME_PAUSED = false;
}
