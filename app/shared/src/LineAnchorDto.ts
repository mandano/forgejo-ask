type LineAnchorDto = {
  /** `left` is the old file (deleted lines), `right` the new file. */
  side: "left" | "right";
  number: number;
};

export default LineAnchorDto;
