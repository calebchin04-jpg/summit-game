/* ============================================================
   SUMMIT — Press Conference Screen (End of Each Round)
   Live news broadcast style with breaking-news animations.
   ============================================================ */

import { TOTAL_ROUNDS } from '../config.js';
import { emit } from '../events.js';

// ---------------------------------------------------------------------------
// Headline Card Generation
// ---------------------------------------------------------------------------

/**
 * Build the top 3 headline cards from a round report.
 * Each card: { headline, summary, affectedFlags, impact }
 *
 * Impact: 'positive' (green), 'mixed' (yellow), 'negative' (red)
 *
 * @param {object} roundReport
 * @param {object[]} nations
 * @returns {object[]}
 */
function buildHeadlineCards(roundReport, nations) {
  const events = roundReport?.events ?? [];
  const nationChanges = roundReport?.nationChanges ?? {};
  const nationMap = new Map((nations ?? []).map(n => [n.id, n]));
  const cards = [];

  // Priority: sanctions > trade wars > blocs > deals > GDP swings

  // Sanctions
  for (const evt of events.filter(e => e.type === 'sanction')) {
    const sourceN = nationMap.get(evt.sourceId) ?? { flag: '', name: evt.source };
    const targetN = nationMap.get(evt.targetId) ?? { flag: '', name: evt.target };
    cards.push({
      headline: `${evt.source} IMPOSES SANCTIONS ON ${evt.target}`,
      summary: evt.description || `Economic sanctions restrict trade and financial flows between the two nations. Markets brace for ripple effects.`,
      affectedFlags: [sourceN.flag, targetN.flag].filter(Boolean),
      affectedNames: [sourceN.name, targetN.name].filter(Boolean),
      impact: 'negative',
      priority: 10,
    });
  }

  // Trade wars
  for (const evt of events.filter(e => e.type === 'trade_war' || e.type === 'tariff_retaliation')) {
    const sourceN = nationMap.get(evt.sourceId) ?? { flag: '', name: evt.source };
    const targetN = nationMap.get(evt.targetId) ?? { flag: '', name: evt.target };
    cards.push({
      headline: `TRADE WAR ESCALATES: ${evt.source} vs ${evt.target}`,
      summary: evt.description || `Retaliatory tariffs ratchet higher as both sides dig in. Industry groups warn of rising costs.`,
      affectedFlags: [sourceN.flag, targetN.flag].filter(Boolean),
      affectedNames: [sourceN.name, targetN.name].filter(Boolean),
      impact: 'negative',
      priority: 9,
    });
  }

  // Blocs
  for (const evt of events.filter(e => e.type === 'bloc_formed' || e.type === 'bloc_expanded')) {
    const memberFlags = (evt.memberIds ?? []).map(id => nationMap.get(id)?.flag).filter(Boolean);
    cards.push({
      headline: `NEW ECONOMIC ALLIANCE: ${evt.name || 'Coalition Formed'}`,
      summary: evt.description || `Multiple nations align their trade policies, creating a powerful new economic bloc.`,
      affectedFlags: memberFlags,
      affectedNames: evt.members ?? [],
      impact: 'mixed',
      priority: 8,
    });
  }

  // Deals
  for (const evt of events.filter(e => e.type === 'deal_signed')) {
    const partyFlags = (evt.partyIds ?? []).map(id => nationMap.get(id)?.flag).filter(Boolean);
    cards.push({
      headline: `TRADE DEAL SIGNED: ${evt.parties?.join(' & ') ?? 'Nations Agree'}`,
      summary: evt.description || `A new bilateral trade agreement promises reduced barriers and increased economic cooperation.`,
      affectedFlags: partyFlags,
      affectedNames: evt.parties ?? [],
      impact: 'positive',
      priority: 7,
    });
  }

  // WTO complaints
  for (const evt of events.filter(e => e.type === 'wto_complaint')) {
    cards.push({
      headline: `WTO COMPLAINT FILED: ${evt.complainant} vs ${evt.respondent}`,
      summary: evt.description || `Formal trade dispute lodged with the World Trade Organization. Resolution could take multiple rounds.`,
      affectedFlags: [nationMap.get(evt.complainantId)?.flag, nationMap.get(evt.respondentId)?.flag].filter(Boolean),
      affectedNames: [evt.complainant, evt.respondent].filter(Boolean),
      impact: 'mixed',
      priority: 6,
    });
  }

  // Tariff impositions
  for (const evt of events.filter(e => e.type === 'tariff_imposed')) {
    cards.push({
      headline: `TARIFF ALERT: ${evt.source} targets ${evt.target} ${evt.good || 'goods'}`,
      summary: evt.description || `New ${evt.rate ?? '?'}% tariff imposed. Affected industries brace for price increases.`,
      affectedFlags: [nationMap.get(evt.sourceId)?.flag, nationMap.get(evt.targetId)?.flag].filter(Boolean),
      affectedNames: [evt.source, evt.target].filter(Boolean),
      impact: 'negative',
      priority: 5,
    });
  }

  // GDP swing headlines
  const gdpSwings = Object.entries(nationChanges)
    .filter(([, c]) => c.gdpChange != null && Math.abs(c.gdpChange) >= 1.5)
    .sort((a, b) => Math.abs(b[1].gdpChange) - Math.abs(a[1].gdpChange));

  for (const [nationId, change] of gdpSwings.slice(0, 2)) {
    const n = nationMap.get(nationId);
    const growing = change.gdpChange >= 0;
    cards.push({
      headline: `${(change.name || nationId).toUpperCase()} ECONOMY ${growing ? 'SURGES' : 'CONTRACTS'} ${Math.abs(change.gdpChange).toFixed(1)}%`,
      summary: growing
        ? `Strong growth signals boost confidence. Key sectors outperform expectations.`
        : `Economic contraction raises alarm. Policy makers scramble to stabilize markets.`,
      affectedFlags: [n?.flag].filter(Boolean),
      affectedNames: [change.name || nationId],
      impact: growing ? 'positive' : 'negative',
      priority: 4,
    });
  }

  // Sort by priority, take top 3
  cards.sort((a, b) => b.priority - a.priority);

  // Fallbacks
  if (cards.length === 0) {
    cards.push(
      {
        headline: 'MARKETS STEADY AS LEADERS WEIGH OPTIONS',
        summary: 'A relatively quiet round as nations position for future moves. Analysts see calm before the storm.',
        affectedFlags: [],
        affectedNames: [],
        impact: 'mixed',
        priority: 1,
      },
      {
        headline: 'GLOBAL TRADE FLOWS REMAIN STABLE',
        summary: 'No major disruptions to international commerce. Supply chains hold steady this round.',
        affectedFlags: [],
        affectedNames: [],
        impact: 'positive',
        priority: 1,
      },
      {
        headline: 'ECONOMISTS FORECAST TURBULENCE AHEAD',
        summary: 'Despite current stability, analysts warn that building pressures could trigger rapid shifts next round.',
        affectedFlags: [],
        affectedNames: [],
        impact: 'mixed',
        priority: 1,
      }
    );
  }

  while (cards.length < 3) {
    cards.push({
      headline: 'SUMMIT DELIBERATIONS CONTINUE',
      summary: 'World leaders remain locked in high-stakes negotiations over the global economic order.',
      affectedFlags: [],
      affectedNames: [],
      impact: 'mixed',
      priority: 0,
    });
  }

  return cards.slice(0, 3);
}

