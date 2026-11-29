# Steward: Architecture Principles

Status: draft v0.1, 29 November 2026. This document defines principles, not a technology stack. The stack will be evaluated and chosen when building starts, and each choice must be justified against the principles below. Read `context.md` first.

---

## 0. How to use this document

- Each principle is a rule that a design or code review can check. "Must" is a requirement. "Should" is a default that needs a written reason to depart from.
- Every significant decision gets a short decision record: context, options, choice, consequences, and the principle it serves.
- Items marked **Open** need a decision from the founder or a specialist (legal, CA, security) before they are built.

## 1. What the architecture must achieve

Steward handles money records, tax filings and personal data for societies run by rotating volunteers. The architecture exists to make five things true:

1. **Correctness.** The books are right, every number can be traced to its source, and a filing can be defended to an auditor.
2. **Trust.** Only the right person can see or do the right thing, and every material action is recorded.
3. **Evidence of savings.** Every "saved or avoided" claim is backed by records the system holds.
4. **Continuity.** Nothing important lives in a person's head, inbox or phone. A new committee inherits a complete, retrievable record.
5. **Operability.** A small team can run, change and recover the system safely.

## 2. Product-driven architectural drivers

| Product principle | What it demands of the architecture |
| --- | --- |
| Proof of savings | An append-only event record of deadlines, filings, penalties risks caught and payments. Savings are computed from evidence, with a stored baseline and a reproducible method. |
| Authenticate once, approve with one tap | Strong sign-in, trusted-device binding, session and risk rules, step-up checks for sensitive actions, and tamper-evident approval records. |
| Continuity | A durable, versioned, searchable document and record store. Roles and access that transfer cleanly. Handover as a first-class process, not an export. |
| Tax and compliance as a primary goal | A rules layer that is versioned, reviewable by a CA, effective-dated and testable, separate from application code paths. |
| Dedicated team plus technology | Internal roles (accountant, CA reviewer, on-site manager) with narrower, audited access to many societies. |

## 3. Core principles

### 3.1 Money and records are correct by construction
- Financial data is stored as an **append-only ledger**. Corrections are new entries that reverse or adjust, never edits or deletes.
- Use double-entry bookkeeping semantics. Every transaction balances.
- Money is stored as exact amounts in the smallest currency unit with an explicit currency. No floating-point arithmetic for money.
- Periods can be **closed**. A closed period cannot change without a recorded, authorised reopening.
- Every derived figure (dues, ageing, TDS, GST, savings) can be traced back to the source entries that produced it.
- Reports are reproducible: the same inputs and rules version always give the same output.
- Operations that move or commit money are **idempotent**. A repeated request never double-posts.

### 3.2 Compliance rules are data, not scattered code
- Tax and statutory rules (thresholds, rates, sections, due dates) live in a **versioned, effective-dated rules layer**, with the source of each rule recorded.
- Each rule change is reviewed and signed off by a qualified CA before release, and the version used for any computation is stored with the result.
- Rules have automated tests built from CA-approved examples.
- Any computation touching tax is shown as a **draft** until a human reviewer approves it, and the system records who approved what and when.
- The system must be able to say which rule version produced any past figure.
- **Open:** exact filing scope per tax type and who is the filer of record.

### 3.3 Everything important is evidenced and auditable
- Material actions (approvals, payments, filings, access changes, document changes, period closes) write an **audit event** with who, what, when, from where, on which object, and before and after values where relevant.
- Audit events are append-only, tamper-evident, and stored separately from normal application data with stricter access.
- Approval records capture the exact thing approved (a snapshot), not just a reference that could change later.
- Savings claims are computed only from audited events. If the evidence is missing, the claim is not made.
- Audit data is retained according to a retention policy agreed with legal advice, and is exportable for auditors.

### 3.4 Multi-tenancy with hard isolation
- Each society is a tenant. **Tenant isolation is enforced at the data layer, not only in application code.** A bug in a screen must not be able to show one society's data to another.
- Every record carries its tenant, and every query is scoped by it. Cross-tenant access is only possible for explicitly defined internal roles and is logged.
- Tenant-level encryption keys or an equivalent mechanism should be considered, so one tenant's data can be exported or destroyed cleanly.
- Per-tenant configuration (billing formulas, thresholds, roles) is data, not code branches.
- Noisy-neighbour protection: one tenant's load must not degrade others.
- Isolation is tested automatically, including negative tests that try to cross tenants.

