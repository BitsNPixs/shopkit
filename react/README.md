# @bitsnpixs/shopkit-react

The React parity layer for [ShopKit](../README.md). Thin, typed components that emit the
**exact same `sk-` classes** as the CSS and read the **same design tokens** — so the CSS
and the React API can't drift.

```bash
npm install @bitsnpixs/shopkit @bitsnpixs/shopkit-react react
```

```tsx
import "@bitsnpixs/shopkit";                 // the styles (once, anywhere in your app)
import { Button, Price, ProductCard, ProductCardBody, ProductCardTitle } from "@bitsnpixs/shopkit-react";

<ProductCard variant="compact">
  <ProductCardBody>
    <ProductCardTitle>Featherweight Merino Crew</ProductCardTitle>
    <Price now="$63" was="$84" off="-25%" sale />
    <Button block>Add to cart</Button>
  </ProductCardBody>
</ProductCard>
```

Theming is identical to the CSS: set `data-theme` / `data-brand` / `data-motion` on any
ancestor, or override the CSS custom properties. There is no React theme provider to keep
in sync — the tokens are the single source of truth for both layers.

---

## No drift, by construction

- **One class contract.** Every class lives in [`src/classes.ts`](src/classes.ts). No
  component ever inlines a `"sk-…"` string; they build `className` from the contract only.
- **A parity guard.** [`scripts/parity.mjs`](../scripts/parity.mjs) imports the compiled
  contract and asserts **every** class + data-attribute it can emit exists as a real
  selector in `dist/shopkit.css`. Run it in CI:

  ```bash
  npm run build          # compile the CSS
  npm run react:build    # compile the React (emits the contract)
  npm run parity         # ✓ all N classes exist in the compiled CSS — no drift
  # or all of it: npm run verify
  ```

- **Types off the contract.** Variant/size unions are `keyof typeof cls.*`, so a prop can
  never name a variant the CSS doesn't define.

---

## What's included

Thin wrappers over the reusable widgets. Page-level layout sections (navbar, hero, cart,
footer) are best composed in your app's JSX with the `sk-` classes directly — they're
layout, not state.

**Core UI** — `Button`, `ButtonGroup`, `Badge`, `Chip`, `Alert`, `Modal` (+ parts),
`Tabs` (+ `TabsList`/`Tab`/`TabsPanel`, roving-tabindex), `Accordion` (+ parts),
`Skeleton`, form controls (`Input`, `Textarea`, `Select`, `Checkbox`, `Radio`, `Switch`,
`Label`, `Check`, `Field`, `FieldHelp`, `FieldError`, `Fieldset`, `Legend`).

**E-commerce** — `Price`, `Rating`, `Swatch`/`Swatches`, `Stepper`, `Wishlist`,
`ProductCard` (+ parts), `Breadcrumb` (+ parts), `Pagination` (+ parts).

Stateful components (`Tabs`, `Stepper`, `Wishlist`) support both controlled and uncontrolled
use; `Modal` is controlled only (`open` is required). Components forward refs and spread
native props — except the `Tabs` and `Modal` roots, which are plain function components.

Behaviour worth knowing:

- `Tabs` with neither `value` nor `defaultValue` selects the first enabled tab on mount (pass
  `defaultValue` for SSR so the server markup already has a selection). Arrow keys follow
  the visual order under `dir="rtl"`.
- `Stepper` lets the user type freely and clamps to `min`/`max` on blur or Enter.
- `PaginationLink` / `PaginationEllipsis` render their own `<li>` — don't wrap them in one.
  `PaginationLink` takes `disabled` for inert prev/next links.
- `Button loading` swallows activation (pointer **and** keyboard) and sets `aria-busy`.
- `Wishlist`'s label stays constant ("Add to wishlist"); `aria-pressed` carries the state.
- Stateful modules (`Tabs`, `Modal`, `Stepper`, `Wishlist`) are marked `"use client"`, so the
  package can be imported from React Server Components.

---

## Tests

```bash
npm test          # type-checks src + tests, then runs the suite once (Vitest + Testing Library, jsdom)
npm run test:watch
```

The suite in [`test/`](test/) pins the behaviour of the stateful components (Stepper typing and
clamping, Tabs defaults / ids / keyboard / RTL, Pagination and Breadcrumb markup, Button `loading`,
Modal labelling, Wishlist). It runs as part of the root `npm run verify`, and so in CI.

---

## Conventions

- `className` is always **merged last** — your classes win, and the layer is unlayered so
  it already beats ShopKit's `@layer` CSS.
- `size` / `title` / `color` props that clash with native attributes `Omit` the native one.
- `PREFIX` in the contract must match the CSS build (`scss/_config.scss` `$prefix`,
  default `"sk"`). Change one, change both.

MIT.
