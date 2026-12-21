// Hauptmenü und seine Dialoge
import { el, openWindow, closeWindow, closeLayer, messageBox, confirmBox, getWindow } from './wm.js';
import { game, START_CITIES, DIFFICULTIES, formatMoney, formatGameDate } from './game.js';
import { listSlots, saveToSlot, loadSlot, deleteSlot, exportSave, importSaveFile } from './saves.js';
import { settings, DEFAULTS } from './settings.js';
import { sound } from './sound.js';
import { installer } from './install.js';

export const VERSION = '0.1.0';

let menuButtons = null;
let statusLine = null;

// ---------- Hauptmenü ----------

// Hauptmenü-Bildschirm: Vollbild, ohne Desktop und Taskleiste.
// Der Desktop erscheint erst, wenn ein Spiel läuft.
export function openMainMenu() {
  document.body.classList.add('menu-mode');
  document.dispatchEvent(new CustomEvent('sp9x:mode', { detail: 'menu' }));
  if (getWindow('mainmenu')) return openWindow({ id: 'mainmenu' });

  const item = (glyph, label, action, key) => el('button', {
    class: 'btn', type: 'button', 'data-action': key,
    onclick: () => { sound.play('click'); action(); },
  }, el('span', { class: 'k' }, glyph), label);

  const b = {
    resume: item('▶️', 'Weiterspielen', resumeGame, 'resume'),
    newGame: item('🚚', 'Neues Spiel', openNewGame, 'new'),
    load: item('📂', 'Spiel laden …', () => openSaveDialog('load'), 'load'),
    save: item('💾', 'Spiel speichern …', () => openSaveDialog('save'), 'save'),
    options: item('⚙️', 'Optionen …', openOptions, 'options'),
    credits: item('👥', 'Mitwirkende', openCredits, 'credits'),
    install: item('📲', 'Installieren …', installGame, 'install'),
    quit: item('⏻', 'Beenden', quitGame, 'quit'),
  };
  b.newGame.classList.add('default');
  menuButtons = b;
  statusLine = el('div', { class: 'mainmenu-status' });

  const content = el('div', {},
    el('div', { class: 'mainmenu' },
      el('div', { class: 'mainmenu-art' },
        el('div', { class: 't' }, 'Spedipro', el('span', {}, '9x')),
        el('div', { class: 'v' }, `Speditions-Simulation · v${VERSION}`),
        el('div', { class: 'road' }),
        el('div', { class: 'mini-truck' }),
      ),
      el('div', { class: 'mainmenu-buttons' },
        b.resume, b.newGame, b.load, b.save,
        el('hr'),
        b.options, b.install, b.credits,
        el('hr'),
        b.quit,
      ),
    ),
    statusLine,
  );

  openWindow({ id: 'mainmenu', title: 'Spedipro9x – Hauptmenü', icon: '🚚', content, closable: false, minimizable: false, fixed: true });
  refreshMenu();
}

export function refreshMenu() {
  if (!menuButtons) return;
  const running = game.running;
  menuButtons.resume.hidden = !running;
  menuButtons.install.hidden = installer.installed;
  menuButtons.save.disabled = !running;
  menuButtons.save.title = running ? '' : 'Erst ein Spiel starten oder laden';
  statusLine.textContent = running
    ? `${game.state.company} · ${game.state.hq} · ${formatGameDate(game.state.date)} · Kontostand ${formatMoney(game.state.bank.balance)}`
    : 'Kein Spiel geladen.';
}

game.onChange(() => refreshMenu());
installer.onChange(() => refreshMenu());

// ---------- Installieren ----------

export async function installGame() {
  if (installer.installed) {
    return messageBox({ text: 'Spedipro9x ist bereits als App installiert.' });
  }
  if (installer.canPrompt) {
    const outcome = await installer.prompt();
    if (outcome === 'accepted') {
      messageBox({ title: 'Installieren', text: 'Spedipro9x wurde installiert.\nDu findest es jetzt bei deinen Apps bzw. auf dem Startbildschirm.' });
    }
    return;
  }
  messageBox({ title: 'Installieren', text: 'So installierst du Spedipro9x als App:\n' + installer.manualHint() + '\nDanach startet das Spiel im Vollbild und läuft auch offline.' });
}

