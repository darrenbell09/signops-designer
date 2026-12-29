# SignOps design tokens

These tokens are the shared visual language for the console prototype and the signature designer. The SignOps admin app can adopt the same values.

- CSS variables: [`tokens/signops.tokens.css`](../tokens/signops.tokens.css)
- JSON: [`tokens/signops.tokens.json`](../tokens/signops.tokens.json)

Load the CSS file before component styles. The prototype does this in `demo/index.html`. The static build also copies both files into `dist/tokens/`.

## Color

The interface is near-monochrome. Graphite ink sits on a cool gray canvas. Deep teal is the only accent, used for primary actions, focus, and the active nav mark.

Hairline borders use `--so-line`, a low-alpha ink rather than a solid gray stroke. Status colors stay quiet and badges keep dark text.

## Type

UI type is 13px, with 14px for secondary emphasis and 24px page titles. Headings use tight tracking (`--so-tracking-tight`). Numerals are tabular.

IBM Plex Sans and IBM Plex Mono are self-hosted. Do not load them from a CDN.

## Spacing, radius, shadow

Spacing follows a 4px scale. Corners stay small: 6px for controls, 10px for panels. Shadows are a hairline plus a soft lift. Avoid stacked boxes when spacing already separates the content.

## Motion

`--so-ease` is for color and opacity. `--so-spring` is for small position changes such as the sliding tab indicator and command menu. When `prefers-reduced-motion: reduce` is set, animation and transition are turned off.
