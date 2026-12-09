// One file per project. To add a project, copy content/projects/_template.js,
// fill it in, and add it to the list in content/projects/index.js.
// Images go in public/images/projects/<slug>/ (see README).

export default {
  slug: 'gagnex-avatar-shop', // used in the URL: /projects/gagnex-avatar-shop
  title: 'GAGNEX | AVATAR SHOP',
  categories: ['Interactive experience', 'UI/UX'],
  status: 'live', // 'live' | 'in-progress' | 'paused' | 'planned'
  date: '[[TODO: month and year you published it]]',
  platforms: ['PC', 'Mobile', 'Tablet'],
  featured: true,

  summary:
    'A live avatar shop in Roblox. Players browse aesthetic, Y2K and preppy outfits, and what they buy goes to their Roblox inventory.',

  overview: [
    'GAGNEX is a shop, not a game. Players browse outfits and accessories in three styles: aesthetic, Y2K and preppy. What they buy goes into their Roblox inventory. It runs on PC, mobile and tablet.',
    '[[TODO: one or two sentences on why you made it: to learn the catalog and purchase system, to earn Robux, or because you like avatar styling?]]',
  ],

  role:
    'I made this experience. [[TODO: confirm your role. Solo developer? What did you build: shop UI, purchase flow, catalog, the building? Did anyone help with models, outfits or testing?]]',

  tools: ['Roblox Studio', 'Luau'],

  // Decisions are hidden on the public site until both title and body are real.
  decisions: [
    {
      title: '[[TODO: a decision you made, e.g. how the catalogue is organised]]',
      body: '[[TODO: why you made it]]',
    },
    {
      title: '[[TODO: something you did so the shop works on phones and tablets]]',
      body: '[[TODO: what you changed and why]]',
    },
  ],

  challenges:
    '[[TODO: the hardest part, in your words, and how you approached it. Things to think about (not to copy): purchase prompts, readable UI on phones, organising many catalogue items, performance with many accessories loaded.]]',

  learned: [
    '[[TODO: 2–3 specific things you learned, e.g. how Roblox purchase prompts work, designing UI for touch first, testing on a real phone. Keep only what is true.]]',
  ],

  links: [
    {
      type: 'Play on Roblox',
      href: 'https://www.roblox.com/share?code=8fc84501353192469c2f95857f7bf45d&type=ExperienceDetails&stamp=1796728125988',
    },
  ],

  // Screenshots: put files in public/images/projects/gagnex-avatar-shop/ and list them here.
  // Leave src empty to show a placeholder frame.
  // Game thumbnail straight from Roblox. If Roblox ever moves the image, the 3D model shows instead.
  // For a permanent copy: save the image to public/images/projects/gagnex-avatar-shop/ and point src there.
  cover: { src: 'https://tr.rbxcdn.com/180DAY-7950a66c896356abf820f9e8717bc1d8/500/280/GameIcon12/Jpeg/noFilter', alt: 'GAGNEX | AVATAR SHOP game thumbnail on Roblox', caption: 'Game thumbnail on Roblox', fallbackModel: true },
  gallery: [
    // { src: '/images/projects/gagnex-avatar-shop/catalog.webp', alt: 'Catalog screen on a phone', caption: 'Catalog on mobile' },
  ],
};