// ---------- Neues Spiel ----------

export async function openNewGame() {
  if (game.running && !(await confirmBox('Ein Spiel läuft bereits. Nicht gespeicherter Fortschritt geht verloren.\nTrotzdem ein neues Spiel beginnen?', 'Neues Spiel'))) return;

  const company = el('input', { type: 'text', maxlength: 40, value: 'Muster Logistik GmbH', autofocus: true });
  const ceo = el('input', { type: 'text', maxlength: 40, value: '' , placeholder: 'Ihr Name' });
  const city = el('select', {}, START_CITIES.map((c) => el('option', { value: c, selected: c === 'Hamburg' }, c)));
  const diffRadios = Object.entries(DIFFICULTIES).map(([k, d]) =>
    el('label', {}, el('input', { type: 'radio', name: 'diff', value: k, checked: k === 'normal' }), d.label));
  const diffInfo = el('div', { class: 'full', style: 'font-size:11px' });
  const updateInfo = () => {
    const d = DIFFICULTIES[content.querySelector('input[name=diff]:checked').value];
    diffInfo.textContent = `Startkapital ${formatMoney(d.capital)} · Kredit ${formatMoney(d.loan)} · Zins ${(d.interest * 100).toFixed(1).replace('.', ',')} % p. a.`;
  };

  const content = el('div', { style: 'min-width:300px' },
    el('fieldset', {}, el('legend', {}, 'Firma'),
      el('div', { class: 'form-grid' },
        el('label', {}, 'Firmenname:'), company,
        el('label', {}, 'Geschäftsführer:'), ceo,
        el('label', {}, 'Firmensitz:'), city,
      ),
    ),
    el('fieldset', { onchange: updateInfo }, el('legend', {}, 'Schwierigkeit'),
      el('div', { class: 'form-grid' },
        el('div', { class: 'full', style: 'display:flex;gap:14px' }, diffRadios),
        diffInfo,
      ),
    ),
    el('div', { class: 'btnrow' },
      el('button', { class: 'btn default', type: 'button', onclick: start }, 'Firma gründen'),
      el('button', { class: 'btn', type: 'button', onclick: () => closeWindow('newgame') }, 'Abbrechen'),
    ),
  );
  updateInfo();

  async function start() {
    if (!company.value.trim()) return messageBox({ text: 'Bitte einen Firmennamen eingeben.', icon: 'warn' });
    if (!ceo.value.trim()) return messageBox({ text: 'Bitte den Namen des Geschäftsführers eingeben.', icon: 'warn' });
    game.newGame({
      company: company.value,
      ceo: ceo.value,
      city: city.value,
      difficulty: content.querySelector('input[name=diff]:checked').value,
    });
    closeWindow('newgame');
    sound.play('ding');
    openGameDesk();
  }

  openWindow({ id: 'newgame', title: 'Neues Spiel', icon: '🚚', content });
}

// ---------- Platzhalter für das laufende Spiel ----------

function resumeGame() {
  showDesktop();
  if (!getWindow('desk')) openGameDesk();
}

/** Wechselt vom Hauptmenü-Bildschirm zum Desktop */
export function showDesktop() {
  if (!document.body.classList.contains('menu-mode')) return;
  closeLayer('menu');
  document.body.classList.remove('menu-mode');
  document.dispatchEvent(new CustomEvent('sp9x:mode', { detail: 'desktop' }));
}

export function openGameDesk() {
  if (!game.running) return;
  showDesktop();
  const s = game.state;
  const old = getWindow('desk');
  if (old) closeWindow('desk');
  const content = el('div', { class: 'placeholder', style: 'min-width:280px' },
    el('div', { class: 'big' }, '🏢'),
    el('h3', {}, s.company),
    el('p', {}, `Firmensitz: ${s.hq}`),
    el('p', {}, `Datum: ${formatGameDate(s.date)}`),
    el('p', {}, `Kontostand: ${formatMoney(s.bank.balance)}`),
    el('p', { style: 'color:#808080' }, 'Disposition, Fuhrpark, Personal und Bank folgen in den nächsten Schritten.'),
    el('div', { class: 'btnrow', style: 'justify-content:center' },
      el('button', { class: 'btn', type: 'button', onclick: openMainMenu }, 'Hauptmenü'),
    ),
  );
  openWindow({ id: 'desk', title: `${s.company} – Büro`, icon: '🏢', content, maximizable: true });
}

