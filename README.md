# Rental Property Manager

Phase 1 admin web app for rental property management, built with Next.js App Router, TypeScript, Tailwind CSS, Prisma, and PostgreSQL for Vercel deployment.

## Included in Current Build

- Admin dashboard metrics
- Properties list, create, and edit pages
- Tenants list, create, and edit pages
- Active tenant phone normalization before lookup
- Leases list, create, and edit pages
- Maintenance tickets list and detail/edit page
- Public maintenance request form with phone-number auto-matching
- Lease expiration dashboard metrics and expiring lease admin workflow
- Secure token-based tenant renewal decision page
- Admin authentication with protected management routes
- Owner/admin account settings and owner-only administrator management
- Public vacant property applications, applicant approval, tenant setup links, and tenant login/dashboard
- Payment tracking, secure tenant payment links, receipts, and Stripe-ready checkout start flow
- Prisma models for Properties, Tenants, Leases, MaintenanceTickets, Payments, Documents, and Notifications
- Seed/demo data for local testing

## Intentionally Not Included Yet

- Lease renewal workflow automation
- Document uploads/storage
- Automated notification schedules and templates beyond manual renewal-link sending
- Rental application document uploads, application fees, credit checks, background checks, SSN collection, or bank information collection

Comments in the code and Prisma schema mark the intended extension points for future phases.

## Environment Variables

Create `.env.local` from `.env.example`:

```bash
DATABASE_URL="postgresql://USER:PASSWORD@HOST:PORT/DATABASE?schema=public"
NEXT_PUBLIC_APP_URL="http://localhost:3000"
NEXTAUTH_SECRET="generate-a-strong-random-secret"
NEXTAUTH_URL="http://localhost:3000"
OWNER_EMAIL="owner@example.com"
OWNER_PASSWORD="change-this-owner-password"
ADMIN_EMAIL="admin@example.com"
ADMIN_PASSWORD="change-this-password"
STRIPE_SECRET_KEY=""
STRIPE_WEBHOOK_SECRET=""
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=""
RESEND_API_KEY=""
FROM_EMAIL=""
TWILIO_ACCOUNT_SID=""
TWILIO_AUTH_TOKEN=""
TWILIO_PHONE_NUMBER=""
```

For Vercel, set `DATABASE_URL`, `NEXT_PUBLIC_APP_URL`, `NEXTAUTH_SECRET`, `NEXTAUTH_URL`, and production-safe owner/admin seed credentials in the project environment variables before seeding.

Local example:

```bash
NEXT_PUBLIC_APP_URL="http://localhost:3000"
```

Production example:

```bash
NEXT_PUBLIC_APP_URL="https://your-vercel-project.vercel.app"
```

`NEXT_PUBLIC_APP_URL` is used to generate full absolute renewal URLs for admins to copy. If it is missing, the app falls back to `http://localhost:3000` in development only.

Admin authentication uses Auth.js/NextAuth credentials backed by the `AdminUser` table. Generate a strong auth secret:

```bash
npx auth secret
```

Local auth example:

```bash
NEXTAUTH_URL="http://localhost:3000"
NEXTAUTH_SECRET="replace-with-generated-secret"
OWNER_EMAIL="owner@example.com"
OWNER_PASSWORD="change-this-owner-password"
ADMIN_EMAIL="admin@example.com"
ADMIN_PASSWORD="change-this-password"
```

Production must use strong unique `OWNER_PASSWORD` and `ADMIN_PASSWORD` values and a generated `NEXTAUTH_SECRET`. Do not commit `.env.local`.

`OWNER_EMAIL` is the primary owner account. `ADMIN_EMAIL` is only for an optional staff admin account. Do not use the same email for both unless you want the owner role to win.

Email sending uses Resend when both values are configured:

```bash
RESEND_API_KEY="re_..."
FROM_EMAIL="Property Manager <renewals@example.com>"
```

SMS sending uses Twilio when all three values are configured:

```bash
TWILIO_ACCOUNT_SID="AC..."
TWILIO_AUTH_TOKEN="..."
TWILIO_PHONE_NUMBER="+12255550100"
```

If Resend or Twilio variables are missing, the app does not pretend anything was sent. It creates `failed_config_missing` notification records and shows the admin that the provider is not configured.

Stripe Checkout is used for real tenant payments when `STRIPE_SECRET_KEY` is configured:

```bash
STRIPE_SECRET_KEY="sk_test_..."
STRIPE_WEBHOOK_SECRET="whsec_..."
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY="pk_test_..."
```

