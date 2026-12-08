# Existing storage contract (v4.4.0)
Current key: man-of-steel-profiles-v1. Legacy key: bowflex-web-v1.
Envelope: {active, items}; each profile has id, name, routine, data, and may have plans, activePlan, trainingGoal, measurements and appearance/music preferences.
Data: {day, drafts, history}; draft sets have w (lb), r (repetitions or seconds), c (completed), optional rir. History entries have date, name, optional planId, exercises and sets; timed exercise flag is optional.
Do not rename keys or change existing values in the initial refactor. Existing profile backup JSON is a separate import/export contract; keep it compatible.
Future schema changes: add explicit schemaVersion, validate before migration, retain original bytes until successful write, test legacy/current/invalid fixtures and quota failure. Never infer a successful backup from a failed write.
