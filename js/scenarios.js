/* ============================================================
   SUMMIT — Round Scenario System
   ============================================================
   Each of the 8 rounds is driven by a ScenarioObject that sets
   geopolitical/economic context, alters starting conditions,
   highlights certain actions, and fires mid-round events.

   Exports:
     getScenarioForRound(round, gameState) → ScenarioObject
     applyScenarioEffects(nations, tradeMatrix, scenario) → { nations, tradeMatrix }
     getScenarioEventTriggers(scenario, round) → TriggerEvent[]
   ============================================================ */

// ---------------------------------------------------------------------------
// SCENARIO DEFINITIONS
// ---------------------------------------------------------------------------
// Eight scenarios — one per round. Each is keyed to specific IB HL Economics
// concepts so teachers can tie in-game events to the syllabus.

const SCENARIOS = [
  // ─── Round 1 ──────────────────────────────────────────────────────────────
  {
    id: "us_china_tech_war",
    title: "The Silicon Curtain",
    subtitle: "Technology decoupling reshapes global supply chains",
    round: 1,
    backgroundText:
      "For over a decade the United Republic and the People's Federation have " +
      "traded advanced semiconductors, software, and precision components that " +
      "underpin every modern economy. That era is ending. Citing national-security " +
      "concerns, both governments have begun erecting export-control regimes that " +
      "threaten to bifurcate the global technology stack into two incompatible blocs. " +
      "The question is no longer whether decoupling will happen, but how deep it goes — " +
      "and which other nations are forced to choose a side.\n\n" +
      "Nihon State, Europa Alliance, and Bharat Republic sit uncomfortably in the " +
      "middle: their semiconductor fabs and software firms sell to both superpowers, " +
      "their supply chains thread through both. This round, every nation must decide " +
      "whether to align, stay neutral, or exploit the rivalry. Tariff cards pulse with " +
      "opportunity and danger in equal measure.",
    urgencyLevel: "high",
    featuredActions: ["tariff", "sanction", "bloc"],
    startingModifiers: [
      { nationId: "united_republic",    stat: "tradeBalance",      delta: -85 },
      { nationId: "peoples_federation", stat: "politicalApproval", delta: -8  },
      { nationId: "nihon_state",        stat: "tradeBalance",      delta: -22 },
      { nationId: "europa_alliance",    stat: "gdpGrowthRate",     delta: -0.4 },
    ],
    bilateralModifiers: [
      { from: "peoples_federation", to: "united_republic",    good: "tech",          multiplier: 0.55 },
      { from: "united_republic",    to: "peoples_federation", good: "tech",          multiplier: 0.55 },
      { from: "nihon_state",        to: "peoples_federation", good: "tech",          multiplier: 0.70 },
      { from: "nihon_state",        to: "united_republic",    good: "manufacturing", multiplier: 0.85 },
    ],
    eventTriggers: [
      {
        timing: "mid_round",
        type: "announcement",
        text: "People's Federation announces 40% export controls on advanced semiconductors, citing reciprocal measures.",
        affectedNations: ["nihon_state", "united_republic", "bharat_republic"],
      },
      {
        timing: "late_round",
        type: "market_shock",
        text: "Global chip index drops 12% on fears of prolonged tech-war. Consumer electronics inflation spikes.",
        affectedNations: ["united_republic", "peoples_federation", "nihon_state", "europa_alliance"],
      },
    ],
    ibConcepts: ["trade_barriers", "interdependence", "comparative_advantage", "terms_of_trade"],
    aiPersonalityShift: {
      peoples_federation: "aggressive",
      united_republic:    "defensive",
      nihon_state:        "cautious",
    },
  },

  // ─── Round 2 ──────────────────────────────────────────────────────────────
  {
    id: "petro_gulf_pivot",
    title: "The Oil Switch",
    subtitle: "Gulf states redirect petrodollars as the energy order fractures",
    round: 2,
    backgroundText:
      "Petro Gulf States have for decades priced their crude in a single reserve " +
      "currency, recycling surpluses into Western financial markets. That arrangement " +
      "is quietly unravelling. With global demand diversifying and the United " +
      "Republic's domestic shale output surging, Gulf export revenues face structural " +
      "headwinds. Behind closed doors, senior officials are negotiating to denominate " +
      "a portion of oil sales in alternative currencies, a move that would send " +
      "tremors through foreign-exchange markets worldwide.\n\n" +
      "The People's Federation and Bharat Republic — the two fastest-growing importers " +
      "of Gulf energy — are jostling for preferential pricing. Europa Alliance worries " +
      "about energy security after its self-imposed reduction of Norseland gas. " +
      "Southern Cross and Amazonia see an opportunity to displace Gulf LNG with their " +
      "own cleaner alternatives. Currency devaluation and trade deals glow this round.",
    urgencyLevel: "high",
    featuredActions: ["trade_deal", "devalue", "bloc"],
    startingModifiers: [
      { nationId: "petro_gulf",         stat: "tradeBalance",      delta: -40 },
      { nationId: "united_republic",    stat: "currencyStrength",  delta: +6  },
      { nationId: "peoples_federation", stat: "treasury",          delta: +55 },
      { nationId: "bharat_republic",    stat: "inflation",         delta: +1.2 },
      { nationId: "europa_alliance",    stat: "gdpGrowthRate",     delta: -0.3 },
    ],
    bilateralModifiers: [
      { from: "petro_gulf",         to: "united_republic",    good: "energy", multiplier: 0.80 },
      { from: "petro_gulf",         to: "peoples_federation", good: "energy", multiplier: 1.15 },
      { from: "petro_gulf",         to: "bharat_republic",    good: "energy", multiplier: 1.10 },
      { from: "norseland",          to: "europa_alliance",    good: "energy", multiplier: 1.20 },
    ],
    eventTriggers: [
      {
        timing: "mid_round",
        type: "announcement",
        text: "Petro Gulf States announce a pilot program to accept People's Federation currency for 20% of oil contracts.",
        affectedNations: ["petro_gulf", "peoples_federation", "united_republic"],
      },
      {
        timing: "late_round",
        type: "market_shock",
        text: "Oil futures spike 18% after back-channel leak of Gulf currency diversification talks. Importing nations face pressure.",
        affectedNations: ["bharat_republic", "nihon_state", "europa_alliance", "afria_union"],
      },
    ],
    ibConcepts: ["exchange_rates", "balance_of_payments", "terms_of_trade", "monetary_policy"],
    aiPersonalityShift: {
      petro_gulf:         "opportunistic",
      united_republic:    "defensive",
      peoples_federation: "opportunistic",
    },
  },

  // ─── Round 3 ──────────────────────────────────────────────────────────────
  {
    id: "green_subsidy_wars",
    title: "The Green Race",
    subtitle: "Clean-energy industrial policy triggers subsidy escalation",
    round: 3,
    backgroundText:
      "Three major economies have unveiled sweeping clean-energy industrial subsidies " +
      "within six months of each other, igniting accusations of unfair state support. " +
      "The United Republic's green manufacturing credits, Europa Alliance's clean-" +
      "industry grants, and People's Federation's renewable-equipment export push are " +
      "simultaneously reshaping global investment flows in solar panels, batteries, and " +
      "electric vehicles. Factories are relocating; supply chains are rewiring.\n\n" +
      "Smaller economies face an acute dilemma: they cannot match subsidy scale, yet " +
      "they are losing competitive industries in real time. WTO dispute filings have " +
      "tripled. Norseland sees an opening in offshore wind technology. Afria Union is " +
      "positioning to supply critical minerals for the battery boom. This round, " +
      "subsidy and WTO-complaint cards pulse with urgency.",
    urgencyLevel: "medium",
    featuredActions: ["subsidy", "wto", "trade_deal"],
    startingModifiers: [
      { nationId: "united_republic",    stat: "treasury",          delta: -120 },
      { nationId: "europa_alliance",    stat: "treasury",          delta: -90  },
      { nationId: "peoples_federation", stat: "gdpGrowthRate",     delta: +0.5 },
      { nationId: "norseland",          stat: "politicalApproval", delta: +6   },
      { nationId: "afria_union",        stat: "tradeBalance",      delta: +18  },
    ],
    bilateralModifiers: [
      { from: "peoples_federation", to: "europa_alliance",    good: "manufacturing", multiplier: 1.25 },
      { from: "peoples_federation", to: "united_republic",    good: "manufacturing", multiplier: 0.80 },
      { from: "norseland",          to: "europa_alliance",    good: "tech",          multiplier: 1.15 },
      { from: "afria_union",        to: "peoples_federation", good: "minerals",      multiplier: 1.30 },
    ],
    eventTriggers: [
      {
        timing: "mid_round",
        type: "announcement",
        text: "Europa Alliance files landmark WTO subsidy complaint against People's Federation EV sector.",
        affectedNations: ["europa_alliance", "peoples_federation"],
      },
      {
        timing: "late_round",
        type: "policy_response",
        text: "People's Federation retaliates with 35% tariff on European luxury vehicles. Automotive stocks plunge.",
        affectedNations: ["europa_alliance", "peoples_federation", "nihon_state"],
      },
    ],
    ibConcepts: ["subsidies", "wto_disputes", "market_failure", "externalities", "comparative_advantage"],
    aiPersonalityShift: {
      peoples_federation: "expansionist",
      europa_alliance:    "defensive",
      united_republic:    "competitive",
    },
  },

  // ─── Round 4 ──────────────────────────────────────────────────────────────
  {
    id: "emerging_bloc_rise",
    title: "The Southern Compact",
    subtitle: "Emerging economies form a new multilateral trade architecture",
    round: 4,
    backgroundText:
      "Frustration with the existing multilateral order has reached a tipping point " +
      "among the world's fastest-growing economies. Bharat Republic, Amazonia, and " +
      "Afria Union have been in quiet talks for months, drawing up a framework for a " +
      "South-South trade corridor that bypasses the traditional intermediaries and " +
      "invoices in a basket currency rather than the dominant reserve unit. If it " +
      "launches with critical mass, it would be the most significant reshaping of " +
      "global trade architecture in a generation.\n\n" +
      "Established powers are alarmed. The United Republic and Europa Alliance fear " +
      "a shift in global payment rails that weakens their financial leverage. The " +
      "People's Federation quietly encourages the bloc while angling to become its " +
      "preferred supplier. Southern Cross must decide whether mineral-export interests " +
      "align with the new compact or with its traditional partners. Trade-bloc and " +
      "aid-card actions are especially impactful this round.",
    urgencyLevel: "medium",
    featuredActions: ["bloc", "aid", "trade_deal"],
    startingModifiers: [
      { nationId: "bharat_republic",    stat: "gdpGrowthRate",     delta: +0.8 },
      { nationId: "amazonia",           stat: "tradeBalance",      delta: +22  },
      { nationId: "afria_union",        stat: "politicalApproval", delta: +8   },
      { nationId: "united_republic",    stat: "politicalApproval", delta: -5   },
      { nationId: "europa_alliance",    stat: "tradeBalance",      delta: -18  },
    ],
    bilateralModifiers: [
      { from: "bharat_republic", to: "amazonia",           good: "tech",          multiplier: 1.20 },
      { from: "amazonia",        to: "afria_union",        good: "agriculture",   multiplier: 1.25 },
      { from: "afria_union",     to: "bharat_republic",   good: "minerals",      multiplier: 1.20 },
      { from: "united_republic", to: "bharat_republic",   good: "tech",          multiplier: 0.90 },
    ],
    eventTriggers: [
      {
        timing: "mid_round",
        type: "announcement",
        text: "Bharat Republic, Amazonia, and Afria Union formally announce the Southern Compact — a preferential trade and payments framework.",
        affectedNations: ["bharat_republic", "amazonia", "afria_union", "peoples_federation", "united_republic"],
      },
      {
        timing: "late_round",
        type: "diplomatic_response",
        text: "United Republic offers accelerated bilateral trade deals to pull Bharat Republic back into its orbit.",
        affectedNations: ["united_republic", "bharat_republic"],
      },
    ],
    ibConcepts: ["trading_blocs", "economic_integration", "terms_of_trade", "balance_of_payments"],
    aiPersonalityShift: {
      bharat_republic: "assertive",
      amazonia:        "cooperative",
      afria_union:     "assertive",
      united_republic: "conciliatory",
    },
  },

  // ─── Round 5 ──────────────────────────────────────────────────────────────
  {
    id: "debt_crisis_contagion",
    title: "Sovereign Tremors",
    subtitle: "Rising global interest rates trigger a cascade of debt stress",
    round: 5,
    backgroundText:
      "Three years of coordinated monetary tightening have pushed borrowing costs to " +
      "levels not seen in two decades. For rich nations this is painful; for highly " +
      "indebted developing economies it is existential. Afria Union's debt-service " +
      "ratio has hit 42% of export revenues. Amazonia faces a speculative attack on " +
      "its currency. Bharat Republic's infrastructure bonds are being downgraded. " +
      "Capital is fleeing emerging markets and flooding into Norseland's sovereign " +
      "wealth and United Republic assets, widening already stark inequality between " +
      "nations.\n\n" +
      "The IMF is calling for emergency liquidity facilities, but no consensus exists " +
      "on conditionality. People's Federation sees a moment to extend its own " +
      "preferential lending — at a price. Southern Cross's resource revenues provide " +
      "a rare buffer. Foreign-aid and resolution actions carry outsized impact this " +
      "round; so does currency devaluation for distressed nations.",
    urgencyLevel: "critical",
    featuredActions: ["aid", "resolution", "devalue"],
    startingModifiers: [
      { nationId: "afria_union",        stat: "tradeBalance",      delta: -28  },
      { nationId: "afria_union",        stat: "politicalApproval", delta: -12  },
      { nationId: "amazonia",           stat: "inflation",         delta: +3.2 },
      { nationId: "amazonia",           stat: "currencyStrength",  delta: -12  },
      { nationId: "bharat_republic",    stat: "treasury",          delta: -80  },
      { nationId: "norseland",          stat: "treasury",          delta: +45  },
      { nationId: "united_republic",    stat: "currencyStrength",  delta: +8   },
    ],
    bilateralModifiers: [
      { from: "peoples_federation", to: "afria_union",     good: "finance",    multiplier: 1.40 },
      { from: "peoples_federation", to: "amazonia",        good: "finance",    multiplier: 1.30 },
      { from: "united_republic",    to: "afria_union",     good: "finance",    multiplier: 0.70 },
      { from: "norseland",          to: "bharat_republic", good: "finance",    multiplier: 1.20 },
    ],
    eventTriggers: [
      {
        timing: "mid_round",
        type: "market_shock",
        text: "Credit rating agency downgrades Amazonia's sovereign debt two notches. Currency hits record low against reserve currencies.",
        affectedNations: ["amazonia", "bharat_republic", "afria_union"],
      },
      {
        timing: "late_round",
        type: "announcement",
        text: "People's Federation offers $120B emergency credit line to distressed Southern Compact members — conditioned on infrastructure concessions.",
        affectedNations: ["peoples_federation", "amazonia", "afria_union", "bharat_republic"],
      },
    ],
    ibConcepts: ["foreign_debt", "exchange_rates", "monetary_policy", "development_economics", "aid_effectiveness"],
    aiPersonalityShift: {
      peoples_federation: "opportunistic",
      norseland:          "helpful",
      united_republic:    "cautious",
    },
  },

  // ─── Round 6 ──────────────────────────────────────────────────────────────
  {
    id: "food_supply_shock",
    title: "Empty Silos",
    subtitle: "A cascading agricultural crisis tests global food security",
    round: 6,
    backgroundText:
      "Back-to-back droughts across three continents have cut grain harvests by an " +
      "average of 18% from their five-year baseline. Wheat futures have doubled. " +
      "Rice exporters have imposed temporary quotas. The nations most exposed are " +
      "those with fast-growing, import-dependent populations — Bharat Republic, " +
      "Afria Union, and the Petro Gulf States, which purchase more than 80% of their " +
      "caloric staples from abroad. Food inflation is spreading political instability " +
      "across urban centres, testing governments' approval ratings in real time.\n\n" +
      "Meanwhile, Amazonia's agribusiness sector — already the world's most " +
      "competitive — finds itself sitting on a once-in-a-generation pricing windfall. " +
      "Norseland's sovereign wealth fund is quietly buying commodity futures. Southern " +
      "Cross's wheat belt is ramping output. The question is whether surplus nations " +
      "use their leverage cooperatively or exploit it. Quota, trade-deal, and aid " +
      "cards are the decisive instruments this round.",
    urgencyLevel: "critical",
    featuredActions: ["quota", "trade_deal", "aid"],
    startingModifiers: [
      { nationId: "amazonia",        stat: "tradeBalance",      delta: +55  },
      { nationId: "amazonia",        stat: "politicalApproval", delta: +10  },
      { nationId: "southern_cross",  stat: "tradeBalance",      delta: +30  },
      { nationId: "bharat_republic", stat: "inflation",         delta: +2.5 },
      { nationId: "bharat_republic", stat: "politicalApproval", delta: -10  },
      { nationId: "afria_union",     stat: "inflation",         delta: +4.0 },
      { nationId: "afria_union",     stat: "politicalApproval", delta: -15  },
      { nationId: "petro_gulf",      stat: "treasury",          delta: -35  },
    ],
    bilateralModifiers: [
      { from: "amazonia",       to: "bharat_republic",   good: "agriculture", multiplier: 1.50 },
      { from: "amazonia",       to: "afria_union",       good: "agriculture", multiplier: 1.50 },
      { from: "southern_cross", to: "nihon_state",       good: "agriculture", multiplier: 1.40 },
      { from: "southern_cross", to: "peoples_federation",good: "agriculture", multiplier: 1.35 },
      { from: "united_republic",to: "petro_gulf",        good: "agriculture", multiplier: 1.30 },
    ],
    eventTriggers: [
      {
        timing: "mid_round",
        type: "announcement",
        text: "Amazonia imposes 30-day export licensing regime on soy and maize, citing 'domestic food security review'. Importing nations scramble for alternatives.",
        affectedNations: ["amazonia", "peoples_federation", "bharat_republic", "afria_union"],
      },
      {
        timing: "late_round",
        type: "humanitarian",
        text: "UN Secretary-General calls emergency summit on food insecurity. Pressure mounts for nations with surpluses to release strategic reserves.",
        affectedNations: ["amazonia", "southern_cross", "united_republic", "afria_union", "bharat_republic"],
      },
    ],
    ibConcepts: ["supply_shocks", "price_elasticity", "food_security", "market_intervention", "terms_of_trade"],
    aiPersonalityShift: {
      amazonia:        "opportunistic",
      southern_cross:  "opportunistic",
      bharat_republic: "desperate",
      afria_union:     "desperate",
    },
  },

  // ─── Round 7 ──────────────────────────────────────────────────────────────
  {
    id: "digital_currency_war",
    title: "The Digital Yuan Gambit",
    subtitle: "Central bank digital currencies redraw the map of global finance",
    round: 7,
    backgroundText:
      "The People's Federation has deployed its central bank digital currency across " +
      "fourteen bilateral trade corridors, enabling instant, low-cost settlement that " +
      "bypasses conventional interbank messaging. Transaction volumes are doubling " +
      "every quarter. Several nations — drawn by lower fees and access to Federation " +
      "supply chains — are quietly switching a portion of their reserves into the " +
      "digital unit. The United Republic and Europa Alliance see this not merely as " +
      "financial competition but as a strategic erosion of the sanctions architecture " +
      "that underpins their foreign-policy leverage.\n\n" +
      "Norseland and Southern Cross, both with sophisticated financial sectors, are " +
      "exploring whether interoperability between their own CBDCs and the Federation's " +
      "system could deliver a neutral bridge role — and a lucrative one. Bharat " +
      "Republic is accelerating its own CBDC pilot. This round, financial instruments " +
      "dominate: sanctions, devaluation, and bloc actions carry maximum weight.",
    urgencyLevel: "high",
    featuredActions: ["sanction", "devalue", "bloc"],
    startingModifiers: [
      { nationId: "peoples_federation", stat: "currencyStrength",  delta: +8   },
      { nationId: "peoples_federation", stat: "tradeBalance",      delta: +30  },
      { nationId: "united_republic",    stat: "currencyStrength",  delta: -5   },
      { nationId: "united_republic",    stat: "politicalApproval", delta: -4   },
      { nationId: "norseland",          stat: "treasury",          delta: +20  },
      { nationId: "bharat_republic",    stat: "tradeBalance",      delta: +15  },
    ],
    bilateralModifiers: [
      { from: "peoples_federation", to: "afria_union",     good: "finance",    multiplier: 1.50 },
      { from: "peoples_federation", to: "amazonia",        good: "finance",    multiplier: 1.40 },
      { from: "peoples_federation", to: "petro_gulf",      good: "finance",    multiplier: 1.30 },
      { from: "united_republic",    to: "nihon_state",     good: "finance",    multiplier: 0.90 },
      { from: "united_republic",    to: "europa_alliance", good: "finance",    multiplier: 0.90 },
    ],
    eventTriggers: [
      {
        timing: "mid_round",
        type: "announcement",
        text: "Three minor nations formally announce they will hold 10% of reserves in People's Federation CBDC, bypassing dollar-denominated instruments.",
        affectedNations: ["peoples_federation", "united_republic", "europa_alliance"],
      },
      {
        timing: "late_round",
        type: "sanction_threat",
        text: "United Republic warns of secondary sanctions on financial institutions processing CBDC transactions with sanctioned entities.",
        affectedNations: ["united_republic", "peoples_federation", "norseland", "southern_cross"],
      },
    ],
    ibConcepts: ["monetary_policy", "exchange_rates", "financial_integration", "balance_of_payments", "economic_sovereignty"],
    aiPersonalityShift: {
      peoples_federation: "aggressive",
      united_republic:    "defensive",
      norseland:          "opportunistic",
    },
  },

  // ─── Round 8 ──────────────────────────────────────────────────────────────
  {
    id: "summit_endgame",
    title: "The Final Accord",
    subtitle: "All unresolved tensions converge at the closing plenary",
    round: 8,
    backgroundText:
      "Seven rounds of maneuvering have left the global economy in a precarious " +
      "equilibrium. Trade blocs have hardened, currency alliances have formed, debt " +
      "burdens have shifted, and at least two bilateral relationships sit on the edge " +
      "of full sanctions. The closing plenary of the Global Economic Summit is the " +
      "last window to either lock in the gains of the past seven rounds or to fracture " +
      "the international order irreparably. Every accumulated grievance is on the table.\n\n" +
      "History will record whether this summit produced a new framework for cooperative " +
      "prosperity or merely managed the descent into fragmentation. National interests " +
      "have never felt more nakedly in tension with global stability. The nations that " +
      "entered the summit with the strongest economies have the most to protect; the " +
      "weakest have the least to lose by gambling everything. All action cards are in " +
      "play, all alliances are fluid, and the final resolution vote carries double weight.",
    urgencyLevel: "critical",
    featuredActions: ["resolution", "bloc", "trade_deal", "sanction"],
    startingModifiers: [
      // Final round: no pre-set modifiers — the game state carries all history
    ],
    bilateralModifiers: [
      // Final round: bilateral flows reflect accumulated play — no scenario overrides
    ],
    eventTriggers: [
      {
        timing: "mid_round",
        type: "announcement",
        text: "Summit chair announces a 30-minute emergency session: all nations must submit a final diplomatic position before the plenary vote.",
        affectedNations: [
          "united_republic", "peoples_federation", "europa_alliance", "nihon_state",
          "bharat_republic", "amazonia", "petro_gulf", "afria_union", "southern_cross", "norseland",
        ],
      },
      {
        timing: "final",
        type: "resolution_vote",
        text: "The Global Economic Accord is put to a vote. Passing requires 6 of 10 nations. Failure triggers a reversion to unilateral trade policies.",
        affectedNations: [
          "united_republic", "peoples_federation", "europa_alliance", "nihon_state",
          "bharat_republic", "amazonia", "petro_gulf", "afria_union", "southern_cross", "norseland",
        ],
      },
    ],
    ibConcepts: [
      "trade_liberalisation", "economic_integration", "interdependence",
      "game_theory", "protectionism_vs_free_trade",
    ],
    aiPersonalityShift: {
      // Final-round personalities are derived dynamically from cumulative approval ratings
    },
  },
];

