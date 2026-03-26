# SUMMIT — Economic Diplomacy Game: Analyst Report

---

## 1. Description of the Concept

### What It Is

SUMMIT is a browser-based, turn-based economic strategy game for 2–10 players (human or AI) in which each player controls the trade policy of a distinct nation-state. Games last 10–12 rounds, each representing one fiscal year of that nation's policy lifecycle.

Unlike conventional strategy games that focus on military conquest or resource gathering, SUMMIT's arena is the global trading system. Players win not by destroying opponents but by outmaneuvering them across interconnected economic networks where every decision ripples through a shared global economy.

### What It Does

SUMMIT simulates the core tensions in international trade policy:

- **Policy selection:** players secretly choose up to two actions per round from a menu of trade instruments — tariffs, subsidies, sanctions, trade deals, WTO complaints, currency devaluation, quotas, and bilateral alliances.
- **Simultaneous resolution:** all actions are revealed at once and processed by an economic engine that recalculates trade flows, prices, employment, treasury balances, and political approval.
- **Diplomatic negotiation:** players communicate, make proposals, threaten retaliation, and form or betray alliances between rounds.
- **Scenario-driven rounds:** each round introduces a scenario — a global event (e.g., "The Fed Breaks the World") — that constrains the policy environment and rewards prepared players.

### Purpose

SUMMIT was designed to make international economics legible through play. It targets the IB Economics syllabus, covering tariffs, quotas, subsidies, comparative advantage, trade creation/diversion, the J-curve, the Marshall-Lerner condition, WTO dispute mechanisms, trade blocs, and macroeconomic interdependence — all as emergent game outcomes rather than taught content. A player who manages to protect a domestic steel industry with subsidies while surviving a rival's retaliatory tariffs has *experienced* the infant industry argument.

### Key Components

| Component | Role |
|-----------|------|
| **Nations** | 10 asymmetric players with different factor endowments, comparative advantages, and starting stats |
| **Policy Cards** | The 9 trade instruments (tariff, quota, subsidy, trade deal, sanctions, WTO complaint, devaluation, foreign aid, UN resolution) |
| **Economic Engine** | A simplified general equilibrium model that recalculates prices, employment, trade volume, and consumer welfare each round |
| **Round Scenarios** | Global crises or opportunities that set the strategic context for policy selection |
| **Political Approval Meter** | The game-ending constraint — fall to 0% and the nation "revolts"; this forces economically suboptimal choices, mirroring real politics |
| **Negotiation Phase** | A structured window for diplomacy; deals are not binding, enabling betrayal and bluffing |
| **Dashboard** | Live per-nation readout of GDP, Treasury, Trade Balance, Unemployment, Inflation, and Approval |
| **Global Map** | Animated trade routes that visually contract and expand based on policy decisions |

---

## 2. Step-by-Step Explanation

### Phase 1 — Briefing (30 seconds)

Each round opens with a scenario dispatch. Players read the global context: a financial crisis, a commodity shock, a geopolitical flashpoint. This scenario identifies which policy categories are "featured" (i.e., mechanically more powerful this round) and establishes the diplomatic atmosphere. A player who reads the briefing carefully knows which actions carry bonus effects this round.

### Phase 2 — Policy Selection (45–60 seconds)

Players simultaneously browse available actions and assign up to two policy cards for the round. Selections are hidden from other players. Each policy card has:

- A **target** (a nation, a commodity sector, or "all")
- **Parameters** (tariff rate: 5/10/25/50%; subsidy scale: small/medium/large; sanction type: partial/full)
- A **live preview** of projected impact on your own nation's stats before committing

Players must commit before the timer expires.

### Phase 3 — Lock-In and Negotiation (90 seconds, optional in solo mode)

Once actions are locked, the negotiation window opens. Players can:

- Broadcast messages to all nations
- Send private diplomatic messages
- Propose formal trade deals (the other player must accept within the round)
- Threaten retaliation
- Bluff — claim they took an action they didn't

Accepted trade deals create a formal **bilateral effect**: reduced tariffs, increased trade volume, shared growth dividends.

### Phase 4 — Resolution (automated)

The economic engine processes everything simultaneously:

1. **Tariffs** raise the price of imported goods — reducing import volume, raising tariff revenue for the imposing nation, and hurting the exporting nation's producers
2. **Subsidies** lower domestic production costs — raising output and employment but draining treasury
3. **Trade deals** reduce bilateral tariffs and increase trade volume between partners
4. **Sanctions** block all trade with a target — devastating both the sanctioning and sanctioned nation
5. **Currency devaluation** boosts export competitiveness for 1–2 rounds but triggers inflation
6. **WTO complaints** have a 2-round resolution delay — creating legal uncertainty

