# Backend — Firebase Functions

## Scope and Stack

This guide applies to `server/functions/`. The backend uses TypeScript, Node 22, Firebase Admin, and the Firebase Functions v1 API (`firebase-functions/v1`). Don't migrate to v2 as part of other work. BallDontLie (`@balldontlie/sdk` and raw `fetch`) supplies NBA data.

Read `../../ARCHITECTURE.md` when changing shared data models, matchup behavior, lineup snapshots, or scoring. That document holds the contracts shared with the client.

## Source Structure

Code is organized by feature. `src/index.ts` only re-exports deployed functions.

```
src/
  index.ts      # re-exports only — no logic
  leagues/      # leagues: createLeague, joinLeague, updateLeague, getLeagueStandings (+ input validation)
  players/      # NBA player data: getLiveData, updateDailyPlayerData (+ its fetch and write steps)
  matchups/     # weekly matchups: weeklyMatchupReset, getEarliestGameStartTime (lineup lock),
                #   createWeeklyMatchup, snapshotDailyLineups, completeMatchup
  ranked/       # ranked-mode matchmaking: processQueue
  users/        # auth triggers: createUserInDatabase, deleteUserData (+ cleanUpDeletedUser)
  scoring/      # fantasy points, augments, lineup snapshots — pure logic, no Firebase imports
  shared/       # admin init, BallDontLie client, date and batch helpers, cross-feature types
```

`../firebase.json` and `../firestore.rules` hold the Firebase configuration and Firestore rules.

## Where Things Go

- **New deployed function**: its own file named after the export (e.g. `matchups/weeklyMatchupReset.ts`), in the folder of the feature it serves, then add one `export { name } from "./folder/name";` line to `index.ts`
- **New feature** (like `leagues/`): a new top-level folder, not a subfolder of an existing one
- **Helpers used by one feature**: in that feature's folder. Move to `shared/` only once a second feature needs them
- **Types**: in the owning feature's `types.ts`; only types used across features go in `shared/types.ts`
- **Scoring logic**: in `scoring/`, which must stay free of `firebase-admin` / `firebase-functions` imports so it can be tested without the emulator
- **Firestore access**: import `admin` from `shared/admin` (it calls `initializeApp()`), never from `firebase-admin` directly. Import `FieldValue` from `shared/admin` too, not `admin.firestore.FieldValue`, which is undefined in the Functions emulator
- **Code loaded by `scripts/`**: the scripts initialize Firebase themselves, so any server file they import, directly or indirectly, takes `db` as a parameter and imports `FieldValue` from `firebase-admin/firestore`, not `shared/admin`. Today that's `matchups/completeMatchup.ts` and `users/cleanUpDeletedUser.ts`
- **BallDontLie calls**: use `api` / `fetchAllPagesFromUrl` from `shared/balldontlie`, the only file that imports the SDK

## Commands

Run these from `server/functions/`:

| Purpose | Command |
| --- | --- |
| Build TypeScript | `npm run build` |
| Lint | `npm run lint` |
| Watch TypeScript changes | `npm run build:watch` |
| Start Functions emulator | `npm run emulator` |
| Run the existing build-watch/emulator script | `npm run serve` |
| Deploy Functions | `npm run deploy` |

For the full local workflow with seeded Firebase data and Expo, use `npm run dev` from `scripts/`; see `../../scripts/README.md`.

## Main Function Responsibilities

- `processQueue` — pairs queued users and creates matchups.
- `updateDailyPlayerData` — fetches NBA data, updates player stats, and writes daily matchup snapshots.
- `weeklyMatchupReset` — completes active matchups, computes final scores, updates records, and resets user queue state.
- `getLiveData` — returns live game data for selected player IDs.
- `getEarliestGameStartTime` — supports lineup lock timing.

## Rules

- **Export names are deployed function names.** Renaming an export (or removing it from `index.ts`) makes the next deploy create a new function and delete the old one. Moving code between files is safe as long as the export name stays the same
- Secrets (e.g. `BALLDONTLIE_API_KEY`) are declared per function with `.runWith({ secrets: [...] })` and read from `process.env`
- League-wide reads of team docs (e.g. standings) go through an admin Cloud Function. Team docs are private per user, so the client can't fan out over them
- New code avoids `any`: define explicit shapes at data boundaries (BallDontLie responses, Firestore docs)

## Working Conventions

- Follow the existing Firebase v1 handler patterns and use the domain helpers where applicable.
- Preserve authentication, input validation, and eligibility checks when changing endpoints.
- Follow existing transaction patterns for related Firestore updates that must succeed together.
- Keep changes to persisted data compatible with the client and Firestore rules; use the shared architecture reference when a change crosses those boundaries.
- Edit TypeScript in `src/`. `lib/` is generated build output.
- For backend code changes, run `npm run build` and `npm run lint` from this directory.
