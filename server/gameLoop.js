// ============================================================
//  SUMMIT — Server-Authoritative Game Loop
// ============================================================

const { v4: uuidv4 } = require('uuid');
const { validateActions, validateVote } = require('./validation');
const {
  getRoom,
  getRoomState,
  getVisibleGameState,
  touchRoom,
} = require('./rooms');

/**
 * Phase sequence per round.
 */
const PHASE_ORDER = [
  'BRIEFING',
  'NEGOTIATION',
  'ACTION_SELECT',
  'RESOLUTION',
  'VOTE',
  'PRESS_CONFERENCE',
];

/** Total rounds in a game. */
const TOTAL_ROUNDS = 8;

/** Votes needed to pass a resolution. */
const VOTES_TO_PASS = 6;

// --- Headline templates for the press conference phase ---
const HEADLINE_TEMPLATES = [
  'Tensions rise at the summit as trade barriers reshape global markets.',
  'Historic trade deal signed — economists predict a new era of cooperation.',
  'Sanctions shock the global economy — markets tumble.',
  'Currency wars escalate as nations race to the bottom.',
  'WTO ruling sends shockwaves through trade policy circles.',
  'Summit resolution passes with broad support — new rules take effect.',
  'Developing nations push back against economic hegemon.',
  'Resource-rich nations flex their commodity power.',
  'Manufacturing powerhouse faces growing isolation.',
  'Surprise alliance forms — balance of power shifts dramatically.',
];

// ================================================================
//  GAME START
// ================================================================

/**
 * Initialize and start the game loop for a room.
 * Called after prepareGameStart succeeds.
 */
function startGame(room, io) {
  room.currentRound = 1;
  room.gameState.round = 1;
  touchRoom(room.code);

  console.log(`[GameLoop] Game started in room ${room.code} with ${room.players.length} players.`);

  // Begin the first round
  advancePhase(room, io, 'BRIEFING');
}

// ================================================================
//  PHASE ADVANCEMENT
// ================================================================

/**
 * Move to the next phase. Handles timers and auto-transitions.
 */
function advancePhase(room, io, phase) {
  // Clear any existing phase timer
  if (room.phaseTimer) {
    clearInterval(room.phaseTimer);
    room.phaseTimer = null;
  }

  room.currentPhase = phase;
  touchRoom(room.code);

  console.log(`[GameLoop] Room ${room.code} → Round ${room.currentRound}, Phase: ${phase}`);

  // Broadcast phase change to all players in the room
  const socketRoom = `room:${room.code}`;

  // Send personalized game state to each player
  for (const player of room.players) {
    if (!player.connected) continue;
    const visibleState = getVisibleGameState(room, player.id);
    io.to(player.socketId).emit('phase_changed', {
      phase,
      round: room.currentRound,
      data: visibleState,
    });
  }

  // Handle phase-specific logic
  switch (phase) {
    case 'BRIEFING':
      startTimedPhase(room, io, room.settings.timerBriefing, () => {
        advancePhase(room, io, 'NEGOTIATION');
      });
      break;

    case 'NEGOTIATION':
      startTimedPhase(room, io, room.settings.timerNegotiation, () => {
        advancePhase(room, io, 'ACTION_SELECT');
      });
      break;

    case 'ACTION_SELECT':
      // Reset submitted actions for this round
      room.submittedActions = {};
      startTimedPhase(room, io, room.settings.timerAction, () => {
        // Auto-submit "no action" for players who didn't submit
        autoSubmitMissing(room);
        advancePhase(room, io, 'RESOLUTION');
      });
      // Auto-submit AI actions after a short "think" delay (2-5s)
      {
        const aiBots = room.players.filter(p => p.isAI);
        for (const bot of aiBots) {
          const thinkTime = 2000 + Math.random() * 3000;
          setTimeout(() => {
            if (room.currentPhase !== 'ACTION_SELECT') return;
            const aiActions = generateAIActions(room, bot);
            submitActions(room, bot.id, aiActions, io);
          }, thinkTime);
        }
      }
      break;

    case 'RESOLUTION':
      // Run the economic engine
      resolveRound(room);
      // Broadcast full results to all players
      broadcastResults(room, io);
      // Check if any resolutions need voting
      const pendingResolutions = room.gameState.resolutions.filter(
        r => r.round === room.currentRound && r.status === 'pending'
      );
      if (pendingResolutions.length > 0) {
        // Short delay then move to VOTE
        setTimeout(() => advancePhase(room, io, 'VOTE'), 3000);
      } else {
        // Skip vote, go straight to press conference
        setTimeout(() => advancePhase(room, io, 'PRESS_CONFERENCE'), 3000);
      }
      break;

    case 'VOTE':
      room.submittedVotes = {};
      startTimedPhase(room, io, room.settings.timerVote, () => {
        // Auto-abstain for players who didn't vote
        autoAbstainMissing(room);
        resolveVotes(room, io);
        advancePhase(room, io, 'PRESS_CONFERENCE');
      });
      // AI players auto-vote after 1-3 seconds
      {
        const aiVoters = room.players.filter(p => p.isAI);
        const pendingResolutionsForVote = room.gameState?.resolutions?.filter(
          r => r.round === room.currentRound && r.status === 'pending'
        ) || [];
        for (const bot of aiVoters) {
          for (const resolution of pendingResolutionsForVote) {
            const delay = 1000 + Math.random() * 2000;
            setTimeout(() => {
              if (room.currentPhase !== 'VOTE') return;
              // Bots lean toward yes (60%), otherwise no or abstain
              const vote = Math.random() < 0.6 ? 'yes' : Math.random() < 0.5 ? 'no' : 'abstain';
              submitVote(room, bot.id, resolution.id, vote, io);
            }, delay);
          }
        }
      }
      break;

    case 'PRESS_CONFERENCE':
      // Generate headlines
      generateHeadlines(room);
      // Broadcast headlines
      for (const player of room.players) {
        if (!player.connected) continue;
        io.to(player.socketId).emit('phase_changed', {
          phase: 'PRESS_CONFERENCE',
          round: room.currentRound,
          data: {
            headlines: room.gameState.headlines.filter(h => h.round === room.currentRound),
          },
        });
      }
      startTimedPhase(room, io, room.settings.timerPressConference, () => {
        // Save round snapshot to history
        saveRoundSnapshot(room);

        if (room.currentRound >= TOTAL_ROUNDS) {
          endGame(room, io);
        } else {
          room.currentRound++;
          room.gameState.round = room.currentRound;
          advancePhase(room, io, 'BRIEFING');
        }
      });
      break;

    case 'GAME_OVER':
      endGame(room, io);
      break;
  }
}

