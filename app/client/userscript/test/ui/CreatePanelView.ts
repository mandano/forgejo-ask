import type PanelViewDto from "../../src/ui/PanelViewDto";

/** An idle, empty panel view in the backend's default mode and model, with the given fields replaced. */
export default class CreatePanelView {
  public run(overrides: Partial<PanelViewDto> = {}): PanelViewDto {
    return {
      title: "t",
      turns: [],
      busy: false,
      canPromote: false,
      status: "",
      mode: { options: [], label: "default (backend not reached)" },
      model: { options: [], label: "default (backend not reached)" },
      ...overrides,
    };
  }
}
