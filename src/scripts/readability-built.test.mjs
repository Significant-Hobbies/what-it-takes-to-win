import assert from 'node:assert/strict';
import { readFile, readdir, access } from 'node:fs/promises';
import { join } from 'node:path';
import test from 'node:test';
const dist = join(process.cwd(), 'dist');
const routes = JSON.parse(await readFile(join(dist, 'api/md/_catalog'), 'utf8'));
async function htmlFiles(directory) {
  const result = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const file = join(directory, entry.name);
    if (entry.isDirectory()) result.push(...await htmlFiles(file));
    else if (entry.name.endsWith('.html')) result.push(file);
  }
  return result;
}

test('every indexable HTML page has one canonical public Markdown registration', async () => {
  const urls = new Set(routes.map((route) => route.url));
  assert.equal(urls.size, routes.length);
  let indexable = 0, noindex = 0, redirects = 0;
  for (const file of await htmlFiles(dist)) {
    const html = await readFile(file, 'utf8');
    if (/http-equiv="refresh"/i.test(html)) { redirects++; continue; }
    const canonical = html.match(/<link[^>]*rel="canonical"[^>]*href="([^"]+)"/)?.[1];
    if (!canonical) { assert.match(file, /404\.html$/); continue; }
    if (/<meta[^>]*name="robots"[^>]*content="[^"]*noindex/.test(html)) {
      assert.ok(!urls.has(canonical), `noindex excluded: ${canonical}`);
      assert.ok(!html.includes('name="ai-summary"'), canonical);
      assert.ok(!html.includes('type="text/markdown"'), canonical);
      noindex++; continue;
    }
    assert.ok(urls.has(canonical), `public registration: ${canonical}`);
    const row = routes.find((route) => route.url === canonical);
    assert.ok(html.includes(`href="${row.md}"`), `absolute alternate: ${canonical}`);
    assert.match(html, /name="ai-summary"/);
    indexable++;
  }
  assert.equal(indexable, routes.length);
  console.log(JSON.stringify({ registered: routes.length, indexable, noindex, redirects }));
});

