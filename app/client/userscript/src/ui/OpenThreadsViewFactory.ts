import type ChatTurnDto from "@forgejo-ask/shared/ChatTurnDto";
import type ListedThreadDto from "../threads/ListedThreadDto";
import type ThreadPageUrl from "../threads/ThreadPageUrl";
import type ThreadTargetReader from "../threads/ThreadTargetReader";
import type OpenThreadRowDto from "./OpenThreadRowDto";
import type OpenThreadsGroupDto from "./OpenThreadsGroupDto";
import type OpenThreadsViewDto from "./OpenThreadsViewDto";
import type ScopeTargetLabels from "./ScopeTargetLabels";
import type ThreadScopeTitle from "./ThreadScopeTitle";
import type ThreadTimeLabel from "./ThreadTimeLabel";

/** Groups the listed threads by page, in the order they come (the latest change first). */
export default class OpenThreadsViewFactory {
  public constructor(
    private readonly _labels: ScopeTargetLabels,
    private readonly _targets: ThreadTargetReader,
    private readonly _titles: ThreadScopeTitle,
    private readonly _urls: ThreadPageUrl,
    private readonly _times: ThreadTimeLabel,
  ) {}

  public create(threads: ListedThreadDto[]): OpenThreadsViewDto {
    const groups = new Map<string, OpenThreadsGroupDto>();
    for (const listed of threads) {
      const title = this._titles.format(listed.scope);
      const group = groups.get(title) ?? { title, rows: [] };
      const row = this.row(listed);
      group.rows.push(row);
      groups.set(title, group);
    }

    const list = [...groups.values()];
    return { groups: list, count: threads.length };
  }

  private row(listed: ListedThreadDto): OpenThreadRowDto {
    const thread = listed.thread;
    const target = this._targets.read(thread);
    const label = this._labels[listed.scope.kind].format(target);
    const url = this._urls.build(listed.scope, thread.filePath);
    const meta = this.meta(listed);
    return { key: listed.key, label, url, meta };
  }

  private meta(listed: ListedThreadDto): string {
    const questions = this.questions(listed.thread.turns);
    const noun = questions === 1 ? "question" : "questions";
    const time = this._times.format(listed.thread.updatedAt);
    return `${questions} ${noun} · last change ${time}`;
  }

  private questions(turns: ChatTurnDto[]): number {
    let count = 0;
    for (const turn of turns) {
      if (turn.role === "user") {
        count++;
      }
    }

    return count;
  }
}
