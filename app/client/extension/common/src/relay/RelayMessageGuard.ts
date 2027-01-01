import type RelayMessageDto from "./RelayMessageDto";

/** Narrows a message from the background to a `RelayMessageDto`. */
export default class RelayMessageGuard {
  public check(value: unknown): RelayMessageDto | undefined {
    if (typeof value !== "object" || value === null || !("type" in value)) {
      return undefined;
    }

    switch (value.type) {
      case "status":
        return "status" in value && typeof value.status === "number" ? { type: "status", status: value.status } : undefined;
      case "text":
        return "text" in value && typeof value.text === "string" ? { type: "text", text: value.text } : undefined;
      case "end":
        return { type: "end" };
      case "error":
        return { type: "error" };
      default:
        return undefined;
    }
  }
}
