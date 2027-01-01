/** What ForgejoWriteWatcher needs of a Playwright page: its request events. */
export default interface RequestSourceInterface {
  on(event: "request", listener: (request: { method(): string; url(): string }) => void): unknown;
}
