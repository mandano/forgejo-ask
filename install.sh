#!/bin/sh
# Installs the Forgejo Ask backend for the current user, as two podman containers that systemd
# starts at login. Run it as yourself, never with sudo:
#
#   sh install.sh [version]
#
# It asks for your Forgejo's address, your Claude API key and, for private repositories, a read-only
# Forgejo token. Run again, it keeps the settings and keys it finds and installs the newest version.
#
# To try it first, without systemd and without installing anything:
#
#   sh install.sh --try [version]
#
# That runs the backend in this terminal until Ctrl-C and then removes its containers, volumes and
# image. It asks the same questions, stores none of the answers and leaves an installed backend alone.
#
# What an installation puts on this computer; `forgejo-ask uninstall` removes all of it:
# - ~/.config/forgejo-ask/            the settings
# - ~/.config/systemd/user/           forgejo-ask-gateway.service and forgejo-ask-backend.service
# - ~/.local/bin/forgejo-ask          the command that looks after the backend
# - podman secrets forgejo-ask-…      your keys. Podman keeps them UNENCRYPTED in your home folder.
# - podman image and volumes          localhost/forgejo-ask-service, forgejo-ask-service-…
#
# The backend comes from the project's releases on GitHub, and is only used if its build attestation
# says that the project's release workflow built it. To take it from an npm registry instead, name
# that in FORGEJO_ASK_NPM_REGISTRY; updates then come from there too, and nothing checks where the
# package was built. FORGEJO_ASK_NPM_TOKEN is only needed for a registry that wants a sign-in to
# read. It isn't stored.
set -eu
umask 077

config_dir="${XDG_CONFIG_HOME:-$HOME/.config}/forgejo-ask"
settings="$config_dir/settings.env"
registry_file="$config_dir/registry"
node_image="docker.io/library/node:26-slim"
# Checks the build attestation. The digest is the one of v3.1.7, for every platform.
cosign_image="ghcr.io/sigstore/cosign/cosign:v3.1.7@sha256:14c59b6bf8c81a92558aef3628978860e0ca4997797cff8d1bb363d61266134d"
secret_prefix="forgejo-ask-"

fail() {
  echo "install.sh: $*" >&2
  exit 1
}

# Changes nothing, so a computer that lacks something is left as it was.
check_requirements() {
  [ "$(id -u)" -ne 0 ] || fail "run it as your own user, not as root"
  command -v podman > /dev/null || fail "podman is missing; install your distribution's package"
  version=$(podman version --format '{{.Client.Version}}')
  if ! printf '%s\n' "$version" | awk -F '[.-]' '{ exit !($1 * 10000 + $2 * 100 + $3 >= 40903) }'; then
    fail "podman $version is too old; 4.9.3 or newer is needed"
  fi
  ids=$(podman info --format '{{len .Host.IDMappings.UIDMap}}') || fail "podman doesn't work for your user, see above"
  [ "$ids" -ge 2 ] || fail "your user has no subordinate ids; add some with usermod --add-subuids and --add-subgids"
  pasta=$(podman info --format '{{.Host.Pasta.Executable}}')
  [ -n "$pasta" ] || fail "pasta is missing; install the package passt"
}

# Only an installation needs it; a trial runs in the terminal.
check_systemd() {
  systemctl --user show-environment > /dev/null || fail "systemd doesn't run for your user. To try the backend without it: sh install.sh --try"
}

# Empty means the releases on GitHub. npmjs is no default, since a package named forgejo-ask there
# could be anyone's.
choose_registry() {
  registry="${FORGEJO_ASK_NPM_REGISTRY:-}"
  if [ -z "$registry" ] && [ -f "$registry_file" ]; then
    registry=$(cat "$registry_file")
  fi
  case "$registry" in
    "" | http://* | https://*) ;;
    *) fail "FORGEJO_ASK_NPM_REGISTRY must be an http(s) address" ;;
  esac
}

ask() {
  printf '%s' "$1" >&2
  value=""
  IFS= read -r value || true
}

# Without showing what is typed.
ask_hidden() {
  if [ ! -t 0 ]; then
    ask "$1"
    return
  fi

  trap 'stty echo' EXIT
  trap 'exit 1' HUP INT TERM
  stty -echo
  ask "$1"
  stty echo
  trap - EXIT HUP INT TERM
  echo >&2
}

has_secret() {
  podman secret inspect "$secret_prefix$1" > /dev/null 2>&1
}

