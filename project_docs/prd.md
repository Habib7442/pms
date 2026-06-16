Product Requirements Document (PRD)
ENT Clinic Silchar — Patient Management System
Product	ENT Clinic Silchar — Patient Management System (PMS)
Version	1.2 (v1 / MVP — on-premise, fully offline)
Status	Approved for build
Last updated	2026-06-10
Owner	Clinic Owner / Admin
Stack	Next.js (App Router) · Auth.js local login · Local PostgreSQL · Local file storage · runs on a clinic PC over LAN
Deployment model: Fully on-premise. The app, the patient database, the uploaded files, and the login system all run inside the clinic on the doctor's PC. Staff use it over the clinic LAN. There is no cloud dependency at all — the system works even with the internet completely down. (Evolved from the original cloud design: local storage to avoid cloud fees + keep data in the clinic, and local login so an internet outage can never lock staff out.)

1. Overview & Problem Statement
ENT Clinic Silchar has no central system to manage patient information. Details, examination notes, prescriptions, and reports (audiometry, scans, lab reports) live on paper or scattered files. When a returning patient arrives, staff cannot quickly retrieve their history, slowing consultations and risking loss of clinical context.

The Patient Management System is an internal, staff-only web application that runs on a clinic PC and is used by staff over the local network. It lets the clinic:

Register new patients with a unique clinic registration number.
Search the patient database instantly (by name, phone, or registration number).
View the complete patient history — every visit, clinical note, prescription, and uploaded report — on one screen.
Record new visits, ENT examination findings, and prescriptions.
Upload and store patient documents on the clinic's own hard drive, securely.
It must be fast, smooth, and secure: only authorised staff can sign in, clinical data is restricted by role, files are private, every change is traceable — and all of it stays in the clinic.

2. Goals & Non-Goals
2.1 Goals
G1 — Single source of truth for patient demographics and clinical history, stored in the clinic.
G2 — Sub-second patient lookup when a returning patient arrives.
G3 — A clean, readable patient-history timeline (visits → notes → prescriptions → files).
G4 — Strong security: authenticated access only, role-based restrictions, private local files, audit trail.
G5 — No recurring cloud fees and no internet dependency — works fully offline.
G6 — Smooth and responsive UX with no perceptible lag on the LAN.
G7 — Simple enough for a small clinic (2–10 staff) to adopt with minimal training.
2.2 Non-Goals (v1)
NG1 — No patient-facing portal or patient login.
NG2 — No appointment scheduling / calendar.
NG3 — No billing, invoicing, or payments.
NG4 — No pharmacy/inventory management.
NG5 — No SMS/WhatsApp/email notifications.
NG6 — No multi-clinic / multi-branch support.
NG7 — No access from outside the clinic (LAN-only in v1).
3. Target Users & Personas
Persona	Role	Primary needs
Dr. Owner	Admin / Clinic Owner	Full access; manage staff accounts + passwords; oversee everything; see audit log.
Dr. Consultant	Doctor	Pull up patient history, record visit findings, write prescriptions, view reports.
Front Desk	Receptionist	Register new patients, search and update demographics, upload incoming reports.
Usage context: desktop/laptop on the clinic LAN — front desk and consultation rooms — connecting to the app running on the doctor's PC.

4. Roles & Permissions Matrix
Capability	Admin	Doctor	Receptionist
Sign in	✅	✅	✅
Search patients	✅	✅	✅
Register new patient	✅	✅	✅
View / edit patient demographics	✅	✅	✅
Delete patient	✅	❌	❌
View visit history & clinical notes	✅	✅	❌
Create / edit visit & clinical notes	✅	✅	❌
View / create prescriptions	✅	✅	❌
Upload patient files	✅	✅	✅
View / download patient files	✅	✅	✅
Delete patient file	✅	uploader only	uploader only
Manage staff accounts, roles & passwords	✅	❌	❌
View audit log	✅	❌	❌
Key decision: by default the receptionist cannot read clinical notes or prescriptions. Permissions are enforced in the application server layer on every request — not just hidden in the UI.

