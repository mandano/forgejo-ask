/** Where Claude Code sends one model entry's requests, and with which key. */
type AgentEndpoint = {
  /** The entry's key, always set: Claude Code never falls back to a Claude login. */
  apiKey: string;
  /** `undefined` keeps the backend's `ANTHROPIC_BASE_URL`, or Claude Code's default endpoint. */
  baseUrl: string | undefined;
};

export default AgentEndpoint;
