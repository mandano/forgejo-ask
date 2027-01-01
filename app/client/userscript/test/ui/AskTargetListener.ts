import type AskTargetDto from "../../src/request/AskTargetDto";
import type AskTargetListenerInterface from "../../src/ui/AskTargetListenerInterface";

export default class AskTargetListener implements AskTargetListenerInterface {
  public readonly asks: { target: AskTargetDto; anchor: Element | undefined }[] = [];

  public onAsk(target: AskTargetDto, anchor: Element | undefined): void {
    this.asks.push({ target, anchor });
  }
}
