import type SecretVariables from "./SecretVariables";

/** Splits the variables the backend's container gets into settings and secrets. Empty ones are left out. */
export default class ServiceVariables {
  public readonly settings: ReadonlyMap<string, string>;
  /** The `podman run` options for the secrets. They name them and hold no value. */
  public readonly secretOptions: readonly string[];

  public constructor(names: readonly string[], env: Record<string, string | undefined>, secrets: SecretVariables) {
    const settings = new Map<string, string>();
    const secretOptions: string[] = [];
    for (const name of names) {
      const value = env[name];
      if (value === undefined || value === "") {
        continue;
      }

      if (secrets.includes(name)) {
        const options = secrets.options(name);
        secretOptions.push(...options);
      } else {
        settings.set(name, value);
      }
    }

    this.settings = settings;
    this.secretOptions = secretOptions;
  }
}
