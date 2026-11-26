/* =====================================================================
   TEMPLATES — one function per page type. To add a new kind of page,
   add a function here and set  template: 'yourname'  on an entry.
   ===================================================================== */
import { CONTENT } from './content.js';
export const isTodo = s => typeof s === 'string' && s.startsWith('TODO ');
const txt = s => isTodo(s) ? `<span class="todo"><span class="todo-tag">Edit me</span>${s.slice(5)}</span>` : (s || '');
const list = (title, arr) => !arr || !arr.length ? '' : `<section class="d-sec"><h4>${title}</h4><ul class="d-list">${arr.map(x => isTodo(x) ? `<li class="todo"><span class="todo-tag">Edit me</span>${x.slice(5)}</li>` : `<li>${x}</li>`).join('')}</ul></section>`;
const chips = (title, arr) => !arr || !arr.length ? '' : `<section class="d-sec"><h4>${title}</h4><div class="chips">${arr.map(x => isTodo(x) ? `<span class="todo"><span class="todo-tag">Edit me</span>${x.slice(5)}</span>` : `<span>${x}</span>`).join('')}</div></section>`;

const link = e => e.link ? `<p><a class="d-link" href="${e.link.href}" target="_blank" rel="noopener">${e.link.label} <span aria-hidden="true">↗</span></a></p>` : '';

// Each template renders the part of an entry that opens below its row (the row itself
// already shows the date, title, organisation and one-line summary).
export const TEMPLATES = {
  job: e => `
    <p class="d-lede">${txt(e.summary)}</p>
    ${list('What I did', e.highlights)}
    ${chips('Tools', e.tools)}
    ${e.dates || e.place ? `<section class="d-sec"><h4>When and where</h4><p>${[e.dates, e.place, e.label].filter(Boolean).join(' · ')}</p></section>` : ''}`,

  project: e => `
    <p class="d-lede">${txt(e.summary)}</p>
    ${e.role ? `<section class="d-sec"><h4>My part</h4><p>${e.role}</p></section>` : ''}
    ${list('Highlights', e.highlights)}
    ${chips('Built with', e.stack)}
    ${e.link ? `<p><a class="d-link" href="${e.link.href}" target="_blank" rel="noopener">${e.link.label} <span aria-hidden="true">↗</span></a></p>` : ''}`,

  hobby: e => `
    <div class="d-story">${(e.story || []).map(p => `<p>${txt(p)}</p>`).join('')}</div>
    ${e.quote ? `<blockquote class="d-quote">${txt(e.quote)}</blockquote>` : ''}
    ${link(e)}`,

  music: e => `
    <section class="d-sec"><h4>Songs</h4><ol class="songs">${e.songs.map(s => `<li><b>${s.name}</b><i>${isTodo(s.note) ? 'edit me: ' + s.note.slice(5) : s.note}</i></li>`).join('')}</ol></section>
    ${link(e)}`,

  // The résumé row: on screen, only what the page above doesn't already say (summary, grouped
  // skills) and the download. The full one-page CV underneath stays hidden; it's what gets
  // saved as a PDF when there's no resume.pdf file.
  resume: e => {
    const skills = e.skills || [];
    const contact = [CONTENT.email, ...CONTENT.links.filter(l => /linkedin|github/i.test(l.label)).map(l => l.href.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, ''))];
    return `
    <p class="d-lede">${e.summary || ''}</p>
    ${skills.map(g => chips(g.group, g.items)).join('')}
    <p class="cv-actions"><a class="d-link" id="cv-dl" href="${e.pdf}" download="${(CONTENT.fullName || CONTENT.name).replace(/\s+/g, '_')}_Resume.pdf">Download PDF <span aria-hidden="true">↓</span></a><a class="d-link" id="cv-view" href="${e.pdf}" target="_blank" rel="noopener">Open full page <span aria-hidden="true">↗</span></a></p>
    <div class="cv">
      ${e.summary ? `<p class="cv-summary">${e.summary}</p>` : ''}
      <header class="cv-top">
        <div><p class="cv-name">${CONTENT.fullName || CONTENT.name}</p><p class="cv-role">${CONTENT.role}</p></div>
        <p class="cv-contact">${contact.join('<br>')}</p>
      </header>
      <section class="d-sec"><h4>Experience</h4>${CONTENT.jobs.map(j => `
        <div class="cv-item"><span class="cv-when">${j.dates || j.when || ''}</span><div>
          <p class="cv-what"><b>${j.title}</b> · ${j.org}${j.place ? ', ' + j.place : ''}</p>
          ${j.highlights && j.highlights.length ? `<ul class="d-list">${j.highlights.map(h => isTodo(h) ? `<li class="todo"><span class="todo-tag">Edit me</span>${h.slice(5)}</li>` : `<li>${h}</li>`).join('')}</ul>` : ''}
        </div></div>`).join('')}
      </section>
      ${CONTENT.earlier && CONTENT.earlier.length ? `<section class="d-sec"><h4>Other experience</h4>${CONTENT.earlier.map(x => `
        <div class="cv-item"><span class="cv-when">${x.when || ''}</span><div><p class="cv-what"><b>${x.what}</b> · ${x.where}</p>${x.note ? `<p class="cv-note">${x.note}</p>` : ''}</div></div>`).join('')}
      </section>` : ''}
      <section class="d-sec"><h4>Projects</h4>${CONTENT.projects.map(p => `
        <div class="cv-item"><span class="cv-when">${p.status || p.when || ''}</span><div><p class="cv-what"><b>${p.title}</b> · ${p.org}</p><p class="cv-note">${p.blurb}</p></div></div>`).join('')}
      </section>
      <section class="d-sec"><h4>Education and training</h4>${CONTENT.training.map(t => `
        <div class="cv-item"><span class="cv-when">${t.when || ''}</span><div><p class="cv-what"><b>${t.what}</b> · ${t.where}</p></div></div>`).join('')}
      </section>
      ${skills.length ? `<section class="d-sec"><h4>Skills</h4>${skills.map(g => `<p class="cv-note"><b>${g.group}:</b> ${g.items.join(', ')}</p>`).join('')}</section>` : ''}
    </div>`;
  },

  about: e => e.paragraphs.map(p => `<p>${txt(p)}</p>`).join(''),
};
