import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { z } from "zod/v4";

const createTransactionSchema = z.object({
  domainId: z.string().optional(),
  type: z.enum(["REGISTRATION", "RENEWAL", "PURCHASE", "SALE", "MARKETING", "OTHER"]),
  amount: z.number().min(0),
  date: z.string(),
  description: z.string().optional(),
  buyerInfo: z.string().optional(),
});

export async function GET(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const type = searchParams.get("type");
  const from = searchParams.get("from");
  const to = searchParams.get("to");

  const where: Record<string, unknown> = { userId: session.user.id };
  if (type) where.type = type;
  if (from || to) {
    where.date = {};
    if (from) (where.date as Record<string, unknown>).gte = new Date(from);
    if (to) (where.date as Record<string, unknown>).lte = new Date(to);
  }

  const transactions = await db.transaction.findMany({
    where,
    orderBy: { date: "desc" },
    include: { domain: { select: { id: true, name: true } } },
  });

  return NextResponse.json(transactions);
}

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const data = createTransactionSchema.parse(body);

    const transaction = await db.transaction.create({
      data: {
        userId: session.user.id,
        domainId: data.domainId || null,
        type: data.type,
        amount: data.amount,
        date: new Date(data.date),
        description: data.description,
        buyerInfo: data.buyerInfo,
      },
    });

    // If it's a sale, update domain status
    if (data.type === "SALE" && data.domainId) {
      await db.domain.update({
        where: { id: data.domainId },
        data: { status: "SOLD" },
      });
    }

    return NextResponse.json(transaction, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: "Invalid input" }, { status: 400 });
    }
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
