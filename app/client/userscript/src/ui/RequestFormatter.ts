import AskProtocol from "@forgejo-ask/shared/AskProtocol";
import type TransportRequestDto from "../backend/TransportRequestDto";

/** A request to the backend as text: its URL, its headers without the secret's value, and its JSON body, indented. */
export default class RequestFormatter {
  public static readonly HIDDEN = "(hidden)";

  public format(request: TransportRequestDto): string {
    const lines = [`${request.method} ${request.url}`];
    for (const [name, value] of Object.entries(request.headers)) {
      const shown = name.toLowerCase() === AskProtocol.SECRET_HEADER ? RequestFormatter.HIDDEN : value;
      lines.push(`${name}: ${shown}`);
    }

    if (request.body !== undefined) {
      const body: unknown = JSON.parse(request.body);
      const indented = JSON.stringify(body, undefined, 2);
      lines.push("", indented);
    }

    return lines.join("\n");
  }
}
