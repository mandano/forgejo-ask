import type QuestionDto from "@forgejo-ask/shared/QuestionDto";

type DecodeResultDto<T = QuestionDto> =
  | { valid: true; request: T }
  | { valid: false; status: 400 | 413; error: string };

export default DecodeResultDto;
