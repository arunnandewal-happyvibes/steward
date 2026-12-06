# 0002: Accounts and sign-in on Supabase (Mumbai) for early access

- **Status:** Accepted
- **Date:** 06 Dec 2026
- **Deciders:** Arun Nandewal (founder)
- **Principles served:** architecture.md 3.4 (isolation in the data layer), 3.5 (authentication), 3.7 (server-side authorisation), 3.8 (data protection, residency)

## Context

The founder asked for real, secure sign-in for early-access users: Google sign-in or a one-time code sent to the user's email, with every account confirming its email once with a code. The app is hosted as static files on GitHub Pages, so it has no server of its own to send or check codes or to store accounts. The year-1 scale is a pilot of 1 to 5 societies, and the mobile app is an installable web app (decided 6 Dec 2026).

## Options considered

1. **Supabase, Mumbai region.** Built-in Google sign-in and 6-digit email codes; Postgres with row-level security, so each user's rows are protected in the database rather than only in screens; data stored in India; small server functions for work that needs a secret; free tier covers the pilot. Cons: another vendor, and its default email sender only reaches the project team, so a sending service is needed.
2. **Firebase Authentication.** Easy Google sign-in. Cons: email verification is a link rather than a 6-digit code unless we build our own code service; Firestore security rules are a weaker fit for the ledger's relational, append-only model.
3. **Our own server.** Full control. Cons: we would build and secure code storage, rate limits, sessions and hosting ourselves before any product work, which conflicts with 3.13 (simplest structure first).

## Decision

Use Supabase in the Mumbai region for accounts. Sign-in is Google or a 6-digit email code (10-minute expiry). The database marks an email as verified only when the user's current session was created by entering an emailed code in the last 10 minutes (`verify_email()`), so the browser can't set it. Profiles and sign-in history have row-level security: each user reads only their own rows. Server functions record each sign-in (approximate location from the network, shortened IP) and let users delete their own account.

This decides accounts only. The ledger, tenancy and the rest of the stack still go through the evaluation in architecture.md section 9; Supabase is a candidate there, not the answer.

## Consequences

- The static app now talks to one outside service. The publishable key in the app is public by design; the service-role key stays in Supabase and never reaches the browser or the repo.
- Real personal data (email, name, sign-in details) is now held, so the DPDP breach procedure, CERT-In log retention and agreements with service providers move from "later" to "now" in `web/src/lib/compliance.ts`.
- Needs a sending service for codes and, optionally, a location lookup service. Setup steps: `docs/setup/accounts-and-auth.md`.
- Still to decide (decision record 4 in the queue): trusted devices, step-up checks, recovery, and multi-factor rules for committee roles.
- Revisit if the full stack evaluation chooses a different platform, or if pilot volumes exceed the free tier.
