/* ============================================================
   SUMMIT — Final Scoring Engine
   ============================================================
   Calculates composite scores, assigns unique titles, and
   computes global statistics after all 8 rounds.
   ============================================================ */

import { TOTAL_ROUNDS } from './config.js';

// ---------------------------------------------------------------------------
// Weight Configuration
// ---------------------------------------------------------------------------
const WEIGHTS = {
  gdpGrowth:    0.30,
  approval:     0.25,
  tradeBalance: 0.15,
  influence:    0.15,
  alliance:     0.15,
};

// ---------------------------------------------------------------------------
// Title Definitions
// ---------------------------------------------------------------------------

/**
 * Each title has:
 *   id       — unique key
 *   name     — display name (with emoji)
 *   stat     — function(nation, history) → numeric value used for ranking
 *   quip     — function(value) → cheeky one-liner
 *
 * Order matters: earlier titles have higher priority when breaking ties
 * for the "one title per player" constraint.
 */
const TITLE_DEFS = [
  {
    id: 'mvp',
    name: 'Summit MVP',
    emoji: '\uD83C\uDFC6',
    stat: (n, _h, scores) => scores.find(s => s.nationId === n.id)?.total ?? 0,
    quip: v => `Score: ${v.toFixed(1)} — The undisputed leader of the free (and not-so-free) world.`,
    needsScores: true,
  },
  {
    id: 'tiger',
    name: 'Economic Tiger',
    emoji: '\uD83D\uDC2F',
    stat: (n, h) => computeGdpGrowthPct(n, h),
    quip: v => `${v.toFixed(1)}% GDP growth — Growth so fast the textbooks can't keep up.`,
  },
  {
    id: 'dealmaker',
    name: 'The Dealmaker',
    emoji: '\uD83E\uDD1D',
    stat: (n, h) => countActions(h, n.id, 'TRADE_DEAL'),
    quip: v => `${v} trade deals — Never met a tariff they couldn't negotiate away.`,
  },
  {
    id: 'protector',
    name: 'The Protector',
    emoji: '\uD83D\uDEE1\uFE0F',
    stat: (n, h) => computeEmploymentImprovement(n, h),
    quip: v => `${v.toFixed(1)}pp unemployment drop — Jobs, jobs, jobs.`,
  },
  {
    id: 'diplomat',
    name: 'The Diplomat',
    emoji: '\uD83C\uDF0D',
    stat: (n, h) => countResolutionsPassed(h, n.id),
    quip: v => `${v} resolutions passed — Proof that soft power still has teeth.`,
  },
  {
    id: 'villain',
    name: 'The Villain',
    emoji: '\uD83D\uDE08',
    stat: (n, h) => countActions(h, n.id, 'SANCTION'),
    quip: v => `${v} sanctions — Some leaders just want to watch the world burn.`,
  },
  {
    id: 'betrayer',
    name: 'The Betrayer',
    emoji: '\uD83D\uDDE1\uFE0F',
    stat: (n, h) => countActions(h, n.id, 'BREAK_AGREEMENT'),
    quip: v => `${v} broken agreements — Trust is overrated anyway.`,
  },
  {
    id: 'iron_curtain',
    name: 'Iron Curtain',
    emoji: '\uD83E\uDDF1',
    stat: (n, h) => computeTotalTariffs(h, n.id),
    quip: v => `${v}% total tariffs — Protectionism: it's not a bug, it's a feature.`,
  },
  {
    id: 'philanthropist',
    name: 'The Philanthropist',
    emoji: '\u2764\uFE0F',
    stat: (n, h) => computeTotalAidGiven(h, n.id),
    quip: v => `$${v.toFixed(0)}B in aid — Generosity that moved markets and hearts.`,
  },
  {
    id: 'survivor',
    name: 'The Survivor',
    emoji: '\uD83C\uDF35',
    stat: (n, h) => computeSurvivorScore(n, h),
    quip: v => `Resilience score: ${v.toFixed(1)} — Took every punch and kept standing.`,
  },
];

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * Calculate final scores, assign titles, and compute global stats.
 *
 * @param {object[]} nations  — Array of nation objects (final state).
 * @param {object[]} history  — Array of round snapshots from state.history.
 * @returns {{ scores: object[], titles: object[], globalStats: object }}
 */
