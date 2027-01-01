import type ThreadDto from "./ThreadDto";
import type ThreadScopeDto from "./ThreadScopeDto";

/** A stored thread of any page, with the page it belongs to. */
type ListedThreadDto = {
  key: string;
  scope: ThreadScopeDto;
  thread: ThreadDto;
};

export default ListedThreadDto;
