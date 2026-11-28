#!/usr/bin/env node
/**
 * Navigeringsrök mot en körande build.
 *
 *   npm run build && npx next start -p 3444
 *   PLAYWRIGHT_MODULE=/sökväg/till/playwright/index.mjs \
 *     node scripts/nav-smoke.mjs http://localhost:3444
 *
 * Varför: klientnavigering fällde hela sajten ("Application error") när en
 * sida med pinnad ScrollTrigger-scen lämnades — React försökte ta bort en
 * nod som GSAP hade flyttat in i sin pin-spacer. Felet syns bara vid
 * ruttbyte i en riktig webbläsare, aldrig i build eller tsc, så det här
 * skriptet klickar igenom navigeringsmatrisen och fäller på minsta
 * `pageerror` eller felskärm.
 *
 * Playwright är medvetet inget beroende i package.json. Skriptet tar
 * modulen från PLAYWRIGHT_MODULE (fil-sökväg eller paketnamn) och faller
 * annars tillbaka på `import("playwright")`.
 *
 * Utöver navigeringen jämförs rubrikernas text med server-HTML:en, både vid
 * direktladdning och efter klientnavigering fram och tillbaka — textuppdel-
 * ningen i lib/scrollFx.ts får aldrig dubblera eller tappa text.
 *
 * Miljövariabler: SMOKE_CONCURRENCY (standard 3), SMOKE_ONLY (regex mot
 * fallnamnet, för att köra ett urval).
 * Exit-kod 0 = allt grönt, 1 = minst ett fel.
 */

import { pathToFileURL } from "node:url";

const base = (process.argv[2] || "").replace(/\/$/, "");
if (!base) {
  console.error("Användning: node scripts/nav-smoke.mjs <bas-URL>");
  process.exit(2);
}

const spec = process.env.PLAYWRIGHT_MODULE;
const pw = await import(
  spec ? (spec.startsWith("/") ? pathToFileURL(spec).href : spec) : "playwright"
).catch((e) => {
  console.error(
    "Kunde inte ladda Playwright. Sätt PLAYWRIGHT_MODULE till t.ex. " +
      "/…/node_modules/playwright/index.mjs\n" + e.message
  );
  process.exit(2);
});
const { chromium } = pw.default?.chromium ? pw.default : pw;

const CONCURRENCY = Number(process.env.SMOKE_CONCURRENCY || 3);
const ONLY = process.env.SMOKE_ONLY ? new RegExp(process.env.SMOKE_ONLY) : null;

const PAGES = ["/", "/arbeten", "/tjanster", "/hemsida-lulea", "/om", "/kontakt"];
const FOOTER_LINKS = ["/arbeten", "/tjanster", "/hemsida-lulea", "/om", "/kontakt"];
const MENU_LINKS = ["/", "/arbeten", "/tjanster", "/om", "/kontakt"];
/** Sidorna där rubriktexten jämförs mot server-HTML:en. */
const TEXT_PAGES = ["/", "/tjanster", "/hemsida-lulea"];
const TEXT_SELECTOR = "main h1, main h2, main [data-fx-text]";

const PROFILES = {
  desktop: { viewport: { width: 1850, height: 800 } },
  mobile: { viewport: { width: 390, height: 800 }, isMobile: true, hasTouch: true },
  reduced: { viewport: { width: 1850, height: 800 }, reducedMotion: "reduce" },
};

const browser = await chromium.launch({
  args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"],
});

/* ---------------------------------------------------------------------- *
 * Hjälpare
 * ---------------------------------------------------------------------- */

const sleep = (p, ms) => p.waitForTimeout(ms);
const pathOf = (url) => new URL(url).pathname.replace(/\/$/, "") || "/";
const norm = (s) => s.replace(/\s+/g, " ").trim();

async function go(p, path) {
  await p.goto(base + path, { waitUntil: "load" });
  // SmoothScroll tänder has-motion och scenerna sätts upp efter typsnitt + en frame.
  await sleep(p, 1800);
}

/** Scrollar hela vägen ned så att varje reveal hunnit köra, via Lenis-hjulet. */
async function scrollAll(p, mobile) {
  for (let i = 0; i < 80; i++) {
    const done = await p.evaluate(
      () => window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 4
    );
    if (done) break;
    if (mobile) await p.evaluate(() => window.scrollBy(0, window.innerHeight * 0.8));
    else await p.mouse.wheel(0, 700);
    await sleep(p, 110);
  }
  await sleep(p, 1600);
}

