#!/bin/sh
# Looks after the Forgejo Ask backend that install.sh set up: two systemd user units, each around
# one podman container. It is part of the npm package, so `update` replaces it together with the
# rest. ServiceNames.ts and SecretVariables.ts hold the same names.
set -eu
# The settings are nobody else's business, and mktemp's files hold them for a moment.
umask 077

config_home="${XDG_CONFIG_HOME:-$HOME/.config}"
config_dir="$config_home/forgejo-ask"
unit_dir="$config_home/systemd/user"
settings="$config_dir/settings.env"
# The image the units run.
image_file="$config_dir/image"
# The npm registry updates come from. Without this file they come from the releases on GitHub.
registry_file="$config_dir/registry"
command_file="$HOME/.local/bin/forgejo-ask"

image_name="localhost/forgejo-ask-service"
node_image="docker.io/library/node:26-slim"
# Checks the build attestation. The digest is the one of v3.1.7, for every platform.
cosign_image="ghcr.io/sigstore/cosign/cosign:v3.1.7@sha256:14c59b6bf8c81a92558aef3628978860e0ca4997797cff8d1bb363d61266134d"
gateway_unit="forgejo-ask-gateway.service"
backend_unit="forgejo-ask-backend.service"
gateway_container="forgejo-ask-service-gateway"
backend_container="forgejo-ask-service-backend"
socket_volume="forgejo-ask-service-sockets"
data_volume="forgejo-ask-service-data"
secret_prefix="forgejo-ask-"

usage() {
  cat <<EOF
usage: forgejo-ask <command>

  status             the version, the sites and whether the backend runs
  logs [options]     the backend's log; the options go to journalctl, such as -f or --since today
  apply              check the settings and restart the backend with them
  add-site <origin>  let another Forgejo use the backend, such as https://codeberg.org
  update [version]   install the newest version, or the one named
  uninstall [--yes]  remove the backend and everything it stored

Settings: $settings (run "forgejo-ask apply" after an edit)
A key or token, such as ANTHROPIC_API_KEY, is a podman secret. To change it, run this, type the
value, press Enter and Ctrl-D, and then run "forgejo-ask apply":
  podman secret create --replace ${secret_prefix}ANTHROPIC_API_KEY -
Leave out --replace for a key that isn't stored yet ("podman secret ls" lists them).
This shows the shared secret for the browser again:
  podman secret inspect --showsecret --format '{{.SecretData}}' ${secret_prefix}FORGEJO_ASK_SECRET
EOF
}

fail() {
  echo "forgejo-ask: $*" >&2
  exit 1
}

require_installed() {
  if [ ! -f "$settings" ] || [ ! -f "$image_file" ]; then
    fail "the backend isn't installed; run install.sh"
  fi
}

# A setting's value; podman takes the last line that names it.
setting() {
  sed -n "s/^$1=//p" "$settings" | tail -n 1
}

port() {
  value=$(setting FORGEJO_ASK_PORT)
  printf '%s' "${value:-8787}"
}

secret_names() {
  podman secret ls --format '{{.Name}}' | sed -n "/^$secret_prefix/p"
}

# Prints a secret's value, or nothing when there is none.
read_secret() {
  podman secret inspect --showsecret --format '{{.SecretData}}' "$secret_prefix$1" 2>/dev/null || true
}

# The value goes in on standard input, so it is on no command line.
write_secret() {
  # podman 4.9 refuses to replace a secret that doesn't exist.
  replace=""
  if podman secret inspect "$secret_prefix$1" > /dev/null 2>&1; then
    replace="--replace"
  fi
  printf '%s' "$2" | podman secret create ${replace:+"$replace"} "$secret_prefix$1" - > /dev/null
}

# generate_units <image> <folder>: the image checks the settings and prints the units.
generate_units() {
  image=$1
  folder=$2
  set -- --rm --network=none --log-driver=none --env-file "$settings"
  for name in $(secret_names); do
    set -- "$@" --secret "$name,type=env,target=${name#"$secret_prefix"}"
  done

  for unit in gateway backend; do
    if ! podman run "$@" "$image" node app/backend/dist/units.mjs "$unit" "$image" > "$folder/forgejo-ask-$unit.service" 2> "$folder/errors"; then
      # The message of the exception, without its stack; all of it if podman itself failed.
      message=$(sed -n 's/^Error: //p' "$folder/errors")
      echo "The settings can't be used: ${message:-$(cat "$folder/errors")}" >&2
      echo "Nothing was changed. The settings are in $settings." >&2
      return 1
    fi
  done
}

# Waits until the backend accepts a connection in its container.
wait_until_up() {
  probe="require('node:net').connect($(port), '127.0.0.1').once('connect', () => process.exit(0)).once('error', () => process.exit(1))"
  tries=0
  until podman exec "$backend_container" node -e "$probe" > /dev/null 2>&1; do
    tries=$((tries + 1))
    if [ "$tries" -ge 30 ]; then
      echo "The backend didn't start. \"forgejo-ask logs\" says why." >&2
      return 1
    fi
    sleep 1
  done
}

