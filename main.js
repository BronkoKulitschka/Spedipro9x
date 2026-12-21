// Spedipro9x – Hauptmenü

// ----- Meldungsfenster -----
function message(text, buttons = ['OK']) {
  return new Promise((resolve) => {
    const box = document.getElementById('msg');
    document.getElementById('msg-text').textContent = text;
    const row = document.getElementById('msg-buttons');
    row.replaceChildren(...buttons.map((label, i) => {
      const b = document.createElement('button');
      b.className = 'btn'; b.type = 'button'; b.textContent = label;
      b.onclick = () => { box.hidden = true; resolve(i); };
      return b;
    }));
    box.hidden = false;
    row.firstChild.focus();
  });
}

// ----- Installieren (App auf Handy oder PC) -----
let installPrompt = null;
const isInstalled = () =>
  matchMedia('(display-mode: standalone)').matches ||
  matchMedia('(display-mode: fullscreen)').matches ||
  navigator.standalone === true;

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installPrompt = e; });
addEventListener('appinstalled', () => { installPrompt = null; });

async function install() {
  if (isInstalled()) return message('Spedipro9x ist bereits installiert.');
  if (installPrompt) {
    installPrompt.prompt();
    const { outcome } = await installPrompt.userChoice;
    installPrompt = null;
    if (outcome === 'accepted') message('Spedipro9x wurde installiert.');
    return;
  }
  const ua = navigator.userAgent;
  let hint = 'Im Browsermenü „App installieren“ wählen.';
  if (/iPhone|iPad|iPod/.test(ua)) hint = 'In Safari auf „Teilen“ tippen und „Zum Home-Bildschirm“ wählen.';
  else if (/Android/.test(ua)) hint = 'Im Browsermenü (⋮ oben rechts) auf „App installieren“ oder „Zum Startbildschirm hinzufügen“ tippen.';
  message('So installierst du Spedipro9x:\n' + hint);
}

// ----- Beenden -----
async function quit() {
  if (await message('Spedipro9x wirklich beenden?', ['Ja', 'Nein']) !== 0) return;
  document.getElementById('mainmenu').hidden = true;
  document.getElementById('off').hidden = false;
  window.close(); // klappt nur bei installierter App oder per Skript geöffnetem Fenster
}

// ----- Spielstände (im Browser gespeichert) -----
const SAVES_KEY = 'spedipro9x.saves';

function readSaves() {
  try { return JSON.parse(localStorage.getItem(SAVES_KEY)) || []; } catch { return []; }
}

function createSave(data) {
  const now = new Date();
  const save = {
    id: now.getTime().toString(36),
    createdAt: now.toISOString(),
    savedAt: now.toISOString(),
    gameDate: now.toISOString().slice(0, 10), // Spielzeit beginnt heute
    player: { firstName: data.first, lastName: data.last },
    company: { name: data.company, legalForm: data.form, city: data.city },
  };
  const saves = readSaves();
  saves.push(save);
  localStorage.setItem(SAVES_KEY, JSON.stringify(saves));
  return save;
}

// ----- Neues Spiel -----
const CITIES = [
  'Amsterdam', 'Antwerpen', 'Barcelona', 'Berlin', 'Bremen', 'Brüssel', 'Budapest', 'Dortmund',
  'Duisburg', 'Frankfurt am Main', 'Göteborg', 'Hamburg', 'Hannover', 'Köln', 'Kopenhagen', 'Leipzig',
  'Lyon', 'Madrid', 'Mailand', 'München', 'Nürnberg', 'Paris', 'Prag', 'Rotterdam', 'Stuttgart',
  'Warschau', 'Wien', 'Zürich',
];
const ngForm = document.getElementById('newgame');
const citySelect = document.getElementById('ng-city');
citySelect.append(...CITIES.map((c) => new Option(c, c, false, c === 'Hamburg')));

function openNewGame() {
  ngForm.reset();
  citySelect.value = 'Hamburg';
  ngForm.querySelectorAll('.invalid').forEach((i) => i.classList.remove('invalid'));
  ngForm.hidden = false;
  document.getElementById('ng-first').focus();
}

ngForm.addEventListener('input', (e) => e.target.classList.remove('invalid'));

document.getElementById('ng-cancel').addEventListener('click', () => { ngForm.hidden = true; });

ngForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const data = Object.fromEntries(new FormData(ngForm));
  for (const k of ['first', 'last', 'company']) data[k] = data[k].trim();
  const missing = ['first', 'last', 'company'].filter((k) => !data[k]);
  ngForm.querySelectorAll('input').forEach((i) => i.classList.toggle('invalid', missing.includes(i.name)));
  if (missing.length) {
    await message('Bitte Vorname, Nachname und Firmenname ausfüllen.');
    ngForm.querySelector('input.invalid')?.focus();
    return;
  }
  let save;
  try {
    save = createSave(data);
  } catch {
    return message('Der Spielstand konnte nicht gespeichert werden. Der Browserspeicher ist voll oder gesperrt.');
  }
  ngForm.hidden = true;
  const c = save.company;
  message(`Willkommen, ${save.player.firstName} ${save.player.lastName}!\n` +
    `Die ${c.name} ${c.legalForm} mit Sitz in ${c.city} wurde gegründet und der Spielstand angelegt.`);
});

// ----- Menüpunkte -----
const actions = {
  new: openNewGame,
  load: () => message('„Spiel laden“ folgt im nächsten Schritt.'),
  options: () => message('„Optionen“ folgen im nächsten Schritt.'),
  install,
  quit,
};

document.querySelectorAll('#mainmenu [data-action]').forEach((b) => {
  b.addEventListener('click', () => actions[b.dataset.action]());
});
