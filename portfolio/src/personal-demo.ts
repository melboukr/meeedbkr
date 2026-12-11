import * as THREE from 'three';

type Metric = { label: string; value: number };
type Demo = { object: THREE.Group; setProgress(value: number): void };

const point = (x: number, y: number, z = 0) => new THREE.Vector3(x, y, z);
const ease = (value: number) => THREE.MathUtils.smoothstep(value, 0, 1);
const step = (value: number, index: number) => ease(THREE.MathUtils.clamp(value * 3 - index, 0, 1));
const mix = (from: number, to: number, amount: number) => THREE.MathUtils.lerp(from, to, amount);

function buildParts() {
  const object = new THREE.Group();
  const solid = (color: number, roughness = .39) =>
    new THREE.MeshStandardMaterial({ color, metalness: .48, roughness });
  const lit = (color: number) =>
    new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: .38, metalness: .25, roughness: .34 });
  const dark = solid(0x17283c, .52);
  const steel = solid(0x425976);
  const slate = solid(0x2e526a);
  const brass = solid(0xa26e3c);
  const cyan = lit(0x59e7dc);
  const amber = lit(0xffb85e);
  const glow = lit(0x9cddff);
  const disabled = solid(0x355064, .58);
  const unitBox = new THREE.BoxGeometry(1, 1, 1);
  const unitCylinder = new THREE.CylinderGeometry(1, 1, 1, 24);
  const unitChip = new THREE.CylinderGeometry(1, 1, 1, 6);
  const sphere = new THREE.IcosahedronGeometry(1, 1);

  function mesh(parent: THREE.Group, geometry: THREE.BufferGeometry, material: THREE.Material, x: number, y: number, z: number) {
    const result = new THREE.Mesh(geometry, material);
    result.position.set(x, y, z);
    parent.add(result);
    return result;
  }

  function box(parent: THREE.Group, x: number, y: number, z: number, w: number, h: number, d: number, material: THREE.Material) {
    const result = mesh(parent, unitBox, material, x, y, z);
    result.scale.set(w, h, d);
    return result;
  }

  function cylinder(parent: THREE.Group, x: number, y: number, z: number, radius: number, height: number, material: THREE.Material) {
    const result = mesh(parent, unitCylinder, material, x, y, z);
    result.scale.set(radius, height, radius);
    return result;
  }

  function token(parent: THREE.Group, x: number, y: number, z: number, radius: number, material: THREE.Material) {
    const result = mesh(parent, unitChip, material, x, y, z);
    result.rotation.x = Math.PI / 2;
    result.scale.set(radius, .15, radius);
    return result;
  }

  function frame(parent: THREE.Group, x: number, y: number, z: number, w: number, h: number, accent = brass) {
    box(parent, x, y, z, w, h, .26, dark);
    for (const direction of [-1, 1]) {
      box(parent, x + direction * w / 2, y, z + .14, .065, h, .08, steel);
      box(parent, x, y + direction * h / 2, z + .14, w, .065, .08, accent);
    }
  }

  function track(points: THREE.Vector3[], material = slate, thickness = .047) {
    const path = new THREE.CatmullRomCurve3(points, false, 'centripetal');
    mesh(object, new THREE.TubeGeometry(path, 32, thickness, 6, false), material, 0, 0, 0);
    return path;
  }

  function bead(size: number, material: THREE.Material) {
    const result = mesh(object, sphere, material, 0, 0, 0);
    result.scale.setScalar(size);
    return result;
  }

  function pin(parent: THREE.Group, x: number, y: number, z: number, color: THREE.Material) {
    return box(parent, x, y, z, .19, .085, .10, color);
  }

  function base(width: number, accent: THREE.Material) {
    box(object, 0, -2.57, -.29, width, .37, 2.50, dark);
    box(object, 0, -2.36, -.29, width - .24, .09, 2.39, steel);
    box(object, 0, -2.51, 1.00, width - .58, .066, .11, accent);
  }

  return { object, dark, steel, slate, brass, cyan, amber, glow, disabled, box, cylinder, token, frame, track, bead, pin, base };
}

function setPulse(pulse: THREE.Object3D, path: THREE.Curve<THREE.Vector3>, progress: number) {
  pulse.visible = progress > .002 && progress < .998;
  path.getPointAt(progress, pulse.position);
}

