import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const listing = await db.domainListing.findUnique({
    where: { id },
    include: {
      user: { select: { id: true, name: true, image: true } },
      offers: {
        where: { status: "PENDING" },
        select: { id: true, amount: true, createdAt: true },
        orderBy: { amount: "desc" },
      },
      domain: {
        select: { estimatedValue: true, manualValuation: true, registrar: true, purchaseDate: true },
      },
    },
  });

  if (!listing) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  // Increment view count
  await db.domainListing.update({
    where: { id },
    data: { viewCount: { increment: 1 } },
  });

  return NextResponse.json(listing);
}

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const body = await req.json();

  const listing = await db.domainListing.findFirst({
    where: { id, userId: session.user.id },
  });
  if (!listing) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const updated = await db.domainListing.update({
    where: { id },
    data: {
      askingPrice: body.askingPrice,
      minOfferPrice: body.minOfferPrice,
      description: body.description,
      category: body.category,
      isActive: body.isActive,
    },
  });

  // If deactivated, update domain status back
  if (body.isActive === false) {
    await db.domain.update({
      where: { id: listing.domainId },
      data: { status: "ACTIVE" },
    });
  }

  return NextResponse.json(updated);
}
