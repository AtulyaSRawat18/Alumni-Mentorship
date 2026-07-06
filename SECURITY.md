# Security Policy

## Supported versions

Security fixes are applied to the latest version on the `main` branch.

## Reporting a vulnerability

Please do not disclose vulnerabilities in a public issue. Use GitHub's
**Security** tab and select **Report a vulnerability** to submit a private
report to the maintainers.

Include the affected component, reproduction steps, potential impact, and any
suggested mitigation. You can expect an acknowledgement within seven days.

## Operational guidance

- Never commit `.env` files, credentials, private keys, or production data.
- Use a unique, cryptographically random `SESSION_SECRET` in production.
- Restrict `CLIENT_ORIGIN` to the deployed frontend origin.
- Use a least-privilege PostgreSQL account and encrypted connections in
  production.
- Keep dependencies current and review automated security alerts.
