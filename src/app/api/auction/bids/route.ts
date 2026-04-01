import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { z } from "zod/v4";

const createBidSchema = z.object({
  domainName: z.string(),
  platform: z.enum(["GODADDY", "NAMEJET", "CIRA_TBR", "DROPCATCH"]),
  maxBid: z.number().min(1),
  auctionEndDate: z.string().optional(),
  externalAuctionId: z.string().optional(),
});

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const bids = await db.auctionBid.findMany({
    where: { userId: session.user.id },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json(bids);
}

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const data = createBidSchema.parse(body);

    const tld = `.${data.domainName.split(".").slice(1).join(".")}`;

    await db.usageRecord.create({
      data: { userId: session.user.id, feature: "auction_bid" },
    });

    const bid = await db.auctionBid.create({
      data: {
        userId: session.user.id,
        domainName: data.domainName,
        tld,
        platform: data.platform,
        maxBid: data.maxBid,
        auctionEndDate: data.auctionEndDate ? new Date(data.auctionEndDate) : null,
        externalAuctionId: data.externalAuctionId,
      },
    });

    return NextResponse.json(bid, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: "Invalid input" }, { status: 400 });
    }
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
