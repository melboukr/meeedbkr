import * as THREE from 'three';

type Theme = 'dark' | 'light';

const spacing = 30;
const floor = -2.85;
const copper = 0xbf6b3c;

const palettes = {
  dark: {
    background: '#071019', horizon: '#202c35', haze: '#111c26', metal: 0x243745,
    panel: 0x121d28, darkMetal: 0x0c141d, line: 0x466072, silver: 0x9caeb4,
    beam: 0xffb778, blue: 0x83b5ca, sky: 0xc7e0ff, floor: 0x141d25,
  },
  light: {
    background: '#aeb8c0', horizon: '#e1d6c3', haze: '#d0cdc6', metal: 0x6f7c83,
    panel: 0x9b9890, darkMetal: 0x59636a, line: 0x899295, silver: 0xe4d7bd,
    beam: 0xe89555, blue: 0x29728d, sky: 0xfff1dd, floor: 0xabaaa1,
  },
};

function vector(x: number, y: number, z: number) {
  return new THREE.Vector3(x, y, z);
}

export function createJourney(canvas: HTMLCanvasElement) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.18;
  const scene = new THREE.Scene();
  const fog = new THREE.FogExp2(palettes.dark.haze, 0.022);
  scene.fog = fog;

  const camera = new THREE.PerspectiveCamera(39, 1, 0.15, 125);
  const hemisphere = new THREE.HemisphereLight(0xe5ebff, 0x89786b, 2.2);
  scene.add(hemisphere);
  const keyLight = new THREE.DirectionalLight(0xffd4a7, 2.65);
  keyLight.position.set(-5, 9, 9);
  scene.add(keyLight);
  const rim = new THREE.DirectionalLight(0x98c8ff, 2.1);
  rim.position.set(6, 5, -5);
  scene.add(rim);

  const backdropCanvas = document.createElement('canvas');
  backdropCanvas.width = 512;
  backdropCanvas.height = 512;
  const background = new THREE.CanvasTexture(backdropCanvas);
  background.colorSpace = THREE.SRGBColorSpace;
  scene.background = background;

  const materials = {
    metal: new THREE.MeshStandardMaterial({ metalness: 0.48, roughness: 0.42 }),
    panel: new THREE.MeshStandardMaterial({ metalness: 0.26, roughness: 0.8 }),
    darkMetal: new THREE.MeshStandardMaterial({ metalness: 0.18, roughness: 0.69 }),
    copper: new THREE.MeshStandardMaterial({ color: copper, metalness: 0.38, roughness: 0.4 }),
    silver: new THREE.MeshStandardMaterial({ metalness: 0.22, roughness: 0.36 }),
    ceramic: new THREE.MeshStandardMaterial({ color: 0xf2dec3, metalness: 0.08, roughness: 0.45 }),
    beam: new THREE.MeshBasicMaterial(),
    blue: new THREE.MeshBasicMaterial(),
    line: new THREE.MeshBasicMaterial(),
    floor: new THREE.MeshStandardMaterial({ roughness: 0.96, metalness: 0.11 }),
    shadow: new THREE.MeshBasicMaterial({ color: 0x070e15, transparent: true, opacity: 0.25, depthWrite: false }),
  };
  const unitBox = new THREE.BoxGeometry();
  const unitSphere = new THREE.IcosahedronGeometry(1, 1);
  const vertical = vector(0, 1, 0);
  const cylinderGeometry = new THREE.CylinderGeometry(1, 1, 1, 8);
  const motions: Array<{ group: THREE.Object3D; phase: number; speed: number; axis: 'x' | 'y' | 'z'; initial: number }> = [];
  const stations: THREE.Group[] = [];

  function mesh(parent: THREE.Object3D, geometry: THREE.BufferGeometry, material: THREE.Material, x: number, y: number, z: number) {
    const object = new THREE.Mesh(geometry, material);
    object.position.set(x, y, z);
    parent.add(object);
    return object;
  }

  function box(parent: THREE.Object3D, x: number, y: number, z: number, w: number, h: number, d: number, mat: THREE.Material) {
    const object = mesh(parent, unitBox, mat, x, y, z);
    object.scale.set(w, h, d);
    return object;
  }

  function tube(parent: THREE.Object3D, points: THREE.Vector3[], radius: number, mat: THREE.Material) {
    const path = new THREE.CatmullRomCurve3(points);
    return mesh(parent, new THREE.TubeGeometry(path, Math.max(14, points.length * 4), radius, 5), mat, 0, 0, 0);
  }

  function rod(parent: THREE.Object3D, from: THREE.Vector3, to: THREE.Vector3, radius: number, mat: THREE.Material) {
    const center = from.clone().add(to).multiplyScalar(0.5);
    const direction = to.clone().sub(from);
    const object = mesh(parent, cylinderGeometry, mat, center.x, center.y, center.z);
    object.scale.set(radius, direction.length(), radius);
    object.quaternion.setFromUnitVectors(vertical, direction.normalize());
    return object;
  }

  function globe(parent: THREE.Object3D, x: number, y: number, z: number, r: number, mat: THREE.Material) {
    const object = mesh(parent, unitSphere, mat, x, y, z);
    object.scale.setScalar(r);
    return object;
  }

  function ring(parent: THREE.Object3D, x: number, y: number, z: number, radius: number, thickness: number, mat: THREE.Material, arc = Math.PI * 2) {
    return mesh(parent, new THREE.TorusGeometry(radius, thickness, 6, 60, arc), mat, x, y, z);
  }

  function spin(group: THREE.Object3D, speed: number, axis: 'x' | 'y' | 'z', phase = 0) {
    motions.push({ group, phase, axis, speed, initial: group.rotation[axis] });
  }

  function groundSegment(parent: THREE.Group, stationNumber: number) {
    box(parent, 0, floor - 0.17, 0, 62, 0.29, spacing, materials.floor);
    box(parent, 0, floor - 0.018, 0, 8.4, 0.045, spacing, materials.darkMetal);
    box(parent, 0, floor + 0.015, 0, 0.025, 0.026, spacing, materials.line);
    for (const side of [-1, 1]) {
      box(parent, side * 3.85, floor + 0.025, 0, 0.055, 0.035, spacing, materials.copper);
      box(parent, side * 4.15, floor + 0.041, 0, 0.095, 0.06, spacing, materials.metal);
      for (let section = -2; section <= 2; section++) {
        const z = section * 6;
        box(parent, side * 3.84, floor + 0.047, z, 0.105, 0.038, 1.45, materials.beam);
        box(parent, side * 12, floor + 0.01, z, 15.4, 0.023, 0.025, materials.line);
        box(parent, side * 6.3, floor + 0.04, z, 0.11, 0.07, 0.75, materials.blue);
      }
      for (let column = 0; column < 4; column++) {
        const x = side * (11.5 + column * 4.1);
        const z = -11.6 + (column % 2) * 4;
        const height = 3.0 + ((stationNumber + column * 2) % 5) * 1.25;
        box(parent, x, floor + height / 2, z, 2.7, height, 2.5, materials.panel);
        box(parent, x, floor + height * 0.69, z + 1.27, 0.041, height * 0.44, 0.052, materials.line);
      }
      if (stationNumber > 0) {
        const z = -10;
        rod(parent, vector(side * 7.8, floor, z), vector(side * 6.4, 3.2, z), 0.16, materials.metal);
        rod(parent, vector(side * 6.4, 3.2, z), vector(side * 3.4, 5.9, z), 0.14, materials.metal);
        rod(parent, vector(side * 6.35, 3.16, z + 0.1), vector(side * 4.35, 4.94, z + 0.1), 0.045, materials.copper);
      }
    }
  }

  function base(parent: THREE.Group, width: number, depth: number) {
    const outline = mesh(parent, new THREE.CircleGeometry(width * 0.83, 40), materials.shadow, 0.65, floor + 0.09, 0.2);
    outline.rotation.x = -Math.PI / 2;
    outline.scale.y = 0.55;
    const plate = mesh(parent, new THREE.CylinderGeometry(width / 2, width / 2 + 0.21, 0.6, 8), materials.panel, 0, floor + 0.33, 0);
    plate.scale.z = depth / width;
    plate.rotation.y = Math.PI / 8;
    const top = mesh(parent, new THREE.CylinderGeometry(width / 2 - 0.12, width / 2 - 0.18, 0.085, 8), materials.metal, 0, floor + 0.66, 0);
    top.scale.z = depth / width;
    top.rotation.y = Math.PI / 8;
    box(parent, 0, floor + 0.34, depth * 0.453, width * 0.43, 0.08, 0.05, materials.copper);
    box(parent, 0, floor + 0.34, depth * 0.46, width * 0.18, 0.025, 0.02, materials.beam);
  }

  function signal(parent: THREE.Group) {
    base(parent, 9.4, 5.5);
    const aperture = new THREE.Group();
    aperture.position.set(0, 1.16, -0.34);
    aperture.rotation.set(0.09, -0.22, -0.12);
    parent.add(aperture);
    ring(aperture, 0, 0, 0, 3.20, 0.305, materials.metal);
    ring(aperture, 0, 0, 0.21, 3.15, 0.05, materials.silver);
    ring(aperture, 0, 0, 0.30, 2.82, 0.083, materials.copper);
    ring(aperture, 0, 0, 0.38, 2.53, 0.035, materials.beam);
    ring(aperture, 0, 0, -0.24, 3.58, 0.044, materials.line);
    ring(aperture, 0, 0, -0.1, 3.81, 0.028, materials.copper, 4.4).rotation.z = -0.5;
    const rotor = new THREE.Group();
    rotor.position.z = 0.33;
    aperture.add(rotor);
    for (let index = 0; index < 16; index++) {
      const angle = index / 16 * Math.PI * 2;
      const blade = new THREE.Group();
      blade.rotation.z = angle;
      rotor.add(blade);
      box(blade, 0, 2.84, 0.015, 0.19, 0.3, 0.24, index % 4 === 0 ? materials.beam : materials.ceramic);
      box(blade, 0.34, 1.93, -0.12, 0.095, 1.19, 0.20, materials.darkMetal).rotation.z = -0.44;
      box(blade, 0, 3.54, 0, 0.065, index % 4 === 0 ? 0.21 : 0.085, 0.065, materials.silver);
    }
    ring(rotor, 0, 0, 0.1, 1.89, 0.048, materials.silver, Math.PI * 1.48);
    ring(rotor, 0, 0, 0.17, 1.39, 0.052, materials.copper, Math.PI * 1.65).rotation.z = 1.2;
    spin(rotor, 0.12, 'z', 0.34);
    const core = globe(aperture, 0, 0, 0.22, 0.91, materials.ceramic);
    spin(core, 0.31, 'y');
    ring(aperture, 0, 0, 0.52, 1.19, 0.041, materials.beam).rotation.y = 0.52;
    const orbit = ring(aperture, 0, 0, 0.18, 1.5, 0.034, materials.blue, 4.95);
    orbit.rotation.x = 0.88;
    spin(orbit, -0.45, 'z');
    for (const side of [-1, 1]) {
      rod(parent, vector(side * 3.87, floor + 0.66, 1.45), vector(side * 2.78, -0.03, 0.03), 0.19, materials.metal);
      rod(parent, vector(side * 3.15, floor + 0.64, -1.45), vector(side * 2.3, 0.03, -0.51), 0.14, materials.copper);
      tube(parent, [vector(side * 2.68, 0.20, -0.55), vector(side * 3.66, -1.48, -0.20), vector(side * 4.6, -1.84, 1.7), vector(side * 5.1, -2.72, 4.4)], 0.075, materials.copper);
    }
  }

  function mcp(parent: THREE.Group) {
    base(parent, 9.2, 6.4);
    const hub = new THREE.Group();
    hub.position.set(0, 0.6, 0.8);
    hub.rotation.y = 0.13;
    parent.add(hub);
    box(hub, 0, 1.0, -0.3, 2.26, 4.48, 1.24, materials.metal);
    box(hub, 0, 1.0, 0.36, 1.93, 4.24, 0.10, materials.panel);
    for (let level = 0; level < 6; level++) {
      const y = -0.56 + level * 0.62;
      box(hub, 0, y, 0.5, 1.56, 0.42, 0.23, materials.darkMetal);
      box(hub, -0.31, y, 0.63, 0.65, 0.05, 0.025, materials.beam);
      box(hub, 0.51, y, 0.64, 0.16, 0.08, 0.025, materials.blue);
    }
    for (const side of [-1, 1]) {
      for (let level = 0; level < 4; level++) {
        const y = -1.46 + level * 1.14;
        const x = side * (2.2 + level * 0.28);
        box(parent, x, y, -0.61 + side * 0.15, 1.55, 0.68, 1.90, materials.metal);
        box(parent, x, y, 0.43 + side * 0.15, 1.32, 0.48, 0.07, materials.darkMetal);
        box(parent, x - 0.11, y, 0.49 + side * 0.15, 0.67, 0.048, 0.028, level % 3 === 1 ? materials.blue : materials.beam);
        tube(parent, [vector(side * 0.66, y + 0.35, 0.22), vector(side * 1.35, y + 0.23, 1.76), vector(x, y + 0.31, 1.43), vector(x, y, 0.42)], 0.055, materials.copper);
      }
      rod(parent, vector(side * 3.88, floor + 0.67, -0.86), vector(side * 3.88, 3.05, -0.86), 0.09, materials.silver);
    }
    ring(parent, 0, 2.67, 0.32, 0.63, 0.035, materials.blue);
  }

  function evidence(parent: THREE.Group) {
    base(parent, 9.5, 7.5);
    const terrain = new THREE.PlaneGeometry(7.2, 5.2, 26, 19);
    const positions = terrain.getAttribute('position');
    for (let i = 0; i < positions.count; i++) {
      const x = positions.getX(i);
      const y = positions.getY(i);
      const height = 0.18 + Math.max(0, 1.4 - Math.hypot(x + 1.26, y + 0.36) * 0.43) * (0.80 + 0.20 * Math.sin(x * 4.2 + y * 3.1)) + 0.12 * Math.cos(y * 3.2);
      positions.setZ(i, height);
    }
    terrain.computeVertexNormals();
    const relief = mesh(parent, terrain, materials.metal, 0, -1.95, 0.08);
    relief.rotation.x = -Math.PI / 2;
    const wire = new THREE.LineSegments(new THREE.WireframeGeometry(terrain), new THREE.LineBasicMaterial({ color: copper, transparent: true, opacity: 0.36 }));
    wire.rotation.x = relief.rotation.x;
    wire.position.copy(relief.position);
    wire.position.y += 0.018;
    parent.add(wire);
    const head = new THREE.Group();
    head.position.set(0.15, 1.2, -0.7);
    head.rotation.x = 0.56;
    parent.add(head);
    ring(head, 0, 0, 0, 2.73, 0.13, materials.metal);
    ring(head, 0, 0, 0.19, 2.54, 0.049, materials.copper, 5.8);
    ring(head, 0, 0, 0.34, 1.92, 0.045, materials.beam);
    ring(head, 0, 0, 0.48, 1.63, 0.025, materials.blue);
    const scanner = ring(head, 0, 0, 0.47, 2.26, 0.067, materials.beam, 1.18);
    spin(scanner, 0.43, 'z');
    for (const x of [-1.16, -0.39, 0.39, 1.16]) {
      rod(parent, vector(x * 0.76, 1.16, -0.35), vector(x * 1.7, -1.31, 0.12), 0.015, materials.blue);
      globe(parent, x * 1.7, -0.79 + x * -0.18, 0.1, 0.081, materials.beam);
    }
  }

  function archive(parent: THREE.Group) {
    base(parent, 9.8, 7.4);
    const columns = [-3.05, -1.58, 0, 1.58, 3.05];
    columns.forEach((x, column) => {
      const depth = -1.6 + Math.abs(x) * 0.55;
      const height = 4.9 - Math.abs(x) * 0.13;
      const terminal = new THREE.Group();
      terminal.position.set(x, -2.14, depth);
      terminal.rotation.y = -x * 0.09;
      parent.add(terminal);
      box(terminal, 0, height / 2, 0, 1.20, height, 1.19, materials.darkMetal);
      for (let level = 0; level < 9; level++) {
        const y = 0.37 + level * 0.49;
        box(terminal, 0, y, 0.58, 1.10, 0.34, 0.36, materials.metal);
        for (let bar = 0; bar < 5; bar++) {
          box(terminal, -0.37 + bar * 0.19, y, 0.78, 0.078, 0.16 + ((level + bar + column) % 3) * 0.035, 0.075, (column + level * 2 + bar) % 7 === 0 ? materials.beam : materials.silver);
        }
      }
    });
    const node = globe(parent, 0, 1.35, 2.04, 0.79, materials.ceramic);
    spin(node, 0.32, 'y');
    const loop = ring(parent, 0, 1.35, 2.10, 1.31, 0.048, materials.beam, 5.6);
    spin(loop, 0.24, 'z');
    ring(parent, 0, 1.35, 2.06, 1.06, 0.025, materials.blue).rotation.y = 0.45;
    for (const side of [-1, 1]) {
      tube(parent, [vector(0, 1.35, 2.04), vector(side * 1.8, 1.64, 2.5), vector(side * 2.62, 2.7, 1.0), vector(side * 3.03, 2.10, 0.53)], 0.034, materials.copper);
    }
  }

  function marketplace(parent: THREE.Group) {
    base(parent, 11.2, 8.7);
    const boxes = [[-2.8, -1.1, 3], [-0.7, -1.7, 2], [1.4, -0.9, 3], [3.0, 0.4, 2], [-1.35, 1.60, 1], [0.68, 2.1, 1]];
    boxes.forEach(([x, z, layers], i) => {
      for (let layer = 0; layer < layers; layer++) {
        const y = -1.76 + layer * 0.78;
        const material = (i + layer) % 4 === 0 ? materials.copper : i % 2 === 0 ? materials.panel : materials.metal;
        box(parent, x, y, z, 1.70, 0.72, 1.06, material);
        box(parent, x, y + 0.26, z + 0.54, 1.7, 0.042, 0.05, materials.silver);
        for (let rib = 0; rib < 8; rib++) {
          box(parent, x - 0.71 + rib * 0.20, y, z + 0.55, 0.036, 0.48, 0.04, materials.darkMetal);
        }
      }
    });
    const color = [materials.beam, materials.copper, materials.blue];
    for (let route = 0; route < 3; route++) {
      const x = route - 1;
      const start = vector(-3.40 + x * 0.38, -1.30, 1.86);
      const end = vector(2.65 + x * 0.48, -0.25, -0.73);
      tube(parent, [start, vector(-1.6 + x * 0.5, 1.92 + route * 0.54, 1.14), vector(1.40 + x * 0.32, 2.02 + route * 0.54, -0.15), end], 0.047, color[route]);
      globe(parent, start.x, start.y, start.z, 0.12, color[route]);
      globe(parent, end.x, end.y, end.z, 0.12, color[route]);
    }
  }

  function orchestrator(parent: THREE.Group) {
    base(parent, 9.10, 6.4);
    const center = vector(0, 0.86, 0);
    const processor = mesh(parent, new THREE.DodecahedronGeometry(0.98, 0), materials.copper, center.x, center.y, center.z);
    processor.rotation.set(0.18, 0.7, 0.2);
    spin(processor, 0.26, 'y');
    const wireframe = new THREE.LineSegments(new THREE.WireframeGeometry(new THREE.IcosahedronGeometry(1.18, 0)), new THREE.LineBasicMaterial({ color: 0xf5b27e, transparent: true, opacity: 0.76 }));
    wireframe.position.copy(center);
    parent.add(wireframe);
    spin(wireframe, -0.28, 'y');
    const orbit = ring(parent, center.x, center.y, center.z, 2.08, 0.052, materials.blue, 5.25);
    orbit.rotation.set(0.3, 0.24, -0.14);
    spin(orbit, 0.23, 'z');
    const nodes = [vector(-2.88, 1.72, -0.18), vector(-2.16, -0.46, 1.38), vector(-0.85, 3.0, -0.40), vector(2.24, 2.31, -0.74), vector(2.74, 0.16, 0.70), vector(0.82, -1.0, 1.52)];
    nodes.forEach((point, index) => {
      const pivot = vector((center.x + point.x) * 0.54, point.y * 0.58 + 0.34, point.z + 0.46);
      tube(parent, [center, pivot, point], 0.035, index % 2 === 0 ? materials.beam : materials.copper);
      globe(parent, point.x, point.y, point.z, 0.32, materials.ceramic);
      ring(parent, point.x, point.y, point.z + 0.04, 0.54, 0.035, index % 2 === 0 ? materials.copper : materials.blue, 5.22).rotation.y = (index - 2) * 0.2;
      rod(parent, vector(point.x, -2.14, point.z + 0.24), vector(point.x, point.y - 0.28, point.z + 0.24), 0.043, materials.metal);
    });
  }

  function taxi(parent: THREE.Group) {
    base(parent, 11.3, 8.50);
    for (let lane = 0; lane < 6; lane++) {
      const x = (lane - 2.5) * 1.24;
      for (const side of [-1, 1]) {
        const paths = [vector(x + 0.19 * side, -1.88, 3.74), vector(x + 0.19 * side, -1.48, 0.1), vector(x + 0.19 * side, -0.26, -2.31), vector(x / 1.52 + 0.19 * side, 1.72, -3.92)];
        tube(parent, paths, 0.036, side > 0 ? materials.copper : materials.silver);
      }
      for (let load = 0; load < 3; load++) {
        const z = 2.81 - (load * 1.62 + lane % 2 * 0.40);
        const y = -1.64 + Math.max(0, 2.64 - z) * 0.22;
        box(parent, x, y, z, 0.62, 0.27, 0.49, (lane + load) % 3 === 0 ? materials.copper : materials.metal);
        box(parent, x, y + 0.15, z + 0.064, 0.42, 0.050, 0.15, lane % 2 === 0 ? materials.beam : materials.blue);
      }
    }
    box(parent, 0, 2.1, -3.87, 7.2, 0.48, 0.82, materials.metal);
    box(parent, 0, 2.1, -3.44, 6.34, 0.05, 0.055, materials.beam);
    for (let segment = 0; segment < 5; segment++) {
      const z = -3.81 + segment * 0.43;
      box(parent, 0, 2.80 + segment * 0.18, z, 6.38 - segment * 0.79, 0.07, 0.13, segment % 2 === 0 ? materials.copper : materials.silver);
    }
    for (const side of [-1, 1]) {
      rod(parent, vector(side * 4.36, -2.08, -3.87), vector(side * 3.48, 1.97, -3.87), 0.12, materials.metal);
    }
  }

  const installations: THREE.Group[] = [];
  const exhibits = [signal, mcp, evidence, archive, marketplace, orchestrator, taxi];
  exhibits.forEach((create, index) => {
    const station = new THREE.Group();
    station.position.z = -index * spacing;
    scene.add(station);
    stations.push(station);
    groundSegment(station, index);
    const installation = new THREE.Group();
    station.add(installation);
    installations.push(installation);
    create(installation);
  });

  const intro = installations[0];
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let progress = 0;
  let clockSeconds = 0;
  let portrait = false;
  let introScale = 1;
  const aim = new THREE.Vector3();
  const viewingX = [-3.4, -4.0, -2.8, -3.3, -3.6, -3.1, -3.7];
  const tilt = [3.85, 3.55, 5.7, 3.44, 5.77, 3.55, 5.40];

  function render() {
    const from = Math.floor(progress);
    const to = Math.min(from + 1, stations.length - 1);
    const mix = progress - from;
    const z = -progress * spacing;
    const y = THREE.MathUtils.lerp(tilt[from], tilt[to], mix);
    const x = THREE.MathUtils.lerp(viewingX[from], viewingX[to], mix);

    // The camera passes each exhibit on the service lane, then returns to its next viewing angle.
    const sidestep = Math.sin(Math.PI * mix) ** 2;
    const cameraX = portrait ? x * 0.55 - sidestep * 5.9 : x - sidestep * 4.2;
    camera.position.set(cameraX, portrait ? y + 0.5 : y, z + (portrait ? 24.0 : 17.8));
    const portraitAim = -3.55 - 2.7 * (1 - introScale) * Math.max(0, 1 - progress);
    aim.set(portrait ? 0 : x - 0.62, portrait ? portraitAim : 0.65, z);
    camera.lookAt(aim);
    stations.forEach((station, i) => { station.visible = i >= from - 1 && i <= to + 1; });
    const animationTime = clockSeconds + progress * 3;
    for (const motion of motions) {
      motion.group.rotation[motion.axis] = motion.initial + motion.phase + motion.speed * animationTime;
    }
    renderer.render(scene, camera);
  }

  function resize() {
    const width = canvas.clientWidth || window.innerWidth;
    const height = canvas.clientHeight || window.innerHeight;
    if (!width || !height) return;
    const aspect = width / height;
    portrait = aspect < 0.91;
    introScale = portrait ? THREE.MathUtils.clamp(0.83 + (height - 640) / 750, 0.82, 1) : 1;
    intro.scale.setScalar(introScale);
    intro.position.y = floor * (1 - introScale);
    camera.aspect = aspect;
    camera.fov = portrait ? THREE.MathUtils.clamp(40 / aspect * 0.56, 39, 58) : 39;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, portrait ? 1.4 : 1.65));
    renderer.setSize(width, height, false);
    render();
  }

  window.addEventListener('resize', resize);

  function setTheme(theme: Theme) {
    const p = palettes[theme];
    materials.metal.color.setHex(p.metal);
    materials.panel.color.setHex(p.panel);
    materials.darkMetal.color.setHex(p.darkMetal);
    materials.line.color.setHex(p.line);
    materials.silver.color.setHex(p.silver);
    materials.beam.color.setHex(p.beam);
    materials.blue.color.setHex(p.blue);
    materials.floor.color.setHex(p.floor);
    fog.color.set(p.haze);
    hemisphere.color.setHex(p.sky);
    hemisphere.intensity = theme === 'dark' ? 2.2 : 2.65;
    keyLight.intensity = theme === 'dark' ? 2.65 : 2.05;
    const context = backdropCanvas.getContext('2d');
    if (context) {
      const size = backdropCanvas.width;
      const gradient = context.createLinearGradient(0, 0, 0, size);
      gradient.addColorStop(0, p.background);
      gradient.addColorStop(0.60, p.horizon);
      gradient.addColorStop(1, p.haze);
      context.fillStyle = gradient;
      context.fillRect(0, 0, size, size);
      const highlight = context.createRadialGradient(size * 0.75, size * 0.46, 3, size * 0.75, size * 0.46, size * 0.65);
      highlight.addColorStop(0, theme === 'dark' ? 'rgba(174, 103, 61, 0.23)' : 'rgba(254, 244, 215, 0.64)');
      highlight.addColorStop(1, 'rgba(145, 109, 88, 0)');
      context.fillStyle = highlight;
      context.fillRect(0, 0, size, size);
      if (theme === 'dark') {
        for (let index = 0; index < 131; index++) {
          const x = ((index * 5279 + 79) % 2687) / 2687 * size;
          const y = ((index * 4357 + 23) % 2659) / 2659 * size * 0.53;
          context.fillStyle = index % 11 === 0 ? 'rgba(247, 217, 181, 0.64)' : 'rgba(203, 222, 224, 0.22)';
          context.fillRect(x, y, index % 11 === 0 ? 1.2 : 0.7, index % 11 === 0 ? 1.2 : 0.7);
        }
      }
      background.needsUpdate = true;
    }
    render();
  }

  function setProgress(value: number) {
    progress = THREE.MathUtils.clamp(value, 0, stations.length - 1);
    render();
  }

  function advanceTime(ms: number) {
    // Keep the test clock and finite transitions deterministic.
    clockSeconds += ms / 1000;
    render();
  }

  function hitsInstallation(clientX: number, clientY: number) {
    const index = Math.round(progress);
    if (Math.abs(progress - index) > 0.12) return false;
    const bounds = canvas.getBoundingClientRect();
    pointer.set((clientX - bounds.left) / bounds.width * 2 - 1, 1 - (clientY - bounds.top) / bounds.height * 2);
    raycaster.setFromCamera(pointer, camera);
    return raycaster.intersectObject(installations[index], true).length > 0;
  }

  setTheme('dark');
  resize();
  return { setProgress, setTheme, advanceTime, hitsInstallation };
}
