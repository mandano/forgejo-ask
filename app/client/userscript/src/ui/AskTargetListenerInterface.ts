import type AskTargetDto from "../request/AskTargetDto";

export default interface AskTargetListenerInterface {
  /**
   * The reviewer clicked "Ask"; `anchor` is the element the panel opens next to, or missing for a
   * floating panel (a question about the whole PR).
   */
  onAsk(target: AskTargetDto, anchor: Element | undefined): void;
}
