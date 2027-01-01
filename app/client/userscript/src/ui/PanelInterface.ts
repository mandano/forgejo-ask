import type PanelViewDto from "./PanelViewDto";

export default interface PanelInterface {
  show(anchor: Element | undefined): void;
  hide(): void;
  /** Whether the panel is shown in full: neither hidden nor minimized. */
  isExpanded(): boolean;
  /** Removes the thread's text (question, answers, draft) from the page, for a resolved thread. */
  clear(): void;
  render(view: PanelViewDto): void;
  setInput(text: string): void;
}
