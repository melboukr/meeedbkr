import type { createJourney } from './journey';
import { setupTheme, type Theme } from './theme';

type Journey = ReturnType<typeof createJourney>;
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const canvas = document.querySelector<HTMLCanvasElement>('#world')!;
const world = document.querySelector('.world')!;
const chapters = Array.from(document.querySelectorAll<HTMLElement>('.chapter'));
const fallbackStops = Array.from(document.querySelectorAll('.plan-stop')).reverse();
const stories = chapters.map((chapter) => chapter.querySelector<HTMLElement>('.project-story'));
const hudNumber = document.querySelector<HTMLElement>('#hud-number')!;
const hudStation = document.querySelector<HTMLElement>('#hud-station')!;
const meter = document.querySelector<HTMLElement>('.journey-meter')!;
const relay = document.querySelector<HTMLElement>('.relay')!;
const relayCopy = document.querySelector<HTMLElement>('.relay-copy')!;
const relayMessage = document.querySelector<HTMLElement>('#relay-message')!;
let theme: Theme;
let journey: Journey | undefined;
let progress = 0;
let lastDrawn = -1;
let inspection = 0;
let lastInspection = -1;
let reading = false;
let activeStop = -1;
let frame = 0;
let relayFrame = 0;
let relayUntil = 0;

setupTheme((preference) => {
  theme = preference;
  journey?.setTheme(preference);
});

function animateRelay(now: number) {
  relayFrame = 0;
  if (!journey || document.hidden || reducedMotion.matches) return;
  if (!frame) journey.refresh();
  if (now < relayUntil) relayFrame = requestAnimationFrame(animateRelay);
}

function wakeRelay() {
  if (!journey || reducedMotion.matches) return;
  relayUntil = performance.now() + 670;
  if (!relayFrame) relayFrame = requestAnimationFrame(animateRelay);
}

function update() {
  frame = 0;
  const position = Math.max(0, window.scrollY);
  inspection = 0;
  const upcoming = chapters.findIndex((chapter) => chapter.offsetTop > position);
  if (upcoming < 1) {
    progress = upcoming < 0 ? chapters.length - 1 : 0;
  } else {
    const chapter = chapters[upcoming - 1];
    const next = chapters[upcoming];
    const height = next.offsetTop - chapter.offsetTop;
    const story = stories[upcoming - 1];
    const offset = position - chapter.offsetTop;
    // Hold the camera while the visitor reads. Longer JSON descriptions need a longer stop.
    const departure = story
      ? Math.min(height - 1, story.offsetTop + story.offsetHeight - innerHeight * .42)
      : height * .31;
    if (story) {
      const arrival = story.offsetTop - innerHeight * .78;
      inspection = Math.min(1, Math.max(0, (offset - arrival) / Math.max(1, departure - arrival)));
    }
    const travel = Math.max(0, (offset - departure) / (height - departure));
    const eased = travel * travel * (3 - 2 * travel);
    progress = upcoming - 1 + eased;
  }

  const station = Math.round(progress);
  const story = stories[station];
  const storyStart = story ? chapters[station].offsetTop + story.offsetTop : 0;
  const atStory = Boolean(story && position >= storyStart - window.innerHeight * .3 && position < storyStart + story.offsetHeight);
  const readingChanged = reading !== atStory;
  if (readingChanged) {
    reading = atStory;
    relay.classList.toggle('is-reading', reading);
    wakeRelay();
  }

  const cameraProgress = reducedMotion.matches ? station : progress;
  const reveal = reducedMotion.matches ? 1 : inspection;
  if (journey && (readingChanged || Math.abs(lastDrawn - cameraProgress) > .0001 || Math.abs(lastInspection - reveal) > .0001)) {
    journey.setProgress(cameraProgress, reveal);
    lastInspection = reveal;
    lastDrawn = cameraProgress;
  }
  meter.style.setProperty('--meter', String((progress + 1) / chapters.length));

  if (station === activeStop) return;
  fallbackStops[activeStop]?.classList.remove('is-active');
  fallbackStops[station]?.classList.add('is-active');
  activeStop = station;
  const chapter = chapters[station];
  world.setAttribute('data-station', chapter.id);
  hudStation.textContent = chapter.dataset.station ?? '';
  hudNumber.textContent = String(station + 1).padStart(2, '0');
  relayMessage.textContent = chapter.dataset.guidance ?? '';
  relayCopy.getAnimations().forEach((animation) => animation.cancel());
  if (!reducedMotion.matches) relayCopy.animate({ opacity: [.36, 1] }, { duration: 260, easing: 'ease-out' });
  wakeRelay();
}

function queueUpdate() {
  if (!frame) frame = requestAnimationFrame(update);
}

window.addEventListener('scroll', queueUpdate, { passive: true });
window.addEventListener('resize', queueUpdate);
window.addEventListener('hashchange', queueUpdate);
void document.fonts.ready.then(queueUpdate);
reducedMotion.addEventListener('change', () => {
  journey?.setReduced(reducedMotion.matches);
  queueUpdate();
});
document.body.classList.add('is-guided');
meter.style.setProperty('--stops', String(chapters.length));
relay.hidden = false;
update();

canvas.addEventListener('webglcontextlost', () => {
  journey = undefined;
  canvas.hidden = true;
  world.classList.remove('is-rendered', 'has-relay');
  document.body.classList.remove('has-relay');
});

const debug = window as Window & {
  render_game_to_text?: () => string;
  advanceTime?: (ms: number) => void;
};
debug.render_game_to_text = () => JSON.stringify({
  station: chapters[activeStop]?.id,
  routePosition: Math.round(progress * 100) / 100,
  totalStations: chapters.length,
  navigation: 'scroll',
  relay: relayMessage.textContent,
  theme,
  world: journey ? '3D' : 'static',
  reducedMotion: reducedMotion.matches,
});
debug.advanceTime = (ms) => {
  if (frame) cancelAnimationFrame(frame);
  update();
  journey?.advanceTime(ms);
};

void import('./journey').then(({ createJourney }) => {
  try {
    canvas.hidden = false;
    const projects = chapters.filter(chapter => chapter.classList.contains('project-chapter')).map(chapter => ({
      id: chapter.id,
      category: chapter.dataset.category ?? '',
      scene: chapter.dataset.scene,
      exhibit: chapter.dataset.exhibit ? JSON.parse(chapter.dataset.exhibit) : undefined,
    }));
    journey = createJourney(canvas, projects);
    journey.setTheme(theme);
    journey.setReduced(reducedMotion.matches);
    lastDrawn = reducedMotion.matches ? activeStop : progress;
    lastInspection = reducedMotion.matches ? 1 : inspection;
    journey.setProgress(lastDrawn, lastInspection);
    world.classList.add('is-rendered', 'has-relay');
    document.body.classList.add('has-relay');
    wakeRelay();
  } catch {
    journey = undefined;
    canvas.hidden = true;
  }
}).catch(() => {
  canvas.hidden = true;
});
