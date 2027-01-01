type ForgejoSettings = {
  /** The run's scratch folder: config, database, repositories and logs go below it. */
  workPath: string;
  port: number;
  /** The user the server runs as; Forgejo refuses to start when it isn't the current one. */
  runUser: string;
  secretKey: string;
};

export default ForgejoSettings;
