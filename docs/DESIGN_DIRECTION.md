# Caputo Home design direction

"Olive and sand", picked 2026-12-26 from four clickable mock-ups and approved as
a full-app mock-up the same day. It replaces the October "Market" direction.
Every screen follows this file; `tailwind.config.js` holds the same values as
tokens.

## The idea

A warm cream page, one deep olive for everything you act on, sand for quiet
controls, and butter yellow for the one thing worth noticing. One accent across
the whole app: tabs, stores and kitchen locations no longer have a color each.
Pictures are always the recipe's own photo. Never use stock or drawn food; a
recipe with no photo gets the plain utensils icon (`RecipePhoto`).

## Color roles

| Token | Hex | Use |
|---|---|---|
| ground | `#F8F5EE` | page and sheet background |
| surface | `#FFFEFB` | cards, inputs, tab bar |
| ink, ink-2, ink-3 | see config | text, secondary text, placeholders |
| hairline | see config | dividers and card borders |
| control | `#E9DFCD` | sand: chips, secondary and round buttons |
| olive | `#5A5D40` | primary buttons, chosen chip, checks, hero cards |
| olive-dark | `#45482F` | titles, pressed olive, panels on olive |
| olive-pale | `#ECE9D8` | secondary text on olive |
| olive-tint | `#E6E6D3` | the pill behind the open tab |
| butter | `#ECD591` | counts, notices, notes, the button on an olive card |
| sage, blush | see config | recipe card colors, "coming off the list" |
| danger | `#7C3413` on `#F3D9C8` | Need, Delete, Remove, errors |

Store cards on the grocery list are tinted by store (`store-*` tokens: a tile and
an ink each). Recipe cards take turns through sand, olive, butter, blush and
sage.

## Type

- Bricolage Grotesque for titles: page title 34px/800, sub-page title 30px/800,
  section title 19px/700, always `olive-dark` with tight tracking.
- Figtree for everything else: row name 16px/600, detail 14px/400, buttons
  15px/700, chips 14px/600, tab labels 12px.
- Text never drops below 12px, and inputs stay at 16px so iOS does not zoom.

## Shape and space

- Radius: 28 hero cards and sheets, 26 store and recipe cards, 22 cards, 18
  search bar and segments, 16 inputs, full round for buttons, chips and icons.
- Screen gutter 20px, 16px between sections, 14px between cards.
- White cards carry a hairline border and no shadow. Only toasts and sheets have
  a shadow.
- Touch targets are at least 44px; main buttons are 50px tall.

## Components

`src/components/ui` holds the parts. Use them instead of restyling by hand.

- `PageHeader`: title, one line with live counts, the settings gear, one round
  sand action. `SubPageHeader` / `BackButton`: round back control on sub-pages.
- `Card`, `SectionTitle`, `Tag`, `StatRow` (figures side by side on olive).
- `Button`: olive, sand, plain, danger, and butter or dark for use on olive.
- `Pill` / `PillGroup`: filters and short choices. A long or open-ended list
  stays a `Select`.
- `Stepper`: sand minus, olive plus. On the grocery list the amount is plain text
  until it is tapped.
- `Sheet`: slides up, closes on backdrop or Escape, returns focus.
- `Toast`: dark pill above the tab bar with a butter Undo.
- `PageActionBar`: buttons pinned above the tab bar. It sets `--nav-extra` so the
  page padding and toasts clear it.

## Motion and icons

Motion only answers a tap: sheet 220ms slide, toast 200ms, check 150ms.
`prefers-reduced-motion` collapses all of it. Dragging uses MouseSensor and
TouchSensor, never PointerSensor (`src/lib/dndSensors.js`). Icons are
`lucide-react`, 19 to 21px in controls. No emoji, no icon font.
