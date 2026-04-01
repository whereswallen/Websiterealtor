import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { getRegistrar } from "@/lib/registrar";
import { extractTld } from "@/lib/utils";

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { domain, registrar: registrarName, years = 1 } = await req.json();

  if (!domain || !registrarName) {
    return NextResponse.json({ error: "Domain and registrar required" }, { status: 400 });
  }

  // Get registrar credentials
  const account = await db.registrarAccount.findFirst({
    where: { userId: session.user.id, registrar: registrarName, isActive: true },
  });

  if (!account) {
    return NextResponse.json({ error: "Registrar account not connected" }, { status: 400 });
  }

  // Track usage
  await db.usageRecord.create({
    data: { userId: session.user.id, feature: "domain_purchase" },
  });

  // Create purchase order
  const tld = extractTld(domain);
  const purchaseOrder = await db.purchaseOrder.create({
    data: {
      buyerId: session.user.id,
      type: "REGISTRATION",
      domainName: domain,
      tld,
      amount: 15, // Will be updated with actual price
      registrar: registrarName,
      status: "PENDING",
    },
  });

  // Attempt registration
  const registrar = getRegistrar(registrarName, {
    apiKey: account.apiKey,
    apiSecret: account.apiSecret || undefined,
  });

  const result = await registrar.registerDomain(domain, years);

  if (result.success) {
    // Update purchase order
    await db.purchaseOrder.update({
      where: { id: purchaseOrder.id },
      data: {
        status: "COMPLETED",
        registrarOrderId: result.orderId,
        completedAt: new Date(),
      },
    });

    // Add to portfolio
    const newDomain = await db.domain.create({
      data: {
        userId: session.user.id,
        name: domain.toLowerCase(),
        tld,
        registrar: registrarName,
        purchaseDate: new Date(),
        status: "ACTIVE",
      },
    });

    return NextResponse.json({
      success: true,
      purchaseOrderId: purchaseOrder.id,
      domainId: newDomain.id,
    });
  } else {
    await db.purchaseOrder.update({
      where: { id: purchaseOrder.id },
      data: { status: "FAILED" },
    });

    return NextResponse.json(
      { success: false, error: result.error },
      { status: 400 }
    );
  }
}
