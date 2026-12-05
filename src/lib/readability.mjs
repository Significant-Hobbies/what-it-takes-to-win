import home from '../content/home.json' with { type: 'json' };
export const identity = {
  name: home.product,
  url: home.url.replace(/\/$/, ''),
  summary: home.page.description,
  contact: home.url + 'about/#conversations',
  sitemap: home.url + 'sitemap.xml',
  openapi: home.url + 'openapi.json',
  trainingAllowed: true,
  updatedAt: '2026-10-26',
  excludedPaths: ['/admin', '/auth', '/dashboard', '/api', '/data', '/first-proof/research'],
};
export function robots() {
  const trainingBots = new Set(['GPTBot', 'ClaudeBot', 'Google-Extended', 'Applebot-Extended', 'CCBot', 'Bytespider']);
  const bots = ['*', 'GPTBot', 'ClaudeBot', 'Google-Extended', 'Applebot-Extended', 'CCBot', 'Bytespider', 'OAI-SearchBot', 'ChatGPT-User', 'Claude-SearchBot', 'Claude-User', 'PerplexityBot', 'Perplexity-User'];
  return bots.map((bot) => `User-agent: ${bot}\nAllow: /\n${identity.excludedPaths.filter((path) => path !== '/first-proof/research' || trainingBots.has(bot)).map((path) => `Disallow: ${path}`).join('\n')}\nAllow: /api/ai$\nAllow: /api/md$\nAllow: /api/md/`).join('\n\n') + `\n\nSitemap: ${identity.sitemap}\n# Keep in sync with ai.txt and llms.txt.\n`;
}
