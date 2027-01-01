import type ClickedTargetDto from "./ClickedTargetDto";

export default interface SiteTrustedListenerInterface {
  /** The user trusted the site; `clicked` is the button that led there, missing when it was the badge. */
  onTrusted(root: Element, clicked: ClickedTargetDto | undefined): void;
}
