// Speicherstände im Browser (localStorage). Später auch als Datei exportierbar.
const KEY = 'spedipro9x.saves';
export const SLOT_COUNT = 8;
export const SAVE_VERSION = 1;

function readAll() {
  try {
    const data = JSON.parse(localStorage.getItem(KEY) || '{}');
    return data && typeof data === 'object' ? data : {};
  } catch {
    return {};
  }
}

function writeAll(data) {
  localStorage.setItem(KEY, JSON.stringify(data));
}

/** Liefert alle Plätze 1..SLOT_COUNT, leere als null. */
export function listSlots() {
  const all = readAll();
  return Array.from({ length: SLOT_COUNT }, (_, i) => all[i + 1] || null);
}

export function saveToSlot(slot, name, state) {
  const all = readAll();
  all[slot] = { slot, name, savedAt: new Date().toISOString(), version: SAVE_VERSION, state };
  writeAll(all);
  return all[slot];
}

export function loadSlot(slot) {
  return readAll()[slot] || null;
}

export function deleteSlot(slot) {
  const all = readAll();
  delete all[slot];
  writeAll(all);
}

/** Speicherstand als Datei herunterladen */
export function exportSave(save) {
  const blob = new Blob([JSON.stringify(save, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `${(save.name || 'spielstand').replace(/[^\w\-äöüÄÖÜß ]+/g, '_')}.sp9x.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

/** Speicherstand aus Datei lesen → Promise<save> */
export function importSaveFile(file) {
  return file.text().then((txt) => {
    const save = JSON.parse(txt);
    if (!save || typeof save !== 'object' || !save.state || !save.state.company) {
      throw new Error('Die Datei ist kein gültiger Spedipro9x-Spielstand.');
    }
    return save;
  });
}
