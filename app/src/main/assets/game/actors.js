// Posed characters and the cube particle system shared by the runner and the island.
var Actors = (function () {
  'use strict';
  var M = G3.M;

  // kit: her four parts in one outfit, from Models.kit.
  // pose: legL, legR, armL, armR (forward swing, radians), spreadL, spreadR (arms out sideways),
  // lean (torso pitch), head (pitch), turn (head yaw), bob (lift). All optional.
  function explorer(r, kit, root, pose, opts) {
    var p = pose || {}, bob = p.bob || 0;
    var hips = M.mul(root, M.trs(0, 0.56 + bob, 0, p.lean || 0, 0, 0));
    r.draw(kit.torso, hips, opts);
    r.draw(kit.head, M.mul(hips, M.trs(0, 0.6, 0, p.head || 0, p.turn || 0, 0)), opts);
    r.draw(kit.arm, M.mul(hips, M.trs(-0.3, 0.52, 0, p.armL || 0, 0, -(p.spreadL || 0))), opts);
    r.draw(kit.arm, M.mul(hips, M.trs(0.3, 0.52, 0, p.armR || 0, 0, p.spreadR || 0)), opts);
    r.draw(kit.leg, M.mul(root, M.trs(-0.11, 0.56 + bob, 0, p.legL || 0, 0, 0)), opts);
    r.draw(kit.leg, M.mul(root, M.trs(0.11, 0.56 + bob, 0, p.legR || 0, 0, 0)), opts);
  }

  function runPose(ms, out) {
    var s = Math.sin(ms * 0.0165);
    out.legL = s * 0.95; out.legR = -s * 0.95; out.armL = -s * 0.85; out.armR = s * 0.85;
    out.spreadL = 0.12; out.spreadR = 0.12; out.lean = -0.17; out.head = 0.12; out.turn = 0;
    out.bob = Math.abs(Math.cos(ms * 0.0165)) * 0.07;
    return out;
  }
  function idlePose(ms, out) {
    var s = Math.sin(ms * 0.003);
    out.legL = 0; out.legR = 0; out.armL = s * 0.06; out.armR = -s * 0.06; out.spreadL = 0.1; out.spreadR = 0.1;
    out.lean = 0; out.head = s * 0.04; out.turn = Math.sin(ms * 0.0011) * 0.25; out.bob = (s * 0.5 + 0.5) * 0.02;
    return out;
  }
  function cheerPose(ms, out) {
    var s = Math.sin(ms * 0.012);
    out.legL = 0.25 * Math.max(0, s); out.legR = 0.25 * Math.max(0, -s); out.armL = 0; out.armR = 0;
    out.spreadL = 2.5 + s * 0.3; out.spreadR = 2.5 - s * 0.3; out.lean = 0; out.head = -0.15; out.turn = 0;
    out.bob = Math.abs(s) * 0.22;
    return out;
  }

  // The animal lost on each island, named as Models.world().animal names it. flap: 0 resting, 1 wings out
  // or tail swung fully to one side.
  function penguin(r, meshes, root, flap, opts) {
    r.draw(meshes.pengBody, root, opts);
    r.draw(meshes.pengFlipper, M.mul(root, M.trs(-0.3, 0.52, 0, 0, 0, -(0.12 + flap * 1.1))), opts);
    r.draw(meshes.pengFlipper, M.mul(root, M.trs(0.3, 0.52, 0, 0, 0, 0.12 + flap * 1.1)), opts);
  }
  function fox(r, meshes, root, flap, opts) {
    r.draw(meshes.foxBody, root, opts);
    r.draw(meshes.foxTail, M.mul(root, M.trs(0, 0.4, 0.34, -0.5, (flap - 0.5) * 1.5, 0)), opts);
  }

  // ---- particles: small tumbling cubes ----------------------------------------------------
  function Particles(max) { this.items = []; this.max = max || 160; }
  Particles.prototype.emit = function (x, y, z, count, o) {
    for (var i = 0; i < count && this.items.length < this.max; i++) {
      var a = Math.random() * Math.PI * 2, sp = o.speed * (0.4 + Math.random() * 0.6);
      this.items.push({
        x: x + (Math.random() - 0.5) * (o.spread || 0), y: y + (Math.random() - 0.5) * (o.spread || 0), z: z + (Math.random() - 0.5) * (o.spread || 0),
        vx: Math.cos(a) * sp, vy: (o.up || 0) + Math.random() * sp, vz: Math.sin(a) * sp * (o.flat ? 0.3 : 1) + (o.drift || 0),
        life: 0, max: o.life * (0.7 + Math.random() * 0.6), size: o.size * (0.6 + Math.random() * 0.8),
        color: o.colors[(Math.random() * o.colors.length) | 0], gravity: o.gravity === undefined ? 9 : o.gravity,
        spin: Math.random() * 6, glow: o.glow || 0
      });
    }
  };
  Particles.prototype.update = function (dt) {
    for (var i = this.items.length - 1; i >= 0; i--) {
      var p = this.items[i];
      p.life += dt;
      if (p.life >= p.max) { this.items.splice(i, 1); continue; }
      p.vy -= p.gravity * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      if (p.y < 0.05 && p.gravity > 0) { p.y = 0.05; p.vy *= -0.35; p.vx *= 0.6; p.vz *= 0.6; }
    }
  };
  Particles.prototype.draw = function (r, cube) {
    for (var i = 0; i < this.items.length; i++) {
      var p = this.items[i], k = 1 - p.life / p.max, s = p.size * Math.min(1, k * 2.5);
      r.draw(cube, M.trs(p.x, p.y, p.z, p.spin + p.life * 5, p.spin * 2 + p.life * 7, 0, s),
        { mul: p.color, add: [p.color[0] * p.glow, p.color[1] * p.glow, p.color[2] * p.glow] });
    }
  };

  return { explorer: explorer, runPose: runPose, idlePose: idlePose, cheerPose: cheerPose, penguin: penguin, fox: fox, Particles: Particles };
})();
