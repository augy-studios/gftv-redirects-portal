// The home page's 3D scene: one fixed, full-screen canvas behind the page.
//
// Scene units are page pixels, the same approach as the GFTV hellosite. The
// camera's field of view and distance are set so that anything at z = 0 shows
// at exactly its page size, and the camera follows the scroll, so a point at
// page position (x, y) is at scene position (x - width / 2, -y, 0). That is
// what lets the link card sit exactly over #home-card-anchor, and gives the
// floating shapes their parallax for free: near ones slide past quickly, far
// ones drift slowly.
//
// Two parts:
//   the link card   a card over the hero's anchor. Its front is a long, messy
//                   address; as the reader scrolls it turns over to its back,
//                   the short gftv.asia link and its QR code. While it turns
//                   the hero holds still (pinned, see Pin below), so the card
//                   stays in full view, clear of the navigation bar. It leans
//                   a little towards the pointer, and rocks gently at the top
//                   of the page to show it can turn.
//   the shapes      solid, glossy 3D shapes in GFTV's red, yellow, green and
//                   blue (chain links, stars, hearts, balls, rings, pills and
//                   gems, as in the OneLink hero), floating and turning at
//                   different depths down the page, behind everything.
//
// Everything that should follow the theme is read from the stylesheet's
// tokens, and redrawn when the colour theme or mode changes.
//
// It only runs when the pre-paint check put scene-on on <html> (no reduced
// motion, WebGL present), and only draws while the home page is showing. The
// static card in the anchor stays until the first frame with the card is
// drawn, and comes back if WebGL is lost.

import {
  CapsuleGeometry,
  Color,
  DirectionalLight,
  ExtrudeGeometry,
  Group,
  HemisphereLight,
  IcosahedronGeometry,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PerspectiveCamera,
  Scene,
  Shape,
  ShapeGeometry,
  SphereGeometry,
  SRGBColorSpace,
  CanvasTexture,
  TorusGeometry,
  WebGLRenderer,
} from '/vendor/three.module.min.js';

const FIELD_OF_VIEW = 30;
// The card's proportions match .home-card-anchor (aspect-ratio: 1.6).
const CARD_ASPECT = 1.6;
// The card is drawn on a 440 by 275 grid (its largest page size) and the
// texture is this many times larger, so it stays sharp on high density screens.
const CARD_GRID_WIDTH = 440;
const CARD_GRID_HEIGHT = CARD_GRID_WIDTH / CARD_ASPECT;
const TEXTURE_SCALE = 3;
// Thickness and corner radius, as fractions of the card's width.
const CARD_DEPTH = 0.03;
const CARD_RADIUS = 24 / CARD_GRID_WIDTH;
// The pin: once the card's middle reaches the middle of the screen below the
// navigation bar (or at the first scroll, if it already rests above that, as
// on a wide screen), the hero sticks in place for this much scroll, in screen
// heights, and the card turns over in the first TURN_SHARE of it. Then the
// page scrolls on as usual.
const PIN_LENGTH = 0.8;
const TURN_SHARE = 0.8;

const LONG_URL = 'https://globalfurrytv.news.blog/2026/12/06/community-care-week-volunteer-signups/?utm_source=telegram&utm_medium=social';
const SHORT_SLUG = 'we-care';

const root = document.documentElement;

function token(name, fallback) {
  return getComputedStyle(root).getPropertyValue(name).trim() || fallback;
}

// Any CSS colour, translucent ones included, as an opaque colour: laid over
// `under` the way the browser would show it.
const mixer = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
mixer.canvas.width = mixer.canvas.height = 1;
function opaque(colour, under) {
  mixer.clearRect(0, 0, 1, 1);
  mixer.fillStyle = under;
  mixer.fillRect(0, 0, 1, 1);
  mixer.fillStyle = colour;
  mixer.fillRect(0, 0, 1, 1);
  const [red, green, blue] = mixer.getImageData(0, 0, 1, 1).data;
  return new Color(red / 255, green / 255, blue / 255);
}

function clamp(value, low, high) {
  return Math.min(high, Math.max(low, value));
}

