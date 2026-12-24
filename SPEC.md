# Månskrot – spec (arbetsnamn)

Utkast 1, 2026-12-24. Ingen spelkod är skriven. Bygget startar när du säger till.

## 1. Idén

Du är skrothandlare i rymden. Du bygger ett fordon av skrotdelar, kör så långt du kan på kulliga planeter, hittar vrak längs vägen och tar hem nya delar till verkstaden.

- Mobilapp i webbläsaren (PWA), liggande läge, fungerar utan nät.
- Färgglad 2D från sidan med mörka konturer, i samma genre som RoverCraft.
- Ingen reklam, inga slumplådor, en enda valuta.

## 2. Likt, men inte kopierat

**Samma koncept (idén får man använda):** bygga på rutnät, köra i kuperad terräng, energi som tar slut, uppgradera, nya planeter.

**Eget, så att det håller på Play Store:**

- **Namn och ikon:** inget med "Rover" och "Craft".
- **Utseende på delar:** hoplappat skrot med svetsfogar, rost och målade siffror. Inte originalets rena moduler.
- **Förare:** en skrothandlare i gammal dykarhjälm. Inte vit eller orange krockdräkt.
- **Skärmen:** inga hålade pedaler och ingen instrumentpanel i mitten. Energin visas som en ring runt gasknappen, och banan som en smal remsa högst upp.
- **Delnamn, banor, ljud och texter:** allt görs från grunden. Skärmbilderna du skickade är bara referens och hamnar aldrig i spelet.
- **Egen idé:** nya delar **hittas i vrak** på banan i stället för att köpas i en butik.

## 3. En runda

1. **Bygg** i verkstaden.
2. **Välj planet** och kör.
3. **Samla** skrot och ta dig fram till nästa vrak.
4. **Rundan slutar** när rovern har stannat, eller när föraren slår i hjälmen hårt.
5. **Få skrot**, uppgradera, kör igen. En runda tar ungefär en halv till en och en halv minut.

**När energin tar slut** dör motorn, men rovern får rulla klart. Det var ett av spelarnas stora klagomål på originalet.

> Provat i ett fysiktest: utan motstånd gungade rovern i en dal i över 10 minuter. Därför får hjulen rullmotstånd när energin är slut, och rundan avslutas om du inte nått ny mark på 6 sekunder. I testet rullade rovern då ungefär 110–120 meter extra.

## 4. Verkstaden

- Rutnät på **11 × 5 rutor**. Fem rader gör att rutorna blir stora nog för fingrar i liggande läge.
- Dra en del från lådan längst ner. Delen ritas ovanför fingret så att du ser var den hamnar.
- Tryck på en del för att vrida, ta bort eller uppgradera den. Det finns en ångra-knapp.
- Hjul kan sitta på **alla sidor**. Du kan alltså bygga en rover som rullar vidare upp och ner.
- Allt måste sitta ihop med förarstolen. Lösa delar blir röda, och då går det inte att starta.
- Rutor som en del behöver ha fria, till exempel ovanför föraren, visas tydligt.
- **Tyngdpunkten** visas hela tiden, liksom vikt, energi och motorkraft.
- Tre sparplatser för byggen.

**Styva fogar:** alla fasta delar blir en enda kropp i fysiken. Bygget kan därför inte bli sladdrigt.

## 5. Delar i första versionen

**Har du från start**

- **Förarstol** (2 rutor bred): måste vara med, har ett litet batteri.
- **Ram:** lätt byggbit.
- **Lätthjul** (1 ruta): snabbt, dåligt fäste.
- **Batteri:** mer energi, men väger.
- **Motor:** kraften delas mellan alla hjul.

**Hittas i vrak**

- **Fjäderben** (Månen): fjädring, höjer rovern.
- **Grovhjul** (Månen, 2 × 2 rutor): fäste i branta backar.
- **Svänghjul** (Månen): gas och broms vrider rovern i luften.
- **Raket** (Mars): kort knuff åt det håll den är monterad. Slukar energi.
- **Dubbhjul** (Mars): fäste på is, tungt.

Varje del kan uppgraderas i 5 nivåer.

## 6. Planeter i första versionen

**Månen** – 600 meter
Svävande hopp och stora kratrar. Här lär man sig att landa.

**Mars** – 900 meter
Branta backar, rampskrot och sandstormar som trycker rovern bakåt.

**Europa** – 1 200 meter
Hal is och sprickor. Svårt utan dubbhjul.

