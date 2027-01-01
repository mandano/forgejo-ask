import type AskMode from "@forgejo-ask/shared/AskMode";
import AskModeGuard from "@forgejo-ask/shared/AskModeGuard";
import RefKindGuard from "@forgejo-ask/shared/RefKindGuard";
import type TargetKind from "@forgejo-ask/shared/TargetKind";
import TargetKindGuard from "@forgejo-ask/shared/TargetKindGuard";
import AskRequestValidator from "../../src/http/AskRequestValidator";
import CommitShaPolicy from "../../src/http/CommitShaPolicy";
import CommitTargetReader from "../../src/http/CommitTargetReader";
import FileQuestionRules from "../../src/http/FileQuestionRules";
import FileTargetReader from "../../src/http/FileTargetReader";
import JsonFields from "../../src/http/JsonFields";
import LegacyPrTargetReader from "../../src/http/LegacyPrTargetReader";
import LocalRepoIdPolicy from "../../src/http/LocalRepoIdPolicy";
import ModelChoicePolicy from "../../src/http/ModelChoicePolicy";
import PrTargetReader from "../../src/http/PrTargetReader";
import QuestionSubjectReader from "../../src/http/QuestionSubjectReader";
import RefNamePolicy from "../../src/http/RefNamePolicy";
import ReportedOriginPolicy from "../../src/http/ReportedOriginPolicy";
import RepoFieldReader from "../../src/http/RepoFieldReader";
import RepoNamePolicy from "../../src/http/RepoNamePolicy";
import TargetReader from "../../src/http/TargetReader";
import type TargetReaderInterface from "../../src/http/TargetReaderInterface";
import ModelCatalog from "../../src/models/ModelCatalog";
import ModelModes from "../../src/models/ModelModes";
import CreateModelEntry from "../models/CreateModelEntry";
import CreateForgejoInstances from "../forgejo/CreateForgejoInstances";

/**
 * A validator for a backend with two models: `opus` (anthropic, the default) and `local`
 * (openai-compatible, so `diff` only). The default mode is `checkout`.
 */
export default class CreateAskRequestValidator {
  public static readonly DEFAULT_MODEL = "opus";
  public static readonly LOCAL_MODEL = "local";

  public run(allowedModes: AskMode[] = ["diff", "checkout"], instances = new CreateForgejoInstances().run()): AskRequestValidator {
    const createEntry = new CreateModelEntry();
    const opus = createEntry.run({ id: CreateAskRequestValidator.DEFAULT_MODEL });
    const local = createEntry.run({ id: CreateAskRequestValidator.LOCAL_MODEL, provider: "openai-compatible" });
    const catalog = new ModelCatalog([opus, local], CreateAskRequestValidator.DEFAULT_MODEL);
    const models = new ModelChoicePolicy(catalog, new ModelModes(), "checkout");
    const fields = new JsonFields();
    const subjects = new QuestionSubjectReader(this.targetReader(fields), new FileQuestionRules(fields), fields);
    const repos = new RepoFieldReader(new RepoNamePolicy(), new ReportedOriginPolicy(instances.origins), instances, fields);
    return new AskRequestValidator(repos, new LocalRepoIdPolicy(), new AskModeGuard(), allowedModes, models, subjects, fields);
  }

  /** Reads all three target kinds, and a body without `target` as a PR question. */
  public targetReader(fields = new JsonFields()): TargetReader {
    const shas = new CommitShaPolicy();
    const readers = new Map<TargetKind, TargetReaderInterface>([
      ["pr", new PrTargetReader(fields)],
      ["commit", new CommitTargetReader(fields, shas)],
      ["file", new FileTargetReader(fields, shas, new RefNamePolicy(), new RefKindGuard())],
    ]);
    return new TargetReader(fields, new TargetKindGuard(), readers, new LegacyPrTargetReader(fields));
  }
}
