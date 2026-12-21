import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { inquiriesPerDay } from "@/lib/inquiries";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const HEADERS = { "Cache-Control": "no-store" };

/** Konstanttidsjämförelse av Bearer-token. */
function isAuthorized(header: string | null, secret: string) {
  if (!header) return false;
  const expected = Buffer.from(`Bearer ${secret}`);
  const actual = Buffer.from(header);
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

/**
 * Aggregerade tal till marknadsportalen (stats-kontrakt v1). Kräver
 * `Authorization: Bearer ${STATS_TOKEN}`; saknas env svarar den alltid 401.
 */
export async function GET(request: Request) {
  const token = process.env.STATS_TOKEN;
  if (!token || !isAuthorized(request.headers.get("authorization"), token)) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401, headers: HEADERS });
  }

  const { points, totals, warning } = await inquiriesPerDay();

  return NextResponse.json(
    {
      version: 1,
      project: "oskarostlind",
      generatedAt: new Date().toISOString(),
      tz: "Europe/Stockholm",
      users: null,
      // Utan läsbar räknare utelämnas nyckeltalen, så att 0 inte tas för ett riktigt värde.
      kpis: warning
        ? []
        : [
            { key: "quotes_7d", label: "Förfrågningar 7 d", value: totals.last7, unit: "count" },
            { key: "quotes_30d", label: "Förfrågningar 30 d", value: totals.last30, unit: "count" },
          ],
      series: [{ key: "quotes", label: "Förfrågningar", unit: "count", points }],
      revenue: null,
      ...(warning ? { warnings: [warning] } : {}),
    },
    { headers: HEADERS }
  );
}
