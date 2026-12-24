# Junkstronaut – för den som ändrar i koden

Vanliga skript utan byggsteg, allt i `window.MS`. Ordningen i `index.html` spelar roll. Texter och kommentarer på svenska.

| Fil | Gör |
|---|---|
| `js/data.js` | Delar, planeter, uppdrag, priser. Rör aldrig skärmen. |
| `js/track.js` | Bygger en bana ur ett frö. Samma frö ger samma bana. |
| `js/sim.js` | Fysik och regler (Planck, 60 steg/s). `MS.Run`. Rör aldrig skärmen. |
| `js/goals.js` | Dagens uppdrag, medaljer, samlarsaker, hattar och påfyllda vrak. Rör aldrig skärmen. |
| `js/niva.js` | Förarnivåer, utseenden (`LOOK`), verktygsväggen (`VERK`) och bedrifter (`BED`). Rör aldrig skärmen. |
| `js/kontrakt.js` | Kontrakten: lånebilar, regler och gränser för stjärnor. Rör aldrig skärmen. |
| `js/gfx.js` | Renderare med egna material: scen → glöd → tuschkonturer → kantutjämning → skärm. Kvalitet 0–2 med `setQ`, upplösning med `setScale`. |
| `js/parts3d.js` | Alla delar och föraren som 3D. `make`, `pose`, `icon`. |
| `js/prylar.js` | Fler modeller: delar från Io och framåt, samlarsaker, hattar. |
| `js/world3d.js` | Terräng, växter, himmel, hinder. Byggs i bitar runt kameran. |
| `js/natur.js` | Io, Lyra, Titan och Skrotbältet: färger, växter, bakgrund och hinder (`MS.Gear`). |
| `js/natur2.js` | Ocea, Klockverket och Virveln på samma sätt. |
| `js/natur3.js` | Tivolit: tält och karuseller, kanoner (`guns`), hoppborgar (`soft`), gungbrädor (`seesaws`) och räcken (`rails`). |
| `js/liv.js` | Dygn, väder, djur, åskådare och händelser. Bara för ögat. |
| `js/hylla.js` | Prishyllan i fliken Samling, en egen liten scen. |
| `js/rover3d.js` | Rovern i körning och alla effekter. `Lump` slår ihop bilen, `fork` fäster hjul och skidor, `fram` tar bort trianglar som aldrig syns. |
| `js/drive.js` | Körningen: kamera, mätare, händelser. |
| `js/garage.js` | Verkstaden: dra, släpp, kort, låda. |
| `js/ui.js` | Målar plåt, pedaler, energibåge och varvräknare. |
| `js/pace.js` | `Pace` håller farten uppe genom att ändra skärpan. `Meter` är fartmätaren och mätrapporten. |
| `js/app.js` | Sparning, skärmbyten, karta, resultat, uppdrag, inställningar, start. |
| `js/sound.js` | Allt ljud, gjort med Web Audio. |

## Bra att veta

