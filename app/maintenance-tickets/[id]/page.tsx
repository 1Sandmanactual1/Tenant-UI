import { notFound } from "next/navigation";
import { updateMaintenanceTicket } from "@/lib/actions";
import { date, label } from "@/lib/format";
import { ticketStatuses, ticketUrgencies } from "@/lib/options";
import { prisma } from "@/lib/prisma";

export default async function MaintenanceTicketDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [ticket, tenants, properties, activeLeases] = await Promise.all([
    prisma.maintenanceTicket.findUnique({
      where: { id },
      include: { matchedTenant: true, matchedProperty: true, matchedLease: true }
    }),
    prisma.tenant.findMany({ where: { status: "active" }, orderBy: [{ lastName: "asc" }, { firstName: "asc" }] }),
    prisma.property.findMany({ orderBy: [{ city: "asc" }, { address: "asc" }] }),
    prisma.lease.findMany({
      where: { status: "active" },
      include: { tenant: true, property: true },
      orderBy: { leaseEndDate: "asc" }
    })
  ]);

  if (!ticket) {
    notFound();
  }

  const action = updateMaintenanceTicket.bind(null, ticket.id);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold text-slate-950">Maintenance Ticket</h1>
        <p className="mt-1 text-sm text-slate-600">
          {ticket.ticketNumber ?? ticket.id.slice(0, 8)} submitted {date(ticket.createdAt)} from {ticket.submittedPhoneNumber}
        </p>
      </div>
      <section className="grid gap-4 rounded-md border border-slate-200 bg-white p-5 md:grid-cols-3">
        <div>
          <div className="text-xs font-medium uppercase text-slate-500">Review status</div>
          <div className="mt-1 text-sm text-slate-950">{ticket.needsReview ? "Needs review/manual matching" : "Matched"}</div>
        </div>
        <div>
          <div className="text-xs font-medium uppercase text-slate-500">Normalized phone</div>
          <div className="mt-1 text-sm text-slate-950">{ticket.normalizedSubmittedPhoneNumber}</div>
        </div>
        <div>
          <div className="text-xs font-medium uppercase text-slate-500">Matched tenant</div>
          <div className="mt-1 text-sm text-slate-950">
            {ticket.matchedTenant ? `${ticket.matchedTenant.firstName} ${ticket.matchedTenant.lastName}` : "Unmatched"}
          </div>
          {ticket.matchedTenant ? (
            <div className="mt-1 text-xs text-slate-600">
              {ticket.matchedTenant.phoneNumber} · {ticket.matchedTenant.email}
            </div>
          ) : null}
        </div>
        <div>
          <div className="text-xs font-medium uppercase text-slate-500">Matched property</div>
          <div className="mt-1 text-sm text-slate-950">{ticket.matchedProperty?.address ?? "Unmatched"}</div>
        </div>
        <div>
          <div className="text-xs font-medium uppercase text-slate-500">Matched lease</div>
          <div className="mt-1 text-sm text-slate-950">{ticket.matchedLease ? `${date(ticket.matchedLease.leaseStartDate)} to ${date(ticket.matchedLease.leaseEndDate)}` : "Unmatched"}</div>
        </div>
        <div>
          <div className="text-xs font-medium uppercase text-slate-500">Permission to enter</div>
          <div className="mt-1 text-sm text-slate-950">{ticket.permissionToEnter ? "Yes" : "No"}</div>
        </div>
        <div>
          <div className="text-xs font-medium uppercase text-slate-500">Preferred contact</div>
          <div className="mt-1 text-sm text-slate-950">{label(ticket.preferredContactMethod)}</div>
        </div>
      </section>
      <section className="rounded-md border border-slate-200 bg-white p-5">
        <h2 className="text-base font-semibold text-slate-950">Submitted Issue</h2>
        <dl className="mt-4 grid gap-4 md:grid-cols-2">
          <div>
            <dt className="text-xs font-medium uppercase text-slate-500">Category</dt>
            <dd className="mt-1 text-sm text-slate-950">{ticket.issueCategory}</dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase text-slate-500">Submitted urgency</dt>
            <dd className="mt-1 text-sm text-slate-950">{label(ticket.urgency)}</dd>
          </div>
          <div className="md:col-span-2">
            <dt className="text-xs font-medium uppercase text-slate-500">Description</dt>
            <dd className="mt-1 whitespace-pre-wrap text-sm text-slate-950">{ticket.issueDescription}</dd>
          </div>
        </dl>
      </section>
      <form action={action} className="grid gap-5 rounded-md border border-slate-200 bg-white p-5 md:grid-cols-2">
        <div>
          <label htmlFor="urgency">Urgency</label>
          <select id="urgency" name="urgency" defaultValue={ticket.urgency}>
            {ticketUrgencies.map((urgency) => (
              <option key={urgency} value={urgency}>
                {label(urgency)}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="status">Status</label>
          <select id="status" name="status" defaultValue={ticket.status}>
            {ticketStatuses.map((status) => (
              <option key={status} value={status}>
                {label(status)}
              </option>
            ))}
          </select>
        </div>
        <div className="md:col-span-2">
          <h2 className="text-base font-semibold text-slate-950">Manual Matching</h2>
          <p className="mt-1 text-sm text-slate-600">Use these fields for unmatched tickets or to correct an automatic match.</p>
        </div>
        <div>
          <label htmlFor="matchedTenantId">Tenant</label>
          <select id="matchedTenantId" name="matchedTenantId" defaultValue={ticket.matchedTenantId ?? ""}>
            <option value="">Unmatched</option>
            {tenants.map((tenant) => (
              <option key={tenant.id} value={tenant.id}>
                {tenant.firstName} {tenant.lastName} · {tenant.phoneNumber}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="matchedPropertyId">Property</label>
          <select id="matchedPropertyId" name="matchedPropertyId" defaultValue={ticket.matchedPropertyId ?? ""}>
            <option value="">Unmatched</option>
            {properties.map((property) => (
              <option key={property.id} value={property.id}>
                {property.address}
                {property.unitNumber ? `, Unit ${property.unitNumber}` : ""}
              </option>
            ))}
          </select>
        </div>
        <div className="md:col-span-2">
          <label htmlFor="matchedLeaseId">Active lease</label>
          <select id="matchedLeaseId" name="matchedLeaseId" defaultValue={ticket.matchedLeaseId ?? ""}>
            <option value="">Unmatched</option>
            {activeLeases.map((lease) => (
              <option key={lease.id} value={lease.id}>
                {lease.tenant.firstName} {lease.tenant.lastName} · {lease.property.address} · {date(lease.leaseStartDate)} to {date(lease.leaseEndDate)}
              </option>
            ))}
          </select>
        </div>
        <div className="md:col-span-2">
          <label htmlFor="adminNotes">Admin notes</label>
          <textarea id="adminNotes" name="adminNotes" defaultValue={ticket.adminNotes ?? ""} />
        </div>
        <div className="md:col-span-2">
          <button className="rounded-md bg-slate-950 px-4 py-2 text-sm font-medium text-white" type="submit">
            Save ticket
          </button>
        </div>
      </form>
    </div>
  );
}
