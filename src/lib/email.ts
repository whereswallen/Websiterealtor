import { Resend } from "resend";

let _resend: Resend | null = null;

function getResend(): Resend {
  if (!_resend) {
    const key = process.env.RESEND_API_KEY;
    if (!key) throw new Error("RESEND_API_KEY not configured");
    _resend = new Resend(key);
  }
  return _resend;
}

const FROM = process.env.EMAIL_FROM || "DomainFolio <noreply@domainfolio.com>";

export interface EmailResult {
  success: boolean;
  id?: string;
  error?: string;
}

export async function sendEmail(params: {
  to: string;
  subject: string;
  html: string;
}): Promise<EmailResult> {
  try {
    const resend = getResend();
    const result = await resend.emails.send({
      from: FROM,
      to: params.to,
      subject: params.subject,
      html: params.html,
    });
    return { success: true, id: result.data?.id };
  } catch (error) {
    console.error("Email send failed:", error);
    return { success: false, error: String(error) };
  }
}

// ─── Email Templates ────────────────────────────────────────

function baseTemplate(content: string): string {
  return `
    <!DOCTYPE html>
    <html>
    <head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
    <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #f4f4f5; margin: 0; padding: 0;">
      <div style="max-width: 560px; margin: 40px auto; background: white; border-radius: 12px; overflow: hidden; box-shadow: 0 1px 3px rgba(0,0,0,0.1);">
        <div style="background: #1e1b4b; padding: 24px 32px;">
          <span style="color: white; font-size: 20px; font-weight: bold;">DomainFolio</span>
        </div>
        <div style="padding: 32px;">
          ${content}
        </div>
        <div style="padding: 16px 32px; background: #f9fafb; border-top: 1px solid #e5e7eb; text-align: center;">
          <span style="color: #9ca3af; font-size: 12px;">DomainFolio — Domain Investment Platform</span>
        </div>
      </div>
    </body>
    </html>
  `;
}

export function renewalReminderEmail(domains: Array<{ name: string; renewalDate: string; renewalCost: number | null }>): {
  subject: string;
  html: string;
} {
  const domainRows = domains.map((d) => `
    <tr>
      <td style="padding: 8px 0; border-bottom: 1px solid #f3f4f6; font-weight: 500;">${d.name}</td>
      <td style="padding: 8px 0; border-bottom: 1px solid #f3f4f6; text-align: right;">${new Date(d.renewalDate).toLocaleDateString()}</td>
      <td style="padding: 8px 0; border-bottom: 1px solid #f3f4f6; text-align: right;">${d.renewalCost ? `$${d.renewalCost}` : "-"}</td>
    </tr>
  `).join("");

  return {
    subject: `Renewal Reminder: ${domains.length} domain${domains.length > 1 ? "s" : ""} expiring soon`,
    html: baseTemplate(`
      <h2 style="margin: 0 0 16px; font-size: 20px;">Domain Renewal Reminder</h2>
      <p style="color: #6b7280; margin: 0 0 24px;">
        The following domain${domains.length > 1 ? "s are" : " is"} due for renewal:
      </p>
      <table style="width: 100%; border-collapse: collapse; font-size: 14px;">
        <thead>
          <tr style="border-bottom: 2px solid #e5e7eb;">
            <th style="text-align: left; padding: 8px 0; font-size: 12px; color: #9ca3af;">Domain</th>
            <th style="text-align: right; padding: 8px 0; font-size: 12px; color: #9ca3af;">Renewal Date</th>
            <th style="text-align: right; padding: 8px 0; font-size: 12px; color: #9ca3af;">Cost</th>
          </tr>
        </thead>
        <tbody>${domainRows}</tbody>
      </table>
      <div style="margin-top: 24px; text-align: center;">
        <a href="${process.env.NEXTAUTH_URL}/domains" style="display: inline-block; background: #4f46e5; color: white; padding: 12px 24px; border-radius: 8px; text-decoration: none; font-weight: 500;">
          Manage Domains
        </a>
      </div>
    `),
  };
}

export function offerReceivedEmail(params: {
  domainName: string;
  offerAmount: number;
  buyerName: string;
  listingId: string;
}): { subject: string; html: string } {
  return {
    subject: `New offer on ${params.domainName}: $${params.offerAmount}`,
    html: baseTemplate(`
      <h2 style="margin: 0 0 16px; font-size: 20px;">New Offer Received</h2>
      <p style="color: #6b7280; margin: 0 0 24px;">
        You received an offer on <strong>${params.domainName}</strong>:
      </p>
      <div style="background: #f9fafb; border-radius: 8px; padding: 20px; text-align: center; margin-bottom: 24px;">
        <div style="font-size: 32px; font-weight: bold; color: #4f46e5;">$${params.offerAmount.toLocaleString()}</div>
        <div style="color: #6b7280; margin-top: 4px;">from ${params.buyerName}</div>
      </div>
      <div style="text-align: center;">
        <a href="${process.env.NEXTAUTH_URL}/marketplace/my-listings" style="display: inline-block; background: #4f46e5; color: white; padding: 12px 24px; border-radius: 8px; text-decoration: none; font-weight: 500;">
          Review Offer
        </a>
      </div>
    `),
  };
}

