import type DataPaths from "../../../files/DataPaths";
import type AgentEndpoint from "./AgentEndpoint";

/**
 * The environment for the Claude Code process of one model entry: the backend's own, minus its
 * `FORGEJO_ASK_*` settings, so the shared secret and the Forgejo token never reach the agent, and
 * minus every key variable of the model catalog (`catalogKeyEnvs`), so no other entry's or
 * provider's key does. The entry's own key and base URL then go in as `ANTHROPIC_API_KEY` and
 * `ANTHROPIC_BASE_URL`, so the agent talks to the endpoint the entry names, as `diff` does. Each
 * session gets its own config folder (`CLAUDE_CONFIG_DIR`) below the data folder, so everything
 * Claude Code writes for it can be deleted on resolve. The variables that would lead Claude Code to
 * a Claude login (`LOGIN_VARIABLES`) are dropped: it authenticates with the entry's key only.
 * `CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC` is always set. Without it, Claude Code sends the question
 * and the diff again to name the session, and contacts Anthropic directly (metrics, feature flags),
 * even for an entry on another endpoint.
 */
export default class AgentEnvironment {
  private static readonly PRIVATE_PREFIX = "FORGEJO_ASK_";
  private static readonly CLIENT_APP = "forgejo-ask/0.2";
  /** A subscription token, the folder holding the user's login, and an `ant auth login` profile. */
  private static readonly LOGIN_VARIABLES: readonly string[] = [
    "CLAUDE_CODE_OAUTH_TOKEN",
    "CLAUDE_SECURESTORAGE_CONFIG_DIR",
    "ANTHROPIC_PROFILE",
    "ANTHROPIC_CONFIG_DIR",
  ];

  public constructor(
    private readonly _env: Record<string, string | undefined>,
    private readonly _paths: DataPaths,
    private readonly _catalogKeyEnvs: readonly string[],
    private readonly _endpoint: AgentEndpoint,
  ) {}

  public build(sessionId: string): Record<string, string | undefined> {
    const env: Record<string, string | undefined> = {};
    for (const [name, value] of Object.entries(this._env)) {
      if (this.isPassed(name)) {
        env[name] = value;
      }
    }

    this.applyEndpoint(env);
    env.CLAUDE_CONFIG_DIR = this._paths.agentConfigDir(sessionId);
    env.CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC = "1";
    env.CLAUDE_AGENT_SDK_CLIENT_APP = AgentEnvironment.CLIENT_APP;
    return env;
  }

  private isPassed(name: string): boolean {
    return !name.startsWith(AgentEnvironment.PRIVATE_PREFIX)
      && !this._catalogKeyEnvs.includes(name)
      && !AgentEnvironment.LOGIN_VARIABLES.includes(name);
  }

  /** An entry with its own base URL gets no `ANTHROPIC_AUTH_TOKEN`, which Claude Code would send there too. */
  private applyEndpoint(env: Record<string, string | undefined>): void {
    env.ANTHROPIC_API_KEY = this._endpoint.apiKey;

    if (this._endpoint.baseUrl !== undefined) {
      env.ANTHROPIC_BASE_URL = this._endpoint.baseUrl;
      delete env.ANTHROPIC_AUTH_TOKEN;
    }
  }
}