// ---------------------------------------------------------------------------
// HELPERS
// ---------------------------------------------------------------------------

/**
 * Deep-clone a plain object / array. Used to avoid mutating scenario definitions.
 * @param {*} obj
 * @returns {*}
 */
function deepClone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

/**
 * Apply a stat delta to a nation object, clamped to sane bounds per stat.
 * Mutates the supplied nation in-place.
 *
 * @param {object} nation
 * @param {string} stat
 * @param {number} delta
 */
function applyStatDelta(nation, stat, delta) {
  const eco = nation.economy;
  if (!eco) return;

  // Apply delta
  if (stat === "tradeBalance") {
    nation.tradeBalance = (nation.tradeBalance ?? 0) + delta;
  } else if (eco[stat] !== undefined) {
    eco[stat] = eco[stat] + delta;
  }

  // Clamp within sensible gameplay ranges
  const clamps = {
    politicalApproval: [0, 100],
    currencyStrength:  [5, 150],
    inflation:         [-2, 25],
    gdpGrowthRate:     [-10, 15],
    unemployment:      [0, 30],
    treasury:          [0, Infinity],
  };

  if (clamps[stat] && eco[stat] !== undefined) {
    const [lo, hi] = clamps[stat];
    eco[stat] = Math.min(Math.max(eco[stat], lo), hi);
  }
}

