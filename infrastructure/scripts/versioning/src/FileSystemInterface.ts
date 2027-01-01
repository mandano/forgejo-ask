/** The few file operations the versioning needs. Paths are absolute. */
export default interface FileSystemInterface {
  readText(file: string): string;
  exists(file: string): boolean;
  writeText(file: string, content: string): void;
}
