/** The text of a viewed file, or the window of it that fits, for the `diff` mode. */
type FileTextDto = {
  text: string;
  /** The line number of the text's first line in the file: 1 unless the file was cut to a window. */
  firstLine: number;
  /** Whether the file was too large and `text` is only a window of it. */
  trimmed: boolean;
};

export default FileTextDto;
