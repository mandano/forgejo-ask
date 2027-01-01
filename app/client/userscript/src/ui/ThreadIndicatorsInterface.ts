import type AskTargetDto from "../request/AskTargetDto";

export default interface ThreadIndicatorsInterface {
  refresh(): void;
  anchorFor(target: AskTargetDto): Element | undefined;
}
