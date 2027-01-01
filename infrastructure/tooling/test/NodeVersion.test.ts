import assert from "node:assert";
import { describe, it } from "node:test";
import FindNodeImageMajors from "./FindNodeImageMajors";
import ReadManifestList from "./ReadManifestList";
import ReadManifestString from "./ReadManifestString";
import ReadNvmrcMajor from "./ReadNvmrcMajor";
import ReadRepositoryFile from "./ReadRepositoryFile";

// .nvmrc decides the project's Node major version. Every other place that names one must
// agree with it, so a Node upgrade that misses a file fails here instead of in production.
describe("Node version", function () {
  const files = new ReadRepositoryFile();
  const nvmrc = new ReadNvmrcMajor(files);
  const findImages = new FindNodeImageMajors();
  const readManifest = new ReadManifestString();
  const readList = new ReadManifestList();
  const manifestText = files.run("package.json");
  const manifest: unknown = JSON.parse(manifestText);
  const backendManifestText = files.run("app/backend/package.json");
  const backendManifest: unknown = JSON.parse(backendManifestText);

  it("package.json engines require the .nvmrc major", function () {
    const major = nvmrc.run();
    const engine = readManifest.run(manifest, ["engines", "node"]);

    assert.strictEqual(engine, `>=${major}`);
  });

  it("every workspace's engines require the .nvmrc major", function () {
    const major = nvmrc.run();
    const workspaces = readList.run(manifest, "workspaces");
    if (workspaces === undefined || workspaces.length === 0) {
      assert.fail("package.json should list its workspaces");
    }

    const found: Record<string, string | undefined> = {};
    const expected: Record<string, string> = {};
    for (const workspace of workspaces) {
      const text = files.run(`${workspace}/package.json`);
      const workspaceManifest: unknown = JSON.parse(text);
      found[workspace] = readManifest.run(workspaceManifest, ["engines", "node"]);
      expected[workspace] = `>=${major}`;
    }

    assert.deepStrictEqual(found, expected);
  });

  it("the backend bundle targets the .nvmrc major", function () {
    const major = nvmrc.run();
    const script = readManifest.run(backendManifest, ["scripts", "build"]);
    if (script === undefined) {
      assert.fail("app/backend/package.json should have a build script");
    }

    assert.match(script, new RegExp(`--target=node${major}(\\s|$)`));
  });

  it("@types/node has the .nvmrc major", function () {
    const major = nvmrc.run();
    const range = readManifest.run(manifest, ["devDependencies", "@types/node"]);

    assert.match(String(range), new RegExp(`^\\^?${major}\\.`));
  });

  it("the in-container script runs the .nvmrc major", function () {
    const major = nvmrc.run();
    const script = readManifest.run(manifest, ["scripts", "in-container"]);
    if (script === undefined) {
      assert.fail("package.json should have an in-container script");
    }

    const majors = findImages.run(script);

    assert.deepStrictEqual(majors, [major]);
  });

  it("every Containerfile stage uses the .nvmrc major", function () {
    const major = nvmrc.run();
    const images = files.list("infrastructure/containerfiles");
    const found: Record<string, number[]> = {};
    const expected: Record<string, number[]> = {};
    for (const image of images) {
      const containerfile = files.run(`infrastructure/containerfiles/${image}/Containerfile`);
      const majors = findImages.run(containerfile);
      found[image] = majors;
      // At least one stage, and every stage on the .nvmrc major.
      const stages = Math.max(majors.length, 1);
      expected[image] = new Array<number>(stages).fill(major);
    }

    assert.deepStrictEqual(found, expected);
  });

  for (const name of files.list(".github/workflows")) {
    it(`the GitHub workflow ${name} uses the .nvmrc major`, function () {
      const major = nvmrc.run();
      const text = files.run(`.github/workflows/${name}`);
      const majors = findImages.run(text);

      assert.deepStrictEqual(majors, [major]);
    });
  }

  // The installer's image and the containers that fetch the npm package.
  for (const file of ["app/backend/src/service/Containerfile", "app/backend/src/service/forgejo-ask.sh", "app/backend/src/service/trial.sh", "install.sh"]) {
    it(`${file} uses the .nvmrc major`, function () {
      const major = nvmrc.run();
      const text = files.run(file);
      const majors = findImages.run(text);

      assert.deepStrictEqual(majors, [major]);
    });
  }
});