function easeInOut(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

// A small seeded random, so the shapes land in the same places every visit.
function seeded(seed) {
  let state = seed >>> 0;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function roundedRectShape(width, height, radius) {
  const shape = new Shape();
  const x = -width / 2;
  const y = -height / 2;
  shape.moveTo(x + radius, y);
  shape.lineTo(x + width - radius, y);
  shape.quadraticCurveTo(x + width, y, x + width, y + radius);
  shape.lineTo(x + width, y + height - radius);
  shape.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  shape.lineTo(x + radius, y + height);
  shape.quadraticCurveTo(x, y + height, x, y + height - radius);
  shape.lineTo(x, y + radius);
  shape.quadraticCurveTo(x, y, x + radius, y);
  return shape;
}

function roundRect(context, x, y, width, height, radius) {
  context.beginPath();
  context.moveTo(x + radius, y);
  context.arcTo(x + width, y, x + width, y + height, radius);
  context.arcTo(x + width, y + height, x, y + height, radius);
  context.arcTo(x, y + height, x, y, radius);
  context.arcTo(x, y, x + width, y, radius);
  context.closePath();
}

function loadImage(src) {
  return new Promise((resolve) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => resolve(null);
    image.src = src;
  });
}

// ===== THE LINK CARD =====

class LinkCard {
  constructor(scene) {
    this.group = new Group();
    scene.add(this.group);

    const shape = roundedRectShape(1, 1 / CARD_ASPECT, CARD_RADIUS);
    // Face geometry: a flat rounded rectangle with its texture spread over it.
    const face = new ShapeGeometry(shape, 12);
    const uv = face.attributes.uv;
    const position = face.attributes.position;
    for (let index = 0; index < uv.count; index++) {
      uv.setXY(index, position.getX(index) + 0.5, position.getY(index) * CARD_ASPECT + 0.5);
    }
    // The edge: the same outline, extruded to the card's thickness.
    const edge = new ExtrudeGeometry(shape, { depth: CARD_DEPTH, bevelEnabled: false, curveSegments: 12 });
    edge.translate(0, 0, -CARD_DEPTH / 2);

    this.frontCanvas = document.createElement('canvas');
    this.backCanvas = document.createElement('canvas');
    for (const canvas of [this.frontCanvas, this.backCanvas]) {
      canvas.width = CARD_GRID_WIDTH * TEXTURE_SCALE;
      canvas.height = CARD_GRID_HEIGHT * TEXTURE_SCALE;
    }
    this.frontTexture = new CanvasTexture(this.frontCanvas);
    this.backTexture = new CanvasTexture(this.backCanvas);
    for (const texture of [this.frontTexture, this.backTexture]) {
      texture.colorSpace = SRGBColorSpace;
      texture.anisotropy = 4;
    }

    this.edgeMaterial = new MeshBasicMaterial({ color: 0xdddddd });
    this.group.add(new Mesh(edge, this.edgeMaterial));

    const front = new Mesh(face, new MeshBasicMaterial({ map: this.frontTexture }));
    front.position.z = CARD_DEPTH / 2 + 0.0005;
    this.group.add(front);

    const back = new Mesh(face, new MeshBasicMaterial({ map: this.backTexture }));
    back.position.z = -CARD_DEPTH / 2 - 0.0005;
    back.rotation.y = Math.PI;
    this.group.add(back);


    this.box = null;
    this.tilt = { x: 0, y: 0 };
    this.pointer = { x: 0, y: 0 };
    this.progress = 0;
    this.flag = null;
    this.ready = loadImage('/gftv-flag.png').then((image) => {
      this.flag = image;
    });

    if (window.matchMedia('(pointer: fine)').matches) {
      window.addEventListener('pointermove', (event) => {
        this.pointer.x = (event.clientX / window.innerWidth) * 2 - 1;
        this.pointer.y = (event.clientY / window.innerHeight) * 2 - 1;
      }, { passive: true });
    }
  }

  setTheme() {
    const colours = {
      surface: token('--bg', '#ffffff'),
      surfaceAlt: token('--bg2', '#f5f5f5'),
      text: token('--text', '#1a1a1a'),
      muted: token('--text-muted', '#666666'),
      light: token('--text-light', '#999999'),
      border: token('--border-strong', 'rgba(0, 0, 0, 0.2)'),
      success: token('--success', '#2db52d'),
      successLight: token('--success-light', 'rgba(45, 181, 45, 0.12)'),
      danger: token('--danger', '#e05555'),
      dangerLight: token('--danger-light', 'rgba(224, 85, 85, 0.12)'),
      qrBackground: token('--qr-bg', '#ffffff'),
      qrForeground: token('--qr-fg', '#000000'),
    };
    this.edgeMaterial.color.copy(opaque(colours.border, colours.surfaceAlt));
    this.drawFront(colours);
    this.drawBack(colours);
    this.frontTexture.needsUpdate = true;
    this.backTexture.needsUpdate = true;
  }

  // A fresh 2D context on the 440 by 275 grid, with the card's surface.
  beginFace(canvas, colours) {
    const context = canvas.getContext('2d');
    context.setTransform(TEXTURE_SCALE, 0, 0, TEXTURE_SCALE, 0, 0);
    context.clearRect(0, 0, CARD_GRID_WIDTH, CARD_GRID_HEIGHT);
    context.fillStyle = colours.surface;
    context.fillRect(0, 0, CARD_GRID_WIDTH, CARD_GRID_HEIGHT);
    context.strokeStyle = colours.border;
    context.lineWidth = 2;
    roundRect(context, 1, 1, CARD_GRID_WIDTH - 2, CARD_GRID_HEIGHT - 2, 24);
    context.stroke();
    context.textBaseline = 'alphabetic';
    return context;
  }

  font(weight, size) {
    return `${weight} ${size}px ${token('--font', 'sans-serif')}`;
  }

  pill(context, x, y, text, { fill, colour, size = 12.5, icon = null }) {
    context.font = this.font(700, size);
    const iconSpace = icon ? 18 : 0;
    const width = context.measureText(text).width + 24 + iconSpace;
    const height = size + 15;
    context.fillStyle = fill;
    roundRect(context, x, y, width, height, height / 2);
    context.fill();
    if (icon) icon(context, x + 12, y + height / 2);
    context.fillStyle = colour;
    context.fillText(text, x + 12 + iconSpace, y + height / 2 + size * 0.36);
    return width;
  }

  drawFront(colours) {
    const context = this.beginFace(this.frontCanvas, colours);
    const padding = 28;

    this.pill(context, padding, padding, 'Long link', {
      fill: colours.dangerLight,
      colour: colours.text,
      icon: (ctx, x, y) => {
        ctx.fillStyle = colours.danger;
        ctx.beginPath();
        ctx.arc(x + 4, y, 4, 0, Math.PI * 2);
        ctx.fill();
      },
    });

    // The address, broken wherever it has to be to fit.
    context.font = this.font(400, 16.5);
    context.fillStyle = colours.muted;
    const maxWidth = CARD_GRID_WIDTH - padding * 2;
    const lines = [];
    let line = '';
    for (const character of LONG_URL) {
      if (context.measureText(line + character).width > maxWidth) {
        lines.push(line);
        line = character;
      } else {
        line += character;
      }
    }
    if (line) lines.push(line);
    lines.slice(0, 4).forEach((text, index) => {
      context.fillText(text, padding, 96 + index * 25);
    });

    context.font = this.font(700, 19);
    context.fillStyle = colours.text;
    context.fillText('Hard to read. Hard to trust.', padding, CARD_GRID_HEIGHT - padding - 4);

    // A small hint, bottom right: scroll, and the card turns.
    context.font = this.font(700, 12);
    context.fillStyle = colours.light;
    const hint = 'Scroll';
    const hintWidth = context.measureText(hint).width;
    const hintX = CARD_GRID_WIDTH - padding - hintWidth - 16;
    const hintY = CARD_GRID_HEIGHT - padding - 6;
    context.fillText(hint, hintX, hintY);
    context.strokeStyle = colours.light;
    context.lineWidth = 2;
    context.lineCap = 'round';
    context.lineJoin = 'round';
    context.beginPath();
    const arrowX = CARD_GRID_WIDTH - padding - 6;
    context.moveTo(arrowX, hintY - 11);
    context.lineTo(arrowX, hintY + 1);
    context.moveTo(arrowX - 4, hintY - 3);
    context.lineTo(arrowX, hintY + 1);
    context.lineTo(arrowX + 4, hintY - 3);
    context.stroke();
  }

  drawBack(colours) {
    const context = this.beginFace(this.backCanvas, colours);
    const padding = 28;

    if (this.flag) {
      context.save();
      roundRect(context, padding, padding, 30, 20, 3);
      context.clip();
      context.drawImage(this.flag, padding, padding, 30, 20);
      context.restore();
    }
    context.font = this.font(700, 15);
    context.fillStyle = colours.muted;
    context.fillText('gftv.asia', padding + 40, padding + 15);

    // The QR code, top right, for the same link.
    const qrSize = 104;
    const qrX = CARD_GRID_WIDTH - padding - qrSize;
    const qrY = padding;
    if (window.QRious) {
      const qrCanvas = document.createElement('canvas');
      new window.QRious({
        element: qrCanvas,
        value: `https://gftv.asia/${SHORT_SLUG}`,
        size: qrSize * TEXTURE_SCALE,
        level: 'M',
        padding: 8 * TEXTURE_SCALE,
        background: colours.qrBackground,
        foreground: colours.qrForeground,
      });
      context.save();
      roundRect(context, qrX, qrY, qrSize, qrSize, 10);
      context.clip();
      context.drawImage(qrCanvas, qrX, qrY, qrSize, qrSize);
      context.restore();
      context.strokeStyle = colours.border;
      context.lineWidth = 1.5;
      roundRect(context, qrX, qrY, qrSize, qrSize, 10);
      context.stroke();
    }

    // The short link itself.
    context.font = this.font(700, 34);
    const prefix = 'gftv.asia/';
    context.fillStyle = colours.muted;
    context.fillText(prefix, padding, 182);
    const prefixWidth = context.measureText(prefix).width;
    context.fillStyle = colours.text;
    context.fillText(SHORT_SLUG, padding + prefixWidth, 182);

    this.pill(context, padding, CARD_GRID_HEIGHT - padding - 28, 'Made by a GFTV officer', {
      fill: colours.successLight,
      colour: colours.text,
      icon: (ctx, x, y) => {
        ctx.strokeStyle = colours.success;
        ctx.lineWidth = 2.4;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + 4, y + 4);
        ctx.lineTo(x + 11, y - 4);
        ctx.stroke();
      },
    });
  }

  // pin is where the hero sticks: from scroll pin.start, for pin.length.
  // While it sticks the anchor moves down the page with the scroll, so y is
  // kept as its page position before any pinning, and the pinned distance is
  // added back each frame.
  layout(view, anchor, pin) {
    const rect = anchor.getBoundingClientRect();
    this.pin = pin;
    this.box = {
      x: rect.left + rect.width / 2,
      y: rect.top + view.scrollY + rect.height / 2 - this.pinned(view),
      width: rect.width,
    };
  }

  pinned(view) {
    return this.pin ? clamp(view.scrollY - this.pin.start, 0, this.pin.length) : 0;
  }

  update(view, seconds, time) {
    if (!this.box) return;
    const { x, width } = this.box;
    const pinned = this.pinned(view);
    const y = this.box.y + pinned;

    // Turned over by the scroll through the pin, so it is done while the
    // hero still holds still.
    const target = this.pin ? clamp(pinned / (this.pin.length * TURN_SHARE), 0, 1) : 0;
    this.progress += (target - this.progress) * Math.min(1, seconds * 8);
    const turn = easeInOut(this.progress);

    // While it turns, the turn is the only motion: the idle sway, the bob
    // and the lean towards the pointer all fade out mid-turn, so it turns
    // over cleanly instead of wobbling. `settled` is 1 at either face and 0
    // halfway through the turn.
    const settled = 1 - Math.sin(turn * Math.PI);
    // A small sway while the card waits at its front, gone once it turns.
    const atFront = Math.pow(1 - turn, 4);
    const rock = Math.sin(time * 0.9) * 0.07 * atFront;
    this.tilt.x += (this.pointer.y * 0.08 - this.tilt.x) * Math.min(1, seconds * 4);
    this.tilt.y += (this.pointer.x * 0.12 - this.tilt.y) * Math.min(1, seconds * 4);

    const rotationY = -0.22 + turn * Math.PI + rock + this.tilt.y * settled;
    const rotationX = 0.08 + this.tilt.x * settled;
    const lift = Math.sin(turn * Math.PI) * width * 0.06;
    const float = Math.sin(time * 1.2) * 3 * settled;

    this.group.position.set(x - view.width / 2, -y + float, lift);
    this.group.rotation.set(rotationX, rotationY, -0.03);
    this.group.scale.setScalar(width);
  }
}

