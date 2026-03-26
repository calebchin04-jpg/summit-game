/* ============================================================
   SUMMIT — Resolution Definitions & Impact Engine
   ============================================================
   Each resolution represents a global policy that all 10 nations
   vote on during the RESOLUTION phase.  Effects last 3 rounds
   and are calculated per-nation so players see exact impacts.
   ============================================================ */

import { nations, getNationById } from '../data/nations.js';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Clamp a number between min and max. */
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

/** Format a dollar value in billions for display. */
export function fmtB(v) {
  const abs = Math.abs(v);
  const sign = v >= 0 ? '+' : '-';
  if (abs >= 1000) return `${sign}$${(abs / 1000).toFixed(1)}T`;
  if (abs >= 1) return `${sign}$${abs.toFixed(1)}B`;
  return `${sign}$${(abs * 1000).toFixed(0)}M`;
}

/** Format a percentage for display. */
export function fmtPct(v) {
  const sign = v >= 0 ? '+' : '';
  return `${sign}${v.toFixed(1)}%`;
}

// ---------------------------------------------------------------------------
// Nation classification helpers (used by resolution logic)
// ---------------------------------------------------------------------------

const ADVANCED_NATIONS = [
  'united_republic', 'europa_alliance', 'nihon_state', 'norseland',
];

const DEVELOPING_NATIONS = [
  'bharat_republic', 'amazonia', 'afria_union',
];

const ENERGY_EXPORTERS = [
  'petro_gulf', 'norseland', 'southern_cross',
];

const HIGH_EMISSION_NATIONS = [
  'peoples_federation', 'petro_gulf', 'united_republic', 'southern_cross',
];

const GREEN_TECH_LEADERS = [
  'norseland', 'europa_alliance', 'nihon_state',
];

const MANUFACTURING_HEAVY = [
  'peoples_federation', 'nihon_state', 'europa_alliance',
];

function isAdvanced(id) { return ADVANCED_NATIONS.includes(id); }
function isDeveloping(id) { return DEVELOPING_NATIONS.includes(id); }
function isEnergyExporter(id) { return ENERGY_EXPORTERS.includes(id); }
function isHighEmission(id) { return HIGH_EMISSION_NATIONS.includes(id); }
function isGreenTechLeader(id) { return GREEN_TECH_LEADERS.includes(id); }
function isManufacturingHeavy(id) { return MANUFACTURING_HEAVY.includes(id); }

// ---------------------------------------------------------------------------
// Per-nation impact calculator
// ---------------------------------------------------------------------------

/**
 * Calculate the impact of a resolution on a specific nation.
 * Returns an object with human-readable effects and numeric deltas.
 *
 * @param {object} resolution   — One of the RESOLUTIONS entries.
 * @param {string} nationId     — Nation ID.
 * @param {string} vote         — 'yes' | 'no' | 'abstain'
 * @param {object} [gameState]  — Current game state (optional, for dynamic calc).
 * @returns {object} impact — { gdpDelta, tradeDelta, approvalDelta, summary[] }
 */
export function calculateImpact(resolution, nationId, vote, gameState) {
  const nation = gameState
    ? gameState.nations.find(n => n.id === nationId) || getNationById(nationId)
    : getNationById(nationId);

  if (!nation) {
    return { gdpDelta: 0, tradeDelta: 0, approvalDelta: 0, summary: ['Unknown nation'] };
  }

  return resolution.calculateImpact(nation, vote, gameState);
}

// ---------------------------------------------------------------------------
// Resolution Definitions
// ---------------------------------------------------------------------------

