// Draw without replacement, keeping repeated props off the same shelf.
export function drawShelf(pool, count, previous = []) {
  const remaining = pool.filter(item => !previous.includes(item.id));
  const portraits = new Set();
  const hooks = new Set();
  const draw = [];
  while (remaining.length && draw.length < count) {
    const index = Math.floor(Math.random() * remaining.length);
    const item = remaining[index];
    remaining[index] = remaining[remaining.length - 1];
    remaining.pop();
    if (portraits.has(item.art) || hooks.has(item.hook)) continue;
    hooks.add(item.hook);
    portraits.add(item.art);
    draw.push(item);
  }
  return draw;
}
