/**
 * SUMMIT Economic Simulation Engine
 * ===================================
 * Core simulation brain for a 10-nation multiplayer trade diplomacy game.
 *
 * Main entry point: processRound(nations, tradeMatrix, actions, activeEffects)
 *
 * All economic math is documented inline. Elasticity constants and tuning
 * knobs are exported so game designers can adjust without touching logic.
 */

// ---------------------------------------------------------------------------
// TUNABLE CONSTANTS
// ---------------------------------------------------------------------------

/** Price elasticity of demand by good category (0 = perfectly inelastic, 1 = perfectly elastic) */
export const ELASTICITIES = {
  tech: 0.8,
  energy: 0.3,
  agriculture: 0.6,
  manufacturing: 0.7,
  consumer_goods: 0.9,
  minerals: 0.4,
  vehicles: 0.8,
};

/** Average output per worker by industry, used to translate production boosts into jobs */
export const AVG_OUTPUT_PER_WORKER = {
  tech: 120,
  energy: 200,
  agriculture: 40,
  manufacturing: 80,
  consumer_goods: 60,
  minerals: 150,
  vehicles: 100,
};

/** Baseline inflation decay rate per turn (percentage points toward baseline) */
export const INFLATION_DECAY_RATE = 0.5;

/** Political approval drift rate toward 50 per turn */
export const APPROVAL_DRIFT_RATE = 2;

/** WTO complaint resolution delay in turns */
export const WTO_DELAY_TURNS = 2;

/** WTO success probability by action type */
export const WTO_SUCCESS_RATES = {
  IMPOSE_TARIFF: 0.45,
  SUBSIDIZE_INDUSTRY: 0.65,
  IMPOSE_QUOTA: 0.55,
};

/** Authorized retaliation value as fraction of disputed trade value */
export const WTO_RETALIATION_FRACTION = 0.6;

/** Trade deal bilateral increase when accepted */
export const TRADE_DEAL_BOOST = 0.25;

/** Trade deal consumer price reduction range [min, max] in percent */
export const TRADE_DEAL_PRICE_DROP = [0.05, 0.10];

/** Third-party trade diversion loss when two nations sign a deal */
export const TRADE_DEAL_DIVERSION_LOSS = 0.08;

/** Bloc internal trade increase */
export const BLOC_INTERNAL_BOOST = 0.25;

/** Bloc external unified tariff wall */
export const BLOC_EXTERNAL_TARIFF = 0.10;

/** Bloc trade diversion loss for non-members */
export const BLOC_DIVERSION_LOSS = 0.12;

/** Fraction of lost sanction trade picked up by other nations */
export const SANCTION_TRADE_REDISTRIBUTION = 0.60;

/** Domestic production recapture rate from tariff-reduced imports */
export const TARIFF_PRODUCTION_RECAPTURE = 0.4;

/** Domestic production recapture rate from quota-reduced imports */
export const QUOTA_PRODUCTION_RECAPTURE = 0.3;

/** Subsidy diminishing returns threshold (percent output increase) */
export const SUBSIDY_DIMINISHING_THRESHOLD = 20;

/** Subsidy export price competitiveness factor */
export const SUBSIDY_EXPORT_PRICE_FACTOR = 0.6;

/** Resolution vote threshold to pass */
export const RESOLUTION_VOTE_THRESHOLD = 6;

/** Resolution effect duration in turns */
export const RESOLUTION_DURATION = 3;


// ---------------------------------------------------------------------------
// HELPERS
// ---------------------------------------------------------------------------

/**
 * Deep-clone a plain object/array so mutations don't affect originals.
 */
function deepClone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

/**
 * Clamp a number between min and max.
 */
function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

/**
 * Get the trade flow value from exporter → importer for a specific good.
 * tradeMatrix[exporterId][importerId][good] = volume
 * Returns 0 if the path doesn't exist.
 */
function getTradeFlow(tradeMatrix, exporterId, importerId, good) {
  if (
    tradeMatrix[exporterId] &&
    tradeMatrix[exporterId][importerId] &&
    tradeMatrix[exporterId][importerId][good] !== undefined
  ) {
    return tradeMatrix[exporterId][importerId][good];
  }
  return 0;
}

/**
 * Set trade flow value from exporter → importer for a specific good.
 * Creates intermediate objects as needed.
 */
function setTradeFlow(tradeMatrix, exporterId, importerId, good, value) {
  if (!tradeMatrix[exporterId]) tradeMatrix[exporterId] = {};
  if (!tradeMatrix[exporterId][importerId]) tradeMatrix[exporterId][importerId] = {};
  tradeMatrix[exporterId][importerId][good] = Math.max(0, value);
}

/**
 * Sum all imports of a good into a nation across all trade partners.
 */
function totalImportsOfGood(tradeMatrix, importerId, good) {
  let total = 0;
  for (const exporterId of Object.keys(tradeMatrix)) {
    if (exporterId !== importerId) {
      total += getTradeFlow(tradeMatrix, exporterId, importerId, good);
    }
  }
  return total;
}

/**
 * Sum all exports of a good from a nation across all trade partners.
 */
function totalExportsOfGood(tradeMatrix, exporterId, good) {
  let total = 0;
  if (!tradeMatrix[exporterId]) return 0;
  for (const importerId of Object.keys(tradeMatrix[exporterId])) {
    if (importerId !== exporterId) {
      total += getTradeFlow(tradeMatrix, exporterId, importerId, good);
    }
  }
  return total;
}

/**
 * Total bilateral trade value between two nations (both directions, all goods).
 */
function bilateralTradeTotal(tradeMatrix, nationA, nationB) {
  let total = 0;
  const allGoods = Object.keys(ELASTICITIES);
  for (const good of allGoods) {
    total += getTradeFlow(tradeMatrix, nationA, nationB, good);
    total += getTradeFlow(tradeMatrix, nationB, nationA, good);
  }
  return total;
}

