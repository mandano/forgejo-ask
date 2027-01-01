type PanelElementsDto = {
  root: HTMLElement;
  title: HTMLElement;
  /** Tells, while the panel is minimized, that an answer is still arriving, or shows the status. */
  notice: HTMLElement;
  log: HTMLElement;
  status: HTMLElement;
  /** Picks the mode of a thread without a question yet. */
  modeSelect: HTMLSelectElement;
  /** Names the mode once it is fixed, or when there is nothing to pick. */
  modeLabel: HTMLElement;
  /** Picks the model of a thread without a question yet. */
  modelSelect: HTMLSelectElement;
  /** Names the model and where its data goes once it is fixed, or when there is nothing to pick. */
  modelLabel: HTMLElement;
  input: HTMLTextAreaElement;
  send: HTMLButtonElement;
  promote: HTMLButtonElement;
  /** Moves the panel above or below its line. Hidden while the panel floats. */
  flip: HTMLButtonElement;
  settings: HTMLButtonElement;
  /** Collapses the panel to its header line, and restores it. */
  minimize: HTMLButtonElement;
  close: HTMLButtonElement;
  resolve: HTMLButtonElement;
};

export default PanelElementsDto;
