import type AskTargetDto from "../request/AskTargetDto";
import type ThreadSession from "../threads/ThreadSession";
import SentRequests from "./SentRequests";

/** The thread shown in the panel, with the abort handle of its running request. */
export default class OpenThread {
  public status = "";
  public abort = new AbortController();
  public readonly requests = new SentRequests();

  public constructor(
    public readonly target: AskTargetDto,
    public readonly session: ThreadSession,
  ) {}
}
