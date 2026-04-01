import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { generateOutreachEmail } from "@/lib/outbound-matching";

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { domain, prospect, tone = "professional", campaignId } = await req.json();

  if (!domain || !prospect) {
    return NextResponse.json({ error: "Domain and prospect required" }, { status: 400 });
  }

  await db.usageRecord.create({
    data: { userId: session.user.id, feature: "outreach" },
  });

  const email = generateOutreachEmail(domain, prospect, tone);

  // Save as draft message if campaign provided
  if (campaignId && prospect.id) {
    await db.outreachMessage.create({
      data: {
        campaignId,
        prospectId: prospect.id,
        subject: email.subject,
        body: email.body,
        status: "DRAFT",
        generatedBy: "ai",
      },
    });
  }

  return NextResponse.json(email);
}
