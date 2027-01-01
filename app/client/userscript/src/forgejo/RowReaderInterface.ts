import type AskTargetDto from "../request/AskTargetDto";

/** Reads what a code cell or a file's box asks about; nothing for one that can't be asked about. */
export default interface RowReaderInterface {
  lineTarget(cell: Element): AskTargetDto | undefined;
  fileTarget(fileBox: Element): AskTargetDto | undefined;
}
