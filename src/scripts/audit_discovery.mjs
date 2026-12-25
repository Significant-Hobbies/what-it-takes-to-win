import { portraitEntries } from "../data/portraits.mjs";
import { readdir, readFile, stat } from "node:fs/promises";
import path from "node:path";
import { dist, origin, people, comparisonIsIndexable } from "../lib/discovery.mjs";
import { luckCases } from "../data/luck-cases.mjs";
import { turningPoints } from "../data/turning-points.mjs";
import { firstProofRecords, publishedFirstProofRecords } from "../data/first-proof.mjs";

const failures = [];
const passes = [];

async function read(relativePath) {
  try {
    return await readFile(path.join(dist, relativePath), "utf8");
  } catch {
    failures.push(`missing dist/${relativePath}`);
    return "";
  }
}

async function countFiles(directory) {
  let total = 0;
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const target = path.join(directory, entry.name);
    total += entry.isDirectory() ? await countFiles(target) : 1;
  }
  return total;
}

const robots = await read("robots.txt");
if (
  robots.startsWith("User-agent: *")
  && robots.includes(`Sitemap: ${origin}/sitemap.xml`)
) {
  passes.push("robots.txt");
} else {
  failures.push("robots.txt lacks public crawler and sitemap directives");
}

const sitemap = await read("sitemap.xml");
const sitemapUrls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(
  (match) => match[1],
);
const indexableComparisons = people.filter(comparisonIsIndexable);
const coreSurfaceCount = 11;
const essayPages = (await readdir(path.join(dist, "essays"), { withFileTypes: true })).filter((entry) => entry.isDirectory()).length;
const essayCount = 1 + essayPages; // essays index + one page per essay
const luckCount = 1 + luckCases.length; // luck index + one page per case study
// Changelog is public but is not one of the legacy API catalog core surfaces.
const expectedSitemapCount = coreSurfaceCount + 1 + essayCount + luckCount + turningPoints.length + people.length + portraitEntries.length + indexableComparisons.length + publishedFirstProofRecords.length;
if (
  sitemap.startsWith('<?xml version="1.0" encoding="UTF-8"?>')
  && sitemapUrls.length === expectedSitemapCount
  && sitemapUrls.every((url) => url.startsWith(`${origin}/`))
) {
  passes.push(`${sitemapUrls.length} canonical sitemap URLs`);
} else {
  failures.push(
    `sitemap expected ${expectedSitemapCount} canonical URLs, found ${sitemapUrls.length}`,
  );
}

