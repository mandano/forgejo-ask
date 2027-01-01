# Automatic version bumps

Every merge into `main` bumps the patch version of each deliverable it changed and tags it (`backend@0.1.1`, …). Nobody runs `npx changeset` for a patch.

Run every `npm`, `npx` and `node` command below in the CI image, as `AGENTS.md` asks: `npm run in-container -- <command>`.

## Deliverables and libraries

- A **deliverable** has its own version in its `package.json` and gets tags: `app/backend`, `app/client/userscript`, `app/client/extension/chrome`, `app/client/extension/firefox`.
- A **library** is a workspace at version `0.0.0`: `app/shared` and `app/client/extension/common`. It stays there and never gets a tag. The version decides, not whether other workspaces depend on it: a deliverable can be bundled into another one and still have its own releases. It is in `ignore` in `.changeset/config.json`.

A change in a workspace bumps every deliverable that depends on it, directly or through another workspace, because its code is bundled into them. A changed deliverable is bumped itself too. A new library therefore has to be declared as a dependency (`"@forgejo-ask/shared": "*"`) by every workspace that imports it, and added to `ignore`. `infrastructure/tooling/test/WorkspaceDependencies.test.ts` and `ChangesetConfig.test.ts` fail otherwise.

## What counts as a change

A file counts for the workspace it lies in if it is below the workspace's `src/`, or is its own `package.json` or `build.ts`. Tests (`test/`, `*.test.ts`), Markdown and `node_modules` don't count, nor does anything outside a workspace: the root `package.json`, `package-lock.json`, `infrastructure/` (this folder included), the workflows. A lockfile-only change bumps nothing.

The rule lives in `src/IsVersionRelevantFile.ts` and, for `npx changeset` and `changeset status`, in `changedFilePatterns` of `.changeset/config.json`. `test/ChangesetConfig.test.ts` keeps the two in step.

## How the bump is made

[`release.sh`](release.sh) (`npm run versioning:release`) diffs from the newest release commit, generates one patch changeset for the changed deliverables, applies it together with any committed manual changesets, updates the root lockfile and makes one release commit, `chore(release): bump package versions [skip ci]`, with a single parent. `npx changeset git-tag` then creates the tags, and `npm run versioning:verify-tags` fails if one is missing. The maintainers' CI and hook run these steps; contributors don't.

## Minor and major bumps

Run `npm run in-container -- npx changeset` in the PR branch, pick the deliverable and `minor` or `major`, and commit the file it writes to `.changeset/`. The release applies it; the highest bump wins, so a manual `minor` beats the automatic patch (`0.1.3` becomes `0.2.0`). Don't name a library; see `.changeset/README.md`.

## The version of a build

`npm run versioning:version -- <workspace> [--label]` (the workspace by package name, directory or folder name) prints:

- `x.y.z` when `HEAD` carries the deliverable's tag `<name>@x.y.z`,
- `x.y.z.N` when `HEAD` is `N` commits past that tag (between a merge and its release commit, or on a branch),
- with `--label`, `x.y.z.N+dirty` when a relevant file of the deliverable or of a workspace it depends on has uncommitted changes.

`npm run build:extensions` writes it to each manifest's `version`, and the label to Chrome's `version_name`. `npm run build:userscript` writes it to `@version` (without `+dirty`, so the userscript manager can compare it), and `npm run build:container` tags the image with it (`-dirty` instead of `+dirty`, since an image tag can't hold `+`) and sets the label `org.opencontainers.image.version` and `FORGEJO_ASK_VERSION`, which the backend logs at startup. Builds need the full history and the tags; a shallow clone counts wrong.