async function clickFooter(p, href, { jsClick = false } = {}) {
  const sel = `footer a[href$="${href}"]`;
  if (jsClick) {
    await p.evaluate((s) => document.querySelector(s).click(), sel);
  } else {
    const l = p.locator(sel).first();
    await l.scrollIntoViewIfNeeded();
    await l.click();
  }
}

/** Headern göms vid scroll nedåt — en bit uppåt tar fram den, som för en besökare. */
async function revealHeader(p, mobile) {
  if (mobile) await p.evaluate(() => window.scrollBy(0, -400));
  else await p.mouse.wheel(0, -400);
  await sleep(p, 900);
}

async function switchLocale(p, mobile) {
  await revealHeader(p, mobile);
  await p
    .locator("header button[aria-label]")
    .filter({ hasText: /^(EN|SV)$/i })
    .first()
    .click();
}

async function waitPath(p, expected) {
  await p
    .waitForURL((u) => pathOf(u.href) === expected, { timeout: 8000 })
    .catch(() => {});
  await sleep(p, 1500);
  const now = pathOf(p.url());
  if (now !== expected) throw new Error(`hamnade på ${now}, väntade ${expected}`);
}

/** Texterna så som de står i server-HTML:en, lästa utan JavaScript. */
const ssrCache = new Map();
async function ssrTexts(profile, path) {
  const key = profile + path;
  if (ssrCache.has(key)) return ssrCache.get(key);
  const ctx = await browser.newContext({ ...PROFILES[profile], javaScriptEnabled: false });
  const p = await ctx.newPage();
  await p.goto(base + path, { waitUntil: "load" });
  const texts = await p.$$eval(TEXT_SELECTOR, (els) => els.map((e) => e.innerText));
  await ctx.close();
  const out = texts.map(norm);
  ssrCache.set(key, out);
  return out;
}

async function assertTexts(p, profile, path, label) {
  const want = await ssrTexts(profile, path);
  const got = (await p.$$eval(TEXT_SELECTOR, (els) => els.map((e) => e.innerText))).map(norm);
  if (want.length !== got.length) {
    throw new Error(`${label}: ${got.length} textelement, server-HTML har ${want.length}`);
  }
  want.forEach((w, i) => {
    if (w !== got[i]) {
      throw new Error(`${label}: text #${i} skiljer sig\n    ssr: ${JSON.stringify(w)}\n    dom: ${JSON.stringify(got[i])}`);
    }
  });
}

/* ---------------------------------------------------------------------- *
 * Matrisen
 * ---------------------------------------------------------------------- */

const cases = [];
const add = (profile, name, fn) => cases.push({ profile, name: `[${profile}] ${name}`, fn });

