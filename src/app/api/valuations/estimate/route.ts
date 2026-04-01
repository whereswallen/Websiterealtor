import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { estimateDomainValue, getValuationBreakdown } from "@/lib/valuation";

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { domain, domains } = await req.json();

  // Single domain valuation
  if (domain) {
    const comparables = await db.comparableSale.findMany({
      where: {
        domainName: { contains: domain.split(".")[0], mode: "insensitive" },
      },
      take: 10,
      orderBy: { saleDate: "desc" },
    });

    const factors = estimateDomainValue(
      domain,
      comparables.map((c) => ({ salePrice: Number(c.salePrice) }))
    );

    return NextResponse.json({
      domain,
      factors,
      breakdown: getValuationBreakdown(factors),
      comparableSales: comparables.map((c) => ({
        domainName: c.domainName,
        salePrice: Number(c.salePrice),
        saleDate: c.saleDate,
        source: c.source,
      })),
    });
  }

  // Bulk valuation
  if (domains && Array.isArray(domains)) {
    const results = domains.slice(0, 50).map((d: string) => {
      const factors = estimateDomainValue(d);
      return {
        domain: d,
        estimate: factors.totalEstimate,
        factors,
      };
    });

    return NextResponse.json({ results });
  }

  return NextResponse.json({ error: "Provide domain or domains" }, { status: 400 });
}
