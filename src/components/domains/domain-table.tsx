"use client";

import Link from "next/link";
import { MoreHorizontal, ExternalLink, Trash2, Edit } from "lucide-react";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/domains/status-badge";
import { formatCurrency, formatDate } from "@/lib/utils";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface DomainRow {
  id: string;
  name: string;
  tld: string;
  registrar: string | null;
  purchasePrice: string | number;
  status: string;
  estimatedValue: string | number | null;
  manualValuation: string | number | null;
  renewalDate: string | null;
}

interface DomainTableProps {
  domains: DomainRow[];
  onDelete: (id: string) => void;
}

export function DomainTable({ domains, onDelete }: DomainTableProps) {
  return (
    <div className="rounded-md border">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b bg-muted/50">
              <th className="px-4 py-3 text-left font-medium">Domain</th>
              <th className="px-4 py-3 text-left font-medium">Status</th>
              <th className="px-4 py-3 text-left font-medium">Registrar</th>
              <th className="px-4 py-3 text-right font-medium">Cost</th>
              <th className="px-4 py-3 text-right font-medium">Value</th>
              <th className="px-4 py-3 text-left font-medium">Renewal</th>
              <th className="px-4 py-3 text-right font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {domains.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-muted-foreground">
                  No domains yet. Add your first domain to get started.
                </td>
              </tr>
            ) : (
              domains.map((domain) => (
                <tr key={domain.id} className="border-b transition-colors hover:bg-muted/50">
                  <td className="px-4 py-3">
                    <Link href={`/domains/${domain.id}`} className="font-medium text-primary hover:underline">
                      {domain.name}
                    </Link>
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={domain.status} />
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {domain.registrar || "-"}
                  </td>
                  <td className="px-4 py-3 text-right">
                    {formatCurrency(Number(domain.purchasePrice))}
                  </td>
                  <td className="px-4 py-3 text-right">
                    {domain.manualValuation || domain.estimatedValue
                      ? formatCurrency(Number(domain.manualValuation || domain.estimatedValue))
                      : "-"}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {domain.renewalDate ? formatDate(domain.renewalDate) : "-"}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-8 w-8">
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem asChild>
                          <Link href={`/domains/${domain.id}`}>
                            <ExternalLink className="mr-2 h-4 w-4" /> View
                          </Link>
                        </DropdownMenuItem>
                        <DropdownMenuItem asChild>
                          <Link href={`/domains/${domain.id}?edit=true`}>
                            <Edit className="mr-2 h-4 w-4" /> Edit
                          </Link>
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          className="text-destructive"
                          onClick={() => onDelete(domain.id)}
                        >
                          <Trash2 className="mr-2 h-4 w-4" /> Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
