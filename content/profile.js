// ─────────────────────────────────────────────────────────────
// Who David is: name, intro, about, contact details, links.
// Edit text freely. Anything written as [[TODO: ...]] shows up on
// the site as a highlighted "still needed" mark until you replace it.
// ─────────────────────────────────────────────────────────────

export default {
  name: 'Davit Gagnidze',
  shortName: 'Davit',
  location: 'Tbilisi, Georgia',
  timeZone: 'Asia/Tbilisi', // used for the small local-time line in the footer
  school: 'Grade 12, St. George International School',

  hero: {
    headline: 'Curiosity, *turned into* projects.', // *…* = the italic phrase
    // Other headlines you can swap in:
    // "Roblox builder. Volleyball coach. Grade 12."
    // "Rust, snow and Y2K outfits."
    // "Right now I'm modelling snow."
    intro:
      "I'm Davit Gagnidze, a Grade 12 student in Tbilisi. This is where I keep the things I make and what I'm learning along the way.",
    // One-line status. Keep it true; change it when the work changes.
    currently: '', // e.g. 'Currently: modelling snow for LanternRow' — leave empty to hide
    primary: { label: 'See my projects', href: '#projects' },
    secondary: { label: 'Write to me', href: '#contact' },
  },

  // Short traits shown in About instead of a list of awards. Keep each one true; `from` says why.
  traits: [
    { label: 'Original thinker', from: 'School essay award, “Original Thinker”' },
    { label: 'Competitive', from: 'Second place, Georgian National Championship, 2025' },
    { label: 'Played abroad', from: 'Poland Volleyball Championship, “Kinder Joy”' },
  ],

  // The large quote at the top of About.
  aboutPull: 'I started building in Roblox Studio. It taught me three things at once.',
  about: [
    "Scripting in Lua, laying out a UI someone else has to understand, and making 3D spaces feel like real places. That last one pulled me into Blender. I'm in Grade 12 at St. George International School in Tbilisi. I've also finished the beginner Python course with distinction and then the advanced one, I'm now learning OOP, and I've started on web basics with FastAPI.",
    "Off screen, I used to play volleyball for Georgia's U18 and U21 national teams and later coached at a club in Tbilisi. I've also run Discord communities of more than 700 members.",
  ],

  // Contact routes shown on the public site.
  email: 'davit.gagnidze@sgschool.ge',
  showEmailPublicly: true, // set to false to hide the address (the form and mailto still work)
  // The phone number is intentionally NOT stored here, so it can never be published by accident.

  // Links appear on the site only once href is a real URL (starts with https://).
  // `kind` picks the small line icon; `handle` is the text shown under the name.
  socials: [
    { label: 'Telegram', kind: 'telegram', handle: '@GAGNO0', href: 'https://t.me/GAGNO0' },
    { label: 'Discord', kind: 'discord', handle: 'Message me', href: 'https://discord.com/users/1400071846111740054' },
    { label: 'Roblox', kind: 'roblox', handle: 'gagno0', href: 'https://www.roblox.com/share?code=a54e0b3970089a4d9da7e2498249c71e&type=Profile&source=ProfileShare' },
    { label: 'GitHub', kind: 'github', handle: 'gagno2x', href: '' }, // e.g. https://github.com/gagno2x (empty until there are public projects)
    { label: 'LinkedIn', kind: 'linkedin', handle: '', href: '' },
  ],

  // Communities I run or am part of. Shown as cards in Experience and Contact.
  // `kind` = platform (small corner badge), `badge` = drawn mark used if there is no `image`,
  // `image` = the community's real avatar (public/images/communities/).
  // Member counts are left out on purpose: they change, and the links show the live number.
  communities: [
    { name: 'GagneXx', platform: 'Roblox community', kind: 'roblox', badge: 'gagnex', image: '/images/communities/gagnexx.jpg', href: 'https://www.roblox.com/share/g/344430679', note: 'My group: I own and run it (on Roblox I am gagno0).' },
    { name: 'GagneXx', platform: 'Discord server', kind: 'discord', badge: 'gagnex', image: '/images/communities/gagnexx-discord.jpg', href: 'https://discord.gg/xHDt34dDv', note: '' },
    { name: 'GeoTown', platform: 'Discord server, Minecraft', kind: 'discord', badge: 'geotown', image: '/images/communities/geotown.jpg', href: 'https://discord.gg/uqaBqMBUj', note: 'A Minecraft survival multiplayer community with 700+ members.' },
  ],


  // Optional downloadable CV. Put the PDF in public/docs/ and set the path, e.g. '/docs/Davit-Gagnidze-CV.pdf'.
  cv: '',
};
