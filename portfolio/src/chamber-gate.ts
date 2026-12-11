import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

type GateKind = 'vault' | 'lens';

const fullTurn = Math.PI * 2;
const lensRadius = 4.23;
const wallWidth = 21;
const wallHeight = 12.4;

function material(color: number, roughness: number, metalness: number) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness });
}

function light(color: number, strength: number) {
  return new THREE.MeshStandardMaterial({
    color, emissive: color, emissiveIntensity: strength, roughness: .48, metalness: .1,
  });
}

function part(parent: THREE.Object3D, geometry: THREE.BufferGeometry, surface: THREE.Material | THREE.Material[], x = 0, y = 0, z = 0) {
  const mesh = new THREE.Mesh(geometry, surface);
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}

function ease(value: number, from: number, to: number) {
  return THREE.MathUtils.smoothstep(value, from, to);
}

function circleHole(radius: number) {
  const hole = new THREE.Path();
  hole.absarc(0, 0, radius, 0, fullTurn, true);
  return hole;
}

function centeredExtrusion(shape: THREE.Shape, depth: number, bevel: number) {
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel,
    bevelSegments: 2, curveSegments: 48, steps: 1,
  });
  geometry.translate(0, 0, -depth / 2);
  return geometry;
}

function annulus(inner: number, outer: number, depth: number, bevel: number) {
  const shape = new THREE.Shape();
  shape.absarc(0, 0, outer, 0, fullTurn, false);
  shape.holes.push(circleHole(inner));
  return centeredExtrusion(shape, depth, bevel);
}

function machiningGrain() {
  const width = 128;
  const height = 96;
  const pixels = new Uint8Array(width * height * 4);
  let state = 731;
  function next() {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  }
  for (let y = 0; y < height; y++) {
    const brushedLine = 166 + next() * 72;
    for (let x = 0; x < width; x++) {
      const intensity = Math.round(brushedLine + 11 * Math.cos((x + y * .37) * Math.PI / 23) + 11 * next());
      const offset = (y * width + x) * 4;
      pixels.set([intensity, intensity, intensity, 255], offset);
    }
  }
  const grain = new THREE.DataTexture(pixels, width, height);
  grain.wrapS = THREE.RepeatWrapping;
  grain.wrapT = THREE.RepeatWrapping;
  grain.minFilter = THREE.LinearMipmapLinearFilter;
  grain.magFilter = THREE.LinearFilter;
  grain.generateMipmaps = true;
  grain.needsUpdate = true;
  return grain;
}

function brushedSteel(grain: THREE.Texture, color: number, roughness: number, metalness: number, fill: number) {
  const plate = material(color, roughness, metalness);
  plate.roughnessMap = grain;
  plate.bumpMap = grain;
  plate.bumpScale = .032;
  plate.emissive.setHex(0x718b9c);
  plate.emissiveIntensity = fill;
  return plate;
}

