# Exclude interleaved exercise durations

## Objective
Prevent work on one exercise from inflating another exercise's historical duration estimate.

## Scope and acceptance
- DUR-1: Checking a set for a different exercise invalidates the measurement of any other exercise with a pending timing in the same routine session.
- DUR-2: Preserve completed-set IDs, already finished exercise timings, and history. Viewing another card without checking a set has no effect. Removing a check does not interrupt another exercise by itself.
- DUR-3: If an interrupted exercise still has checked sets, finishing it does not start a new measurement mid-exercise. No storage format changes, migrations, or historical edits.

## Verification
- Store regression tests cover mixed and sequential exercises, incomplete samples, and checking versus unchecking.
- Run the test suite, type check, and production build before releasing.
- Verified: regression failed on the original logic (recorded 150 s), then passed after the fix. Full Vitest suite: 365 tests. TypeScript check and Vite production build passed.