// ---------- Laden / Speichern ----------

export function openSaveDialog(mode) {
  if (mode === 'save' && !game.running) {
    return messageBox({ text: 'Es läuft kein Spiel, das gespeichert werden könnte.', icon: 'warn' });
  }
  const id = 'saves-' + mode;
  if (getWindow(id)) return openWindow({ id });

  let selected = null;
  const list = el('div', { class: 'list', role: 'listbox' });
  const nameInput = el('input', { type: 'text', maxlength: 40, style: 'flex:1', placeholder: 'Name des Spielstands' });
  const actionBtn = el('button', { class: 'btn default', type: 'button', onclick: doAction }, mode === 'save' ? 'Speichern' : 'Laden');
  const delBtn = el('button', { class: 'btn', type: 'button', onclick: doDelete }, 'Löschen');
  const exportBtn = el('button', { class: 'btn', type: 'button', onclick: doExport }, 'Exportieren …');
  const fileInput = el('input', { type: 'file', accept: '.json,application/json', hidden: true, onchange: doImport });
  const importBtn = el('button', { class: 'btn', type: 'button', onclick: () => fileInput.click() }, 'Datei öffnen …');

  function render() {
    const slots = listSlots();
    list.replaceChildren(
      el('div', { class: 'list-row head' }, el('span', {}, 'Name'), el('span', {}, 'Spieldatum'), el('span', {}, 'Gespeichert')),
      ...slots.map((s, i) => {
        const slot = i + 1;
        const row = el('div', {
          class: 'list-row selectable' + (selected === slot ? ' selected' : ''), role: 'option',
          onclick: () => { selected = slot; if (mode === 'save') nameInput.value = s?.name || defaultName(); render(); },
          ondblclick: () => { selected = slot; doAction(); },
        },
          el('span', {}, s ? `${slot}. ${s.name}` : `${slot}. – leer –`),
          el('span', {}, s ? formatGameDate(s.state.date) : ''),
          el('span', {}, s ? new Date(s.savedAt).toLocaleString('de-DE', { dateStyle: 'short', timeStyle: 'short' }) : ''),
        );
        return row;
      }),
    );
    const sel = selected ? slots[selected - 1] : null;
    actionBtn.disabled = mode === 'save' ? !selected : !sel;
    delBtn.disabled = !sel;
    exportBtn.disabled = !sel;
  }

  function defaultName() {
    const s = game.state;
    return s ? s.company : '';
  }

  async function doAction() {
    if (!selected) return;
    if (mode === 'save') {
      const existing = loadSlot(selected);
      if (existing && !(await confirmBox(`Platz ${selected} „${existing.name}“ überschreiben?`, 'Speichern'))) return;
      const name = nameInput.value.trim() || defaultName();
      try {
        saveToSlot(selected, name, game.state);
      } catch {
        return messageBox({ text: 'Speichern fehlgeschlagen. Der Browserspeicher ist voll oder gesperrt.', icon: 'error' });
      }
      sound.play('save');
      render();
      await messageBox({ text: `Spielstand „${name}“ gespeichert.` });
      closeWindow(id);
    } else {
      const save = loadSlot(selected);
      if (!save) return;
      await loadSave(save);
      closeWindow(id);
    }
  }

  async function doDelete() {
    const save = selected && loadSlot(selected);
    if (!save) return;
    if (!(await confirmBox(`Spielstand „${save.name}“ wirklich löschen?`, 'Löschen'))) return;
    deleteSlot(selected);
    render();
  }

  function doExport() {
    const save = selected && loadSlot(selected);
    if (save) exportSave(save);
  }

  async function doImport() {
    const file = fileInput.files[0];
    fileInput.value = '';
    if (!file) return;
    try {
      const save = await importSaveFile(file);
      if (mode === 'load') {
        await loadSave(save);
        closeWindow(id);
      } else {
        const free = listSlots().findIndex((s) => !s);
        if (free < 0) return messageBox({ text: 'Alle Plätze sind belegt. Bitte erst einen Spielstand löschen.', icon: 'warn' });
        saveToSlot(free + 1, save.name || file.name, save.state);
        render();
      }
    } catch (e) {
      messageBox({ text: e.message || 'Datei konnte nicht gelesen werden.', icon: 'error' });
    }
  }

  const content = el('div', { style: 'width:min(460px, calc(100vw - 30px))' },
    list,
    mode === 'save' ? el('div', { style: 'display:flex;gap:8px;align-items:center;margin-top:8px' }, el('label', {}, 'Name:'), nameInput) : null,
    el('div', { class: 'btnrow', style: 'justify-content:space-between;flex-wrap:wrap' },
      el('div', { style: 'display:flex;gap:6px' }, delBtn, exportBtn, mode === 'load' ? importBtn : null),
      el('div', { style: 'display:flex;gap:6px' }, actionBtn,
        el('button', { class: 'btn', type: 'button', onclick: () => closeWindow(id) }, 'Abbrechen')),
    ),
    fileInput,
  );
  render();
  openWindow({ id, title: mode === 'save' ? 'Spiel speichern' : 'Spiel laden', icon: mode === 'save' ? '💾' : '📂', content });
}

