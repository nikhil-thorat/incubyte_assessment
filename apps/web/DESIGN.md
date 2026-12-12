# Event++ Design System

## Direction

**Apple-Minimal Monochrome Credential System.**  
Event++ is a light, neutral-monochrome web application built around quiet precision, generous negative space, and one tactile focal artifact: the physical hanging attendee ID card. Every screen avoids chromatic noise, monospace decoration, and marketing fluff so schedules, cities, venues, and booking controls carry the hierarchy on their own.

---

## Color System (Neutral Monochrome + Semantic Danger)

No pure white (`#ffffff`), no pure black (`#000000`), and no decorative color anywhere in the UI. Contrast is built through calibrated neutral luminance steps, with a single restrained semantic red reserved strictly for destructive actions (`Cancel booking`, `Delete`) and real error states.

| Token | Value | Role |
| --- | --- | --- |
| `--bg` | `#f7f7f8` | Page canvas ground |
| `--surface` | `#fcfcfd` | Primary cards, inputs, raised panels |
| `--surface-subtle` | `#efeff2` | Recessed chips, tabs, secondary buttons, badge cells |
| `--surface-hover` | `#e6e6ea` | Hover fill for subtle interactive surfaces |
| `--ink` | `#141416` | Primary text, primary button fill, dark pass banner ground |
| `--ink-soft` | `#2c2c30` | Primary button hover, strong accents, badge lanyard |
| `--ink-secondary` | `#525258` | Supporting paragraphs, venue labels, secondary metadata |
| `--ink-muted` | `#6e6e75` | Captions, placeholders, second-tone display contrast (≥ 4.6:1 on `#fcfcfd`) |
| `--danger` | `#c62828` | Destructive buttons (`Cancel booking`, `Delete`) and validation/API errors only |
| `--danger-soft` | `rgb(198 40 40 / 7%)` | Subtle error alert surface |
| `--danger-border` | `rgb(198 40 40 / 26%)` | Destructive button outline and error alert border |
| `--border` | `rgb(20 20 22 / 9%)` | Whisper hairline structural dividers |
| `--border-strong` | `rgb(20 20 22 / 16%)` | Interactive field borders, subtle button outlines |

### Contrast Moments
- **Primary actions & active pills**: `#141416` fill with `#fcfcfd` label.
- **Closing Pass CTA (`LandingCta`)**: Single high-contrast dark surface (`#141416` main body + `#1c1c1f` stub) with circular top/bottom perforation notches cut to `--bg` (`#f7f7f8`) and off-white `#fcfcfd` pill CTA.
- **Status cues without color**: Differentiated cleanly via luminance, border weight, typography weight, and icon/label semantics (e.g., filled dark dot for open seats, outlined ring for low seats, muted strikethrough/dimmed surface for cancelled bookings, dark outline emphasis for destructive actions).

---

## Typography

- **Single typeface across the entire product**: self-hosted variable **Public Sans** (`public/fonts/PublicSans-Variable.woff2`, weights `100–900`), loaded via `next/font/local` as `--font-sans-face`.
- **Zero monospace fonts** anywhere — event codes, dates, prices, counts, and badge barcodes/IDs all use Public Sans with `font-variant-numeric: tabular-nums` where numeric alignment matters.
- **Extra-Light & Light primary voice with tight/tighter tracking (Medium `500` only when necessary, zero bold anywhere)**:
  - Global base: **Light `300`** with `letter-spacing: -0.02em` (`tracking-tight`).
  - Hero headline: `clamp(46px, 5.4vw, 82px)`, line-height `1.02`, tracking `-0.055em` (`tracking-tighter`). Top line (`Find your people`) in **Extra-Light `200`** (`#141416`); bottom line (`in person.`) in **Light `300`** (`#6e6e75`, `-0.05em`).
  - Section, CTA, and page headings + large numeric readouts: **Extra-Light `200`** and **Light `300`** combinations with `-0.048em` to `-0.052em` tracking.
  - Card titles & badge holder name: **Light `300`** with `-0.035em` to `-0.045em` tracking.
  - **Medium `500` reserved strictly where necessary**: primary CTA button labels, active nav/tab state, event prices, and error states.
