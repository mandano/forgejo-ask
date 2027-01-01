import type ModelViewDto from "./ModelViewDto";
import type ModeViewDto from "./ModeViewDto";
import type PanelTurnDto from "./PanelTurnDto";

/** Everything the panel shows; built from a `ThreadSession`. */
type PanelViewDto = {
  title: string;
  turns: PanelTurnDto[];
  busy: boolean;
  /** A line thread with an answer can be put into Forgejo's comment box. */
  canPromote: boolean;
  /** An error or hint below the conversation; empty for none. */
  status: string;
  mode: ModeViewDto;
  model: ModelViewDto;
};

export default PanelViewDto;