export function calculateFinalScores(nations, history) {
  // --- Per-nation raw metrics ---
  const raw = nations.map(n => {
    const startSnap = getStartSnapshot(n.id, history);
    const startGDP = startSnap?.economy?.gdp ?? n.economy.gdp;
    const finalGDP = n.economy.gdp;
    const startBalance = startSnap?.tradeBalance ?? n.tradeBalance;
    const finalBalance = n.tradeBalance;

    return {
      nationId: n.id,
      name: n.name,
      flag: n.flag,
      color: n.color,

      gdpGrowthPct: ((finalGDP - startGDP) / Math.max(startGDP, 1)) * 100,
      approval: n.economy.politicalApproval,
      tradeBalanceImprovement: finalBalance - startBalance,
      influenceRaw: computeInfluenceRaw(n.id, history),
      allianceRaw: computeAllianceRaw(n.id, history),

      // Extra stats for display
      finalGDP,
      startGDP,
      finalBalance,
      unemployment: n.economy.unemployment,
    };
  });

  // --- Normalize each dimension to 0-100 (best = 100) ---
  const gdpVals   = raw.map(r => r.gdpGrowthPct);
  const tbVals    = raw.map(r => r.tradeBalanceImprovement);
  const infVals   = raw.map(r => r.influenceRaw);
  const allVals   = raw.map(r => r.allianceRaw);

  const scores = raw.map(r => {
    const gdpNorm   = normalize(r.gdpGrowthPct, gdpVals);
    const appNorm   = clamp(r.approval, 0, 100);
    const tbNorm    = normalize(r.tradeBalanceImprovement, tbVals);
    const infNorm   = normalize(r.influenceRaw, infVals);
    const allNorm   = normalize(r.allianceRaw, allVals);

    const total =
      gdpNorm   * WEIGHTS.gdpGrowth +
      appNorm   * WEIGHTS.approval +
      tbNorm    * WEIGHTS.tradeBalance +
      infNorm   * WEIGHTS.influence +
      allNorm   * WEIGHTS.alliance;

    return {
      nationId: r.nationId,
      name:     r.name,
      flag:     r.flag,
      color:    r.color,

      components: {
        gdpGrowth:    { raw: r.gdpGrowthPct,             normalized: gdpNorm,  weighted: gdpNorm * WEIGHTS.gdpGrowth },
        approval:     { raw: r.approval,                  normalized: appNorm,  weighted: appNorm * WEIGHTS.approval },
        tradeBalance: { raw: r.tradeBalanceImprovement,   normalized: tbNorm,   weighted: tbNorm  * WEIGHTS.tradeBalance },
        influence:    { raw: r.influenceRaw,              normalized: infNorm,  weighted: infNorm  * WEIGHTS.influence },
        alliance:     { raw: r.allianceRaw,               normalized: allNorm,  weighted: allNorm  * WEIGHTS.alliance },
      },

      total,
      rank: 0, // assigned after sorting

      // Display extras
      finalGDP:    r.finalGDP,
      startGDP:    r.startGDP,
      gdpGrowthPct: r.gdpGrowthPct,
      approval:    r.approval,
      finalBalance: r.finalBalance,
      unemployment: r.unemployment,
    };
  });

  // --- Rank ---
  scores.sort((a, b) => b.total - a.total);
  scores.forEach((s, i) => { s.rank = i + 1; });

  // --- Assign Titles (one per player, unique) ---
  const titles = assignTitles(nations, history, scores);

  // --- Global Stats ---
  const globalStats = computeGlobalStats(nations, history, scores);

  return { scores, titles, globalStats };
}

// ---------------------------------------------------------------------------
// Title Assignment
// ---------------------------------------------------------------------------

function assignTitles(nations, history, scores) {
  const assigned = new Map();   // nationId → title
  const usedTitles = new Set(); // title id

  for (const def of TITLE_DEFS) {
    // Rank all unassigned nations by this title's stat
    const candidates = nations
      .filter(n => !assigned.has(n.id))
      .map(n => ({
        nationId: n.id,
        name: n.name,
        flag: n.flag,
        value: def.needsScores
          ? def.stat(n, history, scores)
          : def.stat(n, history),
      }))
      .sort((a, b) => b.value - a.value);

    if (candidates.length > 0 && candidates[0].value > 0) {
      const winner = candidates[0];
      assigned.set(winner.nationId, {
        titleId:   def.id,
        titleName: def.name,
        emoji:     def.emoji,
        nationId:  winner.nationId,
        name:      winner.name,
        flag:      winner.flag,
        value:     winner.value,
        quip:      def.quip(winner.value),
      });
      usedTitles.add(def.id);
    }
  }

  return Array.from(assigned.values());
}