function metricBadge(parent: THREE.Group, metric: Metric, x: number, y: number, color: string) {
  if (typeof document === 'undefined') return undefined;
  const canvas = document.createElement('canvas');
  canvas.width = 320;
  canvas.height = 126;
  const context = canvas.getContext('2d');
  if (!context) return undefined;
  context.fillStyle = '#111e2d';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.strokeStyle = color;
  context.lineWidth = 4;
  context.strokeRect(3, 3, 314, 120);
  context.fillStyle = color;
  context.textAlign = 'center';
  context.font = '800 53px system-ui';
  context.fillText(`${metric.value}%`, 160, 64, 272);
  context.font = '650 28px system-ui';
  context.fillText(metric.label, 160, 101, 268);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const badge = new THREE.Mesh(new THREE.PlaneGeometry(1.24, .49), new THREE.MeshBasicMaterial({ map: texture, toneMapped: false }));
  badge.position.set(x, y, 1.03);
  parent.add(badge);
  return badge;
}

function marketplace(rows: readonly Metric[]): Demo {
  const p = buildParts();
  const { object } = p;
  p.base(9.05, p.cyan);

  // An input sorter passes two color-coded order groups to a common ranking board.
  p.frame(object, -3.40, .09, -.26, 1.50, 3.43);
  for (const y of [-.85, .95]) {
    p.box(object, -3.40, y, .42, 1.42, .15, 1.13, p.steel);
    p.box(object, -3.40, y + .09, 1.01, 1.20, .055, .07, y > 0 ? p.cyan : p.amber);
  }
  const packets = Array.from({ length: 6 }, (_, index) => {
    const packet = new THREE.Group();
    const color = index % 2 ? p.cyan : p.amber;
    p.box(packet, 0, 0, 0, .42, .28, .23, p.brass);
    p.box(packet, 0, 0, .13, .31, .17, .045, color);
    object.add(packet);
    return packet;
  });

  const inputRoutes = [-.78, 1.12].map(y => p.track([
    point(-3.06, y, 1.01), point(-2.65, y, .93), point(-2.38, y * .62, .45),
  ]));
  const inputSignals = [p.bead(.12, p.amber), p.bead(.12, p.cyan)];
  p.frame(object, -.76, .06, -.45, 3.25, 4.12, p.steel);
  for (const y of [-1.72, -.82, .08, .98, 1.88]) p.box(object, -.76, y, -.26, 2.92, .035, .06, p.slate);
  const bars = rows.slice(0, 2).map((metric, index) => {
    const x = -1.49 + index * 1.36;
    const material = index ? p.amber : p.cyan;
    const bar = p.box(object, x, -1.72, .27, .78, .01, .83, material);
    const cap = p.box(object, x, -1.72, .27, .96, .10, .99, p.steel);
    const badge = metricBadge(object, metric, x, -.1, index ? '#ffbd77' : '#79f5e8');
    return { bar, cap, badge, height: 3.60 * metric.value / 100 };
  });

  // The same sealed snapshot feeds both destinations.
  const snapshot = new THREE.Group();
  object.add(snapshot);
  p.token(snapshot, 0, 0, 0, .56, p.steel);
  const seal = p.token(snapshot, 0, 0, .16, .39, p.cyan);
  p.frame(object, 3.41, 1.04, -.31, 1.50, 1.05, p.cyan);
  p.box(object, 3.41, 1.04, -.10, 1.02, .056, .08, p.slate);
  const dashboard = [
    p.box(object, 3.14, 1.14, -.07, .13, .25, .08, p.disabled),
    p.box(object, 3.40, 1.18, -.07, .13, .34, .08, p.disabled),
    p.box(object, 3.66, 1.10, -.07, .13, .17, .08, p.disabled),
  ];
  p.frame(object, 3.41, -.92, -.31, 1.50, .92, p.cyan);
  const chat = [3.13, 3.41, 3.69].map(x => p.pin(object, x, -.93, -.08, p.disabled));
  p.box(object, 3.02, -1.43, -.16, .14, .22, .1, p.steel).rotation.z = -.56;
  const routes = [1.04, -.92].map(y => p.track([point(1.53, .03, 1.07), point(2.26, y, .75), point(2.62, y, .15)]));
  const broadcasts = routes.map(() => p.bead(.19, p.glow));

  return { object, setProgress(value) {
    const group = step(value, 0);
    const rank = step(value, 1);
    const publish = step(value, 2);
    packets.forEach((packet, index) => {
      const offset = index % 2 ? 1 : -1;
      const slot = Math.floor(index / 2);
      const move = ease((value * 3 - index * .035) / .8);
      packet.position.set(
        mix(-3.91 + (slot % 2) * .59, -3.74 + slot * .32, move),
        mix(1.65 - index * .53, offset * .90 + .24, move),
        mix(.87 - slot * .17, .47 + slot * .13, group),
      );
      packet.rotation.z = (1 - move) * offset * .27;
    });
    inputRoutes.forEach((route, index) => setPulse(inputSignals[index], route, ease(rank * 2.1)));
    bars.forEach(({ bar, cap, badge, height }) => {
      const rise = Math.max(.01, height * rank);
      bar.scale.y = rise;
      bar.position.y = -1.72 + rise / 2;
      cap.position.y = -1.72 + rise;
      if (badge) {
        badge.visible = rank > .82;
        badge.position.y = cap.position.y + .42;
      }
    });
    snapshot.position.set(mix(.90, 1.53, ease(publish * 2.3)), .03, 1.1);
    snapshot.scale.setScalar(.55 + publish * .45);
    seal.visible = publish > .35;
    const sharedDelivery = ease(publish * 2 - .53);
    routes.forEach((route, index) => setPulse(broadcasts[index], route, sharedDelivery));
    for (const indicator of [...dashboard, ...chat]) indicator.material = sharedDelivery > .91 ? p.cyan : p.disabled;
  } };
}

