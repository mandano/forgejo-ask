import type AskTargetDto from "../request/AskTargetDto";

/** What an "Ask" button asks about, and the element its panel opens next to: the code cell or the file header. */
type ButtonTargetDto = {
  target: AskTargetDto;
  anchor: Element;
};

export default ButtonTargetDto;
