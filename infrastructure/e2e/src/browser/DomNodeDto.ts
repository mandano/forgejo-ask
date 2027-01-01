/** What FindDomNode reads of a node in the debugger's `DOM.getDocument`. */
type DomNodeDto = {
  nodeId: number;
  nodeName: string;
  /** Names and values in turn. */
  attributes?: string[];
  children?: DomNodeDto[];
  /** Closed ones too. */
  shadowRoots?: DomNodeDto[];
};

export default DomNodeDto;
