import AskModeGuard from "@forgejo-ask/shared/AskModeGuard";
import AskProtocol from "@forgejo-ask/shared/AskProtocol";
import type QuestionDto from "@forgejo-ask/shared/QuestionDto";
import RefKindGuard from "@forgejo-ask/shared/RefKindGuard";
import type TargetKind from "@forgejo-ask/shared/TargetKind";
import TargetKindGuard from "@forgejo-ask/shared/TargetKindGuard";
import type BackendConfig from "../config/BackendConfig";
import AskBodyDecoder from "../http/AskBodyDecoder";
import AskRequestValidator from "../http/AskRequestValidator";
import BodyReader from "../http/BodyReader";
import ClientProtocolValidator from "../http/ClientProtocolValidator";
import CommitShaPolicy from "../http/CommitShaPolicy";
import CommitTargetReader from "../http/CommitTargetReader";
import FileQuestionRules from "../http/FileQuestionRules";
import FileTargetReader from "../http/FileTargetReader";
import JsonFields from "../http/JsonFields";
import JsonParser from "../http/JsonParser";
import LegacyPrTargetReader from "../http/LegacyPrTargetReader";
import LocalRepoIdPolicy from "../http/LocalRepoIdPolicy";
import ModelChoicePolicy from "../http/ModelChoicePolicy";
import PrTargetReader from "../http/PrTargetReader";
import QuestionSubjectReader from "../http/QuestionSubjectReader";
import RefNamePolicy from "../http/RefNamePolicy";
import RepoFieldReader from "../http/RepoFieldReader";
import RepoNamePolicy from "../http/RepoNamePolicy";
import ReportedOriginPolicy from "../http/ReportedOriginPolicy";
import TargetReader from "../http/TargetReader";
import type TargetReaderInterface from "../http/TargetReaderInterface";
import ModelModes from "../models/ModelModes";

/** Reads and checks a question's body: its protocol version, repository, mode, model and target. */
export default class AskRequestContext {
  public constructor(private readonly _config: BackendConfig) {}

  public decoder(): AskBodyDecoder<QuestionDto> {
    const config = this._config;
    const fields = new JsonFields();
    const subjects = this.subjects(fields);
    const repoNames = new RepoNamePolicy();
    const origins = new ReportedOriginPolicy(config.forgejo.origins);
    const repos = new RepoFieldReader(repoNames, origins, config.forgejo, fields);
    const localRepoIds = new LocalRepoIdPolicy();
    const modeGuard = new AskModeGuard();
    const modelModes = new ModelModes();
    const modelChoice = new ModelChoicePolicy(config.models, modelModes, config.defaultMode);
    const validator = new AskRequestValidator(repos, localRepoIds, modeGuard, config.modes, modelChoice, subjects, fields);
    const versionedValidator = new ClientProtocolValidator<QuestionDto>(AskProtocol.VERSION, validator);
    const bodyReader = new BodyReader(config.maxBodyBytes);
    const parser = new JsonParser();
    return new AskBodyDecoder<QuestionDto>(bodyReader, parser, versionedValidator);
  }

  /** A question's target: a PR (also from clients before commit and file questions, without `target`), a commit or a file view. */
  private subjects(fields: JsonFields): QuestionSubjectReader {
    const shas = new CommitShaPolicy();
    const refNames = new RefNamePolicy();
    const refKinds = new RefKindGuard();
    const targetReaders = new Map<TargetKind, TargetReaderInterface>([
      ["pr", new PrTargetReader(fields)],
      ["commit", new CommitTargetReader(fields, shas)],
      ["file", new FileTargetReader(fields, shas, refNames, refKinds)],
    ]);
    const kinds = new TargetKindGuard();
    const legacy = new LegacyPrTargetReader(fields);
    const targetReader = new TargetReader(fields, kinds, targetReaders, legacy);
    const fileRules = new FileQuestionRules(fields);
    return new QuestionSubjectReader(targetReader, fileRules, fields);
  }
}
