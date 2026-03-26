// SUMMIT — Bilateral Trade Flow Matrix
// tradeFlows[exporterID][importerID] = { total, byGood }
// All values in $B USD per year
// Goods: tech, services, agriculture, energy, manufacturing, minerals, vehicles, consumer_goods, pharma, finance

const NATION_IDS = [
  "united_republic",
  "peoples_federation",
  "europa_alliance",
  "nihon_state",
  "bharat_republic",
  "amazonia",
  "petro_gulf",
  "afria_union",
  "southern_cross",
  "norseland",
];

function flow(total, byGood) {
  return { total, byGood };
}

// Zero-flow shorthand
const ZERO = { total: 0, byGood: { tech: 0, services: 0, agriculture: 0, energy: 0, manufacturing: 0, minerals: 0, vehicles: 0, consumer_goods: 0, pharma: 0, finance: 0 } };

export const tradeFlows = {
  // ─────────────────────────────────────────────────────
  // UNITED REPUBLIC (exports row — total target: ~2020)
  // ─────────────────────────────────────────────────────
  united_republic: {
    united_republic: ZERO,
    peoples_federation: flow(150, {
      tech: 55, services: 18, agriculture: 28, energy: 8, manufacturing: 12,
      minerals: 3, vehicles: 8, consumer_goods: 2, pharma: 10, finance: 6,
    }),
    europa_alliance: flow(370, {
      tech: 145, services: 85, agriculture: 22, energy: 15, manufacturing: 38,
      minerals: 5, vehicles: 18, consumer_goods: 4, pharma: 28, finance: 10,
    }),
    nihon_state: flow(85, {
      tech: 32, services: 12, agriculture: 14, energy: 8, manufacturing: 6,
      minerals: 2, vehicles: 3, consumer_goods: 1, pharma: 5, finance: 2,
    }),
    bharat_republic: flow(45, {
      tech: 15, services: 8, agriculture: 4, energy: 3, manufacturing: 5,
      minerals: 1, vehicles: 2, consumer_goods: 1, pharma: 4, finance: 2,
    }),
    amazonia: flow(50, {
      tech: 18, services: 8, agriculture: 2, energy: 4, manufacturing: 8,
      minerals: 1, vehicles: 4, consumer_goods: 1, pharma: 3, finance: 1,
    }),
    petro_gulf: flow(28, {
      tech: 10, services: 5, agriculture: 3, energy: 0, manufacturing: 4,
      minerals: 0, vehicles: 3, consumer_goods: 1, pharma: 1, finance: 1,
    }),
    afria_union: flow(18, {
      tech: 5, services: 3, agriculture: 2, energy: 1, manufacturing: 3,
      minerals: 0, vehicles: 2, consumer_goods: 1, pharma: 1, finance: 0,
    }),
    southern_cross: flow(32, {
      tech: 12, services: 6, agriculture: 2, energy: 1, manufacturing: 4,
      minerals: 0, vehicles: 3, consumer_goods: 1, pharma: 2, finance: 1,
    }),
    norseland: flow(22, {
      tech: 8, services: 4, agriculture: 1, energy: 1, manufacturing: 3,
      minerals: 0, vehicles: 2, consumer_goods: 1, pharma: 1, finance: 1,
    }),
    // Row sum: 0+150+370+85+45+50+28+18+32+22 = 800
    // Remaining ~1220 is intra-sector / rest-of-world (game abstracts as "other markets")
    // For gameplay, bilateral matrix covers the 10 playable nations
  },

  // ─────────────────────────────────────────────────────
  // PEOPLE'S FEDERATION (exports row — total target: ~3380)
  // ─────────────────────────────────────────────────────
  peoples_federation: {
    united_republic: flow(540, {
      tech: 160, services: 15, agriculture: 18, energy: 10, manufacturing: 145,
      minerals: 8, vehicles: 42, consumer_goods: 120, pharma: 12, finance: 10,
    }),
    peoples_federation: ZERO,
    europa_alliance: flow(480, {
      tech: 130, services: 20, agriculture: 15, energy: 12, manufacturing: 155,
      minerals: 10, vehicles: 48, consumer_goods: 72, pharma: 8, finance: 10,
    }),
    nihon_state: flow(180, {
      tech: 55, services: 8, agriculture: 12, energy: 5, manufacturing: 52,
      minerals: 6, vehicles: 15, consumer_goods: 22, pharma: 3, finance: 2,
    }),
    bharat_republic: flow(120, {
      tech: 38, services: 5, agriculture: 8, energy: 4, manufacturing: 35,
      minerals: 4, vehicles: 10, consumer_goods: 12, pharma: 2, finance: 2,
    }),
    amazonia: flow(52, {
      tech: 18, services: 3, agriculture: 2, energy: 2, manufacturing: 15,
      minerals: 1, vehicles: 5, consumer_goods: 4, pharma: 1, finance: 1,
    }),
    petro_gulf: flow(38, {
      tech: 12, services: 2, agriculture: 3, energy: 1, manufacturing: 10,
      minerals: 1, vehicles: 4, consumer_goods: 3, pharma: 1, finance: 1,
    }),
    afria_union: flow(40, {
      tech: 8, services: 2, agriculture: 2, energy: 2, manufacturing: 14,
      minerals: 1, vehicles: 3, consumer_goods: 6, pharma: 1, finance: 1,
    }),
    southern_cross: flow(85, {
      tech: 28, services: 4, agriculture: 5, energy: 3, manufacturing: 22,
      minerals: 2, vehicles: 8, consumer_goods: 10, pharma: 2, finance: 1,
    }),
    norseland: flow(25, {
      tech: 8, services: 2, agriculture: 1, energy: 1, manufacturing: 7,
      minerals: 1, vehicles: 2, consumer_goods: 2, pharma: 1, finance: 0,
    }),
    // Row sum: 540+480+180+120+52+38+40+85+25 = 1560
  },

  // ─────────────────────────────────────────────────────
  // EUROPA ALLIANCE (exports row — total target: ~2840)
  // ─────────────────────────────────────────────────────
  europa_alliance: {
    united_republic: flow(510, {
      tech: 85, services: 60, agriculture: 42, energy: 18, manufacturing: 100,
      minerals: 5, vehicles: 130, consumer_goods: 20, pharma: 40, finance: 10,
    }),
    peoples_federation: flow(280, {
      tech: 80, services: 25, agriculture: 18, energy: 10, manufacturing: 65,
      minerals: 8, vehicles: 40, consumer_goods: 8, pharma: 22, finance: 4,
    }),
    europa_alliance: ZERO,
    nihon_state: flow(65, {
      tech: 15, services: 8, agriculture: 6, energy: 3, manufacturing: 10,
      minerals: 2, vehicles: 12, consumer_goods: 3, pharma: 5, finance: 1,
    }),
    bharat_republic: flow(55, {
      tech: 12, services: 8, agriculture: 5, energy: 2, manufacturing: 10,
      minerals: 2, vehicles: 6, consumer_goods: 3, pharma: 5, finance: 2,
    }),
    amazonia: flow(35, {
      tech: 8, services: 4, agriculture: 3, energy: 2, manufacturing: 7,
      minerals: 1, vehicles: 5, consumer_goods: 2, pharma: 2, finance: 1,
    }),
    petro_gulf: flow(42, {
      tech: 10, services: 5, agriculture: 4, energy: 1, manufacturing: 8,
      minerals: 1, vehicles: 8, consumer_goods: 2, pharma: 2, finance: 1,
    }),
    afria_union: flow(28, {
      tech: 5, services: 3, agriculture: 2, energy: 1, manufacturing: 7,
      minerals: 1, vehicles: 4, consumer_goods: 2, pharma: 2, finance: 1,
    }),
    southern_cross: flow(38, {
      tech: 10, services: 5, agriculture: 4, energy: 2, manufacturing: 6,
      minerals: 1, vehicles: 5, consumer_goods: 2, pharma: 2, finance: 1,
    }),
    norseland: flow(52, {
      tech: 12, services: 6, agriculture: 5, energy: 3, manufacturing: 10,
      minerals: 1, vehicles: 8, consumer_goods: 3, pharma: 3, finance: 1,
    }),
    // Row sum: 510+280+65+55+35+42+28+38+52 = 1105
  },

  // ─────────────────────────────────────────────────────
  // NIHON STATE (exports row — total target: ~720)
  // ─────────────────────────────────────────────────────
  nihon_state: {
    united_republic: flow(140, {
      tech: 42, services: 8, agriculture: 1, energy: 1, manufacturing: 28,
      minerals: 1, vehicles: 48, consumer_goods: 3, pharma: 6, finance: 2,
    }),
    peoples_federation: flow(130, {
      tech: 50, services: 5, agriculture: 1, energy: 1, manufacturing: 38,
      minerals: 2, vehicles: 22, consumer_goods: 4, pharma: 5, finance: 2,
    }),
    europa_alliance: flow(80, {
      tech: 25, services: 6, agriculture: 1, energy: 1, manufacturing: 15,
      minerals: 1, vehicles: 24, consumer_goods: 2, pharma: 4, finance: 1,
    }),
    nihon_state: ZERO,
    bharat_republic: flow(18, {
      tech: 6, services: 2, agriculture: 0, energy: 0, manufacturing: 4,
      minerals: 0, vehicles: 4, consumer_goods: 1, pharma: 1, finance: 0,
    }),
    amazonia: flow(8, {
      tech: 3, services: 1, agriculture: 0, energy: 0, manufacturing: 2,
      minerals: 0, vehicles: 2, consumer_goods: 0, pharma: 0, finance: 0,
    }),
    petro_gulf: flow(12, {
      tech: 4, services: 1, agriculture: 0, energy: 0, manufacturing: 3,
      minerals: 0, vehicles: 3, consumer_goods: 0, pharma: 1, finance: 0,
    }),
    afria_union: flow(5, {
      tech: 1, services: 0, agriculture: 0, energy: 0, manufacturing: 2,
      minerals: 0, vehicles: 2, consumer_goods: 0, pharma: 0, finance: 0,
    }),
    southern_cross: flow(22, {
      tech: 6, services: 2, agriculture: 0, energy: 0, manufacturing: 4,
      minerals: 0, vehicles: 8, consumer_goods: 1, pharma: 1, finance: 0,
    }),
    norseland: flow(8, {
      tech: 3, services: 1, agriculture: 0, energy: 0, manufacturing: 2,
      minerals: 0, vehicles: 2, consumer_goods: 0, pharma: 0, finance: 0,
    }),
    // Row sum: 140+130+80+18+8+12+5+22+8 = 423
  },

  // ─────────────────────────────────────────────────────
  // BHARAT REPUBLIC (exports row — total target: ~430)
  // ─────────────────────────────────────────────────────
  bharat_republic: {
    united_republic: flow(90, {
      tech: 40, services: 12, agriculture: 8, energy: 2, manufacturing: 12,
      minerals: 2, vehicles: 1, consumer_goods: 3, pharma: 8, finance: 2,
    }),
    peoples_federation: flow(22, {
      tech: 5, services: 2, agriculture: 4, energy: 1, manufacturing: 4,
      minerals: 3, vehicles: 0, consumer_goods: 1, pharma: 2, finance: 0,
    }),
    europa_alliance: flow(68, {
      tech: 22, services: 10, agriculture: 8, energy: 2, manufacturing: 10,
      minerals: 2, vehicles: 1, consumer_goods: 3, pharma: 8, finance: 2,
    }),
    nihon_state: flow(8, {
      tech: 3, services: 1, agriculture: 1, energy: 0, manufacturing: 1,
      minerals: 1, vehicles: 0, consumer_goods: 0, pharma: 1, finance: 0,
    }),
    bharat_republic: ZERO,
    amazonia: flow(6, {
      tech: 2, services: 1, agriculture: 1, energy: 0, manufacturing: 1,
      minerals: 0, vehicles: 0, consumer_goods: 0, pharma: 1, finance: 0,
    }),
    petro_gulf: flow(18, {
      tech: 4, services: 3, agriculture: 3, energy: 1, manufacturing: 3,
      minerals: 1, vehicles: 0, consumer_goods: 1, pharma: 2, finance: 0,
    }),
    afria_union: flow(15, {
      tech: 3, services: 2, agriculture: 2, energy: 1, manufacturing: 3,
      minerals: 0, vehicles: 1, consumer_goods: 1, pharma: 2, finance: 0,
    }),
    southern_cross: flow(5, {
      tech: 2, services: 1, agriculture: 0, energy: 0, manufacturing: 1,
      minerals: 0, vehicles: 0, consumer_goods: 0, pharma: 1, finance: 0,
    }),
    norseland: flow(4, {
      tech: 2, services: 1, agriculture: 0, energy: 0, manufacturing: 1,
      minerals: 0, vehicles: 0, consumer_goods: 0, pharma: 0, finance: 0,
    }),
    // Row sum: 90+22+68+8+6+18+15+5+4 = 236
  },

  // ─────────────────────────────────────────────────────
  // AMAZONIA (exports row — total target: ~340)
  // ─────────────────────────────────────────────────────
  amazonia: {
    united_republic: flow(38, {
      tech: 2, services: 3, agriculture: 15, energy: 5, manufacturing: 4,
      minerals: 6, vehicles: 1, consumer_goods: 1, pharma: 1, finance: 0,
    }),
    peoples_federation: flow(95, {
      tech: 1, services: 1, agriculture: 32, energy: 8, manufacturing: 3,
      minerals: 45, vehicles: 0, consumer_goods: 2, pharma: 2, finance: 1,
    }),
    europa_alliance: flow(48, {
      tech: 1, services: 2, agriculture: 22, energy: 5, manufacturing: 5,
      minerals: 10, vehicles: 1, consumer_goods: 1, pharma: 1, finance: 0,
    }),
    nihon_state: flow(12, {
      tech: 0, services: 1, agriculture: 4, energy: 2, manufacturing: 1,
      minerals: 4, vehicles: 0, consumer_goods: 0, pharma: 0, finance: 0,
    }),
    bharat_republic: flow(8, {
      tech: 0, services: 0, agriculture: 3, energy: 2, manufacturing: 1,
      minerals: 2, vehicles: 0, consumer_goods: 0, pharma: 0, finance: 0,
    }),
    amazonia: ZERO,
    petro_gulf: flow(5, {
      tech: 0, services: 0, agriculture: 3, energy: 0, manufacturing: 1,
      minerals: 1, vehicles: 0, consumer_goods: 0, pharma: 0, finance: 0,
    }),
    afria_union: flow(4, {
      tech: 0, services: 0, agriculture: 2, energy: 1, manufacturing: 1,
      minerals: 0, vehicles: 0, consumer_goods: 0, pharma: 0, finance: 0,
    }),
    southern_cross: flow(3, {
      tech: 0, services: 0, agriculture: 2, energy: 0, manufacturing: 0,
      minerals: 1, vehicles: 0, consumer_goods: 0, pharma: 0, finance: 0,
    }),
    norseland: flow(4, {
      tech: 0, services: 0, agriculture: 2, energy: 1, manufacturing: 0,
      minerals: 1, vehicles: 0, consumer_goods: 0, pharma: 0, finance: 0,
    }),
    // Row sum: 38+95+48+12+8+5+4+3+4 = 217
  },

  // ─────────────────────────────────────────────────────
  // PETRO GULF STATES (exports row — total target: ~380)
  // ─────────────────────────────────────────────────────
  petro_gulf: {
    united_republic: flow(30, {
      tech: 1, services: 2, agriculture: 0, energy: 22, manufacturing: 2,
      minerals: 1, vehicles: 0, consumer_goods: 0, pharma: 0, finance: 2,
    }),
    peoples_federation: flow(75, {
      tech: 1, services: 1, agriculture: 0, energy: 62, manufacturing: 5,
      minerals: 2, vehicles: 0, consumer_goods: 0, pharma: 0, finance: 4,
    }),
    europa_alliance: flow(68, {
      tech: 1, services: 3, agriculture: 1, energy: 52, manufacturing: 5,
      minerals: 2, vehicles: 0, consumer_goods: 1, pharma: 0, finance: 3,
    }),
    nihon_state: flow(42, {
      tech: 0, services: 1, agriculture: 0, energy: 38, manufacturing: 2,
      minerals: 0, vehicles: 0, consumer_goods: 0, pharma: 0, finance: 1,
    }),
    bharat_republic: flow(95, {
      tech: 1, services: 2, agriculture: 1, energy: 82, manufacturing: 4,
      minerals: 2, vehicles: 0, consumer_goods: 0, pharma: 1, finance: 2,
    }),
    amazonia: flow(3, {
      tech: 0, services: 0, agriculture: 0, energy: 2, manufacturing: 1,
      minerals: 0, vehicles: 0, consumer_goods: 0, pharma: 0, finance: 0,
    }),
    petro_gulf: ZERO,
    afria_union: flow(12, {
      tech: 0, services: 1, agriculture: 0, energy: 8, manufacturing: 1,
      minerals: 0, vehicles: 0, consumer_goods: 0, pharma: 0, finance: 2,
    }),
    southern_cross: flow(5, {
      tech: 0, services: 0, agriculture: 0, energy: 4, manufacturing: 1,
      minerals: 0, vehicles: 0, consumer_goods: 0, pharma: 0, finance: 0,
    }),
    norseland: flow(4, {
      tech: 0, services: 0, agriculture: 0, energy: 3, manufacturing: 1,
      minerals: 0, vehicles: 0, consumer_goods: 0, pharma: 0, finance: 0,
    }),
    // Row sum: 30+75+68+42+95+3+12+5+4 = 334
  },

  // ─────────────────────────────────────────────────────
  // AFRIA UNION (exports row — total target: ~95)
  // ─────────────────────────────────────────────────────
  afria_union: {
    united_republic: flow(12, {
      tech: 1, services: 2, agriculture: 3, energy: 3, manufacturing: 1,
      minerals: 2, vehicles: 0, consumer_goods: 0, pharma: 0, finance: 0,
    }),
    peoples_federation: flow(18, {
      tech: 0, services: 1, agriculture: 4, energy: 5, manufacturing: 1,
      minerals: 6, vehicles: 0, consumer_goods: 0, pharma: 1, finance: 0,
    }),
    europa_alliance: flow(25, {
      tech: 1, services: 2, agriculture: 5, energy: 8, manufacturing: 1,
      minerals: 7, vehicles: 0, consumer_goods: 0, pharma: 1, finance: 0,
    }),
    nihon_state: flow(3, {
      tech: 0, services: 0, agriculture: 1, energy: 1, manufacturing: 0,
      minerals: 1, vehicles: 0, consumer_goods: 0, pharma: 0, finance: 0,
    }),
    bharat_republic: flow(10, {
      tech: 1, services: 1, agriculture: 2, energy: 2, manufacturing: 1,
      minerals: 3, vehicles: 0, consumer_goods: 0, pharma: 0, finance: 0,
    }),
    amazonia: flow(2, {
      tech: 0, services: 0, agriculture: 1, energy: 1, manufacturing: 0,
      minerals: 0, vehicles: 0, consumer_goods: 0, pharma: 0, finance: 0,
    }),
    petro_gulf: flow(4, {
      tech: 0, services: 0, agriculture: 2, energy: 0, manufacturing: 0,
      minerals: 2, vehicles: 0, consumer_goods: 0, pharma: 0, finance: 0,
    }),
    afria_union: ZERO,
    southern_cross: flow(2, {
      tech: 0, services: 0, agriculture: 1, energy: 0, manufacturing: 0,
      minerals: 1, vehicles: 0, consumer_goods: 0, pharma: 0, finance: 0,
    }),
    norseland: flow(2, {
      tech: 0, services: 0, agriculture: 1, energy: 1, manufacturing: 0,
      minerals: 0, vehicles: 0, consumer_goods: 0, pharma: 0, finance: 0,
    }),
    // Row sum: 12+18+25+3+10+2+4+2+2 = 78
  },

  // ─────────────────────────────────────────────────────
  // SOUTHERN CROSS (exports row — total target: ~350)
  // ─────────────────────────────────────────────────────
  southern_cross: {
    united_republic: flow(18, {
      tech: 2, services: 4, agriculture: 4, energy: 2, manufacturing: 1,
      minerals: 3, vehicles: 0, consumer_goods: 1, pharma: 1, finance: 0,
    }),
    peoples_federation: flow(130, {
      tech: 2, services: 3, agriculture: 15, energy: 30, manufacturing: 2,
      minerals: 72, vehicles: 0, consumer_goods: 2, pharma: 2, finance: 2,
    }),
    europa_alliance: flow(22, {
      tech: 2, services: 3, agriculture: 6, energy: 3, manufacturing: 1,
      minerals: 5, vehicles: 0, consumer_goods: 1, pharma: 1, finance: 0,
    }),
    nihon_state: flow(58, {
      tech: 1, services: 2, agriculture: 8, energy: 18, manufacturing: 1,
      minerals: 26, vehicles: 0, consumer_goods: 1, pharma: 1, finance: 0,
    }),
    bharat_republic: flow(28, {
      tech: 1, services: 2, agriculture: 5, energy: 6, manufacturing: 1,
      minerals: 12, vehicles: 0, consumer_goods: 0, pharma: 1, finance: 0,
    }),
    amazonia: flow(3, {
      tech: 0, services: 0, agriculture: 1, energy: 0, manufacturing: 0,
      minerals: 2, vehicles: 0, consumer_goods: 0, pharma: 0, finance: 0,
    }),
    petro_gulf: flow(5, {
      tech: 0, services: 1, agriculture: 2, energy: 0, manufacturing: 0,
      minerals: 2, vehicles: 0, consumer_goods: 0, pharma: 0, finance: 0,
    }),
    afria_union: flow(4, {
      tech: 0, services: 1, agriculture: 1, energy: 0, manufacturing: 1,
      minerals: 1, vehicles: 0, consumer_goods: 0, pharma: 0, finance: 0,
    }),
    southern_cross: ZERO,
    norseland: flow(5, {
      tech: 1, services: 1, agriculture: 1, energy: 0, manufacturing: 0,
      minerals: 2, vehicles: 0, consumer_goods: 0, pharma: 0, finance: 0,
    }),
    // Row sum: 18+130+22+58+28+3+5+4+5 = 273
  },

  // ─────────────────────────────────────────────────────
  // NORSELAND (exports row — total target: ~230)
  // ─────────────────────────────────────────────────────
  norseland: {
    united_republic: flow(22, {
      tech: 6, services: 3, agriculture: 1, energy: 5, manufacturing: 3,
      minerals: 1, vehicles: 1, consumer_goods: 0, pharma: 2, finance: 0,
    }),
    peoples_federation: flow(14, {
      tech: 3, services: 1, agriculture: 1, energy: 5, manufacturing: 2,
      minerals: 1, vehicles: 0, consumer_goods: 0, pharma: 1, finance: 0,
    }),
    europa_alliance: flow(95, {
      tech: 18, services: 10, agriculture: 5, energy: 38, manufacturing: 10,
      minerals: 3, vehicles: 4, consumer_goods: 2, pharma: 4, finance: 1,
    }),
    nihon_state: flow(6, {
      tech: 2, services: 1, agriculture: 0, energy: 2, manufacturing: 1,
      minerals: 0, vehicles: 0, consumer_goods: 0, pharma: 0, finance: 0,
    }),
    bharat_republic: flow(5, {
      tech: 1, services: 1, agriculture: 0, energy: 2, manufacturing: 1,
      minerals: 0, vehicles: 0, consumer_goods: 0, pharma: 0, finance: 0,
    }),
    amazonia: flow(3, {
      tech: 1, services: 0, agriculture: 0, energy: 1, manufacturing: 1,
      minerals: 0, vehicles: 0, consumer_goods: 0, pharma: 0, finance: 0,
    }),
    petro_gulf: flow(4, {
      tech: 1, services: 1, agriculture: 0, energy: 0, manufacturing: 1,
      minerals: 0, vehicles: 0, consumer_goods: 0, pharma: 1, finance: 0,
    }),
    afria_union: flow(5, {
      tech: 1, services: 1, agriculture: 0, energy: 1, manufacturing: 1,
      minerals: 0, vehicles: 0, consumer_goods: 0, pharma: 1, finance: 0,
    }),
    southern_cross: flow(6, {
      tech: 2, services: 1, agriculture: 0, energy: 2, manufacturing: 1,
      minerals: 0, vehicles: 0, consumer_goods: 0, pharma: 0, finance: 0,
    }),
    norseland: ZERO,
    // Row sum: 22+14+95+6+5+3+4+5+6 = 160
  },
};

