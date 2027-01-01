import type MessagesApi from "./MessagesApi";
import type RuntimeApi from "./RuntimeApi";
import type StorageAreaApi from "./StorageAreaApi";

/** The part of `chrome` the content script uses. */
type ContentApi = {
  runtime: RuntimeApi & MessagesApi;
  storage: { local: StorageAreaApi };
};

export default ContentApi;