restart_units() {
  if ! { systemctl --user daemon-reload && systemctl --user --quiet enable "$gateway_unit" && systemctl --user restart "$gateway_unit"; }; then
    echo "The backend didn't start. \"forgejo-ask logs\" says why; another program may use port $(port)." >&2
    return 1
  fi
  wait_until_up
}

# switch_to <image>: writes the units for it and restarts. A bad setting fails before anything changes.
switch_to() {
  work=$(mktemp -d)
  if ! generate_units "$1" "$work"; then
    rm -rf "$work"
    return 1
  fi

  mkdir -p "$unit_dir" || return 1
  mv "$work/$gateway_unit" "$work/$backend_unit" "$unit_dir/" || return 1
  rm -rf "$work"
  restart_units
}

# By the Containerfile's label, since a repeated or failed build leaves images without a name.
list_images() {
  podman images --filter label=org.opencontainers.image.title=forgejo-ask-service --format '{{.ID}}' | sort -u
}

# Removing an image also removes the ones below it, so a later one may be gone already; -f ignores that.
remove_images_except() {
  keep=$(podman images --format '{{.ID}}' "$1")
  for id in $(list_images); do
    if [ "$id" != "$keep" ]; then
      podman rmi -f "$id" > /dev/null || echo "Couldn't remove the image $id." >&2
    fi
  done
}

# install_command <package folder>
install_command() {
  mkdir -p "$(dirname "$command_file")"
  # Moved into place, because the running shell may still read the old file.
  cp "$1/app/backend/service/forgejo-ask.sh" "$command_file.new"
  chmod 755 "$command_file.new"
  mv "$command_file.new" "$command_file"
}

# record <image> <package folder>: from now on this version is the installed one.
record() {
  printf '%s\n' "$1" > "$image_file"
  install_command "$2"
}

package_version() {
  sed -n 's/^  "version": "\([^"]*\)".*/\1/p' "$1/package.json"
}

# activate <package folder>: builds the image of the unpacked package and switches to it. Called by
# install.sh and by the previous version's update, so its name and argument have to stay.
activate() {
  version=$(package_version "$1")
  new="$image_name:$version"
  previous=""
  if [ -f "$image_file" ]; then
    previous=$(cat "$image_file")
  else
    # Before anything can fail, so `forgejo-ask uninstall` can remove what install.sh stored.
    install_command "$1"
  fi

  echo "Building the image for version $version. This downloads the Claude Agent SDK and Claude Code"
  echo "from Anthropic's npm packages, under Anthropic's Commercial Terms of Service."
  podman build --tag "$new" --build-arg "FORGEJO_ASK_VERSION=$version" --file "$1/app/backend/service/Containerfile" "$1"

  if switch_to "$new"; then
    record "$new" "$1"
    remove_images_except "$new"
    echo "Forgejo Ask $version is running on http://127.0.0.1:$(port)."
    return
  fi

  if [ -z "$previous" ]; then
    # So the user can correct the settings and go on with `forgejo-ask apply`.
    record "$new" "$1"
    echo "Once that is solved, run \"forgejo-ask apply\"." >&2
    exit 1
  fi

  if [ "$previous" != "$new" ]; then
    echo "Going back to ${previous##*:}." >&2
    if switch_to "$previous"; then
      podman rmi -f "$new" > /dev/null || true
    fi
  fi
  exit 1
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

update() {
  require_installed
  download=$(mktemp -d)
  trap 'rm -rf "$download"' EXIT
  registry=""
  if [ -f "$registry_file" ]; then
    registry=$(cat "$registry_file")
  fi
  fetch "${1:-latest}" "$download"
  version=$(package_version "$download/package")
  if [ "$image_name:$version" = "$(cat "$image_file")" ]; then
    echo "Version $version is already installed."
    return
  fi

  # The new version knows best how to build and start itself.
  sh "$download/package/app/backend/service/forgejo-ask.sh" activate "$download/package"
}

apply() {
  require_installed
  switch_to "$(cat "$image_file")"
  echo "The backend runs with the current settings."
}

# Reads a line without showing it.
read_hidden() {
  printf '%s' "$1" >&2
  if [ -t 0 ]; then
    trap 'stty echo' EXIT
    trap 'exit 1' HUP INT TERM
    stty -echo
  fi
  value=""
  IFS= read -r value || true
  if [ -t 0 ]; then
    stty echo
    trap - EXIT HUP INT TERM
    echo >&2
  fi
}

add_site() {
  require_installed
  origin="${1%/}"
  if ! printf '%s\n' "$origin" | grep -Eqx 'https?://[A-Za-z0-9.-]+(:[0-9]+)?'; then
    fail "name the site as in https://codeberg.org, without a path"
  fi

  sites=$(setting FORGEJO_ASK_ALLOWED_ORIGIN)
  case ",$sites," in
    *",$origin,"*)
      echo "$origin is already on the list."
      return
      ;;
  esac

  read_hidden "Read-only token for private repositories on $origin (empty for none): "
  token=$value
  old_tokens=$(read_secret FORGEJO_ASK_FORGEJO_TOKEN)
  backup=$(mktemp)
  cp "$settings" "$backup"

  # Written over the file, not moved into its place, so a link to it stays one.
  sed "s|^FORGEJO_ASK_ALLOWED_ORIGIN=.*|FORGEJO_ASK_ALLOWED_ORIGIN=${sites:+$sites,}$origin|" "$backup" > "$settings"
  if [ -n "$token" ]; then
    write_secret FORGEJO_ASK_FORGEJO_TOKEN "${old_tokens:+$old_tokens,}$origin=$token"
  fi

  if switch_to "$(cat "$image_file")"; then
    rm -f "$backup"
    echo "The backend answers questions from $origin now. Add the site in the browser too."
    return
  fi

  cat "$backup" > "$settings"
  rm -f "$backup"
  if [ -n "$token" ] && [ -n "$old_tokens" ]; then
    write_secret FORGEJO_ASK_FORGEJO_TOKEN "$old_tokens"
  elif [ -n "$token" ]; then
    podman secret rm "${secret_prefix}FORGEJO_ASK_FORGEJO_TOKEN" > /dev/null
  fi
  fail "$origin was not added. If the backend stopped, \"forgejo-ask apply\" starts it again."
}