/**
 * Get all nation IDs from the nations object.
 */
function allNationIds(nations) {
  return Object.keys(nations);
}

/**
 * Generate a headline string for the round report.
 */
function headline(type, involvedNations, severity, text) {
  return {
    type,
    nations: involvedNations,
    severity,
    headline: text,
  };
}

/**
 * Linear interpolation between two values.
 */
function lerp(a, b, t) {
  return a + (b - a) * t;
}


// ---------------------------------------------------------------------------
// ACTION PROCESSORS
// ---------------------------------------------------------------------------
// Each processor mutates the working copies of nations / tradeMatrix and
// returns an array of roundReport headline entries.

/**
 * 1. IMPOSE_TARIFF
 *
 * Economic logic:
 *   - demandReduction = rate * elasticity[good]
 *   - tariffRevenue = tradeFlow[target->player][good] * rate * (1 - demandReduction)
 *   - consumerPriceImpact = (tradeFlow[good] / totalDomesticConsumption) * rate
 *   - productionBoost = demandReduction * importVolume * 0.4
 *   - employmentEffect = productionBoost / avgOutputPerWorker[good]
 *   - target export loss = tradeFlow * demandReduction
 */
function processTariff(action, nations, tradeMatrix, effects) {
  const { playerId, targetId, good, rate } = action;
  const reports = [];

  const elasticity = ELASTICITIES[good] || 0.5;
  const demandReduction = rate * elasticity;

  // Current flow from target into player's market
  const currentFlow = getTradeFlow(tradeMatrix, targetId, playerId, good);
  if (currentFlow <= 0) return reports;

  // Revenue collected by imposing nation
  const tariffRevenue = currentFlow * rate * (1 - demandReduction);
  nations[playerId].treasury = (nations[playerId].treasury || 0) + tariffRevenue;

  // Consumer price impact: ratio of this import to total domestic consumption
  const totalConsumption = nations[playerId].domesticConsumption?.[good] || currentFlow * 3;
  const consumerPriceImpact = (currentFlow / totalConsumption) * rate;
  nations[playerId].inflation = (nations[playerId].inflation || 0) + consumerPriceImpact * 100;

  // Domestic production boost from reduced imports
  const importReduction = currentFlow * demandReduction;
  const productionBoost = importReduction * TARIFF_PRODUCTION_RECAPTURE;
  if (nations[playerId].industries && nations[playerId].industries[good]) {
    nations[playerId].industries[good].output =
      (nations[playerId].industries[good].output || 0) + productionBoost;
  }

  // Employment effect
  const avgOutput = AVG_OUTPUT_PER_WORKER[good] || 80;
  const newJobs = productionBoost / avgOutput;
  nations[playerId].employment = (nations[playerId].employment || 0) + newJobs;

  // Reduce actual trade flow (target loses exports)
  const newFlow = currentFlow * (1 - demandReduction);
  setTradeFlow(tradeMatrix, targetId, playerId, good, newFlow);

  // Target nation GDP hit from lost exports
  const exportLoss = currentFlow * demandReduction;
  nations[targetId].gdp = (nations[targetId].gdp || 0) - exportLoss;

  // Record the active tariff effect so it persists
  effects.push({
    type: "TARIFF",
    playerId,
    targetId,
    good,
    rate,
    turnsRemaining: Infinity, // persists until removed
    demandReduction,
  });

  // Severity based on rate
  const severity = rate >= 0.5 ? "high" : rate >= 0.25 ? "medium" : "low";
  const playerName = nations[playerId].name || playerId;
  const targetName = nations[targetId].name || targetId;
  reports.push(
    headline(
      "tariff_imposed",
      [playerId, targetId],
      severity,
      `${playerName} imposes ${(rate * 100).toFixed(0)}% tariff on ${good} from ${targetName}. Revenue: ${tariffRevenue.toFixed(1)}B, ${targetName} export loss: ${exportLoss.toFixed(1)}B.`
    )
  );

  return reports;
}


/**
 * 2. OFFER_TRADE_DEAL
 *
 * If accepted:
 *   - Bilateral trade in listed goods increases 25%
 *   - Consumer prices drop 5-10% in both nations
 *   - Third-party trade diversion: other exporters of those goods lose 8%
 */
function processTradeDeal(action, nations, tradeMatrix, effects) {
  const { playerId, targetId, goods, accepted } = action;
  const reports = [];

  if (!accepted) {
    const playerName = nations[playerId].name || playerId;
    const targetName = nations[targetId].name || targetId;
    reports.push(
      headline(
        "trade_deal_rejected",
        [playerId, targetId],
        "low",
        `${targetName} rejects trade deal proposed by ${playerName}.`
      )
    );
    return reports;
  }

  const allIds = allNationIds(nations);
  let totalBoost = 0;

  for (const good of goods) {
    // Boost bilateral trade in both directions
    for (const [exporter, importer] of [[playerId, targetId], [targetId, playerId]]) {
      const current = getTradeFlow(tradeMatrix, exporter, importer, good);
      const increase = current * TRADE_DEAL_BOOST;
      setTradeFlow(tradeMatrix, exporter, importer, good, current + increase);
      totalBoost += increase;
    }

    // Consumer price reduction (random between 5-10%)
    const priceDrop = lerp(TRADE_DEAL_PRICE_DROP[0], TRADE_DEAL_PRICE_DROP[1], Math.random());
    for (const nid of [playerId, targetId]) {
      if (nations[nid].consumerPrices && nations[nid].consumerPrices[good]) {
        nations[nid].consumerPrices[good] *= (1 - priceDrop);
      }
      // Slight deflation from cheaper goods
      nations[nid].inflation = (nations[nid].inflation || 0) - priceDrop * 10;
    }

    // Third-party trade diversion: other nations that exported this good to
    // either partner lose 8% of that flow
    for (const thirdParty of allIds) {
      if (thirdParty === playerId || thirdParty === targetId) continue;

      for (const partner of [playerId, targetId]) {
        const thirdFlow = getTradeFlow(tradeMatrix, thirdParty, partner, good);
        if (thirdFlow > 0) {
          const loss = thirdFlow * TRADE_DEAL_DIVERSION_LOSS;
          setTradeFlow(tradeMatrix, thirdParty, partner, good, thirdFlow - loss);
          nations[thirdParty].gdp = (nations[thirdParty].gdp || 0) - loss;
        }
      }
    }
  }

  // Record effect
  effects.push({
    type: "TRADE_DEAL",
    members: [playerId, targetId],
    goods,
    turnsRemaining: Infinity,
  });

  const playerName = nations[playerId].name || playerId;
  const targetName = nations[targetId].name || targetId;
  reports.push(
    headline(
      "trade_deal",
      [playerId, targetId],
      "medium",
      `${playerName} and ${targetName} sign trade deal on ${goods.join(", ")}. Bilateral trade boosted by ${totalBoost.toFixed(1)}B.`
    )
  );

  return reports;
}


