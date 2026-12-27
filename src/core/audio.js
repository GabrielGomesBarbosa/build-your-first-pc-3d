/**
 * Synthesized Web Audio sound effects (zero external audio files needed).
 */
export function createAudio() {
  let ctx = null;
  let muted = false;

  const ensureContext = () => {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    return ctx;
  };

  function tone(freq, dur = 0.25, type = 'sine', vol = 0.15, when = 0, f2 = null) {
    if (muted) return;
    const a = ensureContext();
    const t = a.currentTime + when;
    const osc = a.createOscillator();
    const gain = a.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (f2) osc.frequency.exponentialRampToValueAtTime(f2, t + dur);
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(vol, t + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain).connect(a.destination);
    osc.start(t);
    osc.stop(t + dur + 0.05);
  }

  function noise(dur = 0.3, vol = 0.08, f0 = 400, f1 = 2000, when = 0) {
    if (muted) return;
    const a = ensureContext();
    const t = a.currentTime + when;
    const len = Math.floor(a.sampleRate * dur);
    const buf = a.createBuffer(1, len, a.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = a.createBufferSource();
    src.buffer = buf;
    const filter = a.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 1.2;
    filter.frequency.setValueAtTime(f0, t);
    filter.frequency.exponentialRampToValueAtTime(f1, t + dur);
    const gain = a.createGain();
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(vol, t + dur * 0.3);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filter).connect(gain).connect(a.destination);
    src.start(t);
    src.stop(t + dur);
  }

  return {
    unlock: ensureContext,
    isMuted: () => muted,
    toggleMute: () => {
      muted = !muted;
      return muted;
    },
    tone,
    sfx: {
      whoosh: () => noise(0.5, 0.05, 300, 1600),
      click: () => {
        noise(0.035, 0.25, 3500, 3000);
        tone(1400, 0.06, 'triangle', 0.07);
        tone(500, 0.12, 'sine', 0.1, 0.005);
      },
      chime: () => [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, 0.6, 'sine', 0.07, 0.1 + i * 0.08)),
      squish: () => noise(0.6, 0.06, 250, 180),
      zip: () => noise(0.8, 0.04, 600, 2400),
      power: () => {
        tone(70, 2.2, 'sawtooth', 0.03, 0, 220);
        noise(2.4, 0.03, 200, 900);
      },
      beep: () => tone(1000, 0.16, 'square', 0.05),
      screw: () => {
        noise(0.18, 0.08, 1800, 3200, 0);
        tone(2200, 0.05, 'triangle', 0.045, 0.02, 1600);
        tone(2400, 0.045, 'triangle', 0.04, 0.09, 1750);
        tone(1900, 0.06, 'sine', 0.05, 0.16, 1200);
      },
      latch: () => {
        noise(0.04, 0.16, 2600, 1800, 0);
        tone(920, 0.07, 'square', 0.045, 0.0, 520);
        tone(1600, 0.04, 'triangle', 0.05, 0.03);
      },
      fanfare: () =>
        [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
          tone(f, 1.2, 'sine', 0.06, i * 0.1);
          tone(f / 2, 1.2, 'triangle', 0.03, i * 0.1);
        }),
    },
  };
}
