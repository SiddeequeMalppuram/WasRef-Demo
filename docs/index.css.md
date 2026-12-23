# Global stylesheet

The global stylesheet is [`apps/web/src/index.css`](../apps/web/src/index.css), imported by
[`main.tsx`](../apps/web/src/main.tsx). It defines app-wide design tokens, Ionic overrides, shell
layout styles, and shared utilities.

## Structure

The stylesheet is grouped into six areas. The overview shows how they hang off the entry chain;
each area is then diagrammed on its own so the layout stays readable.

```mermaid
flowchart LR
    entry["main.tsx"] --> css["index.css"]
    css --> g1["1 Theme tokens"]
    css --> g2["2 Ionic controls"]
    css --> g3["3 Component styles"]
    css --> g4["4 Base pages and shell"]
    css --> g5["5 WebView compatibility"]
    css --> g6["6 Utilities"]
```

### 1. Theme tokens

`@theme` defines the semantic design tokens and utility palette. Ionic color variables alias those
tokens in `:root`, while a small conditional hex palette supports active Tailwind colors in older
WebViews. Browser and native status/splash bars use the sidebar token, `#082A78`.

```mermaid
flowchart TD
    theme["@theme"] --> palette["Semantic tokens and utility palette"]
    root[":root"] --> ionic["Ionic variables alias app tokens"]
    theme --> sidebar["--color-sidebar"]
    sidebar --> chrome["Browser and native chrome"]
```

### 2. Ionic controls

Icon-only toolbar buttons, shared and compact input padding, native selects, textareas, and
shadow-part typography.

```mermaid
flowchart TD
    forms["Ionic controls"] --> icon[".ionic-icon-button"]
    forms --> input["ion-input.ionic-input"]
    input --> compact[".ionic-input-compact"]
    forms --> selects[".dialer-filter-select / .customer-group-select"]
    forms --> textarea["ion-textarea.ionic-textarea"]
```

### 3. Component styles

Phone-number truncation and the Ionic-normalize-proof work-order chips.

```mermaid
flowchart TD
    components["Component styles"] --> phone[".phone-number-tail"]
    components --> chips[".work-order-chip-rounded / .work-order-chip-padded"]
```

### 4. Base pages and shell

Root sizing, route scaffolding, Switchboard surfaces, safe areas, and Work Orders sizing.

```mermaid
flowchart TD
    shell["Base pages and shell"] --> base["Route scaffolding"]
    base --> rootEl["body / #root"]
    base --> routes[".ionic-route-page<br/>.ionic-route-body<br/>.ionic-route-login"]
    shell --> nav["Navigation and sizing"]
    nav --> switchboard["Switchboard"]
    switchboard --> content[".switchboard-ion-content"]
    switchboard --> menu["ion-menu#switchboard-menu"]
    switchboard --> rail[".switchboard-rail-tile"]
    nav --> safe["Safe areas"]
    safe --> insets[".safe-area-top<br/>.safe-area-bottom<br/>.safe-area-horizontal"]
    nav --> orders["Work Orders"]
    orders --> workShell[".work-orders-shell<br/>.work-orders-shell-bleed"]
```

### 5. WebView compatibility

Selected Tailwind OKLCH colors get hex fallbacks only in WebViews that do not support OKLCH.

```mermaid
flowchart TD
    compat["WebView compatibility"] --> colors["Selected hex color fallbacks"]
```

### 6. Utilities

Shared scrollbar styling.

```mermaid
flowchart TD
    utilities["Utilities"] --> scroll[".scrollbar-thin"]
```

The Sections table below maps the divider comments inside the file; these six groups bundle those
dividers by purpose. The Class names table lists every selector and where it is used.

## Sections

