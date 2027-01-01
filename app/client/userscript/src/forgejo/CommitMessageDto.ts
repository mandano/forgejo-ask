type CommitMessageDto = {
  /** The first line of the commit message. */
  title: string;
  /** The rest of the message; empty when it has only a title. */
  message: string;
};

export default CommitMessageDto;
