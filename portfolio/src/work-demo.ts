import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

type WorkDemoData = { groups?: readonly { count: number; label: string }[] };
type WorkDemo = { object: THREE.Group; setProgress(value: number): void };
type Point = readonly [number, number, number];

const first = 1 / 3;
const second = 2 / 3;

function machine(name: string) {
  const object = new THREE.Group();
  object.name = name;

  function finish(color: number, roughness: number, metalness: number, fill = 0) {
    return new THREE.MeshStandardMaterial({
      color, roughness, metalness, emissive: color, emissiveIntensity: fill,
    });
  }

  const iron = finish(0x263542, .56, .44, .07);
  const steel = finish(0x768c96, .46, .45, .13);
  const porcelain = finish(0xbfb79d, .42, .29, .12);
  const recessed = finish(0x19232b, .58, .27, .05);
  const brass = finish(0x9b653b, .44, .54, .08);
  const teal = finish(0x37656b, .52, .35, .13);
  const cyan = finish(0x8ff0e3, .41, .08, 1.52);
  const warm = finish(0xffbb77, .46, .16, 1.38);
  const pearl = finish(0xf3ecd3, .46, .17, 1.1);
  const quiet = finish(0x627171, .50, .26, .11);
  const liveSignal = finish(0x20d9be, .49, .1, 1.31);
  const heldSignal = finish(0xff8b36, .46, .10, 1.18);
  const glass = new THREE.MeshBasicMaterial({ color: 0x92b9bf, transparent: true, opacity: .17, depthWrite: false });
  const geometries = new Map<string, THREE.BufferGeometry>();

  function mesh(parent: THREE.Object3D, geometry: THREE.BufferGeometry, surface: THREE.Material, position: Point) {
    const part = new THREE.Mesh(geometry, surface);
    part.position.set(...position);
    parent.add(part);
    return part;
  }

  function box(parent: THREE.Object3D, position: Point, width: number, height: number, depth: number, surface: THREE.Material, corner = .045) {
    const key = `${width}/${height}/${depth}/${corner}`;
    let geometry = geometries.get(key);
    if (!geometry) {
      geometry = new RoundedBoxGeometry(width, height, depth, 2, Math.min(corner, width / 2, height / 2, depth / 2));
      geometries.set(key, geometry);
    }
    return mesh(parent, geometry, surface, position);
  }

  function ring(parent: THREE.Object3D, position: Point, radius: number, thickness: number, surface: THREE.Material) {
    const key = `ring ${radius}/${thickness}`;
    let geometry = geometries.get(key);
    if (!geometry) {
      geometry = new THREE.TorusGeometry(radius, thickness, 8, 48);
      geometries.set(key, geometry);
    }
    return mesh(parent, geometry, surface, position);
  }

  function route(points: readonly Point[], thickness: number, surface: THREE.Material) {
    const curve = new THREE.CatmullRomCurve3(points.map((point) => new THREE.Vector3(...point)));
    mesh(object, new THREE.TubeGeometry(curve, 36, thickness, 7, false), surface, [0, 0, 0]);
    return curve;
  }

  return { object, materials: { iron, steel, porcelain, recessed, brass, teal, cyan, warm, pearl, quiet, liveSignal, heldSignal, glass }, mesh, box, ring, route };
}

function fraction(value: number, start: number, finish: number) {
  return THREE.MathUtils.clamp((value - start) / (finish - start), 0, 1);
}

function moveAlong(mesh: THREE.Object3D, curve: THREE.Curve<THREE.Vector3>, value: number, start: number, finish: number) {
  const progress = fraction(value, start, finish);
  mesh.visible = value >= start;
  curve.getPointAt(progress, mesh.position);
}

function withClampedProgress(callback: (value: number) => void) {
  return (value: number) => callback(Number.isFinite(value) ? THREE.MathUtils.clamp(value, 0, 1) : 0);
}

