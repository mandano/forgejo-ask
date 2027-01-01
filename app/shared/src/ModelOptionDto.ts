import type AskMode from "./AskMode";

/** One model the backend offers, as `GET /v1/repos/{owner}/{name}/capabilities` lists it. Holds no URL and no key. */
type ModelOptionDto = {
  /** What a question sends as `model` to pick it. */
  id: string;
  /** Shown in the picker. */
  label: string;
  /** Where the data goes, for example "Anthropic API" or "local, nothing leaves this machine". */
  retention: string;
  /** The enabled modes this model can answer in; a non-Claude model answers in `diff` only. */
  modes: AskMode[];
};

export default ModelOptionDto;
