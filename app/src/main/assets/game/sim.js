// Runner rules. Pure and deterministic: no DOM, no clock, no rendering. The host feeds frame deltas.
(function (root) {
  'use strict';

  var STEP_MS = 10;
  var RUN_MS = 60000;
  var LANE_MS = 150;
  var POSE_MS = 650;
  var INVULNERABLE_MS = 1200;
  var MAX_HITS = 3;
  var MAX_STARS = 20;
  // Score: a row passed safely earns points, a jump or slide over its obstacle earns more, and every
  // COMBO_ROWS clean rows in a row raise the multiplier (up to MAX_MULTIPLIER). A hit resets it.
  var POINTS = { row: 10, trick: 25, star: 50, finish: 500, heart: 250 };
  var COMBO_ROWS = 6;
  var MAX_MULTIPLIER = 5;
  var DIFFICULTY = {
    easy: { warningMs: 1800, rowIntervalMs: 1400 },
    normal: { warningMs: 1400, rowIntervalMs: 1000 }
  };
  // Authored rows. Every row leaves a lane open; spacing lets the runner cross both lanes between rows.
  var PATTERNS = [
    [null, 'log', 'rock'],
    ['branch', null, 'log'],
    ['rock', 'branch', null],
    [null, 'rock', 'branch'],
    ['log', null, 'rock'],
    ['branch', 'log', null],
    [null, 'log', null],
    ['rock', null, null]
  ];

  function hashSeed(seed) {
    var text = String(seed), h = 2166136261;
    for (var i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }

  function random(seed) {
    var a = hashSeed(seed);
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // The first five seconds and the last three are clear of obstacles.
  function generateRows(seed, difficultyName) {
    var difficulty = DIFFICULTY[difficultyName];
    var next = random(seed);
    var rows = [];
    var contact = 5000 + difficulty.warningMs;
    while (contact <= 57000) {
      var lanes = PATTERNS[Math.floor(next() * PATTERNS.length)];
      var open = [];
      for (var i = 0; i < 3; i++) if (lanes[i] === null) open.push(i);
      var pick = open[Math.floor(next() * open.length)];
      rows.push({ contactMs: contact, lanes: lanes, starLane: rows.length < MAX_STARS ? pick : null });
      contact += difficulty.rowIntervalMs;
    }
    return rows;
  }

  // One single-pointer gesture, in density-independent pixels, maps to at most one action.
  function swipe(dx, dy) {
    if (!isFinite(dx) || !isFinite(dy)) return null;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return null;
    if (Math.abs(dx) > Math.abs(dy)) return dx < 0 ? 'left' : 'right';
    return dy < 0 ? 'jump' : 'slide';
  }

  function Simulation(seed, difficultyName) {
    this.difficulty = DIFFICULTY[difficultyName];
    this.rows = generateRows(seed, difficultyName);
    this.elapsedMs = 0;       // game clock: only this decides obstacles, stars and the finish
    this.runMs = 0;           // every running tick, including held ones; drives scrolling and animation
    this.holdClock = false;   // tutorial: the runner moves but the game clock waits
    this.lane = 1;
    this.previousLane = 1;
    this.pose = 'run';
    this.collisions = 0;
    this.stars = 0;
    this.score = 0;
    this.streak = 0;          // rows passed safely since the last hit
    this.tricks = 0;          // obstacles cleared with a jump or a slide
    this.topMultiplier = 1;
    this.status = 'running';
    this.countdownMs = 0;
    this.laneRemaining = 0;
    this.poseRemaining = 0;
    this.invulnerableRemaining = 0;
    this.events = [];         // drained by the renderer for effects; never read by the rules
    this.accumulator = 0;
    this.nextRow = 0;
  }

  Simulation.prototype.laneProgress = function () { return 1 - this.laneRemaining / LANE_MS; };
  Simulation.prototype.multiplier = function () { return Math.min(MAX_MULTIPLIER, 1 + Math.floor(this.streak / COMBO_ROWS)); };

  Simulation.prototype.earn = function (kind, lane) {
    var points = POINTS[kind] * this.multiplier();
    this.score += points;
    this.events.push({ type: 'points', kind: kind, points: points, lane: lane });
  };

  Simulation.prototype.act = function (action) {
    if (this.status !== 'running') return false;
    if (action === 'left' || action === 'right') {
      if (this.laneRemaining !== 0) return false;
      var target = Math.min(2, Math.max(0, this.lane + (action === 'left' ? -1 : 1)));
      if (target === this.lane) return false;
      this.previousLane = this.lane; this.lane = target; this.laneRemaining = LANE_MS;
      this.events.push({ type: 'lane', dir: action });
      return true;
    }
    if (action === 'jump' || action === 'slide') {
      if (this.poseRemaining !== 0) return false;
      this.pose = action; this.poseRemaining = POSE_MS;
      this.events.push({ type: action });
      return true;
    }
    return false;
  };

  Simulation.prototype.pause = function () {
    if (this.status === 'running' || this.status === 'countdown') { this.status = 'paused'; this.accumulator = 0; }
  };

  Simulation.prototype.resume = function () {
    if (this.status === 'paused') { this.status = 'countdown'; this.countdownMs = 3000; }
  };

  // Frame lag is clamped so a stalled frame can never skip the runner into an obstacle.
  Simulation.prototype.advance = function (frameMs) {
    if (!(frameMs >= 0)) throw new Error('frameMs must not be negative');
    if (this.status === 'paused' || this.status === 'won' || this.status === 'lost') return;
    this.accumulator += Math.min(frameMs, 250);
    while (this.accumulator >= STEP_MS && (this.status === 'running' || this.status === 'countdown')) {
      this.accumulator -= STEP_MS;
      if (this.status === 'countdown') {
        this.countdownMs -= STEP_MS;
        if (this.countdownMs <= 0) { this.countdownMs = 0; this.status = 'running'; }
      } else this.tick();
    }
  };

  Simulation.prototype.tick = function () {
    this.runMs += STEP_MS;
    this.laneRemaining = Math.max(0, this.laneRemaining - STEP_MS);
    if (this.poseRemaining > 0) {
      this.poseRemaining = Math.max(0, this.poseRemaining - STEP_MS);
      if (this.poseRemaining === 0) { this.events.push({ type: 'land', from: this.pose }); this.pose = 'run'; }
    }
    this.invulnerableRemaining = Math.max(0, this.invulnerableRemaining - STEP_MS);
    if (this.holdClock) return;
    this.elapsedMs += STEP_MS;
    // The finish wins over a collision on the same tick.
    if (this.elapsedMs >= RUN_MS) {
      this.status = 'won';
      this.score += POINTS.finish + POINTS.heart * (MAX_HITS - this.collisions);
      this.events.push({ type: 'won' });
      return;
    }
    while (this.nextRow < this.rows.length && this.rows[this.nextRow].contactMs <= this.elapsedMs) {
      var row = this.rows[this.nextRow++];
      if (row.starLane === this.lane) { this.stars++; row.starTaken = true; this.events.push({ type: 'star', lane: this.lane }); this.earn('star', this.lane); }
      var obstacle = row.lanes[this.lane];
      var trick = (obstacle === 'log' && this.pose === 'jump') || (obstacle === 'branch' && this.pose === 'slide');
      if (obstacle === null || trick) {
        if (trick) this.tricks++;
        this.earn(trick ? 'trick' : 'row', this.lane);
        var before = this.multiplier();
        this.streak++;
        if (this.multiplier() > before) {
          this.topMultiplier = Math.max(this.topMultiplier, this.multiplier());
          this.events.push({ type: 'combo', multiplier: this.multiplier() });
        }
      } else if (this.invulnerableRemaining === 0) {
        this.collisions++;
        this.streak = 0;
        this.invulnerableRemaining = INVULNERABLE_MS;
        row.hitLane = this.lane;
        this.events.push({ type: 'hit', obstacle: obstacle });
        if (this.collisions >= MAX_HITS) { this.status = 'lost'; this.events.push({ type: 'lost' }); return; }
      }
    }
  };

  var api = {
    STEP_MS: STEP_MS, RUN_MS: RUN_MS, LANE_MS: LANE_MS, POSE_MS: POSE_MS, INVULNERABLE_MS: INVULNERABLE_MS,
    MAX_HITS: MAX_HITS, MAX_STARS: MAX_STARS, DIFFICULTY: DIFFICULTY, POINTS: POINTS, COMBO_ROWS: COMBO_ROWS, MAX_MULTIPLIER: MAX_MULTIPLIER,
    generateRows: generateRows, swipe: swipe, Simulation: Simulation
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Sim = api;
})(this);
