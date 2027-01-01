import type ClockInterface from "@forgejo-ask/shared/ClockInterface";
import type LoggerInterface from "../logging/LoggerInterface";
import type AgentQuery from "../providers/anthropic/agent/AgentQuery";

/**
 * What the backend takes from the process it runs in. `main.ts` passes the real ones; tests pass
 * their own, so no context reads a global.
 */
type AppRuntime = {
  /** `process.env`. The keyring's secrets are written into it, since Claude Code reads its key there. */
  env: Record<string, string | undefined>;
  home: string;
  clock: ClockInterface;
  logger: LoggerInterface;
  /** The Agent SDK's `query()`. */
  query: AgentQuery;
  fetch: typeof globalThis.fetch;
};

export default AppRuntime;
