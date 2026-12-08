// Every model in the game, built from boxes and prisms. Characters face -z (away from the runner camera).
// A world swaps colours and some shapes; an outfit swaps the explorer's colours and headwear.
var Models = (function () {
  'use strict';
  var B = G3.Builder, PI = Math.PI;
  var BASE = {
    skin: 0xE9B48A, hair: 0x3B2416, hat: 0xF6B93B, hatBand: 0xE55039, eye: 0x2D2A32, white: 0xFFFFFF,
    cheek: 0xFF9AA2, mouth: 0x8E3B2E, cap: 0x1F2A5C, capBrim: 0xFF8A1F, jacket: 0x14A3A1, jacketDark: 0x0E7C7B, stripe: 0xF4F1E8,
    tights: 0x232845, sole: 0xFF8A1F, pack: 0x2E3547, packDark: 0x1C2130, packPocket: 0xFF8A1F, sock: 0xF4F1E8,
    shoe: 0xFFFFFF, glove: 0xE9B48A, scarf: 0xE63946, cape: 0xC1121F,
    peng: 0x34495E, pengLight: 0x4A6583, orange: 0xFFA62B, red: 0xE63946, fox: 0xF07E2E, foxDark: 0x4A2A18,
    grass: 0x63C443, grassDark: 0x57B53A, lawn: 0x8FE36A, path: 0xB7A595, pathAlt: 0xA8968A, groove: 0x6E6159, curb: 0x6F6A80, curbDark: 0x5C576C,
    trunk: 0x9C6B43, trunkDark: 0x7E5333, leaf: 0x43B455, leafDark: 0x2F9648, leafLight: 0x76D36A,
    palmTrunk: 0xB08457, palmLeaf: 0x4CC35A, palmLeafLight: 0x7FDB6A, coconut: 0x6D4C2F,
    rock: 0x9AA5B1, rockLight: 0xB7C0CA, rockDark: 0x7B8794, moss: 0x7ED957,
    bark: 0xA8703F, barkDark: 0x8A5A30, ring: 0xF0C987, ringDark: 0xD9A860, bamboo: 0xC9B458, bambooDark: 0xA8953F,
    gold: 0xFFD23F, goldDark: 0xF4A20C, pink: 0xFF7EB6, purple: 0xB388EB, yellow: 0xFFE066, blue: 0x4DABF7,
    sand: 0xF6DFA4, sandDark: 0xE8C987, water: 0x39C5E6, waterDeep: 0x25A9D6, foam: 0xE9FBFF,
    ice: 0xDFF6FF, iceShade: 0xBFE6F7, wood: 0xB9814F, woodDark: 0x96653A, plank: 0xD9A066, roof: 0xE55039,
    cloud: 0xFFFFFF, hill: 0x5FBF57, hillDark: 0x4BA84A, flame: 0xFFB703, plot: 0xE9D8A6, plotEdge: 0xCDB97F,
    snow: 0xFFFFFF, crystal: 0x7FD8FF, crystalDeep: 0x4DA8F0, crystalLight: 0xD6F4FF, mountain: 0x86C5B8, mountainMid: 0x93CFC6, mountainHigh: 0xA4D9D6
  };
  // The colours the builders below read. dressed() swaps in a world's or an outfit's for one build.
  var C = BASE;
  function dressed(colors, make) {
    var saved = C;
    C = Object.assign({}, BASE, colors);
    try { return make(); } finally { C = saved; }
  }

  // ---- the explorer and her outfits -----------------------------------------------------------
  function ponytail(head) {
    head.box(0.16, 0.3, 0.14, C.hair, 0, 0.0, 0.3).box(0.13, 0.22, 0.12, C.hair, 0, -0.18, 0.34).box(0.18, 0.06, 0.16, C.capBrim, 0, 0.26, 0.3);
  }
  var HATS = {
    cap: function (head) {
      ponytail(head);   // through the back of the cap
      head.box(0.5, 0.16, 0.48, C.cap, 0, 0.36, 0).box(0.42, 0.08, 0.4, C.cap, 0, 0.5, 0).box(0.46, 0.04, 0.26, C.capBrim, 0, 0.36, -0.33);
      head.box(0.1, 0.1, 0.02, C.capBrim, 0, 0.42, 0.24, 1);
    },
    ranger: function (head) {
      ponytail(head);
      head.box(0.78, 0.04, 0.76, C.cap, 0, 0.37, 0).box(0.48, 0.2, 0.46, C.cap, 0, 0.41, 0).box(0.4, 0.06, 0.38, C.cap, 0, 0.61, 0).box(0.5, 0.07, 0.48, C.capBrim, 0, 0.41, 0);
    },
    beanie: function (head) {
      ponytail(head);
      head.box(0.5, 0.2, 0.48, C.cap, 0, 0.36, 0).box(0.4, 0.1, 0.38, C.cap, 0, 0.56, 0).box(0.53, 0.1, 0.51, C.capBrim, 0, 0.3, 0).box(0.17, 0.17, 0.17, C.capBrim, 0, 0.64, 0, 1);
    },
    band: function (head) {   // a headband with its ends flying behind
      ponytail(head);
      head.box(0.48, 0.1, 0.46, C.hair, 0, 0.4, 0).box(0.5, 0.09, 0.47, C.capBrim, 0, 0.3, 0);
      head.at(0, 0.34, 0.24, 0.45, 0, 0).box(0.07, 0.04, 0.32, C.capBrim, -0.06, 0, 0.16).box(0.07, 0.04, 0.24, C.capBrim, 0.07, -0.05, 0.12).pop();
    },
    helmet: function (head) {
      head.box(0.56, 0.2, 0.54, C.cap, 0, 0.34, 0).box(0.46, 0.08, 0.44, C.cap, 0, 0.54, 0).box(0.56, 0.46, 0.12, C.cap, 0, -0.1, 0.26);
      head.box(0.07, 0.36, 0.34, C.cap, -0.275, -0.02, 0.06).box(0.07, 0.36, 0.34, C.cap, 0.275, -0.02, 0.06).box(0.58, 0.06, 0.56, C.capBrim, 0, 0.4, 0);
      head.box(0.03, 0.18, 0.03, C.cap, 0.2, 0.6, 0.1).box(0.08, 0.08, 0.08, C.capBrim, 0.2, 0.78, 0.1, 1);
    },
    crown: function (head) {
      ponytail(head);
      head.box(0.52, 0.12, 0.5, C.gold, 0, 0.38, 0).box(0.42, 0.05, 0.4, C.hair, 0, 0.5, 0).box(0.08, 0.08, 0.03, C.pink, 0, 0.4, -0.26, 1);
      [[-0.2, -0.22], [0, -0.22], [0.2, -0.22], [-0.2, 0.22], [0, 0.22], [0.2, 0.22], [-0.22, 0], [0.22, 0]].forEach(function (p) {
        head.box(0.1, p[0] === 0 ? 0.16 : 0.11, 0.06, C.gold, p[0], 0.5, p[1]);
      });
    }
  };

  // Proportions for an older kid: head about a third of her height, long legs, sporty kit.
  // outfit: hat (a key of HATS), mask, scarf, cape. Its colours are already in C.
  function explorer(outfit) {
    var head = new B();
    head.box(0.44, 0.42, 0.42, C.skin, 0, 0, 0, 0.9);
    head.box(0.48, 0.36, 0.12, C.hair, 0, 0.1, 0.19).box(0.06, 0.26, 0.34, C.hair, -0.24, 0.14, 0.04).box(0.06, 0.26, 0.34, C.hair, 0.24, 0.14, 0.04);
    HATS[outfit.hat || 'cap'](head);
    [-1, 1].forEach(function (s) {
      head.box(0.07, 0.1, 0.03, C.eye, s * 0.1, 0.17, -0.215, 1).box(0.11, 0.03, 0.02, C.hair, s * 0.1, 0.3, -0.215, 1);
      if (!outfit.mask) head.box(0.03, 0.03, 0.02, C.mouth, s * 0.065, 0.095, -0.215, 1);   // the corners of a smile
    });
    if (outfit.mask) head.box(0.45, 0.15, 0.03, C.cap, 0, 0, -0.215, 1).box(0.03, 0.15, 0.3, C.cap, -0.225, 0, -0.07, 1).box(0.03, 0.15, 0.3, C.cap, 0.225, 0, -0.07, 1);
    else head.box(0.1, 0.03, 0.02, C.mouth, 0, 0.07, -0.215, 1);

    var torso = new B();
    torso.box(0.42, 0.18, 0.28, C.tights, 0, 0, 0).box(0.46, 0.4, 0.3, C.jacket, 0, 0.16, 0).box(0.48, 0.06, 0.32, C.jacketDark, 0, 0.16, 0);
    torso.box(0.3, 0.07, 0.32, C.jacketDark, 0, 0.53, 0).box(0.04, 0.34, 0.02, C.stripe, 0, 0.2, -0.155, 1);
    if (outfit.cape) {
      torso.at(0, 0.58, 0.17, -0.2, 0, 0).box(0.52, 0.72, 0.04, C.cape, 0, -0.72, 0).box(0.52, 0.06, 0.05, C.stripe, 0, -0.72, 0).pop();
      torso.box(0.5, 0.06, 0.34, C.cape, 0, 0.54, 0).box(0.09, 0.09, 0.03, C.gold, 0, 0.5, -0.17, 1);
    } else {
      torso.box(0.36, 0.36, 0.18, C.pack, 0, 0.14, 0.24).box(0.24, 0.12, 0.04, C.packPocket, 0, 0.2, 0.34).box(0.36, 0.04, 0.19, C.packPocket, 0, 0.46, 0.24);
      torso.box(0.06, 0.34, 0.02, C.packDark, -0.13, 0.2, -0.16, 1).box(0.06, 0.34, 0.02, C.packDark, 0.13, 0.2, -0.16, 1);
    }
    if (outfit.scarf) torso.box(0.4, 0.1, 0.38, C.scarf, 0, 0.5, 0).box(0.12, 0.26, 0.05, C.scarf, -0.1, 0.25, -0.185);

    var arm = new B();
    arm.box(0.14, 0.32, 0.15, C.jacket, 0, -0.32, 0).box(0.145, 0.04, 0.155, C.stripe, 0, -0.18, 0).box(0.12, 0.12, 0.13, C.glove, 0, -0.44, 0);
    var leg = new B();
    leg.box(0.17, 0.42, 0.18, C.tights, 0, -0.42, 0).box(0.17, 0.06, 0.18, C.sock, 0, -0.46, 0).box(0.2, 0.08, 0.3, C.shoe, 0, -0.54, -0.05).box(0.21, 0.04, 0.31, C.sole, 0, -0.56, -0.05);
    return { head: head, torso: torso, arm: arm, leg: leg };
  }
  var OUTFITS = {
    classic: {},
    sunset: { colors: { cap: 0x6A2C91, capBrim: 0xFFD23F, jacket: 0xFF5C8A, jacketDark: 0xD93B6C, stripe: 0xFFE066, tights: 0x3A1F5C, sole: 0xFFD23F,
      pack: 0x7B3FA8, packDark: 0x4E2470, packPocket: 0xFFD23F } },
    ranger: { hat: 'ranger', colors: { cap: 0xA98A55, capBrim: 0x4E3B24, jacket: 0x3F8F4F, jacketDark: 0x2E6B3B, stripe: 0xF0D9A0, tights: 0x6B5335, sole: 0x4E3B24,
      shoe: 0x8A6B45, sock: 0xF0D9A0, pack: 0x8A5A30, packDark: 0x5E3D20, packPocket: 0xD9A860 } },
    scout: { hat: 'beanie', scarf: true, colors: { cap: 0xE63946, capBrim: 0xFFFFFF, jacket: 0xEAF4FF, jacketDark: 0x9CC3E8, stripe: 0x4DABF7, tights: 0x35507A,
      sole: 0x4DABF7, glove: 0xE63946, pack: 0x4DABF7, packDark: 0x2F7FC9, packPocket: 0xFFFFFF } },
    ninja: { hat: 'band', mask: true, colors: { cap: 0x1B1D2B, capBrim: 0xE63946, jacket: 0x262A40, jacketDark: 0xE63946, stripe: 0xE63946, tights: 0x1B1D2B,
      sole: 0xE63946, shoe: 0x262A40, sock: 0x262A40, glove: 0x1B1D2B, pack: 0x15172A, packDark: 0x0D0F18, packPocket: 0xE63946 } },
    pilot: { hat: 'helmet', colors: { cap: 0xF4F6FB, capBrim: 0xFF8A1F, jacket: 0xF4F6FB, jacketDark: 0xFF8A1F, stripe: 0x3D8BFF, tights: 0xD5DBE8, sole: 0xFF8A1F,
      sock: 0xFF8A1F, glove: 0xFF8A1F, pack: 0xC9D1E0, packDark: 0x8E99AF, packPocket: 0x3D8BFF } },
    champion: { hat: 'crown', cape: true, colors: { capBrim: 0xFFD23F, jacket: 0xFFD23F, jacketDark: 0xE89B00, stripe: 0xFFFFFF, tights: 0x4A2A8C, sole: 0xFFD23F,
      sock: 0xFFD23F, cape: 0x7B2CBF } }
  };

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

  function fox() {
    var body = new B();
    body.box(0.36, 0.3, 0.66, C.fox, 0, 0.2, 0.04).box(0.24, 0.18, 0.04, C.white, 0, 0.2, -0.3, 1);
    [[-0.12, -0.2], [0.12, -0.2], [-0.12, 0.26], [0.12, 0.26]].forEach(function (p) { body.box(0.11, 0.24, 0.11, C.foxDark, p[0], 0, p[1]); });
    body.box(0.4, 0.32, 0.32, C.fox, 0, 0.42, -0.38).box(0.4, 0.12, 0.03, C.white, 0, 0.42, -0.545, 1);
    body.box(0.18, 0.13, 0.16, C.white, 0, 0.44, -0.6).box(0.08, 0.07, 0.05, C.eye, 0, 0.52, -0.69, 1);
    [-1, 1].forEach(function (s) {
      body.box(0.07, 0.09, 0.03, C.eye, s * 0.11, 0.6, -0.545, 1);
      body.box(0.13, 0.17, 0.09, C.fox, s * 0.13, 0.74, -0.3).box(0.08, 0.08, 0.07, C.foxDark, s * 0.13, 0.86, -0.3);
    });
    // The tail turns about its root, so it is its own mesh.
    var tail = new B();
    tail.box(0.2, 0.2, 0.36, C.fox, 0, -0.1, 0.18).box(0.22, 0.22, 0.2, C.white, 0, -0.11, 0.44);
    return { body: body, tail: tail };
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
    return new B().box(70, 12, 30, C.mountain, 0, 0, 0, 0.95).box(44, 12, 22, C.mountainMid, -4, 12, 0, 0.95).box(24, 11, 15, C.mountainHigh, 2, 24, 0, 0.95)
      .box(12, 5, 9, C.snow, 2, 35, 0, 0.97).box(30, 9, 18, C.mountainMid, 44, 0, 4, 0.95).box(16, 8, 11, C.mountainHigh, 46, 9, 4, 0.95);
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
      b.at(p[0], 0.32, p[1]).cyl(p[2], p[2], 0.02, 9, C.lawn, C.lawn).pop();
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
  function igloo() {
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

  // ---- snow island ---------------------------------------------------------------------------
  // `lights`: bulb colours for the decorated tree.
  function pine(b, lights) {
    b = b || new B();
    b.box(0.32, 0.8, 0.32, C.trunk);
    [[1.7, 0.6], [1.3, 1.22], [0.92, 1.84], [0.52, 2.44]].forEach(function (t, i) {
      b.at(0, t[1], 0, 0, i * 0.5, 0).box(t[0], 0.62, t[0], i % 2 ? C.leaf : C.leafDark).box(t[0] * 0.82, 0.09, t[0] * 0.82, C.snow, 0, 0.62, 0);
      if (lights) [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (k, n) { b.box(0.15, 0.15, 0.15, lights[(i + n) % lights.length], k[0] * t[0] / 2, 0.16, k[1] * t[0] / 2, 1); });
      b.pop();
    });
    return lights ? b.box(0.28, 0.28, 0.1, C.gold, 0, 3.06, 0, 1) : b.box(0.2, 0.2, 0.2, C.snow, 0, 3.06, 0);
  }
  function crystals(b) {
    b = b || new B();
    [[0, 0, 0.24, 1.0, 0.05], [0.3, 0.1, 0.17, 0.66, -0.35], [-0.28, 0.06, 0.15, 0.56, 0.4], [0.06, -0.26, 0.13, 0.42, 0.3], [-0.1, 0.3, 0.12, 0.36, -0.3]].forEach(function (c, i) {
      b.at(c[0], 0, c[1], c[4] * 0.5, i * 1.3, c[4]).cyl(c[2], c[2], c[3], 5, i % 2 ? C.crystal : C.crystalDeep, C.crystalLight);
      b.at(0, c[3], 0).cyl(c[2], 0, c[2] * 1.4, 5, C.crystalLight).pop().pop();
    });
    return b;
  }
  // The fox's home: a snowy mound with a log doorway.
  function den() {
    var b = new B();
    b.cyl(1.25, 1.2, 0.06, 10, C.snow, C.snow);
    b.at(0, 0.06, 0).cyl(1.0, 0.82, 0.5, 8, C.rockDark, C.rock).pop().at(0, 0.56, 0).cyl(0.86, 0.4, 0.3, 8, C.snow, C.snow).pop();
    b.box(0.66, 0.56, 0.4, C.bark, 0, 0.06, 0.86).box(0.76, 0.1, 0.48, C.snow, 0, 0.62, 0.86).box(0.36, 0.38, 0.06, C.eye, 0, 0.06, 1.05, 1);
    pine(b.at(-1.25, 0, 0.55, 0, 0.4, 0, 0.42)).pop();
    b.box(0.34, 0.1, 0.34, C.wood, 1.3, 0, 0.85).box(0.24, 0.04, 0.24, C.blue, 1.3, 0.1, 0.85, 1);
    return b;
  }
  function snowman() {
    var b = new B();
    b.cyl(0.52, 0.46, 0.5, 8, C.snow, C.snow).at(0, 0.46, 0).cyl(0.4, 0.34, 0.42, 8, C.snow, C.snow).pop().box(0.42, 0.38, 0.4, C.snow, 0, 0.86, 0);
    b.box(0.44, 0.1, 0.04, C.eye, 0, 1.04, 0.2, 1).box(0.1, 0.07, 0.2, C.orange, 0, 0.94, 0.28);
    b.box(0.46, 0.1, 0.44, C.red, 0, 0.8, 0).box(0.12, 0.3, 0.06, C.red, 0.14, 0.52, 0.22);
    b.box(0.52, 0.05, 0.5, C.blue, 0, 1.24, 0).box(0.34, 0.2, 0.34, C.blue, 0, 1.29, 0);
    b.box(0.07, 0.07, 0.04, C.eye, 0, 0.6, 0.35, 1).box(0.07, 0.07, 0.04, C.eye, 0, 0.26, 0.47, 1);
    b.at(0.34, 0.66, 0, 0, 0, -0.9).box(0.05, 0.5, 0.05, C.trunkDark).pop().at(-0.34, 0.66, 0, 0, 0, 0.9).box(0.05, 0.5, 0.05, C.trunkDark).pop();
    return b;
  }
  function sled() {
    var b = new B();
    [-0.3, 0.3].forEach(function (x) {
      b.box(0.07, 0.07, 1.5, C.red, x, 0, 0).at(x, 0.03, 0.75, -0.7, 0, 0).box(0.07, 0.07, 0.36, C.red, 0, 0, 0.16).pop();
      b.box(0.06, 0.2, 0.06, C.woodDark, x, 0.07, -0.4).box(0.06, 0.2, 0.06, C.woodDark, x, 0.07, 0.35);
    });
    for (var i = 0; i < 4; i++) b.box(0.16, 0.05, 1.2, i & 1 ? C.plank : C.wood, -0.27 + i * 0.18, 0.27, -0.05);
    b.box(0.5, 0.12, 0.5, C.pink, 0, 0.32, -0.25).box(0.52, 0.04, 0.16, C.white, 0, 0.44, -0.25, 1);
    b.box(0.3, 0.26, 0.3, C.blue, 0.05, 0.32, 0.28).box(0.32, 0.05, 0.08, C.yellow, 0.05, 0.58, 0.28, 1).box(0.08, 0.05, 0.32, C.yellow, 0.05, 0.58, 0.28, 1);
    return b;
  }
  function campfire() {
    var b = new B();
    for (var i = 0; i < 7; i++) b.box(0.2, 0.14, 0.2, i & 1 ? C.rock : C.rockDark, Math.sin(i / 7 * PI * 2) * 0.46, 0, Math.cos(i / 7 * PI * 2) * 0.46);
    b.at(0, 0.05, 0, 0, 0.5, 0.35).box(0.14, 0.14, 0.7, C.bark).pop().at(0, 0.05, 0, 0, -0.6, -0.35).box(0.14, 0.14, 0.7, C.barkDark).pop();
    b.box(0.3, 0.34, 0.3, C.flame, 0, 0.12, 0, 1).box(0.2, 0.3, 0.2, C.orange, 0.05, 0.36, -0.03, 1).box(0.12, 0.24, 0.12, C.yellow, -0.02, 0.56, 0.02, 1);
    [-0.95, 0.95].forEach(function (x) {
      b.at(x, 0.17, -0.4, PI / 2, 0, 0).cyl(0.17, 0.17, 0.8, 8, C.bark, C.ring).pop().box(0.2, 0.05, 0.6, C.snow, x, 0.33, 0);
    });
    return b;
  }
  function cabin() {
    var b = new B(), slope = Math.atan2(0.85, 0.95);
    b.box(1.7, 0.1, 1.5, C.rockDark);
    for (var i = 0; i < 5; i++) b.box(1.5, 0.2, 1.3, i & 1 ? C.bark : C.barkDark, 0, 0.1 + i * 0.2, 0);
    b.at(0, 1.1, 0).prism([[-0.95, 0], [0.95, 0], [0, 0.85]], 1.5, C.barkDark, C.roof).pop();
    b.at(-0.475, 1.525, 0, 0, 0, slope).box(1.3, 0.09, 1.58, C.snow).pop().at(0.475, 1.525, 0, 0, 0, -slope).box(1.3, 0.09, 1.58, C.snow).pop();
    b.box(0.36, 0.6, 0.05, C.woodDark, -0.32, 0.1, 0.66, 1).box(0.36, 0.3, 0.05, C.yellow, 0.34, 0.5, 0.66, 1);
    b.box(0.04, 0.3, 0.06, C.woodDark, 0.34, 0.5, 0.665, 1).box(0.36, 0.04, 0.06, C.woodDark, 0.34, 0.63, 0.665, 1).box(0.5, 0.08, 0.22, C.plank, -0.32, 0.05, 0.8);
    b.box(0.26, 0.9, 0.26, C.rock, 0.5, 1.4, -0.3).box(0.32, 0.08, 0.32, C.snow, 0.5, 2.3, -0.3);
    b.at(0.84, 0, 0.45, 0, 0, 0.14).box(0.07, 1.2, 0.04, C.blue).box(0.07, 1.2, 0.04, C.pink, 0, 0, -0.14).pop();
    b.box(0.2, 0.16, 0.5, C.bark, -0.95, 0, -0.2).box(0.2, 0.16, 0.5, C.barkDark, -0.95, 0.16, -0.24).box(0.22, 0.05, 0.5, C.snow, -0.95, 0.32, -0.22);
    return b;
  }

  // ---- worlds -----------------------------------------------------------------------------------
  var SNOW = {
    grass: 0xF2F7FF, grassDark: 0xDCE8F8, lawn: 0xFFFFFF, path: 0x8FA3BF, pathAlt: 0x8296B3, groove: 0x566782, curb: 0x4A5A78, curbDark: 0x3D4C68,
    leaf: 0x2E7D5B, leafDark: 0x1F5E46, leafLight: 0xFFFFFF, moss: 0xFFFFFF, trunk: 0x6B4A35, trunkDark: 0x523726, bamboo: 0x7A5A44, bambooDark: 0x5E4433,
    rock: 0x6F7B96, rockLight: 0x95A3BD, rockDark: 0x525E7A, sand: 0xE4F1FB, sandDark: 0xB8D4EA, water: 0x1F4A86, waterDeep: 0x2F7FC9, foam: 0xF4FBFF,
    hill: 0xE6F0FB, hillDark: 0xC9DBF0, plot: 0xCFE3F5, plotEdge: 0x9DBDDD, mountain: 0x8FA3D9, mountainMid: 0xA3B5E3, mountainHigh: 0xBCCBF0
  };
  // One entry per island. animal: who is lost there (a key of Actors). fit: scale and height of each decoration.
  // meshes: the shapes only this world has; the ones every world shares are in build().
  var WORLDS = {
    jungle: {
      animal: 'penguin', colors: {},
      fit: { flowers: [1.3, 1.4], lantern: [1.05, 1.7], beach_ball: [1, 1.0], palm_tree: [1, 2.9], hammock: [0.72, 1.3], treehouse: [0.74, 3.5] },
      meshes: function () {
        return { tree: tree(), palm: palm(), bush: bush(), flowers: flowers(), stone: stone(), torch: torch(), habitat: igloo(),
          deco_flowers: flowers(new B().at(0, 0, 0, 0, 0, 0, 1.5)), deco_lantern: lantern(), deco_beach_ball: beachBall(),
          deco_palm_tree: palm(new B().at(-0.2, 0, 0, 0, 0, 0, 0.8)), deco_hammock: hammock(), deco_treehouse: treehouse() };
      }
    },
    snow: {
      animal: 'fox', colors: SNOW,
      fit: { snowman: [1.05, 1.5], crystals: [1, 2.0], sled: [0.95, 0.7], campfire: [1, 0.9], light_tree: [0.85, 3.3], cabin: [0.74, 2.4] },
      meshes: function () {
        return { pine: pine(), bush: bush(), crystals: crystals(), stone: stone(), torch: torch(), habitat: den(),
          deco_snowman: snowman(), deco_crystals: crystals(new B().at(0, 0, 0, 0, 0, 0, 1.5)), deco_sled: sled(), deco_campfire: campfire(),
          deco_light_tree: pine(null, [C.pink, C.yellow, C.blue, C.purple, C.red]), deco_cabin: cabin() };
      }
    }
  };
  // An id this build does not know (a newer host, or none) shows the first island.
  function world(id) {
    var known = WORLDS[id] ? id : 'jungle';
    return { id: known, animal: WORLDS[known].animal, fit: WORLDS[known].fit };
  }

  function upload(renderer, defs) {
    var out = {};
    Object.keys(defs).forEach(function (k) { out[k] = renderer.mesh(defs[k]); });
    return out;
  }
  function build(renderer, worldId) {
    var w = WORLDS[world(worldId).id];
    var defs = dressed(w.colors, function () {
      return Object.assign({ log: log(), branch: branch(), rock: rock(), hill: hill(), mountain: mountain(), cloud: cloud(), ground: ground(),
        island: island(), plot: plot(), water: water(), foam: disc(C.foam) }, w.meshes());
    });
    var p = penguin(), f = fox();
    return upload(renderer, Object.assign(defs, { star: star(), finish: finish(), finishLine: finishLine(), shadow: disc(0x000000),
      cube: new B().box(1, 1, 1, 0xFFFFFF, 0, -0.5, 0, 1), pengBody: p.body, pengFlipper: p.flipper, foxBody: f.body, foxTail: f.tail }));
  }
  // The explorer's four parts in one outfit; an unknown outfit is the first one.
  function kit(renderer, outfitId) {
    var outfit = OUTFITS[outfitId] || OUTFITS.classic;
    return upload(renderer, dressed(outfit.colors, function () { return explorer(outfit); }));
  }

  return { build: build, kit: kit, world: world, WORLDS: Object.keys(WORLDS), OUTFITS: Object.keys(OUTFITS) };
})();
