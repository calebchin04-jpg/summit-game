// ============================================================
//  SUMMIT — Game Room Management
// ============================================================

const { v4: uuidv4 } = require('uuid');

// Nation IDs matching data/nations.js
const NATION_IDS = [
  'united_republic',
  'peoples_federation',
  'europa_alliance',
  'nihon_state',
  'bharat_republic',
  'amazonia',
  'petro_gulf',
  'afria_union',
  'southern_cross',
  'norseland',
];

/** All active rooms, keyed by room code. */
const rooms = new Map();

/** Map from socket ID to room code, for fast lookup on disconnect. */
const socketToRoom = new Map();

/** Inactivity timeout: 1 hour. */
const ROOM_TTL_MS = 60 * 60 * 1000;

/** Reconnection window: 60 seconds. */
const RECONNECT_WINDOW_MS = 60 * 1000;

// --- Room code generation ---

function generateRoomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // no I/O/0/1 to avoid confusion
  let code;
  do {
    code = '';
    for (let i = 0; i < 6; i++) {
      code += chars[Math.floor(Math.random() * chars.length)];
    }
  } while (rooms.has(code));
  return code;
}

// --- Nation data loader (stripped-down copy for server state) ---

/**
 * Load base nation data. We read the nations data inline since the client
 * data file uses ES module exports. The server keeps its own authoritative
 * copy of starting stats.
 */
function loadNationTemplate(nationId) {
  // Minimal template — full data loaded from the shared data file at boot.
  // See index.js: it injects the full nation array into the module.
  const template = _nationTemplates.find(n => n.id === nationId);
  if (!template) return null;
  return JSON.parse(JSON.stringify(template)); // deep clone
}

/** Injected at boot from index.js with full nation data. */
let _nationTemplates = [];

function setNationTemplates(templates) {
  _nationTemplates = templates;
}

// --- Room CRUD ---

/**
 * Create a new room. Returns the room object.
 */
function createRoom(hostSocketId, hostName, options = {}) {
  const code = generateRoomCode();

  const room = {
    code,
    hostSocketId,
    createdAt: Date.now(),
    lastActivity: Date.now(),
    status: 'lobby', // lobby | in_game | finished
    players: [],
    nationClaims: {}, // nationId → playerId
    gameState: null,   // set when game starts
    settings: {
      totalRounds: 8,
      timerBriefing: 30,
      timerNegotiation: 120,
      timerAction: 60,
      timerVote: 30,
      timerPressConference: 15,
    },
    // Phase management (set by gameLoop)
    currentPhase: null,
    currentRound: 0,
    phaseTimer: null,
    // Track submitted actions / votes per round
    submittedActions: {},  // playerId → actions[]
    submittedVotes: {},    // playerId → { resolutionId: vote }
    // Disconnection tracking
    disconnected: {},      // playerId → { since: timestamp, timeout: NodeJS.Timeout }
  };

  // Add host as first player
  const hostPlayer = createPlayer(hostSocketId, hostName, true);
  room.players.push(hostPlayer);
  socketToRoom.set(hostSocketId, code);

  rooms.set(code, room);
  touchRoom(code);

  // Add AI bot players if requested
  const botCount = Math.max(0, Math.min(9, options.botCount || 0));
  if (botCount > 0) {
    const shuffledNations = [...NATION_IDS].sort(() => Math.random() - 0.5);
    let nationIdx = 0;
    for (let i = 0; i < botCount && nationIdx < NATION_IDS.length; i++) {
      const nId = shuffledNations[nationIdx++];
      const aiPlayer = {
        id: uuidv4(),
        socketId: `ai_${nId}`,
        name: `AI \u2014 ${nId.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())}`,
        isHost: false,
        nationId: nId,
        connected: true,
        isAI: true,
      };
      room.players.push(aiPlayer);
      room.nationClaims[nId] = aiPlayer.id;
    }
  }

  return room;
}

/**
 * Create a player entry.
 */
function createPlayer(socketId, name, isHost = false) {
  return {
    id: uuidv4(),
    socketId,
    name: sanitizeName(name),
    isHost,
    nationId: null,
    connected: true,
    isAI: false,
  };
}

