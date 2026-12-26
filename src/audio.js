// Pure Web Audio API diesel bus synth, twin air horn, door hiss, footsteps, chai & boarding SFX

export function createAudio() {
  let ctx = null;
  let master = null;
  let engOsc = null;
  let engSub = null;
  let engFilter = null;
  let engGain = null;
  let gravelGain = null;
  let gravelFilter = null;
  let muted = localStorage.getItem('btl_mute') === '1';
  let rpm = 620;
  let lowBeepTime = 0;

  function init() {
    if (ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.74;
    master.connect(ctx.destination);

    // Deeper diesel passenger bus engine rumble
    engFilter = ctx.createBiquadFilter();
    engFilter.type = 'lowpass';
    engFilter.frequency.value = 250;
    engFilter.Q.value = 1.4;
    engGain = ctx.createGain();
    engGain.gain.value = 0;

    engOsc = ctx.createOscillator();
    engOsc.type = 'sawtooth';
    engOsc.frequency.value = 34;

    engSub = ctx.createOscillator();
    engSub.type = 'triangle';
    engSub.frequency.value = 17;

    engOsc.connect(engFilter);
    engSub.connect(engFilter);
    engFilter.connect(engGain);
    engGain.connect(master);
    engOsc.start();
    engSub.start();

    const buf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < data.length; i++) {
      const white = Math.random() * 2 - 1;
      last = last * 0.94 + white * 0.06;
      data[i] = white * 0.25 + last * 1.9;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buf;
    noise.loop = true;
    gravelFilter = ctx.createBiquadFilter();
    gravelFilter.type = 'lowpass';
    gravelFilter.frequency.value = 340;
    gravelGain = ctx.createGain();
    gravelGain.gain.value = 0;
    noise.connect(gravelFilter);
    gravelFilter.connect(gravelGain);
    gravelGain.connect(master);
    noise.start();
  }

  function tone(freq, delay, dur, vol, type = 'triangle') {
    if (!ctx || ctx.state !== 'running') return;
    const t0 = ctx.currentTime + delay;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t0);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0005, t0 + dur);
    o.connect(g);
    g.connect(master);
    o.start(t0);
    o.stop(t0 + dur + 0.02);
  }

  function burst(freq, dur, vol, type = 'bandpass') {
    if (!ctx || ctx.state !== 'running') return;
    const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = 1.1;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0008, ctx.currentTime + dur);
    src.connect(f);
    f.connect(g);
    g.connect(master);
    src.start();
  }

  return {
    get muted() {
      return muted;
    },
    get rpm() {
      return rpm;
    },
    wake() {
      init();
      if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
    },
    setMuted(m) {
      muted = m;
      localStorage.setItem('btl_mute', m ? '1' : '0');
      if (master && ctx) master.gain.setTargetAtTime(m ? 0 : 0.74, ctx.currentTime, 0.04);
    },
    update({ speed, gas, ground, alive, walking, dt }) {
      const targetRpm = walking ? 620 : alive ? 620 + Math.min(2600, speed * 190) + gas * 420 : 0;
      rpm += (targetRpm - rpm) * (1 - Math.exp(-dt * 6.0));
      if (!ctx || ctx.state !== 'running') return;
      const now = ctx.currentTime;
      const baseHz = Math.max(16, rpm / 27);
      engOsc.frequency.setTargetAtTime(baseHz, now, 0.05);
      engSub.frequency.setTargetAtTime(baseHz * 0.5, now, 0.05);
      engFilter.frequency.setTargetAtTime(190 + rpm * 0.22 + gas * 210, now, 0.06);
      engGain.gain.setTargetAtTime(alive ? (walking ? 0.025 : 0.08 + gas * 0.055) : 0, now, 0.1);
      gravelFilter.frequency.setTargetAtTime(240 + speed * 42, now, 0.08);
      gravelGain.gain.setTargetAtTime(walking ? 0 : ground * Math.min(0.16, speed * 0.018), now, 0.06);
    },
    // Iconic Indian twin-air bus horn!
    horn() {
      this.wake();
      tone(294, 0, 0.18, 0.12, 'sawtooth');
      tone(370, 0, 0.18, 0.1, 'sawtooth');
      tone(294, 0.24, 0.28, 0.13, 'sawtooth');
      tone(370, 0.24, 0.28, 0.1, 'sawtooth');
    },
    door() {
      burst(1400, 0.26, 0.08, 'highpass');
    },
    footstep() {
      burst(320, 0.065, 0.07, 'lowpass');
    },
    board() {
      tone(523, 0, 0.1, 0.11, 'triangle');
      tone(659, 0.08, 0.16, 0.12, 'triangle');
    },
    chai() {
      tone(880, 0, 0.09, 0.08, 'sine');
      tone(1174, 0.12, 0.18, 0.08, 'sine');
    },
    canPickup() {
      tone(494, 0, 0.14, 0.12, 'triangle');
      tone(659, 0.08, 0.18, 0.12, 'triangle');
      tone(784, 0.16, 0.28, 0.14, 'triangle');
    },
    land(intensity) {
      tone(76, 0, 0.22, 0.18 * intensity, 'sine');
    },
    lowFuel() {
      const now = performance.now();
      if (now - lowBeepTime < 760) return;
      lowBeepTime = now;
      tone(860, 0, 0.07, 0.065, 'triangle');
    },
    sputter() {
      for (let i = 0; i < 4; i++) tone(96 - i * 14, i * 0.12, 0.08, 0.1 - i * 0.018, 'sawtooth');
    },
    end(win) {
      const notes = win ? [392, 494, 587, 784] : [311, 262];
      notes.forEach((n, i) => tone(n, i * 0.14, 0.7, 0.12, 'triangle'));
    },
  };
}
