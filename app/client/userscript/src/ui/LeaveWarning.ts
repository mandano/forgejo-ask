import type LeaveWarningInterface from "../app/LeaveWarningInterface";
import type LeaveEventInterface from "./LeaveEventInterface";
import type LeaveTargetInterface from "./LeaveTargetInterface";

/**
 * Has the browser ask before the page is left (reload, link, closing the tab) while an answer is
 * arriving: a thread is stored only once its answer is complete, so leaving would lose the question
 * and the answer so far. The listener is added only while an answer is arriving, since a
 * `beforeunload` listener keeps a page out of Firefox's back/forward cache. Answers are counted:
 * switching threads starts a new answer before the aborted one has settled.
 */
export default class LeaveWarning implements LeaveWarningInterface {
  private _arriving = 0;
  private readonly _listener = (event: LeaveEventInterface): void => this.warn(event);

  public constructor(private readonly _target: LeaveTargetInterface) {}

  public begin(): void {
    this._arriving += 1;
    if (this._arriving === 1) {
      this._target.addEventListener("beforeunload", this._listener);
    }
  }

  public end(): void {
    if (this._arriving === 0) {
      return;
    }

    this._arriving -= 1;
    if (this._arriving === 0) {
      this._target.removeEventListener("beforeunload", this._listener);
    }
  }

  private warn(event: LeaveEventInterface): void {
    event.preventDefault();
    // Browsers show their own text; the value only has to be set.
    event.returnValue = "An answer is still arriving and would be lost.";
  }
}
