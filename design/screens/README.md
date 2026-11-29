# Screens

Google Stitch exports for the committee workspace, desktop web at 1440px. Each folder holds `screen.png` (rendered) and `code.html` (static, Tailwind via CDN). Sample society: Lakeview Residency, 320 flats (fictional).

## Coverage: 13 of 34 screens

| Group | Screen | Status |
|---|---|---|
| A. Access | 01 Sign-in (OTP, trust this device) | Done |
| | 02 Step-up verification modal | Done |
| B. Home and savings | 03 Treasurer home | Done |
| | 04 President home | Done |
| | 05 Secretary home | Done |
| | 06 Savings and proof report | Done |
| | 07 Compliance calendar and filing tracker | Done |
| C. Billing and collections | 08 Billing run review | Done |
| | 09 Billing formula setup | Done |
| | 10 Dues and ageing | Done |
| | 11 Flat ledger detail | Done |
| | 12 Collections and bank reconciliation | Done |
| | 13 Unmatched entries | Done |
| D. Approvals and vendors | Approvals inbox, approval detail, vendors list, vendor profile, new bill capture | To design (5) |
| E. Tax and close | Tax and filings workspace, filing detail, month-end close and report, audit and income-tax pack | To design (4) |
| F. Helpdesk | Overview, ticket detail, monthly SLA report | To design (3) |
| G. AGM and meetings | Planner, AGM pack builder, live attendance and voting, minutes draft | To design (4) |
| H. Continuity | Vault, statutory registers, handover centre, incoming-committee onboarding, roles and access transfer | To design (5) |

Group D is part of the v1 first slice (workflow 3) and is the most important gap.

## Known issues (review of 29 Nov 2026)

1. **Italics in the savings report (06).** Three signature names use `italic font-serif`. Brand rule is upright type only.
2. **Wrong role on President and Secretary homes (04, 05).** The header shows "Arun Menon, Treasurer" on both. Each role view should show the matching office-bearer.
3. **Broken logo.** 12 screens load the logo from an expiring Google-hosted URL, so it renders as alt text. Replace with a file from `brand/` once the final logo is chosen.
4. **Token drift between Stitch and the brand.** The Tailwind config and `DESIGN.md` front-matter use a generated palette (`primary #013625`, `surface #f8faf6`) and `DEFAULT` radius `0.25rem`, while the brand specifies forest `#1E4D3A`, ivory `#F7F5EF` and 8px radius. Treat the brand values in `context.md` as the source of truth when building tokens.
5. **Treasurer home lists "Pending Approvals (7)" but shows 3 rows.** Fine for a preview card, but label it "Showing 3 of 7" so the count is not misread.
6. **Names differ across artefacts.** The persona is "Suresh Menon"; screens use "Arun Menon" as treasurer and "CA Suresh Rao" as the CA. Pick one sample cast.

Figures checked and consistent on 03: savings parts add to ₹2,46,000; ageing buckets add to the ₹3,42,000 outstanding; 142 of 148 entries matched is 96%.