### Phase 5 — Results and Headlines

After resolution, the game generates:

- Per-nation stat changes (GDP, Treasury, Approval)
- Global GDP delta (the shared resource metric)
- "Newspaper headlines" summarizing the round's most significant events
- Flash animations on stat changes (green = increase, red = decrease)

### Phase 6 — Repeat for 10 Rounds; Final Scoring

At game end, each player is scored across:

1. **GDP** — absolute economic size
2. **Political Approval** — how well they served their population
3. **Trade Volume** — share of global trade flow
4. **Balanced Development** — composite of GDP, employment, equality, and approval

Multiple victory conditions mean that pure economic aggression rarely wins outright.

---

## 3. Built-in Tradeoffs (The Structural Tension Architecture)

SUMMIT's depth comes from tradeoffs that are structurally embedded — improving one dimension of your nation automatically weakens another. These are not incidental complications; they are the game's core intellectual content.

---

### Tradeoff 1: Producer Protection vs. Consumer Welfare

A tariff simultaneously helps and hurts the imposing nation. It:

- **Helps:** Domestic producers (higher output, more employment in the protected sector)
- **Hurts:** Domestic consumers (higher prices), trading partners (lost export revenue), and — via deadweight loss — the imposing nation's own aggregate welfare

Every tariff is a political choice about *who* bears costs. A player who maximizes GDP through open trade will see lower political approval if unemployment spikes in a vulnerable sector. A player who protects jobs via tariffs pays in reduced welfare and retaliatory pressure.

---

### Tradeoff 2: Short-Term Relief vs. Long-Term Competitiveness

Currency devaluation provides an immediate export boost. But it:

- Triggers domestic inflation (raising consumer prices → dropping approval)
- Invites retaliatory devaluations from other nations (a "currency war")
- Makes imported inputs more expensive, squeezing industries that depend on foreign components

Subsidies work similarly: spending treasury on infant industry support hurts your budget now but can pay off in 3–5 rounds if the industry matures into a comparative advantage.

---

### Tradeoff 3: Retaliation vs. Escalation Spiral

Responding to a rival's tariff with a counter-tariff is the rational short-term move. But:

- The target retaliates again → a tariff spiral
- Both GDPs fall; global GDP contracts
- A third nation — who stayed out of the conflict — quietly gains market share

The game mechanically makes pacifism attractive when others are at war, creating the structural conditions for exactly the kind of free-rider and coordination-failure dynamics that characterize real trade disputes.

---

### Tradeoff 4: Political Approval vs. Optimal Policy

The approval meter is the harshest constraint. Sometimes the economically optimal move is to remove a protective tariff — but doing so will spike domestic unemployment in a politically visible sector (e.g., steel, farming) and crater approval. Players must constantly choose between the objectively better policy and the politically survivable one.

This tradeoff is the game's most pedagogically valuable: it models why real governments implement policies economists consider irrational.

---

### Tradeoff 5: Alliance Gains vs. Sovereignty Costs

Joining a trade deal with one nation increases efficiency but creates obligations. If your ally imposes sanctions on a third nation, you face pressure to align. If your ally's currency destabilizes, your trade flow suffers. The dependency created by trade integration is both productive and constraining.

Formal trade blocs (e.g., forming an FTA or customs union) provide the highest efficiency gains but require giving up full policy independence — you can no longer unilaterally impose tariffs on bloc members.

---

## 4. Twenty Example Scenarios

---

**Scenario 1 — The Friendly Early Round**
*Round 1, all players new.* No tariffs exist. All nations trade freely.
- **Option A:** Maintain open trade → stable growth, goodwill
- **Option B:** Slip in a quiet 5% tariff on one nation's major export → small revenue gain, may not be noticed yet
- **Outcome B:** The targeted nation notes it in their briefing next round and begins planning a response

---

**Scenario 2 — The Steel Flood**
*Ferroland subsidizes steel production heavily. Your manufacturing sector is losing jobs.*
- **Option A:** 25% tariff on Ferroland steel → protects jobs, raises consumer prices, risks retaliation
- **Option B:** WTO complaint → delays action 2 rounds but signals rules-based response
- **Option C:** Subsidize your own steel → costly but avoids provocation
- **Outcome:** Option A triggers retaliation. Option B buys time. Option C raises your deficit.

---

**Scenario 3 — The Revenge Tariff Offer**
*Agraria proposes a coordinated tariff against Petrovia. You are not directly competing with Petrovia.*
- **Accept:** Share political cost of confronting Petrovia; gain Agraria's goodwill
- **Decline:** Free-ride on Agraria's political risk; avoid Petrovia's retaliation
- **Outcome:** If you decline, Agraria remembers and may exclude you from future deals

