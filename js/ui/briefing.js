/* ============================================================
   SUMMIT — Briefing Screen (Start of Each Round)
   Classified intelligence briefing document style.
   ============================================================ */

import { TOTAL_ROUNDS } from '../config.js';
import { emit } from '../events.js';

// ---------------------------------------------------------------------------
// Headline Generation
// ---------------------------------------------------------------------------

/**
 * Priority order: sanctions > trade wars > blocs > deals > GDP swings.
 * Generates 4-6 headlines per round. Always includes one relevant to the
 * current player.
 *
 * @param {object} roundReport
 * @param {object} playerNation
 * @returns {string[]}
 */
function generateHeadlines(roundReport, playerNation) {
  const headlines = [];
  const events = roundReport?.events ?? [];
  const nationChanges = roundReport?.nationChanges ?? {};

  // --- Sanctions headlines (highest priority) ---
  const sanctions = events.filter(e => e.type === 'sanction');
  for (const s of sanctions) {
    headlines.push(`SANCTIONS: ${s.source} imposes economic sanctions on ${s.target}`);
  }

  // --- Trade war headlines ---
  const tradeWars = events.filter(e => e.type === 'trade_war' || e.type === 'tariff_retaliation');
  for (const tw of tradeWars) {
    headlines.push(`TRADE WAR: ${tw.source} and ${tw.target} escalate tariff conflict`);
  }

  // --- Bloc formation ---
  const blocs = events.filter(e => e.type === 'bloc_formed' || e.type === 'bloc_expanded');
  for (const b of blocs) {
    const members = (b.members ?? []).join(', ');
    headlines.push(`ALLIANCE: New economic bloc formed — ${members || b.name || 'multiple nations'}`);
  }

  // --- Trade deals ---
  const deals = events.filter(e => e.type === 'deal_signed');
  for (const d of deals) {
    headlines.push(`DEAL: ${d.parties?.join(' and ') ?? 'Nations'} sign bilateral trade agreement`);
  }

  // --- GDP swings ---
  const gdpChanges = Object.entries(nationChanges)
    .filter(([, c]) => c.gdpChange != null)
    .sort((a, b) => Math.abs(b[1].gdpChange) - Math.abs(a[1].gdpChange));

  for (const [nationId, change] of gdpChanges.slice(0, 2)) {
    const dir = change.gdpChange >= 0 ? 'GROWS' : 'CONTRACTS';
    const pct = Math.abs(change.gdpChange).toFixed(1);
    headlines.push(`ECONOMY: ${change.name || nationId} GDP ${dir} by ${pct}%`);
  }

  // --- WTO complaints ---
  const wto = events.filter(e => e.type === 'wto_complaint');
  for (const w of wto) {
    headlines.push(`WTO: ${w.complainant} files trade complaint against ${w.respondent}`);
  }

  // --- Ensure at least one player-relevant headline ---
  const playerRelevant = headlines.some(
    h => playerNation && h.includes(playerNation.name)
  );
  if (!playerRelevant && playerNation) {
    const pc = nationChanges[playerNation.id];
    if (pc && pc.gdpChange != null) {
      const dir = pc.gdpChange >= 0 ? 'up' : 'down';
      headlines.unshift(
        `${playerNation.name.toUpperCase()}: Economy trends ${dir} — analysts watching closely`
      );
    } else {
      headlines.unshift(
        `${playerNation.name.toUpperCase()}: Global markets react to latest policy signals`
      );
    }
  }

  // --- Fallback if very few events ---
  if (headlines.length < 4) {
    const fillers = [
      'MARKETS: Global indices steady as summit negotiations continue',
      'DIPLOMACY: Back-channel talks intensify between major powers',
      'FORECAST: Economists predict volatile quarter ahead',
      'COMMODITIES: Energy prices fluctuate amid geopolitical tensions',
      'TRADE: Shipping volumes signal shifting trade patterns',
      'FINANCE: Currency markets adjust to new policy signals',
    ];
    let i = 0;
    while (headlines.length < 4 && i < fillers.length) {
      headlines.push(fillers[i++]);
    }
  }

  // Cap at 6
  return headlines.slice(0, 6);
}

// ---------------------------------------------------------------------------
// World State Summary
// ---------------------------------------------------------------------------

