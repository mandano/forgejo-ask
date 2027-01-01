import type ModelEffort from "./ModelEffort";
import type ModelProvider from "./ModelProvider";

/** One model the backend owner allows, from `FORGEJO_ASK_MODELS`. Holds no key, only the key's variable name. */
type ModelEntryDto = {
  /** What the browser sends to pick this model; stored in threads and session records. */
  id: string;
  /** Shown in the picker. */
  label: string;
  provider: ModelProvider;
  /** The provider's model name, for example `claude-opus-5-5` or `qwen3-coder`. */
  model: string;
  /** `undefined` sends none, so the provider's own default applies. */
  effort: ModelEffort | undefined;
  /** `undefined` uses the provider's default endpoint. Never contains credentials or a query. */
  baseUrl: string | undefined;
  /** The environment variable that holds the key; `undefined` sends none (a local server). */
  keyEnv: string | undefined;
  /** Where the data goes, shown in the popup, for example "Anthropic API". */
  retention: string;
};

export default ModelEntryDto;