function buildMcp(data: WorkDemoData): WorkDemo {
  const { object, materials: m, box, route } = machine('MCP request routing and snapshot storage');
  const groups = (data.groups ?? []).filter(({ count }) => Number.isInteger(count) && count > 0);
  const storageX = 3.38;
  const standWidths = groups.map(({ count }) => THREE.MathUtils.clamp(Math.sqrt(count), 1.4, 2.7));
  const totalWidth = standWidths.reduce((sum, width) => sum + width, 0);
  let nextStand = -4.43;
  const sockets: THREE.Mesh[][] = [];

  box(object, [0, -1.96, 0], 9.16, .44, 3.32, m.iron, .14);
  box(object, [0, -1.79, 1.58], 8.85, .15, .105, m.brass, .048);
  box(object, [storageX, -.40, -.40], 1.90, 2.79, 1.27, m.iron, .12);
  box(object, [storageX, -.28, .25], 1.63, 2.58, .165, m.brass, .09);
  box(object, [storageX, -.30, .36], 1.46, 2.30, .14, m.recessed, .064);
  box(object, [storageX, .99, -.23], 1.68, .32, .77, m.steel, .083);
  box(object, [storageX, .22, .56], 1.18, .065, .38, m.brass, .025);
  const snapshot = box(object, [storageX, -.84, .54], 1.24, .30, .41, m.teal, .075);
  for (const y of [-1.14, -.62, -.10]) {
    box(object, [storageX, y, .53], 1.14, .072, .43, m.steel);
  }
  const saved = box(object, [storageX, -.83, .77], .90, .13, .12, m.liveSignal);

  groups.forEach(({ count }, groupIndex) => {
    const width = Math.min(2.76, 5.88 * standWidths[groupIndex] / totalWidth);
    const x = nextStand + width / 2;
    nextStand += width + .15;
    const panel = box(object, [x, .07, -.79], width, 2.72, .94, m.iron, .12);
    panel.receiveShadow = true;
    box(object, [x, .11, -.28], width - .13, 2.51, .12, m.steel, .076);
    box(object, [x, .14, -.17], width - .27, 2.30, .12, m.recessed, .062);
    box(object, [x, 1.29, -.07], width - .32, .085, .14, m.brass);
    box(object, [x, -1.34, .46], width - .28, .28, 1.64, m.iron, .08);
    box(object, [x, -1.18, 1.20], .34, .21, .24, m.brass);
    const columns = count <= 2 ? count : count <= 4 ? 2 : Math.ceil(Math.sqrt(count));
    const rows = Math.ceil(count / columns);
    const stepX = Math.min(.45, (width - .30) / columns);
    const stepY = Math.min(.54, 1.9 / rows);
    const socketSize = Math.min(stepX, stepY) * .85;
    const lights: THREE.Mesh[] = [];
    for (let number = 0; number < count; number++) {
      const row = Math.floor(number / columns);
      const inRow = Math.min(columns, count - row * columns);
      const column = number % columns;
      const bulbX = x + (column - (inRow - 1) / 2) * stepX;
      const bulbY = .15 + ((rows - 1) / 2 - row) * stepY;
      box(object, [bulbX, bulbY, -.043], socketSize, socketSize, .23, m.brass);
      box(object, [bulbX, bulbY, .077], socketSize * .82, socketSize * .82, .07, m.iron);
      const light = box(object, [bulbX, bulbY, .120], socketSize * .87, socketSize * .87, .049, m.recessed, .022);
      light.name = `MCP tool socket ${number + 1} in group ${groupIndex + 1}`;
      lights.push(light);
    }
    sockets.push(lights);
  });

  const routePath = route([
    [-4.44, -1.15, 1.40], [-2.62, -1.15, 1.40], [1.82, -1.15, 1.40],
    [2.94, -.94, 1.29], [storageX, -.83, .79],
  ], .054, m.brass);
  const pulses = [0, 1, 2].map(() => box(object, [0, 0, 0], .40, .23, .23, m.liveSignal));

  const setProgress = withClampedProgress((value) => {
    sockets.forEach((group, index) => {
      const start = index / sockets.length;
      const end = (index + .77) / sockets.length;
      const energized = fraction(value, start, end);
      group.forEach((light, order) => {
        const active = energized >= (order + 1) / group.length;
        light.material = active ? m.liveSignal : m.recessed;
        light.scale.set(active ? 1 : .77, active ? 1 : .77, 1);
      });
    });
    pulses.forEach((pulse, index) => {
      const delay = .024 + index * .065;
      moveAlong(pulse, routePath, value, delay, .98 + index * .008);
      pulse.visible &&= value < .975 + index * .009;
    });
    const commit = fraction(value, .86, 1);
    snapshot.position.z = .69 - .18 * commit;
    snapshot.material = commit > .76 ? m.porcelain : m.teal;
    saved.visible = commit > .76;
  });
  setProgress(0);
  return { object, setProgress };
}

