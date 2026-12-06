# Steward: what it takes to launch the real product

Status: draft, 6 Dec 2026. Written when the founder decided to build the real product instead of publishing the prototype as a demo. Nothing here is legal, tax or security advice; each item marked for a lawyer, CA or security specialist needs their sign-off.

## 1. Where we are

- `web/` is a clickable prototype. It has no server and no database. The sign-in accepts any code, and every visitor's changes stay in their own browser. It must not hold real society data.
- The real product needs what `architecture.md` describes: real multi-factor sign-in, a server that enforces roles and tenant isolation, an append-only ledger, an audit trail, a document vault, background jobs, backups and monitoring. None of that exists yet.
- The prototype stays useful. It is the agreed design for workflows 1, 2, 3, 5, 4 and 6, and the real product's screens can be built from it.
- The sample society was renamed on 6 Dec 2026 from "Lakeview Residency" (a real apartment community in Bengaluru) to the fictional "Amberwood Enclave". Two vendors with real brand names (Otis, Prestige) became "Verticor Lifts" and "Ampwise Power Backup". The design PNGs still show the old names.

## 2. Legal and regulatory requirements found

| Area | What applies | What it means for Steward | Owner |
| --- | --- | --- | --- |
| Personal data | Digital Personal Data Protection Act 2023 and DPDP Rules 2025, notified 14 Nov 2025 with a phased rollout of up to 18 months. Core duties (notices, security safeguards, breach reporting, retention) apply from about May 2027. | Residents' and committee members' names, phones, flats and dues are personal data. The society is likely the data fiduciary and Steward its processor, under a written contract. Breaches go to the Data Protection Board and to affected people, with a detailed report within 72 hours. Build to these duties from day one, since launch will land close to May 2027. | Lawyer |
| Cyber incidents | CERT-In Directions of 28 Apr 2022 (in force since 27 Jun 2022). | Report listed cyber incidents to CERT-In within 6 hours of noticing them. Keep logs of all systems for a rolling 180 days, with a copy in India. Sync clocks to an approved time source. Name a point of contact. | Founder, security specialist |
| SMS one-time codes | TRAI rules for commercial SMS (DLT). | Before Steward can send OTP SMS, a registered business must register itself, a sender ID and each message template on a DLT platform, usually through the SMS provider. This takes days to weeks. | Founder |
| Money | RBI rules for payment aggregators. Firms that collect money on behalf of others need RBI authorisation and an escrow account. | v1 must not collect or hold society money. Residents pay into the society's own bank account (UPI or bank transfer), and Steward only reads and reconciles statements. This matches `architecture.md` 3.11. | Lawyer to confirm |
| Tax | Income Tax Act (TDS), GST law. | The rules on screen are drafts. A CA partner signs off each rule, and the scope of what Steward files, before any real figure is used. | CA partner |
| Society law | Karnataka laws for apartment owners' associations, co-operative societies or registered societies, depending on how each society is registered. | Audits, registers, AGM notices and handover duties differ by registration type. The rules engine must hold them per society. | Lawyer, CA |
| Electronic records and approvals | Information Technology Act 2000. | Whether a one-tap approval counts as a valid committee resolution for a society, and what record to keep, needs a view before approvals replace paper. | Lawyer |
| Brand | Trademark law. | "Steward" is a common word. Check it in the relevant classes before buying the domain or launching publicly. | Founder, trademark attorney |

## 3. Security baseline before any real data

From `architecture.md`, the following must be in place before the first society's data goes in:

- Multi-factor sign-in with trusted devices, and step-up checks enforced on the server.
- Tenant isolation enforced in the database, with tests that try to cross tenants.
- An append-only ledger and audit trail. Encryption in transit and at rest. Secrets kept in a managed store.
- Hosting in an Indian region. Logs kept 180 days in India. Backups that have been restored in a test.
- An incident runbook that covers the CERT-In 6-hour and DPDP 72-hour clocks, with a named on-call person.
- An independent penetration test before the first society goes live.

## 4. Pending from the founder

Blocking: the build can't start without these.

1. **Legal entity.** The company that will sign contracts with societies and own the cloud, SMS and domain accounts. DLT registration and contracts need it.
2. **Budget and scale for year 1.** Monthly infrastructure budget, number of societies, and flats per society. These set the non-functional targets in `architecture.md` section 6.
3. **Who builds and runs it.** Claude Code working with the founder, a hired developer, or an agency. Someone must be on call for incidents.
4. **Mobile delivery.** Responsive web app (installable), or a native app. This affects sign-in (passkeys, biometrics) and push notifications for approvals.

Needed before the first society goes live:

5. **Lawyer.** DPDP roles and the contract with societies, privacy notice and terms, the position on money, electronic approvals.
6. **CA partner.** Sign-off of the TDS and GST rules and of the filing scope.
7. **Approval thresholds.** The amount that triggers a step-up check, and the two-approver amount (₹50,000 is a placeholder).
8. **Pilot society.** One committee willing to run on Steward, ideally alongside its current books for 2 or 3 months.
9. **Accounts, created by the founder.** Cloud provider (India region), domain, email sending, SMS provider with DLT, error and log monitoring. Claude can't create accounts or handle their passwords; the founder creates them and grants scoped access.
10. **Trademark and domain check** for "Steward".
11. **Savings baseline method.** How "avoided" is measured and what evidence each claim needs (`context.md` section 9).

## 5. Proposed path

1. **Decisions (this week).** Settle items 1 to 4 above. Write the first decision records: tenant isolation, ledger, authentication and step-up, audit (`architecture.md` section 5).
2. **Stack evaluation.** Score options against `architecture.md` with a written scorecard, and record the choice in `docs/decisions/0002-...`. The prototype's Next.js choice (decision 0001) does not decide this.
3. **Foundation.** Environments, pipeline, security baseline, identity and access, tenancy, ledger, audit.
4. **First slice.** Workflows 1, 2, 3 and 5, with savings evidence captured from day one.
5. **Private pilot.** One society, invited users only, alongside its existing books.
6. **Launch.** Once the pilot's books match, the pen test is closed, and legal and CA sign-offs are in.

## Sources (read 6 Dec 2026)

- PIB, "DPDP Rules, 2025 Notified": https://static.pib.gov.in/WriteReadData/specificdocs/documents/2025/nov/doc20251117695301.pdf
- CERT-In Directions under section 70B(6), 28 Apr 2022: https://www.cert-in.org.in/PDF/CERT-In_Directions_70B_28.04.2022.pdf
- RBI directions on payment aggregators (escrow requirement): https://rbi.org.in/Scripts/NotificationUser.aspx?Id=12896&Mode=0
- GitHub Pages limits (relevant if a demo is ever hosted there): https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits
- TRAI DLT registration for commercial SMS, as described by SMS providers (for example https://businessrights.in/dlt-implementation/); confirm with the chosen provider.
