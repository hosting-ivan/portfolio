/* Form Energy system drawings: one clock drives the chart, map, console and cell (form.html). */
(function() {
/* ===========================================================
   THE WEEK
   168 illustrative hours. Demand is flat, generation varies, and
   Block 04 takes or supplies the difference. Stored energy is the
   running sum of that power, so every readout on the page agrees.
=========================================================== */
var HOURS = 168, STEP = 0.25, DEMAND = 7.0, BLOCK_MW = 2.9, BLOCK_MWH = 290;   /* one Form power block: 64 enclosures, 2.9 MW / 290 MWh */
var PHASES = [
  { id: 'surplus',  from: 0,   to: 30,  mode: 'charge'    },
  { id: 'hold',     from: 30,  to: 40,  mode: 'standby'   },
  { id: 'lull',     from: 40,  to: 140, mode: 'discharge' },
  { id: 'recovery', from: 140, to: 168, mode: 'charge'    }
];
function phaseAt(t) {
  for (var i = 0; i < PHASES.length; i++) if (t < PHASES[i].to) return PHASES[i];
  return PHASES[PHASES.length - 1];
}
function smooth(x) { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }

/* Block 04 power in MW: positive charges, negative discharges, never above its rating. */
function powerAt(t) {
  var p = phaseAt(t);
  if (p.id === 'hold') return 0;
  var ramp = Math.min(p.from === 0 ? 1 : smooth((t - p.from) / 4), p.to === HOURS ? 1 : smooth((p.to - t) / 4));
  var ripple = 0.88 + 0.08 * Math.sin((t - 6) * Math.PI / 12) + 0.04 * Math.sin(t * 0.68);
  return (p.mode === 'charge' ? 1 : -1) * BLOCK_MW * ripple * ramp;
}

/* Stored energy, set so the block is full when the surplus ends. */
var STORED = [0];
(function() {
  var i, n = HOURS / STEP;
  for (i = 0; i < n; i++) STORED.push(STORED[i] + powerAt((i + 0.5) * STEP) * STEP);
  var offset = BLOCK_MWH - STORED[PHASES[0].to / STEP];
  for (i = 0; i <= n; i++) STORED[i] += offset;
})();
function storedAt(t) {
  var x = t / STEP, i = Math.min(Math.floor(x), STORED.length - 2);
  return STORED[i] + (STORED[i + 1] - STORED[i]) * (x - i);
}

function $(id) { return document.getElementById(id); }

/* ===========================================================
   CHART
=========================================================== */
var CW = 1280, TOP = 34, BASE = 262, MAX_MW = 10.3;
function cx(t)  { return t / HOURS * CW; }
function cy(mw) { return BASE - mw / MAX_MW * (BASE - TOP); }
function el(parent, tag, attrs, text) {
  var n = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (var k in attrs) n.setAttribute(k, attrs[k]);
  if (text) n.textContent = text;
  parent.appendChild(n);
  return n;
}
function genPath(from, to) {
  var pts = [];
  for (var t = from; t <= to + 1e-6; t += 0.5) pts.push(cx(t).toFixed(1) + ',' + cy(DEMAND + powerAt(Math.min(t, HOURS - 0.001))).toFixed(1));
  return pts.join(' L');
}
function drawAreas(svg) {
  PHASES.forEach(function(p) {
    if (p.mode === 'standby') return;
    el(svg, 'path', {
      'class': p.mode === 'charge' ? 'area-charge' : 'area-discharge',
      d: 'M' + cx(p.from) + ',' + cy(DEMAND) + ' L' + genPath(p.from, p.to) + ' L' + cx(p.to) + ',' + cy(DEMAND) + ' Z'
    });
  });
}
/* Drawn at the width it is shown, so labels stay legible on a phone. */
function drawChart() {
  var s = $('week-chart');
  CW = Math.round(s.parentNode.clientWidth);
  s.textContent = '';
  s.setAttribute('viewBox', '0 0 ' + CW + ' 292');
  el(s, 'line', { 'class': 'ch-axis', x1: 0, x2: CW, y1: BASE, y2: BASE });
  for (var d = 0; d < 7; d++) {
    el(s, 'line', { 'class': 'ch-axis', x1: cx(d * 24), x2: cx(d * 24), y1: BASE, y2: BASE + 6 });
    el(s, 'text', { 'class': 'ch-text', x: cx(d * 24) + 6, y: BASE + 17 }, 'DAY ' + (d + 1));
  }
  drawAreas(s);
  el(s, 'path', { 'class': 'ch-gen', d: 'M' + genPath(0, HOURS) });
  el(s, 'line', { 'class': 'ch-demand', x1: 0, x2: CW, y1: cy(DEMAND), y2: cy(DEMAND) });
  el(s, 'text', { 'class': 'ch-text', x: 0, y: TOP - 12 }, 'GENERATION');
  el(s, 'text', { 'class': 'ch-text ink', x: 0, y: cy(DEMAND) + 18 }, CW < 560 ? 'DEMAND' : 'DEMAND 7.0 MW');
  el(s, 'text', { 'class': 'ch-text ink', x: cx(90), y: cy(DEMAND - 1.4), 'text-anchor': 'middle' }, 'SUPPLIED BY IRON-AIR');
  /* drafting-style dimension across the lull */
  var y = cy(2.37), a = cx(40), b = cx(140);
  [a, b].forEach(function(x) { el(s, 'line', { 'class': 'ch-dim', x1: x, x2: x, y1: cy(DEMAND) + 6, y2: y + 7 }); });
  el(s, 'path', { 'class': 'ch-dim', d: 'M' + a + ',' + y + ' H' + (cx(90) - 52) + ' M' + (cx(90) + 52) + ',' + y + ' H' + b });
  [a, b].forEach(function(x) { el(s, 'line', { 'class': 'ch-tick', x1: x - 4, y1: y + 4, x2: x + 4, y2: y - 4 }); });
  el(s, 'text', { 'class': 'ch-dimtext', x: cx(90), y: y + 5, 'text-anchor': 'middle' }, '100 HOURS');
  var g = el(s, 'g', { id: 'playhead' });
  el(g, 'line', { 'class': 'ch-play', x1: 0, x2: 0, y1: TOP - 20, y2: BASE });
  el(g, 'rect', { 'class': 'ch-handle', x: -5, y: TOP - 26, width: 10, height: 12 });
  el(g, 'circle', { 'class': 'ch-dot', id: 'play-dot', cx: 0, r: 4 });

}

/* ===========================================================
   STATE
=========================================================== */
var now = 72, stopped = false, playing = false;
var mode = null, transitioning = false, pendingMode = null;
var MORPH_MS = 600;
var balls = document.querySelectorAll('.ball');
var STATUS    = { charge: 'Charging', standby: 'Standby', discharge: 'Discharging', stopped: 'Stopped' };
var FLOW_TEXT = { charge: '← GRID TO CELL', standby: 'HOLDING', discharge: 'CELL TO GRID →', stopped: 'ISOLATED' };
var REACTION  = { charge: 'REDUCTION · O₂ OUT', standby: 'EQUILIBRIUM · AIR IDLE', discharge: 'OXIDATION · O₂ IN', stopped: 'ISOLATED · AIR OFF' };
var ELECTRONS = { charge: 'e⁻ IN', standby: '', discharge: 'e⁻ OUT', stopped: 'OPEN' };
var DOT      = { charge: '#FBC370', standby: '#A39B8E', discharge: '#FBC370', stopped: '#2A2A2A' };
var SEG_X    = { charge: 1196, standby: 1356, discharge: 1516 };
var SEG_FILL = { charge: '#FBC370', standby: '#E0E0E0', discharge: '#FBC370' };

var CONVEYOR_PHASES = [
  { tx:     0, sx: 0.18, sy: 0.60, fill: '#FEEBCF' },
  { tx:  -248, sx: 0.38, sy: 0.78, fill: '#FEEBCF' },
  { tx:  -429, sx: 0.52, sy: 0.85, fill: '#FCD79F' },
  { tx:  -645, sx: 0.66, sy: 0.92, fill: '#FCD79F' },
  { tx:  -876, sx: 0.80, sy: 0.98, fill: '#FBC370' },
  { tx: -1122, sx: 0.94, sy: 1.05, fill: '#FBC370' },
  { tx: -1383, sx: 1.12, sy: 1.12, fill: '#FBC370' }
];
var REST_X    = [-200, -400, -600, -800, -1000, -1200, -1400];
var STANDBY_Y = [16, 24, 8, -8, -24, -16, 0];

/* Build 24 isometric iron electrode plates inside Panel 2's 3 wider vertical bays (3 cols x 8 rows) */
var ISO_CELLS = [];
function buildIsoIronCells() {
  var ns = 'http://www.w3.org/2000/svg';
  var bays = [
    { x: 185, y: 181, w: 34 },
    { x: 230, y: 207, w: 36 },
    { x: 277, y: 234, w: 32 }
  ];
  var rows = 8;
  var rowStep = 23.0;
  var plateH = 18.2;

  for (var b = 0; b < bays.length; b++) {
    var bay = bays[b];
    var dyW = bay.w * 0.577;
    for (var r = 0; r < rows; r++) {
      var x = bay.x;
      var y = bay.y + r * rowStep;
      var poly = document.createElementNS(ns, 'polygon');
      poly.setAttribute('points', [
        x.toFixed(1) + ',' + y.toFixed(1),
        (x + bay.w).toFixed(1) + ',' + (y + dyW).toFixed(1),
        (x + bay.w).toFixed(1) + ',' + (y + dyW + plateH).toFixed(1),
        x.toFixed(1) + ',' + (y + plateH).toFixed(1)
      ].join(' '));
      poly.setAttribute('class', 'iso-iron-cell');
      poly.setAttribute('stroke', '#2B2B2B');
      poly.setAttribute('stroke-width', '0.6');
      $('iso-iron-grid').appendChild(poly);
      ISO_CELLS.push(poly);
    }
  }
}

function paintIron(currentSoc) {
  var metallicExact = (currentSoc / 100) * ISO_CELLS.length;
  var metallicFull  = Math.floor(metallicExact);
  var frac          = metallicExact - metallicFull;

  for (var i = 0; i < ISO_CELLS.length; i++) {
    var el = ISO_CELLS[i];
    if (i < metallicFull) {
      el.setAttribute('fill', '#DCDFE2');
    } else if (i === metallicFull && frac > 0.25) {
      el.setAttribute('fill', '#F7A93B');
    } else {
      el.setAttribute('fill', '#C97435');
    }
  }
}

function freezeTransform(ball) {
  var m = new DOMMatrix(getComputedStyle(ball).transform);
  var tx = m.e, ty = m.f;
  var sx = Math.sqrt(m.a * m.a + m.b * m.b);
  var sy = Math.sqrt(m.c * m.c + m.d * m.d);
  return 'translateX(' + tx.toFixed(2) + 'px) translateY(' + ty.toFixed(2) + 'px) scale(' + sx.toFixed(4) + ',' + sy.toFixed(4) + ')';
}
function targetTransformConveyor(phaseIdx) {
  var p = CONVEYOR_PHASES[phaseIdx];
  return 'translateX(' + p.tx + 'px) scale(' + p.sx + ',' + p.sy + ')';
}
function targetTransformStandby(ballIdx) {
  return 'translateX(' + REST_X[ballIdx] + 'px) translateY(' + STANDBY_Y[ballIdx] + 'px) scale(0.70,0.78)';
}
function buildTargetTransform(newMode, i) {
  if (newMode === 'charge')    return targetTransformConveyor(i);
  if (newMode === 'discharge') return targetTransformConveyor(6 - i);
  if (newMode === 'standby')   return targetTransformStandby(i);
  return null;
}
function buildTargetFill(newMode, i) {
  if (newMode === 'charge' || newMode === 'discharge') {
    return CONVEYOR_PHASES[(newMode === 'charge') ? i : (6 - i)].fill;
  }
  return '#FBC370';
}
function buildTargetOpacity(newMode) {
  if (newMode === 'standby') return 0.82;
  if (newMode === 'stopped') return 0;
  return 1;
}
function applyBodyMode(newMode) {
  document.querySelectorAll('.fs').forEach(function(n) {
    n.classList.remove('charge', 'standby', 'discharge', 'stopped');
    n.classList.add(newMode);
  });
}

function transitionBalls(newMode, fromMode) {
  var fromStopped = (fromMode === 'stopped');
  var toStopped   = (newMode  === 'stopped');

  balls.forEach(function(ball, i) {
    ball.style.visibility = 'visible';
    if (fromStopped) {
      ball.style.animation  = 'none';
      ball.style.transform  = buildTargetTransform(newMode, i);
      ball.style.fill       = buildTargetFill(newMode, i);
      ball.style.opacity    = '0';
      ball.style.transition = 'none';
    } else {
      var frozen = freezeTransform(ball);
      var frozenFill = getComputedStyle(ball).fill;
      ball.style.animation  = 'none';
      ball.style.transform  = frozen;
      ball.style.fill       = frozenFill;
      ball.style.transition = 'none';
    }
  });

  void document.querySelector('.ball').getBoundingClientRect();
  applyBodyMode(newMode);

  var morphDuration = toStopped ? 400 : MORPH_MS;
  requestAnimationFrame(function() {
    balls.forEach(function(ball, i) {
      if (toStopped) {
        ball.style.transition = 'opacity 400ms cubic-bezier(.4,.0,.2,1)';
        ball.style.opacity    = '0';
      } else if (fromStopped) {
        ball.style.transition = 'opacity 500ms cubic-bezier(.4,.0,.2,1)';
        ball.style.opacity    = String(buildTargetOpacity(newMode));
      } else {
        ball.style.transition =
          'transform ' + MORPH_MS + 'ms cubic-bezier(.4,.0,.2,1),' +
          'fill '      + MORPH_MS + 'ms ease,' +
          'opacity 300ms ease';
        ball.style.transform = buildTargetTransform(newMode, i);
        ball.style.fill      = buildTargetFill(newMode, i);
        ball.style.opacity   = String(buildTargetOpacity(newMode));
      }
    });
  });

  setTimeout(function() {
    balls.forEach(function(ball) {
      ball.style.animation  = '';
      ball.style.transform  = '';
      ball.style.fill       = '';
      ball.style.transition = '';
      ball.style.opacity    = '';
      ball.style.visibility = '';
    });
    transitioning = false;
    if (pendingMode !== null) {
      var next = pendingMode;
      pendingMode = null;
      showMode(next);
    }
  }, morphDuration + 20);
}

function signed(p) {
  var r = Math.abs(p).toFixed(1);
  return (r === '0.0' ? '' : p > 0 ? '+' : '\u2212') + r;
}

function render() {
  var phase = phaseAt(now);
  var p     = powerAt(now);
  var block = stopped ? 0 : p;
  var gen   = DEMAND + p;
  var mwh   = storedAt(now);
  var soc   = mwh / BLOCK_MWH * 100;
  var short = stopped && p < -0.05;

  var hour  = Math.floor(now % 24);
  var stamp = 'DAY ' + (Math.floor(Math.min(now, HOURS - 0.01) / 24) + 1) + ' · ' + (hour < 10 ? '0' : '') + hour + ':00';
  document.querySelectorAll('.js-time').forEach(function(n) { n.textContent = stamp; });
  document.querySelectorAll('.js-range').forEach(function(n) {
    n.value = now;
    n.setAttribute('aria-valuetext', stamp + ', ' + phase.id + ', Block 04 ' + signed(block) + ' megawatts');
  });
  $('playhead').setAttribute('transform', 'translate(' + cx(now) + ' 0)');
  $('play-dot').setAttribute('cy', cy(gen));
  PHASES.forEach(function(q) {
    document.querySelectorAll('.js-' + q.id).forEach(function(b) {
      b.classList.toggle('active', q === phase);
      b.setAttribute('aria-pressed', q === phase ? 'true' : 'false');
    });
  });

  $('out-gen').textContent    = gen.toFixed(1) + ' MW';
  $('out-block').textContent  = signed(block) + ' MW';
  $('out-demand').textContent = short ? gen.toFixed(1) + ' of 7.0 MW' : '7.0 MW';
  $('out-demand-label').textContent = short ? 'Demand unmet' : 'Demand met';

  $('power-sign').textContent = signed(block).replace(/[0-9.]/g, '');
  $('power-value').textContent = Math.abs(block).toFixed(1);
  $('available-energy').textContent = Math.round(mwh);
  $('soc-value').textContent = Math.round(soc);
  $('cell-fill').setAttribute('width', (soc / 100 * 400).toFixed(2));
  $('os-reserve').textContent = Math.round(mwh / BLOCK_MW) + ' HR';

  var iron = Math.round(soc);
  paintIron(soc);
  $('chem-bar-iron').style.width = iron + '%';
  $('out-iron').textContent = 'IRON ' + iron + '%';
  $('out-rust').textContent = 'RUST ' + (100 - iron) + '%';

  showMode(stopped ? 'stopped' : phase.mode);
}

function showMode(m) {
  if (transitioning) { pendingMode = m; return; }
  if (m === mode) return;
  var from = mode;
  mode = m;
  $('status-label').textContent     = STATUS[m];
  $('flow-caption').textContent     = FLOW_TEXT[m];
  $('out-reaction').textContent     = REACTION[m];
  $('electron-dir-lbl').textContent = ELECTRONS[m];
  $('pulse-dot').setAttribute('fill', DOT[m]);
  var hl = $('seg-highlight');
  hl.style.opacity = SEG_X[m] === undefined ? '0' : '1';
  if (SEG_X[m] !== undefined) {
    hl.setAttribute('x', SEG_X[m]);
    hl.setAttribute('fill', SEG_FILL[m]);
  }
  document.querySelectorAll('.seg-btn').forEach(function(b, i) {
    b.setAttribute('aria-checked', ['charge', 'standby', 'discharge'][i] === m ? 'true' : 'false');
  });
  if (from === null) { applyBodyMode(m); return; }
  transitioning = true;
  transitionBalls(m, from);
}

/* ===========================================================
   CONTROLS
   The chart, the slim bar and the console all move the same clock.
   Stop is the one operator action: it opens the contactor.
=========================================================== */
function goTo(t) { now = Math.max(0, Math.min(HOURS, t)); stopped = false; render(); }
function goToPhase(id) {
  held = true;
  var p = PHASES.filter(function(q) { return q.id === id; })[0];
  setPlaying(false);
  goTo(p.from + (p.to - p.from) * 0.3);
}
function setMode(m) {
  held = true;
  setPlaying(false);
  if (m === 'stopped') { stopped = true; render(); return; }
  if (phaseAt(now).mode === m) { goTo(now); return; }
  goToPhase({ charge: 'surplus', standby: 'hold', discharge: 'lull' }[m]);
}
function keyMode(ev, m) {
  if (ev.key === ' ' || ev.key === 'Enter') { ev.preventDefault(); setMode(m); }
}
var lastFrame = 0;
function setPlaying(on) {
  if (on === playing) return;
  playing = on;
  document.querySelectorAll('.js-play').forEach(function(b) { b.textContent = on ? 'Pause' : 'Play'; });
  if (!on) return;
  if (now >= HOURS) now = 0;
  stopped = false;
  lastFrame = performance.now();
  requestAnimationFrame(tick);
}
function tick(ts) {
  if (!playing) return;
  now = Math.min(HOURS, now + Math.max(0, Math.min(100, ts - lastFrame)) / 1000 * 5);
  lastFrame = ts;
  render();
  if (now >= HOURS) now = 0;   /* loops, like the videos on this page */
  requestAnimationFrame(tick);
}
document.querySelectorAll('.js-range').forEach(function(n) {
  n.addEventListener('input', function() { held = true; setPlaying(false); goTo(parseFloat(n.value)); });
});
document.querySelectorAll('.js-play').forEach(function(b) {
  b.addEventListener('click', function() { held = playing; setPlaying(!playing); });
});

/* ===========================================================
   START
   Plays while a driven tile is on screen, until the visitor takes over.
=========================================================== */
var held = matchMedia('(prefers-reduced-motion: reduce)').matches;
drawChart();
buildIsoIronCells();
render();
new ResizeObserver(function() {
  if (Math.round($('week-chart').parentNode.clientWidth) !== CW) { drawChart(); render(); }
}).observe($('week-chart').parentNode);

var watcher = new IntersectionObserver(function(entries) {
  entries.forEach(function(e) { e.target.classList.toggle('off', !e.isIntersecting); });
  var visible = document.querySelector('.fs-tile[data-clock]:not(.off)');
  if (!visible) setPlaying(false);
  else if (!held && !stopped) setPlaying(true);
}, { rootMargin: '60px 0px' });
document.querySelectorAll('.fs-tile').forEach(function(n) { watcher.observe(n); });

/* used by the buttons in the markup */
window.formSystem = { goToPhase: goToPhase, setMode: setMode, keyMode: keyMode };
})();
