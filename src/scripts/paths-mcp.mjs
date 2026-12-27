import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { portraits } from '../data/portraits.mjs';

// Explicit projection of already published fields. Never spread a raw record.
function life(p) {
  return {
    id: p.person_id, name: p.name, field: p.category, cohort: p.cohort_group,
    age: p.age_at_milestone, milestone: p.milestone_by_age_26,
    timeline: p.trajectory.map(({year, age, title, description}) => ({year, age, title, description})),
    annotations: {
      earlyFamilyFinancialOrPlatformSupport: p.early_family_financial_platform_support_score,
      personalEndowment: p.personal_endowment_score, inheritedLeverage: p.inherited_leverage_score,
      ecosystem: p.catalytic_ecosystem_score, confidence: p.scoring_confidence,
    },
    context: [p.endowment_summary, p.inherited_summary, p.ecosystem_summary].filter(Boolean),
    sources: p.source_urls, audit: p.source_audit_status, auditDate: p.source_audit_date ?? null,
  };
}

function portrait(p) {
  return {
    id: p.id, name: p.name, field: p.field, cohort: null, age: null, milestone: p.opening,
    timeline: p.steps.map(({when, title, text}) => ({when, title, description: text})),
    annotations: null, context: [], sources: [...new Set([p.source, ...p.sources.map(([, url]) => url)])],
    audit: 'not_independently_audited', auditDate: null,
  };
}

export async function exportPaths(dist, people) {
  const root = join(dist, 'data', 'mcp', 'v1');
  await mkdir(join(root, 'life'), { recursive: true });
  const lives = [...people.map(life), ...portraits.map(portrait)];
  if (new Set(lives.map(p => p.id)).size !== lives.length) throw new Error('Duplicate Paths ID');
  // Tuples keep the full search projection under the MCP gateway's 1 MB ceiling.
  const index = JSON.stringify(lives.map(p => [
    p.id, p.name, p.field, p.cohort, p.age, p.audit,
    p.annotations?.earlyFamilyFinancialOrPlatformSupport ?? null,
    Array.from(p.milestone).slice(0, 140).join('') + (p.milestone.length > 140 ? '…' : ''),
  ]));
  if (Buffer.byteLength(index) > 990000) throw new Error('Paths index exceeds gateway budget');
  await writeFile(join(root, 'index.json'), index);
  for (let i = 0; i < lives.length; i += 64) {
    await Promise.all(lives.slice(i, i + 64).map(p => {
      if (!/^[\p{L}\p{M}0-9-]+$/u.test(p.id)) throw new Error('Invalid Paths ID');
      return writeFile(join(root, 'life', p.id + '.json'), JSON.stringify(p));
    }));
  }
}