test('every registered mirror is source content with canonical URLs and absolute links', async () => {
  for (const route of routes) {
    const body = await readFile(join(dist, decodeURIComponent(new URL(route.md).pathname)), 'utf8');
    assert.ok(body.includes(`Canonical: ${route.url}`), route.path);
    assert.ok(body.length > 200, route.path);
    const withoutCode = body.replace(/^```[^\n]*\n[\s\S]*?^```/gm, '').replace(/`[^`]*`/g, '');
    assert.ok(!/\]\((?:\/[^/]|#|\.\.\/)/.test(withoutCode), `absolute links: ${route.path}`);
  }
});

test('full export bounded, private and research paths absent, training policy consistent', async () => {
  const body = await readFile(join(dist, 'llms-full.txt'), 'utf8');
  assert.ok(body.length <= 500000);
  assert.match(body, /Included \d+ of \d+ registered public pages/);
  for (const path of ['/admin/secret.md', '/auth/secret.md', '/api/md/first-proof/research/private', '/api/md/dashboard/private']) {
    await assert.rejects(access(join(dist, path)));
  }
  assert.ok(!routes.some((row) => /\/research\//.test(row.path)));
  await assert.rejects(access(join(dist, 'first-proof/research.md')));
  await assert.rejects(access(join(dist, 'first-proof/research/001.md')));
  const robots = await readFile(join(dist, 'robots.txt'), 'utf8');
  for (const bot of ['GPTBot','ClaudeBot','Google-Extended','Applebot-Extended','CCBot','Bytespider']) assert.ok(robots.includes(`User-agent: ${bot}\nAllow: /\n`));
  console.log(JSON.stringify({ fullCharacters: body.length, routes: routes.length }));
});


test('authored worksheet and interpretation constraints survive full source rendering', async () => {
  const roi = await readFile(join(dist, 'roi.md'), 'utf8');
  for (const phrase of ['## Formulas', 'Expected gross value', 'Foundation work is real work', 'sends no entered data', 'calls no AI model']) assert.ok(roi.includes(phrase), phrase);
  for (const name of ['llms.txt', 'llms-full.txt']) {
    const guide = await readFile(join(dist, name), 'utf8');
    for (const phrase of ['cannot estimate causal effects', "individual's probability of success", '/person/{id}.md', '/am-i-the-next/{id}.md']) assert.ok(guide.includes(phrase), `${name}: ${phrase}`);
  }
  const robots = await readFile(join(dist, 'robots.txt'), 'utf8');
  for (const group of robots.split('\n\n').filter((value) => value.startsWith('User-agent:'))) {
    const training = /^User-agent: (GPTBot|ClaudeBot|Google-Extended|Applebot-Extended|CCBot|Bytespider)\n/.test(group);
    assert.equal(group.includes('Disallow: /first-proof/research'), training);
  }
});

test('Paths home keeps each anonymous figure connected to its story and public source', async () => {
  const html = await readFile(join(dist, 'index.html'), 'utf8');
  const figures = [...html.matchAll(/<a class="figure" href="(\/person\/[^"]+\/)">([\s\S]*?)<\/a>/g)];
  assert.ok(figures.length >= 10);
  assert.equal(new Set(figures.map(([, path]) => path)).size, figures.length);
  for (const [, path, card] of figures) {
    const art = card.match(/src="(\/collection\/[^"]+.webp)"/)?.[1];
    assert.ok(art);
    await access(join(dist, art));
    const profile = await readFile(join(dist, path, 'index.html'), 'utf8');
    const story = profile.split('data-life-story')[1]?.split('</article>')[0];
    assert.ok(story?.includes(art), path);
    const name = story.match(/<h1[^>]*>([^<]+)/)?.[1];
    assert.ok(name && !card.includes(name), path);
    assert.match(story, /href="https:\/\//);
    assert.match(story, /Next life/);
  }
});

test('the former Patti Tani essay and Markdown URLs lead to the canonical portrait', async () => {
  const redirects = (await readFile(join(dist, '_redirects'), 'utf8')).split('\n');
  const profile = routes.find(route => route.path === '/person/patti-tani/');
  assert.ok(profile);
  for (const path of ['/essays/patti-tani', '/essays/patti-tani/']) {
    assert.ok(redirects.includes(`${path} ${profile.path} 301`));
  }
  for (const path of ['/essays/patti-tani.md', '/api/md/essays/patti-tani', '/api/md/essays/patti-tani/']) {
    assert.ok(redirects.includes(`${path} ${new URL(profile.md).pathname} 301`));
  }
  assert.ok((await readFile(join(dist, 'llms.txt'), 'utf8')).includes(profile.md));
  assert.ok((await readFile(join(dist, 'llms-full.txt'), 'utf8')).includes(profile.url));
});

test('the bounded MCP index and profile exports agree with public canonical lives', async () => {
  const root = join(dist, 'data/mcp/v1');
  const raw = await readFile(join(root, 'index.json'), 'utf8');
  assert.ok(Buffer.byteLength(raw) < 1000000);
  const index = JSON.parse(raw);
  const profiles = new Set(routes.filter(r => r.path.startsWith('/person/')).map(r => decodeURIComponent(r.path.split('/')[2])));
  assert.equal(index.length, profiles.size);
  for (const [id, name, field, cohort, age, audit, support, excerpt] of index) {
    assert.ok(profiles.delete(id), id);
    const life = JSON.parse(await readFile(join(root, 'life', id + '.json'), 'utf8'));
    assert.deepEqual([life.id, life.name, life.field, life.cohort, life.age, life.audit, life.annotations?.earlyFamilyFinancialOrPlatformSupport ?? null],
      [id, name, field, cohort, age, audit, support]);
    assert.ok(life.milestone.startsWith(excerpt.replace(/…$/, '')));
    assert.ok(life.sources.length && life.timeline.length);
    if (['patti-tani', 'ananya-birla'].includes(id)) assert.equal(life.annotations, null);
  }
});
