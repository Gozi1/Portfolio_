/* =====================================================================
   SOUND — calm lo-fi under water, synthesised live (no audio files).
   - Music: slow (64 bpm), warm electric-piano chords (major/minor 9ths), a soft pad, round
     bass, brushed drums with lazy swing, gentle tape wobble and a little vinyl.
     The deeper you go, the more muffled it gets and the drums fade out until only the
     chords and the pad are left.
   - Movement: a continuous, filtered water rush that rises smoothly with how fast you
     scroll or swim (never a trigger, so it can't click or jar).
   - Changing depth zone: a soft singing-bowl tone, a step lower for every zone down.
   - Opening or closing a row: a small, quiet bubble.
   - The whale: a long, low, far-away call.
   ===================================================================== */
export const Sound = (() => {
  let ctx, master, uw, waveG, waveF, music, drums, flowG, flowF, wow, noise, on = false, next = 0, step = 0, lastLevel = 0;
  const BPM = 64, SPB = 60 / BPM;
  // Fmaj9 · Em9 · Dm9 · Cmaj9 (voiced low and open)
  const CHORDS = [[41, 52, 57, 60, 67], [40, 50, 55, 59, 66], [38, 48, 53, 57, 64], [36, 47, 52, 55, 62]];
  const PENTA = [69, 72, 74, 76, 79];
  const BOWL = [76, 72, 69, 67, 64];   // zone 0..4, each a step lower
  const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
  // connect the tape wobble to a note, and let go of it when the note ends (no leak)
  const wobble = o => { wow.connect(o.detune); o.addEventListener('ended', () => { try { wow.disconnect(o.detune); } catch (_) {} }); };

  function buf(sec, kind) {
    const b = ctx.createBuffer(1, ctx.sampleRate * sec | 0, ctx.sampleRate), d = b.getChannelData(0);
    let l = 0;
    for (let i = 0; i < d.length; i++) {
      const w = Math.random() * 2 - 1;
      if (kind === 'brown') { l = (l + 0.02 * w) / 1.02; d[i] = l * 3.5; }
      else if (kind === 'crackle') d[i] = Math.random() < 0.0004 ? (Math.random() * 2 - 1) * 0.6 : w * 0.006;
      else d[i] = w;
    }
    return b;
  }

  function init() {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0;
    uw = ctx.createBiquadFilter(); uw.type = 'lowpass'; uw.frequency.value = 14000; uw.Q.value = 0.5;
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -20; comp.ratio.value = 3;
    uw.connect(master); master.connect(comp); comp.connect(ctx.destination);

    // the sea: slow swell of brown noise
    const src = ctx.createBufferSource(); src.buffer = buf(8, 'brown'); src.loop = true;
    waveF = ctx.createBiquadFilter(); waveF.type = 'lowpass'; waveF.frequency.value = 500;
    waveG = ctx.createGain(); waveG.gain.value = 0.22;
    const lfo = ctx.createOscillator(); lfo.frequency.value = 0.07;
    const lfoG = ctx.createGain(); lfoG.gain.value = 0.12;
    lfo.connect(lfoG); lfoG.connect(waveG.gain); lfo.start();
    src.connect(waveF); waveF.connect(waveG); waveG.connect(uw); src.start();

    // movement: water rushing past, follows speed (see flow())
    const fsrc = ctx.createBufferSource(); fsrc.buffer = buf(4, 'brown'); fsrc.loop = true;
    flowF = ctx.createBiquadFilter(); flowF.type = 'bandpass'; flowF.frequency.value = 350; flowF.Q.value = 0.7;
    flowG = ctx.createGain(); flowG.gain.value = 0;
    fsrc.connect(flowF); flowF.connect(flowG); flowG.connect(uw); fsrc.start();

    // vinyl, barely there
    const cr = ctx.createBufferSource(); cr.buffer = buf(6, 'crackle'); cr.loop = true;
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 1800;
    const crG = ctx.createGain(); crG.gain.value = 0.18;
    cr.connect(hp); hp.connect(crG); crG.connect(uw); cr.start();

    // tape wobble: one slow LFO bends every note's pitch a few cents
    wow = ctx.createGain(); wow.gain.value = 7;
    const wowO = ctx.createOscillator(); wowO.frequency.value = 0.45; wowO.connect(wow); wowO.start();

    // music bus: warm lowpass + soft echo; drums on their own bus so depth can fade them
    music = ctx.createGain(); music.gain.value = 0.6;
    const mLP = ctx.createBiquadFilter(); mLP.type = 'lowpass'; mLP.frequency.value = 1800; mLP.Q.value = 0.4;
    const dl = ctx.createDelay(1.5); dl.delayTime.value = SPB * 0.75;
    const fb = ctx.createGain(); fb.gain.value = 0.32;
    const dlf = ctx.createBiquadFilter(); dlf.type = 'lowpass'; dlf.frequency.value = 1200;
    const wet = ctx.createGain(); wet.gain.value = 0.25;
    music.connect(mLP); mLP.connect(uw); mLP.connect(dl); dl.connect(dlf); dlf.connect(fb); fb.connect(dl); dlf.connect(wet); wet.connect(uw);
    drums = ctx.createGain(); drums.gain.value = 1; drums.connect(music);

    noise = buf(1, 'white');
    next = ctx.currentTime + 0.1;
    setInterval(schedule, 40);
  }

  // electric piano: sine with a soft bell partial and slow tremolo, long gentle release
  function keys(m, t, dur, v) {
    const o1 = ctx.createOscillator(), o2 = ctx.createOscillator(), g = ctx.createGain(), g2 = ctx.createGain();
    const trem = ctx.createOscillator(), tg = ctx.createGain();
    o1.type = 'sine'; o1.frequency.value = mtof(m); o1.detune.value = Math.random() * 6 - 3;
    o2.type = 'sine'; o2.frequency.value = mtof(m) * 3.0; g2.gain.value = 0.05;
    wobble(o1); wobble(o2);
    trem.frequency.value = 3.2; tg.gain.value = v * 0.12; trem.connect(tg); tg.connect(g.gain);
    o1.connect(g); o2.connect(g2); g2.connect(g); g.connect(music);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.035);
    g.gain.exponentialRampToValueAtTime(v * 0.45, t + 1.1); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    g2.gain.setValueAtTime(0.05, t); g2.gain.exponentialRampToValueAtTime(0.001, t + 0.6);
    for (const o of [o1, o2, trem]) { o.start(t); o.stop(t + dur + 0.05); }
  }
  // a soft pad under the chord: two detuned saws through a dark filter, slow in and out
  function pad(ch, t, dur) {
    const f = ctx.createBiquadFilter(), g = ctx.createGain();
    f.type = 'lowpass'; f.frequency.value = 700; f.Q.value = 0.3;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.022, t + dur * 0.35); g.gain.linearRampToValueAtTime(0, t + dur);
    f.connect(g); g.connect(music);
    for (const m of ch.slice(1, 4)) for (const d of [-6, 6]) {
      const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = mtof(m); o.detune.value = d;
      wobble(o); o.connect(f); o.start(t); o.stop(t + dur + 0.05);
    }
  }
  function bass(m, t, dur) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'sine'; o.frequency.value = mtof(m); o.connect(g); g.connect(music);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.2, t + 0.04); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.start(t); o.stop(t + dur + 0.05);
  }
  function kick(t) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.setValueAtTime(90, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.12);
    g.gain.setValueAtTime(0.3, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);
    o.connect(g); g.connect(drums); o.start(t); o.stop(t + 0.4);
  }
  // brush: noise with a soft attack instead of a snap
  function brush(t, freq, v, len) {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noise; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 0.6;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    s.connect(f); f.connect(g); g.connect(drums); s.start(t, Math.random() * 0.5); s.stop(t + len + 0.02);
  }

  function play(s, t) {
    const bar = Math.floor(s / 8) % 4, pos = s % 8, tt = t + (pos % 2 ? SPB * 0.12 : 0), ch = CHORDS[bar];
    if (pos === 0) {
      ch.slice(1).forEach((m, i) => keys(m, tt + i * 0.03, SPB * 4.2, 0.05));   // a slow, rolled chord
      pad(ch, tt, SPB * 4);
      bass(ch[0], tt, SPB * 2.2);
    }
    if (pos === 5) bass(ch[0] + 7, tt, SPB * 1.2);
    if ((pos === 3 || pos === 6) && Math.random() < 0.35) keys(PENTA[Math.random() * PENTA.length | 0], tt, SPB * 2, 0.025);
    if (pos === 0 || (pos === 5 && Math.random() < 0.6)) kick(tt);
    if (pos === 4) brush(tt, 1400, 0.07, 0.3);
    if (pos % 2 === 1) brush(tt, 6500, 0.012, 0.06);
  }
  function schedule() {
    if (!on) return;
    if (next < ctx.currentTime - 0.1) next = ctx.currentTime + 0.05; // tab was hidden: skip ahead
    while (next < ctx.currentTime + 0.25) { play(step, next); next += SPB / 2; step++; }
  }

  // depth 0..1, storm 0..1, land: above the waterline
  function update(depth, storm, land) {
    if (!ctx || !on) return;
    const t = ctx.currentTime;
    uw.frequency.setTargetAtTime(land ? 14000 : 6000 * Math.pow(450 / 6000, depth), t, 0.5);
    waveG.gain.setTargetAtTime(land ? 0.3 : 0.18 + depth * 0.1, t, 0.6);
    waveF.frequency.setTargetAtTime(land ? 900 : 380, t, 0.6);
    drums.gain.setTargetAtTime(Math.max(0, 1 - depth * 1.6), t, 1.2);   // drums fade out below the reef
  }

  // speed: how fast you're moving through the water (scroll + fish), roughly px per frame
  function flow(speed) {
    if (!ctx || !on) return;
    const t = ctx.currentTime, k = Math.min(1, Math.max(0, (speed - 2) / 40));
    flowG.gain.setTargetAtTime(k * k * 0.5, t, k > flowG.gain.value ? 0.12 : 0.5);   // swells in, fades out slowly
    flowF.frequency.setTargetAtTime(260 + k * 700, t, 0.2);
  }

  // entered a new depth zone (0 = shore ... 4 = deep): a soft singing-bowl tone
  function level(zone) {
    if (!ctx || !on) return;
    const now = ctx.currentTime;
    if (now - lastLevel < 1.2) return;   // racing through zones never stacks tones
    lastLevel = now;
    const t = now + 0.05, f0 = mtof(BOWL[Math.max(0, Math.min(4, zone))]);
    for (const [r, v, d] of [[1, 0.06, 4.5], [2.76, 0.018, 2.5], [5.4, 0.006, 1.5]]) {   // bowl partials
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine'; o.frequency.value = f0 * r; wobble(o);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.08); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(g); g.connect(music); o.start(t); o.stop(t + d + 0.05);
    }
  }

  // a row opening (or closing): one small bubble
  function bubble(open) {
    if (!ctx || !on) return;
    const t = ctx.currentTime + 0.01, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(open ? 380 : 620, t); o.frequency.exponentialRampToValueAtTime(open ? 760 : 340, t + 0.12);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.05, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
    o.connect(g); g.connect(uw); o.start(t); o.stop(t + 0.22);
  }

  // A long, low, rising-then-falling moan, filtered so it sounds far away.
  function whale() {
    if (!ctx || !on) return;
    const t = ctx.currentTime + 0.05;
    const o = ctx.createOscillator(), o2 = ctx.createOscillator(), vib = ctx.createOscillator(), vibG = ctx.createGain();
    const f = ctx.createBiquadFilter(), g = ctx.createGain();
    o.type = 'sine'; o2.type = 'triangle';
    for (const [osc, k] of [[o, 1], [o2, 0.5]]) {
      osc.frequency.setValueAtTime(105 * k, t);
      osc.frequency.linearRampToValueAtTime(165 * k, t + 1.6);
      osc.frequency.exponentialRampToValueAtTime(68 * k, t + 4.4);
    }
    vib.frequency.value = 4.5; vibG.gain.value = 3; vib.connect(vibG); vibG.connect(o.frequency);
    f.type = 'bandpass'; f.frequency.value = 280; f.Q.value = 1.1;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.16, t + 1.3); g.gain.exponentialRampToValueAtTime(0.0001, t + 5);
    o.connect(f); o2.connect(f); f.connect(g); g.connect(uw);
    for (const osc of [o, o2, vib]) { osc.start(t); osc.stop(t + 5.1); }
  }

  function toggle() {
    if (!ctx) init();
    on = !on;
    const t = ctx.currentTime;
    if (on) { ctx.resume(); next = Math.max(next, t + 0.05); master.gain.setTargetAtTime(0.8, t, 0.8); }
    else master.gain.setTargetAtTime(0, t, 0.4);
    return on;
  }
  return { update, toggle, whale, flow, level, bubble };
})();
