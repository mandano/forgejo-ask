import type AskRequestDto from "@forgejo-ask/shared/AskRequestDto";

/** The request for a question, or why it can't be sent, in words for the reviewer. */
type AskRequestResultDto = { request: AskRequestDto } | { error: string };

export default AskRequestResultDto;
