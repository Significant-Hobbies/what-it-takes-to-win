function escapeHtml(value: unknown) {
  const entities: Record<string, string> = { "&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;" };
  return String(value).replace(/[&<>"']/g, (character) => entities[character]);
}

export function storyLine(p: {
  person_id: string;
  name: string;
  art: string;
  category?: string;
  age_at_milestone?: number;
  milestone_by_age_26?: string;
  early_history_summary?: string;
}) {
  const href = "/person/" + encodeURIComponent(p.person_id) + "/";
  return `
    <a class="story-line" href="${href}">
      <img src="/collection/${escapeHtml(p.art)}.webp" width="88" height="132" loading="lazy" alt="" />
      <div><strong>${escapeHtml(p.name)}</strong><small>${escapeHtml(p.category || "")}${p.age_at_milestone == null ? "" : " · Age " + escapeHtml(p.age_at_milestone)}</small></div>
      <span>${escapeHtml(p.milestone_by_age_26 || p.early_history_summary || "")}</span>
      <i aria-hidden="true">→</i>
    </a>
  `;
}
