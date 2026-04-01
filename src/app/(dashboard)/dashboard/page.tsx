"use client";

import { useEffect, useState } from "react";
import { StatsCards } from "@/components/dashboard/stats-cards";
import { RecentActivity } from "@/components/dashboard/recent-activity";
import { RenewalCalendar } from "@/components/dashboard/renewal-calendar";
import type { PortfolioStats } from "@/types";

export default function DashboardPage() {
  const [stats, setStats] = useState<PortfolioStats>({
    totalDomains: 0,
    totalInvested: 0,
    estimatedValue: 0,
    totalProfit: 0,
    roi: 0,
    upcomingRenewals: 0,
  });
  const [activities, setActivities] = useState([]);
  const [renewals, setRenewals] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadDashboard() {
      try {
        const res = await fetch("/api/stats");
        if (res.ok) {
          const data = await res.json();
          setStats(data.stats);
          setActivities(data.recentActivity || []);
          setRenewals(data.upcomingRenewals || []);
        }
      } catch (e) {
        console.error("Failed to load dashboard", e);
      } finally {
        setLoading(false);
      }
    }
    loadDashboard();
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <h1 className="text-3xl font-bold">Dashboard</h1>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-32 animate-pulse rounded-xl bg-muted" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">Dashboard</h1>
      <StatsCards stats={stats} />
      <div className="grid gap-6 md:grid-cols-2">
        <RenewalCalendar renewals={renewals} />
        <RecentActivity activities={activities} />
      </div>
    </div>
  );
}
