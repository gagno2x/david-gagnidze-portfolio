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
    headline: 'I learn by building things.',
    // Other headlines you can swap in: "Curiosity, turned into projects."
    // "Student in Tbilisi. Building games, worlds, and small tools."
    intro:
      "I'm David Gagnidze, a student from Tbilisi. Most of what I build right now lives in Roblox Studio: an avatar shop that's live, and a winter map I'm modelling in Blender. Away from the screen, I coach volleyball and used to play for Georgia's youth national teams.",
    primary: { label: 'See my projects', href: '#projects' },
    secondary: { label: 'Write to me', href: '#contact' },
  },

  about: [
    "I'm in Grade 12 at St. George International School in Tbilisi. I got into building through Roblox Studio, which turned out to be a good place to learn several things at once: scripting in Lua, laying out a UI someone else has to understand, and making 3D spaces that feel like real places. That last part pulled me into Blender. I've also taken a beginner Python course and started on web basics with FastAPI.",
    "Away from the computer, I played volleyball for Georgia's U18 and U21 national teams and now coach at a club in Tbilisi. I've also run Discord communities with more than 700 members.",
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
