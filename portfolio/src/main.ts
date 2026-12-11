type World = ReturnType<typeof import('./capsule-world').createCapsuleWorld>;
type Stop = Parameters<typeof import('./capsule-world').createCapsuleWorld>[1][number];

const canvas = document.querySelector<HTMLCanvasElement>('#world')!;
const stops: readonly Stop[] = JSON.parse(document.querySelector('#capsule-stops')!.textContent!);
const sections = Array.from(document.querySelectorAll<HTMLElement>('.capsule-stop'));
const motion = matchMedia('(prefers-reduced-motion: reduce)');
let world: World | undefined;
let offsets: number[] = [];
let position = 0;
let inspection = 0;
const overviewDistance = 16;
const stepDistance = 54;
const resultDistance = 16;

function chapterSpan(index: number) {
  const stepCount = stops[index].steps?.length ?? 0;
  const demo = stepCount ? overviewDistance + stepDistance * stepCount + resultDistance : 0;
  const passage = motion.matches ? 100 : 155;
  return { demo, passage, total: demo + passage };
}

let frame = 0;
let lastTime = 0;
let scrollDirty = true;

function measure() {
  sections.forEach((section, index) => {
    const { total } = chapterSpan(index);
    section.style.setProperty('--span', String(total));
  });
  offsets = sections.map(section => section.getBoundingClientRect().top + scrollY);
  scrollDirty = true;
}

function readScroll() {
  const upcoming = offsets.findIndex(offset => offset > scrollY + 1);
  if (upcoming <= 0) {
    position = upcoming < 0 ? stops.length - 1 : 0;
    inspection = 0;
    return;
  }
  const index = upcoming - 1;
  const clamp = (value: number) => Math.max(0, Math.min(1, value));
  const span = chapterSpan(index);
  const local = span.total * clamp((scrollY - offsets[index]) / (offsets[upcoming] - offsets[index]));
  const fraction = clamp((local - span.demo) / span.passage);
  const travel = clamp((fraction - .12) / .84);
  position = index + (motion.matches ? Math.round(travel) : travel);

  const count = stops[index].steps?.length ?? 0;
  inspection = count && position === index ? clamp((local - overviewDistance) / (stepDistance * count)) : 0;
  if (motion.matches && inspection > 0 && inspection < 1) {
    // Still frames show each operation after it completes, without sweeping through it.
    const step = Math.floor(inspection * count);
    inspection = step === count - 1 ? 1 : (step + .995) / count;
  }
}

function draw(now: number) {
  frame = 0;
  if (!world || document.hidden) return;
  const moved = scrollDirty;
  if (moved) {
    readScroll();
    world.setProgress(position, inspection);
    scrollDirty = false;
  }
  if (motion.matches) world.render();
  else if (moved || now - lastTime >= 32 || lastTime === 0) {
    world.advanceTime(lastTime ? Math.min(80, now - lastTime) : 0);
    lastTime = now;
  }
  if (!motion.matches) frame = requestAnimationFrame(draw);
}

function schedule() {
  if (world && !document.hidden && !frame) frame = requestAnimationFrame(draw);
}

function refresh() {
  scrollDirty = true;
  schedule();
}

function hashTarget() {
  const id = location.hash.slice(1);
  return id && document.getElementById(id)?.closest<HTMLElement>('.capsule-stop');
}

function showArchive() {
  const current = sections[Math.round(position)];
  if (frame) cancelAnimationFrame(frame);
  frame = 0;
  document.body.classList.remove('capsule-ready', 'capsule-loading');
  canvas.hidden = true;
  const previous = world;
  world = undefined;
  previous?.dispose();
  const destination = previous ? current : hashTarget() || current;
  destination?.scrollIntoView();
}

window.addEventListener('scroll', refresh, { passive: true });
window.addEventListener('resize', () => { measure(); refresh(); });
document.addEventListener('visibilitychange', () => {
  if (frame) cancelAnimationFrame(frame);
  frame = lastTime = 0;
  schedule();
});
motion.addEventListener('change', () => {
  world?.setReduced(motion.matches);
  measure();
  lastTime = 0;
  refresh();
});
canvas.addEventListener('webglcontextlost', showArchive);

document.addEventListener('focusin', event => {
  if (!world || !(event.target instanceof HTMLAnchorElement)) return;
  const section = event.target.closest<HTMLElement>('.capsule-stop');
  if (!section) return;
  section.scrollIntoView({ block: 'start', behavior: 'instant' });
  world.setFocusedLink(event.target.getAttribute('href'));
  refresh();
});
document.addEventListener('focusout', () => { world?.setFocusedLink(null); refresh(); });

let press: { x: number; y: number; scroll: number } | undefined;
canvas.addEventListener('pointerdown', event => {
  press = event.isPrimary ? { x: event.clientX, y: event.clientY, scroll: scrollY } : undefined;
});
canvas.addEventListener('pointercancel', () => { press = undefined; });
canvas.addEventListener('pointerup', event => {
  const start = press;
  press = undefined;
  if (!world || !start || !event.isPrimary || event.button !== 0 ||
      Math.hypot(event.clientX - start.x, event.clientY - start.y) > 8 || Math.abs(scrollY - start.scroll) > 5) return;
  const url = world.linkAt(event.clientX, event.clientY);
  if (url) window.location.assign(url);
});
canvas.addEventListener('pointermove', event => {
  if (world && event.pointerType === 'mouse') canvas.style.cursor = world.linkAt(event.clientX, event.clientY) ? 'pointer' : '';
});

window.addEventListener('keydown', event => {
  if (!world || event.ctrlKey || event.metaKey || event.altKey || event.defaultPrevented) return;
  if (event.key === 'PageDown' || event.key === 'PageUp') {
    event.preventDefault();
    const direction = event.key === 'PageDown' ? 1 : -1;
    // One press advances one demonstration stage, even if the canvas has focus.
    window.scrollBy({ top: direction * innerHeight * stepDistance / 100, behavior: 'instant' });
    return;
  }
  if (event.key.toLowerCase() !== 'f' || event.repeat) return;
  if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
  else void document.documentElement.requestFullscreen?.().catch(() => {});
});

const debug = window as Window & {
  render_game_to_text?: () => string;
  advanceTime?: (milliseconds: number) => void;
};
debug.render_game_to_text = () => JSON.stringify({
  mode: world ? 'capsule' : 'archive', station: stops[Math.round(position)].id,
  passage: world?.getPassage() ?? null,
  demonstration: world?.getInspection() ?? null,
  position: Number(position.toFixed(3)), totalStops: stops.length, reducedMotion: motion.matches,
  coordinates: 'The camera follows the archive passage toward negative Z. Positive Y is up.',
});
debug.advanceTime = ms => {
  if (!world) return;
  readScroll();
  world.setProgress(position, inspection);
  world.advanceTime(motion.matches ? 0 : Math.max(0, ms));
};

async function enter() {
  try {
    document.body.classList.add('capsule-loading');
    const { createCapsuleWorld } = await import('./capsule-world');
    await document.fonts.ready;
    const target = hashTarget() || [...sections].reverse().find(section => section.getBoundingClientRect().top <= 1);
    canvas.hidden = false;
    world = createCapsuleWorld(canvas, stops, motion.matches, document.documentElement.dataset.theme === 'light');
    document.body.classList.replace('capsule-loading', 'capsule-ready');
    measure();
    target?.scrollIntoView({ block: 'start', behavior: 'instant' });
    draw(performance.now());
  } catch {
    showArchive();
  }
}
void enter();
