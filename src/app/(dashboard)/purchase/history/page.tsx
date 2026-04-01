"use client";

import { useEffect, useState } from "react";
import { Receipt } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatCurrency, formatDate } from "@/lib/utils";

interface PurchaseOrderItem {
  id: string;
  type: string;
  domainName: string;
  tld: string;
  amount: string | number;
  platformFee: string | number;
  status: string;
  registrar: string | null;
  auctionPlatform: string | null;
  completedAt: string | null;
  createdAt: string;
}

const statusColors: Record<string, "default" | "success" | "warning" | "destructive" | "secondary"> = {
  PENDING: "warning",
  PAYMENT_HELD: "warning",
  DOMAIN_TRANSFERRING: "default",
  COMPLETED: "success",
  FAILED: "destructive",
  REFUNDED: "secondary",
};

const typeLabels: Record<string, string> = {
  REGISTRATION: "Registration",
  MARKETPLACE: "Marketplace",
  AUCTION: "Auction",
};

export default function PurchaseHistoryPage() {
  const [orders, setOrders] = useState<PurchaseOrderItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/purchase/history")
      .then((r) => r.json())
      .then(setOrders)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold flex items-center gap-2">
        <Receipt className="h-8 w-8 text-primary" /> Purchase History
      </h1>

      {loading ? (
        <div className="space-y-3">
          {[...Array(3)].map((_, i) => <div key={i} className="h-20 animate-pulse rounded-md bg-muted" />)}
        </div>
      ) : orders.length === 0 ? (
        <Card>
          <CardContent className="py-8 text-center text-muted-foreground">
            No purchases yet. Browse the marketplace or register a new domain.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {orders.map((order) => (
            <Card key={order.id}>
              <CardContent className="flex items-center justify-between py-4">
                <div>
                  <p className="font-medium">{order.domainName}</p>
                  <div className="flex items-center gap-2 mt-1 text-sm">
                    <Badge variant="outline">{typeLabels[order.type] || order.type}</Badge>
                    {order.registrar && <span className="text-muted-foreground">via {order.registrar}</span>}
                    {order.auctionPlatform && <span className="text-muted-foreground">on {order.auctionPlatform}</span>}
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    {formatDate(order.createdAt)}
                    {order.completedAt && ` — Completed ${formatDate(order.completedAt)}`}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-bold">{formatCurrency(Number(order.amount))}</p>
                  {Number(order.platformFee) > 0 && (
                    <p className="text-xs text-muted-foreground">
                      Fee: {formatCurrency(Number(order.platformFee))}
                    </p>
                  )}
                  <Badge variant={statusColors[order.status] || "outline"} className="mt-1">
                    {order.status.replace("_", " ")}
                  </Badge>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
