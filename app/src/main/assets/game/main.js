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

  // Browser stand-in for the Android host, so the game can be played and checked on a desktop. The save rides in
  // the address bar, so it survives going from scene to scene.
  var mock = native ? null : (function () {
    var best = +(q.get('best') || 0), save = HostRules.fresh();
    Object.assign(save, { stars: 85, owned: ['classic', 'flowers', 'palm_tree', 'lantern'], rescued: ['jungle'] });
    save.placements.jungle = { 2: 'palm_tree', 4: 'flowers' };
    try { if (q.get('state')) save = JSON.parse(q.get('state')); } catch (e) { /* keep the default */ }
    // Screenshot shortcuts: stand on an island or wear an outfit without earning it first.
    if (q.get('island')) { save.unlocked.push(q.get('island')); HostRules.travel(save, q.get('island')); }
    if (q.get('outfit')) { save.owned.push(q.get('outfit')); HostRules.wear(save, q.get('outfit')); }
    function go(scene) {
      q.set('scene', scene); q.set('best', best); q.set('state', JSON.stringify(save)); q.delete('island'); q.delete('outfit');
      location.search = '?' + q;
    }
    function rule(name) { return function (a, b) { return HostRules[name](save, a, b); }; }
    return {
      runFinished: function (won, stars) { return JSON.stringify(HostRules.settle(save, won, stars, config.mode === 'mission')); },
      retry: function () { go('runner'); }, home: function () { go(config.scene); }, island: function () { go('island'); },
      haptic: function () {}, ready: function () {},
      bestScore: function () { return best; }, recordScore: function (score) { best = Math.max(best, score); },
      islandState: function () { return JSON.stringify(HostRules.view(save)); },
      buy: rule('buy'), place: rule('place'), unplace: rule('unplace'), wear: rule('wear'),
      travel: function (id) { if (!HostRules.travel(save, id)) return false; go('island'); return true; }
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
    // Outfits and further islands are offered only by a host that can also change them; otherwise the island
    // screen would sell an outfit it cannot put on.
    islandState: function () {
      var state = JSON.parse(raw.islandState());
      if (typeof raw.wear !== 'function') delete state.outfits;
      if (typeof raw.travel !== 'function') delete state.islands;
      return state;
    },
    buy: function (id) { return raw.buy(id); }, place: function (id, slot) { return raw.place(id, slot); }, unplace: function (slot) { return raw.unplace(slot); },
    wear: function (id) { return raw.wear(id); }, travel: function (id) { return raw.travel(id); }
  };
  // Which island she is on and what she wears. Every scene is dressed from the save; a host that cannot
  // answer gets the first island and the first outfit.
  function look() { try { return host.islandState() || {}; } catch (e) { return {}; } }

  Sfx.setEnabled(config.sound);
  // Anything that stops the scene from starting is reported to the host instead of leaving a blank page.
  var scene;
  try {
    var renderer = new G3.Renderer(document.getElementById('view'));
    var now = look(), world = Models.world(now.current);
    var app = { renderer: renderer, meshes: Models.build(renderer, world.id), world: world, outfit: now.outfit, config: config, host: host };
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