for (const profile of Object.keys(PROFILES)) {
  const mobile = profile === "mobile";

  // De rapporterade kraschfallen, som de återskapades (ingen helscroll).
  for (const [from, to] of [
    ["/", "/tjanster"],
    ["/", "/om"],
    ["/tjanster", "/arbeten"],
    ["/", "/hemsida-lulea"],
    ["/tjanster", "/hemsida-lulea"],
    ["/hemsida-lulea", "/tjanster"],
    ["/om", "/kontakt"],
  ]) {
    add(profile, `rapport: ${from} -> footer -> ${to}`, async (p) => {
      await go(p, from);
      await clickFooter(p, to);
      await waitPath(p, to);
    });
  }
  add(profile, "rapport: / -> /tjanster via JS-klick (ingen hover)", async (p) => {
    await go(p, "/");
    await clickFooter(p, "/tjanster", { jsClick: true });
    await waitPath(p, "/tjanster");
  });

  // Varje footerlänk från varje toppsida, efter helscroll.
  for (const from of PAGES) {
    for (const to of FOOTER_LINKS) {
      if (to === from) continue;
      add(profile, `footer efter helscroll: ${from} -> ${to}`, async (p) => {
        await go(p, from);
        await scrollAll(p, mobile);
        await clickFooter(p, to);
        await waitPath(p, to);
      });
    }
  }

  // Menyöverlägget: från två sidor med pinnad scen.
  for (const from of ["/", "/hemsida-lulea"]) {
    for (const to of MENU_LINKS) {
      if (to === from) continue;
      add(profile, `meny: ${from} -> ${to}`, async (p) => {
        await go(p, from);
        await scrollAll(p, mobile);
        await revealHeader(p, mobile);
        await p.locator('header button[aria-controls="menu-overlay"]').click();
        await sleep(p, 900);
        await p.locator("#menu-overlay nav a[href]").evaluateAll((els, t) => {
            const a = els.find((e) => (new URL(e.href).pathname.replace(/\/$/, "") || "/") === t);
            if (!a) throw new Error("menylänk saknas: " + t);
            a.click();
          }, to);
        await waitPath(p, to);
      });
    }
  }

  // Språkbyte på varje sida, efter helscroll.
  for (const from of PAGES) {
    add(profile, `språkbyte: ${from}`, async (p) => {
      await go(p, from);
      await scrollAll(p, mobile);
      const before = pathOf(p.url());
      await switchLocale(p, mobile);
      await p.waitForURL((u) => pathOf(u.href) !== before, { timeout: 8000 });
      await sleep(p, 1800);
    });
  }

  // Case-kort -> webbläsarens bakåt.
  for (const from of ["/", "/arbeten", "/hemsida-lulea"]) {
    add(profile, `case -> bakåt: ${from}`, async (p) => {
      await go(p, from);
      // Bara kasuskorten: prissektionens paket är också <article> men länkar
      // till /kontakt, så en bar `main article a` träffade fel kort.
      const card = p.locator('main article a[href*="/arbeten/"], main article a[href*="/work/"]').first();
      await card.scrollIntoViewIfNeeded();
      await sleep(p, 900);
      await card.click();
      await p.waitForURL((u) => pathOf(u.href).startsWith("/arbeten/"), { timeout: 8000 });
      await sleep(p, 1800);
      await p.goBack();
      await waitPath(p, from);
    });
  }

  // Rubriktexten mot server-HTML:en: direktladdning, och efter fram och tillbaka.
  for (const path of TEXT_PAGES) {
    const away = path === "/tjanster" ? "/om" : "/tjanster";
    add(profile, `text: ${path} (direkt + ${away} och tillbaka)`, async (p) => {
      await go(p, path);
      await scrollAll(p, mobile);
      await assertTexts(p, profile, path, "direktladdning");

      await clickFooter(p, away);
      await waitPath(p, away);
      await scrollAll(p, mobile);
      await assertTexts(p, profile, away, `efter navigering till ${away}`);

      await p.goBack();
      await waitPath(p, path);
      await p.evaluate(() => window.scrollTo(0, 0));
      await sleep(p, 600);
      await scrollAll(p, mobile);
      await assertTexts(p, profile, path, "efter navigering tillbaka");
    });
  }
}

/* ---------------------------------------------------------------------- *
 * Körning
 * ---------------------------------------------------------------------- */

const selected = ONLY ? cases.filter((c) => ONLY.test(c.name)) : cases;
const failures = [];
let done = 0;

async function runCase(c) {
  const ctx = await browser.newContext(PROFILES[c.profile]);
  const p = await ctx.newPage();
  const errors = [];
  p.on("pageerror", (e) => errors.push("pageerror: " + e.message.split("\n")[0].slice(0, 160)));
  try {
    await c.fn(p);
  } catch (e) {
    errors.push("steg: " + e.message.slice(0, 400));
  }
  const body = await p.locator("body").innerText().catch(() => "");
  if (body.includes("Application error")) errors.push("felskärm: Application error");
  await ctx.close();

  done++;
  const status = errors.length ? "FAIL" : "ok  ";
  console.log(`${String(done).padStart(3)}/${selected.length} ${status} ${c.name}`);
  for (const e of errors) console.log("        " + e);
  if (errors.length) failures.push({ name: c.name, errors });
}

const queue = [...selected];
await Promise.all(
  Array.from({ length: CONCURRENCY }, async () => {
    while (queue.length) await runCase(queue.shift());
  })
);
await browser.close();

console.log(`\n${selected.length - failures.length}/${selected.length} gröna, ${failures.length} fel.`);
process.exit(failures.length ? 1 : 0);
