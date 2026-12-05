---
name: Steward
colors:
  surface: '#f7f5ef'
  surface-dim: '#d9dad7'
  surface-bright: '#f7f5ef'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#f3f4f0'
  surface-container: '#edeeeb'
  surface-container-high: '#e7e9e5'
  surface-container-highest: '#e1e3df'
  on-surface: '#1c1f1d'
  on-surface-variant: '#414944'
  inverse-surface: '#2e312f'
  inverse-on-surface: '#f0f1ed'
  outline: '#717973'
  outline-variant: '#e4e8e1'
  surface-tint: '#396753'
  primary: '#013625'
  on-primary: '#ffffff'
  primary-container: '#1e4d3a'
  on-primary-container: '#8cbda4'
  inverse-primary: '#a0d1b8'
  secondary: '#8a6420'
  on-secondary: '#ffffff'
  secondary-container: '#ffd484'
  on-secondary-container: '#795a16'
  tertiary: '#a23b2a'
  on-tertiary: '#ffffff'
  tertiary-container: '#a23b2a'
  on-tertiary-container: '#ffffff'
  error: '#a23b2a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#a23b2a'
  primary-fixed: '#bbeed3'
  primary-fixed-dim: '#a0d1b8'
  on-primary-fixed: '#002115'
  on-primary-fixed-variant: '#204f3c'
  secondary-fixed: '#ffdea4'
  secondary-fixed-dim: '#eac173'
  on-secondary-fixed: '#261900'
  on-secondary-fixed-variant: '#5d4200'
  tertiary-fixed: '#ffdad4'
  tertiary-fixed-dim: '#ffb4a6'
  on-tertiary-fixed: '#3f0300'
  on-tertiary-fixed-variant: '#832516'
  background: '#f7f5ef'
  on-background: '#1c1f1d'
  surface-variant: '#e1e3df'
typography:
  display-lg:
    fontFamily: Newsreader
    fontSize: 40px
    fontWeight: '500'
    lineHeight: 48px
    letterSpacing: -0.02em
  display-lg-mobile:
    fontFamily: Newsreader
    fontSize: 32px
    fontWeight: '500'
    lineHeight: 40px
    letterSpacing: -0.02em
  headline-lg:
    fontFamily: Newsreader
    fontSize: 32px
    fontWeight: '500'
    lineHeight: 40px
    letterSpacing: -0.015em
  headline-md:
    fontFamily: Newsreader
    fontSize: 24px
    fontWeight: '500'
    lineHeight: 32px
    letterSpacing: -0.01em
  headline-sm:
    fontFamily: Newsreader
    fontSize: 20px
    fontWeight: '500'
    lineHeight: 28px
  title-lg:
    fontFamily: Manrope
    fontSize: 18px
    fontWeight: '600'
    lineHeight: 26px
  title-md:
    fontFamily: Manrope
    fontSize: 16px
    fontWeight: '600'
    lineHeight: 24px
  body-lg:
    fontFamily: Manrope
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 24px
  body-md:
    fontFamily: Manrope
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 20px
  body-sm:
    fontFamily: Manrope
    fontSize: 13px
    fontWeight: '400'
    lineHeight: 18px
  label-lg:
    fontFamily: Manrope
    fontSize: 14px
    fontWeight: '600'
    lineHeight: 20px
    letterSpacing: 0.01em
  label-md:
    fontFamily: Manrope
    fontSize: 12px
    fontWeight: '600'
    lineHeight: 16px
    letterSpacing: 0.02em
  label-sm:
    fontFamily: Manrope
    fontSize: 11px
    fontWeight: '600'
    lineHeight: 14px
    letterSpacing: 0.03em
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  gutter: 1.5rem
  margin: 2rem
  space-xs: 0.25rem
  space-sm: 0.5rem
  space-md: 1rem
  space-lg: 1.5rem
  space-xl: 2rem
---

