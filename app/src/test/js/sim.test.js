// Runner rules. Run with: node --test app/src/test/js/
const test = require('node:test');
const assert = require('node:assert/strict');
const Sim = require('../../main/assets/game/sim.js');

const advance = (sim, ms) => { for (let i = 0; i < ms / 10; i++) sim.advance(10); };
const seedWhere = (difficulty, accept) => {
  for (let seed = 0; seed < 20000; seed++) if (accept(Sim.generateRows(seed, difficulty))) return seed;
  throw new Error('no seed matched');
};

test('a swipe needs 24dp on its dominant axis and maps to one action', () => {
  assert.equal(Sim.swipe(23, 0), null);
  assert.equal(Sim.swipe(0, -24), 'jump');
  assert.equal(Sim.swipe(0, 30), 'slide');
  assert.equal(Sim.swipe(25, 2), 'right');
  assert.equal(Sim.swipe(-25, 2), 'left');
  assert.equal(Sim.swipe(NaN, 50), null);
});

test('lane changes wait for the current one and stop at the outer lanes', () => {
  const sim = new Sim.Simulation(1, 'easy');
  sim.act('left'); sim.act('right');
  assert.equal(sim.lane, 0);
  advance(sim, 150); sim.act('left');
  assert.equal(sim.lane, 0);
  sim.act('right'); advance(sim, 150); sim.act('right'); advance(sim, 150); sim.act('right');
  assert.equal(sim.lane, 2);
});

test('jump and slide never overlap, and lane changes stay available during either', () => {
  const sim = new Sim.Simulation(1, 'easy');
  sim.act('jump'); sim.act('slide');
  assert.equal(sim.pose, 'jump');
  sim.act('left');
  assert.equal(sim.lane, 0);
  advance(sim, 650);
  assert.equal(sim.pose, 'run');
  sim.act('slide');
  assert.equal(sim.pose, 'slide');
});

test('pause and the three-second countdown use no play time', () => {
  const sim = new Sim.Simulation(2, 'easy');
  advance(sim, 1000); sim.pause(); advance(sim, 5000);
  assert.equal(sim.elapsedMs, 1000);
  sim.resume(); advance(sim, 3000);
  assert.equal(sim.elapsedMs, 1000);
  assert.equal(sim.status, 'running');
  advance(sim, 10);
  assert.equal(sim.elapsedMs, 1010);
});

test('the tutorial hold lets the runner move without advancing the game clock', () => {
  const sim = new Sim.Simulation(3, 'easy');
  sim.holdClock = true;
  sim.act('jump'); advance(sim, 20000);
  assert.equal(sim.elapsedMs, 0);
  assert.equal(sim.pose, 'run');
  assert.equal(sim.collisions, 0);
  sim.holdClock = false; advance(sim, 100);
  assert.equal(sim.elapsedMs, 100);
});

test('a safe path wins at 60 seconds and the same seed and inputs repeat exactly', () => {
  const run = () => {
    const sim = new Sim.Simulation(12, 'normal');
    for (const row of sim.rows) {
      while (sim.elapsedMs < row.contactMs - 400 && sim.status === 'running') sim.advance(10);
      const target = row.lanes.indexOf(null);
      while (sim.lane !== target) { sim.act(sim.lane < target ? 'right' : 'left'); advance(sim, 150); }
      while (sim.elapsedMs < row.contactMs && sim.status === 'running') sim.advance(10);
    }
    while (sim.status === 'running') sim.advance(10);
    return sim;
  };
  const first = run(), second = run();
  assert.equal(first.status, 'won');
  assert.equal(first.elapsedMs, 60000);
  assert.equal(first.collisions, 0);
  assert.ok(first.stars <= 20);
  assert.equal(first.stars, second.stars);
});

test('each obstacle accepts only its own way past', () => {
  for (const obstacle of ['log', 'branch', 'rock']) {
    const seed = seedWhere('easy', rows => rows[0].lanes[1] === obstacle);
    const collisions = action => {
      const sim = new Sim.Simulation(seed, 'easy');
      advance(sim, sim.rows[0].contactMs - 300);
      if (action) sim.act(action);
      advance(sim, 300);
      return sim.collisions;
    };
    assert.equal(collisions(null), 1, obstacle + ' hits a runner who does nothing');
    assert.equal(collisions('jump'), obstacle === 'log' ? 0 : 1, obstacle + ' vs jump');
    assert.equal(collisions('slide'), obstacle === 'branch' ? 0 : 1, obstacle + ' vs slide');
  }
});

test('a hit gives 1.2 seconds of safety and the third hit ends the attempt', () => {
  const seed = seedWhere('normal', rows => rows[0].lanes[1] !== null && rows[1].lanes[1] !== null);
  const sim = new Sim.Simulation(seed, 'normal');
  advance(sim, sim.rows[1].contactMs);
  assert.equal(sim.collisions, 1, 'the second row arrives inside the safety window');
  while (sim.status === 'running') sim.advance(10);
  assert.equal(sim.status, 'lost');
  assert.equal(sim.collisions, 3);
});

test('one stalled frame cannot skip more than a quarter second', () => {
  const sim = new Sim.Simulation(1, 'normal');
  sim.advance(10000);
  assert.equal(sim.elapsedMs, 250);
});

test('rows are safe, spaced and repeatable for 100 seeds at each difficulty', () => {
  for (const name of ['easy', 'normal']) for (let seed = 0; seed < 100; seed++) {
    const rows = Sim.generateRows(seed, name), difficulty = Sim.DIFFICULTY[name];
    assert.deepEqual(rows, Sim.generateRows(seed, name));
    assert.ok(rows[0].contactMs - difficulty.warningMs >= 5000, 'clear intro');
    assert.ok(rows[rows.length - 1].contactMs <= 57000, 'clear finish');
    assert.ok(rows.filter(r => r.starLane !== null).length <= 20);
    rows.forEach((row, i) => {
      assert.equal(row.lanes.length, 3);
      assert.ok(row.lanes.includes(null), 'an open lane');
      if (row.starLane !== null) assert.equal(row.lanes[row.starLane], null, 'stars sit in open lanes');
      if (i > 0) assert.ok(row.contactMs - rows[i - 1].contactMs >= difficulty.rowIntervalMs);
    });
  }
});

test('long ticket seeds are accepted as text', () => {
  const a = Sim.generateRows('1733642000123', 'easy'), b = Sim.generateRows('1733642000124', 'easy');
  assert.deepEqual(a, Sim.generateRows('1733642000123', 'easy'));
  assert.notDeepEqual(a, b);
});
