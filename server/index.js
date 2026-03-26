// ============================================================
//  SUMMIT — Express + Socket.io Multiplayer Server
// ============================================================

const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');

const rooms = require('./rooms');
const gameLoop = require('./gameLoop');

// ================================================================
//  NATION DATA (server-authoritative copy)
// ================================================================

// Load nation templates for server-side state management.
// These mirror summit/data/nations.js but are stored here as CommonJS
// so the server can deep-clone them for each game instance.
const nationTemplates = [
  {
    id: "united_republic", name: "United Republic", basedOn: "USA",
    flag: "\ud83c\uddfa\ud83c\uddf8", color: "#3b82f6",
    economy: { gdp: 27360, gdpGrowthRate: 2.5, treasury: 4800, debtToGdp: 123, unemployment: 3.9, inflation: 3.2, consumerPriceIndex: 100, politicalApproval: 62, currencyStrength: 100 },
    industries: [
      { id: "tech", name: "Technology & Services", output: 5200, employment: 8.2, exportShare: 0.35, competitiveness: 92 },
      { id: "finance", name: "Financial Services", output: 4100, employment: 6.5, exportShare: 0.18, competitiveness: 95 },
      { id: "manufacturing", name: "Advanced Manufacturing", output: 2800, employment: 8.0, exportShare: 0.14, competitiveness: 70 },
      { id: "agriculture", name: "Agriculture & Food", output: 1200, employment: 10.4, exportShare: 0.08, competitiveness: 85 },
      { id: "energy", name: "Energy & Petrochemicals", output: 1600, employment: 5.1, exportShare: 0.05, competitiveness: 72 },
      { id: "pharma", name: "Pharmaceuticals & Biotech", output: 980, employment: 2.8, exportShare: 0.10, competitiveness: 90 },
    ],
    exports: { total: 2020, byGood: { tech: 710, services: 520, agriculture: 160, energy: 95, manufacturing: 280, minerals: 55, vehicles: 200 } },
    imports: { total: 3170, byGood: { tech: 380, services: 120, agriculture: 180, energy: 510, manufacturing: 890, minerals: 90, vehicles: 420, consumer_goods: 580 } },
    tradeBalance: -1150,
    specialAbility: "Reserve Currency \u2014 currency devaluation has 50% reduced effect on import costs",
    description: "The world's largest economy with dominant tech and service sectors.",
  },
  {
    id: "peoples_federation", name: "People's Federation", basedOn: "China",
    flag: "\ud83c\udde8\ud83c\uddf3", color: "#ef4444",
    economy: { gdp: 17790, gdpGrowthRate: 4.7, treasury: 3200, debtToGdp: 83, unemployment: 5.1, inflation: 0.7, consumerPriceIndex: 72, politicalApproval: 74, currencyStrength: 68 },
    industries: [
      { id: "manufacturing", name: "Manufacturing & Assembly", output: 5400, employment: 27.0, exportShare: 0.38, competitiveness: 94 },
      { id: "tech", name: "Technology & Electronics", output: 3100, employment: 9.5, exportShare: 0.25, competitiveness: 82 },
      { id: "construction", name: "Construction & Infrastructure", output: 2200, employment: 18.0, exportShare: 0.02, competitiveness: 88 },
      { id: "agriculture", name: "Agriculture", output: 1300, employment: 24.0, exportShare: 0.04, competitiveness: 65 },
      { id: "energy", name: "Energy & Renewables", output: 1100, employment: 4.8, exportShare: 0.05, competitiveness: 78 },
    ],
    exports: { total: 3380, byGood: { tech: 810, services: 180, agriculture: 130, energy: 170, manufacturing: 1280, minerals: 80, vehicles: 260, consumer_goods: 470 } },
    imports: { total: 2560, byGood: { tech: 540, services: 190, agriculture: 250, energy: 580, manufacturing: 310, minerals: 420, vehicles: 80, consumer_goods: 60, pharma: 130 } },
    tradeBalance: 820,
    specialAbility: "World Factory \u2014 manufacturing output costs 20% less to scale up",
    description: "The world's manufacturing powerhouse with rapid technological advancement.",
  },
  {
    id: "europa_alliance", name: "Europa Alliance", basedOn: "EU/Germany",
    flag: "\ud83c\uddea\ud83c\uddfa", color: "#2563eb",
    economy: { gdp: 18350, gdpGrowthRate: 0.8, treasury: 3600, debtToGdp: 88, unemployment: 6.1, inflation: 2.6, consumerPriceIndex: 95, politicalApproval: 55, currencyStrength: 92 },
    industries: [
      { id: "manufacturing", name: "Precision Manufacturing", output: 3800, employment: 15.0, exportShare: 0.22, competitiveness: 90 },
      { id: "vehicles", name: "Automotive & Transport", output: 2200, employment: 8.4, exportShare: 0.18, competitiveness: 93 },
      { id: "pharma", name: "Pharmaceuticals & Chemicals", output: 1900, employment: 4.2, exportShare: 0.14, competitiveness: 88 },
      { id: "finance", name: "Financial Services", output: 2600, employment: 5.8, exportShare: 0.12, competitiveness: 85 },
      { id: "agriculture", name: "Agriculture & Wine", output: 950, employment: 4.0, exportShare: 0.07, competitiveness: 80 },
      { id: "energy", name: "Renewable Energy", output: 780, employment: 3.2, exportShare: 0.05, competitiveness: 82 },
    ],
    exports: { total: 2840, byGood: { tech: 480, services: 340, agriculture: 200, energy: 140, manufacturing: 620, minerals: 60, vehicles: 510, pharma: 390, finance: 100 } },
    imports: { total: 2690, byGood: { tech: 420, services: 180, agriculture: 210, energy: 540, manufacturing: 480, minerals: 200, vehicles: 140, consumer_goods: 340, pharma: 180 } },
    tradeBalance: 150,
    specialAbility: "Common Market \u2014 internal trade bloc provides +15% efficiency on bilateral deals with any single partner",
    description: "A vast economic union renowned for engineering, luxury goods, and regulatory influence.",
  },
  {
    id: "nihon_state", name: "Nihon State", basedOn: "Japan",
    flag: "\ud83c\uddef\ud83c\uddf5", color: "#dc2626",
    economy: { gdp: 4210, gdpGrowthRate: 1.0, treasury: 1100, debtToGdp: 255, unemployment: 2.5, inflation: 3.0, consumerPriceIndex: 88, politicalApproval: 48, currencyStrength: 62 },
    industries: [
      { id: "vehicles", name: "Automotive & Robotics", output: 980, employment: 8.0, exportShare: 0.28, competitiveness: 96 },
      { id: "tech", name: "Electronics & Semiconductors", output: 850, employment: 6.5, exportShare: 0.30, competitiveness: 89 },
      { id: "manufacturing", name: "Precision Machinery", output: 620, employment: 10.2, exportShare: 0.18, competitiveness: 91 },
      { id: "pharma", name: "Pharmaceuticals", output: 280, employment: 2.1, exportShare: 0.06, competitiveness: 80 },
      { id: "finance", name: "Financial Services", output: 510, employment: 4.0, exportShare: 0.08, competitiveness: 75 },
    ],
    exports: { total: 720, byGood: { tech: 220, services: 55, agriculture: 10, energy: 12, manufacturing: 130, minerals: 8, vehicles: 200, pharma: 45, finance: 40 } },
    imports: { total: 780, byGood: { tech: 110, services: 45, agriculture: 85, energy: 240, manufacturing: 100, minerals: 80, vehicles: 20, consumer_goods: 60, pharma: 40 } },
    tradeBalance: -60,
    specialAbility: "Kaizen Efficiency \u2014 industrial upgrades cost 25% less and complete one turn faster",
    description: "A technological titan with world-class automotive and electronics sectors.",
  },
  {
    id: "bharat_republic", name: "Bharat Republic", basedOn: "India",
    flag: "\ud83c\uddee\ud83c\uddf3", color: "#f97316",
    economy: { gdp: 3940, gdpGrowthRate: 6.8, treasury: 640, debtToGdp: 82, unemployment: 7.2, inflation: 5.1, consumerPriceIndex: 48, politicalApproval: 68, currencyStrength: 38 },
    industries: [
      { id: "tech", name: "IT & Software Services", output: 870, employment: 5.4, exportShare: 0.42, competitiveness: 88 },
      { id: "agriculture", name: "Agriculture", output: 680, employment: 42.0, exportShare: 0.09, competitiveness: 60 },
      { id: "pharma", name: "Pharmaceuticals & Generics", output: 420, employment: 2.8, exportShare: 0.14, competitiveness: 85 },
      { id: "manufacturing", name: "Textiles & Manufacturing", output: 510, employment: 12.0, exportShare: 0.16, competitiveness: 72 },
      { id: "services", name: "Business Process Services", output: 390, employment: 8.5, exportShare: 0.12, competitiveness: 90 },
    ],
    exports: { total: 430, byGood: { tech: 180, services: 52, agriculture: 40, energy: 18, manufacturing: 68, minerals: 12, vehicles: 8, pharma: 42, finance: 10 } },
    imports: { total: 660, byGood: { tech: 80, services: 25, agriculture: 30, energy: 250, manufacturing: 120, minerals: 55, vehicles: 35, consumer_goods: 40, pharma: 25 } },
    tradeBalance: -230,
    specialAbility: "Demographic Dividend \u2014 workforce expansion gives +10% growth bonus when investing in new industries",
    description: "A fast-growing economy driven by IT services, pharmaceuticals, and a massive workforce.",
  },
  {
    id: "amazonia", name: "Amazonia", basedOn: "Brazil",
    flag: "\ud83c\udde7\ud83c\uddf7", color: "#16a34a",
    economy: { gdp: 2170, gdpGrowthRate: 2.9, treasury: 360, debtToGdp: 74, unemployment: 7.8, inflation: 4.5, consumerPriceIndex: 42, politicalApproval: 45, currencyStrength: 30 },
    industries: [
      { id: "agriculture", name: "Agriculture & Agribusiness", output: 580, employment: 20.0, exportShare: 0.38, competitiveness: 94 },
      { id: "minerals", name: "Mining & Iron Ore", output: 320, employment: 4.5, exportShare: 0.25, competitiveness: 90 },
      { id: "energy", name: "Energy & Biofuels", output: 280, employment: 5.2, exportShare: 0.12, competitiveness: 82 },
      { id: "manufacturing", name: "Manufacturing", output: 390, employment: 11.0, exportShare: 0.10, competitiveness: 55 },
      { id: "services", name: "Services & Tourism", output: 260, employment: 15.0, exportShare: 0.06, competitiveness: 60 },
    ],
    exports: { total: 340, byGood: { tech: 10, services: 20, agriculture: 130, energy: 40, manufacturing: 35, minerals: 85, vehicles: 10, consumer_goods: 10 } },
    imports: { total: 240, byGood: { tech: 55, services: 18, agriculture: 12, energy: 20, manufacturing: 65, minerals: 5, vehicles: 30, consumer_goods: 20, pharma: 15 } },
    tradeBalance: 100,
    specialAbility: "Breadbasket \u2014 agriculture exports cannot be tariffed above 15% by any nation",
    description: "A resource-rich economy with world-leading agriculture and mining sectors.",
  },
  {
    id: "petro_gulf", name: "Petro Gulf States", basedOn: "Saudi Arabia/UAE",
    flag: "\ud83c\uddf8\ud83c\udde6", color: "#059669",
    economy: { gdp: 1680, gdpGrowthRate: 3.4, treasury: 920, debtToGdp: 26, unemployment: 5.6, inflation: 2.3, consumerPriceIndex: 75, politicalApproval: 72, currencyStrength: 80 },
    industries: [
      { id: "energy", name: "Oil & Gas", output: 680, employment: 6.0, exportShare: 0.65, competitiveness: 98 },
      { id: "finance", name: "Financial & Investment Services", output: 250, employment: 4.5, exportShare: 0.10, competitiveness: 78 },
      { id: "construction", name: "Construction & Real Estate", output: 210, employment: 15.0, exportShare: 0.02, competitiveness: 70 },
      { id: "petrochemicals", name: "Petrochemicals & Plastics", output: 160, employment: 3.2, exportShare: 0.13, competitiveness: 88 },
      { id: "services", name: "Tourism & Hospitality", output: 110, employment: 10.0, exportShare: 0.05, competitiveness: 72 },
    ],
    exports: { total: 380, byGood: { tech: 8, services: 20, agriculture: 5, energy: 250, manufacturing: 50, minerals: 10, vehicles: 2, consumer_goods: 5, pharma: 5, finance: 25 } },
    imports: { total: 210, byGood: { tech: 40, services: 15, agriculture: 30, energy: 2, manufacturing: 50, minerals: 5, vehicles: 35, consumer_goods: 20, pharma: 13 } },
    tradeBalance: 170,
    specialAbility: "OPEC Power \u2014 can unilaterally adjust global energy prices by \u00b115% once every 3 turns",
    description: "Petro-states wielding outsized influence through energy exports and sovereign wealth.",
  },
  {
    id: "afria_union", name: "Afria Union", basedOn: "Nigeria/Kenya",
    flag: "\ud83c\uddf3\ud83c\uddec", color: "#84cc16",
    economy: { gdp: 860, gdpGrowthRate: 5.5, treasury: 110, debtToGdp: 42, unemployment: 14.2, inflation: 8.5, consumerPriceIndex: 32, politicalApproval: 50, currencyStrength: 18 },
    industries: [
      { id: "energy", name: "Oil & Natural Gas", output: 180, employment: 3.0, exportShare: 0.30, competitiveness: 65 },
      { id: "agriculture", name: "Agriculture & Cash Crops", output: 210, employment: 38.0, exportShare: 0.22, competitiveness: 58 },
      { id: "minerals", name: "Mining & Rare Earths", output: 120, employment: 5.0, exportShare: 0.20, competitiveness: 70 },
      { id: "services", name: "Mobile Tech & Fintech", output: 90, employment: 4.5, exportShare: 0.12, competitiveness: 72 },
      { id: "manufacturing", name: "Light Manufacturing", output: 70, employment: 8.0, exportShare: 0.06, competitiveness: 40 },
    ],
    exports: { total: 95, byGood: { tech: 8, services: 11, agriculture: 21, energy: 28, manufacturing: 6, minerals: 19, vehicles: 0, consumer_goods: 2 } },
    imports: { total: 130, byGood: { tech: 22, services: 8, agriculture: 12, energy: 10, manufacturing: 38, minerals: 3, vehicles: 12, consumer_goods: 18, pharma: 7 } },
    tradeBalance: -35,
    specialAbility: "Leapfrog Development \u2014 can skip one tech prerequisite when building new industries",
    description: "A young, fast-growing economic union rich in resources and untapped potential.",
  },
  {
    id: "southern_cross", name: "Southern Cross", basedOn: "Australia",
    flag: "\ud83c\udde6\ud83c\uddfa", color: "#eab308",
    economy: { gdp: 1720, gdpGrowthRate: 2.1, treasury: 480, debtToGdp: 52, unemployment: 3.8, inflation: 3.5, consumerPriceIndex: 90, politicalApproval: 58, currencyStrength: 65 },
    industries: [
      { id: "minerals", name: "Mining & Resources", output: 420, employment: 6.0, exportShare: 0.40, competitiveness: 95 },
      { id: "agriculture", name: "Agriculture & Livestock", output: 260, employment: 8.0, exportShare: 0.18, competitiveness: 88 },
      { id: "energy", name: "Energy & LNG", output: 210, employment: 3.5, exportShare: 0.16, competitiveness: 82 },
      { id: "finance", name: "Financial Services", output: 310, employment: 5.2, exportShare: 0.08, competitiveness: 76 },
      { id: "services", name: "Education & Tourism", output: 180, employment: 12.0, exportShare: 0.10, competitiveness: 80 },
    ],
    exports: { total: 350, byGood: { tech: 15, services: 35, agriculture: 62, energy: 58, manufacturing: 20, minerals: 140, vehicles: 3, consumer_goods: 7, pharma: 10 } },
    imports: { total: 290, byGood: { tech: 60, services: 22, agriculture: 15, energy: 25, manufacturing: 72, minerals: 5, vehicles: 48, consumer_goods: 30, pharma: 13 } },
    tradeBalance: 60,
    specialAbility: "Resource Boom \u2014 mineral and energy exports earn +20% revenue during global demand surges",
    description: "A resource-exporting economy with strong mining, agriculture, and education sectors.",
  },
  {
    id: "norseland", name: "Norseland", basedOn: "Norway/Sweden",
    flag: "\ud83c\uddf3\ud83c\uddf4", color: "#0ea5e9",
    economy: { gdp: 980, gdpGrowthRate: 1.6, treasury: 520, debtToGdp: 38, unemployment: 3.4, inflation: 2.8, consumerPriceIndex: 110, politicalApproval: 75, currencyStrength: 78 },
    industries: [
      { id: "energy", name: "Oil, Gas & Renewables", output: 280, employment: 5.0, exportShare: 0.35, competitiveness: 92 },
      { id: "tech", name: "Green Technology & Telecom", output: 170, employment: 8.0, exportShare: 0.18, competitiveness: 88 },
      { id: "manufacturing", name: "Advanced Manufacturing", output: 140, employment: 10.0, exportShare: 0.15, competitiveness: 85 },
      { id: "pharma", name: "Pharmaceuticals", output: 110, employment: 3.5, exportShare: 0.12, competitiveness: 86 },
      { id: "services", name: "Maritime & Shipping", output: 95, employment: 4.0, exportShare: 0.10, competitiveness: 90 },
    ],
    exports: { total: 230, byGood: { tech: 42, services: 24, agriculture: 12, energy: 80, manufacturing: 35, minerals: 8, vehicles: 15, pharma: 14 } },
    imports: { total: 180, byGood: { tech: 35, services: 12, agriculture: 22, energy: 10, manufacturing: 45, minerals: 8, vehicles: 25, consumer_goods: 18, pharma: 5 } },
    tradeBalance: 50,
    specialAbility: "Sovereign Wealth \u2014 earns +5% passive income on treasury each turn from sovereign fund investments",
    description: "A prosperous Nordic economy with vast energy reserves, green tech, and a robust welfare state.",
  },
];

