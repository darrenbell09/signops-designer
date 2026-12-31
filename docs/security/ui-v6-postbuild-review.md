# UI v6 post-build security review (designer)

Companion to SignOps `docs/security/ui-v6-postbuild-review.md`.

**Verdict: Pass** with Low follow-ups (backend version history; prefer CSS classes if CSP drops `'unsafe-inline'` later).

---

## Delta review (Round 3–4 tip fixes)

Scope: gallery tip `ed29344` and this post-build tip, vs the prior Pass above. Focus: Intl timestamps, tooltips, gallery/history actions, Add logo, CSP.

### Verdict: **Pass** (no High findings)

| ID | Sev | Area | Evidence | Note |
|---|---|---|---|---|
| D1 | Info | Intl timestamps | `src/editor/time.ts` — `toLocaleString(undefined, { timeZoneName: "short" })` | Browser-local zone only; invalid ISO → `"—"`. Rendered via `el()` `textContent` in `mount.ts` history rows. |
| D2 | Info | History actions | `src/editor/mount.ts` Duplicate / Restore | In-memory document clone only; no host API until backend history exists (prior Low). |
| D3 | Info | Gallery | sticky footer + header ×; `galleryPlaceholders` in `html.ts` | Placeholders use `escapeHtml`; no new sinks. |
| D4 | Low | Add logo | `canvas.ts` `href="#assets"`; click allowed for `.sod-add-logo` | Fragment only — no open redirect. Host should map `#assets` to the Assets route when desired (UX). |
| D5 | Info | CSP | demo `serve.mjs` / `demo/index.html`: `script-src 'self'`; `style-src 'self' 'unsafe-inline'` | Unchanged residual Low for inline styles. |
| D6 | Info | Round 3 chrome | photo `min-width:72px`; `.sod-logo-warn` on `.sod-block-body` | CSS-only; no script injection surface. |

**High findings:** none.
