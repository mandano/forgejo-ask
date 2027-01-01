import type OpenThreadsGroupDto from "./OpenThreadsGroupDto";

/** What the open threads popup shows: the groups with the latest change first. */
type OpenThreadsViewDto = {
  groups: OpenThreadsGroupDto[];
  count: number;
};

export default OpenThreadsViewDto;
