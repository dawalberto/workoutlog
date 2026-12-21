# Startup logo correction

## Objective
Show the RepNami brand icon consistently during static and React startup.

## Problem and scope
The startup flame uses a heavy outline on a filled path, obscuring its silhouette. Keep the existing startup readiness gates and dark background intact. The portfolio image is handled in its own repository.

## Tasks
- [x] S1 — Align both startup views with the brand icon and cover their markup.
- [x] S2 — Run tests, typecheck and build; record results.

## Acceptance criteria
- Static and React startup show the same single icon with no doubled outline.
- The application remains gated until its existing readiness conditions are met.

## Progress
Both views now use the same square SVG with a single flame silhouette. The
asset is included by the existing PWA SVG precache pattern.

Verification passed with Node 24. `pnpm test` passed 377 tests in 56 files,
`pnpm lint` and `pnpm build` passed. The build reported the existing
large-chunk warning.
