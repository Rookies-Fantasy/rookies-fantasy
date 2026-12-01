# rookies-fantasy

Rookies Fantasy is a fantasy basketball mobile app built around accessible weekly competition and strategic team composition.

## Shared project guidance

- Read `PROJECT_CONTEXT.md` before starting work for the product goals, target audience, and decision principles.
- Read `ARCHITECTURE.md` when working on data models, matchups, lineup snapshots, scoring, or backend jobs. Confirm implementation details against the current code.
- Use the product goals when evaluating feature behavior, UX, and tradeoffs. The current user request and Linear issue define the feature requirements and scope.
- Keep committed project guidance shared across agents. Maintain common instructions in `AGENTS.md` files; the corresponding `CLAUDE.md` files only import them.

## Monorepo structure

- `client/` — Expo React Native app (read `client/AGENTS.md` before working on the client)
- `server/functions/` — Firebase Cloud Functions (read `server/functions/AGENTS.md` before working on backend functions)
- `scripts/` — Local Firebase emulator workflows in `emulator/` and hosted Firestore utilities in `hosted/` (see `scripts/README.md`)

## Conventions

- Branch: `{type}/eng-{ticket}-{description}` (types: feature, bugfix, chore)
- Commit messages: `ENG-XXX: <commit message>` (for example, `ENG-62: Add weekly acquisitions`)
- PRs: follow `.github/pull_request_template.md`

## Important Notes

- NEVER commit .env files
- Issue tracker is Linear — ticket format is `ENG-123` (not `#123`)
- Run `npx eslint .` from `client/` before every commit and push; fix all errors before committing
