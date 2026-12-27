<!-- GENERATED from CLAUDE.md by scripts/sync-agent-docs.ts — edit CLAUDE.md, then run pnpm docs:agents. -->
# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

# @betterone/ui — instructions for agents

This repository is the code version of the **Gaga DS** Figma design system
(https://www.figma.com/design/6LZ8qUS1taVJUP5x5q3KMk/Gaga_DS). It is a React component library
built with Vite, React, TypeScript, Tailwind CSS v4 and shadcn/ui (restyled to Gaga DS tokens),
catalogued in Storybook. Every component is linked to its Figma component with Code Connect.

Read this file before building any UI with this library, and before changing the library itself.
`PLAN.md` holds the build plan and the decisions behind it.

> Status: first release (v0.1). The **Component catalog** below lists every component that exists.
> If a component is not listed, do not import it — it does not exist yet. Product components
> (POS, Inventory, Store, Chat) will live in a separate package, `@betterone/product`.

---

## 1. Using the library in an app

```bash
npm install github:abdulathul/Agent-Ready-DS-with-Claude   # builds itself on install
```

```tsx
// once, at the app root
import "@betterone/ui/styles.css";                 // tokens, components' styles, bundled fonts
import { ThemeProvider, Toaster, TooltipProvider } from "@betterone/ui";

<ThemeProvider defaultTheme="dark">
  <TooltipProvider>{/* app */}</TooltipProvider>
  <Toaster />
</ThemeProvider>;

// anywhere
import { Button, Field, Input, toast } from "@betterone/ui";
import { Icon } from "@betterone/ui/icons";
```

**App already runs Tailwind v4?** Don't import `styles.css`; in the app's CSS do:

```css
@import "tailwindcss";
@import "@betterone/ui/theme.css";                 /* Gaga DS tokens + theme + fonts */
@source "../node_modules/@betterone/ui/dist";       /* so Tailwind sees the components' classes */
```

Then the app's own markup can use the same utilities (`bg-card`, `type-heading-h2`, `h-control-md` …).

### Hard rules (do not break these)
1. **Use library components first.** Before writing any button, input, dialog, menu, card, etc.,
   check the catalog below. Never re-create a component that exists here.
2. **No hard-coded design values.** No hex/rgb colors, no px font sizes, no arbitrary spacing or
   radius (`p-[13px]`, `text-[#333]`, `rounded-[7px]`). Use token utilities only (section 3).
3. **Use semantic color pairs.** A surface and its text always come as a pair:
   `bg-primary text-primary-foreground`, `bg-card text-card-foreground`,
   `bg-destructive-muted text-destructive` … Never put `text-foreground` on a colored fill.
4. **Both themes must work.** The default theme is **dark**. Light is `data-theme="light"`.
   Never write colors that only work in one theme; never use `dark:` to swap raw colors —
   semantic tokens already switch.
5. **Icons come from the curated set** (`@betterone/ui/icons`, Phosphor Regular). Only reach for
   another Phosphor icon if none of the curated 54 fits, and say so.
6. **Accessibility:** icon-only buttons need `aria-label`; every input needs a `Label`/`Field`;
   don't remove focus rings; keep touch targets ≥ 44px on touch layouts (the size tokens do this).

---

## 2. Props: how Figma maps to React

Figma component properties become React props by one fixed rule:

| Figma | React | Example |
|---|---|---|
| Variant property name | camelCase prop | `Variant` → `variant`, `Size` → `size` |
| Variant values | lowercase string | `Variant=Destructive` → `variant="destructive"` |
| `Size` | `"sm" \| "md" \| "lg"`, default `"md"` | `Size=lg` → `size="lg"` |
| Boolean variant (`true/false`) | boolean prop | `Checked=true` → `checked` |
| `State=Hover/Focus` | **not a prop** (CSS states) | — |
| `State=Disabled` | `disabled` | — |
| Text property (`Label`, `Text`) | `children` (or named prop if not the main content) | `Label` → `children` |
| `Show X` boolean + `X` instance swap | one optional `x?: ReactNode` prop; shown when provided | `Show leading icon` + `Leading icon` → `leadingIcon={<Icon name="plus" />}` |

When a Figma frame is given to you, read the Code Connect snippet (Figma MCP `get_design_context`
returns it) — it shows the exact import and props to use.

---

## 3. Tokens

Source of truth: Figma variables → `tokens/figma-variables.json` (snapshot) →
`src/styles/tokens.css` (generated — **never edit by hand**; run `pnpm tokens`).

- **Colors** (Tailwind utilities `bg-*`, `text-*`, `border-*`, `ring-*`):
  `background foreground card card-foreground popover popover-foreground primary primary-foreground
  primary-hover secondary secondary-foreground muted muted-foreground accent accent-foreground
  destructive destructive-foreground destructive-muted success success-foreground success-muted
  warning warning-foreground warning-muted warning-muted-foreground info info-foreground info-muted
  border input ring overlay chart-1…chart-5 sidebar sidebar-foreground sidebar-primary
  sidebar-primary-foreground sidebar-accent sidebar-accent-foreground sidebar-border sidebar-ring`
- **Spacing:** Tailwind's default 4px scale (`p-2` = 8px, `gap-4` = 16px), matching Figma `spacing/*`.
- **Radius:** `rounded-sm` 6 · `rounded-md` 8 · `rounded-lg` 10 · `rounded-xl` 14 · `rounded-2xl` 18 ·
  `rounded-3xl` 22 · `rounded-4xl` 26 · `rounded-full`.
- **Only Gaga DS colors exist.** Tailwind's default palette is removed, so `bg-blue-500`,
  `text-gray-600` etc. produce nothing. Extra colors beyond shadcn: `primary-hover`, `link`,
  `success*`, `warning*`, `info*`, `*-muted`, `overlay`, `destructive-foreground`.
- **Text styles:** one class per Figma text style — use these instead of combining size/weight classes:
  `type-heading-h1…h4`, `type-body-large`, `type-body-default`, `type-body-default-medium`,
  `type-body-small`, `type-label-medium`, `type-label-semibold`, `type-caption-default`,
  `type-caption-regular`, `type-code-default`, `type-brand-large`, `type-brand-default`.
- **Fonts:** `font-sans` (Inter, body), `font-heading` (Geist), `font-display` (Tanker, brand only —
  falls back to Geist until the Tanker files are added), `font-mono` (JetBrains Mono).
  Sizes `text-xs`…`text-6xl` carry their line heights.
- **Control sizes:** `h-control-sm|md|lg` (also `size-`, `min-h-`) — 40/44/48px on touch layouts,
  32/36/40px from 1024px up. `min-h-touch-target` = 44px.
- **Icon sizes:** `size-icon-xs|sm|md|lg` = 12/16/20/24px.
- **Shadows:** `shadow-xs` … `shadow-2xl`. **Z-index:** `z-dropdown`, `z-modal`, `z-popover`, `z-toast` …
- **Shared recipes:** `src/lib/styles.ts` (`focusRing`, `fieldControl`, `popoverPanel`, `menuItem`) — reuse them in new components so everything matches.
- **Generated files:** `src/styles/generated/tokens.css` and `theme.css` come from
  `tokens/figma-variables.json` via `pnpm tokens`. `cn()` (from `@betterone/ui`) knows `type-*` and `z-*`.

---

## 4. Component catalog

| Component | Import | Figma | Use for | Don't use for | Status |
|---|---|---|---|---|---|
| `Button` | `@betterone/ui` | [Atoms/Button](https://www.figma.com/design/6LZ8qUS1taVJUP5x5q3KMk/Gaga_DS?node-id=8-434) | Actions. `variant`: default (one main action per view), secondary, outline (neutral/Cancel), ghost (dense UI), destructive, link. `size` sm/md/lg. `leadingIcon`/`trailingIcon`. `asChild` + `<a>` for navigation | Icon-only actions (use IconButton) | ✅ built |
| `IconButton` | `@betterone/ui` | [Atoms/Icon Button](https://www.figma.com/design/6LZ8qUS1taVJUP5x5q3KMk/Gaga_DS?node-id=8-579) | Square icon-only action in toolbars/rows. **`aria-label` required.** Same variants minus link | Actions that need words | ✅ built |
| `Icon` | `@betterone/ui/icons` | [Iconography](https://www.figma.com/design/6LZ8qUS1taVJUP5x5q3KMk/Gaga_DS?node-id=4-126) | The 54 curated Phosphor icons: `<Icon name="plus" size="sm" />`. `name` is type-checked | Icons outside the set (ask first) | ✅ built |
| `ThemeProvider`, `useTheme` | `@betterone/ui` | — | Wrap the app once; `defaultTheme="dark"` | — | ✅ built |
| `Field` | `@betterone/ui` | [Molecules/Field](https://www.figma.com/design/6LZ8qUS1taVJUP5x5q3KMk/Gaga_DS?node-id=9-110) | Wrap **every** form control: `label`, `hint`, `error`, `disabled`, `required`; wires ids and aria for you | Settings toggles (SwitchField) | ✅ built |
| `Input` | `@betterone/ui` | [Atoms/Input](https://www.figma.com/design/6LZ8qUS1taVJUP5x5q3KMk/Gaga_DS?node-id=9-26) | Short free text. Error = `aria-invalid` (Field sets it) | Multi-line (Textarea), fixed options (Select) | ✅ built |
| `Textarea` | `@betterone/ui` | [Atoms/Textarea](https://www.figma.com/design/6LZ8qUS1taVJUP5x5q3KMk/Gaga_DS?node-id=9-76) | Notes, comments, descriptions | Single values | ✅ built |
| `Label` | `@betterone/ui` | [Atoms/Label](https://www.figma.com/design/6LZ8qUS1taVJUP5x5q3KMk/Gaga_DS?node-id=9-90) | Naming one control (`htmlFor`) when not using Field | Headings, body text | ✅ built |
| `Select` (+ `SelectTrigger`, `SelectValue`, `SelectContent`, `SelectItem`, `SelectGroup`, `SelectLabel`, `SelectSeparator`) | `@betterone/ui` | [Atoms/Select](https://www.figma.com/design/6LZ8qUS1taVJUP5x5q3KMk/Gaga_DS?node-id=9-59) | Pick one of 5–15 known values | < 5 options (RadioGroup), actions (DropdownMenu) | ✅ built |
| `Checkbox` | `@betterone/ui` | [Atoms/Checkbox](https://www.figma.com/design/6LZ8qUS1taVJUP5x5q3KMk/Gaga_DS?node-id=9-247) | Independent options in submitted forms; `checked="indeterminate"` for select-all | Instant on/off (Switch), one-of-many (RadioGroup) | ✅ built |
| `Switch` | `@betterone/ui` | [Atoms/Switch](https://www.figma.com/design/6LZ8qUS1taVJUP5x5q3KMk/Gaga_DS?node-id=9-219) | On/off that applies immediately. Needs a label | Choices that need Save (Checkbox) | ✅ built |
| `SwitchField` | `@betterone/ui` | [Molecules/Switch Field](https://www.figma.com/design/6LZ8qUS1taVJUP5x5q3KMk/Gaga_DS?node-id=9-261) | Settings row: `title`, `description` + switch | — | ✅ built |
| `RadioGroup`, `RadioGroupItem` | `@betterone/ui` | [Molecules/Radio Group](https://www.figma.com/design/6LZ8qUS1taVJUP5x5q3KMk/Gaga_DS?node-id=166-2043) | One of 2–5 visible options; item takes `label` | Many options (Select) | ✅ built |
| `Badge` | `@betterone/ui` | [Atoms/Badge](https://www.figma.com/design/6LZ8qUS1taVJUP5x5q3KMk/Gaga_DS?node-id=9-156) | Short status: `variant` default/secondary/outline/destructive/success/warning/info, optional `icon` | Filters (Chip), counts in nav | ✅ built |
| `Alert` | `@betterone/ui` | [Molecules/Alert](https://www.figma.com/design/6LZ8qUS1taVJUP5x5q3KMk/Gaga_DS?node-id=11-260) | Inline condition message: `variant` default/destructive/success/warning/info, `title`, `description` | Transient confirmations (toast) | ✅ built |
| `Toaster` + `toast` | `@betterone/ui` | [Molecules/Toast](https://www.figma.com/design/6LZ8qUS1taVJUP5x5q3KMk/Gaga_DS?node-id=11-276) | Render `<Toaster />` once at the root; then `toast.success/error/info(message, { action })` after actions | Errors the user must fix (Alert, Field error) | ✅ built |
| `Skeleton` | `@betterone/ui` | [Atoms/Skeleton](https://www.figma.com/design/6LZ8qUS1taVJUP5x5q3KMk/Gaga_DS?node-id=15-59) | Loading placeholders: `shape` line/line-short/circle/rectangle; size with w-/h- | Actions in progress (Spinner) | ✅ built |
| `Spinner` | `@betterone/ui` | [Atoms/Spinner](https://www.figma.com/design/6LZ8qUS1taVJUP5x5q3KMk/Gaga_DS?node-id=148-9) | Action in progress; `size` sm/md/lg; inherits text color (e.g. inside a Button) | Known % (Progress), content loading (Skeleton) | ✅ built |
| `Progress` | `@betterone/ui` | [Atoms/Progress](https://www.figma.com/design/6LZ8qUS1taVJUP5x5q3KMk/Gaga_DS?node-id=13-24) | Known percentage, `value` 0–100 (turns success at 100); needs `aria-label` | Unknown duration (Spinner) | ✅ built |
| `Tooltip` | `@betterone/ui` | [Atoms/Tooltip](https://www.figma.com/design/6LZ8qUS1taVJUP5x5q3KMk/Gaga_DS?node-id=14-590) | Plain-text hint on hover/focus: `<Tooltip content="…"><Button/></Tooltip>` | Essential info, interactive content (Popover) | ✅ built |
| `Dialog` (+ `DialogTrigger`, `DialogContent`, `DialogHeader`, `DialogTitle`, `DialogDescription`, `DialogFooter`, `DialogClose`) | `@betterone/ui` | [Organisms/Dialog](https://www.figma.com/design/6LZ8qUS1taVJUP5x5q3KMk/Gaga_DS?node-id=11-108) | Modal task or decision; always include `DialogTitle`. Destructive confirm → `<Button variant="destructive">` | Confirming irreversible actions (AlertDialog), side panels (Sheet) | ✅ built |
| `AlertDialog` (+ `…Trigger`, `…Content`, `…Header`, `…Title`, `…Description`, `…Footer`, `…Action`, `…Cancel`) | `@betterone/ui` | [Organisms/Alert Dialog](https://www.figma.com/design/6LZ8qUS1taVJUP5x5q3KMk/Gaga_DS?node-id=127-87) | "Delete this product?" — must choose; `AlertDialogAction variant="destructive"` | Forms and tasks (Dialog) | ✅ built |
| `Sheet` (+ `SheetTrigger`, `SheetContent side`, `SheetHeader`, `SheetTitle`, `SheetDescription`, `SheetFooter`, `SheetClose`) | `@betterone/ui` | [Organisms/Sheet](https://www.figma.com/design/6LZ8qUS1taVJUP5x5q3KMk/Gaga_DS?node-id=11-109) | Side panel for secondary tasks (edit item), `side` right/left/top/bottom | Short decisions (Dialog) | ✅ built |
| `Popover` (+ `PopoverTrigger`, `PopoverContent`, `PopoverTitle`, `PopoverDescription`) | `@betterone/ui` | [Molecules/Popover](https://www.figma.com/design/6LZ8qUS1taVJUP5x5q3KMk/Gaga_DS?node-id=14-591) | Small interactive panel anchored to a trigger | Plain hints (Tooltip), action lists (DropdownMenu) | ✅ built |
| `DropdownMenu` (+ `…Trigger`, `…Content`, `…Item` with `icon`/`shortcut`/`variant`, `…Label`, `…Separator`, `…CheckboxItem`, `…Group`) | `@betterone/ui` | [Molecules/Dropdown Menu](https://www.figma.com/design/6LZ8qUS1taVJUP5x5q3KMk/Gaga_DS?node-id=11-191) | Actions from a button ("More", row actions) | Choosing a form value (Select) | ✅ built |
| `Command`, `CommandDialog` (+ `CommandInput`, `CommandList`, `CommandEmpty`, `CommandGroup`, `CommandItem` with `icon`/`shortcut`, `CommandSeparator`) | `@betterone/ui` | [Organisms/Command](https://www.figma.com/design/6LZ8qUS1taVJUP5x5q3KMk/Gaga_DS?node-id=15-92) | Searchable ⌘K palette | Simple lists (DropdownMenu) | ✅ built |
| `Card` (+ `CardHeader`, `CardTitle`, `CardDescription`, `CardContent`, `CardFooter`) | `@betterone/ui` | [Molecules/Card](https://www.figma.com/design/6LZ8qUS1taVJUP5x5q3KMk/Gaga_DS?node-id=9-161) | Group related content + actions (dashboard panels, settings sections) | Page layout columns, single metrics (KPI Card, later) | ✅ built |
| `Tabs` (+ `TabsList`, `TabsTrigger`, `TabsContent`) | `@betterone/ui` | [Molecules/Tabs](https://www.figma.com/design/6LZ8qUS1taVJUP5x5q3KMk/Gaga_DS?node-id=10-36) | Switch views of the same page | Page navigation (Sidebar, Breadcrumb) | ✅ built |
| `Table` (+ `TableHeader`, `TableBody`, `TableFooter`, `TableRow`, `TableHead`, `TableCell`, `TableCaption`) | `@betterone/ui` | [Molecules/Table](https://www.figma.com/design/6LZ8qUS1taVJUP5x5q3KMk/Gaga_DS?node-id=127-197) | Tabular data; selected row = `data-state="selected"`; right-align numbers | Layout grids | ✅ built |
| `Accordion` (+ `AccordionItem`, `AccordionTrigger`, `AccordionContent`) | `@betterone/ui` | [Molecules/Accordion](https://www.figma.com/design/6LZ8qUS1taVJUP5x5q3KMk/Gaga_DS?node-id=15-24) | FAQs, long settings | Content users always need | ✅ built |
| `Breadcrumb` (+ `BreadcrumbList`, `BreadcrumbItem`, `BreadcrumbLink`, `BreadcrumbPage`, `BreadcrumbSeparator`, `BreadcrumbEllipsis`) | `@betterone/ui` | [Molecules/Breadcrumb](https://www.figma.com/design/6LZ8qUS1taVJUP5x5q3KMk/Gaga_DS?node-id=12-73) | Show location in the hierarchy | Primary navigation | ✅ built |
| `Pagination` (+ `PaginationContent`, `PaginationItem`, `PaginationLink isActive`, `PaginationPrevious`, `PaginationNext`, `PaginationEllipsis`) | `@betterone/ui` | [Molecules/Pagination](https://www.figma.com/design/6LZ8qUS1taVJUP5x5q3KMk/Gaga_DS?node-id=14-551) | Pages of a long list/table | Infinite feeds | ✅ built |
| `Sidebar` (+ `SidebarHeader`, `SidebarGroup`, `SidebarGroupLabel`, `SidebarMenu`, `SidebarMenuItem`, `SidebarMenuButton icon/active/count/asChild`, `SidebarFooter`) | `@betterone/ui` | [Organisms/Sidebar](https://www.figma.com/design/6LZ8qUS1taVJUP5x5q3KMk/Gaga_DS?node-id=12-23) | App's main navigation; on small screens put it in `<Sheet side="left">` | In-page sections (Tabs) | ✅ built |
| `Avatar` | `@betterone/ui` | [Atoms/Avatar](https://www.figma.com/design/6LZ8qUS1taVJUP5x5q3KMk/Gaga_DS?node-id=13-8) | Person picture or `initials`; `size` sm/md/lg; `alt` required | Logos, product images | ✅ built |
| `Separator` | `@betterone/ui` | [Atoms/Separator](https://www.figma.com/design/6LZ8qUS1taVJUP5x5q3KMk/Gaga_DS?node-id=11-190) | Thin divider, horizontal or vertical | Spacing (use gap) | ✅ built |

---

## 5. Working on the library itself

```bash
pnpm install
pnpm storybook     # catalog at http://localhost:6006
pnpm test          # Vitest (jsdom): src/**/*.test.tsx and examples/**/*.test.tsx, with axe checks
pnpm typecheck && pnpm lint
pnpm build         # dist/
pnpm tokens        # regenerate generated CSS from tokens/figma-variables.json
pnpm docs:agents   # regenerate AGENTS.md from this file (run after editing CLAUDE.md)
pnpm check        # everything CI runs (CI also runs pnpm build, build-storybook and checks dist/ is unchanged)

pnpm vitest run src/components/button                 # one folder or file
pnpm vitest run examples/inventory-dashboard/src/store -t "Checkout"   # tests whose name matches
```

- **`dist/` is committed** (apps install straight from GitHub). CI fails with `git diff --exit-code -- dist`
  if `src/` changed without `pnpm build`. Example apps are not part of `dist/`.
- Test setup lives in `src/test/setup.ts` (jest-dom, vitest-axe matchers, jsdom stubs for Radix).
  Stories are not run as tests; `.storybook/preview.tsx` switches `data-theme` for light/dark.
- **Theme Playground** (Storybook → Layout & Navigation → Playground, code in `src/stories/playground/`):
  pick style, accent, base, radius, density and font, then copy CSS that overrides the tokens. Paste it
  after `styles.css`/`theme.css` in the app. Default values are read from `tokens/figma-variables.json`;
  options live in `theme.ts`, and its test checks every accent × base for WCAG AA. Storybook only, not exported.
- When an open `Dialog`/`Sheet` hides the page from assistive tech, query behind it with
  `{ hidden: true }`. `IconButton asChild` slots the *icon*, so it can't wrap a link — use
  `Button asChild` with `size-control-md px-0` for icon-only links.

### Adding or changing a component — checklist
1. Start from the shadcn/ui source for that component (copy it from ui.shadcn.com — **don't run the
   shadcn CLI**, it rewrites the stylesheet), then restyle it with tokens and the recipes in
   `src/lib/styles.ts`. Read the Figma component's spec first (Figma MCP) and match it exactly.
2. Props follow section 2 exactly; read the Figma component's properties first (Figma MCP).
3. Folder `src/components/<name>/` with `<Name>.tsx`, `<Name>.stories.tsx`
   (every variant × size × state, light and dark — copy the `AllVariants`/`LightAndDark` pattern
   from Button), `<Name>.test.tsx` (behaviour + axe), `<Name>.figma.ts` (Code Connect **v2 template**,
   `figma.code` tagged template — not `.figma.tsx`/`figma.connect`; map every Figma property,
   resolve nested icons with `getInstanceSwap(...).executeTemplate()`), `index.ts`;
   export from `src/index.ts`. Run `pnpm figma:parse` to validate.
4. JSDoc on the component (copy the Figma description) and on every prop.
5. Add a row to the catalog, run `pnpm docs:agents`, then `pnpm check` must pass.
6. `pnpm build` and commit `dist/` with the change (apps install the committed build from GitHub).

### When Figma tokens change
1. Re-export the variables, text styles and effect styles from Figma (Figma MCP, read-only) into
   `tokens/figma-variables.json`, keeping its format (see `source.format` in the file).
2. `pnpm tokens` to regenerate the CSS, then look at Storybook in light and dark.
3. `pnpm check`, commit with a message that lists what changed.

### Example app (`examples/inventory-dashboard`)
One app with full screens built from the Figma file using only this library — the reference for
composing it, and the seed of `@betterone/product`. Not published in the package. It holds the
Inventory back office at `/` and the Shwe Mart store at `/store` (store code in `src/store/`).

```bash
pnpm example:dashboard         # http://localhost:5180 (Inventory at /, Store at /store)
pnpm example:dashboard:build   # examples/inventory-dashboard/dist
pnpm deploy                    # wrangler deploy (Cloudflare Worker "storehome", see wrangler.jsonc)
```

- The app imports `@betterone/ui` by name; the alias points at `src/` (its `vite.config.ts`,
  the root `tsconfig.json` paths, and `test.alias` in the root `vite.config.ts`), so library edits
  show up live. Its `src/index.css` scans `src/components` etc. the way a consuming app would.
- `examples/shared/catalog.ts` is the one product/stock source Inventory and Store read (one
  `stockStatus` rule); `examples/shared/links.ts` holds every address that links the two sections
  (`STORE_URL`, `storeProductUrl`, `isStorePath` …) — never hard-code `/store…` paths.
  `examples/shared/catalog.test.ts` fails if the sections stop agreeing.
- Routing is by `window.location.pathname` in `App.tsx` with plain `<a href>` links (Vite in dev and
  Cloudflare's single-page-app mode serve `index.html` for every path). Inventory: `/`,
  `/items?item=SKU`, `/orders`, `/orders/checkout` (POS steps use `history.pushState`), `/website`.
  Store (`src/store/StoreApp.tsx`): `/store`, `/store/checkout` (cart in `localStorage`).
- Data and saves are mocks (`fetchDashboard`, `saveItem`, `completeSale`, `submitOrder`) — swap for real APIs.
- Feedback (`examples/shared/feedback.tsx`, in the Inventory top bar, POS "⋯" menu and Store footer)
  POSTs JSON to `VITE_FEEDBACK_URL` (2xx = received). Unset: dev logs the report to the console;
  production builds hide the button.
- Product pieces (KPI card, POS item card, cart panel…) live in the app's `components/` and
  `store/components/`; Figma marks
  them "Part of @betterone/product". Don't add them to `src/` unless asked.

### Never
- Never edit `src/styles/generated/*` or `AGENTS.md` by hand (both are generated).
- Never push to GitHub or run `figma connect publish` — the owner does sign-ins and publishing.
- Never handle passwords, API keys or tokens.
