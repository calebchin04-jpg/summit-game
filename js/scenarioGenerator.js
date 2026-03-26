/* ============================================================
   SUMMIT — Scenario Text Generator
   ============================================================
   Attempts to generate dynamic scenario flavor text via the
   Gemini API when a key is available at runtime.

   Key detection order:
     1. window.GEMINI_API_KEY
     2. window.GOOGLE_AI_KEY
     3. Falls back to static lookup table

   Export:
     generateScenarioText(scenarioId, options?) → Promise<{ title, backgroundText }>
   ============================================================ */

// ---------------------------------------------------------------------------
// GEMINI API ENDPOINT
// ---------------------------------------------------------------------------

const GEMINI_ENDPOINT =
  "https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent";

// ---------------------------------------------------------------------------
// STATIC FALLBACK TEXT
// ---------------------------------------------------------------------------
// Each entry matches a scenario id defined in scenarios.js.
// "other agents will fill in the blanks" — these are the canonical defaults.

const STATIC_SCENARIOS = {
  us_china_tech_war: {
    title: "The Silicon Curtain",
    backgroundText:
      "For over a decade the United Republic and the People's Federation have " +
      "traded advanced semiconductors, software, and precision components that " +
      "underpin every modern economy. That era is ending. Citing national-security " +
      "concerns, both governments have begun erecting export-control regimes that " +
      "threaten to bifurcate the global technology stack into two incompatible blocs. " +
      "The question is no longer whether decoupling will happen, but how deep it goes — " +
      "and which other nations are forced to choose a side.\n\n" +
      "Nihon State, Europa Alliance, and Bharat Republic sit uncomfortably in the " +
      "middle: their semiconductor fabs and software firms sell to both superpowers, " +
      "their supply chains thread through both. This round, every nation must decide " +
      "whether to align, stay neutral, or exploit the rivalry.",
  },

  petro_gulf_pivot: {
    title: "The Oil Switch",
    backgroundText:
      "Petro Gulf States have for decades priced their crude in a single reserve " +
      "currency, recycling surpluses into Western financial markets. That arrangement " +
      "is quietly unravelling. With global demand diversifying and the United " +
      "Republic's domestic shale output surging, Gulf export revenues face structural " +
      "headwinds. Behind closed doors, senior officials are negotiating to denominate " +
      "a portion of oil sales in alternative currencies.\n\n" +
      "The People's Federation and Bharat Republic — the two fastest-growing importers " +
      "of Gulf energy — are jostling for preferential pricing. Europa Alliance worries " +
      "about energy security after its self-imposed reduction of Norseland gas. " +
      "Southern Cross and Amazonia see an opportunity to displace Gulf LNG with their " +
      "own cleaner alternatives.",
  },

  green_subsidy_wars: {
    title: "The Green Race",
    backgroundText:
      "Three major economies have unveiled sweeping clean-energy industrial subsidies " +
      "within six months of each other, igniting accusations of unfair state support. " +
      "The United Republic's green manufacturing credits, Europa Alliance's clean-" +
      "industry grants, and People's Federation's renewable-equipment export push are " +
      "simultaneously reshaping global investment flows in solar panels, batteries, and " +
      "electric vehicles. Factories are relocating; supply chains are rewiring.\n\n" +
      "Smaller economies face an acute dilemma: they cannot match subsidy scale, yet " +
      "they are losing competitive industries in real time. WTO dispute filings have " +
      "tripled. Norseland sees an opening in offshore wind technology. Afria Union is " +
      "positioning to supply critical minerals for the battery boom.",
  },

  emerging_bloc_rise: {
    title: "The Southern Compact",
    backgroundText:
      "Frustration with the existing multilateral order has reached a tipping point " +
      "among the world's fastest-growing economies. Bharat Republic, Amazonia, and " +
      "Afria Union have been in quiet talks for months, drawing up a framework for a " +
      "South-South trade corridor that bypasses traditional intermediaries and invoices " +
      "in a basket currency. If it launches with critical mass, it would be the most " +
      "significant reshaping of global trade architecture in a generation.\n\n" +
      "Established powers are alarmed. The United Republic and Europa Alliance fear " +
      "a shift in global payment rails that weakens their financial leverage. The " +
      "People's Federation quietly encourages the bloc while angling to become its " +
      "preferred supplier.",
  },

  debt_crisis_contagion: {
    title: "Sovereign Tremors",
    backgroundText:
      "Three years of coordinated monetary tightening have pushed borrowing costs to " +
      "levels not seen in two decades. For rich nations this is painful; for highly " +
      "indebted developing economies it is existential. Afria Union's debt-service " +
      "ratio has hit 42% of export revenues. Amazonia faces a speculative attack on " +
      "its currency. Bharat Republic's infrastructure bonds are being downgraded.\n\n" +
      "Capital is fleeing emerging markets and flooding into Norseland's sovereign " +
      "wealth and United Republic assets. The IMF is calling for emergency liquidity " +
      "facilities, but no consensus exists on conditionality. People's Federation sees " +
      "a moment to extend its own preferential lending — at a price.",
  },

  food_supply_shock: {
    title: "Empty Silos",
    backgroundText:
      "Back-to-back droughts across three continents have cut grain harvests by an " +
      "average of 18% from their five-year baseline. Wheat futures have doubled. " +
      "Rice exporters have imposed temporary quotas. The nations most exposed are " +
      "those with fast-growing, import-dependent populations — Bharat Republic, " +
      "Afria Union, and the Petro Gulf States, which purchase more than 80% of their " +
      "caloric staples from abroad.\n\n" +
      "Amazonia's agribusiness sector finds itself sitting on a once-in-a-generation " +
      "pricing windfall. Norseland's sovereign wealth fund is quietly buying commodity " +
      "futures. Southern Cross's wheat belt is ramping output. The question is whether " +
      "surplus nations use their leverage cooperatively or exploit it entirely.",
  },

  digital_currency_war: {
    title: "The Digital Yuan Gambit",
    backgroundText:
      "The People's Federation has deployed its central bank digital currency across " +
      "fourteen bilateral trade corridors, enabling instant, low-cost settlement that " +
      "bypasses conventional interbank messaging. Transaction volumes are doubling " +
      "every quarter. Several nations are quietly switching a portion of their reserves " +
      "into the digital unit. The United Republic and Europa Alliance see this not " +
      "merely as financial competition but as a strategic erosion of the sanctions " +
      "architecture that underpins their foreign-policy leverage.\n\n" +
      "Norseland and Southern Cross are exploring whether interoperability between their " +
      "own CBDCs and the Federation's system could deliver a neutral bridge role. Bharat " +
      "Republic is accelerating its own CBDC pilot. Financial instruments dominate this " +
      "round: sanctions, devaluation, and bloc actions carry maximum weight.",
  },

  summit_endgame: {
    title: "The Final Accord",
    backgroundText:
      "Seven rounds of maneuvering have left the global economy in a precarious " +
      "equilibrium. Trade blocs have hardened, currency alliances have formed, debt " +
      "burdens have shifted, and at least two bilateral relationships sit on the edge " +
      "of full sanctions. The closing plenary of the Global Economic Summit is the " +
      "last window to either lock in the gains of the past seven rounds or to fracture " +
      "the international order irreparably.\n\n" +
      "History will record whether this summit produced a new framework for cooperative " +
      "prosperity or merely managed the descent into fragmentation. The nations that " +
      "entered the summit with the strongest economies have the most to protect; the " +
      "weakest have the least to lose by gambling everything.",
  },
};