/**
 * 3. SUBSIDIZE_INDUSTRY
 *
 * - Output increases by (amount / industryOutput * 100 * 1.5)%,
 *   with diminishing returns above 20%
 * - Export competitiveness improves: effective export price drops by outputIncrease% * 0.6
 * - Treasury decreases by amount
 */
function processSubsidy(action, nations, tradeMatrix, effects) {
  const { playerId, industry, amount } = action;
  const reports = [];
  const nation = nations[playerId];

  // Deduct from treasury
  nation.treasury = (nation.treasury || 0) - amount;

  // Calculate raw output increase percentage
  const currentOutput =
    (nation.industries && nation.industries[industry] && nation.industries[industry].output) || 100;
  let rawIncrease = (amount / currentOutput) * 100 * 1.5;

  // Diminishing returns above the threshold: excess grows at sqrt rate
  if (rawIncrease > SUBSIDY_DIMINISHING_THRESHOLD) {
    const excess = rawIncrease - SUBSIDY_DIMINISHING_THRESHOLD;
    rawIncrease = SUBSIDY_DIMINISHING_THRESHOLD + Math.sqrt(excess) * Math.sqrt(SUBSIDY_DIMINISHING_THRESHOLD);
  }

  // Apply output increase
  const outputGain = currentOutput * (rawIncrease / 100);
  if (nation.industries && nation.industries[industry]) {
    nation.industries[industry].output += outputGain;
  }

  // GDP boost from increased production
  nation.gdp = (nation.gdp || 0) + outputGain;

  // Export competitiveness: effective price drops, volume should rise
  const priceReduction = rawIncrease * SUBSIDY_EXPORT_PRICE_FACTOR / 100;
  const allIds = allNationIds(nations);
  for (const importerId of allIds) {
    if (importerId === playerId) continue;
    const currentExport = getTradeFlow(tradeMatrix, playerId, importerId, industry);
    if (currentExport > 0) {
      // Lower prices drive higher volume
      const volumeIncrease = currentExport * priceReduction;
      setTradeFlow(tradeMatrix, playerId, importerId, industry, currentExport + volumeIncrease);
    }
  }

  // Record effect
  effects.push({
    type: "SUBSIDY",
    playerId,
    industry,
    amount,
    outputIncreasePct: rawIncrease,
    turnsRemaining: Infinity,
  });

  const severity = amount >= 50 ? "high" : amount >= 25 ? "medium" : "low";
  const playerName = nation.name || playerId;
  reports.push(
    headline(
      "subsidy",
      [playerId],
      severity,
      `${playerName} subsidizes ${industry} with ${amount}B. Output rises ${rawIncrease.toFixed(1)}%.`
    )
  );

  return reports;
}


/**
 * 4. IMPOSE_QUOTA
 *
 * - Import volume hard capped at currentFlow * allowedPercent
 * - Domestic price increase = (1 - allowedPercent) * (importShare / totalSupply) * 100
 * - No tariff revenue
 * - Domestic production boost = quotaReduction * 0.3
 */
function processQuota(action, nations, tradeMatrix, effects) {
  const { playerId, targetId, good, allowedPercent } = action;
  const reports = [];

  const currentFlow = getTradeFlow(tradeMatrix, targetId, playerId, good);
  if (currentFlow <= 0) return reports;

  // Cap imports
  const allowedFlow = currentFlow * allowedPercent;
  const reduction = currentFlow - allowedFlow;
  setTradeFlow(tradeMatrix, targetId, playerId, good, allowedFlow);

  // Domestic price increase
  const totalImports = totalImportsOfGood(tradeMatrix, playerId, good);
  const domesticProduction =
    (nations[playerId].industries?.[good]?.output) || totalImports * 2;
  const totalSupply = totalImports + domesticProduction;
  const importShare = currentFlow / totalSupply;
  const priceIncrease = (1 - allowedPercent) * importShare * 100;
  nations[playerId].inflation = (nations[playerId].inflation || 0) + priceIncrease * 0.1;

  if (nations[playerId].consumerPrices && nations[playerId].consumerPrices[good]) {
    nations[playerId].consumerPrices[good] *= 1 + priceIncrease / 100;
  }

  // Domestic production boost
  const productionBoost = reduction * QUOTA_PRODUCTION_RECAPTURE;
  if (nations[playerId].industries && nations[playerId].industries[good]) {
    nations[playerId].industries[good].output += productionBoost;
  }

  // Target export loss
  nations[targetId].gdp = (nations[targetId].gdp || 0) - reduction;

  // Record effect
  effects.push({
    type: "QUOTA",
    playerId,
    targetId,
    good,
    allowedPercent,
    turnsRemaining: Infinity,
  });

  const severity = allowedPercent <= 0.25 ? "high" : allowedPercent <= 0.5 ? "medium" : "low";
  const playerName = nations[playerId].name || playerId;
  const targetName = nations[targetId].name || targetId;
  reports.push(
    headline(
      "quota_imposed",
      [playerId, targetId],
      severity,
      `${playerName} imposes ${((1 - allowedPercent) * 100).toFixed(0)}% quota on ${good} from ${targetName}. Domestic prices rise ${priceIncrease.toFixed(1)}%.`
    )
  );

  return reports;
}


