# GitHub workflow — Brian Shipella / SHIPELLA.STUDIO

Repository: https://github.com/shipella/MEMA-HOLDINGS-REWORKED (public).

## Recommended checkout

The audited publishing checkout is `E:\OPENCODE_PROJECTS\.github-publishing\MEMA-HOLDINGS-REWORKED`.
It contains the uploaded source and credential placeholders. Use this checkout for clean, reviewed updates.

This original application folder is also linked to the repository. Its original runnable source, local secrets, dependencies and build files were preserved, so it may intentionally differ from the sanitized upload. No reset, clean or force push was performed. Existing local Git history/indexes were preserved.

## Update safely

1. Review `git status` and `git diff --stat`.
2. Copy only intended source changes to the publishing checkout.
3. Replace real credentials with local configuration or safe placeholders before staging.
4. Stage specific source files; review the staged diff.
5. The local pre-commit guard blocks known secret patterns, signing-password defaults, build outputs and installer files.
6. Commit and use a normal `git push`. Never force-push merely to resolve divergence.

`.gitignore` does not untrack files already committed in older history. Historic secrets need rotation; rewriting old history requires a separate decision. New source imports do not prove a fresh build or on-device test.

Installer binaries belong in Releases, not source commits. Check `RELEASE-STATUS.json` for withheld binaries and package verification. Keep off-machine backups of signing keys.
