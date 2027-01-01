import js from "@eslint/js";
import globals from "globals";
import tseslint from "typescript-eslint";

// Workspaces import each other by package name, so the dependency shows in their package.json.
const leavesWorkspace = {
  regex: "^(\\.\\./)+(app/|infrastructure/)?(client/)?(extension/)?(shared|backend|userscript|common|chrome|firefox|tooling)/(src|test)(/|$)",
  message: "Import another workspace by its package name (@forgejo-ask/shared/…, userscript/…), not by a relative path.",
};

// Another workspace's test doubles are for tests only.
const foreignTestDouble = {
  regex: "^(@forgejo-ask/(shared|extension)|userscript)/test(/|$)",
  message: "Source files must not import another workspace's test doubles.",
};

// The repository scripts read the workspaces as files; they must not run project code.
const projectImport = {
  regex: "^(@forgejo-ask/|userscript/|(\\.\\./)+app(/|$))",
  message: "Repository scripts don't import from app/; read the files they need instead.",
};

export default tseslint.config(
  {
    ignores: ["node_modules/", "app/client/userscript/dist/", "app/backend/dist/", "app/backend/package/", "app/client/extension/chrome/dist/", "app/client/extension/firefox/dist/", ".playwright-mcp/", ".worktrees/", "playwright-report/", "test-results/"],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ["**/*.ts"],
    languageOptions: {
      globals: {
        ...globals.node,
        ...globals.browser,
      },
    },
    rules: {
      "@typescript-eslint/consistent-type-assertions": ["error", { assertionStyle: "never" }],
      "@typescript-eslint/consistent-type-definitions": "off",
      "@typescript-eslint/no-unused-vars": ["error", { argsIgnorePattern: "^_" }],
      "@typescript-eslint/consistent-type-imports": "error",
      "no-restricted-syntax": [
        "error",
        {
          selector: "TSInterfaceDeclaration[id.name!=/Interface$/]",
          message: "Interfaces are OOP contracts and end with `Interface`; use `type` for data shapes.",
        },
      ],
      "no-restricted-imports": ["error", { patterns: [leavesWorkspace] }],
    },
  },
  {
    files: ["app/**/src/**/*.ts"],
    rules: {
      "no-restricted-imports": ["error", { patterns: [leavesWorkspace, foreignTestDouble] }],
    },
  },
  {
    // The browser tests drive the built deliverables, as a user would; they import none of their code.
    files: ["infrastructure/scripts/**/*.ts", "infrastructure/e2e/**/*.ts"],
    rules: {
      "no-restricted-imports": ["error", { patterns: [leavesWorkspace, projectImport] }],
    },
  },
);
