import { people, comparisonIsIndexable } from '../lib/discovery.mjs';
import { firstProofRecords } from '../data/first-proof.mjs';
import assert from 'node:assert/strict';
import test from 'node:test';
import { spawn, execFileSync } from 'node:child_process';
import { mkdtemp, access, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { createServer } from 'node:net';

async function freePort() {
  const socket = createServer();
  await new Promise((resolve) => socket.listen(0, '127.0.0.1', resolve));
  const port = socket.address().port;
  await new Promise((resolve) => socket.close(resolve));
  return port;
}

for (const product of ['paths']) {
  test(`${product}: static Pages publish human and machine-readable content without Functions`, {
    timeout: 60000,
  }, async () => {
    const port = await freePort();
    const inspectorPort = await freePort();
    const origin = `http://127.0.0.1:${port}`;
    // Use the built Pages assets without loading production D1/provider configuration.
    // Isolate config discovery without copying source, assets or dependencies.
    const harness = await mkdtemp(join(tmpdir(), 'paths-readability-'));
    for (const entry of ['functions', 'dist/_worker.js']) {
      await assert.rejects(access(resolve(entry)), {code: 'ENOENT'});
    }
    const server = spawn(
      process.execPath,
      [
        resolve('node_modules/wrangler/bin/wrangler.js'),
        'pages',
        'dev',
        resolve('dist'),
        '--ip',
        '127.0.0.1',
        '--port',
        String(port),
        '--inspector-port',
        String(inspectorPort),
        '--compatibility-date',
        '2026-06-09',
        '--compatibility-flags',
        'nodejs_compat',
        '--log-level',
        'error',
      ],
      { cwd: harness, detached: true, stdio: ['ignore', 'pipe', 'pipe'] }
    );
    let logs = '';
    server.stdout.on('data', (chunk) => {
      logs += chunk;
    });
    server.stderr.on('data', (chunk) => {
      logs += chunk;
    });
    try {
      let ready = false;
      for (let n = 0; n < 100; n++) {
        try {
          const response = await fetch(`${origin}/robots.txt`);
          if (response.ok) {
            ready = true;
            break;
          }
        } catch { /* Server may still be starting or already stopped. */ }
        if (server.exitCode !== null) break;
        await new Promise((resolve) => setTimeout(resolve, 200));
      }
      assert.ok(ready, logs);
      const catalogResponse = await fetch(`${origin}/api/md/_catalog`);
      assert.equal(catalogResponse.status, 200);
      assert.match(catalogResponse.headers.get('content-type'), /application\/json/);
      const catalog = await catalogResponse.json();
      const discovery = await (await fetch(origin + '/api/ai')).json();
      assert.equal(discovery.markdown.negotiation, false);
      assert.equal((await fetch(origin + '/api/md/_identity')).status, 404);
      const prefixes = ['/', '/about/', '/methodology/', '/changelog/', '/explore/', '/roi/', '/essays/', '/essays/a-three-source-framework-for-explaining-advantage/', '/luck/', '/luck/shenzhen-special-zone/', '/turning-points/', '/person/bill-gates/', '/person/h%C3%A9ctor-lombard/', '/am-i-the-next/bill-gates/', '/first-proof/'];
      const samples = prefixes.map(
        (prefix) =>
          catalog.find((route) => route.path === prefix) ||
          catalog.find((route) => route.path.startsWith(prefix))
      );
      assert.ok(samples.every(Boolean));
      for (const route of samples) {
        const mdPath = new URL(route.md).pathname;
        const directPath = `/api/md${route.path}`;
        const htmlPage = await fetch(origin + route.path);
        assert.equal(htmlPage.status, 200);
        assert.match(htmlPage.headers.get('content-type'), /text\/html/);
        const htmlBody = await htmlPage.text();
        assert.match(htmlBody, /name="ai-summary"/);
        assert.ok(htmlBody.includes(`href="${route.url}"`));
        assert.match(htmlBody, /type="text\/markdown"/);
        const suffix = await fetch(origin + mdPath);
        const text = await suffix.text();
        assert.equal(suffix.status, 200);
        assert.match(suffix.headers.get('content-type'), /^text\/markdown/);
        assert.ok(text.includes('Canonical: ' + route.url));
        assert.equal(suffix.headers.get('x-robots-tag'), 'noindex, follow');
        assert.equal(suffix.headers.get('access-control-allow-origin'), '*');
        assert.match(text, /^(# |---)/);
        for (const alias of new Set([directPath, directPath.replace(/\/$/, '')])) {
          const response = await fetch(origin + alias);
          assert.equal(response.status, 200, alias);
          assert.equal(response.redirected, false, alias);
          assert.match(response.headers.get('content-type'), /text\/markdown/);
          assert.equal(await response.text(), text, alias);
        }
        const html = await fetch(origin + route.path, {headers: {Accept: 'text/markdown'}});
        assert.match(html.headers.get('content-type'), /text\/html/);
        assert.equal(await html.text(), htmlBody);
        const head = await fetch(origin + mdPath, {method: 'HEAD'});
        assert.equal(await head.text(), '');
        for (const name of ['content-type', 'x-robots-tag', 'access-control-allow-origin']) {
          assert.equal(head.headers.get(name), suffix.headers.get(name));
        }
      }
      for (const accept of [
        '*/*',
        'text/markdown;q=0',
        'text/markdown;q=0.5, text/html;q=1',
        'text/markdown, text/html',
      ]) {
        const html = await fetch(origin + '/', { headers: { accept } });
        assert.match(html.headers.get('content-type'), /text\/html/);
        assert.match(await html.text(), /type="text\/markdown"/);
      }
      for (const path of [
        '/missing.md',
        `/am-i-the-next/${encodeURIComponent(people.find((person) => !comparisonIsIndexable(person)).person_id)}.md`,
        `/first-proof/research/${firstProofRecords[0].id}.md`,
        '/admin/private.md',
        '/auth/private.md',
        '/dashboard/private.md',
        '/api/md/admin',
        '/api/md/dashboard',
        '/api/md/missing',
        '/api/md//unregistered.example/path',
        '/api/md/first-proof/research/private',
        '/first-proof/research/private.md',
      ]) {
        const missing = await fetch(origin + path);
        assert.equal(missing.status, 404, path);
        assert.equal(new URL(missing.url).origin, origin);
        assert.match(missing.headers.get('content-type'), /text\/html/);
        assert.match(await missing.text(), /That path does not exist/);
      }
      for (const path of ['/assets/story/README.md', '/fonts/fleet-footer-precise-v1/README.md', '/.well-known/agent-skills/look-sideways-comparison-futility/SKILL.md']) {
        const original = await fetch(origin + path);
        assert.equal(original.status, 200);
        assert.equal(await original.text(), await readFile(resolve('dist' + path), 'utf8'));
      }
      const full = await (await fetch(origin + '/llms-full.txt')).text();
      assert.ok(full.length < 500000);
      const policy = await (await fetch(origin + '/ai.txt')).text();
      assert.ok(policy.includes('training: allowed on public pages only'));
      const robots = await (await fetch(origin + '/robots.txt')).text();
      for (const bot of [
        'GPTBot',
        'ClaudeBot',
        'Google-Extended',
        'Applebot-Extended',
        'CCBot',
        'Bytespider',
      ])
        assert.ok(robots.includes(`User-agent: ${bot}\nAllow: /`));
      console.log(
        JSON.stringify({
          product,
          routes: catalog.length,
          sampledRoutes: samples.map((route) => route.path),
          fullCharacters: full.length,
        })
      );
    } finally {
      try {
        process.kill(-server.pid, 'SIGTERM');
      } catch { /* Server may still be starting or already stopped. */ }
      await new Promise((resolve) => {
        if (server.exitCode !== null) resolve();
        else server.once('exit', resolve);
      });
      // The isolated directory was created by this test. Linux CI has no macOS Trash tool.
      if (process.platform === 'darwin') execFileSync('/usr/bin/trash', [harness]);
      else await rm(harness, {recursive: true});
    }
  });
}
