# Changelog

### Forge branding preview
- Use page-specific headings matching navigation and remove redundant section titles.
- Add procedural fire and flying sparks on startup; update vector anvil logo.
- Rename visible app branding to The Forge and coaching tab to ForgeForm.
- Add ember theme and reduced-motion-aware launch animation.
- Preserve profile keys, backup format and app origin.
- Selected background artwork and raster app icons still need integration.

All notable documented changes to Man of Steel Training are recorded here, newest first. Historical version labels are preserved as originally published. Dates are omitted where not verified. Update this file with each notable change; keep user-facing release notes and version metadata synchronized when publishing.

## v5.0.0 staging candidate

- Full, naturally scaled Focus exercise illustrations open an enlarged guide, with no duplicate overlays.
- Resume opens at the first unfinished set; the next target is informational and never changes weights automatically.
- Guided custom-program creation opens the completed first workout directly.
- Both static packages validate all 34 exercise sheets; staging and production use separate storage/cache namespaces.
- Existing workout data requires no migration. ForgeForm movement summaries remain optional and local.
- Before production: physical iPhone camera/record/replay, touch, airplane-mode, and backup/restore checks; separate approval required. Roll back to the prior known-good staging artifact while retaining stored profiles.

## Unreleased — v5.0 Architecture and Sustainability

### Changed
- Resume unfinished workouts at the next unchecked set from Home.
- Show the next progression target beside previous sets in Focus mode without changing logged values.
- Package and validate exercise photos for both build modes and cache the guides for offline use.
- Separate the HTML shell, CSS, application controller and startup script.
- Extract shared validation and timer utilities, workout draft/session logic and analytics calculations into independent scripts.
- Centralize profile persistence behind a storage adapter while retaining existing storage keys and payload compatibility.
- Update the service worker to cache extracted application assets.

### Fixed
- Block writes when existing profile data is unreadable or has an unsupported schema version, reducing the risk of overwriting saved workouts.
- Retain the legacy storage key when migrating legacy workout history.

### Engineering
- Establish a separate architecture development branch and draft pull request; production remains unchanged.
- Add architecture and data contract documentation, developer setup instructions and AGENTS.md development rules.
- Add 14 automated regression tests covering version comparisons, timers, validation, syntax, offline assets, workout drafts, session selection, analytics, records and storage failure scenarios.
- Add GitHub Actions regression checks.

### Release gates (not yet completed)
- Further module extraction, explicit schema migrations, browser end-to-end testing and real-device validation.

## Historical releases

### 4.4.0 — Training Intelligence

- Weekly muscle heat map and training report.
- Automatic personal records for weight, repetitions and timed sets.
- Optional reps in reserve per set, with effort-aware progression guidance.

### 4.3.0 — Training Goals & Smart Workouts

- Improved iPhone input sizing and zoom-aware navigation.
- Training goals, optional body measurements and history-based progression guidance.
- Exercise guides with illustrated movement cues and integrated timed sets.

### 4.2.1 — Camera & Recording Review

- Full-screen camera with hidden navigation and compact controls.
- Stay in camera mode after recording, with manual stop and optional countdown.
- Unified rep counting, depth results, synchronized playback skeleton and angle chart.

### 4.2.0 — Live Form Coach

- Full-viewport camera with fixed record, stop, zoom and exit controls.
- Automatic squat tracking and live depth feedback with confidence-aware colors.
- Timestamped pose samples and downloadable recording analysis.

### 4.1.6 — Workout Import & Export

- Import a shared workout program from a JSON file or pasted JSON.
- Export individual saved programs without personal profile data or workout history.
- Preview imported training days and exercises before saving as a separate program.

### 4.1.5 — Updates & What's New

- In-app notification when a newer release is available.
- Update now or dismiss until the next app launch.
- Release history and manual update check in Profile.

### 4.1.4 — Exercise camera defaults

- Goblet squat prefers Back Triple Camera and device default; bench press prefers landscape.

### 4.1.3 — Advanced camera controls

- Camera source selection, supported hardware zoom, orientation and expanded preview.

### 4.1.2 — Camera improvements

- Camera resolution diagnostics and distinct recording status.

### 4.1.1 — Profile portability

- Import a profile from a JSON backup without replacing another profile.

### 4.1 — Form Coach phase 2

- Experimental squat tracking, joint angles, rep counting and short local video clips.

### 4.0 — Form Coach phase 1

- Guided camera preview and setup.

### 3.9 — Resume workout

- Reopen a saved session as an editable draft.

### 3.8 — Daily workout tracking

- Select scheduled weekday and carry forward previous sets.

### 3.7 — Saved workout programs

- Switch between multiple saved routines.

### 3.6 — Profile management

- Back up, rename and delete profiles.

### 3.5 — Training soundtracks

- Save and launch music playlists.

### 3.4 — Dashboard cleanup

- Simplified dashboard header.

### 3.3 — Navigation refresh

- Bottom navigation icons.

### 3.2 — Profile entry and library

- Profile selection and preset programs.

## Earlier development

Versions preceding 3.2 are not included in the current in-app release history. Recover additional entries from verified historical commits or release records when available; do not invent version details.