# For a secret that isn't there yet. The value goes in on standard input, so it is on no command line.
write_secret() {
  if [ -n "$2" ]; then
    printf '%s' "$2" | podman secret create "$secret_prefix$1" - > /dev/null
  fi
}

ask_origin() {
  ask "Address of your Forgejo, such as https://git.example.org: "
  origin="${value%/}"
  if ! printf '%s\n' "$origin" | grep -Eqx 'https?://[A-Za-z0-9.-]+(:[0-9]+)?'; then
    fail "give the address with http:// or https:// and without a path"
  fi
}

ask_token() {
  ask_hidden "Read-only Forgejo token, for private repositories (empty for none): "
  token=$value
}

# Asks for what isn't there yet. Nothing is stored before every question is answered.
ask_settings() {
  origin=""
  token=""
  key=""
  if [ ! -f "$settings" ]; then
    ask_origin
    if ! has_secret FORGEJO_ASK_FORGEJO_TOKEN; then
      ask_token
    fi
  fi
  if ! has_secret ANTHROPIC_API_KEY; then
    ask_hidden "Claude API key from https://platform.claude.com (empty if you only use other models): "
    key=$value
  fi
}

write_settings() {
  cat > "$settings" <<EOF
# Settings of the Forgejo Ask backend. Run "forgejo-ask apply" after an edit.
# One NAME=value per line, without quotes. Keys and tokens don't belong here but in podman secrets,
# see "forgejo-ask help". The Readme and .env.example of the project describe every setting.

# The Forgejo sites that may use the backend, separated by commas ("forgejo-ask add-site" adds one).
FORGEJO_ASK_ALLOWED_ORIGIN=$1

# The port on 127.0.0.1. The extension's settings have to name the same one.
FORGEJO_ASK_PORT=8787
EOF
}

store() {
  mkdir -p "$config_dir"
  if [ -n "$registry" ]; then
    printf '%s\n' "$registry" > "$registry_file"
  fi
  if [ -n "$origin" ]; then
    write_settings "$origin"
  fi
  write_secret ANTHROPIC_API_KEY "$key"
  # With its site, so another one can be added later.
  write_secret FORGEJO_ASK_FORGEJO_TOKEN "${token:+$origin=$token}"
  if ! has_secret FORGEJO_ASK_SECRET; then
    shared_secret=$(od -An -v -tx1 -N32 /dev/urandom | tr -d ' \n')
    write_secret FORGEJO_ASK_SECRET "$shared_secret"
  fi
}

# verify_package <version> <folder>: refuses the downloaded package unless the project's release
# workflow built it. GitHub signs that statement, the build attestation, while the workflow runs,
# and the release holds it next to the package. So a package that was put into a release by hand, or
# changed there, is refused, and so is another version than the release's own.
# install.sh and forgejo-ask.sh have the same function.
# cosign checks the signature in a container of its own and sees only the attestation. Its image is
# removed again unless it was there before.
verify_package() {
  built=$(tar -xzOf "$2/package.tgz" package/package.json | sed -n 's/^  "version": "\([0-9][0-9]*\.[0-9][0-9]*\.[0-9][0-9]*\)".*/\1/p')
  [ -n "$built" ] || fail "the downloaded package names no version; nothing was installed"
  if [ "$1" != latest ] && [ "$1" != "$built" ]; then
    fail "the release of version $1 holds version $built; nothing was installed"
  fi

  tag="backend@$built"
  # shellcheck disable=SC2016 # The script is node's.
  podman run --rm --network=host --log-driver=none "$node_image" node -e '
    fetch(process.argv[1])
      .then((response) => (response.ok ? response.text() : Promise.reject(new Error(`HTTP ${response.status}`))))
      .then((text) => process.stdout.write(text))
      .catch((error) => { console.error(`${process.argv[1]}: ${error.message}`); process.exit(1); });
  ' "https://github.com/mandano/forgejo-ask/releases/download/$tag/forgejo-ask.tgz.sigstore.json" > "$2/attestation.json" \
    || fail "couldn't get the build attestation of version $built (releases up to 0.8.0 have none); nothing was installed"

  digest=$(sha256sum "$2/package.tgz")
  had_cosign=1
  podman image exists "$cosign_image" || had_cosign=0
  verified=1
  # As the container's root, which is your own user: the attestation is readable for nobody else.
  podman run --rm --log-driver=none --user 0 --volume "$2/attestation.json:/attestation.json:ro,Z" "$cosign_image" \
    verify-blob-attestation --bundle /attestation.json --digest "${digest%% *}" --digestAlg sha256 --type slsaprovenance1 \
    --certificate-oidc-issuer https://token.actions.githubusercontent.com \
    --certificate-identity "https://github.com/mandano/forgejo-ask/.github/workflows/release-backend.yaml@refs/tags/$tag" \
    --certificate-github-workflow-repository mandano/forgejo-ask > /dev/null || verified=0
  rm -f "$2/attestation.json"
  if [ "$had_cosign" -eq 0 ]; then
    podman rmi "$cosign_image" > /dev/null 2>&1 || true
  fi
  [ "$verified" -eq 1 ] || fail "the package of version $built isn't the one the project's release workflow built, see above; nothing was installed"
  echo "Version $built was built by the project's release workflow."
}

