#!/bin/sh
# Runs the backend in this terminal until Ctrl-C and then removes it again: no systemd, no settings,
# no command. `install.sh --try` calls it as
#
#   trial.sh <folder>
#
# with the folder the npm package was unpacked in (as package/), which it removes too. The answers
# are in the environment: FORGEJO_ASK_ALLOWED_ORIGIN, FORGEJO_ASK_FORGEJO_TOKEN, ANTHROPIC_API_KEY
# and, if another port than 8787 is wanted, FORGEJO_ASK_PORT. TrialNames.ts holds the same names.
set -eu
umask 077

image="localhost/forgejo-ask-trial"
node_image="docker.io/library/node:26-slim"
# The base image under a name of our own. podman names a build's container after it, so the one an
# interrupted build leaves can be told from those of other builds.
base_image="localhost/forgejo-ask-trial-base"
build_container="forgejo-ask-trial-base-working-container"
gateway="forgejo-ask-trial-gateway"
backend="forgejo-ask-trial-backend"
socket_volume="forgejo-ask-trial-sockets"
data_volume="forgejo-ask-trial-data"

download=$1
# Kept in this shell only. The programs it starts don't get them in their environment.
origin=$FORGEJO_ASK_ALLOWED_ORIGIN
token=${FORGEJO_ASK_FORGEJO_TOKEN:-}
key=$ANTHROPIC_API_KEY
port=${FORGEJO_ASK_PORT:-8787}
unset FORGEJO_ASK_ALLOWED_ORIGIN FORGEJO_ASK_FORGEJO_TOKEN ANTHROPIC_API_KEY FORGEJO_ASK_PORT
secret=$(od -An -v -tx1 -N32 /dev/urandom | tr -d ' \n')

fail() {
  echo "install.sh --try: $*" >&2
  exit 1
}

# What a container reads from standard input (StdinVariables.ts). printf is the shell's own, so no
# value is on a command line.
variables() {
  printf '%s\n' "FORGEJO_ASK_ALLOWED_ORIGIN=$origin" "FORGEJO_ASK_PORT=$port" "FORGEJO_ASK_SECRET=$secret" "ANTHROPIC_API_KEY=$key"
  if [ -n "$token" ]; then
    printf '%s\n' "FORGEJO_ASK_FORGEJO_TOKEN=$origin=$token"
  fi
}

# Removes what a trial makes, and returns 1 when something stays.
remove_trial() {
  left_over=0
  podman rm -f -i -t 5 "$backend" "$gateway" "$build_container" > /dev/null || left_over=1
  for volume in "$data_volume" "$socket_volume"; do
    if podman volume exists "$volume"; then
      podman volume rm "$volume" > /dev/null || left_over=1
    fi
  done
  if podman image exists "$image"; then
    podman rmi -f "$image" > /dev/null || left_over=1
  fi
  if podman image exists "$base_image"; then
    podman untag "$base_image" "$base_image" || left_over=1
  fi
  return "$left_over"
}

# On every way out. A second Ctrl-C must not cut it short, and neither must a closed terminal.
# shellcheck disable=SC2329 # The trap calls it.
clean_up() {
  trap '' HUP INT TERM
  set +e
  echo
  echo "Removing the trial ..."
  rm -rf "$download"
  if remove_trial; then
    echo "Removed. The base image stays, since other images may use it: podman rmi $node_image"
  else
    echo "Not everything was removed, see above. \"podman ps -a\", \"podman volume ls\" and \"podman images\" show what is left." >&2
  fi
}

# A trial that was killed leaves its containers running. They can't be told from a trial in another
# terminal, so the user decides.
refuse_second_trial() {
  running=$(podman ps --quiet --filter "name=^($gateway|$backend)\$")
  if [ -n "$running" ]; then
    rm -rf "$download"
    fail "a trial is already running. End it with Ctrl-C in its terminal, or, if that is gone, with: podman rm -f $backend $gateway"
  fi
}

# Without layers, so a build that fails or is stopped leaves no images behind. The label keeps
# `forgejo-ask update` and `uninstall` from taking the image for one of the installed service.
build_image() {
  version=$(sed -n 's/^  "version": "\([^"]*\)".*/\1/p' "$download/package/package.json")
  echo "Building the image for version $version. This downloads the Claude Agent SDK and Claude Code"
  echo "from Anthropic's npm packages, under Anthropic's Commercial Terms of Service."
  podman image exists "$node_image" || podman pull "$node_image"
  podman tag "$node_image" "$base_image"
  podman build --layers=false --from "$base_image" --tag "$image" --label org.opencontainers.image.title=forgejo-ask-trial \
    --build-arg "FORGEJO_ASK_VERSION=$version" --file "$download/package/app/backend/service/Containerfile" "$download/package"
}

# podman_args <gateway|backend>: writes podman's arguments for the container, one per line.
podman_args() {
  # shellcheck disable=SC2016 # The variables are the container's.
  if ! variables | podman run --rm --interactive --network=none --log-driver=none "$image" \
    sh -c 'while IFS= read -r line; do export "$line"; done; exec "$@"' sh \
    node app/backend/dist/trial.mjs "$1" "$image" > "$download/$1" 2> "$download/errors"; then
    message=$(sed -n 's/^Error: //p' "$download/errors")
    fail "the settings can't be used: ${message:-$(cat "$download/errors")}"
  fi
}

# run_podman <file>: podman with the arguments in the file.
run_podman() {
  file=$1
  set --
  while IFS= read -r argument; do
    set -- "$@" "$argument"
  done < "$file"
  exec podman "$@"
}

# wait_for <pid> <container> <command…>: until the command succeeds in the container.
wait_for() {
  pid=$1
  shift
  tries=0
  until podman exec "$@" > /dev/null 2>&1; do
    tries=$((tries + 1))
    if [ "$tries" -ge 60 ] || ! kill -0 "$pid" 2> /dev/null; then
      fail "the backend didn't start, see above. If port $port is in use, choose another one: FORGEJO_ASK_PORT=8788 sh install.sh --try"
    fi
    sleep 0.5
  done
}

start() {
  podman_args gateway
  podman_args backend
  run_podman "$download/gateway" &
  gateway_pid=$!
  wait_for "$gateway_pid" "$gateway" node app/backend/dist/gatewayProbe.mjs
  variables | run_podman "$download/backend" &
  backend_pid=$!
  probe="require('node:net').connect($port, '127.0.0.1').once('connect', () => process.exit(0)).once('error', () => process.exit(1))"
  wait_for "$backend_pid" "$backend" node -e "$probe"
}

print_next_steps() {
  cat <<EOT

Forgejo Ask is running as a trial. In the browser:
1. Install the Forgejo Ask extension (or the userscript) and add $origin to its sites.
2. In its settings, enter this address and this shared secret, which is good for this trial only:

   http://127.0.0.1:$port
   $secret

Your questions go to Anthropic's API and cost money there, as with an installed backend. Below is the
backend's log. "denied" marks a connection to a host the backend may not reach.

Ctrl-C ends the trial and removes it. Click "Resolve" on your threads first: they are in the browser.

EOT
}

main() {
  refuse_second_trial
  trap clean_up EXIT
  trap 'exit 130' HUP INT TERM
  # Of a trial that ended with the computer.
  remove_trial || fail "an earlier trial couldn't be removed, see above"
  build_image
  start
  print_next_steps
  # Neither container is of use without the other.
  while kill -0 "$gateway_pid" 2> /dev/null && kill -0 "$backend_pid" 2> /dev/null; do
    sleep 1
  done
  fail "the backend has stopped, see above"
}

main
