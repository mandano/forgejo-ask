/**
 * The variables the container inherits from the launcher: the backend's settings, the Claude API
 * ones and the key variables the models name (`modelKeyEnvs`, an allow-list, not a prefix). Only
 * their names go on the `podman run` command line (`--env NAME`), so the secrets never show up in
 * the process list. The listen address, the data folder, the keyring switch and the version are
 * left out, because the image sets them for the container.
 */
export default class ContainerEnvNames {
  private static readonly PREFIXES: readonly string[] = ["FORGEJO_ASK_", "ANTHROPIC_"];
  private static readonly SET_BY_IMAGE: readonly string[] = ["FORGEJO_ASK_HOST", "FORGEJO_ASK_DATA_DIR", "FORGEJO_ASK_KEYRING", "FORGEJO_ASK_VERSION"];

  public constructor(private readonly _modelKeyEnvs: readonly string[]) {}

  public find(env: Record<string, string | undefined>): string[] {
    const names: string[] = [];
    for (const [name, value] of Object.entries(env)) {
      if (value !== undefined && this.isPassed(name)) {
        names.push(name);
      }
    }

    return names.sort();
  }

  private isPassed(name: string): boolean {
    if (ContainerEnvNames.SET_BY_IMAGE.includes(name)) {
      return false;
    }

    if (this._modelKeyEnvs.includes(name)) {
      return true;
    }

    return ContainerEnvNames.PREFIXES.some((prefix) => name.startsWith(prefix));
  }
}
