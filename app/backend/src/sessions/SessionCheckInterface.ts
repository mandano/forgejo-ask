import type AskRequestDto from "@forgejo-ask/shared/AskRequestDto";

/** Checks a question against the session it continues, before the answer starts streaming. */
export default interface SessionCheckInterface {
  /** Why the request doesn't fit its session, or `undefined` when it does. */
  mismatch(request: AskRequestDto): Promise<string | undefined>;
}
