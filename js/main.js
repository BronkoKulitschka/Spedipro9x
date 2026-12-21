// Einstieg: Startbildschirm, Desktop, Startmenü, Uhr
import { el, closeAll, openWindow } from './wm.js';
import { openMainMenu, openNewGame, openSaveDialog, openOptions, openCredits, quitGame, openGameDesk, refreshMenu, installGame } from './mainmenu.js';
import { installer } from './install.js';
import { settings } from './settings.js';
import { sound } from './sound.js';
import { game } from './game.js';

const $ = (id) => document.getElementById(id);

// ---------- Optionen anwenden ----------

function applySettings() {
  document.body.classList.toggle('crt', settings.get('display.crt'));
  $('desktop').style.background = settings.get('display.wallpaper');
  $('tray-sound').innerHTML = settings.get('sound.master') > 0 ? '&#128264;' : '&#128263;';
}
settings.onChange(applySettings);

// ---------- Startbildschirm ----------

let booted = false;
function boot() {
  if (booted) return;
  booted = true;
  $('boot').hidden = true;
  $('desktop').hidden = false;
  if (settings.get('display.fullscreen') && document.documentElement.requestFullscreen) {
    document.documentElement.requestFullscreen().catch(() => {});
  }
  sound.play('startup');
  openMainMenu();
}

$('boot').addEventListener('click', boot);
document.addEventListener('keydown', function onKey() {
  if (!$('boot').hidden) boot();
});

// ---------- Desktop-Symbole ----------

const ICONS = [
  { glyph: '🚚', label: 'Spedipro9x', action: openMainMenu },
  { glyph: '📂', label: 'Spiel laden', action: () => openSaveDialog('load') },
  { glyph: '⚙️', label: 'Optionen', action: openOptions },
  { glyph: '👥', label: 'Mitwirkende', action: openCredits },
];

function renderIcons() {
  const box = $('icons');
  box.replaceChildren(...ICONS.map((i) => {
    const b = el('button', { class: 'icon', type: 'button' }, el('span', { class: 'glyph' }, i.glyph), el('span', { class: 'label' }, i.label));
    // Doppelklick wie früher, auf Touchgeräten reicht ein Tipp
    b.addEventListener('dblclick', () => { sound.play('click'); i.action(); });
    b.addEventListener('pointerup', (e) => { if (e.pointerType === 'touch') { sound.play('click'); i.action(); } });
    b.addEventListener('keydown', (e) => { if (e.key === 'Enter') i.action(); });
    return b;
  }));
}

// ---------- Startmenü ----------

function renderStartMenu() {
  const items = [
    { glyph: '🚚', label: 'Hauptmenü', action: openMainMenu },
    { glyph: '🏢', label: 'Büro', action: openGameDesk, disabled: !game.running },
    { sep: true },
    { glyph: '🆕', label: 'Neues Spiel …', action: openNewGame },
    { glyph: '📂', label: 'Spiel laden …', action: () => openSaveDialog('load') },
    { glyph: '💾', label: 'Spiel speichern …', action: () => openSaveDialog('save'), disabled: !game.running },
    { sep: true },
    { glyph: '⚙️', label: 'Optionen …', action: openOptions },
    { glyph: '👥', label: 'Mitwirkende', action: openCredits },
    installer.installed ? null : { glyph: '📲', label: 'Installieren …', action: installGame },
    { sep: true },
    { glyph: '⏻', label: 'Beenden …', action: quitGame },
  ];
  $('startmenu-items').replaceChildren(...items.filter(Boolean).map((i) => i.sep
    ? el('li', { class: 'sep' })
    : el('li', {
      class: i.disabled ? 'disabled' : null,
      onclick: () => { if (i.disabled) return; closeStartMenu(); sound.play('click'); i.action(); },
    }, el('span', { class: 'glyph' }, i.glyph), i.label)));
}

function openStartMenu() {
  renderStartMenu();
  $('startmenu').hidden = false;
  $('startbtn').classList.add('open');
}
function closeStartMenu() {
  $('startmenu').hidden = true;
  $('startbtn').classList.remove('open');
}

$('startbtn').addEventListener('click', (e) => {
  e.stopPropagation();
  sound.play('click');
  $('startmenu').hidden ? openStartMenu() : closeStartMenu();
});
document.addEventListener('sp9x:mode', closeStartMenu);
document.addEventListener('pointerdown', (e) => {
  if (!e.target.closest('#startmenu, #startbtn')) closeStartMenu();
  if (!e.target.closest('.icon')) document.activeElement?.classList?.contains('icon') && document.activeElement.blur();
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeStartMenu();
});

$('tray-sound').addEventListener('click', () => {
  const on = settings.get('sound.master') > 0;
  settings.setMany({ 'sound.master': on ? 0 : 80 });
});

// ---------- Uhr ----------

function tick() {
  $('clock').textContent = new Date().toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
}
setInterval(tick, 10000);
tick();

// ---------- Beenden ----------

document.addEventListener('sp9x:quit', () => {
  sound.play('shutdown');
  closeAll();
  game.end();
  closeStartMenu();
  setTimeout(() => {
    $('desktop').hidden = true;
    $('shutdown').hidden = false;
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  }, 700);
});

$('restart').addEventListener('click', () => {
  $('shutdown').hidden = true;
  $('boot').hidden = false;
  booted = false;
  // Ladebalken neu starten
  const fill = document.querySelector('.boot-bar-fill');
  fill.style.animation = 'none';
  void fill.offsetWidth;
  fill.style.animation = '';
});

// ---------- Warnung beim Schließen des Tabs ----------

window.addEventListener('beforeunload', (e) => {
  if (game.running) { e.preventDefault(); e.returnValue = ''; }
});

applySettings();
renderIcons();
refreshMenu();
