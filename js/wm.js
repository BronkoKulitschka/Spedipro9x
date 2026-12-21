// Fensterverwaltung: Fenster öffnen, ziehen, fokussieren, minimieren, schließen
import { sound } from './sound.js';

const layer = () => document.getElementById('windows');
const taskbar = () => document.getElementById('tasks');

const windows = new Map(); // id -> { el, task, opts }
let zTop = 10;
let cascade = 0;

export function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === undefined || v === null || v === false) continue;
    if (k === 'class') node.className = v;
    else if (k === 'text') node.textContent = v;
    else if (k.startsWith('on') && typeof v === 'function') node.addEventListener(k.slice(2), v);
    else if (v === true) node.setAttribute(k, '');
    else node.setAttribute(k, v);
  }
  for (const c of children.flat()) {
    if (c === null || c === undefined || c === false) continue;
    node.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
  return node;
}

export function getWindow(id) {
  return windows.get(id);
}

/**
 * Öffnet ein Fenster. Existiert es schon, wird es nach vorn geholt.
 * opts: { id, title, icon, content (Node), width, modal, resizable, onClose, closable, minimizable }
 */
export function openWindow(opts) {
  if (opts.id && windows.has(opts.id)) {
    focusWindow(opts.id);
    return windows.get(opts.id);
  }
  const id = opts.id || 'w' + Math.random().toString(36).slice(2, 8);

  const btns = el('div', { class: 'tbtns' });
  if (opts.minimizable !== false && !opts.modal) {
    btns.append(el('button', { class: 'tbtn', type: 'button', title: 'Minimieren', 'aria-label': 'Minimieren', onclick: (e) => { e.stopPropagation(); minimizeWindow(id); } }, '_'));
  }
  if (opts.maximizable) {
    btns.append(el('button', { class: 'tbtn', type: 'button', title: 'Maximieren', 'aria-label': 'Maximieren', onclick: (e) => { e.stopPropagation(); win.classList.toggle('maximized'); } }, '□'));
  }
  if (opts.closable !== false) {
    btns.append(el('button', { class: 'tbtn close', type: 'button', title: 'Schließen', 'aria-label': 'Schließen', onclick: (e) => { e.stopPropagation(); closeWindow(id); } }, '✕'));
  }

  const titlebar = el('div', { class: 'titlebar' },
    el('span', { class: 'ticon' }, opts.icon || '🗔'),
    el('span', { class: 'ttext' }, opts.title || ''),
    btns,
  );
  const body = el('div', { class: 'window-body' }, opts.content);
  const win = el('div', { class: 'window', role: 'dialog', 'aria-label': opts.title || '' }, titlebar, body);
  // Fenster gehören entweder zum Hauptmenü-Bildschirm oder zum Desktop
  win.dataset.layer = document.body.classList.contains('menu-mode') ? 'menu' : 'desktop';
  if (opts.width) win.style.width = typeof opts.width === 'number' ? opts.width + 'px' : opts.width;

  layer().append(win);
  placeWindow(win, opts);
  makeDraggable(win, titlebar);
  win.addEventListener('pointerdown', () => focusWindow(id));

  let task = null;
  if (!opts.modal) {
    task = el('button', { class: 'task', type: 'button', onclick: () => toggleFromTask(id) }, `${opts.icon || ''} ${opts.title || ''}`.trim());
    taskbar().append(task);
  }

  const entry = { id, el: win, task, opts };
  windows.set(id, entry);
  focusWindow(id);

  // Erstes Bedienelement fokussieren (Tastaturbedienung)
  const first = win.querySelector('[autofocus], .btn.default, input, select, .btn');
  if (first) setTimeout(() => first.focus({ preventScroll: true }), 0);
  return entry;
}

function placeWindow(win, opts) {
  const area = layer().getBoundingClientRect();
  const w = win.offsetWidth;
  const h = win.offsetHeight;
  let x, y;
  if (opts.center !== false) {
    x = (area.width - w) / 2 + (opts.modal || opts.fixed ? 0 : cascade * 22);
    y = (area.height - h) / 2.4 + (opts.modal || opts.fixed ? 0 : cascade * 22);
    if (!opts.modal && !opts.fixed) cascade = (cascade + 1) % 6;
  } else {
    x = opts.x ?? 40; y = opts.y ?? 40;
  }
  x = Math.max(0, Math.min(x, area.width - w));
  y = Math.max(0, Math.min(y, area.height - h));
  win.style.left = Math.round(x) + 'px';
  win.style.top = Math.round(y) + 'px';
}

