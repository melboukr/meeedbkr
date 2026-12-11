import type { createJourney } from './journey';
import { setupTheme, type Theme } from './theme';

type Journey = ReturnType<typeof createJourney>;
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const canvas = document.querySelector<HTMLCanvasElement>('#world')!;
const world = document.querySelector('.world')!;
const chapters = Array.from(document.querySelectorAll<HTMLElement>('.chapter'));
const stories = chapters.map((chapter) => chapter.querySelector<HTMLElement>('.project-story'));
const hudNumber = document.querySelector<HTMLElement>('#hud-number')!;
const hudStation = document.querySelector<HTMLElement>('#hud-station')!;
const meter = document.querySelector<HTMLElement>('.journey-meter')!;
const relay = document.querySelector<HTMLElement>('.relay')!;
const relayCopy = document.querySelector<HTMLElement>('.relay-copy')!;
const relayMessage = document.querySelector<HTMLElement>('#relay-message')!;
const routeGuidance: Record<string, string> = {
  start: 'I’m Relay. Follow the route to see how the systems were built.',
  mcp: 'Seventeen tools share one interface. The application can ask for a brief by date.',
  evidence: 'A separate evaluator checks each insight against its evidence.',
  retrieval: 'This archive combines keyword search with vector retrieval.',
  marketplace: 'Follow an order from the risk ranking back to the evidence behind it.',
  agents: 'A fake model makes it possible to test all five agent workflows offline.',
  taxi: 'Replaying January preserved both the row count and the original load timestamp.',
  end: 'That’s the last stop. You’ll find Mohammed’s work and profiles below.',
};

let theme: Theme;
let journey: Journey | undefined;
let progress = 0;
let lastDrawn = -1;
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
  const upcoming = chapters.findIndex((chapter) => chapter.offsetTop > position);
  if (upcoming < 1) {
    progress = upcoming < 0 ? chapters.length - 1 : 0;
  } else {
    const chapter = chapters[upcoming - 1];
    const next = chapters[upcoming];
    const local = (position - chapter.offsetTop) / (next.offsetTop - chapter.offsetTop);
    const hold = chapter.classList.contains('project-chapter') ? .68 : .31;
    const travel = Math.max(0, (local - hold) / (1 - hold));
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
  if (journey && (readingChanged || Math.abs(lastDrawn - cameraProgress) > .0001)) {
    journey.setProgress(cameraProgress);
    lastDrawn = cameraProgress;
  }
  meter.style.setProperty('--meter', String((progress + 1) / chapters.length));

  if (station === activeStop) return;
  activeStop = station;
  const chapter = chapters[station];
  world.setAttribute('data-station', chapter.id);
  hudStation.textContent = chapter.dataset.station ?? '';
  hudNumber.textContent = String(station + 1).padStart(2, '0');
  relayMessage.textContent = routeGuidance[chapter.id];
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
reducedMotion.addEventListener('change', () => {
  journey?.setReduced(reducedMotion.matches);
  queueUpdate();
});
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
    journey = createJourney(canvas);
    journey.setTheme(theme);
    journey.setReduced(reducedMotion.matches);
    lastDrawn = reducedMotion.matches ? activeStop : progress;
    journey.setProgress(lastDrawn);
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