// ---------------------------------------------------------------------------
// Scrolling Ticker Text
// ---------------------------------------------------------------------------

function buildTickerItems(roundReport, nations) {
  const items = [];
  const nationChanges = roundReport?.nationChanges ?? {};
  const nationMap = new Map((nations ?? []).map(n => [n.id, n]));

  // GDP figures for every nation
  for (const [nationId, change] of Object.entries(nationChanges)) {
    const n = nationMap.get(nationId);
    if (n && change.gdpChange != null) {
      const dir = change.gdpChange >= 0 ? '+' : '';
      items.push(`${n.flag} ${n.name} GDP ${dir}${change.gdpChange.toFixed(1)}%`);
    }
  }

  // All nations current GDP
  for (const n of nations ?? []) {
    items.push(`${n.flag} ${n.name}: $${((n.economy?.gdp ?? 0) / 1000).toFixed(1)}T`);
  }

  // Filler market lines
  items.push(
    'COMMODITY PRICES FLUCTUATING',
    'GLOBAL SHIPPING INDEX HOLDING',
    'CURRENCY MARKETS ACTIVE',
    'BOND YIELDS ADJUSTING'
  );

  return items;
}

// ---------------------------------------------------------------------------
// Impact Indicator
// ---------------------------------------------------------------------------

