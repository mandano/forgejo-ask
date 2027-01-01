/** What the background sends back for one request: `status`, any number of `text`, then `end`; or `error` at any point. */
type RelayMessageDto =
  | { type: "status"; status: number }
  /** A piece of the response body. */
  | { type: "text"; text: string }
  | { type: "end" }
  /** The request was refused, or the backend couldn't be reached or closed the connection. */
  | { type: "error" };

export default RelayMessageDto;
