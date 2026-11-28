import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import PageHead from "@/components/ui/PageHead";
import ProjectCard from "@/components/ui/ProjectCard";
import Reveal from "@/components/ui/Reveal";
import SectionHead from "@/components/ui/SectionHead";
import Process from "@/components/sections/Process";
import CTA from "@/components/sections/CTA";
import Pricing, { pricingPackages } from "@/components/sections/Pricing";
import { routing } from "@/i18n/routing";
import { getProject, type Project } from "@/lib/projects";
import { site } from "@/lib/site";

/* Lokal landningssida: svarar på "hemsida Luleå / webbutvecklare Luleå".
   All text ligger i messages (namespace `lulea`). Frågorna renderas som
   synlig text OCH som FAQPage-data — de ska alltid säga samma sak. */

const included = ["build", "form", "seo", "cms", "launch", "care"] as const;
const faq = ["price", "time", "edit", "area", "google", "after"] as const;
const caseSlugs = ["jj-bygg", "timringskurs"];

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta.lulea" });
  return {
    title: t("title"),
    description: t("description"),
    alternates: {
      canonical: locale === "sv" ? "/hemsida-lulea" : "/en/web-developer-lulea",
      languages: { sv: "/hemsida-lulea", en: "/en/web-developer-lulea" },
    },
    openGraph: { title: t("title"), description: t("description") },
  };
}

export default async function LuleaPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "lulea" });
  const tp = await getTranslations({ locale, namespace: "pricing" });
  const cases = caseSlugs
    .map((slug) => getProject(slug))
    .filter((p): p is Project => Boolean(p));

  const faqData = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faq.map((id) => ({
      "@type": "Question",
      name: t(`faq.${id}.q`),
      acceptedAnswer: { "@type": "Answer", text: t(`faq.${id}.a`) },
    })),
  };

  /* Paketen som Offer i en OfferCatalog. `price` är engångspriset; schema.org
     har inget fält för löpande avgift, så månadsavgiften står i description.
     provider pekar på ProfessionalService-noden som JsonLd redan skriver ut. */
  const serviceData = {
    "@context": "https://schema.org",
    "@type": "Service",
    name: t("title"),
    provider: { "@id": `${site.url}/#service` },
    areaServed: [
      { "@type": "City", name: site.locality },
      { "@type": "AdministrativeArea", name: site.region },
    ],
    hasOfferCatalog: {
      "@type": "OfferCatalog",
      name: tp("catalogName"),
      itemListElement: pricingPackages.map((pkg) => ({
        "@type": "Offer",
        name: tp(`packages.${pkg.id}.name`),
        description: tp(`packages.${pkg.id}.schema`),
        price: String(pkg.price),
        priceCurrency: "SEK",
      })),
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        // Statisk text från messages — ingen användarinmatning.
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqData) }}
      />
      <script
        type="application/ld+json"
        // Statisk text från messages — ingen användarinmatning.
        dangerouslySetInnerHTML={{ __html: JSON.stringify(serviceData) }}
      />

      <PageHead eyebrow={t("eyebrow")} title={t("title")} intro={t("intro")} />

      <section className="shell pb-8 pt-12">
        <div className="grid gap-10 md:grid-cols-[1fr_1.4fr]">
          <div className="hidden md:block" aria-hidden />
          <div className="space-y-6 text-[var(--color-muted)]">
            {[t("body1"), t("body2"), t("body3")].map((p, i) => (
              <Reveal key={i} as="p" delay={i * 90} className="leading-relaxed">
                {p}
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="shell py-20 md:py-28">
        <div className="grid gap-10 md:grid-cols-[1fr_1.4fr]">
          <Reveal as="h2" className="display-md">
            {t("includedTitle")}
          </Reveal>
          <ul>
            {included.map((id, i) => (
              <Reveal
                key={id}
                as="li"
                delay={i * 60}
                className="hairline flex gap-6 py-5 text-[var(--color-ink)]"
              >
                <span className="font-[family-name:var(--font-mono)] text-xs text-[var(--color-dim)]">
                  0{i + 1}
                </span>
                <span>{t(`included.${id}`)}</span>
              </Reveal>
            ))}
          </ul>
        </div>
      </section>

      <Pricing />

      {cases.length > 0 && (
        <section className="shell pb-20 md:pb-28">
          <SectionHead eyebrow={t("eyebrow")} title={t("casesTitle")} intro={t("casesIntro")} />
          <div className="mt-12 grid gap-6 md:grid-cols-2 md:gap-8">
            {cases.map((project, i) => (
              <ProjectCard
                key={project.slug}
                project={project}
                locale={locale as "sv" | "en"}
                index={i}
              />
            ))}
          </div>
        </section>
      )}

      <section className="shell pb-20 md:pb-28">
        <div className="grid gap-10 md:grid-cols-[1fr_1.4fr]">
          <Reveal as="h2" className="display-md">
            {t("areasTitle")}
          </Reveal>
          <Reveal as="p" delay={80} className="leading-relaxed text-[var(--color-muted)]">
            {t("areasBody")}
          </Reveal>
        </div>
      </section>

      <Process />

      <section className="shell py-20 md:py-28">
        <div className="grid gap-10 md:grid-cols-[1fr_1.4fr]">
          <Reveal as="h2" className="display-md">
            {t("faqTitle")}
          </Reveal>
          <div>
            {faq.map((id, i) => (
              <Reveal key={id} delay={i * 60} className="hairline py-6">
                <h3 className="text-lg text-[var(--color-ink)]">{t(`faq.${id}.q`)}</h3>
                <p className="mt-3 leading-relaxed text-[var(--color-muted)]">
                  {t(`faq.${id}.a`)}
                </p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <CTA />
    </>
  );
}
