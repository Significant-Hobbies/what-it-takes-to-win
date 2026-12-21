import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { relatedProfiles } from "../src/lib/related-profiles.mjs";

function peer(person_id, age_at_milestone = 20, category = "Music", normalized_primary_engine = "Practice") {
  return { person_id, age_at_milestone, category, normalized_primary_engine };
}

test("Close peers rotate on ties, keep one contrast and exclude the current profile", () => {
  const current = peer("c");
  const people = ["a", "b", "c", "d", "e", "f", "g"].map((id) => peer(id));
  people.push(peer("far", 30), peer("sport", 21, "Tennis"), peer("older", 25, "Art"), peer("x", 20, "Music", "Audience"));
  for (const list of [people, people.toReversed()]) {
    assert.deepEqual(relatedProfiles(current, list).map((p) => p.person_id), ["d", "e", "f", "g", "a", "sport"]);
  }
});

test("Sparse groups fill by milestone age without treating Other as a shared field", () => {
  const current = peer("c", 20, "Other");
  const unknown = peer("a", 30, "Other");
  const close = peer("d");
  assert.deepEqual(relatedProfiles(current, [unknown, close]), [close, unknown]);
  assert.deepEqual(relatedProfiles(current, [current]), []);
  assert.deepEqual(relatedProfiles(close, [peer("a"), peer("b")]), [peer("a"), peer("b")]);
});

test("Published profiles have distinct, relevant onward links across the catalog", () => {
  const people = JSON.parse(readFileSync(new URL("../src/data/people.json", import.meta.url), "utf8"));
  const destinations = new Set();
  for (const person of people) {
    const result = relatedProfiles(person, people);
    const ids = new Set(result.map((p) => p.person_id));
    assert.equal(ids.size, result.length);
    assert.ok(!ids.has(person.person_id));
    assert.ok(result.length <= 6 && result.every((p) => p.normalized_primary_engine === person.normalized_primary_engine));
    for (const id of ids) destinations.add(id);
  }
  assert.ok(destinations.size > people.length * 0.9);
});