function buildWorldSummary(gameState, roundReport) {
  const round = gameState.round ?? 1;
  const nations = gameState.nations ?? [];
  const totalGdp = nations.reduce((sum, n) => sum + (n.economy?.gdp ?? 0), 0);
  const formattedGdp = (totalGdp / 1000).toFixed(1);

  const events = roundReport?.events ?? [];
  const eventCount = events.length;

  let overview;
  if (round === 1) {
    overview = `The Global Economic Summit convenes with a combined world GDP of $${formattedGdp}T. ` +
      `${nations.length} nations take their seats at the negotiating table, each with competing interests and economic leverage.`;
  } else {
    const tensionLevel = events.some(e => e.type === 'sanction' || e.type === 'trade_war')
      ? 'Tensions are running high'
      : eventCount > 3
        ? 'A flurry of diplomatic activity'
        : 'Relative calm prevails';
    overview = `${tensionLevel} as Round ${round} begins. ` +
      `Global GDP stands at $${formattedGdp}T. ` +
      (eventCount > 0
        ? `${eventCount} significant event${eventCount > 1 ? 's' : ''} reshaped the landscape last round.`
        : 'Markets await the next moves from world leaders.');
  }

  return { overview, totalGdp: formattedGdp };
}

// ---------------------------------------------------------------------------
// Key Changes
// ---------------------------------------------------------------------------

function buildKeyChanges(roundReport) {
  const changes = [];
  const events = roundReport?.events ?? [];
  const nationChanges = roundReport?.nationChanges ?? {};

  for (const evt of events) {
    switch (evt.type) {
      case 'sanction':
        changes.push({ icon: 'warn', text: `${evt.source} sanctioned ${evt.target}` });
        break;
      case 'trade_war':
      case 'tariff_retaliation':
        changes.push({ icon: 'warn', text: `Trade conflict: ${evt.source} vs ${evt.target}` });
        break;
      case 'bloc_formed':
        changes.push({ icon: 'info', text: `New bloc formed: ${evt.name || 'Unnamed Alliance'}` });
        break;
      case 'deal_signed':
        changes.push({ icon: 'positive', text: `Trade deal: ${evt.parties?.join(' & ') ?? 'Multiple nations'}` });
        break;
      case 'wto_complaint':
        changes.push({ icon: 'warn', text: `WTO complaint: ${evt.complainant} vs ${evt.respondent}` });
        break;
      case 'tariff_imposed':
        changes.push({ icon: 'negative', text: `${evt.source} imposed ${evt.rate}% tariff on ${evt.target} ${evt.good || 'goods'}` });
        break;
      default:
        if (evt.description) {
          changes.push({ icon: 'info', text: evt.description });
        }
    }
  }

  // Add significant GDP shifts
  const gdpEntries = Object.entries(nationChanges)
    .filter(([, c]) => c.gdpChange != null && Math.abs(c.gdpChange) >= 1.0)
    .sort((a, b) => Math.abs(b[1].gdpChange) - Math.abs(a[1].gdpChange));

  for (const [, change] of gdpEntries.slice(0, 3)) {
    const dir = change.gdpChange >= 0 ? '+' : '';
    changes.push({
      icon: change.gdpChange >= 0 ? 'positive' : 'negative',
      text: `${change.name}: GDP ${dir}${change.gdpChange.toFixed(1)}%`,
    });
  }

  if (changes.length === 0) {
    changes.push({ icon: 'info', text: 'No major changes — a quiet round on the world stage.' });
  }

  return changes;
}

// ---------------------------------------------------------------------------
// Player Spotlight
// ---------------------------------------------------------------------------

