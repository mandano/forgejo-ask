import StoreListing from "../../src/listing/StoreListing";

/** A store listing with one text block per given section, each after a line of explanation. */
export default class CreateStoreListing {
  public run(sections: Record<string, string>): StoreListing {
    const headings = Object.keys(sections);
    const parts = headings.map((heading) => this.section(heading, sections[heading] ?? ""));
    const markdown = ["# Listing", "", "About this file.", "", ...parts].join("\n");
    return new StoreListing(markdown);
  }

  private section(heading: string, text: string): string {
    return [`## ${heading}`, "", "An explanation.", "", "```text", text, "```", ""].join("\n");
  }
}