### 3.5 Authentication
- Multi-factor authentication is **required** for all users. Single factor is never accepted for committee or internal roles.
- Support one-time codes and platform-bound credentials (such as passkeys or device biometrics). Phishing-resistant methods are preferred, and weaker methods such as SMS codes are used only where users need them, with compensating controls.
- **Trusted devices:** a user can trust a device for a limited period. Trust is bound to the device, expires, and is revocable by the user and administrators. A lost device can be cut off immediately.
- Sessions are short-lived, rotate, and can be revoked. Inactivity timeouts apply.
- Account recovery is as strong as sign-in. It must not become the weak path. Recovery for office-bearers involves a second office-bearer or a Steward verification step.
- Brute force, credential stuffing and enumeration protections are required (rate limits, lockouts with care, uniform error messages).
- Identity is separated from roles: one person may be an office-bearer in one society, a resident in another, and may change roles over time.

### 3.6 Step-up authentication and one-tap approvals
- The approval experience must be one tap for routine items. That speed must not weaken control.
- A **risk policy** decides when a fresh check is needed. Inputs include amount, vendor status (new or changed bank details), time since last check, device trust, location anomalies and the type of action. **Open:** thresholds, to be set by the founder with each society's input.
- Step-up checks are tied to the specific action, short-lived and single-use. Approving one thing does not approve another.
- Approvals require **separation of duties**: the requester cannot be the sole approver, and the system enforces approver chains per society policy.
- Approval links sent by email or message must not authorise anything by themselves. They lead to an authenticated session.
- All approvals show the approver what they are approving, clearly and completely, before the tap. The stored record matches what was shown.
- Changes to bank details, approval thresholds and approver lists are themselves high-risk actions with step-up checks and notifications to other office-bearers.

### 3.7 Authorization
- Access control is **role-based with tenant and resource scope**, with attribute checks where needed (amount, status, ownership). Deny by default.
- Roles: committee roles (President, Secretary, Treasurer, other office-bearers), internal roles (accountant, CA reviewer, on-site manager, support, administrator), and future resident roles. Permissions are defined centrally, not scattered through screens.
- Internal staff get **least privilege**, scoped to the societies they serve, and time-bound for support access. Support access to a society's data is logged, visible to the society, and requires a reason.
- Authorisation is checked on the server for every action and every data read. Hiding a button is never the control.
- Separation of duties and maker-checker rules are part of the authorisation model.
- Changes to roles and access are audited and require approval by an appropriate role.
- **Access transfer for handover** is a first-class operation: add the incoming office-bearers, review pending items, and revoke the outgoing ones, atomically and with a record.

### 3.8 Data protection and privacy
- Classify data: financial records, personal data of residents and members, identity and credentials, documents, and operational logs. Apply controls by class.
- Collect the minimum personal data needed. Store only what a feature requires.
- Encrypt data **in transit** and **at rest**. Sensitive fields get additional protection and tight access.
- Secrets are never in code or logs and are managed, rotated and audited.
- Personal data is masked by default in logs, analytics and support views.
- Support data subject rights where applicable: access, correction and deletion, balanced against legal retention duties. **Open:** legal review of applicable data-protection law and retention periods for Indian societies and financial records, and decisions on data residency.
- Residents' data belongs to the society as controller or to Steward as processor. **Open:** settle roles and contracts before onboarding the first society.
- Backups are encrypted, access-controlled and tested. Deletion has a defined path that includes backups and derived data.

### 3.9 Documents and the continuity vault
- Documents are stored **immutably with versions**. Replacing a document creates a new version and keeps the old one.
- Every document has metadata: type, owner, linked records (such as the vendor, filing or meeting), source (uploaded or auto-filed by a workflow), retention label and who can see it.
- Documents are scanned for malware on upload, type-checked, size-limited, and never executed or served from a trusted origin.
- Content is indexed for retrieval (search by type, date, vendor, text). Retrieval respects tenant and role access.
- Workflows file their outputs into the vault automatically, with links back to the records they came from.
- Retention and legal hold are supported. Deletion needs authorisation and leaves an audit record.
- The vault is exportable in full in open formats, so a society is never locked in.
- Continuity checks: the system can report what a committee must hand over and what is missing (for example, missing registers or expiring contracts).

