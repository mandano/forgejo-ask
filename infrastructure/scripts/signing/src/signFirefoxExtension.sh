#!/bin/sh
# Has Mozilla sign the Firefox extension (`npm run sign:firefox-extension`), or submits it as a
# version of the listed add-on (`npm run submit:firefox-extension`, which passes `submit`). Both
# upload the extension and its source code, see sign.ts and submit.ts in
# app/client/extension/firefox/.
#
# It runs on the host, because the container can't reach the desktop keyring. It finds the keys of
# addons.mozilla.org (WEB_EXT_API_KEY, WEB_EXT_API_SECRET) in the environment, in .env, or in the
# keyring, in the same order and under the same names as the backend finds its secrets
# (app/backend/src/secrets/). Then it starts the signing in the CI image. podman gets the names of
# the variables only and reads the values from the environment, so no key is on a command line.
set -eu

# The workspace's script to run: `sign` (unlisted, the default) or `submit` (listed).
task=${1:-sign}
case "$task" in
  sign | submit) ;;
  *)
    echo "Usage: $0 [sign|submit]" >&2
    exit 2
    ;;
esac

cd "$(dirname "$0")/../../../.."

# A variable's value in the environment, else in .env, else nothing.
setting() {
  value=$(printenv "$1" || true)
  if [ -z "$value" ] && [ -f .env ]; then
    value=$(sed -n "s/^[[:space:]]*\(export[[:space:]]\{1,\}\)\{0,1\}$1[[:space:]]*=[[:space:]]*//p" .env | tail -n 1 \
      | sed -e "s/^\([\"']\)\(.*\)\1.*$/\2/" -e t -e 's/[[:space:]]*#.*$//' -e 's/[[:space:]]*$//')
  fi
  printf '%s' "$value"
}

# A secret from KDE Wallet, else from the Secret Service, else nothing. A tool that fails or isn't
# installed counts as "not there".
from_keyring() {
  value=$(kwallet-query -f ForgejoAsk -r "$1" "$wallet" 2>/dev/null) || value=""
  if [ -z "$value" ]; then
    value=$(secret-tool lookup service forgejo-ask name "$1" 2>/dev/null) || value=""
  fi
  printf '%s' "$value"
}

keyring=$(setting FORGEJO_ASK_KEYRING)
wallet=$(setting FORGEJO_ASK_KWALLET)
wallet=${wallet:-kdewallet}

for name in WEB_EXT_API_KEY WEB_EXT_API_SECRET; do
  # sign.ts and submit.ts read the environment and .env themselves.
  if [ -n "$(setting "$name")" ]; then
    continue
  fi

  secret=""
  if [ "$keyring" != "off" ]; then
    secret=$(from_keyring "$name")
  fi
  if [ -z "$secret" ]; then
    echo "$name must be set, in .env or the keyring (see .env.example)" >&2
    exit 1
  fi

  export "$name=$secret"
  echo "Read $name from the keyring."
done

export IN_CONTAINER_FLAGS="--env WEB_EXT_API_KEY --env WEB_EXT_API_SECRET"
exec npm run in-container -- npm run "$task" --workspace firefox-extension
