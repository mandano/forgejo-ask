import type AskTargetDto from "../request/AskTargetDto";

export default interface ThreadPresenceInterface {
  hasThread(target: AskTargetDto): boolean;
}