// ===== THE FLOATING SHAPES =====

// Depth, in screen heights: from this far in front of the page to this far
// behind it.
const NEAREST = 0.3;
const FURTHEST = -1.6;
// One shape per this many pixels of page.
const SHAPE_SPACING = 300;

// GFTV's red, yellow, green and blue, as on the hello site and OneLink. The
// shapes keep them in every colour theme and mode.
const GFTV_COLOURS = ['#ff0000', '#fedc00', '#16ae1a', '#0090ff'];

function starShape(points, outer, inner) {
  const shape = new Shape();
  for (let index = 0; index <= points * 2; index++) {
    const radius = index % 2 === 0 ? outer : inner;
    const angle = (index / (points * 2)) * Math.PI * 2 + Math.PI / 2;
    if (index === 0) shape.moveTo(Math.cos(angle) * radius, Math.sin(angle) * radius);
    else shape.lineTo(Math.cos(angle) * radius, Math.sin(angle) * radius);
  }
  return shape;
}

function heartShape(size) {
  const shape = new Shape();
  shape.moveTo(0, -size);
  shape.bezierCurveTo(size * 0.2, -size * 0.7, size * 1.2, -size * 0.2, size * 1.05, size * 0.35);
  shape.bezierCurveTo(size * 0.95, size * 0.85, size * 0.3, size * 0.95, 0, size * 0.45);
  shape.bezierCurveTo(-size * 0.3, size * 0.95, -size * 0.95, size * 0.85, -size * 1.05, size * 0.35);
  shape.bezierCurveTo(-size * 1.2, -size * 0.2, -size * 0.2, -size * 0.7, 0, -size);
  return shape;
}