// ---------------------------------------------------------------------------
// EXPORTED API
// ---------------------------------------------------------------------------

/**
 * Return the ScenarioObject for a given round number.
 * Falls back to the final scenario if round exceeds the defined count.
 *
 * @param {number} round      — 1-based round index
 * @param {object} [gameState] — Optional game state (reserved for future dynamic selection)
 * @returns {ScenarioObject}
 */
export function getScenarioForRound(round, gameState) {
  // Scenarios are 1-indexed; array is 0-indexed
  const idx = Math.max(0, Math.min(round - 1, SCENARIOS.length - 1));
  return deepClone(SCENARIOS[idx]);
}

/**
 * Apply a scenario's starting modifiers and bilateral trade multipliers to the
 * nation array and trade matrix from the current game state.
 *
 * Returns NEW copies — originals are not mutated.
 *
 * @param {object[]} nations     — Array of nation objects from game state
 * @param {object}   tradeMatrix — tradeFlows-shaped object { exporter: { importer: { total, byGood } } }
 * @param {ScenarioObject} scenario
 * @returns {{ nations: object[], tradeMatrix: object }}
 */
export function applyScenarioEffects(nations, tradeMatrix, scenario) {
  // Clone both structures so callers can diff before/after
  const clonedNations = deepClone(nations);
  const clonedMatrix  = deepClone(tradeMatrix);

  // ── 1. Nation-level stat modifiers ─────────────────────────────────────────
  for (const mod of (scenario.startingModifiers ?? [])) {
    const nation = clonedNations.find(n => n.id === mod.nationId);
    if (!nation) {
      console.warn(`[Scenarios] startingModifier references unknown nation: ${mod.nationId}`);
      continue;
    }
    applyStatDelta(nation, mod.stat, mod.delta);
  }

  // ── 2. Bilateral trade flow multipliers ────────────────────────────────────
  for (const bmod of (scenario.bilateralModifiers ?? [])) {
    const exporterRow = clonedMatrix[bmod.from];
    if (!exporterRow) {
      console.warn(`[Scenarios] bilateralModifier: exporter not found in matrix: ${bmod.from}`);
      continue;
    }
    const cell = exporterRow[bmod.to];
    if (!cell) {
      console.warn(`[Scenarios] bilateralModifier: importer not found: ${bmod.from} -> ${bmod.to}`);
      continue;
    }

    const good = bmod.good;
    const mult = bmod.multiplier;

    if (good === "all") {
      // Scale every good and recompute total
      let newTotal = 0;
      for (const g of Object.keys(cell.byGood)) {
        cell.byGood[g] = Math.round(cell.byGood[g] * mult);
        newTotal += cell.byGood[g];
      }
      cell.total = newTotal;
    } else if (cell.byGood[good] !== undefined) {
      const oldVal    = cell.byGood[good];
      const newVal    = Math.round(oldVal * mult);
      const delta     = newVal - oldVal;
      cell.byGood[good] = newVal;
      cell.total        = Math.max(0, (cell.total ?? 0) + delta);
    } else {
      console.warn(`[Scenarios] bilateralModifier: good "${good}" not found in flow ${bmod.from}->${bmod.to}`);
    }
  }

  return { nations: clonedNations, tradeMatrix: clonedMatrix };
}

