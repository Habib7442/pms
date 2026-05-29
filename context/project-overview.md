# Project Overview - ENT Clinic Silchar PMS

## Overview

The Patient Management System (PMS) is an internal, staff-only web application designed for ENT Clinic Silchar. It serves as a central, digital, and secure repository to manage patient demographics, comprehensive visit histories, clinical notes, prescriptions, and medical reports (such as scans, audiograms, and laboratory results). This system solves the issues of scattered paper records and fragmented digital files, enabling rapid history retrieval for returning patients and ensuring data privacy, role-based access control, and complete traceability.

## Goals

*   **G1 (Unified Record)**: Single source of truth for patient demographics and clinical history.
*   **G2 (Sub-second Lookup)**: Sub-second fuzzy search when a returning patient arrives at the desk (search by name, phone, or registration number).
*   **G3 (Beautiful Timeline)**: A clean, highly readable, and printable patient clinical history timeline (visits → notes → prescriptions → files).
*   **G4 (Strong Security)**: Secure by design with authenticated access (Clerk), role-based permissions (RBAC), Supabase Row Level Security (RLS) policies, and a traceable audit trail.
*   **G5 (High Usability)**: Minimal friction and easy adoption for a small clinic (2–10 staff members) using desktop and tablet interfaces.

## Core User Flow

1.  **Authentication**: Staff members sign in using Clerk (invite-only, no public sign-up).
2.  **Receptionist Flow**:
    *   Receptionist searches for a patient by Name, Phone, or Registration Number.
    *   If the patient is new, receptionist registers them, capturing demographics and consent details. The system generates a sequential registration number (`ENT-YYYY-NNNN`).
    *   Receptionist views the patient profile (demographics and uploaded files only) or uploads incoming laboratory/audiometry reports.
3.  **Doctor Flow**:
    *   Doctor pulls up a patient's history. Unlike the receptionist, they can see the clinical timeline containing past visit notes, diagnoses, and prescriptions.
    *   Doctor records a new visit, entering ENT findings (ear, nose, throat), diagnosis, advice, and follow-up date.
    *   Doctor adds a prescription listing one or more medicines with precise dosage, frequency, and instructions.
    *   Doctor reviews, prints, or adds new files to the patient record.
4.  **Admin Flow**:
    *   Admin accesses the system, invites new staff members, updates roles (`admin`, `doctor`, `receptionist`), or deactivates accounts.
    *   Admin monitors security and actions using the central audit log page.

## Features

### Demographics & Registration
*   **Patient Profiles**: Stores full name, phone, sex, date of birth or age, address, guardian, emergency contact, blood group, known allergies, and non-clinical admin notes.
*   **Sequential ID Generation**: Automatically generates a unique, sequential registration number (`ENT-YYYY-NNNN`) resetting each calendar year.

### Search & Discovery
*   **Fuzzy Search**: Highly indexed, sub-second partial and misspelled searches by name, phone, or registration number.
*   **Recent Patients**: Displays a feed of recently registered or updated patients on the dashboard when search query is empty.

### Visit & Encounter Logging
*   **ENT structured encounter forms**: Fields dedicated toEar, Nose, Throat, and other clinical findings, diagnosis, and advice.
*   **Follow-up Tracking**: Captures dates for follow-up reminders.

### Prescription Engine
*   **Medication records**: Multiple medicines linked directly to a clinical visit containing drug name, dosage, frequency (e.g. 1-0-1), duration, and instructions.
*   **Print layout**: Printer-friendly CSS layout for generating physical prescriptions.

### Document Management
*   **Private Storage**: Uploads PDFs or images (JPEG, PNG, WebP) up to 15 MB in size.
*   **Categorization**: Tags uploaded files as `report`, `scan`, `audiometry`, `prescription`, or `other`.
*   **Signed URLs**: Generates short-lived private URLs to access records securely, preventing direct browser leaks.

### User & Security Management
*   **Invite-only RBAC**: Admin invites staff by email and selects roles (`admin`, `doctor`, `receptionist`). No public signup allowed.
*   **Append-Only Audit Log**: Invariant, server-written security trail tracking patient and staff data access, mutations, and file operations.

## Scope

### In Scope
*   Staff-only user interface optimized for desktop and tablet displays.
*   Secure database tables and Row Level Security (RLS) rules in Supabase Postgres.
*   Auth flows and access tokens managed by Clerk (with MFA support).
*   Unique sequential id counter (`reg_counters`).
*   Chronological patient profile timeline view (filtered based on RBAC).
*   Document storage with signed URL access controls.
*   Audit log view for administrators.

### Out of Scope (v1)
*   **No patient portal**: Patients cannot sign in or view their records directly.
*   **No appointment scheduler**: Calendar, booking, or slot scheduling.
*   **No billing module**: Invoicing, receipts, or payments.
*   **No notifications**: Email, SMS, or WhatsApp messages.
*   **No inventory module**: Pharmacy stock or clinic inventory management.
*   **No multi-clinic support**: Application runs for a single clinic branch only.

## Success Criteria

1.  **Search Performance**: All fuzzy search queries on the patient database resolve in < 1 second.
2.  **Access Security**: Direct attempts to fetch visits, prescriptions, or private files using unauthenticated or unauthorized roles (e.g., receptionists trying to access visit APIs) are successfully blocked by Postgres RLS.
3.  **Core Adoption**: 100% of new clinic patients registered electronically, and at least 90% of visits recorded within the system by Dr. Consultant/Dr. Owner.
4.  **Handoff Usability**: Standard workflows (e.g., Registering a patient, creating a visit, adding a prescription, or uploading a scan) are completed in 3 clicks or less from the patient dashboard.
