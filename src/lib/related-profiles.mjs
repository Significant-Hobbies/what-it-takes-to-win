// Rotate equal-age ties from the current slug so every page doesn't link to the same few names.
function comparePeers(person, a, b) {
  const gap = (peer) => Math.abs(peer.age_at_milestone - person.age_at_milestone);
  const wraps = (peer) => Number(peer.person_id < person.person_id);
  return gap(a) - gap(b) || wraps(a) - wraps(b) || (a.person_id < b.person_id ? -1 : a.person_id > b.person_id ? 1 : 0);
}

export function relatedProfiles(person, people) {
  const peers = people
    .filter((peer) => peer.person_id !== person.person_id && peer.normalized_primary_engine === person.normalized_primary_engine)
    .sort((a, b) => comparePeers(person, a, b));

  // "Other" isn't a field. Prefer close ages there and whenever the field is sparse.
  const sameField = person.category === "Other" ? [] : peers.filter((peer) => peer.category === person.category).slice(0, 5);
  const contrast = peers.find((peer) => peer.category !== person.category);
  const picks = new Set(sameField);
  if (contrast) picks.add(contrast);
  for (const peer of peers) {
    if (picks.size === 6) break;
    picks.add(peer);
  }
  return [...picks];
}
