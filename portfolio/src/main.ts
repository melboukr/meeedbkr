import type { createJourney } from './journey';

type Theme = 'dark' | 'light';
type Journey = ReturnType<typeof createJourney>;
const root = document.documentElement;
const themePreference = window.matchMedia('(prefers-color-scheme: light)');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const themeButton = document.querySelector<HTMLButtonElement>('#theme-toggle')!;
const themeIcon = themeButton.querySelector('span')!;
const themeColor = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')!;
const canvas = document.querySelector<HTMLCanvasElement>('#world')!;
const world = document.querySelector('.world')!;
const chapters = Array.from(document.querySelectorAll<HTMLElement>('.chapter'));
const hud = document.querySelector<HTMLElement>('.journey-hud')!;
const hudNumber = document.querySelector<HTMLElement>('#hud-number')!;
const hudStation = document.querySelector<HTMLElement>('#hud-station')!;
const previous = document.querySelector<HTMLButtonElement>('#previous-stop')!;
const next = document.querySelector<HTMLButtonElement>('#next-stop')!;
const panel = document.querySelector<HTMLDialogElement>('#panel')!;
const panelBody = document.querySelector<HTMLElement>('#panel-body')!;
const closePanel = document.querySelector<HTMLButtonElement>('#close-panel')!;
const caseButtons = document.querySelectorAll<HTMLButtonElement>('.case-launch');

let theme: Theme;
let journey: Journey | undefined;
let activeStop = -1;
let progress = 0;
let panelName = '';
let frame = 0;

function updateTheme() {
  theme = root.dataset.theme === 'light' || (!root.dataset.theme && themePreference.matches) ? 'light' : 'dark';
  themeButton.setAttribute('aria-pressed', String(theme === 'light'));
  themeIcon.textContent = theme === 'light' ? '☾' : '☼';
  themeColor.content = theme === 'light' ? '#ebe4d8' : '#0f151b';
  journey?.setTheme(theme);
}

themeButton.hidden = false;
themeButton.addEventListener('click', () => {
  root.dataset.theme = theme === 'dark' ? 'light' : 'dark';
  try { localStorage.setItem('observatory-theme', root.dataset.theme); } catch {}
  updateTheme();
});
themePreference.addEventListener('change', updateTheme);
updateTheme();

function measureScroll() {
  frame = 0;
  const position = Math.max(0, window.scrollY);
  const upcoming = chapters.findIndex((chapter) => chapter.offsetTop > position);
  const last = chapters.length - 1;
  if (upcoming < 1) {
    progress = upcoming === -1 ? last : 0;
  } else {
    const start = chapters[upcoming - 1].offsetTop;
    const end = chapters[upcoming].offsetTop;
    progress = upcoming - 1 + (position - start) / (end - start);
  }
  const station = Math.round(progress);
  journey?.setProgress(reducedMotion.matches ? station : progress);
  if (station === activeStop) return;
  activeStop = station;
  world.setAttribute('data-station', chapters[station].id);
  document.body.classList.remove('over-installation');
  hudNumber.textContent = String(station).padStart(2, '0');
  hudStation.textContent = chapters[station].dataset.station ?? '';
  hud.style.setProperty('--progress', String(station + 1));
  previous.disabled = station === 0;
  next.disabled = station === last;
}

function queueScroll() {
  if (!frame) frame = requestAnimationFrame(measureScroll);
}

function goTo(index: number, focus = false) {
  const chapter = chapters[index];
  if (!chapter) return;
  if (location.hash !== '#' + chapter.id) history.pushState(null, '', '#' + chapter.id);
  chapter.scrollIntoView({ block: 'start', behavior: reducedMotion.matches ? 'instant' : 'smooth' });
  if (focus) {
    const heading = chapter.querySelector<HTMLElement>('h1, h2')!;
    heading.tabIndex = -1;
    heading.focus({ preventScroll: true });
  }
}

function showPanel(name: string) {
  panelBody.replaceChildren();
  panelName = name;
  const source = document.querySelector<HTMLElement>(`[data-panel-content="${name}"]`);
  if (source) {
    const contents = source.cloneNode(true) as HTMLElement;
    contents.querySelectorAll('[id]').forEach((element) => element.removeAttribute('id'));
    panelBody.append(contents);
    const current = contents.querySelector(`a[href="#${chapters[activeStop]?.id}"]`);
    current?.setAttribute('aria-current', 'location');
  } else {
    const chapter = chapters.find((stop) => stop.id === name)!;
    const heading = chapter.querySelector('h2')!.cloneNode(true) as HTMLElement;
    const caseContent = chapter.querySelector('.case-content')!.cloneNode(true);
    panelBody.append(heading, caseContent);
  }
  panelBody.querySelector('h2')!.id = 'panel-title';
  panel.showModal();
  panel.scrollTop = 0;
  closePanel.focus();
}

