/* ============================================================
   SUMMIT — World Map (SVG)
   Renders an abstract geographic map of 10 nations with trade
   routes, bloc borders, GDP-scaled nodes, and full interactivity.
   ============================================================ */

import { emit } from '../events.js';

/* ---------- Nation positions (abstract, roughly geographic) ---------- */
const NODE_POSITIONS = {
  united_republic:  { x: 220, y: 260 },   // North America
  amazonia:         { x: 300, y: 430 },   // South America
  europa_alliance:  { x: 520, y: 200 },   // Europe
  norseland:        { x: 530, y: 120 },   // Scandinavia
  afria_union:      { x: 540, y: 400 },   // Africa
  petro_gulf:       { x: 620, y: 300 },   // Middle East
  bharat_republic:  { x: 700, y: 310 },   // South Asia
  peoples_federation: { x: 780, y: 240 }, // East Asia
  nihon_state:      { x: 860, y: 220 },   // Japan
  southern_cross:   { x: 830, y: 460 },   // Australia
};

const SVG_NS = 'http://www.w3.org/2000/svg';
const MAP_WIDTH = 1060;
const MAP_HEIGHT = 560;
const MIN_NODE_R = 18;
const MAX_NODE_R = 44;
const MIN_ROUTE_W = 1;
const MAX_ROUTE_W = 7;

/* ---------- Helpers ---------- */

function el(tag, attrs = {}, ...children) {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    node.setAttribute(k, v);
  }
  for (const c of children) {
    if (typeof c === 'string') {
      node.appendChild(document.createTextNode(c));
    } else if (c) {
      node.appendChild(c);
    }
  }
  return node;
}

function lerp(a, b, t) {
  return a + (b - a) * Math.max(0, Math.min(1, t));
}

function formatGdp(v) {
  if (v >= 10000) return `$${(v / 1000).toFixed(1)}T`;
  if (v >= 1000)  return `$${(v / 1000).toFixed(2)}T`;
  return `$${v}B`;
}

