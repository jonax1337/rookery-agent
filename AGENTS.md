# Rookery Agent

Persoenlicher KI-Assistent. Jeder Turn laeuft ueber das lokale `claude`-CLI; welches Modell
antwortet, entscheidet nur, wohin dieser Prozess zeigt (`ANTHROPIC_BASE_URL`). Anthropic
direkt ueber die Claude-Code-Anmeldung, ChatGPT ueber Rookerys eigene Bruecke auf der
`codex login`-Sitzung, weitere Anbieter ueber Provider-Profile mit eigenem Key.
Monorepo mit npm-Workspaces:

```
packages/core     Das Gehirn: Provider-Adapter, Gedaechtnis, Persona, Runtime, die
                  Organisation (org/: Store, Controller, Planner, MCP-Bruecke), die
                  Computer-Steuerung (computer/) und external/ — das Lesen der
                  Claude-Code-Installation daneben. Kennt weder HTTP noch
                  Terminal.
packages/server   Fastify: REST + WebSocket + SSE, liefert die gebaute Web-UI aus,
                  dazu die Gateways (gateways/, z. B. Telegram) als weiterer Transport.
packages/cli      Terminal-Interface (Ink-TUI, REPL, OS-Sprachausgabe).
packages/web      React + Vite, eigenes statisches Design-System auf shadcn/radix:
                  src/components/shell/ (Icon-Rail, Kopf, Provider),
                  src/components/blocks/ (Seiten-Templates: StatCards, Kurve,
                  DataTable, Drawer, Formularrahmen), src/components/common/
                  (Leerzustand, Bestaetigung, Status-Badge, Zeilenmenue) und
                  src/pages/, die diese Templates benutzen statt sie nachzubauen.
```

Details, Schnellstart und Turn-Ablauf stehen in `README.md`. Design-Konzepte fuer
Ausbaustufen, die noch nicht oder nur teilweise umgesetzt sind, liegen unter
`docs/concepts/` (z. B. Agent-Leistungsbewertung, Gedaechtnis als Graph) — Konzept,
kein Code; im Zweifel gilt der Code.

## Wichtigste Regel

Der Assistent selbst laeuft immer in `~/.rookery/workspace`, **nie** im Repo, und sieht
nie das Verzeichnis, aus dem Rookery gestartet wurde. Nur Agenten (Auftraege der Firma)
arbeiten in Projektverzeichnissen wie diesem. Werkzeuge fuer den Assistenten kommen
ausschliesslich ueber den Rookery-MCP-Server (`packages/core/src/org/`), nie direkt.

## Build, Dev, Test

| Befehl | Zweck |
|---|---|
| `npm install` | Abhaengigkeiten fuer alle vier Workspaces |
| `npm run build` | alle vier Pakete bauen, in Abhaengigkeitsreihenfolge |
| `npm run build:core` | nur `@rookery/core` bauen |
| `npm run dev` | Server allein, mit Reload |
| `npm run dev:web` | nur der Vite-Dev-Server fuer `packages/web` |
| `npm run dev:all` | Server + Vite-Dev-Server zusammen; **setzt einen gebauten Server voraus** (`npm run build` zuerst) |
| `npm start` | gebauter Server, liefert auch die gebaute Web-UI aus |
| `npm run cli` | `packages/cli/dist/index.js` |
| `npm test` | Node-Test-Runner ueber `packages/core/test/*.test.js` — vor jedem Commit an `packages/core` laufen lassen |
| `npm run typecheck` | `tsc -b` ueber core, server, cli |
| `npm run doctor` | Provider-Diagnose (Anmeldungen und Bruecke), ohne Server |
| `npm run clean` | `scripts/clean.mjs` |
| `npm run package` | eigenstaendiges npm-Paket nach `dist/npm` bauen und packen |
| `git tag -a vX.Y.Z -m vX.Y.Z && git push --follow-tags` | Release: `.github/workflows/release.yml` baut, testet und veroeffentlicht auf npm (Ablauf in `docs/updates.md`) |

Node.js >= 22.5 ist Pflicht (`node:sqlite`, keine native Abhaengigkeit fuer die
Datenbank).

## Updates und Releases

Ausgeliefert wird das npm-Paket `rookery-agent`; eine Installation aktualisiert sich selbst
(`packages/server/src/services/updates.ts` entscheidet, `scripts/updater.mjs` tauscht aus).
Zwei Regeln, die leicht kaputtgehen:

- `scripts/updater.mjs` importiert nichts aus Rookery. Er laeuft als Kopie unter
  `~/.rookery/run`, waehrend npm das Paketverzeichnis ersetzt.
- Eine Version fuer alles: Der Server meldet die Version aus dem Root-`package.json`, und
  der Updater vergleicht nach dem Neustart genau diese. Versionen immer mit
  `npm version X --workspaces --include-workspace-root` anheben.

Nutzer- und Maintainer-Doku: `docs/updates.md`.

## Konventionen

- Identifier, Kommentare und Commit-Messages auf Englisch; UI-Strings und Nutzertexte
  auf Englisch.