function orchestrator(): Demo {
  const p = buildParts();
  const { object } = p;
  p.base(8.73, p.amber);
  p.frame(object, -3.15, .13, -.33, 1.70, 2.01, p.steel);
  p.box(object, -3.15, .13, .01, 1.20, 1.48, .31, p.dark);
  for (const x of [-3.92, -2.38]) {
    for (const y of [-.50, -.07, .36, .79]) p.pin(object, x, y, -.02, p.brass);
  }

  function module(material: THREE.Material) {
    const chip = new THREE.Group();
    p.box(chip, 0, 0, 0, 1.16, 1.35, .45, p.steel);
    p.token(chip, 0, 0, .27, .43, material);
    for (const side of [-1, 1]) {
      for (const y of [-.37, -.10, .17, .44]) p.box(chip, side * .57, y, .10, .14, .075, .23, p.brass);
    }
    object.add(chip);
    return chip;
  }

  const live = module(p.cyan);
  const fake = module(p.amber);
  const trace = p.track([
    point(-2.46, .13, .55), point(-1.63, .13, .55), point(-.66, .93, .55),
    point(.85, .93, .55), point(2.08, .13, .55), point(3.56, .13, .55),
  ], p.brass, .070);
  const locations = [point(-.66, .93), point(.85, .93), point(2.08, .13)];
  const nodes = locations.map(({ x, y }, index) => {
    p.frame(object, x, y, -.30, .90, index === 1 ? .81 : 1.05, p.steel);
    p.token(object, x, y, .12, .32, p.slate);
    return p.token(object, x, y, .27, .16, p.disabled);
  });
  p.frame(object, 3.54, .13, -.29, 1.06, 1.68, p.brass);
  const results = [p.pin(object, 3.54, .48, .01, p.disabled), p.pin(object, 3.54, -.23, .01, p.disabled)];
  results.forEach(result => result.scale.x = .55);
  const livePulse = p.bead(.22, p.cyan);
  const fakePulse = p.bead(.22, p.amber);

  return { object, setProgress(value) {
    const run = step(value, 0);
    const swap = step(value, 1);
    const replay = step(value, 2);
    live.position.set(-3.15, mix(.13, -1.54, ease(swap * 2.2)), mix(.37, .94, swap));
    fake.position.set(-3.15, mix(1.96, .13, ease((swap - .26) / .74)), mix(.94, .37, swap));
    live.rotation.z = -.08 * swap;
    fake.rotation.z = .08 * (1 - swap);
    setPulse(livePulse, trace, run);
    setPulse(fakePulse, trace, replay);
    nodes.forEach((node, index) => {
      const arrival = .33 + index * .18;
      node.material = replay > arrival ? p.amber : run > arrival ? p.cyan : p.disabled;
    });
    results[0].material = run > .93 ? p.cyan : p.disabled;
    results[1].material = replay > .93 ? p.cyan : p.disabled;
  } };
}

