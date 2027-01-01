import type ModalHostInterface from "./ModalHostInterface";
import type ModalMountDto from "./ModalMountDto";

/**
 * Puts a popup into a closed shadow root, so Forgejo's page scripts can't reach its fields
 * through the DOM and Forgejo's styles don't leak in.
 */
export default class ClosedShadowHost implements ModalHostInterface {
  public static readonly HOST_CLASS = "forgejo-ask-settings-host";

  /** `className` tells the popups apart in the page; the settings popup's is the default. */
  public constructor(
    private readonly _document: Document,
    private readonly _className = ClosedShadowHost.HOST_CLASS,
  ) {}

  public create(): ModalMountDto {
    const host = this._document.createElement("div");
    host.className = this._className;
    const root = host.attachShadow({ mode: "closed" });
    return { host, root };
  }
}
