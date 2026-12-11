# Existing storage contract (v4.4.0)
Current key: man-of-steel-profiles-v1. Legacy key: bowflex-web-v1.
Envelope: {active, items}; each profile has id, name, routine, data, and may have plans, activePlan, trainingGoal, measurements and appearance/music preferences.
Data: {day, drafts, history}; draft sets have w (lb), r (repetitions or seconds), c (completed), optional rir. History entries have date, name, optional planId, exercises and sets; timed exercise flag is optional.
Do not rename keys or change existing values in the initial refactor. Existing profile backup JSON is a separate import/export contract; keep it compatible.
Future schema changes: add explicit schemaVersion, validate before migration, retain original bytes until successful write, test legacy/current/invalid fixtures and quota failure. Never infer a successful backup from a failed write.

The storage adapter now rejects unreadable or unsupported-version current data without overwriting it or falling back to legacy data. Legacy data is loaded only when the current key is absent. Existing unversioned payloads remain supported; a full versioned migration system is not yet implemented. A failed initial read locks writes for the current session.

## v5 additive schema
Successful writes add schemaVersion: 1 to the envelope while retaining every existing field. Unversioned payloads remain readable. Unknown versions are rejected on load and rechecked before write. No keys are renamed. This is not a full concurrency or recovery system: same-version multi-tab edits can still conflict. Back up before upgrades and verify recovery on device.

## Optional profile avatar
`avatar` is absent/null for initials, one of six approved preset identifiers, or a bounded local JPEG data URL (100,000 characters maximum). Personal photos are center-cropped to 192×192. Included in profile backups and validated on import; older backups remain compatible. No new storage keys or schema migration.

## Equipment and weekly training (initial implementation)
Optional `equipment` is null/unconfigured or an array of approved equipment identifiers. Included in profile backups. Calendar maps existing routine indices without reordering; adding a rest-day workout appends a recurring routine day. Permanent swaps replace only an exercise with no completed sets and reset its own draft rows to zero starting weight. Existing history is not rewritten. Session-only substitutions and one-off rest-day workouts require separate session data modeling and are not part of this change.

## Goal targets and pose export
Training goal changes affect new drafts and replacement exercises, not stored routines or existing drafts/history. Timed exercises keep their duration. Pose analysis JSON v3 adds phase and estimated torso/hip angle samples and per-rep hip displacement and torso lean; raw clips remain local. Detection thresholds are provisional and not clinically validated.

## Weekly completion and rest-day picker
Completion uses saved history in the current local Monday–Sunday week, scoped to the active plan. Unique workout names map to their scheduled slot; repeated sessions count once. Legacy history without plan ID counts only for the initial plan. Rest-day custom/library/copy choices append a recurring day with a unique name; source programs and existing history are not changed. Numeric log fields use text with numeric/decimal keyboards to support select-all; empty or malformed input preserves the last valid value. No storage migration.

## Experimental ForgeForm movement families
Squat exports retain schema v3; curl, press, raise, hinge and pushup use v4 with rangeTargetReps and exercise-specific 2D angle samples and rep metrics. No profile storage migration. Clips remain local. Acceptance requires node --test, camera/record/replay checks on iPhone, confidence-loss checks and exercise-specific range validation. Roll back by reverting the feature PR. Thresholds are provisional, not safety assessments.

## Optional movement summaries
Active profile data may contain formHistory (maximum 300 records). Explicit save stores only id, mode, date, algorithm version, detected count, target count, mean detected duration and valid-sample ratio. No clips or landmarks. Profile backups include this optional field and import validates it; older backups remain compatible. Clear history requires confirmation and leaves workout logs intact. No automatic deletion when full. Validate save, duplicate prevention, profile isolation, backup/import and deletion on device before release; revert feature PR to roll back UI and writers.