/**
 * Start a countdown timer for a timed phase.
 */
function startTimedPhase(room, io, durationSec, onComplete) {
  let remaining = durationSec;
  const socketRoom = `room:${room.code}`;

  // Send initial tick
  io.to(socketRoom).emit('timer_tick', remaining);

  room.phaseTimer = setInterval(() => {
    remaining--;
    io.to(socketRoom).emit('timer_tick', remaining);

    if (remaining <= 0) {
      clearInterval(room.phaseTimer);
      room.phaseTimer = null;
      onComplete();
    }
  }, 1000);
}

// ================================================================
//  ACTION SUBMISSION
// ================================================================

/**
 * Process a player's submitted actions.
 * Returns { success, errors? }.
 */
function submitActions(room, playerId, actions, io) {
  if (room.currentPhase !== 'ACTION_SELECT') {
    return { success: false, errors: ['Not in ACTION_SELECT phase.'] };
  }

  if (room.submittedActions[playerId]) {
    return { success: false, errors: ['Actions already submitted this round.'] };
  }

  const player = room.players.find(p => p.id === playerId);
  if (!player) {
    return { success: false, errors: ['Player not found.'] };
  }

  // Validate
  const result = validateActions(actions, playerId, player.nationId, room.gameState);
  if (!result.valid) {
    return { success: false, errors: result.errors };
  }

  // Tag actions with metadata
  const taggedActions = actions.map(a => ({
    ...a,
    id: uuidv4(),
    playerId,
    nationId: player.nationId,
    round: room.currentRound,
    timestamp: Date.now(),
  }));

  room.submittedActions[playerId] = taggedActions;
  touchRoom(room.code);

  // Notify the room how many players have submitted (no details)
  const submitted = Object.keys(room.submittedActions).length;
  const total = room.players.filter(p => p.connected).length;
  io.to(`room:${room.code}`).emit('action_status', { submitted, total });

  // If all connected players have submitted, advance immediately
  const allConnected = room.players.filter(p => p.connected);
  if (allConnected.every(p => room.submittedActions[p.id])) {
    // Cancel the timer and advance
    if (room.phaseTimer) {
      clearInterval(room.phaseTimer);
      room.phaseTimer = null;
    }
    autoSubmitMissing(room); // handles disconnected players
    advancePhase(room, io, 'RESOLUTION');
  }

  return { success: true };
}

/**
 * Auto-submit empty actions for players who didn't submit.
 */
function autoSubmitMissing(room) {
  for (const player of room.players) {
    if (!room.submittedActions[player.id]) {
      room.submittedActions[player.id] = []; // no actions = pass
    }
  }
}

// ================================================================
//  VOTE SUBMISSION
// ================================================================

/**
 * Process a player's vote on a resolution.
 */
function submitVote(room, playerId, resolutionId, vote, io) {
  if (room.currentPhase !== 'VOTE') {
    return { success: false, errors: ['Not in VOTE phase.'] };
  }

  const result = validateVote(vote, resolutionId, room.gameState);
  if (!result.valid) {
    return { success: false, errors: result.errors };
  }

  if (!room.submittedVotes[playerId]) {
    room.submittedVotes[playerId] = {};
  }
  room.submittedVotes[playerId][resolutionId] = vote;
  touchRoom(room.code);

  // Check if all connected players have voted on all pending resolutions
  const pendingResolutions = room.gameState.resolutions.filter(
    r => r.round === room.currentRound && r.status === 'pending'
  );
  const allConnected = room.players.filter(p => p.connected);
  const allVoted = allConnected.every(p => {
    const votes = room.submittedVotes[p.id];
    if (!votes) return false;
    return pendingResolutions.every(r => votes[r.id] !== undefined);
  });

  if (allVoted) {
    if (room.phaseTimer) {
      clearInterval(room.phaseTimer);
      room.phaseTimer = null;
    }
    autoAbstainMissing(room);
    resolveVotes(room, io);
    advancePhase(room, io, 'PRESS_CONFERENCE');
  }

  return { success: true };
}

/**
 * Auto-abstain for players who didn't vote.
 */
function autoAbstainMissing(room) {
  const pendingResolutions = room.gameState.resolutions.filter(
    r => r.round === room.currentRound && r.status === 'pending'
  );

  for (const player of room.players) {
    if (!room.submittedVotes[player.id]) {
      room.submittedVotes[player.id] = {};
    }
    for (const res of pendingResolutions) {
      if (room.submittedVotes[player.id][res.id] === undefined) {
        room.submittedVotes[player.id][res.id] = 'abstain';
      }
    }
  }
}

// ================================================================
//  ECONOMIC ENGINE — RESOLUTION
// ================================================================

/**
 * Process all submitted actions and update the game state.
 */
