const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const escape = (value) => String(value).replace(/[&<>"']/g, (character) => entities[character]);
const webUrl = (value) => {
  const url = new URL(value);
  if (!['https:', 'http:'].includes(url.protocol)) throw new TypeError(`Unsupported URL: ${value}`);
  return url.href;
};
const external = (value) => escape(webUrl(value));
const arrow = (symbol = '↗') => `<span aria-hidden="true">${symbol}</span>`;
const wordmarkSymbol = '<span class="mark" aria-hidden="true"><i></i><i></i><i></i></span>';

function wordmark(name) {
  const [firstName, ...lastNames] = name.split(' ');
  return `${wordmarkSymbol}<span>${escape(firstName)}${lastNames.length ? `<br>${escape(lastNames.join(' '))}` : ''}</span>`;
}

function heading({ lines, emphasis }) {
  return [...lines.map(escape), `<em>${escape(emphasis)}</em>`].join('<br>');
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
  <link rel="stylesheet" href="${prefix}src/${home ? 'capsule' : 'experience'}.css">
  <script>
    try {
      const preference = localStorage.getItem('observatory-theme');
      if (preference === 'light' || preference === 'dark') document.documentElement.dataset.theme = preference;
    } catch {}
  </script>
  ${home ? '' : `<script type="module" src="${prefix}src/experience.ts"></script>`}
</head>`;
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

function capsuleKicker(text) {
  return `<p class="capsule-kicker">${escape(text)}</p>`;
}

function categoryLabel(labels, category) {
  return Object.hasOwn(labels.categories, category) ? labels.categories[category] : category;
}

function projectKicker(project, labels) {
  return [categoryLabel(labels, project.category), project.context].filter(Boolean).join(' · ');
}

function roleKicker(role) {
  return [role.employer, role.dates].filter(Boolean).join(' · ');
}

function capsuleStop(id, html, alias) {
  return `<section class="capsule-stop" id="${escape(id)}" aria-labelledby="${escape(id)}-title">
      ${alias ? `<span id="${alias}" class="capsule-anchor" aria-hidden="true"></span>` : ''}
      <div class="capsule-copy">
        ${html}
      </div>
    </section>`;
}

function projectChapter(project, index, labels) {
  const { id, title, description, stack, exhibit, links } = project;
  const story = ['problem', 'contribution', 'decision', 'verified'].map((section) =>
    `<dt>${escape(labels.caseStudy[section])}</dt><dd>${escape(project[section])}</dd>`
  ).join('\n          ');
  return capsuleStop(id, `
        ${capsuleKicker(projectKicker(project, labels))}
        <h2 id="${escape(id)}-title">${escape(title)}</h2>
        <p class="capsule-lead">${escape(description)}</p>
        ${projectExhibit(exhibit)}
        <dl class="capsule-story">
          ${story}
        </dl>
        ${project.steps?.length ? `<ol class="capsule-demonstration">${project.steps.map(step => `<li><strong>${escape(step.title)}</strong> ${escape(step.caption)}</li>`).join('')}</ol>` : ''}
        <p class="capsule-stack">${escape(stack.join(' · '))}</p>
        ${links?.length ? `<ul class="capsule-links">${links.map(({ label, url }) => `<li><a href="${external(url)}">${escape(label)} ${arrow()}</a></li>`).join('')}</ul>` : ''}`,
    index === 0 ? 'projects' : undefined);
}

function relatedChambers(role, projects) {
  return role.relatedProjects.map(id => ({
    label: projects.find(project => project.id === id).title,
    url: '#' + id,
  }));
}

function roleSteps(role) {
  // A physical plaque needs shorter passages than its screen-reader counterpart.
  return role.contributions.flatMap(({ title, text }) => {
    const pages = [];
    for (const sentence of text.split(/(?<=[.!?])\s+/u)) {
      const last = pages.length - 1;
      if (last >= 0 && pages[last].length + sentence.length < 145) pages[last] += ' ' + sentence;
      else pages.push(sentence);
    }
    return pages.map(caption => ({ title, caption }));
  });
}

function roleChapter(role, index, labels, projects) {
  const id = `role-${role.id}`;
  return capsuleStop(id, `
        ${capsuleKicker(roleKicker(role))}
        <h2 id="${escape(id)}-title">${escape(role.title)}</h2>
        <p class="capsule-lead">${escape(role.lead)}</p>
        <dl class="capsule-story">
          ${role.contributions.map(({ title, text }) => `<dt>${escape(title)}</dt><dd>${escape(text)}</dd>`).join('\n          ')}
        </dl>
        ${role.relatedProjects.length ? `<nav class="capsule-links" aria-label="${escape(labels.related)}">${relatedChambers(role, projects).map(link => `<a href="${escape(link.url)}">${escape(link.label)} ${arrow()}</a>`).join(' ')}</nav>` : ''}`,
    index === 0 ? 'experience' : undefined);
}

function capsuleRoute({ profile, projects, experience, journey, labels }, chronologicalRoles) {
  const { start, end } = journey;
  const currentRole = experience.roles.find(({ id }) => id === profile.currentRole);
  const contacts = profile.links.map(({ label, url }) => ({ label, url: webUrl(url) }));
  return [
    {
      id: 'start',
      category: 'bookend',
      scene: start.scene,
      title: profile.name,
      caption: start.caption,
      kicker: journey.title,
    },
    ...chronologicalRoles.map((role) => ({
      id: `role-${role.id}`,
      category: 'work',
      scene: role.scene,
      title: role.title,
      caption: role.caption ?? role.summary,
      kicker: roleKicker(role),
      steps: roleSteps(role),
      links: relatedChambers(role, projects),
    })),
    ...projects.map((project) => ({
      id: project.id,
      category: project.category,
      scene: project.scene ?? project.exhibit?.scene,
      title: project.title,
      caption: project.caption,
      steps: project.steps ?? [
        { title: labels.caseStudy.contribution, caption: project.contribution },
        { title: labels.caseStudy.decision, caption: project.decision },
        { title: labels.caseStudy.verified, caption: project.verified },
      ],
      exhibit: project.exhibit,
      kicker: projectKicker(project, labels),
      links: project.links?.map(({ label, url }) => ({ label, url: webUrl(url) })),
    })),
    {
      id: 'end',
      category: 'bookend',
      scene: end.scene,
      title: [...end.heading.lines, end.heading.emphasis].join(' '),
      caption: end.caption,
      kicker: [currentRole.employer, profile.location].join(' · '),
      links: [{ label: experience.title, url: '#experience' }, ...contacts],
    },
  ];
}

export function renderHome(content) {
  const { profile, projects, experience, journey, labels } = content;
  const { start, end } = journey;
  const currentRole = experience.roles.find(({ id }) => id === profile.currentRole);
  const chronologicalRoles = experience.roles.toReversed();
  const route = JSON.stringify(capsuleRoute(content, chronologicalRoles)).replaceAll('<', '\\u003c');
  const head = documentHead({
    title: `${profile.name} · ${journey.title}`,
    description: journey.description,
    canonical: profile.siteUrl,
    prefix: './',
    home: true,
  });

  return `${head}
<body class="capsule-page">
  <canvas id="world" aria-hidden="true" hidden></canvas>
  <main id="journey" class="capsule-track">
    ${capsuleStop('start', `
        ${capsuleKicker(journey.title)}
        <h1 id="start-title">${escape(profile.name)}</h1>
        <p class="capsule-identity">${escape(currentRole.title)} · ${escape(currentRole.employer)}</p>
        <p class="capsule-lead">${heading(start.heading)}</p>
        <p>${escape(start.description)}</p>`)}
    ${chronologicalRoles.map((role, index) => roleChapter(role, index, labels, projects)).join('\n    ')}
    ${projects.map((project, index) => projectChapter(project, index, labels)).join('\n    ')}
    ${capsuleStop('end', `
        ${capsuleKicker(profile.location)}
        <h2 id="end-title">${heading(end.heading)}</h2>
        <p class="capsule-lead">${escape(end.caption)}</p>
        <nav class="capsule-links" aria-label="${escape(labels.profileNavigation)}">
          <a href="#experience">${escape(experience.title)} ${arrow()}</a>
          ${profile.links.map(({ label, description, url }) => `<a href="${external(url)}" title="${escape(description)}">${escape(label)} ${arrow()}</a>`).join('\n          ')}
        </nav>`)}
  </main>
  <script type="application/json" id="capsule-stops">${route}</script>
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
<body class="career-page" data-chamber="${prefix}#${role ? `role-${escape(role.id)}` : 'experience'}">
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
