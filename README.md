# @betterone/ui

The **Gaga DS** design system as a React component library — built so people *and* AI agents
can use it correctly.

- **Source of truth:** [Gaga_DS in Figma](https://www.figma.com/design/6LZ8qUS1taVJUP5x5q3KMk/Gaga_DS).
  Colors, type, spacing, radius, shadows and control sizes come from its variables.
- **Stack:** React 19 · TypeScript · Tailwind CSS v4 · shadcn/ui (restyled) · Radix · Storybook.
- **Dark by default**, light on demand. Fonts (Inter, Geist, JetBrains Mono) ship inside the package.
- **Figma ↔ code:** every Figma component has a Code Connect template, so Dev Mode shows the real code.
- **For agents:** [`CLAUDE.md`](./CLAUDE.md) (and the same text in [`AGENTS.md`](./AGENTS.md)) explains
  the rules, tokens, props and when to use which component. Both ship inside the package.

## Install

```bash
npm install github:abdulathul/Agent-Ready-DS-with-Claude
```

```tsx
import "@betterone/ui/styles.css";
import { Button, ThemeProvider, Toaster } from "@betterone/ui";
import { Icon } from "@betterone/ui/icons";

export function App() {
  return (
    <ThemeProvider defaultTheme="dark">
      <Button leadingIcon={<Icon name="plus" />}>New sale</Button>
      <Toaster />
    </ThemeProvider>
  );
}
```

Apps that already use Tailwind v4 can import `@betterone/ui/theme.css` instead — see CLAUDE.md §1.

## What's inside (v0.1)

| Group | Components |
|---|---|
| Actions | Button, IconButton |
| Forms | Field, Input, Textarea, Label, Select, Checkbox, Switch, SwitchField, RadioGroup |
| Feedback | Alert, Toaster/toast, Skeleton, Spinner, Progress, Tooltip, Badge |
| Overlays & menus | Dialog, AlertDialog, Sheet, Popover, DropdownMenu, Command |
| Layout & navigation | Card, Tabs, Table, Accordion, Breadcrumb, Pagination, Sidebar, Avatar, Separator |
| Foundations | ThemeProvider, 54 curated Phosphor icons, tokens as Tailwind utilities |

Product components (POS, Inventory, Store, Chat) will come later as `@betterone/product`.

## Working on it

```bash
pnpm install
pnpm storybook        # the catalog, http://localhost:6006 (theme switch in the toolbar)
pnpm check            # tokens, docs, types, lint, tests (with accessibility checks), Code Connect
pnpm build            # dist/
pnpm example:dashboard  # example app: Inventory at /, Shwe Mart store at /store, http://localhost:5180
```

| Path | What |
|---|---|
| `tokens/figma-variables.json` | Snapshot of the Figma variables and styles |
| `scripts/build-tokens.ts` | Turns the snapshot into `src/styles/generated/*.css` |
| `src/components/<name>/` | Component, stories, tests, Code Connect template |
| `src/icons/` | Curated icon set (`<Icon name="…" />`) |
| `examples/inventory-dashboard/` | Example app built only from library components: Inventory back office at `/`, Shwe Mart store at `/store` (`src/store/`) |
| `wrangler.jsonc` | Cloudflare Worker `storehome` that serves the example app |
| `docs/` | Figma audit/fixes, theme mapping table, comparison screenshots |
| `PLAN.md` | The build plan and decisions |

## Publishing Code Connect (owner only)

Code Connect templates are validated locally (`pnpm figma:parse`). To show them in Figma Dev Mode,
the owner runs, with their own Figma access token:

```bash
npx figma connect publish
```

## Still to do

- **Tanker** (brand display font) isn't bundled yet; `font-display` falls back to Geist until the
  font files are added to `src/fonts/tanker/`.
