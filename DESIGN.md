# DESIGN.md — UI Design System
## ENT Clinic Silchar — Patient Management System

| | |
|---|---|
| **Theme** | **Light**, clean, clinical |
| **Goal** | **Crystal-clear**: legible, calm, fast, unmistakable |
| **For** | Front-desk + doctors, mostly desktop on the clinic LAN |
| **Stack** | Tailwind CSS + Lucide icons (Next.js) |
| **Companion docs** | `PRD.md`, `ARCHITECTURE.md`, `SETUP.md` |

---

## 1. Design Principles

1. **Clarity over decoration.** Every screen has one obvious primary action. No clutter, no noise, plenty of white space.
2. **Calm, not clinical-cold.** Soft neutrals + one trustworthy teal accent. Low-stress for busy staff.
3. **Fast & responsive.** Light surfaces, subtle shadows, snappy transitions (matches the "lag-less" goal).
4. **Safety is visible.** Allergy warnings, role limits, and destructive actions are impossible to miss.
5. **Consistent & predictable.** The same component looks and behaves the same everywhere.

> **Light theme only** in v1. All tokens below assume a light canvas. (A dark mode could be layered later via CSS variables — the system is built for it but it's out of scope now.)

---

## 2. Color System

A neutral **slate** base + one calm **clinical teal** brand + clear semantic statuses. All text colors below meet **WCAG AA (≥ 4.5:1)** on white.

### Brand — Clinical Teal
| Token | Hex | Use |
|---|---|---|
| `primary-50` | `#F0FDFA` | tint backgrounds, active nav bg |
| `primary-100` | `#CCFBF1` | hover tint, chips |
| `primary-500` | `#14B8A6` | accents |
| **`primary-600`** | **`#0D9488`** | **primary buttons, links, active state** |
| `primary-700` | `#0F766E` | hover/pressed |
| `primary-800` | `#115E59` | strong text on tint |

### Neutrals — Slate
| Token | Hex | Use |
|---|---|---|
| `canvas` | `#F8FAFC` | app background |
| `surface` | `#FFFFFF` | cards, panels, inputs |
| `surface-muted` | `#F1F5F9` | table hover, sidebar, secondary fills |
| `border` | `#E2E8F0` | dividers, card borders |
| `border-strong` | `#CBD5E1` | input borders |
| `text-strong` | `#0F172A` | headings, key data |
| `text` | `#334155` | body text |
| `text-muted` | `#64748B` | labels, secondary info |
| `text-subtle` | `#94A3B8` | placeholders, disabled |

### Semantic — status (always paired with an icon + text, never color alone)
| Meaning | Main | Soft bg | Text-on-soft | Use |
|---|---|---|---|---|
| **Success** | `#16A34A` | `#F0FDF4` | `#15803D` | saved, "Open now", completed |
| **Warning** | `#D97706` | `#FFFBEB` | `#B45309` | follow-up due, mild caution |
| **Danger** | `#DC2626` | `#FEF2F2` | `#B91C1C` | **allergy alert**, delete, errors |
| **Info** | `#2563EB` | `#EFF6FF` | `#1D4ED8` | tips, neutral notices |

---

## 3. Typography

- **Font:** **Inter** (Google Fonts) — clean, highly legible. Use **tabular figures** (`font-variant-numeric: tabular-nums`) for IDs, ages, dates, and the registration number.
- **Base size: 16px** for body (deliberately generous for clarity). Line-height 1.5.

| Role | Size / line | Weight | Notes |
|---|---|---|---|
| Page title (H1) | 30 / 36 | 700 | one per page |
| Section (H2) | 24 / 32 | 700 | |
| Subsection (H3) | 20 / 28 | 600 | |
| Card title (H4) | 16 / 24 | 600 | |
| Body | 16 / 24 | 400 | |
| Body-small | 14 / 20 | 400 | secondary text |
| Label | 13 / 16 | 600 | uppercase, `letter-spacing: .04em`, `text-muted` |
| Mono / IDs | 14 | 500 | reg no, codes — `ui-monospace` |

---

## 4. Spacing, Radius, Shadows, Layout

**Spacing** — 4px scale: `4, 8, 12, 16, 24, 32, 48, 64`. Default card padding **24**, form field gap **16**, section gap **32**. Be generous.

**Radius** — `sm 6px` (chips), **`md 8px` (inputs, buttons — default)**, `lg 12px` (cards), `xl 16px` (modals), `full` (avatars, pills).

**Shadows** — soft and low (light theme leans on borders, not heavy shadows):
```css
--shadow-xs: 0 1px 2px rgba(15,23,42,.05);
--shadow-sm: 0 1px 2px rgba(15,23,42,.06), 0 1px 3px rgba(15,23,42,.10);
--shadow-md: 0 4px 6px -1px rgba(15,23,42,.08), 0 2px 4px -2px rgba(15,23,42,.06);
--shadow-lg: 0 12px 20px -8px rgba(15,23,42,.18);   /* modals, popovers */
```

**Layout** — fixed left sidebar **256px** + sticky top bar **64px** + content. Content padding **32px**. Forms max-width **720px**; lists/timeline full width.

```
┌──────────┬───────────────────────────────────────────────┐
│          │  Top bar: 🔍 global patient search   ·  User ▾ │ 64px
│  SIDEBAR ├───────────────────────────────────────────────┤
│  256px   │                                                │
│          │   Page content (canvas #F8FAFC)                │
│  ▸ Dash  │   ┌─ white cards, radius-lg, shadow-sm ─┐      │
│  ▸ Pati… │   │                                     │      │
│  ▸ Admin │   └─────────────────────────────────────┘      │
│          │                                                │
│  [user]  │                                                │
└──────────┴───────────────────────────────────────────────┘
```

---

## 5. Iconography & Imagery
- **Lucide** line icons, **20px** default (16px inline, 24px headers), stroke 1.75, color `text-muted` (or `primary-600` when active).
- Every status/action pairs an icon with a label.
- Patient avatars = **initials on a soft tint** circle (no stock photos). Color derived from name hash, always with readable contrast.

---

## 6. Core Components

### Buttons
| Variant | Look | Use |
|---|---|---|
| **Primary** | `primary-600` fill, white text, hover `primary-700` | the one main action (Save, Register) |
| **Secondary** | white, `border-strong`, `text` | secondary actions |
| **Ghost** | transparent, `text-muted`, hover `surface-muted` | tertiary, toolbar |
| **Danger** | `danger` fill / or `danger` outline | delete, deactivate |

- Height **40px** (compact 32px, large 48px). Radius `md`. Weight 600.
- **States:** hover (darken), active (slightly pressed), **focus (2px `primary-600` ring, 2px offset)**, disabled (`surface-muted`, `text-subtle`), **loading (spinner + label, stays same width)**.

### Inputs & Forms
- Label **above** the field (13px, `text-muted`, 600). Required = teal `*`.
- Field: white, `border-strong`, radius `md`, **height 44px** (comfortable tap target), 16px text, 12–14px inner padding.
- **Focus:** border `primary-600` + 2px teal ring. **Error:** `danger` border + helper text in `danger` with a ⚠ icon. Helper/hint text 13px `text-muted`.
- Group related fields into **sections with an H3 + thin divider**. Two columns on desktop, one on mobile.

### Cards & Panels
White surface, `border`, radius `lg`, `shadow-sm`, padding 24. Optional header row (H4 + action). Use cards to chunk information — never a wall of fields.

### Badges / Pills
- **Role:** Admin (teal), Doctor (info blue), Receptionist (slate). Soft bg + dark text.
- **File category:** Report / Scan / Audiometry / Prescription — soft slate, icon-led.
- **Status:** Open/Closed, Follow-up due (warning), Completed (success).
- **Allergy:** see §8 — always danger styling.

### Tables / Lists
- Header row: `surface-muted`, 13px uppercase `text-muted` labels.
- Rows **52px**, divider `border`, **hover `surface-muted`**, entire row clickable.
- Numbers/dates right-aligned, tabular figures.
- Always provide **empty** and **loading (skeleton)** states.

### Global Search (top bar)
- Prominent pill input with a search icon, placeholder *"Search patients by name, phone, or reg no…"*.
- **Search-as-you-type** dropdown of results (name · reg no · phone · last visit), keyboard navigable (↑↓ + Enter). This is the front desk's most-used control — keep it one keystroke away (`/` focuses it).

### Tabs, Modals, Toasts
- **Tabs:** underline style, active = `primary-600` text + 2px underline.
- **Modals:** centered, max-width 480–560, radius `xl`, `shadow-lg`, dimmed backdrop; used for confirms and quick adds. Esc + backdrop close.
- **Toasts:** bottom-right, auto-dismiss, success/error variants with icon. Confirm every save ("Patient registered ✓").

---

## 7. Key Screens

### Sign in
Centered card on the `canvas`. Clinic name/logo, email + password, one **Primary** "Sign in" button, inline error on failure. Nothing else — crystal clear.

### Dashboard
A greeting + **big "Register New Patient" primary button** + a prominent search + small stat cards (today's registrations, recent patients). Fast entry to the two core tasks.

### Patient list / search results
Search bar on top, results in a clean table (Name · Reg No · Age/Sex · Phone · Last visit). Row click → patient detail.

### Patient registration form
```
┌─ Register New Patient ───────────────────────────── [Cancel] [Save ✓] ┐
│  IDENTITY                                                             │
│  Full name *           [___________________]   Phone [____________]   │
│  Sex  ( )M ( )F ( )O   DOB [__/__/____] or Age [__]                    │
│                                                                       │
│  CONTACT                                                              │
│  Address [______________________]   Guardian [____________]          │
│  Emergency contact [____________]                                     │
│                                                                       │
│  CLINICAL FLAGS                                                       │
│  Blood group [__]   ⚠ Allergies [____________________]                │
└───────────────────────────────────────────────────────────────────────┘
```
Grouped sections, generous spacing, one Primary save. On save → toast + go to the new patient.

### Patient detail + Visit Timeline  ★ the centerpiece ("history shown beautifully")
```
┌───────────────────────────────────────────────────────────────────────┐
│  (AR)  Anil Roy        ENT-2026-0042   ·  34 yr · Male · 9435•••• 156   │
│        ⚠ ALLERGY: Penicillin                              [+ New visit] │
├──────────────[ Overview ]·[ Visits ]·[ Files ]───────────────────────── │
│                                                                         │
│   ●  12 Jun 2026 — Dr. Abhishek Ray                    [Follow-up 26 Jun]│
│   │   Chief complaint:  Right ear pain, reduced hearing                 │
│   │   ▸ Ear: AOM right · Nose: normal · Throat: normal                  │
│   │   Diagnosis: Acute otitis media (R)                                 │
│   │   ┌ Prescription ──────────────────────────────────────────────┐   │
│   │   │ Amoxicillin 500mg   1-0-1   5 days   after food            │   │
│   │   │ Paracetamol 650mg   SOS     —        for pain              │   │
│   │   └────────────────────────────────────────────────────────────┘   │
│   │   📎 audiometry-12jun.pdf   📎 otoscopy.jpg                          │
│   │                                                                     │
│   ●  02 Mar 2026 — Dr. Abhishek Ray                                     │
│   │   Chief complaint: Throat pain …                            (more ▾)│
└───────────────────────────────────────────────────────────────────────┘
```
- **Sticky patient header** with avatar, name (H1), reg no (mono), age/sex/phone chips, and a **red allergy banner** when present.
- A **vertical timeline**: newest first, teal node per visit, each visit a card showing complaint → ENT findings → diagnosis → prescription table → file chips. Cards **expand/collapse**.
- **Reception sees only Overview + Files tabs** — the clinical timeline is hidden for them (role-based, see §8).

### New visit / prescription (doctor)
Two cards: **Examination** (chief complaint + Ear/Nose/Throat/Other + diagnosis + advice + follow-up date) and **Prescription** (repeatable medicine rows: drug · dosage · frequency · duration · instructions, with "+ Add medicine"). One Primary "Save visit."

### Admin → Staff
Simple table (Name · Email · Role badge · Status) with "Add staff," role dropdown, reset-password and deactivate actions (deactivate uses Danger confirm modal).

---

## 8. Clinical Safety Patterns
- **Allergy alert:** if `allergies` is set, show a **red banner** in the patient header (`danger` soft bg, ⚠ icon, bold text) on every patient screen. Unmissable.
- **Role-based visibility:** receptionists never see clinical notes/prescriptions — those tabs/cards are not rendered for them (not just hidden with CSS). A small **role badge** by the user name makes the current role clear.
- **Destructive actions** (delete patient, deactivate staff): **Danger** button → confirm modal that restates exactly what will happen. Never a one-click delete.
- **Save feedback:** always confirm with a toast; show validation errors inline, near the field.

---

## 9. Accessibility (part of "crystal clear")
- **Contrast:** body text ≥ 4.5:1 (tokens above comply); key headings aim higher.
- **Visible focus** on every interactive element (2px teal ring) — never remove outlines.
- **Tap targets ≥ 44px**; comfortable spacing between actions.
- **Never color-only:** status = color **+ icon + text**.
- **Keyboard:** full tab order, `/` focuses search, Enter submits, Esc closes modals.
- **Labels** tied to inputs; errors announced (`aria-live`); images have alt text.
- Respect **`prefers-reduced-motion`**.

---

## 10. Motion
Subtle and quick: **150–200ms, ease-out**. Hover/press feedback, dropdown/modal fade-scale, row hover, skeleton shimmer on load. Nothing bouncy or slow. Disable for reduced-motion users.

---

## 11. Print — Prescription / Patient Summary
A dedicated print stylesheet:
- Hide sidebar, top bar, buttons; black text on white.
- **Header:** clinic name, address, phone + doctor name & registration number.
- Patient line: name, reg no, age/sex, date.
- Medicines as a clean table; advice + follow-up below; signature line bottom-right.
- A4, comfortable margins, readable 12–13pt.

---

## 12. Implementation — Design Tokens

### CSS variables (`globals.css`)
```css
:root{
  /* brand */
  --primary-50:#F0FDFA; --primary-100:#CCFBF1; --primary-500:#14B8A6;
  --primary-600:#0D9488; --primary-700:#0F766E; --primary-800:#115E59;
  /* neutrals */
  --canvas:#F8FAFC; --surface:#FFFFFF; --surface-muted:#F1F5F9;
  --border:#E2E8F0; --border-strong:#CBD5E1;
  --text-strong:#0F172A; --text:#334155; --text-muted:#64748B; --text-subtle:#94A3B8;
  /* semantic */
  --success:#16A34A; --warning:#D97706; --danger:#DC2626; --info:#2563EB;
  /* radii + shadow */
  --radius-md:8px; --radius-lg:12px;
  --shadow-sm:0 1px 2px rgba(15,23,42,.06),0 1px 3px rgba(15,23,42,.10);
}
body{ background:var(--canvas); color:var(--text); font-family:Inter,system-ui,sans-serif; }
```

### Tailwind config (`tailwind.config.ts` → `theme.extend`)
```ts
colors: {
  primary: { 50:'#F0FDFA',100:'#CCFBF1',500:'#14B8A6',600:'#0D9488',700:'#0F766E',800:'#115E59' },
  canvas:'#F8FAFC', surface:'#FFFFFF', 'surface-muted':'#F1F5F9',
  border:'#E2E8F0', 'border-strong':'#CBD5E1',
  ink:        { DEFAULT:'#334155', strong:'#0F172A', muted:'#64748B', subtle:'#94A3B8' },
  success:'#16A34A', warning:'#D97706', danger:'#DC2626', info:'#2563EB',
},
borderRadius:{ md:'8px', lg:'12px', xl:'16px' },
fontFamily:{ sans:['Inter','system-ui','sans-serif'] },
boxShadow:{ sm:'0 1px 2px rgba(15,23,42,.06),0 1px 3px rgba(15,23,42,.10)' },
```

---

## 13. Do / Don't
| ✅ Do | ❌ Don't |
|---|---|
| One clear primary action per screen | Multiple competing buttons |
| White cards on a soft canvas | Heavy borders/shadows everywhere |
| Generous spacing & 16px text | Cramped, tiny, dense screens |
| Teal for actions, slate for everything else | Rainbow of accent colors |
| Color **+ icon + text** for status | Color alone to convey meaning |
| Red allergy banner, always visible | Burying allergy info in a field |
| Confirm destructive actions | One-click delete |

---

*A calm, light, crystal-clear interface — built so the front desk and doctors can move fast without thinking about the tool.*