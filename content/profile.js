// ─────────────────────────────────────────────────────────────
// Who David is: name, intro, about, contact details, links.
// Edit text freely. Anything written as [[TODO: ...]] shows up on
// the site as a highlighted "still needed" mark until you replace it.
// ─────────────────────────────────────────────────────────────

export default {
  name: 'David Gagnidze',
  shortName: 'David',
  location: 'Tbilisi, Georgia',
  timeZone: 'Asia/Tbilisi', // used for the small local-time line in the footer
  school: 'Grade 12, St. George International School',

  hero: {
    headline: "I build places for other people's avatars.",
    // Other headlines you can swap in:
    // "Roblox builder. Volleyball coach. Grade 12."
    // "Rust, snow and Y2K outfits."
    // "Right now I'm modelling snow."
    intro:
      "I'm David Gagnidze. I build in Roblox Studio: a live avatar shop, and a 1990s winter courtyard I'm modelling in Blender. Off screen, I coach volleyball.",
    // One-line status. Keep it true; change it when the work changes.
    currently: 'Currently: modelling snow for LanternRow',
    primary: { label: 'See my projects', href: '#projects' },
    secondary: { label: 'Write to me', href: '#contact' },
  },

  // The large quote at the top of About.
  aboutPull: 'I started building in Roblox Studio. It taught me three things at once.',
  about: [
    "Scripting in Lua, laying out a UI someone else has to understand, and making 3D spaces feel like real places. That last one pulled me into Blender. I'm in Grade 12 at St. George International School in Tbilisi. I've also finished a beginner Python course with distinction and started on web basics with FastAPI.",
    "Off screen, I played volleyball for Georgia's U18 and U21 national teams. Now I coach at a club in Tbilisi. I've also run Discord communities of more than 700 members.",
  ],

  // Contact routes shown on the public site.
  email: 'davit.gagnidze@sgschool.ge',
  showEmailPublicly: true, // set to false to hide the address (the form and mailto still work)
  // The phone number is intentionally NOT stored here, so it can never be published by accident.

  // Links appear on the site only once href is a real URL (starts with https://).
  socials: [
    { label: 'GitHub', href: '' },   // e.g. https://github.com/your-name
    { label: 'LinkedIn', href: '' }, // e.g. https://www.linkedin.com/in/your-name
  ],

  // Optional downloadable CV. Put the PDF in public/docs/ and set the path, e.g. '/docs/David-Gagnidze-CV.pdf'.
  cv: '',
};