/**
 * 5. FORM_BLOC
 *
 * - Internal trade between all members increases 25%
 * - External nations face a 10% unified tariff wall
 * - Non-member exports to bloc reduce by 12%
 */
function processBloc(action, nations, tradeMatrix, effects) {
  const { memberIds, accepted } = action;
  const reports = [];

  if (!accepted) {
    reports.push(
      headline("bloc_failed", memberIds, "low", `Proposed economic bloc fails to gain unanimous support.`)
    );
    return reports;
  }

  const allIds = allNationIds(nations);
  const nonMembers = allIds.filter((id) => !memberIds.includes(id));
  const allGoods = Object.keys(ELASTICITIES);
  let internalBoost = 0;
  let externalLoss = 0;

  // Boost internal trade
  for (const exporterId of memberIds) {
    for (const importerId of memberIds) {
      if (exporterId === importerId) continue;
      for (const good of allGoods) {
        const current = getTradeFlow(tradeMatrix, exporterId, importerId, good);
        const increase = current * BLOC_INTERNAL_BOOST;
        setTradeFlow(tradeMatrix, exporterId, importerId, good, current + increase);
        internalBoost += increase;
      }
    }
  }

  // External tariff wall and trade diversion
  for (const outsider of nonMembers) {
    for (const member of memberIds) {
      for (const good of allGoods) {
        const flow = getTradeFlow(tradeMatrix, outsider, member, good);
        if (flow > 0) {
          // Diversion loss
          const diversionLoss = flow * BLOC_DIVERSION_LOSS;
          setTradeFlow(tradeMatrix, outsider, member, good, flow - diversionLoss);
          externalLoss += diversionLoss;
          nations[outsider].gdp = (nations[outsider].gdp || 0) - diversionLoss;

          // Tariff revenue for the importing member nation
          const tariffRevenue = (flow - diversionLoss) * BLOC_EXTERNAL_TARIFF;
          nations[member].treasury = (nations[member].treasury || 0) + tariffRevenue;
        }
      }
    }
  }

  // Record effect
  effects.push({
    type: "BLOC",
    memberIds: [...memberIds],
    turnsRemaining: Infinity,
  });

  const memberNames = memberIds.map((id) => nations[id]?.name || id);
  reports.push(
    headline(
      "bloc_formed",
      memberIds,
      "high",
      `Economic bloc formed: ${memberNames.join(", ")}. Internal trade +${internalBoost.toFixed(1)}B, non-member trade diverted by ${externalLoss.toFixed(1)}B.`
    )
  );

  return reports;
}


/**
 * 6. DEVALUE_CURRENCY
 *
 * J-curve effect:
 *   Turn 1: exports volume +amount*20%, but revenue per unit -amount*100%.
 *           Imports cost more. Trade balance WORSENS.
 *   Turn 2+: Marshall-Lerner kicks in if sum of export + import elasticities > 1.
 *            Trade balance improves.
 *
 * Inflation += amount * 20 percentage points
 * Political approval -= amount * 30
 */
function processDevaluation(action, nations, tradeMatrix, effects) {
  const { playerId, amount } = action;
  const reports = [];
  const nation = nations[playerId];
  const allIds = allNationIds(nations);
  const allGoods = Object.keys(ELASTICITIES);

  // Immediate J-curve effect (Turn 1): volume up, revenue per unit down
  let tradeBalanceChange = 0;

  for (const good of allGoods) {
    // Export side: volume increases but price per unit drops
    const volumeBoost = amount * 20 / 100; // e.g. 0.15 devaluation -> 3% volume boost
    const revenuePerUnitDrop = amount; // e.g. 0.15 devaluation -> 15% revenue drop per unit

    for (const importerId of allIds) {
      if (importerId === playerId) continue;

      // Exports
      const exportFlow = getTradeFlow(tradeMatrix, playerId, importerId, good);
      if (exportFlow > 0) {
        const newVolume = exportFlow * (1 + volumeBoost);
        // Net revenue change: more volume but less per unit
        const newRevenue = newVolume * (1 - revenuePerUnitDrop);
        const revenueChange = newRevenue - exportFlow;
        tradeBalanceChange += revenueChange;
        setTradeFlow(tradeMatrix, playerId, importerId, good, newVolume);
      }

      // Imports become more expensive (volume stays, cost rises)
      const importFlow = getTradeFlow(tradeMatrix, importerId, playerId, good);
      if (importFlow > 0) {
        // Import cost increase
        const costIncrease = importFlow * amount;
        tradeBalanceChange -= costIncrease;
      }
    }
  }

  // GDP hit from worsened trade balance in turn 1
  nation.gdp = (nation.gdp || 0) + tradeBalanceChange;

  // Inflation spike
  const inflationIncrease = amount * 20;
  nation.inflation = (nation.inflation || 0) + inflationIncrease;

  // Political approval hit
  const approvalHit = amount * 30;
  nation.politicalApproval = (nation.politicalApproval || 50) - approvalHit;

  // Record effect for Marshall-Lerner on subsequent turns
  effects.push({
    type: "DEVALUATION",
    playerId,
    amount,
    turnsRemaining: 5, // J-curve resolves over several turns
    turn: 1, // track which turn of the effect we're on
  });

  const severity = amount >= 0.3 ? "high" : amount >= 0.15 ? "medium" : "low";
  const playerName = nation.name || playerId;
  reports.push(
    headline(
      "currency_devaluation",
      [playerId],
      severity,
      `${playerName} devalues currency by ${(amount * 100).toFixed(0)}%. J-curve: trade balance worsens by ${Math.abs(tradeBalanceChange).toFixed(1)}B. Inflation +${inflationIncrease.toFixed(1)}pp.`
    )
  );

  return reports;
}


