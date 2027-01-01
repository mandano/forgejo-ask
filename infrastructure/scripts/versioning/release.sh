#!/bin/sh
# Release steps shared by the CI workflow and the
# local post-merge hook, so the two can't drift apart: generate a patch
# changeset from the diff, apply it with any manual ones, and commit the release.
#
# Run it from the repository root through `npm run versioning:release -- --before <rev>`.
# --before only matters until the first release commit exists; see ChooseDiffBases.ts.
# Tagging and pushing stay with the callers: CI tags only after the push has landed, the hook
# tags right away and leaves the push to the user. Both run `npx changeset git-tag` and then
# `npm run versioning:verify-tags`.
set -eu

before=""
while [ "$#" -gt 0 ]; do
  case "$1" in
    --before)
      before="${2-}"
      shift 2 || shift
      ;;
    *)
      echo "release.sh: unknown argument: $1" >&2
      exit 2
      ;;
  esac
done

npm run versioning:generate-changesets -- --before "$before" --after HEAD

# Covers merges that only touched tests, docs or root files. Manual changesets committed with the
# PR count too.
if ! find .changeset -maxdepth 1 -name '*.md' ! -name README.md | grep -q .; then
  echo "No changesets, nothing to release."
  exit 0
fi

# Applies the auto and manual changesets (highest bump wins) and deletes them. --package-lock-only
# updates the workspace versions in the root lockfile without a full install. --no-audit and
# --no-fund keep the audit and funding notes out of the hook's output; errors still show.
npx changeset version
npm install --package-lock-only --no-audit --no-fund

# --update stages only tracked files (bumped package.json files, the lockfile, deleted
# changesets), never stray files from the install.
git add --update

# A hand-written changeset that names only a library (in the changesets `ignore` list) is neither
# applied nor deleted, so nothing is staged: no release, rather than an empty release commit.
if git diff --cached --quiet; then
  echo "The changesets bump no deliverable, nothing to release." >&2
  exit 0
fi

# commit-tree instead of `git commit`: git runs post-merge while MERGE_HEAD still exists, and
# `git commit` would then turn the release commit into a second merge commit. The release commit
# always has HEAD as its only parent.
tree=$(git write-tree)
release=$(git commit-tree "$tree" -p HEAD -m "chore(release): bump package versions [skip ci]")
git update-ref -m "release: bump package versions" HEAD "$release"
echo "Release commit $(git rev-parse --short HEAD)."
