# SUMMIT — Scenario Generation Prompt Templates

These five templates can be pasted into ChatGPT, Gemini, or Claude to generate
new round scenarios for SUMMIT. Each template produces output in the exact shape
expected by `scenarios.js`.

Replace the values inside `[square brackets]` with your desired parameters before
pasting. You can leave optional fields empty and the model will invent plausible
values.

---

## Template 1 — Geopolitical Trade Conflict

Use this for scenarios centred on a bilateral or multilateral tension between major
powers (tech wars, sanctions, tariff escalation, supply-chain decoupling).

```
You are designing a round scenario for SUMMIT, a multiplayer economics diplomacy
game for IB HL Economics students. The game has 10 nations: United Republic (USA),
People's Federation (China), Europa Alliance (EU), Nihon State (Japan),
Bharat Republic (India), Amazonia (Brazil), Petro Gulf States (Saudi/UAE),
Afria Union (Nigeria/Kenya), Southern Cross (Australia), and Norseland (Norway/Sweden).

Generate a scenario object (valid JSON) for a round focused on this conflict:
[DESCRIBE THE CONFLICT IN 1-2 SENTENCES — e.g. "a semiconductor export-control war
between the United Republic and People's Federation that forces other nations to
choose sides"]

Requirements:
1. "title": a dramatic 4-8 word headline (e.g. "The Silicon Curtain")
2. "subtitle": one sentence summarising the economic stakes
3. "backgroundText": exactly two paragraphs separated by \n\n
   - Paragraph 1 (90-120 words): the global context and how this crisis emerged
   - Paragraph 2 (80-110 words): what choices players face this round and why tensions are high
4. "urgencyLevel": one of "low" | "medium" | "high" | "critical"
5. "featuredActions": array of 2-4 action ids from this list that should glow/be
   highlighted — tariff, trade_deal, subsidy, quota, bloc, devalue, sanction, wto, aid, resolution
6. "startingModifiers": array of objects { nationId, stat, delta } applying economic
   shocks to nations most affected. Stats: tradeBalance ($B), politicalApproval (%),
   currencyStrength (index), gdpGrowthRate (%), inflation (%), unemployment (%), treasury ($B)
7. "bilateralModifiers": array of objects { from, to, good, multiplier } that scale
   specific trade flows. Goods: tech, services, agriculture, energy, manufacturing,
   minerals, vehicles, consumer_goods, pharma, finance
8. "eventTriggers": array of 2 trigger objects { timing, type, text, affectedNations }
   - timing: "mid_round" for one, "late_round" for the other
   - type: "announcement" | "market_shock" | "policy_response" | "sanction_threat"
   - text: a 1-2 sentence news-wire-style announcement
9. "ibConcepts": array of 3-5 IB Economics HL syllabus concepts demonstrated by this
   scenario (e.g. "comparative_advantage", "trade_barriers", "terms_of_trade",
   "exchange_rates", "market_failure", "externalities", "balance_of_payments")
10. "aiPersonalityShift": object mapping nationId to behaviour descriptor
    ("aggressive" | "defensive" | "opportunistic" | "cooperative" | "cautious")
    for 3-4 nations most affected

Return ONLY the JSON object. No markdown fences. No extra commentary.
```

---

## Template 2 — Resource & Commodity Shock

Use this for scenarios driven by a supply-side crisis in a key commodity
(oil price spike, rare-earth embargo, food shortage, water scarcity).

```
You are designing a round scenario for SUMMIT, a multiplayer economics diplomacy
game for IB HL Economics students. The 10 nations are: United Republic (USA),
People's Federation (China), Europa Alliance (EU), Nihon State (Japan),
Bharat Republic (India), Amazonia (Brazil), Petro Gulf States (Saudi/UAE),
Afria Union (Nigeria/Kenya), Southern Cross (Australia), and Norseland (Norway/Sweden).

Generate a scenario object (valid JSON) for a commodity shock round:
Commodity affected: [e.g. "lithium", "wheat", "crude oil", "rare-earth elements"]
Cause of shock: [e.g. "drought", "cartel production cut", "export embargo", "mine disaster"]
Nations with surplus: [e.g. "Amazonia, Southern Cross"]
Nations most vulnerable: [e.g. "Bharat Republic, Afria Union, Nihon State"]

Requirements — produce a JSON object with ALL of these keys:
1. "title": 4-8 word dramatic title
2. "subtitle": one-sentence economic framing
3. "backgroundText": two paragraphs separated by \n\n (90-120 words each)
   - Paragraph 1: how the commodity shock developed and who is affected
   - Paragraph 2: the strategic dilemma for both surplus and deficit nations
4. "urgencyLevel": "high" or "critical" (commodity shocks are usually severe)
5. "featuredActions": 2-4 action ids that are most relevant
   (likely include "quota", "trade_deal", "aid" for commodity scenarios)
6. "startingModifiers": stat shocks for affected nations
   - Surplus nations: positive tradeBalance and politicalApproval
   - Deficit nations: negative tradeBalance, positive inflation, negative politicalApproval
7. "bilateralModifiers": scale the relevant commodity flows
   - Multipliers above 1.3 for high-demand corridors
   - Multipliers below 0.7 for disrupted corridors
8. "eventTriggers": 2 triggers (mid_round + late_round)
   - Mid-round: the moment the shortage becomes acute / publicly acknowledged
   - Late-round: international pressure or retaliation
9. "ibConcepts": 3-5 relevant IB concepts (suggest: "supply_shocks",
   "price_elasticity", "market_intervention", "terms_of_trade", "food_security",
   "resource_curse", "Dutch_disease")
10. "aiPersonalityShift": 3-4 nations with descriptors

Return ONLY the JSON object. No markdown fences.
```

