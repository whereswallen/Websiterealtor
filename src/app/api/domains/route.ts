import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { z } from "zod/v4";
import { extractTld } from "@/lib/utils";

const createDomainSchema = z.object({
  name: z.string().min(1),
  registrar: z.string().optional(),
  purchasePrice: z.number().min(0).default(0),
  purchaseDate: z.string().optional(),
  renewalDate: z.string().optional(),
  renewalCost: z.number().optional(),
  status: z.enum(["ACTIVE", "LISTED", "SOLD", "EXPIRED", "PARKED"]).default("ACTIVE"),
  notes: z.string().optional(),
});

export async function GET(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status");
  const search = searchParams.get("search");
  const sortBy = searchParams.get("sortBy") || "createdAt";
  const sortOrder = searchParams.get("sortOrder") || "desc";

  const where: Record<string, unknown> = { userId: session.user.id };
  if (status) where.status = status;
  if (search) where.name = { contains: search, mode: "insensitive" };

  const domains = await db.domain.findMany({
    where,
    orderBy: { [sortBy]: sortOrder },
    include: {
      _count: { select: { transactions: true } },
    },
  });

  return NextResponse.json(domains);
}

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const data = createDomainSchema.parse(body);
    const tld = extractTld(data.name);

    const domain = await db.domain.create({
      data: {
        userId: session.user.id,
        name: data.name.toLowerCase(),
        tld,
        registrar: data.registrar,
        purchasePrice: data.purchasePrice,
        purchaseDate: data.purchaseDate ? new Date(data.purchaseDate) : null,
        renewalDate: data.renewalDate ? new Date(data.renewalDate) : null,
        renewalCost: data.renewalCost,
        status: data.status,
        notes: data.notes,
      },
    });

    return NextResponse.json(domain, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: "Invalid input" }, { status: 400 });
    }
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
