import type TransportListenerInterface from "./TransportListenerInterface";

/** Reads a response body to its end and hands the listener each piece as text, as it arrives. */
export default class StreamTextReader {
  /** Rejects once the signal is aborted, as `fetch` does; a piece already on its way is dropped. */
  public async run(stream: ReadableStream<Uint8Array>, listener: TransportListenerInterface, signal: AbortSignal): Promise<void> {
    const decoder = new TextDecoder();
    const reader = stream.getReader();
    for (;;) {
      const { done, value } = await reader.read();
      signal.throwIfAborted();
      if (done) {
        break;
      }

      const text = decoder.decode(value, { stream: true });
      listener.onText(text);
    }

    const tail = decoder.decode();
    if (tail !== "") {
      listener.onText(tail);
    }
  }
}
