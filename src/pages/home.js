// The home page. Section order is set here; section text lives in content/.

import { html } from '../lib/html.js';
import { layout } from '../components/layout.js';
import { hero } from '../components/hero.js';
import { section } from '../components/section.js';
import { projectsBody } from '../components/projects.js';
import { aboutBody } from '../components/about.js';
import { experienceBody } from '../components/experience.js';
import { skillsBody } from '../components/skills.js';
import { recordBody } from '../components/record.js';
import { contactBody } from '../components/contact.js';

export function renderHome(site) {
  const s = site.sections;
  const body = html`
    ${hero(site)}
    ${section({ id: 'projects', heading: s.projects.heading, intro: s.projects.intro, body: projectsBody(site), rule: false })}
    ${section({ id: 'about', heading: s.about.heading, body: aboutBody(site) })}
    ${section({ id: 'experience', heading: s.experience.heading, intro: s.experience.intro, body: experienceBody(site) })}
    ${section({ id: 'skills', heading: s.skills.heading, intro: s.skills.intro, body: skillsBody(site) })}
    ${section({ id: 'record', heading: s.record.heading, body: recordBody(site) })}
    ${section({ id: 'contact', heading: s.contact.heading, intro: s.contact.intro, body: contactBody(site), className: 'section--contact' })}
  `;
  return layout(site, { body, home: true, path: '/' });
}
