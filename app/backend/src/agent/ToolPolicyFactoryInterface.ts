import type ToolPolicyInterface from "./ToolPolicyInterface";

/** Creates the tool policy of one agent run in the folder `root`. */
export default interface ToolPolicyFactoryInterface {
  create(root: string): ToolPolicyInterface;
}
