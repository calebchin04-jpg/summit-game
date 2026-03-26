/* ============================================================
   SUMMIT — Multiplayer Socket.io Client
   ============================================================
   Manages the Socket.io connection to the game server.
   The server runs on localhost:3000 (or same origin in production).
   ============================================================ */

let _socket = null;
let _roomCode = null;
let _playerId = null;
let _myNationId = null;

// ---------------------------------------------------------------------------
// Connection
// ---------------------------------------------------------------------------

export function connect() {
  return new Promise((resolve, reject) => {
    if (_socket && _socket.connected) { resolve(); return; }

    // io() is available globally from the /socket.io/socket.io.js script tag
    if (typeof window.io !== 'function') {
      return reject(new Error('Socket.io not available. Make sure the Node.js server is running on port 3000.'));
    }

    _socket = window.io(window.location.origin, {
      transports: ['websocket', 'polling'],
      timeout: 10000,
    });

    _socket.once('connect', () => resolve());
    _socket.once('connect_error', (err) => reject(err));
  });
}

export function disconnect() {
  if (_socket) { _socket.disconnect(); _socket = null; }
  _roomCode = null;
  _playerId = null;
  _myNationId = null;
}

// ---------------------------------------------------------------------------
// Room Actions
// ---------------------------------------------------------------------------

export function createRoom(playerName, botCount = 0) {
  return new Promise((resolve, reject) => {
    if (!_socket) return reject(new Error('Not connected.'));
    _socket.emit('create_room', { playerName, botCount }, (res) => {
      if (res.error) return reject(new Error(res.error));
      _roomCode = res.roomCode;
      _playerId = res.playerId;
      resolve(res);
    });
  });
}

export function joinRoom(code, playerName) {
  return new Promise((resolve, reject) => {
    if (!_socket) return reject(new Error('Not connected.'));
    _socket.emit('join_room', { code, playerName }, (res) => {
      if (res.error) return reject(new Error(res.error));
      _roomCode = res.roomCode;
      _playerId = res.playerId;
      _myNationId = res.nationId || null;
      resolve(res);
    });
  });
}

export function selectNation(nationId) {
  return new Promise((resolve, reject) => {
    if (!_socket) return reject(new Error('Not connected.'));
    _socket.emit('select_nation', { nationId }, (res) => {
      if (res?.error) return reject(new Error(res.error));
      _myNationId = nationId;
      resolve(res);
    });
  });
}

export function startGame() {
  return new Promise((resolve, reject) => {
    if (!_socket) return reject(new Error('Not connected.'));
    _socket.emit('start_game', {}, (res) => {
      if (res?.error) return reject(new Error(res.error));
      resolve(res);
    });
  });
}

export function setBots(count) {
  return new Promise((resolve, reject) => {
    if (!_socket) return reject(new Error('Not connected.'));
    _socket.emit('set_bots', { botCount: count }, (res) => {
      if (res?.error) return reject(new Error(res.error));
      resolve(res);
    });
  });
}

export function submitActions(actions) {
  return new Promise((resolve, reject) => {
    if (!_socket) return reject(new Error('Not connected.'));
    _socket.emit('submit_actions', { actions }, (res) => {
      if (res?.error) return reject(new Error(res.error));
      resolve(res);
    });
  });
}

export function submitVote(resolutionId, vote) {
  return new Promise((resolve, reject) => {
    if (!_socket) return reject(new Error('Not connected.'));
    _socket.emit('submit_vote', { resolutionId, vote }, (res) => {
      if (res?.error) return reject(new Error(res.error));
      resolve(res);
    });
  });
}

// ---------------------------------------------------------------------------
// Event Subscriptions
// ---------------------------------------------------------------------------

export function onRoomUpdated(fn) { _socket?.on('room_updated', fn); }
export function offRoomUpdated(fn) { _socket?.off('room_updated', fn); }

export function onGameState(fn) { _socket?.on('game_state', fn); }
export function offGameState(fn) { _socket?.off('game_state', fn); }

export function onPhaseChanged(fn) { _socket?.on('phase_changed', fn); }
export function offPhaseChanged(fn) { _socket?.off('phase_changed', fn); }

export function onTimerTick(fn) { _socket?.on('timer_tick', fn); }
export function offTimerTick(fn) { _socket?.off('timer_tick', fn); }

export function onActionStatus(fn) { _socket?.on('action_status', fn); }
export function offActionStatus(fn) { _socket?.off('action_status', fn); }

export function onMessage(fn) { _socket?.on('message_received', fn); }
export function offMessage(fn) { _socket?.off('message_received', fn); }

// ---------------------------------------------------------------------------
// Accessors
// ---------------------------------------------------------------------------

export function getPlayerId() { return _playerId; }
export function getRoomCode() { return _roomCode; }
export function getMyNationId() { return _myNationId; }
export function setMyNationId(id) { _myNationId = id; }
export function isConnected() { return _socket?.connected || false; }
