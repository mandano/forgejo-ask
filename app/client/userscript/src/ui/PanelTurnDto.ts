import type TransportRequestDto from "../backend/TransportRequestDto";
import type ThreadTurnDto from "../threads/ThreadTurnDto";

/** A turn as the panel shows it. The request is for the open panel only and never joins the stored turn. */
type PanelTurnDto = ThreadTurnDto & {
  /** What was sent to the backend for this question; missing for an answer, and for a question asked earlier. */
  request?: TransportRequestDto;
};

export default PanelTurnDto;
