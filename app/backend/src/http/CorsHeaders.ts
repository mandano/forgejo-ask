import AskProtocol from "@forgejo-ask/shared/AskProtocol";

/** CORS headers for the allowed Forgejo origins; other origins get none, so the browser blocks them. */
export default class CorsHeaders {
  public constructor(private readonly _allowedOrigins: readonly string[]) {}

  public for(origin: string | string[] | undefined): Record<string, string> {
    if (typeof origin !== "string" || !this._allowedOrigins.includes(origin)) {
      return {};
    }

    return {
      "Access-Control-Allow-Origin": origin,
      "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
      "Access-Control-Allow-Headers": `content-type, ${AskProtocol.SECRET_HEADER}`,
      "Access-Control-Max-Age": "600",
      Vary: "Origin",
    };
  }
}
