import type AskTargetDto from "../../src/request/AskTargetDto";
import AskTargetMatcher from "../../src/request/AskTargetMatcher";
import type ThreadPresenceInterface from "../../src/ui/ThreadPresenceInterface";

export default class ThreadPresence implements ThreadPresenceInterface {
  public readonly targets: AskTargetDto[] = [];
  private readonly _matcher = new AskTargetMatcher();

  public hasThread(target: AskTargetDto): boolean {
    for (const known of this.targets) {
      if (this._matcher.matches(known, target)) {
        return true;
      }
    }
    return false;
  }
}
