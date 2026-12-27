(function (App) {
  "use strict";

  let audioCtx = null;

  function initWebAudio() {
    if (!audioCtx) {
      const AudioClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioClass) return null;
      audioCtx = new AudioClass();
    }
    if (audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function playSoftTap(freq = 520) {
    const ctx = initWebAudio();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    const t = ctx.currentTime;
    osc.type = "sine";
    osc.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.02, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.18);
  }

  function playVinylDropSfx() {
    const ctx = initWebAudio();
    if (!ctx) return;
    playSoftTap(280);
    const len = Math.floor(ctx.sampleRate * 0.14);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const grain = Math.random() < 0.04 ? Math.random() * 2 - 1 : Math.random() * 0.15 - 0.075;
      ch[i] = grain * (1 - i / len);
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = 1800;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.08, ctx.currentTime + 0.05);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.19);
    src.connect(bp);
    bp.connect(g);
    g.connect(ctx.destination);
    src.start(ctx.currentTime + 0.05);
  }

  function playShutterSfx() {
    const ctx = initWebAudio();
    if (!ctx) return;
    const len = Math.floor(ctx.sampleRate * 0.07);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.5);
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const hp = ctx.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.value = 1100;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.18, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.07);
    src.connect(hp);
    hp.connect(g);
    g.connect(ctx.destination);
    src.start();
  }

  function playPrinterMotorSfx() {
    const ctx = initWebAudio();
    if (!ctx) return;
    [0.05, 0.62, 1.22, 1.82].forEach((offset) => {
      const dur = 0.44;
      const t = ctx.currentTime + offset;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(115, t);
      osc.frequency.linearRampToValueAtTime(128, t + dur);
      const lp = ctx.createBiquadFilter();
      lp.type = "bandpass";
      lp.frequency.value = 420;
      lp.Q.value = 2.2;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.032, t + 0.04);
      g.gain.setValueAtTime(0.028, t + dur - 0.05);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(lp);
      lp.connect(g);
      g.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + dur + 0.02);
    });
    window.setTimeout(() => playShutterSfx(), 2320);
  }

  function playBlowSfx(step = 0) {
    const ctx = initWebAudio();
    if (!ctx) return;
    const len = Math.floor(ctx.sampleRate * 0.2);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      ch[i] = (Math.random() * 2 - 1) * (1 - i / len);
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buf;
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.setValueAtTime(760, ctx.currentTime);
    bp.frequency.exponentialRampToValueAtTime(240, ctx.currentTime + 0.2);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, ctx.currentTime);
    g.gain.linearRampToValueAtTime(0.055, ctx.currentTime + 0.025);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.2);
    noise.connect(bp);
    bp.connect(g);
    g.connect(ctx.destination);
    noise.start();

    const tones = [493.88, 554.37, 622.25, 739.99];
    playSoftTap(tones[step % tones.length]);
  }

  function playSuccessChord() {
    const ctx = initWebAudio();
    if (!ctx) return;
    [493.88, 622.25, 739.99, 987.77].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      const t = ctx.currentTime + i * 0.055;
      osc.type = "triangle";
      osc.frequency.value = freq;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.032, t + 0.025);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 1.05);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 1.1);
    });
  }

  // Shared HTMLAudio element unlocked on first user gesture (iOS Safari safe)
  const sharedTrackAudio = new Audio();
  sharedTrackAudio.loop = true;
  sharedTrackAudio.volume = 0.78;
  let sharedAudioUnlocked = false;

  function unlockSharedAudio() {
    if (sharedAudioUnlocked) return;
    sharedAudioUnlocked = true;
    try {
      sharedTrackAudio.src =
        "data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA";
      const p = sharedTrackAudio.play();
      if (p && p.then) {
        p.then(() => sharedTrackAudio.pause()).catch(() => {});
      }
    } catch (_) {
      // Ignore autoplay unlock errors
    }
  }

  App.audio = {
    initWebAudio,
    playSoftTap,
    playVinylDropSfx,
    playShutterSfx,
    playPrinterMotorSfx,
    playBlowSfx,
    playSuccessChord,
    sharedTrackAudio,
    unlockSharedAudio
  };
})((window.BdayApp = window.BdayApp || {}));