function resolveRound(room) {
  const gs = room.gameState;
  const allActions = [];

  // Collect all submitted actions
  for (const [playerId, actions] of Object.entries(room.submittedActions)) {
    allActions.push(...actions);
  }

  // Add to global action history
  gs.actions.push(...allActions);

  // Process each action type
  for (const action of allActions) {
    const actor = gs.nations.find(n => n.id === action.nationId);
    if (!actor) continue;

    switch (action.type) {
      case 'impose_tariff':
        resolveTariff(gs, action, actor);
        break;
      case 'offer_trade_deal':
        resolveTradeDeal(gs, action, actor);
        break;
      case 'subsidize_industry':
        resolveSubsidy(gs, action, actor);
        break;
      case 'impose_quota':
        resolveQuota(gs, action, actor);
        break;
      case 'form_economic_bloc':
        resolveBloc(gs, action, actor);
        break;
      case 'devalue_currency':
        resolveDevaluation(gs, action, actor);
        break;
      case 'sanction_nation':
        resolveSanction(gs, action, actor);
        break;
      case 'file_wto_complaint':
        resolveWTOComplaint(gs, action, actor);
        break;
      case 'foreign_aid':
        resolveAid(gs, action, actor);
        break;
      case 'propose_resolution':
        resolveProposal(gs, action, actor, room);
        break;
    }
  }

  // Apply passive effects (e.g., Norseland sovereign wealth fund)
  applyPassiveEffects(gs, room.currentRound);

  // Resolve any pending WTO complaints that are due
  resolveWTOPending(gs, room.currentRound);

  // Clamp values to reasonable bounds
  for (const nation of gs.nations) {
    nation.economy.gdp = Math.max(0, nation.economy.gdp);
    nation.economy.treasury = Math.max(0, nation.economy.treasury);
    nation.economy.unemployment = Math.max(0, Math.min(50, nation.economy.unemployment));
    nation.economy.inflation = Math.max(-5, Math.min(50, nation.economy.inflation));
    nation.economy.politicalApproval = Math.max(0, Math.min(100, nation.economy.politicalApproval));
    nation.economy.currencyStrength = Math.max(5, Math.min(150, nation.economy.currencyStrength));
    nation.economy.consumerPriceIndex = Math.max(10, nation.economy.consumerPriceIndex);
  }
}

// --- Individual action resolvers ---

function resolveTariff(gs, action, actor) {
  const target = gs.nations.find(n => n.id === action.targetNation);
  if (!target) return;

  const rate = action.level / 100;
  const good = action.good;

  // Calculate import value of this good from the target
  const importValue = (actor.imports.byGood?.[good] || 0) * 0.3; // assume ~30% from target
  const demandReduction = rate * 0.7; // higher tariff = more demand reduction
  const tariffRevenue = importValue * rate * (1 - demandReduction);

  // Actor gains revenue
  actor.economy.treasury += tariffRevenue;

  // Actor consumer prices rise
  actor.economy.consumerPriceIndex += rate * 3;
  actor.economy.inflation += rate * 1.5;

  // Target loses export revenue
  const exportLoss = importValue * demandReduction;
  target.exports.total -= exportLoss;
  target.economy.gdp -= exportLoss * 0.8;
  target.economy.unemployment += rate * 0.4;

  // Political effects
  actor.economy.politicalApproval += 2; // "tough on trade"
  target.economy.politicalApproval -= 1;

  // Update trade balance
  actor.tradeBalance += exportLoss;
  target.tradeBalance -= exportLoss;
}

function resolveTradeDeal(gs, action, actor) {
  const target = gs.nations.find(n => n.id === action.targetNation);
  if (!target) return;

  // Check if the target also proposed a deal with the actor (mutual acceptance)
  const reciprocal = gs.actions.find(a =>
    a.type === 'offer_trade_deal' &&
    a.nationId === target.id &&
    a.targetNation === actor.id &&
    a.round === action.round
  );

  // Deal only fully activates if reciprocal, otherwise it's just a proposal
  const dealStrength = reciprocal ? 1.0 : 0.3; // partial benefit for one-sided proposal

  const tradeBoost = 0.25 * dealStrength; // 25% trade increase at full strength

  for (const good of action.goods) {
    const actorExport = actor.exports.byGood?.[good] || 0;
    const targetExport = target.exports.byGood?.[good] || 0;

    actor.exports.total += actorExport * tradeBoost * 0.3;
    target.exports.total += targetExport * tradeBoost * 0.3;

    actor.economy.gdp += actorExport * tradeBoost * 0.2;
    target.economy.gdp += targetExport * tradeBoost * 0.2;
  }

  // Consumer prices drop slightly (cheaper imports)
  actor.economy.consumerPriceIndex -= 1.5 * dealStrength;
  target.economy.consumerPriceIndex -= 1.5 * dealStrength;

  // Record the deal
  gs.tradeDeals.push({
    id: uuidv4(),
    nations: [actor.id, target.id],
    goods: action.goods,
    round: action.round,
    strength: dealStrength,
    mutual: !!reciprocal,
  });

  // Political approval for cooperation
  actor.economy.politicalApproval += 3 * dealStrength;
  target.economy.politicalApproval += 3 * dealStrength;
}

function resolveSubsidy(gs, action, actor) {
  const cost = action.cost;
  actor.economy.treasury -= cost;

  const industry = actor.industries.find(i => i.id === action.industryId);
  if (!industry) return;

  // Scale factor based on investment size
  const scale = cost === 10 ? 0.08 : cost === 25 ? 0.14 : 0.20;

  // Kaizen ability for Nihon State
  const efficiencyBonus = actor.id === 'nihon_state' ? 0.25 : 0;
  const effectiveScale = scale * (1 + efficiencyBonus);

  // World Factory ability for People's Federation (manufacturing)
  const mfgDiscount = (actor.id === 'peoples_federation' && industry.id === 'manufacturing') ? 0.20 : 0;
  actor.economy.treasury += cost * mfgDiscount; // refund discount portion

  industry.output *= (1 + effectiveScale);
  industry.competitiveness += effectiveScale * 15;
  industry.employment += effectiveScale * 2;

  // GDP boost
  actor.economy.gdp += industry.output * effectiveScale * 0.5;
  actor.economy.unemployment -= effectiveScale * 1.2;

  // Export competitiveness improves
  actor.exports.total += industry.output * industry.exportShare * effectiveScale * 0.3;
}

