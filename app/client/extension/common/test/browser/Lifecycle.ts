import type LifecycleApi from "../../src/browser/LifecycleApi";
import BrowserEvent from "./BrowserEvent";

/** `chrome.runtime`'s start events, fired by the test. */
export default class Lifecycle implements LifecycleApi {
  public readonly onInstalled = new BrowserEvent();
  public readonly onStartup = new BrowserEvent();
}
