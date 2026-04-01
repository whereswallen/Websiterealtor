import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { sendEmail, renewalReminderEmail } from "@/lib/email";
import { addDays } from "date-fns";

export async function POST() {
  // This can be called by a cron job or manually
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const now = new Date();
  const thirtyDays = addDays(now, 30);

  // Get domains expiring within 30 days for this user
  const domains = await db.domain.findMany({
    where: {
      userId: session.user.id,
      status: "ACTIVE",
      renewalDate: { gte: now, lte: thirtyDays },
    },
    orderBy: { renewalDate: "asc" },
  });

  if (domains.length === 0) {
    return NextResponse.json({ sent: false, reason: "No upcoming renewals" });
  }

  const user = await db.user.findUnique({ where: { id: session.user.id } });
  if (!user?.email) {
    return NextResponse.json({ error: "No email on file" }, { status: 400 });
  }

  const email = renewalReminderEmail(
    domains.map((d) => ({
      name: d.name,
      renewalDate: d.renewalDate!.toISOString(),
      renewalCost: d.renewalCost ? Number(d.renewalCost) : null,
    }))
  );

  const result = await sendEmail({ to: user.email, ...email });

  return NextResponse.json({ sent: result.success, domainsCount: domains.length });
}
