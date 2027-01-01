import type CheckoutSessionRecordDto from "./CheckoutSessionRecordDto";
import type RetiredSessionRecordDto from "./RetiredSessionRecordDto";

/** What the backend keeps about one agent session until it is resolved; `diff` mode keeps nothing. */
type SessionRecordDto = CheckoutSessionRecordDto | RetiredSessionRecordDto;

export default SessionRecordDto;