export const RESOLUTIONS = [

  // =========================================================================
  // 1. GLOBAL TARIFF REDUCTION
  // =========================================================================
  {
    id: 'global_tariff_reduction',
    name: 'Global Tariff Reduction',
    description:
      'All participating nations agree to a 30% across-the-board reduction in import tariffs. '
      + 'This promotes free trade and lowers consumer prices, but exposes protected domestic '
      + 'industries to foreign competition.',
    category: 'trade',
    duration: 3,
    favouredBy: ['peoples_federation', 'nihon_state', 'europa_alliance', 'southern_cross'],
    opposedBy: ['amazonia', 'afria_union', 'bharat_republic'],

    effects: {
      onYesVoters: 'Trade volume +15%, domestic industry competitiveness -8%, consumer prices -5%',
      onNoVoters: 'Excluded from tariff cuts — trade partners shift to YES-voters',
      global: 'Global trade volume increases 10%, commodity prices stabilize',
    },

    calculateImpact(nation, vote, _gameState) {
      const gdp = nation.economy.gdp;
      const exports = nation.exports.total;
      const imports = nation.imports.total;
      const tradeOpenness = (exports + imports) / gdp;

      if (vote === 'yes') {
        // More open economies benefit more
        const tradeGain = exports * 0.15;
        const industryLoss = gdp * 0.008 * (1 - tradeOpenness);
        const gdpDelta = (tradeGain - industryLoss) / gdp * 100;
        const tradeDelta = tradeGain;
        // Protected industries hurt → domestic backlash for protectionist nations
        const hasProtectedIndustry = isDeveloping(nation.id) || nation.id === 'amazonia';
        const approvalDelta = hasProtectedIndustry ? -4 : 2;

        return {
          gdpDelta: +gdpDelta.toFixed(2),
          tradeDelta: +tradeDelta.toFixed(1),
          approvalDelta,
          summary: [
            `Exports increase by ~${fmtB(tradeGain)}`,
            `Consumer prices fall ~5%`,
            hasProtectedIndustry
              ? 'Domestic industries face stiffer competition (-8% competitiveness)'
              : 'Competitive industries gain market access',
            `Net GDP impact: ${fmtPct(gdpDelta)}`,
          ],
        };
      }

      if (vote === 'no') {
        // Trade partners divert to YES-voters
        const tradeLoss = exports * 0.05;
        const gdpDelta = -(tradeLoss / gdp) * 100;
        return {
          gdpDelta: +gdpDelta.toFixed(2),
          tradeDelta: -tradeLoss,
          approvalDelta: isDeveloping(nation.id) ? 2 : -1,
          summary: [
            'Excluded from tariff reduction network',
            `Trade partners may divert ${fmtB(tradeLoss)} to participating nations`,
            'Domestic industries remain protected',
            `Net GDP impact: ${fmtPct(gdpDelta)}`,
          ],
        };
      }

      // Abstain
      return {
        gdpDelta: 0,
        tradeDelta: 0,
        approvalDelta: 0,
        summary: ['No direct effect — but miss out on trade expansion benefits'],
      };
    },

    estimateVotes(gameState) {
      return estimateVotesGeneric(this, gameState);
    },
  },

  // =========================================================================
  // 2. CLIMATE TRADE RULES
  // =========================================================================
  {
    id: 'climate_trade_rules',
    name: 'Climate Trade Rules',
    description:
      'Establish a carbon border adjustment mechanism: imports from high-emission nations '
      + 'face a carbon tax of 12% on energy-intensive goods. Revenue funds green transition programs.',
    category: 'environment',
    duration: 3,
    favouredBy: ['norseland', 'europa_alliance', 'nihon_state'],
    opposedBy: ['petro_gulf', 'peoples_federation', 'southern_cross'],

    effects: {
      onYesVoters: 'Green-tech industries +12% output, energy import costs +8%',
      onNoVoters: 'Exports to YES-bloc taxed at 12% carbon rate',
      global: 'Global emissions trend down, energy prices shift to renewables',
    },

    calculateImpact(nation, vote, _gameState) {
      const gdp = nation.economy.gdp;
      const energyExports = nation.exports.byGood.energy || 0;
      const isHighEmit = isHighEmission(nation.id);
      const isGreen = isGreenTechLeader(nation.id);

      if (vote === 'yes') {
        const greenBonus = isGreen ? gdp * 0.012 : gdp * 0.003;
        const carbonCost = isHighEmit ? energyExports * 0.12 : 0;
        const net = greenBonus - carbonCost;
        const gdpDelta = (net / gdp) * 100;

        return {
          gdpDelta: +gdpDelta.toFixed(2),
          tradeDelta: +(greenBonus - carbonCost).toFixed(1),
          approvalDelta: isGreen ? 5 : (isHighEmit ? -3 : 1),
          summary: [
            isGreen
              ? `Green-tech sector booms: ${fmtB(greenBonus)} new output`
              : `Modest green-tech stimulus: ${fmtB(greenBonus)}`,
            isHighEmit
              ? `Carbon tax on energy exports costs ${fmtB(carbonCost)}`
              : 'Minimal carbon tax exposure',
            `Net GDP impact: ${fmtPct(gdpDelta)}`,
          ],
        };
      }

      if (vote === 'no') {
        // Exports to YES-bloc get carbon-taxed
        const taxedExports = energyExports * 0.6; // ~60% goes to YES nations
        const taxHit = taxedExports * 0.12;
        const gdpDelta = -(taxHit / gdp) * 100;

        return {
          gdpDelta: +gdpDelta.toFixed(2),
          tradeDelta: -taxHit,
          approvalDelta: isEnergyExporter(nation.id) ? 3 : 0,
          summary: [
            `Energy exports to participating nations taxed: -${fmtB(taxHit)}`,
            'Domestic industries avoid green transition costs',
            isEnergyExporter(nation.id) ? 'Fossil fuel base approves resistance' : '',
            `Net GDP impact: ${fmtPct(gdpDelta)}`,
          ].filter(Boolean),
        };
      }

      return {
        gdpDelta: 0, tradeDelta: 0, approvalDelta: 0,
        summary: ['No direct effect — carbon border tax still applies to your exports to YES-voters'],
      };
    },

    estimateVotes(gameState) {
      return estimateVotesGeneric(this, gameState);
    },
  },

  // =========================================================================
  // 3. TECHNOLOGY TRANSFER AGREEMENT
  // =========================================================================
  {
    id: 'technology_transfer',
    name: 'Technology Transfer Agreement',
    description:
      'Advanced economies agree to share intellectual property and industrial know-how with '
      + 'developing nations at reduced licensing rates. Costs IP holders in the short term, '
      + 'but builds long-term trade partners.',
    category: 'development',
    duration: 3,
    favouredBy: ['bharat_republic', 'afria_union', 'amazonia'],
    opposedBy: ['united_republic', 'nihon_state', 'europa_alliance'],

    effects: {
      onYesVoters: 'Developing: +18% industrial competitiveness. Advanced: -3% IP revenue, +8% export markets long-term',
      onNoVoters: 'Advanced nations that refuse lose goodwill; developing that refuse miss out on tech gains',
      global: 'Global productivity rises, income gap narrows',
    },

    calculateImpact(nation, vote, _gameState) {
      const gdp = nation.economy.gdp;
      const isAdv = isAdvanced(nation.id);
      const isDev = isDeveloping(nation.id);

      if (vote === 'yes') {
        if (isDev) {
          const techGain = gdp * 0.025;
          const gdpDelta = (techGain / gdp) * 100;
          return {
            gdpDelta: +gdpDelta.toFixed(2),
            tradeDelta: +techGain.toFixed(1),
            approvalDelta: 6,
            summary: [
              `Industrial competitiveness jumps +18%`,
              `New tech-enabled output: ${fmtB(techGain)}`,
              'Workforce upskilling boosts long-term growth',
              `Net GDP impact: ${fmtPct(gdpDelta)}`,
            ],
          };
        }
        if (isAdv) {
          const ipLoss = gdp * 0.008;
          const futureMarkets = gdp * 0.004;
          const net = futureMarkets - ipLoss;
          const gdpDelta = (net / gdp) * 100;
          return {
            gdpDelta: +gdpDelta.toFixed(2),
            tradeDelta: +net.toFixed(1),
            approvalDelta: -2,
            summary: [
              `IP licensing revenue falls: -${fmtB(ipLoss)}`,
              `Developing markets open up: ${fmtB(futureMarkets)} potential`,
              'Domestic tech firms oppose forced sharing',
              `Net GDP impact: ${fmtPct(gdpDelta)}`,
            ],
          };
        }
        // Mid-tier nations
        const modest = gdp * 0.003;
        return {
          gdpDelta: +((modest / gdp) * 100).toFixed(2),
          tradeDelta: +modest.toFixed(1),
          approvalDelta: 1,
          summary: [
            'Moderate technology access improvement',
            `Productivity gain: ${fmtB(modest)}`,
            `Net GDP impact: ${fmtPct((modest / gdp) * 100)}`,
          ],
        };
      }

      if (vote === 'no') {
        if (isAdv) {
          return {
            gdpDelta: 0,
            tradeDelta: 0,
            approvalDelta: -3,
            summary: [
              'IP revenue protected',
              'Diplomatic reputation suffers — developing nations resent refusal',
              'May face retaliatory trade restrictions',
            ],
          };
        }
        return {
          gdpDelta: 0,
          tradeDelta: 0,
          approvalDelta: -1,
          summary: ['Miss out on technology gains', 'Industrial competitiveness remains stagnant'],
        };
      }

      return {
        gdpDelta: 0, tradeDelta: 0, approvalDelta: 0,
        summary: ['No direct effect — technology sharing proceeds without your participation'],
      };
    },

    estimateVotes(gameState) {
      return estimateVotesGeneric(this, gameState);
    },
  },

  // =========================================================================
  // 4. CURRENCY STABILITY PACT
  // =========================================================================
  {
    id: 'currency_stability_pact',
    name: 'Currency Stability Pact',
    description:
      'Signatories pledge not to competitively devalue their currency for 3 rounds. '
      + 'Central banks coordinate to keep exchange rates within a 5% band. '
      + 'Violators face automatic sanctions from all signatories.',
    category: 'finance',
    duration: 3,
    favouredBy: ['united_republic', 'europa_alliance', 'norseland'],
    opposedBy: ['peoples_federation', 'bharat_republic', 'amazonia'],

    effects: {
      onYesVoters: 'Currency locked — no devaluation action for 3 rounds. Trade predictability +20%',
      onNoVoters: 'Free to devalue, but signatories may impose currency manipulation penalties',
      global: 'Exchange rate volatility drops 40%, foreign investment rises',
    },

    calculateImpact(nation, vote, _gameState) {
      const gdp = nation.economy.gdp;
      const currStr = nation.economy.currencyStrength;
      const hasWeakCurrency = currStr < 50;
      const hasStrongCurrency = currStr >= 75;

      if (vote === 'yes') {
        const stabilityBonus = gdp * 0.006;
        const devalCost = hasWeakCurrency ? gdp * 0.012 : 0; // losing deval tool hurts weak currencies
        const net = stabilityBonus - devalCost;
        const gdpDelta = (net / gdp) * 100;

        return {
          gdpDelta: +gdpDelta.toFixed(2),
          tradeDelta: +stabilityBonus.toFixed(1),
          approvalDelta: hasStrongCurrency ? 3 : (hasWeakCurrency ? -4 : 1),
          summary: [
            `Trade predictability bonus: ${fmtB(stabilityBonus)}`,
            'Currency devaluation action LOCKED for 3 rounds',
            hasWeakCurrency
              ? `Losing devaluation tool costs ~${fmtB(devalCost)} in export competitiveness`
              : 'Strong currency benefits from stability',
            `Foreign investment attracted by stability`,
            `Net GDP impact: ${fmtPct(gdpDelta)}`,
          ],
        };
      }

      if (vote === 'no') {
        const penalty = hasWeakCurrency ? 0 : gdp * 0.003;
        const gdpDelta = -(penalty / gdp) * 100;
        return {
          gdpDelta: +gdpDelta.toFixed(2),
          tradeDelta: -penalty,
          approvalDelta: hasWeakCurrency ? 2 : -2,
          summary: [
            'Free to use competitive devaluation',
            penalty > 0 ? `Signatories may impose currency manipulation penalties: -${fmtB(penalty)}` : '',
            'Foreign investors wary of currency instability',
            `Net GDP impact: ${fmtPct(gdpDelta)}`,
          ].filter(Boolean),
        };
      }

      return {
        gdpDelta: 0, tradeDelta: 0, approvalDelta: 0,
        summary: ['No commitment — currency policy remains unchanged'],
      };
    },

    estimateVotes(gameState) {
      return estimateVotesGeneric(this, gameState);
    },
  },

  // =========================================================================
  // 5. EMERGENCY AID PACKAGE
  // =========================================================================
  {
    id: 'emergency_aid_package',
    name: 'Emergency Aid Package',
    description:
      'All nations contribute 0.5% of GDP to a global crisis fund. The fund is distributed '
      + 'to nations experiencing economic emergencies (GDP decline >3%, unemployment >12%, etc.). '
      + 'A show of global solidarity — but costly for wealthy nations.',
    category: 'humanitarian',
    duration: 3,
    favouredBy: ['afria_union', 'bharat_republic', 'amazonia', 'norseland'],
    opposedBy: ['united_republic', 'petro_gulf'],

    effects: {
      onYesVoters: 'Contribute 0.5% GDP; eligible for crisis payouts. Approval +5 in developing nations',
      onNoVoters: 'No contribution but ineligible for crisis fund. Diplomatic reputation -4',
      global: 'Safety net reduces severity of economic crises for all',
    },

    calculateImpact(nation, vote, _gameState) {
      const gdp = nation.economy.gdp;
      const contribution = gdp * 0.005;
      const isDev = isDeveloping(nation.id);
      const isInCrisis = nation.economy.unemployment > 10 || nation.economy.gdpGrowthRate < 1;

      if (vote === 'yes') {
        const payout = isInCrisis ? contribution * 3 : 0; // crisis nations get ~3x back
        const net = payout - contribution;
        const gdpDelta = (net / gdp) * 100;

        return {
          gdpDelta: +gdpDelta.toFixed(2),
          tradeDelta: +net.toFixed(1),
          approvalDelta: isDev ? 6 : 3,
          summary: [
            `Contribute ${fmtB(contribution)} to crisis fund (0.5% GDP)`,
            isInCrisis
              ? `Eligible for crisis payout: ~${fmtB(payout)}`
              : 'Not currently eligible for crisis payout',
            'Global solidarity boosts diplomatic standing',
            `Net GDP impact: ${fmtPct(gdpDelta)}`,
          ],
        };
      }

      if (vote === 'no') {
        return {
          gdpDelta: 0,
          tradeDelta: 0,
          approvalDelta: isDev ? -2 : -4,
          summary: [
            'No contribution required',
            'Ineligible for any crisis fund payouts',
            'Diplomatic reputation takes a hit',
            isDev ? 'Other developing nations disappointed' : 'Seen as ungenerous by global community',
          ],
        };
      }

      return {
        gdpDelta: 0, tradeDelta: 0, approvalDelta: -1,
        summary: ['Abstaining — no contribution, no eligibility, mild diplomatic penalty'],
      };
    },

    estimateVotes(gameState) {
      return estimateVotesGeneric(this, gameState);
    },
  },

  // =========================================================================
  // 6. ANTI-DUMPING FRAMEWORK
  // =========================================================================
  {
    id: 'anti_dumping_framework',
    name: 'Anti-Dumping Framework',
    description:
      'Strict rules against exporting goods below production cost. Nations found dumping '
      + 'face automatic countervailing duties of 25%. Investigations are binding and enforced '
      + 'by a multilateral trade panel.',
    category: 'trade',
    duration: 3,
    favouredBy: ['united_republic', 'europa_alliance', 'amazonia', 'afria_union'],
    opposedBy: ['peoples_federation', 'nihon_state', 'petro_gulf'],

    effects: {
      onYesVoters: 'Protected from dumping — domestic industry +10%. But cheap imports dry up (+6% consumer prices)',
      onNoVoters: 'Can still export below cost, but face 25% countervailing duties from YES-bloc',
      global: 'Global trade becomes more "fair" but less free; prices rise',
    },

    calculateImpact(nation, vote, _gameState) {
      const gdp = nation.economy.gdp;
      const mfgExports = (nation.exports.byGood.manufacturing || 0)
        + (nation.exports.byGood.consumer_goods || 0);
      const isMfgHeavy = isManufacturingHeavy(nation.id);
      const mfgOutput = nation.industries.find(i => i.id === 'manufacturing');
      const mfgValue = mfgOutput ? mfgOutput.output : 0;

      if (vote === 'yes') {
        const industryBoost = mfgValue * 0.10;
        const priceIncrease = gdp * 0.003; // higher consumer prices
        const net = industryBoost - priceIncrease;
        const gdpDelta = (net / gdp) * 100;

        return {
          gdpDelta: +gdpDelta.toFixed(2),
          tradeDelta: +industryBoost.toFixed(1),
          approvalDelta: mfgValue > 500 ? 3 : -1,
          summary: [
            `Domestic manufacturing protected: +${fmtB(industryBoost)}`,
            `Consumer prices rise ~6%: -${fmtB(priceIncrease)}`,
            'Foreign dumped goods blocked at the border',
            `Net GDP impact: ${fmtPct(gdpDelta)}`,
          ],
        };
      }

      if (vote === 'no') {
        const dutyHit = mfgExports * 0.25 * 0.6; // 25% duties on ~60% of exports going to YES-bloc
        const gdpDelta = -(dutyHit / gdp) * 100;

        return {
          gdpDelta: +gdpDelta.toFixed(2),
          tradeDelta: -dutyHit,
          approvalDelta: isMfgHeavy ? 2 : 0,
          summary: [
            'Free to export at any price',
            dutyHit > 0
              ? `But YES-bloc imposes 25% countervailing duties: -${fmtB(dutyHit)}`
              : 'Minimal export exposure to countervailing duties',
            isMfgHeavy ? 'Manufacturing lobby supports competitive pricing freedom' : '',
            `Net GDP impact: ${fmtPct(gdpDelta)}`,
          ].filter(Boolean),
        };
      }

      return {
        gdpDelta: 0, tradeDelta: 0, approvalDelta: 0,
        summary: ['No protection from dumping, but no countervailing duties on your exports'],
      };
    },

    estimateVotes(gameState) {
      return estimateVotesGeneric(this, gameState);
    },
  },
];