---

**Scenario 4 — Currency Devaluation Window**
*You are behind in GDP. Your exports are uncompetitive.*
- **Devalue now:** +15% export boost for 2 rounds, +3% domestic inflation
- **Hold:** Preserve price stability, wait for competitor mistake
- **Outcome if Devalued:** Gains are real but inflation erodes approval; rivals may retaliate with their own devaluation

---

**Scenario 5 — The WTO Opportunity**
*Novaland has been running illegal subsidies for 3 rounds. No one has challenged them.*
- **File complaint:** Forces resolution in 2 rounds; if successful, Novaland must remove subsidies
- **Ignore it:** Novaland grows permanently stronger in that sector
- **Outcome:** Filing has diplomatic costs but prevents a structural disadvantage from becoming permanent

---

**Scenario 6 — The Sanction Temptation**
*Petrovia has betrayed a trade deal and you're furious. Full sanctions would block all trade.*
- **Sanction:** Blocks their oil income; also blocks your access to cheap energy inputs → your production costs spike
- **Targeted tariff:** Hurts their export revenues specifically without blocking your energy supply
- **Outcome:** Sanctions are always a mutual wound; the question is who can absorb it longer

---

**Scenario 7 — The Free Rider**
*Two large nations are in a tariff war. You are neither. Both are suffering.*
- **Stay neutral:** Both combatants' trade partners go elsewhere → to you. Your trade volume rises passively.
- **Take sides:** Ally with the stronger, gain long-term benefits but absorb their enemy's enmity
- **Outcome:** Neutrality is highly profitable in the short run but closes future alliance options

---

**Scenario 8 — The Infant Industry Bet**
*Agraria has a nascent biotech sector. Protecting it costs $500B/round in subsidies for 3 rounds.*
- **Protect and invest:** If the sector matures, it becomes your dominant comparative advantage by round 7
- **Don't protect:** The sector fails to scale; you remain commodity-dependent
- **Outcome:** High-risk, high-reward. Works if you have treasury reserves and no one disrupts you mid-protection period

---

**Scenario 9 — The Trade Deal Offer**
*Mercatura offers a bilateral FTA: you remove agricultural tariffs, they remove shipping tariffs.*
- **Accept:** Cheaper shipping boosts your export reach; domestic farmers suffer reduced protection
- **Decline:** Protect farmers (approval boost), miss trade expansion
- **Negotiate:** Counter with a partial deal — tariffs phased out over 3 rounds
- **Outcome:** Phased deals are always better unless the other player has short time preference

---

**Scenario 10 — The Betrayal Setup**
*Novaland is proposing an alliance against Ferroland. They've been reliable so far.*
- **Join:** Combined pressure on Ferroland; but what if Novaland defects and cuts a side deal?
- **Decline:** Novaland approaches Ferroland instead — you are now excluded from both alliances
- **Outcome:** Game theory classic. First mover's advantage goes to the one who secures the alliance before the window closes.

---

**Scenario 11 — The Approval Crisis**
*Your approval rating hits 22% after 3 rounds of rising consumer prices from tariffs.*
- **Remove tariffs:** Prices fall, approval recovers, but industries you were protecting take hits
- **Emergency subsidy:** Subsidize consumers directly → very expensive, temporary fix
- **Blame externally:** Use diplomatic messaging to frame price rises as another nation's fault (purely social/strategic, no mechanical effect)
- **Outcome:** Structural fix (remove tariff) is always better than band-aids

---

**Scenario 12 — The Coordinated Bloc**
*Three nations propose forming a trade bloc — a customs union with shared external tariffs.*
- **Join:** Major trade volume gains within the bloc; loss of individual tariff-setting autonomy on external nations
- **Refuse:** Bloc members divert trade to each other; you're increasingly isolated
- **Outcome:** Blocs are almost always optimal to join unless you are already the bloc's largest economy and prefer to maintain policy flexibility

---

**Scenario 13 — The Commodity Shock (Scenario Round)**
*The game's round scenario: "Oil Price Spike." Petrovia's oil is now 40% more expensive.*
- **Petrovia:** Windfall. Do you exploit this moment to build reserves or alienate the energy-dependent world?
- **Oil-importing nations:** Devalue currency to offset, or impose domestic consumption taxes to reduce demand?
- **Outcome:** Nations that diversified energy sourcing earlier are insulated; those locked into Petrovia face hard choices

---

