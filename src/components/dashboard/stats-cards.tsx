"use client";

import { Globe, DollarSign, TrendingUp, Calendar } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCurrency } from "@/lib/utils";
import type { PortfolioStats } from "@/types";

interface StatsCardsProps {
  stats: PortfolioStats;
}

export function StatsCards({ stats }: StatsCardsProps) {
  const cards = [
    {
      title: "Total Domains",
      value: stats.totalDomains.toString(),
      icon: Globe,
      description: "Active in portfolio",
    },
    {
      title: "Total Invested",
      value: formatCurrency(stats.totalInvested),
      icon: DollarSign,
      description: "Across all domains",
    },
    {
      title: "Portfolio Value",
      value: formatCurrency(stats.estimatedValue),
      icon: TrendingUp,
      description: `ROI: ${stats.roi.toFixed(1)}%`,
    },
    {
      title: "Upcoming Renewals",
      value: stats.upcomingRenewals.toString(),
      icon: Calendar,
      description: "In the next 30 days",
    },
  ];

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      {cards.map((card) => (
        <Card key={card.title}>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">{card.title}</CardTitle>
            <card.icon className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{card.value}</div>
            <p className="text-xs text-muted-foreground">{card.description}</p>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
