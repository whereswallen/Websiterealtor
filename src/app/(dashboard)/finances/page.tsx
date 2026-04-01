"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PnlChart } from "@/components/finances/pnl-chart";
import { TransactionForm } from "@/components/finances/transaction-form";
import { Badge } from "@/components/ui/badge";
import { formatCurrency, formatDate } from "@/lib/utils";
import { format } from "date-fns";
import type { PnlData } from "@/types";

export default function FinancesPage() {
  const [transactions, setTransactions] = useState<Array<{
    id: string;
    type: string;
    amount: string | number;
    date: string;
    description: string | null;
    domain: { name: string } | null;
  }>>([]);
  const [loading, setLoading] = useState(true);

  const fetchTransactions = async () => {
    const res = await fetch("/api/transactions");
    if (res.ok) setTransactions(await res.json());
    setLoading(false);
  };

  useEffect(() => {
    fetchTransactions();
  }, []);

  const revenue = transactions
    .filter((t) => t.type === "SALE")
    .reduce((sum, t) => sum + Number(t.amount), 0);
  const expenses = transactions
    .filter((t) => t.type !== "SALE")
    .reduce((sum, t) => sum + Number(t.amount), 0);

  // Build monthly P&L data
  const monthlyData: Record<string, { revenue: number; expenses: number }> = {};
  transactions.forEach((t) => {
    const month = format(new Date(t.date), "MMM yyyy");
    if (!monthlyData[month]) monthlyData[month] = { revenue: 0, expenses: 0 };
    if (t.type === "SALE") {
      monthlyData[month].revenue += Number(t.amount);
    } else {
      monthlyData[month].expenses += Number(t.amount);
    }
  });

  const pnlData: PnlData[] = Object.entries(monthlyData)
    .map(([month, data]) => ({
      month,
      revenue: data.revenue,
      expenses: data.expenses,
      profit: data.revenue - data.expenses,
    }))
    .reverse();

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">Finances</h1>
        <TransactionForm onSuccess={fetchTransactions} />
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total Revenue</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-emerald-500">{formatCurrency(revenue)}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total Expenses</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-500">{formatCurrency(expenses)}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Net Profit</CardTitle>
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-bold ${revenue - expenses >= 0 ? "text-emerald-500" : "text-red-500"}`}>
              {formatCurrency(revenue - expenses)}
            </div>
          </CardContent>
        </Card>
      </div>

      <PnlChart data={pnlData} />

      <Card>
        <CardHeader>
          <CardTitle>All Transactions</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="space-y-2">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="h-12 animate-pulse rounded bg-muted" />
              ))}
            </div>
          ) : transactions.length === 0 ? (
            <p className="text-sm text-muted-foreground py-4 text-center">No transactions yet</p>
          ) : (
            <div className="space-y-3">
              {transactions.map((t) => (
                <div key={t.id} className="flex items-center justify-between border-b pb-3 last:border-0">
                  <div className="flex items-center gap-3">
                    <Badge variant={t.type === "SALE" ? "success" : "secondary"}>{t.type}</Badge>
                    <div>
                      <p className="text-sm font-medium">
                        {t.domain?.name || t.description || t.type}
                      </p>
                      <p className="text-xs text-muted-foreground">{formatDate(t.date)}</p>
                    </div>
                  </div>
                  <span className={`font-medium ${t.type === "SALE" ? "text-emerald-500" : ""}`}>
                    {t.type === "SALE" ? "+" : "-"}{formatCurrency(Number(t.amount))}
                  </span>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
