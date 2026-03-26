/* ============================================================
   SUMMIT — Game Constants
   ============================================================ */

/** Total number of rounds in a game session. */
export const TOTAL_ROUNDS = 8;

/** Number of actions each player may take per turn. */
export const ACTIONS_PER_TURN = 2;

/** Duration of the negotiation phase, in seconds. */
export const TIMER_NEGOTIATION = 120;

/** Duration of the action-selection phase, in seconds. */
export const TIMER_ACTION = 60;

/** Number of votes required to pass a resolution. */
export const VOTES_TO_PASS = 6;

/** Total number of players in a game. */
export const PLAYER_COUNT = 10;

/** Game phases in order. */
export const PHASES = [
  'LOBBY',
  'BRIEFING',
  'NEGOTIATION',
  'ACTION_SELECT',
  'RESOLUTION',
  'PRESS_CONFERENCE',
  'GAME_OVER',
];

/**
 * The repeating cycle of phases within each round.
 * After LOBBY, the game loops through these phases for TOTAL_ROUNDS rounds,
 * then transitions to GAME_OVER.
 */
export const ROUND_PHASES = [
  'BRIEFING',
  'NEGOTIATION',
  'ACTION_SELECT',
  'RESOLUTION',
  'PRESS_CONFERENCE',
];
