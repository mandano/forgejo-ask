import type CommitLocationDto from "./CommitLocationDto";
import type FileLocationDto from "./FileLocationDto";
import type PrLocationDto from "./PrLocationDto";

/** A page the userscript asks on; `kind` tells them apart. */
type PageLocationDto = PrLocationDto | CommitLocationDto | FileLocationDto;

export default PageLocationDto;
