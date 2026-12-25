# Personal Platform

- Read README.md and docs/ROADMAP.md first. The product is a Vietnamese personal site with one owner. Keep it usable on small screens and with a keyboard.
- Work from develop in focused branches. Use main for releases. Check git status before editing and preserve unrelated changes.
- Keep server-side permissions at every private read, mutation and download. Keep secrets, real uploads and database exports out of Git. Disable public registration.
- Use strict TypeScript. Keep SQL migrations additive and immutable once deployed. Test migrations against a disposable PostgreSQL database.
- Run npm run lint, npm run typecheck, npm test and npm run build. Run npm run e2e against a disposable instance for workflow changes.
- Record shipped changes in CHANGELOG.md. Document new environment settings, migration steps and rollback. Never deploy or migrate live data implicitly.
