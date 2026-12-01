// Shared sound effects built with the Web Audio API.
const Sound = (function () {
  let ctx = null;
  let enabled = true;
  function tone(freq, start, dur, type) {
    if (!enabled) return;
    try {
      ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type || "sine";
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.15, ctx.currentTime + start);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + start + dur);
      osc.connect(gain); gain.connect(ctx.destination);
      osc.start(ctx.currentTime + start);
      osc.stop(ctx.currentTime + start + dur);
    } catch (e) { /* if audio unavailable then fail silently */ }
  }
  return {
    toggle() { enabled = !enabled; return enabled; },
    isOn() { return enabled; },
    click() { tone(520, 0, 0.08, "square"); },
    high() { tone(330, 0, 0.18, "sawtooth"); },
    low() { tone(660, 0, 0.18, "sawtooth"); },
    win() { tone(523, 0, 0.15); tone(659, 0.15, 0.15); tone(784, 0.3, 0.3); },
    lose() { tone(300, 0, 0.25, "triangle"); tone(200, 0.25, 0.4, "triangle"); },
    error() { tone(150, 0, 0.2, "square"); },
    match() { tone(600, 0, 0.1); tone(900, 0.1, 0.15); },
    miss() { tone(220, 0, 0.25, "triangle"); }
  };
})();
