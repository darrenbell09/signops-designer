# Contributing

Thank you for helping with SignOps Designer.

## Contributor License Agreement (CLA)

All contributions to SignOps Designer require a signed Contributor License Agreement (CLA). Before your pull request can be merged, you must sign the appropriate CLA:

- **Individual CLA**: For individuals contributing on their own behalf
- **Entity CLA**: For contributions made on behalf of a company or organization

The CLA ensures that contributors grant the necessary rights to use, modify, and distribute their contributions while supporting the project's open-core business model. For the complete CLA text, legal details, and signing process, see [docs/CLA.md](docs/CLA.md).

CLA Assistant automatically checks and prompts you to sign the CLA on your first pull request. Bot accounts on the project allowlist (`cursoragent`, `cursor[bot]`) do not need to sign.

## Before you open a pull request

1. Fork the repository and create a branch from `main`.
2. Keep changes focused.
3. Add or update tests for document parsing, rendering, or sanitizing when you change those paths.
4. Run `npm test` and `npm run typecheck`.
5. Sign the CLA (if you haven't already).
6. Do not commit secrets, real customer data, or third-party screenshots.

## Code

- TypeScript for the library and prototype.
- Keep the editor free of runtime CDNs and inline scripts.
- Treat imported JSON and any HTML as untrusted.
- Say **licensed users**, never **seats**.

## Security

Report vulnerabilities as described in [SECURITY.md](SECURITY.md). Do not open a public issue for a suspected exploit.

## License

By contributing to SignOps Designer, you agree that your contributions will be licensed under the [Apache License 2.0](LICENSE).
