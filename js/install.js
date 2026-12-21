// Installation als App (Progressive Web App)
let deferredPrompt = null;
const listeners = new Set();

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('./sw.js').catch(() => { /* ohne Offline-Modus weiter */ });
}

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredPrompt = e;
  notify();
});

window.addEventListener('appinstalled', () => {
  deferredPrompt = null;
  notify();
});

function notify() { listeners.forEach((fn) => fn()); }

export const installer = {
  /** Läuft das Spiel bereits als installierte App? */
  get installed() {
    return window.matchMedia('(display-mode: standalone)').matches
      || window.matchMedia('(display-mode: fullscreen)').matches
      || navigator.standalone === true;
  },
  /** Kann der Browser den Installationsdialog direkt anzeigen? */
  get canPrompt() { return deferredPrompt !== null; },

  /** Zeigt den Installationsdialog. Ergebnis: 'accepted' | 'dismissed' | 'unavailable' */
  async prompt() {
    if (!deferredPrompt) return 'unavailable';
    const p = deferredPrompt;
    deferredPrompt = null;
    p.prompt();
    const { outcome } = await p.userChoice;
    notify();
    return outcome;
  },

  /** Anleitung, falls der Browser keinen eigenen Dialog anbietet */
  manualHint() {
    const ua = navigator.userAgent;
    if (/iPhone|iPad|iPod/.test(ua)) {
      return 'In Safari unten auf „Teilen“ tippen und dann „Zum Home-Bildschirm“ wählen.';
    }
    if (/Android/.test(ua)) {
      return 'Im Browsermenü (⋮ oben rechts) auf „App installieren“ oder „Zum Startbildschirm hinzufügen“ tippen.';
    }
    if (/Firefox/.test(ua)) {
      return 'Firefox kann Web-Apps auf dem PC nicht installieren. Bitte Chrome oder Edge verwenden.';
    }
    return 'In der Adressleiste rechts auf das Installieren-Symbol klicken oder im Browsermenü „App installieren“ wählen.';
  },

  onChange(fn) { listeners.add(fn); return () => listeners.delete(fn); },
};
