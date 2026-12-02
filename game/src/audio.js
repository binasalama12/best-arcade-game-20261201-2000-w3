// audio.js — tiny procedural WebAudio blips; no files, starts after the first interaction.
export function createAudio() {
  let ctx = null;
  let master = null;
  function ensure() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      master = ctx.createGain();
      master.gain.value = 0.16;
      master.connect(ctx.destination);
      return true;
    } catch { return false; }
  }
  function tone(freq, dur, type, vol, slideTo) {
    if (!ensure()) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type || 'square';
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(vol || 0.5, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(g); g.connect(master);
    osc.start(t); osc.stop(t + dur + 0.02);
  }
  return {
    unlock() { ensure(); },
    bounce() { tone(220, 0.05, 'square', 0.25); },
    crack() { tone(520, 0.07, 'sawtooth', 0.35, 180); },
    shatter() { tone(760, 0.12, 'sawtooth', 0.45, 120); },
    core() { tone(980, 0.2, 'triangle', 0.6, 1560); },
    boon() { tone(440, 0.16, 'triangle', 0.5, 880); },
    warn() { tone(146, 0.14, 'square', 0.5); },
    lose() { tone(320, 0.3, 'sawtooth', 0.45, 70); },
    over() { tone(392, 0.5, 'triangle', 0.5, 98); },
    lance() { tone(1180, 0.05, 'square', 0.16, 700); },
  };
}
