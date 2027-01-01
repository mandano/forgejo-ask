import type AskMode from "@forgejo-ask/shared/AskMode";
import type PanelListenerInterface from "../../src/ui/PanelListenerInterface";

export default class PanelListener implements PanelListenerInterface {
  public readonly sent: string[] = [];
  public readonly modes: AskMode[] = [];
  public readonly models: string[] = [];
  public resolves = 0;
  public closes = 0;

  public onSend(question: string): void {
    this.sent.push(question);
  }

  public onResolve(): void {
    this.resolves++;
  }

  public onClose(): void {
    this.closes++;
  }

  public onModeChange(mode: AskMode): void {
    this.modes.push(mode);
  }

  public onModelChange(model: string): void {
    this.models.push(model);
  }
}
