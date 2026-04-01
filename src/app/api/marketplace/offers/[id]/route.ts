import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { createPurchasePaymentIntent, getPlatformFeePercent } from "@/lib/stripe";

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const { action } = await req.json(); // "accept", "reject", "withdraw"

  const offer = await db.offer.findUnique({
    where: { id },
    include: {
      listing: {
        include: { user: true },
      },
      buyer: true,
    },
  });

  if (!offer) {
    return NextResponse.json({ error: "Offer not found" }, { status: 404 });
  }

  if (action === "accept") {
    // Only listing owner can accept
    if (offer.listing.userId !== session.user.id) {
      return NextResponse.json({ error: "Not authorized" }, { status: 403 });
    }

    // Get seller's subscription for fee calculation
    const sellerSub = await db.subscription.findUnique({
      where: { userId: offer.listing.userId },
    });
    const feePercent = getPlatformFeePercent(sellerSub?.tier || "FREE");

    // Create purchase order
    const purchaseOrder = await db.purchaseOrder.create({
      data: {
        buyerId: offer.buyerId,
        type: "MARKETPLACE",
        domainName: offer.listing.name,
        tld: offer.listing.tld,
        amount: offer.amount,
        platformFee: Number(offer.amount) * (feePercent / 100),
        status: "PENDING",
        listingId: offer.listing.id,
      },
    });

    // Create Stripe PaymentIntent
    try {
      const paymentIntent = await createPurchasePaymentIntent({
        amount: Math.round(Number(offer.amount) * 100), // cents
        platformFeePercent: feePercent,
        sellerStripeAccountId: offer.listing.user.stripeConnectAccountId || undefined,
        metadata: {
          purchaseOrderId: purchaseOrder.id,
          domainName: offer.listing.name,
          buyerId: offer.buyerId,
          sellerId: offer.listing.userId,
        },
      });

      await db.purchaseOrder.update({
        where: { id: purchaseOrder.id },
        data: { stripePaymentIntentId: paymentIntent.id },
      });
    } catch {
      // Stripe not configured - still track the order
    }

    await db.offer.update({
      where: { id },
      data: { status: "ACCEPTED", respondedAt: new Date() },
    });

    // Reject other pending offers
    await db.offer.updateMany({
      where: { listingId: offer.listingId, id: { not: id }, status: "PENDING" },
      data: { status: "REJECTED", respondedAt: new Date() },
    });

    return NextResponse.json({ message: "Offer accepted", purchaseOrderId: purchaseOrder.id });
  }

  if (action === "reject") {
    if (offer.listing.userId !== session.user.id) {
      return NextResponse.json({ error: "Not authorized" }, { status: 403 });
    }
    await db.offer.update({
      where: { id },
      data: { status: "REJECTED", respondedAt: new Date() },
    });
    return NextResponse.json({ message: "Offer rejected" });
  }

  if (action === "withdraw") {
    if (offer.buyerId !== session.user.id) {
      return NextResponse.json({ error: "Not authorized" }, { status: 403 });
    }
    await db.offer.update({
      where: { id },
      data: { status: "WITHDRAWN" },
    });
    return NextResponse.json({ message: "Offer withdrawn" });
  }

  return NextResponse.json({ error: "Invalid action" }, { status: 400 });
}
