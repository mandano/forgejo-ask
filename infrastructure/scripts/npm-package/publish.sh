#!/bin/sh
# Publishes the backend as the npm package `forgejo-ask` to the registry in
# FORGEJO_ASK_NPM_REGISTRY, with the token in FORGEJO_ASK_NPM_TOKEN.
#
# Run it from the repository root, after `npm ci`. It publishes only a commit that is the release
# of its backend version (tag `backend@x.y.z`), and does nothing on any other commit or when the
# registry already has that version. So it is safe to run after every release and to repeat.
set -eu

: "${FORGEJO_ASK_NPM_REGISTRY:?names no registry}"
: "${FORGEJO_ASK_NPM_TOKEN:?holds no token}"

version=$(npm run --silent versioning:version -- backend --label)
# `x.y.z.N` is a later commit, `+dirty` has uncommitted changes.
if ! printf '%s\n' "$version" | grep -Eqx '[0-9]+\.[0-9]+\.[0-9]+'; then
  echo "This commit is backend $version, not a release. Nothing to publish."
  exit 0
fi

registry="${FORGEJO_ASK_NPM_REGISTRY%/}/"
case "$registry" in
  http://* | https://*) ;;
  *)
    echo "publish.sh: FORGEJO_ASK_NPM_REGISTRY must be an http(s) address" >&2
    exit 2
    ;;
esac

# npm reads the token from the environment, so the file doesn't hold it.
NPM_CONFIG_USERCONFIG=$(mktemp)
export NPM_CONFIG_USERCONFIG
trap 'rm -f "$NPM_CONFIG_USERCONFIG"' EXIT
printf '//%s:_authToken=${FORGEJO_ASK_NPM_TOKEN}\n' "${registry#*://}" > "$NPM_CONFIG_USERCONFIG"

published=$(npm view "forgejo-ask@$version" version --registry "$registry" 2>/dev/null || true)
if [ "$published" = "$version" ]; then
  echo "forgejo-ask@$version is already published."
  exit 0
fi

npm run build:backend
npm run package:backend
npm publish ./app/backend/package --registry "$registry"
