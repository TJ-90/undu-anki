// Sound effects synthesised with Web Audio, so the app ships no audio files.
var Sfx = (function () {
  'use strict';
  var ctx = null, enabled = true, master = null;

  function ensure() {
    if (!enabled) return null;
    if (!ctx) {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC(); master = ctx.createGain(); master.gain.value = 0.5; master.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  // One enveloped oscillator note, optionally sliding in pitch.
  function tone(type, from, to, start, length, volume) {
    var c = ensure(); if (!c) return;
    var t = c.currentTime + start, osc = c.createOscillator(), gain = c.createGain();
    osc.type = type; osc.frequency.setValueAtTime(from, t);
    if (to !== from) osc.frequency.exponentialRampToValueAtTime(to, t + length);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(volume, t + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
    osc.connect(gain); gain.connect(master); osc.start(t); osc.stop(t + length + 0.02);
  }
  function noise(start, length, volume, cutoff) {
    var c = ensure(); if (!c) return;
    var n = Math.floor(c.sampleRate * length), buffer = c.createBuffer(1, n, c.sampleRate), data = buffer.getChannelData(0);
    for (var i = 0; i < n; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / n);
    var src = c.createBufferSource(), filter = c.createBiquadFilter(), gain = c.createGain();
    src.buffer = buffer; filter.type = 'lowpass'; filter.frequency.value = cutoff; gain.gain.value = volume;
    src.connect(filter); filter.connect(gain); gain.connect(master); src.start(c.currentTime + start);
  }

  var sounds = {
    lane: function () { tone('triangle', 520, 700, 0, 0.08, 0.16); },
    jump: function () { tone('square', 330, 760, 0, 0.2, 0.1); tone('triangle', 330, 760, 0, 0.2, 0.2); },
    slide: function () { noise(0, 0.32, 0.3, 1400); tone('triangle', 420, 200, 0, 0.22, 0.12); },
    land: function () { noise(0, 0.08, 0.2, 700); },
    star: function () { tone('triangle', 1047, 1047, 0, 0.09, 0.26); tone('triangle', 1568, 1568, 0.07, 0.16, 0.26); },
    hit: function () { tone('sawtooth', 220, 70, 0, 0.28, 0.26); noise(0, 0.18, 0.4, 900); },
    tick: function () { tone('triangle', 660, 660, 0, 0.12, 0.22); },
    go: function () { tone('triangle', 988, 988, 0, 0.3, 0.28); tone('triangle', 1319, 1319, 0.02, 0.3, 0.18); },
    win: function () { [523, 659, 784, 1047, 1319].forEach(function (f, i) { tone('triangle', f, f, i * 0.11, 0.3, 0.26); tone('square', f / 2, f / 2, i * 0.11, 0.2, 0.05); }); },
    lose: function () { [392, 330, 262].forEach(function (f, i) { tone('triangle', f, f * 0.97, i * 0.17, 0.3, 0.22); }); },
    combo: function () { [659, 880, 1175].forEach(function (f, i) { tone('square', f, f * 1.02, i * 0.055, 0.12, 0.07); tone('triangle', f, f, i * 0.055, 0.14, 0.2); }); noise(0, 0.2, 0.12, 3000); },
    tap: function () { tone('triangle', 700, 900, 0, 0.06, 0.14); },
    buy: function () { [784, 988, 1175, 1568].forEach(function (f, i) { tone('triangle', f, f, i * 0.06, 0.16, 0.22); }); },
    place: function () { tone('triangle', 300, 520, 0, 0.14, 0.24); noise(0.02, 0.1, 0.2, 800); },
    no: function () { tone('square', 200, 160, 0, 0.16, 0.1); tone('square', 180, 140, 0.12, 0.18, 0.1); }
  };

  return {
    setEnabled: function (on) { enabled = !!on; if (!enabled && ctx) ctx.suspend(); },
    unlock: ensure,
    play: function (name) { if (enabled && sounds[name]) try { sounds[name](); } catch (e) { /* sound is optional */ } }
  };
})();
