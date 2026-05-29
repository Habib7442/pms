# UI Context - ENT Clinic Silchar PMS

## Theme

The Patient Management System uses a **sleek, highly clinical, and ultra-premium workspace design**. Because clinicians spend long hours reviewing records on screen under clinic lights, the visual system prioritizes extreme scannability, structural borders over excessive shadows, high visual hierarchy, and a sophisticated color scheme.

*   **Primary Mood**: Clinical precision, calm authority, high contrast.
*   **Colors**: Custom refined HSL color palette featuring deep midnight blues, slate grays, and electric clinical teal/emerald accents.
*   **Aesthetics**: Glassmorphism highlights, vibrant micro-interaction indicators, layout panels with crisp borders, and clean typography.

## Colors

All UI elements must utilize these CSS variable tokens. Avoid writing hardcoded hex values in component code.

| Role | CSS Custom Property | HSL Value | Description |
| :--- | :--- | :--- | :--- |
| **Page Background** | `--bg-base` | `hsl(222, 47%, 4%)` | Deep midnight dark backdrop. |
| **Surface Level 1** | `--bg-surface` | `hsl(222, 40%, 7%)` | Primary layout panels, search bars, sidebars. |
| **Surface Level 2** | `--bg-surface-elevated` | `hsl(222, 35%, 11%)` | Cards, visit entries, interactive lists. |
| **Primary Text** | `--text-primary` | `hsl(210, 40%, 98%)` | Crisp, high-contrast readable clinical data. |
| **Secondary Text** | `--text-muted` | `hsl(215, 20%, 65%)` | Labels, details, timestamps. |
| **Primary Clinical Accent**| `--accent-clinical` | `hsl(172, 90%, 42%)` | Glowing ENT teal for active patient, success, clinical indicators. |
| **Medical Primary Brand** | `--accent-brand` | `hsl(217, 91%, 60%)` | Vibrant indigo for actions, primary buttons, navigations. |
| **Default Border** | `--border-default` | `hsl(217, 30%, 15%)` | Crisp layout boundaries. |
| **Alert/Allergy State** | `--state-danger` | `hsl(358, 85%, 60%)` | Critical allergy highlights, warnings, destructive actions. |
| **Pending follow-up** | `--state-warning` | `hsl(38, 92%, 50%)` | Warning details, follow-ups. |

## Typography

Modern, readable clinical typography prioritizing numbers and high-density information.

| Role | Font Family | Variable | Description |
| :--- | :--- | :--- | :--- |
| **Clinical Layout / UI** | `Geist Sans`, `Inter`, sans-serif | `--font-sans` | Used for all patient names, findings, inputs, and demographics. High legibility. |
| **Identifiers / Numbers** | `Geist Mono`, `JetBrains Mono`, monospace | `--font-mono` | Used for `registration_no` (`ENT-2026-0001`), phone numbers, and follow-up dates. |

## Border Radius

Consistent rounded scale to maintain professional panel structures.

| Context | Tailwind Class | Pixel Equivalent |
| :--- | :--- | :--- |
| **Interactive Inline Elements** | `rounded-md` | `6px` (Inputs, badge tabs, pills, checkboxes) |
| **Encounter Cards / Sidebars** | `rounded-xl` | `12px` (Visit cards, search results panels) |
| **Global Layout Wrapper** | `rounded-2xl` | `16px` (Main panel borders, popups, alert boxes) |

## Component Library

We build components with **shadcn/ui** and **lucide-react** icons.
*   **Location**: Precompiled components reside in `components/ui/` (e.g., `button.tsx`, `card.tsx`).
*   **Modifications**: Do not modify core `components/ui/*` files manually. Custom UI enhancements must be built in component structures inside the `components/` workspace.

## Layout Patterns

1.  **Dashboard Hub Grid**:
    *   Top navigation bar with clinic status, quick register button, and Clerk user session profile.
    *   Three-column search workspace: Left panel displays recent patients feed; center search panel operates live lookup input; right panel outlines clinic metrics or notifications.
2.  **Unified Timeline Layout (`/patients/[id]`)**:
    *   **Clinical Header**: Full name, year-based age, gender, active allergy banner (styled in `--state-danger` if allergies are present).
    *   **Sidebar Panel (Demographics)**: Quick edits, guardian links, emergency actions, and a private file upload deck.
    *   **Timeline Stream**: Chronological card feed showing visits. Each visit card is expandable, nesting detailed clinical findings (Ear, Nose, Throat), diagnosis, advice, follow-up, and prescription list.
3.  **Printer Layouts**:
    *   Visits and prescriptions must render with a clean `@media print` layout stylesheet that overrides backgrounds, hides navigation panels, displays the ENT Clinic branding block, and styles text in high-contrast black ink.

## Icons

We use **Lucide React** with stroke-based vectors:
*   `h-4 w-4` for inline labels and small inputs.
*   `h-5 w-5` for global sidebar options, action buttons, and status icons.
*   `h-6 w-6` for page title summaries.