function resolveQuota(gs, action, actor) {
  const target = gs.nations.find(n => n.id === action.targetNation);
  if (!target) return;

  const quotaPercent = action.level / 100; // e.g., 0.50 means allow 50%
  const restriction = 1 - quotaPercent;

  const importValue = (actor.imports.byGood?.[action.good] || 0) * 0.3;
  const blockedValue = importValue * restriction;

  // Domestic price surge (scarcity)
  actor.economy.consumerPriceIndex += restriction * 8;
  actor.economy.inflation += restriction * 3;

  // Domestic producers benefit
  actor.economy.unemployment -= restriction * 0.6;
  actor.economy.gdp += blockedValue * 0.3; // domestic substitution

  // Target loses exports
  target.exports.total -= blockedValue;
  target.economy.gdp -= blockedValue * 0.7;
  target.economy.unemployment += restriction * 0.5;

  // No tariff revenue (key distinction from tariffs)
  actor.tradeBalance += blockedValue;
  target.tradeBalance -= blockedValue;

  // Political effects
  actor.economy.politicalApproval += 1;
  target.economy.politicalApproval -= 2;
}

function resolveBloc(gs, action, actor) {
  // Bloc only forms if all invited nations also proposed/accepted
  // For simplicity: bloc is proposed, invited nations can accept via trade deals
  const blocMembers = [actor.id, ...action.invitedNations];

  // Check if invited nations also proposed a bloc or trade deal with the actor
  const accepted = action.invitedNations.filter(invId => {
    return gs.actions.some(a =>
      a.nationId === invId &&
      a.round === action.round &&
      ((a.type === 'form_economic_bloc' && a.invitedNations?.includes(actor.id)) ||
       (a.type === 'offer_trade_deal' && a.targetNation === actor.id))
    );
  });

  const fullBloc = [actor.id, ...accepted];

  if (fullBloc.length >= 2) {
    const bloc = {
      id: uuidv4(),
      name: action.blocName,
      members: fullBloc,
      round: action.round,
    };
    gs.blocs.push(bloc);

    // Internal trade boost
    for (const memberId of fullBloc) {
      const member = gs.nations.find(n => n.id === memberId);
      if (!member) continue;
      const boost = fullBloc.length * 0.05; // 5% per member
      member.economy.gdp += member.exports.total * boost * 0.1;
      member.exports.total *= (1 + boost * 0.2);
      member.economy.politicalApproval += 2;
    }

    // Non-members face trade diversion
    for (const nation of gs.nations) {
      if (fullBloc.includes(nation.id)) continue;
      const diversion = fullBloc.length * 0.01;
      nation.exports.total *= (1 - diversion);
      nation.economy.gdp -= nation.exports.total * diversion * 0.3;
    }
  }
}

function resolveDevaluation(gs, action, actor) {
  const devalPercent = action.level / 100;

  // Currency weakens
  actor.economy.currencyStrength *= (1 - devalPercent);

  // Reserve Currency ability (United Republic)
  const importCostMultiplier = actor.id === 'united_republic' ? 0.5 : 1.0;

  // Imports become more expensive
  actor.economy.consumerPriceIndex += devalPercent * 15 * importCostMultiplier;
  actor.economy.inflation += devalPercent * 8 * importCostMultiplier;

  // J-curve: initial trade balance worsening (stored for delayed effect)
  actor.tradeBalance -= actor.imports.total * devalPercent * 0.1;

  // Export price advantage (builds over time)
  const exportBoost = actor.exports.total * devalPercent * 0.15;
  actor.exports.total += exportBoost * 0.3; // partial first-round effect

  // Store delayed effect for next rounds
  if (!gs._delayedEffects) gs._delayedEffects = [];
  gs._delayedEffects.push({
    type: 'devaluation_jcurve',
    nationId: actor.id,
    exportBoost: exportBoost * 0.7, // remaining effect
    roundsRemaining: 2,
    applyRound: action.round + 1,
  });

  // Political cost (cost of living)
  actor.economy.politicalApproval -= devalPercent * 25;
  actor.economy.unemployment -= devalPercent * 2; // cheaper exports = more jobs
}

function resolveSanction(gs, action, actor) {
  const target = gs.nations.find(n => n.id === action.targetNation);
  if (!target) return;

  // Calculate bilateral trade volume (estimate)
  const actorToTarget = actor.exports.total * 0.08; // ~8% to any single nation
  const targetToActor = target.exports.total * 0.08;
  const totalBilateral = actorToTarget + targetToActor;

  // Near-total trade cutoff
  actor.exports.total -= actorToTarget * 0.9;
  actor.imports.total -= targetToActor * 0.9;
  target.exports.total -= targetToActor * 0.9;
  target.imports.total -= actorToTarget * 0.9;

  // GDP impact
  actor.economy.gdp -= actorToTarget * 0.5;
  target.economy.gdp -= targetToActor * 1.2; // asymmetric harm to smaller nation

  // Trade balance adjustment
  actor.tradeBalance += targetToActor * 0.9 - actorToTarget * 0.9;
  target.tradeBalance += actorToTarget * 0.9 - targetToActor * 0.9;

  // Political effects
  actor.economy.politicalApproval += 5; // domestic rally
  target.economy.politicalApproval -= 3;
  target.economy.unemployment += 2;
  actor.economy.unemployment += 0.5;

  // Consumer price effects
  actor.economy.consumerPriceIndex += 3;
  target.economy.consumerPriceIndex += 5;

  // Third parties benefit from filling the gap
  for (const nation of gs.nations) {
    if (nation.id === actor.id || nation.id === target.id) continue;
    nation.exports.total += totalBilateral * 0.03;
    nation.economy.gdp += totalBilateral * 0.01;
  }
}

