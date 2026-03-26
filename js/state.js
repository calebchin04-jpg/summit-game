/* ============================================================
   SUMMIT — Central Game State Store
   ============================================================ */

import { emit } from './events.js';

/**
 * The canonical game state. Every piece of runtime data lives here.
 * Never mutate directly — always go through updateState().
 */
const state = {
  /** Current round number (1-based, 0 means game hasn't started). */
  round: 0,

  /** Current game phase. */
  phase: 'LOBBY',

  /** Array of nation objects for all 10 players. */
  nations: [],

  /** Actions submitted during the current round. */
  actions: [],

  /** Active bilateral/multilateral trade deals. */
  tradeDeals: [],

  /** Formed blocs / alliances. */
  blocs: [],

  /** Proposed and voted-on resolutions. */
  resolutions: [],

  /** Filed WTO complaints. */
  wtoComplaints: [],

  /** Snapshot history — one entry per completed round for replay/scoring. */
  history: [],

  /** Selected scenario objects for each round (8 total), populated at game start. */
  roundScenarios: [],

  /** Bilateral trade flow matrix — updated by scenario effects each round. */
  tradeMatrix: {},
};

/** @type {Set<Function>} */
const subscribers = new Set();

/**
 * Return a deep-frozen clone of the current state.
 * Consumers should treat this as read-only.
 * @returns {typeof state}
 */
export function getState() {
  return structuredClone(state);
}

/**
 * Update a value at the given dot-notation path inside the state.
 *
 * Examples:
 *   updateState('round', 3)
 *   updateState('phase', 'NEGOTIATION')
 *   updateState('nations.0.gdp', 5200)
 *   updateState('actions', [...getState().actions, newAction])
 *
 * After every update the state:changed event is emitted and all
 * subscribers are notified with the new full state.
 *
 * @param {string} path  — Dot-delimited path (e.g. "nations.2.name").
 * @param {*} value      — The new value to assign.
 */
export function updateState(path, value) {
  const keys = path.split('.');
  let target = state;

  for (let i = 0; i < keys.length - 1; i++) {
    const key = isNaN(keys[i]) ? keys[i] : Number(keys[i]);
    if (target[key] === undefined) {
      // Auto-create intermediate objects/arrays.
      target[key] = isNaN(keys[i + 1]) ? {} : [];
    }
    target = target[key];
  }

  const finalKey = isNaN(keys[keys.length - 1])
    ? keys[keys.length - 1]
    : Number(keys[keys.length - 1]);

  target[finalKey] = value;

  // Notify all subscribers.
  const snapshot = getState();
  for (const fn of subscribers) {
    try {
      fn(snapshot);
    } catch (err) {
      console.error('[State] Subscriber error:', err);
    }
  }

  // Also broadcast on the event bus so loosely-coupled modules can react.
  emit('state:changed', { path, value, state: snapshot });
}

/**
 * Register a callback that fires after every state change.
 * @param {Function} callback — Receives the full state snapshot.
 * @returns {Function} Unsubscribe function.
 */
export function subscribe(callback) {
  subscribers.add(callback);
  return () => subscribers.delete(callback);
}