// ---------------------------------------------------------------------------
// Global Stats
// ---------------------------------------------------------------------------

function computeGlobalStats(nations, history, scores) {
  const totalGDP = nations.reduce((sum, n) => sum + n.economy.gdp, 0);

  const startTotalGDP = history.length > 0
    ? (history[0].nations ?? nations).reduce(
        (sum, n) => sum + (n.economy?.gdp ?? n.gdp ?? 0), 0)
    : totalGDP;

  const gdpChange = ((totalGDP - startTotalGDP) / Math.max(startTotalGDP, 1)) * 100;

  const totalTradeVolume = nations.reduce(
    (sum, n) => sum + (n.exports?.total ?? 0) + (n.imports?.total ?? 0), 0);

  const startTradeVolume = history.length > 0
    ? (history[0].nations ?? nations).reduce(
        (sum, n) => sum + (n.exports?.total ?? 0) + (n.imports?.total ?? 0), 0)
    : totalTradeVolume;

  const tradeVolumeChange = ((totalTradeVolume - startTradeVolume) / Math.max(startTradeVolume, 1)) * 100;

  // Per-round GDP totals for charting
  const gdpByRound = history.map((snap, i) => {
    const roundNations = snap.nations ?? nations;
    return {
      round: i + 1,
      totalGDP: roundNations.reduce((s, n) => s + (n.economy?.gdp ?? n.gdp ?? 0), 0),
    };
  });

  // Per-round trade volume for charting
  const tradeByRound = history.map((snap, i) => {
    const roundNations = snap.nations ?? nations;
    return {
      round: i + 1,
      volume: roundNations.reduce(
        (s, n) => s + (n.exports?.total ?? 0) + (n.imports?.total ?? 0), 0),
    };
  });

  // Determine verdict
  // strengthened: >+5% global GDP growth
  // stable:       -5% to +5% (near-flat)
  // weakened:     -15% to -5%
  // devastated:   below -15%
  let verdict;
  if (gdpChange > 5) {
    verdict = 'strengthened';
  } else if (gdpChange > -5) {
    verdict = 'stable';
  } else if (gdpChange > -15) {
    verdict = 'weakened';
  } else {
    verdict = 'devastated';
  }

  // Total actions
  const totalActions = history.reduce(
    (sum, snap) => sum + (snap.actions?.length ?? 0), 0);

  const totalTradeDeals = history.reduce(
    (sum, snap) => sum + (snap.tradeDeals?.filter(d => d.type === 'TRADE_DEAL' || d.status === 'active').length ?? 0), 0);

  const totalResolutions = history.reduce(
    (sum, snap) => sum + (snap.resolutions?.length ?? 0), 0);

  return {
    totalGDP,
    startTotalGDP,
    gdpChange,
    totalTradeVolume,
    startTradeVolume,
    tradeVolumeChange,
    gdpByRound,
    tradeByRound,
    verdict,
    totalActions,
    totalTradeDeals,
    totalResolutions,
    topScore: scores[0]?.total ?? 0,
    avgScore: scores.reduce((s, sc) => s + sc.total, 0) / Math.max(scores.length, 1),
  };
}

// ---------------------------------------------------------------------------
// Metric Computation Helpers
// ---------------------------------------------------------------------------

function getStartSnapshot(nationId, history) {
  if (history.length === 0) return null;
  const round1 = history[0];
  const nats = round1.nations ?? [];
  return nats.find(n => n.id === nationId) ?? null;
}

function computeGdpGrowthPct(nation, history) {
  const start = getStartSnapshot(nation.id, history);
  const startGDP = start?.economy?.gdp ?? nation.economy.gdp;
  return ((nation.economy.gdp - startGDP) / Math.max(startGDP, 1)) * 100;
}

