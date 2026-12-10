# Workout timer details

## Objective
Make timer feedback match a completed set and make displayed workout estimates understandable without adding manual tracking steps.

## Scope
- TIMER-1: Undo a set and cancel only its own rest, including any pending alert through the existing timer lifecycle.
- TIMER-2: Resolve the active exercise by stable identity, even when two cards have the same title. Keep legacy timers readable.
- TIMER-3: Include estimated work for the first set when using historical durations; preserve histories and avoid double counting or extra taps.
- TIMER-4: Label historical, planned, and mixed time estimates where users see them, with translated labels.

## Constraints
No destructive history edits, database migrations, or new dependencies. Preserve the interleaved-exercise exclusion.

## Verification
Cover matching and unrelated rest timers, duplicate titles, history threshold and fallback, and source labels. Run frontend tests, type checking, and production build before releasing.
- Verified 374 tests across 55 files, including actual set-button callbacks, paused and unrelated rests, duplicate exercise titles, historical/formula/mixed estimates and rendered labels. Type checking, production build and diff check passed.
