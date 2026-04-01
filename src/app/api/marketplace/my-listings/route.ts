import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const listings = await db.domainListing.findMany({
    where: { userId: session.user.id },
    include: {
      _count: { select: { offers: true } },
      offers: {
        where: { status: "PENDING" },
        orderBy: { amount: "desc" },
        take: 3,
        select: { id: true, amount: true, createdAt: true, buyer: { select: { name: true } } },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json(listings);
}
