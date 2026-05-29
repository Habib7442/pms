# UI Context - ENT Clinic Silchar PMS

## Theme

The Patient Management System uses a **sleek, premium clinical dark-mode visual design** inspired by modern productivity workspaces and the `#04060a` login page. It prioritizes dark, eye-friendly backdrops, Midnight card layers, thin midnight borders, and glowing clinical violet/purple primary accents for a highly responsive, clean, and tidy user experience.

*   **Primary Mood**: Clinical precision, modern dark elegance, neat structure.
*   **Colors**: Custom refined dark color palette featuring deep midnight blacks, grays, and glowing clinical violet/purple accents.
*   **Aesthetics**: Donezo-inspired high-density KPI metrics, layered cards with soft dark borders, micro-interactions, and high typography legibility.

## Colors

All UI elements must utilize these CSS custom properties. Avoid hardcoded hex values in component code.

| Role | CSS Variable | Value | Description |
| :--- | :--- | :--- | :--- |
| **Page Background** | `--background` | `#04060a` | Deep midnight black/gray page backdrop. |
| **Foreground Text** | `--foreground` | `#f4f4f5` | Crisp white/zinc-100 highly readable text. |
| **Primary Accent** | `--primary` | `#8b5cf6` | Vibrant glowing clinical violet purple for actions and highlights. |
| **Card Surface** | `--card` | `#070b12` | Deep midnight-blue elevated panels. |
| **Card Border** | `--border` | `#151f33` | Thin midnight-blue clean divider borders. |
| **Muted Labels** | `--muted-foreground` | `#a1a1aa` | Zinc-400 secondary labels. |
| **Destructive** | `--destructive` | `#f87171` | Warning highlights, deactivation buttons. |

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
    *   Left vertical navigation sidebar (`components/sidebar.tsx` w-64) in deep midnight (`#070b12`) with midnight-blue borders (`#151f33`).
    *   Right main viewport (`overflow-y-auto h-screen bg-[#04060a]`) containing scrollable page panels.
2.  **Top Header Navbar**:
    *   Static top bar in deep midnight (`#070b12`), containing page category title, user metadata tags, and the Clerk `<UserButton />`.
3.  **Metrics Stats Grid**:
    *   Top grid displaying custom KPI boxes. The primary stat (e.g. Total Patients) is filled with a solid violet/purple gradient, while secondary stats are housed in midnight cards with glowing violet indicators and metrics.