// ---------------------------------------------------------------------------
// KEY DETECTION
// ---------------------------------------------------------------------------

/**
 * Resolve a Gemini API key from the runtime environment.
 * In a browser this checks window globals; in a Node context checks process.env.
 * @returns {string|null}
 */
function resolveApiKey() {
  // Browser context
  if (typeof window !== "undefined") {
    return window.GEMINI_API_KEY || window.GOOGLE_AI_KEY || null;
  }
  // Node / server context
  if (typeof process !== "undefined" && process.env) {
    return process.env.GEMINI_API_KEY || process.env.GOOGLE_AI_KEY || null;
  }
  return null;
}

// ---------------------------------------------------------------------------
// PROMPT BUILDER
// ---------------------------------------------------------------------------

/**
 * Build a Gemini prompt for a given scenario context.
 *
 * @param {string} scenarioId
 * @param {object} [options]
 * @param {string} [options.tone]         — "academic" | "dramatic" | "neutral" (default: "dramatic")
 * @param {string[]} [options.ibConcepts] — IB concepts to weave in
 * @param {string[]} [options.nations]    — Nation names involved
 * @returns {string}
 */
function buildPrompt(scenarioId, options = {}) {
  const { tone = "dramatic", ibConcepts = [], nations = [] } = options;
  const existingTitle = STATIC_SCENARIOS[scenarioId]?.title ?? scenarioId;

  const nationsStr = nations.length > 0
    ? `The primary nations involved are: ${nations.join(", ")}.`
    : "";

  const conceptsStr = ibConcepts.length > 0
    ? `The scenario should clearly illustrate these IB HL Economics concepts: ${ibConcepts.join(", ")}.`
    : "";

  return (
    `You are writing flavor text for SUMMIT, a multiplayer economics diplomacy board game ` +
    `designed for IB Economics HL students. ` +
    `Write a ${tone} two-paragraph scenario briefing for the round titled "${existingTitle}" ` +
    `(scenario id: ${scenarioId}). ` +
    `${nationsStr} ` +
    `${conceptsStr} ` +
    `Paragraph 1 (80-120 words): describe the global geopolitical/economic crisis or opportunity that frames this round. ` +
    `Paragraph 2 (80-120 words): describe what's at stake for players, what decisions they face, and why tensions are high. ` +
    `Use present tense. Do not use bullet points. Do not mention the game mechanics explicitly. ` +
    `Return ONLY a JSON object with two fields: "title" (max 8 words, dramatic) and "backgroundText" ` +
    `(the two paragraphs separated by a double newline \\n\\n). No markdown fences, no extra keys.`
  );
}

