/* ============================================================
   SUMMIT — Main Game Dashboard
   Top bar (round, phase, global GDP, timer) + center map (65%)
   + bottom nation stat cards (35%).
   ============================================================ */

import { TOTAL_ROUNDS, PHASES } from '../config.js';
import { renderMap } from './map.js';
import { emit } from '../events.js';

/* ---------- Tiny utilities ---------- */

function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'style' && typeof v === 'object') {
      Object.assign(el.style, v);
    } else if (k.startsWith('on') && typeof v === 'function') {
      el.addEventListener(k.slice(2).toLowerCase(), v);
    } else if (k === 'className') {
      el.className = v;
    } else if (k === 'dataset') {
      Object.assign(el.dataset, v);
    } else {
      el.setAttribute(k, v);
    }
  }
  for (const c of children) {
    if (c == null || c === false) continue;
    if (typeof c === 'string' || typeof c === 'number') {
      el.appendChild(document.createTextNode(String(c)));
    } else if (Array.isArray(c)) {
      c.forEach(ch => ch && el.appendChild(ch));
    } else {
      el.appendChild(c);
    }
  }
  return el;
}

function formatNum(n, decimals = 1) {
  if (n == null) return '--';
  if (Math.abs(n) >= 10000) return `$${(n / 1000).toFixed(decimals)}T`;
  if (Math.abs(n) >= 1000)  return `$${(n / 1000).toFixed(decimals + 1)}T`;
  return `$${n.toFixed(0)}B`;
}

function formatPct(n) {
  if (n == null) return '--';
  return `${n.toFixed(1)}%`;
}

function changeIndicator(current, previous) {
  if (previous == null || current == null) return { arrow: '', cls: '' };
  const diff = current - previous;
  if (Math.abs(diff) < 0.01) return { arrow: '\u2500', cls: 'dash-stat-flat' };
  return diff > 0
    ? { arrow: '\u25B2', cls: 'dash-stat-up' }
    : { arrow: '\u25BC', cls: 'dash-stat-down' };
}

function phaseDisplayName(phase) {
  const names = {
    LOBBY:             'Lobby',
    BRIEFING:          'Briefing',
    NEGOTIATION:       'Negotiation',
    ACTION_SELECT:     'Action Select',
    RESOLUTION:        'Resolution',
    PRESS_CONFERENCE:  'Press Conference',
    GAME_OVER:         'Game Over',
  };
  return names[phase] || phase;
}

/** Build an inline SVG sparkline (last N rounds of a value). */
function sparkline(values, width = 48, height = 16) {
  if (!values || values.length < 2) return h('span');
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;
  const step = width / (values.length - 1);
  const points = values.map((v, i) => {
    const x = i * step;
    const y = height - ((v - min) / range) * (height - 2) - 1;
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });

  const trending = values[values.length - 1] >= values[0];
  const color = trending ? 'var(--color-positive)' : 'var(--color-negative)';

  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
  svg.setAttribute('width', String(width));
  svg.setAttribute('height', String(height));
  svg.classList.add('dash-sparkline');

  const polyline = document.createElementNS('http://www.w3.org/2000/svg', 'polyline');
  polyline.setAttribute('points', points.join(' '));
  polyline.setAttribute('fill', 'none');
  polyline.setAttribute('stroke', color);
  polyline.setAttribute('stroke-width', '1.5');
  polyline.setAttribute('stroke-linecap', 'round');
  polyline.setAttribute('stroke-linejoin', 'round');
  svg.appendChild(polyline);

  const wrapper = h('span', { className: 'dash-sparkline-wrap' });
  wrapper.appendChild(svg);
  return wrapper;
}

/** Approval bar — green >60, yellow 40-60, red <40. */
function approvalBar(value) {
  const pct = Math.max(0, Math.min(100, value || 0));
  let color = 'var(--color-positive)';
  if (pct < 40) color = 'var(--color-negative)';
  else if (pct < 60) color = 'var(--color-warning)';

  return h('div', { className: 'dash-approval-bar' },
    h('div', { className: 'dash-approval-bar__fill', style: { width: `${pct}%`, backgroundColor: color } }),
  );
}

/* ====================== TOP BAR ====================== */

