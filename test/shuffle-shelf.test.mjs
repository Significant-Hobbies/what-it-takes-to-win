import assert from "node:assert/strict";
import test from "node:test";
import { drawShelf } from "../src/lib/shuffle-shelf.mjs";

test("shuffle replaces all eleven lives without repeating a prop or modifying the pool", () => {
  const pool = Array.from({ length: 48 }, (_, id) => ({ id, art: id % 24, hook: String(id % 24) }));
  const first = drawShelf(pool, 11);
  const next = drawShelf(pool, 11, first.map(item => item.id));
  assert.equal(new Set([...first, ...next].map(item => item.id)).size, 22);
  for (const shelf of [first, next]) assert.equal(new Set(shelf.map(item => item.art)).size, 11);
  assert.deepEqual(pool.map(item => item.id), Array.from({ length: 48 }, (_, i) => i));
});