> Token values were aligned with the brand in `context.md` on 5 Dec 2026 (ivory surface, charcoal text, mist borders, dark brass text, brick for errors and overdue). Font stacks in the screens add `system-ui, sans-serif` after Manrope and `Georgia, serif` after Newsreader. `primary` (`#013625`) is kept as the darker hover and active shade of forest `#1E4D3A` (`primary-container`).

## Brand & Style

This design system is built for residential society managing committees in Bengaluru, India—treasurers, secretaries, presidents, and facility managers who oversee shared finances, vendor contracts, maintenance schedules, and resident communications.

The interface must evoke **calm authority, civic stewardship, and financial transparency**. Every screen should feel like a well-kept ledger: formal, warm, and unhurried.

The visual language is a **flat, editorial-inspired minimalism**:
- **No gradients, no glassmorphism, and no decorative illustrations.** Visual interest comes strictly from disciplined typography, generous whitespace, and crisp structural alignment.
- **Tactile clarity:** Surfaces are defined by subtle tonal shifts between warm ivory paper and pure white cards, separated by hairline borders.
- **Upright formality:** All typography—both editorial headings and operational UI—remains strictly upright with zero italicization.

## Colors

The palette pairs institutional stability with warm, residential approachability.

- **Primary — Forest Green (`#1E4D3A`):** Used for primary navigation, primary action buttons, active states, and approved status indicators.
- **Secondary — Brass (`#B8934A`):** Used for savings highlights, key financial callouts, and pending status outlines. When rendering brass text on the Ivory (`#F7F5EF`) page background, always use **Dark Brass (`#8A6420`)** to meet WCAG AA contrast requirements.
- **Tertiary — Brick (`#A23B2A`):** Reserved exclusively for overdue balances, destructive actions, and validation errors. Never use Brick for decorative accents.
- **Neutral — Charcoal (`#1C1F1D`):** Primary text color for headings, body copy, and tabular data.
- **Surfaces & Borders:**
  - **Page Background — Ivory (`#F7F5EF`):** The default canvas for all views.
  - **Cards & Elevated Surfaces — Pure White (`#FFFFFF`):** Used for content cards, modals, and data table containers.
  - **Borders, Table Stripes & Subtle Fills — Mist (`#E4E8E1`):** Used for 1px structural borders, alternating table row fills, dividers, and draft status chips.

## Typography

The typographic hierarchy pairs **Newsreader** for formal headings and large financial figures with **Manrope** for all body copy, tables, and interface controls.

- **Strict Upright Rule:** Neither Newsreader nor Manrope may ever use italic styling (`font-style: normal` everywhere).
- **Numerical & Regional Formatting:**
  - Always apply `font-variant-numeric: tabular-nums` to financial figures, invoice numbers, and table columns so digits align cleanly.
  - Format all currency in the Indian numbering system with the Rupee symbol (e.g., `₹4,25,000`).
  - Format all dates in `DD MMM YYYY` format (e.g., `12 Dec 2026`).
- **Responsive Scaling:** `display-lg` (40px) scales down to `display-lg-mobile` (32px) on mobile viewports to preserve readability without crowding small screens.

## Layout & Spacing

The design system uses a **12-column fluid grid** on desktop (`>= 1024px`) with `24px` (`1.5rem`) gutters and `32px` (`2rem`) outer canvas margins. Generous whitespace is mandatory—cards and tables should never feel cramped.

- **Tablet (`768px – 1023px`):** Collapses to an 8-column fluid grid with `20px` gutters and `24px` outer margins. Multi-column summary cards reflow into 2-column rows.
- **Mobile (`< 768px`):** Collapses to a 4-column fluid grid with `16px` gutters and `16px` outer margins. Side-by-side panels stack vertically, and wide data tables scroll horizontally within their card container.
- **Table Density:** Dense financial and resident tables must maintain an airy **48px minimum row height** with `16px` horizontal cell padding.