function markdownPathForUrl(url) {
  const pathname = new URL(url).pathname;
  if (pathname === "/") return "index.md";
  return `${decodeURIComponent(pathname.replace(/\/$/, ""))}.md`.replace(/^\//, "");
}

let missingMarkdown = 0;
for (const url of sitemapUrls) {
  try {
    await stat(path.join(dist, markdownPathForUrl(url)));
  } catch {
    missingMarkdown += 1;
  }
}

const firstProofIndex = await read("first-proof/index.html");
const firstProofResearch = await read("first-proof/research/index.html");
if (firstProofIndex.includes("Before the First Proof") && firstProofResearch.includes('content="noindex,follow"')
  && !sitemapUrls.some((url) => url.includes("/first-proof/research/"))) {
  passes.push("first-proof collection and noindex research boundary");
} else failures.push("first-proof collection or research indexability boundary is incorrect");
for (const record of firstProofRecords) {
  const html = await read(`first-proof/research/${record.id}/index.html`);
  if (!html.includes('content="noindex,follow"') || !html.includes("Uncleared research note")) {
    failures.push(`first-proof research record ${record.id} lacks its evidence boundary`);
  }
  if (!publishedFirstProofRecords.some((item) => item.id === record.id)) {
    try {
      await stat(path.join(dist, "first-proof", record.id, "index.html"));
      failures.push(`uncleared first-proof record ${record.id} has a core profile`);
    } catch { /* No core page is the required fail-closed result. */ }
  }
}
if (missingMarkdown === 0) {
  passes.push("Markdown mirror for every sitemap URL");
} else {
  failures.push(`${missingMarkdown} sitemap URLs lack Markdown mirrors`);
}

const llms = await read("llms.txt");
if (
  llms.startsWith("# Paths")
  && llms.includes(`${origin}/roi.md`)
  && llms.includes("cannot estimate causal effects")
  && llms.includes(`${origin}/person/{id}.md`)
  && !llms.includes("<!doctype")
) {
  passes.push("llms.txt");
} else {
  failures.push("llms.txt is missing or not plain text");
}

const roiMarkdown = await read("roi.md");
if (
  roiMarkdown.includes("## Formulas")
  && roiMarkdown.includes("Foundation work is real work")
  && roiMarkdown.includes("calls no AI model")
) {
  passes.push("ROI Markdown assumptions and effort boundary");
} else {
  failures.push("roi.md lacks formulas, local-computation, or effort-allocation boundaries");
}

const llmsFull = await read("llms-full.txt");
if (
  llmsFull.startsWith("# Paths — full agent index")
  && llmsFull.includes("## Agent-readable collections")
  && llmsFull.includes("Included ")
  && llmsFull.includes("cannot estimate causal effects")
  && !llmsFull.includes("<!doctype")
) {
  passes.push("llms-full.txt");
} else {
  failures.push("llms-full.txt is missing or incomplete");
}

const apiText = await read("api/ai");
try {
  const api = JSON.parse(apiText);
  if (
    api.name
    && api.llms === `${origin}/llms.txt`
    && api.llmsFull === `${origin}/llms-full.txt`
    && api.sitemap === `${origin}/sitemap.xml`
    && api.openapi === `${origin}/openapi.json`
    && Array.isArray(api.surfaces)
    && api.surfaces.length === coreSurfaceCount
    && Array.isArray(api.collections)
    && api.collections.length === 2
    && api.collections.every(
      (collection) => collection.urlTemplate && collection.mdTemplate,
    )
    // A cross-origin agent reading this catalog in bulk has no base to resolve
    // against, so every advertised address must carry the origin.
    && api.markdown?.home?.startsWith(`${origin}/`)
    && api.surfaces.every(
      (surface) =>
        surface.url?.startsWith(`${origin}/`) && surface.md?.startsWith(`${origin}/`),
    )
    && api.collections.every(
      (collection) =>
        collection.urlTemplate.startsWith(`${origin}/`)
        && collection.mdTemplate.startsWith(`${origin}/`)
        && collection.urlTemplate.includes("{id}")
        && collection.mdTemplate.includes("{id}"),
    )
  ) {
    passes.push("/api/ai catalog");
  } else {
    failures.push("/api/ai has an incomplete catalog shape");
  }
} catch {
  failures.push("/api/ai is not valid JSON");
}

// Every machine-readable URL the catalog advertises must exist in the build.
// The catalog previously pointed at /openapi.json while only an uncommitted
// Pages Function could serve it, which no local check could see.
const openapiText = await read("openapi.json");
try {
  const openapi = JSON.parse(openapiText);
  const advertised = Object.keys(openapi.paths ?? {});
  const missing = [];
  for (const route of advertised) {
    try {
      await stat(path.join(dist, route.replace(/^\//, "")));
    } catch {
      missing.push(route);
    }
  }
  if (
    openapi.openapi === "3.1.0"
    && openapi.servers?.[0]?.url === origin
    && advertised.includes("/openapi.json")
    && advertised.includes("/api/ai")
    && advertised.every((route) => openapi.paths[route].get?.operationId)
    && missing.length === 0
  ) {
    passes.push(`/openapi.json describing ${advertised.length} agent surfaces`);
  } else if (missing.length > 0) {
    failures.push(`/openapi.json advertises unbuilt surfaces: ${missing.join(", ")}`);
  } else {
    failures.push("/openapi.json is missing required spec fields");
  }
} catch {
  failures.push("/openapi.json is not valid JSON");
}

const headers = await read("_headers");
if (
  headers.includes("Content-Type: application/json")
  && headers.includes("/*.md\n  X-Robots-Tag: noindex, follow")
  && headers.match(/Content-Type: text\/plain; charset=utf-8/g)?.length >= 2
  && headers.includes("X-Robots-Tag: noindex")
) {
  passes.push("agent content types and noindex headers");
} else {
  failures.push("_headers lacks agent content-type or noindex rules");
}

const notFound = await read("404.html");
if (notFound.includes("That path does not exist")) {
  passes.push("custom 404 document");
} else {
  failures.push("404.html lacks the expected error document");
}

const home = await read("index.html");
if (
  home.includes('"@graph"')
  && home.includes('"@type":"WebSite"')
  && home.includes('"@type":"Dataset"')
  && !home.includes("fonts.googleapis.com")
) {
  passes.push("homepage JSON-LD and local font stack");
} else {
  failures.push("homepage JSON-LD is incomplete or remote font CSS remains");
}

const person = await read("person/bill-gates/index.html");
if (
  person.includes('"@type":"WebPage"')
  && person.includes('"@type":"Person"')
  && person.includes('"name":"Bill Gates"')
) {
  passes.push("person-page JSON-LD");
} else {
  failures.push("person-page JSON-LD is incomplete");
}

for (const [id, subject, fact, source, next] of [
  ["spencer-mateega", "AfterQuery", "23 on April 9, 2026", "www.forbes.com.au", "carlos-georgescu"],
  ["john-higgins", "Please Don’t Destroy", "producer Steve Higgins", "www.vanityfair.com", "ben-marshall"],
  ["sarah-sjostrom", "birthplace", "Rönninge", "sok.se", "katie-ledecky"],
]) {
  const html = await read(`person/${id}/index.html`);
  const heading = html.match(/<title>([^<]+)<\/title>/)?.[1];
  const description = html.match(/<meta name="description" content="([^"]+)"/)?.[1];
  const header = html.match(/<header class="person-profile-header"[^>]*>(.*?)<\/header>/s)?.[1];
  if (
    heading?.includes(subject)
    && description?.includes(fact)
    && header?.includes(description)
    && header.includes(`href="https://${source}/`)
    && header.includes(`href="/person/${next}/"`)
  ) {
    passes.push(`Sourced answer and related path for ${id}`);
  } else {
    failures.push(`Missing profile answer, source or next path for ${id}`);
  }
}

for (const [id, answer, citation] of [
  ["john-higgins", "Martin Herlihy in 2017", "https://tisch.nyu.edu/"],
  ["sarah-sjostrom", "grew up in Haninge", "https://www.mitti.se/"],
]) {
  const html = await read(`person/${id}/index.html`);
  const markdown = await read(`person/${id}.md`);
  if (html.includes(answer) && html.includes(citation) && markdown.includes(answer)) {
    passes.push(`Verified profile context for ${id}`);
  } else {
    failures.push(`Missing context or citation for ${id}`);
  }
}

const founderProfile = await read("person/spencer-mateega/index.html");
const founderMarkdown = await read("person/spencer-mateega.md");
if (
  founderMarkdown.includes("23 on April 9, 2026")
  && founderMarkdown.includes("2025 Founded AfterQuery")
  && !founderProfile.includes("2025 · age")
  && founderProfile.includes("2026 · age 23")
) {
  passes.push("Only report the founder’s dated age");
} else {
  failures.push("Check age and timeline parity on the AfterQuery profile");
}

const strongComparison = indexableComparisons[0];
const weakComparison = people.find((person) => !comparisonIsIndexable(person));
if (strongComparison) {
  const encoded = encodeURIComponent(strongComparison.person_id);
  const url = `${origin}/am-i-the-next/${encoded}/`;
  const html = await read(`am-i-the-next/${strongComparison.person_id}/index.html`);
  if (sitemapUrls.includes(url) && html.includes('content="index,follow"')) {
    passes.push("indexable comparison gate");
  } else {
    failures.push("indexable comparison is absent from sitemap or marked noindex");
  }
}
if (weakComparison) {
  const encoded = encodeURIComponent(weakComparison.person_id);
  const url = `${origin}/am-i-the-next/${encoded}/`;
  const html = await read(`am-i-the-next/${weakComparison.person_id}/index.html`);
  if (!sitemapUrls.includes(url) && html.includes('content="noindex,follow"')) {
    passes.push("noindex comparison gate");
  } else {
    failures.push("weak comparison is in sitemap or lacks noindex");
  }
}

const totalFiles = await countFiles(dist);
if (totalFiles < 20_000) {
  passes.push(`${totalFiles} files under Cloudflare Pages free-plan limit`);
} else {
  failures.push(`${totalFiles} files exceed Cloudflare Pages free-plan limit`);
}

console.log(JSON.stringify({
  status: failures.length ? "fail" : "pass",
  checksPassed: passes,
  failures,
}, null, 2));

if (failures.length) process.exit(1);
