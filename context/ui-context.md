# UI Context - ENT Clinic Silchar PMS

## Theme

A **light, calm clinical theme**: warm cream canvas, white cards, teal accent. Light mode only. `DESIGN.md` has the full design system; where it differs (it specifies a cool slate canvas), `app/globals.css` is what the app uses.

## Colors

Defined as CSS variables in `app/globals.css`. Use these in new code.

| Role | CSS Variable | Value |
| :--- | :--- | :--- |
| **Page background** | `--background` | `#FAF7EC` |
| **Body text** | `--foreground` | `#334155` |
| **Card surface** | `--card` | `#FFFFFF` |
| **Primary accent** | `--primary` | `#0D9488` |
| **Muted surface** | `--muted` / `--secondary` | `#F4EFE0` |
| **Muted text** | `--muted-foreground` | `#7C725D` |
| **Soft accent** | `--accent` | `#F0FDFA` |
| **Border** | `--border` | `#E8E2D5` |
| **Input border** | `--input` | `#CBD5E1` |
| **Destructive** | `--destructive` | `#DC2626` |
| **Sidebar** | `--sidebar` / `--sidebar-border` | `#F2EBD9` / `#E5DEC9` |

**Existing hardcoded colors**: Most pages use hex classes such as `text-[#0F172A]` (headings), `text-[#64748B]` (labels), `border-[#E2E8F0]` and `bg-[#0D9488]`. `globals.css` overrides `bg-[#F8FAFC]` and every `<header>` to the cream background, so those two will not look like their class names suggest.

**Not yet converted**: `app/(app)/loading.tsx` and `app/(app)/settings/settings-form.tsx` still use the old dark violet theme.

## Typography

| Role | Font | Variable |
| :--- | :--- | :--- |
| **UI text** | Inter | `--font-sans` |
| **IDs, numbers, small labels** | Geist Mono | `--font-geist-mono` (`font-mono`) |

## Border Radius

The base `--radius` is `0.5rem`. Inputs and buttons use `rounded-lg` or `rounded-xl`; cards and panels use `rounded-2xl`; badges use `rounded-full`.

## Layout Patterns

1.  **Sidebar**: `components/sidebar.tsx`, `w-64`, sticky, with active-route highlighting. Staff Directory shows for admins only.
2.  **Page header**: Each page renders its own sticky `h-20` header with title, badge, and the user's name and role.
3.  **Content**: `p-8`, `max-w-7xl` for lists and profiles, `max-w-4xl` for forms.
4.  **Dashboard cards**: Four gradient stat cards (teal, indigo, amber, purple).

## Safety Patterns

*   Allergies always appear as a red banner with an icon on patient, visit and upload screens, and on printed prescriptions.
*   Deleting files and visits needs confirmation through `AlertDialog`.
*   Report results with Sonner toasts and validation errors with inline messages.

## Bengali Typing

Visit forms have a Bengali toggle (Ctrl+M). Words are converted on Space, Enter or Tab by `handleAvroKeyDown` in `lib/avro.ts`.

## Print

Prescriptions print on A4 through the `.print-sheet` rules in `globals.css`; everything else is hidden. The letterhead markup is in `patient-profile-client.tsx`, with logos in `public/`. Observation images print in the left column under the findings (up to four per visit); printing waits for them to load.
