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
    url: 'https://david-gagnidze.vercel.app',
    title: 'David Gagnidze, student developer in Tbilisi',
    description:
      'Grade 12 student in Tbilisi building Roblox experiences and 3D environments. Projects, experience, volleyball, and a way to get in touch.',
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

  sections: {
    projects: {
      heading: 'Projects',
      intro: "Things I've built or am building, and what I did on each.",
      next: {
        heading: 'The next one goes here.',
        body: "I've made other Roblox experiences that aren't written up yet. This space is for the next one, or for my first web project.",
      },
    },
    about: { heading: 'About' },
    experience: {
      heading: 'Experience & leadership',
      intro: "Volleyball and online communities: where I've learned to work with other people.",
    },
    skills: {
      heading: 'Skills',
      intro: 'Grouped by what I use them for. The labels are honest: “Explored” means I’ve tried it, not that I’ve mastered it.',
    },
    record: { heading: 'Education & achievements' },
    contact: {
      heading: 'Get in touch',
      intro:
        "A question about a project, feedback, or an idea to work on together. You don't need to say hi first and wait for a reply: put what you need in the first message and I'll answer when I see it.",
      noHello:
        '“Hi, I saw LanternRow, how did you make the snow?” gets a faster, better reply than “Hi, are you there?”',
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
    note: '',
  },

  notFound: {
    heading: 'This window’s dark.',
    body: "The page you wanted isn't here. It may have moved, or the link has a typo. The rest of the building is still lit.",
  },

  profile,
  projects,
  ...record,
};
