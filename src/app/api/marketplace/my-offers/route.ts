import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const offers = await db.offer.findMany({
    where: { buyerId: session.user.id },
    include: {
      listing: {
        select: { id: true, name: true, tld: true, askingPrice: true, isActive: true },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json(offers);
}
