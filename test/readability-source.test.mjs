import assert from 'node:assert/strict';
import test from 'node:test';
import { node, finishDocument, joinContent } from '../src/scripts/readability-format.mjs';
import { createSourceRenderer } from '../src/scripts/readability-source.mjs';
import { turningPoints } from '../src/data/turning-points.mjs';
import { luckCases } from '../src/data/luck-cases.mjs';

test('source formatter retains links, headings, code, zero and visible repeated text', async () => {
  assert.equal(await node('h2', {}, ['A\n heading']), '\n\n## A heading\n\n');
  assert.equal(await node('a', { href: '/about/' }, [' Read\nmore ']), '[Read more](/about/)');
  assert.equal(await node('div', { hidden: true }, ['Private']), '');
  assert.equal(await node('span', { 'aria-hidden': true }, ['Arrow']), '');
  assert.equal(await joinContent(['Same', 0, ['Same', false]]), 'Same0Same');
  assert.equal(finishDocument('\n  Text\n\n```\n  code\n    nested\n```\n'), 'Text\n\n```\n  code\n    nested\n```\n\n');
});

test('public Astro source renderer follows data, essay metadata, components and case props', async () => {
  const renderer = await createSourceRenderer(process.cwd(), 'https://paths.significanthobbies.com');
  try {
    const overview = await renderer.render('src/pages/overview/index.astro', '/overview/');
    assert.match(overview.body, /## Chart data/);
    assert.match(overview.body, /### Milestone ages/);
    const person = await renderer.render('src/pages/person/[id].astro', '/person/bill-gates/');
    assert.match(person.body, /A computer at school/);
    assert.match(person.body, /Explore the archive/);
    assert.match(person.body, /gatesfoundation\.org/);
    assert.match(person.body, /perseverance/i);
    const essays = await renderer.render('src/pages/essays/index.astro', '/essays/');
    assert.match(essays.body, /published pieces/);
    assert.match(essays.body, /a-three-source-framework/);
    const [featuredEssays, moreEssays] = essays.body.split('## More essays');
    assert.match(featuredEssays, /## Featured essays/);
    assert.match(featuredEssays, /Everyone Has Lost Their Marbles/);
    assert.match(featuredEssays, /Who Filled the King's Jug/);
    assert.doesNotMatch(featuredEssays, /AI-written/);
    assert.equal(moreEssays.match(/AI-written/g)?.length, 16);
    assert.doesNotMatch(essays.body, /Patti Tani|Ananya Birla/);
    for (const id of ['ananya-birla', 'patti-tani']) {
      const profile = await renderer.render('src/pages/person/[...id].astro', `/person/${id}/`);
      assert.match(profile.body, /Story sources/);
      assert.match(profile.body, /Next life/);
    }
    await renderer.render('src/pages/explore/index.astro', '/explore/');
    const point = turningPoints[0];
    const turning = await renderer.render('src/pages/turning-points/[id].astro', `/turning-points/${point.id}/`, { point });
    assert.ok(turning.body.includes(point.limit));
    assert.ok(turning.body.includes(point.url));
    const luck = await renderer.render('src/pages/luck/[id].astro', `/luck/${luckCases[0].id}/`);
    assert.ok(luck.body.includes(luckCases[0].title));
    const essay = await renderer.render('src/layouts/Essay.astro', '/essays/who-filled-the-kings-jug/', { frontmatter: renderer.essayMetadata('who-filled-the-kings-jug.md') }, '## Authored body\n\n```\n  sample\n```');
    assert.match(essay.body, /Privilege, abstraction/);
    assert.match(essay.body, /By Sarthak Agrawal/);
    assert.equal(essay.structuredData.author.name, 'Sarthak Agrawal');
    assert.match(essay.body, /## Authored body/);
    assert.match(essay.body, /\n {2}sample\n/);
    const generatedEssay = await renderer.render('src/layouts/Essay.astro', '/essays/a-three-source-framework-for-explaining-advantage/', { frontmatter: renderer.essayMetadata('a-three-source-framework-for-explaining-advantage.md') });
    assert.match(generatedEssay.body, /September 20, 2026 AI-written 6 min read/);
    assert.doesNotMatch(generatedEssay.body, /By Sarthak Agrawal/);
    assert.equal(generatedEssay.structuredData.author, undefined);
  } finally { await renderer.close(); }
});
