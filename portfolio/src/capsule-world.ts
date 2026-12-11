import * as THREE from 'three';
import { createPlaque } from './capsule-plaque';
import { createChamberGate } from './chamber-gate';

export interface CapsuleStop {
  id: string;
  scene?: string;
  category?: 'work' | 'personal' | 'bookend';
  title: string;
  caption: string;
  kicker: string;
  links?: readonly { label: string; url: string }[];
}

const lowerDeck = -5.35;
const pitch = 49;
const gateOffset = -7.65;
const approachEnd = .25;
const crossingStart = .41;
const crossingEnd = .64;
const closingEnd = .76;
const gateFrontDistance = 14.9;
const gateBackDistance = 9.8;
const fullCircle = Math.PI * 2;
const point = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

export function createCapsuleWorld(canvas: HTMLCanvasElement, stops: readonly CapsuleStop[], reduced: boolean, light: boolean) {
  if (!stops.length) throw new Error('The time vault requires at least one stop.');

  const renderer = new THREE.WebGLRenderer({ canvas, alpha: false, antialias: true, powerPreference: 'high-performance' });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = light ? 1.28 : 1.14;
  const stage = new THREE.Scene();
  const haze = new THREE.FogExp2(light ? '#3a3841' : '#151b2a', 0.030);
  stage.fog = haze;
  const camera = new THREE.PerspectiveCamera(44, 1, 0.14, 160);
  const main = new THREE.DirectionalLight(0xffd5a3, 3.1);
  main.position.set(-6, 8, 5);
  const fill = new THREE.DirectionalLight(0x92add8, 2.45);
  fill.position.set(8, 4, -7);
  const bounce = new THREE.PointLight(0xffa84d, 150, 24, 1.7);
  const gatewayLight = new THREE.PointLight(0xffd8b1, 0, 25, 1.35);
  stage.add(main, fill, bounce, gatewayLight, new THREE.HemisphereLight(light ? 0xd1d7e7 : 0x98aecf, 0x3b2a2b, 1.95));

  function paintedTexture(width: number, height: number, draw: (context: CanvasRenderingContext2D) => void) {
    const surface = document.createElement('canvas');
    surface.width = width;
    surface.height = height;
    const context = surface.getContext('2d');
    if (!context) throw new Error('The time vault could not initialize its textures.');
    draw(context);
    const texture = new THREE.CanvasTexture(surface);
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  }

  function radial(context: CanvasRenderingContext2D, x: number, y: number, r: number, center: string) {
    const paint = context.createRadialGradient(x, y, 1, x, y, r);
    paint.addColorStop(0, center);
    paint.addColorStop(1, 'rgba(0,0,0,0)');
    context.fillStyle = paint;
    context.fillRect(0, 0, context.canvas.width, context.canvas.height);
  }

  const backdrop = paintedTexture(384, 384, (context) => {
    const gradient = context.createLinearGradient(0, 0, 0, 384);
    gradient.addColorStop(0, '#050810');
    gradient.addColorStop(0.5, light ? '#282937' : '#141c30');
    gradient.addColorStop(1, light ? '#453725' : '#211917');
    context.fillStyle = gradient;
    context.fillRect(0, 0, 384, 384);
    radial(context, 272, 208, 200, 'rgba(228, 154, 70, .38)');
    radial(context, 111, 98, 180, 'rgba(83, 120, 157, .36)');
  });
  stage.background = backdrop;
  const studio = paintedTexture(256, 128, (context) => {
    context.fillStyle = '#282838';
    context.fillRect(0, 0, 256, 128);
    radial(context, 67, 33, 61, '#ffd6a1');
    radial(context, 166, 51, 48, '#b4d4f7');
    context.fillStyle = '#fff1db';
    context.fillRect(107, 31, 11, 30);
  });
  studio.mapping = THREE.EquirectangularReflectionMapping;
  stage.environment = studio;
  stage.environmentIntensity = 0.62;
  const haloMap = paintedTexture(64, 64, (context) => {
    const gradient = context.createRadialGradient(32, 32, 0, 32, 32, 32);
    gradient.addColorStop(0, 'rgba(255,255,255,1)');
    gradient.addColorStop(.23, 'rgba(255,255,255,.42)');
    gradient.addColorStop(.54, 'rgba(255,255,255,.12)');
    gradient.addColorStop(1, 'rgba(255,255,255,0)');
    context.fillStyle = gradient;
    context.fillRect(0, 0, 64, 64);
  });

  const metal = new THREE.MeshStandardMaterial({ color: 0x354761, roughness: .45, metalness: .72 });
  const graphite = new THREE.MeshStandardMaterial({ color: light ? 0x4a4c5c : 0x29374e, roughness: .58, metalness: .56 });
  const stone = new THREE.MeshStandardMaterial({ color: light ? 0x5a5052 : 0x172131, roughness: .77, metalness: .28 });
  const gold = new THREE.MeshStandardMaterial({ color: 0xc88740, roughness: .29, metalness: .83 });
  const brass = new THREE.MeshStandardMaterial({ color: 0x80512d, roughness: .48, metalness: .78 });
  const bone = new THREE.MeshStandardMaterial({ color: 0xd7bd94, roughness: .53, metalness: .21 });
  const amber = new THREE.MeshBasicMaterial({ color: 0xffbc65, toneMapped: false });
  const honey = new THREE.MeshStandardMaterial({ color: 0xe9953a, roughness: .33, metalness: .12, emissive: 0x9d390d, emissiveIntensity: 1.9, flatShading: true });
  const ice = new THREE.MeshBasicMaterial({ color: 0x96bded, toneMapped: false });
  const glass = new THREE.MeshPhysicalMaterial({ color: 0x87c4e1, roughness: .18, metalness: .26, opacity: .5, transparent: true, depthWrite: false, clearcoat: 1 });
  const goldHalo = new THREE.SpriteMaterial({ color: 0xffa239, map: haloMap, transparent: true, opacity: .68, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  const blueHalo = new THREE.SpriteMaterial({ color: 0x669acf, map: haloMap, transparent: true, opacity: .36, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });

  const unitBox = new THREE.BoxGeometry(1, 1, 1);
  const unitSphere = new THREE.IcosahedronGeometry(1, 2);
  const unitPlate = new THREE.CylinderGeometry(1, 1.04, 1, 64);
  const angularPlate = new THREE.CylinderGeometry(1, 1.04, 1, 10);
  const unitRod = new THREE.CylinderGeometry(1, 1, 1, 9);
  const up = point(0, 1, 0);
  const movers: Array<{ object: THREE.Object3D; axis: 'x' | 'y' | 'z'; speed: number; start: number }> = [];

  function mesh(parent: THREE.Object3D, geometry: THREE.BufferGeometry, material: THREE.Material, x = 0, y = 0, z = 0) {
    const object = new THREE.Mesh(geometry, material);
    object.position.set(x, y, z);
    parent.add(object);
    return object;
  }

  function box(parent: THREE.Object3D, x: number, y: number, z: number, width: number, height: number, depth: number, material: THREE.Material) {
    const object = mesh(parent, unitBox, material, x, y, z);
    object.scale.set(width, height, depth);
    return object;
  }

  function orb(parent: THREE.Object3D, x: number, y: number, z: number, radius: number, material: THREE.Material) {
    const object = mesh(parent, unitSphere, material, x, y, z);
    object.scale.setScalar(radius);
    return object;
  }

  function halo(parent: THREE.Object3D, x: number, y: number, z: number, width: number, height = width, material = goldHalo) {
    const object = new THREE.Sprite(material);
    object.position.set(x, y, z);
    object.scale.set(width, height, 1);
    parent.add(object);
    return object;
  }

  function ring(parent: THREE.Object3D, x: number, y: number, z: number, radius: number, thickness: number, material: THREE.Material, length = fullCircle) {
    return mesh(parent, new THREE.TorusGeometry(radius, thickness, 8, 76, length), material, x, y, z);
  }

  function rod(parent: THREE.Object3D, from: THREE.Vector3, to: THREE.Vector3, radius: number, material: THREE.Material) {
    const center = from.clone().lerp(to, .5);
    const direction = to.clone().sub(from);
    const object = mesh(parent, unitRod, material, center.x, center.y, center.z);
    object.scale.set(radius, direction.length(), radius);
    object.quaternion.setFromUnitVectors(up, direction.normalize());
    return object;
  }

  function wire(parent: THREE.Object3D, controls: THREE.Vector3[], radius: number, material: THREE.Material) {
    return mesh(parent, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(controls), 36, radius, 6, false), material);
  }

  function move(object: THREE.Object3D, axis: 'x' | 'y' | 'z', speed: number) {
    movers.push({ object, axis, speed, start: object.rotation[axis] });
  }

  function platform(parent: THREE.Group, radius = 5.0, depth = .74, y = -3.95, round = false) {
    const geometry = round ? unitPlate : angularPlate;
    const stages = [
      { y: lowerDeck + .47, r: radius + .28, h: .92, m: stone },
      { y: y - .30, r: radius, h: .49, m: graphite },
      { y: y - .043, r: radius - .075, h: .09, m: brass },
      { y, r: radius - .17, h: .11, m: metal },
    ];
    for (const tier of stages) {
      mesh(parent, geometry, tier.m, 0, tier.y, 0).scale.set(tier.r, tier.h, tier.r * depth);
    }
    const strip = ring(parent, 0, y + .065, 0, radius - .45, .026, amber, 2.16);
    strip.rotation.x = -Math.PI / 2;
    strip.rotation.z = -Math.PI * .9;
    strip.scale.y = depth;
  }

  function orrery(parent: THREE.Group) {
    platform(parent, 5.8, .79, -3.55, true);
    const apparatus = new THREE.Group();
    apparatus.position.set(.05, .93, -.34);
    apparatus.rotation.set(.19, -.35, -.11);
    parent.add(apparatus);

    const casing = new THREE.LatheGeometry([
      [4.14, -.34], [4.63, -.34], [4.84, -.20], [4.86, .08], [4.67, .27],
      [4.45, .29], [4.34, .41], [4.15, .41], [4.14, -.34],
    ].map(([x, y]) => new THREE.Vector2(x, y)), 96);
    mesh(apparatus, casing, metal).rotation.x = Math.PI / 2;
    ring(apparatus, 0, 0, .25, 4.69, .091, gold, 5.85).rotation.z = .30;
    ring(apparatus, 0, 0, .40, 4.28, .049, amber, 3.1).rotation.z = -.29;
    ring(apparatus, 0, 0, .13, 4.85, .046, brass);
    ring(apparatus, 0, 0, -.32, 5.19, .027, gold, 2.18).rotation.z = 2.62;

    for (let tick = 0; tick < 44; tick++) {
      const turn = new THREE.Group();
      turn.rotation.z = tick * fullCircle / 44;
      apparatus.add(turn);
      const major = tick % 11 === 0;
      box(turn, 0, 4.50, .294, major ? .122 : .035, major ? .228 : .098, .034, major ? amber : brass);
      if (major) {
        box(turn, 0, 4.77, .070, .26, .245, .54, graphite);
        box(turn, 0, 4.91, .09, .12, .027, .32, gold);
      }
    }

    const spinFrame = new THREE.Group();
    apparatus.add(spinFrame);
    const rings = [
      { r: 3.62, x: .79, y: .20, z: .37, arc: 5.68, mat: gold },
      { r: 3.14, x: -.96, y: -.65, z: .78, arc: 5.28, mat: brass },
      { r: 2.36, x: 1.02, y: .89, z: -.26, arc: 6.15, mat: gold },
    ];
    rings.forEach(({ r, x, y, z, arc, mat }, index) => {
      const dial = new THREE.Group();
      dial.rotation.set(x, y, z);
      spinFrame.add(dial);
      ring(dial, 0, 0, 0, r, .126 - index * .021, mat, arc);
      ring(dial, 0, 0, .12, r - .055, .026, index === 1 ? ice : amber, arc - .42);
      for (let i = 0; i < 12; i++) {
        const angle = i * fullCircle / 12;
        if (angle > arc) break;
        orb(dial, Math.cos(angle) * r, Math.sin(angle) * r, .08, i % 3 === 0 ? .105 : .065, i % 3 === 0 ? amber : gold);
      }
      const angle = 1 + index * 1.85;
      const planet = orb(dial, Math.cos(angle) * r, Math.sin(angle) * r, .15, .19 + index * .13, [bone, glass, honey][index]);
      move(planet, 'y', .06);
    });
    move(spinFrame, 'y', .10);
    const sun = orb(apparatus, 0, 0, 0, 1.03, honey);
    move(sun, 'y', .11);
    const corona = ring(apparatus, 0, 0, .21, 1.43, .042, amber, 4.93);
    corona.rotation.set(-.18, -.45, .18);
    move(corona, 'z', .11);
    halo(apparatus, 0, 0, 1.25, 7.82, 7.82);
    halo(apparatus, -3.95, -.56, .40, 2.6, 3.6, blueHalo);

    for (const side of [-1, 1]) {
      const foot = point(side * 4.99, -3.50, 2.63);
      const joint = point(side * 3.77, -1.06, -.12);
      rod(parent, foot, joint, .22, graphite);
      rod(parent, point(side * 4.74, -3.39, 2.73), point(side * 3.69, -1.03, .04), .064, gold);
      wire(parent, [point(side * 6.67, lowerDeck + .23, 4.35), point(side * 4.88, -3.81, 2.14), point(side * 4.13, -2.41, -.85), point(side * 4.15, .15, -1.23)], .071, brass);
    }
  }

  function toolVault(parent: THREE.Group) {
    platform(parent, 5.4);
    const rack = new THREE.Group();
    rack.rotation.y = -.25;
    parent.add(rack);
    box(rack, 0, -.43, -.96, 3.1, 6.87, 2.52, graphite);
    box(rack, 0, -.46, .33, 2.72, 6.43, .18, metal);
    for (const side of [-1, 1]) {
      box(rack, side * 1.44, -.39, .49, .12, 6.55, .19, gold);
      box(rack, side * 1.37, -.35, .61, .043, 5.95, .038, ice);
    }
    for (let index = 0; index < 7; index++) {
      const y = -3.13 + index * .84;
      box(rack, 0, y, .50, 2.39, .56, .316, stone);
      box(rack, -.36, y, .677, .98, .054, .052, amber);
      box(rack, .87, y, .683, .19, .082, .04, index % 3 ? ice : amber);
    }
    for (const side of [-1, 1]) {
      const chamber = new THREE.Group();
      chamber.position.set(side * 3.37, -2.37, .51);
      chamber.rotation.y = side * -.24;
      parent.add(chamber);
      mesh(chamber, angularPlate, brass).scale.set(.98, .22, 1.03);
      mesh(chamber, unitPlate, glass, 0, .91, 0).scale.set(.77, 1.65, .77);
      orb(chamber, 0, .91, 0, .46, side === 1 ? honey : ice);
      mesh(chamber, angularPlate, graphite, 0, 1.78, 0).scale.set(.86, .20, .91);
      halo(chamber, 0, 1.0, .58, 2.8, 2.8, side === 1 ? goldHalo : blueHalo);
      for (let wireIndex = 0; wireIndex < 3; wireIndex++) {
        const y = -.21 + wireIndex * .53;
        wire(parent, [point(side * 1.10, y, .525), point(side * 1.98, y, 1.61), point(side * 3.42, y - .4, 1.50), point(side * 3.53, -1.49, .87)], .040, wireIndex === 1 ? gold : brass);
      }
    }
  }

  function evidenceArray(parent: THREE.Group) {
    platform(parent, 5.6, .80);
    const geometry = new THREE.PlaneGeometry(8.7, 6.4, 25, 21);
    const position = geometry.getAttribute('position');
    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i);
      const y = position.getY(i);
      const crest = Math.max(0, 1.5 - Math.hypot(x + 1.57, y - .40) * .52);
      position.setZ(i, .36 + crest * (.92 + .16 * Math.sin(x * 2.8 + y * 3.2)) + .16 * Math.cos(y * 3.1 + x));
    }
    geometry.computeVertexNormals();
    const landscape = mesh(parent, geometry, metal, 0, -3.7, -.03);
    landscape.rotation.x = -Math.PI / 2;
    const topology = new THREE.LineSegments(new THREE.WireframeGeometry(geometry), new THREE.LineBasicMaterial({ color: 0xe3954a, transparent: true, opacity: .37 }));
    topology.position.set(0, -3.68, -.03);
    topology.rotation.x = landscape.rotation.x;
    parent.add(topology);

    const scope = new THREE.Group();
    scope.position.set(.40, 1.34, -.50);
    scope.rotation.set(.91, -.36, -.16);
    parent.add(scope);
    ring(scope, 0, 0, -.12, 3.40, .20, metal);
    ring(scope, 0, 0, .09, 3.31, .063, gold);
    const scanner = ring(scope, 0, 0, .24, 2.81, .054, amber, 3.46);
    move(scanner, 'z', .29);
    ring(scope, 0, 0, .12, 1.58, .052, ice, 4.76);
    orb(scope, 0, 0, .04, .60, glass);
    halo(scope, 0, 0, .18, 4.3, 4.3, blueHalo);
    for (let target = 0; target < 5; target++) {
      const x = (target - 2) * 1.08;
      rod(parent, point(.40, 1.34, -.50), point(x, -2.6 + (target === 1 ? .42 : 0), 1.01 + Math.sin(target) * .6), .016, target === 1 ? amber : ice);
      orb(parent, x, -2.50 + (target === 1 ? .42 : 0), 1.01 + Math.sin(target) * .6, .105, target === 1 ? amber : ice);
    }
    for (const side of [-1, 1]) {
      rod(parent, point(side * 4.72, -3.9, -1.48), point(side * 3.1, .64, -1.12), .14, gold);
    }
  }

  function library(parent: THREE.Group) {
    platform(parent, 5.7, .80);
    for (let bay = 0; bay < 6; bay++) {
      const x = (bay - 2.5) * 1.46;
      const y = 6.87 - Math.abs(x) * .87;
      const bank = new THREE.Group();
      bank.position.set(x, -3.88, -.57 - y * .23);
      bank.rotation.y = -x * .11;
      parent.add(bank);
      box(bank, 0, y / 2, 0, 1.2, y, .84, graphite);
      box(bank, 0, y, 0, 1.33, .17, 1.03, gold);
      for (let shelf = 0; shelf < y * 1.48; shelf++) {
        const height = .29 + shelf * .61;
        box(bank, 0, height, .45, 1.11, .15, .12, brass);
        for (let document = 0; document < 5; document++) {
          const color = (bay * 3 + shelf + document * 2) % 8 === 0 ? amber : bone;
          box(bank, -.44 + document * .20, height + .23, .47, .084, .16 + (document % 3) * .055, .10, color);
        }
      }
    }
    const gateway = ring(parent, 0, -.50, -3.14, 4.85, .11, brass, Math.PI);
    gateway.scale.y = .92;
    const terminal = new THREE.Group();
    terminal.rotation.set(-.14, -.29, 0);
    terminal.position.set(0, -1.64, 2.18);
    parent.add(terminal);
    box(terminal, 0, 0, 0, 3.12, 1.85, .35, metal);
    box(terminal, 0, 0, .20, 2.84, 1.54, .06, stone);
    for (let index = 0; index < 5; index++) {
      box(terminal, -.48 + index * .145, .52 - index * .25, .25, 1.35 - index * .17, .042, .036, index === 0 ? amber : ice);
    }
    rod(parent, point(0, -3.89, 1.37), point(0, -1.76, 2.03), .19, graphite);
    for (const side of [-1, 1]) wire(parent, [point(side * 3.49, .44, -1.49), point(side * 2.69, .99, -.38), point(side * 1.42, .18, .55), point(0, -.74, 1.92)], .035, side > 0 ? gold : ice);
  }

  function marketplace(parent: THREE.Group) {
    platform(parent, 5.6, .86);
    const pallets = [
      [-3.02, -.76, 3], [-.95, -1.76, 4], [1.34, -.52, 2], [3.34, .78, 3], [.27, 1.67, 1], [-2.09, 2.67, 1],
    ];
    pallets.forEach(([x, z, layers], index) => {
      for (let tier = 0; tier < layers; tier++) {
        const y = -3.55 + tier * .69;
        const color = (tier + index) % 4 === 0 ? gold : tier % 2 ? graphite : metal;
        box(parent, x, y, z, 1.75, .64, 1.11, color);
        box(parent, x, y + .21, z + .57, 1.70, .028, .046, bone);
        for (let notch = 0; notch < 7; notch++) {
          box(parent, x - .65 + notch * .216, y - .03, z + .58, .048, .38, .034, brass);
        }
      }
    });
    for (let route = 0; route < 3; route++) {
      const offset = (route - 1) * .53;
      const start = point(-3.72 + offset, -2.51, 1.80);
      const end = point(3.62 + offset, -1.91, -.37);
      const color = route === 1 ? ice : route === 0 ? brass : amber;
      wire(parent, [start, point(-2.1 + offset, 1.4 + route * .8, .82), point(1.7 + offset, 1.8 + route * .65, -.51), end], .053, color);
      orb(parent, start.x, start.y, start.z, .14, color);
      orb(parent, end.x, end.y, end.z, .14, color);
    }
    const carriage = box(parent, 1, 2.13, .69, .84, .44, .69, brass);
    carriage.rotation.set(.2, -.36, .20);
    box(carriage, 0, 0, .52, .80, .10, .07, amber);
    rod(parent, point(-4.5, -3.85, -2.94), point(-4.5, 2.7, -2.94), .11, graphite);
    rod(parent, point(-4.5, 2.7, -2.94), point(3.73, 2.7, -2.94), .10, gold);
  }

  function agentLab(parent: THREE.Group) {
    platform(parent, 5.35, .76, -4.02, true);
    const center = point(.16, .02, 0);
    const frame = new THREE.Group();
    frame.position.copy(center);
    parent.add(frame);
    const prism = mesh(frame, new THREE.DodecahedronGeometry(1.48), brass);
    prism.rotation.set(.31, .33, .34);
    move(prism, 'y', .24);
    const wireframe = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(1.79, 0)), new THREE.LineBasicMaterial({ color: 0xffb966 }));
    frame.add(wireframe);
    move(wireframe, 'y', -.18);
    ring(frame, 0, 0, 0, 2.22, .066, ice, 4.44).rotation.set(.43, -.64, .34);
    halo(frame, 0, 0, .88, 5.9, 5.9, blueHalo);
    for (let index = 0; index < 5; index++) {
      const angle = .36 + index * fullCircle / 5;
      const x = Math.cos(angle) * 3.79;
      const y = Math.sin(angle) * 2.83 - .13;
      const z = .68 + Math.sin(angle * 2) * .41;
      const node = orb(parent, x, y, z, .48, [honey, bone, glass][index % 3]);
      move(node, 'y', .13);
      ring(parent, x, y, z + .13, .71, .045, index % 2 ? amber : ice, 5.24).rotation.set(.16, x * -.13, -angle / 3);
      wire(parent, [center, point(x * .57, y * .63, 1.27), point(x, y, z)], .034, index % 2 ? gold : ice);
      rod(parent, point(x, -3.93, z - .13), point(x, y - .32, z - .13), .033, metal);
    }
  }

  function batchWorks(parent: THREE.Group) {
    platform(parent, 5.78, .84);
    for (let lane = 0; lane < 6; lane++) {
      const x = (lane - 2.5) * 1.25;
      for (const offset of [-.26, .26]) {
        wire(parent, [point(x + offset, -3.70, 3.9), point(x + offset, -3.36, 1.08), point(x * .91 + offset, -2.3, -1.16), point(x * .73 + offset, .4 + lane * .23, -4.36)], .045, offset > 0 ? gold : metal);
      }
      for (let batch = 0; batch < 3; batch++) {
        const z = 3.34 - batch * 1.17 - lane % 2 * .41;
        const y = -3.35 + batch * .24;
        box(parent, x, y, z, .73, .33, .72, (lane + batch) % 3 ? metal : brass);
        box(parent, x, y + .18, z, .45, .035, .31, lane % 2 ? ice : amber);
      }
    }
    for (let shelf = 0; shelf < 5; shelf++) {
      const height = -.68 + shelf * .68;
      box(parent, 0, height, -4.32, 7.86 - .48 * shelf, .28, .65, metal);
      box(parent, 0, height, -3.98, 7.22 - .45 * shelf, .043, .044, shelf % 2 ? ice : amber);
    }
    for (const side of [-1, 1]) {
      rod(parent, point(side * 4.53, -3.9, -4.44), point(side * 3.14, 2.05, -4.44), .16, graphite);
    }
  }

  function departure(parent: THREE.Group) {
    platform(parent, 5.68, .81);
    const vault = ring(parent, 0, .20, -2.87, 4.57, .25, metal, 3.98);
    vault.rotation.z = -.40;
    vault.scale.y = 1.18;
    const rim = ring(parent, 0, .20, -2.58, 4.32, .064, amber, 3.83);
    rim.rotation.z = -.32;
    rim.scale.y = 1.17;
    const sun = orb(parent, 0, .70, -4.39, 1.57, honey);
    move(sun, 'y', .10);
    halo(parent, 0, .70, -3.45, 13.7, 10.4);
    for (const side of [-1, 1]) {
      rod(parent, point(side * 4.86, -3.92, -2.9), point(side * 4.55, 1.05, -2.7), .28, brass);
      rod(parent, point(side * 4.61, -3.88, -2.66), point(side * 4.35, .70, -2.5), .060, amber);
      for (let step = 0; step < 6; step++) {
        box(parent, side * (.50 + step * .063), -3.81, -3.57 + step * 1.13, .12, .035, .82, step % 2 ? gold : amber);
      }
    }
  }

  function archiveArtifact(parent: THREE.Group) {
    platform(parent, 5.18, .77, -3.99, true);
    const artifact = mesh(parent, new THREE.OctahedronGeometry(2.4, 1), brass, 0, -.37, 0);
    artifact.rotation.set(.28, .41, .29);
    move(artifact, 'y', .19);
    const guard = ring(parent, 0, -.37, 0, 3.45, .081, gold, 5.4);
    guard.rotation.set(.5, .4, .4);
    halo(parent, 0, -.25, 1.08, 5.7);
  }

  function prototypeBench(parent: THREE.Group) {
    platform(parent, 5.49, .77, -3.89, true);
    const glassPlate = new THREE.CylinderGeometry(2.39, 2.55, .11, 56, 1, false);
    const instrument = new THREE.Group();
    instrument.position.set(.25, .95, -.12);
    instrument.rotation.set(.73, -.34, -.25);
    parent.add(instrument);
    mesh(instrument, glassPlate, glass).rotation.x = Math.PI / 2;
    ring(instrument, 0, 0, -.09, 2.53, .10, gold);
    ring(instrument, 0, 0, .04, 2.08, .042, ice, 4.4);
    const sweep = ring(instrument, 0, 0, .11, 1.48, .051, amber, 2.11);
    move(sweep, 'z', .31);
    for (const side of [-1, 1]) {
      rod(parent, point(side * 2.89, -3.85, 1.41), point(0, 1.11, -.3), .16, graphite);
    }
    rod(parent, point(0, -3.85, -2.65), point(.26, 1.10, -.37), .18, metal);
    rod(instrument, point(0, 0, -.38), point(0, 0, 1.54), .07, brass);
    orb(instrument, 0, 0, 1.58, .22, honey);
    halo(instrument, 0, 0, 1.58, 3.47, 3.47);
  }

  function applicationLayers(parent: THREE.Group) {
    platform(parent, 5.50, .79);
    const geometry = new THREE.BoxGeometry(5.83, .34, 2.68);
    for (let layer = 0; layer < 4; layer++) {
      const panel = new THREE.Group();
      panel.position.set((layer - 1.5) * .38, -2.63 + layer * 1.39, -layer * .56);
      panel.rotation.set(.15, -.19 + layer * .14, (layer - 1.25) * .067);
      parent.add(panel);
      mesh(panel, geometry, layer % 2 ? graphite : metal);
      box(panel, 0, .061, 1.36, 5.57, .077, .061, gold);
      box(panel, 0, .194, .08, 4.75, .038, 1.88, layer === 3 ? glass : brass);
      for (let field = 0; field < 6; field++) {
        box(panel, -2.02 + field * .61, .23, .74, .17, .034, .34, field === layer ? amber : bone);
      }
    }
    for (const side of [-1, 1]) {
      wire(parent, [point(side * 3.82, -3.83, 2.27), point(side * 3.68, -1.38, 1.06), point(side * 3.29, .46, -1.05), point(side * 2.41, 2.28, -1.72)], .105, brass);
      wire(parent, [point(side * 3.73, -3.86, 2.42), point(side * 3.35, -1.23, 1.32), point(side * 2.66, .82, -1.47)], .039, side === 1 ? amber : ice);
    }
  }

  function operationsTower(parent: THREE.Group) {
    platform(parent, 5.64, .82);
    const core = new THREE.Group();
    core.position.set(.07, -.30, -1.11);
    parent.add(core);
    mesh(core, angularPlate, metal, 0, -.19, 0).scale.set(1.33, 6.8, 1.33);
    const spire = mesh(core, new THREE.ConeGeometry(1.21, 1.65, 10), brass, 0, 3.89, 0);
    spire.rotation.y = .41;
    for (let tier = 0; tier < 5; tier++) {
      const y = -2.65 + tier * 1.30;
      mesh(core, angularPlate, graphite, 0, y, 0).scale.set(1.48, .29, 1.48);
      const collar = ring(core, 0, y + .17, 0, 1.46, .046, tier % 2 ? ice : gold);
      collar.rotation.x = Math.PI / 2;
    }
    for (const side of [-1, 1]) {
      for (let index = 0; index < 2; index++) {
        const x = side * (2.46 + index * 1.13);
        const height = 4.50 - index * 1.31;
        const z = .13 + index * 1.45;
        box(parent, x, -3.81 + height / 2, z, .81, height, .96, graphite);
        box(parent, x, -3.81 + height, z, .91, .13, 1.10, brass);
        box(parent, x + side * .14, -3.81 + height * .57, z + .50, .067, height * .63, .046, index ? amber : ice);
        wire(parent, [point(x, -3.34 + height, z), point(side * 1.84, -.29 + height * .29, z + .24), point(side * .84, -.53 + height * .54, -1.25)], .067, gold);
      }
    }
    halo(core, 0, 3.53, 1.03, 4.18, 2.72, blueHalo);
  }

  const factories = new Map<string, (group: THREE.Group) => void>([
    ['signal', orrery], ['mcp', toolVault], ['evidence', evidenceArray], ['archive', library],
    ['marketplace', marketplace], ['orchestrator', agentLab], ['taxi', batchWorks], ['exitBeacon', departure],
    ['internship', prototypeBench], ['ic1', applicationLayers], ['ic2', operationsTower],
  ]);
  const colors = [0xff9f42, 0xffb056, 0x95b9d6, 0xffb16b, 0xe49149, 0x9cbbdf, 0xe1b56b, 0xff9834].map((hex) => new THREE.Color(hex));
  const rooms = stops.map((stop, index) => ({
    stop,
    center: point(Math.sin(index * .92) * 6.4, 0, -pitch * index),
    group: undefined as THREE.Group | undefined,
    exhibit: undefined as THREE.Group | undefined,
    plaque: undefined as THREE.Group | undefined,
    lean: index % 2 ? 1 : -1,
  }));

  const passages = rooms.slice(1).map((room, index) => {
    const previous = rooms[index].center;
    const focus = point(room.center.x + 1.1, .53, room.center.z);
    const gateZ = previous.z + gateOffset;
    const throwDepth = gateZ - focus.z;
    const farRatio = gateFrontDistance / throwDepth;
    const portalX = (previous.x - 11.30 + focus.x * farRatio) / (1 + farRatio);
    const slope = (focus.x - portalX) / throwDepth;
    return {
      destination: room.stop.id,
      kind: room.stop.category === 'personal' || room.stop.id === rooms.at(-1)?.stop.id ? 'lens' as const : 'vault' as const,
      center: point(portalX, 0, gateZ),
      focus, slope, angle: -Math.atan(slope),
      door: undefined as ReturnType<typeof createChamberGate> | undefined,
      renderedOpen: -1,
    };
  });

  const dust = new THREE.PointsMaterial({ color: 0xc7be9c, size: .046, transparent: true, opacity: .78, sizeAttenuation: true });
  const flatDummy = new THREE.Object3D();

  function tunnel(parent: THREE.Group, index: number) {
    const spanX = (rooms[index + 1]?.center.x ?? rooms[index].center.x) - rooms[index].center.x;
    box(parent, 0, lowerDeck - .14, 0, 70, .25, pitch, stone);
    box(parent, 0, lowerDeck + .008, -.18, 16.5, .063, pitch, graphite);
    for (const side of [-1, 1]) {
      wire(parent, [point(side * 6.74, lowerDeck + .09, 13.2), point(side * 7.91, lowerDeck + .08, 2.2), point(side * 7.08 + spanX * .38, lowerDeck + .08, -9.3), point(side * 6.74 + spanX * .52, lowerDeck + .08, -17.1)], .048, gold);
    }

    const strips = new THREE.InstancedMesh(unitBox, index % 3 === 0 ? ice : brass, 24);
    for (let lamp = 0; lamp < 24; lamp++) {
      flatDummy.position.set((lamp < 12 ? -1 : 1) * 8.7, lowerDeck + .041, -15.2 + (lamp % 12) * 2.64);
      flatDummy.scale.set(.092, .09, lamp % 3 === 0 ? .75 : .32);
      flatDummy.updateMatrix();
      strips.setMatrixAt(lamp, flatDummy.matrix);
    }
    parent.add(strips);
    for (const side of [-1, 1]) {
      for (let column = 0; column < 4; column++) {
        const x = side * (13.1 + column * 2.25);
        const z = -2.2 - column * 4.76;
        const height = 6.40 + (Math.sin(index * 37 + column * 22) + 1) * 4.8;
        const wall = mesh(parent, angularPlate, column % 2 === 0 ? graphite : metal, x, lowerDeck + height / 2, z);
        wall.scale.set(1.41 + column * .21, height, 1.13 + column * .23);
        box(parent, x - side * .39, lowerDeck + height * .65, z + 1.08 + column * .18, .095, height * .42, .062, column === 0 ? gold : brass);
      }
    }

    const flecks = new Float32Array(3 * 86);
    for (let p = 0; p < 86; p++) {
      flecks[3 * p] = ((p * 37 % 83) / 82 - .5) * 41;
      flecks[3 * p + 1] = ((p * 53 % 89) / 88) * 19 - 2;
      flecks[3 * p + 2] = ((p * 61 % 97) / 96 - .5) * pitch;
    }
    const cloud = new THREE.BufferGeometry();
    cloud.setAttribute('position', new THREE.BufferAttribute(flecks, 3));
    parent.add(new THREE.Points(cloud, dust));
  }

  function batchBoxes(root: THREE.Group) {
    const batches = new Map<THREE.Material, THREE.Mesh[]>();
    root.traverse((object) => {
      if (!(object instanceof THREE.Mesh) || object instanceof THREE.InstancedMesh ||
          object.geometry !== unitBox || Array.isArray(object.material)) return;
      const matches = batches.get(object.material) ?? [];
      matches.push(object);
      batches.set(object.material, matches);
    });
    root.updateWorldMatrix(true, true);
    const inverse = new THREE.Matrix4().copy(root.matrixWorld).invert();
    const matrix = new THREE.Matrix4();
    for (const [material, boxes] of batches) {
      if (boxes.length < 3) continue;
      const instances = new THREE.InstancedMesh(unitBox, material, boxes.length);
      boxes.forEach((object, index) => {
        instances.setMatrixAt(index, matrix.multiplyMatrices(inverse, object.matrixWorld));
        object.removeFromParent();
      });
      root.add(instances);
    }
  }

  function chamberArchitecture(parent: THREE.Group, category: CapsuleStop['category']) {
    if (category === 'personal') {
      const ellipse = ring(parent, 0, .28, -8.18, 7.82, .085, graphite, Math.PI);
      ellipse.scale.y = .59;
      const lamp = ring(parent, 0, .28, -7.98, 7.52, .027, ice, Math.PI * .90);
      lamp.rotation.z = Math.PI * .05;
      lamp.scale.y = .61;
      for (const side of [-1, 1]) {
        const outer = point(side * 7.6, lowerDeck + .19, -7.38);
        const inner = point(side * 6.62, 2.85, -7.97);
        rod(parent, outer, inner, .13, metal);
        halo(parent, side * 6.46, 1.1, -8.57, 5.3, 6.8, blueHalo);
      }
    } else if (category === 'work') {
      for (const side of [-1, 1]) {
        const x = side * 7.78;
        box(parent, x, -.81, -8.13, .60, 9.02, 1.42, graphite);
        box(parent, x, .27, -7.30, .074, 6.5, .080, gold);
        rod(parent, point(x, 3.65, -8.12), point(side * 4.70, 5.45, -8.14), .19, brass);
      }
    }
  }

  function threshold(parent: THREE.Group, index: number) {
    const passage = passages[index];
    if (!passage) return;
    const door = createChamberGate(passage.kind, rooms[index + 1].stop.title);
    passage.door = door;
    door.object.position.copy(passage.center).sub(rooms[index].center);
    door.object.rotation.y = passage.angle;
    parent.add(door.object);

    const frame = new THREE.Group();
    frame.position.copy(door.object.position);
    frame.rotation.y = passage.angle;
    parent.add(frame);
    const isLens = passage.kind === 'lens';
    const edge = isLens ? ice : amber;
    const sideMaterial = isLens ? metal : graphite;
    const underside = isLens ? 5.87 : 6.09;
    box(frame, 0, -4.45, -.62, 11.72, .34, 21.90, sideMaterial);
    box(frame, 0, underside + .19, -.45, 11.96, .39, 20.14, sideMaterial);
    const beams = isLens ? [-8.2, -5.6, -3.0, 3.0, 5.6, 8.2] : [-7.70, -3.9, 3.9, 7.70];
    for (const depth of beams) {
      box(frame, 0, underside - .12, depth, 11.54, .25, isLens ? .27 : .61, isLens ? metal : brass);
      box(frame, 0, underside - .246, depth + .06, 8.92, .040, .073, edge);
    }
    for (const side of [-1, 1]) {
      const x = side * 5.71;
      const forward = side === 1 ? 4.82 : 8.91;
      box(frame, x, .68, forward * .5, .46, 10.18, forward, sideMaterial);
      box(frame, x, .68, -6.04, .46, 10.18, 9.61, sideMaterial);
      box(frame, x - side * .283, 3.46, -4.60, .079, .072, 8.17, edge);
      box(frame, x - side * .283, -2.92, -5.06, .060, .091, 8.93, isLens ? ice : brass);
      box(frame, side * 2.93, -4.25, -.92, .071, .052, 19.86, edge);
      for (let bay = 0; bay < 3; bay++) {
        const depth = -3.3 - bay * 2.56;
        box(frame, x - side * .28, -.07, depth, .099, 7.01, isLens ? .092 : .31, isLens ? graphite : brass);
        box(frame, x - side * .345, 1.7, depth + .16, .044, 1.31, .055, edge);
      }
      halo(frame, x * .89, -.04, -9.92, 4.17, 6.2, isLens ? blueHalo : goldHalo);
    }
    batchBoxes(frame);
  }

  function build(index: number) {
    const room = rooms[index];
    if (room.group) return;
    const group = new THREE.Group();
    group.name = room.stop.id;
    group.position.copy(room.center);
    stage.add(group);
    room.group = group;
    tunnel(group, index);
    const backdropStructure = new THREE.Group();
    backdropStructure.position.x = 5.83;
    group.add(backdropStructure);
    chamberArchitecture(backdropStructure, room.stop.category);
    batchBoxes(group);
    threshold(group, index);
    const exhibit = new THREE.Group();
    group.add(exhibit);
    room.exhibit = exhibit;
    (factories.get(room.stop.scene ?? '') ?? archiveArtifact)(exhibit);
    batchBoxes(exhibit);
  }

  function clean(group: THREE.Object3D) {
    const foundGeometry = new Set<THREE.BufferGeometry>();
    const foundMaterial = new Set<THREE.Material>();
    const foundTexture = new Set<THREE.Texture>();
    group.traverse((object) => {
      const { geometry, material } = object as THREE.Mesh;
      if (geometry) foundGeometry.add(geometry);
      if (material) for (const entry of Array.isArray(material) ? material : [material]) foundMaterial.add(entry);
      if (object instanceof THREE.InstancedMesh) object.dispose();
    });
    foundMaterial.forEach((material) => {
      for (const value of Object.values(material)) {
        if (value instanceof THREE.Texture) foundTexture.add(value);
      }
      material.dispose();
    });
    foundGeometry.forEach((geometry) => geometry.dispose());
    foundTexture.forEach((texture) => texture.dispose());
  }

  let progress = 0;
  let time = 0;
  let lowMotion = reduced;
  let focusUrl: string | null = null;
  let viewportWidth = 0;
  let viewportHeight = 0;
  let portrait = false;
  let disposed = false;
  const aim = point(0, 0, 0);
  const restFrom = point(0, 0, 0);
  const restTo = point(0, 0, 0);
  const lookFrom = point(0, 0, 0);
  const lookTo = point(0, 0, 0);
  const gateFront = point(0, 0, 0);
  const gateBack = point(0, 0, 0);
  const through = point(0, 0, 0);
  const curveStart = point(0, 0, 0);
  const curveEnd = point(0, 0, 0);
  const normalFill = new THREE.Color(0x92add8);
  const coolFill = new THREE.Color(0x80c4f0);
  const normalHaze = new THREE.Color(light ? '#3a3841' : '#151b2a');
  const coolHaze = new THREE.Color(light ? '#384856' : '#122c3b');
  const blueBounce = new THREE.Color(0x71bfec);
  const hitTest = new THREE.Raycaster();
  const pointer = new THREE.Vector2();

  function setLayout(index: number) {
    const room = rooms[index];
    if (room.exhibit) {
      const shortPhone = portrait && viewportHeight < 720;
      room.exhibit.position.x = portrait ? 0 : index === 0 ? 2.84 : 2.32;
      room.exhibit.position.y = shortPhone && index === 0 ? .40 : 0;
      room.exhibit.scale.setScalar(shortPhone && index === 0 ? .93 : 1);
    }
    if (!room.plaque) return;
    const widePhone = Math.min(1, viewportWidth / 410);
    if (portrait) {
      room.plaque.position.set(.12, viewportHeight < 700 ? -3.20 : -3.05, 8.47);
      room.plaque.rotation.set(-.09, .025, 0);
      room.plaque.scale.setScalar(1.03 * widePhone);
    } else {
      room.plaque.position.set(-6.17, .12, 6.19);
      room.plaque.rotation.set(-.055, .18, 0);
      room.plaque.scale.setScalar(.86);
    }
  }

  function keepView(current: number) {
    rooms.forEach((room, index) => {
      const distance = Math.abs(index - current);
      if (distance <= 2) build(index);
      if (!room.group) return;
      room.group.visible = distance <= 2;
      if (distance <= 1 && !room.plaque) {
        room.plaque = createPlaque(room.stop, index);
        room.group.add(room.plaque);
      } else if (distance > 1 && room.plaque) {
        room.group.remove(room.plaque);
        clean(room.plaque);
        room.plaque = undefined;
      }
      if (room.group.visible) setLayout(index);
    });
  }

  function updateFocusedLink() {
    const plaque = rooms[Math.round(progress)].plaque;
    plaque?.traverse((object) => {
      if (typeof object.userData.url !== 'string') return;
      const material = (object as THREE.Mesh).material;
      if (material instanceof THREE.MeshStandardMaterial) {
        const focused = focusUrl === object.userData.url;
        material.emissive.setHex(focused ? 0xf79c44 : 0);
        material.emissiveIntensity = focused ? .88 : 0;
        const scale = focused ? 1.06 : 1;
        object.parent?.scale.set(scale, scale, 1);
      }
    });
  }

  function gateOpen(fraction: number) {
    return THREE.MathUtils.smoothstep(fraction, approachEnd, crossingStart)
      * (1 - THREE.MathUtils.smoothstep(fraction, crossingEnd, closingEnd));
  }

  function getPassage() {
    const index = Math.floor(progress);
    const fraction = progress - index;
    const passage = passages[index];
    if (!passage || fraction <= 0.001) return null;
    const phase = fraction < approachEnd ? 'approach' : fraction < crossingStart ? 'opening'
      : fraction <= crossingEnd ? 'crossing' : fraction < closingEnd ? 'closing' : 'reveal';
    return {
      destination: passage.destination, kind: passage.kind, open: gateOpen(fraction), fraction,
      phase, crossed: THREE.MathUtils.smoothstep(fraction, crossingStart, crossingEnd) >= gateFrontDistance / (gateFrontDistance + gateBackDistance),
    };
  }

  function restPose(index: number, position: THREE.Vector3, target: THREE.Vector3) {
    const center = rooms[index].center;
    position.set(center.x - (portrait ? .9 : 3.50), portrait ? 3.15 : 3.25, center.z + (portrait ? 25.1 : 19));
    target.set(center.x - (portrait ? 0 : 2.28), portrait ? -1.47 : .24, center.z);
  }

  function cubic(out: THREE.Vector3, from: THREE.Vector3, first: THREE.Vector3, second: THREE.Vector3, to: THREE.Vector3, amount: number) {
    const remaining = 1 - amount;
    return out.copy(from).multiplyScalar(remaining ** 3)
      .addScaledVector(first, 3 * remaining ** 2 * amount)
      .addScaledVector(second, 3 * remaining * amount ** 2)
      .addScaledVector(to, amount ** 3);
  }

  function flight(index: number, fraction: number) {
    const next = index + 1;
    const passage = passages[index];
    const { center: doorCenter, slope, focus } = passage;
    restPose(next, restTo, lookTo);
    gateFront.set(doorCenter.x - slope * gateFrontDistance, .36, doorCenter.z + gateFrontDistance);
    gateBack.set(doorCenter.x + slope * gateBackDistance, .18, doorCenter.z - gateBackDistance);
    // This sightline follows the physical passage axis all the way to the next exhibit.
    through.copy(focus);

    if (fraction < approachEnd) {
      const approach = THREE.MathUtils.smoothstep(fraction, 0, approachEnd);
      curveStart.copy(restFrom).add(point(-5.1, .32, portrait ? -5.55 : -3.75));
      curveEnd.copy(gateFront).add(point(0, .65, 5.18));
      cubic(camera.position, restFrom, curveStart, curveEnd, gateFront, approach);
      aim.copy(lookFrom).lerp(through, THREE.MathUtils.smoothstep(fraction, 0, approachEnd * .90));
    } else if (fraction < crossingStart) {
      camera.position.copy(gateFront);
      aim.copy(through);
    } else if (fraction <= crossingEnd) {
      const crossing = THREE.MathUtils.smoothstep(fraction, crossingStart, crossingEnd);
      camera.position.copy(gateFront).lerp(gateBack, crossing);
      aim.copy(through).lerp(lookTo, THREE.MathUtils.smoothstep(crossing, .33, 1) * .47);
    } else if (fraction < closingEnd) {
      camera.position.copy(gateBack);
      const lookAcross = THREE.MathUtils.smoothstep(fraction, crossingEnd, closingEnd);
      aim.copy(through).lerp(lookTo, .47 + lookAcross * .22);
    } else {
      const reveal = THREE.MathUtils.smoothstep(fraction, closingEnd, 1);
      curveStart.copy(gateBack).add(point(1.30, .19, -1.95));
      curveEnd.copy(restTo).add(point(-4.92, .69, 2.20));
      cubic(camera.position, gateBack, curveStart, curveEnd, restTo, reveal);
      aim.copy(through).lerp(lookTo, .69 + reveal * .31);
    }
  }

  function render() {
    if (disposed) return;
    const active = Math.round(progress);
    keepView(active);
    const origin = Math.floor(progress);
    const next = Math.min(origin + 1, rooms.length - 1);
    const fraction = progress - origin;
    const traveling = next !== origin && fraction > 0;
    const passage = getPassage();
    restPose(origin, restFrom, lookFrom);
    camera.position.copy(restFrom);
    aim.copy(lookFrom);
    if (traveling) flight(origin, fraction);
    camera.lookAt(aim);
    gatewayLight.intensity = 0;
    if (traveling) {
      const gate = passages[origin];
      const front = 7.4;
      gatewayLight.position.set(gate.center.x - gate.slope * front, 2.6, gate.center.z + front);
      gatewayLight.color.setHex(gate.kind === 'lens' ? 0xa8d8ff : 0xffd0a5);
      gatewayLight.intensity = 110 * THREE.MathUtils.smoothstep(fraction, 0, .17)
        * (1 - THREE.MathUtils.smoothstep(fraction, .79, .99));
    }
    const banking = Math.sin(Math.PI * fraction / approachEnd) ** 2;
    if (fraction < approachEnd) camera.rotateZ(banking * .063 * rooms[origin].lean);
    passages.forEach((entry, index) => {
      if (!entry.door) return;
      const amount = index === origin ? passage?.open ?? 0 : 0;
      if (entry.renderedOpen !== amount) {
        entry.door.setOpen(amount);
        entry.renderedOpen = amount;
      }
    });

    const tint = THREE.MathUtils.smoothstep(fraction, crossingStart, closingEnd);
    const cool = THREE.MathUtils.lerp(Number(rooms[origin].stop.category === 'personal'), Number(rooms[next].stop.category === 'personal'), tint);
    fill.color.copy(normalFill).lerp(coolFill, cool * .89);
    haze.color.copy(normalHaze).lerp(coolHaze, cool * .67);
    const chamberSightline = THREE.MathUtils.smoothstep(fraction, approachEnd, crossingStart)
      * (1 - THREE.MathUtils.smoothstep(fraction, crossingEnd, 1));
    haze.density = .030 - chamberSightline * .012;
    const from = rooms[origin].center;
    const to = rooms[next].center;
    bounce.position.set(THREE.MathUtils.lerp(from.x, to.x, tint) + 3.2, .52, THREE.MathUtils.lerp(from.z, to.z, tint) + 5.28);
    bounce.color.copy(colors[origin % colors.length]).lerp(colors[next % colors.length], tint * .83).lerp(blueBounce, cool * .72);
    for (const { object, axis, speed, start } of movers) object.rotation[axis] = start + speed * (lowMotion ? 0 : time + progress * 2.25);
    updateFocusedLink();
    renderer.render(stage, camera);
  }

  function resize() {
    viewportWidth = canvas.clientWidth || window.innerWidth;
    viewportHeight = canvas.clientHeight || window.innerHeight;
    const aspect = viewportWidth / Math.max(1, viewportHeight);
    portrait = aspect < .91;
    camera.aspect = aspect;
    camera.fov = portrait ? THREE.MathUtils.clamp(27.5 / aspect, 43, 61) : 43;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, portrait ? 1.3 : 1.6));
    renderer.setSize(viewportWidth, viewportHeight, false);
    render();
  }

  function setProgress(value: number) {
    progress = THREE.MathUtils.clamp(lowMotion ? Math.round(value) : value, 0, rooms.length - 1);
  }

  function setReduced(value: boolean) {
    lowMotion = value;
    if (value) progress = Math.round(progress);
  }

  function advanceTime(ms: number) {
    if (!lowMotion && Number.isFinite(ms)) time += ms / 1000;
    render();
  }

  function linkAt(clientX: number, clientY: number): string | undefined {
    const active = Math.round(progress);
    if (Math.abs(active - progress) > .16) return;
    const plaque = rooms[active].plaque;
    if (!plaque) return;
    const bounds = canvas.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    pointer.set((clientX - bounds.left) / bounds.width * 2 - 1, 1 - (clientY - bounds.top) / bounds.height * 2);
    hitTest.setFromCamera(pointer, camera);
    const hit = hitTest.intersectObject(plaque, true)[0];
    return typeof hit?.object.userData.url === 'string' ? hit.object.userData.url : undefined;
  }

  function setFocusedLink(url: string | null) {
    if (focusUrl === url) return;
    focusUrl = url;
    render();
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    window.removeEventListener('resize', resize);
    clean(stage);
    backdrop.dispose();
    studio.dispose();
    renderer.dispose();
  }

  window.addEventListener('resize', resize);
  resize();
  return { setProgress, setReduced, advanceTime, render, linkAt, setFocusedLink, getPassage, dispose };
}
