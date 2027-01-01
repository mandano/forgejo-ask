import type ModelEffort from "./ModelEffort";
import type ModelProvider from "./ModelProvider";

/** What a provider accepts, and the defaults of an entry that leaves a field out. */
type ModelProviderDto = {
  name: ModelProvider;
  efforts: readonly ModelEffort[];
  /** `undefined`: an entry without `effort` sends none. */
  defaultEffort: ModelEffort | undefined;
  defaultKeyEnv: string;
  /** `undefined`: every entry must name its own, since the endpoint decides where the data goes. */
  defaultRetention: string | undefined;
};

export default ModelProviderDto;
