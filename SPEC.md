# Junkstronaut – spec

Uppdaterad 2026-12-24. Beskriver spelet som det är byggt.

## 1. Idén

Du bygger ett fordon av hemskrot, kör så långt du kan på Månen, Mars och Europa, hittar vrak längs vägen och tar hem nya delar till verkstaden. Samma genre som RoverCraft, men eget namn, egna delar, egna banor, egen grafik och egna ljud.

- Mobilspel i webbläsaren (PWA), liggande läge, fungerar utan nät.
- Ingen reklam, inga slumplådor, en enda valuta (skrot).
- Svenska nu. Engelska kan läggas till senare.
- Namnet står på ett ställe: `NAME` i `js/app.js`, plus `index.html` och `manifest.webmanifest`. Kontrollera att det är ledigt före Play Store. Ett litet ofärdigt spel på itch.io heter redan så.

## 2. Utseende

Målad serietidning i 3D, sedd från sidan: tuschkonturer, nitad mässing och slitet stål, glödande batterier, avgaser med lågor. Planeterna är fantasivärldar med svampar, kristaller, svävande öar och rötter som lyser i markens genomskärning. Mätare och menyer är bultad plåt med varningsränder, varvräknare i mitten och en böjd energimätare.

Allt ritas av kod. Det finns inga bildfiler från andra spel, och referensbilder får aldrig läggas i projektet.

## 3. En runda

1. Bygg i verkstaden (rutnät 11 × 5). Bygget går att flytta och spegelvända på en gång, provköra gratis på en kort bana, och varje uppgradering visar före och efter.
2. Välj bana och kör. Gas till höger, broms till vänster, brandsläckare om du har en.
3. Rundan slutar när rovern har stannat, hjälmen går sönder eller du når målet. När batteriet är tomt låser bromsen hjulen, så att man slipper vänta på att den rullat klart.
4. Du får skrot för sträcka, ny mark, muttrar, konster, uppdrag och medaljer. Uppgradera och kör igen.

**Känsla:** volter och långa hopp ger poäng, och flera inom 6,5 sekunder blir en kombo (högst ×3). En mjuk landning ger lite extra, en krock bryter kombon. Kort slowmotion vid svåra krockar, höga hopp och målgång, och vibration. Båda går att stänga av.

**Medvetna val efter klagomål på originalen:** delar går bara sönder av riktiga krockar, aldrig av gas. Allt är helt nästa runda. När energin är slut får rovern rulla klart. Inga delar är obligatoriska utom badkaret. Omstart går direkt.

## 4. Delar

14 delar: badkar, ram, kil, bilbatteri, motor, vagnshjul, traktorhjul, dubbdäck, skida, sängfjäder, tvättmaskin (kontroll i luften), brandsläckare (raket), borr och kylskåp (frakt). Fem nivåer på allt utom kylskåpet. Nya sorter **hittas i vrak**, fler av samma sort köps.

## 5. Banor

| Bana | Längd | Särdrag | Hittas |
|---|---|---|---|
| Månen | 600 m | låg gravitation, kratrar | sängfjäder, tvättmaskin, traktorhjul |
| Mars | 900 m | sandstorm, skrotblock, branta backar | brandsläckare, borr, dubbdäck |
| Europa | 1 200 m | is, sprickor, ispelare | skida, två färger |
| Dagens bana | 1 500 m | ny varje dag, samma för alla | – |

Varje planet har tre uppdrag. Alla tre ger en ny färg.

## 5b. Att jobba mot

- **Medaljer:** fart, konster och muttrar i brons, silver och guld på varje planet. Gränserna står i `js/data.js` och är satta efter testföraren.
- **Dagens uppdrag:** tre om dagen, minst ett går att klara i en enda runda. Bonus för alla tre. Svårigheten följer hur långt man kommit.
- **Samling:** fyra prylar högt upp längs varje bana. Fyra från samma planet ger en ny färg.
- **Påfyllda vrak:** vrak man redan hittat fylls på varje dag med skrot, en full laddning eller en av sex hattar. Hattarna går inte att köpa.

## 6. Ekonomi

- Uppgradering: `grundpris × 1,2 × 1,7^(nivå+1)`. En till av samma: `grundpris × 1,15^(antal köpta)`.
- Batteri 8 kJ, badkar 6 kJ, +40 % per nivå.
- `node test/econ.js 1` spelar hela spelet med en påhittad spelare. Fem sådana klarade allt på 60–120 rundor och 105–209 minuter, med köp i 33–53 % av rundorna. Medaljer, dagens uppdrag och samlingen är inte med i den räkningen, så en riktig spelare får lite mer.

## 7. Inte med, med flit

Spöken att köra mot och banbyggare.

## 8. Kvar

- Prova igen på en riktig Android: flyt, värme, vibration och hur svårt det känns. Den första versionen hackade mycket, och renderaren är omgjord sedan dess.
- Egen adress så att appen kan installeras, se [INSTALLERA.md](INSTALLERA.md).
- Play Store: paketera med Capacitor. Nya personliga utvecklarkonton behöver minst 12 testare i 14 dagar.
