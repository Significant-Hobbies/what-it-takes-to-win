import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { runInNewContext } from "node:vm";
import { chapters, featuredPaths, worldEvents } from "../src/data/documentary.mjs";
import { luckCases } from "../src/data/luck-cases.mjs";

const page = readFileSync(new URL("../src/pages/index.astro", import.meta.url), "utf8");
const content = JSON.parse(readFileSync(new URL("../src/content/home.json", import.meta.url), "utf8"));
const copy = JSON.stringify(content);
const people = JSON.parse(readFileSync(new URL("../src/data/people.json", import.meta.url), "utf8"));
const archiveIds = new Set(people.map(person => person.person_id));

test("featured paths resolve to preserved profiles with evidence for every step", () => {
  assert.equal(new Set(featuredPaths.map(person => person.id)).size, featuredPaths.length);
  for (const person of featuredPaths) {
    assert.ok(archiveIds.has(person.id), `Missing archive profile: ${person.id}`);
    assert.ok(person.steps.length >= 5);
    assert.ok(person.boundary.length > 20);
    for (const step of person.steps) {
      assert.equal(new URL(step.source ?? person.source).protocol, "https:");
      for (const key of ["when", "label", "title", "text"]) assert.ok(step[key]?.trim());
    }
  }
});

test("dated excerpts retain precise and explicitly uncertain age evidence", () => {
  const serena = featuredPaths.find(person => person.id === "serena-williams");
  assert.equal(serena.early, "≈3");
  assert.equal(serena.steps.at(-1).when, "Age 17 · 1999");
  const bonnie = featuredPaths.find(person => person.id === "bonnie-tyler");
  assert.equal(bonnie.steps.find(step => step.label === "Encounter luck").when, "1974");
  assert.match(bonnie.boundary, /1974.*1975/);
  const serenaRecord = people.find(person => person.person_id === "serena-williams");
  assert.equal(serenaRecord.trajectory.find(step => step.year === 1999).age, 17);
  const bonnieRecord = people.find(person => person.person_id === "bonnie-tyler");
  assert.match(bonnieRecord.early_history_summary, /1974/);
  assert.ok(bonnieRecord.trajectory.some(step => step.year === 1974));
});

test("all six chapters and previous shared chapter hashes still resolve", () => {
  assert.doesNotMatch(page, /doc-chapter-nav|data-chapter-link|Journey chapters/);
  assert.equal(chapters.length, 6);
  assert.equal(new Set(chapters.map(([id]) => id)).size, 6);
  for (const [id] of chapters) assert.ok(
    page.includes(`id="${id}"`) || content.sections.some(section => section.id === id) || content.closing.id === id,
    `Missing chapter ${id}`,
  );
  for (const id of ["the-survivor", "the-start", "the-levers", "the-sequence", "the-boundary"]) {
    assert.ok(chapters.some(([chapterId]) => chapterId === id));
  }
});

test("world events preserve sources and separate documented events from explanations", () => {
  assert.deepEqual(worldEvents.map(event => event.id), ["ai-wave", "housing-shock"]);
  for (const event of worldEvents) {
    assert.equal(new URL(event.source).protocol, "https:");
    assert.ok(luckCases.some(item => event.archive === `/luck/${item.id}/`), `Unresolved case: ${event.archive}`);
    assert.ok(event.left && event.right && event.boundary);
  }
  assert.match(worldEvents[0].boundary, /not an estimate/);
  assert.match(worldEvents[0].boundary, /not cash in the bank/);
  assert.equal(worldEvents[0].scenes.length, 3);
  assert.match(worldEvents[1].right, /illustrative contrast, not a matched study/);
});

