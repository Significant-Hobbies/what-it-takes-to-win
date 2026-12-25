import { profileFigure } from "../lib/profile-figure.mjs";
import { portraits } from "./portraits.mjs";
import { featuredPaths } from "./documentary.mjs";
import people from "./people.json";

const selections = [
  {
    id: "viswanathan-anand", art: "chess", field: "Chess",
    hook: "Nine games. Nine wins.", question: "Who taught him the first move?",
    opening: "India’s first grandmaster learned at home.",
    stages: [
      ["Age six", "A chessboard at home.", "His mother was a chess enthusiast. She taught him the game."],
      ["1983", "A perfect tournament.", "He won all nine games in the national sub-junior championship."],
      ["1988", "A first for India.", "He became a grandmaster at eighteen, twelve years after his first lessons."],
    ],
    reflection: "The title was a first for a country. The first lesson was a game between two people.",
  },
  {
    id: "malala-yousafzai", art: "education", field: "Education",
    hook: "A diary under another name.", question: "What did it take to go to school?",
    opening: "Before the world knew her name, readers knew her as Gul Makai.",
    stages: [
      ["2009", "An anonymous voice.", "Her father ran a school in Mingora. At eleven she began writing for BBC Urdu about living under Taliban rule in the Swat Valley."],
      ["2013", "A public voice.", "After surviving an attack on her school bus the previous year, she addressed the United Nations on her sixteenth birthday."],
      ["2014", "A shared prize.", "She shared the Nobel Peace Prize with Kailash Satyarthi for their work on children’s rights."],
    ],
    reflection: "An age beside a prize tells you very little about what it cost someone to keep speaking.",
  },
  {
    id: "usain-bolt", art: "sprint", field: "Athletics",
    hook: "Gold on home ground.", question: "Where did the fastest boy in school go next?",
    opening: "Six years separated the junior podium in Kingston from the Olympic track in Beijing.",
    stages: [
      ["School", "A coach saw a sprinter.", "At William Knibb Memorial High School, Pablo McNeil coached him. His first high school medal came in 2001."],
      ["2002", "A home crowd.", "At fifteen he won the 200 metres at the World Junior Championships in Kingston, Jamaica."],
      ["2008", "Two world records.", "In Beijing he won the Olympic 100 and 200 metres, setting world records in both."],
    ],
    reflection: "You can watch the whole race in seconds. When did you start the clock?",
  },
  {
    id: "taylor-swift", art: "music", field: "Songwriting",
    hook: "A family moved for a song.", question: "What changed when the industry was close by?",
    opening: "Before the first record came a change of address.",
    stages: [
      ["Childhood", "Writing and pitching.", "She wrote songs and brought her music to people in the country music business. Her family moved closer to Nashville."],
      ["2005", "An early commitment.", "She signed with Big Machine Records, a new label."],
      ["2006", "A first album.", "Her self-titled debut reached an audience beyond the rooms where she had played those songs."],
    ],
    reflection: "Writing a song and getting it heard are different problems. A family move changed the second one.",
  },
  {
    id: "sachin-tendulkar", art: "cricket", field: "Cricket",
    hook: "A brother’s introduction.", question: "Who knew which coach to ask?",
    opening: "At eleven, a trip to Shivaji Park changed his daily routine.",
    stages: [
      ["Mumbai", "An introduction.", "His older brother Ajit took him to Ramakant Achrekar. The coach helped him move to a school known for cricket and put daily practice within reach."],
      ["1989", "A Test debut.", "At sixteen he played for India against Pakistan in Karachi."],
      ["1990", "Still at the crease.", "At Old Trafford he finished on 119 not out against England, his first Test century."],
    ],
    reflection: "A scorecard has room for every run. Where would you put the brother who took him to the park?",
  },
  {
    id: "lewis-hamilton", art: "racing", field: "Motor racing",
    hook: "A second-hand kart.", question: "What does it take to reach the starting grid?",
    opening: "His first racing machine was a used go-kart his father bought him.",
    stages: [
      ["1993", "A way onto the track.", "He started karting at eight. His father’s purchase made the first races possible."],
      ["1995", "A national title.", "At ten he won the British Kart Championship."],
      ["1998", "A team behind him.", "He joined the McLaren driver development programme, gaining backing for the next stage of his career."],
    ],
    reflection: "Before you can compare lap times, someone has to find a way onto the track.",
  },
];

const archiveStories = selections.map(({ stages, ...story }) => {
  const record = people.find(person => person.person_id === story.id);
  if (!record) throw new Error(`Missing archive profile: ${story.id}`);
  return {
    ...story, name: record.name,
    source: record.primary_source_url, sourceLabel: "Biographical reference",
    steps: stages.map(([when, title, text]) => ({ when, title, text })),
  };
});

const figures = [
  { id: "serena-williams", art: "tennis", hook: "A champion at seventeen.", question: "How many years fit inside a teenage win?" },
  { id: "bonnie-tyler", art: "singer", hook: "A scout walked into a club.", question: "Who else was singing that night?" },
  { id: "bill-gates", art: "computing", hook: "A computer at thirteen.", question: "Who paid for those first hours?" },
];
export const stories = [
  ...portraits,
  ...figures.map(figure => {
    const path = featuredPaths.find(item => item.id === figure.id);
    if (!path) throw new Error(`Missing featured path: ${figure.id}`);
    return { ...path, ...figure };
  }),
  ...archiveStories,
];

const artwork = new Map(stories.map(story => [story.id, story.art]));

export function collectionArt(person: { person_id: string; category: string; milestone_by_age_26: string; cohort_group: string }) {
  return artwork.get(person.person_id) ?? `figures/${profileFigure(person)}`;
}
