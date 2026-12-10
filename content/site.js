// ─────────────────────────────────────────────────────────────
// Site-wide settings and section copy. This file gathers all content
// so the pages can read it from one place.
// ─────────────────────────────────────────────────────────────

import profile from './profile.js';
import projects from './projects/index.js';
import * as record from './record.js';
import websites from './websites.js';

export default {
  meta: {
    // Change this to your real address once it's live (e.g. your custom domain).
    url: 'https://davitgagnidze.vercel.app',
    title: 'Davit Gagnidze, student developer in Tbilisi',
    description:
      'Grade 12 student in Tbilisi. I build Roblox experiences and model 3D environments in Blender. Projects, volleyball, and a way to get in touch.',
    ogImage: '/og-davit-v2.png', // new file name = apps that cached the old preview fetch this one
    lang: 'en',
    lastUpdated: 'December 2026',
  },

  // Order and labels of the navigation. `id` must match a section id on the home page.
  nav: [
    { id: 'projects', label: 'Projects' },
    { id: 'about', label: 'About' },
    { id: 'experience', label: 'Experience' },
    { id: 'skills', label: 'Skills' },
    { id: 'contact', label: 'Contact' },
  ],

  // The hero building is a map of the site: one floor per section, top to bottom.
  // Each lit window on the right is a link to that section.
  heroWindows: [
    { href: '#projects', label: 'Projects' },
    { href: '#about', label: 'About' },
    { href: '#experience', label: 'Experience' },
    { href: '#skills', label: 'Skills' },
    { href: '#contact', label: 'Contact' },
  ],

  // Hints under the hero tree and the short preview shown next to each lit node.
  hologram: {
    hint: 'A map of this page: one branch per section. Drag to turn it, choose a light.',
    hintTouch: 'A map of this page: one branch per section. Swipe to turn it, tap a light.',
    hintReducedMotion: 'A map of this page: each lit branch is a section.',
    windowLabels: {
      projects: 'Projects: what I make',
      about: 'About: who I am',
      experience: 'Experience: off screen',
      skills: 'Skills: tools and how they connect',
      contact: 'Contact: say what you need',
    },
  },

  // Interface text (buttons, labels). Translations live in content/locales/ru.js.
  ui: {
    skip: 'Skip to content',
    menu: 'Menu',
    close: 'Close',
    mainNav: 'Main',
    sectionsNav: 'Sections',
    home: 'home',
    rightNow: 'Right now',
    readCase: 'Read case study',
    // Websites folder in Projects
    sitesFolder: 'Websites', sitesPath: 'gagno2x / sites', sitesHint: 'Open the folder', sitesClose: 'Close the folder',
    sitesOpen: 'Open site', sitesCode: 'Code', sitesShot: 'Screenshot of the site', sitesNote: 'Sites I built and published from my GitHub.',
    specKind: 'What it is',
    specPlatforms: 'Runs on',
    specTools: 'Built with',
    dragModel: 'Interactive model · drag to turn',
    timelineLabel: 'Experience timeline',
    nextProject: 'Next project',
    communities: 'Communities',
    worlds: {
      court: 'On the court', community: 'In communities', courtTag: 'Past', communityTag: 'Online',
      courtLede: 'Training, team play and competition, first as a player, then as a coach.',
      communityLede: 'Running a Roblox group and Discord servers for other people.',
    },
    levelsTitle: 'How to read the levels',
    levels: { Explored: 'Explored', 'Currently learning': 'Currently learning', 'Basic knowledge': 'Basic knowledge', 'Use regularly': 'Use regularly' },
    status: { live: 'Live', 'in-progress': 'In development', paused: 'Paused', planned: 'Planned' },
    factSchool: 'School',
    factLanguages: 'Languages',
    factAchievements: 'Achievements',
    factCourses: 'Courses',
    courseDone: 'Completed',
    courseNow: 'now', courseBuild: 'building', // course path: label on the current step, and its live line
    courseActive: 'In progress',
    aboutTraits: 'Three things about me',
    courseCode: 'class Davit(Student): ...  # learning OOP',  // typed on the current course card (code, same in every language)
    langMeter: 'of 5',
    factInterests: 'Interests',
    downloadCv: 'Download my CV (PDF)',
    copyEmail: 'Copy email address',
    copied: 'Copied',
    copiedEmail: 'Email copied',
    cursorDrag: 'drag',
    selected: 'Selected, copy it',
    backToTop: 'Back to top',
    lastUpdated: 'Last updated',
    localTime: 'Tbilisi',
    theme: { toDark: 'Switch to dark theme', toLight: 'Switch to light theme' },
    language: { label: 'Language', current: 'EN', other: 'RU', otherName: 'Русский' },
    case: {
      allProjects: 'All projects', status: 'Status', when: 'When', type: 'Type', tools: 'Tools', runsOn: 'Runs on', links: 'Links',
      overview: 'Overview', role: 'What I did', decisions: 'Decisions', challenges: 'What was hard', learned: 'What I learned',
      gallery: 'More screenshots', onThisPage: 'On this page', previous: 'Previous project', next: 'Next project',
      questions: 'Questions about this?', writeToMe: 'Write to me',
      prevImage: 'Previous image', nextImage: 'Next image', galleryRole: 'gallery',
    },
    notFound: { code: '404', home: 'Go to the homepage', projects: 'See my projects', title: 'Page not found' },
    graph: {
      legendPart: 'Sub-skill',
      legendBranch: 'Opens and closes',
      kindPart: 'Sub-skill',
      interests: 'Interests',
      toggleOpen: 'Click to open',
      toggleClose: 'Click to close',
      tapOpen: 'Tap to open',
      tapClose: 'Tap to close',
      toggleKey: 'Press Enter or Space to open or close.',
      opened: 'opened',
      closed: 'closed',
      items: { one: '{n} item', other: '{n} items' },
      close: 'Close',
      usedIn: 'Used in',
      learnedIn: 'Learned in',
      partOf: 'Part of',
      includes: 'Includes',
      noProjects: 'Not linked to a project yet.',
      listIntro: 'The same map as text: each area of knowledge, the tools in it and where they lead.',
      enter: 'Open full screen',
      exit: 'Close full screen',
      escHint: 'Esc to close',
      legendArea: 'Area',
      kindArea: 'Area of knowledge',
      search: 'Find a skill, area or project',
      searchLabel: 'Search the graph',
      noResults: 'Nothing found',
      filters: 'Show',
      filterTools: 'Tools',
      filterAreas: 'Areas',
      filterProjects: 'Projects',
      filterCourses: 'Courses',
      filterInterests: 'Interests',
      zoomIn: 'Zoom in',
      zoomOut: 'Zoom out',
      related: 'Related',
      leadsTo: 'Leads to',
      tools: 'Tools',
      areas: 'Areas',
      openCase: 'Open the case study',
      caption: 'Everything I work with, and where it leads. Tools feed areas of knowledge, areas lead to the projects where I used them. Bigger dots are tools I use more. Pick any dot, or search, to trace its whole path.',
      hint: 'Hover or click a dot to trace its path. Ringed dots open and close. Drag to move; click the graph, then scroll to zoom.',
      hintTouch: 'Tap a dot to trace its path. Ringed dots open and close. Drag to move, pinch to zoom.',
    },
    required: '(required)',
    noscriptForm: 'Without JavaScript, pressing Send opens your email app with the message.',
    trapLabel: 'Leave this field empty',
    breadcrumb: 'Breadcrumb',
    moreProjects: 'More projects',
    jumpTo: 'Jump to a section',
    ogAlt: 'student developer from',
  },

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
      intro: 'Volleyball and online communities: where I learned to work with other people.',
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
        '“Hi Davit, how did you make the snow in LanternRow?” gets a faster, better reply than “Hi, are you there?”',
    },
  },

  contact: {
    endpoint: '/api/contact',
    windowTitle: 'New message',
    to: 'To',
    toValue: 'Davit Gagnidze',
    fields: {
      name: { label: 'From', hint: 'Your name', placeholder: 'Your name, e.g. Nino Beridze', autocomplete: 'name' },
      via: { label: 'Reply via', legend: 'How should I reply?', email: 'Email', telegram: 'Telegram' },
      contact: {
        email: { label: 'Your email', placeholder: 'you@example.com' },
        telegram: { label: 'Your Telegram username', placeholder: '@username' },
        noscript: { label: 'Your email or Telegram @username', placeholder: 'you@example.com or @username' },
      },
      subject: { label: 'About', hint: 'What it’s about', placeholder: 'e.g. Question about the avatar shop' },
      message: {
        label: 'Message',
        placeholder: "Hi Davit, I'm working on a Roblox map too and wanted to ask how you…",
        minLength: 15,
        maxLength: 5000,
      },
      counter: '{n} / 5000',
    },
    check: {
      title: 'No-Hello check',
      meter: '{n} of 4 checks passed',
      items: {
        who: { label: 'Says who you are', missing: 'Add your name in “From”.' },
        about: {
          label: 'Says what it’s about',
          missing: 'Add a few words in “About”.',
          greeting: '“About” is only a greeting. Say what the message is about.',
          topic: 'Topic from your message: “{topic}”',
        },
        ask: {
          label: 'Has the actual question or request',
          missing: 'Write what you need, a sentence or two.',
          short: 'A little more, please: a sentence or two about what you need.',
          greeting: 'So far it’s only a greeting. Keep the hello and add your question.',
          long: "That's over 5,000 characters. Could you shorten it a little?",
        },
        reply: {
          label: 'Leaves a way to reply',
          missingEmail: 'Add your email so I can reply.',
          missingTelegram: 'Add your Telegram @username so I can reply.',
          invalidEmail: 'Check the email: it needs an @ and a domain, like name@example.com.',
          invalidTelegram: 'Telegram usernames are 5–32 Latin letters, digits or _, like @nino_b.',
          looksLikeTelegram: 'That looks like a Telegram username. Switch “Reply via” to Telegram?',
          looksLikeEmail: 'That looks like an email. Switch “Reply via” to Email?',
        },
      },
      status: {
        empty: 'Start writing. The check runs as you type.',
        partial: 'Almost. Add what you need.',
        greeting: 'Just a hello so far. Add what you need in the same message.',
        pass: 'Passes the No-Hello check.',
      },
      nudge: 'Not sent yet: a few things are missing. They’re highlighted above.',
      why: 'Greetings are welcome, just not on their own. A lone “hi” waits for a reply before anything happens, so put the hello and your question in one message. [Why: nohello.info](https://nohello.info)',
    },
    buttons: { submit: 'Send message', prepare: 'Get it ready to send', sending: 'Sending…', again: 'Write another message' },
    // One line under the button that says exactly what happens when it is pressed.
    next: {
      checking: 'Checking whether direct sending is on…',
      online: 'Goes straight to me. You’ll see a confirmation here.',
      offline: 'Nothing is sent from this page yet: next you pick your email app, Telegram or copy.',
    },
    notConnectedNote: "Direct sending isn't connected yet. Write your message anyway: when you press Send, you'll get it ready for your email app or Telegram.",
    routes: {
      notConnected: 'Ready, but not sent yet: direct sending isn’t connected.',
      error: 'Your message didn’t send. Nothing is lost.',
      rateLimited: 'That’s a lot of messages in a short time. Nothing was sent.',
      body: 'Your message is still in the form. Send it one of these ways:',
      mailto: 'Open in my email app',
      copy: 'Copy message',
      copied: 'Copied',
      copyFailed: "Couldn't copy here. Select the text in the form instead.",
      telegram: 'Open Telegram',
      telegramHint: 'Copy the message, then paste it in a chat with {handle}.',
      retry: 'Try sending again',
    },
    sent: {
      title: 'Sent',
      body: "Thanks, {name}. It's in my inbox. I'll reply via {via}: {contact}.",
      viaEmail: 'email',
      viaTelegram: 'Telegram',
    },
    draft: { reply: 'Reply via {via}: {contact}' },
    privacy: 'Your details go only to me and are used only to reply.',
  },

  footer: {
    note: 'You made it down to the roots.',
  },

  notFound: {
    heading: 'Nothing grows here.',
    body: "There’s no page at this address. The link may be old or mistyped. The rest of the tree is right where it was.",
  },

  profile,
  projects,
  websites,
  ...record,
};
