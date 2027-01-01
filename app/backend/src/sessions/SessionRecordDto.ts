import type CheckoutSessionRecordDto from "./CheckoutSessionRecordDto";
import type WorkingCopySessionRecordDto from "./WorkingCopySessionRecordDto";

/** What the backend keeps about one agent session until it is resolved; `diff` mode keeps nothing. */
type SessionRecordDto = CheckoutSessionRecordDto | WorkingCopySessionRecordDto;

export default SessionRecordDto;
