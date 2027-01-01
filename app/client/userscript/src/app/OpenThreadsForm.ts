import type OpenThreadsList from "../threads/OpenThreadsList";
import type OpenThreadsViewDto from "../ui/OpenThreadsViewDto";
import type OpenThreadsViewFactory from "../ui/OpenThreadsViewFactory";

/** What the open threads popup shows and does, without the DOM. */
export default class OpenThreadsForm {
  public constructor(
    private readonly _list: OpenThreadsList,
    private readonly _views: OpenThreadsViewFactory,
  ) {}

  public view(): OpenThreadsViewDto {
    const threads = this._list.threads();
    return this._views.create(threads);
  }

  /** Returns the deleted keys. */
  public resolve(key: string): string[] {
    return this._list.resolve(key);
  }

  /** Returns the deleted keys. */
  public clearAll(): string[] {
    return this._list.clearAll();
  }
}
