// Every model in the game, built from boxes and prisms. Characters face -z (away from the runner camera).
var Models = (function () {
  'use strict';
  var B = G3.Builder, PI = Math.PI;
  var C = {
    skin: 0xE9B48A, hair: 0x3B2416, hat: 0xF6B93B, hatBand: 0xE55039, eye: 0x2D2A32, white: 0xFFFFFF,
    cheek: 0xFF9AA2, mouth: 0x8E3B2E, cap: 0x1F2A5C, capBrim: 0xFF8A1F, jacket: 0x14A3A1, jacketDark: 0x0E7C7B, stripe: 0xF4F1E8,
    tights: 0x232845, sole: 0xFF8A1F, pack: 0x2E3547, packDark: 0x1C2130, packPocket: 0xFF8A1F, sock: 0xF4F1E8,
    peng: 0x34495E, pengLight: 0x4A6583, orange: 0xFFA62B, red: 0xE63946,
    grass: 0x63C443, grassDark: 0x57B53A, path: 0xB7A595, pathAlt: 0xA8968A, groove: 0x6E6159, curb: 0x6F6A80, curbDark: 0x5C576C,
    trunk: 0x9C6B43, trunkDark: 0x7E5333, leaf: 0x43B455, leafDark: 0x2F9648, leafLight: 0x76D36A,
    palmTrunk: 0xB08457, palmLeaf: 0x4CC35A, palmLeafLight: 0x7FDB6A, coconut: 0x6D4C2F,
    rock: 0x9AA5B1, rockLight: 0xB7C0CA, rockDark: 0x7B8794, moss: 0x7ED957,
    bark: 0xA8703F, barkDark: 0x8A5A30, ring: 0xF0C987, ringDark: 0xD9A860, bamboo: 0xC9B458, bambooDark: 0xA8953F,
    gold: 0xFFD23F, goldDark: 0xF4A20C, pink: 0xFF7EB6, purple: 0xB388EB, yellow: 0xFFE066, blue: 0x4DABF7,
    sand: 0xF6DFA4, sandDark: 0xE8C987, water: 0x39C5E6, waterDeep: 0x25A9D6, foam: 0xE9FBFF,
    ice: 0xDFF6FF, iceShade: 0xBFE6F7, wood: 0xB9814F, woodDark: 0x96653A, plank: 0xD9A066, roof: 0xE55039,
    cloud: 0xFFFFFF, hill: 0x5FBF57, hillDark: 0x4BA84A, flame: 0xFFB703, plot: 0xE9D8A6, plotEdge: 0xCDB97F
  };

  // Proportions for an older kid: head about a third of her height, long legs, sporty kit.
  function explorer() {
    var head = new B();
    head.box(0.44, 0.42, 0.42, C.skin, 0, 0, 0, 0.9);
    head.box(0.48, 0.36, 0.12, C.hair, 0, 0.1, 0.19).box(0.06, 0.26, 0.34, C.hair, -0.24, 0.14, 0.04).box(0.06, 0.26, 0.34, C.hair, 0.24, 0.14, 0.04);
    head.box(0.16, 0.3, 0.14, C.hair, 0, 0.0, 0.3).box(0.13, 0.22, 0.12, C.hair, 0, -0.18, 0.34).box(0.18, 0.06, 0.16, C.capBrim, 0, 0.26, 0.3);   // ponytail through the cap
    head.box(0.5, 0.16, 0.48, C.cap, 0, 0.36, 0).box(0.42, 0.08, 0.4, C.cap, 0, 0.5, 0).box(0.46, 0.04, 0.26, C.capBrim, 0, 0.36, -0.33);
    head.box(0.1, 0.1, 0.02, C.capBrim, 0, 0.42, 0.24, 1);
    [-1, 1].forEach(function (s) {
      head.box(0.07, 0.1, 0.03, C.eye, s * 0.1, 0.17, -0.215, 1).box(0.11, 0.03, 0.02, C.hair, s * 0.1, 0.27, -0.215, 1);
    });
    head.box(0.1, 0.03, 0.02, C.mouth, 0, 0.07, -0.215, 1);

    var torso = new B();
    torso.box(0.42, 0.18, 0.28, C.tights, 0, 0, 0).box(0.46, 0.4, 0.3, C.jacket, 0, 0.16, 0).box(0.48, 0.06, 0.32, C.jacketDark, 0, 0.16, 0);
    torso.box(0.3, 0.07, 0.32, C.jacketDark, 0, 0.53, 0).box(0.04, 0.34, 0.02, C.stripe, 0, 0.2, -0.155, 1);
    torso.box(0.36, 0.36, 0.18, C.pack, 0, 0.14, 0.24).box(0.24, 0.12, 0.04, C.packPocket, 0, 0.2, 0.34).box(0.36, 0.04, 0.19, C.packPocket, 0, 0.46, 0.24);
    torso.box(0.06, 0.34, 0.02, C.packDark, -0.13, 0.2, -0.16, 1).box(0.06, 0.34, 0.02, C.packDark, 0.13, 0.2, -0.16, 1);

    var arm = new B();
    arm.box(0.14, 0.32, 0.15, C.jacket, 0, -0.32, 0).box(0.145, 0.04, 0.155, C.stripe, 0, -0.18, 0).box(0.12, 0.12, 0.13, C.skin, 0, -0.44, 0);
    var leg = new B();
    leg.box(0.17, 0.42, 0.18, C.tights, 0, -0.42, 0).box(0.17, 0.06, 0.18, C.sock, 0, -0.46, 0).box(0.2, 0.08, 0.3, C.white, 0, -0.54, -0.05).box(0.21, 0.04, 0.31, C.sole, 0, -0.56, -0.05);
    return { head: head, torso: torso, arm: arm, leg: leg };
  }

  function penguin() {
    var body = new B();
    body.box(0.52, 0.5, 0.44, C.peng, 0, 0.08, 0).box(0.46, 0.36, 0.42, C.peng, 0, 0.58, 0);
    body.box(0.36, 0.4, 0.04, C.white, 0, 0.12, -0.225, 1).box(0.34, 0.22, 0.04, C.white, 0, 0.62, -0.215, 1);
    body.box(0.07, 0.09, 0.03, C.eye, -0.09, 0.72, -0.235, 1).box(0.07, 0.09, 0.03, C.eye, 0.09, 0.72, -0.235, 1);
    body.box(0.13, 0.06, 0.12, C.orange, 0, 0.64, -0.27).box(0.17, 0.08, 0.24, C.orange, -0.14, 0, -0.07).box(0.17, 0.08, 0.24, C.orange, 0.14, 0, -0.07);
    body.box(0.54, 0.09, 0.46, C.red, 0, 0.53, 0).box(0.11, 0.22, 0.04, C.red, 0.17, 0.33, -0.24);
    var flipper = new B();
    flipper.box(0.08, 0.34, 0.22, C.pengLight, 0, -0.34, 0);
    return { body: body, flipper: flipper };
  }

  // ---- runner obstacles: built around the lane centre, seen from +z -----------------------
  function log() {
    var b = new B();
    b.at(0.72, 0.34, 0, 0, 0, PI / 2).cyl(0.34, 0.34, 1.44, 10, C.bark, C.ring).pop();
    b.at(0.73, 0.34, 0, 0, 0, PI / 2).cyl(0.2, 0.2, 1.46, 8, C.ringDark, C.ringDark).pop();
    b.box(0.5, 0.07, 0.42, C.moss, -0.22, 0.66, 0).box(0.26, 0.07, 0.3, C.leafLight, 0.3, 0.65, 0.06);
    b.box(0.07, 0.16, 0.07, C.white, 0.45, 0, 0.42).box(0.2, 0.1, 0.2, C.red, 0.45, 0.16, 0.42).box(0.05, 0.03, 0.05, C.white, 0.5, 0.26, 0.46, 1);
    b.box(0.3, 0.2, 0.3, C.rockDark, -0.6, 0, 0.3).box(0.26, 0.16, 0.26, C.rock, 0.6, 0, -0.3);
    return b;
  }
  function branch() {
    var b = new B();
    [-0.72, 0.72].forEach(function (x) {
      b.box(0.17, 1.95, 0.17, C.bamboo, x, 0, 0);
      b.box(0.2, 0.05, 0.2, C.bambooDark, x, 0.6, 0).box(0.2, 0.05, 0.2, C.bambooDark, x, 1.25, 0);
    });
    b.box(1.7, 0.3, 0.28, C.wood, 0, 1.08, 0).box(1.74, 0.07, 0.32, C.woodDark, 0, 1.19, 0);
    b.box(1.3, 0.24, 0.6, C.leaf, 0, 1.38, 0).box(0.7, 0.2, 0.46, C.leafLight, 0.22, 1.6, 0).box(0.44, 0.16, 0.36, C.leafDark, -0.4, 1.6, 0.04);
    [[-0.5, 0.3], [-0.2, 0.2], [0.12, 0.34], [0.45, 0.22]].forEach(function (v) {
      b.box(0.11, v[1], 0.08, C.leafDark, v[0], 1.08 - v[1], 0.16).box(0.13, 0.08, 0.1, C.leafLight, v[0], 1.08 - v[1] - 0.06, 0.16);
    });
    return b;
  }
  function rock() {
    var b = new B();
    b.at(0, 0, 0, 0, 0.22, 0);
    b.box(1.2, 1.25, 0.95, C.rock, 0, 0, 0);
    // A zigzag crack down the face.
    [[-0.22, 0.9, 0.5], [-0.12, 0.66, -0.45], [-0.22, 0.42, 0.4], [0.3, 0.34, -0.5]].forEach(function (c) {
      b.at(c[0], c[1], 0.48, 0, 0, c[2]).box(0.05, 0.3, 0.04, C.rockDark, 0, -0.15, 0, 1).pop();
    });
    b.pop();
    b.at(0.12, 1.2, -0.05, 0, -0.35, 0.08).box(0.78, 0.55, 0.7, C.rockLight, 0, 0, 0).pop();
    b.box(0.5, 0.45, 0.5, C.rockDark, -0.58, 0, 0.32).box(0.36, 0.3, 0.36, C.rockLight, 0.6, 0, 0.36);
    b.box(0.5, 0.08, 0.44, C.moss, 0.2, 1.74, -0.05).box(0.3, 0.07, 0.3, C.moss, -0.58, 0.45, 0.32);
    return b;
  }
  function star() {
    var outline = [];
    for (var i = 0; i < 10; i++) {
      var a = PI / 2 + i * PI / 5, r = i % 2 === 0 ? 0.36 : 0.16;
      outline.push([Math.cos(a) * r, Math.sin(a) * r]);
    }
    // A star is not convex: fan each point from the centre.
    var b = new B(), gold = G3.rgb(C.gold), side = G3.rgb(C.goldDark), z = 0.08;
    for (i = 0; i < 10; i++) {
      var p = outline[i], q = outline[(i + 1) % 10];
      b.face([[0, 0, z + 0.05], [p[0], p[1], z], [q[0], q[1], z]], gold);
      b.face([[0, 0, -z - 0.05], [q[0], q[1], -z], [p[0], p[1], -z]], gold);
      b.face([[p[0], p[1], z], [p[0], p[1], -z], [q[0], q[1], -z], [q[0], q[1], z]], side);
    }
    return b;
  }

  // ---- scenery --------------------------------------------------------------------------------
  function tree() {
    return new B().box(0.36, 1.3, 0.36, C.trunk).box(1.6, 0.95, 1.6, C.leafDark, 0, 1.1, 0)
      .box(1.2, 0.75, 1.2, C.leaf, 0.08, 1.95, -0.05).box(0.75, 0.55, 0.75, C.leafLight, 0, 2.6, 0.06);
  }
  function palm(b) {
    b = b || new B();
    [[0, 0], [0.05, 0.62], [0.14, 1.24], [0.27, 1.86]].forEach(function (s, i) {
      b.box(0.28 - i * 0.02, 0.66, 0.28 - i * 0.02, i % 2 ? C.palmTrunk : C.trunk, s[0], s[1], 0);
    });
    for (var i = 0; i < 6; i++) {
      b.at(0.32, 2.5, 0, 0, i * PI / 3 + 0.3, -0.38).box(1.15, 0.07, 0.4, C.palmLeaf, 0.6, 0, 0);
      b.at(1.12, 0, 0, 0, 0, -0.62).box(0.75, 0.06, 0.32, C.palmLeafLight, 0.36, 0, 0).pop().pop();
    }
    return b.box(0.18, 0.18, 0.18, C.coconut, 0.2, 2.3, 0.14).box(0.18, 0.18, 0.18, C.coconut, 0.44, 2.28, -0.08).box(0.3, 0.16, 0.3, C.palmLeafLight, 0.32, 2.5, 0);
  }
  function bush() {
    return new B().box(0.9, 0.55, 0.85, C.leaf).box(0.55, 0.4, 0.55, C.leafLight, 0.28, 0.4, 0.05).box(0.45, 0.35, 0.5, C.leafDark, -0.35, 0.35, 0.1)
      .box(0.12, 0.12, 0.12, C.pink, 0.3, 0.8, 0.2, 1).box(0.12, 0.12, 0.12, C.yellow, -0.2, 0.7, 0.3, 1).box(0.12, 0.12, 0.12, C.pink, -0.4, 0.7, -0.1, 1);
  }
  function flowers(b) {
    b = b || new B();
    var heads = [C.pink, C.yellow, C.purple, C.white, C.red], spots = [[0, 0], [0.3, 0.16], [-0.28, 0.12], [0.14, -0.26], [-0.16, -0.22]];
    spots.forEach(function (s, i) {
      var h = 0.34 + (i % 3) * 0.1;
      b.box(0.05, h, 0.05, C.leafDark, s[0], 0, s[1]).box(0.2, 0.14, 0.2, heads[i], s[0], h, s[1], 1).box(0.08, 0.05, 0.08, C.yellow, s[0], h + 0.14, s[1], 1);
      b.box(0.16, 0.04, 0.08, C.leaf, s[0] + 0.08, h * 0.45, s[1]);
    });
    return b;
  }
  function stone() { return new B().box(0.7, 0.42, 0.6, C.rock).box(0.4, 0.3, 0.4, C.rockLight, 0.3, 0.3, 0.05).box(0.3, 0.06, 0.3, C.moss, -0.12, 0.42, 0); }
  function torch() {
    return new B().box(0.14, 1.2, 0.14, C.woodDark).box(0.34, 0.12, 0.34, C.wood, 0, 1.2, 0)
      .box(0.22, 0.22, 0.22, C.flame, 0, 1.32, 0, 1).box(0.12, 0.16, 0.12, C.yellow, 0, 1.52, 0, 1);
  }
  function hill() {
    return new B().box(16, 3.2, 14, C.hillDark, 0, 0, 0, 0.9).box(10.5, 2.6, 9.5, C.hill, -0.8, 3.2, 0.5, 0.9).box(5.5, 2.2, 5.2, C.leafLight, 0.6, 5.8, 0, 0.9)
      .box(1.4, 6, 0.3, C.foam, 3, 0.2, 7.05, 1).box(2.2, 0.4, 0.9, C.foam, 3, 0, 7.4, 1);
  }
  function mountain() {
    return new B().box(70, 12, 30, 0x86C5B8, 0, 0, 0, 0.95).box(44, 12, 22, 0x93CFC6, -4, 12, 0, 0.95).box(24, 11, 15, 0xA4D9D6, 2, 24, 0, 0.95)
      .box(12, 5, 9, 0xFFFFFF, 2, 35, 0, 0.97).box(30, 9, 18, 0x93CFC6, 44, 0, 4, 0.95).box(16, 8, 11, 0xA4D9D6, 46, 9, 4, 0.95);
  }
  function cloud() { return new B().box(3.4, 0.9, 1.6, C.cloud, 0, 0, 0, 0.92).box(2, 0.8, 1.3, C.cloud, 0.5, 0.7, 0, 0.95).box(1.5, 0.6, 1.1, C.cloud, -1.5, 0.2, 0.1, 0.95); }

  // One 8-unit slice of track and lawn, running from z = 0 to z = -8. Drawn repeatedly, so it scrolls.
  function ground() {
    var b = new B(), g = [G3.rgb(C.grass), G3.rgb(C.grassDark)], p = [G3.rgb(C.path), G3.rgb(C.pathAlt)];
    for (var i = 0; i < 4; i++) {
      var z0 = -i * 2, z1 = z0 - 2, band = g[(i >> 1) & 1];
      b.face([[-34, 0, z0], [-2.9, 0, z0], [-2.9, 0, z1], [-34, 0, z1]], band);
      b.face([[2.9, 0, z0], [34, 0, z0], [34, 0, z1], [2.9, 0, z1]], band);
      for (var lane = 0; lane < 3; lane++) {
        var x0 = -2.4 + lane * 1.6;
        b.face([[x0, 0.03, z0], [x0 + 1.6, 0.03, z0], [x0 + 1.6, 0.03, z1 + 0.06], [x0, 0.03, z1 + 0.06]], p[(i + lane * 3) % 2]);
        b.face([[x0, 0.03, z1 + 0.06], [x0 + 1.6, 0.03, z1 + 0.06], [x0 + 1.6, 0.03, z1], [x0, 0.03, z1]], G3.rgb(C.groove));
      }
      [-0.8, 0.8].forEach(function (x) { b.face([[x - 0.04, 0.035, z0], [x + 0.04, 0.035, z0], [x + 0.04, 0.035, z1], [x - 0.04, 0.035, z1]], G3.rgb(C.groove)); });
      b.face([[-2.9, 0.03, z0], [-2.4, 0.03, z0], [-2.4, 0.03, z1], [-2.9, 0.03, z1]], p[1]);
      b.face([[2.4, 0.03, z0], [2.9, 0.03, z0], [2.9, 0.03, z1], [2.4, 0.03, z1]], p[1]);
      b.box(0.3, 0.16, 1.8, i & 1 ? C.curb : C.curbDark, -3.02, 0, z0 - 1).box(0.3, 0.16, 1.8, i & 1 ? C.curbDark : C.curb, 3.02, 0, z0 - 1);
    }
    return b;
  }
  function finish() {
    var b = new B();
    [-3.3, 3.3].forEach(function (x) {
      for (var s = 0; s < 6; s++) b.box(0.42, 1.05, 0.42, s & 1 ? C.white : C.red, x, s * 1.05, 0);
      b.box(0.62, 0.3, 0.62, C.gold, x, 6.3, 0).box(0.3, 0.3, 0.3, C.gold, x, 6.6, 0);
    });
    for (var i = 0; i < 12; i++) for (var j = 0; j < 2; j++) {
      b.box(0.52, 0.5, 0.2, (i + j) & 1 ? C.eye : C.white, -2.86 + i * 0.52, 5.2 + j * 0.5, 0, 1);
    }
    for (i = 0; i < 6; i++) b.box(0.34, 0.34, 0.06, [C.pink, C.yellow, C.blue, C.leafLight, C.purple, C.orange][i], -2.5 + i, 4.78, 0.02, 1);
    return b;
  }
  function finishLine() {
    var b = new B();
    for (var i = 0; i < 10; i++) for (var j = 0; j < 2; j++) {
      var x = -2.6 + i * 0.52, z = j * 0.5;
      b.face([[x, 0.05, z], [x + 0.52, 0.05, z], [x + 0.52, 0.05, z - 0.5], [x, 0.05, z - 0.5]], G3.rgb((i + j) & 1 ? C.eye : C.white));
    }
    return b;
  }

  // ---- island -------------------------------------------------------------------------------
  function island() {
    var b = new B();
    b.at(0, -0.9, 0).cyl(5.2, 5.9, 0.9, 12, C.sandDark, C.sand).pop();
    b.at(0, 0, 0).cyl(4.75, 4.6, 0.32, 12, C.grassDark, C.grass).pop();
    b.at(-0.4, 0.32, -2.1).cyl(2.1, 1.95, 0.3, 10, C.grassDark, C.grassDark).pop();
    // Lawn texture: lighter patches, rim bushes and a few flowers, all clear of the six plots.
    [[0.4, 0.4, 1.3], [-2.2, -2.6, 0.9], [3.6, 0.4, 0.7], [-3.6, 1.4, 0.8], [1.4, 3.6, 0.8], [-0.9, 3.5, 0.6], [3.4, -2.9, 0.6]].forEach(function (p) {
      b.at(p[0], 0.32, p[1]).cyl(p[2], p[2], 0.02, 9, 0x8FE36A, 0x8FE36A).pop();
    });
    [[-3.9, -1.9, 0.9], [-3.3, 3.0, 0.7], [0.2, 4.1, 0.6], [3.9, -2.4, 0.8], [-1.8, -3.9, 0.7]].forEach(function (p) {
      b.at(p[0], 0.32, p[1], 0, p[0], 0, p[2]).box(0.8, 0.5, 0.75, C.leaf).box(0.5, 0.36, 0.5, C.leafLight, 0.24, 0.36, 0.05).box(0.12, 0.12, 0.12, C.pink, 0.26, 0.72, 0.1, 1).pop();
    });
    [[1.0, -0.9, C.pink], [-0.9, 0.5, C.yellow], [2.9, 2.9, C.white], [-2.9, 0.9, C.purple], [0.9, 1.2, C.yellow]].forEach(function (p) {
      b.box(0.05, 0.18, 0.05, C.leafDark, p[0], 0.32, p[1]).box(0.14, 0.1, 0.14, p[2], p[0], 0.5, p[1], 1);
    });
    // Dock reaching out over the water.
    for (var i = 0; i < 7; i++) b.box(0.44, 0.1, 1.3, i & 1 ? C.plank : C.wood, 4.3 + i * 0.5, 0.12, 2.1);
    [[4.4, 1.5], [4.4, 2.7], [7.2, 1.5], [7.2, 2.7]].forEach(function (p) { b.box(0.18, 1.5, 0.18, C.woodDark, p[0], -0.9, p[1]); });
    b.box(0.2, 0.5, 0.2, C.woodDark, 7.2, 0.2, 1.5).box(0.26, 0.2, 0.26, C.flame, 7.2, 0.7, 1.5, 1);
    // Shoreline details.
    b.box(0.6, 0.3, 0.5, C.rock, -4.9, -0.1, 1.6).box(0.4, 0.22, 0.4, C.rockLight, -4.5, -0.05, 2.3).box(0.5, 0.28, 0.5, C.rock, 3.2, -0.05, -4.2);
    b.box(0.22, 0.08, 0.22, C.pink, 2.6, -0.02, 4.4, 1).box(0.2, 0.06, 0.2, C.foam, -2.2, -0.02, 4.7, 1);
    return b;
  }
  function habitat() {
    var b = new B();
    b.cyl(1.25, 1.2, 0.06, 10, C.foam, C.foam);
    b.at(0, 0.06, 0).cyl(0.95, 0.85, 0.42, 8, C.iceShade, C.ice).pop().at(0, 0.48, 0).cyl(0.85, 0.6, 0.34, 8, C.ice, C.ice).pop()
      .at(0, 0.82, 0).cyl(0.6, 0.2, 0.22, 8, C.iceShade, C.white).pop();
    b.box(0.5, 0.5, 0.36, C.ice, 0, 0.06, 0.9).box(0.3, 0.36, 0.06, C.eye, 0, 0.06, 1.09, 1);
    b.at(1.5, 0, 0.9).cyl(0.62, 0.62, 0.05, 8, C.waterDeep, C.water).pop();
    b.box(0.26, 0.2, 0.26, C.ice, -1.25, 0, 0.75).box(0.18, 0.14, 0.18, C.white, -1.05, 0, 1.05);
    return b;
  }
  function plot() { return new B().cyl(0.82, 0.86, 0.05, 10, C.plotEdge, C.plot); }
  function lantern() {
    return new B().box(0.5, 0.1, 0.5, C.rockDark).box(0.12, 1.3, 0.12, C.woodDark).box(0.62, 0.08, 0.12, C.woodDark, 0.25, 1.3, 0)
      .box(0.05, 0.16, 0.05, C.eye, 0.5, 1.14, 0).box(0.34, 0.08, 0.34, C.roof, 0.5, 1.08, 0).box(0.26, 0.3, 0.26, C.yellow, 0.5, 0.78, 0, 1)
      .box(0.3, 0.06, 0.3, C.roof, 0.5, 0.72, 0);
  }
  function beachBall() {
    var b = new B();
    b.at(0, 0, 0).cyl(0.2, 0.46, 0.24, 8, C.red, C.red).pop().at(0, 0.24, 0).cyl(0.46, 0.5, 0.18, 8, C.white, C.white).pop()
      .at(0, 0.42, 0).cyl(0.5, 0.46, 0.18, 8, C.blue, C.blue).pop().at(0, 0.6, 0).cyl(0.46, 0.2, 0.24, 8, C.yellow, C.gold).pop();
    return b.box(0.5, 0.05, 0.36, C.pink, 0.75, 0, 0.2).box(0.5, 0.05, 0.12, C.white, 0.75, 0.05, 0.2, 1);
  }
  function hammock() {
    var b = new B();
    b.box(0.16, 1.25, 0.16, C.woodDark, -1, 0, 0).box(0.16, 1.25, 0.16, C.woodDark, 1, 0, 0);
    b.at(-0.9, 0.95, 0, 0, 0, -0.5).box(0.62, 0.06, 0.6, C.pink, 0.3, 0, 0).pop();
    b.box(0.86, 0.06, 0.6, C.white, 0, 0.62, 0).box(0.3, 0.07, 0.62, C.pink, 0, 0.62, 0, 1);
    b.at(0.9, 0.95, 0, 0, 0, 0.5).box(0.62, 0.06, 0.6, C.pink, -0.3, 0, 0).pop();
    return b.box(0.3, 0.12, 0.4, C.yellow, 0.25, 0.68, 0, 1);
  }
  function treehouse() {
    var b = new B();
    b.box(0.5, 1.5, 0.5, C.trunk).box(0.34, 0.5, 0.34, C.trunkDark, 0.3, 0.9, 0.1);
    b.box(1.7, 0.12, 1.5, C.plank, 0, 1.5, 0).box(1.15, 0.85, 1, C.wood, -0.1, 1.62, -0.1);
    b.at(-0.1, 2.47, -0.1).prism([[-0.75, 0], [0.75, 0], [0, 0.6]], 1.2, C.roof, C.hatBand).pop();
    b.box(0.3, 0.5, 0.05, C.trunkDark, -0.3, 1.62, 0.42, 1).box(0.28, 0.26, 0.05, C.yellow, 0.2, 1.9, 0.42, 1);
    b.box(1.7, 0.3, 0.06, C.woodDark, 0, 1.62, 0.72).box(0.06, 0.3, 1.5, C.woodDark, 0.82, 1.62, 0);
    for (var i = 0; i < 5; i++) b.box(0.4, 0.05, 0.06, C.woodDark, 0.55, 0.25 + i * 0.27, 0.78);
    b.box(0.05, 1.5, 0.05, C.woodDark, 0.37, 0, 0.78).box(0.05, 1.5, 0.05, C.woodDark, 0.73, 0, 0.78);
    return b.box(1, 0.5, 0.9, C.leaf, -0.75, 2.3, -0.5).box(0.8, 0.45, 0.8, C.leafLight, 0.65, 2.6, -0.35).box(0.6, 0.4, 0.6, C.leafDark, -0.2, 3.05, -0.3);
  }
  function water() {
    var b = new B(), c = G3.rgb(C.water);
    b.face([[-90, 0, 90], [90, 0, 90], [90, 0, -90], [-90, 0, -90]], c);
    return b;
  }
  function disc(hex) {
    var b = new B(), pts = [];
    for (var i = 0; i < 14; i++) pts.push([Math.sin(i / 14 * PI * 2), 0, Math.cos(i / 14 * PI * 2)]);
    return b.face(pts, G3.rgb(hex));
  }

  function build(renderer) {
    var out = {}, defs = {
      log: log(), branch: branch(), rock: rock(), star: star(), tree: tree(), palm: palm(), bush: bush(), flowers: flowers(),
      stone: stone(), torch: torch(), hill: hill(), cloud: cloud(), mountain: mountain(), ground: ground(), finish: finish(), finishLine: finishLine(),
      island: island(), habitat: habitat(), plot: plot(), water: water(), shadow: disc(0x000000), foam: disc(C.foam),
      cube: new B().box(1, 1, 1, 0xFFFFFF, 0, -0.5, 0, 1),
      deco_flowers: flowers(new B().at(0, 0, 0, 0, 0, 0, 1.5)), deco_lantern: lantern(), deco_beach_ball: beachBall(),
      deco_palm_tree: palm(new B().at(-0.2, 0, 0, 0, 0, 0, 0.8)), deco_hammock: hammock(), deco_treehouse: treehouse()
    };
    var e = explorer(), p = penguin();
    defs.head = e.head; defs.torso = e.torso; defs.arm = e.arm; defs.leg = e.leg; defs.pengBody = p.body; defs.pengFlipper = p.flipper;
    Object.keys(defs).forEach(function (k) { out[k] = renderer.mesh(defs[k]); });
    return out;
  }

  return { build: build, C: C };
})();
