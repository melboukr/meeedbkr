import {
  AmbientLight, BoxGeometry, BufferGeometry, CircleGeometry, Color, CylinderGeometry,
  DirectionalLight, Group, Line, LineBasicMaterial, Mesh, MeshStandardMaterial,
  OrthographicCamera, Scene, SphereGeometry, TorusGeometry,
  Vector3, WebGLRenderer, type Material,
} from 'three';

export interface Observatory {
  focus(id: string, instant: boolean): Promise<void>;
  reset(instant: boolean): void;
  updateTheme(): void;
}

interface Landmark {
  id: string;
  position: Vector3;
  anchor: Vector3;
}

const TAU = Math.PI * 2;
const landmarkSlots = [
  ['mcp', -3.25, -2.12],
  ['evidence', 0.26, -3.12],
  ['retrieval', 3.25, -1.8],
  ['marketplace', 3.3, 2.08],
  ['agents', -0.22, 3.2],
  ['taxi', -3.38, 1.8],
] as const;
const overview = new Vector3(0, 0, 0);
const finishDuration = 440;
const clamp = (value: number, minimum: number, maximum: number) => Math.max(minimum, Math.min(maximum, value));

function readTheme() {
  const styles = getComputedStyle(document.documentElement);
  const color = (key: string) => styles.getPropertyValue('--scene-' + key).trim();
  return {
    background: color('bg'), ground: color('ground'), metal: color('metal'),
    shadow: color('shadow'), accent: color('accent'), blue: color('blue'),
  };
}

