# Progress Tracker - ENT Clinic Silchar PMS

## Current Phase
*   **Hardening before clinic rollout**: the core workflow is built; the gaps below remain.

## Built
- [x] Local login (NextAuth + argon2id) with lockout and immediate suspension
- [x] Staff management: create, change role, reset password, suspend
- [x] Patient registration with `ENT-YYYY-NNNN` numbers and required consent checkbox
- [x] Patient search and recent patients
- [x] Edit patient demographics
- [x] Patient profile with visit timeline (doctor/admin)
- [x] Record, edit and delete visits with prescriptions
- [x] Bengali phonetic typing in visit forms
- [x] A4 prescription printing
- [x] Paste images into Clinical Observations (Ctrl+V); they print in the left column of the Rx
- [x] File upload, preview and delete on local disk, optionally linked to a visit
- [x] Audit entries for patient, visit, file, staff and profile changes, and file views
- [x] Profile settings and help pages

- [x] Demo mode for Vercel: no database, data in the browser (see `architecture.md`)

## Next Steps

### Security and data
- [ ] **Check existing dates**: birth and follow-up dates on records edited before 2026-12-28 may be stored one or more days early
- [ ] Enforce `must_change_password` and let staff change their own password; new accounts currently set the flag to `false`
- [ ] Clear the lockout when an admin resets a password
- [ ] Audit sign-ins and failed sign-ins
- [ ] Add security headers in `next.config.ts`
- [ ] Store a consent record; the checkbox is validated but not saved

### Features
- [ ] Admin audit log page
- [ ] Delete patient (admin), including files on disk
- [ ] Typo-tolerant search: it currently matches exact fragments with `ILIKE`, although the UI says it is typo-tolerant

### Setup and cleanup
- [ ] Move the password columns, triggers and `next_registration_no()` from `scripts/create-admin.ts` into the schema files
- [ ] Align `project_docs/setup.md` with the repo: it refers to `db/01_schema.sql`, `db/02_functions.sql` and `npm run create-admin`, which do not exist
- [ ] Move to a `next-auth` version that lists Next 16 as supported, then delete `.npmrc` (it sets `legacy-peer-deps` so that installs work)
- [ ] Update `README.md` and `.env.example`, which still describe Clerk and Supabase
- [ ] Convert the loading screen and settings form to the light theme
- [ ] Remove Clerk leftovers (`clerk_user_id`, `staffSyncSchema`)
- [ ] Reduce lint errors, many of them `any` types
- [ ] Add automated tests; there are none
- [ ] Set up and test HTTPS, nightly backups and disk encryption on the clinic PC (not verifiable from the repo)

## Open Questions
1.  **Consent text**: Clinic to confirm the wording shown at registration (DPDP Act 2023).
2.  **Retention period**: Clinic to confirm how long records must be kept.

## Architecture Decisions
*   **AD-01 (Clerk with Supabase)**: Superseded by AD-02 and AD-03.
*   **AD-02 (On-premise, 2026-06-10)**: App, database and files run on the doctor's PC over the LAN, to avoid cloud fees and keep patient data in the clinic.
*   **AD-03 (Local login, 2026-06-10)**: NextAuth Credentials replaces Clerk, so an internet outage cannot lock staff out. Permissions are enforced in server code instead of Row Level Security.
*   **AD-04 (Dates as strings, 2026-12-28)**: `DATE` columns are read as `YYYY-MM-DD` strings to avoid time zone shifts.
*   **AD-05 (Receptionist data, 2026-12-28)**: Receptionists receive visit IDs and dates only, so they can link uploads to a visit without seeing clinical content.

## Session Notes
*   **2026-05-29 (Sessions 1 and 2)**: Set up the context files, the original Clerk and Supabase foundation, and the staff directory. The backend from these sessions has since been replaced (AD-02, AD-03).
*   **2026-12-28 (Fixes)**: Fixed dates shifting back a day in IST, clinical data being sent to receptionists, missing locked/deactivated sign-in messages, and age `0` being saved as blank.
*   **2026-12-28 (Observation images)**: Added the `observation` file category. Existing databases need the updated constraint at the end of the `patient_files` section in `db/schema.sql`; re-running `scripts/create-admin.ts` also applies it. Applied to the local development database.
*   **2026-12-28 (Docs)**: Rewrote the context files to match the on-premise code.
