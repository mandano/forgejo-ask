import AskButtons from "../ui/AskButtons";
import type AskPanel from "../ui/AskPanel";
import AskTargetLabel from "../ui/AskTargetLabel";
import PageAskButton from "../ui/PageAskButton";
import type PageProfileDto from "../ui/PageProfileDto";
import PageProfiles from "../ui/PageProfiles";
import ThreadBadge from "../ui/ThreadBadge";
import ThreadIndicators from "../ui/ThreadIndicators";
import type PageContext from "./PageContext";
import PanelContext from "./PanelContext";

/** What the script shows on the page: the line and page buttons, the thread badge and the panel. */
export default class ViewContext {
  private _label: AskTargetLabel | undefined;
  private _panel: PanelContext | undefined;
  private _buttons: AskButtons | undefined;
  private _pageButton: PageAskButton | undefined;
  private _badge: ThreadBadge | undefined;
  private _indicators: ThreadIndicators | undefined;

  public constructor(private readonly _page: PageContext) {}

  /** The texts of this page kind. */
  public get profile(): PageProfileDto {
    const profiles = new PageProfiles();
    return profiles.for(this._page.location);
  }

  public get label(): AskTargetLabel {
    if (this._label === undefined) {
      this._label = new AskTargetLabel(this.profile);
    }

    return this._label;
  }

  /** The panel, and what keeps it clear of Forgejo's comment forms. */
  public get panelParts(): PanelContext {
    if (this._panel === undefined) {
      this._panel = new PanelContext(this._page.app);
    }

    return this._panel;
  }

  public get panel(): AskPanel {
    return this.panelParts.panel;
  }

  public get buttons(): AskButtons {
    if (this._buttons === undefined) {
      const document = this._page.app.runtime.document;
      const source = this._page.source;
      const threads = this._page.threads;
      this._buttons = new AskButtons(document, source.reader, source.layout, threads.matcher, threads.repository);
    }

    return this._buttons;
  }

  public get pageButton(): PageAskButton {
    if (this._pageButton === undefined) {
      const document = this._page.app.runtime.document;
      this._pageButton = new PageAskButton(document, this._page.threads.repository, this.profile);
    }

    return this._pageButton;
  }

  public get badge(): ThreadBadge {
    if (this._badge === undefined) {
      this._badge = new ThreadBadge(this._page.app.runtime.document, this.label);
    }

    return this._badge;
  }

  public get indicators(): ThreadIndicators {
    if (this._indicators === undefined) {
      this._indicators = new ThreadIndicators(this.buttons, this.pageButton, this.badge, this._page.threads.repository);
    }

    return this._indicators;
  }
}
