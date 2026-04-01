import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { SUBSCRIPTION_TIERS, type TierName } from "@/lib/subscription";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Get or create subscription
  let subscription = await db.subscription.findUnique({
    where: { userId: session.user.id },
  });

  if (!subscription) {
    subscription = await db.subscription.create({
      data: { userId: session.user.id, tier: "FREE" },
    });
  }

  // Get today's usage
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const usage = await db.usageRecord.groupBy({
    by: ["feature"],
    where: {
      userId: session.user.id,
      date: { gte: today },
    },
    _count: { id: true },
  });

  const usageMap: Record<string, number> = {};
  for (const u of usage) {
    usageMap[u.feature] = u._count.id;
  }

  const tier = subscription.tier as TierName;
  const tierConfig = SUBSCRIPTION_TIERS[tier];

  return NextResponse.json({
    subscription: {
      tier: subscription.tier,
      tierName: tierConfig.name,
      price: tierConfig.price,
      currentPeriodEnd: subscription.currentPeriodEnd,
      cancelAtPeriodEnd: subscription.cancelAtPeriodEnd,
    },
    usage: usageMap,
    limits: tierConfig.limits,
    features: tierConfig.features,
    allTiers: Object.entries(SUBSCRIPTION_TIERS).map(([key, config]) => ({
      tier: key,
      name: config.name,
      price: config.price,
      limits: config.limits,
      features: config.features,
    })),
  });
}