# fetch <version> <folder>: unpacks the backend's npm package into the folder, from the releases on
# GitHub or from $registry. A package from GitHub is verified first; one from a registry is taken as
# it is. install.sh and forgejo-ask.sh have the same function.
# npm runs in a container, on the host's network because the registry may be on localhost. Its token,
# if the registry needs one, is in that container's environment only.
fetch() {
  # shellcheck disable=SC2016 # The variables are the container's.
  podman run --rm --network=host --log-driver=none --env FORGEJO_ASK_NPM_TOKEN --env HOME=/tmp --workdir /tmp "$node_image" sh -c '
    set -eu
    if [ -z "$1" ]; then
      release="download/backend@$2"
      if [ "$2" = latest ]; then
        release="latest/download"
      fi
      npm pack --loglevel=error "https://github.com/mandano/forgejo-ask/releases/$release/forgejo-ask.tgz" > /dev/null
    else
      registry="${1%/}/"
      if [ -n "${FORGEJO_ASK_NPM_TOKEN:-}" ]; then
        printf "//%s:_authToken=\${FORGEJO_ASK_NPM_TOKEN}\n" "${registry#*://}" > .npmrc
      fi
      npm pack --loglevel=error --registry "$registry" "forgejo-ask@$2" > /dev/null
    fi
    cat forgejo-ask-*.tgz
  ' sh "$registry" "$1" > "$2/package.tgz"
  if [ -z "$registry" ]; then
    verify_package "$1" "$2"
  fi
  # Readable for everyone, since the image keeps the modes and runs as another user.
  (umask 022 && tar -xzf "$2/package.tgz" -C "$2")
}

print_next_steps() {
  cat <<EOF

Next, in the browser:
1. Install the Forgejo Ask extension (or the userscript) and add your Forgejo to its sites.
2. In its settings, enter the address above and this shared secret:

   $(podman secret inspect --showsecret --format '{{.SecretData}}' "${secret_prefix}FORGEJO_ASK_SECRET")

"forgejo-ask help" lists what the new command can do.
EOF
  case ":$PATH:" in
    *":$HOME/.local/bin:"*) ;;
    *) echo "Your PATH lacks $HOME/.local/bin, so call it as ~/.local/bin/forgejo-ask, or log in again." ;;
  esac
}

# try_out [version]: the answers go to trial.sh in its environment, and nothing is stored. trial.sh
# takes this process over and removes the download at its end.
try_out() {
  check_requirements
  choose_registry
  ask_origin
  ask_token
  ask_hidden "Claude API key from https://platform.claude.com: "
  key=$value
  [ -n "$key" ] || fail "a trial needs a Claude API key"
  download=$(mktemp -d)
  trap 'rm -rf "$download"' EXIT
  trap 'exit 130' HUP INT TERM
  fetch "${1:-latest}" "$download"
  trial="$download/package/app/backend/service/trial.sh"
  [ -f "$trial" ] || fail "this version can't be tried out; name a newer one"
  export FORGEJO_ASK_ALLOWED_ORIGIN="$origin" FORGEJO_ASK_FORGEJO_TOKEN="$token" ANTHROPIC_API_KEY="$key"
  exec sh "$trial" "$download"
}

install_service() {
  check_requirements
  check_systemd
  choose_registry
  ask_settings
  download=$(mktemp -d)
  trap 'rm -rf "$download"' EXIT
  fetch "${1:-latest}" "$download"
  store
  sh "$download/package/app/backend/service/forgejo-ask.sh" activate "$download/package"
  print_next_steps
}

main() {
  case "${1:-}" in
    --try) try_out "${2:-}" ;;
    -*) fail "usage: sh install.sh [--try] [version]" ;;
    *) install_service "${1:-}" ;;
  esac
}

main "$@"; exit
