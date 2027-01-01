import type AskTargetDto from "../request/AskTargetDto";
import type AskTargetMatcher from "../request/AskTargetMatcher";
import type ThreadDto from "../threads/ThreadDto";
import type ThreadLocator from "../threads/ThreadLocator";
import type ThreadPlacementDto from "../threads/ThreadPlacementDto";
import type ThreadRepository from "../threads/ThreadRepository";
import type ThreadIndicatorsInterface from "../ui/ThreadIndicatorsInterface";
import type ThreadRelocationInterface from "./ThreadRelocationInterface";

/**
 * Moves the page's line threads to where their lines are now: in a PR's diff after a force-push or
 * rebase, or in a viewed file after its branch moved. A thread whose line is gone moves to its orphan
 * key, and back once the line is there again. A thread whose new line already has another thread is
 * orphaned instead, so neither is overwritten. Runs once per page; the diff or file is only loaded when
 * a thread can be checked, and nothing moves when it can't be loaded.
 */
export default class ThreadRelocation implements ThreadRelocationInterface {
  public constructor(
    private readonly _repository: ThreadRepository,
    private readonly _locator: ThreadLocator,
    private readonly _matcher: AskTargetMatcher,
    private readonly _indicators: ThreadIndicatorsInterface,
  ) {}

  public async run(): Promise<void> {
    const threads = this._repository.threads();
    const checkable = threads.filter((thread) => this.isCheckable(thread));
    if (checkable.length === 0) {
      return;
    }

    const placements = await this.tryPlaceAll(checkable);
    if (placements === undefined) {
      return;
    }

    const blocked = this.moveAll(placements);
    for (const placement of blocked) {
      this.orphan(placement.thread);
    }

    this._indicators.refresh();
  }

  private isCheckable(thread: ThreadDto): boolean {
    return thread.line !== undefined && thread.content !== undefined;
  }

  private async tryPlaceAll(threads: ThreadDto[]): Promise<ThreadPlacementDto[] | undefined> {
    try {
      return await this.placeAll(threads);
    } catch {
      return undefined;
    }
  }

  private async placeAll(threads: ThreadDto[]): Promise<ThreadPlacementDto[]> {
    const placements: ThreadPlacementDto[] = [];
    for (const thread of threads) {
      const target = await this._locator.locate(thread);
      if (target !== undefined) {
        placements.push({ thread, target });
      }
    }

    return placements;
  }

  /**
   * Moves every thread that can move, again and again while one moves: a thread may wait for
   * a line that another thread is about to leave. Returns the threads still blocked; threads
   * already in place count as moved.
   */
  private moveAll(placements: ThreadPlacementDto[]): ThreadPlacementDto[] {
    let pending = placements;
    let progress = true;
    while (progress && pending.length > 0) {
      const blocked = pending.filter((placement) => !this.relocate(placement));
      progress = blocked.length < pending.length;
      pending = blocked;
    }

    return pending;
  }

  /** Whether the thread is where it belongs now. */
  private relocate(placement: ThreadPlacementDto): boolean {
    const current = this._repository.targetOf(placement.thread);
    if (this._matcher.matches(current, placement.target)) {
      return true;
    }

    return this._repository.move(current, placement.target);
  }

  /** An orphan already, or its orphan key taken too: the thread stays where it is. */
  private orphan(thread: ThreadDto): void {
    const current = this._repository.targetOf(thread);
    if (current.orphaned !== true) {
      const orphan: AskTargetDto = { ...current, orphaned: true };
      this._repository.move(current, orphan);
    }
  }
}
