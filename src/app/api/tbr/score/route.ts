import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { scoreTbrList, scoreTbrDomain } from "@/lib/tbr-intelligence";

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { domain, domains, criteria } = await req.json();

  await db.usageRecord.create({
    data: { userId: session.user.id, feature: "tbr_scan" },
  });

  // Single domain scoring
  if (domain) {
    const result = scoreTbrDomain(domain);
    return NextResponse.json(result);
  }

  // Batch TBR list scoring
  if (domains && Array.isArray(domains)) {
    const results = scoreTbrList(domains.slice(0, 500), criteria);

    // Store scored domains in database
    for (const r of results.slice(0, 100)) {
      try {
        await db.tbrListEntry.upsert({
          where: {
            domainName_listDate: {
              domainName: r.domain,
              listDate: new Date(),
            },
          },
          update: {
            aiScore: r.aiScore,
            scoreFactors: r.factors as Record<string, number>,
            estimatedValue: r.estimatedValue,
            keywordMatch: r.keywordMatch ? [r.keywordMatch] : [],
            isGeo: r.isGeo,
            geoLocation: r.geoLocation,
          },
          create: {
            domainName: r.domain,
            tld: r.tld,
            listDate: new Date(),
            source: r.tld === ".ca" ? "CIRA_TBR" : "POOL",
            aiScore: r.aiScore,
            scoreFactors: r.factors as Record<string, number>,
            estimatedValue: r.estimatedValue,
            keywordMatch: r.keywordMatch ? [r.keywordMatch] : [],
            isGeo: r.isGeo,
            geoLocation: r.geoLocation,
          },
        });
      } catch {
        // Skip on conflict
      }
    }

    return NextResponse.json({
      total: domains.length,
      scored: results.length,
      strongBuy: results.filter((r) => r.recommendation === "STRONG_BUY").length,
      buy: results.filter((r) => r.recommendation === "BUY").length,
      watch: results.filter((r) => r.recommendation === "WATCH").length,
      skip: results.filter((r) => r.recommendation === "SKIP").length,
      results,
    });
  }

  return NextResponse.json({ error: "Provide domain or domains" }, { status: 400 });
}
