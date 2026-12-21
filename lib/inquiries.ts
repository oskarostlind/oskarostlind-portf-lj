import { list, put } from "@vercel/blob";

/**
 * Räknare för förfrågningar från kontaktformuläret. Varje förfrågan blir en
 * liten blob vars namn bara är en tidsstämpel plus slumpsuffix och vars
 * innehåll är "1" — aldrig några personuppgifter. Därför räcker en publik store.
 */
const PREFIX = "inquiries/";
const PUT_TIMEOUT_MS = 3000;
// Portalen ger upp efter 8 s, så listningen måste hinna svara före det.
const LIST_TIMEOUT_MS = 6000;

export type InquiryPoint = { day: string; value: number };

export type InquiryCounts = {
  /** En punkt per Stockholmsdag, äldst först, noll-ifylld. Sista = idag. */
  points: InquiryPoint[];
  totals: { last7: number; last30: number; all: number };
  /** Satt när räkningen inte kunde läsas; punkterna är då nollor. */
  warning?: string;
};

export async function recordInquiry(): Promise<void> {
  if (!process.env.BLOB_READ_WRITE_TOKEN) return;
  try {
    const stamp = new Date().toISOString().replace(/[:.]/g, "-");
    await put(`${PREFIX}${stamp}.txt`, "1", {
      access: "public",
      addRandomSuffix: true,
      contentType: "text/plain",
      abortSignal: AbortSignal.timeout(PUT_TIMEOUT_MS),
    });
  } catch (error) {
    console.warn("[inquiries] kunde inte spara räknaren:", error instanceof Error ? error.message : error);
  }
}

const stockholm = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Europe/Stockholm",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** De senaste `count` kalenderdagarna i Stockholm, äldst först. */
function stockholmDays(count: number, now: Date): string[] {
  const today = Date.parse(`${stockholm.format(now)}T00:00:00Z`);
  return Array.from({ length: count }, (_, i) =>
    new Date(today - (count - 1 - i) * 86_400_000).toISOString().slice(0, 10)
  );
}

function recordedAt(pathname: string, uploadedAt: Date): Date {
  const m = pathname.slice(PREFIX.length).match(/^(\d{4}-\d{2}-\d{2})T(\d{2})-(\d{2})-(\d{2})-(\d{3})Z/);
  const fromName = m ? new Date(`${m[1]}T${m[2]}:${m[3]}:${m[4]}.${m[5]}Z`) : null;
  return fromName && !Number.isNaN(fromName.getTime()) ? fromName : new Date(uploadedAt);
}

export async function inquiriesPerDay(days = 31): Promise<InquiryCounts> {
  const byDay = new Map(stockholmDays(days, new Date()).map((day) => [day, 0]));
  let warning: string | undefined;

  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    warning = "BLOB_READ_WRITE_TOKEN saknas — förfrågningar räknas inte";
  } else {
    try {
      const abortSignal = AbortSignal.timeout(LIST_TIMEOUT_MS);
      const found: Date[] = [];
      let cursor: string | undefined;
      do {
        const page = await list({ prefix: PREFIX, cursor, abortSignal });
        for (const blob of page.blobs) found.push(recordedAt(blob.pathname, blob.uploadedAt));
        cursor = page.hasMore ? page.cursor : undefined;
      } while (cursor);

      for (const date of found) {
        const day = stockholm.format(date);
        const count = byDay.get(day);
        if (count !== undefined) byDay.set(day, count + 1);
      }
    } catch (error) {
      console.warn("[inquiries] kunde inte lista räknaren:", error instanceof Error ? error.message : error);
      warning = "Kunde inte läsa förfrågningar från Vercel Blob";
    }
  }

  const points = [...byDay].map(([day, value]) => ({ day, value }));
  const sum = (n: number) => points.slice(-n).reduce((s, p) => s + p.value, 0);
  return {
    points,
    totals: { last7: sum(7), last30: sum(30), all: sum(points.length) },
    ...(warning ? { warning } : {}),
  };
}