// ---------------------------------------------------------------------------
// GEMINI API CALL
// ---------------------------------------------------------------------------

/**
 * Call the Gemini API to generate scenario text.
 * Returns null on any error (network, parse, quota) so callers can fall back.
 *
 * @param {string} apiKey
 * @param {string} prompt
 * @returns {Promise<{title:string, backgroundText:string}|null>}
 */
async function callGemini(apiKey, prompt) {
  const url = `${GEMINI_ENDPOINT}?key=${encodeURIComponent(apiKey)}`;

  const body = {
    contents: [
      {
        parts: [{ text: prompt }],
      },
    ],
    generationConfig: {
      temperature: 0.85,
      maxOutputTokens: 512,
      topP: 0.95,
    },
  };

  let response;
  try {
    response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  } catch (networkErr) {
    console.warn("[ScenarioGenerator] Network error calling Gemini:", networkErr);
    return null;
  }

  if (!response.ok) {
    console.warn(`[ScenarioGenerator] Gemini responded with HTTP ${response.status}`);
    return null;
  }

  let json;
  try {
    json = await response.json();
  } catch (parseErr) {
    console.warn("[ScenarioGenerator] Failed to parse Gemini JSON response:", parseErr);
    return null;
  }

  // Extract the text from the standard Gemini response shape
  const rawText =
    json?.candidates?.[0]?.content?.parts?.[0]?.text ?? "";

  if (!rawText) {
    console.warn("[ScenarioGenerator] Empty content from Gemini.");
    return null;
  }

  // Parse the JSON object the model was instructed to return
  try {
    // Strip accidental markdown fences the model might add anyway
    const cleaned = rawText
      .replace(/^```json\s*/i, "")
      .replace(/^```\s*/i, "")
      .replace(/```\s*$/i, "")
      .trim();
    const parsed = JSON.parse(cleaned);
    if (typeof parsed.title === "string" && typeof parsed.backgroundText === "string") {
      return { title: parsed.title, backgroundText: parsed.backgroundText };
    }
    console.warn("[ScenarioGenerator] Gemini returned unexpected shape:", parsed);
    return null;
  } catch (jsonErr) {
    console.warn("[ScenarioGenerator] Could not parse model output as JSON:", rawText);
    return null;
  }
}

// ---------------------------------------------------------------------------
// MAIN EXPORT
// ---------------------------------------------------------------------------

/**
 * Generate (or retrieve) scenario flavor text for a given scenario id.
 *
 * When a Gemini API key is available, this calls the API and returns
 * dynamically generated text. Otherwise, returns static pre-written text.
 *
 * @param {string} scenarioId         — Matches an id from scenarios.js
 * @param {object} [options]
 * @param {string}   [options.tone]          — "dramatic" | "academic" | "neutral"
 * @param {string[]} [options.ibConcepts]    — IB concepts to emphasise in the prompt
 * @param {string[]} [options.nations]       — Nation names to reference
 * @param {boolean}  [options.forceStatic]   — Skip API call even if key exists
 * @returns {Promise<{ title: string, backgroundText: string, source: "api"|"static" }>}
 */
export async function generateScenarioText(scenarioId, options = {}) {
  const fallback = STATIC_SCENARIOS[scenarioId] ?? {
    title: scenarioId,
    backgroundText:
      "Geopolitical and economic tensions are rising as nations navigate " +
      "competing interests at the Global Economic Summit. Strategic decisions " +
      "made this round will shape the balance of power for rounds to come.\n\n" +
      "Every action carries consequence. Alliances that seemed durable may fracture; " +
      "rivals may find unexpected common ground. Study the trade flows, read the " +
      "economic indicators, and choose your moves carefully.",
  };

  if (options.forceStatic) {
    return { ...fallback, source: "static" };
  }

  const apiKey = resolveApiKey();

  if (!apiKey) {
    // No key — return static text silently
    return { ...fallback, source: "static" };
  }

  const prompt = buildPrompt(scenarioId, options);
  const generated = await callGemini(apiKey, prompt);

  if (!generated) {
    // API call failed — fall back gracefully
    return { ...fallback, source: "static" };
  }

  return { ...generated, source: "api" };
}

/**
 * Pre-fetch and cache scenario text for all known scenario IDs.
 * Useful for warming the cache at game startup.
 *
 * @param {string[]} scenarioIds
 * @param {object}   [options]  — passed through to generateScenarioText
 * @returns {Promise<Record<string, { title, backgroundText, source }>>}
 */
export async function prefetchAllScenarioTexts(scenarioIds, options = {}) {
  const results = {};
  await Promise.all(
    scenarioIds.map(async (id) => {
      results[id] = await generateScenarioText(id, options);
    })
  );
  return results;
}

/**
 * Return the list of scenario IDs that have static fallback text available.
 * @returns {string[]}
 */
export function getStaticScenarioIds() {
  return Object.keys(STATIC_SCENARIOS);
}

export default { generateScenarioText, prefetchAllScenarioTexts, getStaticScenarioIds };