function buildPlayerSpotlight(gameState, playerId, roundReport) {
  const nation = (gameState.nations ?? []).find(n => n.id === playerId);
  if (!nation) {
    return { lines: ['Unable to locate your nation data.'], warnings: [], opportunities: [] };
  }

  const eco = nation.economy ?? {};
  const changes = roundReport?.nationChanges?.[playerId] ?? {};
  const lines = [];
  const warnings = [];
  const opportunities = [];

  // GDP
  const gdpStr = `$${(eco.gdp / 1000).toFixed(2)}T`;
  if (changes.gdpChange != null) {
    const dir = changes.gdpChange >= 0 ? '+' : '';
    lines.push(`GDP: ${gdpStr} (${dir}${changes.gdpChange.toFixed(1)}% from last round)`);
  } else {
    lines.push(`GDP: ${gdpStr}`);
  }

  // Treasury
  lines.push(`Treasury: $${eco.treasury ?? 0}B`);

  // Unemployment
  if (changes.unemploymentChange != null) {
    const dir = changes.unemploymentChange > 0 ? '+' : '';
    lines.push(`Unemployment: ${eco.unemployment?.toFixed(1) ?? '?'}% (${dir}${changes.unemploymentChange.toFixed(1)}pp)`);
  } else {
    lines.push(`Unemployment: ${eco.unemployment?.toFixed(1) ?? '?'}%`);
  }

  // Approval
  lines.push(`Political Approval: ${eco.politicalApproval ?? '?'}%`);

  // Warnings
  if (eco.politicalApproval != null && eco.politicalApproval < 40) {
    warnings.push('CRITICAL: Political approval dangerously low — risk of domestic crisis');
  } else if (eco.politicalApproval != null && eco.politicalApproval < 50) {
    warnings.push('WARNING: Approval below 50% — public unrest growing');
  }

  if (eco.unemployment != null && eco.unemployment > 10) {
    warnings.push('WARNING: Unemployment exceeds 10% — consider stimulus measures');
  }

  if (eco.inflation != null && eco.inflation > 7) {
    warnings.push('WARNING: Inflation running hot — monetary tightening may be needed');
  }

  if (changes.gdpChange != null && changes.gdpChange < -2) {
    warnings.push('ALERT: Significant GDP contraction detected');
  }

  // Opportunities
  if (eco.treasury != null && eco.treasury > 500) {
    opportunities.push('Strong treasury reserves — consider strategic investments');
  }

  if (changes.gdpChange != null && changes.gdpChange > 3) {
    opportunities.push('Rapid growth momentum — favorable conditions for expansion');
  }

  if (eco.currencyStrength != null && eco.currencyStrength < 40) {
    opportunities.push('Weak currency makes exports competitive — boost trade partnerships');
  }

  return { nation, lines, warnings, opportunities };
}

// ---------------------------------------------------------------------------
// Active Effects
// ---------------------------------------------------------------------------

function buildActiveEffects(gameState, playerId) {
  const effects = [];
  const nation = (gameState.nations ?? []).find(n => n.id === playerId);

  // Active trade deals involving this player
  for (const deal of gameState.tradeDeals ?? []) {
    if (deal.parties?.includes(playerId)) {
      effects.push({
        type: 'deal',
        label: `Trade deal with ${deal.parties.filter(p => p !== playerId).join(', ')}`,
        detail: deal.terms || 'Active bilateral agreement',
        remaining: deal.remainingTurns ?? null,
      });
    }
  }

  // Bloc membership
  for (const bloc of gameState.blocs ?? []) {
    if (bloc.members?.includes(playerId)) {
      effects.push({
        type: 'bloc',
        label: `Member of ${bloc.name || 'Economic Bloc'}`,
        detail: `${bloc.members.length} member nations`,
        remaining: null,
      });
    }
  }

  // WTO complaints
  for (const complaint of gameState.wtoComplaints ?? []) {
    if (complaint.complainant === playerId || complaint.respondent === playerId) {
      const role = complaint.complainant === playerId ? 'Filed by you' : 'Filed against you';
      effects.push({
        type: 'wto',
        label: `WTO Complaint — ${role}`,
        detail: complaint.description || 'Under review',
        remaining: complaint.resolutionTurns ?? null,
      });
    }
  }

  // Nation-specific active policies / timers
  if (nation?.activePolicies) {
    for (const policy of nation.activePolicies) {
      effects.push({
        type: 'policy',
        label: policy.name || 'Active Policy',
        detail: policy.description || '',
        remaining: policy.remainingTurns ?? null,
      });
    }
  }

  // J-curve effects
  if (nation?.jCurveTimers) {
    for (const timer of nation.jCurveTimers) {
      effects.push({
        type: 'jcurve',
        label: `J-Curve: ${timer.source || 'Policy adjustment'}`,
        detail: timer.description || 'Short-term pain for long-term gain',
        remaining: timer.turnsRemaining ?? null,
      });
    }
  }

  return effects;
}

// ---------------------------------------------------------------------------
// Render Helpers
// ---------------------------------------------------------------------------

function iconForChangeType(icon) {
  switch (icon) {
    case 'warn': return '<span class="briefing-icon briefing-icon--warn">!</span>';
    case 'negative': return '<span class="briefing-icon briefing-icon--negative">&#x25BC;</span>';
    case 'positive': return '<span class="briefing-icon briefing-icon--positive">&#x25B2;</span>';
    case 'info':
    default:
      return '<span class="briefing-icon briefing-icon--info">&#x25C6;</span>';
  }
}

