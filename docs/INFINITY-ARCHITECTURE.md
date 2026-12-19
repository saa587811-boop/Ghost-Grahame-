# SB13 INFINITY — architecture and delivery plan

> This document defines the requested product scope. A module listed here is **planned**, not implemented, until its acceptance tests pass and its status is explicitly changed.

## Product objective

Build SB13 as one Android application and one coherent platform with independently deployable services. Keep the existing GhostGram V12 social experience working while adding capabilities in tested stages. The Android app is a client; it must not pretend to contain or locally implement every external service in the world.

## User decisions already fixed

- Product identity: **SB13**, red/black visual identity with flame branding.
- Keep the GhostGram V12 social product as the starting point.
- Messaging is a normal persistent messenger: conversations and messages do not disappear automatically.
- **Do not implement disappearing/ephemeral messages.**
- Add secure messaging, mail accounts, file encryption/decryption, and a worldwide directory.
- Graphene Shield must describe precisely what Android APIs can and cannot inspect; no false antivirus or device-scan claims.
- One Android APK is the desired client; backend services and third-party providers remain separate where technically required.

## Delivery rules

1. No placeholder tile may be described as a working feature.
2. Every capability must have an owner, dependencies, security/privacy review, automated tests, and a user-visible error state.
3. External integrations require provider APIs, OAuth consent, configured secrets, rate limits, and terms/licence compliance.
4. Never store provider passwords or private keys in source code or ordinary application logs.
5. Encryption is end-to-end only when keys are generated and held on user devices and the server cannot read plaintext.
6. Decryption is possible only with the correct key/password and supported format; it is not a universal password bypass.
7. Medical, financial, legal, industrial and safety-critical modules must be informational or validated professional integrations—not autonomous claims of authority.
8. Prototype/future technology means simulation or research prototype, not a claim that impossible or unavailable hardware exists.

## Workstreams and planned modules

### A. Core platform and reliability
- Android app shell, navigation, accessibility, offline/error states.
- API service, versioned routes, health checks and observability.
- Persistent relational database, migrations, backups and restore drills.
- Object storage for media and user files.
- Account lifecycle, sessions, device management and recovery.
- Role-based authorization, audit trail, abuse prevention and rate limiting.
- CI checks, Android debug/release builds, signed release process and device tests.

### B. GhostGram social and communication
- Profiles, friends, posts, stories, comments, communities and notifications.
- Persistent one-to-one and group messaging; no auto-expiring messages.
- Attachments, voice notes, audio/video calls and message search.
- Secure messaging design with device identity, key verification, multi-device rules and encrypted backups.
- Blocking, reporting, spam controls and account safety.

### C. Universal mail
- Gmail and Microsoft Outlook via official OAuth/API integrations.
- Proton Mail only through a supported Proton integration path; do not assume generic IMAP access works for every account.
- Unified inbox, folders, search, send/receive, attachments and account disconnect/revoke.
- OpenPGP/S/MIME support only for supported message formats and keys.
- Phishing indicators and safe link handling.
- Provider credentials/tokens stored encrypted server-side where required, with least privilege and revocation.

### D. SB13 CryptoVault
- Local file encryption/decryption for supported formats.
- Authenticated encryption, secure random keys, password-based key derivation and versioned file headers.
- Key import/export with warnings, recovery/backup workflow and key rotation.
- Integrity verification, digital signatures and certificate inspection.
- Encrypted archives and encrypted backups.
- Never claim to decrypt arbitrary files without the correct key.

### E. World Directory
- Search public businesses and services by name/category/area.
- Public address, business phone, published email, website, opening hours and map coordinates where supplied by trusted providers.
- Data provenance, last-verified timestamp, correction/report workflow and duplicate handling.
- Respect provider licences, privacy rules and opt-out/removal requests.
- Never invent contact details or expose private personal contact data.

### F. Security and device tools
- Graphene Shield: real read-only Android diagnostics available to the app.
- Permission review, update/security-patch visibility, app inventory only within Android permission limits.
- Safe link checks, certificate checks, network diagnostics and privacy controls.
- Malware analysis only in isolated, authorized lab environments.
- Explicitly state that Android sandbox restrictions prevent a normal app from scanning other apps' private data or replacing a full platform antivirus.

### G. General productivity and world services
- Files, documents, scanner, notes, calendar, tasks, translation and accessibility.
- Media player and creator tools for properly licensed content.
- Maps, travel, food, restaurants, hotels, public services and business tools via legitimate data/service providers.
- Education, science, engineering, agriculture, industry, energy, logistics, finance and commerce modules.
- Each module is a separately scoped integration or application feature, not a claim that every world service is embedded locally.

### H. Research and future lab
- AI assistants and agent workflows with user approval for consequential actions.
- Scientific calculators, data analysis and reproducible simulations.
- 3D/CAD/robotics/IoT integrations where compatible hardware and APIs exist.
- Quantum-computing, space, climate, city and advanced-materials learning simulators.
- Clearly label simulations, prototypes, research hypotheses and hardware-dependent concepts.

## Implementation order (do not skip gates)

1. **Stabilize current app:** reproduce build, inspect existing routes, fix crashes and add smoke tests.
2. **Core backend:** replace fragile in-memory/session and JSON-only assumptions with a documented persistent database and migration/backup strategy.
3. **Account and messaging:** reliable account/session/device model, then persistent messenger.
4. **CryptoVault:** implement and test local encryption/decryption before advertising secure mail or encrypted chat.
5. **Mail integrations:** one provider at a time, starting with official OAuth; verify send/receive and token revocation.
6. **World Directory:** integrate one licensed/public data provider and validate provenance and contact fields.
7. **Security centre:** distinguish genuine Android diagnostics from checklists and server-side checks.
8. **Additional professional/scientific modules:** deliver in independent, tested releases.

## Definition of done for every module

- Implemented code (not only a menu entry or mock screen).
- Unit and integration tests.
- Authorization and privacy checks.
- Failure handling and observability.
- Android/device compatibility check where applicable.
- Documentation of provider setup, required secrets and limitations.
- CI build green and manual end-to-end test recorded.
- Status marked **operational** only after all applicable checks pass.

## Current baseline (from the repository review)

The existing branch contains a GhostGram social app, a Node.js HTTP backend, Capacitor Android packaging, Graphene Shield diagnostics, and media/search extensions. The Android workflow has produced a successful **debug APK** artifact. This proves that the current Android project can compile; it does not prove production signing, backend deployment, database durability, real email integrations, end-to-end encryption, or operation of the full INFINITY scope.

## Status vocabulary

- **Existing in repository:** code is present; still requires runtime tests.
- **Build verified:** CI build completed successfully; not equivalent to feature verification.
- **Planned:** described here, not implemented.
- **Operational:** acceptance tests and real integration checks passed.
- **Prototype/simulation:** experimental behaviour, not a production capability.
