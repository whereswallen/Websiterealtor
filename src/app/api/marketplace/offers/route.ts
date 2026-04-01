import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { z } from "zod/v4";

const createOfferSchema = z.object({
  listingId: z.string(),
  amount: z.number().min(1),
  message: z.string().optional(),
});

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const data = createOfferSchema.parse(body);

    // Verify listing exists and is active
    const listing = await db.domainListing.findFirst({
      where: { id: data.listingId, isActive: true },
    });
    if (!listing) {
      return NextResponse.json({ error: "Listing not found" }, { status: 404 });
    }

    // Can't offer on your own listing
    if (listing.userId === session.user.id) {
      return NextResponse.json({ error: "Cannot offer on your own listing" }, { status: 400 });
    }

    // Check minimum offer
    if (listing.minOfferPrice && data.amount < Number(listing.minOfferPrice)) {
      return NextResponse.json(
        { error: `Minimum offer is $${listing.minOfferPrice}` },
        { status: 400 }
      );
    }

    const offer = await db.offer.create({
      data: {
        listingId: data.listingId,
        buyerId: session.user.id,
        amount: data.amount,
        message: data.message,
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
      },
    });

    return NextResponse.json(offer, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: "Invalid input" }, { status: 400 });
    }
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
