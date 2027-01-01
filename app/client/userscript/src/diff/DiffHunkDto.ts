type DiffHunkDto = {
  oldStart: number;
  oldCount: number;
  newStart: number;
  newCount: number;
  /** The `@@` header line and every line of the hunk. */
  text: string;
};

export default DiffHunkDto;
