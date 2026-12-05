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

## Sample cast and figures (use these in every new screen)

| Role | Name |
|---|---|
| Treasurer | Arun Menon |
| President | Meera Iyer |
| Secretary | Rahul Deshpande |
| CA reviewer | CA Suresh Rao (Suresh Rao & Associates) |
| Steward accountant | Kavya |
| On-site manager | Imran |

The persona poster uses "Suresh Menon"; that is the research persona, not a screen character.

Financial year: FY 2026-27. Savings this year: ₹2,18,159, always broken down as late-filing penalties avoided ₹84,000, TDS interest and late-return fees avoided ₹18,159, duplicate vendor payments caught ₹58,000, electricity tariff corrected ₹58,000. The TDS item is computed in the prototype from this year's TDS records and a sample baseline (last year's returns 45 days late, two months' interest on deposits); its rules are drafts for the CA. It replaced a typed ₹46,000 "TDS interest avoided" on 5 Dec 2026, because the TDS records could not support that figure. The screen PNGs and Stitch HTML still show ₹2,46,000 and ₹46,000 until they are regenerated. Outstanding dues: ₹3,42,000 (₹2,10,000 / ₹82,000 / ₹34,000 / ₹16,000 by age). Bank reconciliation: 142 of 148 matched.

## Fixes applied (5 Dec 2026)

All 21 screens were corrected in `code.html` and `screen.png` was re-rendered from the corrected code (headless browser, 1440px desktop, 390px mobile at 2x).

- **Brand:** shadows, backdrop blurs, the savings-chart gradient and italic signatures removed. Tokens moved to brand values (ivory `#F7F5EF`, charcoal `#1C1F1D`, mist `#E4E8E1`, dark brass `#8A6420`, brick `#A23B2A`). Font stacks now fall back to `system-ui, sans-serif` and `Georgia, serif`.
- **Fonts on mobile 01 to 04:** the Google Fonts link had a malformed Newsreader axis list and returned HTTP 400, so neither font loaded. Fixed.
- **Logo:** the expired Google-hosted image and the building icons are replaced by [`brand/logo-mark.svg`](../../brand/logo-mark.svg), a placeholder keystone mark. Swap that one file to update every screen.
- **Currency:** mobile billing run review used `¥` 29 times. Now `₹`.
- **Savings:** one breakdown everywhere (see above), including the President homes and the savings report's filter chips.
- **Roles and names:** President and Secretary homes show their own office-bearer. Mobile savings report, compliance calendar and billing run review show the Treasurer. Fixed "Secretary Suresh", "M. Rao" and "Arun Menon (President)".
- **Financial year:** FY 2026-27 in every header. Past-year references (for example last year's AGM minutes) are left as they are.
- **Claims:** "Audit Verified", "Verified Treasury Impact", "100% Retained", "Clean Record", "Fully Compliant", "Bank-grade security", "256-bit encrypted", "Audit Confidence Index 100%", "Society Risk Exposure 0.0%" and the ICAI line replaced with wording the system can back up, such as "Evidence on file", "Savings with evidence" and "All filings on time".
- **Copy:** sign-in asks for "the 6-digit code sent to your registered email or phone" (not a "passkey"). Step-up states "a second approver is needed above ₹50,000" without the invented bye-law number.
- **Treasurer home (desktop):** approvals card reads "showing 3 of 7".

## Still open

1. **₹50,000 step-up and two-approver threshold** is a placeholder until the founder sets it.
2. **Final logo.** `brand/logo-mark.svg` is a stand-in.
3. **Screenshots are renders, not Stitch exports.** They match the corrected code; if a screen is regenerated in Stitch, re-check it against this list.
4. **Billing run review (desktop 08)** cites "Bye-Laws (Clause 14B) & KA Apartment Ownership Act 1972" as the basis for the formula. That needs confirming per society before real use.
5. **Mobile step-up (02)** shows the sheet over a dimmed approvals list. The list behind it is not designed as its own mobile screen yet (group D).