- `data`, `track`, `sim`, `goals` och `niva` måste gå att köra i node. Testerna bygger på det.
- Står telefonen upp vrids hela `#stage` 90 grader. Gå alltid genom `MS.app.pt` för pekkoordinater.
- `lib/three.min.js` innehåller bara det som räknas upp i `tools/three-entry.js`. Behövs mer: lägg till där och bygg om med esbuild (`--bundle --minify --format=iife --global-name=THREE`).
- Id:n i SVG som ritas i `ui.js` delar namnrymd med knapparna. Ge dem egna namn.
- Målet är 60 bilder/s på en vanlig mobil. Bilden får kosta runt 100 000 trianglar och 75 anrop. Använd inte three.js egna material: allt delar `X.part`, `X.flora`, `X.glow` och några till, och ljuset sätts med `X.light(tema)`.
- Alla färger halveras (`SC`) i materialen och dubblas i sista steget. Marken skriver alfa 0 så att bara konturer, inte veck, får tusch.
- `Pace` i `pace.js` ändrar skärpan mitt i en körning. Det är gratis: ritytorna har alltid full storlek och bara en del av dem används (`uS` i `gfx.js`). Grafiknivån byts bara mellan rundor. Den reagerar direkt på fem sena bilder av tjugo, och efter en sekund om det är några få sena hela tiden (runt 50 bilder/s).
- **Lugn bakgrund är grundläget** (`X.lugn`, sparas som `bg: 0`). Då ritas inga ljusstrålar, svävande öar, svärmar, väderpartiklar eller händelser, och växterna är glesare. Nya bakgrundssaker ska bara synas när `X.lugn` är falskt. Djur, åskådare och dygn är kvar i båda lägena.
- **Bilen ritas ihopslagen.** Alla fasta delar ligger i en `Lump` per material. En del som studsar till, skadas eller lossnar lyfts ut (`out`) och ritas för sig, och läggs tillbaka (`back`) eller slås ihop igen när det varit lugnt i 50 bilder, en bit per bild. Barnmodeller med `userData.fast` hör till klumpen, resten rör sig och ritas för sig.
- Modellerna har delade hörn (`X.weld`) och index. `bake` lägger stora former först (`userData.big`), och bara de kastar skugga. `fram` räknas en gång per modell i verkstaden (`App.prep`), aldrig under körning.
- Nya världsbitar byggs lite i taget (`buildNear` och `buildFar` är generatorer) och sparas till nästa runda. `world.idle` bygger i förväg när man står i verkstaden. Lägg inget tungt i `update`.
- Genomskinliga lager är det dyraste som finns på en mobil. Allt damm delar på `BUDGET` i `rover3d.js`, räknat i hela skärmar.
- `drive.js` har två världar: `bana` och `prov` (provkörning, `free: true`). En provkörning får aldrig spara eller belöna något.
- Batteriernas ljus på bilen och mätaren får samma färg av `MS.ui.segC`.
- Sparningen heter `junkstronaut.v1` och tvättas i `valid()`. Nya fält måste läggas till där.
- Ny värld: `PLANETS` och ordningen i `data.js`, bitarna i `track.js`, `FINDS` i `goals.js`, modellerna i `prylar.js`, `THEME[id]` och `REG.form/near/far/hill/sky[id]` i en naturfil, en rad i `liv.js` och en testkarta i `test/calib.js`. Mät innan den släpps.
- Nytt kontrakt: en bil i `BIL`, en rad i `K` och gränser i `GRANS` i `kontrakt.js`. Kör `node test/kontrakt.js <id>` och sätt gränserna efter testföraren. `regel` går rakt in i `MS.Run`: `g` tyngd, `bat` batteri, `tid` sekunder.
- Nytt utseende: en rad i `LOOK` i `niva.js`. Flaggor ritas i `FLAGG` och märken i `MARK` i `parts3d.js`, tutor i `horn` i `sound.js`.
- Material i `parts3d.js` vars namn börjar på `d` (utom `dark`) är klistermärken på arket `SHEET`.
- Slitagekanalen `aM[2]`: högt värde är rent, 0 är helt utan slitage.
- Rutnätet och högsta nivån växer med antalet klarade världar, se `MS.reach`.
- Vilka sidor som inte går att fästa i står i `FRI` i `data.js` (kilens sluttning, borrens spets, släckarens munstycke …). `links` och `supports` följer den, i verkstaden och när bilen går sönder.
- **Kör `node tools/version.js` före varje push.** Spelet startar från telefonens egen kopia, och den byts bara när `C` i `sw.js` ändras. Ny fil: lägg till den i listan `F` i `sw.js`.
- Lägg aldrig in ett läge där sidan laddas om under körning. En ny version väntar tills man står i verkstaden (`nya` i `app.js`).

## Prova

- `node test/calib.js` kör olika byggen på alla banor. `node test/calib.js mars,borr,3` kör ett.
- `node test/econ.js 1` spelar hela spelet och visar tempot. Kör den efter varje ändring av priser, energi eller banor.
- `node test/econ.js 1 90 klock klock` spelar bara en värld, med ungefär de delar man har då. `TUNE='{"klock":{"cell":14}}'` provar andra värden utan att ändra i koden.
- `node test/bygge.js` provar fästreglerna och att alla färdiga byggen håller.
- `node test/goals.js` provar uppdrag, medaljer, vrak och samlarsaker.
- `node test/kontrakt.js` kör alla kontrakt och visar stjärnorna. Dela upp dem på flera körningar, alla på en gång tar några minuter.
- `node test/verktyg.js` provar bärgningsarmen och räddningslinan på alla banor.
- `tools/sheet.html?d=0` visar alla delar, `?p=1` samlarsaker och hattar, `?e=0.3` batterierna vid 30 %, `tools/scene.html?id=mars&x=200` en plats på en bana. `node tools/icon.js` ritar om ikonerna.
