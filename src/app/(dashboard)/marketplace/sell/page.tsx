"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Tag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

interface PortfolioDomain {
  id: string;
  name: string;
  status: string;
  estimatedValue: string | number | null;
  manualValuation: string | number | null;
}

export default function SellDomainPage() {
  const router = useRouter();
  const [domains, setDomains] = useState<PortfolioDomain[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [selectedDomain, setSelectedDomain] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/domains?status=ACTIVE")
      .then((r) => r.json())
      .then((data) => setDomains(Array.isArray(data) ? data : []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitting(true);
    setError("");

    const formData = new FormData(e.currentTarget);
    const data = {
      domainId: selectedDomain,
      askingPrice: parseFloat(formData.get("askingPrice") as string),
      minOfferPrice: parseFloat(formData.get("minOfferPrice") as string) || undefined,
      description: formData.get("description") as string || undefined,
      category: formData.get("category") as string || undefined,
    };

    const res = await fetch("/api/marketplace/listings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });

    if (res.ok) {
      router.push("/marketplace/my-listings");
    } else {
      const result = await res.json();
      setError(result.error || "Failed to create listing");
    }
    setSubmitting(false);
  };

  const selectedDomainData = domains.find((d) => d.id === selectedDomain);
  const suggestedPrice = selectedDomainData
    ? Number(selectedDomainData.manualValuation || selectedDomainData.estimatedValue || 0)
    : 0;

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-3xl font-bold flex items-center gap-2">
          <Tag className="h-8 w-8 text-primary" /> Sell a Domain
        </h1>
        <p className="text-muted-foreground mt-1">List a domain from your portfolio on the marketplace</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Create Listing</CardTitle>
          <CardDescription>Choose a domain and set your price</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label>Select Domain</Label>
              <Select value={selectedDomain} onValueChange={setSelectedDomain} required>
                <SelectTrigger>
                  <SelectValue placeholder="Choose from your portfolio" />
                </SelectTrigger>
                <SelectContent>
                  {domains.filter((d) => d.status === "ACTIVE").map((d) => (
                    <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="askingPrice">Asking Price ($)</Label>
                <Input
                  name="askingPrice"
                  type="number"
                  step="0.01"
                  placeholder={suggestedPrice > 0 ? `Suggested: $${suggestedPrice}` : ""}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="minOfferPrice">Min Offer ($)</Label>
                <Input name="minOfferPrice" type="number" step="0.01" placeholder="Optional" />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="category">Category</Label>
              <Select name="category">
                <SelectTrigger><SelectValue placeholder="Select category" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="geo">Geographic</SelectItem>
                  <SelectItem value="keyword">Keyword</SelectItem>
                  <SelectItem value="brandable">Brandable</SelectItem>
                  <SelectItem value="short">Short/Premium</SelectItem>
                  <SelectItem value="industry">Industry</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <textarea
                name="description"
                className="flex min-h-[100px] w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                placeholder="Why is this domain valuable? Target buyer audience, SEO potential, etc."
              />
            </div>

            {error && <p className="text-sm text-destructive">{error}</p>}

            <Button type="submit" className="w-full" disabled={submitting || !selectedDomain}>
              {submitting ? "Creating..." : "List for Sale"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