### 3.10 Workflow and process reliability
- Long-running business processes (billing runs, reconciliation, filing, close, handover) are modelled as **explicit workflows with states**, steps, owners and deadlines, not hidden in screens.
- Every step is **idempotent, retryable and observable**. Failures surface to a named owner with a clear next action, never silently.
- Human-in-the-loop steps (accountant review, CA review, committee approval) are first-class. The system tracks who is waiting on whom and escalates on deadlines.
- Deadlines come from the rules layer, and reminders and escalations are driven from them.
- Scheduled work (monthly runs, reminders, reconciliation) is reliable, monitored and safe to re-run. Missed runs are detected.
- Workflows can be paused, corrected and resumed without corrupting records.

### 3.11 Integrations and external dependencies
- External systems (banks, payment providers, messaging, identity, tax portals, accounting tools) sit behind **adapters** with clear contracts, so providers can change without changing the core.
- Integrations assume failure: timeouts, retries with backoff, idempotency keys, dead-letter handling, and reconciliation against the source of truth.
- Inbound data (bank statements, webhooks, uploaded invoices) is **untrusted**: validated, authenticated and deduplicated.
- Credentials for integrations are scoped, rotated and stored securely. Webhooks are verified.
- Dependence on a single provider for a critical function (payments, messaging, identity) is a recorded risk with a fallback plan.
- **Open:** which bank and payment integrations are possible and legally permitted, and the regulatory position on holding or moving society funds. Steward must not hold funds unless legal advice says it can.

### 3.12 Notifications and communication
- Notifications are reliable, deduplicated and respect user preferences and legal requirements for consent.
- Sensitive content is not sent in notification text. Messages point to authenticated pages.
- Delivery is tracked, failures are retried, and critical notices (for example, a statutory meeting notice) have proof of delivery.
- Messages are templated, versioned and localisable.

### 3.13 Scalability and performance
- Design for **many tenants of moderate size**, with spiky load around month start, month end, filing deadlines and AGMs. Plan capacity for these peaks.
- Stateless application tiers that scale horizontally. State lives in managed, replicated stores.
- Heavy work (billing runs, report generation, document processing, reconciliation) runs **asynchronously** and in the background, off the user's request path, with progress visible.
- Reports and dashboards are served from precomputed or incrementally maintained data where needed, with correctness checks against the ledger.
- Set explicit **service-level objectives** (latency, availability, job completion times for month-start billing and daily reconciliation) and test against them.
- Load tests mimic peak patterns before launch and after major changes.
- Avoid premature distribution: start with the simplest structure that meets the objectives and has clear seams to split later. Boundaries follow the domain (billing, collections, vendors, tax, helpdesk, meetings, vault, identity, audit).

### 3.14 Reliability, resilience and disaster recovery
- Define **recovery point and recovery time objectives** per data class. **Open:** values to be set with the founder. The ledger and audit trail have the strictest.
- Automated, encrypted, off-site backups with regular **restore tests**. A backup that has never been restored is not a backup.
- Multi-zone deployment for critical services. Plan for graceful degradation: if a non-critical feature fails, approvals and the ledger keep working.
- Safe releases: staged rollout, automatic rollback, feature flags, and database changes that are backward-compatible and reversible.
- Incident response is defined before launch: severity levels, on-call, communication to societies, and post-incident reviews.
- Data corruption and mistaken bulk operations have a recovery path (point-in-time recovery and ledger reversals).

