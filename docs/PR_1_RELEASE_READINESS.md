# PR #1 – Veröffentlichungsprüfung · 28.11.2026

## Ergebnis

Veröffentlichung vorbereitet, ausdrücklich noch nicht freigegeben. GitHub main, produktive Datenbank und Live-Site wurden nicht verändert. Zieladresse bleibt https://geoduel-flegik.flegik.chatgpt.site (öffentlich).

- Flaggen: 195 Staaten, bestehende 780 Fragen unverändert plus 780 neue Varianten, insgesamt 1.560.
- Gebietsflaggen: 41 Flaggen, 82 Fragen, ausschließlich bei ausdrücklicher Kategorieauswahl. Zufallsquiz und zufällige Duelle schließen sie aus, auch nach dem Wechsel von individueller Auswahl zurück zu Zufall.
- Historische 82 Gebietserkennungsfragen bleiben unter ihren IDs gespeichert und werden nur für neue Auswahlen deaktiviert. Bestehende Matchfragen, Antworten und Reviews bleiben erreichbar.
- PWA-Anzeigeversion 0.13.0; Vite/Workbox erzeugt einen neuen inhaltsabhängigen Service Worker und aktualisierte precache-Revisionen. Die vorhandene Update-Abfrage und die Sperre während aktiver Spiele bleiben bestehen. Speicher- und Authentifizierungsschlüssel bleiben unverändert.

## Nachgebesserter Kompatibilitätsfehler

Neue klassische Umkehrfragen verwenden andere IDs als alte Bildantwortfragen. Der bisherige ID-basierte Filter hätte deshalb sehr alten Clients (Frageformat 1) nicht unterstützte Bildantworten geliefert. Die vorbereitete erste Migration filtert jetzt zusätzlich anhand von `media.type = flag-options`. Der Schutz bleibt auf alte Clients begrenzt. Die Migration bricht bei unerwartetem Funktionsstand ab; Funktionsrechte, Eigentümer und Security-Konfiguration bleiben unverändert.

## Tatsächlich ausgeführte Prüfungen

- Baseline: 89/89 Node-Testfälle; TypeScript/Vite-Build erfolgreich.
- Abschluss: 91/91 Testfälle; TypeScript/Vite-Build erfolgreich. 411 PWA-Precache-Einträge, 14.235,39 KiB. Bestehende Chunkgrößenwarnung bleibt ohne Buildfehler.
- Bestehende SQL-Prüfung für Quizqualität erfolgreich.
- Bestehende SQL-Prüfung für flexible Duelle: 18 Szenarien erfolgreich.
- Neue isolierte PostgreSQL/PGlite-Prüfung: beide Migrationen inklusive transaktionalem Rollback und Wiederholung; alle bestehenden Fragen außer der beabsichtigten Deaktivierung, Duelle, Teilnehmer, Antworten und abgeschlossenen Ergebnisse bleiben erhalten.
- Reale produktive Funktionsdefinitionen wurden ausschließlich lesend erfasst und in der isolierten Datenbank nachgespielt. Die Funktions-Fixture bleibt ausschließlich lokal und wird nicht im öffentlichen Repository gespeichert; sie enthält keine Spieler- oder Antwortdaten. Getestet wurden Formate 1–6, alte laufende/abgeschlossene Duelle, tatsächliche Punkte/Reviews/Statistiken, ausgeschlossene Fremdzugriffe, individuelle und zufällige Kategorien sowie vollständig ausgespielte Revanchen. Revanchen behalten die Teilnehmerformate; Zufallsrevanchen dürfen neue Kategorien ziehen, niemals Gebietsflaggen.
- Historische eingebettete Solo-Runde einschließlich Ergebnis, Wiederholungsvermeidung und einmaliger Statistikwertung erfolgreich getestet.
- Lokale Browseransicht: getrennte Kategorien und bestehende fortsetzbare Solo-Runde sichtbar. Keine produktiven Testduelle erstellt.

SQL-Reproduktion (Node-Abhängigkeiten zuvor mit `npm ci` installieren; eine freigegebene private JSON-Fixture mit `functions: [{definition: SQL}]` für den Ausgangsstand bereitstellen, nicht veröffentlichen):

```sh
npm install --prefix /tmp/geoduel-test-deps --no-audit --no-fund @electric-sql/pglite@0.6.1
GEODUEL_FUNCTION_FIXTURE=/path/to/approved-private-functions.json GEODUEL_PGLITE_MODULE=/tmp/geoduel-test-deps/node_modules/@electric-sql/pglite/dist/index.js node --import tsx scripts/test-classic-territory-sql.ts
npm test
npm run build
```

PGlite bleibt ein externes Testwerkzeug, keine neue Laufzeitabhängigkeit. Die lokale Testdatenbank emuliert Authentifizierung und Drosselung. Diese Prüfung ersetzt keinen gehosteten Netzwerk-/Realtime-/Authentifizierungs-End-to-End-Test.

## Ablauf erst nach ausdrücklicher Freigabe

1. Aktuellen GitHub-main-/PR-Stand und Datenbankschema erneut prüfen, Wiederherstellungsmöglichkeit bestätigen. Funktionsdefinitionen dürfen seit der Prüfung nicht unerwartet abgewichen sein.
2. Beide Migrationen in Reihenfolge anwenden: `20261128170000_split_classic_territory_flags.sql`, danach `20261128170010_classic_flag_variants.sql`. Nicht allein das Frontend veröffentlichen.
3. Kontrollabfragen aus FLAG_CATEGORIES_ROLLOUT.md: flags=1.560, territories=82; alte Gebietserkennungsfragen aktiv=0; neue klassische Varianten=780. Bestehende Duelle/Statistiken stichprobenartig erhalten prüfen.
4. Mit zwei getrennten Gastprofilen gehostete Duelle für Flaggen, explizite Gebietsflaggen, gemischte und zufällige Kategorien bis zum Review und zur Revanche spielen. Bei Abweichungen PWA-Veröffentlichung stoppen.
5. Freigegebenen Feature-Stand kontrolliert mergen und vorbereitete PWA auf bestehender Site veröffentlichen; keine neue Adresse und keine Änderung der Sichtbarkeit.
6. Live-Version, Kategorieauswahl, Zufallsausschluss, PWA-Update, Offline-Solo und Fortsetzung alter Runden prüfen. iOS Safari/installierte PWA und Android-Geräte müssen noch manuell geprüft werden; keine entsprechenden Gerätetests behauptet.

## Rückfall und Grenzen

Frontend kann auf vorherige gespeicherte Site-Version zurückgesetzt werden. Keine historischen Fragen, Matchdaten oder Antworten löschen; kein pauschales Zurücksetzen der Datenbank. Bei Backendproblemen vor dem Frontend-Release stoppen und konkrete Datenbankkorrektur separat prüfen. Edge-Function game nimmt questionFormat bereits unverändert entgegen; kein Edge-Deployment erforderlich. Die bestehende Live-Version bleibt bis zur Freigabe unverändert online.