---

## Template 3 — Financial Crisis & Contagion

Use this for scenarios where monetary instability, debt crises, or currency
speculation threaten to spill across borders.

```
You are designing a round scenario for SUMMIT, an IB Economics HL diplomacy game.
The 10 nations are: United Republic (USA), People's Federation (China),
Europa Alliance (EU), Nihon State (Japan), Bharat Republic (India), Amazonia (Brazil),
Petro Gulf States (Saudi/UAE), Afria Union (Nigeria/Kenya), Southern Cross (Australia),
Norseland (Norway/Sweden).

Generate a scenario (valid JSON) for a financial contagion round.
Core crisis: [e.g. "sovereign debt default risk in two emerging economies",
"speculative currency attack on Amazonia", "banking crisis spreading from Europa Alliance"]
Epicentre nation(s): [e.g. "Amazonia, Afria Union"]
Safe-haven beneficiaries: [e.g. "Norseland, United Republic"]
Creditor with leverage: [e.g. "People's Federation"]

Produce a JSON object with ALL these keys:
1. "title": dramatic 4-8 word title
2. "subtitle": one sentence capturing the financial stakes
3. "backgroundText": two paragraphs \n\n-separated (90-120 words each)
   - Paragraph 1: how the financial crisis developed, debt-to-GDP context, contagion risk
   - Paragraph 2: geopolitical dimension — who is offering bailouts, at what conditions,
     and what it means for global power balance
4. "urgencyLevel": "critical"
5. "featuredActions": include "aid", "resolution", "devalue", and one or two others
6. "startingModifiers":
   - Crisis nations: negative treasury, negative currencyStrength, positive inflation,
     negative politicalApproval
   - Safe-haven nations: positive currencyStrength, positive treasury
7. "bilateralModifiers": amplify financial/services flows from creditors to debtors
   (multiplier 1.3-1.6), reduce them from traditional Western lenders (0.6-0.8)
8. "eventTriggers":
   - mid_round: credit-rating downgrade or capital-flight announcement
   - late_round: emergency IMF vote or a creditor's conditional bailout offer
9. "ibConcepts": 4-5 from ("foreign_debt", "exchange_rates", "monetary_policy",
   "development_economics", "aid_effectiveness", "moral_hazard", "balance_of_payments")
10. "aiPersonalityShift": 3-4 nations

Return ONLY the JSON object. No markdown fences.
```

---

## Template 4 — Industrial Policy & Bloc Formation

Use this for scenarios where nations form competing economic alliances, industrial
policy creates subsidy races, or regional integration reshapes comparative advantage.

```
You are designing a round scenario for SUMMIT, an IB Economics HL diplomacy game.
Nations: United Republic (USA), People's Federation (China), Europa Alliance (EU),
Nihon State (Japan), Bharat Republic (India), Amazonia (Brazil),
Petro Gulf States (Saudi/UAE), Afria Union (Nigeria/Kenya), Southern Cross (Australia),
Norseland (Norway/Sweden).

Generate a scenario (valid JSON) for an industrial policy / bloc-formation round.
Policy trigger: [e.g. "competing clean-energy subsidy packages", "rival AI investment
programmes", "two separate regional trade agreements seeking membership from the same
swing nations"]
Bloc A nations: [e.g. "United Republic, Europa Alliance, Nihon State"]
Bloc B nations: [e.g. "People's Federation, Bharat Republic, Amazonia"]
Swing nations: [e.g. "Afria Union, Southern Cross, Norseland"]

Produce a JSON object with ALL these keys:
1. "title": 4-8 word title
2. "subtitle": one sentence on the economic integration stakes
3. "backgroundText": two paragraphs \n\n-separated (90-120 words each)
   - Paragraph 1: the industrial policy trigger and how two rival blocs are forming
   - Paragraph 2: why swing nations hold the balance of power this round
4. "urgencyLevel": "medium" or "high"
5. "featuredActions": include "bloc", "subsidy", "trade_deal", optionally "wto"
6. "startingModifiers": modest positive shocks to Bloc A and B anchor nations
   (gdpGrowthRate +0.3 to +0.6), mild negative to swing nations (uncertainty penalty)
7. "bilateralModifiers": boost intra-bloc manufacturing and tech flows (1.15-1.30),
   slightly reduce cross-bloc flows (0.85-0.90)
8. "eventTriggers":
   - mid_round: a swing nation publicly announces it is "evaluating both offers"
   - late_round: one Bloc makes a dramatic concession (tariff removal or investment pledge)
     to recruit a swing nation
9. "ibConcepts": 3-5 from ("trading_blocs", "economic_integration", "subsidies",
   "comparative_advantage", "trade_creation", "trade_diversion", "economies_of_scale")
10. "aiPersonalityShift": 3-4 nations

Return ONLY the JSON object. No markdown fences.
```

