import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { extractTld } from "@/lib/utils";

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { domains } = await req.json();

  if (!Array.isArray(domains) || domains.length === 0) {
    return NextResponse.json({ error: "No domains to import" }, { status: 400 });
  }

  let imported = 0;
  let skipped = 0;
  const errors: string[] = [];

  for (const row of domains.slice(0, 1000)) {
    try {
      const name = (row.name || row.domain || row["Domain Name"] || "").toLowerCase().trim();
      if (!name || !name.includes(".")) {
        skipped++;
        continue;
      }

      // Check for duplicate
      const existing = await db.domain.findFirst({
        where: { userId: session.user.id, name },
      });
      if (existing) {
        skipped++;
        continue;
      }

      await db.domain.create({
        data: {
          userId: session.user.id,
          name,
          tld: extractTld(name),
          registrar: row.registrar || row.Registrar || null,
          purchasePrice: parseFloat(row.purchasePrice || row["Purchase Price"] || row.cost || "0") || 0,
          purchaseDate: row.purchaseDate || row["Purchase Date"] ? new Date(row.purchaseDate || row["Purchase Date"]) : null,
          renewalDate: row.renewalDate || row["Renewal Date"] || row["Expiry Date"] ? new Date(row.renewalDate || row["Renewal Date"] || row["Expiry Date"]) : null,
          renewalCost: parseFloat(row.renewalCost || row["Renewal Cost"] || "0") || null,
          status: (row.status || "ACTIVE").toUpperCase() as "ACTIVE" | "LISTED" | "SOLD" | "EXPIRED" | "PARKED",
          notes: row.notes || row.Notes || null,
        },
      });
      imported++;
    } catch (e) {
      errors.push(`${row.name || "unknown"}: ${String(e).slice(0, 100)}`);
    }
  }

  return NextResponse.json({ imported, skipped, errors: errors.slice(0, 10), total: domains.length });
}
