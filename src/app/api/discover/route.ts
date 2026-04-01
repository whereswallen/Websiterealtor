import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";

export async function GET(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const search = searchParams.get("search");
  const tld = searchParams.get("tld");
  const source = searchParams.get("source");
  const maxPrice = searchParams.get("maxPrice");
  const minLength = searchParams.get("minLength");
  const maxLength = searchParams.get("maxLength");
  const page = parseInt(searchParams.get("page") || "1");
  const limit = 50;

  const where: Record<string, unknown> = {};
  if (search) where.name = { contains: search, mode: "insensitive" };
  if (tld) where.tld = tld;
  if (source) where.source = source;
  if (maxPrice) where.auctionPrice = { lte: parseFloat(maxPrice) };

  const domains = await db.discoveredDomain.findMany({
    where,
    orderBy: { scrapedAt: "desc" },
    skip: (page - 1) * limit,
    take: limit,
  });

  // Filter by length in JS (can't easily do string length in Prisma)
  let filtered = domains;
  if (minLength || maxLength) {
    filtered = domains.filter((d) => {
      const len = d.name.split(".")[0].length;
      if (minLength && len < parseInt(minLength)) return false;
      if (maxLength && len > parseInt(maxLength)) return false;
      return true;
    });
  }

  const total = await db.discoveredDomain.count({ where });

  return NextResponse.json({
    domains: filtered,
    total,
    page,
    pages: Math.ceil(total / limit),
  });
}
