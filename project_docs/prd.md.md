# Product Requirements Document (PRD)
## ENT Clinic Silchar — Patient Management System

| | |
|---|---|
| **Product** | ENT Clinic Silchar — Patient Management System (PMS) |
| **Version** | 1.0 (v1 / MVP) |
| **Status** | Approved for build |
| **Last updated** | 2026-05-29 |
| **Owner** | Clinic Owner / Admin |
| **Stack** | Next.js (App Router) · Clerk (auth) · Supabase (Postgres + Storage) |

---

## 1. Overview & Problem Statement

ENT Clinic Silchar currently has no central system to manage patient information. Patient details, examination notes, prescriptions, and reports (audiometry, scans, lab reports) are recorded on paper or scattered files. When a returning patient arrives, staff cannot quickly retrieve their history, which slows consultations and risks losing critical clinical context.

The Patient Management System is an **internal, staff-only web application** that lets the clinic:

1. **Register** new patients with a unique clinic registration number.
2. **Search** the patient database instantly (by name, phone, or registration number) when a patient returns.
3. **View the complete patient history** — every visit, clinical note, prescription, and uploaded report — presented clearly on a single screen.
4. **Record** new visits, ENT examination findings, and prescriptions.
5. **Upload and store** patient documents (reports, scans, audiometry) securely.

The system must be **secure by design**: only authorised clinic staff can access patient data, sensitive clinical records are restricted by role, files are private, and every change is traceable.

---

## 2. Goals & Non-Goals

### 2.1 Goals
- **G1** — Single source of truth for patient demographics and clinical history.
- **G2** — Sub-second patient lookup when a returning patient arrives at the desk.
- **G3** — A clean, readable patient-history timeline (visits → notes → prescriptions → files).
- **G4** — Strong security: authenticated access only, role-based restrictions, private files, audit trail.
- **G5** — Simple enough for a small clinic (2–10 staff) to adopt with minimal training.

### 2.2 Non-Goals (v1)
- **NG1** — No patient-facing portal or patient login.
- **NG2** — No appointment scheduling / calendar.
- **NG3** — No billing, invoicing, or payments.
- **NG4** — No pharmacy/inventory management.
- **NG5** — No SMS/WhatsApp/email notifications.
- **NG6** — No multi-clinic / multi-branch support (single clinic only).

These are explicitly deferred (see §12 Future Roadmap).

---

## 3. Target Users & Personas

| Persona | Role | Primary needs |
|---|---|---|
| **Dr. Owner** | Admin / Clinic Owner | Full access; manage staff accounts; oversee everything; see audit log. |
| **Dr. Consultant** | Doctor | Pull up patient history, record visit findings, write prescriptions, view reports. |
| **Front Desk** | Receptionist | Register new patients, search and update demographics, upload incoming reports. |

**Usage context:** desktop/laptop at the clinic front desk and in consultation rooms. Primarily a shared-network, in-clinic tool. Mobile-friendly layout is desirable but desktop is the priority.

---

## 4. Roles & Permissions Matrix

Three roles. Patient records are shared across the clinic, but the most sensitive data (clinical notes and prescriptions) is restricted to clinical staff.

| Capability | Admin | Doctor | Receptionist |
|---|:---:|:---:|:---:|
| Sign in | ✅ | ✅ | ✅ |
| Search patients | ✅ | ✅ | ✅ |
| Register new patient | ✅ | ✅ | ✅ |
| View / edit patient demographics | ✅ | ✅ | ✅ |
| Delete patient | ✅ | ❌ | ❌ |
| View visit history & clinical notes | ✅ | ✅ | ❌ |
| Create / edit visit & clinical notes | ✅ | ✅ | ❌ |
| View / create prescriptions | ✅ | ✅ | ❌ |
| Upload patient files | ✅ | ✅ | ✅ |
| View / download patient files | ✅ | ✅ | ✅ |
| Delete patient file | ✅ | uploader only | uploader only |
| Manage staff accounts & roles | ✅ | ❌ | ❌ |
| View audit log | ✅ | ❌ | ❌ |

> **Key decision:** by default the **receptionist cannot read clinical notes or prescriptions**. They can register patients, manage demographics, and handle file uploads. This boundary is configurable later if the clinic wants reception to see clinical data.

---

## 5. Scope — v1 Modules

1. **Authentication & Access Control** — invite-only staff login.
2. **Patient Registration & Profiles** — demographics + auto registration number.
3. **Patient Search** — by name, phone, registration number.
4. **Visit History / Clinical Notes** — ENT-structured encounter records.
5. **Prescriptions** — medicines attached to a visit.
6. **File Uploads** — secure private storage of reports/scans/audiometry.
7. **Patient History View** — the unified "beautiful" timeline.
8. **Staff Management** (admin) — invite/manage staff and roles.
9. **Audit Log** — record of who did what.

---

## 6. Functional Requirements

Each requirement is written as a user story with acceptance criteria (AC).

### 6.1 Authentication & Access (FR-AUTH)
- **FR-AUTH-1** — As a staff member, I can sign in with my email and password so that only authorised people access patient data.
  - AC: Unauthenticated users are redirected to the sign-in page for every route except sign-in itself.
  - AC: There is **no public sign-up**; accounts are created by an admin (invite-only).