export function alertMatchEmail(params: {
  alertName: string;
  matches: Array<{ name: string; source: string; price?: number }>;
}): { subject: string; html: string } {
  const matchRows = params.matches.slice(0, 10).map((m) => `
    <tr>
      <td style="padding: 8px 0; border-bottom: 1px solid #f3f4f6; font-weight: 500;">${m.name}</td>
      <td style="padding: 8px 0; border-bottom: 1px solid #f3f4f6;">${m.source}</td>
      <td style="padding: 8px 0; border-bottom: 1px solid #f3f4f6; text-align: right;">${m.price ? `$${m.price}` : "-"}</td>
    </tr>
  `).join("");

  return {
    subject: `Alert "${params.alertName}": ${params.matches.length} domain${params.matches.length > 1 ? "s" : ""} matched`,
    html: baseTemplate(`
      <h2 style="margin: 0 0 16px; font-size: 20px;">Alert: ${params.alertName}</h2>
      <p style="color: #6b7280; margin: 0 0 24px;">
        ${params.matches.length} new domain${params.matches.length > 1 ? "s match" : " matches"} your criteria:
      </p>
      <table style="width: 100%; border-collapse: collapse; font-size: 14px;">
        <thead>
          <tr style="border-bottom: 2px solid #e5e7eb;">
            <th style="text-align: left; padding: 8px 0; font-size: 12px; color: #9ca3af;">Domain</th>
            <th style="text-align: left; padding: 8px 0; font-size: 12px; color: #9ca3af;">Source</th>
            <th style="text-align: right; padding: 8px 0; font-size: 12px; color: #9ca3af;">Price</th>
          </tr>
        </thead>
        <tbody>${matchRows}</tbody>
      </table>
      <div style="margin-top: 24px; text-align: center;">
        <a href="${process.env.NEXTAUTH_URL}/discover" style="display: inline-block; background: #4f46e5; color: white; padding: 12px 24px; border-radius: 8px; text-decoration: none; font-weight: 500;">
          View Domains
        </a>
      </div>
    `),
  };
}

export function offerAcceptedEmail(params: {
  domainName: string;
  amount: number;
}): { subject: string; html: string } {
  return {
    subject: `Your offer on ${params.domainName} was accepted!`,
    html: baseTemplate(`
      <h2 style="margin: 0 0 16px; font-size: 20px;">Offer Accepted!</h2>
      <p style="color: #6b7280; margin: 0 0 24px;">
        Great news — your offer of <strong>$${params.amount.toLocaleString()}</strong> on
        <strong>${params.domainName}</strong> has been accepted.
      </p>
      <div style="text-align: center;">
        <a href="${process.env.NEXTAUTH_URL}/purchase/history" style="display: inline-block; background: #4f46e5; color: white; padding: 12px 24px; border-radius: 8px; text-decoration: none; font-weight: 500;">
          Complete Purchase
        </a>
      </div>
    `),
  };
}

export function tbrResultsEmail(params: {
  strongBuy: number;
  buy: number;
  topDomains: Array<{ name: string; aiScore: number; estimatedValue: number }>;
}): { subject: string; html: string } {
  const domainRows = params.topDomains.slice(0, 5).map((d) => `
    <tr>
      <td style="padding: 8px 0; border-bottom: 1px solid #f3f4f6; font-weight: 500;">${d.name}</td>
      <td style="padding: 8px 0; border-bottom: 1px solid #f3f4f6; text-align: center; color: #10b981; font-weight: bold;">${d.aiScore}/100</td>
      <td style="padding: 8px 0; border-bottom: 1px solid #f3f4f6; text-align: right;">$${d.estimatedValue.toLocaleString()}</td>
    </tr>
  `).join("");

  return {
    subject: `TBR Alert: ${params.strongBuy} Strong Buys found`,
    html: baseTemplate(`
      <h2 style="margin: 0 0 16px; font-size: 20px;">TBR List Results</h2>
      <p style="color: #6b7280; margin: 0 0 24px;">
        Today's TBR list has been scored. Found <strong style="color: #10b981;">${params.strongBuy} Strong Buy</strong>
        and <strong style="color: #3b82f6;">${params.buy} Buy</strong> recommendations.
      </p>
      <table style="width: 100%; border-collapse: collapse; font-size: 14px;">
        <thead>
          <tr style="border-bottom: 2px solid #e5e7eb;">
            <th style="text-align: left; padding: 8px 0; font-size: 12px; color: #9ca3af;">Domain</th>
            <th style="text-align: center; padding: 8px 0; font-size: 12px; color: #9ca3af;">AI Score</th>
            <th style="text-align: right; padding: 8px 0; font-size: 12px; color: #9ca3af;">Est. Value</th>
          </tr>
        </thead>
        <tbody>${domainRows}</tbody>
      </table>
      <div style="margin-top: 24px; text-align: center;">
        <a href="${process.env.NEXTAUTH_URL}/tbr" style="display: inline-block; background: #4f46e5; color: white; padding: 12px 24px; border-radius: 8px; text-decoration: none; font-weight: 500;">
          View Full Results
        </a>
      </div>
    `),
  };
}
