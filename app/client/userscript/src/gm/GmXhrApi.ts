/** The subset of `GM_xmlhttpRequest` the userscript uses (Violentmonkey and Tampermonkey share it). */
type GmXhrResponse = {
  status: number;
  readyState: number;
  /** Missing in Tampermonkey until the response is complete, and always with `responseType: "stream"`. */
  responseText?: string;
  /** With `responseType: "stream"` in Tampermonkey, a `ReadableStream` of the body. */
  response?: unknown;
};

type GmXhrDetails = {
  method: "GET" | "POST" | "DELETE";
  url: string;
  headers: Record<string, string>;
  data?: string;
  /** Only Tampermonkey knows it. Violentmonkey loses the text with any `responseType`. */
  responseType?: "stream";
  onreadystatechange?: (response: GmXhrResponse) => void;
  onprogress?: (response: GmXhrResponse) => void;
  onload?: (response: GmXhrResponse) => void;
  onerror?: (response: GmXhrResponse) => void;
  ontimeout?: (response: GmXhrResponse) => void;
  onabort?: (response: GmXhrResponse) => void;
};

type GmXhrApi = (details: GmXhrDetails) => { abort(): void };

export type { GmXhrDetails, GmXhrResponse };
export default GmXhrApi;