- **FR-AUTH-2** — As an admin, I can require multi-factor authentication (MFA) for my account.
  - AC: MFA can be enabled per user; recommended/enforced for admin.
- **FR-AUTH-3** — As a staff member, my session expires after inactivity and I can sign out.
  - AC: Signing out clears the session; protected routes are inaccessible afterward.

### 6.2 Patient Registration & Profiles (FR-REG)
- **FR-REG-1** — As reception, I can register a new patient capturing: full name (required), phone, sex, date of birth or age, address, guardian name, emergency contact, blood group, known allergies, and non-clinical notes.
  - AC: Full name is mandatory; all other fields optional.
  - AC: On save, the system assigns a unique **registration number** in the format `ENT-YYYY-NNNN` (e.g. `ENT-2026-0001`), incrementing per calendar year.
  - AC: Inputs are validated (phone format, age range) and the form shows clear errors.
- **FR-REG-2** — As staff, I can edit a patient's demographic details later.
  - AC: Edits are saved and the "last updated" timestamp changes.
- **FR-REG-3** — As an admin, I can delete a patient record (with confirmation).
  - AC: Only admin sees/uses delete; deletion cascades to that patient's visits, prescriptions, and file records.

### 6.3 Patient Search (FR-SEARCH)
- **FR-SEARCH-1** — As staff, I can search for a returning patient by name, phone, or registration number and get results instantly.
  - AC: Partial and slightly misspelled names still match (fuzzy search).
  - AC: Results show name, registration number, phone, age/sex, and last visit date.
  - AC: Clicking a result opens that patient's history page.
- **FR-SEARCH-2** — As staff, I can see a list of recently registered/updated patients when no search term is entered.

### 6.4 Visit History / Clinical Notes (FR-VISIT) — *doctor/admin only*
- **FR-VISIT-1** — As a doctor, I can record a new visit for a patient with: visit date, chief complaint, ENT examination findings (**ear**, **nose**, **throat**, other), diagnosis, procedure done, advice, and follow-up date.
  - AC: The visit is linked to the patient and the attending doctor.
  - AC: Reception **cannot** open or view visit/clinical content.
- **FR-VISIT-2** — As a doctor, I can edit a visit I recorded.

### 6.5 Prescriptions (FR-RX) — *doctor/admin only*
- **FR-RX-1** — As a doctor, I can add a prescription to a visit listing one or more medicines, each with drug name (required), dosage, frequency (e.g. 1-0-1), duration, and instructions.
  - AC: At least one medicine is required to save.
  - AC: The prescription is shown within the visit on the history timeline.
- **FR-RX-2** — As a doctor, I can view/print a patient's prescriptions.

### 6.6 File Uploads (FR-FILE)
- **FR-FILE-1** — As staff, I can upload a file (PDF or image) for a patient and tag its category (report, scan, audiometry, prescription, other).
  - AC: Only allowed file types (JPEG, PNG, WebP, PDF) up to 15 MB are accepted; others are rejected with a clear message.
  - AC: Files are stored in a **private** bucket; they are never publicly accessible.
- **FR-FILE-2** — As staff, I can view/download a patient's files.
  - AC: Files open via short-lived signed URLs that expire shortly after issue.
- **FR-FILE-3** — As an admin (or the uploader), I can delete a file.

### 6.7 Patient History View (FR-HIST)
- **FR-HIST-1** — As staff, when I open a patient I see a clear header (name, reg no, age/sex, phone, allergies flag) and a chronological **timeline** of visits.
  - AC: Each visit card shows date, doctor, complaint, diagnosis, and expands to full notes + prescriptions + linked files.
  - AC: For reception, the clinical timeline is hidden; they see demographics and the files section only.
  - AC: The layout is clean, scannable, and printable.

### 6.8 Staff Management (FR-STAFF) — *admin only*
- **FR-STAFF-1** — As an admin, I can invite a new staff member by email and assign a role (admin/doctor/receptionist).
- **FR-STAFF-2** — As an admin, I can change a staff member's role or deactivate their access.
  - AC: Deactivated staff can no longer sign in or query data.

### 6.9 Audit Log (FR-AUDIT) — *admin only*
- **FR-AUDIT-1** — The system records key actions (patient create/update/delete, visit create, prescription create, file upload/delete, staff changes) with actor, timestamp, and entity.
- **FR-AUDIT-2** — As an admin, I can view the audit log.

---

## 7. Non-Functional Requirements

