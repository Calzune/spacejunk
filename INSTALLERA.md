# Lägg Junkstronaut på hemskärmen

Spelet är redan en PWA: det har ikon, startar i liggande helskärm och fungerar utan nät. Det enda som saknas är en egen https-adress. Inifrån Claude går det inte att installera, eftersom sidan där ligger i en ruta.

Inget av det här är gjort än. Det valda sättet är det första.

## Valt sätt: calzune.github.io/spacejunk

Bara spelets filer läggs i mappen `spacejunk` i det öppna repot `calzune.github.io`. Det här repot förblir privat. Claude kan göra det när repot finns och Claude har fått tillgång till det:

1. Finns inte repot: skapa ett öppet repo på GitHub som heter precis `calzune.github.io`.
2. Gå till https://claude.ai/connect-github och ge Claude tillgång till det repot.
3. Säg till Claude att lägga ut spelet.

## Sätt 1: Cloudflare Pages (repot kan vara privat)

Koden förblir privat på GitHub, men alla som har länken kan spela. Sidan ber sökmotorer att inte visa den. Knapparna kan heta något annat hos Cloudflare än här.

1. Skapa ett konto på dash.cloudflare.com.
2. Gå till **Workers & Pages** → **Create application** → **Pages** → **Import an existing Git repository**.
3. Logga in med GitHub och ge tillgång till bara `spacejunk`.
4. Välj repot och tryck på **Begin setup**. Branch: `main`. Framework preset: `None`. Build command: `exit 0`. Build output directory: `/`.
5. Tryck på **Save and Deploy**. Du får en adress som slutar på `.pages.dev`.

Varje gång något skickas till `main` uppdateras sidan av sig själv.

## Sätt 2: GitHub Pages (repot måste vara öppet på gratiskontot)

1. **Settings** → **General** → längst ner **Change visibility** → **Public**. Då kan alla läsa koden.
2. **Settings** → **Pages** → Source: **Deploy from a branch** → `main` och `/ (root)` → **Save**.
3. Adressen blir `https://calzune.github.io/spacejunk/`.

## Installera på mobilen

- **Android, Chrome:** öppna adressen, gå till inställningarna i spelet och tryck på **Installera som app**. Saknas knappen: Chromes meny (tre prickar) → **Lägg till på startskärmen** → **Installera**.
- **iPhone, Safari:** Dela → **Lägg till på hemskärmen**.

## Ta med ditt sparade spel

Spelet sparas för varje adress för sig. Gå till inställningarna i det gamla spelet, tryck på **Kopiera sparkod**, öppna det nya och klistra in koden vid **Läs in sparkod**.
