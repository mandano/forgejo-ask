import type AskRequestDto from "@forgejo-ask/shared/AskRequestDto";
import type SessionCheckInterface from "./SessionCheckInterface";

/** Runs several session checks in order; the first mismatch wins. */
export default class SessionChecks implements SessionCheckInterface {
  public constructor(private readonly _checks: readonly SessionCheckInterface[]) {}

  public async mismatch(request: AskRequestDto): Promise<string | undefined> {
    for (const check of this._checks) {
      const mismatch = await check.mismatch(request);
      if (mismatch !== undefined) {
        return mismatch;
      }
    }

    return undefined;
  }
}
