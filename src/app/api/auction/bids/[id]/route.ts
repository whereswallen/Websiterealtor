import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const body = await req.json();

  const bid = await db.auctionBid.findFirst({
    where: { id, userId: session.user.id },
  });

  if (!bid) {
    return NextResponse.json({ error: "Bid not found" }, { status: 404 });
  }

  if (body.action === "cancel") {
    await db.auctionBid.update({
      where: { id },
      data: { status: "CANCELLED" },
    });
    return NextResponse.json({ message: "Bid cancelled" });
  }

  if (body.maxBid) {
    await db.auctionBid.update({
      where: { id },
      data: { maxBid: body.maxBid },
    });
    return NextResponse.json({ message: "Bid updated" });
  }

  return NextResponse.json({ error: "Invalid request" }, { status: 400 });
}