async function loadSave(save) {
  if (game.running && !(await confirmBox('Nicht gespeicherter Fortschritt des laufenden Spiels geht verloren.\nTrotzdem laden?', 'Spiel laden'))) return;
  game.load(save.state);
  sound.play('ding');
  openGameDesk();
}

// ---------- Optionen ----------

export function openOptions() {
  if (getWindow('options')) return openWindow({ id: 'options' });
  const draft = settings.all();

  const check = (key, label) => el('label', {}, el('input', {
    type: 'checkbox', checked: draft[key], onchange: (e) => { draft[key] = e.target.checked; apply.disabled = false; },
  }), label);
  const range = (key, label) => {
    const out = el('span', { style: 'width:36px;text-align:right' }, draft[key] + ' %');
    return [el('label', {}, label), el('div', { style: 'display:flex;align-items:center;gap:6px' },
      el('input', { type: 'range', min: 0, max: 100, step: 5, value: draft[key],
        oninput: (e) => { draft[key] = Number(e.target.value); out.textContent = draft[key] + ' %'; apply.disabled = false; } }), out)];
  };
  const select = (key, label, opts) => [el('label', {}, label), el('select', {
    onchange: (e) => { draft[key] = e.target.value; apply.disabled = false; },
  }, Object.entries(opts).map(([v, t]) => el('option', { value: v, selected: draft[key] === v }, t)))];

  const panels = {
    'Anzeige': () => el('div', {},
      el('div', { class: 'form-grid' },
        ...select('display.wallpaper', 'Desktop-Farbe:', { '#008080': 'Petrol (Standard)', '#3a6ea5': 'Blau', '#2f4f2f': 'Waldgrün', '#5a3a6a': 'Pflaume', '#202020': 'Schwarz' }),
        el('div', { class: 'full' }, check('display.crt', 'Röhrenmonitor-Effekt (Scanlines)')),
        el('div', { class: 'full' }, check('display.fullscreen', 'Vollbild beim Start')),
      ),
    ),
    'Sound': () => el('div', {},
      el('div', { class: 'form-grid' },
        ...range('sound.master', 'Gesamt:'),
        ...range('sound.effects', 'Effekte:'),
        ...range('sound.music', 'Musik:'),
      ),
      el('div', { class: 'btnrow', style: 'justify-content:flex-start' },
        el('button', { class: 'btn', type: 'button', onclick: () => { const saved = settings.all(); settings.setMany(draft); sound.play('ding'); settings.setMany(saved); } }, 'Testton')),
    ),
    'Spiel': () => el('div', {},
      el('div', { class: 'form-grid' },
        ...select('game.language', 'Sprache:', { de: 'Deutsch', en: 'English (später)' }),
        ...select('game.units', 'Einheiten:', { metric: 'Kilometer, Tonnen', imperial: 'Meilen, Pfund' }),
        ...select('game.speed', 'Spielgeschwindigkeit:', { slow: 'Langsam', normal: 'Normal', fast: 'Schnell' }),
        ...select('game.autosave', 'Automatisch speichern:', { off: 'Aus', weekly: 'Wöchentlich', monthly: 'Monatlich' }),
        el('div', { class: 'full' }, check('game.tutorial', 'Hinweise für Einsteiger anzeigen')),
      ),
    ),
    'Karte': () => el('div', {},
      el('div', { class: 'form-grid' },
        el('div', { class: 'full' }, check('map.labels', 'Ortsnamen anzeigen')),
        el('div', { class: 'full' }, check('map.traffic', 'Verkehrslage, Baustellen und Sperrungen anzeigen')),
        el('div', { class: 'full', style: 'color:#808080;font-size:11px;margin-top:6px' }, 'Kartendaten © OpenStreetMap-Mitwirkende (folgt mit der Karte).'),
      ),
    ),
  };

  const tabBar = el('div', { class: 'tabs', role: 'tablist' });
  const panel = el('div', { class: 'tabpanel' });
  let active = 'Anzeige';
  function renderTabs() {
    tabBar.replaceChildren(...Object.keys(panels).map((name) => el('button', {
      class: 'tab' + (name === active ? ' active' : ''), type: 'button', role: 'tab',
      onclick: () => { active = name; renderTabs(); },
    }, name)));
    panel.replaceChildren(panels[active]());
  }

  const apply = el('button', { class: 'btn', type: 'button', disabled: true, onclick: () => { settings.setMany(draft); apply.disabled = true; } }, 'Übernehmen');
  const content = el('div', { style: 'width:min(380px, calc(100vw - 30px))' },
    tabBar, panel,
    el('div', { class: 'btnrow', style: 'justify-content:space-between' },
      el('button', { class: 'btn', type: 'button', onclick: async () => {
        if (await confirmBox('Alle Optionen auf Standard zurücksetzen?', 'Optionen')) { Object.assign(draft, DEFAULTS); apply.disabled = false; renderTabs(); }
      } }, 'Standard'),
      el('div', { style: 'display:flex;gap:6px' },
        el('button', { class: 'btn default', type: 'button', onclick: () => { settings.setMany(draft); closeWindow('options'); } }, 'OK'),
        el('button', { class: 'btn', type: 'button', onclick: () => closeWindow('options') }, 'Abbrechen'),
        apply,
      ),
    ),
  );
  renderTabs();
  openWindow({ id: 'options', title: 'Optionen', icon: '⚙️', content });
}

