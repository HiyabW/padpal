# PadPal Design Tokens

Single source of truth for PadPal v2 visual design. All new components must use `--pp-*` tokens — no hardcoded hex or rgb in new code.

**Specs:** [Design system (padpal-v2)](https://padpal.atlassian.net/wiki/spaces/SD/pages/786433) · [Design tokens](https://padpal.atlassian.net/wiki/spaces/SD/pages/163861/Design+tokens+spec) · [Form primitives](https://padpal.atlassian.net/wiki/spaces/SD/pages/163848/Form+primitives+spec)  
**Mockup scratch notes (temporary):** [v2 mockup reference](https://padpal.atlassian.net/wiki/spaces/SD/pages/491522/v2+mockup+reference)

## Usage

Tokens load automatically via `src/index.css` → `@import './design/tokens.css'`.

Remaining MUI components are bridged through `src/theme/ppMuiTheme.ts` + `ThemeProvider` in `src/index.tsx`. CSS variables remain the source of truth; the MUI theme only maps palette/typography for leftover MUI usage.

```css
.my-component {
  background: var(--pp-color-bg-surface);
  color: var(--pp-color-text-on-surface);
  border-radius: var(--pp-radius-lg);
  padding: var(--pp-space-4);
  font-family: var(--pp-font-body);
  font-weight: var(--pp-font-semibold);
}
```

## Logo

Apply the `.pp-logo` class for the PadPal wordmark (Inter Black / weight 900):

```jsx
<span className="pp-logo">PadPal</span>
```

## Typography

| Token | Value |
|---|---|
| `--pp-font-body` | Inter (all UI text) |
| `--pp-font-logo-weight` | 900 |
| `--pp-font-regular` … `--pp-font-black` | 400–900 |
| `--pp-text-xs` … `--pp-text-4xl` | 0.75rem–2.25rem |

## Icon sizes

| Token | Value | Typical use |
|---|---|---|
| `--pp-icon-sm` | 1.25rem (20px) | Dense chrome, inline actions |
| `--pp-icon-md` | 1.5rem (24px) | Default interactive icons |
| `--pp-icon-lg` | 1.75rem (28px) | Nav / primary chrome |

Do not size icons with CSS `scale()`. Prefer these tokens (or MUI `sx={{ fontSize: 'var(--pp-icon-md)' }}`).

## Colors (core)

| Token | Usage |
|---|---|
| `--pp-color-bg-app` | Black app shell (`#000000`) |
| `--pp-color-bg-surface` | White cards |
| `--pp-color-accent` | iOS system blue (`#007aff`) — primary CTA / focus |
| `--pp-color-accent-muted` | Brighter blue on dark (`#0a84ff`) |
| `--pp-color-success` | Match actions (`#68ed76`) |
| `--pp-color-danger` | Destructive (`#dc2626`) |
| `--pp-color-text-primary` | Text on dark |
| `--pp-color-text-muted` | Section labels / secondary |
| `--pp-color-bg-input` | Dark input background (`#1c1c1e`) |
| `--pp-color-bg-input-hover` | Input hover / elevated control (`#2c2c2e`) |
| `--pp-color-border-focus` | Focus ring (accent) |
| `--pp-opacity-disabled` | Disabled controls |
| `--pp-color-stamp-pass` | PASS stamp during drag |
| `--pp-color-stamp-match` | MATCH stamp during drag |
| `--pp-color-action-match-bg` | Match button fill in ActionBar |

Tag pill colors: `--pp-color-tag-purple` through `--pp-color-tag-teal`.

## Nav

| Token | Usage |
|---|---|
| `--pp-color-nav-glass` | Bottom nav dock background |
| `--pp-color-nav-indicator` | Active tab pill |
| `--pp-color-nav-border` | Dock border highlight |

## Spacing, radii, shadows

- Spacing: `--pp-space-1` (4px) through `--pp-space-12` (48px)
- Radii: `--pp-radius-sm` through `--pp-radius-full`
- Shadows: `--pp-shadow-sm`, `--pp-shadow-card`, `--pp-shadow-nav`

## Safe area

`--pp-safe-top/right/bottom/left` — use for Capacitor notch/home-indicator padding.

## Layout

| Token | Usage |
|---|---|
| `--pp-layout-max-card` | Max width for swipe cards |
| `--pp-layout-max-nav` | Max width for bottom nav dock |
| `--pp-layout-nav-clearance` | Bottom padding for content above fixed nav |

## Legacy bridge

Unmigrated pages may still reference `--theme-*` variables in `index.css`. Those alias to `--pp-*` tokens and will be removed as pages migrate.
