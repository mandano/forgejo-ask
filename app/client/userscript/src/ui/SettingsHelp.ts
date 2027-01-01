import type FieldHelpDto from "./FieldHelpDto";

/** What each field of the settings popup does. Keep it in step with the Readme and `.env.example`. */
export default class SettingsHelp {
  private static readonly NEW_THREADS_ONLY =
    "A thread keeps the mode of its first answer for every follow-up, so a change here affects only threads you start afterwards.";
  private static readonly NEW_THREADS_ONLY_MODEL =
    "A thread keeps the model of its first answer for every follow-up, so a change here affects only threads you start afterwards.";

  public static readonly BACKEND_URL: FieldHelpDto = {
    hint: "Where your local Forgejo Ask backend listens. Usually http://127.0.0.1:8787.",
    details: [
      "Your questions go to this address, together with the diff and the PR title and description, or on a commit page the commit message, or on a file view the file. The backend forwards them to the model of the thread (see the model fields below). It is not the address of Forgejo.",
      "The backend listens on 127.0.0.1 only, on the port set by FORGEJO_ASK_PORT in its .env (default 8787). Change the URL only if you changed that port, or if a container publishes the backend on another port.",
      "The URL must start with http:// or https://. After saving, Forgejo Ask asks the new address which modes and local clones it offers.",
    ],
  };

  public static readonly SECRET: FieldHelpDto = {
    hint: "The password that proves to the backend that a request comes from you.",
    details: [
      "Enter the same value as FORGEJO_ASK_SECRET in the backend's .env or in your desktop keyring. To make a new one, run openssl rand -hex 32 and put the result in both places.",
      "It is sent with every request. The backend rejects a request without the right secret, so other web pages and programs on your computer can't use your backend or your Claude account.",
      "It is kept in your browser, out of the page's reach, and is never shown again. Leave the field empty to keep the stored secret, or type a new one to replace it.",
    ],
  };

  public static readonly DEFAULT_MODE: FieldHelpDto = {
    hint: "What the agent may see when you start a new thread, in every repository.",
    details: [
      {
        term: "only the diff",
        text: "the model sees only the diff, with the PR title and description or the commit message. On a file view it is called \"only this file\" and sends that file instead, if it is text and not over 400 kB. Nothing is checked out. It answers fastest, but it can't look at code outside the diff or file. It is the only mode a non-Claude model can answer in.",
      },
      {
        term: "checkout",
        text: "the backend fetches the PR head (on a commit page or a file view, the page's commit) into its own cache, and the agent reads it with Read, Grep and Glob only. It can answer questions such as \"who else calls this?\", and on a file view it can follow the file's imports. Every file the agent reads is sent to the Claude API. The cache is deleted with the last resolved thread, unless you keep it for the repository below.",
      },
      {
        term: "your working copy",
        text: "the agent reads your own local clone as it is on disk, but only the files git tracks. Uncommitted changes in those files are sent to the Claude API too. It is off unless FORGEJO_ASK_MODES in the backend's .env lists working-copy.",
      },
      {
        term: "… (default)",
        text: "follows FORGEJO_ASK_MODE in the backend's .env (checkout unless you changed it), and the label shows its current value. Unlike picking that mode itself, it follows a later change of FORGEJO_ASK_MODE. While the backend gives no answer, its value is unknown and the label says why: \"default (backend not reached)\", \"default (secret not set)\" or \"default (secret rejected)\".",
      },
      "A mode marked \"not enabled on the backend\" is skipped, and the next setting applies. The mode for this repository, below, wins over this one.",
      SettingsHelp.NEW_THREADS_ONLY,
    ],
  };

  public static readonly PAGE_BUTTON: FieldHelpDto = {
    hint: "Adds an \"Ask about PR\" button (\"Ask about commit\" on a commit page) above the changed files, for questions about the whole change.",
    details: [
      "It is off by default, so the bar above the files stays as Forgejo shows it. The Ask buttons of the lines are always there.",
      "An open thread about the whole PR or commit stays in the badge's list when the button is off, so you can still open and resolve it there.",
      "A change applies when you reload the page.",
    ],
  };

  public static readonly FILE_BUTTONS: FieldHelpDto = {
    hint: "Adds an \"Ask about file\" button to the header of every file in a PR's or commit's changed files.",
    details: [
      "It is off by default, so the file headers stay as Forgejo shows them. A file view keeps its \"Ask about this file\" button either way, since it has no other button for the whole file.",
      "An open thread about a file stays in the badge's list when the buttons are off, so you can still open and resolve it there.",
      "A change applies when you reload the page.",
    ],
  };

