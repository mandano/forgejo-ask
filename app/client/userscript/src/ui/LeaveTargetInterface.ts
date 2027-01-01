import type LeaveEventInterface from "./LeaveEventInterface";

/** The part of `window` that `LeaveWarning` listens on. */
export default interface LeaveTargetInterface {
  addEventListener(type: "beforeunload", listener: (event: LeaveEventInterface) => void): void;
  removeEventListener(type: "beforeunload", listener: (event: LeaveEventInterface) => void): void;
}
