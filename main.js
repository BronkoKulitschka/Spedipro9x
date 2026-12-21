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

// ----- Menüpunkte -----
const actions = {
  new: () => message('„Neues Spiel“ folgt im nächsten Schritt.'),
  load: () => message('„Spiel laden“ folgt im nächsten Schritt.'),
  options: () => message('„Optionen“ folgen im nächsten Schritt.'),
  install,
  quit,
};

document.querySelectorAll('#mainmenu [data-action]').forEach((b) => {
  b.addEventListener('click', () => actions[b.dataset.action]());
});