function computeEmploymentImprovement(nation, history) {
  const start = getStartSnapshot(nation.id, history);
  const startUnemp = start?.economy?.unemployment ?? nation.economy.unemployment;
  // Lower unemployment = better, so improvement is positive when unemployment drops
  return startUnemp - nation.economy.unemployment;
}

function countActions(history, nationId, actionType) {
  let count = 0;
  for (const snap of history) {
    for (const action of (snap.actions ?? [])) {
      if (action.nationId === nationId && action.type === actionType) {
        count++;
      }
    }
  }
  return count;
}

function countResolutionsPassed(history, nationId) {
  let count = 0;
  for (const snap of history) {
    for (const res of (snap.resolutions ?? [])) {
      if (res.proposedBy === nationId && res.status === 'passed') {
        count++;
      }
    }
  }
  return count;
}

function computeInfluenceRaw(nationId, history) {
  let proposed = 0, passed = 0, blocked = 0, wtoWins = 0;

  for (const snap of history) {
    for (const res of (snap.resolutions ?? [])) {
      if (res.proposedBy === nationId) {
        proposed++;
        if (res.status === 'passed') passed++;
      }
      if (res.blockedBy === nationId || (res.blockers ?? []).includes(nationId)) {
        blocked++;
      }
    }
    for (const wto of (snap.wtoComplaints ?? [])) {
      if (wto.filedBy === nationId && wto.ruling === 'upheld') {
        wtoWins++;
      }
    }
  }

  return proposed * 5 + passed * 15 + blocked * 8 + wtoWins * 10;
}

function computeAllianceRaw(nationId, history) {
  let tradeDeals = 0, blocMemberships = 0, aidGiven = 0;

  for (const snap of history) {
    for (const deal of (snap.tradeDeals ?? [])) {
      if ((deal.parties ?? []).includes(nationId) ||
          deal.nationId === nationId ||
          deal.from === nationId || deal.to === nationId) {
        tradeDeals++;
      }
    }
    for (const bloc of (snap.blocs ?? [])) {
      if ((bloc.members ?? []).includes(nationId)) {
        blocMemberships++;
      }
    }
    for (const action of (snap.actions ?? [])) {
      if (action.nationId === nationId && action.type === 'FOREIGN_AID') {
        aidGiven += action.amount ?? 1;
      }
    }
  }

  return tradeDeals * 10 + blocMemberships * 20 + aidGiven * 2;
}

function computeTotalTariffs(history, nationId) {
  let total = 0;
  for (const snap of history) {
    for (const action of (snap.actions ?? [])) {
      if (action.nationId === nationId && action.type === 'TARIFF') {
        total += action.rate ?? action.amount ?? 10;
      }
    }
  }
  return total;
}

function computeTotalAidGiven(history, nationId) {
  let total = 0;
  for (const snap of history) {
    for (const action of (snap.actions ?? [])) {
      if (action.nationId === nationId && action.type === 'FOREIGN_AID') {
        total += action.amount ?? 0;
      }
    }
  }
  return total;
}

function computeSurvivorScore(nation, history) {
  // How many times was this nation targeted (sanctions, tariffs against them)?
  let timesTargeted = 0;
  for (const snap of history) {
    for (const action of (snap.actions ?? [])) {
      if (action.targetId === nation.id &&
          (action.type === 'SANCTION' || action.type === 'TARIFF')) {
        timesTargeted++;
      }
    }
  }

  // Stability = approval + (100 - unemployment * 5), clamped 0-100
  const stability = clamp(
    nation.economy.politicalApproval + (100 - nation.economy.unemployment * 5),
    0, 200
  );

  // Survivor score = timesTargeted * stability / 100
  // High when targeted a lot AND still stable
  return timesTargeted > 0 ? (timesTargeted * stability) / 100 : 0;
}

// ---------------------------------------------------------------------------
// Math Utilities
// ---------------------------------------------------------------------------

/**
 * Normalize a value within a set so that the best (max) = 100.
 * If all values are equal, everyone gets 100.
 */
function normalize(value, allValues) {
  const max = Math.max(...allValues);
  const min = Math.min(...allValues);
  if (max === min) return 100;
  return ((value - min) / (max - min)) * 100;
}

function clamp(value, lo, hi) {
  return Math.max(lo, Math.min(hi, value));
}
