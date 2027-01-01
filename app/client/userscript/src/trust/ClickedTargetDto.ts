import type AskTargetDto from "../request/AskTargetDto";

/** The grey button the user clicked before trusting the site; its panel opens after Trust. */
type ClickedTargetDto = {
  target: AskTargetDto;
  /** Missing for a question about the whole PR or commit, whose panel floats. */
  anchor?: Element;
};

export default ClickedTargetDto;