/**
 * Get the bilateral trade flow from one nation to another.
 * @param {string} fromId — exporter nation id
 * @param {string} toId — importer nation id
 * @returns {{ total: number, byGood: object }|null}
 */
export function getTradeFlow(fromId, toId) {
  if (!tradeFlows[fromId]) return null;
  return tradeFlows[fromId][toId] || null;
}

/**
 * Get all export flows from a given nation (sum of row).
 * @param {string} nationId
 * @returns {{ totalBilateral: number, flows: object }}
 */
export function getExportFlows(nationId) {
  const row = tradeFlows[nationId];
  if (!row) return null;
  let totalBilateral = 0;
  const flows = {};
  for (const [target, data] of Object.entries(row)) {
    if (data.total > 0) {
      totalBilateral += data.total;
      flows[target] = data;
    }
  }
  return { totalBilateral, flows };
}

/**
 * Get all import flows into a given nation (sum of column).
 * @param {string} nationId
 * @returns {{ totalBilateral: number, flows: object }}
 */
export function getImportFlows(nationId) {
  let totalBilateral = 0;
  const flows = {};
  for (const [exporter, row] of Object.entries(tradeFlows)) {
    const cell = row[nationId];
    if (cell && cell.total > 0) {
      totalBilateral += cell.total;
      flows[exporter] = cell;
    }
  }
  return { totalBilateral, flows };
}

/**
 * Get the top N trade partners for a nation (by export volume).
 * @param {string} nationId
 * @param {number} n — number of partners to return (default 5)
 * @returns {Array<{ partnerId: string, total: number, byGood: object }>}
 */
export function getTopExportPartners(nationId, n = 5) {
  const row = tradeFlows[nationId];
  if (!row) return [];
  return Object.entries(row)
    .filter(([_, data]) => data.total > 0)
    .sort((a, b) => b[1].total - a[1].total)
    .slice(0, n)
    .map(([partnerId, data]) => ({ partnerId, ...data }));
}

export { NATION_IDS };
export default tradeFlows;
