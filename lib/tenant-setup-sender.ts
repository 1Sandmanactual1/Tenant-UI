import { Property, Tenant } from "@prisma/client";
import { Resend } from "resend";
import twilio from "twilio";
import { normalizePhoneNumber } from "@/lib/phone";

type TenantWithProperty = Tenant & {
  currentProperty: Property | null;
};

export type TenantSetupSendResult = {
  channel: "email" | "sms";
  detail: string;
  status: "sent" | "skipped" | "failed" | "failed_config_missing";
};

function toE164US(phoneNumber: string) {
  const normalized = normalizePhoneNumber(phoneNumber);

  if (normalized.length === 10) return `+1${normalized}`;
  if (normalized.length === 11 && normalized.startsWith("1")) return `+${normalized}`;

  return phoneNumber;
}

export async function sendTenantSetupEmail(tenant: TenantWithProperty, setupUrl: string): Promise<TenantSetupSendResult> {
  if (!tenant.email) {
    return { channel: "email", status: "skipped", detail: "Email skipped: tenant email is missing." };
  }

  if (!process.env.RESEND_API_KEY || !process.env.FROM_EMAIL) {
    return { channel: "email", status: "failed_config_missing", detail: "Email not sent: RESEND_API_KEY or FROM_EMAIL is not configured." };
  }

  try {
    const resend = new Resend(process.env.RESEND_API_KEY);
    await resend.emails.send({
      from: process.env.FROM_EMAIL,
      to: tenant.email,
      subject: "Set Up Your Tenant Account",
      text: [
        `Hello ${tenant.firstName} ${tenant.lastName},`,
        "",
        tenant.currentProperty ? `Your application for ${tenant.currentProperty.address} has been approved.` : "Your rental application has been approved.",
        "Set up your tenant account here:",
        setupUrl,
        "",
        "This setup link expires. Contact the office if you need a new link."
      ].join("\n")
    });

    return { channel: "email", status: "sent", detail: `Email sent to ${tenant.email}.` };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown email provider error.";
    return { channel: "email", status: "failed", detail: `Email failed: ${message}` };
  }
}

export async function sendTenantSetupSms(tenant: TenantWithProperty, setupUrl: string): Promise<TenantSetupSendResult> {
  if (!tenant.phoneNumber) {
    return { channel: "sms", status: "skipped", detail: "SMS skipped: tenant phone number is missing." };
  }

  if (!process.env.TWILIO_ACCOUNT_SID || !process.env.TWILIO_AUTH_TOKEN || !process.env.TWILIO_PHONE_NUMBER) {
    return {
      channel: "sms",
      status: "failed_config_missing",
      detail: "SMS not sent: TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, or TWILIO_PHONE_NUMBER is not configured."
    };
  }

  try {
    const client = twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);
    await client.messages.create({
      from: process.env.TWILIO_PHONE_NUMBER,
      to: toE164US(tenant.phoneNumber),
      body: `Set up your tenant account: ${setupUrl}`
    });

    return { channel: "sms", status: "sent", detail: `SMS sent to ${tenant.phoneNumber}.` };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown SMS provider error.";
    return { channel: "sms", status: "failed", detail: `SMS failed: ${message}` };
  }
}
