# Security Policy

## Scope

This repository ships a signature renderer, an HTML sanitizer, and a static prototype. The prototype uses fake data only.

## Trust boundaries

- Signature JSON from a host or import is untrusted. `loadDocument` parses and rejects unknown schema versions and block types.
- Rendered HTML is built from the document model, then passed through an allowlist sanitizer.
- Link URLs must be `https:` or `mailto:`. Image URLs must be `https:` or a same-origin relative path such as `./assets/logo.svg`. `javascript:`, `data:`, parent paths, and event-handler attributes are dropped.
- Field token values are HTML-escaped before they enter the signature.
- The designer and demo are static files. Serve them with `script-src 'self'` and `font-src 'self'`.

## What this prototype does not do

- It does not send mail.
- It does not talk to a directory or tenant.
- `localStorage` is unused. Demo edits live in memory for the session.

## Reporting a vulnerability

Use GitHub private vulnerability reporting on this repository. Include a description, reproduction steps, and impact. Do not file a public issue for an unfixed vulnerability.
