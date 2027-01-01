import type CommitTargetDto from "./CommitTargetDto";
import type FileTargetDto from "./FileTargetDto";
import type PrTargetDto from "./PrTargetDto";

/** What a question is about, with the text that describes it. `kind` tells the variants apart. */
type TargetDto = PrTargetDto | CommitTargetDto | FileTargetDto;

export default TargetDto;