| Section | Responsibility |
|---|---|
| [`@theme`](../apps/web/src/index.css#L19) | Semantic tokens and Tailwind utility colors. |
| [`:root`](../apps/web/src/index.css#L216) | App typography, Work Orders offsets, and Ionic token aliases. |
| Ionic controls | Buttons, inputs, selects, textareas, and Ionic shadow-part typography/padding. |
| Shared component helpers | Phone-number truncation and Ionic-normalize-proof work-order chips. |
| App structure and routes | Root sizing, page scrolling, and login safe-area spacing. |
| Switchboard chrome | Menu surfaces and rail tile colors. |
| Safe-area helpers | Device inset padding. |
| WebView compatibility | Hex fallbacks for active OKLCH colors. |
| Work Orders shell | Responsive shell sizing with shared offsets and `100vh` / `100dvh` support. |
| Utilities | Shared scrollbar styling. |

## Class names

Use these project-owned class names for styles that are intentionally shared across features.
Feature-specific styling should remain in the feature components rather than being added here.

| Class name | Purpose | Primary use |
|---|---|---|
| [`ionic-icon-button`](../apps/web/src/index.css#L261) | Removes start/end padding and constrains icon-only Ionic toolbar buttons. | Header and toolbar icon buttons |
| [`ionic-input`](../apps/web/src/index.css#L268) | Applies standard start, end, top, and bottom padding to Ionic inputs. | Ionic `ion-input` controls |
| [`ionic-input-compact`](../apps/web/src/index.css#L276) | Opt-in compact `ion-input` sizing used with `ionic-input`. | Dense mobile and tablet forms |
| [`ionic-textarea`](../apps/web/src/index.css#L306) | Applies standard Ionic textarea padding. | Ionic `ion-textarea` controls |
| [`dialer-filter-select`](../apps/web/src/index.css#L285) | Sizes and styles the native dialer filter select. | Dialer filter controls |
| [`customer-group-select`](../apps/web/src/index.css#L286) | Sizes and styles the native customer-group select. | Customer group controls |
| [`phone-number-tail`](../apps/web/src/index.css#L318) | Uses RTL ellipsis behavior so the trailing phone digits remain visible. | Phone-number tiles and compact displays |
| [`work-order-chip-rounded`](../apps/web/src/index.css#L327) | Restores the chip radius overridden by Ionic normalize CSS. | Work-order status chips |
| [`work-order-chip-padded`](../apps/web/src/index.css#L331) | Restores chip padding overridden by Ionic normalize CSS. | Work-order status chips |
| [`ionic-route-page`](../apps/web/src/index.css#L354) | Applies the application background to an Ionic route page. | Route frames |
| [`ionic-route-body`](../apps/web/src/index.css#L359) | Provides the flexed, scrollable route body region. | Route frames |
| [`ionic-route-login`](../apps/web/src/index.css#L368) | Adds bottom safe-area clearance to login content. | Login route |
| [`switchboard-ion-content`](../apps/web/src/index.css#L377) | Sets the Switchboard content background and exposes the scroll-part layout. | Switchboard navigation |
| [`switchboard-rail-tile`](../apps/web/src/index.css#L395) | Supplies the Switchboard rail tile fill and hover wash. | Switchboard rail |
| [`safe-area-top`](../apps/web/src/index.css#L411) | Adds status-bar/camera-cut-out clearance. | Top-mounted app chrome |
| [`safe-area-bottom`](../apps/web/src/index.css#L416) | Adds Android navigation-bar/gesture-area clearance. | Bottom-mounted app chrome |
| [`safe-area-horizontal`](../apps/web/src/index.css#L421) | Adds landscape left/right notch clearance. | App shell |
| [`work-orders-shell`](../apps/web/src/index.css#L431) | Sizes the mobile Work Orders shell using a shared offset and viewport fallback. | Mobile Work Orders page |
| [`work-orders-shell-bleed`](../apps/web/src/index.css#L443) | Sizes the full-bleed shell using a shared offset and viewport fallback. | Bleed layout |
| [`scrollbar-thin`](../apps/web/src/index.css#L477) | Applies palette-based WebKit and Firefox scrollbar styling. | Long scrolling regions |

### Element and shadow-part selectors

The stylesheet also directly targets these global elements and Ionic shadow parts:

- [`body`](../apps/web/src/index.css#L340) - establishes the 320px minimum width and full viewport canvas.
- [`#root`](../apps/web/src/index.css#L347) - establishes the mount point width and `100vh` height.
- [`ion-menu#switchboard-menu`](../apps/web/src/index.css#L390) - sets the Switchboard menu background.
- [`ion-input.ionic-input::part(native)`](../apps/web/src/index.css#L299) - inherits app font and text alignment in the shadow input.
- [`ion-textarea.ionic-textarea::part(native)`](../apps/web/src/index.css#L300) - inherits app font and text alignment in the shadow textarea.
- [`ion-textarea.ionic-textarea`](../apps/web/src/index.css#L306) - applies standard Ionic textarea padding.
- [`.switchboard-ion-content::part(scroll)`](../apps/web/src/index.css#L382) - makes the Switchboard scroll area a flex column.

## Maintenance

- Add only styles shared across features here; keep feature-specific styles near their components.
- `@theme` tokens generate Tailwind utilities. Alias Ionic variables to those tokens in `:root`;
  update RGB, shade, and tint companions when changing the corresponding Ionic colors.
- Keep compatibility hex values limited to active Tailwind colors that older WebViews cannot parse.
- Adjust `--work-orders-shell-offset` and `--work-orders-shell-bleed-offset` to tune shell geometry
  without duplicating the values in viewport calculations.
- Add new global class names to the table above and include a short responsibility description.
- Keep stylesheet sections grouped by concern: Ionic controls, shared component helpers, app
  structure/routes, feature shells, then utilities.
- Use descriptive domain prefixes such as `ionic-*`, `switchboard-*`, `safe-area-*`, and
  `work-orders-*`; avoid abbreviations when the full name is clearer.
- Keep unlayered overrides limited to cases where Ionic's unlayered defaults beat Tailwind utilities.
- Preserve `vh` fallbacks before `@supports (height: 100dvh)` enhancements for older WebViews.
