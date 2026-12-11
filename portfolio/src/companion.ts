import * as THREE from 'three';

type Theme = 'dark' | 'light';

export function createCompanion() {
  const object = new THREE.Group();
  object.name = 'Survey companion';
  const body = new THREE.Group();
  object.add(body);

  const bronze = new THREE.MeshStandardMaterial({ color: 0xc58253, metalness: 0.58, roughness: 0.31 });
  const copperShade = new THREE.MeshStandardMaterial({ color: 0x74513c, metalness: 0.55, roughness: 0.44 });
  const ivory = new THREE.MeshStandardMaterial({ color: 0xe8dbbf, metalness: 0.24, roughness: 0.32 });
  const graphite = new THREE.MeshStandardMaterial({ color: 0x2b3234, metalness: 0.43, roughness: 0.49 });
  const rubber = new THREE.MeshStandardMaterial({ color: 0x141b1b, metalness: 0.06, roughness: 0.82 });
  const brushed = new THREE.MeshStandardMaterial({ color: 0x8e9994, metalness: 0.57, roughness: 0.33 });
  const glass = new THREE.MeshPhysicalMaterial({
    color: 0x112828, clearcoat: 1, clearcoatRoughness: 0.15, metalness: 0.38, roughness: 0.24,
    emissive: 0x153a34, emissiveIntensity: 0.24,
  });
  const amber = new THREE.MeshBasicMaterial({ color: 0xffaf63, toneMapped: false });
  const cyan = new THREE.MeshBasicMaterial({ color: 0x8eeed7, toneMapped: false });
  const eyeMaterial = new THREE.MeshBasicMaterial({ color: 0xc7fff0, toneMapped: false });
  const visorReflection = new THREE.MeshBasicMaterial({
    color: 0xd7f6ef, transparent: true, opacity: 0.16, depthWrite: false,
  });

  const boxGeometry = new THREE.BoxGeometry(1, 1, 1);
  const sphere = new THREE.SphereGeometry(1, 32, 18);
  const cylinder = new THREE.CylinderGeometry(1, 1, 1, 20);

  function part(parent: THREE.Object3D, geometry: THREE.BufferGeometry, material: THREE.Material, x = 0, y = 0, z = 0) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  }

  function box(parent: THREE.Object3D, x: number, y: number, z: number, width: number, height: number, depth: number, material: THREE.Material) {
    const mesh = part(parent, boxGeometry, material, x, y, z);
    mesh.scale.set(width, height, depth);
    return mesh;
  }

  function ball(parent: THREE.Object3D, x: number, y: number, z: number, width: number, height: number, depth: number, material: THREE.Material) {
    const mesh = part(parent, sphere, material, x, y, z);
    mesh.scale.set(width, height, depth);
    return mesh;
  }

  function spindle(parent: THREE.Object3D, x: number, y: number, z: number, radius: number, length: number, material: THREE.Material) {
    const mesh = part(parent, cylinder, material, x, y, z);
    mesh.scale.set(radius, length, radius);
    return mesh;
  }

  function frame(width: number, height: number, radius: number, depth: number, bevel: number) {
    const l = -width / 2;
    const r = width / 2;
    const b = -height / 2;
    const t = height / 2;
    const line = new THREE.Shape();
    line.moveTo(l + radius, b);
    line.lineTo(r - radius, b);
    line.quadraticCurveTo(r, b, r, b + radius);
    line.lineTo(r, t - radius);
    line.quadraticCurveTo(r, t, r - radius, t);
    line.lineTo(l + radius, t);
    line.quadraticCurveTo(l, t, l, t - radius);
    line.lineTo(l, b + radius);
    line.quadraticCurveTo(l, b, l + radius, b);
    return new THREE.ExtrudeGeometry(line, {
      depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 3,
      curveSegments: 12, steps: 1,
    });
  }

  function loop(parent: THREE.Object3D, x: number, y: number, z: number, radius: number, tubing: number, material: THREE.Material, span = Math.PI * 2) {
    return part(parent, new THREE.TorusGeometry(radius, tubing, 8, 48, span), material, x, y, z);
  }

  function glow(parent: THREE.Object3D, color: number, x: number, y: number, z: number, width: number, height: number) {
    const material = new THREE.ShaderMaterial({
      uniforms: { tint: { value: new THREE.Color(color) }, strength: { value: 0.35 } },
      vertexShader: `
        varying vec2 pointUV;
        void main() {
          pointUV = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }`,
      fragmentShader: `
        uniform vec3 tint;
        uniform float strength;
        varying vec2 pointUV;
        void main() {
          float fade = max(0.0, 1.0 - length(pointUV * 2.0 - 1.0));
          gl_FragColor = vec4(tint, strength * fade * fade * fade);
        }`,
      depthWrite: false, transparent: true, blending: THREE.AdditiveBlending, toneMapped: false,
    });
    const mesh = part(parent, new THREE.PlaneGeometry(width, height), material, x, y, z);
    mesh.raycast = () => {};
    return material.uniforms.strength;
  }

  const hull = new THREE.Group();
  hull.position.y = 0.43;
  body.add(hull);
  ball(hull, 0, 0.02, -0.25, 1.31, 1.04, 0.99, graphite);
  ball(hull, 0, 0.11, -0.32, 1.27, 1.04, 0.96, ivory);
  part(hull, frame(2.33, 1.42, 0.60, 0.21, 0.13), graphite, 0, 0.02, 0.37);
  part(hull, frame(2.25, 1.34, 0.58, 0.07, 0.09), bronze, 0, 0.02, 0.65);
  part(hull, frame(2.03, 1.14, 0.51, 0.077, 0.08), rubber, 0, 0.02, 0.74);
  const window = part(hull, frame(1.86, 1.015, 0.46, 0.06, 0.10), glass, 0, 0.02, 0.83);
  window.rotation.x = -0.015;
  const reflection = ball(hull, -0.08, 0.367, 0.974, 0.66, 0.038, 0.016, visorReflection);
  reflection.rotation.z = -0.10;
  visorReflection.opacity = 0.20;
  ball(hull, -0.60, 0.48, 0.91, 0.14, 0.033, 0.018, brushed).rotation.z = -0.33;

  for (const side of [-1, 1]) {
    const cheek = part(hull, frame(0.26, 0.19, 0.08, 0.09, 0.031), ivory, side * 0.85, -0.58, 0.80);
    cheek.rotation.z = side * 0.36;
    ball(hull, side * 0.86, -0.58, 0.935, 0.028, 0.028, 0.017, amber);
    const pivot = spindle(hull, side * 1.17, -0.01, -0.22, 0.44, 0.24, copperShade);
    pivot.rotation.z = Math.PI / 2;
    const seal = spindle(hull, side * 1.27, -0.01, -0.22, 0.34, 0.13, graphite);
    seal.rotation.z = Math.PI / 2;
    const bevel = spindle(hull, side * 1.34, -0.01, -0.22, 0.29, 0.075, bronze);
    bevel.rotation.z = Math.PI / 2;
    const cap = spindle(hull, side * 1.40, -0.01, -0.22, 0.20, 0.055, ivory);
    cap.rotation.z = Math.PI / 2;
    for (let notch = 0; notch < 3; notch++) {
      box(hull, side * (0.85 + notch * 0.107), 0.71 - notch * 0.04, 0.39, 0.055, 0.105, 0.025, copperShade).rotation.z = side * 0.4;
    }
  }

  const eyeFrame = frame(0.37, 0.24, 0.108, 0.018, 0.030);
  const eyePlate = frame(0.33, 0.195, 0.091, 0.017, 0.025);
  const eyes: THREE.Group[] = [];
  const eyeGlows: Array<{ value: number }> = [];
  for (const side of [-1, 1]) {
    const eye = new THREE.Group();
    eye.position.set(side * 0.421, 0.037, 1.005);
    eye.rotation.z = side * -0.065;
    hull.add(eye);
    eyes.push(eye);
    part(eye, eyeFrame, cyan);
    part(eye, eyePlate, eyeMaterial, 0, 0.017, 0.022);
    eyeGlows.push(glow(eye, 0x63ffe1, 0, 0, 0.059, 0.97, 0.77));
  }
  const mouth = part(hull, frame(0.22, 0.027, 0.011, 0.014, 0.006), cyan, 0.02, -0.218, 1.002);
  const mouthGlow = glow(hull, 0x44e0b4, 0.02, -0.218, 1.041, 0.42, 0.21);

  const antenna = new THREE.Group();
  antenna.position.set(0.59, 0.93, -0.17);
  antenna.rotation.z = -0.33;
  hull.add(antenna);
  spindle(antenna, 0, 0.04, 0, 0.148, 0.089, bronze);
  spindle(antenna, 0, 0.261, 0, 0.024, 0.43, brushed);
  ball(antenna, 0, 0.47, 0, 0.069, 0.069, 0.069, amber);
  glow(antenna, 0xffa94c, 0, 0.47, 0.05, 0.40, 0.40);

  const abdomen = new THREE.Group();
  abdomen.position.set(0, -0.57, 0.02);
  body.add(abdomen);
  ball(abdomen, 0, -0.01, -0.17, 0.85, 0.54, 0.72, graphite);
  const skirting = spindle(abdomen, 0, -0.276, -0.12, 0.63, 0.15, bronze);
  skirting.scale.z = 0.51;
  ball(abdomen, 0, -0.05, 0.44, 0.49, 0.35, 0.245, ivory);
  box(abdomen, 0, -0.15, 0.686, 0.34, 0.050, 0.042, graphite);
  for (let vent = 0; vent < 4; vent++) {
    box(abdomen, -0.13 + vent * 0.086, -0.15, 0.72, 0.042, 0.019, 0.042, vent === 0 ? amber : bronze);
  }
  const thruster = new THREE.Group();
  thruster.position.set(0, -1.02, -0.15);
  body.add(thruster);
  const nozzle = part(thruster, new THREE.CylinderGeometry(0.38, 0.55, 0.25, 32, 1, true), graphite);
  nozzle.rotation.x = 0.15;
  const thrustLine = loop(thruster, 0, -0.09, 0.02, 0.5, 0.039, bronze);
  thrustLine.rotation.x = Math.PI / 2 - 0.15;
  loop(thruster, 0, -0.119, 0.023, 0.39, 0.029, cyan).rotation.x = thrustLine.rotation.x;
  const exhaust = glow(thruster, 0x66ffd0, 0, -0.44, 0.13, 1.43, 1.23);
  const wave = loop(thruster, 0, -0.55, 0.055, 0.41, 0.012, cyan, 2.9);
  wave.rotation.set(Math.PI / 2 - 0.14, 0.14, 0.34);

  const fins: THREE.Group[] = [];
  for (const side of [-1, 1]) {
    const hinge = new THREE.Group();
    hinge.position.set(side * 1.03, -0.49, -0.12);
    body.add(hinge);
    fins.push(hinge);
    const arm = spindle(hinge, side * 0.31, 0, 0, 0.166, 0.67, copperShade);
    arm.rotation.z = Math.PI / 2;
    ball(hinge, side * 0.53, -0.22, 0.01, 0.32, 0.52, 0.34, graphite).rotation.z = -side * 0.31;
    ball(hinge, side * 0.59, -0.17, 0.11, 0.34, 0.45, 0.29, ivory).rotation.z = -side * 0.34;
    const seam = part(hinge, frame(0.25, 0.067, 0.03, 0.027, 0.015), bronze, side * 0.64, -0.28, 0.384);
    seam.rotation.z = -side * 0.27;
    ball(hinge, side * 0.68, -0.1, 0.401, 0.055, 0.038, 0.020, amber);
    spindle(hinge, side * 0.52, -0.62, 0.02, 0.148, 0.14, bronze);
    const port = loop(hinge, side * 0.52, -0.69, 0.02, 0.102, 0.019, cyan);
    port.rotation.x = Math.PI / 2;
  }

  const swatches = [0x9effdf, 0xa2edff, 0xb2e9e3, 0xc5ffdf, 0xffcc88, 0xafecff, 0xb3e3ff, 0xffcf92];
  let paintedTheme: Theme | undefined;
  let paintedStation = -1;

  function update(time: number, station: number, movement: number, engaged: boolean, theme: Theme, reduced: boolean) {
    if (theme !== paintedTheme || station !== paintedStation) {
      const sunlight = theme === 'light';
      ivory.color.setHex(sunlight ? 0xe6dcc5 : 0xe2d2af);
      graphite.color.setHex(sunlight ? 0x354446 : 0x2b3234);
      glass.color.setHex(sunlight ? 0x15282c : 0x122a27);
      cyan.color.setHex(swatches[station] ?? swatches[0]);
      paintedTheme = theme;
      paintedStation = station;
    }

    const t = reduced ? 0.36 : time;
    const traveling = reduced ? 0 : THREE.MathUtils.clamp(movement, 0, 1);
    const talk = engaged && !reduced;
    const phrase = talk ? (0.40 + 0.60 * Math.sin(t * 22) ** 2) : 0;
    const blinkClock = ((t + station * 0.17) % 4.3);
    const blink = !reduced && blinkClock > 4.10 ? Math.max(0.12, Math.abs(blinkClock - 4.20) * 12) : 1;
    body.position.y = Math.sin(t * 2.8) * (0.07 + traveling * 0.025) - traveling * 0.16;
    body.rotation.set(0.05 + traveling * 0.10, -0.16 + Math.sin(t * 1.48) * 0.09 - traveling * 0.26, Math.sin(t * 2.2) * 0.032 - traveling * 0.075);
    hull.rotation.x = engaged ? -0.08 : 0;
    hull.rotation.z = Math.sin(t * 2.8) * (talk ? 0.043 : 0.013);
    eyes.forEach((eye, index) => {
      eye.scale.y = blink * (engaged ? 1.14 : 1);
      eyeGlows[index].value = 0.64 + phrase * 0.15;
    });
    mouth.scale.set(engaged ? 1.18 : 1, 1 + phrase * 1.8, 1);
    mouthGlow.value = 0.10 + phrase * 0.68;
    fins.forEach((fin, index) => {
      const side = index === 0 ? -1 : 1;
      const wave = talk && side === 1 ? 0.30 + Math.sin(t * 8.4) * 0.105 : 0;
      fin.rotation.z = side * (-0.11 + traveling * 0.38 + wave);
      fin.rotation.x = traveling * (1 + side * 0.1) * 0.26;
    });
    exhaust.value = 0.53 + traveling * 0.51 + Math.sin(t * 13.1) * 0.06;
    wave.rotation.z = t * 1.48;
    wave.scale.setScalar(1.12 + 0.13 * Math.sin(t * 6.3));
  }

  update(0, 0, 0, false, 'dark', true);
  return { object, update };
}
