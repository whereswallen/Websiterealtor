import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { canadianValuation, batchCanadianValuation } from "@/lib/canadian-valuation";

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { domain, domains, region = "CA" } = await req.json();

  // Track usage
  await db.usageRecord.create({
    data: { userId: session.user.id, feature: "valuation" },
  });

  if (domain) {
    // Fetch regional comparable sales
    const comparables = await db.regionalSaleData.findMany({
      where: {
        OR: [
          { domainName: { contains: domain.split(".")[0], mode: "insensitive" } },
          { tld: `.${domain.split(".").slice(1).join(".")}`, region },
        ],
      },
      take: 20,
      orderBy: { saleDate: "desc" },
    });

    const result = canadianValuation(
      domain,
      comparables.map((c) => ({ salePrice: Number(c.salePrice), region: c.region })),
      region
    );

    return NextResponse.json({
      ...result,
      comparableSales: comparables.slice(0, 10).map((c) => ({
        domainName: c.domainName,
        salePrice: Number(c.salePrice),
        saleDate: c.saleDate,
        region: c.region,
        source: c.source,
      })),
    });
  }

  if (domains && Array.isArray(domains)) {
    const results = batchCanadianValuation(domains.slice(0, 100), region);
    return NextResponse.json({ results });
  }

  return NextResponse.json({ error: "Provide domain or domains" }, { status: 400 });
}
