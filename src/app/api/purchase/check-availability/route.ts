import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { checkAvailabilityMulti } from "@/lib/registrar";

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { domain } = await req.json();
  if (!domain) {
    return NextResponse.json({ error: "Domain required" }, { status: 400 });
  }

  // Get user's connected registrar accounts
  const accounts = await db.registrarAccount.findMany({
    where: { userId: session.user.id, isActive: true },
  });

  const configs = accounts.map((a) => ({
    name: a.registrar,
    config: { apiKey: a.apiKey, apiSecret: a.apiSecret || undefined },
  }));

  // If no registrar accounts, return basic check
  if (configs.length === 0) {
    return NextResponse.json({
      domain,
      results: [{
        domain,
        available: null,
        registrar: "none",
        message: "Connect a registrar account in Settings to check availability",
      }],
    });
  }

  const results = await checkAvailabilityMulti(domain, configs);

  return NextResponse.json({ domain, results });
}
