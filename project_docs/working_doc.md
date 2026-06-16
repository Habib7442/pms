Working Doc
Key facts and notes for this thread. Updated by agent, survives context compaction.

Constraints
On-premise constraints (2026-06-10):

Patient database and uploaded files must be stored locally in the clinic. No cloud storage of patient data.
The app runs on the doctor's main PC and is reached by other clinic PCs over the LAN (e.g. http://doctor-pc-ip:3000).
Mandatory safeguards now on the clinic: automated nightly backup of database + files to a second/external drive (single local drive = data-loss risk if it fails), and full-disk encryption such as BitLocker (a lost/stolen unencrypted drive of patient data is a DPDP breach).
Operational caveat: when the doctor's PC is off or asleep, the system is unavailable to reception. A static or reserved LAN IP is needed so the address does not change.
Decisions
Storage pivot (2026-06-10): doctor wants NO cloud storage. Files on local hard drive. Reasons: avoid cloud monthly fees + keep patient data physically in the clinic. Access: reception + doctors over the clinic LAN. Server: the doctor's main PC.

Architecture: fully on-premise. Self-host the Next.js app on the doctor's PC; local PostgreSQL; patient files in a folder on the local/external drive served through authenticated app routes; clinic PCs connect over LAN. No cloud Supabase, no Vercel.

Auth decision FLIPPED (2026-06-10): drop Clerk, use LOCAL auth (Auth.js / NextAuth v5, Credentials provider). Reason: Clerk needs ongoing internet (short-lived tokens refresh ~every minute) so an internet blip would lock staff out of a system that is physically running in the clinic. Local auth makes the whole system work fully offline. Security via argon2id password hashing, secure httpOnly session cookie, login lockout after repeated failures, is_active checked server-side each request for instant revocation, HTTPS on LAN (Caddy) to protect credentials. Admin creates staff + can reset passwords; MFA optional/future.

No Supabase RLS in this model: only the app server talks to the DB, so authorization is enforced in the Next.js server layer (requireRole on every action/route).

Performance priority stated by user: smooth, secure, lag-less. Plan: production build (not dev), local low-latency LAN + local Postgres, pg connection pooling, trigram + btree indexes, server components, pagination, debounced search-as-you-type, file thumbnails, SSD + 8GB+ RAM host.

Plan Overview
Scope change: deliver documentation only, no application code. Two markdown files for the ENT Clinic Silchar patient management system: PRD.md and ARCHITECTURE.md.

PRD.md captures what to build and why: problem statement, goals and non-goals, the three staff roles and a permissions matrix, the v1 modules (patient registration and profiles, visit history with ENT clinical notes, prescriptions, secure file uploads), search and patient-history requirements, functional requirements written as user stories with acceptance criteria, non-functional requirements covering security, privacy, performance and usability, security and compliance requirements including an India DPDP note, out-of-scope items, a future roadmap, and success metrics.

ARCHITECTURE.md captures how it will be built: tech stack (Next.js App Router, Clerk, Supabase), system and request-flow diagrams, the authentication flow and invite-only model, the authorization model combining Clerk roles with Supabase Row Level Security via the Clerk third-party auth integration, the full data model with an ER diagram and table definitions, the RLS role matrix, private file storage with signed URLs, the application folder and route structure, the layered security design, environment variables, deployment on Vercel and Supabase in the Mumbai region, audit logging, backups, and scalability notes.

Both files are delivered as downloadable markdown. The database schema already drafted will be embedded into the architecture document as the canonical reference.

Plan Tasks
Write PRD.md with overview, goals and non-goals, the roles and permissions matrix, v1 modules, functional user stories with acceptance criteria, non-functional and security requirements, an India DPDP note, out-of-scope and roadmap, and success metrics.
Write ARCHITECTURE.md with tech stack, system and request-flow diagrams, the auth and authorization model, the data model and ER diagram, the RLS role matrix, file storage design, app structure, security layers, deployment, environment variables, audit, and backups.
Embed the already-drafted Postgres schema and RLS role matrix into the architecture document as the canonical reference.
Save both files as downloadable markdown and summarize them in chat.
Plan Context
Scope is now documentation only. The earlier code files and SQL I started are not the deliverable; the SQL design will be reused as reference inside ARCHITECTURE.md.

Requirements are already gathered and unchanged: staff-only with admin, doctor, receptionist; v1 modules are registration, visit history and clinical notes, prescriptions, and file uploads; small clinic kept simple; stack is Next.js, Clerk, Supabase; receptionist does not see clinical notes or prescriptions by default.

Format: two markdown files, PRD.md and ARCHITECTURE.md, with mermaid diagrams for the ER model and key flows so they render on GitHub or any markdown viewer. Tell me if you would prefer a single combined file, or a polished webpage version, instead of two markdown files.