function effectTypeIcon(type) {
  switch (type) {
    case 'deal': return '&#x1F91D;';
    case 'bloc': return '&#x1F3DB;';
    case 'wto': return '&#x2696;';
    case 'policy': return '&#x1F4DC;';
    case 'jcurve': return '&#x1F4C9;';
    default: return '&#x25CF;';
  }
}

// ---------------------------------------------------------------------------
// Scenario Section Helpers
// ---------------------------------------------------------------------------

/**
 * Return a color string for an urgency level badge.
 * @param {string} level — "low" | "medium" | "high" | "critical"
 * @returns {string}
 */
function urgencyColor(level) {
  switch (level) {
    case 'critical': return '#ef4444';
    case 'high':     return '#f97316';
    case 'medium':   return '#f59e0b';
    case 'low':
    default:         return '#22c55e';
  }
}

/**
 * Build the HTML for the scenario section inserted after the world-state summary.
 * @param {object} scenario
 * @returns {string}
 */
function buildScenarioSection(scenario) {
  if (!scenario) return '';

  const urgency = scenario.urgencyLevel || 'low';
  const urgColor = urgencyColor(urgency);

  // IB concept tags
  const conceptTags = (scenario.ibConcepts || [])
    .map(c => `<span class="briefing__concept-tag">${c.replace(/_/g, ' ')}</span>`)
    .join('');

  // Featured action tags
  const actionTags = (scenario.featuredActions || [])
    .map(a => `<span class="briefing__featured-action-tag">${a.replace(/_/g, ' ')}</span>`)
    .join('');

  // Background text — split on double newlines into paragraphs
  const paragraphs = (scenario.backgroundText || '')
    .split(/\n\n+/)
    .filter(p => p.trim().length > 0)
    .map(p => `<p class="briefing__scenario-para">${p.trim()}</p>`)
    .join('');

  return `
    <div class="briefing__scenario-block">
      <div class="briefing__scenario-header">
        <div class="briefing__scenario-title-row">
          <h2 class="briefing__scenario-title">${scenario.title || ''}</h2>
          <span class="briefing__urgency-badge" style="background-color: ${urgColor}20; color: ${urgColor}; border-color: ${urgColor}40;">
            ${urgency.toUpperCase()}
          </span>
        </div>
        ${scenario.subtitle ? `<p class="briefing__scenario-subtitle">${scenario.subtitle}</p>` : ''}
      </div>
      <div class="briefing__scenario-body">
        ${paragraphs}
      </div>
      ${conceptTags ? `
        <div class="briefing__scenario-meta">
          <span class="briefing__scenario-meta-label">IB Concepts:</span>
          <div class="briefing__concept-tags">${conceptTags}</div>
        </div>
      ` : ''}
      ${actionTags ? `
        <div class="briefing__scenario-meta">
          <span class="briefing__scenario-meta-label">Featured Actions:</span>
          <div class="briefing__featured-action-tags">${actionTags}</div>
        </div>
      ` : ''}
    </div>
  `;
}

// ---------------------------------------------------------------------------
// Main Render Function
// ---------------------------------------------------------------------------

/**
 * Render the classified briefing screen.
 *
 * @param {HTMLElement} container — The #app root element.
 * @param {object} gameState     — Full game state snapshot.
 * @param {string} playerId      — Current player's nation ID.
 * @param {object} roundReport   — Report from the previous round resolution.
 * @param {object} [scenario]    — The scenario for this round (optional).
 */
