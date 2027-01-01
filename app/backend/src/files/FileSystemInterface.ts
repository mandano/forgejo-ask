/** The few file operations the agent mode needs; paths are absolute. */
export default interface FileSystemInterface {
  exists(path: string): Promise<boolean>;
  /** The file's text, or `undefined` when it doesn't exist. */
  readText(path: string): Promise<string | undefined>;
  /** Writes the file, creating missing parent folders. */
  writeText(path: string, text: string): Promise<void>;
  /** Deletes a file or folder tree; a missing one is fine. */
  remove(path: string): Promise<void>;
  /** Names in a folder; empty when the folder doesn't exist. */
  list(path: string): Promise<string[]>;
  /** The path with every link resolved, or `undefined` when it doesn't exist. */
  realPath(path: string): Promise<string | undefined>;
}
