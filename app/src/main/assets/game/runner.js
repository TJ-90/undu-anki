// The jungle run: draws the simulation in 3D and turns touches into runner actions. Rules live in sim.js.
var Runner = (function () {
  'use strict';
  var M = G3.M, rgb = G3.rgb;
  var SPEED = 20;          // world units per second of play
  var LANE = 1.6, LOOP = 96, CHUNK = 8, VIEW_AHEAD_MS = 5000, ARCH_GAP = 1.5;
  // How each island's run looks: its light and sky, what lines the track, and what she kicks up.
  // scenery rows: mesh, the share of roadside spots it fills up to (cumulative), shadow size.
  var LOOKS = {
    // Late afternoon: warm low sun, cool shade, a deep sky fading to a hot horizon.
    jungle: {
      env: {
        skyTop: rgb(0x1747C9), skyBottom: rgb(0xFFC27A), fog: rgb(0xF4C48C), glow: [1, 0.62, 0.3], sunAt: [0.74, 0.7],
        sunDir: [0.62, 0.5, 0.6], sun: [0.66, 0.5, 0.32], ambientSky: [0.4, 0.48, 0.68], ambientGround: [0.36, 0.33, 0.3],
        fogNear: 40, fogFar: 96, curve: [0, 0.0016, 8]
      },
      cloud: { far: true, mul: [1, 0.86, 0.8], add: [0.3, 0.2, 0.16] }, haze: { far: true, mul: [0.5, 0.45, 0.6], add: [0.42, 0.34, 0.42] },
      scenery: [['tree', 0.28, 1.0], ['palm', 0.52, 0.7], ['bush', 0.72, 0.55], ['flowers', 0.86, 0.55], ['stone', 0.95, 0.55], ['torch', 1, 0.55]],
      far: ['tree', 'palm'], dust: [rgb(0xF3D494), rgb(0xE8C987)], debris: [rgb(0x9AA5B1), rgb(0xA8703F), rgb(0x7ED957)]
    },
    // Polar dusk: a violet sky over a green horizon, a cold moon, snow falling.
    snow: {
      env: {
        skyTop: rgb(0x1B1464), skyBottom: rgb(0x5CE0C4), fog: rgb(0xA6E6DE), glow: [0.8, 0.92, 1], sunAt: [0.24, 0.8],
        sunDir: [-0.5, 0.62, 0.6], sun: [0.46, 0.5, 0.62], ambientSky: [0.5, 0.56, 0.78], ambientGround: [0.34, 0.38, 0.52],
        fogNear: 40, fogFar: 96, curve: [0, 0.0016, 8]
      },
      cloud: { far: true, mul: [0.7, 0.8, 1], add: [0.16, 0.24, 0.36] }, haze: { far: true, mul: [0.5, 0.5, 0.8], add: [0.26, 0.4, 0.5] },
      scenery: [['pine', 0.42, 0.9], ['bush', 0.62, 0.55], ['crystals', 0.78, 0.5], ['stone', 0.92, 0.55], ['torch', 1, 0.55]],
      far: ['pine'], dust: [rgb(0xFFFFFF), rgb(0xDCE8F8)], debris: [rgb(0xB4C2D8), rgb(0xA8703F), rgb(0xFFFFFF)], snowfall: true
    }
  };
  var GOLD = [rgb(0xFFD23F), rgb(0xFFF1A8), rgb(0xFFB703)], FLAKES = [rgb(0xFFFFFF)];
  var CONFETTI = [rgb(0xFF6B6B), rgb(0xFFD23F), rgb(0x4DABF7), rgb(0x7ED957), rgb(0xB388EB), rgb(0xFF7EB6)];
  var CLOUDS = [[-70, 30, -210, 1, 6], [10, 46, -240, 0.6, 8], [64, 24, -190, 1.3, 5], [-18, 17, -170, 0.9, 4], [100, 40, -260, 0.5, 8], [-110, 38, -250, 0.7, 7]];
  var SHADOW = { log: [0.95, 0.5], branch: [1.0, 0.3], rock: [0.95, 0.75] };

  function ease(t) { t = Math.min(1, Math.max(0, t)); return 1 - Math.pow(1 - t, 3); }
  function lerp(a, b, t) { return a + (b - a) * t; }

  // Roadside props, laid out once from a fixed seed so every run on an island shows the same roadside.
  function scenery(look) {
    var props = [], seed = 7;
    function rnd() { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }
    for (var z = 0; z < LOOP; z += 3.2) for (var side = -1; side <= 1; side += 2) {
      var pick = rnd(), row = look.scenery.filter(function (s) { return pick < s[1]; })[0];
      var near = row[0] === 'torch' ? 4.0 : 4.2 + rnd() * 3.4;
      props.push({ mesh: row[0], x: side * near, z: z + rnd() * 2, rot: rnd() * 6.28, scale: 0.85 + rnd() * 0.5, shadow: row[2] });
      if (rnd() < 0.5) props.push({ mesh: look.far[(rnd() * look.far.length) | 0], x: side * (9.5 + rnd() * 7), z: z + rnd() * 3, rot: rnd() * 6.28, scale: 1.2 + rnd() * 0.9, shadow: 1.1 });
    }
    [[-21, 10], [23, 40], [-24, 66], [20, 88]].forEach(function (h) { props.push({ mesh: 'hill', x: h[0], z: h[1], rot: h[0] > 0 ? 0.3 : -0.2, scale: 1, shadow: 0 }); });
    return props;
  }

  function create(app) {
    var r = app.renderer, meshes = app.meshes, cfg = app.config, host = app.host;
    var look = LOOKS[app.world.id], ENV = look.env, DUST = look.dust, kit = Models.kit(r, app.outfit), animal = Actors[app.world.animal];
    var sim = new Sim.Simulation(cfg.seed, cfg.difficulty);
    var props = scenery(look), particles = new Actors.Particles(200), flakes = new Actors.Particles(110), pose = {};
    var el = {}; ['hud', 'hearts', 'fill', 'dot', 'starCount', 'stars', 'score', 'combo', 'floats', 'banner', 'pauseBtn', 'chip', 'coach', 'center', 'pad', 'sheet', 'vignette'].forEach(function (id) { el[id] = document.getElementById(id); });
    var v = { camX: 0, shake: 0, flashMs: 0, endMs: 0, ended: null, sheetShown: false, dustMs: 0, confettiMs: 0, flakeMs: 0, landMs: 999, result: null, frozen: false, goMs: 0, lastCount: -1 };
    var debug = cfg.freezeAt !== undefined || cfg.freezeEnd !== undefined;
    var practiced = {}, shown = { stars: -1, hits: -1, fill: -1, score: -1, mult: 1 }, best = host.best();

    // ---- heads-up display ---------------------------------------------------------------
    document.body.className = 'scene-runner' + (cfg.buttons ? ' with-pad' : '');
    el.chip.textContent = cfg.mode === 'tutorial' ? 'Tutorial' : cfg.mode === 'practice' ? 'Practice run' : cfg.demo ? 'Demo mission' : 'Mission';
    el.chip.hidden = !el.chip.textContent;
    el.coach.hidden = cfg.mode !== 'tutorial';

    function coach() {
      if (cfg.mode !== 'tutorial') return;
      var steps = [['move', '← →', 'Swipe sideways'], ['jump', '↑', 'Swipe up to jump'], ['slide', '↓', 'Swipe down to slide']];
      el.coach.innerHTML = '';
      if (!sim.holdClock) {
        var done = document.createElement('div'); done.className = 'coach-done'; done.textContent = 'Got it. Now reach the finish.';
        el.coach.appendChild(done);
        setTimeout(function () { el.coach.hidden = true; }, 2600);
        return;
      }
      steps.forEach(function (s) {
        var row = document.createElement('div'); row.className = 'coach-step' + (practiced[s[0]] ? ' ok' : '');
        var key = document.createElement('b'); key.textContent = practiced[s[0]] ? '✓' : s[1];
        var label = document.createElement('span'); label.textContent = s[2];
        row.appendChild(key); row.appendChild(label); el.coach.appendChild(row);
      });
    }

    function add(parent, tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined) n.textContent = text; parent.appendChild(n); return n; }
    function number(n) { return n.toLocaleString('en-US'); }

    // A results or pause card. `run` adds the score, best and stats; `reward` adds the island stars.
    function sheet(title, tone, lines, buttons, run, reward) {
      el.sheet.innerHTML = '';
      var card = add(el.sheet, 'div', 'card ' + tone);
      add(card, 'h1', '', title);
      if (run) {
        var total = add(card, 'div', 'total', '0');
        countUp(total, sim.score);
        if (run.newBest) add(card, 'div', 'ribbon', 'New best!');
        else if (run.best) add(card, 'div', 'best', 'Best ' + number(run.best));
        var stats = add(card, 'div', 'stats');
        [[sim.stars, 'Stars'], [sim.tricks, 'Tricks'], ['x' + sim.topMultiplier, 'Top combo']].forEach(function (s) {
          var box = add(stats, 'div', 'stat'); add(box, 'b', '', String(s[0])); add(box, 'span', '', s[1]);
        });
      }
      if (reward) {
        var big = add(card, 'div', 'reward');
        big.innerHTML = '<svg viewBox="0 0 24 24"><use href="#i-star"/></svg>';
        add(big, 'b', '', '+' + reward + ' island stars');
      }
      lines.forEach(function (text) { add(card, 'p', '', text); });
      buttons.forEach(function (b) {
        var btn = document.createElement('button'); btn.className = 'btn' + (b.primary ? ' primary' : ''); btn.textContent = b.label;
        btn.addEventListener('click', function () { if (card.used) return; card.used = true; Sfx.play('tap'); b.action(); });
        card.appendChild(btn);
      });
      el.sheet.hidden = false;
    }

    function countUp(node, target) {
      if (cfg.reducedMotion || debug) { node.textContent = number(target); return; }
      var start = performance.now();
      (function step(now) {
        var t = Math.min(1, (now - start) / 900);
        node.textContent = number(Math.round(target * ease(t)));
        if (t < 1) requestAnimationFrame(step);
      })(start);
    }

    function showResult() {
      var won = v.ended === 'won', res = v.result || {}, run = v.run, again = { label: 'Run again', primary: !won, action: host.retry }, home = { label: 'Home', primary: false, action: host.home };
      if (!won) return sheet('Wiped out', 'lost', [], [again, home], cfg.mode === 'tutorial' ? null : run);
      if (cfg.mode === 'tutorial') return sheet('Tutorial done', 'calm', ['You know the moves. Real runs keep score.'], [{ label: "Let's go", primary: true, action: host.home }]);
      if (cfg.mode === 'practice') return sheet('Run complete', '', ['Practice runs earn no island stars.'], [{ label: 'Run again', primary: true, action: host.retry }, home], run);
      if (!res.settled) return sheet('Run complete', '', ['No island stars for this run.'], [home], run);
      sheet(cfg.demo ? 'Demo complete' : 'Mission complete', '',
        [res.rescued ? 'You rescued the lost ' + app.world.animal + '.' : 'Supplies delivered to the ' + app.world.animal + '.'],
        [{ label: 'Visit island', primary: true, action: host.island }, home], run, res.reward);
    }

    function pause() {
      if (sim.status !== 'running' && sim.status !== 'countdown') return;
      sim.pause();
      sheet('Paused', 'calm', [], [{ label: 'Resume', primary: true, action: resume }, { label: 'Quit run', primary: false, action: host.home }]);
    }
    function resume() { el.sheet.hidden = true; v.lastCount = -1; sim.resume(); }

    function command(action) {
      Sfx.unlock();
      if (sim.status !== 'running') return;
      var applied = sim.act(action);
      if (sim.holdClock) {
        practiced[action === 'left' || action === 'right' ? 'move' : action] = true;
        if (practiced.move && practiced.jump && practiced.slide) sim.holdClock = false;
        coach();
      }
      if (applied) host.haptic('tick');
    }

    // One command per gesture: the first pointer acts once it has travelled 24dp, others are ignored.
    var touch = null;
    el.hud.addEventListener('pointerdown', function (e) {
      if (e.target.closest('button')) return;
      if (touch === null) touch = { id: e.pointerId, x: e.clientX, y: e.clientY, used: false };
    });
    el.hud.addEventListener('pointermove', function (e) {
      if (!touch || touch.id !== e.pointerId || touch.used) return;
      var action = Sim.swipe(e.clientX - touch.x, e.clientY - touch.y);
      if (action) { touch.used = true; command(action); }
    });
    function lift(e) { if (touch && touch.id === e.pointerId) touch = null; }
    el.hud.addEventListener('pointerup', lift); el.hud.addEventListener('pointercancel', lift);
    Array.prototype.forEach.call(el.pad.querySelectorAll('button'), function (b) {
      b.addEventListener('pointerdown', function (e) { e.preventDefault(); command(b.getAttribute('data-act')); });
    });
    el.pauseBtn.addEventListener('click', pause);
    window.addEventListener('keydown', function (e) {
      var map = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'jump', ArrowDown: 'slide' };
      if (map[e.key]) command(map[e.key]); else if (e.key === 'Escape') pause();
    });

    // ---- effects from simulation events -------------------------------------------------
    function playerX() { return (lerp(sim.previousLane, sim.lane, ease(sim.laneProgress())) - 1) * LANE; }
    function jumpHeight() { if (sim.pose !== 'jump') return 0; var t = 1 - sim.poseRemaining / Sim.POSE_MS; return 4 * t * (1 - t) * 1.35; }

    function drain() {
      for (var i = 0; i < sim.events.length; i++) {
        var e = sim.events[i], x = playerX();
        if (e.type === 'lane') Sfx.play('lane');
        else if (e.type === 'jump') { Sfx.play('jump'); particles.emit(x, 0.1, 0.1, 6, { speed: 1.6, life: 0.4, size: 0.14, colors: DUST, flat: true, drift: 3 }); }
        else if (e.type === 'slide') Sfx.play('slide');
        else if (e.type === 'land') { v.landMs = 0; if (e.from === 'jump') { Sfx.play('land'); particles.emit(x, 0.1, 0, 8, { speed: 2, life: 0.4, size: 0.15, colors: DUST, flat: true, drift: 3 }); } }
        else if (e.type === 'star') {
          Sfx.play('star'); host.haptic('tick');
          particles.emit((e.lane - 1) * LANE, 1.5, -0.4, 9, { speed: 3, up: 2.6, life: 0.5, size: 0.13, colors: GOLD, glow: 0.35, drift: 2 });
          el.stars.classList.remove('pop'); void el.stars.offsetWidth; el.stars.classList.add('pop');
        } else if (e.type === 'points') {
          if (e.kind !== 'row') floatText('+' + e.points, (e.lane - 1) * LANE, e.kind === 'star' ? 1.6 : 1.9, e.kind === 'star' ? '' : 'small');
        } else if (e.type === 'combo') {
          banner('Combo x' + e.multiplier, e.multiplier >= Sim.MAX_MULTIPLIER ? 'Max!' : '');
          Sfx.play('combo');
        } else if (e.type === 'hit') {
          Sfx.play('hit'); host.haptic('bump'); if (!cfg.reducedMotion) { v.flashMs = 180; v.shake = 0.3; }
          particles.emit(x, 0.9, -0.3, 14, { speed: 4, up: 2, life: 0.7, size: 0.18, colors: look.debris, drift: 4 });
          if (!cfg.reducedMotion) { el.vignette.classList.remove('on'); void el.vignette.offsetWidth; el.vignette.classList.add('on'); }
        } else if (e.type === 'won' || e.type === 'lost') {
          v.ended = e.type; v.endMs = 0; Sfx.play(e.type === 'won' ? 'win' : 'lose');
          el.hud.classList.add('ended');
          // Settle at once, so the reward is safe even if the app closes during the celebration.
          v.result = host.runFinished(e.type === 'won', sim.stars);
          v.run = { best: best, newBest: best !== null && cfg.mode !== 'tutorial' && sim.score > best && sim.score > 0 };
          if (v.run.newBest) host.recordScore(sim.score);
        }
      }
      sim.events.length = 0;
    }

    function floatText(text, x, y, cls) {
      var p = r.project(x, y, 0);
      if (!p) return;
      var n = add(el.floats, 'div', 'float ' + (cls || ''), text);
      n.style.left = p[0] + 'px'; n.style.top = p[1] + 'px';
      setTimeout(function () { n.remove(); }, 820);
    }
    function banner(text, small) {
      el.banner.textContent = text;
      if (small) add(el.banner, 'small', '', small);
      el.banner.classList.remove('on'); void el.banner.offsetWidth; el.banner.classList.add('on');
    }

    // Test and demo driver: plays the row ahead correctly, favouring jumps and slides where they work.
    function autopilot() {
      var row = sim.rows[sim.nextRow];
      if (!row || sim.status !== 'running') return;
      var until = row.contactMs - sim.elapsedMs, here = row.lanes[sim.lane];
      if (cfg.autopilot === 'crash') return;
      if (until > 900) return;
      var target = here === null || here === 'log' || here === 'branch' ? sim.lane : (row.starLane !== null ? row.starLane : row.lanes.indexOf(null));
      if (row.starLane !== null && Math.abs(row.starLane - sim.lane) === 1 && until > 500) target = row.starLane;
      if (target !== sim.lane) { sim.act(target < sim.lane ? 'left' : 'right'); return; }
      if (until <= 320 && here === 'log') sim.act('jump');
      if (until <= 320 && here === 'branch') sim.act('slide');
    }

    // ---- drawing --------------------------------------------------------------------------
    function shadow(x, z, sx, sz, alpha) { r.draw(meshes.shadow, M.trs(x, 0.045, z, 0, 0, 0, sx, 1, sz), { alpha: alpha === undefined ? 0.2 : alpha }); }

    function drawWorld(scroll) {
      var offset = scroll % CHUNK;
      for (var k = 0; k < 16; k++) r.draw(meshes.ground, M.trs(0, 0, 16 - k * CHUNK + offset));
      r.draw(meshes.mountain, M.trs(-62, -8, -330, 0, 0.15, 0), look.haze);
      r.draw(meshes.mountain, M.trs(110, -10, -380, 0, -0.5, 0, 0.8), look.haze);
      for (var c = 0; c < CLOUDS.length; c++) {
        var cl = CLOUDS[c], cx = ((cl[0] + sim.runMs * 0.0012 * cl[3] + 130) % 260) - 130;
        r.draw(meshes.cloud, M.trs(cx, cl[1], cl[2], 0, 0, 0, cl[4]), look.cloud);
      }
      for (var i = 0; i < props.length; i++) {
        var p = props[i], z = (((scroll - p.z + 88) % LOOP) + LOOP) % LOOP - 88;
        r.draw(meshes[p.mesh], M.trs(p.x, 0, z, 0, p.rot, 0, p.scale));
        if (p.shadow) shadow(p.x, z, p.shadow * p.scale, p.shadow * p.scale, 0.16);
      }
    }

    // Wind streaks past the runner's shoulders: the speed you feel, not the speed the rules use.
    var STREAKS = [];
    for (var n = 0; n < 12; n++) STREAKS.push([(n % 2 ? 1 : -1) * (2.2 + (n * 0.37) % 1.6), 0.6 + (n * 0.61) % 2.2, n * 4.3]);
    function drawStreaks() {
      if (cfg.reducedMotion || sim.status !== 'running' || sim.holdClock) return;
      for (var i = 0; i < STREAKS.length; i++) {
        var st = STREAKS[i], z = ((sim.runMs / 1000 * SPEED * 2.2 + st[2]) % 52) - 44;
        r.draw(meshes.cube, M.trs(st[0], st[1], z, 0, 0, 0, 0.035, 0.035, 2.4), { mul: [1, 1, 1], add: [0.5, 0.45, 0.35], alpha: 0.32 });
      }
    }

    function drawRows() {
      for (var i = 0; i < sim.rows.length; i++) {
        var row = sim.rows[i], until = row.contactMs - sim.elapsedMs;
        if (until > VIEW_AHEAD_MS) break;
        if (until < -330) continue;
        var z = -until / 1000 * SPEED;
        for (var lane = 0; lane < 3; lane++) {
          var type = row.lanes[lane];
          if (!type) continue;
          var x = (lane - 1) * LANE, bumped = row.hitLane === lane, t = bumped ? Math.min(1, (v.endMs - until) / 350) : 0;
          r.draw(meshes[type], M.trs(x, t * 0.3, z - t * 0.8, -t * 0.9, 0, t * 0.3), bumped ? { add: [0.25 * (1 - t), 0.2 * (1 - t), 0.15 * (1 - t)] } : undefined);
          shadow(x, z, SHADOW[type][0], SHADOW[type][1]);
        }
        if (row.starLane !== null && !row.starTaken) {
          var sx = (row.starLane - 1) * LANE, bob = Math.sin(sim.runMs * 0.005 + i) * 0.1;
          r.draw(meshes.star, M.trs(sx, 1.05 + bob, z, 0, sim.runMs * 0.004 + i, 0, 1.15), { add: [0.16, 0.11, 0] });
          shadow(sx, z, 0.3, 0.3, 0.14);
        }
      }
    }

    function drawFinish() {
      var z = -(Sim.RUN_MS - sim.elapsedMs) / 1000 * SPEED - ARCH_GAP;
      if (z < -92) return;
      r.draw(meshes.finish, M.trs(0, 0, z)); r.draw(meshes.finishLine, M.trs(0, 0, z + 0.6));
      var hop = Math.abs(Math.sin(sim.runMs * 0.008 + v.endMs * 0.008)) * (v.ended === 'won' ? 0.35 : 0.12);
      var join = v.ended === 'won' ? ease(v.endMs / 650) : 0, side = playerX() > 0.5 ? -1.15 : 1.15;
      var px = lerp(2.78, playerX() + side, join), pz = lerp(z + 1.0, 0.25, join);
      animal(r, meshes, M.trs(px, hop + Math.sin(join * Math.PI) * 0.6, pz, 0, Math.PI - 0.3 * (1 - join), Math.sin(v.endMs * 0.01) * 0.1), 0.5 + Math.sin(sim.runMs * 0.012 + v.endMs * 0.012) * 0.5);
      shadow(px, pz, 0.36, 0.3);
    }

    function drawPlayer() {
      var x = playerX(), y = jumpHeight(), root, squash = 1;
      // After a bump the runner blinks slowly (under three times a second); with reduced motion she is tinted instead.
      var safe = sim.invulnerableRemaining > 0 && !v.ended;
      var blink = safe && !cfg.reducedMotion && Math.floor(sim.invulnerableRemaining / 170) % 2 === 1;
      var opts = v.flashMs > 0 ? { add: [0.6, 0.6, 0.6] } : safe && cfg.reducedMotion ? { add: [0.22, 0.22, 0.22] } : undefined;
      shadow(x, 0, 0.42 - y * 0.1, 0.36 - y * 0.09, 0.24 - y * 0.06);
      if (v.ended === 'won') {
        Actors.cheerPose(v.endMs, pose);
        root = M.trs(x, 0, 0, 0, Math.PI * ease(v.endMs / 450), 0);
      } else if (v.ended === 'lost') {
        var fall = ease(v.endMs / 380);
        Actors.idlePose(0, pose); pose.spreadL = 0.55 * fall; pose.spreadR = 0.55 * fall; pose.legL = 1.45 * fall; pose.legR = 1.3 * fall;
        pose.head = Math.sin(v.endMs * 0.006) * 0.12; pose.turn = Math.sin(v.endMs * 0.004) * 0.3;
        root = M.trs(x, -0.44 * fall, 0, -0.22 * fall, Math.PI * fall, 0);
        for (var d = 0; d < 3; d++) {
          var a = v.endMs * 0.006 + d * 2.1;
          r.draw(meshes.star, M.trs(x + Math.cos(a) * 0.55, 1.62 + Math.sin(a * 2) * 0.05, Math.sin(a) * 0.55, 0, a, 0, 0.4 * fall), { add: [0.15, 0.1, 0] });
        }
      } else {
        Actors.runPose(sim.runMs, pose);
        var dir = sim.lane - sim.previousLane, roll = sim.laneRemaining > 0 ? -dir * Math.sin(Math.PI * sim.laneProgress()) * 0.3 : 0, pitch = 0, yaw = 0;
        if (sim.pose === 'jump') {
          var t = 1 - sim.poseRemaining / Sim.POSE_MS;
          pose.legL = 1.05; pose.legR = -0.35; pose.armL = 0; pose.armR = 0; pose.spreadL = 2.3; pose.spreadR = 2.3; pose.lean = -0.05; pose.bob = 0;
          squash = t < 0.15 ? lerp(0.82, 1.12, t / 0.15) : lerp(1.12, 0.96, (t - 0.15) / 0.85);
        } else if (sim.pose === 'slide') {
          var s = 1 - sim.poseRemaining / Sim.POSE_MS, k = Math.min(1, s / 0.16, (1 - s) / 0.16);
          // A head-first dive: from behind, the backpack and trailing legs stay readable.
          pitch = -1.3 * k; y = 0.16 * k; pose.legL = 0.22 * k; pose.legR = -0.18 * k; pose.armL = 2.9 * k; pose.armR = 2.9 * k; pose.spreadL = 0.2; pose.spreadR = 0.2;
          pose.lean = lerp(pose.lean, 0, k); pose.head = lerp(pose.head, 0.95, k); pose.bob = 0;
          if (sim.runMs % 60 === 0) particles.emit(x, 0.1, 0.2, 2, { speed: 1.5, life: 0.35, size: 0.13, colors: DUST, flat: true, drift: 4 });
        } else if (v.landMs < 140) squash = lerp(0.86, 1, v.landMs / 140);
        if (sim.invulnerableRemaining > Sim.INVULNERABLE_MS - 400) pitch += Math.sin((Sim.INVULNERABLE_MS - sim.invulnerableRemaining) * 0.03) * 0.22;
        yaw = -roll * 0.5;
        root = M.trs(x, y, 0, pitch, yaw, roll, 1, squash, 1);
      }
      if (!blink) Actors.explorer(r, kit, root, pose, opts);
    }

    function render() {
      var scroll = sim.runMs / 1000 * SPEED, k = v.ended === 'won' ? ease(v.endMs / 800) : 0;
      var sx = (Math.random() - 0.5) * v.shake, sy = (Math.random() - 0.5) * v.shake;
      var mid = playerX() + (playerX() > 0.5 ? -0.55 : 0.55);
      var eye = [lerp(v.camX * 0.55, mid + 2.1, k) + sx, lerp(4.5, 2.0, k) + sy, lerp(7.6, 5.4, k)];
      var at = [lerp(v.camX * 0.45, mid, k), lerp(0.7, 0.95, k), lerp(-7, 0, k)];
      ENV.curve[0] = cfg.reducedMotion ? 0 : Math.sin(sim.runMs * 0.00021) * 0.0011 * (1 - k);
      r.begin({ eye: eye, at: at, fov: 0.95 }, ENV);
      drawWorld(scroll); drawRows(); drawFinish(); drawPlayer(); drawStreaks();
      particles.draw(r, meshes.cube); flakes.draw(r, meshes.cube);
      r.end();
    }

    function hud() {
      if (shown.stars !== sim.stars) { shown.stars = sim.stars; el.starCount.textContent = sim.stars; }
      if (shown.score !== sim.score) { shown.score = sim.score; el.score.textContent = number(sim.score); }
      var mult = sim.multiplier();
      if (shown.mult !== mult) {
        el.combo.classList.toggle('on', mult > 1);
        if (mult > shown.mult) { el.combo.textContent = 'x' + mult; el.combo.classList.remove('pop'); void el.combo.offsetWidth; el.combo.classList.add('pop'); }
        shown.mult = mult;
      }
      if (shown.hits !== sim.collisions) {
        shown.hits = sim.collisions;
        Array.prototype.forEach.call(el.hearts.children, function (h, i) { h.classList.toggle('lost', i >= Sim.MAX_HITS - sim.collisions); });
      }
      var fill = Math.round(sim.elapsedMs / Sim.RUN_MS * 1000) / 10;
      if (shown.fill !== fill) { shown.fill = fill; el.fill.style.width = fill + '%'; el.dot.style.left = fill + '%'; }
      var count = sim.status === 'countdown' ? Math.ceil(sim.countdownMs / 1000) : 0;
      if (count !== v.lastCount) {
        if (count > 0) { el.center.textContent = count; Sfx.play('tick'); }
        else if (v.lastCount > 0) { el.center.textContent = 'GO!'; Sfx.play('go'); v.goMs = 700; }
        el.center.classList.toggle('go', count === 0);
        el.center.classList.remove('pop'); void el.center.offsetWidth; el.center.classList.add('pop');
        v.lastCount = count;
      }
      el.center.hidden = !(count > 0 || v.goMs > 0);
    }

    function frame(dtMs) {
      if (v.frozen) { render(); return; }
      if (!v.ended) {
        if (cfg.autopilot) for (var t = 0; t < dtMs; t += Sim.STEP_MS) { autopilot(); sim.advance(Math.min(Sim.STEP_MS, dtMs - t)); }
        else sim.advance(dtMs);
        drain();
        if (sim.status === 'running') {
          v.dustMs += dtMs; v.landMs += dtMs;
          if (v.dustMs > 110 && sim.pose === 'run') { v.dustMs = 0; particles.emit(playerX(), 0.08, 0.25, 1, { speed: 0.8, life: 0.3, size: 0.11, colors: DUST, flat: true, drift: 3.5, gravity: 2 }); }
        }
      } else {
        v.endMs += dtMs;
        if (v.ended === 'won' && v.endMs < 2600 && !cfg.reducedMotion) {
          v.confettiMs += dtMs;
          if (v.confettiMs > 55) { v.confettiMs = 0; particles.emit(playerX() + (Math.random() - 0.5) * 4, 3.6, (Math.random() - 0.5) * 3, 4, { speed: 1.2, up: -1, life: 1.6, size: 0.13, colors: CONFETTI, gravity: 3, glow: 0.1 }); }
        }
        if (!v.sheetShown && v.endMs > (v.ended === 'won' ? 1700 : 1150)) { v.sheetShown = true; showResult(); }
      }
      var playing = sim.status === 'running' || v.ended;
      if (playing) particles.update(dtMs / 1000);
      if (look.snowfall && playing && !cfg.reducedMotion) {
        // Snow drifts toward the camera with the ground, so it reads as running through it.
        v.flakeMs += dtMs;
        if (v.flakeMs > 45) { v.flakeMs = 0; flakes.emit(v.camX, 5.5, -16, 2, { spread: 16, speed: 0.6, up: -2.4, life: 2.4, size: 0.09, colors: FLAKES, gravity: 0.6, glow: 0.4, drift: v.ended ? 0 : 9 }); }
        flakes.update(dtMs / 1000);
      }
      v.camX = lerp(v.camX, playerX(), Math.min(1, dtMs * 0.008));
      v.shake = Math.max(0, v.shake - dtMs * 0.0012); v.flashMs = Math.max(0, v.flashMs - dtMs); v.goMs = Math.max(0, v.goMs - dtMs);
      render(); hud();
      if (debug && !v.frozen && ((cfg.freezeAt !== undefined && sim.elapsedMs >= cfg.freezeAt) || (cfg.freezeEnd !== undefined && v.ended && v.endMs >= cfg.freezeEnd))) { v.frozen = true; window.__frozen = true; }
    }

    // ---- start --------------------------------------------------------------------------
    if (cfg.mode === 'tutorial') sim.holdClock = true;
    coach();
    if (debug) {
      // Screenshot driver: skip ahead silently, then play the last moment live so the effects are real.
      var quiet = Sfx.play, skipTo = (cfg.freezeAt !== undefined ? cfg.freezeAt : Sim.RUN_MS) - 700; Sfx.play = function () {};
      while (!sim.holdClock && sim.elapsedMs < skipTo && sim.status === 'running' && !(cfg.autopilot === 'crash' && sim.collisions >= 2)) { autopilot(); sim.advance(Sim.STEP_MS); }
      sim.events.length = 0; Sfx.play = quiet;
    } else if (cfg.mode !== 'tutorial') { sim.pause(); sim.resume(); }

    return { frame: frame, pause: pause };
  }

  return { create: create, WORLDS: Object.keys(LOOKS) };
})();