function renderTopBar(gameState) {
  const round = gameState.round || 0;
  const phase = gameState.phase || 'LOBBY';
  const timer = gameState.timer ?? null;

  /* Compute global GDP */
  const nations = gameState.nations || [];
  const currentGlobalGdp = nations.reduce((s, n) => s + (n.economy?.gdp ?? 0), 0);

  /* Starting GDP from history or current */
  const startGlobalGdp = gameState.history?.[0]
    ? (gameState.history[0].nations || []).reduce((s, n) => s + (n.economy?.gdp ?? 0), 0)
    : currentGlobalGdp;

  const gdpTrending = currentGlobalGdp >= startGlobalGdp;
  const gdpPctChange = startGlobalGdp
    ? ((currentGlobalGdp - startGlobalGdp) / startGlobalGdp * 100)
    : 0;

  /* GDP history for sparkline */
  const gdpHistory = (gameState.history || []).map(h =>
    (h.nations || []).reduce((s, n) => s + (n.economy?.gdp ?? 0), 0)
  );
  gdpHistory.push(currentGlobalGdp);

  const bar = h('header', { className: 'dash-topbar' },
    /* Left: round counter */
    h('div', { className: 'dash-topbar__left' },
      h('span', { className: 'dash-topbar__round font-data' },
        `Round ${Math.max(round, 1)} of ${TOTAL_ROUNDS}`),
      h('span', { className: 'dash-topbar__phase' },
        phaseDisplayName(phase)),
    ),

    /* Center: global GDP */
    h('div', { className: 'dash-topbar__center' },
      h('div', { className: 'dash-topbar__gdp-wrap' },
        h('span', { className: 'dash-topbar__gdp-label' }, 'Global GDP'),
        h('div', { className: 'dash-topbar__gdp-row' },
          h('span', { className: `dash-topbar__gdp-value font-data ${gdpTrending ? 'text-positive' : 'text-negative'}` },
            formatNum(currentGlobalGdp)),
          sparkline(gdpHistory.length >= 2 ? gdpHistory : null, 56, 18),
          h('span', { className: `dash-topbar__gdp-change font-data ${gdpTrending ? 'text-positive' : 'text-negative'}` },
            `${gdpTrending ? '\u25B2' : '\u25BC'} ${Math.abs(gdpPctChange).toFixed(1)}%`),
        ),
        /* Global GDP bar */
        h('div', { className: 'dash-topbar__gdp-bar' },
          h('div', {
            className: 'dash-topbar__gdp-bar-fill',
            style: {
              width: `${Math.min(100, Math.max(2, (currentGlobalGdp / (startGlobalGdp || 1)) * 50))}%`,
              backgroundColor: gdpTrending ? 'var(--color-positive)' : 'var(--color-negative)',
            },
          }),
        ),
      ),
    ),

    /* Right: timer */
    h('div', { className: 'dash-topbar__right' },
      timer != null
        ? h('span', { className: 'dash-topbar__timer font-data' },
            `${Math.floor(timer / 60)}:${String(timer % 60).padStart(2, '0')}`)
        : h('span', { className: 'dash-topbar__timer dash-topbar__timer--idle font-data' }, '--:--'),
    ),
  );

  return bar;
}

/* ====================== NATION STAT CARDS ====================== */

