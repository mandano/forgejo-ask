import type CommitTargetDto from "@forgejo-ask/shared/CommitTargetDto";
import type PrTargetDto from "@forgejo-ask/shared/PrTargetDto";
import type DiffFileDto from "../diff/DiffFileDto";

/** The diff of the page's PR or commit, and the target that names it and carries its text. */
type DiffContextDto = {
  rawDiff: string;
  files: DiffFileDto[];
  target: PrTargetDto | CommitTargetDto;
};

export default DiffContextDto;
