type PublishRunDto = {
  exitCode: number | undefined;
  output: string;
  publishCalls: string[];
};

export default PublishRunDto;
