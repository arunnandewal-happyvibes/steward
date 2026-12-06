# Decision records

Every significant decision gets a short record here (see [architecture.md](../../architecture.md#0-how-to-use-this-document)). Copy [0000-template.md](0000-template.md) to `NNNN-short-title.md` and fill it in.

## Queue (from architecture.md section 5)

| # | Decision | Status |
|---|---|---|
| 1 | Tenant isolation model and how it is enforced and tested | Not started |
| 2 | Ledger design: account structure, period close, reversal rules | Not started |
| 3 | Rules layer: how a CA reviews, signs off and releases a rule version | Not started |
| 4 | Authentication methods, device-trust model, recovery model | Partly: accounts and sign-in in [0002](0002-accounts-backend.md); device trust, step-up and recovery open |
| 5 | Step-up risk policy and approval chain model | Not started |
| 6 | Audit event model and tamper evidence | Not started |
| 7 | Document store: versioning, retention, scanning, export | Not started |
| 8 | Workflow model for long-running, human-in-the-loop processes | Not started |
| 9 | Savings evidence model: what counts, baseline, proof standard | Not started |
| 10 | Bank, payment and messaging integration approach (subject to legal review) | Not started |
| 11 | Backup, recovery and availability objectives | Not started |
| 12 | Data residency, retention and deletion policy | Not started |
| 13 | Environment and release strategy | Not started |
| 14 | Technology stack (scorecard against the principles) | Prototype front end: [0001](0001-prototype-stack.md). Production stack waiting on founder |