# Fails when the backend doesn't run.
status() {
  require_installed
  image=$(cat "$image_file")
  echo "Version: ${image##*:}"
  echo "Address: http://127.0.0.1:$(port)"
  echo "Sites:   $(setting FORGEJO_ASK_ALLOWED_ORIGIN)"
  # Printed even when it isn't running, which systemctl reports with its exit code.
  gateway_state=$(systemctl --user is-active "$gateway_unit" || true)
  backend_state=$(systemctl --user is-active "$backend_unit" || true)
  echo "Gateway: $gateway_state"
  echo "Backend: $backend_state"
  [ "$gateway_state" = active ] && [ "$backend_state" = active ]
}

# Only what the containers' programs wrote: podman logs its own events next to it.
logs() {
  if [ "$#" -eq 0 ]; then
    set -- --lines=100
  fi
  exec journalctl --user --output=cat "$@" \
    "_SYSTEMD_USER_UNIT=$gateway_unit" _TRANSPORT=stdout + "_SYSTEMD_USER_UNIT=$backend_unit" _TRANSPORT=stdout
}

# attempt <what> <command…>: goes on after a failure, and remembers it.
attempt() {
  what=$1
  shift
  if ! "$@" > /dev/null; then
    echo "Couldn't remove $what." >&2
    left_over=1
  fi
}

uninstall() {
  echo "This removes the backend, its settings, keys, clones and sessions from this computer."
  echo "Your threads are in the browser: before you uninstall the extension, remove every site there"
  echo "under Manage sites and open a page of each once more, which deletes them."
  if [ "${1:-}" != "--yes" ]; then
    printf 'Remove the backend? [y/N] '
    answer=""
    read -r answer || true
    case "$answer" in
      y | Y | yes) ;;
      *) fail "nothing was removed" ;;
    esac
  fi

  left_over=0
  if [ -f "$unit_dir/$gateway_unit" ]; then
    attempt "the start at login" systemctl --user --quiet disable --now "$gateway_unit"
  fi
  if [ -f "$unit_dir/$backend_unit" ]; then
    attempt "the running backend" systemctl --user stop "$backend_unit"
  fi
  attempt "the units" rm -f "$unit_dir/$gateway_unit" "$unit_dir/$backend_unit"
  attempt "the units from systemd" systemctl --user daemon-reload
  attempt "the containers" podman rm -f -i "$backend_container" "$gateway_container"
  for volume in "$data_volume" "$socket_volume"; do
    if podman volume exists "$volume"; then
      attempt "the volume $volume" podman volume rm "$volume"
    fi
  done
  for name in $(secret_names); do
    attempt "the podman secret $name" podman secret rm "$name"
  done
  for id in $(list_images); do
    attempt "the image $id" podman rmi -f "$id"
  done
  attempt "$config_dir" rm -rf "$config_dir"
  attempt "$command_file" rm -f "$command_file"

  if [ "$left_over" -ne 0 ]; then
    fail "not everything was removed, see above"
  fi
  echo "Removed. The base image $node_image stays, since other images may use it."
}

main() {
  command="${1:-help}"
  if [ "$#" -gt 0 ]; then
    shift
  fi
  case "$command" in
    status) status ;;
    logs) logs "$@" ;;
    apply) apply ;;
    update) update "$@" ;;
    uninstall) uninstall "$@" ;;
    add-site)
      [ "$#" -eq 1 ] || fail "usage: forgejo-ask add-site <origin>"
      add_site "$1"
      ;;
    activate) activate "$1" ;;
    help | -h | --help) usage ;;
    *)
      usage >&2
      exit 2
      ;;
  esac
}

# On one line with exit, so the shell reads nothing more from a file that was replaced meanwhile.
main "$@"; exit
