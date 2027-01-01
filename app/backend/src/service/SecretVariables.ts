/**
 * Tells the secrets among the container's variables from the settings, which go into the unit as
 * plain text. Every `ANTHROPIC_…` variable but the base URL counts as a secret, since others
 * (`ANTHROPIC_AUTH_TOKEN`, `ANTHROPIC_CUSTOM_HEADERS`) can hold one too.
 */
export default class SecretVariables {
  private static readonly NAMES: readonly string[] = ["FORGEJO_ASK_SECRET", "FORGEJO_ASK_FORGEJO_TOKEN"];
  private static readonly PREFIX = "forgejo-ask-";

  public constructor(private readonly _modelKeyEnvs: readonly string[]) {}

  public includes(name: string): boolean {
    if (SecretVariables.NAMES.includes(name) || this._modelKeyEnvs.includes(name)) {
      return true;
    }

    return !name.startsWith("FORGEJO_ASK_") && name !== "ANTHROPIC_BASE_URL";
  }

  /** The `podman run` options that fill the variable from the podman secret `forgejo-ask-<variable>`. */
  public options(name: string): string[] {
    return ["--secret", `${SecretVariables.PREFIX}${name},type=env,target=${name}`];
  }
}
