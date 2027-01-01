import type BackendSettings from "./BackendSettings";

/**
 * The backend's whole environment in a run. It is built from nothing but the settings and PATH,
 * so no key, secret or token of yours reaches the backend: the keyring is off, `.env` isn't read,
 * and the API key is a dummy the fake Messages API accepts. `diff` is the default mode; a spec that
 * wants Claude Code to answer picks `checkout` in the panel.
 */
export default class BackendEnvironment {
  public build(settings: BackendSettings, path: string | undefined): Record<string, string | undefined> {
    return {
      PATH: path,
      HOME: settings.dataDir,
      FORGEJO_ASK_PORT: String(settings.port),
      FORGEJO_ASK_SECRET: settings.secret,
      FORGEJO_ASK_ALLOWED_ORIGIN: settings.allowedOrigin,
      FORGEJO_ASK_MODES: "diff,checkout",
      FORGEJO_ASK_MODE: "diff",
      FORGEJO_ASK_KEYRING: "off",
      FORGEJO_ASK_DATA_DIR: settings.dataDir,
      ANTHROPIC_API_KEY: "e2e-dummy-key",
      ANTHROPIC_BASE_URL: settings.modelUrl,
    };
  }
}
