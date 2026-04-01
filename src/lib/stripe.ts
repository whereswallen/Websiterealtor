import Stripe from "stripe";

let _stripe: Stripe | null = null;

function getStripe(): Stripe {
  if (!_stripe) {
    const key = process.env.STRIPE_SECRET_KEY;
    if (!key) throw new Error("STRIPE_SECRET_KEY not configured");
    _stripe = new Stripe(key, { apiVersion: "2026-03-25.dahlia" });
  }
  return _stripe;
}

/**
 * Create Stripe Connect onboarding link for a seller
 */
export async function createConnectOnboardingLink(
  accountId: string,
  returnUrl: string,
  refreshUrl: string
): Promise<string> {
  const link = await getStripe().accountLinks.create({
    account: accountId,
    return_url: returnUrl,
    refresh_url: refreshUrl,
    type: "account_onboarding",
  });
  return link.url;
}

/**
 * Create a Stripe Connect Express account for a seller
 */
export async function createConnectAccount(email: string): Promise<string> {
  const account = await getStripe().accounts.create({
    type: "express",
    email,
    capabilities: {
      transfers: { requested: true },
    },
  });
  return account.id;
}

/**
 * Create a PaymentIntent for a domain purchase with platform fee
 */
export async function createPurchasePaymentIntent(params: {
  amount: number; // in cents
  platformFeePercent: number;
  sellerStripeAccountId?: string;
  metadata: Record<string, string>;
}) {
  const feeAmount = Math.round(params.amount * (params.platformFeePercent / 100));

  const intentParams: Stripe.PaymentIntentCreateParams = {
    amount: params.amount,
    currency: "usd",
    metadata: params.metadata,
    capture_method: "manual", // hold payment until domain transfer confirmed
  };

  // For marketplace sales, use Connect transfer
  if (params.sellerStripeAccountId) {
    intentParams.transfer_data = {
      destination: params.sellerStripeAccountId,
    };
    intentParams.application_fee_amount = feeAmount;
  }

  return getStripe().paymentIntents.create(intentParams);
}

/**
 * Capture a held payment (after domain transfer confirmed)
 */
export async function capturePayment(paymentIntentId: string) {
  return getStripe().paymentIntents.capture(paymentIntentId);
}

/**
 * Refund a payment
 */
export async function refundPayment(paymentIntentId: string) {
  return getStripe().refunds.create({ payment_intent: paymentIntentId });
}

/**
 * Get platform fee percentage based on subscription tier
 */
export function getPlatformFeePercent(tier: string): number {
  const fees: Record<string, number> = {
    FREE: 10,
    STARTER: 8,
    PRO: 5,
    ENTERPRISE: 3,
  };
  return fees[tier] || 10;
}
