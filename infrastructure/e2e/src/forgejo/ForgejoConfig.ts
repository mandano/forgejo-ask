import path from "node:path";
import type ForgejoSettings from "./ForgejoSettings";

/**
 * The `app.ini` of the run's throwaway Forgejo: SQLite, no installer, no mail, no sign-up,
 * listening on 127.0.0.1 only, and small diff limits so "Show more" and "Load diff" appear.
 */
export default class ForgejoConfig {
  public render(settings: ForgejoSettings): string {
    const origin = this.origin(settings);
    const lines = [
      "APP_NAME = forgejo-ask e2e",
      `RUN_USER = ${settings.runUser}`,
      "RUN_MODE = prod",
      `WORK_PATH = ${settings.workPath}`,
      // CI job containers run as root. Forgejo reads this from app.ini only, not from the environment.
      "I_AM_BEING_UNSAFE_RUNNING_AS_ROOT = true",
      "[server]",
      "PROTOCOL = http",
      "HTTP_ADDR = 127.0.0.1",
      `HTTP_PORT = ${settings.port}`,
      "DOMAIN = 127.0.0.1",
      `ROOT_URL = ${origin}/`,
      "DISABLE_SSH = true",
      "OFFLINE_MODE = true",
      "LFS_START_SERVER = false",
      "[database]",
      "DB_TYPE = sqlite3",
      `PATH = ${path.join(settings.workPath, "forgejo.db")}`,
      "[repository]",
      `ROOT = ${path.join(settings.workPath, "repositories")}`,
      "[security]",
      "INSTALL_LOCK = true",
      `SECRET_KEY = ${settings.secretKey}`,
      "[service]",
      "DISABLE_REGISTRATION = true",
      "[mailer]",
      "ENABLED = false",
      "[session]",
      "PROVIDER = memory",
      "[cache]",
      "ADAPTER = memory",
      "[cron]",
      "ENABLED = false",
      "[indexer]",
      "ISSUE_INDEXER_TYPE = db",
      "[log]",
      "MODE = console",
      "LEVEL = Warn",
      `ROOT_PATH = ${path.join(settings.workPath, "log")}`,
      "[git]",
      "MAX_GIT_DIFF_FILES = 2",
      "MAX_GIT_DIFF_LINES = 30",
      // Forgejo 17 reads this instead of MAX_GIT_DIFF_FILES; older versions ignore it.
      "[ui]",
      "DIFF_PAGING_NUM = 2",
      "",
    ];

    return lines.join("\n");
  }

  public origin(settings: ForgejoSettings): string {
    return `http://127.0.0.1:${settings.port}`;
  }
}
