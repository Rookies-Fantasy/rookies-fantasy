# Backend — Firebase Functions

## Scope and Stack

This guide applies to `server/functions/`. The backend uses TypeScript, Node 22, Firebase Admin, and the Firebase Functions v1 API. BallDontLie (`@balldontlie/sdk`) supplies NBA data.

Read `../../ARCHITECTURE.md` when changing shared data models, matchup behavior, lineup snapshots, or scoring. That document holds the contracts shared with the client.

## Code Layout

- `src/index.ts` — Firebase function exports, request handlers, queue processing, and scheduled jobs.
- `src/matchups/completeMatchup.ts` — matchup completion and record updates.
- `src/leagues/types.ts` and `src/leagues/validation.ts` — league types, input validation, eligibility, and roster/balance helpers.
- `src/users/deleteUserData.ts` — deleted-user cleanup and anonymization.
- `../firebase.json` and `../firestore.rules` — Firebase configuration and Firestore rules.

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

## Working Conventions

- Follow the existing Firebase v1 handler patterns and use the domain helpers where applicable.
- Preserve authentication, input validation, and eligibility checks when changing endpoints.
- Follow existing transaction patterns for related Firestore updates that must succeed together.
- Keep changes to persisted data compatible with the client and Firestore rules; use the shared architecture reference when a change crosses those boundaries.
- Edit TypeScript in `src/`. `lib/` is generated build output.
- For backend code changes, run `npm run build` and `npm run lint` from this directory.
