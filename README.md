# Spedipro9x

Eine Speditions-Simulation im Look eines 90er-Jahre-Desktops: Disposition, Fuhrpark, Personal und Bank, später auf einer echten Europakarte (OpenStreetMap) mit echten Straßen, Baustellen, Sperrungen und Staus.

**Spielen:** https://bronkokulitschka.github.io/Spedipro9x/

## Stand

- Startbildschirm, Desktop mit Symbolen, Taskleiste, Startmenü und Uhr
- Fenster lassen sich ziehen, minimieren und schließen
- Hauptmenü: Neues Spiel, Spiel laden, Spiel speichern, Optionen, Mitwirkende, Beenden
- 8 Speicherplätze im Browser, Export und Import als Datei
- Optionen (Anzeige, Sound, Spiel, Karte) werden im Browser gespeichert

## Aufbau

Reines HTML, CSS und JavaScript ohne Build-Schritt, direkt von GitHub Pages ausgeliefert.

| Datei | Inhalt |
| --- | --- |
| `index.html` | Seitengerüst |
| `css/win9x.css` | Oberfläche im Retro-Stil |
| `js/main.js` | Start, Desktop, Startmenü |
| `js/wm.js` | Fensterverwaltung und Meldungsfenster |
| `js/mainmenu.js` | Hauptmenü und seine Dialoge |
| `js/game.js` | Spielzustand |
| `js/saves.js` | Speicherstände |
| `js/settings.js` | Optionen |
| `js/sound.js` | Klänge |

Lokal starten: `python3 -m http.server` im Ordner ausführen und http://localhost:8000 öffnen.
