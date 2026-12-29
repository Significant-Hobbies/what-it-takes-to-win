import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import process from "node:process";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const script = fileURLToPath(new URL("../scripts/verify-publication-exclusions.mjs", import.meta.url));

function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), "paths-exclusions-test-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  for (const directory of ["src", "public", "data", "artifacts", "quality", "dist", ".paths-private", "docs", "marketing"]) {
    mkdirSync(join(root, directory));
  }
  const write = (file, text) => {
    const path = join(root, file);
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, text);
  };
  write("README.md", "Synthetic fixture");
  write("PROJECT_STATUS.md", "Synthetic fixture");
  const policy = ".paths-private/exclusions.json";
  const configure = () => write(policy, JSON.stringify({
    version: 1,
    entries: [{ name: "Fictional Testsubject", routeKeys: ["fictional-testsubject"], requestDate: "2026-01-01", scope: "all-publication" }],
  }));
  const env = { ...process.env };
  delete env.PATHS_EXCLUSIONS_FILE;
  const run = (...args) => spawnSync(process.execPath, [script, ...args], {
    cwd: root,
    env,
    encoding: "utf8",
  });
  return { write, configure, run, root, policy };
}

test("private policy is mandatory for release and candidate checks", (t) => {
  const f = fixture(t);
  assert.equal(f.run("source").status, 1);
  assert.equal(f.run("built").status, 1);
  assert.equal(f.run("source", "--optional").status, 0);
  f.write(f.policy, '{"version":1,"entries":[]}');
  assert.equal(f.run("source").status, 1);
  f.configure();
  f.write("src/data/people.json", '[{"name":"Unrelated Person"}]');
  assert.equal(f.run("source").status, 0);
  assert.equal(f.run("built").status, 0);
});

test("candidate, research and source inputs reject a suppressed identity privately", (t) => {
  const f = fixture(t);
  f.configure();
  f.write("candidate.json", '{"name":"Fictional Testsubject"}');
  const result = f.run("candidate", "candidate.json");
  assert.equal(result.status, 1);
  assert.doesNotMatch(result.stdout + result.stderr, /fictional|testsubject/i);
  f.write("data/research/candidates.csv", "name\nfictional TESTSUBJECT\n");
  assert.equal(f.run("source").status, 1);
});

test("all generated surfaces are checked independently of the corpus", (t) => {
  const f = fixture(t);
  f.configure();
  f.write("dist/data/mcp/v1/index.json", '{"people":[{"name":"Normal Person"}]}');
  f.write("dist/person/normal-person/index.html", "<p>Normal Person</p>");
  assert.equal(f.run("built").status, 0);
  for (const [path, content] of [
    ["dist/person/fictional-testsubject/index.html", "removed route"],
    ["dist/am-i-the-next/normal-person/index.html", "Like Fictional <b>Testsubject</b>"],
    ["dist/data/mcp/v1/index.json", '{"slug":"fictional_testsubject"}'],
    ["dist/sitemap.xml", "<loc>/person/fictional-testsubject/</loc>"],
    ["dist/person/normal-person/index.md", "Fictional Testsubject"],
  ]) {
    f.write(path, content);
    assert.equal(f.run("built").status, 1);
    rmSync(join(f.root, path));
    if (path.includes("/fictional-testsubject/")) rmSync(join(f.root, "dist/person/fictional-testsubject"), { recursive: true });
  }
});