This app does not store credit card numbers. Stripe Checkout handles card entry and payment processing. If Stripe is not configured, the tenant payment page shows a clearly labeled `Mock payment — development only` button outside production. Mock payments are disabled in production and must never be used for real tenant payments.

## Local Database Setup

Use any PostgreSQL database. The app does not use local-only storage for app data.

Recommended path: hosted PostgreSQL with Neon or another provider:

1. Create a hosted PostgreSQL database with Neon, Vercel Postgres, Supabase, Railway, Render, or another standard PostgreSQL provider.
2. Copy the provider's PostgreSQL connection string. A pooled connection URL is usually best for deployed serverless apps. A direct connection URL is usually fine for local development and schema setup.
3. Paste the connection string into `.env.local` as `DATABASE_URL`.
4. Run Prisma Client generation.
5. Push the current Prisma schema to the database.
6. Seed demo data.
7. Start the Next.js dev server.

```bash
npm run prisma:generate
npm run db:push
npm run db:seed
npm run dev
```

Example `.env.local`:

```bash
DATABASE_URL="postgresql://USER:PASSWORD@HOST.neon.tech/DATABASE?sslmode=require"
NEXT_PUBLIC_APP_URL="http://localhost:3000"
```

Use the exact URL from your database provider. If the provider gives both pooled and direct URLs:

- Use the pooled URL for Vercel/serverless runtime connections.
- Use the direct URL when your provider recommends it for schema operations.

The same `DATABASE_URL`, or a production-safe equivalent from the same hosted database project, must be added to Vercel environment variables before deployment. Also add `NEXT_PUBLIC_APP_URL` using the deployed Vercel URL so renewal links are absolute in production.

Alternative A: local Docker PostgreSQL:

```bash
docker run --name rental-postgres -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=rental_property_manager -p 5432:5432 -d postgres:16
```

Alternative B: native PostgreSQL:

1. Install PostgreSQL locally.
2. Create a database named `rental_property_manager`.
3. Start PostgreSQL on port `5432`.

For local PostgreSQL, set `.env.local`:

```bash
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/rental_property_manager?schema=public"
NEXT_PUBLIC_APP_URL="http://localhost:3000"
```

For hosted databases, replace the username, password, host, port, and database name with the provider connection string.

Confirm the database is reachable before seeding:

```bash
npm run db:push
npm run db:seed
```

## Prisma Schema Workflow

This Phase 1 project uses `prisma db push` for early development because the schema is still expected to change quickly. `db push` syncs the Prisma schema directly to the connected database without creating migration files.

Before production hardening, switch to Prisma migrations:

```bash
npx prisma migrate dev --name initial_schema
```

Then use this for production deployments:

```bash
npx prisma migrate deploy
```

Until migrations are introduced, only run `npm run db:push` against databases where this direct schema sync is acceptable.

## Run Locally

```bash
npm install
npm run prisma:generate
npm run db:push
npm run db:seed
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Admin Authentication And Roles

Admin/private routes are protected by middleware and require login at:

```bash
http://localhost:3000/login
```

Protected routes include dashboard, properties, tenants, leases, maintenance tickets, payments, account settings, and administrator management. Public tenant routes remain accessible without admin login:

- `/maintenance-request`
- `/maintenance-request/confirmation`
- `/renew-lease/[token]`
- `/pay/[token]`
- `/pay/[token]/success`
- `/pay/[token]/cancel`
- `/pay/[token]/receipt`
- `/apply`
- `/apply/properties/[id]`
- `/apply/properties/[id]/apply`
- `/tenant/setup/[token]`

Create the first owner and optional staff admin through seed variables:

```bash
OWNER_EMAIL="owner@example.com"
OWNER_PASSWORD="change-this-owner-password"
ADMIN_EMAIL="admin@example.com"
ADMIN_PASSWORD="change-this-password"
npm run db:seed
```

The seed script hashes passwords with bcrypt. If `OWNER_EMAIL` and `OWNER_PASSWORD` are set, it creates or updates the owner account, sets `role = owner`, sets `isDisabled = false`, updates the password, and preserves the existing name if one is already set. If an existing admin uses the same email as `OWNER_EMAIL`, seed upgrades that account to owner.

`ADMIN_EMAIL` and `ADMIN_PASSWORD` are only for an optional staff admin account. If `ADMIN_EMAIL` matches `OWNER_EMAIL`, the owner seed wins and the account remains owner. Existing `ADMIN_EMAIL`/`ADMIN_PASSWORD` seeding remains supported for local admin testing, but production should always have at least one owner account.

Role behavior:

- Owners can access every admin route and manage staff admins at `/administrators`.
- Admins can manage properties, tenants, leases, maintenance tickets, and payments.
- Admins cannot create, edit, disable, reset, demote, or delete owner accounts.
- Owner profile and password changes are done by the signed-in owner at `/settings/account`.
- Disabled admins cannot log in.

Test login:

1. Visit `http://localhost:3000/dashboard`.
2. Confirm you are redirected to `/login`.
3. Sign in with the seeded owner or admin email and password.
4. Confirm you land on `/dashboard`.

