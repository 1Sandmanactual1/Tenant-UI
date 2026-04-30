import { Prisma } from "@prisma/client";

export function daysUntilExpiration(leaseEndDate: Date) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const end = new Date(leaseEndDate);
  end.setHours(0, 0, 0, 0);

  return Math.ceil((end.getTime() - today.getTime()) / 86_400_000);
}

export function leaseExpiringWithinDaysWhere(days: number): Prisma.LeaseWhereInput {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const end = new Date(today);
  end.setDate(today.getDate() + days);
  end.setHours(23, 59, 59, 999);

  return {
    leaseEndDate: { gte: today, lte: end },
    status: { in: ["active", "expiring_soon"] }
  };
}

export function expiredLeaseWhere(): Prisma.LeaseWhereInput {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  return {
    leaseEndDate: { lt: today },
    status: { in: ["active", "expiring_soon", "expired"] }
  };
}

export function renewalResponsesWaitingWhere(): Prisma.LeaseWhereInput {
  return {
    renewalStatus: {
      in: ["tenant_wants_to_renew", "tenant_wants_to_end", "tenant_requests_changes"]
    }
  };
}
