import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { renderExperience, renderHome } from '../site/render.mjs';
import { validateContent } from '../site/validate.mjs';

function loadContent() {
  return JSON.parse(readFileSync(new URL('../content.json', import.meta.url), 'utf8'));
}

function readStops(html) {
  const script = html.match(/<script type="application\/json" id="capsule-stops">([^]*?)<\/script>/);
  assert.ok(script, 'The complete route is embedded in the static HTML');
  return JSON.parse(script[1]);
}

test('a JSON edit adds a stop and a career page in the chosen order', () => {
  const content = loadContent();
  const project = { ...content.projects[0], id: 'field-notes', title: 'Field notes' };
  delete project.scene;
  delete project.exhibit;
  content.projects.reverse().splice(1, 0, project);
  const role = {
    ...content.experience.roles[0],
    id: 'research-engineer',
    title: 'Research Engineer',
    relatedProjects: [project.id],
  };
  content.experience.roles.unshift(role);
  validateContent(content);

  const home = renderHome(content);
  const order = [...home.matchAll(/<section\b[^>]*\bid="([^"]+)"/g)].map(match => match[1]);
  assert.deepEqual(order, [
    'start',
    ...content.experience.roles.toReversed().map(entry => `role-${entry.id}`),
    ...content.projects.map(entry => entry.id),
    'end',
  ]);
  assert.deepEqual(readStops(home).map(stop => stop.id), order);
  assert.ok(home.includes(project.title));
  assert.ok(renderExperience(content).includes(role.id + '/'));
  const detail = renderExperience(content, role.id);
  assert.ok(detail.includes(role.title));
  assert.ok(detail.includes('#' + project.id));
});

test('duplicate slugs and references to missing projects fail with the field path', () => {
  const content = loadContent();
  content.projects.push({ ...content.projects[0] });
  assert.throws(() => validateContent(content), /projects\[\d+\]\.id/);
  content.projects.pop();
  content.experience.roles[0].relatedProjects = ['missing-project'];
  assert.throws(() => validateContent(content), /relatedProjects\[0\]/);
});

test('in-world links have accessible HTML equivalents and capsule markup escapes script closers', () => {
  const content = loadContent();
  const closingTag = '</script><script>unexpected()</script>';
  content.journey.start.caption = closingTag;
  const home = renderHome(content);
  const stops = readStops(home);
  assert.equal(stops[0].caption, closingTag);
  assert.doesNotMatch(home, /<script>unexpected/);
  assert.match(home, /<canvas id="world" aria-hidden="true" hidden>/);
  assert.match(home, /id="projects" class="capsule-anchor"/);
  assert.match(home, new RegExp(`id="role-${content.experience.roles.at(-1).id}"[^>]*>\\s*<span id="experience"`));
  const timeline = renderExperience(content);
  assert.ok(timeline.indexOf(content.experience.roles[0].title) < timeline.indexOf(content.experience.roles.at(-1).title));
  assert.deepEqual(stops.at(-1).links.map(link => link.label), [
    content.experience.title,
    ...content.profile.links.map(link => link.label),
  ]);
  for (const stop of stops) {
    for (const { url } of stop.links ?? []) assert.ok(home.includes('href="' + url + '"'));
  }
});

test('generated role and project anchors cannot collide', () => {
  const content = loadContent();
  content.projects[0].id = 'role-' + content.experience.roles[0].id;
  content.experience.roles[0].relatedProjects = [];
  assert.throws(() => validateContent(content), /generated anchor/);
});

test('chamber entrances follow the editable category when a project moves', () => {
  const content = loadContent();
  const project = content.projects[0];
  project.category = 'personal';
  content.projects.reverse();
  const stops = readStops(renderHome(content));
  assert.equal(stops.find(stop => stop.id === project.id).category, 'personal');
  for (const role of content.experience.roles) {
    assert.equal(stops.find(stop => stop.id === 'role-' + role.id).category, 'work');
  }
  assert.equal(stops[0].category, 'bookend');
  assert.equal(stops.at(-1).category, 'bookend');
});

test('each authored demonstration and its measurements reach the 3D chamber', () => {
  const content = loadContent();
  const stops = readStops(renderHome(content));
  for (const project of content.projects) {
    const stop = stops.find(entry => entry.id === project.id);
    if (project.steps) assert.deepEqual(stop.steps, project.steps);
    assert.deepEqual(stop.exhibit, project.exhibit);
    assert.ok(stop.steps.length > 0);
  }
  delete content.projects[0].steps;
  const [firstProject] = readStops(renderHome(content)).filter(stop => stop.id === content.projects[0].id);
  assert.equal(firstProject.steps[0].caption, content.projects[0].contribution);
});

test('role details and project links live in the capsule', () => {
  const content = loadContent();
  const stops = readStops(renderHome(content));
  for (const role of content.experience.roles) {
    const chamber = stops.find(stop => stop.id === 'role-' + role.id);
    assert.equal(chamber.steps.map(step => step.caption).join(' '), role.contributions.map(c => c.text).join(' '));
    assert.deepEqual(chamber.links.map(link => link.url), role.relatedProjects.map(id => '#' + id));
    assert.ok(renderExperience(content, role.id).includes('data-chamber="../../#role-' + role.id + '"'));
  }
  assert.equal(stops.at(-1).links[0].url, '#experience');
});

test('empty or incomplete demonstration stages identify the invalid project field', () => {
  const content = loadContent();
  content.projects[0].steps = [];
  assert.throws(() => validateContent(content), /projects\[0\]\.steps/);
  content.projects[0].steps = [{ title: 'Replay the batch' }];
  assert.throws(() => validateContent(content), /steps\[0\]\.caption/);
});