- Banan är **densamma varje gång**, så att du kan lära dig den.
- Varje planet har **tre vrak**, vid ungefär 25, 50 och 75 procent. Du ser i förväg vad som finns i dem. De fyra vrak som inte ger en ny del ger färger och prydnader.
- Når du målet låses nästa planet upp.

> Verklig mångravitation (1,62) gör varje hopp väldigt långt, och testrovern slog runt vid full gas. Startvärden i spelet blir därför 4,0 på Månen, 6,5 på Mars och 3,5 på Europa. De finjusteras när du har provkört.

## 7. Ekonomi

Målet: **aldrig mer än ungefär tre rundor till nästa köp**, om du kör på den planet du har kommit till.
De dyraste nivåerna är tänkta för Europa. Köper du dem redan på Mars tar det upp till fem rundor.

**Du får**

- 1 skrot per meter, plus det du plockar upp.
- 2 skrot extra per meter på mark du aldrig har nått förut.
- Mer på svårare planeter: Mars × 1,5 och Europa × 2.

**Det kostar**

- Första exemplaret av en del är gratis när du hittar den. Fler exemplar kostar grundpriset, och varje nytt blir 15 procent dyrare.
- Uppgradering: grundpris × 1,4 per nivå. Billigast är Ram (60) och dyrast är Raket (1 200).

Räknat på 75 rundor (15 + 25 + 35) ger det ungefär 114 000 skrot, medan full uppgradering av alla delar och en rejäl låda med exemplar kostar ungefär 80 000. Du har alltså råd att köpa fel. Första versionen tar omkring två och en halv timme att klara. Siffrorna är uträknade, inte spelade, och justeras efter provkörning.

## 8. Styrning och skärm

- **Höger tumme:** gas. **Vänster tumme:** broms och back.
- **Raketknapp** ovanför bromsen, bara om du har en raket.
- I luften vrider samma knappar rovern, om du har ett svänghjul.
- Överst: remsa med banan, din position, vraken och ditt rekord.
- Knapp för att börja om direkt, utan att gå via menyn.
- På dator fungerar piltangenter och mellanslag.

Håller du mobilen stående visas "Vänd mobilen". Installerad på hemskärmen öppnas spelet direkt i liggande läge.

## 9. Teknik

- **Fysik:** Planck.js 1.5.1 (MIT-licens, får användas kommersiellt). Den har färdig hjulfjädring och är ungefär 55 kB komprimerad.
- **Grafik:** Canvas 2D. Delarna ritas som egen vektorgrafik.
- **Ljud:** skapas i koden, så inga ljudfiler behöver licensieras.
- **Sparning:** på mobilen, med export och import till fil.
- **Ingen server** och inget konto.
- Mål: 60 bilder per sekund på din mobil. I testet tog fysiken ungefär 0,02 millisekunder per steg på servern. En mobil är långsammare, men marginalen är stor.

## 10. Byggordning

**Steg 1 – Provkörning.** En färdig rover, Månen, enkel grafik. Du känner på körningen på mobilen innan vi bygger resten. Känns den inte rolig ändrar vi här.

**Steg 2 – Första versionen.** Verkstad, 10 delar, 3 planeter, vrak, uppgraderingar, sparning, ljud och riktig grafik.

**Steg 3 – Mer djup.** Delar som lossnar vid krascher, larvband, vinsch och solpanel, överhäng i terrängen, uppdrag som "klara Månen med tre hjul", en daglig bana och fler planeter.

**Steg 4 – Play Store.** Se nedan.

## 11. Play Store, längre fram

- Konto hos Google. Uppgiften jag hittade är en engångsavgift på 25 dollar, men den kom inte från Googles egen sida.
- Nya privatkonton måste ha **minst 12 testare i 14 dagar i sträck** innan spelet får släppas. Det är Googles egen regel, så börja samla testare i god tid.
- Allt i spelet och på butikssidan måste vara eget eller licensierat. Därför avsnitt 2.
- Förslag: packa in spelet med Capacitor, så att alla filer ligger i appen och ingen publik webbplats behövs.
- Namnet måste kontrolleras ordentligt före släpp. En snabb sökning gav inget spel som heter Månskrot, men det är ingen varumärkeskoll.

## 12. Det jag har bestämt åt dig

Säg till om något ska vara annorlunda.

1. **Skador:** i första versionen kan bara föraren skadas. Delar som lossnar kommer i steg 3, när körkänslan och ekonomin sitter.
2. **Tema:** skrothandlare i rymden och namnet Månskrot.
3. **Språk:** svenska först. Texterna läggs så att engelska är lätt att lägga till före Play Store.
4. **Pengar:** gratis och utan reklam tills vidare.
