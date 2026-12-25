import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";
import { profileFigure } from "../src/lib/profile-figure.mjs";

const people = JSON.parse(readFileSync(new URL("../src/data/people.json", import.meta.url), "utf8"));

test("archive figures use specific evidence for broad fields and allow uncertainty", () => {
  for (const [name, art] of [
    ["Virat Kohli", "cricket"],
    ["Billie Eilish", "singer"],
    ["Ilya Sutskever", "software"],
    ["PV Sindhu", "sport"],
    ["Sergio Parisse", "sport"],
    ["Neeraj Chopra", "sport"],
  ]) {
    assert.equal(profileFigure(people.find(person => person.name === name)), art, name);
  }
  assert.equal(profileFigure({ category: "Other" }), "neutral");
});

test("every assigned archive figure has artwork", () => {
  for (const art of new Set(people.map(profileFigure))) {
    assert.ok(existsSync(new URL(`../public/collection/figures/${art}.webp`, import.meta.url)), art);
  }
});
