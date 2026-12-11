# Forge v5 release gates

- [ ] Confirm all checks pass on exact release commit.
- [ ] Verify clean first launch, profile creation, program selection and navigation on iPhone.
- [ ] Verify existing profile import, backup and restore using a synthetic fixture.
- [ ] Verify workouts, timers, history, analytics and offline reopen.
- [ ] Verify ForgeForm camera permission, recording and replay on device.
- [ ] Verify install icons, selected background and reduced motion.
- [ ] Run `node scripts/build-static.cjs production`; verify the resulting artifact preserves production identity and contains all required exercise images.
- [ ] Confirm approved production hosting serves the built output at the existing URL/scope; repository-root Pages alone will not unpack the ZIP.
- [ ] On physical iPhone staging, open a Library movement panel and a Focus poster for an exercise you have not viewed, after first completing an online app install and then switching to airplane mode.
- [ ] Preserve existing production URL and storage keys; record prior main commit for rollback.
- [ ] Review privacy and commercial trademark risks separately before public monetization.
- [ ] Obtain explicit owner approval before merging to main.
