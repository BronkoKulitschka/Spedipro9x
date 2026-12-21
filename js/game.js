// Spielzustand. Wird mit den Spielsystemen (Disposition, Fuhrpark, Personal, Bank) wachsen.

export const START_CITIES = [
  'Hamburg', 'Berlin', 'München', 'Köln', 'Frankfurt am Main', 'Stuttgart', 'Leipzig', 'Dortmund',
  'Wien', 'Zürich', 'Amsterdam', 'Rotterdam', 'Antwerpen', 'Brüssel', 'Paris', 'Lyon',
  'Mailand', 'Barcelona', 'Madrid', 'Warschau', 'Prag', 'Budapest', 'Kopenhagen', 'Göteborg',
];

export const DIFFICULTIES = {
  easy:   { label: 'Leicht',  capital: 500000, loan: 0,      interest: 0.04 },
  normal: { label: 'Normal',  capital: 250000, loan: 100000, interest: 0.06 },
  hard:   { label: 'Schwer',  capital: 100000, loan: 200000, interest: 0.085 },
};

let current = null;
const listeners = new Set();

export const game = {
  get state() { return current; },
  get running() { return current !== null; },

  newGame({ company, ceo, city, difficulty }) {
    // Spielzeit beginnt heute, damit echte Baustellen und Staus zur Spielzeit passen
    const today = new Date();
    const iso = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
    const d = DIFFICULTIES[difficulty] || DIFFICULTIES.normal;
    current = {
      version: 1,
      company: company.trim(),
      ceo: ceo.trim(),
      hq: city,
      difficulty,
      date: iso,
      bank: { balance: d.capital, loan: d.loan, interest: d.interest },
      fleet: [],
      staff: [],
      contracts: [],
      createdAt: new Date().toISOString(),
    };
    notify();
    return current;
  },

  load(state) {
    current = structuredClone(state);
    notify();
  },

  end() {
    current = null;
    notify();
  },

  onChange(fn) { listeners.add(fn); return () => listeners.delete(fn); },
};

function notify() { listeners.forEach((fn) => fn(current)); }

export function formatMoney(n) {
  return new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(n);
}

export function formatGameDate(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' });
}