/**
 * Return the event triggers for a scenario that should fire in a given round.
 * Optionally filtered to a specific timing phase (e.g. "mid_round").
 *
 * @param {ScenarioObject} scenario
 * @param {number} round           — current round number (for guard-checking)
 * @param {string} [timingFilter]  — if provided, only return triggers matching this timing
 * @returns {TriggerEvent[]}
 */
export function getScenarioEventTriggers(scenario, round, timingFilter) {
  if (!scenario || !Array.isArray(scenario.eventTriggers)) return [];

  // Only return triggers relevant to this scenario's round
  if (scenario.round !== round) return [];

  const triggers = scenario.eventTriggers;
  if (!timingFilter) return deepClone(triggers);

  return deepClone(triggers.filter(t => t.timing === timingFilter));
}

// ---------------------------------------------------------------------------
// METADATA HELPERS (convenience, not required by the interface spec)
// ---------------------------------------------------------------------------

/**
 * Return all scenario IDs in round order.
 * @returns {string[]}
 */
export function getAllScenarioIds() {
  return SCENARIOS.map(s => s.id);
}

/**
 * Find a scenario by its id string.
 * @param {string} id
 * @returns {ScenarioObject|null}
 */
export function getScenarioById(id) {
  const found = SCENARIOS.find(s => s.id === id);
  return found ? deepClone(found) : null;
}

/**
 * Return all IB concepts referenced across every scenario (deduplicated).
 * Useful for teacher dashboards.
 * @returns {string[]}
 */
export function getAllIbConcepts() {
  const set = new Set();
  for (const s of SCENARIOS) {
    for (const c of (s.ibConcepts ?? [])) set.add(c);
  }
  return [...set].sort();
}

export default {
  getScenarioForRound,
  applyScenarioEffects,
  getScenarioEventTriggers,
  getAllScenarioIds,
  getScenarioById,
  getAllIbConcepts,
};