function impactIndicator(impact) {
  switch (impact) {
    case 'positive': return '<span class="press__impact press__impact--positive" title="Positive impact">&#x1F7E2;</span>';
    case 'negative': return '<span class="press__impact press__impact--negative" title="Negative impact">&#x1F534;</span>';
    case 'mixed':
    default:
      return '<span class="press__impact press__impact--mixed" title="Mixed impact">&#x1F7E1;</span>';
  }
}

// ---------------------------------------------------------------------------
// Main Render Function
// ---------------------------------------------------------------------------

/**
 * Render the press conference / news broadcast screen.
 *
 * @param {HTMLElement} container   — The #app root element.
 * @param {object}      roundReport — Report from the round resolution.
 */
export function renderPressConference(container, roundReport) {
  const report = roundReport ?? {};
  const round = report.round ?? 1;
  const nations = report.nations ?? [];
  const isFirstRound = round === 1;

  const headlineCards = isFirstRound ? [] : buildHeadlineCards(report, nations);
  const tickerItems = isFirstRound ? [] : buildTickerItems(report, nations);

  // Build wrapper
  const wrapper = document.createElement('div');
  wrapper.className = 'press screen';

  if (isFirstRound) {
    // --- Round 1 Special: Welcome screen ---
    wrapper.innerHTML = `
      <div class="press__data-bg"></div>
      <div class="press__broadcast">
        <!-- Breaking banner -->
        <div class="press__breaking-banner press__breaking-banner--welcome">
          <span class="press__breaking-label">LIVE</span>
          <span class="press__breaking-text">SPECIAL BROADCAST</span>
        </div>

        <!-- Welcome splash -->
        <div class="press__welcome">
          <h1 class="press__welcome-title">WELCOME TO THE<br>GLOBAL ECONOMIC SUMMIT</h1>
          <p class="press__welcome-sub">
            ${nations.length} nations. ${TOTAL_ROUNDS} rounds. The world economy in your hands.
          </p>
          <div class="press__nations-grid">
            ${nations.map((n, i) => `
              <div class="press__nation-badge" style="--badge-index: ${i};">
                <span class="press__nation-flag">${n.flag}</span>
                <span class="press__nation-name">${n.name}</span>
              </div>
            `).join('')}
          </div>
        </div>

        <!-- Continue -->
        <div class="press__footer">
          <button class="btn btn--primary btn--lg press__continue-btn" id="press-continue" disabled>
            CONTINUE
          </button>
          <div class="press__timer font-data" id="press-timer">15</div>
        </div>
      </div>
    `;
  } else {
    // --- Standard press conference ---
    wrapper.innerHTML = `
      <div class="press__data-bg"></div>
      <div class="press__broadcast">
        <!-- Breaking banner -->
        <div class="press__breaking-banner">
          <span class="press__breaking-label">BREAKING NEWS</span>
          <span class="press__breaking-text">ROUND ${round} RESULTS</span>
        </div>

        <!-- Headline cards container -->
        <div class="press__headlines" id="press-headlines">
          ${headlineCards.map((card, i) => `
            <div class="press__card" data-card-index="${i}" style="--card-index: ${i};">
              <div class="press__card-header">
                ${impactIndicator(card.impact)}
                <h2 class="press__card-headline">${card.headline}</h2>
              </div>
              <p class="press__card-summary">${card.summary}</p>
              <div class="press__card-footer">
                <div class="press__card-flags">
                  ${card.affectedFlags.map(f => `<span class="press__card-flag">${f}</span>`).join('')}
                </div>
                <div class="press__card-nations text-secondary">
                  ${card.affectedNames.join(', ')}
                </div>
              </div>
            </div>
          `).join('')}
        </div>

        <!-- Scrolling ticker -->
        <div class="press__ticker">
          <div class="press__ticker-tape" id="press-ticker-tape">
            ${tickerItems.map(t => `<span class="press__ticker-item">${t}</span>`).join('<span class="press__ticker-sep">&bull;</span>')}
            ${tickerItems.map(t => `<span class="press__ticker-item">${t}</span>`).join('<span class="press__ticker-sep">&bull;</span>')}
          </div>
        </div>

        <!-- Continue -->
        <div class="press__footer">
          <button class="btn btn--primary btn--lg press__continue-btn" id="press-continue" disabled>
            CONTINUE
          </button>
          <div class="press__timer font-data" id="press-timer">15</div>
        </div>
      </div>
    `;
  }

  container.innerHTML = '';
  container.appendChild(wrapper);

  // --- Background data grid animation ---
  const dataBg = wrapper.querySelector('.press__data-bg');
  if (dataBg) {
    let gridHTML = '';
    for (let i = 0; i < 80; i++) {
      const val = (Math.random() * 200 - 50).toFixed(1);
      const delay = (Math.random() * 8).toFixed(2);
      const dur = (4 + Math.random() * 6).toFixed(2);
      gridHTML += `<span class="press__data-cell" style="animation-delay:${delay}s; animation-duration:${dur}s;">${val}</span>`;
    }
    dataBg.innerHTML = gridHTML;
  }

  // --- Headline card animations (slam in one at a time) ---
  if (!isFirstRound) {
    const cards = wrapper.querySelectorAll('.press__card');
    cards.forEach((card, i) => {
      card.style.opacity = '0';
      card.style.transform = 'translateX(-60px) scale(0.95)';
      setTimeout(() => {
        card.style.transition = 'opacity 0.35s cubic-bezier(0.22, 1, 0.36, 1), transform 0.35s cubic-bezier(0.22, 1, 0.36, 1)';
        card.style.opacity = '1';
        card.style.transform = 'translateX(0) scale(1)';
        card.classList.add('press__card--revealed');

        // Sound cue placeholder
        emit('press:headline-reveal', { index: i, headline: headlineCards[i]?.headline });
      }, 800 + i * 1000);
    });
  }

  // --- Round 1 nation badges stagger ---
  if (isFirstRound) {
    const badges = wrapper.querySelectorAll('.press__nation-badge');
    badges.forEach((badge, i) => {
      badge.style.opacity = '0';
      badge.style.transform = 'scale(0.8)';
      setTimeout(() => {
        badge.style.transition = 'opacity 0.3s ease, transform 0.3s ease';
        badge.style.opacity = '1';
        badge.style.transform = 'scale(1)';
      }, 500 + i * 150);
    });
  }

  // --- Breaking banner flash ---
  const banner = wrapper.querySelector('.press__breaking-banner');
  if (banner) {
    banner.classList.add('press__breaking-banner--flash');
    setTimeout(() => banner.classList.remove('press__breaking-banner--flash'), 1500);
  }

  // --- Minimum read timer (15 seconds) ---
  const PRESS_DURATION = 15;
  const continueBtn = wrapper.querySelector('#press-continue');
  const timerEl = wrapper.querySelector('#press-timer');
  let remaining = PRESS_DURATION;

  const interval = setInterval(() => {
    remaining--;
    if (timerEl) timerEl.textContent = String(remaining);

    if (remaining <= 0) {
      clearInterval(interval);
      if (continueBtn) {
        continueBtn.disabled = false;
        continueBtn.classList.add('press__continue-btn--ready');
      }
      if (timerEl) timerEl.textContent = 'READY';
    }
  }, 1000);

  // Continue handler
  if (continueBtn) {
    continueBtn.addEventListener('click', () => {
      clearInterval(interval);
      emit('press:continue', { round });
    });
  }

  // --- Ticker scroll ---
  const tape = wrapper.querySelector('#press-ticker-tape');
  if (tape && tickerItems.length > 0) {
    const duration = Math.max(tickerItems.length * 3, 20);
    tape.style.animation = `tickerScroll ${duration}s linear infinite`;
  }
}

export default renderPressConference;