// ---------------------------------------------------------------------------
// Generic AI Vote Estimator
// ---------------------------------------------------------------------------

/**
 * Predict how each nation will vote on a resolution.
 *
 * AI utility = gdpImpact × 0.4 + approvalImpact × 0.3 + allianceAlignment × 0.3
 *   - YES if utility > 0.2
 *   - NO  if utility < -0.2
 *   - LEAN YES / LEAN NO / UNDECIDED otherwise (influenced by negotiations)
 *
 * @param {object} resolution — A resolution definition.
 * @param {object} [gameState] — Current game state.
 * @returns {object[]} — Array of { nationId, stance, utility, vote? }
 */
function estimateVotesGeneric(resolution, gameState) {
  const nationList = gameState?.nations?.length
    ? gameState.nations
    : nations;

  return nationList.map(nation => {
    const nId = nation.id;

    // Calculate impact if they vote YES
    const yesImpact = resolution.calculateImpact(nation, 'yes', gameState);
    const noImpact = resolution.calculateImpact(nation, 'no', gameState);

    // Normalize GDP impact to [-1, 1] range (±5% GDP = ±1)
    const gdpScore = clamp(yesImpact.gdpDelta / 5, -1, 1);

    // Normalize approval impact to [-1, 1] range (±10 = ±1)
    const approvalScore = clamp(yesImpact.approvalDelta / 10, -1, 1);

    // Alliance alignment: +1 if favoured, -1 if opposed, 0 otherwise
    let allianceScore = 0;
    if (resolution.favouredBy.includes(nId)) allianceScore = 0.6;
    if (resolution.opposedBy.includes(nId)) allianceScore = -0.6;

    // Factor in active alliances from game state
    if (gameState?.blocs) {
      for (const bloc of gameState.blocs) {
        if (!bloc.members?.includes(nId)) continue;
        // Check if alliance partners favour/oppose
        for (const memberId of bloc.members) {
          if (memberId === nId) continue;
          if (resolution.favouredBy.includes(memberId)) allianceScore += 0.1;
          if (resolution.opposedBy.includes(memberId)) allianceScore -= 0.1;
        }
      }
      allianceScore = clamp(allianceScore, -1, 1);
    }

    const utility = gdpScore * 0.4 + approvalScore * 0.3 + allianceScore * 0.3;

    let stance;
    if (utility > 0.2) stance = 'yes';
    else if (utility < -0.2) stance = 'no';
    else if (utility > 0.05) stance = 'lean_yes';
    else if (utility < -0.05) stance = 'lean_no';
    else stance = 'undecided';

    return {
      nationId: nId,
      stance,
      utility: +utility.toFixed(3),
      yesImpact,
      noImpact,
    };
  });
}

// ---------------------------------------------------------------------------
// Lookup helpers
// ---------------------------------------------------------------------------

/**
 * Get a resolution by ID.
 * @param {string} id
 * @returns {object|undefined}
 */
export function getResolutionById(id) {
  return RESOLUTIONS.find(r => r.id === id);
}

/**
 * Pick a random resolution not already active in the game state.
 * @param {object} [gameState]
 * @returns {object}
 */
export function pickRandomResolution(gameState) {
  const activeIds = (gameState?.resolutions || [])
    .filter(r => r.status === 'active')
    .map(r => r.id);
  const available = RESOLUTIONS.filter(r => !activeIds.includes(r.id));
  if (available.length === 0) return RESOLUTIONS[Math.floor(Math.random() * RESOLUTIONS.length)];
  return available[Math.floor(Math.random() * available.length)];
}

export default RESOLUTIONS;
