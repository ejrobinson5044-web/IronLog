# Compare days in a routine — build plan (v110, pending Eric's choice)

Prepared 2026-12-04 ~08:20 CST, from a read of `~/workspace/ironlog/index.html` at v109
(commit ffafa47). Nothing implemented yet — awaiting Eric's choice of transfer
behavior (swap, move, or both), asked in the IronLog side chat 2026-12-04 08:03 CST.

## What Eric asked for
"I want a feature where I can compare different days in a routine and swap exercises"
— compare any two days in a routine side by side, then transfer exercises between them.

## Data model (verified in source)
- `routine.days[]`: each day `{id, slot, name, exerciseIds[], groups{}, targets{}, sections{}, setups{}, off?}`.
  `slot` groups A/B alternate versions of the same day (Day 1A, Day 1B via `slotKeyOf`).
- `normalizeDayShape(baseDay, nextIds, nextGroups, nextSetups)` (line 2379) is the
  single choke point that keeps a day consistent: dedupes ids, drops superset
  groups with <2 members, carries `targets`/`setups` only for kept ids.
- `newEntry(id, planned, day)` (2370) builds per-set targets from `day.targets`
  via `planSetsFor`, else last session, else blank; setup from `day.setups[id]`
  else last session. `setLine`/`targetSummary` render per-set lines (v108).
- Existing swap primitives to reuse, not duplicate:
  - `swapActiveEntry` (2561): live-workout swap, rebuilds fresh via `liveEntry`,
    slot (group/section/sessionOnly) stays put.
  - `swapExerciseInDay` (3131): plan-day swap within one day; moves the superset
    group with the exercise id, calls `persistDay`.
  - `syncActiveWithPlanDay` / `mergePlanDayIntoActive`: applies plan edits to an
    in-progress workout — call after any cross-day edit in case that day is live.
  - `copyDayToRoutine` (2655): whole-day clone, already carries setups via
    `normalizeDayShape`.

## Proposed design
- Entry point: "Compare days" button in `RoutineEditor` (line 4619) and/or on the
  current-plan card in `RoutinesView` (3421). Opens a `CompareDays` sheet.
- Two day pickers (specific day versions, not slots — A/B alternates are distinct
  days). Side-by-side columns listing each exercise with its per-set targets
  (reuse `setLine`) and setup note, mirroring the v108 day-preview detail.
- Per-row action depends on Eric's choice:
  - **Swap**: exchange exercise X (day A) with exercise Y (day B). Each exercise
    carries its own `targets`/`setups`/`groups`/`sections` entry with it; apply
    `normalizeDayShape` to both days so orphaned groups/targets are dropped.
  - **Move**: take X from A to B (append, or insert at a chosen position).
    Moving the last member of a superset out of A must drop that group on A
    (`normalizeDayShape` already does this); moving into B must not inherit B's
    group. A "Copy" variant (leave X on A too) is a trivial extension — ask only
    if he wants it.
- Edge cases to handle: same exercise on both days (swap is a no-op — disable);
  off days (can hold exercises, so include them in pickers); a day currently
  being worked out (run `syncActiveWithPlanDay` after saving).
- Save path: new App-level `updateRoutineDays(routineId, nextDays)` that maps
  both edited days through `normalizeDayShape` and `setRoutines`, mirroring
  `updatePreviewDay` (2584). `RoutineEditor`'s local `days` state must re-sync
  or the compare sheet should live in `RoutineEditor` and call `saveDay`-style
  local updates, saving via the existing Save button.

## Build / deploy checklist (established flow)
Bump `APP_VERSION` + `CACHE_VERSION` to v110 in `index.html`, `npm run build:v2`,
`npm run check`, commit with `[skip v2 build]`, push with
`~/workspace/ironlog-push.sh` (SSH over port 443 — PATs 403), byte-verify
`git hash-object index.html` against the GitHub blob SHA, then server-verify
the badge + compare UI in the served bundle. Warn Eric his iPhone PWA may show
v109 until its service worker updates (fully close/reopen).
