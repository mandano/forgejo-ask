import type TransportRequestDto from "../backend/TransportRequestDto";

/**
 * The requests that carried the open thread's questions, for "Show request". Kept in memory only:
 * they are never stored, and closing the panel drops them.
 */
export default class SentRequests {
  private readonly _requests = new Map<number, TransportRequestDto>();

  /** `turn` is the question's position among the thread's turns. */
  public record(turn: number, request: TransportRequestDto): void {
    this._requests.set(turn, request);
  }

  /** Missing for a question asked before the panel was opened. */
  public at(turn: number): TransportRequestDto | undefined {
    return this._requests.get(turn);
  }

  /** Forgets the request of a question that got no answer, since the question leaves the thread too. */
  public drop(turn: number): void {
    this._requests.delete(turn);
  }

  public clear(): void {
    this._requests.clear();
  }
}
