# ENT Clinic Silchar — Patient Management System (PMS)

A secure, internal-only, and state-of-the-art patient management application built specifically for ENT Clinic Silchar. This system acts as a central repository for medical demographics, structured clinical visits (Ear, Nose, Throat encounter logging), multi-medicine prescriptions, secure patient files, and administrative staff management.

---

## 🚀 Key Features

*   **Sequential Patient ID Generation**: Year-incremented unique ID format `ENT-YYYY-NNNN` generated safely under concurrency in the database.
*   **Fuzzy Search Engine**: Sub-second patient database search utilizing Postgres Trigram (`pg_trgm`) GIN indexes.
*   **Structured ENT Encounters**: Section-specific clinical form templates tailored for Ear, Nose, Throat, and other findings.
*   **Chronological Medical Timeline**: A beautiful, filterable timeline presenting visits, clinical notes, prescriptions, and reports on a single view.
*   **Defense-in-depth Authorization**: RBAC roles (`admin`, `doctor`, `receptionist`) mapped through Clerk and fully enforced via Supabase Postgres Row Level Security (RLS) policies.
*   **Private Clinical Files**: Scans and audiometry files stored securely, accessed only via short-lived temporary signed URLs.
*   **System Audit Log**: Appendix-style administrative log capturing sensitive actions.

---

## 🛠 Tech Stack

*   **Frontend**: Next.js 16.2 (App Router) & TypeScript
*   **Styling**: Tailwind CSS (v4) & Radix UI / shadcn/ui
*   **Authentication**: Clerk (Third-party auth integration with Supabase)
*   **Database**: Supabase Postgres (ap-south-1 Mumbai region for data residency)
*   **Storage**: Supabase Storage (Private Buckets)
*   **Validation**: Zod (Server action schema gating)
*   **Hosting**: Vercel

---

## 📂 Project Structure

```
pms/
├── CLAUDE.md                    # Coding Entry Point
├── AGENTS.md                    # Next.js 16 Developer Guidelines
├── context/                     # Six-File Context System
│   ├── project-overview.md      # Product scope and goals
│   ├── architecture.md          # Stack, database tables, and invariants
│   ├── ui-context.md            # Theme, HSL tokens, and layouts
│   ├── code-standards.md        # TS, Next.js, and Server Action guidelines
│   ├── ai-workflow-rules.md     # Development approach and scoping boundaries
│   └── progress-tracker.md      # Live build phase and task tracker
├── supabase/                    # DDL Migrations
│   ├── 01_schema.sql            # Core tables and indexes
│   ├── 02_functions.sql         # ID generator and authorization helper scripts
│   ├── 03_rls.sql               # Default-deny Row Level Security policies
│   ├── 04_storage.sql           # Private storage bucket configuration
│   └── 05_seed.sql              # First admin bootstrap command
└── src/                         # Application logic
    ├── actions/                 # Server Actions (strict mutation boundary)
    ├── app/                     # Next.js router layout & page views
    ├── components/              # Interactive widgets & clinical timeline
    └── lib/                     # Supabase database clients & schemas
```

---

## ⚙️ Development Setup

### Prerequisites

*   Node.js 20+
*   npm or pnpm
*   A Supabase project (Mumbai Region recommended)
*   A Clerk account

### 1. Environment Variables

Create a `.env.local` in the project root:

```bash
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=your_clerk_pub_key
CLERK_SECRET_KEY=your_clerk_secret_key
NEXT_PUBLIC_CLERK_SIGN_IN_URL=/sign-in

NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key
```

### 2. Database Migration

Run the SQL files in `supabase/` in chronological order inside your Supabase SQL Editor:

1.  `01_schema.sql` (Creates extensions, schema tables, and indexes)
2.  `02_functions.sql` (Initializes secure definer checks and sequential ID triggers)
3.  `03_rls.sql` (Enables default-deny and role-based access control policies)
4.  `04_storage.sql` (Creates private `patient-files` bucket and storage rules)
5.  `05_seed.sql` (Helper rules to bootstrap the first administrator)

### 3. Run the Development Server

Install packages and spin up Next.js:

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to view the application workspace.

---

## 📜 Development Workflow

This repository adheres strictly to **Spec-driven development** using the **Six-File Context Methodology** mapped inside `context/`. 

*   Before performing any work, review `CLAUDE.md`.
*   Ensure that all code implementations align with styling HSL parameters in `ui-context.md` and invariants in `architecture.md`.
*   Update `context/progress-tracker.md` to reflect active goals and log development session summaries.
