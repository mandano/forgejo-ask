import Runtime from "./Runtime";
import type Port from "./Port";

/** `chrome.runtime` in a page that outlived its extension, after an update or reload. */
export default class InvalidatedRuntime extends Runtime {
  public override connect(): Port {
    throw new Error("Extension context invalidated.");
  }
}
