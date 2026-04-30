import { createPublicMaintenanceRequest } from "@/lib/actions";
import { label } from "@/lib/format";
import { contactMethods, ticketUrgencies } from "@/lib/options";

export default function MaintenanceRequestPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-950">Maintenance Request</h1>
        <p className="mt-1 text-sm text-slate-600">
          Submit a maintenance issue without creating an account. We will match your request to your tenant record using your phone number when possible.
        </p>
      </div>
      <form action={createPublicMaintenanceRequest} className="grid gap-5 rounded-md border border-slate-200 bg-white p-5 md:grid-cols-2">
        <div className="hidden" aria-hidden="true">
          <label htmlFor="companyWebsite">Company website</label>
          <input id="companyWebsite" name="companyWebsite" tabIndex={-1} autoComplete="off" />
        </div>
        <div className="md:col-span-2">
          <label htmlFor="submittedPhoneNumber">Phone number</label>
          <input id="submittedPhoneNumber" name="submittedPhoneNumber" required placeholder="225-555-5555" />
        </div>
        <div>
          <label htmlFor="issueCategory">Issue category</label>
          <input id="issueCategory" name="issueCategory" required placeholder="Plumbing, HVAC, appliance, exterior" />
        </div>
        <div>
          <label htmlFor="urgency">Urgency</label>
          <select id="urgency" name="urgency" required defaultValue="normal">
            {ticketUrgencies.map((urgency) => (
              <option key={urgency} value={urgency}>
                {label(urgency)}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="permissionToEnter">Permission to enter</label>
          <select id="permissionToEnter" name="permissionToEnter" defaultValue="no">
            <option value="no">No</option>
            <option value="yes">Yes</option>
          </select>
        </div>
        <div>
          <label htmlFor="preferredContactMethod">Preferred contact method</label>
          <select id="preferredContactMethod" name="preferredContactMethod" required defaultValue="phone">
            {contactMethods.map((method) => (
              <option key={method} value={method}>
                {label(method)}
              </option>
            ))}
          </select>
        </div>
        <div className="md:col-span-2">
          <label htmlFor="issueDescription">Issue description</label>
          <textarea id="issueDescription" name="issueDescription" required placeholder="Describe the issue, location, and any timing details." />
        </div>
        <div className="md:col-span-2">
          <label htmlFor="photoUpload">Photo upload</label>
          <input id="photoUpload" name="photoUpload" disabled placeholder="Photo uploads will be added in a future phase." />
          <p className="mt-1 text-xs text-slate-500">Photo uploads are intentionally not enabled in Phase 2.</p>
        </div>
        <div className="md:col-span-2">
          <button className="rounded-md bg-slate-950 px-4 py-2 text-sm font-medium text-white" type="submit">
            Submit request
          </button>
        </div>
      </form>
    </div>
  );
}