### 3.15 Security engineering
- Follow secure-by-default design with a recorded **threat model**. Prioritise threats such as account takeover of a treasurer, forged vendor bank-detail changes, malicious invoices, insider misuse, cross-tenant leakage, and tampering with savings evidence.
- Protect against common web risks (injection, cross-site scripting and request forgery, broken access control, insecure deserialisation, server-side request forgery, unsafe file handling, and similar). Apply standard security headers, strict input validation and output encoding.
- Rate limiting and abuse detection on authentication, approvals, uploads and public endpoints.
- Dependencies are tracked, scanned and updated. A software bill of materials is kept. Build pipelines are protected and artefacts are signed where practical.
- Infrastructure is defined as code, reviewed, and reproducible. No manual changes in production.
- Network segmentation, least-privilege service identities, and no shared credentials.
- Security testing: static and dynamic analysis in the pipeline, regular independent penetration tests, and a vulnerability disclosure path.
- Production data is not used in development or testing without protection (masking or synthetic data).
- Internal staff devices and access follow a security baseline, since they can reach many societies.
- **Open:** applicable compliance frameworks to target (for example, a recognised security certification) and when.

### 3.16 Observability and operations
- Structured logs, metrics and traces for every request and job, correlated by tenant and request, with personal data masked.
- Business-level monitoring in addition to technical: billing runs completed, reconciliation exceptions, deadlines at risk, approvals stuck, filings overdue.
- Alerting is actionable and tied to owners and runbooks. Alert fatigue is treated as a defect.
- Runbooks exist for common operations and incidents.
- Operational tooling for internal staff is built with the same security and audit rules as customer features.
- Cost is observed per tenant and per feature so pricing and architecture decisions use real data.

### 3.17 Data architecture and analytics
- A clear separation between the **system of record** (ledger, documents, audit) and derived views (dashboards, reports, search indexes). Derived data can always be rebuilt from the record.
- Schema changes are versioned, reviewed and backward-compatible.
- Data quality checks run continuously: ledger balances, reconciliation totals, referential integrity, and duplicate detection (for example, duplicate vendor invoices).
- Analytics uses de-identified data where possible and never exposes one tenant's data to another. Cross-society benchmarks, if offered, are aggregated and anonymised with minimum group sizes.
- Savings analytics are reproducible from stored evidence and a stored baseline method, and any change to the method is versioned.

### 3.18 AI and automation
- Automation (for example, invoice field extraction, reconciliation matching, ticket routing, minutes drafting) is **assistive and reviewable**. A person confirms anything that affects money, tax, access or official records.
- Every automated suggestion records its input, output, confidence and the human decision.
- Models and prompts are versioned and tested on representative samples before release. Failures degrade to manual handling.
- Society data is not used to train models without explicit contractual permission. Provider data-handling terms are reviewed before use.
- Automated output is labelled as such, and it is never the sole basis for a filing.
- Guard against prompt injection and untrusted content in documents, since invoices and uploads are untrusted input.

### 3.19 Frontend and experience principles with architectural impact
- The web client is a thin consumer of well-defined interfaces. It holds no business rules that the server does not also enforce.
- One-tap approvals need low latency and clear failure handling: optimistic feedback only where the result is safely reversible, otherwise show definite state.
- Accessibility (WCAG AA), responsive behaviour, localisation readiness (including Indian number formats and multiple languages later) and print and PDF output for reports are requirements.
- Design tokens (colour, type, spacing) come from one source and implement the brand rules in `context.md`.
- Sessions, timeouts and step-up prompts are designed as part of the experience, not bolted on.

### 3.20 Interfaces and extensibility
- Internal and external interfaces are **versioned, documented and contract-tested**. Breaking changes follow a deprecation process.
- A single consistent model for errors, pagination, filtering, idempotency and rate limits.
- Webhooks and exports allow societies to move data to their auditor or CA without custom work.
- Keep a clean seam for future surfaces (resident portal, Steward-team console, mobile approval pages) built on the same services and authorisation model.

### 3.21 Team, delivery and quality
- Trunk-based delivery with automated tests, reviews and a pipeline that runs security checks. Small, frequent, reversible releases.
- Test strategy: unit tests for rules and money logic, property-style tests for ledger invariants, integration tests for workflows, end-to-end tests for critical journeys (billing run, approval, filing, handover), and tenant-isolation tests.
- Environments (development, staging, production) are separate, with production access restricted and audited.
- Documentation lives with the code: decision records, runbooks, and a current domain glossary.
- The domain language is shared and consistent across product, design and code (for example, society, member, flat, committee, approval, filing, period, handover).

## 4. Domain boundaries (logical, not a deployment plan)

