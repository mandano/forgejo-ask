export default interface TimerInterface {
  /** Resolves after about `milliseconds`. */
  wait(milliseconds: number): Promise<void>;
}
