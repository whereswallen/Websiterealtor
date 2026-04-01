"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface DomainFormProps {
  domain?: {
    id: string;
    name: string;
    registrar: string | null;
    purchasePrice: number;
    purchaseDate: string | null;
    renewalDate: string | null;
    renewalCost: number | null;
    status: string;
    manualValuation: number | null;
    notes: string | null;
  };
}

export function DomainForm({ domain }: DomainFormProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const isEdit = !!domain;

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    const formData = new FormData(e.currentTarget);
    const data = {
      name: formData.get("name") as string,
      registrar: formData.get("registrar") as string || undefined,
      purchasePrice: parseFloat(formData.get("purchasePrice") as string) || 0,
      purchaseDate: formData.get("purchaseDate") as string || undefined,
      renewalDate: formData.get("renewalDate") as string || undefined,
      renewalCost: parseFloat(formData.get("renewalCost") as string) || undefined,
      status: formData.get("status") as string || "ACTIVE",
      manualValuation: parseFloat(formData.get("manualValuation") as string) || undefined,
      notes: formData.get("notes") as string || undefined,
    };

    const url = isEdit ? `/api/domains/${domain.id}` : "/api/domains";
    const method = isEdit ? "PUT" : "POST";

    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });

    if (res.ok) {
      router.push("/domains");
      router.refresh();
    } else {
      const result = await res.json();
      setError(result.error || "Something went wrong");
    }
    setLoading(false);
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>{isEdit ? "Edit Domain" : "Add Domain"}</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="name">Domain Name</Label>
              <Input
                id="name"
                name="name"
                placeholder="example.com"
                defaultValue={domain?.name}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="registrar">Registrar</Label>
              <Input
                id="registrar"
                name="registrar"
                placeholder="GoDaddy, Namecheap..."
                defaultValue={domain?.registrar || ""}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="purchasePrice">Purchase Price ($)</Label>
              <Input
                id="purchasePrice"
                name="purchasePrice"
                type="number"
                step="0.01"
                defaultValue={domain?.purchasePrice || ""}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="purchaseDate">Purchase Date</Label>
              <Input
                id="purchaseDate"
                name="purchaseDate"
                type="date"
                defaultValue={domain?.purchaseDate?.split("T")[0] || ""}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="renewalDate">Renewal Date</Label>
              <Input
                id="renewalDate"
                name="renewalDate"
                type="date"
                defaultValue={domain?.renewalDate?.split("T")[0] || ""}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="renewalCost">Renewal Cost ($)</Label>
              <Input
                id="renewalCost"
                name="renewalCost"
                type="number"
                step="0.01"
                defaultValue={domain?.renewalCost || ""}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="status">Status</Label>
              <Select name="status" defaultValue={domain?.status || "ACTIVE"}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ACTIVE">Active</SelectItem>
                  <SelectItem value="LISTED">Listed</SelectItem>
                  <SelectItem value="SOLD">Sold</SelectItem>
                  <SelectItem value="EXPIRED">Expired</SelectItem>
                  <SelectItem value="PARKED">Parked</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="manualValuation">Manual Valuation ($)</Label>
              <Input
                id="manualValuation"
                name="manualValuation"
                type="number"
                step="0.01"
                defaultValue={domain?.manualValuation || ""}
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="notes">Notes</Label>
            <textarea
              id="notes"
              name="notes"
              className="flex min-h-[80px] w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
              defaultValue={domain?.notes || ""}
            />
          </div>
          {error && <p className="text-sm text-destructive">{error}</p>}
          <div className="flex gap-2">
            <Button type="submit" disabled={loading}>
              {loading ? "Saving..." : isEdit ? "Update Domain" : "Add Domain"}
            </Button>
            <Button type="button" variant="outline" onClick={() => router.back()}>
              Cancel
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
