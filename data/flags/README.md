# Flaggenregister

195 ISO-3166-1-alpha-2-Codes: 193 UN-Mitglieder sowie VA und PS. Keine Gebiete oder weiteren Staaten.

SVGs: Flagpedia/FlagCDN, unveränderte Originalproportionen, lokal gespeichert. Der Anbieter kennzeichnet sie als Public Domain und basiert auf Wikimedia Commons. Quelle, Abrufdatum und SHA-256 stehen je Datei im Register. Historische flag-icons-Dateien bleiben für alte Ergebnisse erhalten.

`groups.json` beschreibt überlappende visuelle Familien nach Farben, Streifen, Symbolen und regionalem Stil. `similar` enthält redaktionell priorisierte Alternativen. `excluded` sperrt bei der richtigen Flagge praktisch nicht unterscheidbare Alternativen (Monaco/Indonesien und Rumänien/Tschad). Die Beispiele Rumänien/Tschad werden deshalb bewusst entschärft.

Pflege: `node scripts/prepare-flags.mjs` importiert die 195 SVGs. Bestehende Dateien werden wiederverwendet; für eine Aktualisierung die betroffene Datei gezielt entfernen, Quelle prüfen und erneut importieren. Keine dynamische CDN-Abhängigkeit im Spiel.

Quellen: https://www.un.org/en/about-us/member-states · https://www.un.org/en/about-us/non-member-states · https://flagpedia.net/download · https://flagpedia.net/download/api

## Zusätzliche Flaggen

Die zusätzlichen 41 Gebietsflaggen sind in der neuen **Opt-in-Kategorie Gebietsflaggen** mit 82 reinen Erkennungsfragen. Die ursprünglichen 195 Staatsflaggen und alle alten Frage-IDs bleiben unverändert; zusätzliche 780 Länderflaggen-Fragevarianten nutzen weitere visuell verwandte Antwortalternativen. Die 78 historischen Fragen zu Gebietszugehörigkeit/Regionen bleiben wie zuvor in Weltwissen. Alte Gebietsflaggen-Frage-IDs sind zur Ergebnis-Kompatibilität deaktiviert erhalten.



`territories.json` erfasst 41 weitere Flaggen getrennt vom 195er-Staatenregister. Jede Flagge hat eine stabile interne ID, Prüfsumme, Originalproportionen, Bildquelle und einen Statusbeleg. Die drei Inseln der Karibischen Niederlande verwenden ihre ISO-3166-2-Kennungen. Kosovo verwendet eine interne ID ohne ISO-Zuordnung. Die Flaggen von Weihnachtsinsel und Kokosinseln sind als gebräuchliche lokale Flaggen gekennzeichnet. Bei Neukaledonien wird die neben der französischen Trikolore verwendete Kanak-Flagge gezeigt.

Die SVGs unter `public/flags/territories/` stammen aus der Public-Domain-Sammlung von Flagpedia und von den verlinkten Wikimedia-Commons-Dateiseiten. Die französische Trikolore ist bereits im Staatenregister vorhanden. Martinique nutzt die 2023 angenommene rot-grün-schwarze Flagge.