function createVault() {
  const object = new THREE.Group();
  object.name = 'Graphite vault bulkhead';
  const grain = machiningGrain();
  const wallSteel = brushedSteel(grain, 0x424b50, .79, .31, .035);
  const steel = brushedSteel(grain, 0x68757c, .62, .36, .11);
  const graphite = brushedSteel(grain, 0x57636a, .66, .32, .21);
  const armor = brushedSteel(grain, 0x6c7a7f, .60, .36, .29);
  const recessed = material(0x1e272c, .67, .3);
  const runner = material(0x9aadaf, .39, .48);
  const copper = material(0xc38757, .36, .53);
  const wornCopper = material(0x704735, .64, .46);
  const lockingPin = light(0xe2d3b1, .32);
  const wearStop = material(0x595c53, .48, .52);
  const amber = light(0xffa95d, 1.7);
  const perimeter = light(0xd28b52, .87);
  const bronzeTrack = light(0xb36c3f, .74);
  const shoulder = new RoundedBoxGeometry(6.18, wallHeight, 1.38, 3, .13);
  const header = new RoundedBoxGeometry(8.76, 2.13, 1.38, 3, .12);
  const jamb = new RoundedBoxGeometry(.27, 8.5, 1.59, 2, .04);
  const track = new RoundedBoxGeometry(19.5, .16, .30, 2, .036);
  const narrowTrack = new RoundedBoxGeometry(19.74, .063, .22, 2, .018);
  const perimeterLine = new THREE.BoxGeometry(.048, 7.65, .055);
  const trackSignal = new RoundedBoxGeometry(3.24, .026, .046, 2, .01);
  const fixing = new THREE.CylinderGeometry(.081, .093, .060, 8);
  fixing.rotateX(Math.PI / 2);

  for (const side of [-1, 1]) {
    part(object, shoulder, wallSteel, side * 7.41).castShadow = true;
    part(object, header, wallSteel, 0, side * 5.18).castShadow = true;
    part(object, jamb, steel, side * 4.22);
    for (const face of [-1, 1]) {
      part(object, track, recessed, 0, side * 4.45, face * .76);
      part(object, narrowTrack, runner, 0, side * 4.43, face * .92);
      for (const trackSide of [-1, 1]) {
        part(object, trackSignal, bronzeTrack, trackSide * 5.84, side * 4.50, face * .98);
      }
      part(object, perimeterLine, perimeter, side * 4.12, 0, face * .71);
    }
  }

  const trimGeometry = new RoundedBoxGeometry(.92, 7.89, .17, 2, .07);
  const ventGeometry = new RoundedBoxGeometry(.59, .077, .032, 2, .012);
  const panelGeometry = new RoundedBoxGeometry(4.14, 8.36, .68, 4, .07);
  const shieldGeometry = new RoundedBoxGeometry(3.69, 7.90, .14, 3, .09);
  const barGeometry = new RoundedBoxGeometry(2.60, .135, .127, 2, .028);
  const panelLine = new RoundedBoxGeometry(2.43, .095, .11, 2, .031);
  const armorShape = new THREE.Shape();
  armorShape.moveTo(-1.42, -.41);
  armorShape.lineTo(1.12, -.41);
  armorShape.lineTo(1.38, .06);
  armorShape.lineTo(1.22, .38);
  armorShape.lineTo(-1.18, .38);
  armorShape.lineTo(-1.42, .18);
  armorShape.closePath();
  const armorGeometry = centeredExtrusion(armorShape, .074, .055);
  const slideGeometry = new RoundedBoxGeometry(1.91, .186, .23, 2, .03);
  const latchGeometry = new RoundedBoxGeometry(.77, .26, .19, 2, .035);
  const cap = new THREE.CylinderGeometry(.222, .244, .133, 10);
  cap.rotateX(Math.PI / 2);
  const capCore = new THREE.CylinderGeometry(.11, .13, .058, 9);
  capCore.rotateX(Math.PI / 2);
  const boltPin = new THREE.CylinderGeometry(.056, .056, .52, 8);
  boltPin.rotateZ(Math.PI / 2);
  const boltTip = new THREE.CylinderGeometry(.075, .075, .11, 10);
  boltTip.rotateZ(Math.PI / 2);
  const seam = new THREE.BoxGeometry(.030, 7.98, .024);
  const leaves: Array<{ side: number; leaf: THREE.Group; bolts: THREE.Mesh[] }> = [];

  for (const side of [-1, 1]) {
    const leaf = new THREE.Group();
    const bolts: THREE.Mesh[] = [];
    leaves.push({ side, leaf, bolts });
    part(leaf, panelGeometry, [recessed, graphite, steel, steel, graphite, graphite]).castShadow = true;
    for (const face of [-1, 1]) {
      part(leaf, seam, amber, side * -2.042, 0, face * .346);
      part(object, trimGeometry, graphite, side * 7.9, 0, face * .73);
      for (let vent = 0; vent < 9; vent++) {
        part(object, ventGeometry, vent >= 7 ? wornCopper : recessed, side * 7.9, -2.68 + vent * .66, face * .83);
      }
      part(leaf, shieldGeometry, graphite, side * .08, 0, face * .40);
      for (const rail of [-1, 1]) {
        part(leaf, barGeometry, copper, side * .07, rail * 3.57, face * .50);
        const breastplate = part(leaf, armorGeometry, armor, side * .04, rail * 1.21, face * .49);
        breastplate.rotation.z = side * rail > 0 ? 0 : Math.PI;
        const lip = part(leaf, panelLine, runner, side * -.10, rail * 1.66, face * .55);
        lip.rotation.z = side * rail * .024;
      }
      for (const y of [-2.36, 0, 2.36]) {
        part(leaf, slideGeometry, steel, side * -.78, y, face * .526);
        part(leaf, cap, wornCopper, side * -.16, y, face * .60);
        part(leaf, capCore, lockingPin, side * -.16, y, face * .70);
        const bolt = part(leaf, latchGeometry, copper, side * -1.85, y, face * .56);
        part(bolt, boltPin, lockingPin, side * .02, 0, face * .1);
        part(bolt, boltTip, wearStop, side * .24, 0, face * .1);
        bolts.push(bolt);
      }
      for (const y of [-3.7, 3.7]) {
        part(leaf, fixing, runner, side * 1.68, y, face * .49);
      }
    }
    object.add(leaf);
  }

  function setOpen(amount: number) {
    const unlatch = ease(amount, 0, .3);
    const retract = ease(amount, .26, 1);
    for (const { side, leaf, bolts } of leaves) {
      leaf.position.set(side * (2.073 + 4.6 * retract), 0, -.26 * unlatch);
      bolts.forEach((bolt) => {
        bolt.position.x = side * (-1.85 + unlatch * .73);
        bolt.rotation.z = side * unlatch * .12;
      });
    }
    amber.emissiveIntensity = 1.65 + Math.sin(ease(amount, 0, .4) * Math.PI) * 1.1;
  }

  setOpen(0);
  return { object, setOpen };
}

