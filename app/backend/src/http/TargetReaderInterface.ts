import type TargetDto from "@forgejo-ask/shared/TargetDto";

/** Reads one kind of target from an untrusted JSON object, or throws `InvalidFieldError`. */
export default interface TargetReaderInterface {
  read(value: object): TargetDto;
}
