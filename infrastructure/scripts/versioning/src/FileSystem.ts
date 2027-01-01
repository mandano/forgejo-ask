import fs from "node:fs";
import type FileSystemInterface from "./FileSystemInterface";

/** Reads and writes UTF-8 files on the local disk. */
export default class FileSystem implements FileSystemInterface {
  public readText(file: string): string {
    return fs.readFileSync(file, "utf8");
  }

  public exists(file: string): boolean {
    return fs.existsSync(file);
  }

  public writeText(file: string, content: string): void {
    fs.writeFileSync(file, content);
  }
}