/**
 * 7. SANCTION
 *
 * - All bilateral trade goes to 0
 * - Both nations GDP hit proportional to lost trade
 * - Other nations pick up ~60% of lost trade
 */
function processSanction(action, nations, tradeMatrix, effects) {
  const { playerId, targetId } = action;
  const reports = [];
  const allIds = allNationIds(nations);
  const allGoods = Object.keys(ELASTICITIES);

  let totalLostTrade = 0;

  // Zero out all bilateral trade, record losses by good for redistribution
  const lostFlows = []; // { good, exporter, importer, amount }

  for (const good of allGoods) {
    // Player -> Target
    const flowPT = getTradeFlow(tradeMatrix, playerId, targetId, good);
    if (flowPT > 0) {
      lostFlows.push({ good, exporter: playerId, importer: targetId, amount: flowPT });
      setTradeFlow(tradeMatrix, playerId, targetId, good, 0);
      totalLostTrade += flowPT;
    }

    // Target -> Player
    const flowTP = getTradeFlow(tradeMatrix, targetId, playerId, good);
    if (flowTP > 0) {
      lostFlows.push({ good, exporter: targetId, importer: playerId, amount: flowTP });
      setTradeFlow(tradeMatrix, targetId, playerId, good, 0);
      totalLostTrade += flowTP;
    }
  }

  // GDP hit for both nations
  nations[playerId].gdp = (nations[playerId].gdp || 0) - totalLostTrade * 0.5;
  nations[targetId].gdp = (nations[targetId].gdp || 0) - totalLostTrade * 0.5;

  // Redistribute ~60% of lost trade to other nations
  const otherNations = allIds.filter((id) => id !== playerId && id !== targetId);
  if (otherNations.length > 0) {
    for (const { good, exporter, importer, amount: lostAmount } of lostFlows) {
      const redistributed = lostAmount * SANCTION_TRADE_REDISTRIBUTION;
      const perNation = redistributed / otherNations.length;

      for (const other of otherNations) {
        if (exporter === playerId || exporter === targetId) {
          // Other nations now export to the importer instead
          const current = getTradeFlow(tradeMatrix, other, importer, good);
          setTradeFlow(tradeMatrix, other, importer, good, current + perNation);
          nations[other].gdp = (nations[other].gdp || 0) + perNation;
        }
      }
    }
  }

  // Record effect
  effects.push({
    type: "SANCTION",
    playerId,
    targetId,
    turnsRemaining: Infinity,
  });

  const playerName = nations[playerId].name || playerId;
  const targetName = nations[targetId].name || targetId;
  reports.push(
    headline(
      "sanction",
      [playerId, targetId],
      "high",
      `${playerName} sanctions ${targetName}. ${totalLostTrade.toFixed(1)}B in bilateral trade destroyed. ${(totalLostTrade * SANCTION_TRADE_REDISTRIBUTION).toFixed(1)}B redistributed to other nations.`
    )
  );

  return reports;
}


/**
 * 8. WTO_COMPLAINT
 *
 * - Queued for 2 turns before resolution
 * - Success rates: tariffs 45%, subsidies 65%, quotas 55%
 * - If success: target must remove policy or face authorized retaliation
 */
function processWTOComplaint(action, nations, tradeMatrix, effects) {
  const { playerId, targetId, actionRef } = action;
  const reports = [];

  // Queue the complaint as an active effect with a 2-turn countdown
  effects.push({
    type: "WTO_COMPLAINT",
    playerId,
    targetId,
    actionRef, // reference to the original action being complained about
    turnsRemaining: WTO_DELAY_TURNS,
  });

  const playerName = nations[playerId].name || playerId;
  const targetName = nations[targetId].name || targetId;
  reports.push(
    headline(
      "wto_complaint_filed",
      [playerId, targetId],
      "low",
      `${playerName} files WTO complaint against ${targetName}. Ruling expected in ${WTO_DELAY_TURNS} turns.`
    )
  );

  return reports;
}


/**
 * Resolve a WTO complaint that has reached 0 turns remaining.
 * Called during the active effects tick phase.
 */
function resolveWTOComplaint(effect, nations, tradeMatrix, effects) {
  const { playerId, targetId, actionRef } = effect;
  const reports = [];

  // Determine success rate based on the type of action being complained about
  const refType = actionRef?.type || "IMPOSE_TARIFF";
  const successRate = WTO_SUCCESS_RATES[refType] || 0.45;
  const roll = Math.random();
  const success = roll < successRate;

  const playerName = nations[playerId].name || playerId;
  const targetName = nations[targetId].name || targetId;

  if (success) {
    // Calculate disputed trade value
    const allGoods = Object.keys(ELASTICITIES);
    let disputedValue = 0;
    for (const good of allGoods) {
      disputedValue += getTradeFlow(tradeMatrix, playerId, targetId, good);
      disputedValue += getTradeFlow(tradeMatrix, targetId, playerId, good);
    }

    // Authorized retaliation value
    const retaliationValue = disputedValue * WTO_RETALIATION_FRACTION;

    // Remove the offending policy from active effects
    const removedIdx = effects.findIndex(
      (e) =>
        e.playerId === targetId &&
        (e.type === "TARIFF" || e.type === "SUBSIDY" || e.type === "QUOTA") &&
        (actionRef?.good ? e.good === actionRef.good : true)
    );

    if (removedIdx >= 0) {
      effects.splice(removedIdx, 1);
    }

    // Grant retaliation authorization to complainant
    effects.push({
      type: "WTO_RETALIATION_AUTHORIZED",
      playerId,
      targetId,
      retaliationValue,
      turnsRemaining: 3,
    });

    reports.push(
      headline(
        "wto_ruling",
        [playerId, targetId],
        "high",
        `WTO rules in favor of ${playerName}. ${targetName} must remove ${refType} or face ${retaliationValue.toFixed(1)}B in authorized retaliation.`
      )
    );
  } else {
    reports.push(
      headline(
        "wto_ruling",
        [playerId, targetId],
        "medium",
        `WTO dismisses ${playerName}'s complaint against ${targetName}. Policy stands.`
      )
    );
  }

  return reports;
}


