"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, Edit, Trash2 } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusBadge } from "@/components/domains/status-badge";
import { DomainForm } from "@/components/domains/domain-form";
import { formatCurrency, formatDate } from "@/lib/utils";
import type { DomainWithRelations } from "@/types";

export default function DomainDetailPage() {
  const params = useParams();
  const router = useRouter();
  const [domain, setDomain] = useState<DomainWithRelations | null>(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);

  useEffect(() => {
    async function load() {
      const res = await fetch(`/api/domains/${params.id}`);
      if (res.ok) {
        setDomain(await res.json());
      }
      setLoading(false);
    }
    load();
  }, [params.id]);

  const handleDelete = async () => {
    if (!confirm("Are you sure?")) return;
    const res = await fetch(`/api/domains/${params.id}`, { method: "DELETE" });
    if (res.ok) router.push("/domains");
  };

  if (loading) {
    return <div className="h-64 animate-pulse rounded-xl bg-muted" />;
  }

  if (!domain) {
    return <p className="text-muted-foreground">Domain not found.</p>;
  }

  if (editing) {
    return (
      <div className="space-y-6">
        <Button variant="ghost" onClick={() => setEditing(false)}>
          <ArrowLeft className="mr-2 h-4 w-4" /> Back
        </Button>
        <DomainForm
          domain={{
            id: domain.id,
            name: domain.name,
            registrar: domain.registrar,
            purchasePrice: Number(domain.purchasePrice),
            purchaseDate: domain.purchaseDate ? new Date(domain.purchaseDate).toISOString() : null,
            renewalDate: domain.renewalDate ? new Date(domain.renewalDate).toISOString() : null,
            renewalCost: domain.renewalCost ? Number(domain.renewalCost) : null,
            status: domain.status,
            manualValuation: domain.manualValuation ? Number(domain.manualValuation) : null,
            notes: domain.notes,
          }}
        />
      </div>
    );
  }

  const totalCost =
    domain.transactions
      ?.filter((t) => t.type !== "SALE")
      .reduce((sum, t) => sum + Number(t.amount), 0) || 0;
  const totalRevenue =
    domain.transactions
      ?.filter((t) => t.type === "SALE")
      .reduce((sum, t) => sum + Number(t.amount), 0) || 0;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" asChild>
            <Link href="/domains">
              <ArrowLeft className="h-4 w-4" />
            </Link>
          </Button>
          <div>
            <h1 className="text-3xl font-bold">{domain.name}</h1>
            <StatusBadge status={domain.status} />
          </div>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setEditing(true)}>
            <Edit className="mr-2 h-4 w-4" /> Edit
          </Button>
          <Button variant="destructive" onClick={handleDelete}>
            <Trash2 className="mr-2 h-4 w-4" /> Delete
          </Button>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium text-muted-foreground">Purchase Price</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCurrency(Number(domain.purchasePrice))}</div>
            {domain.purchaseDate && (
              <p className="text-xs text-muted-foreground">
                Purchased {formatDate(domain.purchaseDate)}
              </p>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium text-muted-foreground">Estimated Value</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {domain.manualValuation || domain.estimatedValue
                ? formatCurrency(Number(domain.manualValuation || domain.estimatedValue))
                : "Not valued"}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium text-muted-foreground">Net P&L</CardTitle>
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-bold ${totalRevenue - totalCost >= 0 ? "text-emerald-500" : "text-red-500"}`}>
              {formatCurrency(totalRevenue - totalCost)}
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Registrar</span>
              <span>{domain.registrar || "-"}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">TLD</span>
              <span>{domain.tld}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Renewal Date</span>
              <span>{domain.renewalDate ? formatDate(domain.renewalDate) : "-"}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Renewal Cost</span>
              <span>{domain.renewalCost ? formatCurrency(Number(domain.renewalCost)) : "-"}</span>
            </div>
            {domain.notes && (
              <div className="pt-2 border-t">
                <p className="text-sm text-muted-foreground">Notes</p>
                <p className="text-sm mt-1">{domain.notes}</p>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Transaction History</CardTitle>
          </CardHeader>
          <CardContent>
            {!domain.transactions?.length ? (
              <p className="text-sm text-muted-foreground">No transactions recorded</p>
            ) : (
              <div className="space-y-3">
                {domain.transactions.map((t) => (
                  <div key={t.id} className="flex items-center justify-between text-sm">
                    <div>
                      <span className="font-medium">{t.type}</span>
                      {t.description && (
                        <span className="text-muted-foreground"> - {t.description}</span>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <span>{formatCurrency(Number(t.amount))}</span>
                      <span className="text-xs text-muted-foreground">{formatDate(t.date)}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
