import type ModalMountDto from "./ModalMountDto";

export default interface ModalHostInterface {
  /** A new, empty place for a popup; not yet in the page. */
  create(): ModalMountDto;
}