## Elevation & Depth

This design system relies on **low-contrast outlines and tonal surface separation** rather than shadows or blurs.

- **Zero Shadows, Zero Blurs:** Drop shadows, ambient shadows, and backdrop blurs are prohibited.
- **Surface Hierarchy:** Depth is communicated by placing **Pure White (`#FFFFFF`)** cards and table containers on top of the **Ivory (`#F7F5EF`)** page background.
- **Structural Borders:** Every card, input field, and table container is bounded by a crisp `1px solid #E4E8E1` (Mist) border.

## Shapes

The design system uses a **Rounded (`8px` / `0.5rem`)** corner radius as its universal baseline across cards, buttons, input fields, and table containers.

- **Status Chips & Badges:** Use `4px` (`0.25rem`) or pill-shaped (`9999px`) corners depending on context, keeping them visually distinct from rectangular cards and inputs.
- **Checkboxes:** Use `4px` (`0.25rem`) corners to maintain crisp alignment with adjacent `14px` body text.

## Components

### Buttons
- **Primary Button:** Solid Forest Green (`#1E4D3A`) fill, Pure White (`#FFFFFF`) text, `8px` corner radius, `12px 20px` padding, `Manrope` `14px` SemiBold.
- **Secondary Button:** Pure White (`#FFFFFF`) fill, `1px solid #E4E8E1` (Mist) border, Charcoal (`#1C1F1D`) text, `8px` corner radius.
- **Destructive Button:** Solid Brick (`#A23B2A`) fill, Pure White (`#FFFFFF`) text, `8px` corner radius.

### Status Chips
Every status chip must include a clear text label (and optionally a leading `14px` icon) so status is never communicated by color alone:
- **Approved:** Forest Green (`#1E4D3A`) fill with Pure White (`#FFFFFF`) text.
- **Pending:** Transparent or Pure White (`#FFFFFF`) fill with `1px solid #B8934A` (Brass) border and Dark Brass (`#8A6420`) text.
- **Overdue:** Brick (`#A23B2A`) fill with Pure White (`#FFFFFF`) text.
- **Draft:** Mist (`#E4E8E1`) fill with Charcoal (`#1C1F1D`) text.

### Cards
- Pure White (`#FFFFFF`) background, `1px solid #E4E8E1` (Mist) border, `8px` corner radius, and `24px` (`space-lg`) internal padding.
- Key financial summary cards pair a `Manrope` `12px` uppercase label with a `Newsreader` `32px` figure (e.g., `₹4,25,000`) and a Dark Brass (`#8A6420`) savings highlight when applicable.

### Data Tables
- Contained within a Pure White (`#FFFFFF`) card with `1px solid #E4E8E1` (Mist) border and `8px` corner radius.
- **Row Height:** Minimum `48px` for all body rows to keep dense ledgers airy and scannable.
- **Zebra Striping:** Optional subtle alternating row fill using Mist (`#E4E8E1`) at 35% opacity, or clean `1px solid #E4E8E1` horizontal dividers.
- **Alignment:** Left-align text and dates (`12 Dec 2026`); right-align all currency values (`₹4,25,000`) with `tabular-nums`.

### Input Fields, Checkboxes & Radio Buttons
- **Inputs:** Pure White (`#FFFFFF`) fill, `1px solid #E4E8E1` border, `8px` corner radius, `44px` height, `12px` horizontal padding. Focus state uses a `1.5px solid #1E4D3A` border. Error state uses `1.5px solid #A23B2A` with a Brick (`#A23B2A`) helper message below.
- **Checkboxes & Radios:** `18px` size, `1px solid #E4E8E1` border when unchecked, Forest Green (`#1E4D3A`) fill with Pure White (`#FFFFFF`) indicator when selected.

### Lists
- Clean vertical stacks separated by `1px solid #E4E8E1` dividers, with `16px` (`space-md`) vertical padding per item.