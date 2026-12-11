# Exercise illustrations

Use reviewed `<slug>-sheet.jpg` images for both Focus and Library. The build fills in the original ten from `forge-exercise-images-bundle.zip` when they are not present directly, validates all 34, and removes both source ZIPs from published artifacts. Keep `GUIDE_PHOTOS` and the service worker allowlist in sync; advance the cache revision when replacing images.

Build with `node scripts/build-staging.cjs` for staging or `node scripts/build-static.cjs production` to validate a local release artifact. Neither command publishes. Do not upload personal photos or unreviewed files.
