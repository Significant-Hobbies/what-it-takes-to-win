export const portraits = [
  {
    id: "patti-tani", name: "Patti Tani", art: "artist", field: "Design engineering",
    hook: "One week of React.", question: "What had she learned before that week began?",
    opening: "Three team prizes. One week with a new tool.",
    steps: [
      { when: "Before React", title: "A monster wouldn’t flash.", text: "She wanted an enemy in her game to flash white when a player hit it. Changing its colour did nothing. She learned how to work with shaders to make a fraction of a second look right." },
      { when: "January 2024", title: "Four people built StudyScout.", text: "At nwHacks, she designed and built the interface for finding a study space. Her teammates handled the sensors, the map and the data. Together they won three sponsor prizes." },
      { when: "HopperHacks", title: "A different role on a team of two.", text: "Tani designed and pitched Reverie and made the video. Her teammate Jasmine wrote the application. They won a wellness prize." },
      { when: "August 2024", title: "The work after launch.", text: "Firezone shipped her landing page. When the animated row of logos spilled past its edges, she went back and fixed it." },
    ],
    reflection: "I was counting from her first week of React. I’d left out the game, the stubborn monster and the three other people in the room.",
    source: "https://devpost.com/software/studyscout", sourceLabel: "StudyScout team account", aliases: ["Patricia Tani", "Patticatti"],
    sources: [
      ["Black Forest Cafe development diary", "https://patticatti.github.io/projects/blackforest.html"],
      ["Reverie team account", "https://devpost.com/software/reverie-zy25ls"],
      ["Firezone landing page", "https://github.com/firezone/firezone/pull/6178"],
      ["Logo animation", "https://github.com/firezone/firezone/pull/6309"],
      ["Overflow fix", "https://github.com/firezone/firezone/pull/6570"],
      ["Portfolio", "https://patticatti.vercel.app/"],
    ],
  },
  {
    id: "ananya-birla", name: "Ananya Birla", art: "ledger", field: "Microfinance & music",
    hook: "A salon needed ₹10,000.", question: "Who backed the woman lending the money?",
    opening: "She started a lending company at seventeen. Her first customer ran a beauty salon.",
    steps: [
      { when: "The starting money", title: "₹5 crore from her father.", text: "Kumar Mangalam Birla provided the seed capital for Svatantra Microfin. Ananya remembers the business growing slowly at first." },
      { when: "The first loan", title: "Sanjana wanted better equipment.", text: "Sanjana Bonde borrowed ₹10,000 for her salon in Maharashtra. As demand grew, she hired three women." },
      { when: "November 2023", title: "Svatantra acquired Chaitanya.", text: "The two lenders together would serve 3.6 million customers." },
      { when: "May 2024", title: "One career came off the calendar.", text: "For years Birla recorded and performed pop music alongside her business. She announced she was stepping away from music because she could no longer give both careers the time they needed." },
    ],
    reflection: "A biography keeps every career. A Tuesday only has room for so much.",
    source: "https://www.adityabirla.com/media/stories/for-these-young-moguls-crown-can-wait/", sourceLabel: "The Economic Times interview", aliases: ["Svatantra Microfin"],
    sources: [
      ["Forbes · Chaitanya acquisition", "https://www.forbes.com/sites/anuraghunathan/2023/11/29/microfinance-company-of-billionaire-kumar-birlas-daughter-is-now-indias-second-largest-after-acquisition/"],
      ["Moneycontrol · Music announcement", "https://www.moneycontrol.com/news/trends/ananya-birla-says-she-will-focus-on-business-not-music-hardest-decision-12716061.html"],
    ],
  },
];

// Standalone profiles have no inferred scores or outcome tiers.
export const portraitEntries = portraits.map(({ id, name, field, opening, aliases, art }) => ({
  person_id: id, name, art, category: field, milestone_by_age_26: opening,
  early_history_summary: aliases.join(" "),
}));
