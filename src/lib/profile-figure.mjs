const fields = new Map(Object.entries({
  "Founder/Entrepreneur": "business",
  "Software/Tech": "software",
  "Science/Research": "science",
  Chess: "chess",
  Soccer: "soccer",
  Tennis: "tennis",
  Motorsport: "racing",
  Basketball: "basketball",
  Cycling: "cycling",
  Gymnastics: "gymnastics",
  Writing: "book",
  Hockey: "hockey",
  Fencing: "fencing",
  Handball: "handball",
}));

// Prefer the milestone over background details, which can describe relatives.
const sports = [
  [/\b(cricket(er)?|ipl|wickets?|batsman|odi)\b/i, "cricket"],
  [/\b(boxing|boxer|ufc|mma)\b/i, "boxing"],
  [/\b(sprinter|sprinting|marathon|hurdles|distance runner)\b/i, "running"],
];

const music = [
  [/\b(guitar(ist)?)\b/i, "guitar"],
  [/\b(singer|sang|vocalist|rapper|albums?|grammy|songwriter|billboard)\b/i, "singer"],
];

const clues = [
  ...music,
  [/\b(photography|photographer)\b/i, "camera"],
  [/\b(director of photography|filmmaker|cinematographer|directed)\b/i, "film"],
  [/\b(actor|actress|acting|cinema|film debut|oscar|bollywood)\b/i, "cinema"],
  [/\b(esports|hltv|counter-strike|gamer|gaming|fortnite|dota|starcraft|league of legends)\b/i, "gaming"],
  [/\b(podcast(er)?|broadcaster|radio host|dj)\b/i, "audio"],
  [/\b(novel(ist)?|author|poet|writer|book)\b/i, "book"],
  [/\b(painter|illustrator|artist|designer)\b/i, "art"],
  [/\b(software|programmer|coding|deep[- ]learning|neural networks?|computer science)\b/i, "software"],
  [/\b(engineer(ing)?|inventor|robotics)\b/i, "engineering"],
  [/\b(physicist|chemist|biologist|scientist|researcher|physics|chemistry|biology)\b/i, "science"],
  [/\b(founder|founded|ceo|entrepreneur)\b/i, "business"],
];

function figureOptions(category, cohort) {
  if (category === "Music") return [music, "audio"];
  if (category === "Content/Esports") return [clues, "camera"];
  if (category === "Other Sports" || cohort === "Athletes") return [sports, "sport"];
  if (category === "Art/Design") return [music, "art"];
  return [clues, "neutral"];
}

export function profileFigure({ category, milestone_by_age_26, current_position = "", cohort_group }) {
  if (category === "Tennis" && /table tennis/i.test(milestone_by_age_26)) return "sport";
  if (fields.has(category)) return fields.get(category);
  const [rules, fallback] = figureOptions(category, cohort_group);
  const match = rules.find(([pattern]) => pattern.test(milestone_by_age_26))
    ?? rules.find(([pattern]) => pattern.test(current_position));
  return match?.[1] ?? fallback;
}
