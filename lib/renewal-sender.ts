import { Lease, Property, Tenant } from "@prisma/client";
import { Resend } from "resend";
import twilio from "twilio";
import { date } from "@/lib/format";
import { normalizePhoneNumber } from "@/lib/phone";

type LeaseWithRelations = Lease & {
  tenant: Tenant;
  property: Property;
};

export type SendChannelResult = {
  channel: "email" | "sms";
  detail: string;
  status: "sent" | "skipped" | "failed" | "failed_config_missing";
};

function toE164US(phoneNumber: string) {
  const normalized = normalizePhoneNumber(phoneNumber);

  if (normalized.length === 10) {
    return `+1${normalized}`;
  }

  if (normalized.length === 11 && normalized.startsWith("1")) {
    return `+${normalized}`;
  }

  return phoneNumber;
}

export async function sendRenewalEmail(lease: LeaseWithRelations, renewalUrl: string): Promise<SendChannelResult> {
  if (!lease.tenant.email) {
    return { channel: "email", status: "skipped", detail: "Email skipped: tenant email is missing." };
  }

  if (!process.env.RESEND_API_KEY || !process.env.FROM_EMAIL) {
    return { channel: "email", status: "failed_config_missing", detail: "Email not sent: RESEND_API_KEY or FROM_EMAIL is not configured." };
  }

  try {
    const resend = new Resend(process.env.RESEND_API_KEY);
    await resend.emails.send({
      from: process.env.FROM_EMAIL,
      to: lease.tenant.email,
      subject: "Lease Renewal Link",
      text: [
        `Hello ${lease.tenant.firstName} ${lease.tenant.lastName},`,
        "",
        `Your lease renewal link for ${lease.property.address} is ready.`,
        `Lease end date: ${date(lease.leaseEndDate)}`,
        `Current monthly rent: $${Number(lease.monthlyRentAmount).toFixed(2)}`,
        "",
        `Open your renewal decision page: ${renewalUrl}`,
        "",
        "This message was sent by your property management office."
      ].join("\n")
    });

    return { channel: "email", status: "sent", detail: `Email sent to ${lease.tenant.email}.` };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown email provider error.";
    return { channel: "email", status: "failed", detail: `Email failed: ${message}` };
  }
}

export async function sendRenewalSms(lease: LeaseWithRelations, renewalUrl: string): Promise<SendChannelResult> {
  if (!lease.tenant.phoneNumber) {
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
      to: toE164US(lease.tenant.phoneNumber),
      body: `Lease renewal link for ${lease.property.address}: ${renewalUrl}`
    });

    return { channel: "sms", status: "sent", detail: `SMS sent to ${lease.tenant.phoneNumber}.` };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown SMS provider error.";
    return { channel: "sms", status: "failed", detail: `SMS failed: ${message}` };
  }
}
