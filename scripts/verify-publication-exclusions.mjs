// Release-time safeguard. The policy itself must never enter the public repository.
import { existsSync, lstatSync, readFileSync, readdirSync, realpathSync } from "node:fs";
import { extname, isAbsolute, join, relative, resolve } from "node:path";
import process from "node:process";

const sourceRoots = ["src", "public", "data", "artifacts", "quality", "docs", "marketing", "README.md", "PROJECT_STATUS.md"];
const textExtensions = new Set([
  ".astro", ".csv", ".css", ".html", ".js", ".json", ".jsonc", ".jsonl",
  ".md", ".mjs", ".py", ".svg", ".ts", ".tsx", ".txt", ".xml", ".yaml", ".yml",
]);

function fail(message) {
  // Do not expose the identity, input path, matching text, or policy contents.
  console.error(`Publication exclusions: ${message}`);
  process.exit(1);
}

function inside(path, directory) {
  const rel = relative(directory, path);
  return rel === "" || (!rel.startsWith("..") && !isAbsolute(rel));
}

function matcher(name) {
  const words = name.normalize("NFKC").trim().split(/[^\p{L}\p{N}]+/u);
  if (words.length < 2 || words.some((word) => !word)) {
    fail("expected a full identity or multi-part route key");
  }
  return new RegExp(`(?<![\\p{L}\\p{N}])${words.join("[\\s_./-]+")}(?![\\p{L}\\p{N}])`, "iu");
}

function loadPolicy(root, optional) {
  const file = resolve(root, process.env.PATHS_EXCLUSIONS_FILE || ".paths-private/exclusions.json");
  if (!existsSync(file)) {
    if (optional && !process.env.PATHS_EXCLUSIONS_FILE) return null;
    fail("private policy missing; stop and restore the owner-maintained file");
  }
  const actual = realpathSync(file);
  if (inside(actual, root) && !inside(actual, join(root, ".paths-private"))) {
    fail("policy must be outside the repository or inside its ignored private directory");
  }
  if (lstatSync(file).isSymbolicLink() || !lstatSync(file).isFile()) {
    fail("private policy must be a regular file");
  }
  let policy;
  try {
    policy = JSON.parse(readFileSync(file, "utf8"));
  } catch {
    fail("private policy unreadable or invalid JSON");
  }
  if (policy?.version !== 1 || !Array.isArray(policy.entries) || !policy.entries.length) {
    fail("private policy missing entries or unsupported version");
  }
  return policy.entries.flatMap((entry) => {
    if (
      typeof entry?.name !== "string" || !entry.name.trim()
      || !/^\d{4}-\d{2}-\d{2}$/.test(entry.requestDate || "")
      || entry.scope !== "all-publication"
      || !Array.isArray(entry.routeKeys)
      || entry.routeKeys.some((key) => typeof key !== "string" || !key.trim())
    ) {
      fail("invalid exclusion entry");
    }
    return [entry.name, ...entry.routeKeys].map(matcher);
  });
}

function matches(value, patterns) {
  const normalized = value.normalize("NFKC");
  if (patterns.some((pattern) => pattern.test(normalized))) return true;
  // Detect text separated by inline HTML markup or whitespace entities.
  const plain = normalized.replace(/<[^>]*>/g, " ").replace(/&(?:nbsp|#160|#xA0);/gi, " ");
  return patterns.some((pattern) => pattern.test(plain));
}

function scan(path, patterns) {
  const details = lstatSync(path);
  if (details.isSymbolicLink()) fail("unexpected symbolic link in checked input");
  if (matches(path.split("/").at(-1), patterns)) return 1;
  if (details.isDirectory()) {
    return readdirSync(path).reduce((count, name) => count + scan(join(path, name), patterns), 0);
  }
  if (details.isFile() && textExtensions.has(extname(path).toLowerCase())) {
    return Number(matches(readFileSync(path, "utf8"), patterns));
  }
  return 0;
}

const root = process.cwd();
const args = process.argv.slice(2);
const optional = args.includes("--optional");
const mode = args[0];
if (!["source", "built", "candidate"].includes(mode) || (mode === "candidate" && args.length !== 2)) {
  fail("usage: source|built [--optional], or candidate <record-or-directory>");
}
const patterns = loadPolicy(root, optional);
if (!patterns) {
  console.log("Publication exclusions: private policy not available for this non-release check");
  process.exit(0);
}
const inputs = mode === "source"
  ? sourceRoots.map((directory) => join(root, directory))
  : [resolve(root, mode === "built" ? "dist" : args[1])];
let violations = 0;
try {
  for (const input of inputs) {
    if (!existsSync(input)) fail("required scan input missing");
    if (mode === "candidate" && lstatSync(input).isFile() && !textExtensions.has(extname(input).toLowerCase())) {
      fail("candidate input must be a supported text file or directory");
    }
    violations += scan(input, patterns);
  }
} catch {
  fail("could not finish scanning inputs");
}
if (violations) fail("excluded identity detected; review input privately before proceeding");
console.log("Publication exclusions: check passed");