/** Build a tiny sparkline SVG path from an array of numbers. */
function sparklinePath(values, w, h) {
  if (!values || values.length < 2) return '';
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;
  const step = w / (values.length - 1);
  return values
    .map((v, i) => {
      const x = i * step;
      const y = h - ((v - min) / range) * h;
      return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');
}

/* ---------- Trade route color ---------- */

function routeColor(route) {
  if (route.sanctioned) return 'var(--color-negative)';
  if (route.growth === undefined || route.growth === 0) return 'var(--color-warning)';
  return route.growth > 0 ? 'var(--color-positive)' : 'var(--color-warning)';
}

function routeStroke(route) {
  if (route.sanctioned) return '#ef4444';
  if (route.growth === undefined || route.growth === 0) return '#f59e0b';
  return route.growth > 0 ? '#22c55e' : '#f59e0b';
}

/* ---------- Render ---------- */

/**
 * Render the interactive SVG world map.
 *
 * @param {HTMLElement} container - DOM element to render into.
 * @param {Array}  nations     - Array of nation objects (from state).
 * @param {Object} tradeMatrix - { routes: [ {from, to, volume, growth, sanctioned, tariff, quota} ], blocs: [ {id, name, members:[nationId,...]} ] }
 * @returns {{ svg: SVGElement, update: Function }}
 */
export function renderMap(container, nations, tradeMatrix = {}) {
  container.innerHTML = '';

  const routes = tradeMatrix.routes || [];
  const blocs  = tradeMatrix.blocs  || [];

  /* GDP range for node sizing */
  const gdps = nations.map(n => n.economy?.gdp ?? n.gdp ?? 1000);
  const minGdp = Math.min(...gdps);
  const maxGdp = Math.max(...gdps);

  /* Volume range for route width */
  const volumes = routes.map(r => r.volume || 0);
  const minVol = Math.min(...volumes, 0);
  const maxVol = Math.max(...volumes, 1);

  /* SVG root */
  const svg = el('svg', {
    viewBox: `0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`,
    class: 'summit-map__svg',
    preserveAspectRatio: 'xMidYMid meet',
  });

  /* ---------- Defs: filters, gradients ---------- */
  const defs = el('defs');

  /* Glow filter for nodes */
  const glowFilter = el('filter', { id: 'node-glow', x: '-50%', y: '-50%', width: '200%', height: '200%' });
  const feBlur = el('feGaussianBlur', { stdDeviation: '4', result: 'blur' });
  const feMerge = el('feMerge');
  feMerge.appendChild(el('feMergeNode', { in: 'blur' }));
  feMerge.appendChild(el('feMergeNode', { in: 'SourceGraphic' }));
  glowFilter.appendChild(feBlur);
  glowFilter.appendChild(feMerge);
  defs.appendChild(glowFilter);

  /* Tooltip shadow filter */
  const shadowFilter = el('filter', { id: 'tooltip-shadow', x: '-20%', y: '-20%', width: '140%', height: '140%' });
  shadowFilter.appendChild(el('feDropShadow', { dx: '0', dy: '2', stdDeviation: '4', 'flood-opacity': '0.5' }));
  defs.appendChild(shadowFilter);

  /* Trade route arrow marker */
  const marker = el('marker', {
    id: 'trade-arrow',
    viewBox: '0 0 10 10',
    refX: '8', refY: '5',
    markerWidth: '6', markerHeight: '6',
    orient: 'auto-start-reverse',
    fill: 'var(--color-text-muted)',
  });
  marker.appendChild(el('path', { d: 'M 0 0 L 10 5 L 0 10 z' }));
  defs.appendChild(marker);

  svg.appendChild(defs);

  /* ---------- Background grid ---------- */
  const bgGroup = el('g', { class: 'summit-map__bg' });
  for (let x = 0; x <= MAP_WIDTH; x += 60) {
    bgGroup.appendChild(el('line', {
      x1: x, y1: 0, x2: x, y2: MAP_HEIGHT,
      stroke: 'var(--color-border-subtle)', 'stroke-width': '0.5', opacity: '0.3',
    }));
  }
  for (let y = 0; y <= MAP_HEIGHT; y += 60) {
    bgGroup.appendChild(el('line', {
      x1: 0, y1: y, x2: MAP_WIDTH, y2: y,
      stroke: 'var(--color-border-subtle)', 'stroke-width': '0.5', opacity: '0.3',
    }));
  }
  svg.appendChild(bgGroup);

  /* ---------- Bloc boundaries ---------- */
  const blocGroup = el('g', { class: 'summit-map__blocs' });
  for (const bloc of blocs) {
    const memberPositions = bloc.members
      .map(id => NODE_POSITIONS[id])
      .filter(Boolean);

    if (memberPositions.length < 2) continue;

    /* Compute convex-hull-ish bounding path with padding */
    const cx = memberPositions.reduce((s, p) => s + p.x, 0) / memberPositions.length;
    const cy = memberPositions.reduce((s, p) => s + p.y, 0) / memberPositions.length;
    const pad = 55;

    /* Sort members by angle around centroid */
    const sorted = [...memberPositions].sort((a, b) => {
      return Math.atan2(a.y - cy, a.x - cx) - Math.atan2(b.y - cy, b.x - cx);
    });

    const pts = sorted.map(p => {
      const dx = p.x - cx;
      const dy = p.y - cy;
      const dist = Math.sqrt(dx * dx + dy * dy) || 1;
      return {
        x: p.x + (dx / dist) * pad,
        y: p.y + (dy / dist) * pad,
      };
    });

    let d = `M${pts[0].x},${pts[0].y}`;
    for (let i = 1; i < pts.length; i++) {
      const prev = pts[i - 1];
      const cur = pts[i];
      const mx = (prev.x + cur.x) / 2 + (cur.y - prev.y) * 0.15;
      const my = (prev.y + cur.y) / 2 - (cur.x - prev.x) * 0.15;
      d += ` Q${mx},${my} ${cur.x},${cur.y}`;
    }
    const last = pts[pts.length - 1];
    const first = pts[0];
    const mxC = (last.x + first.x) / 2 + (first.y - last.y) * 0.15;
    const myC = (last.y + first.y) / 2 - (first.x - last.x) * 0.15;
    d += ` Q${mxC},${myC} ${first.x},${first.y} Z`;

    blocGroup.appendChild(el('path', {
      d,
      fill: 'none',
      stroke: 'var(--color-alliance)',
      'stroke-width': '2',
      'stroke-dasharray': '8 4',
      opacity: '0.5',
      class: 'summit-map__bloc-border',
    }));

    /* Bloc label */
    const labelEl = el('text', {
      x: cx, y: cy - Math.max(...memberPositions.map(p => Math.abs(p.y - cy))) - pad - 6,
      'text-anchor': 'middle',
      fill: 'var(--color-alliance)',
      'font-size': '11',
      'font-family': 'var(--font-ui)',
      'font-weight': '600',
      opacity: '0.7',
    }, bloc.name || 'Bloc');
    blocGroup.appendChild(labelEl);
  }
  svg.appendChild(blocGroup);

  /* ---------- Trade routes ---------- */
  const routeGroup = el('g', { class: 'summit-map__routes' });
  const routeElements = [];

  for (const route of routes) {
    const fromPos = NODE_POSITIONS[route.from];
    const toPos   = NODE_POSITIONS[route.to];
    if (!fromPos || !toPos) continue;

    const volNorm = maxVol > minVol
      ? (route.volume - minVol) / (maxVol - minVol)
      : 0.5;
    const strokeW = lerp(MIN_ROUTE_W, MAX_ROUTE_W, volNorm);

    /* Curved route line */
    const mx = (fromPos.x + toPos.x) / 2;
    const my = (fromPos.y + toPos.y) / 2;
    const dx = toPos.x - fromPos.x;
    const dy = toPos.y - fromPos.y;
    const dist = Math.sqrt(dx * dx + dy * dy);
    const curvature = dist * 0.12;
    const nx = -dy / dist * curvature;
    const ny =  dx / dist * curvature;

    const pathD = `M${fromPos.x},${fromPos.y} Q${mx + nx},${my + ny} ${toPos.x},${toPos.y}`;
    const color = routeStroke(route);

    const pathEl = el('path', {
      d: pathD,
      fill: 'none',
      stroke: color,
      'stroke-width': strokeW.toFixed(1),
      'stroke-linecap': 'round',
      opacity: '0.5',
      class: 'summit-map__route',
      'data-from': route.from,
      'data-to': route.to,
    });

    /* Hit area — wider invisible path for hover */
    const hitEl = el('path', {
      d: pathD,
      fill: 'none',
      stroke: 'transparent',
      'stroke-width': Math.max(strokeW + 10, 16).toFixed(0),
      class: 'summit-map__route-hit',
      'data-from': route.from,
      'data-to': route.to,
      style: 'cursor: pointer;',
    });

    routeGroup.appendChild(pathEl);
    routeGroup.appendChild(hitEl);

    /* Tariff / quota icons on route midpoint */
    if (route.tariff || route.quota) {
      const iconX = mx + nx * 0.6;
      const iconY = my + ny * 0.6;
      const iconGroup = el('g', {
        transform: `translate(${iconX},${iconY})`,
        class: 'summit-map__barrier-icon',
      });

      if (route.tariff) {
        iconGroup.appendChild(el('circle', { cx: '0', cy: '0', r: '8', fill: 'var(--color-surface)', stroke: color, 'stroke-width': '1.5' }));
        iconGroup.appendChild(el('text', {
          x: '0', y: '3.5', 'text-anchor': 'middle',
          'font-size': '9', 'font-weight': '700',
          fill: color, 'font-family': 'var(--font-data)',
        }, 'T'));
      }
      if (route.quota) {
        const qOffset = route.tariff ? 18 : 0;
        iconGroup.appendChild(el('circle', { cx: String(qOffset), cy: '0', r: '8', fill: 'var(--color-surface)', stroke: color, 'stroke-width': '1.5' }));
        iconGroup.appendChild(el('text', {
          x: String(qOffset), y: '3.5', 'text-anchor': 'middle',
          'font-size': '9', 'font-weight': '700',
          fill: color, 'font-family': 'var(--font-data)',
        }, 'Q'));
      }
      routeGroup.appendChild(iconGroup);
    }

    /* Tooltip on hover */
    hitEl.addEventListener('mouseenter', (e) => {
      showRouteTooltip(svg, route, mx + nx, my + ny, nations);
      /* Highlight this route */
      pathEl.setAttribute('opacity', '1');
      pathEl.setAttribute('stroke-width', (strokeW + 2).toFixed(1));
    });
    hitEl.addEventListener('mouseleave', () => {
      hideTooltip(svg);
      pathEl.setAttribute('opacity', '0.5');
      pathEl.setAttribute('stroke-width', strokeW.toFixed(1));
    });

    routeElements.push({ el: pathEl, route, strokeW });
  }
  svg.appendChild(routeGroup);

  /* ---------- Nation nodes ---------- */
  const nodeGroup = el('g', { class: 'summit-map__nodes' });
  const nodeElements = {};

  for (const nation of nations) {
    const id = nation.id;
    const pos = NODE_POSITIONS[id];
    if (!pos) continue;

    const gdp = nation.economy?.gdp ?? nation.gdp ?? 1000;
    const gdpNorm = maxGdp > minGdp
      ? (gdp - minGdp) / (maxGdp - minGdp)
      : 0.5;
    const r = lerp(MIN_NODE_R, MAX_NODE_R, gdpNorm);
    const color = nation.color || '#64748b';

    const g = el('g', {
      class: 'summit-map__node',
      transform: `translate(${pos.x},${pos.y})`,
      'data-nation': id,
      style: 'cursor: pointer;',
    });

    /* Outer glow ring */
    g.appendChild(el('circle', {
      r: (r + 4).toFixed(1),
      fill: 'none',
      stroke: color,
      'stroke-width': '2',
      opacity: '0.2',
      class: 'summit-map__node-ring',
    }));

    /* Main circle */
    g.appendChild(el('circle', {
      r: r.toFixed(1),
      fill: 'var(--color-surface)',
      stroke: color,
      'stroke-width': '2.5',
      class: 'summit-map__node-circle',
      filter: 'url(#node-glow)',
    }));

    /* Flag emoji */
    const flag = nation.flag || '';
    const flagEl = el('text', {
      x: '0', y: '4',
      'text-anchor': 'middle',
      'font-size': Math.max(r * 0.7, 14).toFixed(0),
      class: 'summit-map__node-flag',
    }, flag);
    g.appendChild(flagEl);

    /* Nation name below */
    g.appendChild(el('text', {
      x: '0', y: (r + 14).toFixed(0),
      'text-anchor': 'middle',
      fill: 'var(--color-text)',
      'font-size': '10',
      'font-weight': '600',
      'font-family': 'var(--font-ui)',
      class: 'summit-map__node-name',
    }, nation.name || id));

    /* GDP label */
    g.appendChild(el('text', {
      x: '0', y: (r + 26).toFixed(0),
      'text-anchor': 'middle',
      fill: 'var(--color-text-secondary)',
      'font-size': '10',
      'font-weight': '500',
      'font-family': 'var(--font-data)',
      class: 'summit-map__node-gdp',
    }, formatGdp(gdp)));

    nodeGroup.appendChild(g);
    nodeElements[id] = { g, r, pos };

    /* --- Hover: highlight connected routes, dim others --- */
    g.addEventListener('mouseenter', () => {
      highlightNation(svg, id, routeElements, nodeElements, nations);
    });
    g.addEventListener('mouseleave', () => {
      resetHighlight(svg, routeElements, nodeElements);
      hideTooltip(svg);
    });

    /* --- Click: open detail popup --- */
    g.addEventListener('click', () => {
      emit('map:nation-click', { nationId: id });
      showNationPopup(svg, nation, pos, r);
    });
  }
  svg.appendChild(nodeGroup);

  /* Tooltip layer (always on top) */
  svg.appendChild(el('g', { class: 'summit-map__tooltip-layer' }));

  container.appendChild(svg);

  /* ---------- Public update method ---------- */
  function update(newNations, newTradeMatrix) {
    renderMap(container, newNations, newTradeMatrix);
  }

  return { svg, update };
}

/* ====================== Interaction helpers ====================== */

function highlightNation(svg, nationId, routeElements, nodeElements, nations) {
  /* Dim all routes */
  for (const { el: pathEl, route, strokeW } of routeElements) {
    const connected = route.from === nationId || route.to === nationId;
    pathEl.setAttribute('opacity', connected ? '0.9' : '0.1');
    if (connected) {
      pathEl.setAttribute('stroke-width', (strokeW + 1.5).toFixed(1));
    }
  }

  /* Dim unconnected nodes */
  const connectedIds = new Set([nationId]);
  for (const { route } of routeElements) {
    if (route.from === nationId) connectedIds.add(route.to);
    if (route.to === nationId) connectedIds.add(route.from);
  }

  for (const [id, { g }] of Object.entries(nodeElements)) {
    g.setAttribute('opacity', connectedIds.has(id) ? '1' : '0.25');
  }
}

function resetHighlight(svg, routeElements, nodeElements) {
  for (const { el: pathEl, strokeW } of routeElements) {
    pathEl.setAttribute('opacity', '0.5');
    pathEl.setAttribute('stroke-width', strokeW.toFixed(1));
  }
  for (const { g } of Object.values(nodeElements)) {
    g.setAttribute('opacity', '1');
  }
}

function showRouteTooltip(svg, route, x, y, nations) {
  hideTooltip(svg);
  const layer = svg.querySelector('.summit-map__tooltip-layer');
  if (!layer) return;

  const fromNation = nations.find(n => n.id === route.from);
  const toNation   = nations.find(n => n.id === route.to);
  const fromName = fromNation?.name || route.from;
  const toName   = toNation?.name   || route.to;

  const g = el('g', {
    class: 'summit-map__tooltip',
    transform: `translate(${x},${y - 40})`,
  });

  const bgW = 200;
  const bgH = route.sanctioned ? 72 : 58;

  g.appendChild(el('rect', {
    x: String(-bgW / 2), y: String(-bgH / 2),
    width: String(bgW), height: String(bgH),
    rx: '6',
    fill: 'var(--color-surface-elevated)',
    stroke: 'var(--color-border)',
    'stroke-width': '1',
    filter: 'url(#tooltip-shadow)',
  }));

  g.appendChild(el('text', {
    x: '0', y: String(-bgH / 2 + 16),
    'text-anchor': 'middle',
    fill: 'var(--color-text)',
    'font-size': '11',
    'font-weight': '600',
    'font-family': 'var(--font-ui)',
  }, `${fromName} \u2194 ${toName}`));

  g.appendChild(el('text', {
    x: '0', y: String(-bgH / 2 + 32),
    'text-anchor': 'middle',
    fill: 'var(--color-text-secondary)',
    'font-size': '10',
    'font-family': 'var(--font-data)',
  }, `Volume: $${route.volume || 0}B`));

  const growthText = route.growth > 0 ? `\u25B2 ${route.growth}%` : route.growth < 0 ? `\u25BC ${Math.abs(route.growth)}%` : 'Flat';
  const growthColor = route.growth > 0 ? 'var(--color-positive)' : route.growth < 0 ? 'var(--color-negative)' : 'var(--color-warning)';
  g.appendChild(el('text', {
    x: '0', y: String(-bgH / 2 + 46),
    'text-anchor': 'middle',
    fill: growthColor,
    'font-size': '10',
    'font-weight': '600',
    'font-family': 'var(--font-data)',
  }, growthText));

  if (route.sanctioned) {
    g.appendChild(el('text', {
      x: '0', y: String(-bgH / 2 + 60),
      'text-anchor': 'middle',
      fill: 'var(--color-negative)',
      'font-size': '10',
      'font-weight': '700',
      'font-family': 'var(--font-ui)',
    }, '\u26D4 SANCTIONED'));
  }

  layer.appendChild(g);
}

function showNationPopup(svg, nation, pos, nodeR) {
  hideTooltip(svg);
  const layer = svg.querySelector('.summit-map__tooltip-layer');
  if (!layer) return;

  const eco = nation.economy || {};
  const popW = 220;
  const popH = 160;
  const popX = pos.x + nodeR + 12;
  const popY = pos.y - popH / 2;

  /* Clamp so popup stays in view */
  const clampedX = Math.min(popX, MAP_WIDTH - popW - 10);
  const clampedY = Math.max(10, Math.min(popY, MAP_HEIGHT - popH - 10));

  const g = el('g', {
    class: 'summit-map__tooltip summit-map__popup',
    transform: `translate(${clampedX},${clampedY})`,
  });

  g.appendChild(el('rect', {
    x: '0', y: '0',
    width: String(popW), height: String(popH),
    rx: '8',
    fill: 'var(--color-surface-elevated)',
    stroke: nation.color || 'var(--color-border)',
    'stroke-width': '2',
    filter: 'url(#tooltip-shadow)',
  }));

  /* Title */
  g.appendChild(el('text', {
    x: '12', y: '22',
    fill: 'var(--color-text)',
    'font-size': '13',
    'font-weight': '700',
    'font-family': 'var(--font-ui)',
  }, `${nation.flag || ''} ${nation.name}`));

  /* Stats */
  const stats = [
    ['GDP',          formatGdp(eco.gdp || 0)],
    ['Growth',       `${eco.gdpGrowthRate ?? 0}%`],
    ['Treasury',     `$${eco.treasury ?? 0}B`],
    ['Unemployment', `${eco.unemployment ?? 0}%`],
    ['Inflation',    `${eco.inflation ?? 0}%`],
    ['Approval',     `${eco.politicalApproval ?? 0}%`],
  ];

  stats.forEach(([label, value], i) => {
    const row = i < 3 ? 0 : 1;
    const col = i % 3;
    const sx = 12 + col * 68;
    const sy = 44 + row * 50;

    g.appendChild(el('text', {
      x: String(sx), y: String(sy),
      fill: 'var(--color-text-muted)',
      'font-size': '9',
      'font-family': 'var(--font-ui)',
    }, label));

    g.appendChild(el('text', {
      x: String(sx), y: String(sy + 14),
      fill: 'var(--color-text)',
      'font-size': '12',
      'font-weight': '600',
      'font-family': 'var(--font-data)',
    }, value));
  });

  /* Close hint */
  g.appendChild(el('text', {
    x: String(popW - 12), y: '16',
    'text-anchor': 'end',
    fill: 'var(--color-text-muted)',
    'font-size': '10',
    'font-family': 'var(--font-ui)',
    style: 'cursor: pointer;',
  }, '\u2715'));

  layer.appendChild(g);

  /* Close on second click anywhere */
  const closeHandler = (e) => {
    if (!g.contains(e.target)) {
      hideTooltip(svg);
      svg.removeEventListener('click', closeHandler);
    }
  };
  setTimeout(() => svg.addEventListener('click', closeHandler), 0);
}

function hideTooltip(svg) {
  const layer = svg.querySelector('.summit-map__tooltip-layer');
  if (layer) layer.innerHTML = '';
}

export default renderMap;