// Inject nation templates into the rooms module
rooms.setNationTemplates(nationTemplates);

// ================================================================
//  EXPRESS + HTTP SERVER
// ================================================================

const app = express();
const server = http.createServer(app);
const PORT = process.env.PORT || 3000;

// Serve the summit/ static files (index.html, css/, js/, data/)
const staticRoot = path.resolve(__dirname, '..');
app.use(express.static(staticRoot));

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', uptime: process.uptime() });
});

// ================================================================
//  SOCKET.IO
// ================================================================

const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST'],
  },
  pingTimeout: 30000,
  pingInterval: 10000,
});

io.on('connection', (socket) => {
  console.log(`[Socket] Connected: ${socket.id}`);

  // ----------------------------------------------------------
  //  CREATE ROOM
  // ----------------------------------------------------------
  socket.on('create_room', (data, callback) => {
    const playerName = data?.playerName || 'Host';
    const botCount = Math.max(0, Math.min(9, parseInt(data?.botCount) || 0));
    const room = rooms.createRoom(socket.id, playerName, { botCount });

    socket.join(`room:${room.code}`);

    const player = room.players[0];
    const response = {
      roomCode: room.code,
      playerId: player.id,
      roomState: rooms.getRoomState(room),
    };

    console.log(`[Rooms] Room ${room.code} created by "${playerName}"`);

    if (typeof callback === 'function') {
      callback(response);
    } else {
      socket.emit('room_created', response);
    }
  });

  // ----------------------------------------------------------
  //  JOIN ROOM
  // ----------------------------------------------------------
  socket.on('join_room', (data, callback) => {
    const { code, playerName } = data || {};

    if (!code) {
      const err = { error: 'Room code is required.' };
      return typeof callback === 'function' ? callback(err) : socket.emit('error_message', err);
    }

    const result = rooms.joinRoom(code, socket.id, playerName || 'Player');

    if (result.error) {
      return typeof callback === 'function' ? callback({ error: result.error }) : socket.emit('error_message', { error: result.error });
    }

    socket.join(`room:${result.room.code}`);

    const response = {
      roomCode: result.room.code,
      playerId: result.player.id,
      nationId: result.player.nationId,
      roomState: rooms.getRoomState(result.room),
      reconnected: result.reconnected || false,
    };

    // If reconnecting mid-game, also send game state
    if (result.reconnected && result.room.status === 'in_game') {
      response.gameState = rooms.getVisibleGameState(result.room, result.player.id);
    }

    console.log(`[Rooms] "${result.player.name}" ${result.reconnected ? 'reconnected to' : 'joined'} room ${result.room.code}`);

    if (typeof callback === 'function') {
      callback(response);
    } else {
      socket.emit('room_joined', response);
    }

    // Notify others in the room
    socket.to(`room:${result.room.code}`).emit('room_updated', rooms.getRoomState(result.room));
  });

  // ----------------------------------------------------------
  //  SELECT NATION
  // ----------------------------------------------------------
  socket.on('select_nation', (data, callback) => {
    const { nationId } = data || {};
    const room = rooms.getRoomBySocketId(socket.id);
    const player = rooms.getPlayerBySocketId(socket.id, room);

    if (!room || !player) {
      const err = { error: 'Not in a room.' };
      return typeof callback === 'function' ? callback(err) : socket.emit('error_message', err);
    }

    const result = rooms.selectNation(room.code, player.id, nationId);

    if (result.error) {
      return typeof callback === 'function' ? callback({ error: result.error }) : socket.emit('error_message', { error: result.error });
    }

    const roomState = rooms.getRoomState(result.room);

    if (typeof callback === 'function') {
      callback({ success: true, roomState });
    }

    // Broadcast updated room state
    io.to(`room:${room.code}`).emit('room_updated', roomState);
  });

  // ----------------------------------------------------------
  //  SET BOTS (host can add/remove bots in lobby)
  // ----------------------------------------------------------
  socket.on('set_bots', (data, callback) => {
    const { botCount } = data || {};
    const room = rooms.getRoomBySocketId(socket.id);
    const player = rooms.getPlayerBySocketId(socket.id, room);

    if (!room || !player || !player.isHost) {
      const err = { error: 'Only the host can set bots.' };
      return typeof callback === 'function' ? callback(err) : socket.emit('error_message', err);
    }

    if (room.status !== 'lobby') {
      const err = { error: 'Cannot change bots during game.' };
      return typeof callback === 'function' ? callback(err) : socket.emit('error_message', err);
    }

    // Remove all current bots and re-add the requested count
    rooms.removeBots(room.code);

    const humanCount = room.players.filter(p => !p.isAI).length;
    const newBotCount = Math.max(0, Math.min(10 - humanCount, parseInt(botCount) || 0));

    if (newBotCount > 0) {
      rooms.addBots(room.code, newBotCount);
    }

    const roomState = rooms.getRoomState(room);

    if (typeof callback === 'function') {
      callback({ success: true, roomState });
    }

    io.to(`room:${room.code}`).emit('room_updated', roomState);
  });

  // ----------------------------------------------------------
  //  START GAME
  // ----------------------------------------------------------
  socket.on('start_game', (data, callback) => {
    const room = rooms.getRoomBySocketId(socket.id);
    const player = rooms.getPlayerBySocketId(socket.id, room);

    if (!room || !player) {
      const err = { error: 'Not in a room.' };
      return typeof callback === 'function' ? callback(err) : socket.emit('error_message', err);
    }

    const result = rooms.prepareGameStart(room.code, player.id);

    if (result.error) {
      return typeof callback === 'function' ? callback({ error: result.error }) : socket.emit('error_message', { error: result.error });
    }

    console.log(`[GameLoop] Starting game in room ${room.code}`);

    if (typeof callback === 'function') {
      callback({ success: true });
    }

    // Broadcast updated room state to all
    io.to(`room:${room.code}`).emit('room_updated', rooms.getRoomState(result.room));

    // Start the game loop
    gameLoop.startGame(result.room, io);
  });

  // ----------------------------------------------------------
  //  SEND DM (Private Message)
  // ----------------------------------------------------------
  socket.on('send_message', (data) => {
    const { targetPlayerId, message } = data || {};
    const room = rooms.getRoomBySocketId(socket.id);
    const sender = rooms.getPlayerBySocketId(socket.id, room);

    if (!room || !sender || !message) return;
    if (room.currentPhase !== 'NEGOTIATION') return;

    // Find target player's socket
    const target = room.players.find(p => p.id === targetPlayerId);
    if (!target || !target.connected) return;

    // Sanitize message
    const sanitized = String(message).slice(0, 500).replace(/[<>]/g, '');

    // Only send to the intended recipient
    io.to(target.socketId).emit('message_received', {
      from: sender.id,
      fromName: sender.name,
      fromNation: sender.nationId,
      message: sanitized,
      timestamp: Date.now(),
      private: true,
    });

    // Send confirmation back to sender
    socket.emit('message_sent', {
      to: targetPlayerId,
      message: sanitized,
      timestamp: Date.now(),
    });
  });

  // ----------------------------------------------------------
  //  SEND BROADCAST (Public Message)
  // ----------------------------------------------------------
  socket.on('send_broadcast', (data) => {
    const { message } = data || {};
    const room = rooms.getRoomBySocketId(socket.id);
    const sender = rooms.getPlayerBySocketId(socket.id, room);

    if (!room || !sender || !message) return;
    if (room.currentPhase !== 'NEGOTIATION') return;

    const sanitized = String(message).slice(0, 500).replace(/[<>]/g, '');

    // Send to everyone in the room (including sender)
    io.to(`room:${room.code}`).emit('broadcast_received', {
      from: sender.id,
      fromName: sender.name,
      fromNation: sender.nationId,
      message: sanitized,
      timestamp: Date.now(),
    });
  });

  // ----------------------------------------------------------
  //  SUBMIT ACTIONS
  // ----------------------------------------------------------
  socket.on('submit_actions', (data, callback) => {
    const { actions } = data || {};
    const room = rooms.getRoomBySocketId(socket.id);
    const player = rooms.getPlayerBySocketId(socket.id, room);

    if (!room || !player) {
      const err = { error: 'Not in a room.' };
      return typeof callback === 'function' ? callback(err) : socket.emit('error_message', err);
    }

    const result = gameLoop.submitActions(room, player.id, actions || [], io);

    if (typeof callback === 'function') {
      callback(result);
    } else if (!result.success) {
      socket.emit('error_message', { error: result.errors.join(' ') });
    } else {
      socket.emit('actions_accepted', { round: room.currentRound });
    }
  });

  // ----------------------------------------------------------
  //  SUBMIT VOTE
  // ----------------------------------------------------------
  socket.on('submit_vote', (data, callback) => {
    const { resolutionId, vote } = data || {};
    const room = rooms.getRoomBySocketId(socket.id);
    const player = rooms.getPlayerBySocketId(socket.id, room);

    if (!room || !player) {
      const err = { error: 'Not in a room.' };
      return typeof callback === 'function' ? callback(err) : socket.emit('error_message', err);
    }

    const result = gameLoop.submitVote(room, player.id, resolutionId, vote, io);

    if (typeof callback === 'function') {
      callback(result);
    } else if (!result.success) {
      socket.emit('error_message', { error: result.errors.join(' ') });
    } else {
      socket.emit('vote_accepted', { resolutionId, vote });
    }
  });

  // ----------------------------------------------------------
  //  DISCONNECT
  // ----------------------------------------------------------
  socket.on('disconnect', (reason) => {
    console.log(`[Socket] Disconnected: ${socket.id} (${reason})`);

    const result = rooms.handleDisconnect(socket.id, (room, player) => {
      // This callback fires after 60s reconnect window expires
      gameLoop.handleDisconnectTimeout(room, player, io);
    });

    if (!result) return;

    if (result.room) {
      // Notify remaining players
      if (result.disconnected) {
        io.to(`room:${result.room.code}`).emit('room_updated', {
          ...rooms.getRoomState(result.room),
          event: 'player_disconnected',
          disconnectedPlayer: {
            id: result.player.id,
            name: result.player.name,
            nationId: result.player.nationId,
          },
        });
      } else if (result.removed) {
        io.to(`room:${result.room.code}`).emit('room_updated', rooms.getRoomState(result.room));
      }
    }
  });
});

// ================================================================
//  START
// ================================================================

// Start stale room cleanup
rooms.startCleanupInterval();

server.listen(PORT, () => {
  console.log(`
  ╔═══════════════════════════════════════════════╗
  ║   SUMMIT — Economic Diplomacy Game Server     ║
  ║   Running on http://localhost:${PORT}            ║
  ╚═══════════════════════════════════════════════╝
  `);
});
