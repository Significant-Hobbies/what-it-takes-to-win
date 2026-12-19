import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { nameRank, searchKey } from "../src/lib/explore-search.mjs";

test("Explore ranks exact spellings, accent variants, prefixes, substrings and mentions", () => {
  const names = ["José", "Jose", "José Luis", "Ana José", "Ana"];
  const ranks = names.map((name) => nameRank({ name, nameKey: searchKey(name) }, "jose", "josé"));
  assert.deepEqual(ranks, [0, 1, 2, 3, 4]);
  assert.equal(searchKey("SJO\u0308STRO\u0308M"), "sjostrom");
  assert.notEqual(searchKey("की"), searchKey("क"));
  assert.equal(searchKey("C++"), "c++");
});

test("Published names with Latin accents remain discoverable without them", () => {
  const catalog = JSON.parse(readFileSync(new URL("../public/data/people.json", import.meta.url), "utf8"));
  for (const { name } of catalog) {
    const query = name.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    if (query === name || !/^[\x20-\x7E]+$/.test(query)) continue;
    assert.equal(searchKey(name), searchKey(query), name);
  }
});
