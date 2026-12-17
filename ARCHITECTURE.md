# Architecture

Read this reference when changing data models, matchups, lineup snapshots, scoring, or backend jobs. Confirm implementation details against the current code.

## Repository Layout

The app is built as a monorepo:

- `client/`: Expo React Native app using NativeWind, Expo Router, Redux Toolkit, TanStack Query, and React Native Firebase.
- `server/functions/`: Firebase Cloud Functions in TypeScript. These handle queue processing, matchup creation, scheduled stat updates, and weekly matchup completion.
- `scripts/`: One-off Firebase/Firestore data scripts and emulator seed helpers.
- `shared/`: Shared project code or types where applicable.

## Core Product Model

Users create a basketball team by selecting NBA players into roster/lineup slots. Teams have a name, abbreviation, logo, record, lineup, bench, balance, and selected augment.

Players come from NBA data and include identity/display fields, positions, salary, team metadata, average stats, and daily/live game stats.

Augments are strategic bonuses that reward specific roster construction. An augment has prerequisites, effects, an icon/title/description, and a player count. A team stores the selected augment by `augmentId`. When a matchup is created, the current augment definition is copied into the matchup as an immutable `augmentSnapshot` so historical scoring/display does not change if augment rules are updated later.

## Matchups

Users queue for competitive matchups. When two queued users match, the backend creates a weekly matchup. A matchup lasts one week.

The active source of truth for editable lineups is the team document:

```text
users/{userId}/teams/{teamId}.lineup
```

The matchup stores IDs that point back to each live team:

```ts
homeUserId;
awayUserId;
homeTeamId;
awayTeamId;
```

This is intentionally stored as IDs rather than Firestore `DocumentReference` values. IDs are easier to query, serialize, secure, and use from the React Native client.

## Matchup Snapshots

Lineups can change during the week, but past/locked days must remain historically accurate. To support that, matchups store immutable daily lineup snapshots:

```ts
homeLineupSnapshots: Record<"YYYY-MM-DD", LineupSnapshotItem[]>;
awayLineupSnapshots: Record<"YYYY-MM-DD", LineupSnapshotItem[]>;
```

Each snapshot item includes the lineup position and a frozen player snapshot containing player display data, game info, game stats, and fantasy points for that day.

The intended read model is:

- Past/locked/scored days: render from `homeLineupSnapshots[date]` and `awayLineupSnapshots[date]`.
- Today/future dates without a snapshot: render the current mutable team lineup where available.
- Completed matchups: render entirely from immutable matchup snapshots and stored scores.

## Matchup Lifecycle

1. User joins queue with their selected team.
2. `processQueue` pairs two queued users.
3. `createWeeklyMatchup` creates a matchup with:
   - user/team IDs for live team lookup
   - lightweight team snapshots for historical display
   - augment snapshots for historical scoring/display
   - empty daily lineup snapshot maps
4. Scheduled stat update reads each active matchup's current team lineups and writes immutable daily lineup snapshots.
5. Weekly reset totals snapshot fantasy points, marks the matchup as `completed`, stores final scores/winner, updates team records, and resets matched users.

## Current Matchup Shape

The current direction is:

```ts
type Matchup = {
  id: string;
  createdAt: Date;
  weekStart: string;
  status: "active" | "completed";

  homeUserId: string;
  awayUserId: string;
  homeTeamId: string;
  awayTeamId: string;

  homeTeamSnapshot: TeamSnapshot;
  awayTeamSnapshot: TeamSnapshot;

  homeLineupSnapshots: Record<string, LineupSnapshotItem[]>;
  awayLineupSnapshots: Record<string, LineupSnapshotItem[]>;

  homeScore?: number;
  awayScore?: number;
  winnerId?: string;
};
```

## Implementation Guides

- `client/AGENTS.md` — frontend state, controllers, styling, commands, and matchup UI conventions.
- `server/functions/AGENTS.md` — backend stack, code layout, commands, and function responsibilities.

## Design Principles

- Keep mutable team data on team documents.
- Keep historical matchup data immutable once snapshotted.
- Store IDs for live references; store snapshots for history.
- Do not make old matchups depend on live player/team/augment documents for historical display or scoring.
