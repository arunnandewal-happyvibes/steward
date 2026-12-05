# Steward

**Your society, professionally stewarded.**

Steward is an all-in-one management product for gated communities in India, starting in Bengaluru. It pairs simple software with a trained team (accountant, CA reviewer, on-site manager) so a volunteer managing committee gets clean books, on-time tax filings, tracked resident issues and a clean handover when the committee changes.

> Status: **clickable prototype.** Product context, architecture principles, research, 13 desktop and 8 mobile screen designs, and a clickable front-end prototype with sample data (`web/`) are in this repo. The prototype has no backend; the production stack is still a separate decision (see [architecture.md](architecture.md) and [ADR 0001](docs/decisions/0001-prototype-stack.md)).

## Run the prototype

Needs Node.js 20 or later.

```bash
npm --prefix web install
```

```bash
npm --prefix web run dev
```

Then open http://localhost:3000. Any email and any 6 digits sign you in. Switch between Treasurer, President and Secretary from the menu at top right; "Reset sample data" in the same menu undoes approvals and the billing publish. Built so far, at desktop and mobile width: sign-in, step-up check, the three role homes, savings and proof report, compliance calendar, billing run review, billing formula setup, Collections (bank reconciliation, unmatched bank credits, dues and ageing, flat ledger), and Approvals and vendors (approvals inbox with bulk one-tap approval of routine bills, bill detail with checks and full trail, bill capture, vendors list, vendor profile with new-vendor and bank-change approvals), and Tax and close (compliance calendar, TDS and GST workspace, filing detail with CA review and committee sign-off, month-end close and committee report, annual audit and income-tax pack). Dues totals are computed from per-flat ledgers, so confirming a bank match updates the flat's ledger, the dues list and the home screen together. Bills are checked for duplicates, contract rate, GST and bank details when captured and again when approved; whoever captures a bill cannot approve it, and TDS is shown only as a draft until a CA confirms it. TDS deposits are summed from the TDS on each vendor payment, and the month cannot close until the books agree with the bank statement. A billing formula change is a proposal: the Treasurer proposes, a second office-bearer approves with a step-up check, and it applies from the next unissued bill. Other sidebar items show a "not built yet" page.

### Try it on a phone or as an installed app

Every screen is laid out for phone (360 px and up), tablet and laptop widths.

- **On a phone:** start the dev server so other devices can reach it, with `npm --prefix web run dev -- -H 0.0.0.0`, then open `http://<your-laptop's-LAN-IP>:3000` on a phone on the same Wi-Fi.
- **Install as an app on a laptop:** in Chrome or Edge, open http://localhost:3000 and choose Install from the address bar. Steward opens in its own window.
- **Install as an app on a phone:** browsers only offer Install or Add to Home Screen over HTTPS (localhost is the only exception), so a phone on the LAN gets the browser view. To try the installed version on a phone, serve the prototype over HTTPS (for example, a preview deployment). Then use Add to Home Screen on iPhone (Safari, Share menu) or Install app on Android (Chrome menu).

Being installable is a property of the prototype. It does not settle how mobile ships in production; that is still an open item in `context.md`.

## Who it is for

The managing committee of a residential society: Treasurer first, then President and Secretary. The primary persona is a volunteer treasurer of a 320-flat Whitefield society who says:

> "I don't mind the work. I mind not knowing if we've done it right."

Resident-facing screens and an internal Steward-team console are out of scope for v1.

## Product principles

1. **Proof of savings is the pitch.** Show, in rupees and with evidence, the penalties, interest, notices and duplicate payments the society avoided. AGM-presentable.
2. **Authenticate once, approve with one tap.** Strong MFA on a trusted device, one-tap routine approvals, fresh step-up checks for high-risk actions.
3. **Continuity is the differentiator.** Documents, filings and open items survive every committee change, with in-platform onboarding for the incoming committee.

Tax and statutory compliance (TDS, GST, income tax, audit, PF/ESI/PT) is the primary goal, delivered through CA-reviewed workflows.

## The 10 workflows

| # | Workflow | v1 order |
|---|---|---|
| 1 | Monthly billing and dues engine | First slice |
| 2 | Collections and daily bank reconciliation | First slice |
| 3 | Vendor onboarding and bill approval | First slice |
| 4 | TDS and GST workflow | After CA sign-off |
| 5 | Month-end close and committee report | First slice |
| 6 | Annual audit and income-tax pack | After CA sign-off |
| 7 | Penalties-avoided report | Capture data from day one |
| 8 | Resident helpdesk with SLAs (committee view) | Later |
| 9 | AGM and committee operations | Later |
| 10 | Committee handover | Later |

Full definitions are in [context.md](context.md#7-the-10-workflows-approved-by-the-founder).

## Repository layout

```
context.md          Product context and decisions so far. Read first.
architecture.md     Architecture principles (no stack yet).
CLAUDE.md           Working agreements for Claude Code sessions.
brand/              Logo (SVG), logo draft and go-to-market flyer.
web/                Clickable prototype (Next.js, TypeScript, Tailwind, sample data only).
design/
  DESIGN.md         Design system (tokens, type, components).
  screens/desktop/  Google Stitch exports at 1440px: code.html + screen.png per screen.
  screens/mobile/   Mobile-width exports of the same screens (same numbering).
docs/
  research/         Competitor analysis, persona, user journey.
  decisions/        Architecture decision records (ADRs).
```

## Viewing the screens

Each folder in [design/screens/desktop](design/screens/desktop) and [design/screens/mobile](design/screens/mobile) has a static `screen.png` and a `code.html` you can open directly in a browser (it loads Tailwind and Google Fonts from CDNs). See [design/screens/README.md](design/screens/README.md) for coverage against the 34-screen inventory and known issues.

## Open items

Trademark and domain check for "Steward", a CA partner for tax rules and filing scope, step-up and two-approver thresholds, pricing, the savings measurement method, and legal review of money and personal-data handling. Details in [context.md](context.md#9-assumptions-and-open-items).

## Caveats

Competitor information comes from public pages and may be incomplete or out of date. Nothing here is tax or legal advice; a CA must confirm all tax treatment. The sample society "Lakeview Residency" and all names and figures in the designs are fictional.

© 2026 Steward. All rights reserved.
