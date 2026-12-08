# Andomi

**Little Steps for Families.** By Ensayo Lab.

Andomi offers a few minutes a day of practice with well-studied everyday parenting skills, such as specific praise, special time and staying calm. You check in briefly once a week. It is a wellness tool, not therapy.

- **Everything stays on the phone.** No accounts, no analytics, no tracking. The production build blocks all network requests.
- **Web app:** https://ensayo-lab.github.io/littlesteps/ (the address moves to `/andomi/` after the current friend test).
- **Native apps:** Android and iOS via Capacitor, in progress on the branch `native`.

Status: private test with a small group of friends. The content is a draft and has not yet been reviewed by a professional.

The name comes from *andar*, Spanish for "to walk": step by step.

## For developers

- `npm install`, then `npm run dev`. `npm test` runs the tests, and `npm run build` builds the web app.
- Native app: see `docs/android-setup.md`.
- Project rules and decisions: `CLAUDE.md`, `docs/design-rationale.md`, `docs/ethical-deviation-log.md`.
