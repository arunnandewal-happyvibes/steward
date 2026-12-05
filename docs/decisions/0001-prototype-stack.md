# 0001: Stack for the clickable prototype

- **Status:** Accepted
- **Date:** 05 Dec 2026
- **Deciders:** Arun Nandewal (founder)
- **Principles served:** architecture.md 3.19 (thin client, one token source, responsive, Indian formats), 3.13 (simplest structure with clean seams), 3.1 (exact money)

## Context

The founder wants to use the product on localhost and give feedback in small steps. The 21 Stitch screens are written in Tailwind, the product must work at desktop and mobile width, and the real backend (tenant isolation, ledger, audit, sign-in) needs decisions 1 to 6 in the queue first.

## Options considered

1. **Next.js + TypeScript + Tailwind.** Pros: Tailwind tokens carry over from the designs; one responsive codebase; server rendering and route handlers give a place for server-side authorisation later; large ecosystem. Cons: framework conventions to follow; heavier than a plain single-page app.
2. **Vite + React + TypeScript + Tailwind.** Pros: lighter, faster to start. Cons: front end only, so a separate backend service is needed later.
3. **Write the full scorecard first.** Pros: complete comparison before code. Cons: nothing to click for the founder yet.

## Decision

Build a **clickable prototype** in `web/` with **Next.js 15 (App Router), TypeScript and Tailwind CSS 4**. Data is sample data held in the app (Lakeview Residency). There is no database, no real sign-in and no network calls to Steward services. Approvals change state in the browser only.

Rules the prototype keeps from day one, so they carry into the real build:

- Money is integer paise (`Paise` type) and formatted in the Indian system (`₹4,25,000`). No floating-point money.
- Dates display as `12 Dec 2026`.
- Brand tokens live in one place (`web/src/app/globals.css`) and follow `context.md`.
- Fonts are self-hosted at build time via `next/font` (Manrope, Newsreader); upright only.
- Savings figures shown are tied to sample evidence records, never free-floating numbers.

## Consequences

- Fast iteration on layout, copy and flows with the founder.
- The backend stack is **not** chosen by this record. When the prototype has settled the flows, a scorecard will compare backend options (a Postgres database with row-level security is the leading candidate for tenant isolation) and record it as a new decision.
- Anything security-related in the prototype (OTP, trusted device, step-up) is a visual stand-in and must not be mistaken for working controls.
- Revisit if mobile is confirmed as a native app rather than responsive web.