function makeDraggable(win, handle) {
  let sx, sy, ox, oy, dragging = false;
  handle.addEventListener('pointerdown', (e) => {
    if (e.target.closest('.tbtn') || win.classList.contains('maximized')) return;
    dragging = true;
    sx = e.clientX; sy = e.clientY;
    ox = win.offsetLeft; oy = win.offsetTop;
    handle.setPointerCapture(e.pointerId);
  });
  handle.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const area = layer().getBoundingClientRect();
    let nx = ox + e.clientX - sx;
    let ny = oy + e.clientY - sy;
    nx = Math.max(-win.offsetWidth + 60, Math.min(nx, area.width - 60));
    ny = Math.max(0, Math.min(ny, area.height - 20));
    win.style.left = nx + 'px';
    win.style.top = ny + 'px';
  });
  const stop = () => { dragging = false; };
  handle.addEventListener('pointerup', stop);
  handle.addEventListener('pointercancel', stop);
  handle.addEventListener('dblclick', (e) => {
    if (!e.target.closest('.tbtn') && windows.get(findId(win))?.opts.maximizable) win.classList.toggle('maximized');
  });
}

function findId(win) {
  for (const [id, w] of windows) if (w.el === win) return id;
  return null;
}

export function focusWindow(id) {
  const entry = windows.get(id);
  if (!entry) return;
  entry.el.hidden = false;
  entry.el.style.zIndex = ++zTop;
  for (const w of windows.values()) {
    const on = w === entry;
    w.el.classList.toggle('active', on);
    w.task?.classList.toggle('active', on);
  }
}

export function minimizeWindow(id) {
  const entry = windows.get(id);
  if (!entry) return;
  entry.el.hidden = true;
  entry.el.classList.remove('active');
  entry.task?.classList.remove('active');
  focusTopmost();
}

function toggleFromTask(id) {
  const entry = windows.get(id);
  if (!entry) return;
  if (!entry.el.hidden && entry.el.classList.contains('active')) minimizeWindow(id);
  else focusWindow(id);
}

export function closeWindow(id, result) {
  const entry = windows.get(id);
  if (!entry) return;
  if (entry.opts.onBeforeClose && entry.opts.onBeforeClose() === false) return;
  entry.el.remove();
  entry.task?.remove();
  windows.delete(id);
  entry.opts.onClose?.(result);
  focusTopmost();
}

function focusTopmost() {
  let best = null;
  for (const w of windows.values()) {
    if (w.el.hidden) continue;
    if (!best || Number(w.el.style.zIndex) > Number(best.el.style.zIndex)) best = w;
  }
  if (best) focusWindow(best.id);
}

// ---------- Meldungsfenster ----------

const ICONS = { info: 'ℹ️', warn: '⚠️', error: '⛔', question: '❓' };

/** Zeigt eine Meldung. buttons: [{ label, value, default }] → Promise<value> */
export function messageBox({ title = 'Spedipro9x', text, icon = 'info', buttons = [{ label: 'OK', value: true, default: true }] }) {
  sound.play(icon === 'error' || icon === 'warn' ? 'error' : 'ding');
  return new Promise((resolve) => {
    const id = 'msg' + Math.random().toString(36).slice(2, 7);
    const lines = String(text).split('\n').map((t) => el('p', {}, t));
    const row = el('div', { class: 'btnrow', style: 'justify-content:center' },
      buttons.map((b) => el('button', {
        class: 'btn' + (b.default ? ' default' : ''), type: 'button',
        onclick: () => { sound.play('click'); closeWindow(id, b.value); },
      }, b.label)),
    );
    const content = el('div', {}, el('div', { class: 'msgbox' }, el('div', { class: 'mi' }, ICONS[icon] || ICONS.info), el('div', {}, lines)), row);
    openWindow({ id, title, icon: ICONS[icon], content, modal: true, minimizable: false, onClose: (v) => resolve(v === undefined ? null : v) });
  });
}

export function confirmBox(text, title) {
  return messageBox({ title, text, icon: 'question', buttons: [
    { label: 'Ja', value: true, default: true },
    { label: 'Nein', value: false },
  ] });
}

/** Schließt alle Fenster einer Ebene ('menu' oder 'desktop') */
export function closeLayer(layerName) {
  for (const [id, entry] of [...windows]) {
    if (entry.el.dataset.layer === layerName) {
      entry.el.remove();
      entry.task?.remove();
      windows.delete(id);
    }
  }
  focusTopmost();
}

export function closeAll() {
  for (const id of [...windows.keys()]) {
    const entry = windows.get(id);
    entry.el.remove();
    entry.task?.remove();
    windows.delete(id);
  }
}