// A flat outline made solid, with rounded edges.
function puffed(shape, depth) {
  const geometry = new ExtrudeGeometry(shape, {
    depth, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.05, bevelSegments: 4, curveSegments: 18,
  });
  geometry.center();
  return geometry;
}

// Each about one unit across, so a shape's scale is its size in pixels.
function shapeGeometries() {
  const link = new TorusGeometry(0.34, 0.13, 20, 48);
  link.scale(1.45, 1, 1);
  return {
    link,
    star: puffed(starShape(5, 0.5, 0.24), 0.18),
    heart: puffed(heartShape(0.42), 0.2),
    ball: new SphereGeometry(0.4, 32, 24),
    ring: new TorusGeometry(0.34, 0.14, 20, 48),
    pill: new CapsuleGeometry(0.2, 0.5, 8, 20),
    gem: new IcosahedronGeometry(0.42, 0),
  };
}
const SHAPE_KINDS = ['link', 'star', 'heart', 'ball', 'ring', 'pill', 'gem', 'link'];

class Shapes {
  constructor(scene) {
    this.group = new Group();
    scene.add(this.group);
    this.geometries = shapeGeometries();
    // Glossy and opaque, as on OneLink; the gems get flat facets.
    this.materials = GFTV_COLOURS.map((colour) => new MeshStandardMaterial({ color: colour, roughness: 0.32, metalness: 0.08 }));
    this.facetedMaterials = GFTV_COLOURS.map((colour) => new MeshStandardMaterial({ color: colour, roughness: 0.32, metalness: 0.08, flatShading: true }));
    this.meshes = [];
  }

