// The island: a diorama the child decorates. All purchases and placements are decided by the host.
var Island = (function () {
  'use strict';
  var M = G3.M, rgb = G3.rgb;
  var ENV = {
    skyTop: rgb(0x2FA4FF), skyBottom: rgb(0xD4F5FF), fog: rgb(0xBFEFFB), glow: [1, 0.93, 0.7], sunAt: [0.8, 0.88],
    sunDir: [0.42, 0.8, 0.43], sun: [0.52, 0.5, 0.43], ambientSky: [0.56, 0.6, 0.66], ambientGround: [0.44, 0.47, 0.42],
    fogNear: 40, fogFar: 150, curve: [0, 0, 0]
  };
  var TOP = 0.32;   // height of the lawn
  var SLOTS = [[-3.0, -0.3], [-1.9, 1.9], [0.3, 2.6], [2.3, 0.9], [3.0, -1.3], [1.7, -2.9]];
  var FIT = { flowers: [1.3, 1.4], lantern: [1.05, 1.7], beach_ball: [1, 1.0], palm_tree: [1, 2.9], hammock: [0.72, 1.3], treehouse: [0.74, 3.5] };  // scale, height
  var CLOUD = { far: true, add: [0.34, 0.35, 0.37] };
  var CLOUDS = [[-40, 26, -90, 5], [30, 34, -110, 7], [70, 22, -70, 4], [-80, 30, 40, 6], [50, 28, 80, 5], [-20, 36, 110, 7]];
  var DUST = [rgb(0xE9D8A6), rgb(0xFFFFFF)], GOLD = [rgb(0xFFD23F), rgb(0xFFF1A8), rgb(0xFFB703)];

  function ease(t) { t = Math.min(1, Math.max(0, t)); return 1 - Math.pow(1 - t, 3); }
  function bounce(t) { t = Math.min(1, Math.max(0, t)); var c = 1.9; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); }

  function create(app) {
    var r = app.renderer, meshes = app.meshes, cfg = app.config, host = app.host, canvas = r.canvas;
    var interactive = cfg.scene === 'island';
    var state = host.islandState(), selected = null, appear = {}, clock = 0, angle = 0.55, dragged = false, notice = null, noticeUntil = 0;
    var particles = new Actors.Particles(120), pose = {}, labels = [], cards = {};
    var el = {}; ['island-ui', 'homeBtn', 'island-title', 'wallet', 'walletCount', 'island-msg', 'slot-labels', 'putAway', 'shop'].forEach(function (id) { el[id] = document.getElementById(id); });
    document.body.className = interactive ? 'scene-island' : 'scene-backdrop';

    function item(id) { return state.catalog.filter(function (c) { return c.id === id; })[0]; }
    function slotOf(id) { for (var s = 1; s <= 6; s++) if (state.placements[s] === id) return s; return 0; }

    function camera() {
      var aspect = canvas.clientWidth / Math.max(1, canvas.clientHeight), wide = aspect > 1;
      // Far enough back that the whole island fits the narrow side of the screen.
      var d = wide ? 21 : Math.max(16, 6.5 / (Math.tan(0.5) * aspect)), elev = wide ? 0.62 : 0.74, flat = Math.cos(elev) * d;
      var lookY = interactive && !wide ? -0.07 * d : 0.3;   // leave room for the shop tray
      return { eye: [Math.sin(angle) * flat, Math.sin(elev) * d, Math.cos(angle) * flat], at: [0, lookY, 0], fov: 1.0 };
    }
    function face(x, z, eye) { return Math.atan2(-(eye[0] - x), -(eye[2] - z)); }
    function shadow(x, z, s) { r.draw(meshes.shadow, M.trs(x, TOP + 0.02, z, 0, 0, 0, s, 1, s), { alpha: 0.18 }); }

    function draw(cam) {
      r.begin(cam, ENV);
      for (var c = 0; c < CLOUDS.length; c++) r.draw(meshes.cloud, M.trs(CLOUDS[c][0] + Math.sin(clock * 0.00005 + c) * 8, CLOUDS[c][1], CLOUDS[c][2], 0, c, 0, CLOUDS[c][3]), CLOUD);
      r.draw(meshes.water, M.trs(0, -0.55, 0));
      var swell = Math.sin(clock * 0.0016);
      r.draw(meshes.foam, M.trs(0, -0.53, 0, 0, 0, 0, 6.5 + swell * 0.14, 1, 6.5 + swell * 0.14), { alpha: 0.55 });
      r.draw(meshes.foam, M.trs(0, -0.54, 0, 0, 0, 0, 7.5 - swell * 0.2, 1, 7.5 - swell * 0.2), { alpha: 0.22 });
      for (var w = 0; w < 5; w++) {
        var wa = w * 1.4 + 0.5, wr = 11 + w * 2.3, drift = Math.sin(clock * 0.0004 + w * 2) * 1.5;
        r.draw(meshes.foam, M.trs(Math.sin(wa) * wr + drift, -0.54, Math.cos(wa) * wr, 0, wa, 0, 1.8, 1, 0.22), { alpha: 0.3 });
      }
      r.draw(meshes.island, M.trs(0, 0, 0));
      r.draw(meshes.habitat, M.trs(-0.4, TOP + 0.3, -2.1));
      for (var s = 1; s <= 6; s++) {
        var p = SLOTS[s - 1], id = state.placements[s], open = selected && !id;
        r.draw(meshes.plot, M.trs(p[0], TOP, p[1], 0, 0, 0, open ? 1 + Math.sin(clock * 0.008) * 0.05 : 1), open ? { add: [0.18, 0.16, 0.05] } : undefined);
        if (!id || !meshes['deco_' + id]) continue;
        var k = bounce((clock - (appear[id] || -1e9)) / 480) * FIT[id][0], lifted = selected === id ? 0.18 + Math.sin(clock * 0.008) * 0.06 : 0;
        r.draw(meshes['deco_' + id], M.trs(p[0], TOP + 0.05 + lifted, p[1], 0, s * 0.9, 0, k), selected === id ? { add: [0.12, 0.1, 0.04] } : undefined);
        shadow(p[0], p[1], 0.7);
      }
      if (state.rescued) {
        var a = clock * 0.0007, px = 0.3 + Math.cos(a) * 0.9, pz = 0.3 + Math.sin(a) * 0.7;
        Actors.penguin(r, meshes, M.mul(M.trs(px, TOP + Math.abs(Math.sin(clock * 0.009)) * 0.1, pz, 0, -a + Math.PI, Math.sin(clock * 0.009) * 0.13), M.trs(0, 0, 0, 0, 0, 0, 1.4)), 0.3 + Math.sin(clock * 0.006) * 0.3);
        shadow(px, pz, 0.48);
      }
      Actors.idlePose(clock, pose);
      pose.spreadR = 2.4 + Math.sin(clock * 0.008) * 0.35;   // a friendly wave
      Actors.explorer(r, meshes, M.trs(3.35, TOP, 2.15, 0, face(3.35, 2.15, cam.eye), 0, 1.4), pose);
      shadow(3.35, 2.15, 0.55);
      particles.draw(r, meshes.cube);
      r.end();
    }

    // ---- shop pictures: each decoration drawn once into the canvas and copied out ----------
    function thumbnails() {
      var saved = canvas.style.cssText, out = {};
      canvas.style.cssText = 'position:fixed;left:0;top:0;width:128px;height:128px';
      state.catalog.forEach(function (c) {
        var mesh = meshes['deco_' + c.id];
        if (!mesh) return;
        var h = FIT[c.id][1], d = h * 1.25 + 1.5;
        r.begin({ eye: [d * 0.62, h * 0.55 + d * 0.38, d * 0.86], at: [0, h * 0.46, 0], fov: 0.62 }, ENV);
        r.draw(meshes.plot, M.trs(0, 0, 0, 0, 0, 0, 1.25));
        r.draw(mesh, M.trs(0, 0.05, 0, 0, 0.5, 0));
        r.end();
        out[c.id] = canvas.toDataURL('image/png');
      });
      canvas.style.cssText = saved;
      return out;
    }

    // ---- interface ----------------------------------------------------------------------
    function say(text, ms) { notice = text; noticeUntil = clock + (ms || 2400); refresh(); }
    function refresh() {
      el.walletCount.textContent = state.stars;
      state.catalog.forEach(function (c) {
        var card = cards[c.id]; if (!card) return;
        var owned = state.owned.indexOf(c.id) >= 0, placed = slotOf(c.id) > 0;
        card.root.className = 'item' + (owned ? ' owned' : '') + (placed ? ' placed' : '') + (!owned && state.stars < c.price ? ' poor' : '') + (selected === c.id ? ' selected' : '');
        card.tag.innerHTML = owned ? '' : '<svg viewBox="0 0 24 24"><use href="#i-star"/></svg>';
        card.tag.appendChild(document.createTextNode(owned ? (placed ? 'On island' : 'Place it') : String(c.price)));
      });
      el.putAway.hidden = !(selected && slotOf(selected));
      var text = notice && clock < noticeUntil ? notice
        : selected ? (slotOf(selected) ? 'Tap an empty spot to move it, or put it away.' : 'Tap a spot for your ' + item(selected).label.toLowerCase() + '!')
        : !state.rescued ? 'Rescue the lost penguin!' : state.owned.length ? 'Your penguin is home! Pick a decoration.' : 'Your penguin is home! Earn stars to decorate.';
      el['island-msg'].textContent = text;
    }
    function reload() { state = host.islandState(); refresh(); }

    function choose(id) {
      Sfx.unlock();
      var c = item(id), card = cards[id];
      if (state.owned.indexOf(id) < 0) {
        if (!host.buy(id)) {
          Sfx.play('no'); card.root.classList.remove('shake'); void card.root.offsetWidth; card.root.classList.add('shake');
          var short = c.price - state.stars;
          return say('You need ' + short + ' more star' + (short === 1 ? '' : 's') + ' for the ' + c.label.toLowerCase() + '.');
        }
        Sfx.play('buy'); host.haptic('tick'); selected = id; notice = null;
        el.wallet.classList.remove('pop'); void el.wallet.offsetWidth; el.wallet.classList.add('pop');
        return reload();
      }
      Sfx.play('tap'); selected = selected === id ? null : id; notice = null; refresh();
    }

    function tapSlot(slot) {
      var here = state.placements[slot];
      if (selected && !here) {
        if (host.place(selected, slot)) {
          var p = SLOTS[slot - 1];
          appear[selected] = clock; Sfx.play('place'); host.haptic('tick');
          particles.emit(p[0], TOP + 0.2, p[1], 14, { speed: 2.4, up: 1.5, life: 0.6, size: 0.16, colors: DUST, gravity: 6 });
          particles.emit(p[0], TOP + 1, p[1], 8, { speed: 2, up: 2.5, life: 0.7, size: 0.12, colors: GOLD, glow: 0.3, gravity: 5 });
          selected = null; notice = null;
        }
        return reload();
      }
      if (here) { Sfx.play('tap'); selected = selected === here ? null : here; notice = null; return refresh(); }
      if (!selected) say(state.owned.length ? 'Pick a decoration first.' : 'Earn stars on a mission to buy decorations.');
    }

    if (interactive) {
      el['island-ui'].hidden = false;
      el['island-title'].textContent = cfg.title || 'My island';
      var pictures = thumbnails();
      state.catalog.forEach(function (c) {
        var root = document.createElement('button'), img = document.createElement('img'), name = document.createElement('div'), tag = document.createElement('div');
        root.className = 'item'; img.src = pictures[c.id] || ''; img.alt = ''; name.className = 'name'; name.textContent = c.label; tag.className = 'tag';
        root.appendChild(img); root.appendChild(name); root.appendChild(tag);
        root.addEventListener('click', function () { choose(c.id); });
        el.shop.appendChild(root); cards[c.id] = { root: root, tag: tag };
      });
      for (var s = 1; s <= 6; s++) { var l = document.createElement('div'); l.className = 'slot'; l.textContent = s; el['slot-labels'].appendChild(l); labels.push(l); }
      el.homeBtn.addEventListener('click', function () { Sfx.play('tap'); host.home(); });
      el.putAway.addEventListener('click', function () {
        var slot = slotOf(selected);
        if (slot && host.unplace(slot)) { Sfx.play('tap'); selected = null; notice = null; }
        reload();
      });
      // Drag to turn the island; a still tap picks the nearest spot.
      var down = null;
      canvas.addEventListener('pointerdown', function (e) { down = { id: e.pointerId, x: e.clientX, y: e.clientY, lastX: e.clientX, moved: false }; });
      canvas.addEventListener('pointermove', function (e) {
        if (!down || down.id !== e.pointerId) return;
        if (Math.abs(e.clientX - down.x) > 10) down.moved = true;
        if (down.moved) { angle -= (e.clientX - down.lastX) * 0.008; dragged = true; }
        down.lastX = e.clientX;
      });
      canvas.addEventListener('pointerup', function (e) {
        if (!down || down.id !== e.pointerId) return;
        var tap = !down.moved && Math.abs(e.clientY - down.y) < 12; down = null;
        if (!tap) return;
        var best = 0, bestD = 56;
        for (var s = 1; s <= 6; s++) {
          var p = r.project(SLOTS[s - 1][0], TOP + 0.5, SLOTS[s - 1][1]); if (!p) continue;
          var d = Math.hypot(p[0] - e.clientX, p[1] - e.clientY);
          if (d < bestD) { bestD = d; best = s; }
        }
        if (best) tapSlot(best);
      });
      canvas.addEventListener('pointercancel', function () { down = null; });
      refresh();
    }

    function frame(dtMs) {
      clock += dtMs;
      if (!interactive) angle += dtMs * 0.00011;
      else if (!dragged) angle = 0.55 + Math.sin(clock * 0.00022) * 0.3;
      particles.update(dtMs / 1000);
      draw(camera());
      if (!interactive) return;
      for (var s = 1; s <= 6; s++) {
        var show = selected && !state.placements[s], p = show ? r.project(SLOTS[s - 1][0], TOP + 1.0, SLOTS[s - 1][1]) : null;
        labels[s - 1].classList.toggle('show', !!p);
        if (p) { labels[s - 1].style.left = p[0] + 'px'; labels[s - 1].style.top = p[1] + 'px'; }
      }
      if (notice && clock >= noticeUntil) { notice = null; refresh(); }
    }

    return { frame: frame };
  }

  return { create: create };
})();