function resolveWTOComplaint(gs, action, actor) {
  // WTO complaints take 2 rounds to resolve
  gs.wtoComplaints.push({
    id: uuidv4(),
    filedBy: actor.id,
    targetNation: action.targetNation,
    targetActionType: action.targetActionType,
    round: action.round,
    resolvesRound: action.round + 2,
    status: 'pending',
    result: null,
  });

  // Small political boost for filing
  actor.economy.politicalApproval += 1;
}

function resolveWTOPending(gs, currentRound) {
  for (const complaint of gs.wtoComplaints) {
    if (complaint.status !== 'pending') continue;
    if (complaint.resolvesRound !== currentRound) continue;

    const target = gs.nations.find(n => n.id === complaint.targetNation);
    const filer = gs.nations.find(n => n.id === complaint.filedBy);
    if (!target || !filer) continue;

    // Determine success probability based on action type
    let successChance = 0.5; // base 50%
    if (['impose_tariff', 'impose_quota'].includes(complaint.targetActionType)) {
      successChance = 0.45; // tariffs/quotas are harder to challenge
    } else if (complaint.targetActionType === 'subsidize_industry') {
      successChance = 0.65; // subsidies more likely to violate rules
    } else if (complaint.targetActionType === 'devalue_currency') {
      successChance = 0.35; // hard to prove manipulation
    }

    const success = Math.random() < successChance;
    complaint.status = 'resolved';
    complaint.result = success ? 'upheld' : 'dismissed';

    if (success) {
      // Target must pay compensation
      const compensation = target.economy.gdp * 0.005;
      target.economy.treasury -= compensation;
      filer.economy.treasury += compensation * 0.5;
      filer.economy.politicalApproval += 3;
      target.economy.politicalApproval -= 2;
    } else {
      filer.economy.politicalApproval -= 2;
    }
  }
}

function resolveAid(gs, action, actor) {
  const target = gs.nations.find(n => n.id === action.targetNation);
  if (!target) return;

  const cost = action.cost;
  actor.economy.treasury -= cost;

  // GDP boost for target
  const gdpBoost = cost * 0.08; // $1B aid → $0.08B GDP growth
  target.economy.gdp += target.economy.gdp * (gdpBoost / 100);
  target.economy.unemployment -= cost * 0.04;
  target.economy.inflation -= cost * 0.02;

  // Future trade opportunity (imports capacity increases)
  target.imports.total += cost * 0.5;

  // Political effects
  actor.economy.politicalApproval += cost === 5 ? 3 : cost === 15 ? 5 : 8;
  target.economy.politicalApproval += 2;

  // Demographic Dividend for Bharat Republic
  if (target.id === 'bharat_republic') {
    target.economy.gdpGrowthRate += 0.3;
  }
}

function resolveProposal(gs, action, actor, room) {
  const resolution = {
    id: uuidv4(),
    proposedBy: actor.id,
    proposedByName: actor.name,
    type: action.resolutionType,
    description: action.description,
    round: action.round,
    status: 'pending',
    votes: {},
    result: null,
  };

  gs.resolutions.push(resolution);

  // Proposing costs political capital
  actor.economy.politicalApproval += 2; // slight boost for leadership
}

/**
 * Apply passive/delayed economic effects.
 */
function applyPassiveEffects(gs, currentRound) {
  // Norseland sovereign wealth fund: +5% passive income on treasury
  const norseland = gs.nations.find(n => n.id === 'norseland');
  if (norseland) {
    norseland.economy.treasury += norseland.economy.treasury * 0.05;
  }

  // Apply delayed J-curve effects from devaluations
  if (gs._delayedEffects) {
    gs._delayedEffects = gs._delayedEffects.filter(effect => {
      if (effect.applyRound > currentRound) return true; // not yet
      if (effect.roundsRemaining <= 0) return false; // expired

      const nation = gs.nations.find(n => n.id === effect.nationId);
      if (!nation) return false;

      if (effect.type === 'devaluation_jcurve') {
        const perRound = effect.exportBoost / 2;
        nation.exports.total += perRound;
        nation.tradeBalance += perRound;
        nation.economy.gdp += perRound * 0.3;
        effect.roundsRemaining--;
      }

      return effect.roundsRemaining > 0;
    });
  }

  // Apply GDP growth rate each round
  for (const nation of gs.nations) {
    const roundGrowth = nation.economy.gdpGrowthRate / TOTAL_ROUNDS;
    nation.economy.gdp *= (1 + roundGrowth / 100);
  }
}

// ================================================================
//  VOTE RESOLUTION
// ================================================================

function resolveVotes(room, io) {
  const gs = room.gameState;
  const pendingResolutions = gs.resolutions.filter(
    r => r.round === room.currentRound && r.status === 'pending'
  );

  for (const resolution of pendingResolutions) {
    let yesVotes = 0;
    let noVotes = 0;
    let abstainVotes = 0;

    for (const player of room.players) {
      const vote = room.submittedVotes[player.id]?.[resolution.id] || 'abstain';
      resolution.votes[player.id] = vote;

      if (vote === 'yes') yesVotes++;
      else if (vote === 'no') noVotes++;
      else abstainVotes++;
    }

    const passed = yesVotes >= VOTES_TO_PASS;
    resolution.status = passed ? 'passed' : 'failed';
    resolution.result = { yes: yesVotes, no: noVotes, abstain: abstainVotes };

    // Apply resolution effects if passed
    if (passed) {
      applyResolutionEffects(gs, resolution);
    }

    // Broadcast vote results
    io.to(`room:${room.code}`).emit('vote_results', {
      resolutionId: resolution.id,
      passed,
      tally: { yes: yesVotes, no: noVotes, abstain: abstainVotes },
      proposedBy: resolution.proposedBy,
      type: resolution.type,
      description: resolution.description,
    });
  }
}

