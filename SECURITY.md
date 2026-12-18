# SB13 Security Policy

## Reporting a vulnerability

Do not publish passwords, access tokens, private media, personal data, or exploit details in a public issue. Report suspected vulnerabilities privately to the repository owner through GitHub's private vulnerability reporting feature when it is enabled. Include the affected component, impact, and safe reproduction steps.

## Automated checks

The security workflows in this repository provide:
- CodeQL static analysis for JavaScript.
- Gitleaks scanning for accidentally committed secrets.
- npm audit checks for known dependency advisories.
- Dependabot update proposals for npm packages and GitHub Actions.

A clean scan is not proof that the application is secure. Findings must be triaged, fixed, and retested.

## Production security requirements

Before handling real users or private media:
- Serve the application only over HTTPS.
- Configure secure, HttpOnly, SameSite cookies and review session expiration and revocation.
- Store secrets only in the hosting provider's secret environment settings; rotate any secret that was ever committed.
- Use durable, access-controlled storage with backups and restore tests.
- Enforce authorization on every private profile, post, message, album, and media request.
- Validate uploads by inspecting file content, limiting size, generating server-side filenames, and preventing executable content from being served.
- Apply rate limits to login, registration, password reset, uploads, messaging, and other abuse-prone endpoints.
- Add multi-factor authentication and account recovery protections before claiming strong account security.
- Minimize location collection, request permission only when needed, and avoid exposing precise coordinates publicly by default.
- Keep audit logs for security events while avoiding passwords, tokens, and unnecessary personal data in logs.
- Test backup restoration, account deletion, privacy controls, and incident response procedures.

## Scope and limitations

These checks do not provide a certification, guarantee protection from attacks, or replace a professional security review and penetration test. The app's server-side authentication, authorization, file handling, session lifecycle, and data storage still require dedicated testing before production use.