5. Scope — v1 Modules
Authentication & Access Control — local email/password login (Auth.js), invite-only.
Patient Registration & Profiles — demographics + auto registration number.
Patient Search — by name, phone, registration number.
Visit History / Clinical Notes — ENT-structured encounter records.
Prescriptions — medicines attached to a visit.
File Uploads — secure storage of reports/scans/audiometry on the local drive.
Patient History View — the unified timeline.
Staff Management (admin) — create/manage staff, roles, and passwords.
Audit Log — record of who did what.
6. Functional Requirements
6.1 Authentication & Access (FR-AUTH)
FR-AUTH-1 — Staff sign in with email + password handled entirely by the local system; unauthenticated users are redirected to sign-in for every route. No public sign-up — accounts are created by an admin (invite-only).
FR-AUTH-2 — On first login, staff are required to set a new password. Admins can reset any staff password.
FR-AUTH-3 — After repeated failed attempts, an account is temporarily locked (brute-force protection). Sessions expire after inactivity; staff can sign out.
FR-AUTH-4 — Login works fully offline — no internet is required at any point to sign in or use the system.
FR-AUTH-5 — (Optional / future) MFA for admin via an authenticator app.
6.2 Patient Registration & Profiles (FR-REG)
FR-REG-1 — Register a patient with: full name (required), phone, sex, DOB or age, address, guardian, emergency contact, blood group, allergies, non-clinical notes.
AC: full name mandatory; others optional.
AC: on save, assign unique registration number ENT-YYYY-NNNN (e.g. ENT-2026-0001), incrementing per year.
AC: inputs validated server-side; clear inline errors; save feels instant (< 300 ms perceived).
FR-REG-2 — Edit demographics later; "last updated" changes.
FR-REG-3 — Admin can delete a patient (with confirmation); cascades to visits, prescriptions, file records, and removes the patient's files from disk.
6.3 Patient Search (FR-SEARCH)
FR-SEARCH-1 — Search by name, phone, or registration number with instant, search-as-you-type results; partial/misspelled names still match (fuzzy). Results show name, reg no, phone, age/sex, last visit date; click opens the patient.
AC: results return in < 1 second for up to ~50k patients.
FR-SEARCH-2 — With no search term, show recently registered/updated patients.
6.4 Visit History / Clinical Notes (FR-VISIT) — doctor/admin only
FR-VISIT-1 — Record a visit: date, chief complaint, ENT findings (ear / nose / throat / other), diagnosis, procedure done, advice, follow-up date; linked to patient + attending doctor. Reception cannot view clinical content.
FR-VISIT-2 — Edit a recorded visit.
6.5 Prescriptions (FR-RX) — doctor/admin only
FR-RX-1 — Add a prescription to a visit with ≥1 medicine, each: drug name (required), dosage, frequency (e.g. 1-0-1), duration, instructions. Shown within the visit on the timeline.
FR-RX-2 — View/print a patient's prescriptions.
6.6 File Uploads (FR-FILE)
FR-FILE-1 — Upload a PDF/image for a patient, tagged by category (report, scan, audiometry, prescription, other).
AC: only JPEG, PNG, WebP, PDF up to 15 MB accepted; others rejected with a clear message.
AC: files are written to a private folder on the clinic's hard drive (e.g. D:\ENTClinicFiles), outside the web root — never a publicly served folder.
FR-FILE-2 — View/download a patient's files.
AC: served only through an authenticated app route that checks the signed-in user + role before streaming the file from disk. No direct/guessable/public file URL.
FR-FILE-3 — Admin (or the uploader) can delete a file; removed from disk and DB.
6.7 Patient History View (FR-HIST)
FR-HIST-1 — Opening a patient shows a header (name, reg no, age/sex, phone, allergies flag) and a chronological timeline of visits; each visit expands to full notes + prescriptions + linked files. For reception, the clinical timeline is hidden (demographics + files only). Layout is clean, scannable, printable, and loads in < 2 seconds.
6.8 Staff Management (FR-STAFF) — admin only
FR-STAFF-1 — Create a staff member (name, email, role) with a temporary password; assign role (admin/doctor/receptionist).
FR-STAFF-2 — Change a role, reset a password, or deactivate access; deactivated staff cannot sign in or read data (takes effect immediately).
6.9 Audit Log (FR-AUDIT) — admin only
FR-AUDIT-1 — Record key actions (login, patient create/update/delete, visit create, prescription create, file upload/delete, staff/password changes) with actor, timestamp, entity — in the local database.
FR-AUDIT-2 — Admin can view the audit log.
7. Non-Functional Requirements
#	Category	Requirement
NFR-1	Security	Authenticated access only; passwords hashed (argon2id); role-based authorization enforced server-side on every request; files private; secrets server-only; login lockout.
NFR-2	Privacy / data residency	All data — patient records, files, and logins — stays on the clinic's hardware. Nothing goes to any cloud service.
NFR-3	Performance (smooth & lag-less)	Search < 1s (≤ ~50k patients); history page < 2s; common actions feel instant (< 300 ms perceived) on the LAN. App served as a production build with DB connection pooling and proper indexes.
NFR-4	Availability	Available whenever the host PC is on and on the LAN. No internet needed. When the host PC is off/asleep, the system is unavailable (see R-2).
NFR-5	Usability	Core tasks (register, search, open history) in ≤ 2 clicks; keyboard-friendly forms; minimal training.
NFR-6	Accessibility	Readable typography, keyboard navigation, sufficient contrast.
NFR-7	Compatibility	Latest Chrome, Edge, Firefox, Safari; responsive to tablet width.
NFR-8	Backup/Recovery	Mandatory automated nightly backup of database + files to a second drive; periodic restore test.
NFR-9	Auditability	Sensitive changes recorded in an append-only audit log (local DB).
NFR-10	Maintainability	Typed codebase, clear module boundaries, documented on-prem setup/runbook.
8. Security & Compliance Requirements
SEC-1 Authentication — Local Auth.js (Credentials). Passwords hashed with argon2id. Invite-only; first-login password change; admin password reset; account lockout after repeated failures. Optional MFA for admin (future).
SEC-2 Authorization (RBAC) — Three roles enforced in the application server layer: every server action / file route checks the signed-in user's role before reading or writing. (No Supabase RLS on-prem — the browser never talks to the DB directly; only the app server does.)
SEC-3 Least privilege — Receptionist excluded from clinical notes/prescriptions by default; is_active checked each request for instant revocation.
SEC-4 Transport security on the LAN — Serve over HTTPS via a local reverse proxy (Caddy) so passwords and sessions are encrypted on the network. Plain HTTP is not acceptable now that the clinic handles credentials itself.
SEC-5 Data at rest — Full-disk encryption (BitLocker) on the host PC and all backup/external drives.
SEC-6 Secrets management — AUTH_SECRET (session signing) and DATABASE_URL live only in the server environment; never shipped to the browser.
SEC-7 Private files — Stored outside the web root; served only via the authenticated, role-checked route. No public/static file URLs.
SEC-8 Input validation — All inputs validated server-side (Zod); parameterised SQL only.
SEC-9 Backups — Automated nightly backup of DB (pg_dump) + files folder to a second/external drive; recommended one encrypted off-site copy. Single-drive operation is unacceptable.
SEC-10 Secure headers — HSTS, X-Frame-Options, X-Content-Type-Options, Referrer-Policy, Permissions-Policy.
SEC-11 Network exposure — App/port bound to the LAN; Windows Firewall allows the port on the private profile only; no public port-forwarding in v1.
SEC-12 Compliance (India DPDP Act 2023) — Clinic is the Data Fiduciary.
Residency — all data in-clinic.
Consent & purpose limitation — capture patient consent at registration; use data only for treatment/records.
Security safeguards — hashing, encryption, access control, audit, backups — the clinic's direct responsibility.
Retention & deletion — defined retention; deletion removes records + files.
Breach handling — process to detect, contain, and report a breach (e.g. lost PC).
Not legal advice — confirm with a qualified advisor.

