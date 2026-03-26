// ============================================================
//  SUMMIT — Action Validation (Server-Authoritative)
// ============================================================

const VALID_ACTION_TYPES = [
  'impose_tariff',
  'offer_trade_deal',
  'subsidize_industry',
  'impose_quota',
  'form_economic_bloc',
  'devalue_currency',
  'sanction_nation',
  'file_wto_complaint',
  'foreign_aid',
  'propose_resolution',
];

const VALID_GOODS = [
  'tech', 'services', 'agriculture', 'energy', 'manufacturing',
  'minerals', 'vehicles', 'consumer_goods', 'pharma', 'finance',
  'petrochemicals',
];

const TARIFF_LEVELS = [10, 25, 50, 100];
const QUOTA_LEVELS = [75, 50, 25];
const SUBSIDY_COSTS = [10, 25, 50];
const AID_COSTS = [5, 15, 30];
const DEVALUE_LEVELS = [5, 15, 30];

const RESOLUTION_TYPES = [
  'global_tariff_reduction',
  'climate_trade_rules',
  'technology_transfer',
  'currency_stability_pact',
  'emergency_aid_package',
  'anti_dumping_framework',
];

/**
 * Validate a full set of actions for a single player.
 * Returns { valid: boolean, errors: string[] }.
 */
