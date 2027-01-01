import type FileButtonLayoutDto from "./FileButtonLayoutDto";

/** Where `AskButtons` puts its buttons on one kind of page. */
type ButtonLayoutDto = {
  /** A code cell; its line button goes first in it. */
  codeCell: string;
  /** Whether the line buttons go to the right end of the line; missing for the left of the code. */
  lineButtonsAtEnd?: boolean;
  /** Where each file's button goes; missing when the files get none. */
  file?: FileButtonLayoutDto;
};

export default ButtonLayoutDto;
