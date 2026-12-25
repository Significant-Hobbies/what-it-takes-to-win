import people from "../../data/people.json";
import { collectionArt, stories } from "../../data/collection";

const featured = new Set(stories.map(story => story.id));

function teaser(person: typeof people[number]) {
  const { name, age_at_milestone: age, milestone_by_age_26: milestone } = person;
  const event = person.trajectory.find(step => step.age === age);
  const clause = milestone.split(/; |, (?:and |a |which |where |becoming )/)[0];
  const earlier = person.trajectory.filter(step => step.age && step.age < age).reverse();
  const candidates = [milestone, event?.title, clause, ...earlier.map(step => step.title)];
  return candidates.find(text => text && text.length >= 12 && text.length <= 76
    && text.includes("(") === text.includes(")")
    && !text.toLowerCase().includes(name.toLowerCase())) ?? `A turning point at ${age}.`;
}

export function GET() {
  return Response.json([
    ...stories.map(({ id, art, field, hook, question }) => ({ id, art, field, hook, question })),
    ...people.filter(p => !featured.has(p.person_id)).map(p => ({
      id: p.person_id, art: collectionArt(p),
      field: p.category, hook: teaser(p),
    })),
  ]);
}