function leafShape(radius: number) {
  const shape = new THREE.Shape();
  shape.moveTo(-radius - .088, .026);
  shape.quadraticCurveTo(-radius + 1.22, -.92, -.57, -2.37);
  shape.quadraticCurveTo(.20, -1.18, .12, .04);
  shape.quadraticCurveTo(.19, 1.15, -.57, 2.37);
  shape.quadraticCurveTo(-radius + 1.45, 1.01, -radius - .088, .026);
  return shape;
}

function createLens() {
  const object = new THREE.Group();
  object.name = 'Personal gallery kinetic lens';
  const wall = material(0x394b4b, .68, .32);
  const backing = material(0x223a40, .56, .41);
  const opal = material(0xb6ad9b, .47, .27);
  const blueCeramic = material(0x527b80, .49, .31);
  blueCeramic.emissive.setHex(0x34696b);
  blueCeramic.emissiveIntensity = .16;
  const bronze = material(0xb48558, .38, .54);
  const hingeMetal = material(0x606e6d, .43, .57);
  const dimCyan = light(0x2d8e93, .48);
  const cyan = light(0x80ece8, 1.52);

  const shell = new THREE.Shape();
  shell.moveTo(-wallWidth / 2, -wallHeight / 2);
  shell.lineTo(wallWidth / 2, -wallHeight / 2);
  shell.lineTo(wallWidth / 2, wallHeight / 2);
  shell.lineTo(-wallWidth / 2, wallHeight / 2);
  shell.closePath();
  shell.holes.push(circleHole(lensRadius));
  part(object, centeredExtrusion(shell, 1.17, .07), wall).castShadow = true;

  const innerKeeper = annulus(lensRadius - .035, 4.75, 1.20, .058);
  const outerKeeper = annulus(4.66, 5.23, .29, .048);
  const faceTrim = new THREE.TorusGeometry(4.79, .035, 8, 128);
  const faceLight = new THREE.TorusGeometry(4.30, .043, 8, 128);
  const wedgeLight = new THREE.TorusGeometry(5.02, .048, 8, 15, .65);
  part(object, innerKeeper, backing);
  for (const face of [-1, 1]) {
    part(object, outerKeeper, bronze, 0, 0, face * .59);
    part(object, faceTrim, opal, 0, 0, face * .78);
    part(object, faceLight, cyan, 0, 0, face * .70);
    for (let segment = 0; segment < 6; segment++) {
      part(object, wedgeLight, dimCyan, 0, 0, face * .78).rotation.z = segment * fullTurn / 6 + .18;
    }
  }

  const shoulderWing = new RoundedBoxGeometry(4.65, .30, .35, 3, .068);
  const shoulderLight = new RoundedBoxGeometry(2.92, .050, .16, 2, .022);
  for (const face of [-1, 1]) {
    for (const side of [-1, 1]) {
      for (const upper of [-1, 1]) {
        const mount = new THREE.Group();
        mount.position.set(side * 7.27, upper * 2.83, face * .64);
        mount.rotation.z = side * upper * .38;
        part(mount, shoulderWing, backing);
        part(mount, shoulderLight, dimCyan, side * .25, 0, face * .177);
        object.add(mount);
      }
    }
  }

  const radius = 4.55;
  const petalGeometry = centeredExtrusion(leafShape(radius), .207, .042);
  const bracketGeometry = new RoundedBoxGeometry(.44, 1.68, .81, 3, .07);
  const spindleGeometry = new THREE.CylinderGeometry(.16, .16, 1.42, 14);
  const spindleCap = new THREE.CylinderGeometry(.22, .22, .23, 10);
  const rib = new THREE.CubicBezierCurve3(
    new THREE.Vector3(-.02, -.15, 0), new THREE.Vector3(-1.09, -.53, 0),
    new THREE.Vector3(-2.64, -.47, 0), new THREE.Vector3(-3.69, -.06, 0),
  );
  const ribGeometry = new THREE.TubeGeometry(rib, 18, .066, 6, false);
  const ribLight = new THREE.CubicBezierCurve3(
    new THREE.Vector3(-.20, -.33, 0), new THREE.Vector3(-1.22, -.71, 0),
    new THREE.Vector3(-2.62, -.58, 0), new THREE.Vector3(-3.27, -.244, 0),
  );
  const ribLightGeometry = new THREE.TubeGeometry(ribLight, 12, .024, 5, false);
  const fastening = new THREE.SphereGeometry(.083, 8, 6);
  const leaves: THREE.Group[] = [];

  for (let index = 0; index < 6; index++) {
    const sector = new THREE.Group();
    sector.rotation.z = fullTurn / 6 * index + Math.PI / 6;
    const hinge = new THREE.Group();
    hinge.position.set(radius, 0, -.10);
    sector.add(hinge);
    leaves.push(hinge);

    const ceramic = index % 2 === 0 ? opal : blueCeramic;
    part(hinge, petalGeometry, [ceramic, bronze]).castShadow = true;
    for (const face of [-1, 1]) {
      part(hinge, ribGeometry, bronze, 0, 0, face * .174);
      part(hinge, ribLightGeometry, cyan, 0, 0, face * .175);
      part(hinge, fastening, hingeMetal, -2.47, -.34, face * .172);
    }
    part(sector, bracketGeometry, backing, radius + .13, 0, 0);
    part(sector, spindleGeometry, hingeMetal, radius, 0, .244);
    for (const end of [-1, 1]) {
      part(sector, spindleCap, bronze, radius, end * .75, .244);
    }
    object.add(sector);
  }

  const seal = new THREE.Mesh(new THREE.SphereGeometry(.15, 12, 8), cyan);
  seal.position.z = .05;
  object.add(seal);

  function setOpen(amount: number) {
    leaves.forEach((leaf, index) => {
      const start = index * .038;
      const dial = ease(amount, start, .81 + start);
      const unseat = ease(amount, start, .19 + start);
      leaf.position.x = radius + dial * .23;
      leaf.position.z = -.10 - index * .017 - .16 * unseat;
      leaf.rotation.z = -.039 * Math.sin(dial * Math.PI);
      leaf.rotation.y = -Math.PI * .525 * dial;
    });
    const aperture = ease(amount, .11, 1);
    seal.visible = amount < .24;
    seal.scale.setScalar(1 - .8 * ease(amount, 0, .24));
    cyan.emissiveIntensity = 1.45 + aperture * 1.45;
  }

  setOpen(0);
  return { object, setOpen };
}

