# Junkstronaut – spec

Uppdaterad 2026-12-24. Beskriver spelet som det är byggt.

## 1. Idén

Du bygger ett fordon av hemskrot, kör så långt du kan i elva världar, hittar vrak längs vägen och tar hem nya delar till verkstaden. Samma genre som RoverCraft, men eget namn, egna delar, egna banor, egen grafik och egna ljud.

- Mobilspel i webbläsaren (PWA), liggande läge, fungerar utan nät.
- Ingen reklam, inga slumplådor, en enda valuta (skrot).
- Svenska nu. Engelska kan läggas till senare.
- Namnet står på ett ställe: `NAME` i `js/app.js`, plus `index.html` och `manifest.webmanifest`. Kontrollera att det är ledigt före Play Store. Ett litet ofärdigt spel på itch.io heter redan så.

## 2. Utseende

Målad serietidning i 3D, sedd från sidan: tuschkonturer, nitad mässing och slitet stål, glödande batterier, avgaser med lågor. Planeterna är fantasivärldar med svampar, kristaller, svävande öar och rötter som lyser i markens genomskärning. Mätare och menyer är bultad plåt med varningsränder, varvräknare i mitten och en böjd energimätare.

Allt ritas av kod. Det finns inga bildfiler från andra spel, och referensbilder får aldrig läggas i projektet.

## 3. En runda

1. Bygg i verkstaden (rutnätet börjar på 11 × 5 och växer till 15 × 7). Bygget går att flytta och spegelvända på en gång, provköra gratis på en kort bana, och varje uppgradering visar före och efter.
2. Välj bana och kör. Gas till höger, broms till vänster, brandsläckare om du har en.
3. Rundan slutar när rovern har stannat, hjälmen går sönder eller du når målet. När batteriet är tomt låser bromsen hjulen, så att man slipper vänta på att den rullat klart.
4. Du får skrot för sträcka, ny mark, muttrar, konster, uppdrag och medaljer. Uppgradera och kör igen.

**Känsla:** volter och långa hopp ger poäng, och flera inom 6,5 sekunder blir en kombo (högst ×3). En mjuk landning ger lite extra, en krock bryter kombon. Kort slowmotion vid svåra krockar, höga hopp och målgång, och vibration. Båda går att stänga av.

**Medvetna val efter klagomål på originalen:** delar går bara sönder av riktiga krockar, aldrig av gas. Allt är helt nästa runda. När energin är slut får rovern rulla klart. Inga delar är obligatoriska utom badkaret. Omstart går direkt.

## 4. Delar

30 delar, från badkar och bilbatteri till ballongknippe, domkraft och fyrverkeritårta. Högsta nivån börjar på 5 och blir 12 när alla världar är klara. Nya sorter **hittas i vrak**, fler av samma sort köps. En del sidor går inte att fästa i: kilens sluttning, borrens spets, släckarens munstycke, fläktens luftstråle och ovansidan på paraply, ballonger, raketer och solpanel. På nivå 5 väljer man en **specialare** för delen, på nivå 10 får man båda.

## 5. Banor

| Bana | Längd | Särdrag | Hittas |
|---|---|---|---|
| Månen | 600 m | låg gravitation, kratrar | sängfjäder, tvättmaskin, traktorhjul |
| Mars | 900 m | sandstorm, skrotblock, branta backar | brandsläckare, borr, dubbdäck |
| Europa | 1 200 m | is, sprickor, ispelare | skida |
| Io | 1 400 m | lava, gejsrar | stekpannehjul, paraply |
| Lyra | 1 600 m | djungel, gyttja, studssvampar, broar | pilatesboll, strykbräda |
| Titan | 1 600 m | metansjöar | badring, bordsfläkt |
| Skrotbältet | 1 800 m | hål utan botten, rullband, magnetkranar | magnet, solpanel |
| Ocea | 1 800 m | under vatten: strömmar, bubbelpelare, minor | ballongknippe, dammsugare |
| Klockverket | 2 000 m | kugghjul, hissar, pendlar | domkraft, kugghjul |
| Virveln | 2 600 m | portaler, tyngden ändras, hål | mikrovågsugn, motionscykel |
| Tivolit | 2 800 m | kanoner, hoppborgar, gungbrädor, berg- och dalbana | fyrverkeritårta, tivoliorgel |
| Dagens bana | 1 500 m | ny varje dag, samma för alla | – |

Varje värld har tre uppdrag. Alla tre ger en ny färg. Den som har nått målet får också **oändligt läge** där.

Dygn, väder, djur, åskådare och händelser i bakgrunden påverkar aldrig körningen. Från början är bakgrunden lugn: djuren, åskådarna och dygnet finns kvar, men väder, svärmar, ljusstrålar och händelser är avstängda för att spelet ska flyta. **Bakgrund: full** i inställningarna slår på allt.

## 5b. Att jobba mot

- **Förarnivå:** 50 nivåer som låser upp hattar, dräkter, hjälmar, halsdukar, lack, märken, flaggor, tutor och hjulspår. Bara utseende.
- **Bedrifter:** 40 stycken, en del ger utseenden som inte går att få på annat sätt.
- **Verktygsväggen:** öppnas efter Europa. Muttermagnet, skrotvåg, kofot, kaffetermos, bärgningsarm och räddningslina köps för skrot och gäller i alla världar.
- **Kontrakt:** 22 specialkörningar, två för varje klarad värld. Man lånar en färdig bil och kör en egen bana med egna regler (tyngd, batteri, tidsgräns). På tid, så långt som möjligt eller konstpoäng, med upp till tre stjärnor. Uppgraderingarna spelar ingen roll där.
- **Medaljer:** fart, konster och muttrar i brons, silver och guld i varje värld. Gränserna står i `js/data.js` och är satta efter testföraren.
- **Dagens uppdrag:** tre om dagen, minst ett går att klara i en enda runda. Bonus för alla tre. Svårigheten följer hur långt man kommit.
- **Samling:** fyra prylar högt upp längs varje bana. De står på prishyllan bredvid pokalerna och går att ta fram och titta på. I sista facket står kontraktens stjärna, som blir av brons, silver och guld. Fyra från samma värld ger en ny färg.
- **Påfyllda vrak:** vrak man redan hittat fylls på varje dag med skrot, en full laddning eller en hatt.

## 6. Ekonomi

- Uppgradering: `grundpris × 1,2 × 1,7^(nivå+1)` upp till nivå 5, sedan 1,38 gånger mer för varje nivå. En till av samma: `grundpris × 1,15^(antal köpta)`.
- Batteri 8 kJ, badkar 6 kJ.
- `node test/econ.js 1` spelar hela spelet med en påhittad spelare. Två sådana klarade alla elva världarna på 138 och 141 rundor, fyra och en halv till fem och en halv timme. Medaljer, dagens uppdrag, samlingen och verktygsväggen är inte med i den räkningen.

## 7. Inte med, med flit

Spöken att köra mot, banbyggare och flera spelare.

## 8. Kvar

- Prova igen på en riktig Android: flyt, värme, vibration och hur svårt det känns. En bil med 24 delar gav 49 bilder/s på Europa. Efter det halverades antalet anrop och trianglar, men det är inte mätt på telefonen än. Med processorn strypt fyra gånger tar den dyraste bilden 5–15 ms i alla världar, men det säger inget om telefonens grafikkrets.
- Egen adress så att appen kan installeras, se [INSTALLERA.md](INSTALLERA.md).
- Play Store: paketera med Capacitor. Nya personliga utvecklarkonton behöver minst 12 testare i 14 dagar.
