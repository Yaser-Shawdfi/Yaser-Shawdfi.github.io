/* Tiny chiptune engine: original background loops + sound effects, all synthesized with Web Audio (no files). */
(() => {
  let ctx = null, master = null, musicBus = null, sfxBus = null, noiseBuf = null;
  let muted = false;
  try { muted = localStorage.getItem('ywMuted') === '1'; } catch (e) {}

  function init() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = muted ? 0 : 1; master.connect(ctx.destination);
    musicBus = ctx.createGain(); musicBus.gain.value = 0.32; musicBus.connect(master);
    sfxBus = ctx.createGain(); sfxBus.gain.value = 0.6; sfxBus.connect(master);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return true;
  }
  const hz = m => 440 * Math.pow(2, (m - 69) / 12);

  function tone(bus, type, freq, t, dur, vol, opts = {}) {
    const o = ctx.createOscillator(), gn = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (opts.slide) o.frequency.exponentialRampToValueAtTime(opts.slide, t + dur);
    let node = o;
    if (opts.lp) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = opts.lp; o.connect(f); node = f; }
    node.connect(gn); gn.connect(bus);
    const a = opts.attack || 0.005;
    gn.gain.setValueAtTime(0.0001, t);
    gn.gain.exponentialRampToValueAtTime(vol, t + a);
    gn.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.start(t); o.stop(t + dur + 0.02);
  }
  function noise(bus, t, dur, vol, lp = 2000, hp = 0) {
    const s = ctx.createBufferSource(); s.buffer = noiseBuf;
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lp;
    const gn = ctx.createGain();
    let n = s; if (hp) { const h = ctx.createBiquadFilter(); h.type = 'highpass'; h.frequency.value = hp; s.connect(h); n = h; }
    n.connect(f); f.connect(gn); gn.connect(bus);
    gn.gain.setValueAtTime(vol, t); gn.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.start(t); s.stop(t + dur + 0.02);
  }

  /* ---------------- music ---------------- */
  const _ = null;
  const TRACKS = {
    // cozy room loop in C major: C - Am - F - G, twice with a lifted second half
    room: {
      bpm: 92, bass: [48, 45, 41, 43, 48, 45, 41, 43],
      lead: [
        [72, _, 76, 79, _, 76, 74, 72], [69, _, 72, 76, _, 74, 72, 69], [69, _, 72, 77, _, 76, 74, 72], [71, _, 74, 79, _, 77, 76, 74],
        [76, _, 79, 84, _, 83, 79, 76], [76, _, 72, 69, _, 72, 74, 76], [77, _, 76, 74, _, 72, 74, 77], [79, _, 77, 74, _, 71, 74, _]
      ],
      leadType: 'square', leadVol: 0.05, leadLp: 2400, hat: 0.012
    },
    // tense hunt loop in A minor: Am - F - C - G, faster and punchier
    hunt: {
      bpm: 138, bass: [45, 41, 48, 43, 45, 41, 48, 43],
      lead: [
        [69, 72, 76, 72, 69, 72, 76, 79], [77, 76, 72, 69, 72, 76, 77, 76], [76, 79, 84, 79, 76, 79, 84, 86], [83, 79, 74, 71, 74, 79, 83, 79],
        [81, _, 81, 79, 76, _, 72, 76], [77, _, 77, 76, 72, _, 69, 72], [76, _, 79, 81, 84, _, 81, 79], [74, 76, 79, 83, 86, 83, 79, 74]
      ],
      leadType: 'square', leadVol: 0.04, leadLp: 3200, hat: 0.02
    }
  };
  let track = null, step = 0, nextT = 0, timer = 0;

  function schedule() {
    if (!track) return;
    const T = TRACKS[track], dur = 60 / T.bpm / 2;      // eighth notes
    while (nextT < ctx.currentTime + 0.15) {
      const bar = Math.floor(step / 8) % 8, s = step % 8, root = T.bass[bar];
      // bass: root on 1 and 3, fifth on the "and" of 2 and 4
      const bn = s === 0 || s === 4 ? root : s === 3 || s === 7 ? root + 7 : null;
      if (bn) tone(musicBus, 'triangle', hz(bn), nextT, dur * 1.6, 0.11);
      const ln = T.lead[bar][s];
      if (ln) tone(musicBus, T.leadType, hz(ln), nextT, dur * 0.9, T.leadVol, { lp: T.leadLp });
      // soft chord shimmer at the start of each bar
      if (s === 0) (root % 12 === 9 ? [0, 3, 7] : [0, 4, 7]).forEach(iv => tone(musicBus, 'triangle', hz(root + 24 + iv), nextT, dur * 7, 0.018, { attack: 0.08 }));
      if (s % 2 === 1) noise(musicBus, nextT, 0.04, T.hat, 7000, 4000);
      if (track === 'hunt' && (s === 0 || s === 4)) noise(musicBus, nextT, 0.09, 0.05, 300);
      nextT += dur; step++;
    }
  }

  function music(name) {
    if (!init()) return;
    if (name === track) return;
    track = name; step = 0; nextT = ctx.currentTime + 0.05;
    clearInterval(timer);
    if (name) timer = setInterval(schedule, 25);
  }

  /* ---------------- sound effects ---------------- */
  const now = () => ctx.currentTime + 0.005;
  const S = {
    step(alt) { if (!init()) return; noise(sfxBus, now(), 0.05, 0.05, alt ? 900 : 700, 150); },
    blip() { if (!init()) return; tone(sfxBus, 'square', 500 + Math.random() * 140, now(), 0.035, 0.025, { lp: 2500 }); },
    open() { if (!init()) return; const t = now(); tone(sfxBus, 'square', hz(76), t, 0.07, 0.05, { lp: 3000 }); tone(sfxBus, 'square', hz(83), t + 0.06, 0.1, 0.05, { lp: 3000 }); },
    close() { if (!init()) return; const t = now(); tone(sfxBus, 'square', hz(79), t, 0.06, 0.04, { lp: 2500 }); tone(sfxBus, 'square', hz(72), t + 0.05, 0.08, 0.04, { lp: 2500 }); },
    bump() { if (!init()) return; tone(sfxBus, 'triangle', 160, now(), 0.08, 0.08, { slide: 90 }); },
    flag() { if (!init()) return; const t = now(); tone(sfxBus, 'triangle', hz(84), t, 0.12, 0.09); tone(sfxBus, 'square', hz(91), t + 0.05, 0.14, 0.04, { lp: 4000 }); },
    wrong() { if (!init()) return; const t = now(); tone(sfxBus, 'sawtooth', 150, t, 0.22, 0.07, { lp: 900, slide: 95 }); },
    spread() { if (!init()) return; tone(sfxBus, 'triangle', hz(57), now(), 0.12, 0.035, { slide: hz(52) }); },
    level() { if (!init()) return; const t = now(); [72, 76, 79, 84].forEach((m, i) => tone(sfxBus, 'square', hz(m), t + i * 0.09, 0.14, 0.05, { lp: 3500 })); },
    over() { if (!init()) return; const t = now(); [72, 67, 63, 60].forEach((m, i) => tone(sfxBus, 'square', hz(m), t + i * 0.16, 0.22, 0.05, { lp: 2200 })); },
    start() { if (!init()) return; const t = now(); [67, 72, 79].forEach((m, i) => tone(sfxBus, 'square', hz(m), t + i * 0.07, 0.12, 0.05, { lp: 3500 })); }
  };

  S.music = music;
  S.stop = () => music(null);
  S.setMuted = m => {
    muted = m; try { localStorage.setItem('ywMuted', m ? '1' : '0'); } catch (e) {}
    if (master) master.gain.setTargetAtTime(m ? 0 : 1, ctx.currentTime, 0.02);
  };
  Object.defineProperty(S, 'muted', { get: () => muted });
  S.track = () => track;
  S.state = () => (ctx ? ctx.state : 'none');
  window.SFX = S;
})();
