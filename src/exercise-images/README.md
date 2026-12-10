# Exercise illustrations

Keep the reviewed JPEGs in `forge-exercise-images-bundle.zip`. The shared static build extracts only the expected root-level filenames: `<slug>-1.jpg` through `<slug>-3.jpg` for the Library, and `<slug>-sheet.jpg` for Focus. Keep `GUIDE_PHOTOS` in `../exercise-library.js` and the service worker guide list in sync. When replacing images, bump the service worker cache revision so offline installs can refresh them.

Build with `node scripts/build-staging.cjs` for staging or `node scripts/build-static.cjs production` to validate a local release artifact. Neither command publishes. Do not upload personal photos or unreviewed files.
