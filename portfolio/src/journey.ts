import * as THREE from 'three';
import { createCompanion } from './companion';
import { createRelayView } from './relay-view';

type Theme = 'dark' | 'light';
type DecisionEffect = (progress: number) => void;

interface ExhibitConfig {
  type?: string;
  scene?: string;
  accent?: string;
  groups?: readonly { count: number }[];
  rows?: readonly { value: number }[];
}

interface JourneyProject {
  id: string;
  category: string | { type: string };
  scene?: string;
  exhibit?: ExhibitConfig;
}

interface Stop {
  id: string;
  create: (parent: THREE.Group, accent?: THREE.MeshBasicMaterial, exhibit?: ExhibitConfig) => DecisionEffect | void;
  viewpoint: number;
  height: number;
  lateral: number;
  category: string;
  exhibit?: ExhibitConfig;
}

const spacing = 30;
const floor = -2.85;
const copper = 0xbf6b3c;

const palettes = {
  dark: {
    background: '#080a0d', horizon: '#33302c', haze: '#292825', metal: 0x50585a,
    panel: 0x353a38, darkMetal: 0x202627, line: 0x4b514b, silver: 0xa9afa5,
    beam: 0xffb176, blue: 0x73ccc2, sky: 0xb0c5ce, floor: 0x2c302d,
  },
  light: {
    background: '#c8c4bb', horizon: '#e5d9c1', haze: '#d7d0c1', metal: 0x8c958d,
    panel: 0xbab4a4, darkMetal: 0x606861, line: 0x93978a, silver: 0xe1d4b7,
    beam: 0xfdad68, blue: 0x317e79, sky: 0xffe9d1, floor: 0xb0ab9b,
  },
};

function vector(x: number, y: number, z: number) {
  return new THREE.Vector3(x, y, z);
}

