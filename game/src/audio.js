// NOVA RING — sound: every effect is synthesized with WebAudio, no audio files.
// The context starts on the first user gesture, so the title screen stays silent
// until the player interacts.

export function createAudio() {
  let context = null;
  let master = null;
  let muted = false;

  function ensure() {
    if (context) {
      if (context.state === 'suspended') context.resume();
      return true;
    }
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      context = new AudioContext();
      master = context.createGain();
      master.gain.value = 0.16;
      master.connect(context.destination);
      return true;
    } catch {
      return false;
    }
  }

  function tone(freq, dur, type, slideTo, when) {
    if (!context || muted) return;
    const t0 = context.currentTime + (when || 0);
    const osc = context.createOscillator();
    const gain = context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    gain.gain.setValueAtTime(0.9, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain);
    gain.connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  function noise(dur, filterFreq, when) {
    if (!context || muted) return;
    const t0 = context.currentTime + (when || 0);
    const len = Math.max(1, Math.floor(context.sampleRate * dur));
    const buffer = context.createBuffer(1, len, context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const source = context.createBufferSource();
    source.buffer = buffer;
    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    const gain = context.createGain();
    gain.gain.setValueAtTime(0.8, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    source.start(t0);
  }

  return {
    unlock() { ensure(); },
    toggleMute() { muted = !muted; return muted; },
    shoot() { tone(880, 0.07, 'square', 320); },
    boom() { noise(0.22, 900); tone(160, 0.2, 'sawtooth', 50); },
    breach() { tone(220, 0.35, 'sawtooth', 55); noise(0.3, 500); },
    pickup() { tone(660, 0.09, 'sine', 990); tone(990, 0.12, 'sine', 1320, 0.07); },
    wave() { tone(523, 0.12, 'triangle'); tone(659, 0.12, 'triangle', 0, 0.1); tone(784, 0.2, 'triangle', 0, 0.2); },
    over() { tone(392, 0.25, 'triangle', 370); tone(311, 0.25, 'triangle', 0, 0.22); tone(233, 0.5, 'triangle', 0, 0.44); },
    start() { tone(440, 0.1, 'triangle'); tone(660, 0.16, 'triangle', 0, 0.09); },
  };
}