export function createObservatory(
  container: HTMLElement,
  links: HTMLAnchorElement[],
  onContextLost: () => void,
): Observatory | undefined {
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('webgl2', { alpha: false, antialias: true, powerPreference: 'low-power' });
  if (!context) return;

  const renderer = new WebGLRenderer({ canvas, context, alpha: false, antialias: true });
  const scene = new Scene();
  const camera = new OrthographicCamera();
  const world = new Group();
  scene.add(world);
  const ambient = new AmbientLight(0xffffff, 2);
  const sun = new DirectionalLight(0xffe2ce, 2.7);
  sun.position.set(-4, 9, 5);
  const fill = new DirectionalLight(0xaed9ff, 1.45);
  fill.position.set(5, 5, -5);
  scene.add(ambient, sun, fill);
  container.append(canvas);

  const base = new MeshStandardMaterial({ roughness: .88, metalness: .16 });
  const steel = new MeshStandardMaterial({ roughness: .53, metalness: .49 });
  const shadow = new MeshStandardMaterial({ roughness: .93 });
  const copper = new MeshStandardMaterial({ roughness: .45, metalness: .42, emissiveIntensity: .24 });
  const blue = new MeshStandardMaterial({ roughness: .5, metalness: .28, emissiveIntensity: .14 });
  const etched = new LineBasicMaterial({ transparent: true, opacity: .56 });
  const signal = new LineBasicMaterial({ transparent: true, opacity: .86 });

  function solid(parent: Group, material: Material, geometry: BoxGeometry | CylinderGeometry | TorusGeometry | SphereGeometry | CircleGeometry, x = 0, y = 0, z = 0) {
    const mesh = new Mesh(geometry, material);
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  }
  function path(parent: Group, points: Vector3[], material: LineBasicMaterial) {
    parent.add(new Line(new BufferGeometry().setFromPoints(points), material));
  }
  function ring(parent: Group, radius: number, height: number, material: LineBasicMaterial, sides = 64) {
    const points = Array.from({ length: sides + 1 }, (_, i) => {
      const angle = i / sides * TAU;
      return new Vector3(Math.cos(angle) * radius, height, Math.sin(angle) * radius);
    });
    path(parent, points, material);
  }

  const floor = solid(world, shadow, new CircleGeometry(7.4, 64), 0, -.31);
  floor.rotation.x = -Math.PI / 2;
  solid(world, shadow, new CylinderGeometry(4.66, 4.85, .3, 48), 0, -.16);
  solid(world, base, new CylinderGeometry(4.56, 4.66, .23, 48), 0, -.035);
  solid(world, steel, new CylinderGeometry(4.38, 4.48, .065, 48), 0, .107);
  solid(world, base, new CylinderGeometry(4.32, 4.32, .065, 48), 0, .155);
  ring(world, 4.27, .194, etched);
  ring(world, 3.62, .194, etched);
  ring(world, 2.12, .194, etched);
  ring(world, 1.88, .194, signal);
  for (let i = 0; i < 36; i++) {
    const angle = i * TAU / 36;
    const inner = i % 6 === 0 ? 4.08 : 4.18;
    path(world, [
      new Vector3(Math.cos(angle) * inner, .198, Math.sin(angle) * inner),
      new Vector3(Math.cos(angle) * 4.26, .198, Math.sin(angle) * 4.26),
    ], etched);
  }

  const tower = new Group();
  world.add(tower);
  solid(tower, shadow, new CylinderGeometry(1.68, 1.76, .18, 12), 0, .25);
  solid(tower, copper, new CylinderGeometry(1.49, 1.54, .09, 12), 0, .382);
  solid(tower, steel, new CylinderGeometry(1.28, 1.51, .46, 12), 0, .611);
  solid(tower, base, new CylinderGeometry(1.31, 1.3, .1, 12), 0, .883);
  solid(tower, shadow, new CylinderGeometry(1.06, 1.12, .35, 12), 0, 1.04);
  const dome = solid(tower, steel, new SphereGeometry(1.04, 24, 12, 0, TAU, 0, Math.PI / 2), 0, 1.19);
  dome.scale.y = .65;
  const spine = solid(tower, copper, new TorusGeometry(1.04, .018, 7, 64, Math.PI), 0, 1.203);
  spine.scale.y = .65;
  for (const height of [.485, .69, .91]) ring(tower, height === .91 ? 1.25 : 1.42 - height / 6, height, etched, 36);
  for (let i = 0; i < 8; i++) {
    const angle = i * TAU / 8;
    const window = solid(tower, blue, new BoxGeometry(.21, .13, .04), Math.sin(angle) * 1.35, .66, Math.cos(angle) * 1.35);
    window.rotation.y = angle;
  }

  const landmarks: Landmark[] = [];
  for (const [index, [id, x, z]] of landmarkSlots.entries()) {
    const platform = new Group();
    platform.position.set(x, 0, z);
    platform.rotation.y = -Math.atan2(z, x);
    world.add(platform);
    solid(platform, shadow, new CylinderGeometry(.59, .65, .14, 6), 0, .25);
    solid(platform, steel, new CylinderGeometry(.52, .55, .12, 6), 0, .365);
    ring(platform, .56, .42, signal, 6);

    if (id === 'mcp') {
      for (const offset of [-.28, 0, .28]) {
        solid(platform, steel, new BoxGeometry(.19, .67, .28), offset, .745);
        solid(platform, copper, new BoxGeometry(.13, .044, .029), offset, .96, .15);
        solid(platform, blue, new BoxGeometry(.11, .025, .03), offset, .84, .15);
      }
    } else if (id === 'evidence') {
      solid(platform, steel, new CylinderGeometry(.13, .21, .38, 10), 0, .61);
      const lens = solid(platform, copper, new TorusGeometry(.28, .038, 8, 30), 0, .91);
      lens.rotation.y = .52;
      solid(platform, blue, new SphereGeometry(.09, 12, 8), 0, .91);
    } else if (id === 'retrieval') {
      for (const height of [.535, .72, .905]) {
        solid(platform, steel, new BoxGeometry(.64, .13, .47), 0, height);
        solid(platform, blue, new BoxGeometry(.44, .025, .023), 0, height, .243);
      }
    } else if (id === 'marketplace') {
      for (let bar = 0; bar < 3; bar++) {
        const barHeight = .34 + .16 * bar;
        solid(platform, bar === 2 ? copper : steel, new BoxGeometry(.17, barHeight, .24), (bar - 1) * .21, .43 + barHeight / 2);
      }
    } else if (id === 'agents') {
      for (const [dx, dz] of [[-.24, .065], [.24, .065], [0, -.27]]) {
        solid(platform, blue, new SphereGeometry(.115, 12, 8), dx, .71, dz);
        solid(platform, steel, new CylinderGeometry(.043, .072, .22, 8), dx, .53, dz);
        path(platform, [new Vector3(dx, .71, dz), new Vector3(0, .96, 0)], signal);
      }
      solid(platform, copper, new SphereGeometry(.119, 12, 8), 0, .96);
    } else {
      solid(platform, steel, new BoxGeometry(.74, .06, .45), 0, .47);
      for (const rail of [-.13, .13]) {
        solid(platform, copper, new BoxGeometry(.66, .035, .036), 0, .517, rail);
      }
      solid(platform, blue, new BoxGeometry(.29, .185, .28), -.07, .638);
    }
    const radial = new Vector3(x, 0, z).normalize();
    const position = new Vector3(x, .65, z);
    const next = radial.clone().multiplyScalar(1.93).setY(.208);
    const kink = radial.clone().multiplyScalar(2.46).setY(.208);
    const end = position.clone().setY(.208);
    if (index % 2 === 0) kink.x += .09;
    path(world, [next, kink, end], signal);
    const labelOffsets = [
      [-.27, -.10], [.02, -.50], [.38, -.02], [.42, .09], [-.06, .41], [-.35, .16],
    ];
    const [dx, dz] = labelOffsets[index];
    landmarks.push({ id, position, anchor: new Vector3(x + dx, 1.24, z + dz) });
  }

  let width = 1;
  let height = 1;
  let frame: number | undefined;
  let selected: Landmark | undefined;
  let currentAngle = .13;
  let currentZoom = 1;
  const currentTarget = overview.clone();
  let disabled = false;
  let motion: {
    start: number; targetFrom: Vector3; targetTo: Vector3; fromAngle: number; toAngle: number;
    zoomFrom: number; zoomTo: number; done: () => void;
  } | undefined;
  const projected = new Vector3();

  function updateCamera() {
    const aspect = width / height;
    const fullHeight = Math.max(9.45, 10.35 / aspect);
    camera.left = -.5 * fullHeight * aspect;
    camera.right = .5 * fullHeight * aspect;
    camera.bottom = -.5 * fullHeight;
    camera.top = .5 * fullHeight;
    camera.near = .1;
    camera.far = 100;
    camera.zoom = currentZoom;
    camera.position.set(currentTarget.x + Math.sin(currentAngle) * 12, currentTarget.y + 12.6, currentTarget.z + Math.cos(currentAngle) * 12);
    camera.lookAt(currentTarget);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
  }

  function projectLinks() {
    for (const landmark of landmarks) {
      const link = links.find(item => item.dataset.project === landmark.id);
      if (!link) continue;
      projected.copy(landmark.anchor).project(camera);
      const left = clamp((projected.x * .5 + .5) * width, link.offsetWidth / 2 + 7, width - link.offsetWidth / 2 - 7);
      const top = clamp((.5 - projected.y * .5) * height, 24, height - 24);
      link.style.setProperty('--x', `${left / width * 100}%`);
      link.style.setProperty('--y', `${top / height * 100}%`);
    }
  }

  function draw(now: number) {
    frame = undefined;
    if (disabled) return;
    if (motion) {
      const step = clamp((now - motion.start) / finishDuration, 0, 1);
      const ease = 1 - (1 - step) ** 3;
      currentAngle = motion.fromAngle + (motion.toAngle - motion.fromAngle) * ease;
      currentZoom = motion.zoomFrom + (motion.zoomTo - motion.zoomFrom) * ease;
      currentTarget.lerpVectors(motion.targetFrom, motion.targetTo, ease);
      if (step === 1) {
        motion.done();
        motion = undefined;
      }
    }
    updateCamera();
    renderer.render(scene, camera);
    projectLinks();
    if (motion) schedule();
  }

  function schedule() {
    if (frame === undefined && !disabled) frame = requestAnimationFrame(draw);
  }
  function move(landmark: Landmark | undefined, instant: boolean): Promise<void> {
    selected = landmark;
    motion?.done();
    motion = undefined;
    if (disabled) return Promise.resolve();
    const target = selected ? selected.position.clone().multiplyScalar(.68) : overview;
    const angle = selected ? .13 + Math.atan2(selected.position.x, selected.position.z) * .19 : .13;
    const zoom = selected ? 1.4 : 1;
    if (instant || document.hidden) {
      currentAngle = angle;
      currentZoom = zoom;
      currentTarget.copy(target);
      schedule();
      return Promise.resolve();
    }
    return new Promise(resolve => {
      motion = { start: performance.now(), targetFrom: currentTarget.clone(), targetTo: target, fromAngle: currentAngle,
        toAngle: angle, zoomFrom: currentZoom, zoomTo: zoom, done: resolve };
      schedule();
    });
  }
  function size() {
    width = Math.max(container.clientWidth, 1);
    height = Math.max(container.clientHeight, 1);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, width < 640 ? 1.45 : 1.75));
    renderer.setSize(width, height, false);
    schedule();
  }
  function updateTheme() {
    const colors = readTheme();
    scene.background = new Color(colors.background);
    base.color.set(colors.ground);
    steel.color.set(colors.metal);
    shadow.color.set(colors.shadow);
    copper.color.set(colors.accent);
    copper.emissive.set(colors.accent);
    blue.color.set(colors.blue);
    blue.emissive.set(colors.blue);
    etched.color.set(colors.metal);
    signal.color.set(colors.accent);
    schedule();
  }

  const resize = new ResizeObserver(size);
  resize.observe(container);
  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    disabled = true;
    if (frame !== undefined) cancelAnimationFrame(frame);
    motion?.done();
    resize.disconnect();
    canvas.remove();
    for (const link of links) {
      link.style.removeProperty('--x');
      link.style.removeProperty('--y');
    }
    onContextLost();
  }, { once: true });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && motion) void move(selected, true);
  });
  size();
  updateTheme();
  return {
    focus: (id, instant) => move(landmarks.find(landmark => landmark.id === id), instant),
    reset: instant => { void move(undefined, instant); },
    updateTheme,
  };
}
