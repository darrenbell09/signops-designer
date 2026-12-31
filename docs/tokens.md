# SignOps design tokens (v6)

These tokens are the **single source of truth** for the SignOps admin console and this designer. SignOps copies them into `static/tokens/` and fails CI if the copies diverge from the pinned designer commit.

- CSS variables: [`tokens/signops.tokens.css`](../tokens/signops.tokens.css)
- JSON: [`tokens/signops.tokens.json`](../tokens/signops.tokens.json)

Load the CSS file before component styles. The prototype does this in `demo/index.html`. The static build also copies both files into `dist/tokens/` and prepends the CSS to `designer.css`.

## Color

Near-monochrome neutrals on a cool green-gray canvas (`#F5F6F5`). The brand accent is Logo A's green (`#0B3D2E`), with `#1F6B4F` for fills and charts and `#14201B` for primary buttons. Status colors stay quiet.

`--so-muted` is text. Basecoat/shadcn hosts that also use a surface named muted must map carefully.

## Type

UI type is 14px body, 30px page titles, ~54px hero numbers. Headings use tight tracking. Numerals are tabular via `font-feature-settings: "cv11", "ss01", "tnum"`.

Inter (variable, optical size) and JetBrains Mono (variable) are self-hosted under SIL OFL 1.1. Do not load them from a CDN.

## Spacing, radius, shadow

Spacing follows a 4px scale. Radii: controls 10px, cards 16px, menus 14px, pills 999px. Shadows are a soft hairline lift (card) and a raised menu shadow.

## Motion

`--so-ease` and `--so-spring` are 160ms. When `prefers-reduced-motion: reduce` is set, animation and transition are turned off.

## Sync with SignOps

1. Edit tokens only in this repository.
2. SignOps vendors the same files (via the designer pin / rebuild) and keeps a checked-in copy under `static/tokens/`.
3. A SignOps CI check diffs the copies against this pin so the console and designer cannot drift.
