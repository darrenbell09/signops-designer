# Contributing

Thank you for helping with SignOps Designer.

## Before you open a pull request

1. Fork the repository and create a branch from `main`.
2. Keep changes focused.
3. Add or update tests for document parsing, rendering, or sanitizing when you change those paths.
4. Run `npm test` and `npm run typecheck`.
5. Do not commit secrets, real customer data, or third-party screenshots.

## Code

- TypeScript for the library and prototype.
- Keep the editor free of runtime CDNs and inline scripts.
- Treat imported JSON and any HTML as untrusted.
- Say **licensed users**, never **seats**.

## Security

Report vulnerabilities as described in [SECURITY.md](SECURITY.md). Do not open a public issue for a suspected exploit.