---

## Template 5 — Climate & Environmental Trade Shock

Use this for scenarios where environmental policy, carbon pricing, or climate-
related supply disruptions create new trade winners and losers.

```
You are designing a round scenario for SUMMIT, an IB Economics HL diplomacy game.
Nations: United Republic (USA), People's Federation (China), Europa Alliance (EU),
Nihon State (Japan), Bharat Republic (India), Amazonia (Brazil),
Petro Gulf States (Saudi/UAE), Afria Union (Nigeria/Kenya), Southern Cross (Australia),
Norseland (Norway/Sweden).

Generate a scenario (valid JSON) for a climate-economy round.
Environmental event/policy: [e.g. "Europa Alliance introduces a Carbon Border
Adjustment Mechanism (CBAM) targeting imports from high-emission producers",
"catastrophic flooding disrupts Southern Cross mining exports",
"global carbon pricing treaty creates winners and losers overnight"]
High-emission / penalised nations: [e.g. "People's Federation, Amazonia, Petro Gulf"]
Green-transition beneficiaries: [e.g. "Norseland, Europa Alliance"]
Vulnerable developing nations: [e.g. "Afria Union, Bharat Republic"]

Produce a JSON object with ALL these keys:
1. "title": 4-8 word title that captures the environmental-economic tension
2. "subtitle": one sentence
3. "backgroundText": two paragraphs \n\n-separated (90-120 words each)
   - Paragraph 1: the environmental trigger, which nations are hit hardest,
     and the immediate trade/financial consequences
   - Paragraph 2: the diplomatic dimension — who is demanding policy change,
     who is resisting, and the development-equity tension
4. "urgencyLevel": "high" or "critical"
5. "featuredActions": include "wto", "sanction" or "tariff" for the CBAM mechanism;
   "aid" and "resolution" for development-equity dimension
6. "startingModifiers":
   - High-emission nations: negative tradeBalance, negative politicalApproval
   - Green beneficiaries: positive tradeBalance
   - Developing nations: mixed — negative tradeBalance but potential aid opportunities
7. "bilateralModifiers": reduce high-carbon goods flows from penalised nations (0.70-0.85),
   boost clean-tech and energy exports from green nations (1.20-1.40)
8. "eventTriggers":
   - mid_round: the CBAM / climate policy officially takes effect, first tariffs collected
   - late_round: a coalition of developing nations files a WTO complaint arguing
     green trade measures are disguised protectionism
9. "ibConcepts": 4-5 from ("externalities", "market_failure", "carbon_tax",
   "trade_barriers", "terms_of_trade", "sustainable_development",
   "green_protectionism", "climate_finance")
10. "aiPersonalityShift": 3-4 nations

Return ONLY the JSON object. No markdown fences.
```

---

## Notes for Using These Templates

- All `nationId` values must match the ids in `data/nations.js`:
  `united_republic`, `peoples_federation`, `europa_alliance`, `nihon_state`,
  `bharat_republic`, `amazonia`, `petro_gulf`, `afria_union`, `southern_cross`, `norseland`

- Good ids for `bilateralModifiers`: `tech`, `services`, `agriculture`, `energy`,
  `manufacturing`, `minerals`, `vehicles`, `consumer_goods`, `pharma`, `finance`

- Action ids for `featuredActions`: `tariff`, `trade_deal`, `subsidy`, `quota`,
  `bloc`, `devalue`, `sanction`, `wto`, `aid`, `resolution`

- Once you receive JSON from the model, paste it into the `SCENARIOS` array in
  `js/scenarios.js` and set the `round` field to the desired round number (1-8).

- Paste the `backgroundText` value into the `STATIC_SCENARIOS` lookup table in
  `js/scenarioGenerator.js` so the static fallback stays in sync.