**Scenario 14 — The Race to the Bottom**
*Four nations are all subsidizing their manufacturing sectors. This depresses global prices for manufactured goods.*
- **Continue subsidizing:** Match rivals or lose market share
- **Propose collective subsidy phase-out:** All agree to stop → everyone benefits, but any defector gains enormously at others' expense
- **Outcome:** Classic prisoner's dilemma. Without enforcement, the defection equilibrium dominates

---

**Scenario 15 — The Final-Round Desperation Move**
*Round 10. You are third in GDP, 8% behind the leader. The leader is stable.*
- **High-risk tariff pile:** Maximizes short-term revenue but triggers retaliation that won't resolve until after final scoring
- **Form emergency alliance:** Two trailing players coordinate against the leader
- **Focus on approval victory condition:** You can't win GDP; pivot strategy to score highest approval
- **Outcome:** The approval pivot is often the most rational late-game option overlooked by GDP-focused players

---

**Scenario 16 — The Betrayal**
*You have a trade deal with Pacifica. You privately agreed to vote against a UN resolution that would hurt them. But the resolution benefits you by $200B.*
- **Honor the deal:** Lose $200B, preserve trust, Pacifica reciprocates next round
- **Betray:** Gain $200B, Pacifica goes hostile and will oppose all your future initiatives
- **Outcome:** In a 10-round game, $200B betrayal now is almost always worse than sustained cooperation; in a 2-round game, betrayal is rational

---

**Scenario 17 — The Interdependence Trap**
*Your economy has become deeply integrated with Mercatura (40% of your exports go through them). Mercatura raises their shipping tariffs.*
- **Accept the terms:** GDP takes a hit, but disruption is less damaging than restructuring
- **Retaliate:** Start a dispute with your largest trading partner — both suffer significantly
- **Diversify:** Spend 2 rounds negotiating alternative routes — short-term loss, long-term resilience
- **Outcome:** Diversification is almost always the correct long-term answer but requires stomach for short-term pain

---

**Scenario 18 — The Informational Bluff**
*During negotiation, Ferroland announces they are about to impose 50% tariffs on your steel unless you remove yours.*
- **Take the threat at face value:** Remove your tariff preemptively
- **Call the bluff:** Keep your tariff and see if they actually impose
- **Counter-announce:** State publicly that any new Ferroland tariff will be met immediately with sanctions
- **Outcome:** There is no mechanical indicator of whether the threat is real; this is a pure information asymmetry game played in the negotiation window

---

**Scenario 19 — The Global Collapse Scenario**
*By round 8, a full trade war has reduced global GDP by 18%. Everyone's approval is under 40%. The game is heading toward a multi-nation revolution.*
- **All-parties de-escalation:** If every player removes tariffs simultaneously, global GDP recovers sharply — benefiting all
- **Unilateral de-escalation:** You drop tariffs hoping others follow; they free-ride on your political sacrifice
- **Continue the war:** You take less pain than rivals; one of them "revolts" (eliminated) and you improve relative position
- **Outcome:** This is the game's most complex moment — the calculus of when collective interest overrides competitive advantage

---

**Scenario 20 — The Cooperative Victory Threshold**
*Round 9. Global GDP is 8% below the cooperative victory threshold. If all nations reach target GDP, every player wins (plus MVP award).*
- **Cooperate and unlock collective win:** Lower tariffs, form trade deals, accept short-term losses for collective gain
- **Defect:** While others cooperate, raise tariffs quietly — gain the most from their openness while they enable the collective win
- **Outcome:** The cooperative victory mechanic creates the highest-stakes prisoner's dilemma of the entire game

---

## 5. Three Detailed Worked Examples

---

### Example A — The Protectionist's Trap (Strategy: Aggressive → Isolated)

**Player:** Ferroland (comparative advantage: heavy industry, steel, mining)

**Rounds 1–3:** Ferroland opens with heavy steel subsidies ($800B) to undercut global prices. This floods Pacifica and Agraria with cheap steel — their domestic industries shed jobs.

**Decision Logic:** "Short-term pain for rivals. I'll dominate global steel supply and use that leverage for trade deals."

**Round 3:** Pacifica imposes 25% steel tariffs. Agraria follows with 15%. Ferroland's trade volume drops 22%.

**Ferroland's response:** Retaliates with counter-tariffs on Pacifica's tech exports and Agraria's food exports.

**Decision Logic:** "Retaliation signals that aggression has costs. I'll force them to negotiate."

**Rounds 5–7:** Tariff spiral. Both sides' GDPs are falling. Novaland and Mercatura, uninvolved, see their trade volumes rise as they fill the gap Ferroland and Pacifica left in each other's markets.

