/* ============================================================
   SUMMIT — Custom Event Bus (Pub/Sub)
   ============================================================ */

/** @type {Map<string, Set<Function>>} */
const listeners = new Map();

/**
 * Subscribe to an event.
 * @param {string} event  — The event name.
 * @param {Function} callback — Handler invoked with (data) when event fires.
 */
export function on(event, callback) {
  if (!listeners.has(event)) {
    listeners.set(event, new Set());
  }
  listeners.get(event).add(callback);
}

/**
 * Unsubscribe from an event.
 * @param {string} event  — The event name.
 * @param {Function} callback — The previously registered handler to remove.
 */
export function off(event, callback) {
  const subs = listeners.get(event);
  if (subs) {
    subs.delete(callback);
    if (subs.size === 0) {
      listeners.delete(event);
    }
  }
}

/**
 * Emit an event, invoking all registered handlers synchronously.
 * @param {string} event — The event name.
 * @param {*} data       — Payload passed to each handler.
 */
export function emit(event, data) {
  const subs = listeners.get(event);
  if (subs) {
    for (const callback of subs) {
      try {
        callback(data);
      } catch (err) {
        console.error(`[EventBus] Error in handler for "${event}":`, err);
      }
    }
  }
}
