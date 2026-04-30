import Link from "next/link";
import { date, label } from "@/lib/format";
import { prisma } from "@/lib/prisma";

export default async function MaintenanceTicketsPage() {
  const tickets = await prisma.maintenanceTicket.findMany({
    include: { matchedTenant: true, matchedProperty: true },
    orderBy: { createdAt: "desc" }
  });

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold text-slate-950">Maintenance Tickets</h1>
        <p className="mt-1 text-sm text-slate-600">
          Review tenant issues submitted from the public maintenance request form.
        </p>
      </div>
      <div className="overflow-hidden rounded-md border border-slate-200 bg-white">
        <table className="w-full min-w-[1120px] text-left text-sm">
          <thead className="bg-slate-50 text-slate-600">
            <tr>
              <th className="px-4 py-3 font-medium">Ticket</th>
              <th className="px-4 py-3 font-medium">Created</th>
              <th className="px-4 py-3 font-medium">Submitted phone</th>
              <th className="px-4 py-3 font-medium">Category</th>
              <th className="px-4 py-3 font-medium">Tenant</th>
              <th className="px-4 py-3 font-medium">Property</th>
              <th className="px-4 py-3 font-medium">Match</th>
              <th className="px-4 py-3 font-medium">Urgency</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {tickets.map((ticket) => (
              <tr key={ticket.id}>
                <td className="px-4 py-3 font-medium text-slate-950">{ticket.ticketNumber ?? ticket.id.slice(0, 8)}</td>
                <td className="px-4 py-3 text-slate-700">{date(ticket.createdAt)}</td>
                <td className="px-4 py-3 text-slate-700">{ticket.submittedPhoneNumber}</td>
                <td className="px-4 py-3 font-medium text-slate-950">{ticket.issueCategory}</td>
                <td className="px-4 py-3 text-slate-700">
                  {ticket.matchedTenant ? `${ticket.matchedTenant.firstName} ${ticket.matchedTenant.lastName}` : "Unmatched"}
                </td>
                <td className="px-4 py-3 text-slate-700">{ticket.matchedProperty?.address ?? "Unmatched"}</td>
                <td className="px-4 py-3 text-slate-700">{ticket.needsReview ? "Needs review" : "Matched"}</td>
                <td className="px-4 py-3 text-slate-700">{label(ticket.urgency)}</td>
                <td className="px-4 py-3 text-slate-700">{label(ticket.status)}</td>
                <td className="px-4 py-3">
                  <Link className="font-medium text-slate-950 underline" href={`/maintenance-tickets/${ticket.id}`}>
                    View
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
