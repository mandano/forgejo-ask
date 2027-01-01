import RefKindGuard from "@forgejo-ask/shared/RefKindGuard";
import FileCommitReader from "../../src/forgejo/FileCommitReader";
import FileLocationReader from "../../src/forgejo/FileLocationReader";
import FileViewPathParser from "../../src/forgejo/FileViewPathParser";

export default class CreateFileLocationReader {
  public run(): FileLocationReader {
    return new FileLocationReader(new FileViewPathParser(new RefKindGuard()), new FileCommitReader());
  }
}
