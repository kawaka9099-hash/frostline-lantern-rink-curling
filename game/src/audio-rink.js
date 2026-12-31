// Generated rink sounds: granite clack, sliding rumble, broom swish, chimes.
let ctx = null, master = null, muted = false, slideGain = null, sweepGain = null;
export function ensureAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain(); master.gain.value = 0.5; master.connect(ctx.destination);
  slideGain = loopedNoise(320, 0.0);
  sweepGain = loopedNoise(1800, 0.0);
}
function loopedNoise(freq, level) {
  const len = ctx.sampleRate * 2;
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource(); src.buffer = buffer; src.loop = true;
  const filter = ctx.createBiquadFilter(); filter.type = 'bandpass'; filter.frequency.value = freq; filter.Q.value = 0.7;
  const gain = ctx.createGain(); gain.gain.value = level;
  src.connect(filter); filter.connect(gain); gain.connect(master); src.start();
  return gain;
}
export function setSlideSound(speed, sweeping) {
  if (!ctx || muted) return;
  const t = ctx.currentTime;
  slideGain.gain.setTargetAtTime(Math.min(0.16, speed * 0.004), t, 0.08);
  sweepGain.gain.setTargetAtTime(sweeping ? 0.13 : 0, t, 0.05);
}
export function stopSlideSound() { if (ctx) setSlideSound(0, false); }
export function clackSound(power) {
  if (!ctx || muted) return;
  const t = ctx.currentTime;
  const osc = ctx.createOscillator(); osc.type = 'sine';
  osc.frequency.setValueAtTime(1900 + power * 900, t);
  osc.frequency.exponentialRampToValueAtTime(700, t + 0.09);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.05 + power * 0.3, t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
  osc.connect(gain); gain.connect(master); osc.start(t); osc.stop(t + 0.16);
}
export function chimeSound(good) {
  if (!ctx || muted) return;
  const notes = good ? [523, 659, 784] : [392, 330, 262];
  notes.forEach((freq, i) => {
    const t = ctx.currentTime + i * 0.13;
    const osc = ctx.createOscillator(); osc.type = 'triangle'; osc.frequency.value = freq;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.16, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);
    osc.connect(gain); gain.connect(master); osc.start(t); osc.stop(t + 0.4);
  });
}
export function toggleMute() { muted = !muted; if (muted) stopSlideSound(); return muted; }
export function isMuted() { return muted; }
