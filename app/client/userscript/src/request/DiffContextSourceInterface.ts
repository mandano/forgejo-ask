import type DiffContextDto from "./DiffContextDto";

export default interface DiffContextSourceInterface {
  load(): Promise<DiffContextDto>;
}