/**
 * 9. FOREIGN_AID
 *
 * - Target GDP grows and import capacity increases
 * - Player treasury decreases
 * - Player political approval increases
 */
function processForeignAid(action, nations, tradeMatrix, effects) {
  const { playerId, targetId, amount } = action;
  const reports = [];

  // Player pays
  nations[playerId].treasury = (nations[playerId].treasury || 0) - amount;

  // Target receives GDP boost (multiplier effect of aid)
  const gdpMultiplier = 1.5; // aid has a multiplier effect in developing economies
  nations[targetId].gdp = (nations[targetId].gdp || 0) + amount * gdpMultiplier;

  // Target import capacity increases (can buy more from the world)
  nations[targetId].importCapacity = (nations[targetId].importCapacity || 100) + amount * 0.5;

  // Player gets political approval boost (domestic and international goodwill)
  const approvalBoost = amount >= 30 ? 8 : amount >= 15 ? 5 : 2;
  nations[playerId].politicalApproval =
    clamp((nations[playerId].politicalApproval || 50) + approvalBoost, 0, 100);

  // Record effect
  effects.push({
    type: "FOREIGN_AID",
    playerId,
    targetId,
    amount,
    turnsRemaining: 3, // aid effects linger
  });

  const playerName = nations[playerId].name || playerId;
  const targetName = nations[targetId].name || targetId;
  reports.push(
    headline(
      "foreign_aid",
      [playerId, targetId],
      "medium",
      `${playerName} sends ${amount}B in aid to ${targetName}. Target GDP +${(amount * gdpMultiplier).toFixed(1)}B.`
    )
  );

  return reports;
}


/**
 * 10. PROPOSE_RESOLUTION
 *
 * - Passes with 6+ yes votes
 * - Effects vary by resolution type, apply globally for 3 turns
 */
function processResolution(action, nations, tradeMatrix, effects) {
  const { playerId, resolutionType, votes } = action;
  const reports = [];

  // Count yes votes
  const yesVotes = Object.values(votes).filter((v) => v === true || v === "yes").length;
  const passed = yesVotes >= RESOLUTION_VOTE_THRESHOLD;

  const playerName = nations[playerId].name || playerId;

  if (!passed) {
    reports.push(
      headline(
        "resolution_failed",
        [playerId],
        "low",
        `${playerName}'s "${resolutionType}" resolution fails ${yesVotes}-${Object.keys(votes).length - yesVotes}.`
      )
    );
    return reports;
  }

  // Apply resolution effects based on type
  const allIds = allNationIds(nations);
  const allGoods = Object.keys(ELASTICITIES);

  switch (resolutionType) {
    case "free_trade": {
      // All tariffs reduced by 50% for 3 turns
      for (const e of effects) {
        if (e.type === "TARIFF") {
          e.rate *= 0.5;
        }
      }
      reports.push(
        headline("resolution_passed", allIds, "high",
          `"Free Trade" resolution passes ${yesVotes}-${Object.keys(votes).length - yesVotes}. All tariffs halved for ${RESOLUTION_DURATION} turns.`)
      );
      break;
    }

    case "climate_accord": {
      // Energy trade boosted 15%, all nations pay 5B from treasury
      for (const exporterId of allIds) {
        for (const importerId of allIds) {
          if (exporterId === importerId) continue;
          const flow = getTradeFlow(tradeMatrix, exporterId, importerId, "energy");
          setTradeFlow(tradeMatrix, exporterId, importerId, "energy", flow * 1.15);
        }
      }
      for (const nid of allIds) {
        nations[nid].treasury = (nations[nid].treasury || 0) - 5;
      }
      reports.push(
        headline("resolution_passed", allIds, "high",
          `"Climate Accord" passes. Energy trade +15%, all nations contribute 5B.`)
      );
      break;
    }

    case "debt_relief": {
      // Bottom 3 GDP nations get 20B each, funded equally by top 3
      const sorted = allIds.slice().sort((a, b) => (nations[a].gdp || 0) - (nations[b].gdp || 0));
      const bottom3 = sorted.slice(0, 3);
      const top3 = sorted.slice(-3);
      for (const nid of bottom3) {
        nations[nid].gdp = (nations[nid].gdp || 0) + 20;
        nations[nid].treasury = (nations[nid].treasury || 0) + 20;
      }
      for (const nid of top3) {
        nations[nid].treasury = (nations[nid].treasury || 0) - 20;
      }
      reports.push(
        headline("resolution_passed", allIds, "high",
          `"Debt Relief" passes. Bottom 3 economies receive 20B each, funded by top 3.`)
      );
      break;
    }

    case "arms_embargo": {
      // Manufacturing trade with sanctioned nations (if any) drops 30%
      // Generic version: all manufacturing trade drops 10%
      for (const exporterId of allIds) {
        for (const importerId of allIds) {
          if (exporterId === importerId) continue;
          const flow = getTradeFlow(tradeMatrix, exporterId, importerId, "manufacturing");
          setTradeFlow(tradeMatrix, exporterId, importerId, "manufacturing", flow * 0.9);
        }
      }
      reports.push(
        headline("resolution_passed", allIds, "medium",
          `"Arms Embargo" passes. Global manufacturing trade reduced 10%.`)
      );
      break;
    }

    default: {
      // Generic resolution: small GDP boost for all, symbolizing cooperation
      for (const nid of allIds) {
        nations[nid].gdp = (nations[nid].gdp || 0) + 2;
      }
      reports.push(
        headline("resolution_passed", allIds, "medium",
          `"${resolutionType}" resolution passes ${yesVotes}-${Object.keys(votes).length - yesVotes}. Cooperation boosts global outlook.`)
      );
      break;
    }
  }

  // Record the resolution effect with a duration
  effects.push({
    type: "RESOLUTION",
    resolutionType,
    turnsRemaining: RESOLUTION_DURATION,
  });

  return reports;
}


