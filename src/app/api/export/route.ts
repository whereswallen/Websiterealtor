import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";

export async function GET(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const type = searchParams.get("type") || "portfolio"; // portfolio, transactions, tax
  const format = searchParams.get("format") || "csv"; // csv
  const year = searchParams.get("year");

  if (type === "portfolio") {
    const domains = await db.domain.findMany({
      where: { userId: session.user.id },
      orderBy: { name: "asc" },
    });

    const headers = ["Domain", "TLD", "Status", "Registrar", "Purchase Price", "Purchase Date", "Renewal Date", "Renewal Cost", "Estimated Value", "Manual Valuation", "Notes"];
    const rows = domains.map((d) => [
      d.name,
      d.tld,
      d.status,
      d.registrar || "",
      Number(d.purchasePrice),
      d.purchaseDate?.toISOString().split("T")[0] || "",
      d.renewalDate?.toISOString().split("T")[0] || "",
      d.renewalCost ? Number(d.renewalCost) : "",
      d.estimatedValue ? Number(d.estimatedValue) : "",
      d.manualValuation ? Number(d.manualValuation) : "",
      (d.notes || "").replace(/,/g, ";"),
    ]);

    const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");

    return new NextResponse(csv, {
      headers: {
        "Content-Type": "text/csv",
        "Content-Disposition": `attachment; filename="domainfolio-portfolio-${new Date().toISOString().split("T")[0]}.csv"`,
      },
    });
  }

  if (type === "transactions" || type === "tax") {
    const where: Record<string, unknown> = { userId: session.user.id };
    if (year) {
      where.date = {
        gte: new Date(`${year}-01-01`),
        lte: new Date(`${year}-12-31`),
      };
    }

    const transactions = await db.transaction.findMany({
      where,
      orderBy: { date: "asc" },
      include: { domain: { select: { name: true } } },
    });

    const headers = type === "tax"
      ? ["Date", "Type", "Domain", "Amount", "Description", "Buyer Info", "Tax Category"]
      : ["Date", "Type", "Domain", "Amount", "Description", "Buyer Info"];

    const rows = transactions.map((t) => {
      const base = [
        t.date.toISOString().split("T")[0],
        t.type,
        t.domain?.name || "",
        Number(t.amount),
        (t.description || "").replace(/,/g, ";"),
        (t.buyerInfo || "").replace(/,/g, ";"),
      ];
      if (type === "tax") {
        const taxCategory = t.type === "SALE" ? "Income - Domain Sales" :
          t.type === "PURCHASE" || t.type === "REGISTRATION" ? "Expense - Domain Acquisition" :
          t.type === "RENEWAL" ? "Expense - Domain Renewal" :
          t.type === "MARKETING" ? "Expense - Marketing" : "Expense - Other";
        base.push(taxCategory);
      }
      return base;
    });

    // Add summary for tax export
    let csvContent = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");

    if (type === "tax") {
      const revenue = transactions.filter((t) => t.type === "SALE").reduce((s, t) => s + Number(t.amount), 0);
      const expenses = transactions.filter((t) => t.type !== "SALE").reduce((s, t) => s + Number(t.amount), 0);
      csvContent += `\n\nSummary\nTotal Revenue,$${revenue}\nTotal Expenses,$${expenses}\nNet Profit,$${revenue - expenses}`;
    }

    return new NextResponse(csvContent, {
      headers: {
        "Content-Type": "text/csv",
        "Content-Disposition": `attachment; filename="domainfolio-${type}-${year || "all"}-${new Date().toISOString().split("T")[0]}.csv"`,
      },
    });
  }

  return NextResponse.json({ error: "Invalid type" }, { status: 400 });
}