// ---------- Mitwirkende ----------

export function openCredits() {
  const content = el('div', { style: 'max-width:320px;text-align:center' },
    el('div', { style: 'font:italic bold 22px var(--font)' }, 'Spedipro', el('span', { style: 'color:#000080' }, '9x')),
    el('p', {}, `Version ${VERSION}`),
    el('div', { class: 'sunken-box', style: 'text-align:left;padding:8px;height:120px;overflow:auto' },
      el('p', {}, el('b', {}, 'Idee & Spieldesign'), el('br'), 'Robin'),
      el('p', {}, el('b', {}, 'Programmierung'), el('br'), 'Robin mit Claude'),
      el('p', {}, el('b', {}, 'Kartendaten'), el('br'), '© OpenStreetMap-Mitwirkende (geplant)'),
      el('p', {}, el('b', {}, 'Dank an'), el('br'), 'alle Fernfahrer und Disponenten Europas'),
    ),
    el('div', { class: 'btnrow', style: 'justify-content:center' },
      el('button', { class: 'btn default', type: 'button', onclick: () => closeWindow('credits') }, 'OK')),
  );
  openWindow({ id: 'credits', title: 'Mitwirkende', icon: '👥', content });
}

// ---------- Beenden ----------

export async function quitGame() {
  const text = game.running
    ? 'Möchten Sie Spedipro9x wirklich beenden?\nNicht gespeicherter Fortschritt geht verloren.'
    : 'Möchten Sie Spedipro9x wirklich beenden?';
  if (!(await confirmBox(text, 'Beenden'))) return;
  document.dispatchEvent(new CustomEvent('sp9x:quit'));
}

