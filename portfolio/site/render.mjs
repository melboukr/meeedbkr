import { renderFallback } from './fallback.mjs';

const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const escape = (value) => String(value).replace(/[&<>"']/g, (character) => entities[character]);
const external = (value) => {
  const url = new URL(value);
  if (!['https:', 'http:'].includes(url.protocol)) throw new TypeError(`Unsupported URL: ${value}`);
  return escape(url.href);
};
const arrow = (symbol = '↗') => `<span aria-hidden="true">${symbol}</span>`;
const wordmarkSymbol = '<span class="mark" aria-hidden="true"><i></i><i></i><i></i></span>';
const number = (value) => String(value).padStart(2, '0');

function wordmark(name) {
  const [firstName, ...lastNames] = name.split(' ');
  return `${wordmarkSymbol}<span>${escape(firstName)}${lastNames.length ? `<br>${escape(lastNames.join(' '))}` : ''}</span>`;
}

function heading({ lines, emphasis }) {
  return [...lines.map(escape), `<em>${escape(emphasis)}</em>`].join('<br>');
}

function meta(label, context) {
  return `<p class="chapter-meta"><span>${escape(label)}</span><span aria-hidden="true"></span>${escape(context)}</p>`;
}

function documentHead({ title, description, canonical, prefix, home }) {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="description" content="${escape(description)}">
  ${home ? '<meta name="color-scheme" content="dark light">' : ''}
  <meta name="theme-color" content="#111413">
  <title>${escape(title)}</title>
  <link rel="canonical" href="${external(canonical)}">
  <link rel="icon" href="/favicon.svg" type="image/svg+xml">
  ${home ? '<link rel="preload" href="/fonts/space-grotesk.woff2" as="font" type="font/woff2" crossorigin>' : ''}
  <link rel="stylesheet" href="${prefix}src/style.css">
  <link rel="stylesheet" href="${prefix}src/${home ? 'expedition' : 'experience'}.css">
  <script>
    try {
      const preference = localStorage.getItem('observatory-theme');
      if (preference === 'light' || preference === 'dark') document.documentElement.dataset.theme = preference;
    } catch {}
  </script>
  ${home ? '' : `<script type="module" src="${prefix}src/experience.ts"></script>`}
</head>`;
}

function chapterData({ station, guidance, scene, category, exhibit }, index) {
  return [
    `data-stop="${index}"`,
    `data-station="${escape(station)}"`,
    `data-guidance="${escape(guidance)}"`,
    scene && `data-scene="${escape(scene)}"`,
    category && `data-category="${escape(category)}"`,
    exhibit && `data-exhibit="${escape(JSON.stringify(exhibit))}"`,
  ].filter(Boolean).join(' ');
}

function projectExhibit(exhibit) {
  if (exhibit?.type === 'tools') {
    const sum = exhibit.groups.reduce((total, { count }) => total + count, 0);
    const columns = exhibit.groups.map(({ count }) => `${Number(count)}fr`).join(' ');
    return `<figure class="tool-register">
      <figcaption><strong>${sum}</strong> ${escape(exhibit.caption)}</figcaption>
      <div class="tool-strip" aria-hidden="true" style="--tool-columns: ${columns}; --tool-total: ${sum}">${exhibit.groups.map(() => '<i></i>').join('')}</div>
      <ul>${exhibit.groups.map(({ count, label }) => `<li><b>${escape(count)}</b> ${escape(label)}</li>`).join('')}</ul>
    </figure>`;
  }

  if (exhibit?.type === 'ranking') {
    return `<figure class="ranking-result">
      <figcaption>${escape(exhibit.caption)}</figcaption>
      ${exhibit.rows.map(({ label, value, accessibleLabel }) => `<div><span>${escape(label)}</span><b>${escape(value)}%</b><meter min="0" max="100" value="${escape(value)}" aria-label="${escape(accessibleLabel)}"></meter></div>`).join('\n      ')}
    </figure>`;
  }

  return '';
}

function projectChapter(project, index, labels) {
  const { id, title, description, station, category, context, stack, exhibit, links } = project;
  const titleId = `${escape(id)}-title`;
  const categoryLabel = Object.hasOwn(labels.categories, category) ? labels.categories[category] : category;
  const story = ['problem', 'contribution', 'decision', 'verified'].map((section) =>
    `<dt>${escape(labels.caseStudy[section])}</dt><dd>${escape(project[section])}</dd>`
  ).join('\n          ');
  return `<section class="chapter project-chapter" id="${escape(id)}" aria-labelledby="${titleId}" ${chapterData(project, index + 1)}>
      ${index === 0 ? '<span id="projects" class="route-anchor" aria-hidden="true"></span>' : ''}
      <div class="chapter-arrival">
        <div class="chapter-copy">
          ${meta(station, [categoryLabel, context].filter(Boolean).join(' · '))}
          <h2 id="${titleId}">${escape(title)}</h2>
          <p class="description">${escape(description)}</p>
        </div>
      </div>
      <div class="project-story case-content">
        ${projectExhibit(exhibit)}
        <dl>
          ${story}
        </dl>
        <p class="stack">${escape(stack.join(' · '))}</p>
        ${links?.length ? `<ul class="project-links">${links.map(({ label, url }) => `<li><a href="${external(url)}">${escape(label)} ${arrow()}</a></li>`).join('')}</ul>` : ''}
      </div>
    </section>`;
}

export function renderHome({ profile, projects, experience, journey, labels }) {
  const { start, end, relay } = journey;
  const { title: currentTitle, employer } = experience.roles.find(({ id }) => id === profile.currentRole);
  const head = documentHead({
    title: `${profile.name} · ${journey.title}`,
    description: journey.description,
    canonical: profile.siteUrl,
    prefix: './',
    home: true,
  });

  return `${head}
<body class="expedition scroll-journey">
  <a class="skip-link" href="#projects">${escape(labels.skipProjects)}</a>
  <a class="skip-link skip-end" href="#end">${escape(labels.skipLinks)}</a>
  <div class="world" aria-hidden="true">
    ${renderFallback(projects)}
    <canvas id="world" hidden></canvas>
    <div class="world-shade"></div>
  </div>
  <header class="site-header journey-header">
    <p class="wordmark">${wordmark(profile.name)}</p>
    <div class="journey-status" aria-hidden="true"><span id="hud-station">${escape(start.station)}</span><span><b id="hud-number">01</b><span class="hud-slash" id="hud-count"> / ${number(projects.length + 2)}</span></span></div>
  </header>
  <main id="journey">
    <section class="chapter intro" id="start" aria-labelledby="hero-title" ${chapterData(start, 0)}>
      <div class="chapter-copy">
        ${meta(currentTitle, employer)}
        <h1 id="hero-title">${heading(start.heading)}</h1>
        <p class="description">${escape(start.description)}</p>
        <p class="scroll-cue">${arrow('↓')} ${escape(labels.scrollCue)}</p>
      </div>
    </section>
    ${projects.map((project, index) => projectChapter(project, index, labels)).join('\n    ')}
    <section class="chapter departure" id="end" aria-labelledby="end-title" ${chapterData(end, projects.length + 1)}>
      <div class="chapter-copy">
        ${meta(end.station, profile.location)}
        <h2 id="end-title">${heading(end.heading)}</h2>
        <nav id="experience" class="departure-links" aria-label="${escape(labels.profileNavigation)}">
          <a href="./experience/"><strong>${escape(experience.title)}</strong><small>${escape(labels.experienceDescription)}</small>${arrow('→')}</a>
          ${profile.links.map(({ label, description, url }) => `<a href="${external(url)}"><strong>${escape(label)}</strong><small>${escape(description)}</small>${arrow()}</a>`).join('\n          ')}
        </nav>
      </div>
    </section>
  </main>
  <aside class="relay" aria-label="${escape(relay.label)}" hidden>
    <div id="relay-portrait" class="relay-portrait" aria-hidden="true"><span class="relay-fallback"><i></i><i></i></span></div>
    <div class="relay-copy"><strong>${escape(relay.name)}</strong><p id="relay-message">${escape(relay.initialMessage)}</p></div>
  </aside>
  <div class="journey-meter" aria-hidden="true"><i></i></div>
  <script type="module" src="./src/main.ts"></script>
</body>
</html>
`;
}

function careerHeader(profile, experience, labels, prefix, selectedRole) {
  return `<header class="site-header career-header">
    <a class="wordmark" href="${prefix}">${wordmark(profile.name)}</a>
    <nav aria-label="${escape(labels.mainNavigation)}">
      <a href="${prefix}#projects">${escape(labels.projects)}</a>
      <a href="${selectedRole ? '../' : './'}" aria-current="${selectedRole ? 'true' : 'page'}">${escape(experience.title)}</a>
      <button id="theme-toggle" class="theme-toggle" type="button" aria-label="${escape(labels.theme.label)}" aria-pressed="false" title="${escape(labels.theme.toggle)}" hidden><span aria-hidden="true">☼</span></button>
    </nav>
  </header>`;
}

function careerFooter(profile, labels, prefix) {
  return `<footer class="career-footer">
    <a href="${prefix}">${escape(labels.return)} ${arrow()}</a>
    <nav aria-label="${escape(labels.publicProfiles)}">
      ${profile.links.map(({ label, url }) => `<a href="${external(url)}">${escape(label)} ${arrow()}</a>`).join('\n      ')}
    </nav>
  </footer>`;
}

function careerHero(experience, profile, role) {
  const employer = role?.employer ?? experience.roles.find(({ id }) => id === profile.currentRole).employer;
  return `<div class="career-hero">
      <div class="career-hero-copy">
        <p class="career-eyebrow">${escape(employer)} <span></span> ${escape(role?.location ?? profile.location)}</p>
        <h1>${escape(role?.title ?? experience.heading)}</h1>
        <p class="career-lead">${escape(role?.lead ?? experience.lead)}</p>
        ${role ? `<p class="career-date">${escape(role.dates)}</p>` : ''}
      </div>
      <div class="career-orbit" aria-hidden="true"><i></i><i></i><i></i><b></b>${role ? `<span>${escape(role.tag)}</span>` : ''}</div>
    </div>`;
}

function projectLinks(projects, prefix) {
  return `<ul>
        ${projects.map(({ id, title }) => `<li><a href="${prefix}#${escape(id)}">${escape(title)} ${arrow()}</a></li>`).join('\n        ')}
      </ul>`;
}

function careerOverview(experience, projects, labels, prefix) {
  const personalProjects = projects.filter(({ category }) => category === 'personal');
  return `<section class="career-timeline" aria-labelledby="timeline-heading">
      <h2 id="timeline-heading">${escape(labels.timeline)}</h2>
      <ol>
        ${experience.roles.map(({ id, tag, employer, dates, title, summary }) => `<li><a class="career-role" href="${escape(id)}/">
          <div class="career-role-meta"><span class="career-role-tag">${escape(tag)}</span><span>${escape(dates)}</span></div>
          <div><h3>${escape(title)}</h3><p>${escape(employer)} · ${escape(summary)}</p></div>
          <span class="career-arrow" aria-hidden="true">↗</span>
        </a></li>`).join('\n        ')}
      </ol>
    </section>
    ${personalProjects.length ? `<section class="career-other" aria-labelledby="personal-heading">
      <div><h2 id="personal-heading">${escape(labels.personal)}</h2><p>${escape(experience.personalLead)}</p></div>
      ${projectLinks(personalProjects, prefix)}
    </section>` : ''}`;
}

function careerDetails(role, experience, projects, labels, prefix) {
  const related = role.relatedProjects.map((id) => projects.find((project) => project.id === id));
  const otherRoles = experience.roles.filter(({ id }) => id !== role.id);
  return `<section class="career-contributions" aria-labelledby="contributions-heading">
      <h2 id="contributions-heading">${escape(labels.contributions)}</h2>
      <div>
        ${role.contributions.map(({ title, text }) => `<section class="career-entry"><h3>${escape(title)}</h3><p>${escape(text)}</p></section>`).join('\n        ')}
      </div>
    </section>
    ${related.length ? `<section class="career-other" aria-labelledby="case-heading">
      <div><h2 id="case-heading">${escape(labels.related)}</h2><p>${escape(experience.relatedLead)}</p></div>
      ${projectLinks(related, prefix)}
    </section>` : ''}
    ${otherRoles.length ? `<nav class="career-other career-role-nav" aria-labelledby="other-roles-heading">
      <div><h2 id="other-roles-heading">${escape(labels.otherRoles)}</h2></div>
      <ul>
        ${otherRoles.map(({ id, title }) => `<li><a href="../${escape(id)}/">${escape(title)} ${arrow()}</a></li>`).join('\n        ')}
      </ul>
    </nav>` : ''}`;
}

export function renderExperience({ profile, projects, experience, labels }, roleId) {
  const role = roleId === undefined ? undefined : experience.roles.find(({ id }) => id === roleId);
  if (roleId !== undefined && !role) throw new RangeError(`Unknown experience role: ${roleId}`);
  const prefix = role ? '../../' : '../';
  const head = documentHead({
    title: `${role?.title ?? experience.title} | ${profile.name}`,
    description: role?.lead ?? experience.description,
    canonical: new URL(role ? `experience/${role.id}/` : 'experience/', profile.siteUrl).href,
    prefix,
    home: false,
  });

  return `${head}
<body class="career-page">
  <a class="skip-link" href="#career-main">${escape(labels.skipContent)}</a>
  ${careerHeader(profile, experience, labels, prefix, role)}
  <main id="career-main" class="career-shell">
    ${role ? `<a class="career-back" href="../">${arrow('←')} ${escape(labels.allExperience)}</a>` : ''}
    ${careerHero(experience, profile, role)}
    ${role ? careerDetails(role, experience, projects, labels, prefix) : careerOverview(experience, projects, labels, prefix)}
  </main>
  ${careerFooter(profile, labels, prefix)}
</body>
</html>
`;
}
