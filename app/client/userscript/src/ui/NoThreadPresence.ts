import type ThreadPresenceInterface from "./ThreadPresenceInterface";

/** On a site that isn't trusted no thread is read, so no button is marked as having one. */
export default class NoThreadPresence implements ThreadPresenceInterface {
  public hasThread(): boolean {
    return false;
  }
}
