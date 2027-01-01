import type OpenThreadRowDto from "./OpenThreadRowDto";

/** The threads of one PR or commit, or of the file views of one ref. */
type OpenThreadsGroupDto = {
  title: string;
  rows: OpenThreadRowDto[];
};

export default OpenThreadsGroupDto;