| # | Category | Requirement |
|---|---|---|
| NFR-1 | **Security** | All access authenticated; role-based authorization enforced at the database (RLS), not just the UI. Files private. Secrets server-only. (See §8.) |
| NFR-2 | **Privacy** | Patient data visible only to clinic staff; clinical data restricted to clinical roles; principle of least privilege. |
| NFR-3 | **Performance** | Patient search returns results in < 1s for up to ~50k patient records; history page loads in < 2s. |
| NFR-4 | **Availability** | Target 99.5%+ (relies on managed Vercel + Supabase). |
| NFR-5 | **Usability** | Core tasks (register, search, open history) reachable in ≤ 2 clicks; minimal training needed. |
| NFR-6 | **Accessibility** | Readable typography, keyboard-navigable forms, sufficient colour contrast. |
| NFR-7 | **Compatibility** | Latest Chrome, Edge, Firefox, Safari; responsive down to tablet width. |
| NFR-8 | **Data residency** | Database and files hosted in India region (Supabase Mumbai / ap-south-1). |
| NFR-9 | **Auditability** | Sensitive changes recorded in an append-only audit log. |
| NFR-10 | **Maintainability** | Typed codebase, clear module boundaries, documented setup. |
| NFR-11 | **Backup/Recovery** | Automated daily database backups; ability to restore. |

---

## 8. Security & Compliance Requirements

- **SEC-1 Authentication** — Managed by Clerk. Invite-only; no public registration. MFA available, recommended for admin.
- **SEC-2 Authorization (RBAC)** — Three roles. Permissions enforced in two layers: (a) UI gating, and (b) **Supabase Row Level Security** keyed to the signed-in user and role — the authoritative layer.
- **SEC-3 Least privilege** — Receptionist excluded from clinical notes/prescriptions by default.
- **SEC-4 Data protection in transit** — HTTPS/TLS everywhere; HSTS enabled.
- **SEC-5 Data protection at rest** — Postgres and Storage encrypted at rest (Supabase default).
- **SEC-6 Secrets management** — Service-role key and Clerk secret key live only on the server; never shipped to the browser.
- **SEC-7 Private files** — Patient files in a private bucket, accessed only via short-lived signed URLs.
- **SEC-8 Input validation** — All inputs validated server-side (schema validation) before writes.
- **SEC-9 Audit trail** — Append-only log of sensitive actions; readable by admin only.
- **SEC-10 Secure headers** — X-Frame-Options, X-Content-Type-Options, Referrer-Policy, Permissions-Policy, HSTS.
- **SEC-11 Compliance (India DPDP Act 2023)** — As a healthcare provider handling sensitive personal data, the clinic acts as a Data Fiduciary. Requirements addressed:
  - **Purpose limitation & consent** — collect only what's needed for treatment; capture patient consent at registration (consent text recommended).
  - **Security safeguards** — encryption, access control, audit (above).
  - **Data minimisation & retention** — keep records only as long as clinically/legally required; define a retention period.
  - **Breach handling** — process to detect, contain, and report a personal-data breach.
  - **Grievance & access** — a way for patients to request their data / corrections via the clinic.
  > This PRD lists DPDP-aligned controls; it is **not legal advice**. The clinic should confirm obligations with a qualified advisor.

---

## 9. Data Retention & Privacy
- Clinical records retained per medical record-keeping norms (recommended minimum 3 years from last consultation; longer for minors/medico-legal — confirm locally).
- Deactivated staff retain no data access.
- Deleting a patient removes their clinical records and file metadata; underlying stored files should be purged as part of deletion.

---

## 10. Out of Scope (v1)
Appointment scheduling, billing/payments, patient portal/login, SMS/email notifications, pharmacy/inventory, lab integrations, multi-branch, analytics dashboards.

---

## 11. Success Metrics
- **M1** — 100% of new patients registered through the system within 1 month of launch.
- **M2** — Returning-patient record retrieved in < 10 seconds at the desk.
- **M3** — Zero unauthorised-access incidents.
- **M4** — ≥ 90% of consultations have a recorded visit note within the same day.
- **M5** — Staff satisfaction: "easy to use" ≥ 4/5 in a post-launch check-in.

---

## 12. Future Roadmap (post-v1)
1. Appointment scheduling + daily queue.
2. Billing & receipts.
3. Patient portal (view reports, book appointments).
4. SMS/WhatsApp follow-up reminders.
5. Audiometry charts captured as structured data (not just files).
6. Reporting dashboard (patient volume, diagnoses trends).
7. Printable/branded prescription PDF.

---

## 13. Assumptions, Constraints & Dependencies
- **Assumptions:** stable clinic internet; staff have personal email for accounts; single clinic.
- **Constraints:** small team; keep it simple; budget-conscious (managed services on low tiers).
- **Dependencies:** Clerk (auth), Supabase (DB/Storage), Vercel (hosting).

---

## 14. Open Questions / Risks
| # | Item | Notes |
|---|---|---|
| OQ-1 | Should reception ever see clinical notes? | Default: no. Easy to change. |
| OQ-2 | Patient consent text wording | Clinic to provide for registration screen. |
| OQ-3 | Exact retention period | Confirm with local medico-legal guidance. |
| R-1 | Internet outage at clinic | Cloud app needs connectivity; consider offline note later. |
| R-2 | Staff sharing accounts | Mitigate via per-staff accounts + audit log. |

---

## 15. Glossary
- **RBAC** — Role-Based Access Control.
- **RLS** — Row Level Security (database-enforced per-row access rules).
- **DPDP** — Digital Personal Data Protection Act, 2023 (India).
- **MFA** — Multi-Factor Authentication.
- **Encounter / Visit** — a single clinical consultation event.
