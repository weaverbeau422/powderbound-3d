// Powderbound • procedural snow, runners and chimes. Times are in seconds.
const sound = (() => {
  let ctx, master, noise, wind, runners, muted = false;
  let lastCoin = -Infinity, streak = 0;

  function hiss(frequency, type = 'bandpass') {
    const source = ctx.createBufferSource();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    source.buffer = noise;
    source.loop = true;
    filter.type = type;
    filter.frequency.value = frequency;
    filter.Q.value = 0.75;
    gain.gain.value = 0;
    source.connect(filter).connect(gain).connect(master);
    return { source, hz: filter.frequency, level: gain.gain };
  }

  // Called from a user gesture. Keep a single context across retries.
  function unlock() {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return;
    try {
      if (!ctx || ctx.state === 'closed') {
        ctx = new Audio();
        master = ctx.createGain();
        master.gain.value = muted ? 0 : 0.68;
        master.connect(ctx.destination);
        noise = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
        const data = noise.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
        wind = hiss(300, 'lowpass');
        runners = hiss(1300);
        wind.source.start();
        runners.source.start(0, 1.23);
      }
      if (ctx.state !== 'running') ctx.resume().catch(() => {});
    } catch {
      // Audio can be unavailable in embedded browsers or under device limits.
      ctx = null;
    }
  }

  function mute(value) {
    muted = !!value;
    if (ctx) master.gain.setTargetAtTime(muted ? 0 : 0.68, ctx.currentTime, 0.008);
  }

  function tick(speed, steer, air) {
    if (!ctx) return;
    const t = ctx.currentTime;
    const v = Math.min(1, speed / 35);
    const turn = Math.abs(steer);
    const lift = Math.min(air * 3, 1);
    wind.hz.setTargetAtTime(180 + v * (310 + 65 * Math.sin(t * 3) + lift * 280), t, 0.09);
    wind.level.setTargetAtTime(v * (0.33 + lift * 0.08), t, 0.07);
    runners.hz.setTargetAtTime(740 + 940 * v + turn * 840, t, 0.06);
    runners.level.setTargetAtTime(v * (0.1 + turn * 0.15) * (1 - lift), t, 0.025);
  }

  function envelope(gain, t, duration, volume) {
    gain.setValueAtTime(0, t);
    gain.linearRampToValueAtTime(volume, t + 0.009);
    gain.exponentialRampToValueAtTime(0.0001, t + duration);
  }

  function note(hz, duration, volume, delay = 0, end = hz, type = 'sine') {
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(hz, t);
    osc.frequency.exponentialRampToValueAtTime(end, t + duration * 0.8);
    envelope(gain.gain, t, duration, volume);
    osc.connect(gain).connect(master);
    osc.start(t);
    osc.stop(t + duration);
  }

  function powder(hz, duration, volume) {
    const t = ctx.currentTime;
    const puff = hiss(hz);
    puff.hz.exponentialRampToValueAtTime(hz * 0.3, t + duration);
    envelope(puff.level, t, duration, volume);
    puff.source.start(t, Math.random() * 2);
    puff.source.stop(t + duration);
  }

  function chime(notes, spacing) {
    notes.forEach((hz, i) => {
      note(hz, 0.46, 0.14, i * spacing);
      note(hz * 2.01, 0.16, 0.035, i * spacing);
    });
  }

  function play(name) {
    if (!ctx || muted) return;
    switch (name) {
      case 'start':
        lastCoin = -Infinity;
        chime([392, 587, 784], 0.074);
        break;
      case 'jump':
      case 'ramp':
        powder(2500, 0.32, 0.32);
        note(260, 0.32, 0.105, 0, name === 'ramp' ? 1250 : 810, 'triangle');
        break;
      case 'land':
        powder(1550, 0.34, 0.52);
        note(145, 0.24, 0.23, 0, 49);
        break;
      case 'coin': {
        // A quick chain of pickups climbs a pentatonic scale.
        streak = ctx.currentTime - lastCoin < 0.85 ? Math.min(streak + 1, 5) : 0;
        lastCoin = ctx.currentTime;
        const hz = [784, 880, 988, 1175, 1319, 1568][streak];
        chime([hz * 0.75, hz], 0.046);
        break;
      }
      case 'crash':
        powder(1300, 0.75, 0.8);
        note(200, 0.43, 0.38, 0, 43, 'triangle');
        note(122, 0.46, 0.23, 0.09, 42);
        break;
      case 'best': chime([523, 659, 784, 1047, 1319, 1568], 0.083); break;
      case 'milestone': chime([659, 784, 988, 1175], 0.068); break;
      case 'pause': chime([740, 494], 0.067); break;
      case 'resume': chime([494, 740], 0.067); break;
    }
  }

  return { unlock, mute, tick, play };
})();
