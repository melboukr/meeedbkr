import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { renderExperience, renderHome } from '../site/render.mjs';
import { validateContent } from '../site/validate.mjs';

function loadContent() {
  return JSON.parse(readFileSync(new URL('../content.json', import.meta.url), 'utf8'));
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
  assert.deepEqual(order, ['start', ...content.projects.map(entry => entry.id), 'end']);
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