Test logout:

1. Click `Logout` in the admin navigation.
2. Confirm you return to `/login`.
3. Try `/payments` or `/leases` and confirm you are redirected to `/login`.

Test account settings:

1. Sign in as the owner or a staff admin.
2. Click the top-right `Owner [Name]` or `Admin [Name]` account link.
3. Update name/email at `/settings/account`.
4. Change password by entering current password, new password, and confirmation.

Test administrator management:

1. Sign in as the seeded owner.
2. Open `/administrators`.
3. Create a staff admin with a temporary password.
4. Edit the staff admin name/email, reset the password, disable or enable the account, and delete the staff admin when no longer needed.
5. Confirm owner rows show as protected and cannot be edited, disabled, password-reset, or deleted from this page.
6. Sign in as a staff admin and confirm `/administrators` redirects to `/dashboard?unauthorized=administrators`.

Security notes:

- Admin routes are protected with NextAuth credentials and Prisma-backed users.
- Owner-only administrator management is enforced in middleware and server actions.
- Public tenant token routes remain public and must continue to use unguessable tokens.
- Use a strong production owner password and rotate it if exposed.
- Do not commit `.env.local`.
- Use HTTPS in production.
- Mock payments are disabled in production and must not be used for real tenant payments.
- Stripe webhooks are still required before real payment production use.
- Use a strong production admin password and rotate it if exposed.

## Renter Applications And Tenant Accounts

Public application flow:

1. Open `http://localhost:3000/apply`.
2. Confirm only vacant properties are shown.
3. Open a property detail page.
4. Click `Apply for this property`.
5. Submit first name, last name, email, phone, desired move-in date, and optional application details.
6. Confirm the application confirmation page loads.
7. Sign in as owner/admin and open `/applications`.

Admin approval flow:

1. Open `/applications`.
2. Select a submitted application.
3. Use `Mark reviewing`, `Needs follow-up`, `Reject`, or `Approve and create tenant setup`.
4. Approval creates or links a `Tenant`, assigns the tenant to the property, marks the property occupied, creates a pending `TenantUser`, and generates a setup token.
5. If Resend/Twilio are configured, the setup link is sent by email/SMS and notification records are stored.
6. If Resend/Twilio are not configured, the app does not pretend anything was sent. It stores `failed_config_missing` notification records and shows the setup link for manual copying.

Tenant setup and login:

1. Copy the setup link shown after approval, or use the link sent by email/SMS.
2. Open `/tenant/setup/[token]`.
3. Set and confirm a password.
4. After activation, sign in from `/login` using the `Tenant Login` section.
5. Active tenants are redirected to `/tenant/dashboard`.

Setup link email/SMS sending:

- Email setup links require `RESEND_API_KEY` and `FROM_EMAIL`.
- SMS setup links require `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, and `TWILIO_PHONE_NUMBER`.
- Without those variables, approval still succeeds, but the app does not pretend a message was sent.
- The setup link is shown on the admin application detail page for manual copying.
- Missing provider configuration is expected behavior in local/demo environments, not an application error.

Tenant dashboard shows only that tenant's own profile, assigned property, lease summary, payment links/history, receipts, maintenance tickets, and renewal status. Tenant sessions cannot access admin routes. Admin users cannot sign in through the tenant login unless they also have a separate active tenant account.

Application security notes:

- Public application pages expose only vacant/public property information.
- Invalid or expired setup tokens reveal no tenant or property details.
- The application form intentionally does not collect SSNs, bank information, document uploads, credit checks, or background checks.
- Production tenant use should add stronger identity verification and policy review before relying on application decisions.

## Test Lease Expiration And Renewal Workflow

After `npm run db:seed`, open the admin expiring leases page:

```bash
http://localhost:3000/leases/expiring
```

Seed data includes:

- A lease expiring within 90 days: Sam Nguyen
- A lease expiring within 60 days: Casey Morgan
- A lease expiring within 30 days: Riley Patel
- An expired lease with a tenant response waiting for review: Morgan Lee
- An active lease not expiring soon: Jordan Reed

Generate and test a renewal link:

1. Open `http://localhost:3000/leases/expiring`.
2. Click `Generate link` for a lease without a token.
3. Confirm the table shows a full URL such as `http://localhost:3000/renew-lease/...`.
4. Click `Copy link`, then open the copied full URL in the browser.
5. Choose one renewal decision:
   - I want to renew my lease
   - I plan to move out/end my lease
   - I want to discuss changes before deciding
