import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { normalizePhoneNumber } from "../lib/phone";

const prisma = new PrismaClient();

async function main() {
  await prisma.notification.deleteMany();
  await prisma.document.deleteMany();
  await prisma.payment.deleteMany();
  await prisma.maintenanceTicket.deleteMany();
  await prisma.lease.deleteMany();
  await prisma.tenantUser.deleteMany();
  await prisma.rentalApplication.deleteMany();
  await prisma.tenant.deleteMany();
  await prisma.property.deleteMany();

  const ownerEmail = process.env.OWNER_EMAIL?.toLowerCase().trim();
  const adminEmail = process.env.ADMIN_EMAIL?.toLowerCase().trim();

  if (ownerEmail && process.env.OWNER_PASSWORD) {
    const passwordHash = await bcrypt.hash(process.env.OWNER_PASSWORD, 12);
    const existingOwner = await prisma.adminUser.findUnique({ where: { email: ownerEmail } });

    await prisma.adminUser.upsert({
      where: { email: ownerEmail },
      update: {
        passwordHash,
        name: existingOwner?.name ?? "Owner",
        role: "owner",
        isDisabled: false
      },
      create: {
        email: ownerEmail,
        passwordHash,
        name: "Owner",
        role: "owner",
        isDisabled: false
      }
    });
  }

  if (adminEmail && process.env.ADMIN_PASSWORD && adminEmail !== ownerEmail) {
    const passwordHash = await bcrypt.hash(process.env.ADMIN_PASSWORD, 12);
    const existingAdmin = await prisma.adminUser.findUnique({ where: { email: adminEmail } });

    if (existingAdmin?.role !== "owner") {
      await prisma.adminUser.upsert({
        where: { email: adminEmail },
        update: {
          passwordHash,
          name: existingAdmin?.name ?? "Admin",
          role: "admin",
          isDisabled: false
        },
        create: {
          email: adminEmail,
          passwordHash,
          name: "Admin",
          role: "admin",
          isDisabled: false
        }
      });
    }
  }

  const oak = await prisma.property.create({
    data: {
      address: "1420 Oak Ridge Ave",
      city: "Baton Rouge",
      state: "LA",
      zipCode: "70806",
      propertyType: "Single family",
      status: "occupied",
      notes: "Demo property. Replace seed data before production use."
    }
  });

  const market = await prisma.property.create({
    data: {
      address: "88 Market Street",
      unitNumber: "2B",
      city: "Baton Rouge",
      state: "LA",
      zipCode: "70802",
      propertyType: "Apartment",
      status: "occupied",
      notes: "Demo apartment unit."
    }
  });

  const pine = await prisma.property.create({
    data: {
      address: "701 Pine Hollow Road",
      city: "Denham Springs",
      state: "LA",
      zipCode: "70726",
      propertyType: "Duplex",
      status: "occupied",
      notes: "Demo lease expiring within 30 days."
    }
  });

  const cypress = await prisma.property.create({
    data: {
      address: "914 Cypress Bend",
      city: "Baton Rouge",
      state: "LA",
      zipCode: "70808",
      propertyType: "Townhome",
      status: "occupied",
      notes: "Demo lease expiring within 90 days."
    }
  });

  const willow = await prisma.property.create({
    data: {
      address: "230 Willow Trace",
      city: "Baton Rouge",
      state: "LA",
      zipCode: "70810",
      propertyType: "Single family",
      status: "occupied",
      notes: "Demo expired lease."
    }
  });

  const magnolia = await prisma.property.create({
    data: {
      address: "44 Magnolia Court",
      city: "Zachary",
      state: "LA",
      zipCode: "70791",
      propertyType: "Single family",
      status: "vacant",
      notes: "Demo vacant unit."
    }
  });

  const jordanPhone = "225-555-5555";
  const jordan = await prisma.tenant.create({
    data: {
      firstName: "Jordan",
      lastName: "Reed",
      phoneNumber: jordanPhone,
      normalizedPhoneNumber: normalizePhoneNumber(jordanPhone),
      email: "jordan.reed@example.com",
      emergencyContactName: "Taylor Reed",
      emergencyContactPhone: "(225) 555-9988",
      currentPropertyId: oak.id,
      status: "active",
      notes: "Demo active tenant."
    }
  });

  const caseyPhone = "(225) 555-1010";
  const casey = await prisma.tenant.create({
    data: {
      firstName: "Casey",
      lastName: "Morgan",
      phoneNumber: caseyPhone,
      normalizedPhoneNumber: normalizePhoneNumber(caseyPhone),
      email: "casey.morgan@example.com",
      emergencyContactName: "Robin Morgan",
      emergencyContactPhone: "225.555.2020",
      currentPropertyId: market.id,
      status: "active",
      notes: "Demo active tenant."
    }
  });

  await prisma.tenant.create({
    data: {
      firstName: "Avery",
      lastName: "Brooks",
      phoneNumber: "2255553030",
      normalizedPhoneNumber: normalizePhoneNumber("2255553030"),
      email: "avery.brooks@example.com",
      status: "applicant",
      notes: "Demo applicant."
    }
  });

  const rileyPhone = "225-555-3030";
  const riley = await prisma.tenant.create({
    data: {
      firstName: "Riley",
      lastName: "Patel",
      phoneNumber: rileyPhone,
      normalizedPhoneNumber: normalizePhoneNumber(rileyPhone),
      email: "riley.patel@example.com",
      currentPropertyId: pine.id,
      status: "active",
      notes: "Demo tenant with lease expiring within 30 days."
    }
  });

  const samPhone = "225-555-4040";
  const sam = await prisma.tenant.create({
    data: {
      firstName: "Sam",
      lastName: "Nguyen",
      phoneNumber: samPhone,
      normalizedPhoneNumber: normalizePhoneNumber(samPhone),
      email: "sam.nguyen@example.com",
      currentPropertyId: cypress.id,
      status: "active",
      notes: "Demo tenant with lease expiring within 90 days."
    }
  });

  const morganPhone = "225-555-5050";
  const morgan = await prisma.tenant.create({
    data: {
      firstName: "Morgan",
      lastName: "Lee",
      phoneNumber: morganPhone,
      normalizedPhoneNumber: normalizePhoneNumber(morganPhone),
      email: "morgan.lee@example.com",
      currentPropertyId: willow.id,
      status: "active",
      notes: "Demo tenant with expired lease and renewal response."
    }
  });

  const jordanLease = await prisma.lease.create({
    data: {
      tenantId: jordan.id,
      propertyId: oak.id,
      leaseStartDate: new Date("2026-01-01T00:00:00"),
      leaseEndDate: new Date("2026-12-31T00:00:00"),
      monthlyRentAmount: 1850,
      depositAmount: 1850,
      status: "active",
      signedLeaseDocumentUrl: "https://example.com/demo-lease-jordan.pdf"
    }
  });

  const caseyLease = await prisma.lease.create({
    data: {
      tenantId: casey.id,
      propertyId: market.id,
      leaseStartDate: new Date("2025-07-01T00:00:00"),
      leaseEndDate: new Date("2026-05-31T00:00:00"),
      monthlyRentAmount: 1400,
      depositAmount: 1400,
      status: "expiring_soon",
      renewalStatus: "offer_sent",
      renewalToken: "demo-renewal-casey-token",
      renewalOfferSentAt: new Date("2026-04-15T00:00:00"),
      signedLeaseDocumentUrl: "https://example.com/demo-lease-casey.pdf"
    }
  });

  const rileyLease = await prisma.lease.create({
    data: {
      tenantId: riley.id,
      propertyId: pine.id,
      leaseStartDate: new Date("2025-05-16T00:00:00"),
      leaseEndDate: new Date("2026-05-15T00:00:00"),
      monthlyRentAmount: 1650,
      depositAmount: 1650,
      status: "expiring_soon",
      renewalStatus: "not_started"
    }
  });

  const samLease = await prisma.lease.create({
    data: {
      tenantId: sam.id,
      propertyId: cypress.id,
      leaseStartDate: new Date("2025-07-15T00:00:00"),
      leaseEndDate: new Date("2026-07-15T00:00:00"),
      monthlyRentAmount: 1725,
      depositAmount: 1725,
      status: "active",
      renewalStatus: "not_started"
    }
  });

  const morganLease = await prisma.lease.create({
    data: {
      tenantId: morgan.id,
      propertyId: willow.id,
      leaseStartDate: new Date("2025-04-01T00:00:00"),
      leaseEndDate: new Date("2026-03-31T00:00:00"),
      monthlyRentAmount: 1550,
      depositAmount: 1550,
      status: "expired",
      renewalStatus: "tenant_requests_changes",
      renewalToken: "demo-renewal-morgan-token",
      renewalOfferSentAt: new Date("2026-02-01T00:00:00"),
      tenantResponseAt: new Date("2026-03-15T00:00:00"),
      tenantRenewalNotes: "Would like to discuss rent and a longer term before deciding."
    }
  });

  await prisma.maintenanceTicket.create({
    data: {
      ticketNumber: "MT-DEMO-1001",
      submittedPhoneNumber: "(225) 555-5555",
      normalizedSubmittedPhoneNumber: normalizePhoneNumber("(225) 555-5555"),
      matchedTenantId: jordan.id,
      matchedPropertyId: oak.id,
      matchedLeaseId: jordanLease.id,
      needsReview: false,
      issueCategory: "Plumbing",
      issueDescription: "Kitchen sink drains slowly and backs up when the dishwasher runs.",
      urgency: "normal",
      permissionToEnter: true,
      preferredContactMethod: "text",
      status: "open",
      adminNotes: "Demo ticket matched by normalized phone number."
    }
  });

  await prisma.maintenanceTicket.create({
    data: {
      ticketNumber: "MT-DEMO-1002",
      submittedPhoneNumber: "2255551010",
      normalizedSubmittedPhoneNumber: normalizePhoneNumber("2255551010"),
      matchedTenantId: casey.id,
      matchedPropertyId: market.id,
      matchedLeaseId: caseyLease.id,
      needsReview: false,
      issueCategory: "HVAC",
      issueDescription: "AC is blowing warm air in the afternoon.",
      urgency: "high",
      permissionToEnter: false,
      preferredContactMethod: "phone",
      status: "new"
    }
  });

  await prisma.payment.createMany({
    data: [
      {
        tenantId: jordan.id,
        propertyId: oak.id,
        leaseId: jordanLease.id,
        amountDue: 1850,
        amountPaid: 1850,
        dueDate: new Date("2026-04-01T00:00:00"),
        paidDate: new Date("2026-04-02T00:00:00"),
        status: "paid",
        paymentMethod: "Demo ACH",
        transactionId: "demo_txn_001",
        receiptNumber: "R-1001",
        paymentToken: "demo-paid-payment-token",
        notes: "Seed paid payment with receipt."
      },
      {
        tenantId: casey.id,
        propertyId: market.id,
        leaseId: caseyLease.id,
        amountDue: 1400,
        amountPaid: 0,
        dueDate: new Date("2026-04-01T00:00:00"),
        status: "late",
        paymentMethod: null,
        transactionId: null,
        receiptNumber: null,
        paymentToken: "demo-late-payment-token",
        notes: "Seed late payment."
      },
      {
        tenantId: riley.id,
        propertyId: pine.id,
        leaseId: rileyLease.id,
        amountDue: 1650,
        amountPaid: 0,
        dueDate: new Date("2026-05-01T00:00:00"),
        status: "due",
        paymentMethod: null,
        transactionId: null,
        receiptNumber: null,
        paymentToken: "demo-due-payment-token",
        notes: "Seed payment due."
      },
      {
        tenantId: sam.id,
        propertyId: cypress.id,
        leaseId: samLease.id,
        amountDue: 1725,
        amountPaid: 725,
        dueDate: new Date("2026-04-01T00:00:00"),
        status: "partial",
        paymentMethod: "Demo cash",
        transactionId: "demo_partial_001",
        receiptNumber: null,
        paymentToken: "demo-partial-payment-token",
        notes: "Seed partial payment."
      },
      {
        tenantId: morgan.id,
        propertyId: willow.id,
        leaseId: morganLease.id,
        amountDue: 1550,
        amountPaid: 0,
        dueDate: new Date("2026-03-01T00:00:00"),
        status: "failed",
        paymentMethod: "Demo card",
        transactionId: "demo_failed_001",
        receiptNumber: null,
        paymentToken: "demo-failed-payment-token",
        notes: "Seed failed payment."
      }
    ]
  });

  await prisma.rentalApplication.create({
    data: {
      propertyId: magnolia.id,
      firstName: "Jamie",
      lastName: "Carter",
      email: "jamie.carter@example.com",
      phone: "225-555-6060",
      normalizedPhone: normalizePhoneNumber("225-555-6060"),
      desiredMoveInDate: new Date("2026-06-01T00:00:00"),
      currentAddress: "12 Demo Lane, Baton Rouge, LA",
      monthlyIncome: 6200,
      employer: "Demo Medical Center",
      notes: "Seed renter application for approval and tenant setup testing.",
      status: "submitted"
    }
  });

  await prisma.document.create({
    data: {
      tenantId: jordan.id,
      propertyId: oak.id,
      leaseId: jordanLease.id,
      name: "Demo signed lease",
      type: "lease",
      url: "https://example.com/demo-lease-jordan.pdf"
    }
  });

  await prisma.notification.create({
    data: {
      tenantId: casey.id,
      propertyId: market.id,
      leaseId: caseyLease.id,
      channel: "email",
      subject: "Demo lease expiration reminder",
      body: "This notification record is demo data. Sending is intentionally not built in Phase 1.",
      status: "pending"
    }
  });

  await prisma.notification.createMany({
    data: [
      {
        leaseId: rileyLease.id,
        tenantId: riley.id,
        propertyId: pine.id,
        channel: "placeholder",
        subject: "Admin lease expiring alert",
        body: "Future phase: alert admin that Riley Patel's lease expires within 30 days.",
        status: "pending"
      },
      {
        leaseId: caseyLease.id,
        tenantId: casey.id,
        propertyId: market.id,
        channel: "placeholder",
        subject: "Tenant renewal link message",
        body: "Future phase: send Casey Morgan a renewal link using demo-renewal-casey-token.",
        status: "pending"
      },
      {
        leaseId: morganLease.id,
        tenantId: morgan.id,
        propertyId: willow.id,
        channel: "placeholder",
        subject: "Tenant renewal response received",
        body: "Future phase: notify admin that Morgan Lee submitted a renewal response.",
        status: "pending"
      }
    ]
  });

  console.log("Seeded demo properties, tenants, leases, maintenance tickets, payments, documents, and notifications.");
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    if (error instanceof Error && error.message.includes("Can't reach database server")) {
      console.error(
        "Could not reach PostgreSQL. Start a PostgreSQL server and confirm DATABASE_URL in .env.local before running db:push or db:seed."
      );
    }
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