- UI: eigenes, statisches Design-System auf radix + shadcn-Struktur
  (`src/components/ui/`): warmer Canvas, weisse `rounded-3xl`-Karten mit
  `shadow-card`, Pills fuer Knoepfe und Felder. Primaerfarbe ist Ink, im Dark Mode
  Sunflower; im Light Mode traegt Sunflower nur "Neues starten". Aktive Navigation
  (Rail, Einstellungen, Inbox-Filter) und Kopf-Umschalter (`FILLED_TOGGLE_ITEM_CLASS`)
  sind `bg-foreground`; Tabs und Filter-Segmente markieren mit `bg-muted`. Tokens in
  `src/styles/index.css`. Keine animierten Icons, keine Hover-/Einblend-Uebergaenge,
  keine Motion-Bibliothek; `vaul` (Drawer) und `sonner` (Toasts) bringen eigene
  Animationen mit und sind in `ui/drawer.tsx` bzw. `ui/sonner.tsx` per
  `animate-none! transition-none!` abgeschaltet —
  `test/no-motion.test.mjs` haelt das fest; erlaubt bleiben Ladeanzeigen
  (`animate-spin`, `animate-pulse`, `shimmer`) und die Canvas-Szenen (Voice-Orb,
  Memory-Cortex). Auf Touch (`pointer-coarse`) sind Ziele 44 px gross. Echte Seiten
  statt Modals. Einzige Ausnahme sind die Einstellungen: ein grosser Dialog
  (`pages/SettingsDialog.tsx`), den `App.tsx` unter
  `/settings/:section` ueber der zuletzt offenen Seite rendert. Eine Seite baut kein Template nach — fehlt etwas, bekommt das
  Template unter `src/components/blocks/` bzw. `/common/` eine rueckwaertskompatible
  Prop. `ButtonGroup` nur fuer Knoepfe **derselben** Variante; gefuellt neben Outline
  verschweisst zu einem Bauteil, dem sichtbar eine Kante fehlt.
- Keine erfundenen Zahlen: jede Kennzahl braucht eine belegte Quelle. Gesamtzahlen
  kommen aus `GET /api/stats`, nicht aus einer Liste, die der Server deckelt; wo nur
  eine gedeckelte Liste da ist, nennt die Karte ihre Basis.
- Keine API-Keys im Code oder in Beispielen. Die beiden eingebauten Provider authentifizieren
  ausschliesslich ueber OAuth-Sitzungen: `claude` ueber die Claude-Code-Anmeldung, `codex` ueber
  die von `codex login` angelegte Sitzung (`providers/codex-auth.ts` erneuert deren Tokens
  selbst). Fuer ChatGPT nie einen API-Key vorschlagen. Ein Key wird nur dort gespeichert, wo
  ein Anbieter keinen anderen Weg anbietet — als Provider-Profil, eingegeben in den
  Einstellungen. Optionale Sprachausgabe ueber OpenAI oder ElevenLabs liest ihren Key nur auf
  dem Server.
- Package-Grenzen respektieren: `packages/core` kennt weder HTTP noch Terminal. HTTP-
  und Terminal-spezifischer Code gehoert in `packages/server` bzw. `packages/cli`.
- Die Skills, die Rookery selbst mitbringt, stehen in `packages/core/src/skills/builtin.ts` als
  TypeScript, nicht als Markdown-Ordner: `scripts/package.mjs` kopiert nur `packages/*/dist`, ein
  einkompilierter Skill reist also mit jeder Installation mit. `SkillStore` liest sie unter allen
  Verzeichnissen (`origin: 'builtin'`, kein Pfad, keine mtime); ein gleichnamiger Ordner im Home
  verdeckt sie, unbeaufsichtigte Schreibzugriffe lehnt der Store ab.
- `~/.claude` gehoert der Claude-Code-CLI. `packages/core/src/external/`
  liest sie — Skills, aktive Plugins, MCP-Server — und schreibt **nie** hinein. Nur
  diese eine Installation: `codex` ist kein CLI mehr, sondern die Bruecke zum
  ChatGPT-Backend, und `~/.codex` ist fuer Rookery nur noch Credential- und
  Modell-Cache (`providers/codex-auth.ts`, `provider-catalog.ts`). Was in `~/.claude`
  gefunden wird, ist nicht automatisch aktiv: ein Skill-Regal wird pro Quelle
  freigeschaltet (`external.skillSources`), ein MCP-Server einzeln und nur von einem
  Menschen (`external.servers`, `approvalRequired` im Hub). Fremde Skills stehen nie
  im Prompt-Index, sondern hinter `find_skill`; dafuer gibt es zu viele.
- Tests duerfen die Installation des Entwicklers nicht sehen: `packages/core/test/setup.mjs`
  setzt `CLAUDE_CONFIG_DIR` (Skills, Plugins, MCP-Server) und `CODEX_HOME` (der vom
  ChatGPT-Backend gecachte Modell-Katalog) auf ein leeres Verzeichnis, ein Test mit
  eigenen Fixtures zeigt sie auf seinen Temp-Ordner.
- Nach Aenderungen an `packages/core` betroffene Tests unter `packages/core/test`
  laufen lassen (`npm test`); bei API-Aenderungen `npm run typecheck` gegen core,
  server und cli.

## Lizenz

MIT, siehe `LICENSE`.
