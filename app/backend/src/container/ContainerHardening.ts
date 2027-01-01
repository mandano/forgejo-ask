/**
 * The `podman run` options both containers share: a non-root user that owns your clones (`keep-id`),
 * a read-only root file system and no capabilities. `--http-proxy=false` keeps podman from copying the
 * host's proxy variables in: a `NO_PROXY` from there would lead requests past the gateway, into nothing.
 */
export default class ContainerHardening {
  public static readonly OPTIONS: readonly string[] = [
    "--userns=keep-id",
    "--read-only",
    "--tmpfs",
    "/tmp",
    "--cap-drop=all",
    "--security-opt=no-new-privileges",
    "--http-proxy=false",
  ];
}
