import type MessagesApi from "../../src/browser/MessagesApi";

type Listener = (message: unknown, sender: unknown, respond: (answer: unknown) => void) => void;

/** The messages a page receives. `deliver` returns the listeners' answer, `undefined` when none answered. */
export default class Messages implements MessagesApi {
  private readonly _listeners: Listener[] = [];

  public readonly onMessage = {
    addListener: (listener: Listener): void => void this._listeners.push(listener),
  };

  public deliver(message: unknown): unknown {
    const answers: unknown[] = [];
    for (const listener of this._listeners) {
      listener(message, {}, (answer) => answers.push(answer));
    }

    return answers[0];
  }
}