6. Add optional notes and submit.
7. Return to `http://localhost:3000/dashboard` and confirm `Renewal responses waiting` increased.
8. Open the lease edit page to review tenant response date and tenant notes.

Send a renewal link without providers:

1. Leave `RESEND_API_KEY`, `FROM_EMAIL`, `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, and `TWILIO_PHONE_NUMBER` blank.
2. Open `http://localhost:3000/leases/expiring`.
3. Make sure a lease has a renewal link. Generate one if needed.
4. Click `Send link`.
5. Confirm the result says email and SMS were not sent because providers are not configured.
6. Confirm `Last sent` remains `Never`, because no channel was actually sent.

Send a renewal link with providers:

1. Add Resend and/or Twilio variables to `.env.local`.
2. Restart `npm run dev`.
3. Open `http://localhost:3000/leases/expiring`.
4. Click `Send link`.
5. Confirm the result shows `sent` for configured channels and skipped/failed for unavailable channels.
6. Confirm `Last sent` updates only when at least one channel is actually sent successfully.

The app distinguishes link generation, copy actions, send attempts, actual sends, skipped provider configuration, and provider failures. `renewalOfferSentAt` updates only after an actual successful Resend email or Twilio SMS.

Edit a renewal slug:

1. Open a lease edit page from `http://localhost:3000/leases/expiring`.
2. In `Editable renewal slug/token`, enter a URL-safe value such as:

```bash
riley-patel-2026-a7k9
```

3. Click `Save slug`.
4. Confirm the renewal URL updates to `http://localhost:3000/renew-lease/riley-patel-2026-a7k9`.
5. Open that URL and confirm the tenant renewal page loads.

Invalid custom slugs are rejected. Use only letters, numbers, hyphens, and underscores. Spaces and special characters are not allowed. The slug/token must also be unique across leases.

Security note:

- Human-readable links like `/renew-lease/Riley` are easier to guess.
- Generated random tokens are safer.
- Recommended compromise: use a readable slug with a random suffix, such as `riley-patel-2026-a7k9`.

Regenerate a secure token:

1. Open the lease edit page.
2. Click `Regenerate secure token`.
3. Copy the new full renewal URL.
4. Confirm the old custom slug no longer opens the lease page and the new secure URL works.

Test invalid token handling:

```bash
http://localhost:3000/renew-lease/not-a-real-token
```

The app should show a not-found page and must not expose lease data.

Seeded renewal links are also available after seeding:

```bash
http://localhost:3000/renew-lease/demo-renewal-casey-token
http://localhost:3000/renew-lease/demo-renewal-morgan-token
```

Renewal link sends create notification records for each email/SMS attempt. Admin lease-expiring alerts and tenant renewal response alerts are still database placeholders only and are not automatically sent.

## Test the Public Maintenance Request Form

After `npm run db:seed`, open:

```bash
http://localhost:3000/maintenance-request
```

Use this seeded phone number for a successful tenant match:

```bash
225-555-5555
```

The app normalizes that value to `2255555555` and matches it to the seeded active tenant Jordan Reed. The created ticket should automatically attach the tenant, current property, and active lease when available.

Use this phone number for an unmatched ticket:

```bash
225-555-9999
```

The ticket will still be created, but it will be marked as needing review because no active tenant has that normalized phone number.

View submitted tickets in admin:

```bash
http://localhost:3000/maintenance-tickets
```

Open a ticket detail page to review submitted information, update status/admin notes/urgency, or manually match an unmatched ticket to an existing tenant, property, and active lease.

## Test Payment Tracking And Tenant Payment Links

After `npm run db:seed`, open:

```bash
http://localhost:3000/payments
```