function applyResolutionEffects(gs, resolution) {
  switch (resolution.type) {
    case 'global_tariff_reduction': {
      // All yes-voters reduce tariffs, boosting trade
      for (const [playerId, vote] of Object.entries(resolution.votes)) {
        if (vote !== 'yes') continue;
        const nation = gs.nations.find(n => n.playerId === playerId);
        if (!nation) continue;
        nation.exports.total *= 1.08;
        nation.imports.total *= 1.05;
        nation.economy.consumerPriceIndex -= 2;
        nation.economy.gdp += nation.exports.total * 0.02;
      }
      break;
    }

    case 'climate_trade_rules': {
      // Carbon border taxes hurt high-emission exporters
      const highEmission = ['petro_gulf', 'peoples_federation', 'southern_cross'];
      for (const nation of gs.nations) {
        if (highEmission.includes(nation.id)) {
          nation.exports.total *= 0.95;
          nation.economy.gdp -= nation.exports.total * 0.02;
        } else {
          nation.economy.politicalApproval += 2;
        }
      }
      break;
    }

    case 'technology_transfer': {
      const developing = ['bharat_republic', 'afria_union', 'amazonia'];
      const advanced = ['united_republic', 'peoples_federation', 'europa_alliance', 'nihon_state'];
      for (const nation of gs.nations) {
        if (developing.includes(nation.id)) {
          nation.economy.gdp *= 1.015;
          nation.economy.unemployment -= 0.5;
          for (const ind of nation.industries) {
            ind.competitiveness += 3;
          }
        } else if (advanced.includes(nation.id)) {
          nation.economy.treasury -= 15;
          nation.economy.politicalApproval -= 2;
        }
      }
      break;
    }

    case 'currency_stability_pact': {
      for (const nation of gs.nations) {
        // Stabilize all currencies toward 75 (midpoint)
        const diff = 75 - nation.economy.currencyStrength;
        nation.economy.currencyStrength += diff * 0.2;
        nation.economy.inflation *= 0.9; // reduced inflation volatility
      }
      break;
    }

    case 'emergency_aid_package': {
      // Pool funds for nations in crisis (high unemployment or negative growth)
      const contributors = gs.nations.filter(n => n.economy.gdp > 3000);
      const recipients = gs.nations.filter(n => n.economy.unemployment > 10 || n.economy.gdpGrowthRate < 1);
      const poolPerContributor = 10;
      for (const c of contributors) {
        c.economy.treasury -= poolPerContributor;
        c.economy.politicalApproval += 2;
      }
      const totalPool = contributors.length * poolPerContributor;
      const perRecipient = recipients.length > 0 ? totalPool / recipients.length : 0;
      for (const r of recipients) {
        r.economy.treasury += perRecipient;
        r.economy.unemployment -= 1;
        r.economy.gdp += perRecipient * 2;
      }
      break;
    }

    case 'anti_dumping_framework': {
      // Nations with very low consumer prices (proxy for dumping) get penalized
      for (const nation of gs.nations) {
        if (nation.economy.consumerPriceIndex < 50) {
          nation.exports.total *= 0.92;
          nation.economy.gdp -= nation.exports.total * 0.015;
        } else {
          nation.economy.politicalApproval += 1;
        }
      }
      break;
    }
  }
}

// ================================================================
//  HEADLINES
// ================================================================

function generateHeadlines(room) {
  const gs = room.gameState;
  const roundActions = gs.actions.filter(a => a.round === room.currentRound);
  const headlines = [];

  // Generate contextual headlines based on actions taken
  const actionCounts = {};
  for (const a of roundActions) {
    actionCounts[a.type] = (actionCounts[a.type] || 0) + 1;
  }

  if (actionCounts['impose_tariff'] >= 3) {
    headlines.push('Trade war escalates as multiple nations impose new tariffs.');
  }
  if (actionCounts['sanction_nation']) {
    headlines.push('Sanctions shock the global economy as diplomatic relations deteriorate.');
  }
  if (actionCounts['offer_trade_deal'] >= 2) {
    headlines.push('Cooperation emerges at the summit with multiple trade deals on the table.');
  }
  if (actionCounts['devalue_currency']) {
    headlines.push('Currency markets in turmoil as competitive devaluations begin.');
  }
  if (actionCounts['foreign_aid']) {
    headlines.push('Development investments signal goodwill between advanced and emerging economies.');
  }
  if (actionCounts['form_economic_bloc']) {
    headlines.push('New economic alliance takes shape, redrawing the global trade map.');
  }
  if (actionCounts['propose_resolution']) {
    headlines.push('Bold resolution proposed at the summit — the world watches as leaders prepare to vote.');
  }
  if (actionCounts['file_wto_complaint']) {
    headlines.push('WTO complaint filed — trade dispute enters the legal arena.');
  }
  if (actionCounts['subsidize_industry']) {
    headlines.push('Government subsidies fuel industrial ambitions, drawing both praise and criticism.');
  }

  // Always have at least one headline
  if (headlines.length === 0) {
    headlines.push(HEADLINE_TEMPLATES[room.currentRound % HEADLINE_TEMPLATES.length]);
  }

  // Add GDP leader headline
  const sorted = [...gs.nations].sort((a, b) => b.economy.gdp - a.economy.gdp);
  headlines.push(
    `${sorted[0].name} leads with $${Math.round(sorted[0].economy.gdp).toLocaleString()}B GDP. ` +
    `${sorted[sorted.length - 1].name} struggles at $${Math.round(sorted[sorted.length - 1].economy.gdp).toLocaleString()}B.`
  );

  for (const h of headlines) {
    gs.headlines.push({ round: room.currentRound, text: h });
  }
}

// ================================================================
//  RESULTS BROADCAST
// ================================================================

function broadcastResults(room, io) {
  for (const player of room.players) {
    if (!player.connected) continue;
    const visibleState = getVisibleGameState(room, player.id);
    io.to(player.socketId).emit('round_results', {
      round: room.currentRound,
      nations: visibleState.nations,
      tradeDeals: visibleState.tradeDeals,
      blocs: visibleState.blocs,
      actions: visibleState.actions,
      resolutions: visibleState.resolutions,
    });
  }
}

// ================================================================
//  ROUND HISTORY
// ================================================================