function addInscription(parent: THREE.Group, title: string, kind: GateKind) {
  const surface = document.createElement('canvas');
  surface.width = 1472;
  surface.height = 150;
  const ink = surface.getContext('2d', { alpha: false });
  if (!ink) return;

  const glass = ink.createLinearGradient(0, 0, 0, surface.height);
  glass.addColorStop(0, '#131918');
  glass.addColorStop(.47, '#222726');
  glass.addColorStop(1, '#161b1a');
  ink.fillStyle = glass;
  ink.fillRect(0, 0, surface.width, surface.height);
  ink.strokeStyle = kind === 'vault' ? '#866348' : '#527f7c';
  ink.lineWidth = 3;
  ink.strokeRect(7, 7, surface.width - 14, surface.height - 14);

  const letterStack = '"Arial Narrow", "Space Grotesk", system-ui, sans-serif';
  let size = 80;
  const inscription = title.toLocaleUpperCase('en');
  ink.font = `700 ${size}px ${letterStack}`;
  while (size > 28 && ink.measureText(inscription).width > surface.width - 132) {
    size -= 2;
    ink.font = `700 ${size}px ${letterStack}`;
  }
  ink.textBaseline = 'middle';
  ink.textAlign = 'center';
  ink.shadowBlur = 13;
  ink.shadowColor = kind === 'vault' ? '#926447' : '#4e8d88';
  ink.fillStyle = kind === 'vault' ? '#ffe0b1' : '#c1f5e8';
  ink.fillText(inscription, surface.width / 2, surface.height / 2 + 3, surface.width - 132);

  const texture = new THREE.CanvasTexture(surface);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  part(parent, new RoundedBoxGeometry(7.13, .73, .13, 3, .052), material(0x585751, .42, .55), 0, 5.72, .78);
  part(parent, new THREE.PlaneGeometry(6.98, .63), new THREE.MeshBasicMaterial({ map: texture, toneMapped: false }), 0, 5.72, .85);
}

export function createChamberGate(kind: GateKind, destinationTitle?: string): { object: THREE.Group; setOpen(amount: number): void } {
  const gate = kind === 'vault' ? createVault() : createLens();
  if (destinationTitle) addInscription(gate.object, destinationTitle, kind);
  return gate;
}