function buildEvidence(): WorkDemo {
  const { object, materials: m, box, route, mesh, ring } = machine('Measurement collection and evidence evaluation');
  box(object, [0, -2.04, -.14], 9.12, .43, 3.31, m.iron, .14);
  box(object, [-3.59, -.25, -.39], 1.05, 3.20, 1.08, m.iron, .12);
  box(object, [-3.59, -.25, .14], .92, 2.96, .22, m.steel, .09);
  box(object, [-3.59, -.25, .29], .77, 2.72, .13, m.recessed, .08);

  const sampleSources: Array<{ arm: THREE.Mesh; path: THREE.Curve<THREE.Vector3>; source: THREE.Mesh }> = [];
  const sampleGeometry = new THREE.OctahedronGeometry(.18);
  [-1.09, -.28, .53, 1.34].forEach((y) => {
    ring(object, [-3.59, y, .43], .245, .047, m.brass);
    const source = mesh(object, sampleGeometry, m.quiet, [-3.59, y, .48]);
    source.scale.set(.84, .84, .34);
    const path = route([
      [-3.53, y, .57], [-3.1, y, .96], [-2.48, y * .74, 1.35], [-1.83, .14, 1.36],
    ], .029, m.teal);
    sampleSources.push({ source, path, arm: mesh(object, sampleGeometry, m.cyan, [-3.58, y, .50]) });
  });

  box(object, [-.3, -1.14, .10], 2.62, .40, 2.38, m.iron, .085);
  for (const edge of [-1, 1]) {
    box(object, [-.3 + edge * 1.03, .20, .17], .24, 2.42, 1.79, m.steel, .071);
    box(object, [-.3, .20 + edge * 1.11, .17], 2.14, .22, 1.79, m.brass, .064);
  }
  box(object, [-.30, .22, -.70], 1.72, 1.86, .11, m.recessed, .078);
  ring(object, [-.30, .23, .08], .82, .074, m.teal);
  ring(object, [-.30, .23, .24], .66, .039, m.steel);
  const gate = ring(object, [-.30, .23, .39], .54, .049, m.quiet);
  const upperJaw = box(object, [-.30, .92, .69], 1.20, .22, .28, m.brass);
  const lowerJaw = box(object, [-.30, -.46, .69], 1.20, .22, .28, m.brass);
  const candidatePath = route([[-1.83, .14, 1.36], [-1.22, .13, 1.19], [-.30, .23, .72]], .058, m.steel);
  const candidate = box(object, [-1.83, .14, 1.36], .50, .36, .26, m.porcelain, .082);
  const supporting = route([[1.49, 1.22, -.29], [1.14, 1.22, .72], [.64, .93, 1.00], [.29, .42, .86]], .035, m.teal);
  const contextCard = box(object, [1.49, 1.22, -.29], .30, .21, .14, m.cyan, .048);
  box(object, [1.47, 1.22, -.35], .59, .46, .62, m.steel, .087);
  box(object, [1.47, 1.22, -.004], .43, .30, .061, m.recessed);

  box(object, [3.36, .42, .09], 2.06, 1.52, 1.28, m.teal, .12);
  box(object, [3.36, .51, .75], 1.79, 1.18, .19, m.recessed, .084);
  for (const shelf of [.29, .66, 1.02]) {
    box(object, [3.36, shelf, .86], 1.46, .062, .49, m.steel);
  }
  const retained = box(object, [3.36, .84, .92], 1.26, .25, .31, m.liveSignal, .061);

  box(object, [3.31, -1.37, .58], 2.06, .33, 1.14, m.recessed, .092);
  for (const x of [2.58, 3.28, 3.98]) {
    const bar = box(object, [x, -1.01, 1.05], .12, .66, .16, m.brass);
    bar.rotation.z = -.17;
  }
  box(object, [3.31, -.80, .98], 1.96, .11, .25, m.brass);
  box(object, [3.31, -1.63, .72], 1.35, .07, .26, m.warm);

  const pass = route([[-.30, .23, .74], [.75, .25, 1.21], [1.60, .88, 1.28], [3.36, .84, .92]], .054, m.teal);
  const held = route([[-.30, .23, .74], [.89, -.29, 1.29], [1.79, -1.26, 1.37], [3.62, -1.06, .89]], .054, m.brass);
  const verified = box(object, [-.30, .23, .74], .70, .27, .35, m.liveSignal, .058);
  const quarantine = mesh(object, new THREE.OctahedronGeometry(.34), m.heldSignal, [-.30, .23, .74]);

  const setProgress = withClampedProgress((value) => {
    sampleSources.forEach(({ arm, path, source }, index) => {
      const start = .014 + index * .035;
      const finish = first - .077 + index * .021;
      moveAlong(arm, path, value, start, finish);
      arm.visible &&= value <= finish;
      source.material = value >= start ? m.cyan : m.quiet;
    });
    moveAlong(candidate, candidatePath, value, first - .035, second - .067);
    candidate.visible &&= value < second + .013;
    moveAlong(contextCard, supporting, value, first + .045, second - .016);
    contextCard.visible &&= value <= second;
    const classification = fraction(value, first, second);
    const review = fraction(value, second, 1);
    const opening = Math.sin(Math.PI * classification);
    upperJaw.position.y = .92 - .37 * opening;
    lowerJaw.position.y = -.46 + .37 * opening;
    gate.material = review > .35 ? m.cyan : review > 0 ? m.warm : m.quiet;
    moveAlong(verified, pass, value, second, .976);
    moveAlong(quarantine, held, value, second + .065, 1);
    quarantine.rotation.set(.29, fraction(value, second, 1) * Math.PI * .89, -.22);
    verified.visible &&= value < .976;
    retained.visible = value >= .976;
  });
  setProgress(0);
  return { object, setProgress };
}

