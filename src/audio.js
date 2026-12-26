// Pure Web Audio API diesel-pickup sound engine + desi double-tone horn (H key)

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
  let rpm = 720;
  let lowBeepTime = 0;

  function init() {
    if (ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.72;
    master.connect(ctx.destination);

    // Chugging diesel engine oscillator pair
    engFilter = ctx.createBiquadFilter();
    engFilter.type = 'lowpass';
    engFilter.frequency.value = 320;
    engFilter.Q.value = 1.6;

    engGain = ctx.createGain();
    engGain.gain.value = 0;

    engOsc = ctx.createOscillator();
    engOsc.type = 'sawtooth';
    engOsc.frequency.value = 42;

    engSub = ctx.createOscillator();
    engSub.type = 'triangle';
    engSub.frequency.value = 21;

    engOsc.connect(engFilter);
    engSub.connect(engFilter);
    engFilter.connect(engGain);
    engGain.connect(master);
    engOsc.start();
    engSub.start();

    // Rural gravel / tyre hum noise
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
    gravelFilter.frequency.value = 380;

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
      if (master && ctx) master.gain.setTargetAtTime(m ? 0 : 0.72, ctx.currentTime, 0.04);
    },
    update({ speed, gas, ground, alive, dt }) {
      const targetRpm = alive ? 720 + Math.min(2800, speed * 145) + gas * 420 : 0;
      rpm += (targetRpm - rpm) * (1 - Math.exp(-dt * 6.5));
      if (!ctx || ctx.state !== 'running') return;
      const now = ctx.currentTime;
      const baseHz = Math.max(18, rpm / 22);
      engOsc.frequency.setTargetAtTime(baseHz, now, 0.04);
      engSub.frequency.setTargetAtTime(baseHz * 0.5, now, 0.04);
      engFilter.frequency.setTargetAtTime(220 + rpm * 0.24 + gas * 260, now, 0.06);
      engGain.gain.setTargetAtTime(alive ? 0.075 + gas * 0.055 : 0, now, 0.08);

      gravelFilter.frequency.setTargetAtTime(260 + speed * 42, now, 0.08);
      gravelGain.gain.setTargetAtTime(ground * Math.min(0.16, speed * 0.015), now, 0.06);
    },
    // Classic desi UP pickup dual-tone horn!
    horn() {
      this.wake();
      tone(392, 0, 0.14, 0.12, 'sawtooth');
      tone(494, 0, 0.14, 0.09, 'sawtooth');
      tone(392, 0.2, 0.2, 0.13, 'sawtooth');
      tone(494, 0.2, 0.2, 0.1, 'sawtooth');
    },
    canPickup() {
      tone(523, 0, 0.18, 0.14, 'triangle');
      tone(659, 0.08, 0.2, 0.14, 'triangle');
      tone(784, 0.16, 0.34, 0.16, 'triangle');
    },
    land(intensity) {
      tone(92, 0, 0.18, 0.16 * intensity, 'sine');
    },
    lowFuel() {
      const now = performance.now();
      if (now - lowBeepTime < 720) return;
      lowBeepTime = now;
      tone(920, 0, 0.07, 0.07, 'triangle');
    },
    sputter() {
      for (let i = 0; i < 4; i++) tone(110 - i * 16, i * 0.11, 0.08, 0.11 - i * 0.02, 'sawtooth');
    },
    end(win) {
      const notes = win ? [392, 494, 587, 784] : [311, 262];
      notes.forEach((n, i) => tone(n, i * 0.13, 0.65, 0.12, 'triangle'));
    },
  };
}
