import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

type PlaqueLink = Readonly<{ label: string; url: string }>;
type PlaqueStop = Readonly<{
  id: string;
  scene?: string;
  title: string;
  caption: string;
  kicker: string;
  links?: readonly PlaqueLink[];
}>;

const plaqueWidth = 8;
const plaqueHeight = 3.95;
const faceWidth = 7.74;
const faceHeight = 3.69;
const textureWidth = 1760;
const textureHeight = 840;
const inset = 92;
const contentWidth = textureWidth - inset * 2;
const fontStack = '"Space Grotesk", "Trebuchet MS", sans-serif';
const numerals = '"IBM Plex Mono", Menlo, monospace';

function makeCanvas(width: number, height: number) {
  const surface = document.createElement('canvas');
  surface.width = width;
  surface.height = height;
  const ink = surface.getContext('2d', { alpha: false });
  if (!ink) throw new Error('The vault needs Canvas 2D to typeset its plaques.');
  return { surface, ink };
}

function canvasPlane(surface: HTMLCanvasElement, width: number, height: number) {
  const texture = new THREE.CanvasTexture(surface);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return new THREE.Mesh(
    new THREE.PlaneGeometry(width, height),
    new THREE.MeshBasicMaterial({ map: texture, toneMapped: false }),
  );
}

