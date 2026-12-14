# Share a routine

## Objective

Let users copy a compact, readable text summary of the routine they are viewing.

## Problem

Users currently have no quick way to share an individual routine outside WorkoutLog.

## Scope and constraints

- Add a share button to the routine header that copies the routine name and exercise prescriptions to the clipboard.
- Keep the summary concise and Spanish, including sets, repetitions, weights in the configured unit, and rest while handling different set configurations.
- Confirm success or failure through the existing toast feedback.
- Do not add dependencies, persisted data, or backend changes.

## Tasks

- [x] `copy`: Format a routine summary and copy it using the browser clipboard API.
- [x] `ui`: Add an accessible, touch-friendly share action to the routine header.
- [x] `review`: Review the diff and record verification evidence.

## Acceptance criteria

- A user can copy the currently viewed routine with one tap.
- The copied text names the routine and each exercise, showing set/repetition counts and rest compactly.
- Exercise weights appear in the unit selected in Settings, including separate values when set weights differ.
- Clipboard failures receive Spanish feedback; routine data remains unchanged.

## Verification evidence

- Modern Web Guidance search was attempted; the CLI could not run because the environment provides Node 20.9.0 while the CLI requires Node 22 or newer.
- `git diff --check`: passed.
- `python3 -m json.tool src/data/translations.json`: passed.
- The first GitHub CI attempt found stale full-markup snapshots after the header change. Replaced those broad snapshots with focused assertions for the edit fields, active-workout progress, and share button.
- GitHub Actions run 122: `pnpm test`, `pnpm lint`, and `pnpm build` passed on Node 24 / pnpm 10.25.0. The Edge Function job also passed; the database job is still running.
- GitHub Pages pull-request build run 95 passed before the test-only adjustment.
- Local `pnpm lint` and `pnpm build` remain unavailable because this environment has Node 20.9.0 / pnpm 8.15.1 and no `node_modules`.

## Progress and next step

- Confirmed routine content is available in `useRoutineHeader`, the shared toast uses the existing Zustand `notify` action, and the feature needs no storage or sync changes.
- Implemented clipboard sharing from both routine modes. The copied text compacts equal repetitions (for example `3×5 · descanso 2 min`), lists differing repetitions/rest values, and marks optional exercises.
- Added Spanish UI strings to the English, Chinese, Hindi, and French dictionaries.
- Updated routine view characterization coverage to check meaningful markup without snapshots of the entire page.
- Next: confirm all GitHub Actions checks, merge the release PR, and verify the Pages deployment.

## Follow-up: include set weights

- [x] `weight-format`: Include each exercise's weight values and the unit selected in Settings in the copied summary.
- [x] `weight-tests`: Cover matching and varied set weights, decimal formatting, and both supported units.
- [x] `weight-verify`: Run the focused test, lint, and build checks; publish the correction.

### Follow-up progress

- Moved the share formatter into `src/utils/routineShare.ts` so set weights and repetitions can be verified as pure formatting behavior.
- The first follow-up CI run passed the focused formatter tests and found that `displayedWeightUnit` exposed a broader `string` type than its actual preference value. Narrowing its return type to `WeightUnit` before rerunning CI.
- GitHub Actions run 131 passed `pnpm test`, `pnpm lint`, `pnpm build`, database checks, and Edge Function checks; GitHub Pages pull-request build run 100 passed.
- Next: merge PR #21 and confirm the production Pages deployment.
