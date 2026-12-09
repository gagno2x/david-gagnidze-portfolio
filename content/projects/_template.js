// TEMPLATE — copy this file to content/projects/<your-slug>.js, fill it in,
// then add it to content/projects/index.js. Delete any field you don't need
// (only slug, title, status and summary are required).

export default {
  slug: 'my-new-project',          // lowercase-with-dashes, becomes /projects/my-new-project
  title: 'My New Project',
  categories: ['Web development'], // e.g. Game development, Interactive experience, 3D environment design, Gameplay systems, UI/UX, Web development
  status: 'in-progress',           // 'live' | 'in-progress' | 'paused' | 'planned'
  date: 'March 2027',
  platforms: [],
  featured: false,                 // true = shown large at the top of Projects

  summary: 'One sentence: what it is and who it is for.',
  overview: ['A short paragraph explaining the project.'],
  role: 'What I did, and who else helped.',
  tools: ['Python', 'FastAPI'],
  decisions: [{ title: 'A decision I made', body: 'Why I made it.' }],
  challenges: 'The hardest part and how I approached it.',
  learned: ['Something specific I learned.'],

  links: [
    // { type: 'Live site', href: 'https://...' },
    // { type: 'Source', href: 'https://github.com/...' },
  ],

  cover: { src: '', alt: 'Describe the screenshot', caption: '' },
  gallery: [],
};
