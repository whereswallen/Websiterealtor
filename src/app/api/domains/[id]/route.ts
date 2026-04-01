import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { z } from "zod/v4";

const updateDomainSchema = z.object({
  name: z.string().min(1).optional(),
  registrar: z.string().optional(),
  purchasePrice: z.number().min(0).optional(),
  purchaseDate: z.string().optional(),
  renewalDate: z.string().optional(),
  renewalCost: z.number().optional(),
  status: z.enum(["ACTIVE", "LISTED", "SOLD", "EXPIRED", "PARKED"]).optional(),
  manualValuation: z.number().optional(),
  notes: z.string().optional(),
});

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;

  const domain = await db.domain.findFirst({
    where: { id, userId: session.user.id },
    include: {
      transactions: { orderBy: { date: "desc" } },
      valuationHistory: { orderBy: { recordedAt: "desc" }, take: 20 },
    },
  });

  if (!domain) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  return NextResponse.json(domain);
}

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;

  try {
    const body = await req.json();
    const data = updateDomainSchema.parse(body);

    const existing = await db.domain.findFirst({
      where: { id, userId: session.user.id },
    });

    if (!existing) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    const updateData: Record<string, unknown> = {};
    if (data.name !== undefined) updateData.name = data.name.toLowerCase();
    if (data.registrar !== undefined) updateData.registrar = data.registrar;
    if (data.purchasePrice !== undefined) updateData.purchasePrice = data.purchasePrice;
    if (data.purchaseDate !== undefined) updateData.purchaseDate = new Date(data.purchaseDate);
    if (data.renewalDate !== undefined) updateData.renewalDate = new Date(data.renewalDate);
    if (data.renewalCost !== undefined) updateData.renewalCost = data.renewalCost;
    if (data.status !== undefined) updateData.status = data.status;
    if (data.manualValuation !== undefined) updateData.manualValuation = data.manualValuation;
    if (data.notes !== undefined) updateData.notes = data.notes;

    const domain = await db.domain.update({
      where: { id },
      data: updateData,
    });

    // Record valuation history if manual valuation changed
    if (data.manualValuation !== undefined) {
      await db.valuationHistory.create({
        data: {
          domainId: id,
          value: data.manualValuation,
          source: "MANUAL",
        },
      });
    }

    return NextResponse.json(domain);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: "Invalid input" }, { status: 400 });
    }
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;

  const existing = await db.domain.findFirst({
    where: { id, userId: session.user.id },
  });

  if (!existing) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  await db.domain.delete({ where: { id } });
  return NextResponse.json({ message: "Deleted" });
}