function saveRoundSnapshot(room) {
  const gs = room.gameState;
  gs.history.push({
    round: room.currentRound,
    timestamp: Date.now(),
    nations: JSON.parse(JSON.stringify(gs.nations.map(n => ({
      id: n.id,
      name: n.name,
      gdp: n.economy.gdp,
      treasury: n.economy.treasury,
      unemployment: n.economy.unemployment,
      inflation: n.economy.inflation,
      politicalApproval: n.economy.politicalApproval,
      tradeBalance: n.tradeBalance,
      exports: n.exports.total,
      imports: n.imports.total,
    })))),
    actionCount: gs.actions.filter(a => a.round === room.currentRound).length,
  });
}

// ================================================================
//  GAME OVER
// ================================================================

function endGame(room, io) {
  room.status = 'finished';
  room.currentPhase = 'GAME_OVER';

  const gs = room.gameState;
  const scores = calculateFinalScores(gs, room);
  const titles = awardTitles(gs, room, scores);

  // Broadcast game over
  io.to(`room:${room.code}`).emit('game_over', {
    finalScores: scores,
    titles,
    history: gs.history,
  });

  console.log(`[GameLoop] Game ended in room ${room.code}`);
}

function calculateFinalScores(gs, room) {
  const scores = {};
  const initialGdps = gs.history[0]?.nations || [];

  for (const nation of gs.nations) {
    const initial = initialGdps.find(n => n.id === nation.id);
    const gdpGrowth = initial ? ((nation.economy.gdp - initial.gdp) / initial.gdp) * 100 : 0;

    // Trade balance improvement
    const initialTB = initial ? initial.tradeBalance : nation.tradeBalance;
    const tbImprovement = nation.tradeBalance - (initialTB || 0);

    // Summit influence: resolutions proposed + passed
    const proposed = gs.resolutions.filter(r => r.proposedBy === nation.id).length;
    const passed = gs.resolutions.filter(r => r.proposedBy === nation.id && r.status === 'passed').length;
    const summitInfluence = proposed * 5 + passed * 15;

    // Alliance score: trade deals + bloc memberships
    const deals = gs.tradeDeals.filter(d => d.nations.includes(nation.id) && d.mutual).length;
    const blocs = gs.blocs.filter(b => b.members.includes(nation.id)).length;
    const allianceScore = deals * 8 + blocs * 12;

    const composite =
      (gdpGrowth * 0.30) +
      (nation.economy.politicalApproval * 0.25) +
      (Math.min(tbImprovement / 100, 30) * 0.15) +
      (summitInfluence * 0.15) +
      (allianceScore * 0.15);

    const player = room.players.find(p => p.id === nation.playerId);

    scores[nation.id] = {
      nationId: nation.id,
      nationName: nation.name,
      playerName: player?.name || 'Unknown',
      playerId: nation.playerId,
      composite: Math.round(composite * 100) / 100,
      breakdown: {
        gdpGrowth: Math.round(gdpGrowth * 100) / 100,
        politicalApproval: nation.economy.politicalApproval,
        tradeBalanceImprovement: Math.round(tbImprovement * 100) / 100,
        summitInfluence,
        allianceScore,
      },
    };
  }

  return scores;
}

function awardTitles(gs, room, scores) {
  const titles = [];
  const scoreArr = Object.values(scores);

  // Summit MVP — highest composite
  const mvp = scoreArr.reduce((a, b) => a.composite > b.composite ? a : b);
  titles.push({ title: 'Summit MVP', nationId: mvp.nationId, playerName: mvp.playerName, description: 'Highest overall score' });

  // Economic Tiger — highest GDP growth
  const tiger = scoreArr.reduce((a, b) => a.breakdown.gdpGrowth > b.breakdown.gdpGrowth ? a : b);
  titles.push({ title: 'Economic Tiger', nationId: tiger.nationId, playerName: tiger.playerName, description: 'Highest GDP growth' });

  // The Dealmaker — most mutual trade deals
  let maxDeals = 0, dealmaker = null;
  for (const nation of gs.nations) {
    const deals = gs.tradeDeals.filter(d => d.nations.includes(nation.id) && d.mutual).length;
    if (deals > maxDeals) {
      maxDeals = deals;
      dealmaker = nation;
    }
  }
  if (dealmaker) {
    const player = room.players.find(p => p.id === dealmaker.playerId);
    titles.push({ title: 'The Dealmaker', nationId: dealmaker.id, playerName: player?.name, description: 'Most trade deals signed' });
  }

  // The Protector — lowest unemployment
  const protector = gs.nations.reduce((a, b) => a.economy.unemployment < b.economy.unemployment ? a : b);
  const protectorPlayer = room.players.find(p => p.id === protector.playerId);
  titles.push({ title: 'The Protector', nationId: protector.id, playerName: protectorPlayer?.name, description: 'Best employment numbers' });

  // The Diplomat — most resolutions passed
  let maxRes = 0, diplomat = null;
  for (const nation of gs.nations) {
    const passed = gs.resolutions.filter(r => r.proposedBy === nation.id && r.status === 'passed').length;
    if (passed > maxRes) {
      maxRes = passed;
      diplomat = nation;
    }
  }
  if (diplomat) {
    const player = room.players.find(p => p.id === diplomat.playerId);
    titles.push({ title: 'The Diplomat', nationId: diplomat.id, playerName: player?.name, description: 'Most resolutions passed' });
  }

  // The Villain — most sanctions imposed
  let maxSanctions = 0, villain = null;
  for (const nation of gs.nations) {
    const sanctions = gs.actions.filter(a => a.type === 'sanction_nation' && a.nationId === nation.id).length;
    if (sanctions > maxSanctions) {
      maxSanctions = sanctions;
      villain = nation;
    }
  }
  if (villain && maxSanctions > 0) {
    const player = room.players.find(p => p.id === villain.playerId);
    titles.push({ title: 'The Villain', nationId: villain.id, playerName: player?.name, description: 'Most sanctions imposed' });
  }

  return titles;
}