  layout(view) {
    for (const mesh of this.meshes) this.group.remove(mesh);
    this.meshes = [];
    const random = seeded(20261206);
    const pageLength = view.maxScroll + view.height;
    const count = clamp(Math.round(pageLength / SHAPE_SPACING), 6, 28);
    const narrow = view.width < 768;

    for (let index = 0; index < count; index++) {
      const depth = random();
      const z = (NEAREST + (FURTHEST - NEAREST) * depth) * view.height;
      // How much larger the scene is at this depth than on the screen.
      const scale = (view.distance - z) / view.distance;
      const side = index % 2 === 0 ? -1 : 1;
      // Kept to the margins on wide screens, so the shapes frame the content;
      // on phones they peek in from the sides, clear of the text.
      const edge = narrow ? 0.42 + random() * 0.1 : 0.34 + random() * 0.14;
      let moment = (index + random() * 0.6) / count * Math.max(1, view.maxScroll);
      const offset = (random() - 0.5) * view.height * 0.7;
      const size = (narrow ? 30 : 46) + random() * (narrow ? 34 : 64);
      // Kept below the hero band, so the card is the hero's only 3D part. At
      // scroll s a shape shows at height/2 + (moment - s) / scale + offset;
      // at the top of the page that must clear the band's lower edge.
      moment = Math.max(moment, (view.heroBottom + size - view.height / 2 - offset) * scale);
      const kind = SHAPE_KINDS[Math.floor(random() * SHAPE_KINDS.length)];

      const colour = Math.floor(random() * GFTV_COLOURS.length);
      const materials = kind === 'gem' ? this.facetedMaterials : this.materials;
      const mesh = new Mesh(this.geometries[kind], materials[colour]);
      mesh.position.set(side * edge * view.width * scale, -(moment + view.height / 2) - offset * scale, z);
      mesh.scale.setScalar(size * scale);
      mesh.rotation.set(random() * Math.PI, random() * Math.PI, random() * Math.PI);
      mesh.userData = {
        colour,
        y: mesh.position.y,
        float: size * scale * 0.08,
        phase: random() * Math.PI * 2,
        spin: { x: (random() - 0.5) * 0.5, y: (random() - 0.5) * 0.6, z: (random() - 0.5) * 0.3 },
        base: { x: mesh.rotation.x, y: mesh.rotation.y, z: mesh.rotation.z },
      };
      this.group.add(mesh);
      this.meshes.push(mesh);
    }
  }

