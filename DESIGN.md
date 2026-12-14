# Design system

One page, one source of truth: `app/globals.css`.

## Tokens

Semantic only. Components never name a palette colour.

| Token | Use |
| --- | --- |
| `canvas` | page background |
| `surface` | cards, inputs, popovers |
| `raised` | hover, inset rows, code |
| `ink` / `muted` / `faint` | primary / supporting / metadata text |
| `line` / `line-strong` | dividers, borders, input outlines |
| `accent` / `accent-soft` / `accent-line` | one accent, used sparingly |
| `ok` / `warn` / `danger` | status only, never decoration |

Dark and light are two blocks of the same tokens. There is no per-theme
component code.

## Type

Six roles, defined as `.t-*` classes:

- `.t-display` — home page only
- `.t-title` — page and lesson titles
- `.t-heading` — section headings, card titles
- `.t-body` — prose
- `.t-small` — descriptions, metadata
- `.t-label` — the only uppercase-ish micro label (11px)

No `tracking-widest`, no 9–10px uppercase eyebrows, no more than one accent per
screen.

## Layout

- `.container-page` (44rem) for reading and forms.
- `.container-wide` (72rem) for the lesson shell with its sidebar.
- Spacing follows the Tailwind scale; sections use `mt-6` / `mt-8` / `mt-10`.

## Components (`src/ui/components`)

`Button` (primary, secondary, ghost, danger; sm/md/lg/icon), `Badge` (neutral,
accent, ok, warn, danger), `Card`, `Progress`, `Field` + `Textarea`, `Segmented`,
`PageHeader`, `EmptyState`, `StatusBadge`.

Rules:

- New UI uses these primitives, not raw `border-zinc-*` classes.
- Status is a dot plus a word, not a coloured block.
- Icons are functional or absent; no decorative icon walls.
- No images in chrome: the lesson header is type, not a stock photo.

## Copy

- Labels, not sentences: "Start", "Continue", "Submit", "Final quiz".
- One line of helper text maximum.
- Empty states say what to do next, in one clause.
