# Junkstronaut – för den som ändrar i koden

Vanliga skript utan byggsteg, allt i `window.MS`. Ordningen i `index.html` spelar roll. Texter och kommentarer på svenska.

| Fil | Gör |
|---|---|
| `js/data.js` | Delar, planeter, uppdrag, priser. Rör aldrig skärmen. |
| `js/track.js` | Bygger en bana ur ett frö. Samma frö ger samma bana. |
| `js/sim.js` | Fysik och regler (Planck, 60 steg/s). `MS.Run`. Rör aldrig skärmen. |
| `js/goals.js` | Dagens uppdrag, medaljer, samlarsaker, hattar och påfyllda vrak. Rör aldrig skärmen. |
| `js/gfx.js` | Renderare med egna material: scen → glöd → tuschkonturer → kantutjämning → skärm. Kvalitet 0–2 med `setQ`, upplösning med `setScale`. |
| `js/parts3d.js` | Alla delar och föraren som 3D. `make`, `pose`, `icon`. |
| `js/world3d.js` | Terräng, växter, himmel, hinder. Byggs i bitar runt kameran. |
| `js/rover3d.js` | Rovern i körning och alla effekter. |
| `js/drive.js` | Körningen: kamera, mätare, händelser. |
| `js/garage.js` | Verkstaden: dra, släpp, kort, låda. |
| `js/ui.js` | Målar plåt, pedaler, energibåge och varvräknare. |
| `js/pace.js` | `Pace` håller farten uppe genom att ändra skärpan. `Meter` är fartmätaren och mätrapporten. |
| `js/app.js` | Sparning, skärmbyten, karta, resultat, uppdrag, inställningar, start. |
| `js/sound.js` | Allt ljud, gjort med Web Audio. |

## Bra att veta

- `data`, `track`, `sim` och `goals` måste gå att köra i node. Testerna bygger på det.
- Står telefonen upp vrids hela `#stage` 90 grader. Gå alltid genom `MS.app.pt` för pekkoordinater.
- `lib/three.min.js` innehåller bara det som räknas upp i `tools/three-entry.js`. Behövs mer: lägg till där och bygg om med esbuild (`--bundle --minify --format=iife --global-name=THREE`).
- Id:n i SVG som ritas i `ui.js` delar namnrymd med knapparna. Ge dem egna namn.
- Målet är 60 bilder/s på en vanlig mobil. Bilden får kosta runt 100 000 trianglar och 75 anrop. Använd inte three.js egna material: allt delar `X.part`, `X.flora`, `X.glow` och några till, och ljuset sätts med `X.light(tema)`.
- Alla färger halveras (`SC`) i materialen och dubblas i sista steget. Marken skriver alfa 0 så att bara konturer, inte veck, får tusch.
- `Pace` i `pace.js` ändrar skärpan mitt i en körning. Det är gratis: ritytorna har alltid full storlek och bara en del av dem används (`uS` i `gfx.js`). Grafiknivån byts bara mellan rundor.
- Nya världsbitar byggs lite i taget (`buildNear` och `buildFar` är generatorer) och sparas till nästa runda. `world.idle` bygger i förväg när man står i verkstaden. Lägg inget tungt i `update`.
- Genomskinliga lager är det dyraste som finns på en mobil. Allt damm delar på `BUDGET` i `rover3d.js`, räknat i hela skärmar.
- `drive.js` har två världar: `bana` och `prov` (provkörning, `free: true`). En provkörning får aldrig spara eller belöna något.
- Batteriernas ljus på bilen och mätaren får samma färg av `MS.ui.segC`.
- Sparningen heter `junkstronaut.v1` och tvättas i `valid()`. Nya fält måste läggas till där.
- Ändrad fillista: uppdatera även `sw.js` och höj numret i `C`.

## Prova

- `node test/calib.js` kör olika byggen på alla banor. `node test/calib.js mars,borr,3` kör ett.
- `node test/econ.js 1` spelar hela spelet och visar tempot. Kör den efter varje ändring av priser, energi eller banor.
- `node test/goals.js` provar uppdrag, medaljer, vrak och samlarsaker.
- `tools/sheet.html?d=0` visar alla delar, `?p=1` samlarsaker och hattar, `?e=0.3` batterierna vid 30 %, `tools/scene.html?id=mars&x=200` en plats på en bana. `node tools/icon.js` ritar om ikonerna.
