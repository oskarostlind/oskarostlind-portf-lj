export const site = {
  name: "Oskar Östlind",
  domain: "oskarostlind.se",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "https://oskarostlind.se",
  email: "info@oskarostlind.se",
  github: "https://github.com/oskarostlind",
  linkedin: "https://www.linkedin.com/in/oskar-östlind-8a5b59234/",
  timezone: "Europe/Stockholm",
  /** Ort och upptagningsområde — används i strukturerad data och llms.txt. */
  locality: "Luleå",
  region: "Norrbottens län",
  country: "SE",
  areas: ["Luleå", "Piteå", "Boden", "Älvsbyn", "Kalix", "Haparanda", "Gällivare", "Kiruna"],
} as const;

/* Här låg tidigare `calLink` (Cal.com-bokning) och `analyticsToken`
   (Cloudflare Web Analytics). Båda borttagna 2026-08-08 på Oskars begäran:
   ingen kalenderfunktion önskas, och inget behov av besöksstatistik just nu.
   Vill du ha statistik senare är Vercels egen den naturliga vägen — den
   kräver paketet `@vercel/analytics`, en `<Analytics />` i layouten och en
   knapp i Vercel-panelen. Vercels inbyggda siffror utan paket är
   infrastrukturmätning (requests, bandbredd), inte besökare. */