test("homepage excerpts link to preserved full profile chronologies", () => {
  const profile = readFileSync(new URL("../src/pages/person/[id].astro", import.meta.url), "utf8");
  const component = readFileSync(new URL("../src/components/LifeStory.astro", import.meta.url), "utf8");
  for (const person of featuredPaths) {
    assert.ok(content.sections.some(section => section.id === `life-${person.id}` && section.rows.length === 3));
    assert.ok(content.footer.links.some(link => link.href === `/person/${person.id}/` && /the full life & its sources/.test(link.label)));
  }
  assert.match(profile, /<LifeStory person=\{featured\}/);
  assert.match(profile, /<LifeYears steps=[\s\S]*<details class="archive-record">/);
  assert.match(profile, /<LifeStory[\s\S]*Research notes and scores[\s\S]*<summary>Sources/);
  assert.match(component, /<ol class="life-timeline"/);
  assert.match(component, /person.steps.map/);
  assert.match(component, /\{step.text\}/);
  assert.match(component, /person.source/);
  assert.doesNotMatch(component, /<button|<script|What to notice|Then what happened/);
});

test("the metaphor compares both routes and labels its limits", () => {
  assert.match(copy, /the king/);
  assert.match(copy, /the peasant/);
  assert.match(copy, /Carried by others/);
  assert.match(copy, /not a measured historical comparison/);
  assert.doesNotMatch(copy, /\/luck\/#/);
});

test("the journey renders before JavaScript and never asks for a personal score", () => {
  assert.equal(content.sections.find(section => section.id === "the-start").rows.length, 2);
  for (const person of featuredPaths) assert.ok(content.sections.some(section => section.id === `life-${person.id}`));
  assert.match(page, /<GalleryPage content=\{content\}/);
  assert.doesNotMatch(page, /client:(?:load|idle|visible|only)/);
  assert.doesNotMatch(page, /<section[^>]*data-life[^>]*\shidden/);
  assert.doesNotMatch(page, /<(?:input|textarea)\b/);
  assert.doesNotMatch(page, /doc-shot-open|one success in twelve/);
  assert.match(copy, /who-filled-the-kings-jug/);
  assert.match(copy, /everyone-has-lost-their-marbles/);
  assert.match(page, /jsonLd: structuredData/);
});

test("primary public navigation emits only named App Health CTA events", () => {
  const logger = readFileSync(new URL("../public/app-health-log.js", import.meta.url), "utf8");
  assert.equal(content.hero.primary.href, "#the-start");
  assert.match(page, /"#the-start": "journey_continued"/);
  assert.match(page, /"\/explore\/": "archive_opened"/);
  assert.match(page, /link.setAttribute\("data-health-event", name\)/);
  assert.match(logger, /window\.appHealth\.track\(eventName\)/);
  assert.match(logger, /\[data-health-event\]/);
  assert.doesNotMatch(logger, /eventTarget\.textContent|eventTarget\.href/);
});


test("a trusted first navigation waits for its named event without counting passive loads", async () => {
  const windowListeners = new Map();
  const documentListeners = new Map();
  const scripts = [];
  const actions = [];
  const navigations = [];
  const signals = [];
  const backups = [];
  const location = new URL("https://paths.example/");
  location.assign = (url) => navigations.push(url);
  const window = {
    addEventListener: (type, callback) => windowListeners.set(type, callback),
    removeEventListener: (type) => windowListeners.delete(type),
    dispatchEvent: (event) => signals.push(event.type),
  };
  const document = {
    currentScript: { dataset: { project: "paths" } },
    createElement: () => ({ dataset: {} }),
    head: { appendChild: (script) => scripts.push(script) },
    addEventListener: (type, callback) => documentListeners.set(type, callback),
  };
  const source = readFileSync(new URL("../public/app-health-log.js", import.meta.url), "utf8");
  runInNewContext(source, { document, window, URL, location, Event, setTimeout: (callback) => backups.push(callback) });
  windowListeners.get("pointerdown")({ isTrusted: false });
  assert.equal(scripts.length, 0);
  windowListeners.get("pointerdown")({ isTrusted: true });
  assert.equal(scripts.length, 1);
  const link = {
    href: "https://paths.example/explore/",
    getAttribute: () => "archive_opened",
    hasAttribute: () => false,
    closest: (selector) => selector === "[data-log]" ? null : link,
  };
  let prevented = false;
  documentListeners.get("click")({ target: link, button: 0, preventDefault() { prevented = true; } });
  assert.equal(prevented, true);
  window.appHealth = { track: (name) => actions.push(name), flush: async () => signals.push("flushed") };
  scripts[0].onload();
  await new Promise((resolve) => setImmediate(resolve));
  assert.deepEqual(actions, ["archive_opened"]);
  assert.deepEqual(signals, ["paths-tracker-ready", "flushed"]);
  assert.equal(backups.length, 1);
  backups[0]();
  assert.deepEqual(navigations, [link.href]);
});

function archiveResearch({
  from = "/explore/?q=private", path = "/person/example/", trusted = true,
  hidden = false, prevented = false, open = true, visible = true, gpc = false,
  tracker = true, throws = false,
} = {}) {
  const origin = "https://paths.significanthobbies.com";
  const calls = [];
  const timers = [];
  const unexpected = () => assert.fail("must not send, schedule a tracker, or flush");
  const window = {
    addEventListener: () => undefined, innerHeight: 800,
    appHealth: {
      track: unexpected, flush: unexpected,
      trackOnNextBatch: tracker ? (...args) => {
        calls.push(args);
        if (throws) throw new Error("unavailable");
        return false;
      } : undefined,
    },
  };
  window.top = window;
  let enter;
  class IntersectionObserver {
    constructor(handler) { enter = () => handler([{ isIntersecting: true }]); }
    observe(element) { assert.equal(element, header); }
    disconnect() { enter = undefined; }
  }
  window.IntersectionObserver = IntersectionObserver;
  const header = { getBoundingClientRect: () => ({ top: visible ? 150 : 900, height: 100, bottom: 250 }) };
  const notes = { open: false, addEventListener: () => undefined, querySelector: () => header };
  let activate;
  const summary = { parentElement: notes, addEventListener(type, fn) { if (type === "click") activate = fn; } };
  const document = {
    currentScript: { dataset: {} }, visibilityState: "visible", referrer: new URL(from, origin).href,
    querySelector: () => summary, addEventListener: () => undefined, createElement: unexpected,
  };
  const source = readFileSync(new URL("../public/app-health-log.js", import.meta.url), "utf8");
  runInNewContext(source, {
    window, document, location: new URL(path, origin), URL, IntersectionObserver, clearTimeout,
    navigator: { globalPrivacyControl: gpc }, fetch: unexpected,
    setTimeout: (fn) => timers.push(fn),
  });
  for (let index = 0; index < 2; index++) {
    notes.open = false;
    activate?.({ isTrusted: trusted, defaultPrevented: prevented });
    notes.open = open;
    assert.equal(timers.length, 0);
    enter?.();
    if (hidden) document.visibilityState = "hidden";
    for (const callback of timers.splice(0)) callback();
  }
  return calls;
}

test("only offers an archive research open once with no identifiers or fallback", () => {
  assert.deepEqual(archiveResearch(), [["archive_research_opened"]]);
  assert.deepEqual(archiveResearch({ throws: true }), [["archive_research_opened"]]);
  assert.deepEqual(archiveResearch({ tracker: false }), []);
});

test("skips passive, failed, hidden, marked, opted-out and unrelated archive opens", () => {
  for (const options of [
    { trusted: false }, { hidden: true }, { prevented: true }, { open: false }, { visible: false },
    { gpc: true }, { from: "/explore/?fleet_qa=1" }, { path: "/person/example/?fleet_internal=1" },
    { from: "https://other.example/explore/" }, { from: "/" }, { path: "/roi/" },
  ]) assert.deepEqual(archiveResearch(options), []);
});