function taxi(): Demo {
  const p = buildParts();
  const { object } = p;
  p.base(9.14, p.glow);
  const queue = [-3.93, -3.18, -2.43];
  for (const x of queue) p.frame(object, x, .77, -.34, .56, 1.50, p.steel);
  const records = queue.map((x, index) => {
    const record = new THREE.Group();
    p.box(record, 0, 0, 0, .44, .66, .21, p.steel);
    p.box(record, 0, .19, .13, .29, .07, .05, index === 1 ? p.amber : p.glow);
    p.box(record, 0, -.07, .13, .28, .055, .05, p.brass);
    record.position.set(x, .77, .32);
    object.add(record);
    return record;
  });

  p.frame(object, -1.20, .78, -.25, 1.08, 1.95, p.glow);
  p.token(object, -1.20, .79, .17, .41, p.steel);
  const validation = p.token(object, -1.20, .79, .31, .25, p.disabled);
  p.box(object, -2.32, -.68, -.11, 1.0, .19, .85, p.steel);
  p.box(object, -2.32, -.57, .30, .86, .075, .09, p.amber);

  // A single bridge closes across the staged batch and the ledger together.
  const bridge = new THREE.Group();
  p.box(bridge, 0, 0, 0, 3.30, .22, .64, p.steel);
  p.box(bridge, 0, .04, .35, 2.86, .09, .09, p.glow);
  for (const x of [-1.31, 1.31]) p.box(bridge, x, -.29, 0, .24, .51, .62, p.brass);
  object.add(bridge);
  const batchX = .53;
  for (const y of [-.66, -.38, -.10, .18]) {
    p.cylinder(object, batchX, y, -.16, .74, .19, p.steel);
    p.cylinder(object, batchX, y + .11, -.16, .71, .044, p.brass);
  }
  p.frame(object, 3.15, .07, -.35, 1.68, 2.10, p.steel);
  for (const y of [-.54, -.08, .38]) p.box(object, 3.15, y, -.11, 1.16, .095, .10, p.slate);
  const ledgerSeal = p.token(object, 3.15, .22, .19, .34, p.disabled);
  const batchSeal = p.token(object, batchX, .44, .56, .30, p.disabled);
  const replayRoute = p.track([
    point(-3.56, -.22, .86), point(-2.88, -1.62, .89), point(-.04, -1.81, .92),
    point(2.65, -1.68, .92), point(3.15, -.13, .54),
  ], p.glow, .048);
  const replayPacket = p.bead(.21, p.glow);

  return { object, setProgress(value) {
    const checked = step(value, 0);
    const commit = step(value, 1);
    const replay = step(value, 2);
    records.forEach((record, index) => {
      const duplicate = index === 1;
      const stage = ease((checked - index * .10) / .8);
      const load = duplicate ? 0 : ease(commit * 1.84);
      const x = duplicate ? mix(-3.18, -2.32, stage) : mix(queue[index], -1.15, stage);
      const y = duplicate ? mix(.77, -.35, stage) : .77 + .18 * (index - 1) * stage;
      record.position.set(mix(x, batchX, load), mix(y, .30, load), mix(.48, .32, stage));
      record.rotation.z = duplicate ? -.62 * stage : 0;
      record.visible = load < .94;
    });
    validation.material = checked > .57 ? p.glow : p.disabled;
    const lock = ease((commit - .36) / .64);
    bridge.position.set(1.84, mix(1.94, .91, lock), .04);
    batchSeal.material = ledgerSeal.material = lock > .88 ? p.cyan : p.disabled;
    setPulse(replayPacket, replayRoute, replay);
    ledgerSeal.scale.x = .34 + Math.sin(replay * Math.PI) * .11;
    ledgerSeal.scale.z = ledgerSeal.scale.x;
  } };
}

export function createPersonalDemo(scene: string, data: { rows?: readonly Metric[] }): Demo | undefined {
  let demo: Demo;
  switch (scene) {
    case 'marketplace': demo = marketplace(data.rows ?? []); break;
    case 'orchestrator': demo = orchestrator(); break;
    case 'taxi': demo = taxi(); break;
    default: return undefined;
  }
  demo.setProgress(0);
  return demo;
}
