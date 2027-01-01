import type AskTargetDto from "../request/AskTargetDto";
import type ThreadDto from "./ThreadDto";

/** A stored line thread and where it belongs in the page's current version. */
type ThreadPlacementDto = {
  thread: ThreadDto;
  target: AskTargetDto;
};

export default ThreadPlacementDto;
