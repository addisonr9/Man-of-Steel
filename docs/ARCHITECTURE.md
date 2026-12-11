# Architecture and sustainability (v5 target)
Baseline: v4.4.0, commit d048fe081d116e603daec5f68060289d4ac3c0f9.
The current PWA uses classic browser JavaScript, DOM rendering, localStorage and a service worker. The initial refactor separates HTML, CSS, app script and startup script without rewriting business logic.
## Target boundaries
- workouts: routines, drafts, completion and progression
- exercises: library and guidance
- form-coach: camera lifecycle, pose estimation, replay; experimental, not medical advice
- analytics: records, weekly reports and effort
- profiles: identity, preferences and plans
- timers: rest and timed sets
- storage: serialization, versioned migrations, backup and restore
- UI: rendering and event handling
Dependencies should flow from UI to domain services to storage adapters; domain calculations should not depend on the DOM. Preserve offline use and avoid adding a framework until justified.
## Known risks
Shared mutable state, compressed source, local-only data, camera/device variability, service worker cache/version coordination. Do not silently overwrite invalid storage. Validate imported data and test round trips. Cloud sync/authentication and video retention require separate privacy and security designs.
## Release gate
Automated syntax and regression tests, real iPhone camera and offline tests, backup/restore verification, reviewed pull request, synchronized release metadata and cache revision. Do not deploy until these pass.

## Implemented domain boundaries
`src/workout-domain.js` builds drafts and finds prior sessions; `src/analytics-domain.js` calculates weekly totals and records using a supplied timed-exercise classifier; `src/profile-storage.js` owns persistence and blocks writes after an unreadable load. These are classic scripts, not ES modules. UI and camera logic remain in app.js.

## Feature boundaries
Form coach, timers, training preferences, exercise library and analytics UI are now separate classic scripts loaded before app.js. They still share browser globals; this is an incremental extraction, not full dependency isolation. Profile orchestration, main render and event handlers remain in app.js. Staging packaging uses separate storage/cache names; see STAGING.md.
