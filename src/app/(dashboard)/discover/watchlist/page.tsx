"use client";

import { useEffect, useState } from "react";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatDate } from "@/lib/utils";

interface WatchlistItem {
  id: string;
  domainName: string;
  source: string | null;
  notes: string | null;
  createdAt: string;
}

export default function WatchlistPage() {
  const [items, setItems] = useState<WatchlistItem[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchWatchlist = async () => {
    const res = await fetch("/api/discover/watchlist");
    if (res.ok) setItems(await res.json());
    setLoading(false);
  };

  useEffect(() => {
    fetchWatchlist();
  }, []);

  const removeItem = async (id: string) => {
    await fetch(`/api/discover/watchlist?id=${id}`, { method: "DELETE" });
    setItems(items.filter((i) => i.id !== id));
  };

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold">Watchlist</h1>

      {loading ? (
        <div className="space-y-2">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="h-16 animate-pulse rounded-md bg-muted" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <Card>
          <CardContent className="py-8 text-center text-muted-foreground">
            Your watchlist is empty. Add domains from the Discovery page.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {items.map((item) => (
            <Card key={item.id}>
              <CardContent className="flex items-center justify-between py-4">
                <div>
                  <p className="font-medium">{item.domainName}</p>
                  <div className="flex items-center gap-2 mt-1">
                    {item.source && <Badge variant="outline">{item.source}</Badge>}
                    <span className="text-xs text-muted-foreground">
                      Added {formatDate(item.createdAt)}
                    </span>
                  </div>
                  {item.notes && <p className="text-sm text-muted-foreground mt-1">{item.notes}</p>}
                </div>
                <Button variant="ghost" size="icon" onClick={() => removeItem(item.id)}>
                  <Trash2 className="h-4 w-4 text-destructive" />
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
