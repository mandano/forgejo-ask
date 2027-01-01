import type BackendOutage from "../backend/BackendOutage";

/**
 * Says in words why the backend gave no reply, so a wrong secret isn't mistaken for a backend that
 * isn't running. Without an outage no reply has arrived yet, which reads like a backend not reached.
 */
export default class OutageLabels {
  private static readonly REASONS: Record<BackendOutage, string> = {
    "secret-missing": "secret not set",
    "secret-rejected": "secret rejected",
    unreachable: "backend not reached",
    error: "backend error",
  };

  private static readonly SENTENCES: Record<BackendOutage, string> = {
    "secret-missing": "The backend secret isn't set",
    "secret-rejected": "The backend rejected the secret",
    unreachable: "The backend can't be reached",
    error: "The backend answered with an error",
  };

  /** A few words for a label, such as "secret rejected". */
  public reason(outage: BackendOutage | undefined): string {
    return OutageLabels.REASONS[outage ?? "unreachable"];
  }

  /** The start of a sentence, without its full stop, such as "The backend rejected the secret". */
  public sentence(outage: BackendOutage | undefined): string {
    return OutageLabels.SENTENCES[outage ?? "unreachable"];
  }
}
