// ─────────────────────────────────────────────────────────────
// Skills, experience, education, awards, courses, languages, interests.
// Add a new entry by copying an existing one in the same list.
// ─────────────────────────────────────────────────────────────

// Honest labels only. These four are the only levels the site knows how to show.
export const skillLevels = {
  'Use regularly': 'Part of how I build things now',
  'Basic knowledge': 'I know the fundamentals and have used it',
  'Currently learning': "I'm actively working on it",
  Explored: "I've tried it and know what it's for",
};

export const skills = [
  {
    group: 'Building',
    items: [
      { name: 'Roblox Studio', level: 'Use regularly', note: 'GAGNEX, LanternRow, and other experiences', parts: ['Building worlds', 'Game UI', 'Luau scripting'] },
      { name: 'Lua / Luau', level: 'Basic knowledge', note: 'Scripting in Roblox' },
      { name: 'Python', level: 'Basic knowledge', note: 'Stepik “Python Generation”, completed with distinction', parts: ['OOP', 'Functions', 'Data structures'] },
      { name: 'Web development, FastAPI', short: 'FastAPI', level: 'Basic knowledge', note: 'Web basics' },
    ],
  },
  {
    group: 'Designing',
    items: [
      { name: 'Blender', level: 'Use regularly', note: 'Models and snow for LanternRow', parts: ['Modelling', 'Rust and wear', 'Snow as relief'] },
      { name: 'UI / GUI / UX', level: 'Basic knowledge', note: '[[TODO: confirm: did you design the GAGNEX shop interface?]]' },
      { name: 'Figma', level: 'Basic knowledge', note: '' },
    ],
  },
  {
    group: 'Tools & AI',
    items: [
      { name: 'Visual Studio', level: 'Basic knowledge', note: '' },
      { name: 'Claude, ChatGPT', level: 'Explored', note: 'Plus other AI tools and plugins' },
    ],
  },
];

export const experience = [
  {
    world: 'court',
    title: 'Former volleyball coach',
    org: 'GVC, Georgian Volleyball Club',
    place: 'Tbilisi',
    dates: '[[TODO: years]]',
    body: 'Coaching players at the club. [[TODO: which age group or level you coach, and what a session involves]]',
  },
  {
    world: 'community',
    title: 'Community manager',
    org: 'Discord servers, 700+ members',
    place: 'Online',
    dates: '[[TODO: years]]',
    body: 'Ran and managed Discord communities with more than 700 members. [[TODO: what the servers were about, your exact role (owner, admin, moderator), and one thing you set up]]',
  },
  {
    world: 'court',
    title: 'Former player, U18 and U21 national teams',
    org: 'Georgian National Volleyball Team',
    place: 'Georgia',
    dates: '[[TODO: years]]',
    body: 'Played for Georgia at U18 and U21 level. [[TODO: position, events or tournaments you want to mention]]',
  },
];

export const education = [
  {
    school: 'St. George International School',
    place: 'Tbilisi, Georgia',
    dates: 'September 2015 – present',
    note: 'Currently in Grade 12',
  },
];

// Kept as data; on the site they appear as short personal traits in About (see profile.js → traits).
// Put certificate scans or photos in public/images/achievements/ and set `image`.
export const awards = [
  { title: 'Second place, Georgian National Championship', year: '2025', note: '', image: '' },
  { title: 'School Essay Award, “Original Thinker”', year: '', note: '', image: '' },
  { title: 'Participated in the Poland Volleyball Championship, “Kinder Joy”', year: '', note: '', image: '' },
];

// Put certificate files in public/images/certificates/ and set `link` to the file or a verification URL.
export const courses = [
  { title: 'Python Generation: Course for Beginners', provider: 'Stepik', result: 'With distinction', link: '' },
];

export const languages = [
  { name: 'Georgian', level: 'Native / bilingual' },
  { name: 'Russian', level: 'Native / bilingual' },
  { name: 'English', level: 'Conversational' },
];

export const interests = [
  'Maths', 'Software development', 'Game development', '3D modelling', 'UI/UX design',
  'Technology', 'Volleyball', 'Online communities',
];