/**
 * Sanitize player name.
 */
function sanitizeName(name) {
  if (!name || typeof name !== 'string') return 'Player';
  return name.trim().slice(0, 24).replace(/[<>&"']/g, '') || 'Player';
}

/**
 * Join a room by code. Returns { room, player } or { error }.
 */
function joinRoom(code, socketId, playerName) {
  const room = rooms.get(code.toUpperCase());
  if (!room) {
    return { error: 'Room not found.' };
  }
  if (room.status !== 'lobby') {
    // Check if this is a reconnection
    const existing = room.players.find(p => p.name === playerName && !p.connected);
    if (existing) {
      return reconnectPlayer(room, existing, socketId);
    }
    return { error: 'Game already in progress.' };
  }
  if (room.players.length >= 10) {
    return { error: 'Room is full (max 10 players).' };
  }

  // Check for duplicate name
  const nameTaken = room.players.some(
    p => p.name.toLowerCase() === sanitizeName(playerName).toLowerCase()
  );
  if (nameTaken) {
    return { error: 'That name is already taken in this room.' };
  }

  const player = createPlayer(socketId, playerName, false);
  room.players.push(player);
  socketToRoom.set(socketId, code);
  touchRoom(code);

  return { room, player };
}

/**
 * Reconnect a disconnected player.
 */
function reconnectPlayer(room, player, newSocketId) {
  // Clear the old disconnect timeout
  const dc = room.disconnected[player.id];
  if (dc) {
    clearTimeout(dc.timeout);
    delete room.disconnected[player.id];
  }

  // Update socket mapping
  const oldSocketId = player.socketId;
  socketToRoom.delete(oldSocketId);
  socketToRoom.set(newSocketId, room.code);

  player.socketId = newSocketId;
  player.connected = true;

  touchRoom(room.code);

  return { room, player, reconnected: true };
}

/**
 * Select a nation in the lobby.
 */
function selectNation(code, playerId, nationId) {
  const room = rooms.get(code);
  if (!room) return { error: 'Room not found.' };
  if (room.status !== 'lobby') return { error: 'Cannot change nation during game.' };
  if (!NATION_IDS.includes(nationId)) return { error: 'Invalid nation.' };

  // Check if nation is already claimed by another player
  const currentClaimer = room.nationClaims[nationId];
  if (currentClaimer && currentClaimer !== playerId) {
    return { error: 'That nation is already claimed by another player.' };
  }

  // Remove player's previous claim
  for (const [nId, pId] of Object.entries(room.nationClaims)) {
    if (pId === playerId) {
      delete room.nationClaims[nId];
      const oldPlayer = room.players.find(p => p.id === playerId);
      if (oldPlayer) oldPlayer.nationId = null;
    }
  }

  // Assign new claim
  room.nationClaims[nationId] = playerId;
  const player = room.players.find(p => p.id === playerId);
  if (player) player.nationId = nationId;

  touchRoom(code);
  return { room };
}

/**
 * Check if a game can start. Auto-assign unclaimed nations.
 * Returns the room with all nations assigned or { error }.
 */
function prepareGameStart(code, requestingPlayerId) {
  const room = rooms.get(code);
  if (!room) return { error: 'Room not found.' };

  // Only host can start
  const requester = room.players.find(p => p.id === requestingPlayerId);
  if (!requester || !requester.isHost) {
    return { error: 'Only the host can start the game.' };
  }

  if (room.players.filter(p => !p.isAI).length < 1) {
    return { error: 'Need at least 1 human player to start.' };
  }

  if (room.players.length < 2) {
    return { error: 'Need at least 2 players (humans or bots) to start.' };
  }

  if (room.status !== 'lobby') {
    return { error: 'Game already started.' };
  }

  // Auto-assign nations to players who haven't picked one
  const claimedNations = new Set(Object.keys(room.nationClaims));
  const availableNations = NATION_IDS.filter(id => !claimedNations.has(id));

  // Shuffle available nations for random assignment
  for (let i = availableNations.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [availableNations[i], availableNations[j]] = [availableNations[j], availableNations[i]];
  }

  let availIdx = 0;
  for (const player of room.players) {
    if (!player.nationId && availIdx < availableNations.length) {
      const nId = availableNations[availIdx++];
      player.nationId = nId;
      room.nationClaims[nId] = player.id;
    }
  }

  // Build initial game state from nation templates
  const gameNations = room.players.map(p => {
    const template = loadNationTemplate(p.nationId);
    if (!template) return null;
    return {
      ...template,
      playerId: p.id,
      playerName: p.name,
    };
  }).filter(Boolean);

  room.gameState = {
    round: 0,
    phase: 'BRIEFING',
    nations: gameNations,
    actions: [],          // all actions history
    tradeDeals: [],
    blocs: [],
    resolutions: [],
    wtoComplaints: [],
    history: [],
    headlines: [],
  };

  room.status = 'in_game';
  room.currentRound = 1;
  touchRoom(code);

  return { room };
}

// --- Disconnection handling ---

/**
 * Handle a player disconnecting. Starts the 60s reconnect timer.
 * Returns null if socket wasn't in a room, otherwise { room, player }.
 */
function handleDisconnect(socketId, onTimeout) {
  const code = socketToRoom.get(socketId);
  if (!code) return null;

  const room = rooms.get(code);
  if (!room) {
    socketToRoom.delete(socketId);
    return null;
  }

  const player = room.players.find(p => p.socketId === socketId);
  if (!player) {
    socketToRoom.delete(socketId);
    return null;
  }

  // If still in lobby, just remove the player
  if (room.status === 'lobby') {
    room.players = room.players.filter(p => p.id !== player.id);
    // Unclaim their nation
    for (const [nId, pId] of Object.entries(room.nationClaims)) {
      if (pId === player.id) delete room.nationClaims[nId];
    }
    socketToRoom.delete(socketId);

    // If host left, assign new host or delete room
    if (player.isHost) {
      if (room.players.length > 0) {
        room.players[0].isHost = true;
        room.hostSocketId = room.players[0].socketId;
      } else {
        rooms.delete(code);
        return { room: null, player, removed: true };
      }
    }

    touchRoom(code);
    return { room, player, removed: true };
  }

  // In-game: mark disconnected, start 60s timer
  player.connected = false;

  const timeout = setTimeout(() => {
    // Auto-submit no-action for this player
    if (room.disconnected[player.id]) {
      delete room.disconnected[player.id];
      if (onTimeout) onTimeout(room, player);
    }
  }, RECONNECT_WINDOW_MS);

  room.disconnected[player.id] = {
    since: Date.now(),
    timeout,
  };

  socketToRoom.delete(socketId);
  return { room, player, disconnected: true };
}

// --- Room activity & cleanup ---

function touchRoom(code) {
  const room = rooms.get(code);
  if (room) room.lastActivity = Date.now();
}

/**
 * Periodically clean up stale rooms (older than 1 hour of inactivity).
 */
function startCleanupInterval() {
  setInterval(() => {
    const now = Date.now();
    for (const [code, room] of rooms) {
      if (now - room.lastActivity > ROOM_TTL_MS) {
        // Clear any pending timers
        if (room.phaseTimer) clearTimeout(room.phaseTimer);
        for (const dc of Object.values(room.disconnected)) {
          clearTimeout(dc.timeout);
        }
        // Remove socket mappings
        for (const p of room.players) {
          socketToRoom.delete(p.socketId);
        }
        rooms.delete(code);
        console.log(`[Rooms] Cleaned up stale room ${code}`);
      }
    }
  }, 60_000); // check every minute
}

// --- Query helpers ---

function getRoom(code) {
  return rooms.get(code?.toUpperCase()) || null;
}

function getRoomBySocketId(socketId) {
  const code = socketToRoom.get(socketId);
  return code ? rooms.get(code) : null;
}

function getPlayerBySocketId(socketId, room) {
  if (!room) room = getRoomBySocketId(socketId);
  if (!room) return null;
  return room.players.find(p => p.socketId === socketId) || null;
}

/**
 * Build a lobby-safe room state (no hidden game data).
 */
function getRoomState(room) {
  if (!room) return null;
  return {
    code: room.code,
    status: room.status,
    hostPlayerId: room.players.find(p => p.isHost)?.id || null,
    players: room.players.map(p => ({
      id: p.id,
      name: p.name,
      nationId: p.nationId,
      isHost: p.isHost,
      connected: p.connected,
      isAI: p.isAI,
    })),
    nationClaims: { ...room.nationClaims },
    settings: { ...room.settings },
    currentPhase: room.currentPhase,
    currentRound: room.currentRound,
  };
}

/**
 * Build the game state visible to a specific player.
 * Hides other players' unrevealed actions.
 */
function getVisibleGameState(room, playerId) {
  if (!room || !room.gameState) return null;

  const gs = room.gameState;
  const phase = room.currentPhase;

  // During BRIEFING and after RESOLUTION, show full public state
  const fullReveal = phase === 'BRIEFING' || phase === 'RESOLUTION' ||
                     phase === 'PRESS_CONFERENCE' || phase === 'GAME_OVER';

  return {
    round: room.currentRound,
    phase: room.currentPhase,
    nations: gs.nations.map(n => ({
      id: n.id,
      name: n.name,
      flag: n.flag,
      color: n.color,
      playerId: n.playerId,
      playerName: n.playerName,
      economy: { ...n.economy },
      industries: n.industries.map(ind => ({ ...ind })),
      exports: { ...n.exports },
      imports: { ...n.imports },
      tradeBalance: n.tradeBalance,
      specialAbility: n.specialAbility,
      description: n.description,
    })),
    tradeDeals: gs.tradeDeals,
    blocs: gs.blocs,
    resolutions: gs.resolutions,
    wtoComplaints: gs.wtoComplaints,
    headlines: gs.headlines,
    // Only show submitted actions during full-reveal phases
    actions: fullReveal
      ? gs.actions.filter(a => a.round === room.currentRound)
      : gs.actions.filter(a => a.round === room.currentRound && a.playerId === playerId),
    // Let the player know if they've already submitted
    myActionsSubmitted: !!room.submittedActions[playerId],
    myVotesSubmitted: !!room.submittedVotes[playerId],
    disconnectedPlayers: Object.keys(room.disconnected),
  };
}

/**
 * Add AI bot players to a room that is still in the lobby.
 */
function addBots(roomCode, count) {
  const room = rooms.get(roomCode);
  if (!room || room.status !== 'lobby') return { error: 'Cannot add bots.' };

  const totalAfter = room.players.length + count;
  if (totalAfter > 10) count = 10 - room.players.length;
  if (count <= 0) return { room };

  const taken = new Set(Object.keys(room.nationClaims));
  const available = NATION_IDS.filter(id => !taken.has(id)).sort(() => Math.random() - 0.5);

  for (let i = 0; i < count && i < available.length; i++) {
    const nId = available[i];
    const aiPlayer = {
      id: uuidv4(),
      socketId: `ai_${nId}_${Date.now()}`,
      name: `AI \u2014 ${nId.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())}`,
      isHost: false,
      nationId: nId,
      connected: true,
      isAI: true,
    };
    room.players.push(aiPlayer);
    room.nationClaims[nId] = aiPlayer.id;
  }

  touchRoom(roomCode);
  return { room };
}

/**
 * Remove all AI bot players from a room still in the lobby.
 */
function removeBots(roomCode) {
  const room = rooms.get(roomCode);
  if (!room || room.status !== 'lobby') return { error: 'Cannot remove bots.' };

  const botIds = new Set(room.players.filter(p => p.isAI).map(p => p.id));
  for (const [nId, pId] of Object.entries(room.nationClaims)) {
    if (botIds.has(pId)) delete room.nationClaims[nId];
  }
  room.players = room.players.filter(p => !p.isAI);

  touchRoom(roomCode);
  return { room };
}

module.exports = {
  createRoom,
  joinRoom,
  selectNation,
  prepareGameStart,
  handleDisconnect,
  addBots,
  removeBots,
  getRoom,
  getRoomBySocketId,
  getPlayerBySocketId,
  getRoomState,
  getVisibleGameState,
  touchRoom,
  startCleanupInterval,
  setNationTemplates,
  NATION_IDS,
};
