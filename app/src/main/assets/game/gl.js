// A small flat-shaded WebGL renderer for blocky scenes: mesh building, one lit shader, a gradient sky.
var G3 = (function () {
  'use strict';

  // ---- 4x4 matrices, column-major ---------------------------------------------------------
  var M = {
    ident: function () { return new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]); },
    mul: function (a, b) {
      var o = new Float32Array(16);
      for (var c = 0; c < 4; c++) for (var r = 0; r < 4; r++) {
        o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
      }
      return o;
    },
    persp: function (fovY, aspect, near, far) {
      var f = 1 / Math.tan(fovY / 2), o = new Float32Array(16);
      o[0] = f / aspect; o[5] = f; o[10] = (far + near) / (near - far); o[11] = -1; o[14] = 2 * far * near / (near - far);
      return o;
    },
    look: function (eye, at, up) {
      var zx = eye[0] - at[0], zy = eye[1] - at[1], zz = eye[2] - at[2];
      var l = Math.hypot(zx, zy, zz); zx /= l; zy /= l; zz /= l;
      var xx = up[1] * zz - up[2] * zy, xy = up[2] * zx - up[0] * zz, xz = up[0] * zy - up[1] * zx;
      l = Math.hypot(xx, xy, xz); xx /= l; xy /= l; xz /= l;
      var yx = zy * xz - zz * xy, yy = zz * xx - zx * xz, yz = zx * xy - zy * xx;
      return new Float32Array([xx, yx, zx, 0, xy, yy, zy, 0, xz, yz, zz, 0,
        -(xx * eye[0] + xy * eye[1] + xz * eye[2]), -(yx * eye[0] + yy * eye[1] + yz * eye[2]),
        -(zx * eye[0] + zy * eye[1] + zz * eye[2]), 1]);
    },
    // Translate, then yaw (ry), pitch (rx), roll (rz), then scale. Angles in radians.
    trs: function (x, y, z, rx, ry, rz, sx, sy, sz) {
      rx = rx || 0; ry = ry || 0; rz = rz || 0;
      if (sx === undefined) sx = 1;
      if (sy === undefined) sy = sx;
      if (sz === undefined) sz = sx;
      var cx = Math.cos(rx), s1 = Math.sin(rx), cy = Math.cos(ry), s2 = Math.sin(ry), cz = Math.cos(rz), s3 = Math.sin(rz);
      // R = Ry * Rx * Rz
      var r00 = cy * cz + s2 * s1 * s3, r01 = -cy * s3 + s2 * s1 * cz, r02 = s2 * cx;
      var r10 = cx * s3, r11 = cx * cz, r12 = -s1;
      var r20 = -s2 * cz + cy * s1 * s3, r21 = s2 * s3 + cy * s1 * cz, r22 = cy * cx;
      return new Float32Array([r00 * sx, r10 * sx, r20 * sx, 0, r01 * sy, r11 * sy, r21 * sy, 0,
        r02 * sz, r12 * sz, r22 * sz, 0, x, y, z, 1]);
    },
    point: function (m, x, y, z) {
      return [m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14]];
    }
  };

  function rgb(hex) { return [((hex >> 16) & 255) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255]; }

  // ---- mesh building ------------------------------------------------------------------------
  // Shapes are appended through a matrix stack, so a model is merged into one mesh at build time.
  function Builder() { this.data = []; this.stack = [M.ident()]; }
  Builder.prototype.push = function (m) { this.stack.push(M.mul(this.stack[this.stack.length - 1], m)); return this; };
  Builder.prototype.pop = function () { this.stack.pop(); return this; };
  Builder.prototype.at = function (x, y, z, rx, ry, rz, s) { return this.push(M.trs(x, y, z, rx, ry, rz, s)); };

  // One flat face from a convex polygon. `shade` darkens each vertex (cheap ambient occlusion).
  Builder.prototype.face = function (points, color, shade) {
    var m = this.stack[this.stack.length - 1], w = [], i;
    for (i = 0; i < points.length; i++) w.push(M.point(m, points[i][0], points[i][1], points[i][2]));
    var ax = w[1][0] - w[0][0], ay = w[1][1] - w[0][1], az = w[1][2] - w[0][2];
    var bx = w[2][0] - w[0][0], by = w[2][1] - w[0][1], bz = w[2][2] - w[0][2];
    var nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx, l = Math.hypot(nx, ny, nz) || 1;
    nx /= l; ny /= l; nz /= l;
    for (i = 1; i < w.length - 1; i++) {
      var tri = [0, i, i + 1];
      for (var k = 0; k < 3; k++) {
        var v = w[tri[k]], s = shade ? shade[tri[k]] : 1;
        this.data.push(v[0], v[1], v[2], nx, ny, nz, color[0] * s, color[1] * s, color[2] * s);
      }
    }
    return this;
  };

  // Box centred on x and z, sitting on y. Sides fade darker toward the bottom.
  Builder.prototype.box = function (w, h, d, hex, x, y, z, ao) {
    var c = rgb(hex), x0 = (x || 0) - w / 2, x1 = (x || 0) + w / 2, y0 = y || 0, y1 = y0 + h, z0 = (z || 0) - d / 2, z1 = (z || 0) + d / 2;
    var lo = ao === undefined ? 0.8 : ao, side = [lo, lo, 1, 1];
    this.face([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], c, side);
    this.face([[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]], c, side);
    this.face([[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], c, side);
    this.face([[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], c, side);
    this.face([[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], c);
    this.face([[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], c, [lo, lo, lo, lo]);
    return this;
  };

  // Upright prism or cone with `sides` faces, sitting on y = 0.
  Builder.prototype.cyl = function (rBottom, rTop, h, sides, hex, capHex) {
    var c = rgb(hex), cap = rgb(capHex === undefined ? hex : capHex), top = [], bottom = [];
    for (var i = 0; i < sides; i++) {
      var a0 = i / sides * Math.PI * 2, a1 = (i + 1) / sides * Math.PI * 2;
      var p0 = [Math.sin(a0) * rBottom, 0, Math.cos(a0) * rBottom], p1 = [Math.sin(a1) * rBottom, 0, Math.cos(a1) * rBottom];
      var q0 = [Math.sin(a0) * rTop, h, Math.cos(a0) * rTop], q1 = [Math.sin(a1) * rTop, h, Math.cos(a1) * rTop];
      if (rTop > 0.0001) this.face([p0, p1, q1, q0], c, [0.8, 0.8, 1, 1]); else this.face([p0, p1, [0, h, 0]], c, [0.8, 0.8, 1]);
      top.push(q0); bottom.unshift(p0);
    }
    if (rTop > 0.0001) this.face(top, cap);
    this.face(bottom, cap, bottom.map(function () { return 0.8; }));
    return this;
  };

  // Extruded outline (points anticlockwise in x/y), centred on z.
  Builder.prototype.prism = function (outline, depth, hex, sideHex) {
    var c = rgb(hex), s = rgb(sideHex === undefined ? hex : sideHex), n = outline.length, z = depth / 2, i;
    for (i = 1; i < n - 1; i++) {
      this.face([[outline[0][0], outline[0][1], z], [outline[i][0], outline[i][1], z], [outline[i + 1][0], outline[i + 1][1], z]], c);
      this.face([[outline[0][0], outline[0][1], -z], [outline[i + 1][0], outline[i + 1][1], -z], [outline[i][0], outline[i][1], -z]], c);
    }
    for (i = 0; i < n; i++) {
      var a = outline[i], b = outline[(i + 1) % n];
      this.face([[a[0], a[1], z], [a[0], a[1], -z], [b[0], b[1], -z], [b[0], b[1], z]], s);
    }
    return this;
  };

  // ---- renderer -----------------------------------------------------------------------------
  var VS = [
    'attribute vec3 aPos; attribute vec3 aNormal; attribute vec3 aColor;',
    'uniform mat4 uModel, uView, uProj; uniform vec3 uCurve; uniform vec3 uSunDir, uSun, uSky, uGround; uniform vec2 uFog;',
    'varying vec3 vColor; varying float vFog;',
    'void main() {',
    '  vec4 world = uModel * vec4(aPos, 1.0);',
    '  vec3 n = normalize(mat3(uModel) * aNormal);',
    '  vec4 view = uView * world;',
    '  float d = max(0.0, -view.z - uCurve.z);',
    '  view.y -= uCurve.y * d * d; view.x += uCurve.x * d * d;',
    '  gl_Position = uProj * view;',
    '  vec3 light = mix(uGround, uSky, n.y * 0.5 + 0.5) + uSun * max(dot(n, uSunDir), 0.0);',
    '  vColor = aColor * light;',
    '  vFog = clamp((-view.z - uFog.x) / (uFog.y - uFog.x), 0.0, 1.0);',
    '}'].join('\n');
  var FS = [
    'precision mediump float;',
    'varying vec3 vColor; varying float vFog; uniform vec3 uFogColor, uMul, uAdd; uniform float uAlpha;',
    'void main() { gl_FragColor = vec4(mix(vColor * uMul + uAdd, uFogColor, vFog * vFog), uAlpha); }'].join('\n');
  var SKY_VS = 'attribute vec2 aPos; varying vec2 vUv; void main() { vUv = aPos * 0.5 + 0.5; gl_Position = vec4(aPos, 0.999, 1.0); }';
  var SKY_FS = [
    'precision mediump float;',
    'varying vec2 vUv; uniform vec3 uTop, uBottom, uGlow; uniform vec3 uSunAt;',  // uSunAt: x, y in 0..1, z = aspect
    'void main() {',
    '  vec3 c = mix(uBottom, uTop, smoothstep(0.35, 1.0, vUv.y));',
    '  vec2 d = (vUv - uSunAt.xy) * vec2(uSunAt.z, 1.0);',
    '  float r = length(d);',
    '  c += uGlow * (smoothstep(0.42, 0.0, r) * 0.3 + smoothstep(0.045, 0.04, r));',
    '  gl_FragColor = vec4(c, 1.0);',
    '}'].join('\n');

  function Renderer(canvas) {
    var gl = canvas.getContext('webgl', { antialias: true, alpha: false, powerPreference: 'high-performance' });
    if (!gl) throw new Error('WebGL is not available');
    this.gl = gl; this.canvas = canvas;
    this.program = this.link(VS, FS); this.sky = this.link(SKY_VS, SKY_FS);
    this.u = this.uniforms(this.program, ['uModel', 'uView', 'uProj', 'uCurve', 'uSunDir', 'uSun', 'uSky', 'uGround', 'uFog', 'uFogColor', 'uMul', 'uAdd', 'uAlpha']);
    this.su = this.uniforms(this.sky, ['uTop', 'uBottom', 'uGlow', 'uSunAt']);
    this.quad = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.quad);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
    this.later = [];
    gl.enable(gl.CULL_FACE);
  }

  Renderer.prototype.link = function (vs, fs) {
    var gl = this.gl, p = gl.createProgram();
    [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].forEach(function (pair) {
      var s = gl.createShader(pair[0]);
      gl.shaderSource(s, pair[1]); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
    });
    // Fixed slots, so both programs share one attribute layout.
    gl.bindAttribLocation(p, 0, 'aPos'); gl.bindAttribLocation(p, 1, 'aNormal'); gl.bindAttribLocation(p, 2, 'aColor');
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    return p;
  };
  Renderer.prototype.uniforms = function (program, names) {
    var gl = this.gl, out = {};
    names.forEach(function (n) { out[n] = gl.getUniformLocation(program, n); });
    return out;
  };

  Renderer.prototype.mesh = function (builder) {
    var gl = this.gl, buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(builder.data), gl.STATIC_DRAW);
    return { buffer: buffer, count: builder.data.length / 9 };
  };
  Renderer.prototype.free = function (mesh) { this.gl.deleteBuffer(mesh.buffer); };

  // Match the drawing buffer to the element size, capped so weak GPUs are not asked for 3x pixels.
  Renderer.prototype.resize = function () {
    var c = this.canvas, ratio = Math.min(window.devicePixelRatio || 1, 2);
    var w = Math.max(1, Math.round(c.clientWidth * ratio)), h = Math.max(1, Math.round(c.clientHeight * ratio));
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    return w / h;
  };

  Renderer.prototype.begin = function (camera, env) {
    var gl = this.gl, aspect = this.resize();
    // Portrait screens keep the vertical field of view; wide screens narrow it so the track stays framed.
    var fov = aspect > 1 ? camera.fov * 0.72 : camera.fov;
    this.view = M.look(camera.eye, camera.at, [0, 1, 0]);
    this.proj = M.persp(fov, aspect, 0.3, 400);
    this.viewProj = M.mul(this.proj, this.view);
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.clearColor(env.fog[0], env.fog[1], env.fog[2], 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    gl.useProgram(this.sky);
    gl.disable(gl.DEPTH_TEST); gl.depthMask(false);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.quad);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.disableVertexAttribArray(1); gl.disableVertexAttribArray(2);
    gl.uniform3fv(this.su.uTop, env.skyTop); gl.uniform3fv(this.su.uBottom, env.skyBottom);
    gl.uniform3fv(this.su.uGlow, env.glow); gl.uniform3f(this.su.uSunAt, env.sunAt[0], env.sunAt[1], aspect);
    gl.drawArrays(gl.TRIANGLES, 0, 6);

    gl.useProgram(this.program);
    gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.BLEND);
    gl.enableVertexAttribArray(1); gl.enableVertexAttribArray(2);
    gl.uniformMatrix4fv(this.u.uView, false, this.view); gl.uniformMatrix4fv(this.u.uProj, false, this.proj);
    gl.uniform3fv(this.u.uCurve, env.curve || [0, 0, 0]);
    gl.uniform3fv(this.u.uSunDir, env.sunDir); gl.uniform3fv(this.u.uSun, env.sun);
    gl.uniform3fv(this.u.uSky, env.ambientSky); gl.uniform3fv(this.u.uGround, env.ambientGround);
    gl.uniform2f(this.u.uFog, env.fogNear, env.fogFar); gl.uniform3fv(this.u.uFogColor, env.fog);
    this.later.length = 0; this.env = env; this.far = false;
  };

  var WHITE = [1, 1, 1], BLACK = [0, 0, 0];
  // opts: mul (colour multiply), add (colour add, for flashes and glow), alpha (drawn after opaque meshes),
  // far (distant backdrop: no world bend, no fog).
  Renderer.prototype.draw = function (mesh, model, opts) {
    if (opts && opts.alpha !== undefined && opts.alpha < 1) { this.later.push([mesh, model, opts]); return; }
    this.submit(mesh, model, opts);
  };
  Renderer.prototype.submit = function (mesh, model, opts) {
    var gl = this.gl, u = this.u;
    gl.bindBuffer(gl.ARRAY_BUFFER, mesh.buffer);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 36, 0);
    gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 36, 12);
    gl.vertexAttribPointer(2, 3, gl.FLOAT, false, 36, 24);
    var far = !!(opts && opts.far);
    if (far !== this.far) {
      this.far = far;
      if (far) { gl.uniform3f(u.uCurve, 0, 0, 0); gl.uniform2f(u.uFog, 1e5, 2e5); }
      else { gl.uniform3fv(u.uCurve, this.env.curve || [0, 0, 0]); gl.uniform2f(u.uFog, this.env.fogNear, this.env.fogFar); }
    }
    gl.uniformMatrix4fv(u.uModel, false, model);
    gl.uniform3fv(u.uMul, (opts && opts.mul) || WHITE); gl.uniform3fv(u.uAdd, (opts && opts.add) || BLACK);
    gl.uniform1f(u.uAlpha, opts && opts.alpha !== undefined ? opts.alpha : 1);
    gl.drawArrays(gl.TRIANGLES, 0, mesh.count);
  };
  Renderer.prototype.end = function () {
    var gl = this.gl;
    if (!this.later.length) return;
    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
    for (var i = 0; i < this.later.length; i++) this.submit(this.later[i][0], this.later[i][1], this.later[i][2]);
    gl.depthMask(true); gl.disable(gl.BLEND);
  };

  // World point to CSS pixels inside the canvas; null when it is behind the camera.
  Renderer.prototype.project = function (x, y, z) {
    var m = this.viewProj;
    if (!m) return null;   // nothing drawn yet
    var w = m[3] * x + m[7] * y + m[11] * z + m[15];
    if (w <= 0) return null;
    var px = (m[0] * x + m[4] * y + m[8] * z + m[12]) / w, py = (m[1] * x + m[5] * y + m[9] * z + m[13]) / w;
    return [(px * 0.5 + 0.5) * this.canvas.clientWidth, (1 - (py * 0.5 + 0.5)) * this.canvas.clientHeight];
  };

  return { M: M, rgb: rgb, Builder: Builder, Renderer: Renderer };
})();