for (const link of document.querySelectorAll<HTMLAnchorElement>('a[href^="#"]')) {
  link.addEventListener('click', (event) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const id = link.hash.slice(1);
    const index = chapters.findIndex((chapter) => chapter.id === id);
    if (index >= 0) {
      event.preventDefault();
      goTo(index, true);
    } else if (id === 'projects' || id === 'experience') {
      event.preventDefault();
      showPanel(id);
    }
  });
}

function overInstallation(event: MouseEvent) {
  return Boolean(!panel.open && event.target instanceof Element
    && !event.target.closest('.chapter-copy, .site-header, .journey-hud, dialog, .skip-link')
    && journey?.hitsInstallation(event.clientX, event.clientY));
}

document.addEventListener('pointermove', (event) => {
  if (event.pointerType !== 'mouse') return;
  document.body.classList.toggle('over-installation', overInstallation(event));
}, { passive: true });
document.addEventListener('click', (event) => {
  if (!overInstallation(event)) return;
  if (activeStop === 0) goTo(1, true);
  else chapters[activeStop].querySelector<HTMLButtonElement>('.case-launch')?.click();
});

panel.addEventListener('click', (event) => {
  if (event.target === panel) panel.close();
  if (!(event.target instanceof Element)) return;
  const link = event.target.closest<HTMLAnchorElement>('.route-index a');
  if (!link || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  panel.close();
  goTo(chapters.findIndex((chapter) => '#' + chapter.id === link.hash), true);
});
panel.addEventListener('close', () => { panelName = ''; });
closePanel.addEventListener('click', () => panel.close());

caseButtons.forEach((button) => {
  button.hidden = false;
  button.addEventListener('click', () => showPanel(button.dataset.case!));
});
previous.addEventListener('click', () => goTo(activeStop - 1));
next.addEventListener('click', () => goTo(activeStop + 1));
document.addEventListener('keydown', (event) => {
  if (panel.open || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || event.defaultPrevented) return;
  if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
  event.preventDefault();
  goTo(activeStop + (event.key === 'ArrowRight' ? 1 : -1));
});

window.addEventListener('scroll', queueScroll, { passive: true });
window.addEventListener('resize', queueScroll);
reducedMotion.addEventListener('change', queueScroll);
root.classList.add('has-interface');
hud.hidden = false;
measureScroll();

function restoreAnchor() {
  const id = location.hash.slice(1);
  const chapter = chapters.find((stop) => stop.id === id);
  if (chapter) chapter.scrollIntoView({ block: 'start', behavior: 'instant' });
  else if (id === 'projects' || id === 'experience') showPanel(id);
  queueScroll();
}
restoreAnchor();

window.addEventListener('popstate', () => {
  if (panel.open) panel.close();
  restoreAnchor();
});

canvas.addEventListener('webglcontextlost', () => {
  journey = undefined;
  canvas.hidden = true;
  world.classList.remove('is-rendered');
});

const debug = window as Window & {
  render_game_to_text?: () => string;
  advanceTime?: (ms: number) => void;
};
debug.render_game_to_text = () => JSON.stringify({
  station: chapters[activeStop]?.id,
  routePosition: Math.round(progress * 100) / 100,
  totalStations: chapters.length,
  navigation: ['scroll', 'ArrowLeft', 'ArrowRight', 'Projects'],
  theme,
  panel: panelName || null,
  world: journey ? '3D' : 'static',
  reducedMotion: reducedMotion.matches,
});
debug.advanceTime = (ms) => {
  if (frame) cancelAnimationFrame(frame);
  measureScroll();
  journey?.advanceTime(ms);
};

void import('./journey').then(({ createJourney }) => {
  try {
    canvas.hidden = false;
    journey = createJourney(canvas);
    journey.setTheme(theme);
    journey.setProgress(reducedMotion.matches ? activeStop : progress);
    journey.advanceTime(16);
    world.classList.add('is-rendered');
  } catch {
    canvas.hidden = true;
  }
}).catch(() => {
  canvas.hidden = true;
});
