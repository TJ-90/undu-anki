// Boot: read the configuration from the Android host (or the address bar in a browser), start one scene.
(function () {
  'use strict';
  var q = new URLSearchParams(location.search), native = typeof window.Host !== 'undefined';
  var config = native ? JSON.parse(window.Host.config()) : {
    scene: q.get('scene') || 'runner', mode: q.get('mode') || 'practice', seed: q.get('seed') || '12',
    difficulty: q.get('difficulty') || 'easy', buttons: q.get('buttons') !== '0', sound: q.get('sound') === '1',
    reducedMotion: q.get('reduced') === '1', demo: q.get('demo') === '1', title: q.get('title') || 'My island'
  };
  // Screenshot and demo controls, only reachable from a browser address bar.
  if (!native) {
    if (q.has('freezeAt')) config.freezeAt = +q.get('freezeAt');
    if (q.has('freezeEnd')) config.freezeEnd = +q.get('freezeEnd');
    if (q.has('autopilot')) config.autopilot = q.get('autopilot');
  }

  // Browser stand-in for the Android host, so the game can be played and checked on a desktop.
  var mock = (function () {
    var best = +(q.get('best') || 0);
    var state = { stars: 85, rescued: true, owned: ['flowers', 'palm_tree', 'lantern'], placements: { '2': 'palm_tree', '4': 'flowers' } };
    try { if (q.get('state')) state = JSON.parse(q.get('state')); } catch (e) { /* keep the default */ }
    var catalog = [['flowers', 'Flowers', 10], ['lantern', 'Lantern', 15], ['beach_ball', 'Beach ball', 20], ['palm_tree', 'Palm tree', 25], ['hammock', 'Hammock', 30], ['treehouse', 'Treehouse', 50]]
      .map(function (c) { return { id: c[0], label: c[1], price: c[2] }; });
    function price(id) { return catalog.filter(function (c) { return c.id === id; })[0].price; }
    return {
      runFinished: function (won, stars) { return JSON.stringify({ settled: won && config.mode === 'mission', reward: 10 + Math.min(20, stars), rescued: true }); },
      retry: function () { location.reload(); }, home: function () { location.reload(); }, island: function () { location.search = '?scene=island'; },
      haptic: function () {}, ready: function () {},
      bestScore: function () { return best; }, recordScore: function (score) { best = Math.max(best, score); },
      islandState: function () { return JSON.stringify({ stars: state.stars, rescued: state.rescued, owned: state.owned, placements: state.placements, catalog: catalog }); },
      buy: function (id) { if (state.owned.indexOf(id) >= 0 || state.stars < price(id)) return false; state.stars -= price(id); state.owned.push(id); return true; },
      place: function (id, slot) {
        if (state.owned.indexOf(id) < 0 || state.placements[slot]) return false;
        Object.keys(state.placements).forEach(function (s) { if (state.placements[s] === id) delete state.placements[s]; });
        state.placements[slot] = id; return true;
      },
      unplace: function (slot) { if (!state.placements[slot]) return false; delete state.placements[slot]; return true; }
    };
  })();
  var raw = native ? window.Host : mock;
  var host = {
    runFinished: function (won, stars) { return JSON.parse(raw.runFinished(won, stars)); },
    retry: function () { raw.retry(); }, home: function () { raw.home(); }, island: function () { raw.island(); },
    haptic: function (kind) { raw.haptic(kind); },
    // null when the host keeps no score (older app builds): the page then shows no best and claims no record.
    best: function () {
      if (typeof raw.bestScore !== 'function') return null;
      try { var n = +raw.bestScore(); return isFinite(n) && n >= 0 ? n : null; } catch (e) { return null; }
    },
    recordScore: function (score) { if (typeof raw.recordScore === 'function') raw.recordScore(score); },
    islandState: function () { return JSON.parse(raw.islandState()); },
    buy: function (id) { return raw.buy(id); }, place: function (id, slot) { return raw.place(id, slot); }, unplace: function (slot) { return raw.unplace(slot); }
  };

  Sfx.setEnabled(config.sound);
  // Anything that stops the scene from starting is reported to the host instead of leaving a blank page.
  var scene;
  try {
    var renderer = new G3.Renderer(document.getElementById('view'));
    var app = { renderer: renderer, meshes: Models.build(renderer), config: config, host: host };
    if (config.scene === 'runner') { document.getElementById('hud').hidden = false; scene = Runner.create(app); }
    else scene = Island.create(app);
  } catch (e) {
    // The home screen backdrop fails quietly: the menu below it still works.
    document.getElementById('fallback').hidden = config.scene === 'backdrop';
    document.getElementById('hud').hidden = true;
    document.getElementById('fallbackHome').addEventListener('click', function () { raw.home(); });
    raw.ready(false, String((e && e.message) || e) + ' | ' + navigator.userAgent);
    return;
  }

  var last = 0;
  function tick(now) {
    requestAnimationFrame(tick);   // first, so one bad frame cannot stop the loop
    var dt = last ? Math.min(250, now - last) : 16;
    last = now;
    scene.frame(dt);
  }
  requestAnimationFrame(tick);
  document.addEventListener('visibilitychange', function () { if (document.hidden) { last = 0; if (scene.pause) scene.pause(); } });
  window.Game = { pause: function () { last = 0; if (scene.pause) scene.pause(); } };
  raw.ready(true, '');
})();
