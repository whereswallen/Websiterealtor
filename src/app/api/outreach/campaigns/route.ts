import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const campaigns = await db.outreachCampaign.findMany({
    where: { userId: session.user.id },
    include: {
      _count: { select: { messages: true } },
      messages: {
        select: { status: true },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  const result = campaigns.map((c) => ({
    id: c.id,
    domainName: c.domainName,
    name: c.name,
    description: c.description,
    isActive: c.isActive,
    createdAt: c.createdAt,
    stats: {
      total: c._count.messages,
      sent: c.messages.filter((m) => m.status !== "DRAFT").length,
      opened: c.messages.filter((m) => m.status === "OPENED" || m.status === "REPLIED" || m.status === "CONVERTED").length,
      replied: c.messages.filter((m) => m.status === "REPLIED" || m.status === "CONVERTED").length,
      converted: c.messages.filter((m) => m.status === "CONVERTED").length,
    },
  }));

  return NextResponse.json(result);
}

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { domainName, name, description } = await req.json();

  const campaign = await db.outreachCampaign.create({
    data: {
      userId: session.user.id,
      domainName,
      name: name || `Campaign for ${domainName}`,
      description,
    },
  });

  return NextResponse.json(campaign, { status: 201 });
}
