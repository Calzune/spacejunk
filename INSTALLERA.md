# Lägg Junkstronaut på hemskärmen

Spelet är redan en PWA: det har ikon, startar i liggande helskärm och fungerar utan nät. Det enda som saknas är en egen https-adress. Inifrån Claude går det inte att installera, eftersom sidan där ligger i en ruta.

## Valt sätt: GitHub Pages på calzune.github.io/spacejunk

Repot är öppet, så GitHub kan visa spelet direkt:

1. Öppna https://github.com/Calzune/spacejunk/settings/pages.
2. Välj **Deploy from a branch** under **Source**, sedan `main` och `/ (root)`, och tryck på **Save**.
3. Vänta någon minut. Spelet finns sedan på https://calzune.github.io/spacejunk/.

Varje gång något skickas till `main` uppdateras sidan av sig själv. Filen `.nojekyll` gör att GitHub lägger ut filerna precis som de är.

## Installera på mobilen

- **Android, Chrome:** öppna adressen, gå till inställningarna i spelet och tryck på **Installera som app**. Saknas knappen: Chromes meny (tre prickar) → **Lägg till på startskärmen** → **Installera**.
- **iPhone, Safari:** Dela → **Lägg till på hemskärmen**.

## Ta med ditt sparade spel

Spelet sparas för varje adress för sig. Gå till inställningarna i det gamla spelet, tryck på **Kopiera sparkod**, öppna det nya och klistra in koden vid **Läs in sparkod**.