**Round 8:** Ferroland's treasury is intact (tariff revenue is high) but approval has collapsed to 31% — consumer prices for imported goods have spiked 18%. A political crisis looms.

**Key Learning:** Ferroland confused revenue with welfare. Tariff revenue is real money, but it transfers wealth from many consumers to a concentrated producer lobby. The domestic political cost arrived before the strategic benefits could materialize. The correct version of this strategy would have required *simultaneously* subsidizing consumers (to offset price rises) while maintaining the protectionist posture — expensive but politically viable.

---

### Example B — The Patient Cooperator (Strategy: Open Trade + Infant Industry Focus)

**Player:** Novaland (comparative advantage: innovation, education, biotech, green energy — small economy)

**Round 1:** Novaland proposes bilateral FTAs with Mercatura and Agraria. Both accept. Trade volume expands; Novaland's small GDP grows 4.2% in round 1 alone from efficiency gains.

**Decision Logic:** "My GDP base is small. I cannot afford trade wars. Every tariff imposed on me costs proportionally more than it costs a large economy. Free trade is my structural advantage."

**Rounds 2–4:** Novaland quietly subsidizes its biotech sector ($300B/round). On the surface it looks like domestic development spending. No one imposes retaliatory tariffs because Novaland is not blocking anyone's exports — it is *building* something new, not protecting something old.

**Round 5:** Novaland's biotech sector reaches maturity. It is now a globally competitive industry. Novaland begins exporting biotech products. The subsidies stop (treasury stabilizes). Trade revenue from biotech begins flowing in.

**Decision Logic:** "Subsidy as seed investment, not structural dependency. The goal was always to create a new comparative advantage, not to indefinitely prop up an uncompetitive sector."

**Rounds 7–10:** Novaland's FTA network means that its biotech products flow into partner nations tariff-free while competitors face barriers. Novaland wins the "Trade Hegemon" victory condition — highest share of global trade volume — despite being one of the smallest economies by GDP.

**Key Learning:** Trade volume, not size, was the target. Novaland's strategy exploited the multiplier effect of network-connected FTAs and patient infant industry investment. The critical discipline was *removing* subsidies at maturity rather than creating a permanently dependent industry.

---

### Example C — The Adaptive Strategist (Strategy: Read the Room, Pivot at Mid-Game)

**Player:** Pacifica (comparative advantage: technology, services, finance; post-industrial, high wages)

**Round 1:** Pacifica opens with no tariffs. It has the highest starting GDP. It sees no reason to provoke anyone.

**Round 2:** Ferroland subsidizes steel and begins undercutting Pacifica's manufacturing sector. Pacifica's steel employment falls visibly in the dashboard.

**Round 2 Decision:** Pacifica files a WTO complaint rather than immediately retaliating. This signals rules-based behavior, builds goodwill with neutral nations, and buys 2 rounds of legal process rather than an immediate tariff war.

**Decision Logic:** "A WTO complaint costs me nothing now, potentially resolves this in 2 rounds, and avoids the retaliatory spiral. My GDP advantage means I can absorb 2 rounds of competitive steel imports."

**Round 4:** WTO finds in Pacifica's favor. Ferroland must reduce subsidies. Some of the steel pressure eases. But Ferroland is now hostile.

**Round 5:** Ferroland, angry at the WTO outcome, imposes retaliatory tariffs on Pacifica's tech exports. Pacifica's GDP dips.

**Round 5 Decision:** Rather than retaliating, Pacifica approaches Novaland and Mercatura to form a formal trade bloc. Three nations with lowest tariffs inside the bloc; coordinated external tariff on Ferroland tech acquisitions.

**Decision Logic:** "Individual retaliation against Ferroland creates a bilateral war. But if I construct a multilateral structure, the pressure on Ferroland is collective and I share the political cost."

**Rounds 7–9:** The trade bloc creates significant trade diversion from Ferroland. Other non-bloc nations feel the gravity pull of the bloc's large combined market and begin requesting membership terms.

**Round 10:** Pacifica is not the highest GDP (Ferroland's treasury-rich protectionism maintained its score) but wins the **Balanced Development** victory — highest combined score across GDP, employment, equality, and approval. Its citizens benefited from cheap imports; its industries grew through the bloc's large internal market; its approval held because it never had the price spike catastrophe of tariff-heavy rivals.

**Key Learning:** The adaptive strategist wins by identifying *which* victory condition is achievable given their nation's position and the game state — and then building the institutional structures (alliances, blocs, WTO filings) that make that path possible, rather than fighting the game defined by the most aggressive player.

---

*End of Report*
