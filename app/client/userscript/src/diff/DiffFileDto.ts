import type DiffHunkDto from "./DiffHunkDto";

type DiffFileDto = {
  /** `undefined` for an added file. */
  oldPath: string | undefined;
  /** `undefined` for a deleted file. */
  newPath: string | undefined;
  /** The whole `diff --git` section of this file. */
  text: string;
  hunks: DiffHunkDto[];
};

export default DiffFileDto;
