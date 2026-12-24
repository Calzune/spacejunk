# Junkstronaut – för den som ändrar i koden

Vanliga skript utan byggsteg, allt i `window.MS`. Ordningen i `index.html` spelar roll. Texter och kommentarer på svenska.

| Fil | Gör |
|---|---|
| `js/data.js` | Delar, planeter, uppdrag, priser. Rör aldrig skärmen. |
| `js/track.js` | Bygger en bana ur ett frö. Samma frö ger samma bana. |
| `js/sim.js` | Fysik och regler (Planck, 60 steg/s). `MS.Run`. Rör aldrig skärmen. |
| `js/gfx.js` | Renderare: scen → glöd → tuschkonturer → skärm. Kvalitet 0–2 med `setQ`. |
| `js/parts3d.js` | Alla delar och föraren som 3D. `make`, `pose`, `icon`. |
| `js/world3d.js` | Terräng, växter, himmel, hinder. Byggs i bitar runt kameran. |
| `js/rover3d.js` | Rovern i körning och alla effekter. |
| `js/drive.js` | Körningen: kamera, mätare, händelser. |
| `js/garage.js` | Verkstaden: dra, släpp, kort, låda. |
| `js/ui.js` | Målar plåt, pedaler, energibåge och varvräknare. |
| `js/app.js` | Sparning, skärmbyten, karta, resultat, inställningar, start. |
| `js/sound.js` | Allt ljud, gjort med Web Audio. |

## Bra att veta

- `data`, `track` och `sim` måste gå att köra i node. Testerna bygger på det.
- Står telefonen upp vrids hela `#stage` 90 grader. Gå alltid genom `MS.app.pt` för pekkoordinater.
- `lib/three.min.js` innehåller bara det som räknas upp i `tools/three-entry.js`. Behövs mer: lägg till där och bygg om med esbuild (`--bundle --minify --format=iife --global-name=THREE`).
- Id:n i SVG som ritas i `ui.js` delar namnrymd med knapparna. Ge dem egna namn.
- Marken skriver alfa −8 så att bara konturer, inte veck, får tusch.
- Sparningen heter `junkstronaut.v1` och tvättas i `valid()`. Nya fält måste läggas till där.
- Ändrad fillista: uppdatera även `sw.js` och höj numret i `C`.

## Prova

- `node test/calib.js` kör olika byggen på alla banor. `node test/calib.js mars,borr,3` kör ett.
- `node test/econ.js 1` spelar hela spelet och visar tempot. Kör den efter varje ändring av priser, energi eller banor.
- `tools/sheet.html?d=0` visar alla delar, `tools/scene.html?id=mars&x=200` en plats på en bana. `node tools/icon.js` ritar om ikonerna.
