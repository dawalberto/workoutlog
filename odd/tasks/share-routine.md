# Share a routine

## Objective

Let users copy a compact, readable text summary of the routine they are viewing.

## Problem

Users currently have no quick way to share an individual routine outside WorkoutLog.

## Scope and constraints

- Add a share button to the routine header that copies the routine name and exercise prescriptions to the clipboard.
- Keep the summary concise and Spanish, including sets, repetitions, and rest while handling different set configurations.
- Confirm success or failure through the existing toast feedback.
- Do not add dependencies, persisted data, or backend changes.

## Tasks

- [x] `copy`: Format a routine summary and copy it using the browser clipboard API.
- [x] `ui`: Add an accessible, touch-friendly share action to the routine header.
- [x] `review`: Review the diff and record verification evidence.

## Acceptance criteria

- A user can copy the currently viewed routine with one tap.
- The copied text names the routine and each exercise, showing set/repetition counts and rest compactly.
- Clipboard failures receive Spanish feedback; routine data remains unchanged.

## Verification evidence

- Modern Web Guidance search was attempted; the CLI could not run because the environment provides Node 20.9.0 while the CLI requires Node 22 or newer.
- `git diff --check`: passed.
- `python3 -m json.tool src/data/translations.json`: passed.
- `pnpm lint`: blocked because this environment has Node 20.9.0 / pnpm 8.15.1 and no `node_modules`; TypeScript 7 options and Vite type declarations are unavailable.
- `pnpm build`: blocked because dependencies are not installed (`@tailwindcss/vite` is missing).
- `pnpm install --frozen-lockfile`: could not run because the available pnpm 8.15.1 rejects this repository's workspace configuration; the project requires pnpm 10.25.0.
- No tests were added or run.

## Progress and next step

- Confirmed routine content is available in `useRoutineHeader`, the shared toast uses the existing Zustand `notify` action, and the feature needs no storage or sync changes.
- Implemented clipboard sharing from both routine modes. The copied text compacts equal repetitions (for example `3×5 · descanso 2 min`), lists differing repetitions/rest values, and marks optional exercises.
- Added Spanish UI strings to the English, Chinese, Hindi, and French dictionaries.
- Next: review the changes in the app with the project Node 24 / pnpm 10 toolchain.
