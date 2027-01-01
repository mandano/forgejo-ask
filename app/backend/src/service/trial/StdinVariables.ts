/**
 * The `podman run` options that let a container read its variables from standard input, one
 * `NAME=value` per line. Podman writes the values of `--env` and `--secret` to the disk, where
 * `podman inspect` shows them. These it never sees.
 */
export default class StdinVariables {
  private static readonly SCRIPT = 'while IFS= read -r line; do export "$line"; done; exec "$@"';

  /** The container's command follows the entry point as `$@`. */
  public options(): string[] {
    const entrypoint = JSON.stringify(["sh", "-c", StdinVariables.SCRIPT, "sh"]);
    return ["--interactive", "--entrypoint", entrypoint];
  }
}
