const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const fixedHomeIds = ['start', 'start-title', 'projects', 'experience', 'end', 'end-title', 'world', 'journey', 'capsule-stops'];

function invalid(path, requirement) {
  throw new Error(`Invalid content.json at ${path}. ${requirement}`);
}

function record(value, path) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) invalid(path, 'Expected an object.');
  return value;
}

function list(value, path) {
  if (!Array.isArray(value)) invalid(path, 'Expected an array.');
  return value;
}

function string(value, path) {
  if (typeof value !== 'string' || !value.trim()) invalid(path, 'Expected non-empty text.');
  return value;
}

function textFields(value, path, fields) {
  const object = record(value, path);
  for (const key of fields) string(object[key], `${path}.${key}`);
  return object;
}

function webUrl(value, path) {
  string(value, path);
  if (!/^https?:\/\//i.test(value) || !URL.canParse(value)) {
    invalid(path, 'Use an absolute HTTPS or HTTP URL.');
  }
  return new URL(value);
}

function id(value, path, used) {
  string(value, path);
  if (!slugPattern.test(value)) invalid(path, 'Use lower-case letters and numbers separated by single hyphens.');
  if (used.has(value)) invalid(path, `“${value}” is already used.`);
  used.add(value);
}

function stopIds(value, path, used) {
  for (const generated of [value, value + '-title']) {
    if (used.has(generated)) invalid(path, `The generated anchor “${generated}” is already used.`);
    used.add(generated);
  }
}

function validateHeading(value, path) {
  const heading = record(value, path);
  list(heading.lines, `${path}.lines`).forEach((line, i) => string(line, `${path}.lines[${i}]`));
  string(heading.emphasis, `${path}.emphasis`);
}

function validateExhibit(value, path) {
  const exhibit = record(value, path);
  if (exhibit.accent !== undefined) string(exhibit.accent, `${path}.accent`);
  if (exhibit.scene !== undefined) string(exhibit.scene, `${path}.scene`);
  if (exhibit.type === undefined) return;
  string(exhibit.caption, `${path}.caption`);
  if (exhibit.type === 'tools') {
    list(exhibit.groups, `${path}.groups`).forEach((group, i) => {
      const itemPath = `${path}.groups[${i}]`;
      textFields(group, itemPath, ['label']);
      if (!Number.isInteger(group.count) || group.count < 0) invalid(`${itemPath}.count`, 'Use a nonnegative whole number.');
    });
  } else if (exhibit.type === 'ranking') {
    list(exhibit.rows, `${path}.rows`).forEach((row, i) => {
      const itemPath = `${path}.rows[${i}]`;
      textFields(row, itemPath, ['label', 'accessibleLabel']);
      if (!Number.isFinite(row.value) || row.value < 0 || row.value > 100) invalid(`${itemPath}.value`, 'Use a percentage from 0 to 100.');
    });
  } else {
    invalid(`${path}.type`, 'Use “tools” or “ranking”.');
  }
}

export function validateContent(content) {
  const site = record(content, 'root');
  const profile = textFields(site.profile, 'profile', ['name', 'currentRole', 'location']);
  const siteUrl = webUrl(profile.siteUrl, 'profile.siteUrl');
  if (!siteUrl.pathname.endsWith('/')) invalid('profile.siteUrl', 'End the site directory URL with a slash.');
  list(profile.links, 'profile.links').forEach((value, i) => {
    const path = `profile.links[${i}]`;
    const link = textFields(value, path, ['label', 'description']);
    webUrl(link.url, `${path}.url`);
  });

  const journey = textFields(site.journey, 'journey', ['title', 'description']);
  for (const key of ['start', 'end']) {
    const path = `journey.${key}`;
    const stop = textFields(journey[key], path, ['caption']);
    if (stop.scene !== undefined) string(stop.scene, `${path}.scene`);
    validateHeading(stop.heading, `${path}.heading`);
  }
  string(journey.start.description, 'journey.start.description');

  const labels = textFields(site.labels, 'labels', [
    'profileNavigation', 'skipContent', 'mainNavigation', 'projects', 'timeline', 'personal',
    'allExperience', 'contributions', 'related', 'otherRoles', 'return', 'publicProfiles',
  ]);
  const categories = textFields(labels.categories, 'labels.categories', ['work', 'personal']);
  textFields(labels.theme, 'labels.theme', ['label', 'toggle']);
  textFields(labels.caseStudy, 'labels.caseStudy', ['problem', 'contribution', 'decision', 'verified']);

  const projects = list(site.projects, 'projects');
  if (!projects.length) invalid('projects', 'Add at least one project.');
  const projectIds = new Set();
  const homeIds = new Set(fixedHomeIds);
  projects.forEach((value, index) => {
    const path = `projects[${index}]`;
    const project = textFields(value, path, [
      'title', 'category', 'context', 'caption', 'description', 'problem', 'contribution', 'decision', 'verified',
    ]);
    id(project.id, `${path}.id`, projectIds);
    stopIds(project.id, `${path}.id`, homeIds);
    string(categories[project.category], `labels.categories.${project.category}`);
    if (project.scene !== undefined) string(project.scene, `${path}.scene`);
    list(project.stack, `${path}.stack`).forEach((tool, i) => string(tool, `${path}.stack[${i}]`));
    if (project.steps !== undefined) {
      const steps = list(project.steps, `${path}.steps`);
      if (steps.length === 0) invalid(`${path}.steps`, 'Add a demonstration stage or omit steps.');
      steps.forEach((step, i) => textFields(step, `${path}.steps[${i}]`, ['title', 'caption']));
    }
    if (project.exhibit !== undefined) validateExhibit(project.exhibit, `${path}.exhibit`);
    if (project.links !== undefined) {
      list(project.links, `${path}.links`).forEach((value, i) => {
        const linkPath = `${path}.links[${i}]`;
        const link = textFields(value, linkPath, ['label']);
        webUrl(link.url, `${linkPath}.url`);
      });
    }
  });

  const experience = textFields(site.experience, 'experience', ['title', 'heading', 'description', 'lead', 'personalLead', 'relatedLead']);
  const roles = list(experience.roles, 'experience.roles');
  if (!roles.length) invalid('experience.roles', 'Add at least one role.');
  const roleIds = new Set();
  roles.forEach((value, index) => {
    const path = `experience.roles[${index}]`;
    const role = textFields(value, path, ['tag', 'title', 'employer', 'dates', 'summary', 'lead']);
    id(role.id, `${path}.id`, roleIds);
    stopIds(`role-${role.id}`, `${path}.id`, homeIds);
    for (const key of ['caption', 'scene', 'location']) {
      if (role[key] !== undefined) string(role[key], `${path}.${key}`);
    }
    list(role.contributions, `${path}.contributions`).forEach((contribution, i) => {
      textFields(contribution, `${path}.contributions[${i}]`, ['title', 'text']);
    });
    list(role.relatedProjects, `${path}.relatedProjects`).forEach((projectId, projectIndex) => {
      if (!projectIds.has(projectId)) invalid(`${path}.relatedProjects[${projectIndex}]`, `Unknown project ID “${projectId}”.`);
    });
  });

  if (!roleIds.has(profile.currentRole)) {
    invalid('profile.currentRole', `Unknown role ID “${profile.currentRole}”.`);
  }
  return site;
}
