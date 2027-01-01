/** The start of a list item line: `- `, `* `, `+ `, `1. ` or `1) `. */
type ListMarkerDto = {
  /** Spaces before the marker. */
  indent: number;
  ordered: boolean;
  /** The number of an ordered item; 1 for a bullet. */
  number: number;
  /** Characters up to the item's text: indent, marker and the spaces after it. */
  width: number;
};

export default ListMarkerDto;
