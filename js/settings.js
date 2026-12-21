// Optionen, im Browser gespeichert
const KEY = 'spedipro9x.settings';

export const DEFAULTS = {
  'display.crt': false,
  'display.fullscreen': false,
  'display.wallpaper': '#008080',
  'sound.master': 80,
  'sound.effects': 100,
  'sound.music': 60,
  'game.language': 'de',
  'game.units': 'metric',
  'game.autosave': 'monthly',
  'game.speed': 'normal',
  'game.tutorial': true,
  'map.labels': true,
  'map.traffic': true,
};

let values = { ...DEFAULTS };
try {
  const stored = JSON.parse(localStorage.getItem(KEY) || '{}');
  values = { ...DEFAULTS, ...stored };
} catch { /* defekte Einstellungen ignorieren */ }

const listeners = new Set();

export const settings = {
  get(key) { return values[key]; },
  all() { return { ...values }; },
  setMany(obj) {
    values = { ...values, ...obj };
    try { localStorage.setItem(KEY, JSON.stringify(values)); } catch { /* Speicher voll oder gesperrt */ }
    listeners.forEach((fn) => fn(values));
  },
  reset() { this.setMany({ ...DEFAULTS }); },
  onChange(fn) { listeners.add(fn); return () => listeners.delete(fn); },
};
