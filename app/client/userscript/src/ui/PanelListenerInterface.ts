import type AskMode from "@forgejo-ask/shared/AskMode";

export default interface PanelListenerInterface {
  onSend(question: string): void;
  onResolve(): void;
  onClose(): void;
  /** A mode was picked for the open thread, before its first question. */
  onModeChange(mode: AskMode): void;
  /** A model was picked for the open thread, before its first question. */
  onModelChange(model: string): void;
}