function wrap(ink: CanvasRenderingContext2D, text: string, width: number) {
  const lines: string[] = [];
  let line = '';
  for (const word of text.trim().split(/\s+/)) {
    const joined = line ? `${line} ${word}` : word;
    if (ink.measureText(joined).width <= width) {
      line = joined;
      continue;
    }
    if (line) lines.push(line);
    line = '';
    // Long names or identifiers can wrap even without a space.
    for (const letter of word) {
      if (line && ink.measureText(line + letter).width > width) {
        lines.push(line);
        line = '';
      }
      line += letter;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function fitText(ink: CanvasRenderingContext2D, text: string, maxSize: number, width: number, height: number, weight: number, leading: number, targetLines: number) {
  let size = maxSize;
  let lines: string[];
  do {
    ink.font = `${weight} ${size}px ${fontStack}`;
    lines = wrap(ink, text, width);
    if (lines.length <= targetLines && lines.length * size * leading <= height) break;
    if (size === 12) break;
    size = Math.max(12, size - 2);
  } while (true);
  return { size, lines, height: lines.length * size * leading, lineHeight: size * leading };
}

function paintLines(ink: CanvasRenderingContext2D, type: ReturnType<typeof fitText>, left: number, top: number, fill: string, weight: number) {
  ink.font = `${weight} ${type.size}px ${fontStack}`;
  ink.fillStyle = fill;
  type.lines.forEach((line, index) => ink.fillText(line, left, top + index * type.lineHeight));
}

function paintFace(stop: PlaqueStop, index: number, openHeight: number) {
  const { surface, ink } = makeCanvas(textureWidth, textureHeight);
  const paper = ink.createLinearGradient(0, 0, textureWidth, textureHeight);
  paper.addColorStop(0, '#292520');
  paper.addColorStop(0.62, '#1c1d19');
  paper.addColorStop(1, '#181a17');
  ink.fillStyle = paper;
  ink.fillRect(0, 0, textureWidth, textureHeight);
  ink.strokeStyle = '#69604d';
  ink.lineWidth = 2;
  ink.strokeRect(22, 20, textureWidth - 44, textureHeight - 40);
  ink.textBaseline = 'top';

  const labelTop = 71;
  ink.strokeStyle = '#997352';
  ink.lineWidth = 2;
  ink.strokeRect(inset, labelTop - 4, 92, 61);
  ink.font = `600 37px ${numerals}`;
  ink.fillStyle = '#e1a97d';
  ink.textAlign = 'center';
  ink.fillText(String(index + 1).padStart(2, '0'), inset + 46, labelTop + 9);
  ink.textAlign = 'left';

  const kicker = fitText(ink, stop.kicker, 50, contentWidth - 115, 65, 600, 1.14, 1);
  paintLines(ink, kicker, inset + 118, labelTop + (54 - kicker.size) / 2, '#dca779', 600);
  const rule = ink.createLinearGradient(inset, 0, textureWidth - inset, 0);
  rule.addColorStop(0, '#b98259');
  rule.addColorStop(1, '#5a4e3f');
  ink.fillStyle = rule;
  ink.fillRect(inset, 162, contentWidth, 3);

  const titleTop = 211;
  const captionGap = 28;
  const textHeight = openHeight - titleTop;
  const maxTitleHeight = stop.caption ? textHeight * .59 : textHeight;
  const title = fitText(ink, stop.title, index === 0 ? 147 : 128, contentWidth, maxTitleHeight, 700, 1.02, 2);
  paintLines(ink, title, inset, titleTop, '#f4eddc', 700);

  if (stop.caption) {
    const captionTop = titleTop + title.height + captionGap;
    const caption = fitText(ink, stop.caption, 67, contentWidth - 30, openHeight - captionTop, 400, 1.19, 4);
    paintLines(ink, caption, inset, captionTop, '#dbd2bf', 400);
  }
  return surface;
}

function makeLink(link: PlaqueLink, width: number, height: number) {
  const button = new THREE.Group();
  const footing = new THREE.Mesh(
    new RoundedBoxGeometry(width, height, 0.08, 3, 0.036),
    new THREE.MeshStandardMaterial({ color: 0xa67b52, metalness: .48, roughness: .37 }),
  );
  footing.position.z = 0.14;
  button.add(footing);

  const tileWidth = 640;
  const tileHeight = Math.max(1, Math.round(tileWidth * (height - 0.05) / (width - 0.08)));
  const { surface, ink } = makeCanvas(tileWidth, tileHeight);
  const background = ink.createLinearGradient(0, 0, 0, tileHeight);
  background.addColorStop(0, '#57402e');
  background.addColorStop(1, '#352a20');
  ink.fillStyle = background;
  ink.fillRect(0, 0, tileWidth, tileHeight);
  ink.strokeStyle = '#aa7950';
  ink.lineWidth = 3;
  ink.strokeRect(5, 5, tileWidth - 10, tileHeight - 10);
  ink.textBaseline = 'top';
  const label = fitText(ink, link.label, Math.min(76, tileHeight * .54), tileWidth - 156, tileHeight * .79, 600, 1.02, 2);
  paintLines(ink, label, 33, (tileHeight - label.height) / 2 + 3, '#fff0ca', 600);

  const arrowX = tileWidth - 70;
  const arrowY = tileHeight / 2;
  ink.strokeStyle = '#f0b381';
  ink.lineWidth = 6;
  ink.lineCap = 'round';
  ink.lineJoin = 'round';
  ink.beginPath();
  ink.moveTo(arrowX - 16, arrowY + 16);
  ink.lineTo(arrowX + 16, arrowY - 16);
  ink.lineTo(arrowX - 7, arrowY - 16);
  ink.moveTo(arrowX + 16, arrowY - 16);
  ink.lineTo(arrowX + 16, arrowY + 7);
  ink.stroke();

  const hitFace = canvasPlane(surface, width - 0.08, height - 0.05);
  hitFace.name = link.label;
  hitFace.position.z = 0.182;
  hitFace.userData.url = link.url;
  footing.userData.url = link.url;
  button.add(hitFace);
  return button;
}

export function createPlaque(stop: PlaqueStop, index: number): THREE.Group {
  const plaque = new THREE.Group();
  plaque.name = `Time vault plaque: ${stop.id}`;

  const mount = new THREE.Mesh(
    new RoundedBoxGeometry(plaqueWidth, plaqueHeight, 0.19, 4, 0.069),
    new THREE.MeshStandardMaterial({ color: 0x8c6544, roughness: .41, metalness: .49 }),
  );
  mount.castShadow = true;
  mount.receiveShadow = true;
  plaque.add(mount);

  const links = stop.links ?? [];
  const columns = Math.min(3, links.length);
  const rows = columns ? Math.ceil(links.length / columns) : 0;
  const rowHeight = Math.min(165, 265 / Math.max(rows, 1));
  const gap = 22;
  const buttonBottom = textureHeight - 66;
  const buttonTop = buttonBottom - rows * rowHeight - Math.max(0, rows - 1) * gap;
  const openHeight = rows ? buttonTop - 38 : textureHeight - 72;
  const face = canvasPlane(paintFace(stop, index, openHeight), faceWidth, faceHeight);
  face.position.z = 0.1;
  plaque.add(face);

  if (rows) {
    const buttonWidth = Math.min(760, (contentWidth - (columns - 1) * gap) / columns);
    links.forEach((link, linkIndex) => {
      const x = inset + (buttonWidth + gap) * (linkIndex % columns) + buttonWidth / 2;
      const y = buttonTop + (rowHeight + gap) * Math.floor(linkIndex / columns) + rowHeight / 2;
      const button = makeLink(link, buttonWidth * faceWidth / textureWidth, rowHeight * faceHeight / textureHeight);
      button.position.set((x / textureWidth - .5) * faceWidth, (.5 - y / textureHeight) * faceHeight, 0);
      plaque.add(button);
    });
  }

  const screwMaterial = new THREE.MeshStandardMaterial({ color: 0xad946c, roughness: .38, metalness: .67 });
  const screwGeometry = new THREE.CylinderGeometry(.061, .069, .035, 12);
  screwGeometry.rotateX(Math.PI / 2);
  const slotMaterial = new THREE.MeshStandardMaterial({ color: 0x4e3c29, roughness: .5 });
  const slotGeometry = new THREE.BoxGeometry(.068, .015, .007);
  for (const horizontal of [-1, 1]) {
    for (const vertical of [-1, 1]) {
      const screw = new THREE.Mesh(screwGeometry, screwMaterial);
      screw.position.set(horizontal * 3.79, vertical * 1.79, .12);
      const slot = new THREE.Mesh(slotGeometry, slotMaterial);
      slot.position.z = .02;
      slot.rotation.z = (horizontal - vertical) * .21 + .34;
      screw.add(slot);
      plaque.add(screw);
    }
  }

  return plaque;
}
