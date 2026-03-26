export const SCENARIOS_11_20 = [
  {
    id: "manufacturing_reshoring_race",
    title: "The Great Reshoring",
    subtitle: "Nations unleash subsidy wars to lure factories home — and the race is turning ugly",
    urgencyLevel: "high",
    backgroundText: `After two decades of offshoring, the United Republic has announced a $480 billion "Make It Here" industrial package — the largest peacetime manufacturing subsidy in history. The legislation offers tax credits covering up to 35% of capital costs for semiconductor, EV battery, and pharmaceutical factories built on home soil within four years. Within 72 hours, the Europa Alliance countered with its own €320 billion "Industrial Sovereignty Fund," and Nihon State unveiled a ¥40 trillion domestic relocation grant scheme. Multinationals are now holding simultaneous meetings with six different governments, auctioning factory locations to the highest bidder. People's Federation state media has called the moves "economic aggression dressed as patriotism," warning of retaliatory measures against foreign firms still operating on its soil.

At the Summit, the reshoring race forces every delegation to make hard choices. Developing nations — Bharat Republic, Afria Union, and Amazonia — face the terrifying prospect of watching factories simply vanish from their territories as contracts expire and investment flows reverse. For wealthier nations, the subsidy arms race threatens fiscal blowouts and WTO violations. The fundamental question is whether nations can negotiate binding limits on industrial subsidies before a full subsidy war breaks out — or whether each will defect to protect its own manufacturing base, leaving the global trading system in tatters.`,
    featuredActions: ["subsidy", "trade_deal", "wto", "tariff", "bloc"],
    affectedNations: ["united_republic", "peoples_federation", "europa_alliance", "nihon_state", "bharat_republic", "afria_union"],
    startingModifiers: [
      { nationId: "united_republic", stat: "treasury", delta: -480 },
      { nationId: "united_republic", stat: "unemployment", delta: -1.2 },
      { nationId: "europa_alliance", stat: "treasury", delta: -320 },
      { nationId: "nihon_state", stat: "treasury", delta: -280 },
      { nationId: "peoples_federation", stat: "tradeBalance", delta: -85 },
      { nationId: "bharat_republic", stat: "unemployment", delta: 2.1 },
      { nationId: "afria_union", stat: "unemployment", delta: 3.4 },
      { nationId: "afria_union", stat: "gdp", delta: -42 },
      { nationId: "amazonia", stat: "gdp", delta: -38 },
      { nationId: "amazonia", stat: "unemployment", delta: 1.8 }
    ],
    bilateralModifiers: [
      { from: "peoples_federation", to: "united_republic", good: "manufacturing", multiplier: 0.65 },
      { from: "peoples_federation", to: "europa_alliance", good: "manufacturing", multiplier: 0.70 },
      { from: "bharat_republic", to: "united_republic", good: "manufacturing", multiplier: 0.75 },
      { from: "afria_union", to: "europa_alliance", good: "manufacturing", multiplier: 0.60 },
      { from: "united_republic", to: "bharat_republic", good: "finance", multiplier: 1.30 },
      { from: "nihon_state", to: "peoples_federation", good: "manufacturing", multiplier: 0.55 }
    ],
    eventTrigger: {
      timing: "mid_round",
      type: "crisis",
      text: "BREAKING: Three global automakers simultaneously announce factory relocations from People's Federation to United Republic, eliminating 340,000 jobs in a single press cycle.",
      mechanicalEffect: "People's Federation suffers an additional GDP delta of -95 and unemployment spike of +2.8; United Republic gains treasury revenue +60 from new corporate tax base; remaining factory-host nations see investment confidence fall, applying -5 politicalApproval to Bharat Republic and Afria Union."
    },
    ibConcepts: ["industrial policy", "subsidy and deadweight loss", "WTO rules and trade distortions", "infant industry argument", "comparative advantage erosion"],
    teachingNote: "This scenario illustrates how coordinated industrial subsidies constitute a classic prisoner's dilemma — individually rational for each nation, collectively destructive — and tests whether international institutions can enforce subsidy discipline."
  },

  {
    id: "global_interest_rate_shock",
    title: "The Fed Breaks the World",
    subtitle: "United Republic's central bank hikes rates to 7.5% — and capital is fleeing every emerging market on Earth",
    urgencyLevel: "critical",
    backgroundText: `The United Republic's Federal Reserve-equivalent has just raised its benchmark interest rate to 7.5% — a level not seen in 40 years — in a desperate bid to crush 9.2% domestic inflation driven by fiscal overspending and energy shocks. The announcement landed at 2:00 PM on a Tuesday, and by market close, the dollar had strengthened 14% against a basket of emerging-market currencies. In Bharat Republic, the rupee hit a historic low; Amazonia's real collapsed 18% in three sessions; Afria Union sovereign bonds are trading at distressed levels as foreign investors exit en masse. The People's Federation, holding $3.1 trillion in dollar-denominated reserves, is simultaneously the most insulated and most exposed player — insulated by capital controls, exposed by the crushing effect on its export customers' purchasing power.

The Summit convenes in a state of barely-contained panic. Developing nations are facing a brutal trilemma: raise their own interest rates to stem capital outflows (triggering recession), let currencies depreciate (importing inflation into already-stressed populations), or impose capital controls (spooking remaining investors). The United Republic delegation faces intense pressure to coordinate its monetary policy internationally — something its domestic politics makes nearly impossible. Meanwhile Norseland and Southern Cross, as commodity exporters with strong current accounts, find themselves in the paradoxical position of benefiting from dollar strength. Every bilateral trade agreement, debt arrangement, and investment flow at the Summit will be repriced against this new reality.`,
    featuredActions: ["aid", "trade_deal", "devalue", "resolution", "bloc"],
    affectedNations: ["united_republic", "bharat_republic", "amazonia", "afria_union", "peoples_federation", "norseland", "southern_cross", "petro_gulf_states"],
    startingModifiers: [
      { nationId: "united_republic", stat: "inflation", delta: -2.1 },
      { nationId: "united_republic", stat: "politicalApproval", delta: -8 },
      { nationId: "bharat_republic", stat: "inflation", delta: 4.2 },
      { nationId: "bharat_republic", stat: "gdp", delta: -156 },
      { nationId: "bharat_republic", stat: "treasury", delta: -48 },
      { nationId: "amazonia", stat: "inflation", delta: 6.8 },
      { nationId: "amazonia", stat: "gdp", delta: -118 },
      { nationId: "amazonia", stat: "treasury", delta: -55 },
      { nationId: "afria_union", stat: "gdp", delta: -72 },
      { nationId: "afria_union", stat: "inflation", delta: 5.5 },
      { nationId: "afria_union", stat: "unemployment", delta: 2.9 },
      { nationId: "norseland", stat: "tradeBalance", delta: 28 },
      { nationId: "southern_cross", stat: "tradeBalance", delta: 34 },
      { nationId: "petro_gulf_states", stat: "treasury", delta: 42 }
    ],
    bilateralModifiers: [
      { from: "united_republic", to: "bharat_republic", good: "finance", multiplier: 0.40 },
      { from: "united_republic", to: "amazonia", good: "finance", multiplier: 0.35 },
      { from: "united_republic", to: "afria_union", good: "finance", multiplier: 0.30 },
      { from: "peoples_federation", to: "afria_union", good: "finance", multiplier: 1.45 },
      { from: "petro_gulf_states", to: "bharat_republic", good: "finance", multiplier: 1.30 },
      { from: "norseland", to: "amazonia", good: "finance", multiplier: 1.20 }
    ],
    eventTrigger: {
      timing: "mid_round",
      type: "crisis",
      text: "BREAKING: Amazonia's central bank announces it cannot service $94 billion in dollar-denominated debt without emergency restructuring — the largest emerging-market default threat since Argentina 2001.",
      mechanicalEffect: "Amazonia treasury falls by an additional -94; all nations holding Amazonian bonds (Europa Alliance, United Republic) suffer politicalApproval -4; People's Federation gains a diplomatic opportunity — any aid offer to Amazonia grants +10 politicalApproval and a bilateral trade multiplier bonus of 1.25 on agriculture for 2 rounds."
    },
    ibConcepts: ["monetary policy transmission", "exchange rate systems", "balance of payments crisis", "impossible trinity", "contagion effects in international finance"],
    teachingNote: "This scenario makes tangible the 'impossible trinity' — students discover why nations cannot simultaneously maintain fixed exchange rates, free capital mobility, and independent monetary policy."
  },

  {
    id: "shipping_lane_crisis",
    title: "The Choke Points",
    subtitle: "Three critical maritime corridors blocked simultaneously — global freight costs up 400% overnight",
    urgencyLevel: "critical",
    backgroundText: `In the span of 96 hours, three of the world's most critical maritime chokepoints have been rendered impassable. A naval standoff in the South China Sea has forced commercial shipping to reroute around the Philippines, adding 11 days to trans-Pacific journeys. A Houthi-linked escalation has shut the Bab-el-Mandeb strait, forcing all Europe-Asia traffic around the Cape of Good Hope — adding $900,000 in fuel costs per voyage. And an unprecedented ice event has closed the key Northern Sea Route passage that Norseland and Southern Cross had been routing through. The Freightos Baltic Index has spiked 418% in four days. Just-in-time manufacturing across Nihon State and Europa Alliance has begun seizing up as components fail to arrive. Supermarket shelves in the United Republic's coastal cities are showing the first gaps.

The Summit faces the immediate reality that modern trade depends on a handful of narrow waterways that are now political weapons. Nations with large merchant fleets and naval capacity — United Republic, People's Federation, Nihon State — hold enormous power in this moment, while landlocked and import-dependent nations are entirely at their mercy. The Petro Gulf States suddenly wield outsized influence: their ports are the only efficient bypass hubs, and they are already charging premium berthing fees. Afria Union sees a perverse opportunity — its coastal ports could become re-routing nodes if infrastructure investment arrives fast enough. Every supply chain deal negotiated today will determine which nations absorb the shock and which profit from it.`,
    featuredActions: ["trade_deal", "aid", "sanction", "bloc", "resolution"],
    affectedNations: ["united_republic", "peoples_federation", "europa_alliance", "nihon_state", "petro_gulf_states", "afria_union", "southern_cross", "norseland"],
    startingModifiers: [
      { nationId: "europa_alliance", stat: "inflation", delta: 3.8 },
      { nationId: "europa_alliance", stat: "gdp", delta: -284 },
      { nationId: "nihon_state", stat: "gdp", delta: -198 },
      { nationId: "nihon_state", stat: "inflation", delta: 2.9 },
      { nationId: "bharat_republic", stat: "inflation", delta: 2.4 },
      { nationId: "bharat_republic", stat: "gdp", delta: -112 },
      { nationId: "petro_gulf_states", stat: "treasury", delta: 68 },
      { nationId: "petro_gulf_states", stat: "tradeBalance", delta: 45 },
      { nationId: "afria_union", stat: "tradeBalance", delta: 18 },
      { nationId: "amazonia", stat: "tradeBalance", delta: -38 },
      { nationId: "united_republic", stat: "inflation", delta: 1.6 },
      { nationId: "southern_cross", stat: "tradeBalance", delta: -52 }
    ],
    bilateralModifiers: [
      { from: "peoples_federation", to: "europa_alliance", good: "manufacturing", multiplier: 0.30 },
      { from: "peoples_federation", to: "nihon_state", good: "consumer_goods", multiplier: 0.35 },
      { from: "southern_cross", to: "nihon_state", good: "minerals", multiplier: 0.45 },
      { from: "southern_cross", to: "peoples_federation", good: "minerals", multiplier: 0.40 },
      { from: "petro_gulf_states", to: "bharat_republic", good: "energy", multiplier: 1.60 },
      { from: "amazonia", to: "europa_alliance", good: "agriculture", multiplier: 0.50 },
      { from: "afria_union", to: "europa_alliance", good: "agriculture", multiplier: 1.35 }
    ],
    eventTrigger: {
      timing: "mid_round",
      type: "crisis",
      text: "BREAKING: Nihon State's largest auto manufacturer halts production at all 14 domestic plants — 'we have zero buffer stock of semiconductor chips; lines go dark at midnight.'",
      mechanicalEffect: "Nihon State suffers GDP delta -85 and unemployment +1.9; any nation that has already negotiated a direct shipping corridor deal with Nihon State gains +15 treasury from emergency contract premiums; People's Federation may offer an 'emergency airlift' aid action worth +20 diplomatic favor with Nihon State."
    },
    ibConcepts: ["supply chain economics", "price elasticity of supply", "cost-push inflation", "strategic trade theory", "just-in-time production vulnerabilities"],
    teachingNote: "Students discover how geographic chokepoints transform abstract trade theory into concrete power asymmetries — and why supply chain resilience often conflicts with efficiency maximization."
  },

  {
    id: "big_tech_antitrust_breakup",
    title: "The Breakup Orders",
    subtitle: "Courts order the dissolution of three digital giants — $4.2 trillion in market cap evaporates in a week",
    urgencyLevel: "high",
    backgroundText: `A coordinated series of antitrust rulings — from the United Republic's Supreme Court, the Europa Alliance's Digital Markets Tribunal, and a landmark WTO digital trade panel — has ordered the structural breakup of three of the world's largest tech platforms. The decisions mandate the separation of cloud infrastructure from consumer services, forcing companies to divest either their data center arms or their consumer-facing platforms within 18 months. Global markets have shed $4.2 trillion in tech equity value across five trading sessions. More critically, the practical services that 4.8 billion people use daily — payment systems, logistics routing, agricultural price data, medical record platforms — are now legally in limbo as ownership structures are contested in 31 jurisdictions simultaneously.

The Summit must grapple with the fact that digital services have become invisible infrastructure — and no nation has a clear plan for what happens when that infrastructure is forcibly restructured. United Republic loses the most in market cap but could gain in long-run competition. People's Federation's state-owned tech champions see an extraordinary opening to fill the vacuum in markets where Western platforms are being unwound. Developing nations like Bharat Republic and Afria Union, which depend on these platforms for payments and e-commerce, face genuine service disruptions affecting hundreds of millions of citizens. The question of who controls the new successor entities — and under what data sovereignty rules — will define the digital economy for decades.`,
    featuredActions: ["trade_deal", "wto", "sanction", "bloc", "resolution"],
    affectedNations: ["united_republic", "peoples_federation", "europa_alliance", "bharat_republic", "afria_union", "nihon_state"],
    startingModifiers: [
      { nationId: "united_republic", stat: "gdp", delta: -420 },
      { nationId: "united_republic", stat: "tradeBalance", delta: -180 },
      { nationId: "europa_alliance", stat: "gdp", delta: -210 },
      { nationId: "peoples_federation", stat: "tradeBalance", delta: 95 },
      { nationId: "peoples_federation", stat: "gdp", delta: 140 },
      { nationId: "bharat_republic", stat: "gdp", delta: -88 },
      { nationId: "bharat_republic", stat: "unemployment", delta: 1.4 },
      { nationId: "afria_union", stat: "gdp", delta: -35 },
      { nationId: "nihon_state", stat: "gdp", delta: -95 },
      { nationId: "norseland", stat: "gdp", delta: -42 }
    ],
    bilateralModifiers: [
      { from: "united_republic", to: "bharat_republic", good: "services", multiplier: 0.50 },
      { from: "united_republic", to: "afria_union", good: "services", multiplier: 0.45 },
      { from: "united_republic", to: "europa_alliance", good: "services", multiplier: 0.60 },
      { from: "peoples_federation", to: "afria_union", good: "tech", multiplier: 1.55 },
      { from: "peoples_federation", to: "bharat_republic", good: "tech", multiplier: 1.40 },
      { from: "nihon_state", to: "united_republic", good: "tech", multiplier: 0.70 }
    ],
    eventTrigger: {
      timing: "mid_round",
      type: "announcement",
      text: "BREAKING: People's Federation announces 'Digital Silk Road 2.0' — offering free platform infrastructure to any developing nation that signs a data-sharing agreement with Beijing.",
      mechanicalEffect: "Any developing nation (Bharat Republic, Afria Union, Amazonia) that accepts gains GDP +45 and unemployment -1.2 but applies a bilateral services multiplier of 0.30 with United Republic and Europa Alliance; United Republic and Europa Alliance each lose politicalApproval -6 for each nation that defects."
    },
    ibConcepts: ["monopoly power and market failure", "digital trade and services", "data as a factor of production", "regulatory capture", "network externalities"],
    teachingNote: "This scenario exposes how digital monopolies straddle the line between private firms and public utilities — forcing students to weigh competition policy against service continuity and geopolitical rivalry."
  },

  {
    id: "sovereign_wealth_fund_power_play",
    title: "Petrodollar Offensive",
    subtitle: "Gulf sovereign wealth funds deploy $2.1 trillion to acquire ports, farms, and chip factories worldwide",
    urgencyLevel: "high",
    backgroundText: `The Petro Gulf States have announced the most aggressive sovereign wealth fund deployment in history: $2.1 trillion in coordinated acquisitions targeting strategic infrastructure across every major economic region. The shopping list is breathtaking in its ambition — deep-water ports in Southern Cross and Amazonia, semiconductor fabrication plants in Nihon State, pharmaceutical manufacturing in Bharat Republic, agricultural land across the Afria Union, and minority stakes in four of Europa Alliance's largest energy utilities. The acquisitions are structured through holding companies incorporated in neutral jurisdictions, making regulatory blocking orders legally complex. Petro Gulf States officials have been careful to frame every deal as "long-term partnership investment" — but defense ministries from Oslo to Tokyo are sounding alarms about critical infrastructure passing to foreign sovereign control.

At the Summit, the Petro Gulf States arrive as the wealthiest dealmakers in the room, able to offer any nation a transformative injection of capital — with strings attached. Nations desperate for investment (Afria Union, Amazonia, Bharat Republic) face a genuine dilemma: the capital would accelerate development by years, but at the cost of ceding operational influence over strategic assets. Wealthier nations face the politically explosive optics of selling off national infrastructure. United Republic and Europa Alliance must decide whether to coordinate on a multilateral investment screening framework — or whether each will quietly strike bilateral deals while publicly condemning the others for doing the same.`,
    featuredActions: ["trade_deal", "aid", "sanction", "wto", "resolution"],
    affectedNations: ["petro_gulf_states", "afria_union", "amazonia", "bharat_republic", "southern_cross", "nihon_state", "europa_alliance", "united_republic"],
    startingModifiers: [
      { nationId: "petro_gulf_states", stat: "tradeBalance", delta: -180 },
      { nationId: "petro_gulf_states", stat: "politicalApproval", delta: 12 },
      { nationId: "afria_union", stat: "treasury", delta: 85 },
      { nationId: "amazonia", stat: "treasury", delta: 72 },
      { nationId: "bharat_republic", stat: "treasury", delta: 95 },
      { nationId: "southern_cross", stat: "treasury", delta: 64 },
      { nationId: "nihon_state", stat: "treasury", delta: 110 },
      { nationId: "europa_alliance", stat: "politicalApproval", delta: -7 },
      { nationId: "united_republic", stat: "politicalApproval", delta: -5 }
    ],
    bilateralModifiers: [
      { from: "petro_gulf_states", to: "afria_union", good: "finance", multiplier: 1.80 },
      { from: "petro_gulf_states", to: "amazonia", good: "finance", multiplier: 1.75 },
      { from: "petro_gulf_states", to: "bharat_republic", good: "finance", multiplier: 1.65 },
      { from: "petro_gulf_states", to: "nihon_state", good: "finance", multiplier: 1.55 },
      { from: "united_republic", to: "petro_gulf_states", good: "finance", multiplier: 0.70 },
      { from: "europa_alliance", to: "petro_gulf_states", good: "finance", multiplier: 0.65 }
    ],
    eventTrigger: {
      timing: "mid_round",
      type: "announcement",
      text: "BREAKING: Afria Union's largest port — Lagos Deep Water Terminal, handling 34% of West African container traffic — has been quietly acquired by a Petro Gulf States holding company, revealed in leaked shareholder filings.",
      mechanicalEffect: "Afria Union receives treasury +55 but politicalApproval -9 from domestic backlash; Petro Gulf States gains a bilateral trade multiplier of 1.40 on all goods flowing through West African ports; United Republic and Europa Alliance each gain a one-time 'diplomatic pressure' action to attempt to reverse the acquisition via a resolution vote."
    },
    ibConcepts: ["foreign direct investment", "sovereign wealth funds", "strategic industries and national security", "capital account liberalization", "resource nationalism"],
    teachingNote: "Students confront the tension between the development-financing benefits of FDI and the sovereignty costs of selling critical infrastructure to state-controlled foreign entities."
  },

  {
    id: "brain_drain_emergency",
    title: "The Great Departure",
    subtitle: "Record 4.8 million skilled workers emigrate from developing nations in a single year — a human capital crisis",
    urgencyLevel: "high",
    backgroundText: `The International Labour Organization has just published its annual migration report, and the numbers are alarming: in the past twelve months, a record 4.8 million engineers, doctors, software developers, and finance professionals have permanently relocated from developing nations to the United Republic, Europa Alliance, and Norseland. Bharat Republic alone lost 940,000 IT graduates — roughly 18% of its annual tech output — to foreign recruitment campaigns. Afria Union's doctor-to-patient ratio has fallen to critical levels in seven countries as medical professionals depart for European hospitals offering eight times local salaries. The People's Federation, facing its own demographic crisis, has quietly begun recruiting African engineers with above-market offers. Meanwhile, the receiving nations — enjoying a productivity windfall from elite imported talent — are seeing domestic political backlash from workers who feel wages are being suppressed by the influx.

The Summit faces the paradox that the free movement of people, often celebrated as a human right, is actively hollowing out the human capital base of developing economies. United Republic and Europa Alliance receive enormous economic benefits from brain drain but face domestic political costs. Developing nations need to either raise wages (expensive), restrict emigration (politically toxic), or find creative mechanisms to capture remittances and diaspora investment. The question of whether developed nations owe compensation — through aid, technology transfer, or preferential trade terms — for the human capital they are effectively importing for free will be one of the most contentious negotiations at the Summit.`,
    featuredActions: ["aid", "trade_deal", "resolution", "subsidy", "bloc"],
    affectedNations: ["bharat_republic", "afria_union", "amazonia", "united_republic", "europa_alliance", "norseland", "peoples_federation"],
    startingModifiers: [
      { nationId: "bharat_republic", stat: "gdp", delta: -185 },
      { nationId: "bharat_republic", stat: "unemployment", delta: -0.8 },
      { nationId: "bharat_republic", stat: "politicalApproval", delta: -11 },
      { nationId: "afria_union", stat: "gdp", delta: -95 },
      { nationId: "afria_union", stat: "unemployment", delta: -1.2 },
      { nationId: "afria_union", stat: "politicalApproval", delta: -14 },
      { nationId: "amazonia", stat: "gdp", delta: -68 },
      { nationId: "united_republic", stat: "gdp", delta: 185 },
      { nationId: "united_republic", stat: "politicalApproval", delta: -6 },
      { nationId: "europa_alliance", stat: "gdp", delta: 145 },
      { nationId: "europa_alliance", stat: "politicalApproval", delta: -5 },
      { nationId: "norseland", stat: "gdp", delta: 48 }
    ],
    bilateralModifiers: [
      { from: "bharat_republic", to: "united_republic", good: "services", multiplier: 1.45 },
      { from: "bharat_republic", to: "europa_alliance", good: "services", multiplier: 1.40 },
      { from: "afria_union", to: "europa_alliance", good: "services", multiplier: 1.35 },
      { from: "afria_union", to: "norseland", good: "services", multiplier: 1.30 },
      { from: "bharat_republic", to: "peoples_federation", good: "services", multiplier: 0.80 },
      { from: "amazonia", to: "united_republic", good: "services", multiplier: 1.25 }
    ],
    eventTrigger: {
      timing: "mid_round",
      type: "crisis",
      text: "BREAKING: Bharat Republic's IT Minister announces a 'Human Capital Emergency' — hospitals in three states have fallen below WHO minimum staffing levels as 1,200 doctors depart in a single month.",
      mechanicalEffect: "Bharat Republic suffers politicalApproval -8 and GDP -55; any nation that offers a binding 'remittance reinvestment fund' aid package of 30+ treasury units to Bharat Republic gains bilateral services trade multiplier 1.35 and +8 politicalApproval globally; Bharat Republic gains the option to levy an 'emigration bond' quota action reducing outflows."
    },
    ibConcepts: ["human capital theory", "factor mobility", "externalities of migration", "remittances and development economics", "Dutch disease"],
    teachingNote: "Brain drain makes visceral the tension between individual economic freedom (to emigrate) and collective welfare (the origin nation's human capital base) — a case study in negative externalities with no easy Pigouvian fix."
  },

  {
    id: "agricultural_biotech_dispute",
    title: "Patent Wars on the Farm",
    subtitle: "Three agri-biotech firms hold patents on 78% of global staple crop seeds — developing nations declare food sovereignty emergency",
    urgencyLevel: "high",
    backgroundText: `A bombshell report from the UN Food and Agriculture Organization has revealed that three corporations headquartered in United Republic and Europa Alliance now hold enforceable patents on genetic traits used in 78% of commercially planted wheat, rice, and maize varieties worldwide. The patents — acquired through two decades of aggressive licensing deals and seed company acquisitions — legally require farmers in 94 countries to purchase new certified seeds each season rather than replanting saved stock, a practice as old as agriculture itself. Bharat Republic's Supreme Court has ruled these patents unenforceable within its borders, triggering immediate threats of WTO dispute proceedings and trade sanctions. Afria Union's agriculture ministers have convened an emergency session calling for a "Seed Commons Treaty" that would declare staple crop genetics a global public good. Amazonia's government, facing pressure from its own large agricultural sector which depends on patented soybean strains, is caught in the middle.

The Summit must navigate a collision between two legitimate principles: intellectual property rights that incentivize innovation, and food sovereignty rights that protect small farmers' ability to grow food without paying annual licensing fees to foreign corporations. United Republic and Europa Alliance face domestic pressure from their powerful agri-biotech lobbies to defend IP rights at all costs. Developing nations see this as a direct extension of colonial-era resource extraction — just applied to genetic information rather than physical land. Southern Cross, a major agricultural exporter dependent on patented crop varieties, faces the uncomfortable position of being a wealthy commodity producer whose economic model depends on the IP regime developing nations want dismantled.`,
    featuredActions: ["wto", "sanction", "trade_deal", "resolution", "tariff"],
    affectedNations: ["bharat_republic", "afria_union", "amazonia", "united_republic", "europa_alliance", "southern_cross", "peoples_federation"],
    startingModifiers: [
      { nationId: "bharat_republic", stat: "politicalApproval", delta: 10 },
      { nationId: "bharat_republic", stat: "tradeBalance", delta: -35 },
      { nationId: "afria_union", stat: "politicalApproval", delta: 8 },
      { nationId: "afria_union", stat: "gdp", delta: -62 },
      { nationId: "amazonia", stat: "tradeBalance", delta: -28 },
      { nationId: "united_republic", stat: "tradeBalance", delta: 45 },
      { nationId: "united_republic", stat: "politicalApproval", delta: -7 },
      { nationId: "europa_alliance", stat: "tradeBalance", delta: 38 },
      { nationId: "southern_cross", stat: "tradeBalance", delta: -18 },
      { nationId: "peoples_federation", stat: "politicalApproval", delta: 6 }
    ],
    bilateralModifiers: [
      { from: "united_republic", to: "bharat_republic", good: "agriculture", multiplier: 0.40 },
      { from: "united_republic", to: "afria_union", good: "agriculture", multiplier: 0.35 },
      { from: "europa_alliance", to: "afria_union", good: "agriculture", multiplier: 0.45 },
      { from: "peoples_federation", to: "afria_union", good: "agriculture", multiplier: 1.50 },
      { from: "amazonia", to: "europa_alliance", good: "agriculture", multiplier: 0.75 },
      { from: "southern_cross", to: "bharat_republic", good: "agriculture", multiplier: 0.70 }
    ],
    eventTrigger: {
      timing: "mid_round",
      type: "vote",
      text: "BREAKING: An emergency UN General Assembly vote on the 'Seed Commons Resolution' passes 142-18 — but has no binding legal force without Summit endorsement.",
      mechanicalEffect: "Nations that endorse the resolution gain politicalApproval +10 and bilateral agriculture multiplier 1.30 with all developing nations; nations that block the resolution gain tradeBalance +25 but suffer politicalApproval -12 globally and a bilateral agriculture multiplier of 0.50 with Bharat Republic, Afria Union, and Amazonia."
    },
    ibConcepts: ["intellectual property rights as trade barriers", "public goods vs. private goods", "terms of trade", "food security and market failure", "TRIPS agreement and development"],
    teachingNote: "This scenario uses seed patents as a lens for understanding how IP regimes can simultaneously incentivize innovation and create monopoly rents that function as a hidden tax on the world's poorest farmers."
  },

  {
    id: "tourism_collapse",
    title: "Empty Skies",
    subtitle: "Geopolitical tensions slash international tourism 58% — economies built on visitors face existential collapse",
    urgencyLevel: "high",
    backgroundText: `A cascade of travel advisories, airline route cancellations, and border restrictions — triggered by three simultaneous diplomatic crises on different continents — has caused international tourism to collapse 58% from its post-pandemic peak in just eight months. The numbers are staggering in their human impact: 340 million fewer tourist arrivals globally, $1.9 trillion in lost travel spending, and 280 million hospitality and transport jobs at risk. Petro Gulf States, which had invested $380 billion in tourism megaprojects — from desert resorts to artificial islands — as part of their economic diversification strategy, are watching occupancy rates fall from 74% to 31%. Norseland's fjord tourism, which had become a major component of its non-oil economy, has seen bookings collapse 67%. Even Southern Cross, dependent on Asian tourist spending, reports its international airports processing one-third of prior-year passenger volumes.

The geopolitical roots of the crisis are as important as its economic consequences: tourists are staying home because they no longer feel the world is safe or welcoming. Summit delegates must confront the fact that their diplomatic failures — the arms escalations, the hostile rhetoric, the visa restrictions they imposed on each other's citizens — have had real economic costs on innocent service-sector workers worldwide. Restoring tourism requires not just policy measures but genuine diplomatic de-escalation, making this scenario unusual in that economic recovery is directly contingent on political reconciliation. Nations with large tourism sectors have strong incentives to push for a comprehensive diplomatic normalization agreement — even if that means backing down on positions they've held for years.`,
    featuredActions: ["trade_deal", "resolution", "aid", "sanction", "bloc"],
    affectedNations: ["petro_gulf_states", "norseland", "southern_cross", "bharat_republic", "afria_union", "europa_alliance"],
    startingModifiers: [
      { nationId: "petro_gulf_states", stat: "gdp", delta: -148 },
      { nationId: "petro_gulf_states", stat: "unemployment", delta: 3.8 },
      { nationId: "norseland", stat: "gdp", delta: -78 },
      { nationId: "norseland", stat: "unemployment", delta: 2.4 },
      { nationId: "southern_cross", stat: "gdp", delta: -112 },
      { nationId: "southern_cross", stat: "unemployment", delta: 2.1 },
      { nationId: "bharat_republic", stat: "gdp", delta: -94 },
      { nationId: "bharat_republic", stat: "unemployment", delta: 1.8 },
      { nationId: "afria_union", stat: "gdp", delta: -52 },
      { nationId: "afria_union", stat: "unemployment", delta: 2.6 },
      { nationId: "europa_alliance", stat: "gdp", delta: -185 },
      { nationId: "europa_alliance", stat: "unemployment", delta: 1.4 }
    ],
    bilateralModifiers: [
      { from: "nihon_state", to: "southern_cross", good: "services", multiplier: 0.35 },
      { from: "peoples_federation", to: "southern_cross", good: "services", multiplier: 0.30 },
      { from: "peoples_federation", to: "petro_gulf_states", good: "services", multiplier: 0.40 },
      { from: "europa_alliance", to: "norseland", good: "services", multiplier: 0.50 },
      { from: "united_republic", to: "europa_alliance", good: "services", multiplier: 0.55 },
      { from: "bharat_republic", to: "petro_gulf_states", good: "services", multiplier: 0.45 }
    ],
    eventTrigger: {
      timing: "mid_round",
      type: "opportunity",
      text: "BREAKING: A joint summit communiqué on 'travel normalization' is circulated — nations that sign within this round unlock visa-free corridors and receive an immediate tourist spending recovery multiplier.",
      mechanicalEffect: "Each nation that signs the communiqué receives GDP +40 and unemployment -0.8 in the following round; tourism-dependent nations (Petro Gulf States, Norseland, Southern Cross) receive an additional GDP +25; nations that refuse to sign are publicly listed as 'travel advisory states' and suffer politicalApproval -8."
    },
    ibConcepts: ["income elasticity of demand for tourism", "services trade and invisibles", "multiplier effect in local economies", "diplomatic externalities on economic activity", "diversification vs. specialization"],
    teachingNote: "Tourism collapse demonstrates how the income elasticity of demand for international travel makes tourism-dependent economies particularly vulnerable to non-economic shocks, and how geopolitical instability functions as a negative externality on service economies."
  },

  {
    id: "debt_for_nature_swap",
    title: "Green Debt Jubilee",
    subtitle: "The IMF proposes $840 billion in debt cancellation — if developing nations lock away their most biodiverse ecosystems",
    urgencyLevel: "medium",
    backgroundText: `After years of incremental negotiations, the IMF and World Bank have jointly proposed the most ambitious debt restructuring program since the Heavily Indebted Poor Countries initiative: $840 billion in sovereign debt cancellation for developing nations, contingent on legally binding protection of specified high-biodiversity ecosystems for a minimum of 50 years. Under the proposal, Amazonia could cancel $285 billion of its debt by placing 180 million hectares of Amazon rainforest under permanent conservation easement. Afria Union nations could collectively cancel $195 billion by protecting the Congo Basin. The terms are legally unprecedented — enforcement would be managed by an international conservation court with the power to reinstate debt if protections are violated. Creditor nations (United Republic, Europa Alliance, Norseland) that forgive the debt receive carbon sequestration credits they can use to offset domestic emissions targets.

The proposal sounds generous, but it is generating fierce political controversy in every nation it touches. In Amazonia, powerful agricultural and mining lobbies are calling it "ecological colonialism" — wealthy nations protecting their industries from carbon tariffs by locking away developing-nation land. In Afria Union, there is deep suspicion that conservation easements will restrict economic development rights for generations. Creditor nations face domestic pressure from bondholders who will take losses on forgiven debt. But the underlying math is undeniable: for every dollar of debt canceled, economists estimate $3.80 in climate and biodiversity value is preserved for the global commons. The Summit must determine whether this extraordinary bargain can be structured fairly — and whether the geopolitical will exists to close it.`,
    featuredActions: ["aid", "resolution", "trade_deal", "subsidy", "wto"],
    affectedNations: ["amazonia", "afria_union", "bharat_republic", "united_republic", "europa_alliance", "norseland", "peoples_federation"],
    startingModifiers: [
      { nationId: "amazonia", stat: "treasury", delta: 285 },
      { nationId: "amazonia", stat: "tradeBalance", delta: -45 },
      { nationId: "amazonia", stat: "politicalApproval", delta: -8 },
      { nationId: "afria_union", stat: "treasury", delta: 195 },
      { nationId: "afria_union", stat: "tradeBalance", delta: -32 },
      { nationId: "bharat_republic", stat: "treasury", delta: 125 },
      { nationId: "united_republic", stat: "treasury", delta: -185 },
      { nationId: "united_republic", stat: "politicalApproval", delta: 8 },
      { nationId: "europa_alliance", stat: "treasury", delta: -220 },
      { nationId: "europa_alliance", stat: "politicalApproval", delta: 9 },
      { nationId: "norseland", stat: "treasury", delta: -65 },
      { nationId: "norseland", stat: "politicalApproval", delta: 7 }
    ],
    bilateralModifiers: [
      { from: "amazonia", to: "europa_alliance", good: "agriculture", multiplier: 0.60 },
      { from: "amazonia", to: "united_republic", good: "agriculture", multiplier: 0.65 },
      { from: "afria_union", to: "europa_alliance", good: "agriculture", multiplier: 0.55 },
      { from: "peoples_federation", to: "amazonia", good: "finance", multiplier: 1.45 },
      { from: "peoples_federation", to: "afria_union", good: "finance", multiplier: 1.40 },
      { from: "norseland", to: "amazonia", good: "finance", multiplier: 1.30 }
    ],
    eventTrigger: {
      timing: "mid_round",
      type: "opportunity",
      text: "BREAKING: Satellite data confirms Amazon deforestation has accelerated 22% this quarter — scientists warn the ecosystem could pass its tipping point within 18 months if protection deals are not signed now.",
      mechanicalEffect: "Any nation that delays endorsing the debt-for-nature framework suffers politicalApproval -6 from global environmental pressure; if Amazonia signs within this round, it gains an additional GDP bonus of +65 from 'green premium' export pricing; People's Federation may offer an alternative 'development finance' counter-proposal that gives Amazonia treasury +180 with no conservation strings attached."
    },
    ibConcepts: ["public goods and global commons", "externalities and Coase theorem", "debt sustainability analysis", "conditional aid and moral hazard", "intergenerational equity"],
    teachingNote: "Debt-for-nature swaps illustrate how negative externalities from deforestation can potentially be internalized through novel financial instruments — but also how power asymmetries between creditors and debtors complicate ostensibly 'win-win' deals."
  },

  {
    id: "ai_automation_displacement",
    title: "The Machine Transition",
    subtitle: "Automated factories eliminate 38 million manufacturing jobs in 24 months — governments have no playbook",
    urgencyLevel: "critical",
    backgroundText: `The automation wave that economists debated for a decade has arrived faster than any forecast model predicted. In 24 months, the deployment of third-generation robotic assembly systems and AI-driven logistics platforms has eliminated an estimated 38 million manufacturing and logistics jobs globally. The disruption is asymmetric in ways that are reshaping geopolitics: People's Federation, the world's largest manufacturer, has seen 14 million factory jobs vanish as its own state-owned enterprises rush to automate to stay competitive with United Republic and Europa Alliance robotics firms. Nihon State's famed auto sector has reduced its human workforce by 31% while increasing output. The cruelest blow has landed on nations that were using manufacturing as their development ladder — Bharat Republic had planned to absorb 85 million new workers into light manufacturing over the next decade, and that pathway is now gone. Afria Union faces a demographic catastrophe: 60% of its population is under 25, and the manufacturing jobs that were supposed to absorb them no longer exist.

At the Summit, automation transforms every other negotiation. Trade deals designed around human comparative advantage in low-wage manufacturing are obsolete overnight. Tax revenues from corporate profits are surging while wage-based tax revenues collapse — creating a structural fiscal crisis in every nation that funded its welfare state through income tax. The People's Federation and United Republic, the two dominant robotic manufacturers, wield new leverage: they control the technology that every other nation must either buy, license, or develop domestically. The Summit must determine: who pays for the transition, who controls the technology, and whether any international framework can prevent the social unrest already visible in 40 cities on six continents from escalating into something more dangerous.`,
    featuredActions: ["subsidy", "trade_deal", "aid", "wto", "resolution", "sanction"],
    affectedNations: ["peoples_federation", "united_republic", "nihon_state", "bharat_republic", "afria_union", "amazonia", "europa_alliance"],
    startingModifiers: [
      { nationId: "peoples_federation", stat: "gdp", delta: 380 },
      { nationId: "peoples_federation", stat: "unemployment", delta: 4.2 },
      { nationId: "peoples_federation", stat: "politicalApproval", delta: -12 },
      { nationId: "united_republic", stat: "gdp", delta: 290 },
      { nationId: "united_republic", stat: "unemployment", delta: 2.8 },
      { nationId: "united_republic", stat: "politicalApproval", delta: -10 },
      { nationId: "nihon_state", stat: "gdp", delta: 185 },
      { nationId: "nihon_state", stat: "unemployment", delta: 3.1 },
      { nationId: "europa_alliance", stat: "gdp", delta: 220 },
      { nationId: "europa_alliance", stat: "unemployment", delta: 2.2 },
      { nationId: "bharat_republic", stat: "unemployment", delta: 5.8 },
      { nationId: "bharat_republic", stat: "gdp", delta: -148 },
      { nationId: "bharat_republic", stat: "politicalApproval", delta: -16 },
      { nationId: "afria_union", stat: "unemployment", delta: 7.4 },
      { nationId: "afria_union", stat: "gdp", delta: -95 },
      { nationId: "afria_union", stat: "politicalApproval", delta: -18 },
      { nationId: "amazonia", stat: "unemployment", delta: 3.6 },
      { nationId: "amazonia", stat: "gdp", delta: -72 }
    ],
    bilateralModifiers: [
      { from: "united_republic", to: "bharat_republic", good: "tech", multiplier: 1.55 },
      { from: "united_republic", to: "afria_union", good: "tech", multiplier: 1.50 },
      { from: "peoples_federation", to: "afria_union", good: "manufacturing", multiplier: 1.60 },
      { from: "peoples_federation", to: "amazonia", good: "manufacturing", multiplier: 1.45 },
      { from: "nihon_state", to: "bharat_republic", good: "vehicles", multiplier: 0.50 },
      { from: "bharat_republic", to: "united_republic", good: "manufacturing", multiplier: 0.40 },
      { from: "afria_union", to: "europa_alliance", good: "manufacturing", multiplier: 0.35 }
    ],
    eventTrigger: {
      timing: "mid_round",
      type: "crisis",
      text: "BREAKING: General strikes paralyze Bharat Republic's 12 largest cities — 22 million workers walk out as unemployment hits 19.4% in manufacturing provinces; three state governments have requested federal emergency powers.",
      mechanicalEffect: "Bharat Republic suffers GDP -95 and politicalApproval -14; any nation that offers a technology transfer aid package (minimum 40 treasury) gains bilateral tech multiplier 1.40 with Bharat Republic and global politicalApproval +7; if no aid is offered within the round, Bharat Republic defaults on $55 billion in bonds, triggering contagion effects: all nations suffer treasury -15."
    },
    ibConcepts: ["structural unemployment", "technological change and factor substitution", "Luddite fallacy vs. genuine displacement", "universal basic income economics", "Schumpeterian creative destruction"],
    teachingNote: "AI displacement makes concrete the difference between frictional, cyclical, and structural unemployment — and forces students to grapple with whether the standard 'retraining' prescription is adequate when entire occupational categories are eliminated simultaneously."
  }
];