These are bounded areas of responsibility. They may start together in one deployable unit and split only when a measured need appears.

1. **Identity and access:** people, credentials, devices, sessions, roles, step-up, access transfer.
2. **Tenancy and configuration:** societies, flats, members, committees, per-society policy.
3. **Ledger and accounting:** accounts, entries, periods, close, reports.
4. **Billing and collections:** formulas, invoices, dues, receipts, reconciliation.
5. **Vendors and approvals:** vendors, contracts, bills, approval chains, approval records.
6. **Tax and compliance:** rules layer, deadlines, filings, reviewer sign-off, proof.
7. **Savings evidence:** baselines, events, calculations, reports.
8. **Helpdesk and operations:** tickets, SLAs, escalations.
9. **Meetings and governance:** AGM, notices, voting, minutes, registers.
10. **Vault and handover:** documents, versions, retention, handover and onboarding.
11. **Notifications and integrations:** messaging, bank and payment adapters, webhooks.
12. **Audit and observability:** audit events, logs, metrics, operational views.
13. **Internal operations:** staff roles, queues, review tooling, support access.

## 5. Key cross-cutting decisions to record before building

Each needs a decision record. Technology choices are deliberately not listed here.

1. Tenant isolation model and how it is enforced and tested.
2. Ledger design: account structure, period close and reversal rules.
3. Rules layer design: how a CA reviews, signs off and releases a rule version.
4. Authentication methods offered, device-trust model and recovery model.
5. Risk policy for step-up checks, and approval chain model.
6. Audit event model and tamper-evidence approach.
7. Document store model: versioning, retention, scanning, export.
8. Workflow model: how long-running, human-in-the-loop processes are represented and monitored.
9. Savings evidence model: what counts as saved or avoided, baseline, proof standard.
10. Integration approach for banks, payments and messaging, subject to legal review.
11. Backup, recovery and availability objectives.
12. Data residency, retention and deletion policy.
13. Environment and release strategy.

## 6. Non-functional targets (to be set, not assumed)

The following need numeric targets agreed with the founder before the stack is chosen. None are set yet.

- Availability for approvals and the ledger.
- Latency for common screens and one-tap approvals.
- Completion time for the month-start billing run and daily reconciliation.
- Recovery point and recovery time objectives per data class.
- Maximum number of societies and flats per society for the first year, and growth assumptions.
- Retention periods per document and record type.
- Audit log retention.

## 7. Risks the architecture must address

| Risk | Principle that addresses it |
| --- | --- |
| Treasurer account takeover leads to a fraudulent payment | 3.5, 3.6, 3.7 |
| Forged change of a vendor's bank details | 3.6, 3.3 |
| Wrong tax computation leads to a penalty for a society | 3.2, 3.3 |
| One society sees another's data | 3.4 |
| Savings figure cannot be defended to a committee or auditor | 3.3, 3.17 |
| Lost documents at a committee change | 3.9, 3.7 |
| Internal staff misuse their wide access | 3.7, 3.3 |
| Peak-load failures at month start or deadlines | 3.13, 3.14 |
| Silent workflow failure causes a missed deadline | 3.10, 3.16 |
| Provider outage in payments or messaging | 3.11, 3.14 |
| Malicious or malformed invoice upload | 3.9, 3.15, 3.18 |
| Legal non-compliance in handling money or personal data | 3.8, 3.11 |

## 8. Items that need external expertise

- **CA partner:** rules, filing scope, sign-off process, and what Steward can state about savings.
- **Legal counsel:** data-protection obligations, controller and processor roles, holding or moving funds, electronic records and approvals, retention, contracts with societies.
- **Security specialist:** threat model review, penetration testing, and compliance framework choice.
- **Banking and payment partners:** what integrations are possible and permitted.

## 9. What comes next

1. Confirm the open items in sections 3, 5 and 6 with the founder.
2. Write the first decision records (tenant isolation, ledger, authentication and step-up, audit).
3. Evaluate technology options against these principles, with a written scorecard, and choose the stack.
4. Slice the first build: workflows 1, 2, 3 and 5, with audit and savings-evidence capture from the start.
5. Set up the delivery pipeline, environments and security baseline before feature work.