export function renderBriefing(container, gameState, playerId, roundReport, scenario) {
  const round = gameState.round ?? 1;
  const isFirstRound = round === 1;
  const report = roundReport ?? {};

  // Gather data
  const { overview, totalGdp } = buildWorldSummary(gameState, report);
  const headlines = generateHeadlines(report, (gameState.nations ?? []).find(n => n.id === playerId));
  const keyChanges = isFirstRound ? [] : buildKeyChanges(report);
  const spotlight = buildPlayerSpotlight(gameState, playerId, report);
  const activeEffects = buildActiveEffects(gameState, playerId);

  // Build HTML
  const wrapper = document.createElement('div');
  wrapper.className = 'briefing screen';

  // ── Scenario top banner (always rendered, no animation delay) ──────────
  const urgency = scenario?.urgencyLevel || null;
  const urgColor = urgency ? urgencyColor(urgency) : null;
  const conceptTags = (scenario?.ibConcepts || [])
    .map(c => `<span class="briefing__concept-tag">${c.replace(/_/g, ' ')}</span>`)
    .join('');
  const actionTags = (scenario?.featuredActions || [])
    .map(a => `<span class="briefing__featured-action-tag">${a.replace(/_/g, ' ')}</span>`)
    .join('');

  const scenarioBannerHtml = scenario ? `
    <div class="briefing__scenario-banner">
      <div class="briefing__scenario-banner-inner">
        <div class="briefing__scenario-banner-left">
          <div class="briefing__scenario-banner-round">ROUND ${round} SCENARIO</div>
          <h2 class="briefing__scenario-banner-title">${scenario.title}</h2>
          ${scenario.subtitle ? `<p class="briefing__scenario-banner-sub">${scenario.subtitle}</p>` : ''}
        </div>
        <div class="briefing__scenario-banner-right">
          <span class="briefing__urgency-badge" style="background:${urgColor}22;color:${urgColor};border-color:${urgColor}55;">
            ${urgency.toUpperCase()} URGENCY
          </span>
          ${conceptTags ? `<div class="briefing__concept-tags" style="margin-top:var(--space-sm);">${conceptTags}</div>` : ''}
          ${actionTags ? `<div class="briefing__featured-action-tags" style="margin-top:var(--space-xs);">${actionTags}</div>` : ''}
        </div>
      </div>
      ${scenario.backgroundText ? `
        <div class="briefing__scenario-banner-body">
          ${scenario.backgroundText.split(/\n\n+/).filter(p => p.trim()).slice(0, 2)
            .map(p => `<p class="briefing__scenario-para">${p.trim()}</p>`).join('')}
        </div>
      ` : ''}
    </div>
  ` : `
    <div class="briefing__scenario-banner briefing__scenario-banner--empty">
      <div class="briefing__scenario-banner-inner">
        <div class="briefing__scenario-banner-left">
          <div class="briefing__scenario-banner-round">ROUND ${round} SCENARIO</div>
          <h2 class="briefing__scenario-banner-title">Standard Negotiations</h2>
          <p class="briefing__scenario-banner-sub">No special scenario active this round. Pursue your nation's strategic interests.</p>
        </div>
      </div>
    </div>
  `;

  wrapper.innerHTML = `
    ${scenarioBannerHtml}

    <div class="briefing__document">
      <!-- Classification header -->
      <div class="briefing__header briefing-section" style="--section-index: 0;">
        <div class="briefing__stamp">CLASSIFIED</div>
        <h1 class="briefing__title">ROUND ${round} BRIEFING</h1>
        <div class="briefing__subtitle">
          GLOBAL ECONOMIC SUMMIT &mdash; INTELLIGENCE REPORT
        </div>
        <div class="briefing__meta">
          <span class="font-data">ROUND ${round} OF ${TOTAL_ROUNDS}</span>
          <span class="briefing__divider">&bull;</span>
          <span class="font-data">GLOBAL GDP: $${totalGdp}T</span>
          <span class="briefing__divider">&bull;</span>
          <span class="font-data">${headlines.length} HEADLINES</span>
        </div>
      </div>

      <!-- Headlines ticker -->
      <div class="briefing__headlines briefing-section" style="--section-index: 1;">
        <div class="briefing__headlines-tape">
          ${headlines.map(h => `<span class="briefing__headline-item">${h}</span>`).join('<span class="briefing__headline-sep">&mdash;</span>')}
        </div>
      </div>

      <!-- Section 1: World State Summary -->
      <div class="briefing__section briefing-section" style="--section-index: 2;">
        <div class="briefing__section-label">SECTION I</div>
        <h2 class="briefing__section-title">World State Summary</h2>
        <p class="briefing__overview">${overview}</p>
      </div>

      <!-- Section 2: Key Changes -->
      ${!isFirstRound ? `
      <div class="briefing__section briefing-section" style="--section-index: 3;">
        <div class="briefing__section-label">SECTION II</div>
        <h2 class="briefing__section-title">Key Changes from Last Round</h2>
        <ul class="briefing__changes-list">
          ${keyChanges.map(c => `
            <li class="briefing__change-item">
              ${iconForChangeType(c.icon)}
              <span>${c.text}</span>
            </li>
          `).join('')}
        </ul>
      </div>
      ` : ''}

      <!-- Section 3: Your Nation Spotlight -->
      <div class="briefing__section briefing-section" style="--section-index: ${isFirstRound ? 3 : 4};">
        <div class="briefing__section-label">SECTION ${isFirstRound ? 'II' : 'III'}</div>
        <h2 class="briefing__section-title">
          ${spotlight.nation ? `${spotlight.nation.flag} ${spotlight.nation.name} Spotlight` : 'Your Nation Spotlight'}
        </h2>
        <div class="briefing__spotlight-grid">
          ${spotlight.lines.map(l => `<div class="briefing__stat-line font-data">${l}</div>`).join('')}
        </div>
        ${spotlight.warnings.length > 0 ? `
          <div class="briefing__warnings">
            ${spotlight.warnings.map(w => `
              <div class="briefing__warning-item">${w}</div>
            `).join('')}
          </div>
        ` : ''}
        ${spotlight.opportunities.length > 0 ? `
          <div class="briefing__opportunities">
            ${spotlight.opportunities.map(o => `
              <div class="briefing__opportunity-item">${o}</div>
            `).join('')}
          </div>
        ` : ''}
      </div>

      <!-- Section 4: Active Effects -->
      ${activeEffects.length > 0 ? `
      <div class="briefing__section briefing-section" style="--section-index: ${isFirstRound ? 4 : 5};">
        <div class="briefing__section-label">SECTION ${isFirstRound ? 'III' : 'IV'}</div>
        <h2 class="briefing__section-title">Active Effects</h2>
        <div class="briefing__effects-list">
          ${activeEffects.map(eff => `
            <div class="briefing__effect-card briefing__effect-card--${eff.type}">
              <span class="briefing__effect-icon">${effectTypeIcon(eff.type)}</span>
              <div class="briefing__effect-body">
                <div class="briefing__effect-label">${eff.label}</div>
                <div class="briefing__effect-detail">${eff.detail}</div>
              </div>
              ${eff.remaining != null ? `
                <div class="briefing__effect-timer font-data">${eff.remaining} turn${eff.remaining !== 1 ? 's' : ''}</div>
              ` : ''}
            </div>
          `).join('')}
        </div>
      </div>
      ` : ''}

      <!-- Continue button -->
      <div class="briefing__footer briefing-section" style="--section-index: ${isFirstRound ? 5 : 6};">
        <button class="btn btn--primary btn--lg briefing__continue-btn" id="briefing-continue" disabled>
          CONTINUE
        </button>
        <div class="briefing__timer font-data" id="briefing-timer">30</div>
      </div>
    </div>
  `;

  container.innerHTML = '';
  container.appendChild(wrapper);

  // --- Animations: sections fade in with stagger ---
  const sections = wrapper.querySelectorAll('.briefing-section');
  sections.forEach((section, i) => {
    section.style.opacity = '0';
    section.style.transform = 'translateY(16px)';
    setTimeout(() => {
      section.style.transition = 'opacity 0.4s ease, transform 0.4s ease';
      section.style.opacity = '1';
      section.style.transform = 'translateY(0)';
    }, 300 + i * 300);
  });

  // --- Minimum read timer (30 seconds) ---
  const BRIEFING_DURATION = 30;
  const continueBtn = wrapper.querySelector('#briefing-continue');
  const timerEl = wrapper.querySelector('#briefing-timer');
  let remaining = BRIEFING_DURATION;

  const interval = setInterval(() => {
    remaining--;
    if (timerEl) timerEl.textContent = String(remaining);

    if (remaining <= 0) {
      clearInterval(interval);
      if (continueBtn) {
        continueBtn.disabled = false;
        continueBtn.classList.add('briefing__continue-btn--ready');
      }
      if (timerEl) timerEl.textContent = 'READY';
    }
  }, 1000);

  // Continue handler
  if (continueBtn) {
    continueBtn.addEventListener('click', () => {
      clearInterval(interval);
      emit('briefing:continue', { round });
    });
  }

  // Headlines ticker scroll
  const tape = wrapper.querySelector('.briefing__headlines-tape');
  if (tape) {
    tape.style.animation = `tickerScroll ${Math.max(headlines.length * 4, 16)}s linear infinite`;
  }
}

export default renderBriefing;
