import ForgejoSelectors from "../forgejo/ForgejoSelectors";
import type ButtonLayoutDto from "./ButtonLayoutDto";

/**
 * The button layouts of a diff (a PR's "Files changed" or a commit), with or without the optional
 * "Ask about file" buttons, and of a file view, which always has its file button.
 */
export default class ButtonLayouts {
  public static readonly DIFF: ButtonLayoutDto = {
    codeCell: ForgejoSelectors.CODE_CELL,
    file: {
      box: ForgejoSelectors.FILE_BOX,
      header: ForgejoSelectors.FILE_HEADER,
      actions: ForgejoSelectors.FILE_HEADER_ACTIONS,
      label: "Ask about file",
    },
  };

  public static readonly DIFF_LINES_ONLY: ButtonLayoutDto = {
    codeCell: ForgejoSelectors.CODE_CELL,
  };

  public static readonly FILE_VIEW: ButtonLayoutDto = {
    codeCell: ForgejoSelectors.CODE_CELL,
    file: {
      box: ForgejoSelectors.FILE_VIEW_BOX,
      header: ForgejoSelectors.FILE_VIEW_HEADER,
      actions: ForgejoSelectors.FILE_VIEW_ACTIONS,
      label: "Ask about this file",
    },
  };
}
