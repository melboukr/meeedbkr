import type { Observatory } from './observatory';

const root = document.documentElement;
const systemTheme = matchMedia('(prefers-color-scheme: light)');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const themeToggle = document.querySelector<HTMLButtonElement>('#theme-toggle')!;
const themeLabel = document.querySelector<HTMLElement>('#theme-label')!;
const stage = document.querySelector<HTMLElement>('#stage')!;
const scene = document.querySelector<HTMLElement>('#scene')!;
const status = document.querySelector<HTMLElement>('#scene-status')!;
const reset = document.querySelector<HTMLButtonElement>('#scene-reset')!;
const landmarks = [...document.querySelectorAll<HTMLAnchorElement>('[data-project]')];
const projects = new Map(landmarks.map(link => [link.hash, link]));
let observatory: Observatory | undefined;
let navigation = 0;

function syncTheme() {
  const light = root.dataset.theme === 'light' || (!root.dataset.theme && systemTheme.matches);
  themeToggle.setAttribute('aria-pressed', String(light));
  themeToggle.title = light ? 'Switch to dark theme' : 'Switch to light theme';
  themeLabel.textContent = light ? 'Dark' : 'Light';
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', light ? '#f4f1eb' : '#101518');
  observatory?.updateTheme();
}

themeToggle.hidden = false;
themeToggle.addEventListener('click', () => {
  const theme = themeToggle.getAttribute('aria-pressed') === 'true' ? 'dark' : 'light';
  root.dataset.theme = theme;
  try { localStorage.setItem('observatory-theme', theme); } catch { /* In-memory choice still applies. */ }
  syncTheme();
});
systemTheme.addEventListener('change', syncTheme);
syncTheme();

function openProject(hash: string, moveFocus: boolean) {
  if (!projects.has(hash)) return;
  const project = document.getElementById(hash.slice(1));
  const detail = project?.querySelector<HTMLDetailsElement>('details');
  if (!project || !detail) return;
  detail.open = true;
  project.scrollIntoView({ block: 'start', behavior: reducedMotion.matches ? 'instant' : 'smooth' });
  if (moveFocus) detail.querySelector('summary')?.focus({ preventScroll: true });
}

function restoreMap() {
  delete stage.dataset.focused;
  reset.hidden = true;
  for (const link of landmarks) link.removeAttribute('aria-current');
  observatory?.reset(reducedMotion.matches);
}

function fallback() {
  navigation += 1;
  delete stage.dataset.renderer;
  status.textContent = 'Project map';
  const hash = location.hash;
  restoreMap();
  if (projects.has(hash)) openProject(hash, false);
}

for (const link of landmarks) {
  link.addEventListener('click', async event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
    event.preventDefault();
    const hash = link.hash;
    const current = ++navigation;
    if (location.hash !== hash) history.pushState(null, '', hash);
    if (observatory && stage.dataset.renderer === '3d') {
      for (const item of landmarks) item.removeAttribute('aria-current');
      link.setAttribute('aria-current', 'location');
      stage.dataset.focused = 'true';
      reset.hidden = false;
      await observatory.focus(hash.slice(1), reducedMotion.matches);
    }
    if (current === navigation) openProject(hash, true);
  });
}
reset.addEventListener('click', () => {
  navigation += 1;
  restoreMap();
  landmarks[0]?.focus({ preventScroll: true });
});
window.addEventListener('hashchange', () => {
  navigation += 1;
  restoreMap();
  openProject(location.hash, false);
});
if (projects.has(location.hash)) requestAnimationFrame(() => openProject(location.hash, false));

async function loadObservatory() {
  try {
    const { createObservatory } = await import('./observatory');
    observatory = createObservatory(scene, landmarks, fallback);
    if (observatory) {
      stage.dataset.renderer = '3d';
      status.textContent = '3D map';
    }
  } catch {
    fallback();
  }
}
if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver(entries => {
    if (!entries.some(entry => entry.isIntersecting)) return;
    observer.disconnect();
    void loadObservatory();
  }, { rootMargin: '120px' });
  observer.observe(stage);
} else {
  void loadObservatory();
}
