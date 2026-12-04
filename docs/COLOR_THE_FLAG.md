# Color the Flag

Color the Flag steht im Singleplayer und in der Auswahl für 1v1-Duelle. Beide Wege verwenden 5 bis 20 unterschiedliche Staatsflaggen pro Spiel. Die Auswahl mischt die sechs Weltregionen. Eine Revanche zieht neue Flaggen und behält die Rundenzahl bei.

## Flaggen und Farbbewertung

Die Zuordnungen in [color-the-flag.json](../data/flags/color-the-flag.json) ergänzen das bestehende Staatenregister. Dort sind ISO-Code, unveränderte Flaggenquelle, Prüfsumme, Ländername und Proportionen hinterlegt. Pro Land sind die Referenzfarbe und die exakten SVG-Farbwerte dokumentiert. Bei einigen schwarzen Flächen markiert zusätzlich der Standardfüllwert die betroffenen Pfade. Das Spiel prüft die SVG-Prüfsumme und bindet anschließend nur die dazugehörigen Farbdeklarationen an den Regler. Vektorgeometrie, interne Referenzen, Umrisse und Transparenz bleiben erhalten.

Spiel und Vergleich verwenden denselben Inline-Renderer. Fehlt im SVG eine `viewBox`, erzeugt der Renderer sie aus Breite und Höhe des SVG-Elements, bevor er das Bild an den verfügbaren Platz anpasst. So bleibt die gesamte Vektorfläche sichtbar, auch in kleinen Ergebnisvergleichen. Bei Dominica verwendet das Register die native Bildbreite von 1200 und die Bildhöhe von 600. Der Flaggenimport unterscheidet dafür `width` von `stroke-width`. Die Originalansicht lädt das unveränderte Flaggenasset.

Die HSV-Regler arbeiten mit Schrittweite 0,1. Die falsche Startfarbe hat mindestens 30 ΔE₀₀ Abstand von der Referenz. Die Wertung berechnet den CIEDE2000-Abstand im D65-Lab-Raum. Jeder Abstandspunkt kostet einen halben Spielpunkt. Die Wertung ist auf 0 bis 20 begrenzt und wird auf Hundertstel gerundet. 20 Punkte sind einem identischen HEX-Wert vorbehalten. Der Mittelwert pro Flagge wird für die Gesamtwertung mit fünf multipliziert. [CIEDE2000-Referenz und publizierte Testwerte](https://hajim.rochester.edu/ece/sites/gsharma/ciede2000/)

## Duelle und Speicherung

Die Migration speichert Runden und bestätigte Farbangaben in privaten Tabellen und verknüpft sie mit den vorhandenen Duellräumen. Sie verwendet denselben Gastzugang, Raumcode, Bereit-Status, Realtime-Kanal und Revanche-Ablauf wie Quizduelle. Der Server bewertet bestätigte Farbangaben und gibt bis zum Abschluss beider Spieler nur die eigene Auflösung und den gegnerischen Fortschritt zurück. Wiederholte Anfragen überschreiben keine bestätigte Farbe. Quizstatistiken bleiben getrennt. Solo-Fortschritt und die aktuelle Farbauswahl werden lokal gespeichert.

## Prüfungen

Reguläre Prüfungen nach `npm ci`:

```sh
npm run check
npm test
npm run build
```

Die erweiterten Tests benötigen isolierte Prüfwerkzeuge und greifen auf lokale Dateien zu. Im Beispiel unter einer POSIX-Shell stehen Farben, Authentifizierung und Raumdaten ausschließlich in der lokalen Testinstanz. Optional kann `GEODUEL_FUNCTION_FIXTURE` auf eine zuvor autorisierte private JSON-Datei mit den produktiven Funktionsdefinitionen zeigen. Die Datei enthält ausschließlich `{functions:[{definition:"…"}]}` und gehört nicht ins Repository.

```sh
npm install --prefix /tmp/geoduel-color-test @electric-sql/pglite@0.6.1 sharp@0.34.5 playwright@1.58.2
node /tmp/geoduel-color-test/node_modules/playwright/cli.js install chromium webkit
export GEODUEL_PGLITE_MODULE=/tmp/geoduel-color-test/node_modules/@electric-sql/pglite/dist/index.js
export GEODUEL_SHARP_MODULE=/tmp/geoduel-color-test/node_modules/sharp/lib/index.js
export GEODUEL_PLAYWRIGHT_MODULE=/tmp/geoduel-color-test/node_modules/playwright/index.mjs
node --import tsx scripts/test-color-flag-render.ts
node --import tsx scripts/test-color-flag-sql.ts
export GEODUEL_BROWSER_DIST=/tmp/geoduel-color-test/dist
VITE_SUPABASE_URL=http://127.0.0.1:4141 VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_isolated_geoduel_browser_test \
  node node_modules/vite/bin/vite.js build --outDir "$GEODUEL_BROWSER_DIST" --emptyOutDir
node --import tsx scripts/test-color-flag-browser.ts
```

Der Rendertest prüft Pixelgleichheit bei Wiederherstellung, die unveränderte Silhouette und die sichtbare, isolierte Änderung der Zielfarbe. Die Browserprüfung nimmt den tatsächlich im HTML eingebetteten SVG-Renderer in Chromium und WebKit auf und vergleicht alle 195 Flaggen bei drei Größen und drei Farben mit unabhängig gerenderten SVG-Bildern. Die Referenzfarbe wird direkt mit der Originaldatei verglichen. Die Browserprüfung spielt Litauen, Dschibuti, Kambodscha, Paraguay, Sri Lanka, Samoa, die USA und Dominica außerdem über Regler, Auflösung und Ergebnisdetails durch.

Der SQL-Test prüft Rollback, den Flaggenkatalog, Punktgleichheit mit TypeScript, fremde Zugriffe, Altclients, wiederholte Übermittlung, das Ergebnis und Revanchen. Der Browsertest verbindet zwei Profile mit dem lokalen SQL-Backend und prüft außerdem den PWA-Service-Worker offline. Ein produktiver Abgleich verwendet getrennte Gastprofile und prüft den bestehenden Supabase-Gateway und Realtime-Kanal.

Die Migration ist additiv und läuft als Transaktion. Sie bricht bei unerwarteten Definitionen von Duell-, Snapshot- und Statistikfunktionen ab. Vor dem Frontend-Release die produktive Migration und danach die Erreichbarkeit, beide Einstiege und das Wiederaufnehmen eines Duells prüfen. Bei einem Fehler in der App kann die vorige Sites-Version erneut veröffentlicht werden. Die zusätzlichen Duelltabellen bleiben dabei erhalten.