export function createJourney(canvas: HTMLCanvasElement, projects: readonly JourneyProject[]) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.18;
  const companion = createCompanion();
  const relayView = createRelayView(renderer, canvas, companion.object);
  const shadeScene = new THREE.Scene();
  const shadeCamera = new THREE.Camera();
  const shadeMaterial = new THREE.ShaderMaterial({
    transparent: true,
    depthTest: false,
    depthWrite: false,
    uniforms: { tint: { value: new THREE.Color('#101313') }, portrait: { value: false } },
    vertexShader: `
      varying vec2 panelUv;
      void main() {
        panelUv = uv;
        gl_Position = vec4(position.xy, 0.0, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 tint;
      uniform bool portrait;
      varying vec2 panelUv;
      void main() {
        float horizontal = 0.98 * (1.0 - smoothstep(0.14, 0.65, panelUv.x));
        float bottom = (1.0 - smoothstep(0.02, 0.27, panelUv.y)) * 0.86;
        float top = smoothstep(0.82, 1.0, panelUv.y) * 0.72;
        float alpha = max(horizontal, max(bottom, top));
        if (portrait) {
          bottom = 0.98 * (1.0 - smoothstep(0.24, 0.65, panelUv.y));
          top = 0.9 * smoothstep(0.76, 1.0, panelUv.y);
          alpha = max(bottom, top);
        }
        gl_FragColor = vec4(tint, alpha);
        #include <colorspace_fragment>
      }
    `,
  });
  const shade = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), shadeMaterial);
  shade.frustumCulled = false;
  shadeScene.add(shade);
  const scene = new THREE.Scene();
  const fog = new THREE.FogExp2(palettes.dark.haze, 0.027);
  scene.fog = fog;

  const camera = new THREE.PerspectiveCamera(39, 1, 0.15, 125);
  const hemisphere = new THREE.HemisphereLight(0xb0c5ce, 0x635044, 1.25);
  scene.add(hemisphere);
  const keyLight = new THREE.DirectionalLight(0xffe7cd, 2.8);
  keyLight.position.set(6, 7, 4);
  scene.add(keyLight);
  const rim = new THREE.DirectionalLight(0xa0e3df, 3.4);
  rim.position.set(-6, 5, -5);
  scene.add(rim);
  const bounce = new THREE.PointLight(0xf49a5a, 90, 19, 1.7);
  scene.add(bounce);

  // Two painted softboxes give metals a reflection source without loading an HDR file.
  const studio = document.createElement('canvas');
  studio.width = 256;
  studio.height = 128;
  const studioPaint = studio.getContext('2d');
  if (studioPaint) {
    studioPaint.fillStyle = '#3e4545';
    studioPaint.fillRect(0, 0, 256, 128);
    const softbox = (x: number, y: number, r: number, color: string) => {
      const gradient = studioPaint.createRadialGradient(x, y, 2, x, y, r);
      gradient.addColorStop(0, color);
      gradient.addColorStop(1, 'rgba(255,255,255,0)');
      studioPaint.fillStyle = gradient;
      studioPaint.fillRect(0, 0, 256, 128);
    };
    softbox(77, 48, 53, '#ffe7bc');
    softbox(191, 49, 41, '#b0e5e0');
    studioPaint.fillStyle = '#fff5dc';
    studioPaint.fillRect(116, 30, 14, 33);
    const reflection = new THREE.CanvasTexture(studio);
    reflection.mapping = THREE.EquirectangularReflectionMapping;
    reflection.colorSpace = THREE.SRGBColorSpace;
    scene.environment = reflection;
  }

  const glimmerCanvas = document.createElement('canvas');
  glimmerCanvas.width = 64;
  glimmerCanvas.height = 64;
  const glimmerPaint = glimmerCanvas.getContext('2d');
  if (glimmerPaint) {
    const radial = glimmerPaint.createRadialGradient(32, 32, 1, 32, 32, 32);
    radial.addColorStop(0, '#fff');
    radial.addColorStop(0.28, 'rgba(255,255,255,0.40)');
    radial.addColorStop(0.60, 'rgba(255,255,255,0.09)');
    radial.addColorStop(1, 'rgba(255,255,255,0)');
    glimmerPaint.fillStyle = radial;
    glimmerPaint.fillRect(0, 0, 64, 64);
  }
  const glimmerTexture = new THREE.CanvasTexture(glimmerCanvas);
  const amberGlow = new THREE.SpriteMaterial({
    color: 0xff862e, map: glimmerTexture, opacity: 0.64, transparent: true,
    blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false,
  });
  const atmosphere = new THREE.MeshBasicMaterial({
    color: 0xe9a77a, map: glimmerTexture, opacity: 0.18, transparent: true,
    blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
    toneMapped: false,
  });
  const groundShade = new THREE.MeshBasicMaterial({
    color: 0x100c08, map: glimmerTexture, opacity: 0.86, transparent: true, depthWrite: false,
  });

  const backdropCanvas = document.createElement('canvas');
  backdropCanvas.width = 512;
  backdropCanvas.height = 512;
  const background = new THREE.CanvasTexture(backdropCanvas);
  background.colorSpace = THREE.SRGBColorSpace;
  scene.background = background;

  const materials = {
    metal: new THREE.MeshStandardMaterial({ metalness: 0.66, roughness: 0.31 }),
    panel: new THREE.MeshStandardMaterial({ metalness: 0.38, roughness: 0.57 }),
    darkMetal: new THREE.MeshStandardMaterial({ metalness: 0.46, roughness: 0.5 }),
    copper: new THREE.MeshStandardMaterial({ color: copper, metalness: 0.69, roughness: 0.32 }),
    silver: new THREE.MeshStandardMaterial({ metalness: 0.71, roughness: 0.32 }),
    ceramic: new THREE.MeshStandardMaterial({ color: 0xf2dec3, metalness: 0.22, roughness: 0.3 }),
    beam: new THREE.MeshBasicMaterial({ toneMapped: false }),
    blue: new THREE.MeshBasicMaterial({ toneMapped: false }),
    line: new THREE.MeshBasicMaterial(),
    floor: new THREE.MeshStandardMaterial({ roughness: 0.73, metalness: 0.18 }),
    core: new THREE.MeshStandardMaterial({
      color: 0xc89463, metalness: 0.49, roughness: 0.21, emissive: 0xff7a1d, emissiveIntensity: 0.34,
      flatShading: true,
    }),
    lens: new THREE.MeshPhysicalMaterial({
      color: 0xd09466, transparent: true, opacity: 0.16, metalness: 0.26,
      roughness: 0.19, clearcoat: 1, depthWrite: false,
    }),
  };
  const unitBox = new THREE.BoxGeometry();
  const unitSphere = new THREE.IcosahedronGeometry(1, 1);
  const plane = new THREE.PlaneGeometry(1, 1);
  const pillar = new THREE.CylinderGeometry(0.79, 1, 1, 6);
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
        const tower = mesh(parent, pillar, column % 2 === 0 ? materials.panel : materials.darkMetal, x, floor + height / 2, z);
        tower.scale.set(1.48, height, 2.06 + column * 0.13);
        tower.rotation.y = Math.PI / 6;
        box(parent, x, floor + height * 0.61, z + 1.6, 0.085, height * 0.63, 0.12, materials.line);
        box(parent, x - 0.12, floor + height * 0.84, z + 1.37, 0.082, 0.58, 0.16, column === 0 ? materials.beam : materials.copper);
        if (column < 2) {
          rod(parent, vector(x + side * 1.3, floor, z + 2.2), vector(x + side * 0.9, floor + height * 0.93, z - 0.85), 0.15, materials.metal);
          box(parent, x - side * 1.0, floor + 0.38, z + 2.3, 1.1, 0.74, 1.4, materials.darkMetal);
        }
      }
      for (let insulator = 0; insulator < 3; insulator++) {
        const z = -9 + insulator * 9;
        box(parent, side * 5.3, floor + 0.17, z, 0.54, 0.31, 0.9, materials.panel);
        box(parent, side * 5.3, floor + 0.24, z + 0.46, 0.31, 0.034, 0.04, materials.blue);
      }
      const mist = mesh(parent, plane, atmosphere, side * 7, floor + 1.1, -13.4);
      mist.scale.set(11, 4, 1);
      mist.raycast = () => {};
      if (stationNumber > 0) {
        const z = -10;
        rod(parent, vector(side * 7.8, floor, z), vector(side * 6.4, 3.2, z), 0.16, materials.metal);
        rod(parent, vector(side * 6.4, 3.2, z), vector(side * 3.4, 5.9, z), 0.14, materials.metal);
        rod(parent, vector(side * 6.35, 3.16, z + 0.1), vector(side * 4.35, 4.94, z + 0.1), 0.045, materials.copper);
      }
    }
  }

  function base(parent: THREE.Group, width: number, depth: number) {
    const outline = mesh(parent, plane, groundShade, 0.65, floor + 0.068, 0.2);
    outline.rotation.x = -Math.PI / 2;
    outline.scale.set(width * 2.1, depth * 1.9, 1);
    outline.raycast = () => {};
    const plate = mesh(parent, new THREE.CylinderGeometry(width / 2, width / 2 + 0.21, 0.6, 8), materials.panel, 0, floor + 0.33, 0);
    plate.scale.z = depth / width;
    plate.rotation.y = Math.PI / 8;
    const top = mesh(parent, new THREE.CylinderGeometry(width / 2 - 0.12, width / 2 - 0.18, 0.085, 8), materials.metal, 0, floor + 0.66, 0);
    top.scale.z = depth / width;
    top.rotation.y = Math.PI / 8;
    const bevel = mesh(parent, new THREE.CylinderGeometry(width / 2 + 0.025, width / 2 + 0.041, 0.06, 8), materials.copper, 0, floor + 0.595, 0);
    bevel.scale.z = depth / width;
    bevel.rotation.y = Math.PI / 8;
    box(parent, 0, floor + 0.34, depth * 0.453, width * 0.43, 0.08, 0.05, materials.copper);
    for (const edge of [-1, 1]) {
      box(parent, edge * width * 0.22, floor + 0.31, depth * 0.452, width * 0.055, 0.041, 0.05, materials.blue);
    }
    box(parent, 0, floor + 0.34, depth * 0.46, width * 0.18, 0.025, 0.02, materials.beam);
  }

  function signal(parent: THREE.Group) {
    base(parent, 9.4, 5.5);
    const aperture = new THREE.Group();
    aperture.position.set(0, 1.16, -0.34);
    aperture.rotation.set(0.17, -0.55, -0.14);
    parent.add(aperture);
    const collarProfile = [[2.47, -0.51], [3.19, -0.51], [3.36, -0.3], [3.36, 0.04], [3.21, 0.21], [3.14, 0.21], [3.07, 0.29], [2.8, 0.29], [2.65, 0.38], [2.47, 0.38], [2.47, -0.51]];
    const collar = mesh(aperture, new THREE.LatheGeometry(collarProfile.map(([r, z]) => new THREE.Vector2(r, z)), 88), materials.metal, 0, 0, 0);
    collar.rotation.x = Math.PI / 2;
    collar.material = new THREE.MeshStandardMaterial({
      color: 0x525853, metalness: 0.8, roughness: 0.29, side: THREE.DoubleSide,
    });
    ring(aperture, 0, 0, -0.455, 3.20, 0.093, materials.darkMetal);
    ring(aperture, 0, 0, 0.10, 3.37, 0.054, materials.copper);
    ring(aperture, 0, 0, 0.34, 2.67, 0.047, materials.silver);
    ring(aperture, 0, 0, 0.39, 2.47, 0.029, materials.beam, 3.56).rotation.z = -0.25;
    ring(aperture, 0, 0, 0.39, 2.47, 0.025, materials.blue, 1.78).rotation.z = 3.6;
    ring(aperture, 0, 0, -0.2, 3.87, 0.034, materials.copper, 2.37).rotation.z = 0.91;
    ring(aperture, 0, 0, -0.2, 3.65, 0.03, materials.silver, 1.84).rotation.z = 3.64;
    const rotor = new THREE.Group();
    rotor.position.z = 0.14;
    aperture.add(rotor);
    const profile = new THREE.Shape();
    profile.moveTo(0.03, 0.94);
    profile.bezierCurveTo(0.58, 1.17, 1.01, 1.86, 0.44, 2.44);
    profile.lineTo(0.16, 2.44);
    profile.bezierCurveTo(0.64, 1.93, 0.32, 1.5, -0.14, 1.1);
    profile.closePath();
    const vane = new THREE.ExtrudeGeometry(profile, { depth: 0.12, bevelEnabled: true, bevelSize: 0.027, bevelThickness: 0.028, bevelSegments: 1, curveSegments: 9, steps: 1 });

    for (let index = 0; index < 28; index++) {
      const angle = index / 28 * Math.PI * 2;
      const marking = new THREE.Group();
      marking.rotation.z = angle;
      aperture.add(marking);
      const major = index % 7 === 0;
      box(marking, 0, 2.91, 0.315, major ? 0.09 : 0.045, major ? 0.28 : 0.10, 0.032, major ? materials.beam : materials.darkMetal);
      if (index % 2 === 0) {
        const fan = mesh(rotor, vane, index % 4 === 0 ? materials.copper : materials.metal, 0, 0, -0.17);
        fan.rotation.z = angle;
      }
      if (major) {
        box(marking, 0, 3.31, -0.06, 0.23, 0.22, 0.88, materials.darkMetal);
        box(marking, 0, 3.43, 0.05, 0.10, 0.03, 0.36, materials.copper);
      }
    }
    ring(rotor, 0, 0, 0.22, 1.83, 0.039, materials.silver, 1.42).rotation.z = -0.64;
    ring(rotor, 0, 0, 0.33, 1.36, 0.045, materials.copper, 3.33).rotation.z = 1.4;
    spin(rotor, 0.29, 'z', 0.34);
    const core = mesh(aperture, new THREE.IcosahedronGeometry(0.52, 0), materials.core, 0, 0, 0.30);
    spin(core, 0.48, 'y');
    const shell = globe(aperture, 0, 0, 0.30, 0.78, materials.lens);
    shell.raycast = () => {};
    const glow = new THREE.Sprite(amberGlow);
    glow.position.set(0, 0, 0.88);
    glow.scale.set(4.5, 4.5, 1);
    glow.raycast = () => {};
    aperture.add(glow);
    ring(aperture, 0, 0, 0.29, 0.84, 0.04, materials.copper).rotation.y = 0.51;
    const orbit = ring(aperture, 0, 0, 0.31, 1.14, 0.024, materials.blue, 2.9);
    orbit.rotation.set(0.78, 0.50, 0.1);
    spin(orbit, -0.48, 'z');
    for (const side of [-1, 1]) {
      rod(parent, vector(side * 3.87, floor + 0.66, 1.45), vector(side * 2.78, -0.03, 0.03), 0.19, materials.metal);
      rod(parent, vector(side * 3.15, floor + 0.64, -1.45), vector(side * 2.3, 0.03, -0.51), 0.14, materials.copper);
      tube(parent, [vector(side * 2.68, 0.20, -0.55), vector(side * 3.66, -1.48, -0.20), vector(side * 4.6, -1.84, 1.7), vector(side * 5.1, -2.72, 4.4)], 0.075, materials.copper);
    }
  }

  function trace(parent: THREE.Group, controls: THREE.Vector3[], accent: THREE.Material, radius = 0.10) {
    const curve = new THREE.CatmullRomCurve3(controls);
    tube(parent, controls, 0.025, materials.copper);
    const pulse = globe(parent, 0, 0, 0, radius, accent);
    const point = new THREE.Vector3();
    return (amount: number) => {
      pulse.position.copy(curve.getPointAt(THREE.MathUtils.clamp(amount, 0, 1), point));
    };
  }

  function stagger(amount: number, start: number, complete = 1) {
    return THREE.MathUtils.smoothstep(amount, start, complete);
  }

  function mcp(parent: THREE.Group, accent = materials.blue, exhibit?: ExhibitConfig): DecisionEffect {
    base(parent, 9.2, 6.4);
    const hub = new THREE.Group();
    hub.position.set(0, 0.6, 0.8);
    hub.rotation.y = 0.13;
    parent.add(hub);
    box(hub, 0, 1.0, -0.3, 2.26, 4.48, 1.24, materials.metal);
    box(hub, 0, 1.0, 0.36, 1.93, 4.24, 0.10, materials.panel);
    box(hub, 0, 3.23, -0.28, 2.11, 0.12, 1.37, materials.copper);
    box(hub, 0, 1.03, -1.08, 2.24, 4.22, 0.32, materials.darkMetal);
    for (const flange of [-1, 1]) {
      box(hub, flange * 0.98, 1.00, 0.44, 0.07, 4.22, 0.21, materials.silver);
      box(hub, flange * 0.87, 2.31, 0.55, 0.037, 1.14, 0.07, materials.blue);
    }
    for (let level = 0; level < 6; level++) {
      const y = -0.56 + level * 0.62;
      box(hub, 0, y, 0.5, 1.56, 0.42, 0.23, materials.darkMetal);
      box(hub, -0.31, y, 0.63, 0.65, 0.05, 0.025, materials.beam);
      box(hub, 0.51, y, 0.64, 0.16, 0.08, 0.025, materials.blue);
      for (let vent = 0; vent < 5; vent++) {
        box(hub, -0.53 + vent * 0.23, y + 0.13, 0.64, 0.11, 0.023, 0.04, materials.metal);
      }
    }
    for (const side of [-1, 1]) {
      for (let level = 0; level < 4; level++) {
        const y = -1.46 + level * 1.14;
        const x = side * (2.2 + level * 0.28);
        box(parent, x, y, -0.61 + side * 0.15, 1.55, 0.68, 1.90, materials.metal);
        box(parent, x, y + 0.32, -0.57 + side * 0.15, 1.23, 0.06, 1.99, level % 2 ? materials.copper : materials.panel);
        box(parent, x + side * 0.29, y - 0.32, -0.82, 0.61, 0.2, 2.43, materials.darkMetal);
        box(parent, x, y, 0.43 + side * 0.15, 1.32, 0.48, 0.07, materials.darkMetal);
        box(parent, x - 0.11, y, 0.49 + side * 0.15, 0.67, 0.048, 0.028, level % 3 === 1 ? materials.blue : materials.beam);
        tube(parent, [vector(side * 0.66, y + 0.35, 0.22), vector(side * 1.35, y + 0.23, 1.76), vector(x, y + 0.31, 1.43), vector(x, y, 0.42)], 0.055, materials.copper);
      }
      rod(parent, vector(side * 3.88, floor + 0.67, -1.18), vector(side * 3.88, 3.11, -1.18), 0.14, materials.silver);
      rod(parent, vector(side * 2.33, floor + 0.67, -1.51), vector(side * 3.88, 3.11, -1.18), 0.13, materials.metal);
      box(parent, side * 3.88, 3.12, -1.18, 0.30, 0.09, 0.39, materials.copper);
    }
    box(hub, 0, 3.04, 0.49, 0.58, 0.044, 0.028, materials.beam);

    const toolGroups = exhibit?.groups ?? [];
    toolGroups.forEach(({ count }, index) => {
      const x = (index - (toolGroups.length - 1) / 2) * 0.96;
      const rows = Math.ceil(count / 4);
      box(parent, x, 2.67, 1.20, 0.82, 0.28 + rows * 0.17, 0.21, materials.darkMetal);
      for (let tool = 0; tool < count; tool++) {
        const column = tool % 4;
        const line = Math.floor(tool / 4);
        const width = Math.min(4, count - line * 4);
        box(parent, x + (column - (width - 1) / 2) * 0.17, 2.68 + (line - (rows - 1) / 2) * 0.17, 1.32, 0.094, 0.061, 0.058, index % 2 ? accent : materials.beam);
      }
    });

    // One interface supplies both a dated snapshot and its original submission.
    const outputs = [-1, 1].map((side) => {
      const x = side * 1.71;
      const accentMaterial = side === -1 ? accent : materials.beam;
      const move = trace(parent, [
        vector(0, 0.14, 1.47), vector(side * 0.47, -0.19, 2.19),
        vector(x, -0.68, 2.42), vector(x, -1.38, 2.51),
      ], accentMaterial, 0.12);
      box(parent, x, -1.58, 2.41, 1.19, 0.56, 0.79, materials.darkMetal);
      box(parent, x, -1.40, 2.46, 0.96, 0.09, 0.66, materials.metal);
      const strip = box(parent, x, -1.52, 2.82, 0.71, 0.031, 0.043, accentMaterial);
      return { move, strip };
    });
    return (amount) => outputs.forEach(({ move, strip }) => {
      move(stagger(amount, 0.08, 0.80));
      strip.scale.x = 0.71 * Math.max(0.10, stagger(amount, 0.72, 0.99));
    });
  }

  function evidence(parent: THREE.Group, accent = materials.blue): DecisionEffect {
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
    // Both candidates see the same source scan. Only the evaluated one clears the gate.
    const gate = ring(parent, 0, 0.19, 0.65, 0.72, 0.077, materials.copper);
    gate.rotation.y = -0.26;
    const accepted = trace(parent, [
      vector(-1.41, -0.72, 0.55), vector(-0.64, -0.03, 0.89),
      vector(0.01, 0.21, 0.84), vector(0.58, 0.52, 1.20), vector(1.38, 0.89, 0.98),
    ], accent, 0.15);
    const rejected = trace(parent, [
      vector(0.00, -0.73, 0.65), vector(0.31, -0.29, 1.10),
      vector(0.19, -0.16, 1.13), vector(0.65, -0.94, 1.30),
    ], materials.beam, 0.105);
    const check = ring(parent, 1.43, 0.91, 0.92, 0.36, 0.038, accent, 5);
    return (amount) => {
      accepted(stagger(amount, 0.23, 0.91));
      rejected(stagger(amount, 0.36, 0.74));
      check.scale.setScalar(0.22 + 0.78 * stagger(amount, 0.69));
      gate.rotation.y = -0.43 + 0.33 * stagger(amount, 0.18, 0.61);
    };
  }

  function archive(parent: THREE.Group, accent = materials.blue): DecisionEffect {
    base(parent, 9.8, 7.4);
    const columns = [-3.37, -1.82, 0, 1.82, 3.37];
    columns.forEach((x, column) => {
      const depth = -2.03 + Math.abs(x) * 0.65 + (column % 2) * 0.32;
      const height = 5.80 - Math.abs(x) * 0.51;
      const terminal = new THREE.Group();
      terminal.position.set(x, -2.14, depth);
      terminal.rotation.y = -x * 0.13;
      parent.add(terminal);
      box(terminal, 0, height / 2, 0, 1.20, height, 1.19, materials.darkMetal);
      box(terminal, 0, height - 0.08, 0, 1.31, 0.17, 1.43, materials.copper);
      box(terminal, 0, height - 0.10, 0.74, 0.82, 0.044, 0.043, materials.blue);
      const rows = Math.floor(height / 0.48) - 1;
      for (let level = 0; level < rows; level++) {
        const y = 0.37 + level * 0.49;
        box(terminal, 0, y, 0.58, 1.10, 0.34, 0.36, materials.metal);
        for (let bar = 0; bar < 5; bar++) {
          box(terminal, -0.37 + bar * 0.19, y, 0.78, 0.078, 0.16 + ((level + bar + column) % 3) * 0.035, 0.075, (column + level * 2 + bar) % 7 === 0 ? materials.beam : materials.silver);
        }
      }
      tube(parent, [
        vector(x, height - 2.14, depth), vector(x * 1.01, height - 1.96, depth - 1.2),
        vector(x * 0.72, -1.27, -3.01), vector(x * 0.44, -1.41, -1.75),
      ], 0.045, materials.copper);
    });
    const reader = new THREE.Group();
    reader.position.set(0, -0.48, 1.62);
    reader.rotation.set(-0.25, -0.15, 0);
    parent.add(reader);
    box(reader, 0, 0.12, 0, 2.31, 1.08, 0.46, materials.metal);
    box(reader, 0, 0.12, 0.26, 2.01, 0.84, 0.09, materials.darkMetal);
    box(reader, 0, 0.12, 0.32, 1.56, 0.043, 0.039, materials.beam);
    for (let page = 0; page < 5; page++) {
      box(reader, -0.74 + page * 0.19, 0.34, 0.32, 0.10, 0.095, 0.038, page === 0 ? materials.blue : materials.silver);
    }
    rod(parent, vector(0, -2.13, 1.12), vector(0, -0.44, 1.58), 0.14, materials.metal);
    tube(parent, [vector(0, -0.48, 1.62), vector(0.54, -1.45, 1.01), vector(0.52, -1.99, -0.28), vector(0.36, -1.57, -1.62)], 0.062, materials.copper);
    // Keyword and vector paths land together, then the reader reorders the shortlist.
    const sparse = trace(parent, [vector(-2.98, 2.15, 0.03), vector(-1.64, 1.01, 1.24), vector(0, 0.18, 2.16)], accent, 0.14);
    const dense = trace(parent, [vector(2.90, 2.02, 0.36), vector(1.64, 0.91, 1.25), vector(0, 0.18, 2.16)], materials.beam, 0.14);
    const rows = [accent, materials.beam, materials.silver].map((material, index) =>
      box(parent, 0.01, 0.45 + index * 0.23, 2.0, 0.93 + index * 0.18, 0.087, 0.079, material));
    const ranks = [2, 0, 1];
    return (amount) => {
      sparse(stagger(amount, 0.12, 0.66));
      dense(stagger(amount, 0.27, 0.66));
      const ranking = stagger(amount, 0.65, 0.96);
      rows.forEach((row, index) => {
        row.position.y = 0.45 + THREE.MathUtils.lerp(index, ranks[index], ranking) * 0.23;
        row.position.x = 0.01 + Math.sin(Math.PI * ranking) * (index - 1) * 0.44;
      });
    };
  }

  function marketplace(parent: THREE.Group, accent = materials.blue, exhibit?: ExhibitConfig): DecisionEffect {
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
    const color = [materials.beam, materials.copper, accent];
    for (let route = 0; route < 3; route++) {
      const x = route - 1;
      const start = vector(-3.40 + x * 0.38, -1.30, 1.86);
      const end = vector(2.65 + x * 0.48, -0.25, -0.73);
      tube(parent, [start, vector(-1.6 + x * 0.5, 1.92 + route * 0.54, 1.14), vector(1.40 + x * 0.32, 2.02 + route * 0.54, -0.15), end], 0.047, color[route]);
      globe(parent, start.x, start.y, start.z, 0.12, color[route]);
      globe(parent, end.x, end.y, end.z, 0.12, color[route]);
    }
    const ranking = exhibit?.rows ?? [];
    const measures = ranking.map(({ value }, index) => {
      const y = -0.81 + (ranking.length - 1 - index) * 0.23;
      const length = THREE.MathUtils.clamp(value, 0, 100) / 100 * 1.87;
      box(parent, -1.74, y, 2.94, 1.98, 0.157, 0.16, materials.darkMetal);
      const bar = box(parent, -2.67 + length / 2, y, 3.032, length, 0.072, 0.035, index % 2 ? accent : materials.beam);
      return { bar, length };
    });

    // The four plates align inside one transaction boundary.
    const plates = Array.from({ length: 4 }, (_, index) => {
      const group = new THREE.Group();
      group.position.set(2.99, 0.29 + index * 0.24, 1.54);
      parent.add(group);
      box(group, 0, 0, 0, 1.21, 0.15, 0.80, materials.metal);
      box(group, 0, 0, 0.42, 0.87, 0.042, 0.055, index % 2 ? accent : materials.beam);
      return group;
    });
    const boundary = box(parent, 2.99, 0.16, 1.54, 1.44, 0.060, 1.02, accent);
    return (amount) => {
      const gather = stagger(amount, 0.16, 0.72);
      const commit = stagger(amount, 0.75, 0.94);
      measures.forEach(({ bar, length }) => {
        bar.scale.x = length * (0.28 + 0.72 * commit);
        bar.position.x = -2.67 + bar.scale.x / 2;
      });
      plates.forEach((plate, index) => {
        plate.position.x = 2.99 + (index % 2 ? 1 : -1) * (0.41 - index * 0.048) * (1 - gather);
        plate.position.y = 0.29 + index * THREE.MathUtils.lerp(0.34, 0.18, commit);
        plate.rotation.y = (index - 1.5) * 0.14 * (1 - gather);
      });
      boundary.scale.x = 1.44 * (0.14 + 0.86 * commit);
    };
  }

  function orchestrator(parent: THREE.Group, accent = materials.blue): DecisionEffect {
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
    // Switch the model cartridge while the external tool connections stay where they are.
    const testModel = mesh(parent, new THREE.OctahedronGeometry(0.57), accent, -0.82, -0.79, 1.18);
    spin(testModel, 0.38, 'y');
    const check = trace(parent, [vector(0, 0.86, 0.83), vector(1.02, 0.53, 1.32), nodes[4]], accent, 0.12);
    return (amount) => {
      const swap = stagger(amount, 0.20, 0.65);
      processor.position.y = center.y + 0.62 * swap;
      processor.position.z = center.z - 0.67 * swap;
      processor.scale.setScalar(1 - swap * 0.38);
      wireframe.scale.setScalar(1);
      testModel.position.set(-0.82 * (1 - swap), -0.79 + swap * 1.65, 1.18 - swap * 0.82);
      check(stagger(amount, 0.67, 0.99));
    };
  }

  function taxi(parent: THREE.Group, accent = materials.blue): DecisionEffect {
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
    // A retry returns to the same input staging area while a good batch reaches the ledger.
    const retries = trace(parent, [
      vector(-2.94, -1.29, 3.71), vector(-2.94, -0.73, 0.01), vector(-2.84, -0.12, -2.03),
    ], materials.beam, 0.15);
    const commit = trace(parent, [
      vector(1.66, -1.14, 3.76), vector(1.68, -0.96, 0.09), vector(1.75, 0.12, -2.35), vector(1.22, 2.29, -3.43),
    ], accent, 0.15);
    const ledger = box(parent, 1.22, 2.37, -3.40, 0.89, 0.08, 0.12, accent);
    return (amount) => {
      const outward = stagger(amount, 0.07, 0.53);
      const rollback = stagger(amount, 0.54, 0.90);
      retries(outward * (1 - rollback));
      commit(stagger(amount, 0.27, 0.85));
      ledger.scale.x = 0.89 * Math.max(0.14, stagger(amount, 0.81, 0.99));
    };
  }

  function exitBeacon(parent: THREE.Group) {
    base(parent, 10.9, 8.65);
    const threshold = new THREE.Group();
    threshold.rotation.y = -0.14;
    threshold.position.z = -0.58;
    parent.add(threshold);

    const profile = new THREE.Shape();
    profile.moveTo(0.99, 0);
    profile.lineTo(3.82, 0);
    profile.lineTo(3.11, 4.96);
    profile.lineTo(2.25, 6.09);
    profile.lineTo(1.24, 6.61);
    profile.lineTo(0.94, 6.40);
    profile.lineTo(0.69, 4.01);
    profile.lineTo(0.84, 2.27);
    profile.closePath();
    const baffle = new THREE.ExtrudeGeometry(profile, {
      depth: 0.71, bevelEnabled: true, bevelSize: 0.084, bevelThickness: 0.12,
      bevelSegments: 2, curveSegments: 1, steps: 1,
    });

    for (const side of [-1, 1]) {
      const wing = new THREE.Group();
      wing.rotation.y = side * 0.16;
      wing.position.set(side * 0.08, floor + 0.66, side === 1 ? -0.65 : 0.16);
      wing.scale.set(side, side === 1 ? 1.03 : 0.90, 1);
      threshold.add(wing);
      mesh(wing, baffle, materials.metal, 0, 0, -0.61);
      const shell = mesh(wing, baffle, materials.panel, 0.30, 0.05, -1.16);
      shell.scale.set(1.024, 1, 0.51);
      const guide = [vector(1.05, 0.31, 0.13), vector(0.89, 2.26, 0.13), vector(0.74, 4.02, 0.13), vector(0.99, 6.36, 0.13)];
      for (let segment = 0; segment < guide.length - 1; segment++) {
        rod(wing, guide[segment], guide[segment + 1], 0.028, materials.beam);
      }
      rod(wing, vector(1.24, 6.62, -0.54), vector(2.23, 6.11, -0.54), 0.052, materials.copper);
      rod(wing, vector(2.23, 6.11, -0.54), vector(3.17, 4.94, -0.54), 0.052, materials.copper);
      for (let vent = 0; vent < 8; vent++) {
        const y = 1.34 + vent * 0.37;
        const fin = box(wing, 2.22, y, 0.145, 1.31 - vent * 0.047, 0.098, 0.10, vent === 6 ? materials.copper : materials.darkMetal);
        fin.rotation.z = 0.19;
      }
      box(wing, 2.70, 0.30, 0.61, 1.80, 0.57, 1.98, materials.darkMetal);
      box(wing, 2.71, 0.46, 1.61, 0.89, 0.036, 0.05, materials.blue);
    }

    const horizon = mesh(threshold, plane, atmosphere, 0, 1.54, -4.35);
    horizon.scale.set(6.8, 4.2, 1);
    horizon.raycast = () => {};
    const glow = new THREE.Sprite(amberGlow);
    glow.position.set(0.14, 1.52, -3.99);
    glow.scale.set(3.18, 3.18, 1);
    glow.raycast = () => {};
    threshold.add(glow);
    const sun = globe(threshold, 0.14, 1.52, -4.04, 0.41, materials.core);
    sun.scale.z = 0.2;
    spin(sun, 0.18, 'y');

    for (const side of [-1, 1]) {
      for (let segment = 0; segment < 5; segment++) {
        const z = -3.46 + segment * 1.54;
        const x = (0.64 + segment * 0.12) * side;
        box(threshold, x, floor + 0.74, z, 0.069, 0.032, 1.16, segment === 3 ? materials.beam : materials.copper);
      }
    }
    for (let step = 0; step < 4; step++) {
      box(threshold, 0, floor + 0.75, 3.22 - step * 0.53, 1.73 - step * 0.19, 0.034, 0.048, materials.silver);
    }
  }

  function generic(parent: THREE.Group, accent = materials.blue): DecisionEffect {
    base(parent, 9.4, 6.4);
    const nodes = [vector(-2.50, -0.18, 0.54), vector(-0.92, 1.84, 0.13), vector(0.74, 0.57, -0.26), vector(2.45, 1.98, 0.46)];
    for (const node of nodes) {
      rod(parent, vector(node.x, floor + 0.67, node.z), node, 0.06, materials.metal);
      mesh(parent, new THREE.OctahedronGeometry(0.41), materials.copper, node.x, node.y, node.z);
    }
    const move = trace(parent, nodes, accent, 0.17);
    return (amount) => move(stagger(amount, 0.11, 0.93));
  }

  const genericView = { create: generic, viewpoint: -3.5, height: 3.85, lateral: 0.20 };
  const scenes = new Map<string, Omit<Stop, 'category' | 'id'>>([
    ['mcp', { create: mcp, viewpoint: -4.0, height: 3.55, lateral: -0.28 }],
    ['evidence', { create: evidence, viewpoint: -3.0, height: 5.70, lateral: 0.43 }],
    ['archive', { create: archive, viewpoint: -3.3, height: 3.44, lateral: -0.10 }],
    ['marketplace', { create: marketplace, viewpoint: -3.6, height: 5.77, lateral: 1.36 }],
    ['orchestrator', { create: orchestrator, viewpoint: -3.1, height: 3.55, lateral: 0.68 }],
    ['taxi', { create: taxi, viewpoint: -3.7, height: 5.40, lateral: 1.08 }],
  ]);
  const route: Stop[] = [
    { id: 'intro', create: signal, viewpoint: -3.4, height: 3.85, lateral: 0, category: 'intro' },
    ...projects.map((project) => ({
      ...(scenes.get(project.scene ?? project.exhibit?.scene ?? '') ?? genericView),
      id: project.id,
      category: typeof project.category === 'string' ? project.category : project.category.type,
      exhibit: project.exhibit,
    })),
    { id: 'closing', create: exitBeacon, viewpoint: -3.8, height: 3.86, lateral: 0.22, category: 'exit' },
  ];

  function crossesCategories(index: number) {
    const first = route[index].category;
    const next = route[index + 1]?.category;
    return Boolean(next && first !== next && first !== 'intro' && next !== 'exit');
  }

  function routeSignalPoint(position: number, target: THREE.Vector3) {
    const index = Math.floor(position);
    const mix = position - index;
    const from = route[index];
    const to = route[Math.min(route.length - 1, index + 1)];
    const transitionBend = crossesCategories(index) ? 2.4 : 0.83;
    const bend = Math.sin(Math.PI * mix) ** 2;
    const lateral = THREE.MathUtils.lerp(from.lateral, to.lateral, stagger(mix, 0, 1));
    return target.set(lateral + 3.38 + bend * transitionBend, -0.82 - bend * 0.92, -position * spacing + 4.95);
  }

  function addCategoryThreshold(parent: THREE.Group) {
    for (const side of [-1, 1]) {
      const a = vector(-1.6 + 7.2 * side, floor, -13.8);
      const b = vector(-1.6 + 6.0 * side, 3.7, -13.6);
      const c = vector(-1.6 + 2.4 * side, 5.65, -13.6);
      rod(parent, a, b, 0.21, materials.metal);
      rod(parent, b, c, 0.15, materials.copper);
      rod(parent, b.clone().lerp(c, 0.16).add(vector(0, -0.14, 0.06)), c.clone().add(vector(0, -0.14, 0.06)), 0.036, side < 0 ? materials.beam : materials.blue);
    }
  }

  const installations: THREE.Group[] = [];
  const effects: Array<DecisionEffect | void> = [];
  route.forEach((stop, index) => {
    const station = new THREE.Group();
    station.name = stop.id;
    station.position.z = -index * spacing;
    scene.add(station);
    stations.push(station);
    groundSegment(station, index);
    if (index < route.length - 1) {
      const line = Array.from({ length: 9 }, (_, knot) =>
        routeSignalPoint(index + knot / 8, new THREE.Vector3()).sub(station.position));
      tube(station, line, 0.025, materials.copper);
    }
    if (crossesCategories(index)) addCategoryThreshold(station);

    const installation = new THREE.Group();
    installation.position.x = stop.lateral;
    station.add(installation);
    installations.push(installation);
    const accent = stop.exhibit?.accent;
    const material = accent && /^#[0-9a-f]{6}$/i.test(accent)
      ? new THREE.MeshBasicMaterial({ color: accent, toneMapped: false })
      : materials.blue;
    effects.push(stop.create(installation, material, stop.exhibit));
  });

  const intro = installations[0];
  const routeBeacon = new THREE.Group();
  scene.add(routeBeacon);
  const beaconGlow = new THREE.Sprite(amberGlow);
  beaconGlow.scale.set(2.9, 2.9, 1);
  routeBeacon.add(beaconGlow);
  const beaconCore = globe(routeBeacon, 0, 0, 0, 0.16, materials.beam);
  beaconCore.scale.z = 1.48;
  const wakes = Array.from({ length: 4 }, (_, index) => {
    const wake = globe(scene, 0, 0, 0, 0.094 - index * 0.014, materials.beam);
    wake.scale.z *= 1.53;
    return wake;
  });

  let progress = 0;
  let travelDirection = 1;
  let inspection = 1;
  let currentTheme: Theme = 'dark';
  let guideReduced = false;
  let clockSeconds = 0;
  let portrait = false;
  let introScale = 1;
  let introLift = 0;
  const aim = new THREE.Vector3();

  function render() {
    const from = Math.floor(progress);
    const to = Math.min(from + 1, route.length - 1);
    const mix = progress - from;
    const z = -progress * spacing;
    const y = THREE.MathUtils.lerp(route[from].height, route[to].height, mix);
    const x = THREE.MathUtils.lerp(route[from].viewpoint, route[to].viewpoint, mix);
    const lateral = THREE.MathUtils.lerp(route[from].lateral, route[to].lateral, stagger(mix, 0, 1));
    const bend = Math.sin(Math.PI * mix) ** 2;
    const crossing = crossesCategories(from);

    // The camera banks around each station; the category threshold follows a wider turn.
    const serviceLane = bend * (crossing ? 6.8 : 4.2);
    const cameraX = lateral + (portrait ? x * 0.55 - serviceLane * 1.26 : x - serviceLane);
    const lift = bend * (crossing ? 2.0 : 0.68);
    camera.position.set(cameraX, y + lift + (portrait ? 0.5 : 0), z + (portrait ? 24.0 : 17.8));
    const portraitAim = -3.55 - (2.7 * (1 - introScale) + introLift) * Math.max(0, 1 - progress);
    aim.set(lateral + (portrait ? 0 : x - 0.62) - bend * 0.53, (portrait ? portraitAim : 0.65) + lift * 0.29, z - bend * 2.5);
    camera.lookAt(aim);
    camera.rotateZ(bend * (crossing ? -0.033 : -0.017));
    bounce.position.set(lateral + 3.4, 0.55, z + 3.8);
    const palette = palettes[currentTheme];
    const personal = THREE.MathUtils.lerp(Number(route[from].category === 'personal'), Number(route[to].category === 'personal'), mix);
    const dark = currentTheme === 'dark';
    fog.color.set(palette.haze).lerp(personalHaze[currentTheme], personal * 0.57);
    bounce.color.copy(warmBounce).lerp(coolBounce, personal * (dark ? 0.52 : 0.28));
    rim.color.copy(warmRim).lerp(coolRim, personal * 0.75);

    const station = Math.round(progress);
    stations.forEach((section, index) => {
      section.visible = index >= from - 1 && index <= to + 1;
      if (section.visible) effects[index]?.(guideReduced || index < station ? 1 : index === station ? inspection : 0);
    });

    const animationTime = guideReduced ? 0 : clockSeconds + progress * 3;
    for (const motion of motions) {
      motion.group.rotation[motion.axis] = motion.initial + motion.phase + motion.speed * animationTime;
    }
    routeSignalPoint(progress, routeBeacon.position);
    wakes.forEach((wake, index) => {
      const behind = progress - travelDirection * (index + 1) * 0.021;
      wake.visible = !guideReduced && behind >= 0 && behind <= route.length - 1;
      if (wake.visible) routeSignalPoint(behind, wake.position);
    });
    renderer.render(scene, camera);
    renderer.autoClear = false;
    renderer.render(shadeScene, shadeCamera);
    renderer.autoClear = true;

    const movement = guideReduced ? 0 : Math.min(1, Math.abs(progress - station) * 2);
    companion.update(performance.now() / 1000 + clockSeconds, station, movement, true, currentTheme, guideReduced);
    relayView.render(currentTheme);
  }

  const warmBounce = new THREE.Color(0xf49a5a);
  const coolBounce = new THREE.Color(0xaaccab);
  const warmRim = new THREE.Color(0xa0e3df);
  const coolRim = new THREE.Color(0x94cedb);
  const personalHaze = {
    dark: new THREE.Color(0x162c2a),
    light: new THREE.Color(0xc0cbc3),
  };

  function resize() {
    const width = canvas.clientWidth || window.innerWidth;
    const height = canvas.clientHeight || window.innerHeight;
    if (!width || !height) return;
    const aspect = width / height;
    portrait = aspect < 0.91;
    shadeMaterial.uniforms.portrait.value = window.matchMedia('(max-width: 760px) and (orientation: portrait)').matches;
    const shortPortrait = portrait ? 1 - THREE.MathUtils.smoothstep(height, 640, 776) : 0;
    introScale = portrait ? THREE.MathUtils.clamp(0.74 + (height - 640) / 700, 0.72, 1) - shortPortrait * 0.12 : 1;
    introLift = shortPortrait * 0.94;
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
    currentTheme = theme;
    shadeMaterial.uniforms.tint.value.set(theme === 'dark' ? '#101313' : '#eee7dc');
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
    const isDark = theme === 'dark';
    hemisphere.intensity = isDark ? 1.3 : 2.1;
    keyLight.intensity = isDark ? 2.8 : 2.3;
    rim.intensity = isDark ? 3.4 : 1.7;
    bounce.intensity = isDark ? 85 : 48;
    scene.environmentIntensity = isDark ? 0.44 : 0.62;
    amberGlow.opacity = isDark ? 0.7 : 0.37;
    atmosphere.opacity = isDark ? 0.20 : 0.33;
    groundShade.opacity = isDark ? 0.78 : 0.53;
    const context = backdropCanvas.getContext('2d');
    if (context) {
      const size = backdropCanvas.width;
      const gradient = context.createLinearGradient(0, 0, 0, size);
      gradient.addColorStop(0, p.background);
      gradient.addColorStop(0.60, p.horizon);
      gradient.addColorStop(1, p.haze);
      context.fillStyle = gradient;
      context.fillRect(0, 0, size, size);
      const highlight = context.createRadialGradient(size * 0.76, size * 0.58, 4, size * 0.76, size * 0.58, size * 0.62);
      highlight.addColorStop(0, theme === 'dark' ? 'rgba(211, 131, 76, 0.31)' : 'rgba(254, 244, 215, 0.64)');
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

  function setProgress(value: number, amount = 1) {
    const target = THREE.MathUtils.clamp(value, 0, stations.length - 1);
    if (Math.abs(target - progress) > 0.0001) travelDirection = Math.sign(target - progress);
    progress = target;
    inspection = THREE.MathUtils.clamp(amount, 0, 1);
    render();
  }

  function advanceTime(ms: number) {
    // Keep the test clock and finite transitions deterministic.
    clockSeconds += ms / 1000;
    render();
  }

  function setReduced(reduced: boolean) {
    guideReduced = reduced;
    render();
  }

  setTheme('dark');
  resize();
  return { setProgress, setTheme, setReduced, advanceTime, refresh: render };
}