function renderExpandedCard(nation, prevNation) {
  const eco = nation.economy || {};
  const prev = prevNation?.economy || {};

  function statCell(label, value, prevValue, format = 'num') {
    const display = format === 'pct' ? formatPct(value) : formatNum(value);
    const chg = changeIndicator(value, prevValue);

    return h('div', { className: 'dash-card__stat' },
      h('span', { className: 'dash-card__stat-label' }, label),
      h('div', { className: 'dash-card__stat-row' },
        h('span', { className: `dash-card__stat-value font-data ${chg.cls}` }, display),
        chg.arrow
          ? h('span', { className: `dash-card__stat-arrow ${chg.cls}` }, chg.arrow)
          : null,
      ),
    );
  }

  /* GDP history from nation.gdpHistory or fallback */
  const gdpHist = nation.gdpHistory || [eco.gdp];

  /* Active policies / effects */
  const policies = nation.activePolicies || [];
  const effects  = nation.activeEffects  || [];

  const card = h('div', { className: 'dash-card dash-card--expanded', dataset: { nation: nation.id } },
    h('div', { className: 'dash-card__header' },
      h('span', { className: 'dash-card__flag' }, nation.flag || ''),
      h('span', { className: 'dash-card__name' }, nation.name),
      h('span', { className: 'dash-card__badge' }, 'Your Nation'),
      sparkline(gdpHist.length >= 2 ? gdpHist : null, 56, 18),
    ),
    h('div', { className: 'dash-card__stats-grid' },
      statCell('GDP', eco.gdp, prev.gdp),
      statCell('Treasury', eco.treasury, prev.treasury),
      statCell('Exports', nation.exports?.total, prevNation?.exports?.total),
      statCell('Imports', nation.imports?.total, prevNation?.imports?.total),
      statCell('Trade Bal.', nation.tradeBalance, prevNation?.tradeBalance),
      statCell('Unemployment', eco.unemployment, prev.unemployment, 'pct'),
      statCell('Inflation', eco.inflation, prev.inflation, 'pct'),
      statCell('CPI', eco.consumerPriceIndex, prev.consumerPriceIndex),
      statCell('Currency', eco.currencyStrength, prev.currencyStrength),
    ),
    h('div', { className: 'dash-card__approval-row' },
      h('span', { className: 'dash-card__approval-label' }, 'Approval'),
      h('span', { className: 'dash-card__approval-value font-data' }, `${eco.politicalApproval ?? 0}%`),
      approvalBar(eco.politicalApproval),
    ),
    (policies.length > 0 || effects.length > 0)
      ? h('div', { className: 'dash-card__lists' },
          policies.length > 0
            ? h('div', { className: 'dash-card__list' },
                h('span', { className: 'dash-card__list-title' }, 'Active Policies'),
                ...policies.map(p => h('span', { className: 'dash-card__tag dash-card__tag--policy' }, p.name || p)),
              )
            : null,
          effects.length > 0
            ? h('div', { className: 'dash-card__list' },
                h('span', { className: 'dash-card__list-title' }, 'Active Effects'),
                ...effects.map(e => h('span', { className: 'dash-card__tag dash-card__tag--effect' }, e.name || e)),
              )
            : null,
        )
      : null,
  );

  return card;
}

function renderCompactCard(nation, prevNation, onClick) {
  const eco = nation.economy || {};
  const prev = prevNation?.economy || {};

  const gdpChg = changeIndicator(eco.gdp, prev.gdp);
  const gdpPctChange = prev.gdp
    ? ((eco.gdp - prev.gdp) / prev.gdp * 100)
    : 0;

  const policyCount = (nation.activePolicies || []).length;

  const card = h('div', {
    className: 'dash-card dash-card--compact',
    dataset: { nation: nation.id },
    onClick,
  },
    h('span', { className: 'dash-card__flag' }, nation.flag || ''),
    h('span', { className: 'dash-card__name' }, nation.name),
    h('span', { className: `dash-card__gdp-compact font-data ${gdpChg.cls}` },
      `${formatNum(eco.gdp)} (${gdpPctChange >= 0 ? '+' : ''}${gdpPctChange.toFixed(1)}%)`),
    h('span', { className: 'dash-card__tb-compact font-data' },
      `TB ${formatNum(nation.tradeBalance)}`),
    approvalBar(eco.politicalApproval),
    policyCount > 0
      ? h('span', { className: 'dash-card__policy-count font-data' }, `${policyCount} pol.`)
      : null,
  );

  return card;
}

/* ====================== MAIN RENDER ====================== */

/**
 * Render the full game dashboard into a container.
 *
 * @param {HTMLElement} container - Root DOM element.
 * @param {object} gameState     - Full game state from getState().
 * @param {string} playerId      - The current player's nation ID.
 */
