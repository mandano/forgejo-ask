# Changesets

Every merge into `main` bumps the patch version of each deliverable it changed, automatically (`infrastructure/scripts/versioning/Readme.md`). You only need a changeset for a **minor or major** bump:

- Run `npx changeset` in your branch, pick the deliverables (`backend`, `userscript`, …) and the bump, and commit the file it writes here.
- The release after the merge applies it together with the automatic patch; the highest bump wins.

Don't name a library (`@forgejo-ask/shared`, `@forgejo-ask/extension`): it has no version of its own and is in `ignore` in `config.json`. A changeset that names only a library is never applied, and one that mixes a library with a deliverable makes `changeset version` fail. A change to a library bumps the deliverables that depend on it automatically.

The release commit `chore(release): bump package versions [skip ci]` and the tags (`backend@0.3.2`, …) are made by `npm run versioning:release`, `npx changeset git-tag` and `npm run versioning:verify-tags`, in the CI or the `post-merge` hook of the maintainers' repository. Don't run `npx changeset version` by hand.

`changedFilePatterns` in `config.json` follows `IsVersionRelevantFile` in `infrastructure/scripts/versioning/src/`; a test keeps the two in step.
