"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatCurrency, formatDate } from "@/lib/utils";

interface MyOffer {
  id: string;
  amount: string | number;
  status: string;
  message: string | null;
  createdAt: string;
  listing: { id: string; name: string; tld: string; askingPrice: string | number; isActive: boolean };
}

const statusVariant: Record<string, "default" | "success" | "destructive" | "warning" | "secondary"> = {
  PENDING: "warning",
  ACCEPTED: "success",
  REJECTED: "destructive",
  EXPIRED: "secondary",
  WITHDRAWN: "secondary",
};

export default function MyOffersPage() {
  const [offers, setOffers] = useState<MyOffer[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/marketplace/my-offers")
      .then((r) => r.json())
      .then(setOffers)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const withdrawOffer = async (id: string) => {
    await fetch(`/api/marketplace/offers/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "withdraw" }),
    });
    setOffers(offers.map((o) => o.id === id ? { ...o, status: "WITHDRAWN" } : o));
  };

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">My Offers</h1>

      {loading ? (
        <div className="space-y-3">
          {[...Array(3)].map((_, i) => <div key={i} className="h-20 animate-pulse rounded-md bg-muted" />)}
        </div>
      ) : offers.length === 0 ? (
        <Card>
          <CardContent className="py-8 text-center text-muted-foreground">
            No offers yet. Browse the <Link href="/marketplace" className="text-primary hover:underline">marketplace</Link> to find domains.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {offers.map((offer) => (
            <Card key={offer.id}>
              <CardContent className="flex items-center justify-between py-4">
                <div>
                  <Link href={`/marketplace/${offer.listing.id}`} className="font-medium text-primary hover:underline">
                    {offer.listing.name}
                  </Link>
                  <div className="flex items-center gap-2 mt-1 text-sm">
                    <span>Your offer: <span className="font-medium">{formatCurrency(Number(offer.amount))}</span></span>
                    <span className="text-muted-foreground">
                      (asking: {formatCurrency(Number(offer.listing.askingPrice))})
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">{formatDate(offer.createdAt)}</p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant={statusVariant[offer.status] || "outline"}>
                    {offer.status}
                  </Badge>
                  {offer.status === "PENDING" && (
                    <Button size="sm" variant="outline" onClick={() => withdrawOffer(offer.id)}>
                      Withdraw
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
