import PageStarts from "../app/PageStarts";
import ThreadRelocation from "../app/ThreadRelocation";
import ButtonPreferences from "../settings/ButtonPreferences";
import LineRelocator from "../threads/LineRelocator";
import ThreadLocator from "../threads/ThreadLocator";
import DiffObserver from "../ui/DiffObserver";
import DiffPageStart from "../ui/DiffPageStart";
import FilePageStart from "../ui/FilePageStart";
import type PageStartInterface from "../ui/PageStartInterface";
import LockedPageContext from "./LockedPageContext";
import type PageContext from "./PageContext";

/** How the page starts: at once on a PR, once the backend answers about the target on the other pages. */
export default class PageStartContext {
  private _relocation: ThreadRelocation | undefined;
  private _pageStart: PageStartInterface | undefined;
  private _buttonPreferences: ButtonPreferences | undefined;
  private _locked: LockedPageContext | undefined;

  public constructor(private readonly _page: PageContext) {}

  /** Which optional buttons the page gets; it reads the settings at each call. */
  public get buttonPreferences(): ButtonPreferences {
    if (this._buttonPreferences === undefined) {
      this._buttonPreferences = new ButtonPreferences(this._page.app.storage.settings);
    }

    return this._buttonPreferences;
  }

  /** What the page shows instead while its site isn't trusted. */
  public get locked(): LockedPageContext {
    if (this._locked === undefined) {
      this._locked = new LockedPageContext(this._page);
    }

    return this._locked;
  }

  /**
   * Line threads follow their line after a force-push or rebase, or when a viewed branch moves; this loads
   * the diff or file only when a thread can be checked. A commit never changes, so its threads stay where they are.
   */
  public get relocation(): ThreadRelocation {
    if (this._relocation === undefined) {
      const threads = this._page.threads;
      const relocator = new LineRelocator();
      const locator = new ThreadLocator(this._page.source.lineSource, relocator);
      this._relocation = new ThreadRelocation(threads.repository, locator, threads.matcher, this._page.view.indicators);
    }

    return this._relocation;
  }

  public get pageStart(): PageStartInterface {
    if (this._pageStart === undefined) {
      const view = this._page.view;
      const observer = new DiffObserver(this._page.app.runtime.MutationObserver, view.buttons);
      const panelWatchers = [view.panelParts.commentForms, view.panelParts.resizes, view.panelParts.scrolls];
      const diffStart = new DiffPageStart(observer, view.pageButton, view.indicators, this.buttonPreferences, panelWatchers);
      const fileStart = new FilePageStart(view.buttons, view.indicators, view.panelParts.scrolls);
      const starts = new PageStarts(this._page.repo.capabilities, diffStart, fileStart, this.relocation);
      this._pageStart = starts.for(this._page.location);
    }

    return this._pageStart;
  }
}
