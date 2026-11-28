import { useTranslations } from "next-intl";
import ArrowLink from "@/components/ui/ArrowLink";
import Reveal from "@/components/ui/Reveal";

/** Paketen i visningsordning. Siffrorna i `price` (engångspris, SEK) används
 *  bara av JSON-LD på landningssidan — texterna ligger i messages. */
export const pricingPackages = [
  { id: "start", price: 2900 },
  { id: "foretag", price: 5900, popular: true },
  { id: "plus", price: 9900 },
] as const;

/* Prissektion som återanvänds på /hemsida-lulea och /tjanster. Medvetet en
   ren servervy med enbart Reveal som rörelse: ingen pin eller textsplit, så
   den kan sitta mitt i sidor med ScrollTrigger-scener utan att påverka dem.
   Korten är lika höga (h-full genom Reveal-omslaget) så att länkarna hamnar
   på samma rad oavsett hur många punkter ett paket har. */
export default function Pricing() {
  const t = useTranslations("pricing");

  return (
    <section id="priser" className="shell py-20 md:py-28">
      <Reveal as="p" className="eyebrow">
        {t("eyebrow")}
      </Reveal>
      <Reveal as="h2" delay={80} className="display-md mt-4 max-w-[18ch]">
        {t("title")}
      </Reveal>
      <Reveal as="p" delay={160} className="lede mt-5">
        {t("intro")}
      </Reveal>

      <div className="mt-12 grid gap-6 lg:grid-cols-3 lg:gap-8">
        {pricingPackages.map((pkg, i) => {
          const popular = "popular" in pkg && pkg.popular;
          const features = t.raw(`packages.${pkg.id}.features`) as string[];
          return (
            <Reveal key={pkg.id} delay={i * 90} className="h-full">
              <article
                className={`relative flex h-full flex-col rounded-2xl border bg-[var(--color-surface)] p-7 md:p-8 ${
                  popular
                    ? "border-[var(--color-accent)] shadow-[0_0_60px_-24px_var(--color-accent)]"
                    : "border-[var(--color-line-strong)]"
                }`}
              >
                <div className="flex min-h-7 items-center justify-between gap-4">
                  <h3 className="font-[family-name:var(--font-mono)] text-xs uppercase tracking-[0.18em] text-[var(--color-ink)]">
                    {t(`packages.${pkg.id}.name`)}
                  </h3>
                  {popular && (
                    <span className="rounded-full bg-[var(--color-accent)] px-3 py-1 font-[family-name:var(--font-mono)] text-[0.6875rem] uppercase tracking-[0.14em] text-[var(--color-void)]">
                      {t("popular")}
                    </span>
                  )}
                </div>

                <p className="display-md mt-8 whitespace-nowrap">
                  {t(`packages.${pkg.id}.price`)}
                </p>
                <p className="mt-2 text-sm text-[var(--color-muted)]">{t("oneOff")}</p>
                <p className="mt-4 text-lg text-[var(--color-ink)]">
                  {t(`packages.${pkg.id}.monthly`)}
                </p>

                <ul className="mt-8 flex-1">
                  {features.map((feature) => (
                    <li
                      key={feature}
                      className="hairline flex gap-3 py-3.5 text-sm leading-relaxed text-[var(--color-muted)]"
                    >
                      <span aria-hidden className="w-4 shrink-0 text-[var(--color-accent)]">
                        —
                      </span>
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>

                <div className="mt-8">
                  <ArrowLink href="/kontakt" className="rounded-sm">
                    {t("cta")}
                    <span className="sr-only">
                      {t("ctaFor", { name: t(`packages.${pkg.id}.name`) })}
                    </span>
                  </ArrowLink>
                </div>
              </article>
            </Reveal>
          );
        })}
      </div>

      <Reveal as="p" delay={120} className="mt-10 max-w-[70ch] text-sm leading-relaxed text-[var(--color-dim)]">
        {t("footnote")}
      </Reveal>
    </section>
  );
}
