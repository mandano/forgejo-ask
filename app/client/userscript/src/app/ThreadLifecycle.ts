import type AskTargetDto from "../request/AskTargetDto";
import type ResolveQueueInterface from "../threads/ResolveQueueInterface";
import type ThreadDto from "../threads/ThreadDto";
import type ThreadRepository from "../threads/ThreadRepository";
import type ThreadSession from "../threads/ThreadSession";
import type ThreadContentCapture from "./ThreadContentCapture";

/** Opens, saves and resolves threads. Resolving deletes the browser copy and queues the backend session. */
export default class ThreadLifecycle {
  public constructor(
    private readonly _repository: ThreadRepository,
    private readonly _resolves: ResolveQueueInterface,
    private readonly _capture: ThreadContentCapture,
  ) {}

  public startSession(target: AskTargetDto): ThreadSession {
    return this._repository.startSession(target);
  }

  /**
   * Stores the thread right away; the line's content follows once the diff is read. Keeps what
   * an earlier save captured, since an open session holds the thread from before the capture.
   * The promise settles when the content is stored.
   */
  public save(target: AskTargetDto, thread: ThreadDto): Promise<void> {
    const stored = this._repository.find(target);
    const content = thread.content ?? stored?.content;
    const saved: ThreadDto = content === undefined ? thread : { ...thread, content };
    this._repository.save(target, saved);
    return this._capture.capture(target);
  }

  /** The storage key of the target's thread, to match threads deleted elsewhere. */
  public keyOf(target: AskTargetDto): string {
    return this._repository.keyOf(target);
  }

  public resolve(target: AskTargetDto, sessionId: string | undefined): void {
    this._repository.remove(target);
    if (sessionId !== undefined) {
      void this._resolves.add(sessionId);
    }
  }
}
