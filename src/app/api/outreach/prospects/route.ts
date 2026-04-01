import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { identifyPotentialBuyers, scoreProspectMatch } from "@/lib/outbound-matching";

export async function GET(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const domain = searchParams.get("domain");
  const industry = searchParams.get("industry");
  const city = searchParams.get("city");

  const where: Record<string, unknown> = {};
  if (industry) where.industry = { contains: industry, mode: "insensitive" };
  if (city) where.city = { contains: city, mode: "insensitive" };

  const prospects = await db.prospectBusiness.findMany({
    where,
    orderBy: { matchScore: "desc" },
    take: 50,
  });

  // If domain provided, score and sort by match
  if (domain) {
    const scored = prospects.map((p) => {
      const { score, reasons } = scoreProspectMatch(domain, {
        businessName: p.businessName,
        industry: p.industry || undefined,
        city: p.city || undefined,
        currentDomain: p.currentDomain || undefined,
        employeeCount: p.employeeCount || undefined,
      });
      return { ...p, matchScore: score, matchReasons: reasons };
    });
    scored.sort((a, b) => Number(b.matchScore) - Number(a.matchScore));
    return NextResponse.json(scored);
  }

  return NextResponse.json(prospects);
}

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { domain } = await req.json();
  if (!domain) {
    return NextResponse.json({ error: "Domain required" }, { status: 400 });
  }

  // Identify buyer profile
  const analysis = identifyPotentialBuyers(domain);

  return NextResponse.json({
    domain,
    ...analysis,
  });
}
