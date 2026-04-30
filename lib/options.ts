export const propertyStatuses = ["occupied", "vacant", "maintenance", "inactive"] as const;
export const tenantStatuses = ["active", "past", "applicant", "inactive"] as const;
export const leaseStatuses = ["active", "expiring_soon", "expired", "renewed", "terminated"] as const;
export const renewalStatuses = [
  "not_started",
  "offer_sent",
  "tenant_wants_to_renew",
  "tenant_wants_to_end",
  "tenant_requests_changes",
  "renewed",
  "ended"
] as const;
export const ticketUrgencies = ["low", "normal", "high", "emergency"] as const;
export const ticketStatuses = ["new", "open", "in_progress", "waiting_on_tenant", "resolved", "closed"] as const;
export const contactMethods = ["phone", "text", "email"] as const;
