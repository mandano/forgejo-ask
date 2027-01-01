// The extension APIs the entry points take from the browser. Firefox has the same `chrome` object, with promises, in Manifest V3.
import type LifecycleApi from "./LifecycleApi";
import type MessagesApi from "./MessagesApi";
import type OptionsPageApi from "./OptionsPageApi";
import type PermissionsApi from "./PermissionsApi";
import type RuntimeApi from "./RuntimeApi";
import type ScriptingApi from "./ScriptingApi";
import type StorageAreaApi from "./StorageAreaApi";
import type TabsApi from "./TabsApi";

declare global {
  const chrome: {
    runtime: RuntimeApi & MessagesApi & LifecycleApi & OptionsPageApi;
    storage: { local: StorageAreaApi };
    permissions: PermissionsApi;
    scripting: ScriptingApi;
    tabs: TabsApi;
  };
}

export {};
