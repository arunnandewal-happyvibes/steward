# Setting up real accounts (Supabase, Google, email codes)

For: Krishna Teja (build and on-call lead). Written 6 Dec 2026. Decision: [0002](../decisions/0002-accounts-backend.md).

The code is ready and tested against a local Supabase. Production sign-in switches on when the steps below are done and the app is republished. Until then the live site keeps the sample sign-in.

**Keep secrets out of the repo and out of chat.** The database password, service-role key, Google client secret, SMTP password and IPinfo token are entered only in the providers' dashboards or with `supabase secrets set`. The project URL and the publishable (anon) key are public by design and can be committed.

## 1. Supabase project (about 10 minutes)

1. Create an account at supabase.com, then **New project**:
   - Name: `steward`
   - Region: **South Asia (Mumbai)**
   - Database password: generate a strong one and keep it in a password manager.
2. From the repo root, sign in and link the project. These commands ask you to log in in the browser:

   ```bash
   npx supabase login
   ```

   ```bash
   npx supabase link --project-ref YOUR_PROJECT_REF
   ```

3. Create the tables and security rules, then deploy the two server functions:

   ```bash
   npx supabase db push
   ```

   ```bash
   npx supabase functions deploy record-sign-in
   ```

   ```bash
   npx supabase functions deploy delete-account
   ```

4. Allow the app's addresses to call the functions:

   ```bash
   npx supabase secrets set ALLOWED_ORIGINS=https://arunnandewal-happyvibes.github.io,http://localhost:3000
   ```

## 2. Sign-in settings (Supabase dashboard, Authentication)

- **URL configuration.** Site URL: `https://arunnandewal-happyvibes.github.io/steward/`. Redirect URLs: `https://arunnandewal-happyvibes.github.io/steward/**` and `http://localhost:3000/**`.
- **Providers, then Email.** Enabled. Email OTP length: 6. Email OTP expiry: 600 seconds.
- **Email templates.** In both **Magic link** and **Confirm signup**, set the subject to `Your Steward sign-in code`, and paste the body from [`supabase/templates/code.html`](../../supabase/templates/code.html). It uses `{{ .Token }}`, which makes Supabase send a 6-digit code instead of a link.
- **Rate limits.** Keep the defaults to start with. They protect against people guessing codes.

## 3. Email sending (needed before outside users can sign in)

Supabase's built-in sender only delivers to members of the Supabase project, and only a few emails an hour. That's enough for your own first tests, but not for users.

There's no domain yet, so start with Brevo's free plan (300 emails a day):

1. Create a Brevo account. Add and verify a sender address you control, for example a dedicated Gmail such as `steward.earlyaccess@gmail.com`.
2. In Brevo, go to **SMTP & API**, then **SMTP**, and create an SMTP key.
3. In Supabase, go to **Authentication**, then **SMTP settings**, and enable custom SMTP with:
   - Host: `smtp-relay.brevo.com`
   - Port: `587`
   - User and password: from Brevo
   - Sender email: your verified address
   - Sender name: `Steward`

Sending from a Gmail address through another service can land in spam. Move to a Steward domain (for example `no-reply@steward.in`), with SPF and DKIM records, once the domain and trademark are settled.

## 4. Google sign-in

1. In Google Cloud Console, create a project named `Steward`.
2. Set up the **OAuth consent screen**: External, app name `Steward`, your support email, and the scopes `openid`, `email` and `profile` only. Leave it in **Testing**, and add the Google accounts of early-access users as test users (up to 100). Publishing to everyone later may need Google's brand verification, which goes more smoothly once Steward has its own domain.
3. Create the client under **Credentials**, then **Create credentials**, then **OAuth client ID**, as a Web application:
   - Authorised JavaScript origins: `https://arunnandewal-happyvibes.github.io` and `http://localhost:3000`
   - Authorised redirect URI: `https://YOUR_PROJECT_REF.supabase.co/auth/v1/callback`
4. Paste the client ID and secret into Supabase under **Authentication**, then **Providers**, then **Google**, and enable it.

## 5. Approximate location (optional)

Country lookup uses IPinfo's free Lite plan, which gives the country only (no city). Create an IPinfo account, then:

```bash
npx supabase secrets set IPINFO_TOKEN=YOUR_TOKEN
```

Without it, sign-ins still record device, language and time zone, and the location shows as "Not available".

## 6. Switch it on in the app and publish

1. Create `web/.env.production` with the two public values from Supabase (**Project settings**, then **API**):

   ```
   NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=YOUR_PUBLISHABLE_KEY
   ```

2. Publish from `web/`:

   ```bash
   ./scripts/publish-pages.sh
   ```

3. Test on the live site: sign in with an email code; open a few pages and check them on the admin page (after step 7); sign in with Google and complete the one-time verification; open **Your account** from the menu under your name and check the sign-in history; then delete a test account.

## 7. Make the founder an admin (telemetry page)

The admin page (**Admin: product telemetry**, in the menu under your name) shows top pages, top clicks, least-used features, and the exact people behind each one. Only accounts on the admin list can open it. The list can be changed only with SQL; the app itself has no way to change it.

1. The founder signs in on the live site once, so the account exists.
2. In Supabase, open **SQL editor** and run the following, with the founder's email:

   ```sql
   insert into public.admins (user_id)
   select id from auth.users where email = 'FOUNDER_EMAIL'
   on conflict do nothing;
   ```

To remove an admin later, delete their row from `public.admins`.

## 8. Still open after setup

These are tracked in `web/src/lib/compliance.ts`, which the app's Terms and privacy page reads.

- **Log retention.** CERT-In requires 180 days of logs kept in India. Supabase's free plan keeps logs only briefly, so a log drain or a paid plan is needed.
- **Breach procedure.** Write a runbook covering the CERT-In 6-hour and DPDP 72-hour clocks, and name the contact.
- **Agreements with providers.** Supabase, Brevo and IPinfo handle personal data for Steward. Review their terms and data-processing agreements.
