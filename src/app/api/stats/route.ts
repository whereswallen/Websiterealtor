import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { addDays } from "date-fns";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = session.user.id;
  const now = new Date();
  const thirtyDaysFromNow = addDays(now, 30);

  const [domains, transactions, upcomingRenewals] = await Promise.all([
    db.domain.findMany({ where: { userId } }),
    db.transaction.findMany({
      where: { userId },
      orderBy: { date: "desc" },
      take: 10,
      include: { domain: true },
    }),
    db.domain.findMany({
      where: {
        userId,
        renewalDate: { gte: now, lte: thirtyDaysFromNow },
        status: "ACTIVE",
      },
      orderBy: { renewalDate: "asc" },
    }),
  ]);

  const totalInvested = domains.reduce((sum, d) => sum + Number(d.purchasePrice), 0);
  const estimatedValue = domains.reduce(
    (sum, d) => sum + Number(d.manualValuation || d.estimatedValue || d.purchasePrice),
    0
  );

  const revenue = transactions
    .filter((t) => t.type === "SALE")
    .reduce((sum, t) => sum + Number(t.amount), 0);
  const expenses = transactions
    .filter((t) => t.type !== "SALE")
    .reduce((sum, t) => sum + Number(t.amount), 0);

  const stats = {
    totalDomains: domains.length,
    totalInvested,
    estimatedValue,
    totalProfit: revenue - expenses,
    roi: totalInvested > 0 ? ((estimatedValue - totalInvested) / totalInvested) * 100 : 0,
    upcomingRenewals: upcomingRenewals.length,
  };

  const recentActivity = transactions.map((t) => ({
    id: t.id,
    type: t.type,
    description: t.domain ? `${t.domain.name} - ${t.description || t.type}` : t.description || t.type,
    amount: Number(t.amount),
    date: t.date.toISOString(),
  }));

  const renewalItems = upcomingRenewals.map((d) => ({
    id: d.id,
    name: d.name,
    renewalDate: d.renewalDate!.toISOString(),
    renewalCost: d.renewalCost ? Number(d.renewalCost) : null,
  }));

  return NextResponse.json({
    stats,
    recentActivity,
    upcomingRenewals: renewalItems,
  });
}
