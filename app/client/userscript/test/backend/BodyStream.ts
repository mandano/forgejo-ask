/** A response body whose pieces the test sends by hand. */
export default class BodyStream {
  public readonly stream: ReadableStream<Uint8Array>;
  private _controller: ReadableStreamDefaultController<Uint8Array> | undefined;

  public constructor() {
    this.stream = new ReadableStream({ start: (controller) => this.keep(controller) });
  }

  public send(piece: string | Uint8Array): void {
    const bytes = typeof piece === "string" ? new TextEncoder().encode(piece) : piece;
    this.controller.enqueue(bytes);
  }

  public end(): void {
    this.controller.close();
  }

  public fail(error: Error): void {
    this.controller.error(error);
  }

  private get controller(): ReadableStreamDefaultController<Uint8Array> {
    if (this._controller === undefined) {
      throw new Error("the stream has not started");
    }

    return this._controller;
  }

  private keep(controller: ReadableStreamDefaultController<Uint8Array>): void {
    this._controller = controller;
  }
}