// ---------------------------------------------------------------------------
// ACTION DISPATCHER
// ---------------------------------------------------------------------------

/**
 * Route an action to its processor.
 */
function dispatchAction(action, nations, tradeMatrix, effects) {
  switch (action.type) {
    case "IMPOSE_TARIFF":
      return processTariff(action, nations, tradeMatrix, effects);
    case "OFFER_TRADE_DEAL":
      return processTradeDeal(action, nations, tradeMatrix, effects);
    case "SUBSIDIZE_INDUSTRY":
      return processSubsidy(action, nations, tradeMatrix, effects);
    case "IMPOSE_QUOTA":
      return processQuota(action, nations, tradeMatrix, effects);
    case "FORM_BLOC":
      return processBloc(action, nations, tradeMatrix, effects);
    case "DEVALUE_CURRENCY":
      return processDevaluation(action, nations, tradeMatrix, effects);
    case "SANCTION":
      return processSanction(action, nations, tradeMatrix, effects);
    case "WTO_COMPLAINT":
      return processWTOComplaint(action, nations, tradeMatrix, effects);
    case "FOREIGN_AID":
      return processForeignAid(action, nations, tradeMatrix, effects);
    case "PROPOSE_RESOLUTION":
      return processResolution(action, nations, tradeMatrix, effects);
    default:
      return [
        headline("unknown_action", [], "low", `Unknown action type: ${action.type}`),
      ];
  }
}


// ---------------------------------------------------------------------------
// ACTIVE EFFECTS TICK
// ---------------------------------------------------------------------------

/**
 * Process lingering effects from previous turns.
 *
 * - Devaluation J-curve resolution (Marshall-Lerner on turn 2+)
 * - WTO complaint countdowns
 * - Decrement turnsRemaining on all effects
 * - Remove expired effects
 */
function tickActiveEffects(nations, tradeMatrix, effects) {
  const reports = [];
  const toRemove = [];

  for (let i = 0; i < effects.length; i++) {
    const effect = effects[i];

    // -- Devaluation: Marshall-Lerner on turn 2+ --
    if (effect.type === "DEVALUATION" && effect.turn >= 2) {
      const { playerId, amount } = effect;
      const allGoods = Object.keys(ELASTICITIES);

      // Check Marshall-Lerner condition: sum of export and import elasticities > 1
      let sumElasticities = 0;
      for (const good of allGoods) {
        sumElasticities += ELASTICITIES[good];
      }
      const avgElasticity = sumElasticities / allGoods.length;

      // If Marshall-Lerner holds (avg export + import elasticities > 1), trade balance improves
      if (avgElasticity * 2 > 1) {
        const improvement = amount * 10; // gradual improvement
        nations[playerId].gdp = (nations[playerId].gdp || 0) + improvement;
        reports.push(
          headline(
            "marshall_lerner",
            [playerId],
            "medium",
            `${nations[playerId].name || playerId}'s devaluation bears fruit: Marshall-Lerner kicks in, trade balance improves by ${improvement.toFixed(1)}B.`
          )
        );
      }
    }

    // Increment devaluation turn counter
    if (effect.type === "DEVALUATION") {
      effect.turn = (effect.turn || 1) + 1;
    }

    // -- WTO Complaint resolution --
    if (effect.type === "WTO_COMPLAINT" && effect.turnsRemaining <= 1) {
      const wtoReports = resolveWTOComplaint(effect, nations, tradeMatrix, effects);
      reports.push(...wtoReports);
      toRemove.push(i);
      continue;
    }

    // Decrement turnsRemaining for finite effects
    if (effect.turnsRemaining !== Infinity) {
      effect.turnsRemaining -= 1;
      if (effect.turnsRemaining <= 0) {
        toRemove.push(i);
      }
    }
  }

  // Remove expired effects (iterate in reverse to preserve indices)
  for (let i = toRemove.length - 1; i >= 0; i--) {
    const removedEffect = effects.splice(toRemove[i], 1)[0];

    // Report expiration of significant effects
    if (removedEffect.type === "RESOLUTION") {
      reports.push(
        headline(
          "effect_expired",
          [],
          "low",
          `"${removedEffect.resolutionType}" resolution expires.`
        )
      );
    } else if (removedEffect.type === "DEVALUATION") {
      reports.push(
        headline(
          "effect_expired",
          [removedEffect.playerId],
          "low",
          `${nations[removedEffect.playerId]?.name || removedEffect.playerId}'s currency devaluation effects fade.`
        )
      );
    }
  }

  return reports;
}


// ---------------------------------------------------------------------------
// BASELINE ECONOMIC EFFECTS
// ---------------------------------------------------------------------------

/**
 * Apply per-turn baseline economic dynamics to every nation:
 *
 * 1. GDP grows by the nation's gdpGrowthRate (modified by active effects)
 * 2. Inflation decays 0.5% toward baseline each turn
 * 3. Political approval drifts toward 50 at rate of 2/turn
 * 4. Active effects tick down (handled separately)
 */
