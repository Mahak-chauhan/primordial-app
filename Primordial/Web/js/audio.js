// ===================== SOUND =====================
// Everything you hear is synthesised live with Web Audio: no samples, no downloads.
// Each era has its own scale, tempo and instruments. The score is generated bar by bar and
// thickens as danger rises (setTension). Sound effects are tuned to the era's scale.
(function (root) {
  'use strict';
  const AC = root.AudioContext || root.webkitAudioContext;
  const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
  const pick = (a) => a[Math.floor(Math.random() * a.length)];

  // scale: semitones above root. prog: chord roots as scale degrees. voices: see VOICE below.
  const SCORE = {
    title: {
      root: 50,
      bpm: 60,
      scale: [0, 2, 4, 6, 7, 9, 11],
      prog: [0, 4, 1, 5],
      pad: 'glass',
      lead: 'bell',
      bass: 'sine',
      arp: 0.35,
      drum: null,
    },
    soup: {
      root: 50,
      bpm: 66,
      scale: [0, 2, 4, 6, 7, 9, 11],
      prog: [0, 1, 4, 1],
      pad: 'glass',
      lead: 'drop',
      bass: 'sine',
      arp: 0.5,
      drum: 'heart',
    },
    swap: {
      root: 40,
      bpm: 86,
      scale: [0, 1, 3, 5, 7, 8, 10],
      prog: [0, 1, 0, 6],
      pad: 'saw',
      lead: 'pluck',
      bass: 'grit',
      arp: 0.55,
      drum: 'tom',
    },
    nitro: {
      root: 45,
      bpm: 74,
      scale: [0, 2, 3, 5, 7, 9, 10],
      prog: [0, 3, 6, 3],
      pad: 'hollow',
      lead: 'bell',
      bass: 'sine',
      arp: 0.45,
      drum: 'heart',
    },
    oxygen: {
      root: 43,
      bpm: 80,
      scale: [0, 2, 4, 6, 8, 10],
      prog: [0, 1, 3, 2],
      pad: 'hollow',
      lead: 'drop',
      bass: 'grit',
      arp: 0.6,
      drum: 'tick',
    },
    merger: {
      root: 41,
      bpm: 70,
      scale: [0, 2, 4, 5, 7, 9, 11],
      prog: [0, 3, 5, 4],
      pad: 'warm',
      lead: 'bell',
      bass: 'sine',
      arp: 0.5,
      drum: 'heart',
      canon: true,
    },
    together: {
      root: 48,
      bpm: 98,
      scale: [0, 2, 3, 5, 7, 9, 10],
      prog: [0, 6, 3, 0],
      pad: 'warm',
      lead: 'marimba',
      bass: 'pluckbass',
      arp: 0.8,
      drum: 'tick',
    },
    land: {
      root: 50,
      bpm: 88,
      scale: [0, 2, 4, 7, 9],
      prog: [0, 3, 1, 4],
      pad: 'warm',
      lead: 'flute',
      bass: 'pluckbass',
      arp: 0.45,
      drum: 'shaker',
    },
    today: {
      root: 47,
      bpm: 108,
      scale: [0, 2, 3, 5, 7, 8, 10],
      prog: [0, 5, 2, 6],
      pad: 'saw',
      lead: 'pulse',
      bass: 'grit',
      arp: 0.7,
      drum: 'electro',
    },
    finale: {
      root: 50,
      bpm: 76,
      scale: [0, 2, 4, 5, 7, 9, 11],
      prog: [0, 4, 5, 3],
      pad: 'warm',
      lead: 'bell',
      bass: 'sine',
      arp: 0.7,
      drum: 'heart',
    },
  };

  const LOUD = 1.9; // make-up gain after the compressor; peaks stay under 0.6
  let ctx = null,
    master,
    musicBus,
    sfxBus,
    verb,
    echo,
    noiseBuf,
    timer = null;
  let vol = { music: 0.7, sfx: 0.8 },
    muted = false,
    cur = 'title',
    cfg = SCORE.title,
    tension = 0,
    step = 0,
    bar = 0,
    nextT = 0,
    motif = [],
    duckG;

  function build() {
    ctx = new AC();
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16;
    comp.ratio.value = 4;
    comp.attack.value = 0.004;
    comp.release.value = 0.22;
    master = ctx.createGain();
    master.gain.value = muted ? 0 : LOUD;
    comp.connect(master);
    master.connect(ctx.destination);
    duckG = ctx.createGain();
    duckG.connect(comp);
    musicBus = ctx.createGain();
    musicBus.gain.value = vol.music * 0.55;
    musicBus.connect(duckG);
    sfxBus = ctx.createGain();
    sfxBus.gain.value = vol.sfx * 0.8;
    sfxBus.connect(comp);
    // reverb: a decaying burst of filtered noise as the impulse response
    const len = Math.floor(ctx.sampleRate * 2.8),
      ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = ir.getChannelData(ch);
      let lp = 0;
      for (let i = 0; i < len; i++) {
        const k = i / len;
        lp += (Math.random() * 2 - 1 - lp) * (0.7 - 0.55 * k);
        d[i] = lp * Math.pow(1 - k, 2.6);
      }
    }
    verb = ctx.createConvolver();
    verb.buffer = ir;
    const vg = ctx.createGain();
    vg.gain.value = 0.9;
    verb.connect(vg);
    vg.connect(comp);
    // dotted echo
    echo = ctx.createDelay(1.5);
    echo.delayTime.value = 0.4;
    const fb = ctx.createGain();
    fb.gain.value = 0.34;
    const ef = ctx.createBiquadFilter();
    ef.type = 'lowpass';
    ef.frequency.value = 2200;
    echo.connect(ef);
    ef.connect(fb);
    fb.connect(echo);
    ef.connect(comp);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const nd = noiseBuf.getChannelData(0);
    for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
  }

  // one enveloped, panned output with optional sends
  function out(bus, t, peak, a, d, { pan = 0, wet = 0, ec = 0, hold = 0 } = {}) {
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(Math.max(0.0002, peak), t + a);
    if (hold) g.gain.setValueAtTime(Math.max(0.0002, peak), t + a + hold);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + hold + d);
    let o = g;
    if (ctx.createStereoPanner) {
      const p = ctx.createStereoPanner();
      p.pan.value = Math.max(-1, Math.min(1, pan));
      g.connect(p);
      o = p;
    }
    o.connect(bus);
    // sends follow the bus volume so muting music also mutes its reverb
    const v = bus === musicBus ? vol.music * 0.55 : vol.sfx * 0.8;
    if (wet) {
      const s = ctx.createGain();
      s.gain.value = wet * v;
      o.connect(s);
      s.connect(verb);
    }
    if (ec) {
      const s = ctx.createGain();
      s.gain.value = ec * v;
      o.connect(s);
      s.connect(echo);
    }
    return g;
  }
  function osc(type, f, t, dur, dest, det = 0) {
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    o.detune.value = det;
    o.connect(dest);
    o.start(t);
    o.stop(t + dur);
    return o;
  }
  function filt(type, f, q, dest) {
    const b = ctx.createBiquadFilter();
    b.type = type;
    b.frequency.value = f;
    b.Q.value = q;
    b.connect(dest);
    return b;
  }
  function noise(t, dur, dest) {
    const s = ctx.createBufferSource();
    s.buffer = noiseBuf;
    s.loop = true;
    s.connect(dest);
    s.start(t, Math.random() * 1.5);
    s.stop(t + dur);
    return s;
  }
  function fm(t, f, ratio, index, dur, dest) {
    const m = ctx.createOscillator(),
      mg = ctx.createGain(),
      c = ctx.createOscillator();
    m.frequency.value = f * ratio;
    mg.gain.setValueAtTime(f * index, t);
    mg.gain.exponentialRampToValueAtTime(1, t + dur * 0.6);
    m.connect(mg);
    mg.connect(c.frequency);
    c.frequency.setValueAtTime(f, t);
    c.connect(dest);
    m.start(t);
    c.start(t);
    m.stop(t + dur);
    c.stop(t + dur);
    return c;
  }

  const note = (deg, oct = 0) => {
    const s = cfg.scale,
      n = s.length;
    const o = Math.floor(deg / n);
    return cfg.root + s[((deg % n) + n) % n] + 12 * (o + oct);
  };

  const PAD = {
    glass(t, f, d, v) {
      const g = out(musicBus, t, v * 0.5, d * 0.4, d * 0.7, {
        wet: 0.8,
        pan: Math.random() * 0.8 - 0.4,
      });
      osc('sine', f, t, d * 1.2, g, -4);
      osc('sine', f * 2.001, t, d * 1.2, filt('lowpass', 1800, 0.3, g), 5);
    },
    warm(t, f, d, v) {
      const g = out(musicBus, t, v * 0.42, d * 0.3, d * 0.75, {
        wet: 0.55,
        pan: Math.random() * 0.6 - 0.3,
      });
      const lp = filt('lowpass', 500 + tension * 900, 0.6, g);
      osc('triangle', f, t, d * 1.15, lp, -7);
      osc('sawtooth', f, t, d * 1.15, lp, 7);
    },
    saw(t, f, d, v) {
      const g = out(musicBus, t, v * 0.3, d * 0.35, d * 0.7, {
        wet: 0.5,
        pan: Math.random() * 0.8 - 0.4,
      });
      const lp = filt('lowpass', 300, 2.5, g);
      lp.frequency.setValueAtTime(260, t);
      lp.frequency.linearRampToValueAtTime(420 + tension * 1500, t + d * 0.6);
      osc('sawtooth', f, t, d * 1.15, lp, -10);
      osc('sawtooth', f, t, d * 1.15, lp, 10);
    },
    hollow(t, f, d, v) {
      const g = out(musicBus, t, v * 0.34, d * 0.3, d * 0.75, {
        wet: 0.7,
        pan: Math.random() * 0.8 - 0.4,
      });
      const lp = filt('lowpass', 650 + tension * 700, 1, g);
      osc('square', f, t, d * 1.15, lp, -5);
      osc('triangle', f * 1.5, t, d * 1.15, lp, 4);
    },
  };
  const LEAD = {
    bell(t, f, v, p) {
      fm(
        t,
        f,
        3.01,
        1.6,
        1.6,
        out(musicBus, t, v * 0.34, 0.004, 1.5, { pan: p, wet: 0.55, ec: 0.35 }),
      );
    },
    drop(t, f, v, p) {
      const g = out(musicBus, t, v * 0.45, 0.004, 0.42, { pan: p, wet: 0.55, ec: 0.5 });
      const o = osc('sine', f * 0.82, t, 0.5, g);
      o.frequency.exponentialRampToValueAtTime(f * 1.02, t + 0.07);
    },
    pluck(t, f, v, p) {
      const g = out(musicBus, t, v * 0.3, 0.003, 0.4, { pan: p, wet: 0.4, ec: 0.3 });
      const lp = filt('lowpass', 3200, 5, g);
      lp.frequency.setValueAtTime(3200, t);
      lp.frequency.exponentialRampToValueAtTime(320, t + 0.25);
      osc('sawtooth', f, t, 0.45, lp);
    },
    marimba(t, f, v, p) {
      const g = out(musicBus, t, v * 0.55, 0.002, 0.34, { pan: p, wet: 0.25, ec: 0.15 });
      osc('sine', f, t, 0.4, g);
      const h = out(musicBus, t, v * 0.16, 0.001, 0.07, { pan: p });
      osc('sine', f * 3.93, t, 0.1, h);
    },
    flute(t, f, v, p) {
      const g = out(musicBus, t, v * 0.34, 0.07, 0.55, { pan: p, wet: 0.5, ec: 0.25 });
      const o = osc('triangle', f, t, 0.75, g);
      const l = ctx.createOscillator(),
        lg = ctx.createGain();
      l.frequency.value = 5.2;
      lg.gain.value = f * 0.008;
      l.connect(lg);
      lg.connect(o.frequency);
      l.start(t + 0.15);
      l.stop(t + 0.75);
      const n = out(musicBus, t, v * 0.05, 0.03, 0.2, { pan: p });
      noise(t, 0.3, filt('bandpass', f * 2, 3, n));
    },
    pulse(t, f, v, p) {
      const g = out(musicBus, t, v * 0.2, 0.003, 0.2, { pan: p, wet: 0.25, ec: 0.4 });
      osc('square', f, t, 0.25, filt('lowpass', 1400 + tension * 2200, 2, g));
    },
  };
  const BASS = {
    sine(t, f, d, v) {
      osc('sine', f, t, d + 0.1, out(musicBus, t, v * 0.7, 0.03, d));
    },
    grit(t, f, d, v) {
      const g = out(musicBus, t, v * 0.5, 0.01, d);
      const lp = filt('lowpass', 180 + tension * 500, 4, g);
      osc('sawtooth', f, t, d + 0.1, lp);
      osc('sine', f, t, d + 0.1, g);
    },
    pluckbass(t, f, d, v) {
      const g = out(musicBus, t, v * 0.75, 0.006, Math.min(d, 0.45));
      osc('triangle', f, t, 0.6, filt('lowpass', 700, 1, g));
    },
  };
  function kick(t, v, f = 52) {
    const g = out(musicBus, t, v, 0.003, 0.26);
    const o = osc('sine', f * 2.4, t, 0.32, g);
    o.frequency.exponentialRampToValueAtTime(f, t + 0.07);
  }
  function hat(t, v, f = 7500, d = 0.05) {
    noise(
      t,
      d + 0.02,
      filt('highpass', f, 0.7, out(musicBus, t, v, 0.002, d, { pan: Math.random() * 0.6 - 0.3 })),
    );
  }
  const DRUM = {
    heart(s, t) {
      if (tension > 0.3) {
        if (s === 0) kick(t, 0.55 * tension + 0.1);
        if (s === 3) kick(t, 0.35 * tension + 0.06);
        if (tension > 0.65 && s === 8) kick(t, 0.4);
        if (tension > 0.65 && s === 11) kick(t, 0.25);
      }
    },
    tom(s, t) {
      if (s === 0) kick(t, 0.55, 44);
      if (s === 6 || s === 10) kick(t, 0.2 + 0.3 * tension, 70);
      if (tension > 0.5 && s % 4 === 2) hat(t, 0.05, 4000, 0.09);
      if (tension > 0.6 && s === 14) kick(t, 0.4, 92);
    },
    tick(s, t) {
      if (s % 8 === 0) kick(t, 0.25 + 0.35 * tension, 50);
      if (s % 4 === 2) hat(t, 0.05 + 0.06 * tension);
      if (tension > 0.5 && s % 2 === 1) hat(t, 0.035);
    },
    shaker(s, t) {
      if (s % 2 === 0) hat(t, s % 4 === 2 ? 0.07 : 0.035, 5200, 0.07);
      if (s === 0 || s === 10) kick(t, 0.3 + 0.25 * tension, 55);
    },
    electro(s, t) {
      if (s % 4 === 0) kick(t, 0.4 + 0.25 * tension, 50);
      if (s % 4 === 2) hat(t, 0.07);
      if (tension > 0.4 && s % 2 === 1) hat(t, 0.04);
      if (s === 4 || s === 12) {
        noise(
          t,
          0.16,
          filt(
            'bandpass',
            1900,
            0.8,
            out(musicBus, t, 0.13 + 0.1 * tension, 0.002, 0.12, { wet: 0.2 }),
          ),
        );
      }
      if (s === 0) {
        const g = out(musicBus, t, 0.06, 0.002, 0.09, { ec: 0.2 });
        osc('sine', 988, t, 0.12, g);
      }
    }, // the hospital monitor
  };

  function newMotif() {
    let d = pick([0, 2, 4]);
    motif = [];
    for (let i = 0; i < 8; i++) {
      motif.push(Math.random() < 0.62 ? d : null);
      d += pick([-2, -1, -1, 1, 1, 2]);
      d = Math.max(-2, Math.min(9, d));
    }
  }
  function tick16(s, t, sp) {
    const deg = cfg.prog[bar % cfg.prog.length],
      barLen = sp * 16;
    if (s === 0) {
      [0, 2, 4].forEach((k, i) => PAD[cfg.pad](t + i * 0.03, mtof(note(deg + k, 1)), barLen, 0.3));
      if (tension > 0.55) PAD.saw(t, mtof(cfg.root - 12) * 1.03, barLen, 0.12 * tension); // a sour low rub when things get bad
      BASS[cfg.bass](
        t,
        mtof(note(deg, -1) < 28 ? note(deg, 0) : note(deg, -1)),
        barLen * 0.45,
        0.42,
      );
      if (bar % 4 === 0) newMotif();
    }
    if ((s === 8 || (s === 11 && tension > 0.35)) && tension > 0.12)
      BASS[cfg.bass](t, mtof(note(deg, -1) < 28 ? note(deg, 0) : note(deg, -1)), sp * 3, 0.34);
    // lead: a motif that repeats for four bars, then mutates
    if (s % 2 === 0) {
      const m = motif[s / 2];
      if (m != null && (bar % 4 !== 3 || s < 8) && Math.random() < cfg.arp + 0.35)
        LEAD[cfg.lead](
          t,
          mtof(note(deg + m, 2)),
          0.42 + Math.random() * 0.16,
          Math.random() * 0.9 - 0.45,
        );
      if (cfg.canon && motif[(s / 2 + 5) % 8] != null && bar % 2)
        LEAD.marimba(t + sp * 0.02, mtof(note(deg + motif[(s / 2 + 5) % 8], 1)), 0.24, 0.5);
    }
    // arpeggio fills in with tension
    if (
      tension > 0.25 &&
      s % (tension > 0.6 ? 1 : 2) === (tension > 0.6 ? 0 : 1) &&
      Math.random() < 0.35 + tension * 0.45
    )
      LEAD[cfg.lead](
        t,
        mtof(note(deg + [0, 2, 4, 7][s % 4], 1)),
        0.13 + 0.13 * tension,
        ((s % 4) - 1.5) * 0.4,
      );
    if (cfg.drum) DRUM[cfg.drum](s, t);
  }
  function pump() {
    if (!ctx || ctx.state !== 'running') return;
    const sp = 60 / cfg.bpm / 4;
    if (nextT < ctx.currentTime - 0.2) nextT = ctx.currentTime + 0.05; // tab was asleep: skip ahead, do not machine-gun
    while (nextT < ctx.currentTime + 0.16) {
      if (vol.music > 0) tick16(step, nextT + (step % 2 ? sp * 0.06 : 0), sp);
      nextT += sp;
      if (++step === 16) {
        step = 0;
        bar++;
      }
    }
  }
  function duck(amount = 0.45, time = 0.9) {
    const t = ctx.currentTime,
      g = duckG.gain;
    g.cancelScheduledValues(t);
    g.setValueAtTime(g.value, t);
    g.linearRampToValueAtTime(amount, t + 0.04);
    g.linearRampToValueAtTime(1, t + time);
  }

  // ---------- sound effects ----------
  const S = (t, peak, a, d, o) => out(sfxBus, t, peak, a, d, o);
  const SFX = {
    tap(t) {
      const o = osc('sine', 620, t, 0.08, S(t, 0.22, 0.002, 0.06));
      o.frequency.exponentialRampToValueAtTime(880, t + 0.05);
    },
    back(t) {
      const o = osc('sine', 620, t, 0.1, S(t, 0.2, 0.002, 0.07));
      o.frequency.exponentialRampToValueAtTime(400, t + 0.06);
    },
    nope(t) {
      osc('square', 150, t, 0.2, filt('lowpass', 600, 1, S(t, 0.2, 0.004, 0.14)));
      osc('square', 142, t + 0.09, 0.2, filt('lowpass', 600, 1, S(t + 0.09, 0.2, 0.004, 0.14)));
    },
    grow(t, n = 6) {
      n = Math.min(12, Math.max(3, n));
      for (let i = 0; i < n; i++) {
        const q = t + i * 0.042 + Math.random() * 0.02,
          f = mtof(note((i % 5) * 2, 1)) * (1 + Math.random() * 0.01);
        const o = osc(
          'sine',
          f * 0.6,
          q,
          0.16,
          S(q, 0.2, 0.004, 0.12, { pan: Math.random() * 1.4 - 0.7, wet: 0.25 }),
        );
        o.frequency.exponentialRampToValueAtTime(f * 1.6, q + 0.1);
      }
    },
    share(t) {
      for (let i = 0; i < 6; i++) {
        const q = t + i * 0.06;
        fm(
          q,
          mtof(note(i % 2 ? 6 - i : i + 3, 2)),
          2,
          2.4,
          0.22,
          S(q, 0.14, 0.003, 0.18, { pan: i % 2 ? 0.7 : -0.7, wet: 0.35, ec: 0.25 }),
        );
      }
      const g = S(t, 0.09, 0.15, 0.4, { wet: 0.3 });
      const b = filt('bandpass', 500, 3, g);
      b.frequency.linearRampToValueAtTime(3000, t + 0.45);
      noise(t, 0.6, b);
    },
    mutate(t) {
      for (let i = 0; i < 9; i++) {
        const q = t + i * 0.045;
        osc(
          pick(['square', 'sawtooth']),
          mtof(note(Math.floor(Math.random() * 12), 1)) * (Math.random() < 0.3 ? 1.06 : 1),
          q,
          0.07,
          filt(
            'bandpass',
            1200 + Math.random() * 2200,
            5,
            S(q, 0.26, 0.002, 0.05, { pan: Math.random() * 2 - 1, wet: 0.2 }),
          ),
        );
      }
      const g = S(t, 0.1, 0.02, 0.5, { wet: 0.3 });
      const o = osc('sawtooth', 70, t, 0.55, filt('lowpass', 900, 8, g));
      o.frequency.linearRampToValueAtTime(210, t + 0.45);
    },
    shelter(t) {
      [0, 2, 4].forEach((d, i) => {
        const g = S(t + i * 0.05, 0.16, 0.1, 0.7, { wet: 0.5 });
        osc('triangle', mtof(note(d, 0)), t + i * 0.05, 0.95, filt('lowpass', 700, 1, g));
      });
      const g = S(t, 0.12, 0.02, 0.45);
      const b = filt('lowpass', 1500, 1, g);
      b.frequency.exponentialRampToValueAtTime(120, t + 0.4);
      noise(t, 0.5, b);
    },
    gene(t) {
      [0, 2, 4, 7, 9].forEach((d, i) => {
        const q = t + 0.25 + i * 0.085;
        fm(
          q,
          mtof(note(d, 2)),
          2.005,
          1.4,
          0.9,
          S(q, 0.2, 0.003, 0.8, { pan: (i - 2) * 0.25, wet: 0.6, ec: 0.3 }),
        );
      });
      duck(0.5, 1.4);
    },
    death(t, n = 3) {
      n = Math.min(7, n);
      for (let i = 0; i < n; i++) {
        const q = t + 0.35 + i * 0.07;
        const o = osc(
          'sine',
          330 - i * 18,
          q,
          0.26,
          S(q, 0.16, 0.004, 0.2, { pan: Math.random() * 1.4 - 0.7, wet: 0.3 }),
        );
        o.frequency.exponentialRampToValueAtTime(70, q + 0.2);
        noise(q, 0.06, filt('bandpass', 900, 1, S(q, 0.12, 0.002, 0.05)));
      }
    },
    virus(t) {
      const g = S(t + 0.2, 0.8, 0.03, 0.7, { wet: 0.4 });
      const b = filt('bandpass', 900, 6, g);
      const o = osc('sawtooth', 110, t + 0.2, 0.8, b);
      const l = ctx.createOscillator(),
        lg = ctx.createGain();
      l.frequency.value = 19;
      lg.gain.value = 60;
      l.connect(lg);
      lg.connect(o.frequency);
      lg.connect(b.frequency);
      l.start(t + 0.2);
      l.stop(t + 1);
    },
    dose(t) {
      const g = S(t, 0.5, 0.01, 1.1, { wet: 0.6 });
      const o = osc('sine', 110, t, 1.2, g);
      o.frequency.exponentialRampToValueAtTime(34, t + 0.8);
      for (let i = 0; i < 3; i++)
        osc(
          'square',
          740,
          t + i * 0.16,
          0.1,
          filt('lowpass', 2200, 1, S(t + i * 0.16, 0.14, 0.003, 0.08)),
        );
      noise(t, 0.7, filt('lowpass', 500, 1, S(t, 0.22, 0.01, 0.6, { wet: 0.4 })));
      duck(0.35, 1.6);
    },
    event(t) {
      [0, 1, 0, 4].forEach((d, i) => {
        const q = t + i * 0.12;
        osc('triangle', mtof(note(d, 1)), q, 0.5, S(q, 0.22, 0.005, 0.4, { wet: 0.5, ec: 0.3 }));
      });
      const g = S(t, 0.3, 0.02, 1, { wet: 0.5 });
      const o = osc('sine', 60, t, 1.1, g);
      o.frequency.linearRampToValueAtTime(48, t + 1);
      duck(0.45, 1.5);
    },
    warn(t) {
      [0, 0.18].forEach((q) =>
        osc('triangle', mtof(note(1, 1)), t + q, 0.18, S(t + q, 0.16, 0.004, 0.13, { wet: 0.2 })),
      );
    },
    win(t) {
      [
        [0, 2, 4],
        [3, 5, 7],
        [4, 6, 8],
        [7, 9, 11],
      ].forEach((c, i) =>
        c.forEach((d, k) => {
          const q = t + i * 0.24 + k * 0.012,
            L = i === 3 ? 2 : 0.4;
          const g = S(q, 0.13, 0.01, L, { wet: 0.55, pan: (k - 1) * 0.4 });
          const lp = filt('lowpass', 2600, 0.8, g);
          osc('sawtooth', mtof(note(d, 1)), q, L + 0.1, lp, -6);
          osc('triangle', mtof(note(d, 1)), q, L + 0.1, lp, 6);
        }),
      );
      for (let i = 0; i < 8; i++) {
        const q = t + 0.95 + i * 0.07;
        fm(
          q,
          mtof(note(i * 2, 2)),
          2.01,
          1,
          0.8,
          S(q, 0.1, 0.003, 0.7, { pan: Math.random() * 1.6 - 0.8, wet: 0.6, ec: 0.3 }),
        );
      }
      duck(0.2, 3.2);
    },
    lose(t) {
      [4, 3, 1, 0].forEach((d, i) => {
        const q = t + i * 0.36,
          L = i === 3 ? 1.9 : 0.5;
        const g = S(q, 0.24, 0.03, L, { wet: 0.65 });
        const lp = filt('lowpass', 800, 1, g);
        const o = osc('triangle', mtof(note(d, 0)), q, L + 0.1, lp);
        if (i === 3) o.frequency.linearRampToValueAtTime(mtof(note(0, 0)) * 0.97, q + L);
        osc('sine', mtof(note(d, -1)), q, L + 0.1, g);
      });
      duck(0.15, 3.4);
    },
    star(t, i = 0) {
      fm(t, mtof(note(4 + i * 2, 2)), 3, 1.6, 0.9, S(t, 0.22, 0.003, 0.8, { wet: 0.5, ec: 0.2 }));
    },
    rank(t) {
      [
        [0, 4, 7],
        [5, 9, 12],
        [7, 11, 14],
        [12, 16, 19],
      ].forEach((c, i) =>
        c.forEach((d, k) => {
          const q = t + i * 0.19,
            L = i === 3 ? 1.9 : 0.3,
            g = S(q, 0.13, 0.01, L, { wet: 0.5, pan: (k - 1) * 0.4 });
          const lp = filt('lowpass', 3000, 0.8, g);
          osc('sawtooth', mtof(note(0, 1) + d), q, L + 0.1, lp, -5);
          osc('triangle', mtof(note(0, 1) + d), q, L + 0.1, lp, 5);
        }),
      );
      for (let i = 0; i < 6; i++) LEADs(t + 0.8 + i * 0.07, note(i * 2, 2));
      duck(0.25, 2.6);
    },
    data(t) {
      for (let i = 0; i < 4; i++)
        fm(
          t + i * 0.09,
          mtof(note(i * 2, 2)),
          2,
          1.2,
          0.18,
          S(t + i * 0.09, 0.1, 0.003, 0.14, { wet: 0.25 }),
        );
    },
    badge(t) {
      [0, 4, 7, 11].forEach((d, i) => LEADs(t + i * 0.07, note(d, 2)));
    },
  };
  function LEADs(t, m) {
    fm(t, mtof(m), 4, 1.2, 0.6, S(t, 0.15, 0.003, 0.5, { wet: 0.5 }));
  }

  const api = {
    ok: !!AC,
    SCORE,
    SFX,
    // must first run inside a tap or key press, because browsers block sound until then
    unlock() {
      if (!AC) return;
      try {
        if (!ctx) {
          build();
          nextT = ctx.currentTime + 0.1;
          newMotif();
          timer = setInterval(pump, 40);
        }
        if (ctx.state !== 'running') ctx.resume();
      } catch (e) {
        ctx = null;
      }
    },
    sfx(name, arg) {
      if (!ctx || ctx.state !== 'running' || muted || !vol.sfx) return;
      try {
        SFX[name](ctx.currentTime + 0.005, arg);
      } catch (e) {}
    },
    era(key) {
      if (!SCORE[key] || cur === key) return;
      cur = key;
      cfg = SCORE[key];
      step = 0;
      bar = 0;
      newMotif();
      if (ctx) {
        echo.delayTime.setTargetAtTime(Math.min(1.4, (60 / cfg.bpm) * 0.75), ctx.currentTime, 0.05);
        nextT = Math.max(nextT, ctx.currentTime + 0.35);
      }
    },
    setTension(x) {
      tension = Math.max(0, Math.min(1, x));
    },
    setVol(k, v) {
      vol[k] = v;
      if (ctx) {
        const t = ctx.currentTime;
        musicBus.gain.setTargetAtTime(vol.music * 0.55, t, 0.05);
        sfxBus.gain.setTargetAtTime(vol.sfx * 0.8, t, 0.05);
      }
    },
    setMuted(m) {
      muted = m;
      if (ctx) master.gain.setTargetAtTime(m ? 0 : LOUD, ctx.currentTime, 0.03);
    },
    sleep(on) {
      if (!ctx) return;
      if (on) ctx.suspend();
      else ctx.resume();
    },
    _probe() {
      return { ctx, master };
    },
  };
  root.SND = api;
})(window);
