import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { z } from "zod/v4";
import { extractTld } from "@/lib/utils";

const createListingSchema = z.object({
  domainId: z.string(),
  askingPrice: z.number().min(1),
  minOfferPrice: z.number().optional(),
  description: z.string().optional(),
  category: z.string().optional(),
});

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const search = searchParams.get("search");
  const tld = searchParams.get("tld");
  const category = searchParams.get("category");
  const maxPrice = searchParams.get("maxPrice");
  const sort = searchParams.get("sort") || "newest";
  const page = parseInt(searchParams.get("page") || "1");
  const limit = 24;

  const where: Record<string, unknown> = { isActive: true };
  if (search) where.name = { contains: search, mode: "insensitive" };
  if (tld) where.tld = tld;
  if (category) where.category = category;
  if (maxPrice) where.askingPrice = { lte: parseFloat(maxPrice) };

  const orderBy: Record<string, string> =
    sort === "price-asc" ? { askingPrice: "asc" } :
    sort === "price-desc" ? { askingPrice: "desc" } :
    sort === "popular" ? { viewCount: "desc" } :
    { createdAt: "desc" };

  const [listings, total] = await Promise.all([
    db.domainListing.findMany({
      where,
      orderBy,
      skip: (page - 1) * limit,
      take: limit,
      include: {
        user: { select: { id: true, name: true, image: true } },
        _count: { select: { offers: true } },
      },
    }),
    db.domainListing.count({ where }),
  ]);

  return NextResponse.json({ listings, total, page, pages: Math.ceil(total / limit) });
}

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const data = createListingSchema.parse(body);

    // Verify domain ownership
    const domain = await db.domain.findFirst({
      where: { id: data.domainId, userId: session.user.id },
    });
    if (!domain) {
      return NextResponse.json({ error: "Domain not found" }, { status: 404 });
    }

    const listing = await db.domainListing.create({
      data: {
        userId: session.user.id,
        domainId: data.domainId,
        name: domain.name,
        tld: domain.tld,
        askingPrice: data.askingPrice,
        minOfferPrice: data.minOfferPrice,
        description: data.description,
        category: data.category,
      },
    });

    // Update domain status to LISTED
    await db.domain.update({
      where: { id: data.domainId },
      data: { status: "LISTED" },
    });

    return NextResponse.json(listing, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: "Invalid input" }, { status: 400 });
    }
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