function buildArchive(): WorkDemo {
  const { object, materials: m, box, route, mesh, ring } = machine('Keyword and vector retrieval with result reranking');
  box(object, [0, -1.98, -.15], 9.07, .40, 3.02, m.iron, .13);
  box(object, [-3.12, .16, -.79], 2.68, 3.50, 1.19, m.iron, .14);
  box(object, [-3.12, .17, -.10], 2.48, 3.27, .22, m.steel, .10);
  box(object, [-3.12, .20, .04], 2.21, 3.06, .19, m.recessed, .088);
  box(object, [-3.12, .21, .24], 2.22, .13, .34, m.brass, .039);
  const upper = [1.38, 1.09, .80, .51].map((y, index) =>
    box(object, [-3.18, y, .25], 1.62 - ((index * .37) % .51), .098, .27, m.porcelain),
  );
  const vector = [
    [-3.87, -.51, .31], [-3.65, -1.00, .31], [-3.17, -.91, .31],
    [-3.02, -.41, .31], [-2.57, -.68, .31], [-2.29, -1.05, .31],
  ] as const;
  const vectorNodes = vector.map((point) => mesh(object, new THREE.IcosahedronGeometry(.112), m.quiet, point));
  route(vector, .023, m.teal);

  const findTerms = route([[-2.23, 1.03, .43], [-1.62, .98, 1.02], [-1.02, .52, 1.09], [-.25, .22, .82]], .055, m.brass);
  const findNeighbors = route([[-2.23, -.79, .43], [-1.61, -.77, 1.02], [-.99, -.23, 1.08], [-.25, .22, .82]], .055, m.teal);
  const lexicalCard = box(object, [0, 0, 0], .46, .28, .26, m.heldSignal);
  const vectorCard = mesh(object, new THREE.OctahedronGeometry(.31), m.liveSignal, [0, 0, 0]);

  box(object, [-.25, -1.35, .05], 1.48, .35, 1.69, m.iron, .11);
  for (const x of [-.97, .47]) {
    box(object, [x, -.07, .04], .22, 2.39, 1.60, m.steel, .07);
  }
  box(object, [-.25, 1.05, .06], 1.51, .27, 1.64, m.brass, .09);
  box(object, [-.25, -.06, -.76], 1.26, 1.91, .15, m.recessed, .07);
  const mixingLens = ring(object, [-.25, .23, .42], .56, .084, m.brass);
  ring(object, [-.25, .23, .51], .44, .048, m.teal);
  box(object, [-.25, -.43, .63], .97, .082, .15, m.quiet);
  const rankPath = route([[-.25, .23, .92], [.69, .22, 1.25], [1.74, .25, 1.29], [2.42, .25, 1.15]], .060, m.brass);
  const fused = box(object, [-.25, .23, .92], .67, .34, .32, m.pearl, .08);

  box(object, [3.13, .05, -.51], 2.70, 3.31, 1.28, m.iron, .14);
  box(object, [3.13, .09, .17], 2.48, 3.12, .18, m.brass, .085);
  box(object, [3.13, .10, .28], 2.21, 2.91, .12, m.recessed, .082);
  [-.66, .16, .98].forEach((height) => {
    box(object, [3.13, height - .27, .49], 2.02, .07, .36, m.steel, .034);
  });
  const resultData = [
    { from: -.66, to: .98, color: m.cyan, length: 1.36 },
    { from: .98, to: .16, color: m.porcelain, length: 1.00 },
    { from: .16, to: -.66, color: m.warm, length: .71 },
  ];
  const cards = resultData.map(({ color, length }) => {
    const card = new THREE.Group();
    box(card, [0, 0, 0], 1.86, .37, .24, m.steel, .068);
    box(card, [0, 0, .14], 1.67, .27, .10, m.iron);
    box(card, [-(1.40 - length) / 2, -.02, .201], length, .08, .09, color);
    object.add(card);
    return card;
  });

  const setProgress = withClampedProgress((value) => {
    const keyword = fraction(value, 0, first);
    const vector = fraction(value, first, second);
    const rank = fraction(value, second, 1);
    upper.forEach((record, index) => { record.material = keyword >= (index + 1) / upper.length ? m.warm : m.porcelain; });
    vectorNodes.forEach((node, index) => { node.material = vector >= (index + 1) / vectorNodes.length ? m.cyan : m.quiet; });
    moveAlong(lexicalCard, findTerms, value, .032, first);
    moveAlong(vectorCard, findNeighbors, value, first + .030, second - .041);
    vectorCard.rotation.y = vector * Math.PI * .9;
    lexicalCard.visible &&= value < second - .041;
    vectorCard.visible &&= value < second - .041;
    mixingLens.material = rank > 0 ? m.cyan : vector > 0 ? m.warm : m.brass;
    moveAlong(fused, rankPath, value, second - .016, second + .115);
    fused.visible &&= value < second + .115;
    cards.forEach((card, index) => {
      const offRack = Math.sin(Math.PI * rank);
      const { from, to } = resultData[index];
      card.position.set(3.13 - offRack * (.42 + index * .26), THREE.MathUtils.lerp(from, to, rank), .48 + offRack * (.28 + index * .29));
      card.rotation.z = offRack * (index - 1) * .12;
      card.visible = value >= second + .055 + index * .027;
    });
  });
  setProgress(0);
  return { object, setProgress };
}

export function createWorkDemo(scene: string, data: WorkDemoData): WorkDemo | undefined {
  if (scene === 'mcp') return buildMcp(data);
  if (scene === 'evidence') return buildEvidence();
  if (scene === 'archive' || scene === 'retrieval') return buildArchive();
  return undefined;
}