- **Pure typographic wordmark**: `Event++` rendered in Public Sans (`400` + `200` muted `++`, `-0.04em`), with no accompanying icon mark.
- **No uppercase eyebrow kickers** above section titles.

---

## Layout, Rhythm & Radii

- **Container width**: `1200px` max width (`min(1200px, calc(100% - 48px))`, `calc(100% - 32px)` on mobile).
- **Section rhythm**: `--section-gap: clamp(88px, 10vw, 136px)` between major landing bands.
- **Radii**:
  - `--radius-pill: 999px` — all primary/secondary buttons, nav pills, filter chips, tabs.
  - `--radius-sm: 8px` — compact inputs and inner controls.
  - `--radius-md: 14px` — filter inputs, small panels, admin fields.
  - `--radius-lg: 20px` — event cards, booking cards, admin cards.
  - `--radius-xl: 24px` — hero credential badge, community photo frame, split pass CTA.
- **Elevation**: Soft diffuse neutral shadows (`--shadow-card`, `--shadow-card-hover`, `--shadow-badge`) paired with hairline `1px` borders — never heavy outlines or colored glows.

---

## Signature Components

1. **Hanging Hardware Credential (`components/hero-badge.tsx`)**:
   - Matte anodized off-white aluminum card (`#fcfcfd` → `#f2f2f5`) suspended from a charcoal lanyard strap (`#232327` → `#141416`) and metallic clasp.
   - Displays member **name** in prominent tight sans-serif with **email** in quiet small text underneath, a 2-cell City / Status readout, and a subtle monochrome barcode footer.
   - Drops in from above with spring physics (`motion/react`) and settles into a subtle pendulum sway. Reused live on `/register` and `/login` (updating in real time as the user types).
2. **Navigation (`components/site-header.tsx`)**:
   - Sticky frosted glass bar (`rgba(247, 247, 248, 0.84)`, `backdrop-filter: blur(18px)`).
   - Signed-out visitors see only the Event++ mark and `Sign in` / `Get your badge` pills. Signed-in users see `Explore`, `My bookings`, and (for admins) `Admin`.
3. **Editorial Photography (`app/page.tsx`)**:
   - Single monochrome black-and-white photograph (`filter: grayscale(100%) contrast(1.06)`) inside a crisp rounded frame with zero color tint overlays.
   - Asset provenance: `public/images/community-gathering.jpg` — bundled local editorial photograph of an in-person developer community meetup (kept in repo, rendered strictly monochrome via CSS).
4. **Explore, Bookings, Auth & Admin**:
   - **Explore (`/events`)**: Unified pill filter bar (search, city, dual-handle price slider) + format pills + architectural event pass rows with left date spine, 1/2/4 quick ticket selectors, and live seat feedback.
   - **Bookings (`/bookings`)**: Sticky-footer flex layout with segmented pill tabs (`All bookings` / `Cancelled bookings`) and inline cancellation.
   - **Auth (`/login`, `/register`)**: Distraction-free full-viewport two-column split (no site header/footer) pairing the 2-step form with the live-building hanging ID badge.
   - **Admin (`/admin`, `/admin/events`, `/admin/users`)**: Apple Settings-inspired light monochrome workbench with left navigation rail, 4-up metric tiles, clean tabular inventories, and full event + user management.

---

## Motion & Accessibility

- Spring entry and gentle pendulum idle on the hanging ID card; horizontal auto-scroll marquee (`40s`) on landing upcoming events with explicit `Pause` / `Resume` control and hover pause.
- Full `@media (prefers-reduced-motion: reduce)` support disabling animations and marquee motion, and visible `:focus-visible` `2px` charcoal focus rings on every interactive element.
- Horizontal overflow clipped on root shell (`overflow-x: clip`) with `min-width: 0` grid guards for clean `390px` mobile layouts.