9. Data Retention & Privacy
Clinical records retained per medical norms (recommended minimum 3 years from last consult; longer for minors/medico-legal — confirm locally).
Deactivated staff retain no access.
Deleting a patient removes clinical records, file metadata, and the files on disk.
10. Out of Scope (v1)
Appointment scheduling, billing/payments, patient portal/login, notifications, pharmacy/inventory, lab integrations, multi-branch, remote/outside-clinic access, analytics dashboards.

11. Success Metrics
M1 — 100% of new patients registered in the system within 1 month of launch.
M2 — Returning-patient record retrieved in < 10 seconds at the desk.
M3 — Zero unauthorised-access incidents; zero data-loss incidents (backups working).
M4 — ≥ 90% of consultations have a recorded visit note same day.
M5 — Staff "easy to use / fast" ≥ 4/5 post-launch.
12. Future Roadmap (post-v1)
Dedicated always-on mini-PC / NAS as the server (so it doesn't depend on the doctor's PC being on).
Optional MFA / 2FA for admin.
Appointment scheduling + daily queue.
Billing & receipts.
Secure remote access via VPN if the clinic later wants off-site access.
Structured audiometry charts; printable branded prescription PDF.
13. Assumptions, Constraints & Dependencies
Assumptions: the doctor's PC stays on during clinic hours; single clinic, single LAN.
Constraints: runs on the doctor's main PC; LAN-only; keep it simple; no paid cloud; must feel fast.
Dependencies: local PostgreSQL, Node.js, the host PC + a backup drive. No external SaaS.
14. Open Questions / Risks
#	Item	Notes / Mitigation
OQ-1	Should reception ever see clinical notes?	Default: no. Easy to change.
OQ-2	Patient consent wording	Clinic to provide for registration screen.
OQ-3	Exact retention period	Confirm with local medico-legal guidance.
R-2	Host PC off = system down	Keep PC on during hours; later move to a dedicated mini-PC (roadmap #1).
R-3	Drive failure / theft = data loss or breach	Mandatory nightly backups (SEC-9) + disk encryption (SEC-5).
R-4	Staff sharing accounts	Per-staff accounts + audit log.
R-5	Admin manages password resets	No self-service email reset (offline). Admin resets in-app; document the process.
(The earlier "internet down at login" risk is removed — login is now fully local/offline.)

15. Glossary
RBAC — Role-Based Access Control.
LAN — Local Area Network (the clinic's internal network).
On-premise — software and data hosted on the clinic's own hardware.
Auth.js — local authentication library (NextAuth) handling email/password login.
argon2id — modern password-hashing algorithm.
DPDP — Digital Personal Data Protection Act, 2023 (India).
Encounter / Visit — a single clinical consultation event.