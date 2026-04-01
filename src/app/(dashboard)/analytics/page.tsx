"use client";

import { useEffect, useState } from "react";
import { BarChart3, TrendingUp, TrendingDown, DollarSign, Globe } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, PieChart, Pie, Cell } from "recharts";
import { formatCurrency } from "@/lib/utils";

interface AnalyticsData {
  summary: {
    totalDomains: number;
    totalInvested: number;
    totalValue: number;
    totalRevenue: number;
    totalExpenses: number;
    netProfit: number;
    domainsSold: number;
    avgRoi: number;
  };
  portfolioOverTime: Array<{ month: string; value: number; invested: number; domains: number }>;
  monthlyPnl: Array<{ month: string; revenue: number; expenses: number; profit: number }>;
  topPerformers: Array<{ name: string; cost: number; value: number; roi: number; status: string }>;
  worstPerformers: Array<{ name: string; cost: number; value: number; roi: number; status: string }>;
  tldDistribution: Array<{ tld: string; count: number; value: number }>;
  renewalProjections: Array<{ month: string; cost: number; count: number }>;
}

const COLORS = ["#4f46e5", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6", "#06b6d4"];

export default function AnalyticsPage() {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/analytics")
      .then((r) => r.json())
      .then(setData)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <h1 className="text-3xl font-bold">Analytics</h1>
        <div className="grid gap-4 md:grid-cols-4">
          {[...Array(4)].map((_, i) => <div key={i} className="h-32 animate-pulse rounded-xl bg-muted" />)}
        </div>
        <div className="grid gap-6 md:grid-cols-2">
          {[...Array(2)].map((_, i) => <div key={i} className="h-80 animate-pulse rounded-xl bg-muted" />)}
        </div>
      </div>
    );
  }

  if (!data) return <p className="text-muted-foreground">Failed to load analytics.</p>;

  const s = data.summary;

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold flex items-center gap-2">
        <BarChart3 className="h-8 w-8 text-primary" /> Portfolio Analytics
      </h1>

      {/* Summary cards */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">Portfolio Value</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCurrency(s.totalValue)}</div>
            <p className="text-xs text-muted-foreground">{s.totalDomains} domains</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">Total ROI</CardTitle>
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-bold ${s.avgRoi >= 0 ? "text-emerald-500" : "text-red-500"}`}>
              {s.avgRoi}%
            </div>
            <p className="text-xs text-muted-foreground">Invested: {formatCurrency(s.totalInvested)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">Net Profit</CardTitle>
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-bold ${s.netProfit >= 0 ? "text-emerald-500" : "text-red-500"}`}>
              {formatCurrency(s.netProfit)}
            </div>
            <p className="text-xs text-muted-foreground">{s.domainsSold} domains sold</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">Revenue / Expenses</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-sm">
              <span className="text-emerald-500 font-bold">{formatCurrency(s.totalRevenue)}</span>
              {" / "}
              <span className="text-red-500 font-bold">{formatCurrency(s.totalExpenses)}</span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Portfolio value chart + P&L */}
      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>Portfolio Value Over Time</CardTitle></CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={data.portfolioOverTime}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="value" stroke="#4f46e5" name="Portfolio Value" strokeWidth={2} />
                <Line type="monotone" dataKey="invested" stroke="#9ca3af" name="Total Invested" strokeWidth={1} strokeDasharray="5 5" />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Monthly P&L</CardTitle></CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={data.monthlyPnl}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend />
                <Bar dataKey="revenue" fill="#10b981" name="Revenue" radius={[4, 4, 0, 0]} />
                <Bar dataKey="expenses" fill="#ef4444" name="Expenses" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Top/worst performers + TLD distribution */}
      <div className="grid gap-6 md:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-emerald-500" /> Top Performers
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {data.topPerformers.slice(0, 5).map((d) => (
                <div key={d.name} className="flex justify-between items-center text-sm">
                  <span className="font-medium truncate mr-2">{d.name}</span>
                  <Badge variant="success">+{d.roi}%</Badge>
                </div>
              ))}
              {data.topPerformers.length === 0 && (
                <p className="text-sm text-muted-foreground">No data yet</p>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingDown className="h-5 w-5 text-red-500" /> Underperformers
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {data.worstPerformers.slice(0, 5).map((d) => (
                <div key={d.name} className="flex justify-between items-center text-sm">
                  <span className="font-medium truncate mr-2">{d.name}</span>
                  <Badge variant={d.roi < 0 ? "destructive" : "secondary"}>{d.roi}%</Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Globe className="h-5 w-5" /> TLD Distribution
            </CardTitle>
          </CardHeader>
          <CardContent>
            {data.tldDistribution.length > 0 ? (
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie
                    data={data.tldDistribution}
                    dataKey="count"
                    nameKey="tld"
                    cx="50%"
                    cy="50%"
                    outerRadius={80}
                    label={((props: any) => `${props.name || ""} (${props.value || 0})`) as any}
                  >
                    {data.tldDistribution.map((_, i) => (
                      <Cell key={i} fill={COLORS[i % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-sm text-muted-foreground text-center py-8">No domains yet</p>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Renewal projections */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <DollarSign className="h-5 w-5" /> Renewal Cost Projections (Next 12 Months)
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={data.renewalProjections}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
              <XAxis dataKey="month" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip />
              <Bar dataKey="cost" fill="#f59e0b" name="Renewal Cost" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  );
}