function applyBaselineEffects(nations) {
  const reports = [];

  for (const nationId of Object.keys(nations)) {
    const nation = nations[nationId];

    // --- GDP Growth ---
    const growthRate = nation.gdpGrowthRate || 0.02; // default 2% annual
    const gdpGrowth = (nation.gdp || 0) * growthRate;
    nation.gdp = (nation.gdp || 0) + gdpGrowth;

    // --- Inflation Decay ---
    // Drift toward baseline inflation (default 2%)
    const baselineInflation = nation.baselineInflation || 2.0;
    const currentInflation = nation.inflation || baselineInflation;
    if (currentInflation > baselineInflation) {
      nation.inflation = Math.max(
        baselineInflation,
        currentInflation - INFLATION_DECAY_RATE
      );
    } else if (currentInflation < baselineInflation) {
      nation.inflation = Math.min(
        baselineInflation,
        currentInflation + INFLATION_DECAY_RATE
      );
    }

    // --- Political Approval Drift ---
    // Drifts toward 50 at APPROVAL_DRIFT_RATE per turn
    const currentApproval = nation.politicalApproval ?? 50;
    if (currentApproval > 50) {
      nation.politicalApproval = Math.max(50, currentApproval - APPROVAL_DRIFT_RATE);
    } else if (currentApproval < 50) {
      nation.politicalApproval = Math.min(50, currentApproval + APPROVAL_DRIFT_RATE);
    }

    // Clamp values to sane ranges
    nation.politicalApproval = clamp(nation.politicalApproval, 0, 100);
    nation.inflation = clamp(nation.inflation, -5, 100);
    nation.gdp = Math.max(0, nation.gdp);
  }

  return reports;
}


// ---------------------------------------------------------------------------
// TARIFF WAR DETECTION
// ---------------------------------------------------------------------------

/**
 * Detect escalating tariff wars for the round report.
 * A "tariff war" is when two nations have reciprocal tariffs above 25%.
 */
function detectTariffWars(effects, nations) {
  const reports = [];
  const tariffs = effects.filter((e) => e.type === "TARIFF");

  // Build a map of nation pairs with reciprocal tariffs
  const pairs = new Map();
  for (const t of tariffs) {
    const key = [t.playerId, t.targetId].sort().join("-");
    if (!pairs.has(key)) pairs.set(key, []);
    pairs.get(key).push(t);
  }

  for (const [key, tariffList] of pairs) {
    // Check if both directions exist
    const [idA, idB] = key.split("-");
    const aToB = tariffList.find((t) => t.playerId === idA && t.targetId === idB);
    const bToA = tariffList.find((t) => t.playerId === idB && t.targetId === idA);

    if (aToB && bToA) {
      const maxRate = Math.max(aToB.rate || 0, bToA.rate || 0);
      const severity = maxRate >= 0.5 ? "high" : maxRate >= 0.25 ? "medium" : "low";
      const nameA = nations[idA]?.name || idA;
      const nameB = nations[idB]?.name || idB;
      reports.push(
        headline(
          "tariff_war",
          [idA, idB],
          severity,
          `Tariff war escalates between ${nameA} and ${nameB}. Rates: ${((aToB.rate || 0) * 100).toFixed(0)}% / ${((bToA.rate || 0) * 100).toFixed(0)}%.`
        )
      );
    }
  }

  return reports;
}


// ---------------------------------------------------------------------------
// MAIN ENTRY POINT
// ---------------------------------------------------------------------------

/**
 * Process a single game round.
 *
 * @param {Object} nations
 *   Map of nationId -> nation state object. Each nation should have at minimum:
 *   { name, gdp, treasury, inflation, politicalApproval, gdpGrowthRate,
 *     employment, industries: { [good]: { output } },
 *     domesticConsumption: { [good]: number },
 *     consumerPrices: { [good]: number },
 *     importCapacity }
 *
 * @param {Object} tradeMatrix
 *   Nested map: tradeMatrix[exporterId][importerId][good] = trade volume (in billions).
 *
 * @param {Array} actions
 *   Array of action objects submitted by players this round. Each has a `type` field
 *   and action-specific parameters.
 *
 * @param {Array} activeEffects
 *   Array of ongoing effect objects from previous rounds (tariffs, devaluations, etc.).
 *   Each has `type`, `turnsRemaining`, and effect-specific fields.
 *
 * @returns {{ updatedNations, updatedTradeMatrix, activeEffects, roundReport }}
 */
export function processRound(nations, tradeMatrix, actions, activeEffects) {
  // Deep clone inputs so we don't mutate the caller's data
  const updatedNations = deepClone(nations);
  const updatedTradeMatrix = deepClone(tradeMatrix);
  let effects = deepClone(activeEffects || []);
  const roundReport = [];

  // -----------------------------------------------------------------------
  // Phase 1: Tick existing active effects (devaluation J-curve, WTO rulings, etc.)
  // -----------------------------------------------------------------------
  const tickReports = tickActiveEffects(updatedNations, updatedTradeMatrix, effects);
  roundReport.push(...tickReports);

  // -----------------------------------------------------------------------
  // Phase 2: Process all new actions submitted this round
  // -----------------------------------------------------------------------
  for (const action of actions) {
    const actionReports = dispatchAction(action, updatedNations, updatedTradeMatrix, effects);
    roundReport.push(...actionReports);
  }

  // -----------------------------------------------------------------------
  // Phase 3: Apply baseline economic effects (GDP growth, inflation decay,
  //          approval drift)
  // -----------------------------------------------------------------------
  const baselineReports = applyBaselineEffects(updatedNations);
  roundReport.push(...baselineReports);

  // -----------------------------------------------------------------------
  // Phase 4: Detect emergent patterns (tariff wars, etc.)
  // -----------------------------------------------------------------------
  const warReports = detectTariffWars(effects, updatedNations);
  roundReport.push(...warReports);

  return {
    updatedNations,
    updatedTradeMatrix,
    activeEffects: effects,
    roundReport,
  };
}
