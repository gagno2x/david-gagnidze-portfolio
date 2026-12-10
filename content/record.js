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
      { name: 'Python', level: 'Basic knowledge', note: 'Stepik “Python Generation”: beginners and advanced courses, both with distinction; now learning OOP', parts: ['OOP', 'Functions', 'Data structures'] },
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

// Knowledge areas: the middle layer of the skills graph (tool → area → project). Built only from what is
// already above — skill names, their `parts`, and project `categories` / `tools`. Nothing new is claimed here.
//   tools: skill names (as in `skills`)     parts: sub-skill names that belong to this area
//   next:  ids of areas this one leads to   projects: project categories that sit in this area
export const knowledgeAreas = [
  { id: 'programming', label: 'Programming', tools: ['Python', 'Lua / Luau'], parts: ['OOP', 'Functions', 'Data structures'], next: ['backend', 'scripting'] },
  { id: 'backend', label: 'Backend', tools: ['Web development, FastAPI'] },
  { id: 'scripting', label: 'Game scripting', tools: ['Lua / Luau'], parts: ['Luau scripting'], projectTools: ['Luau'] },
  { id: 'gamedev', label: 'Game development', tools: ['Roblox Studio'], parts: ['Building worlds'], projects: ['Game development', 'Interactive experience'] },
  { id: 'modelling', label: '3D modelling', tools: ['Blender'], parts: ['Modelling', 'Rust and wear', 'Snow as relief'], next: ['environment'] },
  { id: 'environment', label: 'Environment design', projects: ['3D environment design'] },
  { id: 'interface', label: 'Interface design', tools: ['UI / GUI / UX', 'Figma'], parts: ['Game UI'], projects: ['UI/UX'] },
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

// Small stat tiles at the top of each Experience panel. Only facts that are already true above.
export const worldFacts = {
  court: [
    { value: 'U18 · U21', label: 'Georgian national teams' },
    { value: 'Poland', label: 'Played at the “Kinder Joy” championship' },
    { value: 'Coach', label: 'GVC, Tbilisi' },
  ],
  community: [
    { value: '700+', label: 'Members on GeoTown' },
    { value: '3', label: 'Communities I run' },
    { value: 'Discord · Roblox', label: 'Where they live' },
  ],
};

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
  // status: 'done' (shows a full ring with `progress`) or 'active' (in progress, no number shown).
  { title: 'Python Generation: Course for Beginners', provider: 'Stepik', result: 'With distinction', short: 'Python Gen · Beginners', status: 'done', progress: 100, link: '' },
  { title: 'Python Generation: Course for Advanced', provider: 'Stepik', result: 'With distinction', short: 'Python Gen · Advanced', status: 'done', progress: 100, link: '' },
  // Exact course name / platform not given yet — add them here when known.
  { title: 'Object-oriented programming (OOP) course', provider: '', result: '', short: 'OOP', status: 'active', link: '' },
];

export const languages = [
  // meter: 1–5 dots, how comfortable I am (5 = native).
  { name: 'Georgian', level: 'Native', meter: 5 },
  { name: 'Russian', level: 'Native', meter: 5 },
  { name: 'English', level: 'Conversational, improving', meter: 3 },
];

// A short line shown under one interest in About (index = position in `interests`).
export const interestNote = { index: 0, text: 'I solve maths problems for fun' };

export const interests = [
  'Maths', 'Software development', 'Game development', '3D modelling', 'UI/UX design',
  'Technology', 'Volleyball', 'Online communities',
];