// ================================================================
//  DISCONNECTION TIMEOUT HANDLER
// ================================================================

/**
 * Called when a disconnected player's 60s window expires.
 */
function handleDisconnectTimeout(room, player, io) {
  // Auto-submit no actions if in ACTION_SELECT
  if (room.currentPhase === 'ACTION_SELECT' && !room.submittedActions[player.id]) {
    room.submittedActions[player.id] = [];
  }

  // Auto-abstain if in VOTE
  if (room.currentPhase === 'VOTE') {
    if (!room.submittedVotes[player.id]) {
      room.submittedVotes[player.id] = {};
    }
    const pendingResolutions = room.gameState.resolutions.filter(
      r => r.round === room.currentRound && r.status === 'pending'
    );
    for (const res of pendingResolutions) {
      if (!room.submittedVotes[player.id][res.id]) {
        room.submittedVotes[player.id][res.id] = 'abstain';
      }
    }
  }

  // Notify room of disconnection
  io.to(`room:${room.code}`).emit('room_updated', {
    event: 'player_disconnected_timeout',
    playerId: player.id,
    playerName: player.name,
    nationId: player.nationId,
  });
}

// ================================================================
//  AI BOT LOGIC
// ================================================================

/**
 * Generate 2 valid actions for an AI bot player.
 */
function generateAIActions(room, bot) {
  const gs = room.gameState;
  const botNation = gs.nations.find(n => n.id === bot.nationId);
  if (!botNation) return [];

  const otherNationIds = gs.nations.map(n => n.id).filter(id => id !== bot.nationId);
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

  const VALID_GOODS = ['tech', 'services', 'agriculture', 'energy', 'manufacturing', 'minerals', 'vehicles', 'consumer_goods', 'pharma'];
  const RESOLUTION_TYPES = ['global_tariff_reduction', 'climate_trade_rules', 'technology_transfer', 'currency_stability_pact', 'emergency_aid_package', 'anti_dumping_framework'];

  // Pick industries this nation actually has (for subsidy)
  const nationIndustryIds = botNation.industries.map(i => i.id);

  // Build a pool of possible valid actions
  const possibleActions = [];

  // impose_tariff
  if (otherNationIds.length > 0) {
    possibleActions.push({
      type: 'impose_tariff',
      targetNation: pick(otherNationIds),
      good: pick(VALID_GOODS),
      level: pick([10, 25, 50]),
    });
  }

  // offer_trade_deal
  if (otherNationIds.length > 0) {
    possibleActions.push({
      type: 'offer_trade_deal',
      targetNation: pick(otherNationIds),
      goods: [pick(VALID_GOODS)],
    });
  }

  // subsidize_industry (only if nation has industries and treasury)
  if (nationIndustryIds.length > 0 && botNation.economy.treasury >= 10) {
    const cost = botNation.economy.treasury >= 25 ? pick([10, 25]) : 10;
    possibleActions.push({
      type: 'subsidize_industry',
      industryId: pick(nationIndustryIds),
      cost,
    });
  }

  // impose_quota
  if (otherNationIds.length > 0) {
    possibleActions.push({
      type: 'impose_quota',
      targetNation: pick(otherNationIds),
      good: pick(VALID_GOODS),
      level: pick([75, 50, 25]),
    });
  }

  // sanction_nation
  if (otherNationIds.length > 0) {
    possibleActions.push({
      type: 'sanction_nation',
      targetNation: pick(otherNationIds),
    });
  }

  // foreign_aid (only if enough treasury)
  if (otherNationIds.length > 0 && botNation.economy.treasury >= 5) {
    const cost = botNation.economy.treasury >= 15 ? pick([5, 15]) : 5;
    possibleActions.push({
      type: 'foreign_aid',
      targetNation: pick(otherNationIds),
      cost,
    });
  }

  // propose_resolution
  possibleActions.push({
    type: 'propose_resolution',
    resolutionType: pick(RESOLUTION_TYPES),
    description: 'AI-proposed resolution for economic stability.',
  });

  // devalue_currency
  possibleActions.push({
    type: 'devalue_currency',
    level: pick([5, 15]),
  });

  // Shuffle and pick 2 non-conflicting actions
  const shuffled = possibleActions.sort(() => Math.random() - 0.5);
  const chosen = [];
  for (const action of shuffled) {
    if (chosen.length >= 2) break;

    // Avoid contradictory: sanction + trade_deal same target
    if (action.type === 'sanction_nation' && chosen.some(a => a.type === 'offer_trade_deal' && a.targetNation === action.targetNation)) continue;
    if (action.type === 'offer_trade_deal' && chosen.some(a => a.type === 'sanction_nation' && a.targetNation === action.targetNation)) continue;

    // Avoid duplicate tariff same nation+good
    if (action.type === 'impose_tariff' && chosen.some(a => a.type === 'impose_tariff' && a.targetNation === action.targetNation && a.good === action.good)) continue;

    // Avoid two subsidies (treasury might not cover both)
    if (action.type === 'subsidize_industry' && chosen.some(a => a.type === 'subsidize_industry')) continue;
    if (action.type === 'foreign_aid' && chosen.some(a => a.type === 'foreign_aid')) continue;

    chosen.push(action);
  }

  // If we couldn't get 2 actions (e.g. very small pool), pad with a safe default
  while (chosen.length < 2) {
    if (otherNationIds.length > 0) {
      chosen.push({
        type: 'offer_trade_deal',
        targetNation: pick(otherNationIds),
        goods: [pick(VALID_GOODS)],
      });
    } else {
      chosen.push({
        type: 'devalue_currency',
        level: 5,
      });
    }
  }

  return chosen;
}

module.exports = {
  startGame,
  advancePhase,
  submitActions,
  submitVote,
  handleDisconnectTimeout,
  generateAIActions,
  TOTAL_ROUNDS,
};
