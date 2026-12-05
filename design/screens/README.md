# Screens

Google Stitch exports for the committee workspace. Each folder holds `screen.png` (rendered) and `code.html` (static, Tailwind via CDN). The same number means the same screen on desktop and mobile. Sample society: Lakeview Residency, 320 flats (fictional).

- `desktop/`: 1440px web layout with a left sidebar.
- `mobile/`: mobile-width layout with a bottom navigation bar (Home, Approvals, Billing, Vault, More). Added 5 Dec 2026.

Both share the design system in [`../DESIGN.md`](../DESIGN.md). Where it differs from the brand rules in `context.md`, the brand rules win.

## Coverage: 13 of 34 desktop, 8 of 34 mobile

| Group | Screen | Desktop | Mobile |
|---|---|---|---|
| A. Access | 01 Sign-in (OTP, trust this device) | Done | Done |
| | 02 Step-up verification modal | Done | Done |
| B. Home and savings | 03 Treasurer home | Done | Done |
| | 04 President home | Done | Done |
| | 05 Secretary home | Done | Done |
| | 06 Savings and proof report | Done | Done |
| | 07 Compliance calendar and filing tracker | Done | Done |
| C. Billing and collections | 08 Billing run review | Done | Done |
| | 09 Billing formula setup | Done | To design |
| | 10 Dues and ageing | Done | To design |
| | 11 Flat ledger detail | Done | To design |
| | 12 Collections and bank reconciliation | Done | To design |
| | 13 Unmatched entries | Done | To design |
| D. Approvals and vendors | Approvals inbox, approval detail, vendors list, vendor profile, new bill capture | To design (5) | To design (5) |
| E. Tax and close | Tax and filings workspace, filing detail, month-end close and report, audit and income-tax pack | To design (4) | To design (4) |
| F. Helpdesk | Overview, ticket detail, monthly SLA report | To design (3) | To design (3) |
| G. AGM and meetings | Planner, AGM pack builder, live attendance and voting, minutes draft | To design (4) | To design (4) |
| H. Continuity | Vault, statutory registers, handover centre, incoming-committee onboarding, roles and access transfer | To design (5) | To design (5) |

Group D is part of the v1 first slice (workflow 3) and is the most important gap. On mobile, the bottom bar already links to Approvals and Vault, neither of which has a screen yet.

Not every screen needs a full mobile layout. Approvals, step-up, homes, savings and the compliance calendar are what a committee member checks on the phone. Setup-heavy screens such as billing formula setup and bank reconciliation could stay desktop-first. That is a design decision still to make.

## Known issues: desktop (review of 29 Nov 2026)

1. **Italics in the savings report (06).** Three signature names use `italic font-serif`. Brand rule is upright type only.
2. **Wrong role on President and Secretary homes (04, 05).** The header shows "Arun Menon, Treasurer" on both. Each role view should show the matching office-bearer.
3. **Broken logo.** 12 screens load the logo from an expiring Google-hosted URL, so it renders as alt text. Replace with a file from `brand/` once the final logo is chosen.
4. **Token drift between Stitch and the brand.** The Tailwind config and `DESIGN.md` front-matter use a generated palette (`primary #013625`, `surface #f8faf6`) and `DEFAULT` radius `0.25rem`, while the brand specifies forest `#1E4D3A`, ivory `#F7F5EF` and 8px radius. Treat the brand values in `context.md` as the source of truth when building tokens.
5. **Treasurer home lists "Pending Approvals (7)" but shows 3 rows.** Fine for a preview card, but label it "Showing 3 of 7" so the count is not misread.
6. **Names differ across artefacts.** The persona is "Suresh Menon"; screens use "Arun Menon" as treasurer and "CA Suresh Rao" as the CA. Pick one sample cast.

Figures checked and consistent on desktop 03: savings parts add to ₹2,46,000; ageing buckets add to the ₹3,42,000 outstanding; 142 of 148 entries matched is 96%.

## Known issues: mobile (review of 5 Dec 2026)

1. **Wrong currency on billing run review (08).** Every amount uses `¥` (yen) instead of `₹`: 29 times in the code and visible in the screenshot.
2. **Three different savings breakdowns for the same ₹2,46,000.** Treasurer home (03): late filing ₹84,000, TDS interest ₹46,000, duplicate bills ₹58,000, GST notice ₹58,000. President home (04): vendor AMCs ₹1,18,000, solar tariff ₹84,500, rebates ₹43,500. Savings report (06): late filing, TDS interest, duplicate invoices, then "tariff recalibration" ₹58,000 instead of the GST notice. Savings proof is the lead pitch, so the breakdown must be the same everywhere and match the desktop.
3. **Claims the system cannot yet evidence.** Labels such as "Audit Verified", "Verified Treasury Impact", "100% Retained", "Clean Record", "Fully Compliant (GST/TDS)", "Bank-grade security" and "256-bit encrypted ledger entry". These need a defined evidence standard (open item) or softer wording before real use.
4. **Shadows on all 8 screens and a gradient on the President savings chart (04).** The brand calls for flat design with no shadows or gradients.
5. **Wrong role chip, as on desktop.** President home (04) shows a "Treasurer" chip under a "Meera Iyer, President" briefing. Savings report (06), compliance calendar (07) and billing run review (08) show "Secretary", though the treasurer owns billing and savings.
6. **Fiscal years disagree.** Treasurer home says FY 2024–25, Secretary home and the compliance header say FY 2025–26, others say FY 2026–27. Desktop uses FY 2026–27 throughout.
7. **Body text renders in a serif fallback in screens 01 to 04.** The Tailwind font stacks list only `Manrope` with no `sans-serif` fallback, so when the web font is slow the browser falls back to a serif. Add fallbacks when building tokens.
8. **Step-up screenshot (02) shows only the lower half of the modal** over a blank page, and quotes "Bye-Law 42B: dual sign-off above ₹50,000". The thresholds are still an open decision, so treat ₹50,000 as a placeholder.
9. **Sign-in copy (01) mixes terms.** It asks for "the passkey sent to your official officer registry address" while showing a 6-digit OTP. A passkey is a device credential, not something sent. Also, the header uses a building icon, not the keystone mark.
10. **More cast drift.** The secretary is "Rahul Deshpande" on 05 but "Secretary Suresh" on 04.
