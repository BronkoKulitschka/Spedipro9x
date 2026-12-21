// Einfache Klänge im Stil alter PC-Lautsprecher, erzeugt mit der Web Audio API
import { settings } from './settings.js';

let ctx = null;

function audio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, start, dur, type = 'square', vol = 1) {
  const a = audio();
  if (!a) return;
  const master = (settings.get('sound.master') / 100) * (settings.get('sound.effects') / 100);
  if (master <= 0) return;
  const osc = a.createOscillator();
  const gain = a.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  const t0 = a.currentTime + start;
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(0.12 * vol * master, t0 + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain).connect(a.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

const SOUNDS = {
  click: () => tone(1200, 0, 0.025, 'square', 0.4),
  ding: () => { tone(880, 0, 0.25, 'triangle'); tone(1320, 0.08, 0.3, 'triangle', 0.7); },
  error: () => { tone(220, 0, 0.18, 'square', 0.8); tone(180, 0.12, 0.25, 'square', 0.8); },
  startup: () => {
    const notes = [392, 523, 659, 784, 1046];
    notes.forEach((f, i) => tone(f, i * 0.13, 0.5, 'triangle', 0.8));
    tone(261, 0, 1.2, 'sine', 0.6);
  },
  shutdown: () => {
    const notes = [784, 659, 523, 392];
    notes.forEach((f, i) => tone(f, i * 0.15, 0.45, 'triangle', 0.8));
  },
  save: () => { tone(660, 0, 0.08, 'square', 0.5); tone(990, 0.08, 0.12, 'square', 0.5); },
};

export const sound = {
  play(name) {
    try { SOUNDS[name]?.(); } catch { /* Ton ist nicht wichtig */ }
  },
};
