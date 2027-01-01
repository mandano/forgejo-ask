import type ChatTurnDto from "@forgejo-ask/shared/ChatTurnDto";

/** What the answerer sends to the model: stable instructions plus alternating turns, user first. */
type PromptDto = {
  system: string;
  turns: ChatTurnDto[];
};

export default PromptDto;
