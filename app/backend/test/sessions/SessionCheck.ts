import type AskRequestDto from "@forgejo-ask/shared/AskRequestDto";
import type SessionCheckInterface from "../../src/sessions/SessionCheckInterface";

/** Answers every request with `mismatch`; records the requests it checked. */
export default class SessionCheck implements SessionCheckInterface {
  public readonly requests: AskRequestDto[] = [];

  public constructor(private readonly _mismatch?: string) {}

  public async mismatch(request: AskRequestDto): Promise<string | undefined> {
    this.requests.push(request);
    return this._mismatch;
  }
}
