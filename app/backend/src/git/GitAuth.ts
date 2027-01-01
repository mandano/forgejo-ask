import type ForgejoInstanceDto from "../forgejo/ForgejoInstanceDto";

/**
 * Git environment that sends a Forgejo token as a basic-auth header. Passing it through
 * `GIT_CONFIG_*` keeps it out of the command line (visible in `ps`) and out of the clone's config.
 * Each header is bound to its instance's URL (`http.<url>.extraHeader`), so git itself never sends
 * a token to another instance, whatever URL a clone names.
 */
export default class GitAuth {
  public constructor(private readonly _instances: readonly ForgejoInstanceDto[]) {}

  public env(): Record<string, string> {
    const env: Record<string, string> = {};
    let count = 0;
    for (const { url, token } of this._instances) {
      if (token === undefined) {
        continue;
      }

      const credentials = Buffer.from(`forgejo-ask:${token}`).toString("base64");
      env[`GIT_CONFIG_KEY_${count}`] = `http.${url}.extraHeader`;
      env[`GIT_CONFIG_VALUE_${count}`] = `Authorization: Basic ${credentials}`;
      count++;
    }

    if (count > 0) {
      env.GIT_CONFIG_COUNT = `${count}`;
    }

    return env;
  }
}
