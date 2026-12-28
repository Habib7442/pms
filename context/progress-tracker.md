# Progress Tracker - ENT Clinic Silchar PMS

## Current Phase
*   **Phase 1: Foundation & Setup**

## Current Goal
*   **Creating Patient Registration Demographics Form (Unit 2.1)**

---

## Build Plan & Progress Checklist

### Phase 1: Foundation (Auth & Database Setup)
- [x] **Unit 1.1: Database Schema & Migration**
  *   Apply Supabase DDL scripts (`01_schema.sql` through `05_seed.sql`).
  *   Create tables (`staff`, `patients`, `visits`, `prescriptions`, `prescription_items`, `patient_files`, `audit_log`, `reg_counters`).
  *   Deploy custom security functions and default-deny RLS policies.
- [x] **Unit 1.2: Clerk Authentication & Sync**
  *   Integrate Clerk Auth inside Next.js App Router (Middleware gating).
  *   Create `syncStaff` action syncing Clerk metadata roles (`admin`, `doctor`, `receptionist`) into the database `staff` table.
- [x] **Unit 1.3: Staff Management Dashboard (Admin Only)**
  *   Admin view listing all clinic staff.
  *   Invite new staff members and trigger deactivation toggles.

### Phase 2: Patient Registry & fuzzy Search
- [ ] **Unit 2.1: Patient Registration Demographics**
  *   Form capturing required full name and optional fields (sex, DOB, phone, address, allergies, etc.).
  *   Implement race-safe `next_registration_no()` SQL trigger to generate sequential `ENT-YYYY-NNNN` IDs.
- [ ] **Unit 2.2: Instant Fuzzy Search Dashboard**
  *   Live search input looking up records via GIN trigram indexes on name/phone/ID.
  *   Create a "Recent Patients" feed listing registered patients when search is blank.

### Phase 3: Patient Encounter & Clinical Timeline
- [ ] **Unit 3.1: Timeline UI shell & Demographic Sidebar**
  *   Patient Profile View page layout.
  *   Left column demographic cards and active allergy highlight flags.
  *   Right column clinical visits timeline stream (gated: hidden for Receptionist, visible for Doctors/Admins).
- [ ] **Unit 3.2: Record Visit Encounter (Doctor Only)**
  *   Doctor form to register Chief Complaint, Ear, Nose, Throat, Other findings, Diagnosis, Advice, and Follow-up.
  *   Linked doctor and patient relations.

### Phase 4: Prescriptions & Print Engine
- [ ] **Unit 4.1: Multi-medicine Prescription Logging (Doctor Only)**
  *   Prescription entry block nested in the visit form (medicine name, dosage, frequency, duration, instructions).
  *   Enforce a validation check of at least one medicine.
- [ ] **Unit 4.2: Printer-Friendly CSS Engine**
  *   Print styles overriding clinical UI to output clean physical prescriptions and encounter charts.

### Phase 5: Secure Document Storage
- [ ] **Unit 5.1: Private Storage Bucket Config**
  *   Configure Supabase private `patient-files` bucket.
  *   Write Storage RLS access policies.
  *   Implement Server Action validating size (≤ 15 MB) and MIME types (PDF, JPEG, PNG, WebP) and generating temporary signed URLs (60s expiry).
- [ ] **Unit 5.2: Document Upload UI deck**
  *   Drag-and-drop file uploader attached to the patient demographics panel (staff-accessible).
  *   Displays files as lists tagged by categories (reports, scans, audiograms).

### Phase 6: System Audit Log & Verification
- [ ] **Unit 6.1: Administrative Audit Log**
  *   Admin panel fetching records from the read-only, append-only `audit_log` table.
- [ ] **Unit 6.2: Final End-To-End Security & Build Check**
  *   Verification checklist: strict TypeScript compile, full Clerk auth redirect loops, RLS token spoof blocks, and final Vercel build verification.

---

## Open Questions
1.  *Confirm initial invite email*: Will the clinic provide custom domain emails, or standard Gmail accounts for staff invites?
2.  *Consent Text*: Clinic to verify exact disclaimer/consent text to show on patient registration (DPDP Act 2023 alignment).

## Architecture Decisions
*   **AD-01 (Clerk Third-Party Auth Integration)**: Registered Clerk as a third-party auth provider inside Supabase instead of syncing passwords. Allows Postgres RLS to directly authenticate Clerk JWT tokens without routing custom APIs.

## Session Notes
*   **2026-12-28 (Fixes)**: (1) `DATE` columns are now read as plain `YYYY-MM-DD` strings (`lib/db.ts`), fixing birth and follow-up dates shifting back one day in IST. (2) `getPatientDetail` no longer returns clinical notes or prescriptions to receptionists; they receive visit IDs and dates only. (3) Sign-in form reads `res.code` so locked/deactivated messages appear. (4) Age `0` is saved instead of being stored as blank. **To check**: dates on records edited before this fix may already be stored one or more days early.
*   **2026-05-29 (Session 1)**: Initialized six-file context documents inside `/context`. Applied chronological DDL migrations (`01` through `05` scripts) containing core tables, GIN fuzzy indexes, security definer helpers, RLS policies on all tables, private bucket storage variables, and counter seeds. Installed dependencies (`@clerk/nextjs`, `@supabase/supabase-js`, `zod`), created Server/Browser Supabase clients, configured `getCurrentStaff` and `requireRole` RBAC helpers, coded `syncStaff` Server Action mirroring Clerk profile metadata and blocking deactivated staff. Configured Clerk proxy routing in `proxy.ts` (handling auto-proxy routing matching `/__clerk/(.*)` paths), wrapped layout `<body>` in `<ClerkProvider>` to avoid hydration bugs, and created custom sign-in (`/sign-in`) and active clinician dashboard `/`. Build verification (`npx tsc --noEmit`) passes cleanly with zero errors. All code successfully committed and pushed to GitHub main branch.
*   **2026-05-29 (Session 2)**: Shifted system styling to modern Donezo-inspired Clinical Emerald Light Mode. Updated `globals.css` with clean semantic light HSL tokens, updated `ui-context.md`, created left navigation `Sidebar` and wrapped app templates. Coded admin actions `inviteStaffUser` (inviting through Clerk backend) and `toggleStaffStatus` (revoking Postgres RLS credentials), and fully deployed `app/(app)/admin/staff` directory (metrics panels, invite modals, and interactive loading data lists) gated by `requireRole(['admin'])`. Verified type-checking (`npx tsc --noEmit`) compiles successfully. All files committed and pushed to GitHub master branch. Ready to begin Phase 2.
