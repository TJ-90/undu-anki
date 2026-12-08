// The island: a diorama the child decorates, with her wardrobe and the way to the other islands.
// Every purchase, placement, outfit change and journey is decided by the host.
var Island = (function () {
  'use strict';
  var M = G3.M, rgb = G3.rgb;
  // Each island's light and sky.
  var LOOKS = {
    jungle: {
      env: {
        skyTop: rgb(0x2FA4FF), skyBottom: rgb(0xD4F5FF), fog: rgb(0xBFEFFB), glow: [1, 0.93, 0.7], sunAt: [0.8, 0.88],
        sunDir: [0.42, 0.8, 0.43], sun: [0.52, 0.5, 0.43], ambientSky: [0.56, 0.6, 0.66], ambientGround: [0.44, 0.47, 0.42],
        fogNear: 40, fogFar: 150, curve: [0, 0, 0]
      },
      cloud: { far: true, add: [0.34, 0.35, 0.37] }
    },
    snow: {
      env: {
        skyTop: rgb(0x1B1464), skyBottom: rgb(0x7FE8D2), fog: rgb(0x8FCBE6), glow: [0.8, 0.92, 1], sunAt: [0.22, 0.86],
        sunDir: [-0.42, 0.8, 0.43], sun: [0.42, 0.46, 0.56], ambientSky: [0.56, 0.62, 0.8], ambientGround: [0.4, 0.44, 0.58],
        fogNear: 40, fogFar: 150, curve: [0, 0, 0]
      },
      cloud: { far: true, mul: [0.7, 0.8, 1], add: [0.2, 0.26, 0.4] }, snowfall: true
    }
  };
  var TOP = 0.32;   // height of the lawn
  var SLOTS = [[-3.0, -0.3], [-1.9, 1.9], [0.3, 2.6], [2.3, 0.9], [3.0, -1.3], [1.7, -2.9]];
  var HER = [3.35, 2.15];   // where the explorer stands
  var CLOUDS = [[-40, 26, -90, 5], [30, 34, -110, 7], [70, 22, -70, 4], [-80, 30, 40, 6], [50, 28, 80, 5], [-20, 36, 110, 7]];
  var DUST = [rgb(0xE9D8A6), rgb(0xFFFFFF)], GOLD = [rgb(0xFFD23F), rgb(0xFFF1A8), rgb(0xFFB703)], FLAKES = [rgb(0xFFFFFF)];
  var CONFETTI = [rgb(0xFF6B6B), rgb(0xFFD23F), rgb(0x4DABF7), rgb(0x7ED957), rgb(0xB388EB), rgb(0xFF7EB6)];
  var TABS = [['deco', 'Decorate'], ['outfits', 'Outfits'], ['islands', 'Islands']];

  function bounce(t) { t = Math.min(1, Math.max(0, t)); var c = 1.9; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); }
  function mix(a, b, k) { return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; }
  function add(parent, tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined) n.textContent = text; parent.appendChild(n); return n; }
  function plural(n, word) { return n + ' ' + word + (n === 1 ? '' : 's'); }

  function create(app) {
    var r = app.renderer, meshes = app.meshes, world = app.world, cfg = app.config, host = app.host, canvas = r.canvas;
    var look = LOOKS[world.id], ENV = look.env, FIT = world.fit, animal = Actors[world.animal];
    var interactive = cfg.scene === 'island';
    var state = host.islandState(), tab = 'deco', selected = null, appear = {}, clock = 0, angle = 0.55, dragged = false, notice = null, noticeUntil = 0;
    var kits = {}, kit = Models.kit(r, state.outfit), zoom = 0, twirl = 0, party = 0, flakeMs = 0, later = 0;
    var particles = new Actors.Particles(160), flakes = new Actors.Particles(50), pose = {}, labels = [], cards = {}, pictures = {};
    var el = {}; ['island-ui', 'homeBtn', 'island-title', 'wallet', 'walletCount', 'island-msg', 'slot-labels', 'putAway', 'tabs', 'shop', 'sheet'].forEach(function (id) { el[id] = document.getElementById(id); });
    document.body.className = interactive ? 'scene-island' : 'scene-backdrop';

    // A host without outfits or further islands leaves them out of its answer; those tabs are then not offered.
    function outfits() { return state.outfits || []; }
    function islands() { return state.islands || []; }
    function find(list, id) { return list.filter(function (c) { return c.id === id; })[0]; }
    function owns(id) { return state.owned.indexOf(id) >= 0; }
    function slotOf(id) { for (var s = 1; s <= 6; s++) if (state.placements[s] === id) return s; return 0; }
    function locked() { return islands().filter(function (i) { return !i.unlocked; })[0]; }
    function before(island) { var list = islands(); for (var n = 1; n < list.length; n++) if (list[n].id === island.id) return list[n - 1]; }

    function camera() {
      var aspect = canvas.clientWidth / Math.max(1, canvas.clientHeight), wide = aspect > 1;
      // Far enough back that the whole island fits the narrow side of the screen.
      var d = wide ? 21 : Math.max(16, 6.5 / (Math.tan(0.5) * aspect)), elev = wide ? 0.62 : 0.74, flat = Math.cos(elev) * d;
      var lookY = interactive && !wide ? -0.07 * d : 0.3;   // leave room for the shop tray
      var eye = [Math.sin(angle) * flat, Math.sin(elev) * d, Math.cos(angle) * flat], at = [0, lookY, 0];
      if (zoom > 0) {
        // The wardrobe: close on the explorer from the sea side, with the island behind her.
        var k = zoom * zoom * (3 - 2 * zoom), n = Math.hypot(HER[0], HER[1]), out = wide ? 9.5 : 7;
        eye = mix(eye, [HER[0] + HER[0] / n * out, TOP + 3.4, HER[1] + HER[1] / n * out], k);
        at = mix(at, [HER[0], TOP + (wide ? -0.5 : 0.1), HER[1]], k);   // she stands above the tray
      }
      return { eye: eye, at: at, fov: 1.0 };
    }
    function face(x, z, eye) { return Math.atan2(-(eye[0] - x), -(eye[2] - z)); }
    function shadow(x, z, s) { r.draw(meshes.shadow, M.trs(x, TOP + 0.02, z, 0, 0, 0, s, 1, s), { alpha: 0.18 }); }

    function draw(cam) {
      r.begin(cam, ENV);
      for (var c = 0; c < CLOUDS.length; c++) r.draw(meshes.cloud, M.trs(CLOUDS[c][0] + Math.sin(clock * 0.00005 + c) * 8, CLOUDS[c][1], CLOUDS[c][2], 0, c, 0, CLOUDS[c][3]), look.cloud);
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
        if (!id || !meshes['deco_' + id] || !FIT[id]) continue;
        var k = bounce((clock - (appear[id] || -1e9)) / 480) * FIT[id][0], lifted = selected === id ? 0.18 + Math.sin(clock * 0.008) * 0.06 : 0;
        r.draw(meshes['deco_' + id], M.trs(p[0], TOP + 0.05 + lifted, p[1], 0, s * 0.9, 0, k), selected === id ? { add: [0.12, 0.1, 0.04] } : undefined);
        shadow(p[0], p[1], 0.7);
      }
      if (state.rescued) {
        var a = clock * 0.0007, px = 0.3 + Math.cos(a) * 0.9, pz = 0.3 + Math.sin(a) * 0.7;
        animal(r, meshes, M.mul(M.trs(px, TOP + Math.abs(Math.sin(clock * 0.009)) * 0.1, pz, 0, -a + Math.PI, Math.sin(clock * 0.009) * 0.13), M.trs(0, 0, 0, 0, 0, 0, 1.4)), 0.3 + Math.sin(clock * 0.006) * 0.3);
        shadow(px, pz, 0.48);
      }
      Actors.idlePose(clock, pose);
      pose.spreadR = 2.4 + Math.sin(clock * 0.008) * 0.35;   // a friendly wave
      // A new outfit is shown off with one quick turn.
      Actors.explorer(r, kit, M.trs(HER[0], TOP, HER[1], 0, face(HER[0], HER[1], cam.eye) + Math.pow(twirl / 600, 2) * Math.PI * 2, 0, 1.4), pose);
      shadow(HER[0], HER[1], 0.55);
      particles.draw(r, meshes.cube); flakes.draw(r, meshes.cube);
      r.end();
    }

    // ---- tray pictures: each thing drawn once into the canvas and copied out ---------------
    function snap(cam, env, paint) { r.begin(cam, env); paint(); r.end(); return canvas.toDataURL('image/png'); }
    function takePictures() {
      var saved = canvas.style.cssText, still = Actors.idlePose(0, {});
      still.spreadL = 0.3; still.spreadR = 0.3;
      canvas.style.cssText = 'position:fixed;left:0;top:0;width:128px;height:128px';
      state.catalog.forEach(function (c) {
        var mesh = meshes['deco_' + c.id], fit = FIT[c.id];
        if (!mesh || !fit) return;
        var h = fit[1], d = h * 1.25 + 1.5;
        pictures[c.id] = snap({ eye: [d * 0.62, h * 0.55 + d * 0.38, d * 0.86], at: [0, h * 0.46, 0], fov: 0.62 }, ENV, function () {
          r.draw(meshes.plot, M.trs(0, 0, 0, 0, 0, 0, 1.25));
          r.draw(mesh, M.trs(0, 0.05, 0, 0, 0.5, 0));
        });
      });
      outfits().forEach(function (o) {
        kits[o.id] = Models.kit(r, o.id);
        pictures[o.id] = snap({ eye: [-1.15, 1.3, -2.65], at: [0, 0.9, 0], fov: 0.62 }, ENV, function () { Actors.explorer(r, kits[o.id], M.trs(0, 0, 0), still); });
      });
      islands().forEach(function (i) {
        var here = i.id === world.id, w = Models.world(i.id), m = here ? meshes : Models.build(r, w.id);
        pictures[i.id] = snap({ eye: [10, 9.5, 13.5], at: [0.6, 0, 0], fov: 0.62 }, LOOKS[w.id].env, function () {
          r.draw(m.water, M.trs(0, -0.55, 0)); r.draw(m.foam, M.trs(0, -0.53, 0, 0, 0, 0, 6.5, 1, 6.5), { alpha: 0.55 });
          r.draw(m.island, M.trs(0, 0, 0)); r.draw(m.habitat, M.trs(-0.4, TOP + 0.3, -2.1));
        });
        if (!here) Object.keys(m).forEach(function (key) { r.free(m[key]); });
      });
      canvas.style.cssText = saved;
    }

    // ---- interface ----------------------------------------------------------------------
    function say(text, ms) { notice = text; noticeUntil = clock + (ms || 2400); refresh(); }
    function shake(id) { var root = cards[id].root; root.classList.remove('shake'); void root.offsetWidth; root.classList.add('shake'); }
    function reload() { state = host.islandState(); kit = kits[state.outfit] || kit; refresh(); }
    function sparkle(x, z, y) { particles.emit(x, TOP + y, z, 12, { speed: 2.2, up: 2.6, life: 0.7, size: 0.13, colors: GOLD, glow: 0.3, gravity: 5 }); }

    // True when the host sold it; otherwise says how many stars are missing. `what` names it in a sentence.
    function buy(item, what) {
      if (host.buy(item.id)) {
        Sfx.play('buy'); host.haptic('tick');
        el.wallet.classList.remove('pop'); void el.wallet.offsetWidth; el.wallet.classList.add('pop');
        return true;
      }
      Sfx.play('no'); shake(item.id);
      say('You need ' + plural(item.price - state.stars, 'more star') + ' for ' + what + '.');
      return false;
    }

    function card(title, tone, lines, buttons) {
      el.sheet.innerHTML = '';
      var box = add(el.sheet, 'div', 'card ' + tone);
      add(box, 'h1', '', title);
      lines.forEach(function (text) { add(box, 'p', '', text); });
      buttons.forEach(function (b) {
        add(box, 'button', 'btn' + (b.primary ? ' primary' : ''), b.label).addEventListener('click', function () { Sfx.play('tap'); el.sheet.hidden = true; b.action(); });
      });
      el.sheet.hidden = false;
    }
    function sail(island) {
      clearTimeout(later);   // an "island complete" card still on its way must not land on top of the journey
      card('Setting sail', 'calm', ['Next stop: ' + island.label + '.'], []);
      // The host opens the island scene again on the other island; this page ends there. If it cannot, the
      // card has no buttons, so it must come down again.
      later = setTimeout(function () {
        var left = false;
        try { left = host.travel(island.id); } catch (e) { /* stay here */ }
        if (!left) { el.sheet.hidden = true; reload(); say('The boat could not leave. Try again.'); }
      }, cfg.reducedMotion ? 0 : 800);
    }
    function celebrate(island) {
      Sfx.play('win'); host.haptic('bump'); party = cfg.reducedMotion ? 0 : 2400;
      later = setTimeout(function () {
        card('Island complete!', '', [find(islands(), world.id).label + ' is full. ' + island.label + ' is open now, and a lost ' + Models.world(island.id).animal + ' there needs your help.'],
          [{ label: 'Sail there', primary: true, action: function () { sail(island); } }, { label: 'Stay here', action: function () {} }]);
      }, cfg.reducedMotion ? 0 : 1300);
    }

    // One entry per tab of the tray: what it lists, how each card reads, what a tap does, and the line of help.
    // A card reads as [classes, tag text, tag icon].
    var TRAY = {
      deco: {
        items: function () { return state.catalog; },
        card: function (c) {
          if (!owns(c.id)) return [state.stars < c.price ? 'poor' : '', String(c.price), 'star'];
          return slotOf(c.id) ? ['owned placed', 'On island'] : ['owned', 'Place it'];
        },
        tap: function (c) {
          if (!owns(c.id)) { if (buy(c, 'the ' + c.label.toLowerCase())) { selected = c.id; notice = null; reload(); } return; }
          Sfx.play('tap'); selected = selected === c.id ? null : c.id; notice = null; refresh();
        },
        hint: function () {
          if (selected) return slotOf(selected) ? 'Tap an empty spot to move it, or put it away.' : 'Tap a spot for your ' + find(state.catalog, selected).label.toLowerCase() + '!';
          if (!state.rescued) return 'Rescue the lost ' + world.animal + '!';
          return 'Your ' + world.animal + ' is home! ' + (state.catalog.some(function (c) { return owns(c.id); }) ? 'Pick a decoration.' : 'Earn stars to decorate.');
        }
      },
      outfits: {
        items: outfits,
        card: function (o) {
          if (!owns(o.id)) return [state.stars < o.price ? 'poor' : '', String(o.price), 'star'];
          return state.outfit === o.id ? ['owned placed selected', 'Wearing'] : ['owned', 'Wear'];
        },
        tap: function (o) {
          if (state.outfit === o.id) return say('You are wearing the ' + o.label + ' outfit.');
          if (!owns(o.id) && !buy(o, 'the ' + o.label + ' outfit')) return;
          if (host.wear(o.id)) { Sfx.play('place'); twirl = cfg.reducedMotion ? 0 : 600; sparkle(HER[0], HER[1], 1.4); notice = null; }
          reload();
        },
        hint: function () { return 'Pick an outfit to wear.'; }
      },
      islands: {
        items: islands,
        card: function (i) {
          if (i.id === world.id) return ['owned placed selected', 'Here'];
          return i.unlocked ? ['owned', 'Sail'] : ['locked', before(i).placed + '/' + before(i).spots, 'lock'];
        },
        tap: function (i) {
          if (i.id === world.id) return say('You are here.');
          if (i.unlocked) { Sfx.play('tap'); return sail(i); }
          Sfx.play('no'); shake(i.id);
          say('Fill all ' + before(i).spots + ' spots on ' + before(i).label + ' to open ' + i.label + '.', 3600);
        },
        hint: function () { var next = locked(); return next ? 'Fill all ' + before(next).spots + ' spots on ' + before(next).label + ' to open ' + next.label + '.' : 'Pick an island to sail to.'; }
      }
    };

    function refresh() {
      el.walletCount.textContent = state.stars;
      TRAY[tab].items().forEach(function (item) {
        var view = TRAY[tab].card(item), c = cards[item.id];
        c.root.className = 'item ' + view[0] + (selected === item.id ? ' selected' : '');
        c.tag.innerHTML = view[2] ? '<svg viewBox="0 0 24 24"><use href="#i-' + view[2] + '"/></svg>' : '';
        c.tag.appendChild(document.createTextNode(view[1]));
      });
      Array.prototype.forEach.call(el.tabs.children, function (b) {
        b.classList.toggle('on', b.getAttribute('data-tab') === tab);
        // A dot on Islands while an open island still has its animal to rescue.
        if (b.getAttribute('data-tab') === 'islands') b.classList.toggle('new', islands().some(function (i) { return i.unlocked && !i.rescued && i.id !== world.id; }));
      });
      el.putAway.hidden = !(selected && slotOf(selected));
      el['island-msg'].textContent = notice && clock < noticeUntil ? notice : TRAY[tab].hint();
    }

    function show(name) {
      tab = name; selected = null; notice = null; cards = {};
      el.shop.innerHTML = ''; el.shop.scrollLeft = 0;
      TRAY[tab].items().forEach(function (item) {
        var root = add(el.shop, 'button', 'item'), img = add(root, 'img');
        img.src = pictures[item.id] || ''; img.alt = '';
        add(root, 'div', 'name', item.label);
        // The save may have changed since this card was made, so the tap reads the item again.
        root.addEventListener('click', function () { Sfx.unlock(); TRAY[tab].tap(find(TRAY[tab].items(), item.id)); });
        cards[item.id] = { root: root, tag: add(root, 'div', 'tag') };
      });
      refresh();
    }

    function tapSlot(slot) {
      var here = state.placements[slot];
      if (selected && !here) {
        var next = locked();
        if (host.place(selected, slot)) {
          var p = SLOTS[slot - 1];
          appear[selected] = clock; Sfx.play('place'); host.haptic('tick');
          particles.emit(p[0], TOP + 0.2, p[1], 14, { speed: 2.4, up: 1.5, life: 0.6, size: 0.16, colors: DUST, gravity: 6 });
          sparkle(p[0], p[1], 1);
          selected = null; notice = null;
        }
        reload();
        // The last empty spot filled: the host has opened the next island.
        if (next && find(islands(), next.id).unlocked) celebrate(find(islands(), next.id));
        return;
      }
      if (here) { Sfx.play('tap'); selected = selected === here ? null : here; notice = null; return refresh(); }
      if (!selected) say(state.catalog.some(function (c) { return owns(c.id); }) ? 'Pick a decoration first.' : 'Earn stars on a mission to buy decorations.');
    }

    if (interactive) {
      el['island-ui'].hidden = false;
      el['island-title'].textContent = (find(islands(), world.id) || {}).label || cfg.title || 'My island';
      takePictures();
      var offered = TABS.filter(function (t) { return t[0] === 'deco' || (t[0] === 'outfits' ? outfits().length : islands().length > 1); });
      offered.forEach(function (t) {
        var b = add(el.tabs, 'button', 'tab', t[1]);
        b.setAttribute('data-tab', t[0]);
        b.addEventListener('click', function () { Sfx.unlock(); Sfx.play('tap'); show(t[0]); });
      });
      el.tabs.hidden = offered.length < 2;
      for (var s = 1; s <= 6; s++) labels.push(add(el['slot-labels'], 'div', 'slot', s));
      el.homeBtn.addEventListener('click', function () { Sfx.play('tap'); host.home(); });
      el.putAway.addEventListener('click', function () {
        var slot = slotOf(selected);
        if (slot && host.unplace(slot)) { Sfx.play('tap'); selected = null; notice = null; }
        reload();
      });
      // Drag to turn the island; a still tap picks the nearest spot. Both wait while the wardrobe is open.
      var down = null;
      canvas.addEventListener('pointerdown', function (e) { down = { id: e.pointerId, x: e.clientX, y: e.clientY, lastX: e.clientX, moved: false }; });
      canvas.addEventListener('pointermove', function (e) {
        if (!down || down.id !== e.pointerId) return;
        if (Math.abs(e.clientX - down.x) > 10) down.moved = true;
        if (down.moved && tab !== 'outfits') { angle -= (e.clientX - down.lastX) * 0.008; dragged = true; }
        down.lastX = e.clientX;
      });
      canvas.addEventListener('pointerup', function (e) {
        if (!down || down.id !== e.pointerId) return;
        var tap = !down.moved && Math.abs(e.clientY - down.y) < 12; down = null;
        if (!tap || tab !== 'deco') return;
        var best = 0, bestD = 56;
        for (var s = 1; s <= 6; s++) {
          var p = r.project(SLOTS[s - 1][0], TOP + 0.5, SLOTS[s - 1][1]); if (!p) continue;
          var d = Math.hypot(p[0] - e.clientX, p[1] - e.clientY);
          if (d < bestD) { bestD = d; best = s; }
        }
        if (best) tapSlot(best);
      });
      canvas.addEventListener('pointercancel', function () { down = null; });
      show('deco');
    }

    function frame(dtMs) {
      clock += dtMs;
      if (!interactive) angle += dtMs * 0.00011;
      else if (!dragged) angle = 0.55 + Math.sin(clock * 0.00022) * 0.3;
      var want = tab === 'outfits' ? 1 : 0;
      zoom = cfg.reducedMotion || Math.abs(want - zoom) < 0.002 ? want : zoom + (want - zoom) * Math.min(1, dtMs * 0.007);
      twirl = Math.max(0, twirl - dtMs);
      if (party > 0) {
        party -= dtMs;
        particles.emit((Math.random() - 0.5) * 8, TOP + 5, (Math.random() - 0.5) * 8, 3, { speed: 1.4, up: -1, life: 1.7, size: 0.16, colors: CONFETTI, gravity: 3, glow: 0.1 });
      }
      flakeMs += dtMs;
      if (look.snowfall && !cfg.reducedMotion && flakeMs > 40) { flakeMs = 0; flakes.emit(0, 6, 0, 1, { spread: 13, speed: 0.4, up: -1.5, life: 3.2, size: 0.09, colors: FLAKES, gravity: 0.3, glow: 0.4 }); }
      particles.update(dtMs / 1000); flakes.update(dtMs / 1000);
      draw(camera());
      if (!interactive) return;
      for (var s = 1; s <= 6; s++) {
        var open = selected && !state.placements[s], p = open ? r.project(SLOTS[s - 1][0], TOP + 1.0, SLOTS[s - 1][1]) : null;
        labels[s - 1].classList.toggle('show', !!p);
        if (p) { labels[s - 1].style.left = p[0] + 'px'; labels[s - 1].style.top = p[1] + 'px'; }
      }
      if (notice && clock >= noticeUntil) { notice = null; refresh(); }
    }

    return { frame: frame };
  }

  return { create: create, WORLDS: Object.keys(LOOKS) };
})();