function validateActions(actions, playerId, nationId, gameState) {
  const errors = [];

  // --- Exactly 2 actions ---
  if (!Array.isArray(actions) || actions.length !== 2) {
    return { valid: false, errors: ['You must submit exactly 2 actions.'] };
  }

  const nation = gameState.nations.find(n => n.id === nationId);
  if (!nation) {
    return { valid: false, errors: ['Your nation was not found in game state.'] };
  }

  // Track cumulative treasury spend across both actions
  let treasurySpend = 0;

  // Track tariff targets to detect duplicates
  const tariffKeys = new Set();

  for (let i = 0; i < actions.length; i++) {
    const action = actions[i];
    const label = `Action ${i + 1}`;

    if (!action || typeof action !== 'object') {
      errors.push(`${label}: Invalid action object.`);
      continue;
    }

    // --- Valid action type ---
    if (!VALID_ACTION_TYPES.includes(action.type)) {
      errors.push(`${label}: Unknown action type "${action.type}".`);
      continue;
    }

    // --- No self-targeting ---
    if (action.targetNation && action.targetNation === nationId) {
      errors.push(`${label}: Cannot target your own nation.`);
      continue;
    }

    // --- Target nation must exist ---
    if (action.targetNation) {
      const target = gameState.nations.find(n => n.id === action.targetNation);
      if (!target) {
        errors.push(`${label}: Target nation "${action.targetNation}" does not exist.`);
        continue;
      }
    }

    // --- Type-specific validation ---
    switch (action.type) {

      case 'impose_tariff': {
        if (!action.targetNation) {
          errors.push(`${label}: Tariff requires a target nation.`);
          break;
        }
        if (!action.good || !VALID_GOODS.includes(action.good)) {
          errors.push(`${label}: Tariff requires a valid good (${VALID_GOODS.join(', ')}).`);
          break;
        }
        if (!TARIFF_LEVELS.includes(action.level)) {
          errors.push(`${label}: Tariff level must be one of ${TARIFF_LEVELS.join(', ')}%.`);
          break;
        }
        // --- No duplicate tariff on same good/nation ---
        const tariffKey = `${action.targetNation}:${action.good}`;
        if (tariffKeys.has(tariffKey)) {
          errors.push(`${label}: Duplicate tariff on ${action.good} from ${action.targetNation}.`);
          break;
        }
        tariffKeys.add(tariffKey);
        break;
      }

      case 'offer_trade_deal': {
        if (!action.targetNation) {
          errors.push(`${label}: Trade deal requires a target nation.`);
          break;
        }
        if (!Array.isArray(action.goods) || action.goods.length === 0) {
          errors.push(`${label}: Trade deal requires at least one good.`);
          break;
        }
        for (const g of action.goods) {
          if (!VALID_GOODS.includes(g)) {
            errors.push(`${label}: Invalid good "${g}" in trade deal.`);
          }
        }
        break;
      }

      case 'subsidize_industry': {
        if (!action.industryId || typeof action.industryId !== 'string') {
          errors.push(`${label}: Subsidy requires an industryId.`);
          break;
        }
        if (!SUBSIDY_COSTS.includes(action.cost)) {
          errors.push(`${label}: Subsidy cost must be one of $${SUBSIDY_COSTS.join('B, $')}B.`);
          break;
        }
        const hasIndustry = nation.industries.some(ind => ind.id === action.industryId);
        if (!hasIndustry) {
          errors.push(`${label}: Your nation does not have industry "${action.industryId}".`);
          break;
        }
        treasurySpend += action.cost;
        break;
      }

      case 'impose_quota': {
        if (!action.targetNation) {
          errors.push(`${label}: Quota requires a target nation.`);
          break;
        }
        if (!action.good || !VALID_GOODS.includes(action.good)) {
          errors.push(`${label}: Quota requires a valid good.`);
          break;
        }
        if (!QUOTA_LEVELS.includes(action.level)) {
          errors.push(`${label}: Quota level must be one of ${QUOTA_LEVELS.join(', ')}% of current volume.`);
          break;
        }
        break;
      }

      case 'form_economic_bloc': {
        if (!Array.isArray(action.invitedNations) || action.invitedNations.length < 1) {
          errors.push(`${label}: Bloc requires at least 1 invited nation (2+ members total).`);
          break;
        }
        for (const invId of action.invitedNations) {
          if (invId === nationId) {
            errors.push(`${label}: Cannot invite yourself to a bloc.`);
          }
          const invNation = gameState.nations.find(n => n.id === invId);
          if (!invNation) {
            errors.push(`${label}: Invited nation "${invId}" does not exist.`);
          }
        }
        if (!action.blocName || typeof action.blocName !== 'string') {
          errors.push(`${label}: Bloc requires a name.`);
        }
        break;
      }

      case 'devalue_currency': {
        if (!DEVALUE_LEVELS.includes(action.level)) {
          errors.push(`${label}: Devaluation level must be one of ${DEVALUE_LEVELS.join(', ')}%.`);
        }
        break;
      }

      case 'sanction_nation': {
        if (!action.targetNation) {
          errors.push(`${label}: Sanction requires a target nation.`);
        }
        break;
      }

      case 'file_wto_complaint': {
        if (!action.targetNation) {
          errors.push(`${label}: WTO complaint requires a target nation.`);
          break;
        }
        if (!action.targetActionType || !VALID_ACTION_TYPES.includes(action.targetActionType)) {
          errors.push(`${label}: WTO complaint must specify the action type being challenged.`);
        }
        break;
      }

      case 'foreign_aid': {
        if (!action.targetNation) {
          errors.push(`${label}: Foreign aid requires a target nation.`);
          break;
        }
        if (!AID_COSTS.includes(action.cost)) {
          errors.push(`${label}: Aid cost must be one of $${AID_COSTS.join('B, $')}B.`);
          break;
        }
        treasurySpend += action.cost;
        break;
      }

      case 'propose_resolution': {
        if (!RESOLUTION_TYPES.includes(action.resolutionType)) {
          errors.push(`${label}: Invalid resolution type "${action.resolutionType}".`);
          break;
        }
        if (!action.description || typeof action.description !== 'string') {
          errors.push(`${label}: Resolution requires a description.`);
        }
        break;
      }
    }
  }

  // --- Contradictory actions check ---
  const types = actions.map(a => a.type);

  // Cannot sanction and trade-deal the same nation
  if (types.includes('sanction_nation') && types.includes('offer_trade_deal')) {
    const sanctionTarget = actions.find(a => a.type === 'sanction_nation')?.targetNation;
    const dealTarget = actions.find(a => a.type === 'offer_trade_deal')?.targetNation;
    if (sanctionTarget && sanctionTarget === dealTarget) {
      errors.push('Contradictory: cannot sanction and offer trade deal to the same nation.');
    }
  }

  // Cannot impose tariff and offer trade deal on same nation + good
  const tariffAction = actions.find(a => a.type === 'impose_tariff');
  const dealAction = actions.find(a => a.type === 'offer_trade_deal');
  if (tariffAction && dealAction &&
      tariffAction.targetNation === dealAction.targetNation &&
      dealAction.goods && dealAction.goods.includes(tariffAction.good)) {
    errors.push('Contradictory: cannot tariff and offer free trade on the same good to the same nation.');
  }

  // --- Treasury check (cumulative across both actions) ---
  if (treasurySpend > nation.economy.treasury) {
    errors.push(`Insufficient treasury: actions cost $${treasurySpend}B but you only have $${nation.economy.treasury}B.`);
  }

  return { valid: errors.length === 0, errors };
}

/**
 * Validate a vote submission.
 */
function validateVote(vote, resolutionId, gameState) {
  const errors = [];

  if (!['yes', 'no', 'abstain'].includes(vote)) {
    errors.push('Vote must be "yes", "no", or "abstain".');
  }

  const resolution = gameState.resolutions.find(r => r.id === resolutionId);
  if (!resolution) {
    errors.push(`Resolution "${resolutionId}" does not exist.`);
  }

  return { valid: errors.length === 0, errors };
}

module.exports = {
  validateActions,
  validateVote,
  VALID_ACTION_TYPES,
  VALID_GOODS,
  TARIFF_LEVELS,
  QUOTA_LEVELS,
  SUBSIDY_COSTS,
  AID_COSTS,
  DEVALUE_LEVELS,
  RESOLUTION_TYPES,
};
