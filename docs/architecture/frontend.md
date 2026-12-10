# Frontend architecture

Structure and conventions of the React PWA in `src/`, and where to extend it.

Last verified: 2026-11-04

## At a glance

- React 19 + Vite 8 + Tailwind CSS v4, TypeScript, PWA via `vite-plugin-pwa`.
- **No router.** State lives in the Zustand store ([`src/store/`](../../src/store/)); components read it through `useAppStore` selectors and per-component hooks. Persistence and sync are lifecycle adapters; do not add React context or another global state mechanism ([ADR 0009](../decisions/0009-zustand-app-store.md)).
- UI translations are bundled in `src/data/translations.json` and selected through the device preferences in the Zustand store. User-authored content is not translated.

## Folder structure

| Path | Contents |
|---|---|
| [`src/main.tsx`](../../src/main.tsx) | Entry: `registerSW({ immediate: true })`, renders `<App />` in `StrictMode`. |
| [`src/App.tsx`](../../src/App.tsx) | Thin composition root: bootstrap, readiness gates, shell, and global overlays. |
| [`src/types.ts`](../../src/types.ts) | Domain types (`Routine`, `Exercise`, `WorkoutSet`, `ExerciseDefinition`, `AppTab`, …). |
| [`src/types/database.types.ts`](../../src/types/database.types.ts) | Supabase-generated DB types (regenerated with `pnpm db:types`; see [backend](backend.md#type-generation)). |
| `src/components/` | Shell, tab, modal, and feature components; generic reusable leaves use focused props. |
| `src/hooks/` | Lifecycle adapters, feature hooks, and per-component hooks grouped by feature. |
| [`src/store/`](../../src/store/) | Zustand app store, domain slices, selectors, and persistence adapter. |
| `src/services/` | `db.ts` (IndexedDB), `sync-queue.ts`, `cloud-sync.ts`, `supabase.ts`, `auth.ts`. |
| `src/utils/` | Pure helpers including `exerciseCatalog.ts`, `rmLogs.ts`, `routineView.ts`, and `restTimer.ts`. |
| [`src/data/initialData.ts`](../../src/data/initialData.ts) | Starter routines/exercises created as private, editable user records. |
| [`src/index.css`](../../src/index.css) | Tailwind import, CSS variables, custom utility classes. |

`App.tsx` mounts the app bootstrap and composes the shell. Shared state and actions live in the store; component hooks select state and actions, while local form/view state remains in feature hooks. Persistence, auth, and sync are lifecycle adapters. Components and feature hooks do not import `src/services/*` directly; pure logic stays in `src/utils`.

## App composition and navigation

- Navigation is `activeTab` in the Zustand UI slice; the enum in [`src/types.ts`](../../src/types.ts) defines `ROUTINES`, `EXERCISES`, `RMS`, `HISTORY`, and `DIARY`.
- [`BottomTabBar`](../../src/components/BottomTabBar.tsx) renders the tabs ("Rutinas", "Ejercicios", "RMs", "Historial", "Diario").
- Selecting a routine replaces the tab content with [`RoutineView`](../../src/components/RoutineView.tsx), in edit ("Editar") or execute ("Entrenar") mode.
- [`TabContent`](../../src/components/TabContent.tsx) selects the active view; [`AppShell`](../../src/components/AppShell.tsx) composes navigation and shell UI, and [`GlobalOverlays`](../../src/components/GlobalOverlays.tsx) mounts app-wide overlays.
- The sidebar opens Settings for the interface language, the kg/lb weight label, and backup import/export. Device preferences are stored in IndexedDB independently of account sync and backups; changing the unit changes labels without converting values. An explicit language choice persists, otherwise the browser preference is used with a Spanish fallback.
- `App.tsx` has readiness gates and no router. Auth and sign-out orchestration are published by lifecycle adapters and store actions. While signed in and online, the gate keeps `Cargando datos...` until sync eligibility resolves and the first cloud sync pass for the owner settles, so transferred guest data never renders before the account's server collections; offline, sync-disabled, and sync-error outcomes release the gate.
- `GlobalOverlays` includes `SidebarMenu`, `RmRecordAlertModal`, `WorkoutSummaryModal`, `DataBackupModal`, `RestTimerBar`, `ToastNotification`, `SignOutConfirmDialog`, and `AnalyticsConsentBanner`.
- There are no URLs per screen; browser back/forward does not navigate tabs.

## Hooks

The store owns shared state and actions. Components and per-component hooks use selectors; lifecycle adapters own persistence, auth, and sync service interactions.

| Hook | Responsibility |
|---|---|
| [`useAppBootstrap`](../../src/hooks/useAppBootstrap.ts) | Mounts `useAuth`, `useStorageLifecycle`, `useSync`, `useRestPush`, and `useAnalytics` once; supplies persisted data to sync and refreshes the store after sync. |
| [`useStorageLifecycle`](../../src/hooks/useStorageLifecycle.ts) | Connects the persistence adapter to the app lifecycle: scope hydration, guest transfer, legacy `localStorage` migration, and reactive persistence. Writes wait for hydration. |
| [`useAuth`](../../src/hooks/useAuth.ts) | Supabase session and auth lifecycle; publishes account state and registers auth commands in the store. Sign-out coordinates final sync, pending-change confirmation, and local cleanup. |
| [`useSync`](../../src/hooks/useSync.ts) | Online status and push/pull lifecycle; publishes sync state and registers sync commands in the store. Sinks queued changes reactively and suppresses retries for an unchanged failed queue until Retry or a queue change. |
| [`useRestPush`](../../src/hooks/useRestPush.ts) | Primes browser push, loads the existing subscription, and reconciles signed-in timer state with subscription/schedule RPCs through the serial rest-push controller. |
| [`useAnalytics`](../../src/hooks/useAnalytics.ts) | Optional GA4 lifecycle adapter. Loads official `gtag.js` when `VITE_GA_MEASUREMENT_ID` is a `G-` ID, applies Consent Mode v2 (Advanced mode), and sends screen/product events (cookieless when unconsented, full storage after consent). |
| [`useExerciseCatalog`](../../src/hooks/useExerciseCatalog.ts), [`useExerciseDiary`](../../src/hooks/useExerciseDiary.ts), [`useRoutineViewState`](../../src/hooks/useRoutineViewState.ts), [`useRmLogActions`](../../src/hooks/useRmLogActions.ts) | Existing feature hooks select shared store state/actions and retain feature-local filters, forms, and view state where needed. |
| `src/hooks/shell/`, `routine/`, `exercise-catalog/`, `rm-logs/`, `workout-history/`, `data-backup/` | Hooks for individual container components; each selects its state and actions rather than receiving pass-through props from App. |
| [`useWorkoutTimer`](../../src/hooks/useWorkoutTimer.ts), [`usePWAInstall`](../../src/hooks/usePWAInstall.ts) | Elapsed workout time and PWA install prompt handling. |

## Component conventions

- `export const Name: React.FC<NameProps> = (...) => { ... }` with `interface NameProps` in the same file. Export the props interface only when another module imports it; otherwise keep it module-private.
- Field edits commit on **blur**, not per keystroke (e.g. [`ExerciseCard`](../../src/components/ExerciseCard.tsx); covered by [`tests/exercise-card.test.tsx`](../../tests/exercise-card.test.tsx)). This keeps the outbox from filling with intermediate values.
- Full rules and examples: [coding standards](../standards/coding-standards.md).

Signing out removes all local state for the signed-in owner, including queued changes and sync metadata. Guest data is transferred into the owner scope at sign-in, so sign-out also clears the guest scope and legacy collection keys; guest hydration then restores first-run starter data.

## Styling and design system

- Tailwind v4 via `@import "tailwindcss"` ([`src/index.css`](../../src/index.css) line 1); CSS variables (lines 4–20); custom classes `.neon-glow`, `.neon-glow-lg`, `.cyan-glow`, `.glass-panel`, `.glass-nav`, `.animate-slide-up`, `.scrollbar-none` (lines 49–112).
- Design system "Neon Bento" (dark surfaces, `#00FF87` primary, 48 px touch targets, ≥16 px inputs, safe-area insets). Tokens and rules live in the UI skill — do not duplicate them: [`.github/skills/workoutlog-ui-style/SKILL.md`](../../.github/skills/workoutlog-ui-style/SKILL.md) and its [design tokens reference](../../.github/skills/workoutlog-ui-style/references/design-tokens-and-ux-laws.md).

## PWA and service worker

- Configured in [`vite.config.ts`](../../vite.config.ts): `registerType: 'autoUpdate'`, Workbox `globPatterns` precache, `NetworkOnly` runtime caching for Google tag/analytics hosts, manifest `lang: es`, `devOptions.enabled: true` (SW also runs in dev).
- `src/main.tsx` registers the SW immediately. Production `pnpm build` emits `dist/sw.js` and imports the classic `public/push-sw.js` handler through Workbox; that script handles push notifications and notification clicks under the `/workoutlog/` scope.
- The development service worker is a module worker, so the production-only `importScripts` entry is not used by `devOptions`. Exercise real push delivery with a built preview or deployed PWA.
- Icons/OG images are generated by `pnpm generate:assets` ([`scripts/generate-assets.js`](../../scripts/generate-assets.js), uses `sharp`).

## Timers, push, and audio

- Rest-timer state and actions (`startRestTimer`, `pauseRestTimer`, `resumeRestTimer`, `extendRestTimer`, and `closeRestTimer`) live in the store. [`ActiveRestTimer`](../../src/types.ts) keeps `targetEndTime` for running timers and `pausedRemainingMs` for paused timers; [`src/utils/restTimer.ts`](../../src/utils/restTimer.ts) provides the pure timer calculations and hydrates, expires, saves, and clears the `sessionStorage` value. [`RestTimerBar`](../../src/components/RestTimerBar.tsx) derives pause and remaining-time state from the stored timer. New timers are associated with their exercise and set IDs, so duplicate exercise names select the correct card, and undoing a check dismisses only the rest for that set. Legacy timer data may lack these IDs.
- [`useRestPush`](../../src/hooks/useRestPush.ts) subscribes signed-in users after they tap the Spanish prompt, then serially registers, schedules, and cancels server notifications as timer state changes. Guest timers remain local-only. The pure plan in [`src/utils/restPush.ts`](../../src/utils/restPush.ts) deduplicates schedules by timer deadline and leaves already-due pushes in flight; RPC failures keep local feedback available and retry on a later state change or reconnect.
- [`src/services/rest-push-controller.ts`](../../src/services/rest-push-controller.ts) serializes RPCs, registers once per account/endpoint, and publishes whether the current timer is armed. Browser-only push APIs live in [`src/utils/pushBrowser.ts`](../../src/utils/pushBrowser.ts); the RPC wrappers are confined to [`src/services/push.ts`](../../src/services/push.ts).
- On completion, the local chime remains in the existing `ambient` audio session and vibration stays local. The service worker reports the delivered schedule ID to clients; the lifecycle adapter records its receipt time and whether the page was visible. A hidden page plays its local beep and vibration after four seconds without matching delivery, or as soon as it becomes visible; a matching notification delivered while hidden suppresses duplicate local feedback, while foreground delivery stays paired with the local alert because the system notification is silent. The service worker closes stale notifications when the app returns to foreground or the timer is dismissed.
- The prompt explains that iOS/iPadOS users need the app installed to the Home Screen. Browser push setup requires `VITE_VAPID_PUBLIC_KEY`; generate it with `pnpm push:vapid` and never expose the corresponding private key.

## Extension points

### Adding a tab

1. Add a value to `AppTab` in [`src/types.ts`](../../src/types.ts).
2. Add the item (Spanish label, lucide icon) to [`BottomTabBar`](../../src/components/BottomTabBar.tsx).
3. Add the view to [`TabContent`](../../src/components/TabContent.tsx); give its container a per-component hook to select store state and actions.
4. Follow the [UI skill](../../.github/skills/workoutlog-ui-style/SKILL.md) for layout and safe areas.

### Adding a hook

1. For a container, add a focused hook under the matching `src/hooks/<feature>/` folder; keep feature-local form/view state there.
2. Select shared state and actions through `useAppStore`; use narrow selectors (and `useShallow` for shallow object selections). Keep persistence in the lifecycle adapter.
3. Call the hook from its component. Pass only presentation-specific values to generic reusable leaves.
4. Add Vitest tests for its logic where feasible ([testing strategy](../standards/testing-strategy.md)).

### Adding a persisted (and synced) collection

This touches IndexedDB, the outbox, Supabase, and backups. Follow the ordered checklist in the [frontend–backend strategy](frontend-backend-strategy.md#checklist-add-a-synced-field-or-table). Never add a collection that persists locally but is silently excluded from sync without documenting it.

### Exercise image library

Bundled exercise cover photos live in `src/assets/exercises/` and are auto-enumerated with `import.meta.glob` in [`src/utils/exerciseImages.ts`](../../src/utils/exerciseImages.ts); adding a file there is enough, with no manifest to maintain. A chosen photo is stored in the synced `imageUrl` as a stable key (`library:<slug>`) and resolved to the current content-hashed asset URL at render time by `resolveExerciseImageUrl` (used by [`ExerciseThumbnail`](../../src/components/ExerciseThumbnail.tsx) and [`ExercisePreviewModal`](../../src/components/exercise-catalog/ExercisePreviewModal.tsx)), so stored values survive redeploys. Custom images keep storing their raw URL. [`ExerciseImagePicker`](../../src/components/ExerciseImagePicker.tsx) is the cover field (album plus custom URL) used by the catalog form and the in-the-moment custom form.

To add a photo: drop a 1:1 file named in kebab-case English (for example `bulgarian-split-squat.webp`, `.png`, `.jpg`, or `.jpeg`) into `src/assets/exercises/`, and optionally add its Spanish label to `EXERCISE_IMAGE_LABELS` in the same module (otherwise the filename is humanized). No manifest or script to run; the album, search, and service-worker precache pick it up on the next build. Never rename or delete a shipped file: selections are stored as `library:<slug>`, so a missing file falls back to the initials placeholder — add a new file instead.

## Known debt

| Item | Evidence |
|---|---|
| App remains the composition root for readiness gates and shell composition | [`src/App.tsx`](../../src/App.tsx) |
| Real-device notification sound, vibration, and delivery timing still need platform verification | `TODO(human): test with an installed iOS PWA and Android browser using the deployed push configuration.` |

`metadata.json` and the `DISABLE_HMR` check in [`vite.config.ts`](../../vite.config.ts) are intentionally retained so the repository can be reopened in Google AI Studio; do not remove them.

## Google Analytics 4

- Optional. `VITE_GA_MEASUREMENT_ID` must match `G-…`; otherwise the adapter is a no-op and the consent banner stays hidden.
- Official `gtag.js` is injected at runtime with Consent Mode v2 (Advanced mode). Defaults deny analytics and ads storage. Unconsented and rejected hits travel as cookieless pings for Google's behavioral modeling. Accepting grants `analytics_storage` for full cookie and client storage; ads consents remain denied.
- Consent is stored in IndexedDB under `device:analytics_consent_v1` so guest and owner cleanup do not reset it. It is not part of the sync contract or JSON backups.
- Tab changes send `page_view` to `/workoutlog/<tab>`. Product events cover login, workout start/complete, exercise creation, PWA install, and backup export/import. Payloads are counts and durations only — no user id, email, or exercise names.
- Users can change the choice later from the sidebar ("Estadísticas de uso").

## Related

- [Architecture overview](overview.md)
- [Frontend–backend strategy](frontend-backend-strategy.md)
- [Coding standards](../standards/coding-standards.md)
- [Testing strategy](../standards/testing-strategy.md)
- [ADR 0006 – App state in hooks, no router](../decisions/0006-app-state-in-hooks-no-router.md)
- [UI style skill](../../.github/skills/workoutlog-ui-style/SKILL.md)

### Exercise duration estimates

An exercise's estimate uses its historical mean after three complete executions in the same routine with the same ordered set repetitions and weights. Otherwise it uses the existing repetition-and-rest estimate. Each complete measurement spans the first checked set through the last checked set, plus the last set's configured rest. The displayed historical estimate adds estimated active time for the first set, which ran before the first check. This adjusts how existing measurements are used without rewriting history or requiring a start action. Duration labels indicate whether the estimate uses history, planned sets and rests, or both for a routine. Unchecking a set retains an existing first check time. If a set of another exercise is checked while a measurement is open, that measurement is discarded without removing any set checks or previously stored history. Opening or collapsing a card alone has no effect. Incomplete and legacy partial exercises do not yield measurements. Measurements are stored with workout history, included in backups, and synced; deleting a history entry also removes its measurement. Changing a configuration selects another cohort, so restoring a previous configuration restores its measurements. Routine estimates use the same exercise estimates plus the existing transition allowance.

## Public search document

The static HTML contains public product guidance outside the React root, so it remains readable without JavaScript and after app startup. It uses an explicit Spanish language attribute independently of the app language preference. Metadata, sitemap, manifest ownership, and Search Console follow-up are documented in [Public search presence](../standards/seo.md).
