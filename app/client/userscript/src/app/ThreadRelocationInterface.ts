export default interface ThreadRelocationInterface {
  /** Moves the page's line threads to where their lines are now. */
  run(): Promise<void>;
}
