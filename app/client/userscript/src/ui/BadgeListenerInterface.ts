import type AskTargetDto from "../request/AskTargetDto";

export default interface BadgeListenerInterface {
  onOpenThread(target: AskTargetDto): void;
}
