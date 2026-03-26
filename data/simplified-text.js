/**
 * SUMMIT — Simplified Player-Facing Text
 * =========================================
 * Shorter versions of all long-form text shown during gameplay.
 * Target: 20–30 words per field. Plain language, no jargon.
 * Keep: the key situation, who it hurts/helps, what players should do.
 * Original files: data/scenarios_1_10.js, data/scenarios_11_20.js, js/resolutions.js
 */

export const SIMPLIFIED = {

  // ─────────────────────────────────────────────────────────────────
  // SCENARIOS (scenarios_1_10.js + scenarios_11_20.js)
  // background: the situation players read on the briefing screen
  // urgencyNote: mid-round event teaser (optional short version)
  // ─────────────────────────────────────────────────────────────────
  scenarios: {

    tech_war_decoupling: {
      title: "Silicon Curtain",
      background:
        "The United Republic has banned advanced chip exports to the People's Federation. " +
        "In retaliation, the Federation blocked rare metal exports, sending prices up 340%. " +
        "Every nation must choose a side — or profit from the chaos.",
      urgencyNote:
        "Mid-round: People's Federation bans all rare-metal exports. Nations dependent on tech " +
        "imports take an immediate GDP hit.",
    },

    opec_production_cut: {
      title: "Black Gold Squeeze",
      background:
        "A 3.5 million barrel/day OPEC+ cut pushed oil to $140/barrel. Energy importers " +
        "are bleeding; exporters are flush. Nations must form a buyer's bloc or cut deals " +
        "with the Petro Gulf before prices climb further.",
      urgencyNote:
        "Mid-round: Petro Gulf offers Bharat Republic a secret cheap-oil deal in exchange " +
        "for ditching any sanctions coalition.",
    },

    emerging_market_debt_crisis: {
      title: "The Debt Spiral",
      background:
        "Rising dollar rates crushed developing-nation debt. Afria Union and Amazonia face " +
        "default. Creditors hold the leverage; developing nations hold the resources. " +
        "Someone has to blink first.",
      urgencyNote:
        "Mid-round: Afria Union suspends debt payments — the first default in 22 years. " +
        "Creditor banks take immediate losses.",
    },

    pandemic_supply_shock: {
      title: "Outbreak Protocol",
      background:
        "A new virus has closed factories and triggered medical export bans worldwide. " +
        "Drugs, masks, and vaccine IP are all up for negotiation. " +
        "Every day of delay costs lives and GDP.",
      urgencyNote:
        "Mid-round: United Republic announces a working vaccine — every nation is now " +
        "bidding for priority doses.",
    },

    carbon_border_adjustment: {
      title: "Green Wall",
      background:
        "Europa Alliance now taxes imports from high-polluting nations at the border. " +
        "Clean exporters gain; dirty manufacturers lose market access. " +
        "Is this climate policy or disguised protectionism?",
      urgencyNote:
        "Mid-round: WTO rules carbon tariffs are legal but calls for an immediate vote " +
        "on a global carbon price standard.",
    },

    currency_war_devaluation: {
      title: "Race to the Bottom",
      background:
        "Four nations devalued their currencies simultaneously to boost exports. " +
        "The gains cancel out, but inflation and import costs hit everyone. " +
        "Someone needs to propose a truce — or escalate.",
      urgencyNote:
        "Mid-round: IMF warns of systemic monetary collapse and calls for an emergency " +
        "currency stabilization agreement.",
    },

    rare_earth_monopoly: {
      title: "Monopoly on Tomorrow",
      background:
        "People's Federation controls 91% of rare earth processing and just cut exports by 40%. " +
        "EV factories and wind farms are stalling. " +
        "Nations must invest in alternatives or negotiate quota relief now.",
      urgencyNote:
        "Mid-round: A massive neodymium deposit found in Southern Cross — but it needs " +
        "$85B in investment and 4 years to develop.",
    },

    trade_bloc_collapse: {
      title: "The Great Unravelling",
      background:
        "The Asia-Pacific free trade deal collapsed after People's Federation unilaterally " +
        "reimposed tariffs. $620B in annual trade is now at risk. " +
        "Nations must rebuild deals fast or pick new blocs.",
      urgencyNote:
        "Mid-round: Nihon State proposes a new Pacific bloc that excludes People's Federation — " +
        "but joining locks you out of Federation trade.",
    },

    food_security_crisis: {
      title: "Empty Silos",
      background:
        "Droughts hit three breadbasket regions simultaneously. Export bans drove wheat prices " +
        "to a 40-year high. Food exporters hold all the power; " +
        "importers are desperate — and millions are going hungry.",
      urgencyNote:
        "Mid-round: Amazonia bans all food exports. Petro Gulf and Afria Union lose " +
        "approval immediately; surviving exporters earn 30% more.",
    },

    cyber_attack_financial_system: {
      title: "Zero-Day Meltdown",
      background:
        "A cyberattack wiped Nihon State's banking records and cut it off from global payments. " +
        "Its currency crashed 19%. Every nation with exposure is bleeding — " +
        "and the attacker is still out there.",
      urgencyNote:
        "Mid-round: Nihon State demands a collective cyber-sanctions vote. A failed vote " +
        "costs Nihon State $120B more and tanks its approval.",
    },

    manufacturing_reshoring_race: {
      title: "The Great Reshoring",
      background:
        "The United Republic launched a $480B factory subsidy, and allies immediately matched it. " +
        "Multinationals are auctioning plant locations to the highest bidder. " +
        "Developing nations risk losing all their factories overnight.",
      urgencyNote:
        "Mid-round: Three automakers announce moves from People's Federation to United Republic, " +
        "eliminating 340,000 jobs instantly.",
    },

    global_interest_rate_shock: {
      title: "The Fed Breaks the World",
      background:
        "United Republic interest rates hit 7.5% — the highest in 40 years. Capital is " +
        "fleeing emerging markets. Developing nations face inflation, currency collapse, " +
        "or recession. Commodity exporters are quietly benefiting.",
      urgencyNote:
        "Mid-round: Amazonia cannot service $94B in dollar debt without emergency help. " +
        "A default would ripple through every creditor nation.",
    },

    shipping_lane_crisis: {
      title: "The Choke Points",
      background:
        "Three major shipping routes closed simultaneously. Freight costs spiked 400%. " +
        "Just-in-time factories are seizing up. Nations with ports or naval reach " +
        "now hold enormous leverage over everyone else.",
      urgencyNote:
        "Mid-round: Nihon State's auto plants go dark — zero chip inventory. Nations " +
        "with existing shipping deals earn emergency contract bonuses.",
    },

    big_tech_antitrust_breakup: {
      title: "The Breakup Orders",
      background:
        "Courts ordered the breakup of three tech giants. $4.2T in market value evaporated. " +
        "Payment systems and logistics used by billions are in legal limbo. " +
        "People's Federation sees an opening to fill the void.",
      urgencyNote:
        "Mid-round: People's Federation offers free platform infrastructure to any developing " +
        "nation willing to share data — at the cost of ties to Western tech.",
    },

    sovereign_wealth_fund_power_play: {
      title: "Petrodollar Offensive",
      background:
        "Petro Gulf sovereign funds are buying ports, farms, and chip factories worldwide. " +
        "Capital-hungry nations get needed investment; strategic assets get foreign ownership. " +
        "Wealthy nations must decide whether to block deals or quietly take the money.",
      urgencyNote:
        "Mid-round: Lagos port leaked as a secret Petro Gulf acquisition — Afria Union " +
        "gets cash but loses control of 34% of West African container traffic.",
    },

    brain_drain_emergency: {
      title: "The Great Departure",
      background:
        "4.8 million skilled workers emigrated from developing nations in one year. " +
        "Receiving nations gain productivity; origin nations lose doctors and engineers. " +
        "Should wealthy nations compensate for the talent they're taking?",
      urgencyNote:
        "Mid-round: Bharat Republic hospitals fall below minimum staffing. Nations " +
        "offering remittance funds earn trade bonuses and goodwill.",
    },

    agricultural_biotech_dispute: {
      title: "Patent Wars on the Farm",
      background:
        "Three corporations now own patents on 78% of global staple crop seed genetics. " +
        "Developing nations call it a food sovereignty crisis. " +
        "Rich nations' agricultural lobbies are fighting to keep IP protections.",
      urgencyNote:
        "Mid-round: A UN vote calls for seed genetics to be declared a global public good. " +
        "Endorsing wins developing-nation goodwill; blocking costs it.",
    },

    tourism_collapse: {
      title: "Empty Skies",
      background:
        "Diplomatic tensions slashed international tourism 58% in eight months. " +
        "Tourism-dependent economies are in freefall. " +
        "Economic recovery requires real diplomatic de-escalation, not just policy fixes.",
      urgencyNote:
        "Mid-round: A joint travel-normalization communiqué is circulating — signatories " +
        "get immediate GDP recovery; non-signatories get publicly listed as travel risks.",
    },

    debt_for_nature_swap: {
      title: "Green Debt Jubilee",
      background:
        "IMF proposes $840B in debt cancellation if developing nations protect their rainforests " +
        "for 50 years. Creditors gain carbon credits; debtors gain relief but lose development " +
        "rights. Both sides think they're being played.",
      urgencyNote:
        "Mid-round: Amazon deforestation accelerated 22% this quarter. Nations delaying " +
        "the deal lose approval; Amazonia signing gets a green export premium.",
    },

    ai_automation_displacement: {
      title: "The Machine Transition",
      background:
        "Automation eliminated 38 million manufacturing jobs in two years. GDP is up in " +
        "tech-heavy nations; unemployment is catastrophic in nations that relied on cheap labor. " +
        "The development ladder just got pulled up.",
      urgencyNote:
        "Mid-round: General strikes paralyze Bharat Republic's 12 largest cities. Nations " +
        "offering technology aid gain trade bonuses; inaction triggers a debt default contagion.",
    },
  },

  // ─────────────────────────────────────────────────────────────────
  // ACTIONS
  // Descriptions shown when players are choosing what to do.
  // Sourced from engine.js action constants and negotiation.js labels.
  // ─────────────────────────────────────────────────────────────────
  actions: {
    tariff: {
      label: "Impose Tariff",
      desc: "Add an import tax on another nation's goods. Protects your industries but raises consumer prices and may trigger retaliation.",
    },
    quota: {
      label: "Import Quota",
      desc: "Cap how much of a good can enter your country. Gives domestic producers breathing room, but reduces supply and raises prices.",
    },
    sanction: {
      label: "Economic Sanctions",
      desc: "Cut off trade and financial access to a target nation. Powerful political pressure, but hurts your own importers too.",
    },
    trade_deal: {
      label: "Trade Deal",
      desc: "Sign a bilateral agreement to boost mutual trade. Grows both economies but may divert trade away from excluded nations.",
    },
    bloc: {
      label: "Form / Join Bloc",
      desc: "Create a trading alliance with shared rules and preferential rates. Strengthens members but raises barriers for outsiders.",
    },
    subsidy: {
      label: "Industrial Subsidy",
      desc: "Fund a domestic industry to make it more competitive. Boosts output and jobs, but strains the treasury and risks WTO complaints.",
    },
    aid: {
      label: "Foreign Aid",
      desc: "Send money or resources to another nation. Builds diplomatic goodwill and stabilizes trading partners, at a cost to your treasury.",
    },
    devalue: {
      label: "Devalue Currency",
      desc: "Weaken your currency to make exports cheaper and more competitive. Helps exporters but causes inflation and upsets trading partners.",
    },
    wto: {
      label: "WTO Complaint",
      desc: "File a formal trade dispute. Slow to resolve, but a win forces the other side to change policy or pay compensation.",
    },
    resolution: {
      label: "Propose Resolution",
      desc: "Put a global policy to a vote. If 6 nations agree, it passes and affects everyone for 3 rounds.",
    },
  },

  // ─────────────────────────────────────────────────────────────────
  // RESOLUTIONS
  // description: shown on the voting screen header
  // effects summary: shown in the result overlay
  // ─────────────────────────────────────────────────────────────────
  resolutions: {
    global_tariff_reduction: {
      name: "Global Tariff Reduction",
      description:
        "All signatories cut import tariffs by 30%. Trade expands and prices fall, " +
        "but domestic industries face more foreign competition.",
      effects: {
        onYesVoters: "Trade +15%, domestic industry -8% competitiveness, consumer prices -5%",
        onNoVoters: "Excluded from the tariff cuts — partners may shift trade to YES nations",
        global: "Global trade volume up 10%, commodity prices stabilize",
      },
    },
    climate_trade_rules: {
      name: "Climate Trade Rules",
      description:
        "A 12% carbon tax on imports from high-emission nations. Revenue funds green programs. " +
        "Clean exporters gain; dirty producers face new costs.",
      effects: {
        onYesVoters: "Green industries +12%, energy import costs +8%",
        onNoVoters: "Your exports to YES nations taxed at 12% carbon rate",
        global: "Emissions trend down, energy markets shift toward renewables",
      },
    },
    technology_transfer: {
      name: "Technology Transfer Agreement",
      description:
        "Rich nations share industrial IP with developing nations at reduced rates. " +
        "Short-term cost to IP holders; long-term gain in new markets.",
      effects: {
        onYesVoters: "Developing: +18% industrial competitiveness. Advanced: -3% IP revenue, +8% export markets",
        onNoVoters: "Advanced nations lose goodwill; developing nations miss tech gains",
        global: "Global productivity rises, income gap narrows",
      },
    },
    currency_stability_pact: {
      name: "Currency Stability Pact",
      description:
        "Signatories freeze competitive currency devaluation for 3 rounds. " +
        "Trade becomes more predictable; devaluation as a tool is locked.",
      effects: {
        onYesVoters: "Currency locked — no devaluation for 3 rounds. Trade predictability +20%",
        onNoVoters: "Free to devalue, but signatories may impose manipulation penalties",
        global: "Exchange rate volatility drops 40%, foreign investment rises",
      },
    },
    emergency_aid_package: {
      name: "Emergency Aid Package",
      description:
        "Every nation contributes 0.5% GDP to a crisis fund paid out to struggling economies. " +
        "Solidarity measure — costs the wealthy, helps the desperate.",
      effects: {
        onYesVoters: "Contribute 0.5% GDP; eligible for payouts if in crisis. Approval +5 in developing nations",
        onNoVoters: "No contribution required but ineligible for payouts. Reputation -4",
        global: "Safety net reduces severity of crises worldwide",
      },
    },
    anti_dumping_framework: {
      name: "Anti-Dumping Framework",
      description:
        "Nations found selling exports below production cost face automatic 25% tariffs. " +
        "Protects domestic industry but raises consumer prices.",
      effects: {
        onYesVoters: "Domestic industry +10%, but cheap imports dry up — consumer prices +6%",
        onNoVoters: "Free to price exports aggressively, but face 25% duties from YES nations",
        global: "Trade becomes fairer but less free; prices rise globally",
      },
    },
  },

  // ─────────────────────────────────────────────────────────────────
  // NEGOTIATION PHASE
  // UI labels and empty-state messages shown in the chat interface
  // ─────────────────────────────────────────────────────────────────
  negotiation: {
    emptyBroadcast: "Send a public statement visible to all nations.",
    emptyDM: "Start a private diplomatic conversation with this nation.",
    nonBindingDisclaimer: "All agreements made here are NON-BINDING. Trust is earned, not guaranteed.",
    proposalTypes: {
      FTA: {
        label: "Propose FTA",
        desc: "Free trade on selected goods",
      },
      BLOC: {
        label: "Propose Bloc",
        desc: "Form a trading bloc",
      },
      THREATEN_TARIFF: {
        label: "Threaten Tariff",
        desc: "Conditional tariff threat",
      },
      VOTE_SUPPORT: {
        label: "Request Vote Support",
        desc: "Ask for a yes vote on a resolution",
      },
      OFFER_AID: {
        label: "Offer Aid",
        desc: "Economic investment offer",
      },
      NON_AGGRESSION: {
        label: "Non-Aggression Pact",
        desc: "No tariffs or sanctions between us for N rounds",
      },
    },
  },

  // ─────────────────────────────────────────────────────────────────
  // BRIEFING SCREEN
  // Dynamic text that appears in the classified briefing document
  // ─────────────────────────────────────────────────────────────────
  briefing: {
    warnings: {
      approvalCritical: "Approval is critically low — domestic crisis risk.",
      approvalLow: "Approval below 50% — public unrest growing.",
      unemploymentHigh: "Unemployment over 10% — consider a stimulus action.",
      inflationHigh: "Inflation running hot — monetary tightening may help.",
      gdpContraction: "Significant GDP contraction — take action this round.",
    },
    opportunities: {
      strongTreasury: "Strong treasury — consider strategic investment or aid.",
      growthMomentum: "Economy growing fast — good time to lock in trade deals.",
      weakCurrency: "Weak currency makes your exports competitive — pursue trade partnerships.",
    },
    noScenario: "No special scenario this round. Pursue your nation's strategic interests.",
  },

  // ─────────────────────────────────────────────────────────────────
  // PRESS CONFERENCE (end-of-round news screen)
  // Fallback summaries when no real events occurred
  // ─────────────────────────────────────────────────────────────────
  pressConference: {
    fallbacks: {
      quietRound: {
        headline: "MARKETS STEADY AS LEADERS WEIGH OPTIONS",
        summary: "A quiet round — nations positioned for future moves. Calm before the storm.",
      },
      tradeStable: {
        headline: "GLOBAL TRADE FLOWS REMAIN STABLE",
        summary: "No major disruptions. Supply chains held steady this round.",
      },
      turbulenceAhead: {
        headline: "ECONOMISTS FORECAST TURBULENCE AHEAD",
        summary: "Despite calm, analysts warn that building pressures could shift things fast next round.",
      },
    },
    eventSummaries: {
      sanctions: "Economic sanctions restrict trade and financial access. Markets brace for ripple effects.",
      tradeWar: "Retaliatory tariffs are rising. Industry groups warn of higher costs.",
      blocFormed: "Multiple nations aligned their trade policies, creating a new economic bloc.",
      dealSigned: "A new trade agreement promises reduced barriers and more economic cooperation.",
      wtofiled: "A formal trade dispute was filed. Resolution could take several rounds.",
      gdpSurge: "Strong growth signals boost confidence. Key sectors are outperforming.",
      gdpContraction: "Economic contraction raises alarm. Policy makers are scrambling.",
    },
  },

  // ─────────────────────────────────────────────────────────────────
  // RESULTS SCREEN
  // Analysis text shown in the Report Card phase
  // ─────────────────────────────────────────────────────────────────
  results: {
    decisionAnalysis: {
      TRADE_DEAL:
        "Trade deal with {target} increased market access and GDP. Classic comparative advantage in action.",
      SANCTION:
        "Sanctions on {target} restricted their trade but also raised your import costs. Political leverage with economic trade-offs.",
      TARIFF:
        "Tariffs on {target} protected domestic industries but raised consumer prices. Classic protectionism deadweight loss.",
      FOREIGN_AID:
        "Aid to {target} built diplomatic goodwill and stabilized a key trading partner.",
      BLOC_FORM:
        "Forming a bloc created a preferential trade zone — trade creation inside, potential diversion outside.",
      BLOC_JOIN:
        "Joining this bloc expanded your trade network. Economic integration at work.",
      BREAK_AGREEMENT:
        "Breaking this agreement damaged trust but freed you from unfavorable terms. Reputation costs are real.",
      DEFAULT:
        "This decision shaped your nation's economic trajectory.",
    },
  },
};

export default SIMPLIFIED;