  update(view, time) {
    const scroll = view.scrollY * 0.0015;
    for (const mesh of this.meshes) {
      const { y, float, phase, spin, base } = mesh.userData;
      mesh.rotation.set(
        base.x + spin.x * (time + scroll),
        base.y + spin.y * (time + scroll),
        base.z + spin.z * time,
      );
      mesh.position.y = y + Math.sin(time * 0.5 + phase) * float;
    }
  }
}

// ===== THE SCENE =====

function start() {
  const canvas = document.getElementById('home-scene');
  const anchor = document.getElementById('home-card-anchor');
  const page = document.getElementById('page-home');
  if (!canvas || !anchor || !page) return;

  function fail(cause) {
    if (cause) console.warn('The home page 3D scene stopped:', cause);
    root.classList.remove('scene-ready', 'scene-on');
    root.classList.add('scene-off');
  }

  let renderer;
  try {
    renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch (cause) {
    fail(cause);
    return;
  }
  renderer.setClearColor(0x000000, 0);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

  const scene = new Scene();
  const camera = new PerspectiveCamera(FIELD_OF_VIEW, 1, 1, 10000);
  // The lights only reach the shapes: the card's materials are unlit. A warm
  // sky, a key light from the upper right and a cool rim from behind, as on
  // OneLink, so the shapes read as solid and glossy.
  scene.add(new HemisphereLight('#fff7e0', '#3a2a60', 1.6));
  const key = new DirectionalLight(0xffffff, 2.4);
  key.position.set(0.5, 0.75, 1);
  scene.add(key);
  const rim = new DirectionalLight('#85f4ff', 1.4);
  rim.position.set(-0.75, -0.25, -0.5);
  scene.add(rim);

  const shapes = new Shapes(scene);
  const card = new LinkCard(scene);
  const view = { width: 1, height: 1, scrollY: 0, maxScroll: 0, distance: 1, cameraY: 0, heroBottom: 0 };

  function measure() {
    view.width = window.innerWidth;
    view.height = window.innerHeight;
    view.scrollY = window.scrollY;
    view.maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
  }

  // Set once the card's faces and the shapes' colours exist.
  let themed = false;

  function isShowing() {
    return themed && page.classList.contains('active') && !document.hidden && root.classList.contains('scene-on');
  }

  // Pins the hero (see PIN_LENGTH): sets where .home-hero-inner sticks and
  // how much scroll it sticks for, as CSS variables on the hero, and returns
  // the scroll range. Measured from the hero, which never moves, so the
  // current scroll doesn't matter. The screen height only counts again when
  // the width changes or the height changes a lot, so a phone's address bar
  // showing and hiding doesn't move the page.
  let pinHeight = 0;
  let pinWidth = 0;
  function pinHero() {
    const hero = page.querySelector('.home-hero');
    const inner = hero && hero.querySelector('.home-hero-inner');
    if (!hero || !inner) return null;
    if (view.width !== pinWidth || Math.abs(view.height - pinHeight) > 160) {
      pinWidth = view.width;
      pinHeight = view.height;
    }
    const header = document.querySelector('.site-header');
    const headerHeight = header ? header.offsetHeight : 0;
    const heroRect = hero.getBoundingClientRect();
    const innerRect = inner.getBoundingClientRect();
    const anchorRect = anchor.getBoundingClientRect();
    const restingTop = heroRect.top + view.scrollY + parseFloat(getComputedStyle(hero).paddingTop);
    const cardMiddle = anchorRect.top - innerRect.top + anchorRect.height / 2;
    const screenMiddle = headerHeight + (pinHeight - headerHeight) / 2;
    const top = Math.round(Math.min(screenMiddle - cardMiddle, restingTop));
    const length = Math.round(pinHeight * PIN_LENGTH);
    hero.style.setProperty('--home-pin-top', top + 'px');
    hero.style.setProperty('--home-pin-length', length + 'px');
    return { start: restingTop - top, length };
  }

  function layout() {
    if (!page.classList.contains('active')) return;
    measure();
    const pin = pinHero();
    measure();
    renderer.setSize(view.width, view.height, false);
    view.distance = (view.height / 2) / Math.tan((FIELD_OF_VIEW * Math.PI) / 360);
    camera.aspect = view.width / view.height;
    camera.position.z = view.distance;
    camera.near = view.distance * 0.02;
    camera.far = view.distance * 6;
    camera.updateProjectionMatrix();
    const hero = page.querySelector('.home-hero');
    view.heroBottom = hero ? hero.getBoundingClientRect().bottom + view.scrollY : 0;
    card.layout(view, anchor, pin);
    shapes.layout(view);
  }

  function applyTheme() {
    card.setTheme();
  }

  let last = performance.now();
  let running = false;
  function frame(now) {
    if (!isShowing()) {
      running = false;
      return;
    }
    const seconds = Math.min(0.1, (now - last) / 1000);
    last = now;
    measure();
    view.cameraY = -(view.scrollY + view.height / 2);
    camera.position.set(0, view.cameraY, view.distance);
    card.update(view, seconds, now / 1000);
    shapes.update(view, now / 1000);
    renderer.render(scene, camera);
    requestAnimationFrame(frame);
  }

  function run() {
    if (running || !isShowing()) return;
    running = true;
    last = performance.now();
    layout();
    requestAnimationFrame(frame);
  }

  // Layout follows the page: a new size, the fonts arriving, the stats
  // filling in. Batched to one rebuild per burst of changes.
  let pending = null;
  function relayout() {
    clearTimeout(pending);
    pending = setTimeout(layout, 120);
  }
  window.addEventListener('resize', relayout);
  new ResizeObserver(relayout).observe(document.body);

  // Runs while the home page shows, and stops when another page or tab does.
  new MutationObserver(run).observe(page, { attributes: true, attributeFilter: ['class'] });
  document.addEventListener('visibilitychange', run);

  // Redrawn when the colour theme or the mode changes.
  new MutationObserver(() => { if (themed) applyTheme(); }).observe(root, { attributes: true, attributeFilter: ['data-mode', 'data-color-theme'] });

  canvas.addEventListener('webglcontextlost', (event) => {
    event.preventDefault();
    running = false;
    fail();
  });

  // The card is drawn once its flag image and the font are in, and the static
  // card gives way only after a frame with it has been drawn, so the hero
  // never blinks.
  Promise.all([card.ready, document.fonts ? document.fonts.ready : null])
    .then(() => {
      applyTheme();
      themed = true;
      run();
      return new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    })
    .then(() => {
      if (root.classList.contains('scene-on')) root.classList.add('scene-ready');
    })
    .catch(fail);
}

if (root.classList.contains('scene-on')) start();
