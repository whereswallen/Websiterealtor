"use client";

import { useEffect, useState } from "react";
import { Plus, Trash2, Power, PowerOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { formatDate } from "@/lib/utils";
import type { AlertCriteria } from "@/types";

interface AlertItem {
  id: string;
  name: string;
  criteria: AlertCriteria;
  isActive: boolean;
  lastTriggeredAt: string | null;
  createdAt: string;
}

export default function AlertsPage() {
  const [alerts, setAlerts] = useState<AlertItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);

  const fetchAlerts = async () => {
    const res = await fetch("/api/alerts");
    if (res.ok) setAlerts(await res.json());
    setLoading(false);
  };

  useEffect(() => {
    fetchAlerts();
  }, []);

  const handleCreate = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);

    const keywords = (formData.get("keywords") as string).split(",").map((k) => k.trim()).filter(Boolean);
    const tlds = (formData.get("tlds") as string).split(",").map((t) => t.trim()).filter(Boolean);

    const data = {
      name: formData.get("name") as string,
      criteria: {
        keywords: keywords.length ? keywords : undefined,
        tlds: tlds.length ? tlds : undefined,
        maxPrice: parseFloat(formData.get("maxPrice") as string) || undefined,
        minLength: parseInt(formData.get("minLength") as string) || undefined,
        maxLength: parseInt(formData.get("maxLength") as string) || undefined,
      },
    };

    const res = await fetch("/api/alerts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });

    if (res.ok) {
      setDialogOpen(false);
      fetchAlerts();
    }
  };

  const toggleAlert = async (id: string, isActive: boolean) => {
    await fetch("/api/alerts", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, isActive: !isActive }),
    });
    fetchAlerts();
  };

  const deleteAlert = async (id: string) => {
    await fetch(`/api/alerts?id=${id}`, { method: "DELETE" });
    setAlerts(alerts.filter((a) => a.id !== id));
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">Alerts</h1>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="mr-2 h-4 w-4" /> New Alert
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create Alert</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleCreate} className="space-y-4">
              <div className="space-y-2">
                <Label>Alert Name</Label>
                <Input name="name" placeholder="e.g., Short .ca domains" required />
              </div>
              <div className="space-y-2">
                <Label>Keywords (comma-separated)</Label>
                <Input name="keywords" placeholder="e.g., toronto, invest, crypto" />
              </div>
              <div className="space-y-2">
                <Label>TLDs (comma-separated)</Label>
                <Input name="tlds" placeholder="e.g., .com, .ca, .io" />
              </div>
              <div className="grid grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label>Max Price ($)</Label>
                  <Input name="maxPrice" type="number" step="0.01" />
                </div>
                <div className="space-y-2">
                  <Label>Min Length</Label>
                  <Input name="minLength" type="number" />
                </div>
                <div className="space-y-2">
                  <Label>Max Length</Label>
                  <Input name="maxLength" type="number" />
                </div>
              </div>
              <Button type="submit" className="w-full">Create Alert</Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="h-24 animate-pulse rounded-xl bg-muted" />
          ))}
        </div>
      ) : alerts.length === 0 ? (
        <Card>
          <CardContent className="py-8 text-center text-muted-foreground">
            No alerts yet. Create one to get notified when matching domains are found.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {alerts.map((alert) => (
            <Card key={alert.id}>
              <CardContent className="flex items-center justify-between py-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <p className="font-medium">{alert.name}</p>
                    <Badge variant={alert.isActive ? "success" : "secondary"}>
                      {alert.isActive ? "Active" : "Paused"}
                    </Badge>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {alert.criteria.keywords?.map((k) => (
                      <Badge key={k} variant="outline" className="text-xs">{k}</Badge>
                    ))}
                    {alert.criteria.tlds?.map((t) => (
                      <Badge key={t} variant="outline" className="text-xs">{t}</Badge>
                    ))}
                    {alert.criteria.maxPrice && (
                      <Badge variant="outline" className="text-xs">Max ${alert.criteria.maxPrice}</Badge>
                    )}
                  </div>
                  {alert.lastTriggeredAt && (
                    <p className="text-xs text-muted-foreground">
                      Last triggered: {formatDate(alert.lastTriggeredAt)}
                    </p>
                  )}
                </div>
                <div className="flex gap-1">
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => toggleAlert(alert.id, alert.isActive)}
                  >
                    {alert.isActive ? (
                      <PowerOff className="h-4 w-4" />
                    ) : (
                      <Power className="h-4 w-4" />
                    )}
                  </Button>
                  <Button variant="ghost" size="icon" onClick={() => deleteAlert(alert.id)}>
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
