/** Where `AskButtons` puts the button of each file on one kind of page. */
type FileButtonLayoutDto = {
  /** A file's box; its file button goes into the box's header. */
  box: string;
  header: string;
  /** The header's actions, where the file button goes first; without them it goes first in the header. */
  actions: string;
  label: string;
};

export default FileButtonLayoutDto;
