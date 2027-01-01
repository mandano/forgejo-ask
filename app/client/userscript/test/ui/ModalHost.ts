import type ModalHostInterface from "../../src/ui/ModalHostInterface";
import type ModalMountDto from "../../src/ui/ModalMountDto";

/** Mounts popups in a plain element inside the host, so tests can query them. */
export default class ModalHost implements ModalHostInterface {
  public constructor(private readonly _document: Document) {}

  public create(): ModalMountDto {
    const host = this._document.createElement("div");
    host.className = "test-modal-host";
    const root = this._document.createElement("div");
    host.append(root);
    return { host, root };
  }
}
