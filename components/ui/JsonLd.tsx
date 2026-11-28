import { site } from "@/lib/site";

export default function JsonLd({ locale }: { locale: string }) {
  const url = locale === "sv" ? site.url : `${site.url}/${locale}`;
  const sv = locale === "sv";

  const address = {
    "@type": "PostalAddress",
    addressLocality: site.locality,
    addressRegion: site.region,
    addressCountry: site.country,
  };

  const data = [
    {
      "@context": "https://schema.org",
      "@type": "Person",
      "@id": `${site.url}/#person`,
      name: site.name,
      url,
      email: `mailto:${site.email}`,
      jobTitle: sv ? "Webbutvecklare" : "Web developer",
      address,
      homeLocation: { "@type": "City", name: site.locality },
      sameAs: [site.github, site.linkedin],
      knowsAbout: [
        "Next.js",
        "React",
        "TypeScript",
        "Node.js",
        "PostgreSQL",
        "Prisma",
        "Stripe",
        "CRM",
      ],
    },
    {
      "@context": "https://schema.org",
      "@type": "ProfessionalService",
      "@id": `${site.url}/#service`,
      name: site.name,
      url,
      email: site.email,
      founder: { "@id": `${site.url}/#person` },
      address,
      // Luleå med omnejd först, därefter länet och landet — arbetet sker digitalt.
      areaServed: [
        ...site.areas.map((name) => ({ "@type": "City", name })),
        { "@type": "AdministrativeArea", name: site.region },
        { "@type": "Country", name: sv ? "Sverige" : "Sweden" },
      ],
      description: sv
        ? "Webbutvecklare i Luleå. Kompletta hemsidor, frontend, backend och CRM-system åt företag i Norrbotten och resten av Sverige."
        : "Web developer in Luleå, Sweden. Complete websites, frontend, backend and CRM systems for businesses in Norrbotten and beyond.",
      serviceType: sv
        ? ["Hemsidor", "Webbutveckling", "Frontend", "Backend", "CRM-integration"]
        : [
            "Web development",
            "Frontend development",
            "Backend development",
            "CRM integration",
          ],
    },
  ];

  return (
    <script
      type="application/ld+json"
      // Datan är statisk och innehåller ingen användarinmatning.
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
    />
  );
}
