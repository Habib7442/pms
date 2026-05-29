# UI Context - ENT Clinic Silchar PMS

## Theme

The Patient Management System uses a **sleek, clinical light-mode visual design** inspired by modern productivity workspaces. It prioritizes soft, eye-friendly backdrops, Snow-White card layers, thin dividers, and deep clinical green/teal primary accents for a highly responsive, clean, and tidy user experience.

*   **Primary Mood**: Clinical precision, calm cleanliness, neat structure.
*   **Colors**: Custom refined HSL color palette featuring light grays, slates, and electric clinical green/teal accents.
*   **Aesthetics**: Donezo-inspired high-density KPI metrics, layered cards with soft borders, micro-interactions, and high typography legibility.

## Colors

All UI elements must utilize these CSS custom properties. Avoid hardcoded hex values in component code.

| Role | CSS Variable | HSL Equivalent | Description |
| :--- | :--- | :--- | :--- |
| **Page Background** | `--background` | `hsl(210, 40%, 98%)` | Slate 50 clean page backdrop. |
| **Foreground Text** | `--foreground` | `hsl(222, 47%, 11%)` | Slate 900 dark charcoal readable text. |
| **Primary Accent** | `--primary` | `hsl(172, 90%, 25%)` | Deep clinical emerald green (#0d766e) for actions and highlights. |
| **Card Surface** | `--card` | `hsl(0, 0%, 100%)` | Pure snow-white elevated panels. |
| **Card Border** | `--border` | `hsl(214, 32%, 91%)` | Slate 200 thin clean dividers (#e2e8f0). |
| **Muted Labels** | `--muted-foreground` | `hsl(215, 16%, 47%)` | Slate 500 secondary labels. |
| **Destructive** | `--destructive` | `hsl(0, 84%, 60%)` | Warning highlights, deactivation buttons. |

## Typography

Readable, clinical typography.

| Role | Font Family | Variable | Description |
| :--- | :--- | :--- | :--- |
| **Clinical Layout / UI** | `Geist Sans`, `Inter`, sans-serif | `--font-sans` | Used for all patient files, demographics, and inputs. |
| **Identifiers / Numbers** | `Geist Mono`, monospace | `--font-mono` | Used for `registration_no` and timestamps. |

## Border Radius

Consistent rounded scale to maintain professional panel structures.

| Context | Tailwind Class | Pixel Equivalent |
| :--- | :--- | :--- |
| **Interactive Inline Elements** | `rounded-md` / `rounded-lg` | `6px` / `8px` (Inputs, select components) |
| **Encounter Cards / Panels** | `rounded-xl` / `rounded-2xl` | `12px` / `16px` (Timeline, stats widgets) |

## Layout Patterns

1.  **Sidebar-based Hub Structure**:
    *   Left vertical navigation sidebar (`components/sidebar.tsx` w-64) in white with slate borders.
    *   Right main viewport (`overflow-y-auto h-screen bg-[#f8fafc]`) containing scrollable page panels.
2.  **Top Header Navbar**:
    *   Static top bar in pure white, containing page category title, user metadata tags, and the Clerk `<UserButton />`.
3.  **Metrics Stats Grid**:
    *   Top grid displaying custom KPI boxes. The primary stat (e.g. Total Patients) is filled with a deep clinical emerald background, while secondary stats are housed in white panels with teal metrics.
