import { collectionArt } from "../../data/collection";
import people from "../../data/people.json";

// Astro emits this once at build time. Charts still use the complete people.json.
export function GET() {
  return Response.json(people.map((person) => ({
    person_id: person.person_id,
    name: person.name,
    art: collectionArt(person),
    category: person.category,
    cohort_group: person.cohort_group,
    success_tier: person.success_tier,
    age_at_milestone: person.age_at_milestone,
    milestone_by_age_26: person.milestone_by_age_26,
    early_history_summary: person.early_history_summary,
    personal_endowment_score: person.personal_endowment_score,
    inherited_leverage_score: person.inherited_leverage_score,
    catalytic_ecosystem_score: person.catalytic_ecosystem_score,
  })));
}
