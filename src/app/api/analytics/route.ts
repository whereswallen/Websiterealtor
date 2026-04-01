import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { subMonths, format, startOfMonth, endOfMonth } from "date-fns";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = session.user.id;
  const now = new Date();

  // Fetch all domains and transactions
  const [domains, transactions] = await Promise.all([
    db.domain.findMany({ where: { userId } }),
    db.transaction.findMany({
      where: { userId },
      orderBy: { date: "asc" },
      include: { domain: { select: { name: true } } },
    }),
  ]);

  // Portfolio value over time (last 12 months)
  const portfolioOverTime: Array<{ month: string; value: number; invested: number; domains: number }> = [];
  for (let i = 11; i >= 0; i--) {
    const monthDate = subMonths(now, i);
    const monthEnd = endOfMonth(monthDate);
    const label = format(monthDate, "MMM yyyy");

    // Count domains owned by this month-end
    const domainsAtDate = domains.filter((d) => d.createdAt <= monthEnd);
    const totalInvested = domainsAtDate.reduce((s, d) => s + Number(d.purchasePrice), 0);
    const totalValue = domainsAtDate.reduce(
      (s, d) => s + Number(d.manualValuation || d.estimatedValue || d.purchasePrice),
      0
    );

    portfolioOverTime.push({
      month: label,
      value: Math.round(totalValue),
      invested: Math.round(totalInvested),
      domains: domainsAtDate.length,
    });
  }

  // Monthly P&L
  const monthlyPnl: Array<{ month: string; revenue: number; expenses: number; profit: number }> = [];
  for (let i = 11; i >= 0; i--) {
    const monthDate = subMonths(now, i);
    const monthStart = startOfMonth(monthDate);
    const monthEnd = endOfMonth(monthDate);
    const label = format(monthDate, "MMM yyyy");

    const monthTxns = transactions.filter(
      (t) => t.date >= monthStart && t.date <= monthEnd
    );

    const revenue = monthTxns.filter((t) => t.type === "SALE").reduce((s, t) => s + Number(t.amount), 0);
    const expenses = monthTxns.filter((t) => t.type !== "SALE").reduce((s, t) => s + Number(t.amount), 0);

    monthlyPnl.push({ month: label, revenue, expenses, profit: revenue - expenses });
  }

  // Top performers (by ROI)
  const topPerformers = domains
    .filter((d) => d.status === "SOLD" || Number(d.manualValuation || d.estimatedValue || 0) > 0)
    .map((d) => {
      const cost = Number(d.purchasePrice);
      const value = Number(d.manualValuation || d.estimatedValue || d.purchasePrice);
      const domainTxns = transactions.filter((t) => t.domainId === d.id);
      const saleRevenue = domainTxns.filter((t) => t.type === "SALE").reduce((s, t) => s + Number(t.amount), 0);
      const totalCost = domainTxns.filter((t) => t.type !== "SALE").reduce((s, t) => s + Number(t.amount), 0) || cost;
      const actualValue = saleRevenue > 0 ? saleRevenue : value;
      const roi = totalCost > 0 ? ((actualValue - totalCost) / totalCost) * 100 : 0;

      return { name: d.name, cost: totalCost, value: actualValue, roi: Math.round(roi), status: d.status };
    })
    .sort((a, b) => b.roi - a.roi)
    .slice(0, 10);

  // Worst performers
  const worstPerformers = [...topPerformers].sort((a, b) => a.roi - b.roi).slice(0, 5);

  // TLD distribution
  const tldDistribution: Record<string, { count: number; value: number }> = {};
  for (const d of domains) {
    if (!tldDistribution[d.tld]) tldDistribution[d.tld] = { count: 0, value: 0 };
    tldDistribution[d.tld].count++;
    tldDistribution[d.tld].value += Number(d.manualValuation || d.estimatedValue || d.purchasePrice);
  }

  // Renewal cost projections (next 12 months)
  const renewalProjections: Array<{ month: string; cost: number; count: number }> = [];
  for (let i = 0; i < 12; i++) {
    const monthDate = subMonths(now, -i);
    const monthStart = startOfMonth(monthDate);
    const monthEnd = endOfMonth(monthDate);
    const label = format(monthDate, "MMM yyyy");

    const renewingDomains = domains.filter(
      (d) => d.renewalDate && d.renewalDate >= monthStart && d.renewalDate <= monthEnd && d.status === "ACTIVE"
    );

    renewalProjections.push({
      month: label,
      cost: renewingDomains.reduce((s, d) => s + Number(d.renewalCost || 15), 0),
      count: renewingDomains.length,
    });
  }

  // Summary stats
  const totalInvested = domains.reduce((s, d) => s + Number(d.purchasePrice), 0);
  const totalValue = domains.reduce((s, d) => s + Number(d.manualValuation || d.estimatedValue || d.purchasePrice), 0);
  const totalRevenue = transactions.filter((t) => t.type === "SALE").reduce((s, t) => s + Number(t.amount), 0);
  const totalExpenses = transactions.filter((t) => t.type !== "SALE").reduce((s, t) => s + Number(t.amount), 0);
  const domainsSold = domains.filter((d) => d.status === "SOLD").length;
  const avgRoi = totalInvested > 0 ? ((totalValue - totalInvested) / totalInvested) * 100 : 0;

  return NextResponse.json({
    summary: {
      totalDomains: domains.length,
      totalInvested: Math.round(totalInvested),
      totalValue: Math.round(totalValue),
      totalRevenue: Math.round(totalRevenue),
      totalExpenses: Math.round(totalExpenses),
      netProfit: Math.round(totalRevenue - totalExpenses),
      domainsSold,
      avgRoi: Math.round(avgRoi),
    },
    portfolioOverTime,
    monthlyPnl,
    topPerformers,
    worstPerformers,
    tldDistribution: Object.entries(tldDistribution).map(([tld, data]) => ({ tld, ...data })),
    renewalProjections,
  });
}