  public static readonly LINE_BUTTONS_AT_END: FieldHelpDto = {
    hint: "Moves a line's Ask button from the left of the code to the right end of the line, in changed files and file views.",
    details: [
      "On the left, the button covers the line's number while you hover the line, and for as long as the line has an open thread. On the right, it covers the end of a long line instead.",
      "An open panel covers the left buttons of the lines right below it. Minimize the panel or move it above its line to reach them. On a wide page, the buttons on the right stay clear of it.",
      "In a file view, the line numbers are links. To click one, move the pointer to it from the left, not across the code; the number of a line with an open thread stays covered.",
      "A change applies when you reload the page.",
    ],
  };

  public static readonly REPO_MODE: FieldHelpDto = {
    hint: "Overrides the default mode above, for this repository only.",
    details: [
      "Use it for a repository whose code should never leave as more than the diff, or for one where you always want the agent to read the full checkout. \"same as above\" uses the mode for all repositories, named in brackets.",
      "The modes are the same as above. The setting is kept in your browser for this repository only.",
      SettingsHelp.NEW_THREADS_ONLY,
    ],
  };

  public static readonly DEFAULT_MODEL: FieldHelpDto = {
    hint: "Which model answers a new thread, in every repository, and so where your code goes.",
    details: [
      "The backend's owner lists the models in FORGEJO_ASK_MODELS in the backend's .env. Each is shown with where its data goes, for example \"Anthropic API\" or \"local, nothing leaves this machine\". The provider's own retention terms apply.",
      "Only Claude models can answer in checkout and your working copy; the others answer in only the diff, marked \"not for …\". A model that can't answer in a thread's mode is skipped, and the next setting applies.",
      {
        term: "… (default)",
        text: "follows FORGEJO_ASK_DEFAULT_MODEL in the backend's .env, and the label shows its current value. While the backend gives no answer, its value is unknown and the label says why: \"default (backend not reached)\", \"default (secret not set)\" or \"default (secret rejected)\".",
      },
      "A model marked \"not offered by the backend\" was removed from the backend's list and is skipped. The model for this repository, below, wins over this one. You can also pick the model of a thread in its panel before you ask.",
      SettingsHelp.NEW_THREADS_ONLY_MODEL,
    ],
  };

  public static readonly REPO_MODEL: FieldHelpDto = {
    hint: "Overrides the default model above, for this repository only.",
    details: [
      "Use it for a repository whose code should go to a local model, or to one provider. \"same as above\" uses the model for all repositories, named in brackets.",
      "It is not a lock: if this model can't answer in a thread's mode (a non-Claude model in checkout or your working copy), the thread gets the next model in line. To keep such a repository local, also set its mode to only the diff. The panel shows the model before you ask.",
      "The models are the same as above. The setting is kept in your browser for this repository only.",
      SettingsHelp.NEW_THREADS_ONLY_MODEL,
    ],
  };

  public static readonly LOCAL_REPO: FieldHelpDto = {
    hint: "Which of your local clones the backend uses for this repository.",
    details: [
      "The backend found several git clones of this repository below the folders in FORGEJO_ASK_LOCAL_ROOTS. Only their paths relative to those folders are shown here.",
      {
        term: "checkout",
        text: "a new session borrows the clone's git objects, so only what the clone lacks is downloaded from Forgejo. The agent still reads only the PR head (or the page's commit), never your folder.",
      },
      {
        term: "your working copy",
        text: "the agent reads this folder's tracked files as they are on disk.",
      },
      "Your folder is only read, never written. \"none\" fetches everything from Forgejo.",
    ],
  };

  public static readonly KEEP_REPO_CACHE: FieldHelpDto = {
    hint: "Keeps the backend's copy of this repository after you resolve its last thread, so the next checkout fetches less from Forgejo.",
    details: [
      "Checkout fetches the PR head (or the page's commit) into a git clone in the backend's data folder. By default that clone is deleted when you resolve the last thread on this repository, and the next question fetches it again.",
      "When this is ticked, the clone stays, and only what changed is fetched next time. The threads, sessions and checked-out files are still deleted on resolve. The clone is deleted once it hasn't been used for the number of days set by FORGEJO_ASK_REPO_CACHE_DAYS in the backend's .env (default 14).",
      "It applies from the next thread you start. Unticking it deletes the kept clone right away, unless an open thread still reads it. Then it is deleted when you resolve that thread.",
    ],
  };

  public static readonly CLEAR_REPO_CACHE: FieldHelpDto = {
    hint: "Deletes the backend's copy of this repository now. An open thread keeps working, and its copy is deleted when you resolve it.",
    details: [],
  };

  public static readonly FORGET: FieldHelpDto = {
    hint: "Deletes the mode, the model, the clone choice and the keep choice of this repository, and clears its kept copy. The settings for all repositories stay.",
    details: [],
  };
}