export function renderDashboard(container, gameState, playerId) {
  container.innerHTML = '';

  const nations = gameState.nations || [];
  const tradeMatrix = {
    routes: gameState.tradeRoutes || buildDefaultRoutes(nations),
    blocs:  gameState.blocs || [],
  };

  /* Previous round data for change indicators */
  const prevRound = (gameState.history || []).length > 0
    ? gameState.history[gameState.history.length - 1]
    : null;
  const prevNations = prevRound?.nations || [];
  const prevLookup = {};
  prevNations.forEach(n => { prevLookup[n.id] = n; });

  /* Player nation and others */
  const playerNation = nations.find(n => n.id === playerId);
  const otherNations = nations.filter(n => n.id !== playerId);

  /* Sort others by GDP descending */
  otherNations.sort((a, b) => (b.economy?.gdp ?? 0) - (a.economy?.gdp ?? 0));

  /* State for expandable cards */
  let expandedOtherId = null;

  /* -------- Layout -------- */
  const wrapper = h('div', { className: 'dash screen-enter' });

  /* Top bar */
  wrapper.appendChild(renderTopBar(gameState));

  /* Center: map (65%) */
  const mapSection = h('section', { className: 'dash-map-section' });
  const mapContainer = h('div', { className: 'dash-map-container' });
  mapSection.appendChild(mapContainer);
  wrapper.appendChild(mapSection);

  /* Bottom: nation cards (35%) */
  const cardsSection = h('section', { className: 'dash-cards-section' });
  const cardsScroll  = h('div', { className: 'dash-cards-scroll' });

  /* Your nation card — always first, always expanded */
  if (playerNation) {
    cardsScroll.appendChild(renderExpandedCard(playerNation, prevLookup[playerId]));
  }

  /* Separator */
  cardsScroll.appendChild(h('div', { className: 'dash-cards-divider' },
    h('span', { className: 'dash-cards-divider__text' }, 'Other Nations'),
  ));

  /* Other nations — compact, click to expand */
  const othersContainer = h('div', { className: 'dash-cards-others' });

  function renderOthers() {
    othersContainer.innerHTML = '';
    for (const n of otherNations) {
      if (n.id === expandedOtherId) {
        const expanded = renderExpandedCard(n, prevLookup[n.id]);
        expanded.classList.remove('dash-card--expanded');
        expanded.classList.add('dash-card--expanded', 'dash-card--other-expanded');

        /* Add collapse button */
        const collapseBtn = h('button', {
          className: 'dash-card__collapse-btn',
          onClick: () => { expandedOtherId = null; renderOthers(); },
        }, '\u25B4 Collapse');
        expanded.querySelector('.dash-card__header')?.appendChild(collapseBtn);

        othersContainer.appendChild(expanded);
      } else {
        othersContainer.appendChild(
          renderCompactCard(n, prevLookup[n.id], () => {
            expandedOtherId = n.id;
            renderOthers();
          })
        );
      }
    }
  }
  renderOthers();

  cardsScroll.appendChild(othersContainer);
  cardsSection.appendChild(cardsScroll);
  wrapper.appendChild(cardsSection);

  container.appendChild(wrapper);

  /* Render SVG map into its container */
  renderMap(mapContainer, nations, tradeMatrix);

  /* Listen for map nation clicks to expand cards */
  const offClick = (data) => {
    if (data.nationId === playerId) return;
    expandedOtherId = data.nationId;
    renderOthers();
    /* Scroll card into view */
    const target = othersContainer.querySelector(`[data-nation="${data.nationId}"]`);
    if (target) target.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  };

  /* We use a simple import approach to avoid circular deps; events.js is flat */
  import('../events.js').then(({ on, off }) => {
    on('map:nation-click', offClick);
    /* Cleanup when re-rendered */
    const observer = new MutationObserver(() => {
      if (!container.contains(wrapper)) {
        off('map:nation-click', offClick);
        observer.disconnect();
      }
    });
    observer.observe(container, { childList: true });
  });
}

/* ====================== Default trade routes ====================== */

/**
 * Generate a plausible set of trade routes from nation export/import data
 * when no explicit tradeRoutes exist in state.
 */
function buildDefaultRoutes(nations) {
  const routes = [];
  const ids = nations.map(n => n.id);

  for (let i = 0; i < ids.length; i++) {
    for (let j = i + 1; j < ids.length; j++) {
      const a = nations[i];
      const b = nations[j];
      const aExp = a.exports?.total ?? 0;
      const bExp = b.exports?.total ?? 0;

      /* Approximate bilateral volume as fraction of combined exports */
      const combinedExports = aExp + bExp;
      if (combinedExports === 0) continue;

      /* Use GDP ratio to weight how much they trade with each other */
      const aGdp = a.economy?.gdp ?? 1;
      const bGdp = b.economy?.gdp ?? 1;
      const affinity = (aGdp * bGdp) / Math.pow((aGdp + bGdp), 2) * 4;
      const volume = Math.round(combinedExports * affinity * 0.15);

      if (volume < 5) continue;

      const aGrowth = a.economy?.gdpGrowthRate ?? 0;
      const bGrowth = b.economy?.gdpGrowthRate ?? 0;
      const avgGrowth = (aGrowth + bGrowth) / 2;

      routes.push({
        from: a.id,
        to: b.id,
        volume,
        growth: parseFloat(avgGrowth.toFixed(1)),
        sanctioned: false,
        tariff: false,
        quota: false,
      });
    }
  }

  /* Keep only the strongest routes to avoid clutter */
  routes.sort((a, b) => b.volume - a.volume);
  return routes.slice(0, 25);
}

export default renderDashboard;