Seed data includes:

- one payment due: `demo-due-payment-token`
- one late payment: `demo-late-payment-token`
- one paid payment with receipt: `demo-paid-payment-token`
- one partial payment: `demo-partial-payment-token`
- one failed payment: `demo-failed-payment-token`

Create an admin payment:

1. Open `http://localhost:3000/payments/new`.
2. Select a lease.
3. Enter amount due and due date.
4. Save the payment.
5. Open the payment detail page and copy the tenant payment link.

Test tenant payment page:

```bash
http://localhost:3000/pay/demo-due-payment-token
```

If Stripe is not configured and `NODE_ENV` is not production, use the `Mock payment — development only` button. It marks the payment paid, generates a receipt number, and redirects to the receipt. This is not a real payment.

Test paid receipt:

```bash
http://localhost:3000/pay/demo-paid-payment-token/receipt
```

With Stripe configured, `Pay now with Stripe` creates a Stripe Checkout session and redirects to Stripe. The success route confirms the Checkout session with Stripe, updates the payment record, and creates receipt/payment notification records. Card data is never stored in this app.

Payment security notes:

- Tenant payment links use secure random `paymentToken` values by default.
- Invalid payment tokens show a not-found page and reveal no private data.
- Tenant payment history is shown only after a valid token and is scoped to that tenant and lease.
- Admin routes use NextAuth credentials login; production should add operational controls such as MFA or SSO before broad staff rollout.
- Production use requires HTTPS.
- Production use requires Stripe test/live review.
- Production use may require legal/accounting review.

## Useful Scripts

```bash
npm run dev
npm run build
npm run prisma:generate
npm run db:push
npm run db:seed
npm run db:reset
```

## Vercel Deployment Notes

1. Create a PostgreSQL database, such as Vercel Postgres, Neon, Supabase, or another hosted PostgreSQL provider.
2. Add `DATABASE_URL` to the Vercel project environment variables. Use the pooled/serverless-safe URL if your provider offers one.
3. Add `NEXT_PUBLIC_APP_URL` to Vercel, using the deployed site URL such as `https://your-vercel-project.vercel.app`.
4. Add `NEXTAUTH_SECRET`, `NEXTAUTH_URL`, `OWNER_EMAIL`, and `OWNER_PASSWORD`. Add `ADMIN_EMAIL` and `ADMIN_PASSWORD` only if you want the seed script to create a staff admin too.
5. Deploy the Next.js app to Vercel.
6. Run Prisma schema deployment against the production database from a trusted environment:

```bash
npx prisma db push
```

If running from this project locally against a Vercel/hosted database, set `.env.local` to the hosted connection string and run:

```bash
npm run db:push
```

For production teams, prefer checked-in Prisma migrations with `prisma migrate deploy` after the schema stabilizes.

## Database Troubleshooting

Database unreachable:

- Confirm the hostname and port in `DATABASE_URL`.
- Confirm the hosted database is active and not paused.
- Confirm local firewalls or network rules are not blocking outbound PostgreSQL traffic.
- For local PostgreSQL, confirm the server is running on `localhost:5432`.

Wrong password:

- Copy a fresh connection string from the provider dashboard.
- If you rotated the database password, update both `.env.local` and Vercel environment variables.

SSL required:

- Most hosted PostgreSQL providers require SSL.
- Add `?sslmode=require` to the URL if your provider requires it and the copied URL does not already include SSL settings.

Connection string has special characters:

- URL-encode special characters in the username or password.
- For example, `@` in a password should be encoded as `%40`.
- Keep the full value wrapped in quotes in `.env.local`.

Prisma cannot connect:

- Run `npx dotenv -e .env.local -- prisma validate` to confirm Prisma can read the environment.
- Run `npm run db:push` before seeding.
- Check whether your provider gives separate pooled and direct URLs. If schema operations fail on the pooled URL, try the direct URL for `db:push`.

Seed fails because `db:push` was not run first:

- Run:

```bash
npm run db:push
npm run db:seed
```

- The seed script expects the tables from `prisma/schema.prisma` to already exist.

## Data Notes

Seed data is temporary development data only. Real app data is stored in PostgreSQL through Prisma. No browser local storage or file-based data store is used for application records.

Phone numbers are normalized by stripping non-digits and removing a leading US `1`. Server actions reject duplicate normalized phone numbers for active tenants. For production PostgreSQL, add a partial unique index on active tenants as noted in `prisma/schema.prisma`.
