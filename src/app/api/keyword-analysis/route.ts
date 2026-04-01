import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { analyzeKeywordOpportunity } from "@/lib/keyword-scoring";

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { domain } = await req.json();
  if (!domain) {
    return NextResponse.json({ error: "Domain required" }, { status: 400 });
  }

  await db.usageRecord.create({
    data: { userId: session.user.id, feature: "keyword_analysis" },
  });

  const result = analyzeKeywordOpportunity(domain);

  // Cache the analysis
  await db.keywordAnalysis.upsert({
    where: { domainName: domain.toLowerCase() },
    update: {
      keyword: result.keyword,
      commercialIntent: result.commercialIntent,
      searchVolume: result.estimatedSearchVolume,
      localSearchVolume: result.estimatedLocalVolume,
      cpcEstimate: result.estimatedCpc,
      competition: result.competition,
      topBuyerType: result.topBuyerType.type as "LOCAL_BUSINESS" | "NATIONAL_BRAND" | "STARTUP" | "INVESTOR" | "DEVELOPER" | "OTHER",
      buyerTypes: Object.fromEntries(result.allBuyerTypes.map((b) => [b.type, b.score])),
      geoRelevance: Object.fromEntries(result.geoRelevance.map((g) => [g.location, g.relevance])),
      industryTags: result.industryTags,
      analyzedAt: new Date(),
    },
    create: {
      domainName: domain.toLowerCase(),
      keyword: result.keyword,
      commercialIntent: result.commercialIntent,
      searchVolume: result.estimatedSearchVolume,
      localSearchVolume: result.estimatedLocalVolume,
      cpcEstimate: result.estimatedCpc,
      competition: result.competition,
      topBuyerType: result.topBuyerType.type as "LOCAL_BUSINESS" | "NATIONAL_BRAND" | "STARTUP" | "INVESTOR" | "DEVELOPER" | "OTHER",
      buyerTypes: Object.fromEntries(result.allBuyerTypes.map((b) => [b.type, b.score])),
      geoRelevance: Object.fromEntries(result.geoRelevance.map((g) => [g.location, g.relevance])),
      industryTags: result.industryTags,
    },
  });

  return NextResponse.json(result);
}
