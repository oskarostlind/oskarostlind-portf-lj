# SEO.md – oskarostlind.se

Regler och mål för SEO/GEO-agenten på den här sajten. Oskar äger filen. Agenten läser den varje körning och
ändrar den bara via en godkänd uppgift. Siffror och ändringslogg finns i portalen (`/seo/oskarostlind`), inte här.

## Sajten
- **Domän:** oskarostlind.se
- **Vad den är och för vem:** Portfolio för Oskar Östlind, webbutvecklare i Luleå som bygger hemsidor, frontend, backend och CRM åt företag.
- **Språk och marknad:** Svenska, Norrbotten och resten av Sverige
- **Produktionsbranch (PR:er går hit):** master

## Mål
- **Vad ett bra besök leder till (`goal`):** Skickar förfrågan
- **Hur det mäts (`goalMetric`):** ingen
- **Crawlpolicy (`crawlPolicy`):** oppen
- **Sidor som ska ge människor (`moneyPages`):** /, /hemsida-lulea, /tjanster, kontakt/offert
- **Viktigaste sökfrågorna:** webbutvecklare luleå, hemsida luleå, hemsida småföretag norrbotten, vad kostar en hemsida
- **Viktigaste sidorna:** /, /hemsida-lulea, /tjanster

## Agenten får
- Föreslå titlar, beskrivningar, H1, schema, interna länkar och llms.txt.
- Lågrisk-teknik enligt playbooken.

## Agenten får inte
- Ändra priser, design, funktioner eller juridiska texter.
- Ta bort sidor eller ändra URL:er utan godkänd uppgift.

## Tonläge och fakta
- **Ton:** Personlig, jag-form.
- **Fakta som alltid ska stämma:** Webbutvecklare i Luleå: hemsidor, frontend, backend och CRM åt företag. Paket (exkl. moms): 2 900 kr + 249 kr/mån, 5 900 kr + 399 kr/mån, 9 900 kr + 699 kr/mån; ingen bindningstid. Priser läses ur messages/sv.json, aldrig ur minnet.

## Testfrågor för AI-sök
Frågor där sajten borde nämnas. Agenten ställer dem varje vecka och noterar om den gör det.
1. Vem kan bygga en hemsida åt mitt företag i Luleå?
2. Webbutvecklare i Norrbotten?
3. Frilansande webbutvecklare i Luleå?

## Kontroller före merge
Kommandon som måste gå igenom innan agenten får merga något:
`npm run typecheck && npm run build`

Inte `npm run lint` – ESLint är inte konfigurerat, så kommandot stannar på en fråga.
