import type QuestionDto from "@forgejo-ask/shared/QuestionDto";

type ValidationResultDto<T = QuestionDto> =
  | { valid: true; request: T }
  | { valid: false; error: string };

export default ValidationResultDto;
