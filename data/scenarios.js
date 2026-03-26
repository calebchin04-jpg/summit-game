/* ============================================================
   SUMMIT — Master Scenario List
   ============================================================
   Merges SCENARIOS_1_10 and SCENARIOS_11_20 into a single pool.

   Exports:
     ALL_SCENARIOS           — full array of all scenario objects
     getScenarioById(id)     — lookup by id string
     getRandomScenarioPool(count) — shuffled selection of `count` scenarios
   ============================================================ */

import { SCENARIOS_1_10 } from './scenarios_1_10.js';
import { SCENARIOS_11_20 } from './scenarios_11_20.js';

// ---------------------------------------------------------------------------
// Master list
// ---------------------------------------------------------------------------

export const ALL_SCENARIOS = [...SCENARIOS_1_10, ...SCENARIOS_11_20];

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/**
 * Find a scenario by its id string. Returns a deep clone so callers
 * cannot mutate the master list.
 *
 * @param {string} id
 * @returns {object|null}
 */
export function getScenarioById(id) {
  const found = ALL_SCENARIOS.find(s => s.id === id);
  return found ? JSON.parse(JSON.stringify(found)) : null;
}

/**
 * Return a shuffled selection of `count` scenarios drawn from ALL_SCENARIOS.
 * If `count` exceeds the pool size, the full pool (shuffled) is returned.
 * Each returned scenario is a deep clone.
 *
 * @param {number} count — Number of scenarios to pick (typically 8)
 * @returns {object[]}
 */
export function getRandomScenarioPool(count) {
  // Fisher-Yates shuffle on a shallow copy of the index array
  const indices = ALL_SCENARIOS.map((_, i) => i);
  for (let i = indices.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [indices[i], indices[j]] = [indices[j], indices[i]];
  }
  const selected = indices.slice(0, Math.min(count, indices.length));
  return selected.map(i => JSON.parse(JSON.stringify(ALL_SCENARIOS[i])));
}

export default { ALL_SCENARIOS, getScenarioById, getRandomScenarioPool };
