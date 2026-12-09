// ─────────────────────────────────────────────────────────────
// Site-wide settings and section copy. This file gathers all content
// so the pages can read it from one place.
// ─────────────────────────────────────────────────────────────

import profile from './profile.js';
import projects from './projects/index.js';
import * as record from './record.js';

export default {
  meta: {
    // Change this to your real address once it's live (e.g. your custom domain).
    url: 'https://davidgagnidze.vercel.app',
    title: 'David Gagnidze, student developer in Tbilisi',
    description:
      'Grade 12 student in Tbilisi. I build Roblox experiences and model 3D environments in Blender. Projects, volleyball, and a way to get in touch.',
    ogImage: '/og-image.png',
    lang: 'en',
    lastUpdated: 'December 2026',
  },

  // Order and labels of the navigation. `id` must match a section id on the home page.
  nav: [
    { id: 'projects', label: 'Projects' },
    { id: 'about', label: 'About' },
    { id: 'experience', label: 'Experience' },
    { id: 'skills', label: 'Skills' },
    { id: 'record', label: 'Education' },
    { id: 'contact', label: 'Contact' },
  ],

  // The three lit windows in the hero illustration (each one is a link).
  heroWindows: [
    { href: '#projects', label: 'Projects' },
    { href: '#experience', label: 'Experience' },
    { href: '#contact', label: 'Contact' },
  ],

  // The hologram hero: hints and the hover/focus label for each lit window.
  hologram: {
    hint: 'Move to tilt. Tap a lit window.',
    hintTouch: 'Tap a window to light it. Lit windows are links.',
    hintReducedMotion: 'Each lit window is a link',
    hintKeyboard: 'Tab through the lit windows',
    windowLabels: {
      projects: 'Projects: the shop and the map',
      experience: 'Experience: court and community',
      contact: 'Contact: say what you need',
    },
  },

  // Headings can be more specific than the nav labels; nav stays plain.
  sections: {
    projects: {
      heading: 'What I build',
      intro: "One shop that's live. One map that isn't yet. Here's what I did on each.",
      next: {
        heading: 'Unlit window, for now.',
        body: "I've made other Roblox experiences that aren't written up yet. This space is for the next one, or for my first web project.",
      },
    },
    about: { heading: 'The short version' },
    experience: {
      heading: 'Off screen',
      intro: 'Volleyball courts and Discord servers. The places I work with other people.',
    },
    skills: {
      heading: 'Tools, honestly labelled',
      intro: 'Grouped by what I use them for. “Explored” means I’ve tried it. Not that I’ve mastered it.',
    },
    record: { heading: 'School & awards' },
    contact: {
      heading: 'Write to me',
      intro:
        "A question, feedback, or an idea to build together. Skip the lone “hi”. Put what you need in the first message and I'll reply when I see it.",
      noHello:
        '“Hi David, how did you make the snow in LanternRow?” gets a faster, better reply than “Hi, are you there?”',
    },
  },

  contact: {
    endpoint: '/api/contact',
    fields: {
      name: { label: 'Your name', placeholder: 'e.g. Nino Beridze', autocomplete: 'name' },
      email: { label: 'Your email', placeholder: 'you@example.com', hint: "I'll only use it to reply.", autocomplete: 'email' },
      subject: { label: "What's it about?", placeholder: 'e.g. Question about the avatar shop', hint: 'A few words is enough.' },
      message: {
        label: 'Message',
        placeholder: "e.g. Hi David, I'm working on a Roblox map too and wanted to ask how you…",
        hint: "Tell me what you're reaching out about: a project, a question, feedback, or a possible collaboration.",
        minLength: 20,
        maxLength: 5000,
      },
    },
    validation: {
      nameMissing: "Add your name so I know who I'm replying to.",
      emailMissing: 'Add your email so I can reply.',
      emailInvalid: "That email doesn't look complete. Check for an @ and a domain, like name@example.com.",
      subjectMissing: 'Add a short subject, even just a few words.',
      messageMissing: 'Write your message.',
      messageTooShort: "Could you add what you're writing about? A sentence or two is plenty.",
      messageTooLong: "That's over 5,000 characters. Could you shorten it a little?",
    },
    buttons: { submit: 'Send message', sending: 'Sending…', mailto: 'Open in my email app' },
    notConnectedNote: "This form isn't connected to email yet. When you press Send, your message will open in your email app instead.",
    states: {
      success: "Message sent. Thanks, I'll reply to {email} when I've read it.",
      error: "Your message didn't send. Try again, or use your email app instead. Your text is still in the form.",
      notConnected: "This form isn't connected to email yet, so it can't send from here. Your message is still in the form: open it in your email app instead.",
      rateLimited: "That's a lot of messages in a short time. Wait a few minutes, or use your email app instead.",
    },
    privacy: 'Your details go only to me and are used only to reply.',
  },

  footer: {
    note: 'You made it to the ground floor.',
  },

  notFound: {
    heading: 'This window’s dark.',
    body: "Nobody lives at this address. The link may be old or mistyped. The rest of the building is lit.",
  },

  profile,
  projects,
  ...record,
};
