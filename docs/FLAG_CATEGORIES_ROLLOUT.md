# GeoDuel · Staatsflaggen und Gebietsflaggen getrennt

## Ziel und spielerische Wirkung

- **Flaggen:** unveränderte 195 Staatsflaggen; sämtliche bisherigen 585 Erkennungsfragen und 195 Umkehrfragen bleiben mit gleichen IDs/Antworten erhalten. Vier zusätzliche optisch verwandte Antwortkombinationen pro Land (780 neue Fragen).
- **Gebietsflaggen:** bewusst auswählbare neue Kategorie mit 41 Flaggen und 82 Erkennungsfragen. Die Kategorie wird weder im zufälligen Solo-Quiz noch in zufälligen Duellen automatisch gezogen.
- Die 78 Fragen nach Region, Zugehörigkeit und Gebietsstatus bleiben wie bei der vorherigen redaktionellen Trennung bei **Weltwissen**, ohne Flaggenbilder.
- Verfügbare Antworten werden weiterhin aus kuratierten, visuellen Flaggenfamilien gewählt. Neue Variations-IDs haben gemeinsame subjectKeys, damit Länder nicht innerhalb einer Runde mehrfach wiederkehren.

## Bestandsschutz

Neue Gebietserkennungsfragen besitzen IDs `flag-territory-v2-...` und die Kategorie `territories`. Die 82 historischen `flag-territory-v1-...` werden **nur deaktiviert**, nicht entfernt oder umkategorisiert. So bleiben bestehende serverseitige Reviews, Matchfragen, Antworten und Punkte unverändert. Lokale alte Solo-Runden behalten die eingebettete alte Frage.

Die 78 bereits nach Weltwissen umgezogenen Gebietswissen-Fragen bleiben unverändert. Identische Subject-Keys verbinden ältere und neue Gebietserkennungsfragen für die Wiederholungsvermeidung.

## Umsetzung in der Datenbank

Es wurden zwei **noch nicht angewandte** Migrationen vorbereitet:

1. `supabase/migrations/20261128170000_split_classic_territory_flags.sql`: erlaubt die neue Kategorie, klont und deaktiviert alte 82 Erkennungsfragen, aktualisiert erlaubte Kategorie- und Frageformatprüfungen und die serverseitige Auswahl. Alte Clients mit Frageformat 5 erhalten weiterhin die gewöhnlichen Flaggen und die bisherigen Kategorien. Die neue Kategorie benötigt Frageformat 6.
2. `supabase/migrations/20261128170010_classic_flag_variants.sql`: ergänzt 780 neue Erkennungs-/Umkehrfragen zur klassischen Kategorie. Die JSON-Payload ist über `scripts/build-classic-flag-variants.ts` aus dem tatsächlichen Frontendgenerator reproduzierbar.

Die Migrationen müssen in dieser Reihenfolge ausgeführt werden. Vorher DDL/Query-Plan, Quota, RLS und Backup prüfen; anschließend einen isolierten Multiplayer-Smoke-Test mit zwei frischen Gastprofilen durchführen.

**Nicht nur den Client veröffentlichen:** Der neue Frontendclient kann `territories` für eigene Duelle konfigurieren. Die Datenbank muss das neue Format akzeptieren, sonst schlägt die Erstellung/Änderung dieser Lobbys fehl. Die neue Kategorie ist absichtlich nicht als zufällige Kategorie vorgesehen.

### Erwartete produktive Kontrollabfragen nach Deployment

```sql
select category,count(*) filter(where enabled) as active
from game.questions
where category in ('flags','territories')
group by category order by category;
-- flags: 1560; territories: 82

select count(*) from game.questions
where id like 'flag-territory-v1-%' and id ~ '-(identify|reverse)$' and enabled;
-- 0

select count(*) from game.questions
where id like 'flag-classic-extra-v1-%' and category='flags' and enabled;
-- 780
```

## Tests, Release-Gates und Rückrollstrategie

- GitHub-Pull-Request: https://github.com/flegik/geo-duel/pull/1
- Automatische Tests und TypeScript/Vite-Build werden auf GitHub ausgeführt.
- Die SQL-Migrationen sind bis zur expliziten Veröffentlichungsentscheidung **nicht** auf der Produktivdatenbank ausgeführt. Ein grüner Frontendbuild beweist keine echte Multiplayer-Migration.
- Vor Veröffentlichung: Migrationen auf isolierter Datenbank mit aktuellem Schemasnapshot erproben, dann Testduell jeweils mit nur Flaggen, nur Gebietsflaggen, gemischter Konfiguration, vier zufälligen Kategorien, altem abgeschlossenen Duell, alten und neuen Clients sowie Revanche und Stats prüfen.
- GeoDuel wird über eine **separate ChatGPT-Sites-Hosting-Spiegelung** veröffentlicht; ein GitHub-Commit allein aktualisiert den Live-Link nicht. Eine aktualisierte PWA-Version und die Site-Veröffentlichung sind erforderlich.
- PWA-/Service-Worker-Version beim Release aktualisieren; ältere installierte Versionen können bis zum Update ihre bisher lokal vorhandene Kategorienansicht behalten.
- Falls der Client zurückgerollt wird, produktive Frage- und Ergebniszeilen nicht löschen. Die neue Gebietsflaggen-Kategorie kann serverseitig unbenutzt bleiben; alte v1-Fragen für bestehende Matchhistorien unangetastet lassen. Ein Rückrollplan für die Datenbank ist vor Deployment separat zu prüfen.
