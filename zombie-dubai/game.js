import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';

// ---------- map ----------
// # wall  G glass shopfront  R shelf  C cart  E escalator  K counter
// L palm planter  T toys  F fashion  P pharmacy  $ phones (shop floors)  Z zombie spawn  M medkit  @ player
const MALL_MAP = [
  '###################',
  '#TTTTT#.....#FFFFF#',
  '#T.R.T#L...L#F.R.F#',
  '#T...TG..Z..GF...F#',
  '#T.Z.T.......F.Z.F#',
  '#TTTTTG.....GFFFFF#',
  '#######.....#######',
  '#....L.......L....#',
  '#..C.....E.....C..#',
  '#....L..Z....L....#',
  '#######.....#######',
  '#PPPPP#.....#$$$$$#',
  '#P.R.PG.....G$.R.$#',
  '#P.M.P.......$.Z.$#',
  '#PPPPPGL...LG$$$$$#',
  '#######.....#######',
  '#.......@.........#',
  '###################',
];
// hospital: two storeys round an open atrium (A). '.' ring corridor / upper gallery, D room door (zombies burst out),
// '/' staircase, ' ' open air over the atrium (upper map). Rooms: W ward, I ICU, O theatre, Y pharmacy, X lab, N emergency.
// props: b bed  o operating table  S stretcher  K reception  L planter  R shelf  Q waiting chairs  M medkit  Z spawn
const HOSP_MAP = [
  '###################',
  '#WbWbW#IIbII#OOoOO#',
  '#WWWWW#IZIII#OOOOO#',
  '####D####D####D####',
  '#XX#.......M...#II#',
  '#XX#.L/AAAAAAL.#II#',
  '#bXD.A/AQASAAA.DII#',
  '#XX#.A/AAZAAAA.#II#',
  '#Xb#.AAAAKAZAA.#II#',
  '####.AAAAAAAAA.####',
  '#WW#.AAZQAQA/A.#YY#',
  '#bWD.AAAAAAA/A.DRY#',
  '#WW#.LAAA@AA/L.#YY#',
  '#bW#...........#YR#',
  '####D####D####D####',
  '#YRMYY#NNNNN#WWWbW#',
  '#YYRYY#NNKNN#WbWWW#',
  '###################',
];
const HOSP_MAP2 = [
  '###################',
  '#IbIII#WbWbW#OOoOO#',
  '#IIIbI#WWWWW#OOOOO#',
  '####D####D####D####',
  '#WW#...........#OO#',
  '#bW#. /       .#OO#',
  '#WWD. /       .DOO#',
  '#Wb#. /       .#OO#',
  '#WW#.         .#OO#',
  '####.         .####',
  '#YY#.       / .#ZW#',
  '#RYD.       / .DWW#',
  '#YY#.       / .#WM#',
  '#YR#...........#WW#',
  '####D####D####D####',
  '#WbWWW#XXZXX#IbIII#',
  '#WWWbW#XXXXX#IIIbI#',
  '###################',
];
const OFFICE_MAP = [
  '###################',
  '#.d..........G....#',
  '#.......d.d..G.tZ.#',
  '#............GGDGG#',
  '#.................#',
  '#.d............d..#',
  '#.....AAAZAAA.....#',
  '#.#.M.ALAAALA.....#',
  '##/#..AAAAAAA.....#',
  '##/#..AAAKAAA.....#',
  '##/#..AAAAAAA.....#',
  '#.....ALAAALA.....#',
  '#..d...........d..#',
  '#.......Q.Q.......#',
  '#GGDGG...@........#',
  '#.Zt.G..d.d....Z..#',
  '#....G..........d.#',
  '###################',
];
const OFFICE_MAP2 = [
  '###################',
  '#.dt.G.......G....#',
  '#....G..d.d..G.t..#',
  '#GGDGG.......GGDGG#',
  '#........Z........#',
  '#.d............d..#',
  '#.....       ...Z.#',
  '#.....       ...#.#',
  '##/#..       M.#/##',
  '##/#..       ..#/##',
  '##/#..       ..#/##',
  '#.#...       .....#',
  '#..dZ..........d..#',
  '#.................#',
  '#GGDGG............#',
  '#..t.G..d.d.......#',
  '#....G..........d.#',
  '###################',
];
const OFFICE_MAP3 = [
  '###################',
  '#.dt.G.......G....#',
  '#....G..d.d..G.t..#',
  '#GGDGG.......GGDGG#',
  '#.......LML.......#',
  '#.d............d..#',
  '#.....       .....#',
  '#.....       .....#',
  '#...Z.       ..#/##',
  '#.....       ..#/##',
  '#.....       ..#/##',
  '#.....       ...#.#',
  '#..d..........Zd..#',
  '#........Z........#',
  '#GGDGG.......GGDGG#',
  '#..t.G..d.d..G.t..#',
  '#....G.......G..d.#',
  '###################',
];
const LEVELS = { mall: { map: MALL_MAP, map2: null, name: 'المول' }, hospital: { map: HOSP_MAP, map2: HOSP_MAP2, name: 'المستشفى' }, office: { map: OFFICE_MAP, map2: OFFICE_MAP2, map3: OFFICE_MAP3, name: 'المكاتب' } };
let LEVEL = 'mall'; try { const l = localStorage.getItem('zd_level'); if (LEVELS[l]) LEVEL = l; } catch {}
let MAP = LEVELS[LEVEL].map, MAP2 = LEVELS[LEVEL].map2, MAPS = [MAP, MAP2, LEVELS[LEVEL].map3].filter(Boolean);
const CELL = 3; let ROWS = MAP.length, COLS = MAP[0].length;
const FL = 4.5;                        // height of the second floor
let CF = 0;                            // which floor solid()/blocksSight() test (0 ground, 1 upper)
const at = (c, r) => (r < 0 || c < 0 || r >= ROWS || c >= COLS) ? '#' : MAP[r][c];
const mapAt = (c, r, f) => { const M = MAPS[f]; return (!M || r < 0 || c < 0 || r >= ROWS || c >= COLS) ? '#' : M[r][c]; };
const at2 = (c, r) => mapAt(c, r, 1);
const NFL = () => MAPS.length;
const floorOfY = y => Math.min(NFL() - 1, Math.max(0, Math.floor((y + 1.0) / FL)));
const SOLID = new Set(['#', 'G', 'R', 'C', 'E', 'K', 'L', 'b', 'o', 'S', 'Q', 'd', 't', 'x']);
const doorState = new Map();
const doorOpen = (f, c, r) => { const d = doorState.get(f + ',' + c + ',' + r); return !d || d.open; };
const isStair = (c, r, f = 0) => NFL() > 1 && mapAt(c, r, f) === '/';
function solidF(c, r, f) { const ch = mapAt(c, r, f); if (ch === '/' && NFL() > 1) return false; if (ch === 'D') return !doorOpen(f, c, r); if (f && ch === ' ') return true; return SOLID.has(ch); }
const solid = (c, r) => solidF(c, r, CF);
const wallF = (c, r, f) => { const ch = mapAt(c, r, f); return ch === '#' || (ch === 'D' && !doorOpen(f, c, r)); };
const blocksSight = (c, r) => wallF(c, r, CF);
const cellOf = (x, z) => [Math.floor(x / CELL), Math.floor(z / CELL)];
const centerOf = (c, r) => new THREE.Vector3(c * CELL + CELL / 2, 0, r * CELL + CELL / 2);

// ---------- weapons ----------
const WEAPONS = [
  { id: 'smg', mag: 30, reload: 1.6, file: 'w2_smg.glb', name: 'رشاش صغير', rate: 0.09, dmg: 13, pellets: 1, range: 14, len: 0.36, flash: 0.7, kick: 0.025, snd: [900, 0.09] },
  { id: 'shotgun', mag: 6, reload: 2.3, file: 'w3_shotgun.glb', name: 'شوت جن', rate: 0.85, dmg: 14, pellets: 8, range: 9, len: 0.5, flash: 1.6, kick: 0.12, snd: [380, 0.35] },
  { id: 'rifle', mag: 30, reload: 2.0, file: 'w4_rifle.glb', name: 'بندقية آلية', rate: 0.12, dmg: 24, pellets: 1, range: 20, len: 0.48, flash: 1, kick: 0.04, snd: [650, 0.14] },
  { id: 'minigun', mag: 100, reload: 3.4, file: 'w5_minigun.glb', name: 'مينيجن', rate: 0.05, dmg: 12, pellets: 1, range: 16, len: 0.5, flash: 1.1, kick: 0.02, snd: [520, 0.08], spin: 0.45 },
];
const ZTYPES = {
  // normal
  delivery: { file: 'delivery.glb', hp: 100, walk: 1.1, run: 3.0, h: 1.75, throws: 'box', jumpy: 0.45 },
  barber: { file: 'barber.glb', hp: 85, walk: 1.3, run: 3.6, h: 1.78, throws: 'scissors', jumpy: 0.6 },
  cleaner: { file: 'cleaner.glb', hp: 110, walk: 1.0, run: 2.6, h: 1.74, throws: 'bucket', jumpy: 0.3 },
  armless: { file: 'armless.glb', hp: 120, walk: 1.0, run: 2.7, h: 1.8, throws: 'arm', jumpy: 0.4 },
  gardener: { file: 'gardener.glb', hp: 125, walk: 1.0, run: 2.6, h: 1.8, throws: 'fork', jumpy: 0.3 },
  nurse: { file: 'nurse.glb', hp: 90, walk: 1.1, run: 3.0, h: 1.68, throws: 'syringe', jumpy: 0.55 },
  accountant: { file: 'accountant.glb', hp: 110, walk: 0.9, run: 2.5, h: 1.78, throws: 'briefcase', jumpy: 0.2 },
  engineer: { file: 'engineer.glb', hp: 115, walk: 1.0, run: 2.7, h: 1.8, throws: 'helmet', jumpy: 0.35 },
  emirati_m: { file: 'emirati_m.glb', hp: 105, walk: 1.0, run: 2.8, h: 1.8, throws: 'agal', jumpy: 0.35 },
  moroccan: { file: 'moroccan.glb', hp: 100, walk: 1.0, run: 2.8, h: 1.76, throws: 'slipper', jumpy: 0.4 },
  security: { file: 'security.glb', hp: 140, walk: 1.0, run: 2.7, h: 1.85, throws: 'pistol', jumpy: 0.25 },
  chef: { file: 'chef.glb', hp: 130, walk: 1.0, run: 2.6, h: 1.78, throws: 'pan', jumpy: 0.25 },
  doctor: { file: 'doctor.glb', hp: 110, walk: 1.05, run: 2.8, h: 1.78, throws: 'clipboard', jumpy: 0.35, hosp: true },
  surgeon: { file: 'surgeon.glb', hp: 120, walk: 1.15, run: 3.0, h: 1.78, throws: 'scalpel', jumpy: 0.5, hosp: true },
  patient: { file: 'patient.glb', hp: 90, walk: 0.95, run: 2.7, h: 1.72, throws: 'bedpan', jumpy: 0.4, hosp: true },
  businessman: { file: 'businessman.glb', hp: 110, walk: 1.15, run: 3.1, h: 1.80, throws: 'laptop', jumpy: 0.45, office: true },
  manager: { file: 'manager.glb', hp: 140, walk: 0.95, run: 2.6, h: 1.76, throws: 'mug', jumpy: 0.25, office: true },
  officegirl: { file: 'officegirl.glb', hp: 85, walk: 1.2, run: 3.3, h: 1.68, throws: 'phone', jumpy: 0.6, office: true },
  shopper: { file: 'shopper.glb', hp: 100, walk: 1.1, run: 2.9, h: 1.75, throws: 'teddy', jumpy: 0.45 },
  plumber: { file: 'plumber.glb', hp: 120, walk: 1.0, run: 2.7, h: 1.76, throws: 'pipe', jumpy: 0.35 },
  carpenter: { file: 'carpenter.glb', hp: 115, walk: 1.05, run: 2.8, h: 1.72, throws: 'hammer', jumpy: 0.4 },
  violinist: { file: 'violinist.glb', hp: 95, walk: 1.1, run: 3.0, h: 1.77, throws: 'violin', jumpy: 0.45 },
  emirati_w: { file: 'emirati_w.glb', hp: 90, walk: 1.1, run: 2.9, h: 1.68, throws: 'bag', jumpy: 0.5 },
  // special (one "boss" per wave)
  brute: { file: 'brute.glb', hp: 950, walk: 0.9, run: 1.9, h: 2.45, throws: null, jumpy: 0, special: 'brute', bite: 30 },
  bloater: { file: 'bloater.glb', hp: 170, walk: 0.8, run: 1.5, h: 1.9, throws: null, jumpy: 0, special: 'bloater' },
  burner: { file: 'burner.glb', hp: 120, walk: 1.7, run: 4.2, h: 1.78, throws: null, jumpy: 0.35, special: 'burner' },
  screamer: { file: 'screamer.glb', hp: 150, walk: 1.0, run: 2.8, h: 2.15, throws: null, jumpy: 0, special: 'screamer' },
};
// clip ids from Hyper3D (human_0000xx)
const CLIP = { idle: '071', walk: '082', run: '028', jump: '038', bite: '063', throw: '064', hit: '026', die1: '014', die2: '081' };

// ---------- renderer ----------
const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x07060c);
scene.fog = new THREE.FogExp2(0x140f22, 0.03);
const camera = new THREE.PerspectiveCamera(72, 1, 0.05, 120);
camera.rotation.order = 'YXZ';
scene.add(camera);
function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
  blood.width = w; blood.height = h;
  document.getElementById('rot').classList.toggle('on', h > w);
}
const blood = document.getElementById('blood');
const bctx = blood.getContext('2d');
addEventListener('resize', resize);

// ---------- lights ----------
const hemi = new THREE.HemisphereLight(0x8a7aaa, 0x241830, 1.5); scene.add(hemi);
const gunLight = new THREE.PointLight(0xffe6c8, 1.2, 1.2, 1); gunLight.position.set(0.05, 0.05, -0.15); camera.add(gunLight);
const flash = new THREE.SpotLight(0xfff1d6, 14, 30, 0.62, 0.8, 1.2);
flash.position.set(0.1, -0.05, -0.75); camera.add(flash);
const ftarget = new THREE.Object3D(); ftarget.position.set(0, -0.3, -5); camera.add(ftarget); flash.target = ftarget;
const muzzleLight = new THREE.PointLight(0xffa040, 0, 10, 2); camera.add(muzzleLight); muzzleLight.position.set(0.25, -0.15, -0.9);

// ---------- textures ----------
function canvasTex(w, h, draw, rep) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); }
  t.anisotropy = 4; return t;
}
const rnd = (a, b) => a + Math.random() * (b - a);
function checker(a, b) {
  return canvasTex(256, 256, (g, w, h) => {
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = (i + j) % 2 ? a : b; g.fillRect(i * 64, j * 64, 64, 64); }
    for (let k = 0; k < 900; k++) { g.fillStyle = `rgba(0,0,0,${rnd(0, .08)})`; g.fillRect(rnd(0, w), rnd(0, h), rnd(1, 6), rnd(1, 6)); }
    g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 1.5;
    for (let k = 0; k < 6; k++) { g.beginPath(); let x = rnd(0, w), y = rnd(0, h); g.moveTo(x, y); for (let s = 0; s < 6; s++) { x += rnd(-20, 20); y += rnd(-20, 20); g.lineTo(x, y); } g.stroke(); }
  }, [1, 1]);
}
const floorTex = {
  '.': checker('#8d8a86', '#4d4a4c'), T: checker('#b98bc4', '#6a4a78'), F: checker('#c9b79a', '#7d6c58'),
  P: checker('#9fc9bf', '#4f7a72'), $: checker('#8fa6c9', '#48587a'), Z: checker('#8d8a86', '#4d4a4c'),
};
const wallTex = canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = '#c9a7b2'; g.fillRect(0, 0, w, h); g.fillStyle = '#5a3d55'; g.fillRect(0, h * 0.78, w, h * 0.22);
  for (let k = 0; k < 40; k++) { g.fillStyle = `rgba(80,40,60,${rnd(.05, .25)})`; g.beginPath(); g.ellipse(rnd(0, w), rnd(0, h * .78), rnd(4, 30), rnd(3, 18), rnd(0, 3), 0, 7); g.fill(); }
  g.strokeStyle = 'rgba(40,20,30,.5)'; for (let k = 0; k < 5; k++) { g.beginPath(); let x = rnd(0, w), y = rnd(0, h * .7); g.moveTo(x, y); for (let s = 0; s < 8; s++) { x += rnd(-12, 12); y += rnd(2, 14); g.lineTo(x, y); } g.stroke(); }
}, [1, 1]);

const texLoader = new THREE.TextureLoader();
const TEXB = { 'h_floor.webp': 'b4e91f0f05aa9f71eea06c70293713a0', 'h_wall.webp': '9c116347762237e71cc9af23cc4f04f3', 'h_facade.webp': '816598e1e5ee2e4383ef4d826012bd58', 'h_facade_glow.webp': 'e88a7af76271d414f47d01967b7802aa', 'h_ceiling.webp': 'd17c99bed8512ec652575af996e6cb70', 'ceiling.webp': '086e74b2cf63d931abefdce181d6ab43', 'facade.webp': 'd2734b0564c4611a1d2013be4a2a55bf', 'facade_glow.webp': '32978abb385943b1f4e4f6200fec46de', 'marble.webp': '1433a52903ed226d4fb4e17764a2dd29', 'palm.webp': '229a4040e71df8767c7db8423160fa28', 'o_skyline.webp': '7f9e7ff5d22265c4a67bc706be351fd7', 'o_block.webp': '5f50876cad38bbeedaa3ea949e062c7e', 'o_metal.webp': '05055d473c82c5a6e606687017a28a52', 'o_concrete.webp': '1461082df7f9e2aeca0109c463d7912e' };
const ON_ART = !(/github\.io$|^localhost$|^127\./.test(location.hostname) || location.protocol === 'file:');
function texL(f, rep) { const t = texLoader.load(ON_ART && TEXB[f] ? '/_blob/' + TEXB[f] : 'tex/' + f); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); } return t; }
floorTex.H = texL('marble.webp', [2, 2]);
const HH = 10.5;                       // atrium height (two storeys + glass dome)
const isHall = (c, r) => at(c, r) !== '#' && ((c >= 7 && c <= 11 && r >= 1 && r <= 15) || (r >= 7 && r <= 9 && c >= 1 && c <= 17) || r === 16);
const balcony = [];                    // second-floor windows zombies can smash and jump from

// ---------- level ----------
const level = new THREE.Group(); scene.add(level);
const solidCells = [];
function buildLevel() { if (LEVEL === 'hospital') return buildHospital(); if (LEVEL === 'office') return buildOffice(); return buildMall(); }
function buildMall() {
  const floors = {}; const walls = [], glass = [];
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const ch = MAP[r][c];
    if (ch === '#') { walls.push([c, r]); continue; }
    let f = floorTex[ch] ? ch : '.';
    if (isHall(c, r)) f = 'H';
    else if ('RCKEMZ@G'.includes(ch)) {
      // floor letter of shop neighbours
      const n = [at(c - 1, r), at(c + 1, r), at(c, r - 1), at(c, r + 1)].find(x => 'TFP$'.includes(x));
      f = n || '.';
    }
    (floors[f] ||= []).push([c, r]);
    if (ch === 'G') glass.push([c, r]);
  }
  const fg = new THREE.PlaneGeometry(CELL, CELL); fg.rotateX(-Math.PI / 2);
  for (const k in floors) {
    const m = new THREE.InstancedMesh(fg, new THREE.MeshStandardMaterial({ map: floorTex[k], roughness: k === 'H' ? 0.22 : 0.55, metalness: k === 'H' ? 0.15 : 0.05 }), floors[k].length);
    floors[k].forEach(([c, r], i) => m.setMatrixAt(i, new THREE.Matrix4().makeTranslation(c * CELL + CELL / 2, 0, r * CELL + CELL / 2)));
    level.add(m);
  }
  const WH = 4.2;
  const wg = new THREE.BoxGeometry(CELL, WH, CELL);
  const wm = new THREE.InstancedMesh(wg, new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.9 }), walls.length);
  walls.forEach(([c, r], i) => wm.setMatrixAt(i, new THREE.Matrix4().makeTranslation(c * CELL + CELL / 2, WH / 2, r * CELL + CELL / 2)));
  level.add(wm);
  // low ceiling over the shops
  const low = []; for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) if (MAP[r][c] !== '#' && !isHall(c, r)) low.push([c, r]);
  const cg = new THREE.PlaneGeometry(CELL, CELL); cg.rotateX(Math.PI / 2);
  const lowM = new THREE.InstancedMesh(cg, new THREE.MeshStandardMaterial({ color: 0x241c2c, roughness: 1 }), low.length);
  low.forEach(([c, r], i) => lowM.setMatrixAt(i, new THREE.Matrix4().makeTranslation(c * CELL + CELL / 2, WH, r * CELL + CELL / 2))); level.add(lowM);
  // glass dome over the atrium (night sky through the broken panes)
  const domeT = texL('ceiling.webp', [COLS * CELL / 24, ROWS * CELL / 13.5]); domeT.offset.set(0.3125, 0.5);
  const dome = new THREE.Mesh(new THREE.PlaneGeometry(COLS * CELL, ROWS * CELL), new THREE.MeshStandardMaterial({ map: domeT, emissive: 0xffffff, emissiveMap: domeT, emissiveIntensity: 0.55, roughness: 0.6, metalness: 0.4 }));
  dome.rotation.x = Math.PI / 2; dome.position.set(COLS * CELL / 2, HH, ROWS * CELL / 2); level.add(dome);
  const moon = new THREE.DirectionalLight(0x9fb4ff, 0.9); moon.position.set(COLS * CELL / 2 + 8, 40, ROWS * CELL / 2 - 6); moon.target.position.set(COLS * CELL / 2, 0, ROWS * CELL / 2); level.add(moon, moon.target);
  // moonlight shafts through the holes in the dome
  const shaftMat = new THREE.MeshBasicMaterial({ color: 0x8fa8ff, transparent: true, opacity: 0.05, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  for (const [c, r] of [[9, 3], [8, 8], [10, 12], [4, 8], [14, 8]]) { const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 1.9, HH, 16, 1, true), shaftMat); const p = centerOf(c, r); sh.position.set(p.x + rnd(-.8, .8), HH / 2, p.z + rnd(-.8, .8)); sh.rotation.z = 0.12; level.add(sh); }
  // two-storey arcade facades all around the atrium (arches, balconies, neon shop signs)
  buildFacades(WH);
  // glass shopfronts
  const gm = new THREE.MeshStandardMaterial({ color: 0x9fd3ff, transparent: true, opacity: 0.22, roughness: 0.05, metalness: 0.4, depthWrite: false });
  const frame = new THREE.MeshStandardMaterial({ color: 0x2b2733, metalness: 0.6, roughness: 0.4 });
  for (const [c, r] of glass) {
    const g = new THREE.Mesh(new THREE.BoxGeometry(0.12, 3.2, CELL), gm); g.position.set(c * CELL + CELL / 2, 1.6, r * CELL + CELL / 2);
    const top = new THREE.Mesh(new THREE.BoxGeometry(0.4, 1, CELL), frame); top.position.set(g.position.x, 3.7, g.position.z);
    level.add(g, top);
    // broken glass shards on floor
    for (let k = 0; k < 5; k++) { const s = new THREE.Mesh(new THREE.PlaneGeometry(rnd(.1, .3), rnd(.1, .3)), gm); s.rotation.x = -Math.PI / 2; s.rotation.z = rnd(0, 6); s.position.set(g.position.x + rnd(-1.2, 1.2), 0.01, g.position.z + rnd(-1.3, 1.3)); level.add(s); }
  }
  // props
  const shelfMat = new THREE.MeshStandardMaterial({ color: 0x6b4a3a, roughness: 0.8 });
  const toyCols = [0xff4d6d, 0x3ec6ff, 0xffd23f, 0x7bff6a, 0xb86bff];
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const ch = MAP[r][c], p = centerOf(c, r);
    if (ch === 'R') {
      const s = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.8, 0.9), shelfMat); s.position.set(p.x, 0.9, p.z); s.rotation.y = rnd(-0.15, 0.15); level.add(s);
      const shop = [at(c - 1, r), at(c + 1, r)].find(x => 'TFP$'.includes(x));
      for (let k = 0; k < 10; k++) {
        const col = shop === 'P' ? (k % 2 ? 0xffffff : 0x3ee08a) : shop === 'F' ? [0xd98aa8, 0x2c2c3a, 0xe9d7b0][k % 3] : toyCols[k % 5];
        const b = new THREE.Mesh(new THREE.BoxGeometry(rnd(.2, .4), rnd(.2, .45), .3), new THREE.MeshStandardMaterial({ color: col, roughness: .6 }));
        b.position.set(p.x + rnd(-1, 1), [0.55, 1.15, 1.85][k % 3] + .15, p.z + rnd(-.25, .25)); level.add(b);
      }
    }
    if (ch === 'C') level.add(makeCart(p));
    if (ch === 'L') level.add(makePalm(p));
    if (ch === 'E') level.add(makeEscalator(p));
    if (ch === 'M') medkits.push(makeMedkit(p));
    if (ch === 'Z') spawns.push(p);
    if (ch === '@') player.pos.set(p.x, 0, p.z);
    if ('TF'.includes(ch) && Math.random() < 0.08) level.add(makeMannequin(p, ch));
  }
  // scattered bags and boxes in the hall
  for (let k = 0; k < 26; k++) {
    let c, r; do { c = 1 + Math.floor(Math.random() * (COLS - 2)); r = 1 + Math.floor(Math.random() * (ROWS - 2)); } while (solid(c, r));
    const p = centerOf(c, r);
    const bag = new THREE.Mesh(new THREE.BoxGeometry(.35, .4, .15), new THREE.MeshStandardMaterial({ color: [0xff5e8a, 0xffb02e, 0x4dc3ff, 0xa6ff4d][k % 4] }));
    bag.position.set(p.x + rnd(-1.2, 1.2), .2, p.z + rnd(-1.2, 1.2)); bag.rotation.set(rnd(-1.4, 1.4), rnd(0, 6), 0); level.add(bag);
  }
  // neon lights
  const neon = [[0xb44dff, 9, 4], [0x3fb6ff, 9, 13], [0xff4dbd, 3, 8], [0x4dffb4, 15, 8], [0xb44dff, 9, 16], [0xff8a3d, 3, 3], [0x3fb6ff, 15, 3], [0x4dffb4, 3, 12], [0xff4dbd, 15, 12]];
  for (const [col, c, r] of neon) {
    const p = centerOf(c, r); const l = new THREE.PointLight(col, 14, 14, 1.6); l.position.set(p.x, 3.7, p.z); level.add(l);
    const tube = new THREE.Mesh(new THREE.BoxGeometry(1.6, .06, .12), new THREE.MeshBasicMaterial({ color: col })); tube.position.set(p.x, 4.1, p.z); level.add(tube);
    neonLights.push(l);
  }
  // signs
  sign('متجر الألعاب', '#ff4d6d', 6, 4, 'x+');
  sign('أزياء وموضة', '#ffd9a0', 12, 4, 'x-');
  sign('صيدلية', '#3ee08a', 6, 13, 'x+');
  sign('موبايلات', '#3fb6ff', 12, 13, 'x-');
  sign('الطابق الأرضي', '#b6ff5c', 9, 6.02, 'z+', 4);
  sign('خروج ←', '#3ee08a', 9, 16.98, 'z-', 3);
}
function sign(text, col, c, r, face, w = 3.2) {
  const t = canvasTex(512, 128, (g, W, H) => {
    g.fillStyle = '#120c18'; g.fillRect(0, 0, W, H); g.strokeStyle = col; g.lineWidth = 6; g.strokeRect(6, 6, W - 12, H - 12);
    g.font = '900 64px Cairo, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = 'rtl';
    g.shadowColor = col; g.shadowBlur = 18; g.fillStyle = col; g.fillText(text, W / 2, H / 2 + 4);
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, w / 4), new THREE.MeshBasicMaterial({ map: t }));
  const x = c * CELL + (face === 'x+' ? CELL + 0.02 : face === 'x-' ? -0.02 : CELL / 2);
  const z = r * CELL + (face.startsWith('z') ? 0 : CELL / 2);
  m.position.set(x, 3.35, z);
  m.rotation.y = { 'x+': Math.PI / 2, 'x-': -Math.PI / 2, 'z+': 0, 'z-': Math.PI }[face];
  level.add(m);
}
const palmMat = new THREE.MeshStandardMaterial({ map: texL('palm.webp'), alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.9 });
function makePalm(p) {
  const g = new THREE.Group(); const h = 5.2, w = h * 595 / 1024;
  for (let k = 0; k < 3; k++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), palmMat); m.position.y = h / 2; m.rotation.y = k * Math.PI / 3; g.add(m); }
  g.position.set(p.x, 0, p.z); g.rotation.y = rnd(0, 6); return g;
}
function buildFacades(WH, tex = 'facade.webp', glowTex = 'facade_glow.webp', glowI = 2.2) {
  const PXM = 720 / HH, IW = 1344, IHt = 756;
  const pos = [], uv = [], nor = [], idx = [];
  const quad = (x0, z0, x1, z1, y0, y1, nx, nz, u0, u1, v0, v1) => {
    // keep the front face toward the hall, image not mirrored
    if ((x1 - x0) * nz - (z1 - z0) * nx < 0) { [x0, x1] = [x1, x0]; [z0, z1] = [z1, z0]; }
    const b = pos.length / 3;
    pos.push(x0, y0, z0, x1, y0, z1, x1, y1, z1, x0, y1, z0); uv.push(u0, v0, u1, v0, u1, v1, u0, v1);
    for (let i = 0; i < 4; i++) nor.push(nx, 0, nz);
    idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
  };
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    if (!isHall(c, r)) continue;
    for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nc = c + dc, nr = r + dr; if (isHall(nc, nr)) continue;
      const wall = at(nc, nr) === '#'; const y0 = wall ? 0 : WH;
      const ex = c * CELL + CELL / 2 + dc * (CELL / 2 - 0.01), ez = r * CELL + CELL / 2 + dr * (CELL / 2 - 0.01);
      const tx = -dr * CELL / 2, tz = dc * CELL / 2;
      const a = Math.floor(Math.random() * 5), u0 = (55 + 206 * a) / IW, u1 = (261 + 206 * a) / IW;
      const vb = 1 - 720 / IHt, v0 = vb + (y0 * PXM) / IHt;
      quad(ex - tx, ez - tz, ex + tx, ez + tz, y0, HH, -dc, -dr, u0, u1, v0, 1);
      if (!solid(c, r)) balcony.push({ p: new THREE.Vector3(ex - dc * 0.45, 5.2, ez - dr * 0.45), n: new THREE.Vector3(-dc, 0, -dr), c, r });
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); geo.setIndex(idx);
  const mat = new THREE.MeshStandardMaterial({ map: texL(tex), emissive: 0xffffff, emissiveMap: texL(glowTex), emissiveIntensity: glowI, roughness: 0.85 });
  level.add(new THREE.Mesh(geo, mat));
}
function makeCart(p) {
  const g = new THREE.Group(); const m = new THREE.MeshStandardMaterial({ color: 0xc8c8d0, metalness: .8, roughness: .3, wireframe: false });
  const basket = new THREE.Mesh(new THREE.BoxGeometry(1, .6, .6), new THREE.MeshStandardMaterial({ color: 0xc8c8d0, metalness: .8, roughness: .3, wireframe: true }));
  basket.position.y = .8; g.add(basket);
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, .7), m); handle.rotation.x = Math.PI / 2; handle.position.set(-.55, 1.05, 0); g.add(handle);
  for (const [x, z] of [[-.4, -.25], [.4, -.25], [-.4, .25], [.4, .25]]) { const w = new THREE.Mesh(new THREE.CylinderGeometry(.07, .07, .04), new THREE.MeshStandardMaterial({ color: 0x111111 })); w.rotation.x = Math.PI / 2; w.position.set(x, .07, z); g.add(w); const l = new THREE.Mesh(new THREE.CylinderGeometry(.02, .02, .45), m); l.position.set(x, .3, z); g.add(l); }
  g.position.set(p.x, 0, p.z); g.rotation.set(0, rnd(0, 6), rnd(-.1, .1)); if (Math.random() < .5) { g.rotation.z = 1.4; g.position.y = .3; }
  return g;
}
function makeEscalator(p) {
  const g = new THREE.Group();
  const steps = canvasTex(64, 256, (c, w, h) => { c.fillStyle = '#8b8d96'; c.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 8) { c.fillStyle = '#2a2a30'; c.fillRect(0, y, w, 2); } c.fillStyle = '#e8c547'; c.fillRect(0, 0, 4, h); c.fillRect(w - 4, 0, 4, h); }, [1, 3]);
  const ramp = new THREE.Mesh(new THREE.BoxGeometry(1.6, .3, 6), new THREE.MeshStandardMaterial({ map: steps, metalness: .7, roughness: .35 }));
  ramp.rotation.x = -0.6; ramp.position.set(0, 1.9, 0); g.add(ramp);
  for (const s of [-1, 1]) { const side = new THREE.Mesh(new THREE.BoxGeometry(.12, 1, 6.2), new THREE.MeshStandardMaterial({ color: 0x9fd3ff, transparent: true, opacity: .35 })); side.rotation.x = -0.6; side.position.set(s * .85, 2.4, 0); g.add(side); }
  g.position.set(p.x, 0, p.z); return g;
}
function makeMannequin(p, ch) {
  const g = new THREE.Group(); const m = new THREE.MeshStandardMaterial({ color: 0xe8e0d8, roughness: .5 });
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(.22, .9, 4, 8), new THREE.MeshStandardMaterial({ color: ch === 'F' ? 0xd98aa8 : 0x7bd0ff })); body.position.y = 1.05; g.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(.15, 12, 10), m); head.position.y = 1.75; g.add(head);
  g.position.set(p.x + rnd(-.8, .8), 0, p.z + rnd(-.8, .8));
  if (Math.random() < .5) { g.rotation.z = Math.PI / 2; g.position.y = .25; }
  return g;
}
function makeMedkit(p) {
  const g = new THREE.Group();
  const red = new THREE.MeshStandardMaterial({ color: 0xff1a1a, emissive: 0xaa0000, emissiveIntensity: .9, roughness: .35 });
  const white = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const h = new THREE.Mesh(new THREE.BoxGeometry(.6, .2, .12), red), v = new THREE.Mesh(new THREE.BoxGeometry(.2, .6, .12), red);
  const ho = new THREE.Mesh(new THREE.BoxGeometry(.68, .28, .09), white), vo = new THREE.Mesh(new THREE.BoxGeometry(.28, .68, .09), white);
  g.add(ho, vo, h, v);
  g.position.set(p.x, (p.y || 0) + 1.0, p.z); level.add(g);
  const l = new THREE.PointLight(0xff3030, 5, 5, 2); g.add(l);
  return { g, taken: false, p: p.clone() };
}

// ---------- hospital ----------
const levelFx = [];                    // per-level animated lights (pulse/flicker)
const bloodDecalTex = canvasTex(256, 256, (g, w, h) => {
  g.clearRect(0, 0, w, h); g.fillStyle = 'rgba(70,0,6,.92)';
  for (let i = 0; i < 26; i++) { g.beginPath(); g.ellipse(w / 2 + rnd(-60, 60), h / 2 + rnd(-45, 45), rnd(10, 46), rnd(8, 30), rnd(0, 3), 0, 7); g.fill(); }
  g.fillStyle = 'rgba(110,0,10,.9)'; for (let i = 0; i < 40; i++) { g.beginPath(); g.arc(w / 2 + rnd(-110, 110), h / 2 + rnd(-110, 110), rnd(1, 5), 0, 7); g.fill(); }
});
const dragTex = canvasTex(128, 512, (g, w, h) => {
  g.clearRect(0, 0, w, h); for (let k = 0; k < 5; k++) { g.strokeStyle = `rgba(80,0,8,${rnd(.4, .8)})`; g.lineWidth = rnd(6, 18); g.beginPath(); let x = w / 2 + rnd(-20, 20); g.moveTo(x, 0); for (let y = 0; y <= h; y += 32) { x += rnd(-6, 6); g.lineTo(x, y); } g.stroke(); }
});
const handMat = new THREE.MeshStandardMaterial({ transparent: true, depthWrite: false, roughness: .4, polygonOffset: true, polygonOffsetFactor: -1, map: canvasTex(128, 192, (g, w, h) => {
  g.clearRect(0, 0, w, h); g.fillStyle = 'rgba(90,0,8,.9)'; g.beginPath(); g.ellipse(64, 110, 22, 26, 0, 0, 7); g.fill();
  for (const [dx, L, a] of [[-24, 34, -.35], [-10, 46, -.1], [4, 48, .05], [18, 42, .2], [30, 26, .7]]) { g.save(); g.translate(64 + dx * .8, 96); g.rotate(a); g.fillRect(-5, -L, 10, L); g.restore(); }
  g.fillRect(58, 120, 10, 70); for (let i = 0; i < 4; i++) g.fillRect(40 + i * 14, 130, 5, rnd(20, 60));
}) });
const smearMat = new THREE.MeshStandardMaterial({ transparent: true, depthWrite: false, roughness: .4, polygonOffset: true, polygonOffsetFactor: -1, map: canvasTex(128, 192, (g, w, h) => {
  g.clearRect(0, 0, w, h); for (let k = 0; k < 4; k++) { g.strokeStyle = `rgba(85,0,8,${rnd(.5, .85)})`; g.lineWidth = rnd(8, 18); g.beginPath(); g.moveTo(30 + k * 18, 20); g.bezierCurveTo(20 + k * 22, 80, 50 + k * 10, 120, 40 + k * 16, 186); g.stroke(); }
}) });
function bloodDecal(p, size = 1.6, drag = false) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(drag ? 0.9 : size, drag ? rnd(3, 6) : size), new THREE.MeshStandardMaterial({ map: drag ? dragTex : bloodDecalTex, transparent: true, depthWrite: false, roughness: 0.15, metalness: 0.1, polygonOffset: true, polygonOffsetFactor: -1 }));
  m.rotation.x = -Math.PI / 2; m.rotation.z = rnd(0, 6.28); m.position.set(p.x, 0.012, p.z); level.add(m);
}
const ceilTiles = { map: canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = '#cfd3cf'; g.fillRect(0, 0, w, h);
  for (let i = 0; i <= 4; i++) { g.fillStyle = '#6d726f'; g.fillRect(i * 64 - 2, 0, 4, h); g.fillRect(0, i * 64 - 2, w, 4); }
  for (let k = 0; k < 30; k++) { g.fillStyle = `rgba(120,95,40,${rnd(.05, .2)})`; g.beginPath(); g.ellipse(rnd(0, w), rnd(0, h), rnd(5, 25), rnd(4, 18), 0, 0, 7); g.fill(); }
  g.fillStyle = '#0a0a0a'; g.fillRect(130, 2, 60, 60); g.fillRect(2, 194, 60, 60);         // missing tiles
  g.fillStyle = '#f4fbff'; g.fillRect(70, 132, 116, 52);                                // light panel
}, [1, 1]), glow: canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.fillStyle = '#dff6ff'; g.fillRect(70, 132, 116, 52); }, [1, 1]) };
const metal = new THREE.MeshStandardMaterial({ color: 0xa8b0b4, metalness: .8, roughness: .35 });
const darkMetal = new THREE.MeshStandardMaterial({ color: 0x3a3f44, metalness: .7, roughness: .5 });
const sheetMat = new THREE.MeshStandardMaterial({ color: 0xc9d6d8, roughness: .9 });
const bloodSheet = new THREE.MeshStandardMaterial({ map: bloodDecalTex, transparent: true, depthWrite: false, roughness: .6 });
function box(w, h, d, m, x, y, z, g) { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); g.add(o); return o; }
function makeBed(p) {
  const g = new THREE.Group();
  box(2.0, .08, .95, metal, 0, .55, 0, g); box(1.95, .18, .9, sheetMat, 0, .68, 0, g); box(.45, .12, .6, new THREE.MeshStandardMaterial({ color: 0xe8eeee, roughness: 1 }), -.7, .82, 0, g);
  box(.06, .7, .95, metal, -1.0, .75, 0, g); box(.06, .45, .95, metal, 1.0, .65, 0, g);
  for (const s of [-1, 1]) { box(1.1, .04, .03, metal, .1, .95, s * .48, g); for (const x of [-.85, .85]) { box(.04, .5, .04, metal, x, .3, s * .4, g); box(.08, .1, .08, darkMetal, x, .05, s * .4, g); } }
  if (Math.random() < .7) { const b = new THREE.Mesh(new THREE.PlaneGeometry(rnd(.6, 1.1), rnd(.5, .8)), bloodSheet); b.rotation.x = -Math.PI / 2; b.position.set(rnd(-.4, .5), .78, rnd(-.15, .15)); g.add(b); }
  if (Math.random() < .5) { const pole = new THREE.Group(); box(.03, 1.9, .03, metal, 0, .95, 0, pole); box(.18, .26, .06, new THREE.MeshStandardMaterial({ color: 0xd8eef0, transparent: true, opacity: .7 }), 0, 1.75, 0, pole); pole.position.set(-.8, 0, .65); g.add(pole); }
  g.position.set(p.x, 0, p.z); g.rotation.y = (Math.random() < .5 ? 0 : Math.PI / 2) + rnd(-.25, .25);
  if (Math.random() < .18) { g.rotation.x = Math.PI / 2 * .95; g.position.y = .5; }
  return g;
}
function makeCurtain(p, rotY) {
  const g = new THREE.Group(); const cm = new THREE.MeshStandardMaterial({ color: 0x7fb3b0, roughness: 1, side: THREE.DoubleSide });
  const geo = new THREE.PlaneGeometry(2.4, 2.1, 24, 1); const pos = geo.attributes.position; for (let i = 0; i < pos.count; i++) pos.setZ(i, Math.sin(pos.getX(i) * 9) * .07); geo.computeVertexNormals();
  const c = new THREE.Mesh(geo, cm); c.position.y = 1.25; g.add(c); box(2.6, .03, .03, metal, 0, 2.32, 0, g);
  g.position.set(p.x, 0, p.z); g.rotation.y = rotY; return g;
}
function makeORTable(p) {
  const g = new THREE.Group(); const teal = new THREE.MeshStandardMaterial({ color: 0x2f6f6a, roughness: .6 });
  box(.5, .8, .5, darkMetal, 0, .4, 0, g); box(2.0, .12, .7, teal, 0, .86, 0, g);
  const b = new THREE.Mesh(new THREE.PlaneGeometry(1.2, .7), bloodSheet); b.rotation.x = -Math.PI / 2; b.position.set(.2, .93, 0); g.add(b);
  const arm = new THREE.Group(); box(.06, 1.4, .06, metal, 0, 3.3, 0, arm);
  const lamp = new THREE.Mesh(new THREE.CylinderGeometry(.55, .4, .18, 24), new THREE.MeshStandardMaterial({ color: 0xdfe6e8, emissive: 0xeaffff, emissiveIntensity: 1.6 })); lamp.position.y = 2.55; arm.add(lamp); g.add(arm);
  const sp = new THREE.SpotLight(0xe8fbff, 26, 8, 0.6, 0.5, 1.4); sp.position.set(0, 2.45, 0); sp.target.position.set(0, 0, 0); g.add(sp, sp.target); levelFx.push({ l: sp, base: 26, kind: 'flicker' });
  const cart = new THREE.Group(); box(.6, .9, .45, metal, 0, .45, 0, cart); box(.5, .32, .06, darkMetal, 0, 1.25, 0, cart);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(.44, .26), new THREE.MeshBasicMaterial({ map: canvasTex(128, 64, (c, w, h) => { c.fillStyle = '#021006'; c.fillRect(0, 0, w, h); c.strokeStyle = '#3cff7a'; c.lineWidth = 2; c.beginPath(); for (let x = 0; x < w; x++) c.lineTo(x, h / 2 + (x % 32 === 10 ? -20 : x % 32 === 12 ? 14 : 0)); c.stroke(); }) })); scr.position.set(0, 1.25, .035); cart.add(scr);
  cart.position.set(1.4, 0, -.6); g.add(cart);
  g.position.set(p.x, 0, p.z); return g;
}
function makeStretcher(p) {
  const g = new THREE.Group(); box(1.9, .06, .6, metal, 0, .8, 0, g); box(1.85, .1, .55, sheetMat, 0, .87, 0, g);
  for (const x of [-.8, .8]) for (const z of [-.25, .25]) { box(.04, .76, .04, metal, x, .4, z, g); box(.1, .1, .05, darkMetal, x, .05, z, g); }
  if (Math.random() < .6) { const bag = new THREE.Mesh(new THREE.CapsuleGeometry(.22, 1.2, 4, 10), new THREE.MeshStandardMaterial({ color: 0x15171a, roughness: .35, metalness: .2 })); bag.rotation.z = Math.PI / 2; bag.position.y = 1.08; g.add(bag); }
  g.position.set(p.x, 0, p.z); g.rotation.y = rnd(0, 6); return g;
}
function makeWheelchair(p) {
  const g = new THREE.Group(); const seat = new THREE.MeshStandardMaterial({ color: 0x1d2a3a, roughness: .8 });
  box(.5, .06, .5, seat, 0, .5, 0, g); box(.5, .5, .05, seat, 0, .78, -.25, g);
  for (const s of [-1, 1]) { const w = new THREE.Mesh(new THREE.TorusGeometry(.3, .025, 8, 24), darkMetal); w.rotation.y = Math.PI / 2; w.position.set(s * .3, .3, -.05); g.add(w); box(.03, .5, .03, metal, s * .26, .75, -.27, g); }
  g.position.set(p.x + rnd(-.8, .8), 0, p.z + rnd(-.8, .8)); g.rotation.y = rnd(0, 6);
  if (Math.random() < .4) { g.rotation.z = Math.PI / 2; g.position.y = .3; }
  return g;
}
function makeChairs(p, rotY) {
  const g = new THREE.Group(); const blue = new THREE.MeshStandardMaterial({ color: 0x2b5c8a, roughness: .6 });
  box(2.6, .05, .08, darkMetal, 0, .4, 0, g);
  for (let i = 0; i < 4; i++) { const x = -0.96 + i * .64; if (Math.random() < .15) continue; box(.52, .06, .48, blue, x, .46, 0, g); box(.52, .5, .05, blue, x, .74, -.24, g); }
  for (const x of [-1.1, 1.1]) box(.05, .4, .4, darkMetal, x, .2, 0, g);
  g.position.set(p.x, 0, p.z); g.rotation.y = rotY; return g;
}
function makeReception(p) {
  const g = new THREE.Group(); const wood = new THREE.MeshStandardMaterial({ color: 0xd9dcd8, roughness: .5 }), top = new THREE.MeshStandardMaterial({ color: 0x2c6e8f, roughness: .3, metalness: .2 });
  box(2.8, 1.1, .7, wood, 0, .55, 0, g); box(3.0, .06, .9, top, 0, 1.13, 0, g); box(2.8, .18, .05, top, 0, .9, .36, g);
  for (const x of [-.8, .6]) { box(.45, .3, .04, darkMetal, x, 1.35, -.15, g); const s = new THREE.Mesh(new THREE.PlaneGeometry(.4, .25), new THREE.MeshBasicMaterial({ color: Math.random() < .5 ? 0x1a3a4a : 0x050505 })); s.position.set(x, 1.35, -.128); s.rotation.y = Math.PI; g.add(s); }
  const lab = new THREE.Mesh(new THREE.PlaneGeometry(2.2, .5), new THREE.MeshBasicMaterial({ map: canvasTex(512, 128, (c, w, h) => { c.fillStyle = '#0d2a35'; c.fillRect(0, 0, w, h); c.font = '900 70px Cairo, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.direction = 'rtl'; c.shadowColor = '#5ad1ff'; c.shadowBlur = 16; c.fillStyle = '#9fe6ff'; c.fillText('الاستقبال', w / 2, h / 2 + 4); }) }));
  lab.position.set(0, .62, .356); g.add(lab);
  const back = lab.clone(); back.position.z = -.356; back.rotation.y = Math.PI; g.add(back);
  g.position.set(p.x, 0, p.z); return g;
}
function makeMedShelf(p) {
  const g = new THREE.Group(); const w = new THREE.MeshStandardMaterial({ color: 0xe4e8ea, roughness: .6 });
  box(2.4, 2.1, .5, w, 0, 1.05, 0, g);
  for (let k = 0; k < 16; k++) { const b = new THREE.Mesh(new THREE.BoxGeometry(rnd(.12, .25), rnd(.12, .22), .2), new THREE.MeshStandardMaterial({ color: [0xffffff, 0x3a8fd8, 0xe94b4b, 0x5fc98a][k % 4], roughness: .5 })); b.position.set(rnd(-1.05, 1.05), [0.45, 1.05, 1.65][k % 3], .28); g.add(b); }
  g.position.set(p.x, 0, p.z); g.rotation.y = rnd(-.1, .1); return g;
}
const deadPalm = new THREE.MeshStandardMaterial({ map: texL('palm.webp'), alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.95, color: 0x8a7a4a });
function makePlant(p) {
  const g = new THREE.Group(); const pot = new THREE.Mesh(new THREE.CylinderGeometry(.45, .35, .7, 16), new THREE.MeshStandardMaterial({ color: 0xd8d8d2, roughness: .7 })); pot.position.y = .35; g.add(pot);
  const h = 2.6, w = h * 595 / 1024; for (let k = 0; k < 3; k++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), deadPalm); m.position.y = .6 + h / 2; m.rotation.y = k * Math.PI / 3; g.add(m); }
  g.position.set(p.x, 0, p.z); g.rotation.y = rnd(0, 6); if (Math.random() < .3) { g.rotation.z = 1.3; g.position.y = .4; } return g;
}
function fluoro(p, y, col = 0xd8f2ff, I = 11) {
  const l = new THREE.PointLight(col, I, 13, 1.5); l.position.set(p.x, y - .2, p.z); level.add(l);
  const t = new THREE.Mesh(new THREE.BoxGeometry(1.3, .05, .3), new THREE.MeshBasicMaterial({ color: col })); t.position.set(p.x, y, p.z); level.add(t);
  levelFx.push({ l, t, base: I, kind: Math.random() < .35 ? 'flicker' : 'steady' });
}
// ---- facade crops from h_facade.webp (2576x1449 source): six bays between pillar centres ----
const BAYX = [22, 432, 862, 1289, 1715, 2141, 2558].map(x => x / 2576);
const FV = { g0: 1 - 1400 / 1449, g1: 1 - 665 / 1449, u0: 1 - 560 / 1449, u1: 1 - 65 / 1449 };
const WH2 = 4.2;                       // upper storey wall height
const doors = [];
const doorLeafMat = new THREE.MeshStandardMaterial({ map: canvasTex(128, 256, (g, w, h) => {
  g.fillStyle = '#8d979b'; g.fillRect(0, 0, w, h); g.fillStyle = '#6f797d'; g.fillRect(6, 6, w - 12, h - 12); g.fillStyle = '#0d1214'; g.fillRect(40, 40, 48, 60);
  g.fillStyle = '#c9d0d2'; g.fillRect(96, 130, 18, 6); g.fillStyle = 'rgba(90,0,8,.8)'; for (let i = 0; i < 5; i++) g.fillRect(rnd(10, 110), rnd(120, 220), rnd(4, 9), rnd(20, 70));
}), roughness: .6, metalness: .4 });
function buildHospital() {
  CF = 0;
  const facT = texL('h_facade.webp'), facG = texL('h_facade_glow.webp');
  const facMat = new THREE.MeshStandardMaterial({ map: facT, emissive: 0xffffff, emissiveMap: facG, emissiveIntensity: 1.25, roughness: 0.8 });
  const wallMat = new THREE.MeshStandardMaterial({ map: texL('h_wall.webp'), roughness: 0.85 });
  const ceilMat = new THREE.MeshStandardMaterial({ map: ceilTiles.map, emissive: 0xffffff, emissiveMap: ceilTiles.glow, emissiveIntensity: 1.3, roughness: 1, side: THREE.DoubleSide });
  const concrete = new THREE.MeshStandardMaterial({ color: 0x9ea3a2, roughness: .9 });
  const isRing = (c, r, f) => (f ? at2(c, r) : at(c, r)) === '.' || ((f ? at2(c, r) : at(c, r)) === 'M' && (c === 4 || c === 14 || r === 4 || r === 13)) || (!f && 'MZ@'.includes(at(c, r)) && (c === 4 || c === 14 || r === 4 || r === 13));
  const isAtrium = (c, r) => c >= 5 && c <= 13 && r >= 5 && r <= 12;
  const ringish = (c, r, f) => c >= 4 && c <= 14 && r >= 4 && r <= 13 && !isAtrium(c, r) && !wallF(c, r, f) && (f ? at2(c, r) : at(c, r)) !== 'D';
  // ---- floors (ground + upper slab) ----
  const fg = new THREE.PlaneGeometry(CELL, CELL); fg.rotateX(-Math.PI / 2);
  const floors = {};
  for (const f of [0, 1]) for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const ch = f ? at2(c, r) : at(c, r); if (ch === '#' || ch === ' ' || ch === '/') continue;
    let k = 'HH'; if (!ringish(c, r, f) && !isAtrium(c, r)) { k = '.'; for (const [dc, dr] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = f ? at2(c + dc, r + dr) : at(c + dc, r + dr); if (hospFloor[x]) { k = x; break; } } }
    if (ch === 'D') k = 'HH';
    (floors[k + f] ||= { k, f, cells: [] }).cells.push([c, r]);
  }
  for (const key in floors) { const { k, f, cells } = floors[key];
    const m = new THREE.InstancedMesh(fg, new THREE.MeshStandardMaterial({ map: hospFloor[k] || hospFloor['.'], roughness: k === 'HH' ? 0.3 : 0.55, metalness: k === 'HH' ? 0.08 : 0.02 }), cells.length);
    cells.forEach(([c, r], i) => m.setMatrixAt(i, new THREE.Matrix4().makeTranslation(c * CELL + CELL / 2, f * FL + 0.005, r * CELL + CELL / 2))); level.add(m); }
  // ---- ceilings: under the slab (ground), under the roof (upper) ----
  const cg = new THREE.PlaneGeometry(CELL, CELL); cg.rotateX(Math.PI / 2);
  const ceil = [];
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    if (at(c, r) !== '#' && !isAtrium(c, r)) ceil.push([c, r, FL - 0.3]);
    if (at2(c, r) !== '#' && at2(c, r) !== ' ' && at2(c, r) !== '/') ceil.push([c, r, FL + WH2]);
  }
  const cm = new THREE.InstancedMesh(cg, ceilMat, ceil.length); ceil.forEach(([c, r, y], i) => cm.setMatrixAt(i, new THREE.Matrix4().makeTranslation(c * CELL + CELL / 2, y, r * CELL + CELL / 2))); level.add(cm);
  // ---- walls (both storeys); door cells get jambs + lintel so the doorway is a real opening ----
  const wallBoxes = [];
  for (const f of [0, 1]) for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const ch = f ? at2(c, r) : at(c, r); const y0 = f ? FL - 0.3 : 0, hgt = f ? WH2 + 0.3 : FL;
    if (ch === '#') wallBoxes.push([c * CELL + CELL / 2, y0 + hgt / 2, r * CELL + CELL / 2, CELL, hgt, CELL]);
    if (ch === 'D') { const alongX = ringish(c, r + 1, f) || ringish(c, r - 1, f); const ox = alongX ? 1 : 0, oz = alongX ? 0 : 1; const cx = c * CELL + CELL / 2, cz = r * CELL + CELL / 2, top = (f ? WH2 : FL) - 2.1;
      for (const s of [-1, 1]) wallBoxes.push([cx + ox * s * 1.125, y0 + hgt / 2, cz + oz * s * 1.125, alongX ? 0.75 : CELL, hgt, alongX ? CELL : 0.75]);
      wallBoxes.push([cx, y0 + 2.1 + (f ? 0.3 : 0) + top / 2, cz, alongX ? 1.5 : CELL, top, alongX ? CELL : 1.5]);
    }
  }
  const bg = new THREE.BoxGeometry(1, 1, 1); const wm = new THREE.InstancedMesh(bg, wallMat, wallBoxes.length);
  wallBoxes.forEach(([x, y, z, sx, sy, sz], i) => wm.setMatrixAt(i, new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion(), new THREE.Vector3(sx, sy, sz)))); level.add(wm);
  // ---- room fronts facing the ring: photo facade crops ----
  const pos = [], uv = [], nor = [], idx = [];
  const quad = (ax, az, bx, bz, y0, y1, nx, nz, u0, u1, v0, v1) => {
    if ((bx - ax) * nz - (bz - az) * nx < 0) { [ax, bx] = [bx, ax]; [az, bz] = [bz, az]; }
    const b = pos.length / 3; pos.push(ax, y0, az, bx, y0, bz, bx, y1, bz, ax, y1, az); uv.push(u0, v0, u1, v0, u1, v1, u0, v1);
    for (let i = 0; i < 4; i++) nor.push(nx, 0, nz); idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
  };
  for (const f of [0, 1]) for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const ch = f ? at2(c, r) : at(c, r); if (ch !== '#' && ch !== 'D') continue;
    for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      if (!ringish(c + dc, r + dr, f)) continue;
      const ex = c * CELL + CELL / 2 + dc * (CELL / 2 + 0.012), ez = r * CELL + CELL / 2 + dr * (CELL / 2 + 0.012);
      const tx = -dr, tz = dc; const a = Math.floor(Math.random() * 6), U0 = BAYX[a], U1 = BAYX[a + 1];
      const Y0 = f ? FL : 0, Hh = f ? WH2 : FL, V0 = f ? FV.u0 : FV.g0, V1 = f ? FV.u1 : FV.g1;
      const part = (t0, t1, h0, h1) => quad(ex + tx * (t0 - 1.5), ez + tz * (t0 - 1.5), ex + tx * (t1 - 1.5), ez + tz * (t1 - 1.5), Y0 + h0, Y0 + h1, dc, dr, U0 + (U1 - U0) * t0 / 3, U0 + (U1 - U0) * t1 / 3, V0 + (V1 - V0) * h0 / Hh, V0 + (V1 - V0) * h1 / Hh);
      if (ch === '#') { part(0, 3, 0, Hh); continue; }
      part(0, .75, 0, Hh); part(2.25, 3, 0, Hh); part(.75, 2.25, 2.1, Hh);
      // the door leaf: the photo's own double door on the ground floor, a steel door upstairs
      const leaf = new THREE.Group();
      const lm = f ? doorLeafMat : facMat; const lg = new THREE.PlaneGeometry(1.5, 2.1);
      if (!f) { const u = lg.attributes.uv; for (let i = 0; i < u.count; i++) { u.setXY(i, U0 + (U1 - U0) * (0.75 + u.getX(i) * 1.5) / 3, V0 + (V1 - V0) * (u.getY(i) * 2.1) / Hh); } }
      const front = new THREE.Mesh(lg, lm); front.position.z = 0.03; leaf.add(front);
      const back = new THREE.Mesh(new THREE.BoxGeometry(1.5, 2.1, 0.05), darkMetal); leaf.add(back);
      const home = new THREE.Vector3(ex - dc * 0.04, Y0 + 1.05, ez - dr * 0.04); leaf.position.copy(home); leaf.rotation.y = Math.atan2(dc, dr); level.add(leaf);
      const d = { c, r, f, n: new THREE.Vector3(dc, 0, dr), leaf, home, rotY: leaf.rotation.y, open: false, v: new THREE.Vector3(), w: new THREE.Vector3(), flying: false };
      doors.push(d); doorState.set(f + ',' + c + ',' + r, d);
    }
  }
  const fgeo = new THREE.BufferGeometry(); fgeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); fgeo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); fgeo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); fgeo.setIndex(idx);
  level.add(new THREE.Mesh(fgeo, facMat));
  // ---- atrium edge: slab fascia, glass balustrade, roof fascia, columns ----
  const glassM = new THREE.MeshStandardMaterial({ color: 0xcfeee8, transparent: true, opacity: 0.28, roughness: 0.1, metalness: 0.3, depthWrite: false, side: THREE.DoubleSide });
  const rail = new THREE.MeshStandardMaterial({ color: 0xc8cdd0, metalness: .85, roughness: .25 });
  for (let r = 5; r <= 12; r++) for (let c = 5; c <= 13; c++) {
    for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nc = c + dc, nr = r + dr; if (isAtrium(nc, nr)) continue;          // edge between atrium cell (c,r) and ring cell
      const ex = c * CELL + CELL / 2 + dc * CELL / 2, ez = r * CELL + CELL / 2 + dr * CELL / 2; const alongX = dr !== 0;
      const sx = alongX ? CELL : .3, sz = alongX ? .3 : CELL;
      box(sx, .45, sz, concrete, ex, FL - .2, ez, level);                         // slab edge
      box(sx, HH - FL - WH2, sz, concrete, ex, FL + WH2 + (HH - FL - WH2) / 2, ez, level); // roof fascia
      if (isStair(c, r)) continue;                                               // the stairs land here
      box(alongX ? CELL : .03, 1.0, alongX ? .03 : CELL, glassM, ex, FL + .55, ez, level);
      box(alongX ? CELL : .06, .06, alongX ? .06 : CELL, rail, ex, FL + 1.08, ez, level);
      for (const s of [-1, 0, 1]) box(.05, 1.05, .05, rail, ex + (alongX ? s * 1.5 : 0), FL + .53, ez + (alongX ? 0 : s * 1.5), level);
      balcony.push({ p: new THREE.Vector3(ex - dc * 0.45, FL, ez - dr * 0.45), n: new THREE.Vector3(-dc, 0, -dr), c: nc, r: nr, hy: FL + .55, hw: 1.5, hh: 1.0 });
    }
  }
  for (let c = 5; c <= 14; c += 3) for (const r of [5, 13]) { const col = new THREE.Mesh(new THREE.CylinderGeometry(.28, .28, FL + WH2, 14), concrete); col.position.set(c * CELL, (FL + WH2) / 2, r * CELL); level.add(col); }
  for (let r = 8; r <= 10; r += 2) for (const c of [5, 14]) { const col = new THREE.Mesh(new THREE.CylinderGeometry(.28, .28, FL + WH2, 14), concrete); col.position.set(c * CELL, (FL + WH2) / 2, r * CELL); level.add(col); }
  // ---- staircases ----
  buildStairs();
  const stepM = new THREE.MeshStandardMaterial({ map: hospFloor.HH, roughness: .5 });
  for (const s of STAIRS) {
    const n = 15, L = s.zt - s.zb, x = s.c * CELL + CELL / 2;
    for (let i = 0; i < n; i++) { const h = FL * (i + 1) / n; const z = s.zb + L * (i + .5) / n; box(2.6, h, Math.abs(L) / n + .01, stepM, x, h / 2, z, level); }
    for (const sd of [-1, 1]) { const g = new THREE.Mesh(new THREE.BoxGeometry(.06, .06, Math.hypot(L, FL)), rail); g.position.set(x + sd * 1.3, FL / 2 + 1.0, (s.zb + s.zt) / 2); g.rotation.x = Math.atan2(FL, L) * (L > 0 ? -1 : 1) * -1; g.rotation.x = -Math.atan2(FL, L); level.add(g);
      const gl = new THREE.Mesh(new THREE.BoxGeometry(.03, .9, Math.hypot(L, FL)), glassM); gl.position.set(x + sd * 1.3, FL / 2 + .5, (s.zb + s.zt) / 2); gl.rotation.x = -Math.atan2(FL, L); level.add(gl); }
  }
  // ---- skylight over the atrium ----
  const skyT = texL('h_ceiling.webp', [3, 3]);
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(COLS * CELL, ROWS * CELL), new THREE.MeshStandardMaterial({ map: skyT, emissive: 0xffffff, emissiveMap: skyT, emissiveIntensity: 0.6, roughness: 0.6, metalness: 0.3 }));
  sky.rotation.x = Math.PI / 2; sky.position.set(COLS * CELL / 2, HH, ROWS * CELL / 2); level.add(sky);
  const moon = new THREE.DirectionalLight(0xbfe4f0, 1.1); moon.position.set(COLS * CELL / 2 + 8, 40, ROWS * CELL / 2 - 6); moon.target.position.set(COLS * CELL / 2, 0, ROWS * CELL / 2); level.add(moon, moon.target);
  const shaftMat = new THREE.MeshBasicMaterial({ color: 0x9fe0ff, transparent: true, opacity: 0.05, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  for (const [c, r] of [[8, 7], [11, 10], [7, 11]]) { const sh = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 2.0, HH, 16, 1, true), shaftMat); const p = centerOf(c, r); sh.position.set(p.x, HH / 2, p.z); sh.rotation.z = 0.12; level.add(sh); }
  // ---- props on both floors ----
  for (const f of [0, 1]) for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const ch = f ? at2(c, r) : at(c, r), p = centerOf(c, r); p.y = f * FL; let o = null;
    if (ch === 'b') { o = makeBed(p); if (Math.random() < .6) { const cu = makeCurtain(p.clone().add(new THREE.Vector3(0, 0, 1.35)), 0); cu.position.y += f * FL; level.add(cu); } }
    if (ch === 'o') o = makeORTable(p); if (ch === 'S') o = makeStretcher(p); if (ch === 'K') o = makeReception(p); if (ch === 'R') o = makeMedShelf(p);
    if (ch === 'L') o = makePlant(p); if (ch === 'Q') o = makeChairs(p, Math.random() < .5 ? 0 : Math.PI);
    if (o) { o.position.y += f * FL; level.add(o); }
    if (ch === 'M') medkits.push(makeMedkit(p));
    if (ch === 'Z') spawns.push(p);
    if (ch === '@' && !f) player.pos.set(p.x, 0, p.z);
    if ('WIOYXN'.includes(ch) && Math.random() < .08) { const w = makeWheelchair(p); w.position.y += f * FL; level.add(w); }
  }
  // ---- blood, hand prints, paper ----
  const free = f => { for (let k = 0; k < 50; k++) { const c = 1 + Math.floor(Math.random() * (COLS - 2)), r = 1 + Math.floor(Math.random() * (ROWS - 2)); if (!solidF(c, r, f) && !isStair(c, r)) { const p = centerOf(c, r); p.y = f * FL; return p; } } return null; };
  for (let k = 0; k < 30; k++) { const f = k % 3 === 0 ? 1 : 0; const p = free(f); if (!p) continue; p.x += rnd(-1, 1); p.z += rnd(-1, 1); bloodDecal(p, rnd(1, 2.2), k % 4 === 0); }
  for (let k = 0; k < 18; k++) { const f = k % 2; const c = 1 + Math.floor(Math.random() * (COLS - 2)), r = 1 + Math.floor(Math.random() * (ROWS - 2)); if (!wallF(c, r, f)) continue;
    for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { if (solidF(c + dc, r + dr, f) || ringish(c + dc, r + dr, f)) continue; const m = new THREE.Mesh(new THREE.PlaneGeometry(rnd(.5, .9), rnd(.7, 1.3)), Math.random() < .5 ? handMat : smearMat); m.position.set(c * CELL + CELL / 2 + dc * (CELL / 2 + .015), f * FL + rnd(1.1, 2.2), r * CELL + CELL / 2 + dr * (CELL / 2 + .015)); m.rotation.y = Math.atan2(dc, dr); m.rotation.z = rnd(-.3, .3); level.add(m); break; } }
  const paper = new THREE.MeshStandardMaterial({ color: 0xe8e6dc, roughness: 1, side: THREE.DoubleSide });
  for (let k = 0; k < 50; k++) { const p = free(k % 2); if (!p) continue; const m = new THREE.Mesh(new THREE.PlaneGeometry(.21, .3), paper); m.rotation.set(-Math.PI / 2, 0, rnd(0, 6)); m.position.set(p.x + rnd(-1.3, 1.3), p.y + .015, p.z + rnd(-1.3, 1.3)); level.add(m); }
  for (let k = 0; k < 3; k++) { const p = free(0); if (p && isAtrium(...cellOf(p.x, p.z))) level.add(makeWheelchair(p)); }
  // ---- light: bright cold fluorescents on both floors, red emergency beacons ----
  for (const [c, r] of [[4, 4], [14, 4], [4, 13], [14, 13], [9, 4], [9, 13], [4, 9], [14, 9]]) fluoro(centerOf(c, r), FL - .35, 0xe4f6ff, 16);
  for (const [c, r] of [[9, 4], [9, 13], [4, 8], [14, 9]]) fluoro(centerOf(c, r), FL + WH2 - .05, 0xe4f6ff, 14);
  { const l = new THREE.PointLight(0xdff3ff, 30, 26, 1.2); l.position.set(9 * CELL + 1.5, 8.5, 8.5 * CELL); level.add(l); levelFx.push({ l, base: 30, kind: 'steady' }); }
  for (const [c, r, f] of [[9, 8, 0], [5, 9, 1], [13, 8, 1]]) { const p = centerOf(c, r); const l = new THREE.PointLight(0xff1a1a, 0, 13, 1.3); l.position.set(p.x, f * FL + 3.4, p.z); level.add(l); const bulb = new THREE.Mesh(new THREE.SphereGeometry(.13, 10, 8), new THREE.MeshBasicMaterial({ color: 0xff2020 })); bulb.position.copy(l.position).setY(f * FL + 3.9); level.add(bulb); levelFx.push({ l, base: 14, kind: 'pulse', ph: rnd(0, 6) }); }
  // hanging sign over the atrium
  const hs = canvasTex(1024, 192, (g, w, h) => { g.fillStyle = '#071318'; g.fillRect(0, 0, w, h); g.strokeStyle = '#5ad1ff'; g.lineWidth = 8; g.strokeRect(8, 8, w - 16, h - 16); g.font = '900 104px Cairo, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = 'rtl'; g.shadowColor = '#5ad1ff'; g.shadowBlur = 24; g.fillStyle = '#bff0ff'; g.fillText('المستشفى العام ✚', w / 2, h / 2 + 6); });
  for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(7, 1.3), new THREE.MeshBasicMaterial({ map: hs })); m.position.set(9 * CELL + 1.5, 7.6, 8.5 * CELL + s * .02); m.rotation.y = s > 0 ? 0 : Math.PI; level.add(m); }
}
// ================= OFFICE TOWER: three storeys around an open atrium =================
const carpetTex = (a, b) => canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = a; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 2600; i++) { g.fillStyle = Math.random() < .5 ? b : 'rgba(0,0,0,.18)'; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
  g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 2; for (let k = 0; k <= 4; k++) { g.beginPath(); g.moveTo(k * w / 4, 0); g.lineTo(k * w / 4, h); g.stroke(); g.beginPath(); g.moveTo(0, k * h / 4); g.lineTo(w, k * h / 4); g.stroke(); }
  g.fillStyle = 'rgba(70,0,6,.55)'; for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(rnd(20, w - 20), rnd(20, h - 20), rnd(4, 14), 0, 7); g.fill(); }
}, [1, 1]);
const officeWallTex = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#c9c6bd'; g.fillRect(0, 0, w, h); for (let i = 0; i < 1500; i++) { g.fillStyle = `rgba(${Math.random() < .5 ? '255,255,255' : '60,55,45'},.06)`; g.fillRect(Math.random() * w, Math.random() * h, 3, 3); } g.fillStyle = '#5a5650'; g.fillRect(0, h - 14, w, 14); });
function makeDesk(p, f) {
  const g = new THREE.Group();
  const top = new THREE.MeshStandardMaterial({ color: f === 2 ? 0x9a948a : 0xd9d4c8, roughness: .55 }), leg = darkMetal;
  const pane = new THREE.MeshStandardMaterial({ color: 0x5d6b78, roughness: .9 });
  const scr = [0x0a1a24, 0x05080a, 0x15324a];
  for (const s of [-1, 1]) {
    box(2.6, .05, .8, top, 0, .75, s * .45, g);
    for (const x of [-1.2, 1.2]) box(.05, .75, .7, leg, x, .375, s * .45, g);
    if (f === 2 && Math.random() < .5) continue;
    box(.55, .34, .03, darkMetal, rnd(-.6, .6), 1.0, s * .62, g);
    const m = g.children[g.children.length - 1]; const sc = new THREE.Mesh(new THREE.PlaneGeometry(.5, .3), new THREE.MeshBasicMaterial({ color: scr[Math.floor(Math.random() * 3)] })); sc.position.copy(m.position); sc.position.z -= s * .02; sc.rotation.y = s > 0 ? Math.PI : 0; g.add(sc);
    const ch = new THREE.Group(); box(.5, .07, .5, darkMetal, 0, .48, 0, ch); box(.5, .55, .06, darkMetal, 0, .8, s * .25, ch); box(.06, .45, .06, darkMetal, 0, .22, 0, ch);
    ch.position.set(rnd(-.7, .7), 0, s * 1.15); ch.rotation.y = rnd(-.6, .6); if (Math.random() < .25) { ch.rotation.z = 1.4; ch.position.y = .3; } g.add(ch);
  }
  box(2.6, .45, .04, pane, 0, 1.0, 0, g);
  g.position.set(p.x, 0, p.z); g.rotation.y = Math.random() < .5 ? 0 : Math.PI / 2; return g;
}
function makeMeetingTable(p) {
  const g = new THREE.Group(); const wood = new THREE.MeshStandardMaterial({ color: 0x4a2f1f, roughness: .4 }); const lthr = new THREE.MeshStandardMaterial({ color: 0x151515, roughness: .5 });
  box(2.4, .08, 1.2, wood, 0, .76, 0, g); box(.3, .72, .8, darkMetal, -.7, .36, 0, g); box(.3, .72, .8, darkMetal, .7, .36, 0, g);
  for (let i = 0; i < 6; i++) { const x = -.8 + (i % 3) * .8, s = i < 3 ? 1 : -1; if (Math.random() < .2) continue; const ch = new THREE.Group(); box(.5, .1, .5, lthr, 0, .5, 0, ch); box(.5, .65, .08, lthr, 0, .85, s * .25, ch); box(.06, .45, .06, darkMetal, 0, .23, 0, ch); ch.position.set(x, 0, s * .95); ch.rotation.y = rnd(-.4, .4); g.add(ch); }
  g.position.set(p.x, 0, p.z); return g;
}
function buildOffice() {
  CF = 0; const NF = 3, TOP = NF * FL;
  const skyT = texL('o_skyline.webp'); skyT.wrapS = THREE.RepeatWrapping;
  const blockM = new THREE.MeshStandardMaterial({ map: texL('o_block.webp', [1, 1.5]), roughness: .95 });
  const metalM = new THREE.MeshStandardMaterial({ map: texL('o_metal.webp', [1, 1]), roughness: .7, metalness: .3, side: THREE.DoubleSide });
  const concM = new THREE.MeshStandardMaterial({ map: texL('o_concrete.webp', [1, 1]), color: 0x8c8a84, roughness: .9 });
  const wallM = new THREE.MeshStandardMaterial({ map: officeWallTex, roughness: .85 });
  const concrete = new THREE.MeshStandardMaterial({ color: 0x8d9190, roughness: .9 });
  const ceilMat = new THREE.MeshStandardMaterial({ map: ceilTiles.map, emissive: 0xffffff, emissiveMap: ceilTiles.glow, emissiveIntensity: 1.1, roughness: 1, side: THREE.DoubleSide });
  const glassM = new THREE.MeshStandardMaterial({ color: 0xbfe6ff, transparent: true, opacity: 0.22, roughness: 0.05, metalness: 0.4, depthWrite: false, side: THREE.DoubleSide });
  const alu = new THREE.MeshStandardMaterial({ color: 0xb9bec2, metalness: .85, roughness: .3 });
  const floorMats = { '.': [carpetTex('#3a4350', '#48525f'), carpetTex('#4a3f3a', '#594d47')], A: texL('marble.webp', [1, 1]) };
  const isVoid = (c, r) => c >= 6 && c <= 12 && r >= 6 && r <= 11;
  const open = (c, r, f) => { const ch = mapAt(c, r, f); return ch !== '#' && ch !== ' ' && ch !== '/'; };
  // ---- floors ----
  const fg = new THREE.PlaneGeometry(CELL, CELL); fg.rotateX(-Math.PI / 2);
  const groups = {};
  for (let f = 0; f < NF; f++) for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    if (!open(c, r, f)) continue; const ch = mapAt(c, r, f);
    let k = f === 2 ? 'C' : ch === 'A' || (f === 0 && isVoid(c, r)) ? 'A' : 'K' + (c + r * 3) % 2 * 0;
    if (f < 2 && k !== 'A') { const room = (r <= 2 && (c >= 14 || c <= 4)) || (r >= 15 && (c <= 4 || c >= 14)); k = room ? 'R' : 'P'; }
    (groups[k + f] ||= { k, f, cells: [] }).cells.push([c, r]);
  }
  for (const key in groups) { const { k, f, cells } = groups[key];
    const map = k === 'C' ? null : k === 'A' ? floorMats.A : floorMats['.'][k === 'R' ? 1 : 0];
    const mat = k === 'C' ? concM : new THREE.MeshStandardMaterial({ map, roughness: k === 'A' ? .25 : .95, metalness: k === 'A' ? .1 : 0 });
    const m = new THREE.InstancedMesh(fg, mat, cells.length); cells.forEach(([c, r], i) => m.setMatrixAt(i, new THREE.Matrix4().makeTranslation(c * CELL + CELL / 2, f * FL + .005, r * CELL + CELL / 2))); level.add(m); }
  // ---- ceilings (skip where the floor above is open: atrium void and stair holes) ----
  const cg = new THREE.PlaneGeometry(CELL, CELL); cg.rotateX(Math.PI / 2);
  const ceil = [[], []];
  for (let f = 0; f < NF; f++) for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    if (mapAt(c, r, f) === '#') continue;
    const above = f + 1 < NF ? mapAt(c, r, f + 1) : null; if (above === ' ' || above === '/') continue;
    if (f + 1 === NF && isVoid(c, r)) continue;
    if (mapAt(c, r, f) === ' ') continue;
    ceil[f === 2 ? 1 : 0].push([c, r, (f + 1) * FL - .3]);
  }
  ceil.forEach((list, j) => { if (!list.length) return; const m = new THREE.InstancedMesh(cg, j ? concrete : ceilMat, list.length); list.forEach(([c, r, y], i) => m.setMatrixAt(i, new THREE.Matrix4().makeTranslation(c * CELL + CELL / 2, y, r * CELL + CELL / 2))); level.add(m); });
  // slab undersides over the stair holes' edges and the atrium are covered by the fascia below
  // ---- walls: '#' cells per storey; top storey interior walls are bare cinder block ----
  const bg = new THREE.BoxGeometry(1, 1, 1); const wb = [[], []];
  for (let f = 0; f < NF; f++) for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    if (mapAt(c, r, f) !== '#') continue; const edge = r === 0 || c === 0 || r === ROWS - 1 || c === COLS - 1;
    wb[f === 2 && !edge ? 1 : 0].push([c * CELL + CELL / 2, f * FL + FL / 2, r * CELL + CELL / 2, CELL, FL + .02, CELL]);
  }
  wb.forEach((list, j) => { const m = new THREE.InstancedMesh(bg, j ? blockM : wallM, list.length); list.forEach(([x, y, z, sx, sy, sz], i) => m.setMatrixAt(i, new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion(), new THREE.Vector3(sx, sy, sz)))); level.add(m); });
  // ---- curtain wall: every outer wall is glass with Dubai at night behind it ----
  const W = COLS * CELL, D = ROWS * CELL, perim = 2 * (W + D);
  const winMat = new THREE.MeshBasicMaterial({ map: skyT, fog: false });
  const sides = [[0, 1, 1, 0], [1, 0, 0, -1], [0, -1, -1, 0], [-1, 0, 0, 1]];  // [nx,nz,tx,tz]: north wall faces +z, etc.
  const wallSpan = (k) => k % 2 ? D - 2 * CELL : W - 2 * CELL;
  let uAcc = 0;
  for (let k = 0; k < 4; k++) { const [nx, nz, tx, tz] = sides[k]; const L = wallSpan(k);
    const cx = W / 2 - nx * (W / 2 - CELL - .02), cz = D / 2 - nz * (D / 2 - CELL - .02);
    for (let f = 0; f < NF; f++) {
      const y0 = f * FL + .55, y1 = (f + 1) * FL - .45; const v0 = .16 + f * .035, v1 = v0 + .55;
      const g = new THREE.PlaneGeometry(L, y1 - y0); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, (uAcc + uv.getX(i) * L) / perim * 2.2, v0 + uv.getY(i) * (v1 - v0));
      const m = new THREE.Mesh(g, winMat); m.position.set(cx, (y0 + y1) / 2, cz); m.rotation.y = Math.atan2(nx, nz); level.add(m);
      const sill = new THREE.Mesh(new THREE.BoxGeometry(L, .55, .12), wallM); sill.position.set(cx + nx * .05, f * FL + .27, cz + nz * .05); sill.rotation.y = m.rotation.y; level.add(sill);
      for (let t = 0; t <= L; t += 1.5) { const mu = new THREE.Mesh(new THREE.BoxGeometry(.08, y1 - y0, .1), alu); mu.position.set(cx + tx * (t - L / 2) + nx * .04, (y0 + y1) / 2, cz + tz * (t - L / 2) + nz * .04); level.add(mu); }
      const tr = new THREE.Mesh(new THREE.BoxGeometry(L, .08, .1), alu); tr.position.set(cx + nx * .04, y1, cz + nz * .04); tr.rotation.y = m.rotation.y; level.add(tr);
      if (Math.random() < .7) { const cr = new THREE.Mesh(new THREE.PlaneGeometry(rnd(.6, 1.4), rnd(.6, 1.4)), smearMat); cr.position.set(cx + tx * rnd(-L / 2 + 1, L / 2 - 1) + nx * .03, f * FL + rnd(1.2, 2.4), cz + tz * rnd(-L / 2 + 1, L / 2 - 1) + nz * .03); cr.rotation.y = m.rotation.y; level.add(cr); }
    }
    uAcc += L;
  }
  // ---- glass partitions (meeting rooms) ----
  const isPart = (c, r, f) => { const ch = mapAt(c, r, f); return ch === 'G' || ch === 'D' || ch === '#'; };
  for (let f = 0; f < NF; f++) for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    if (mapAt(c, r, f) !== 'G') continue; const cx = c * CELL + CELL / 2, cz = r * CELL + CELL / 2, y = f * FL;
    for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { if (!isPart(c + dc, r + dr, f)) continue;
      const ax = dc !== 0; const len = CELL / 2 + .05, px = cx + dc * len / 2, pz = cz + dr * len / 2;
      box(ax ? len : .03, FL - .3, ax ? .03 : len, f === 2 ? metalM : glassM, px, y + (FL - .3) / 2, pz, level);
      for (const yy of [.04, FL - .32]) box(ax ? len : .07, .08, ax ? .07 : len, alu, px, y + yy, pz, level);
      if (f < 2) box(ax ? len : .035, .12, ax ? .035 : len, new THREE.MeshBasicMaterial({ color: 0xdfe9f0 }), px, y + 1.3, pz, level); // frosted band
    }
    if (f < 2 && Math.random() < .25) { const cr = new THREE.Mesh(new THREE.PlaneGeometry(.7, 1.1), handMat); cr.position.set(cx, y + rnd(1.0, 1.8), cz + .03); level.add(cr); }
  }
  // ---- doors in the partitions: dark wood leaves that burst open ----
  const leafM = new THREE.MeshStandardMaterial({ map: canvasTex(128, 256, (g, w, h) => { g.fillStyle = '#3b2618'; g.fillRect(0, 0, w, h); g.fillStyle = '#4b3221'; for (let i = 0; i < 18; i++) g.fillRect(0, rnd(0, h), w, rnd(1, 3)); g.fillStyle = '#c8c8c8'; g.fillRect(100, 128, 16, 6); g.fillStyle = 'rgba(90,0,8,.8)'; for (let i = 0; i < 4; i++) g.fillRect(rnd(10, 110), rnd(110, 220), rnd(4, 9), rnd(20, 70)); }), roughness: .5 });
  for (let f = 0; f < NF; f++) for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    if (mapAt(c, r, f) !== 'D') continue; const cx = c * CELL + CELL / 2, cz = r * CELL + CELL / 2, y = f * FL;
    const n = new THREE.Vector3(0, 0, r < ROWS / 2 ? 1 : -1);                 // towards the open plan
    for (const s of [-1, 1]) box(.75, FL - .3, .03, f === 2 ? metalM : glassM, cx + s * 1.125, y + (FL - .3) / 2, cz, level);
    box(1.5, FL - .3 - 2.15, .05, f === 2 ? metalM : glassM, cx, y + 2.15 + (FL - .3 - 2.15) / 2, cz, level); box(1.6, .1, .1, alu, cx, y + 2.15, cz, level);
    const leaf = new THREE.Group(); leaf.add(new THREE.Mesh(new THREE.BoxGeometry(1.5, 2.1, .06), leafM));
    const home = new THREE.Vector3(cx, y + 1.05, cz); leaf.position.copy(home); leaf.rotation.y = Math.atan2(n.x, n.z); level.add(leaf);
    const d = { c, r, f, n, leaf, home, rotY: leaf.rotation.y, open: false, v: new THREE.Vector3(), w: new THREE.Vector3(), flying: false };
    doors.push(d); doorState.set(f + ',' + c + ',' + r, d);
  }
  // ---- atrium: slab fascias, glass balustrades on both upper storeys ----
  const rail = alu;
  for (let f = 1; f < NF; f++) for (let r = 6; r <= 11; r++) for (let c = 6; c <= 12; c++) {
    for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nc = c + dc, nr = r + dr; if (isVoid(nc, nr)) continue;
      const ex = c * CELL + CELL / 2 + dc * CELL / 2, ez = r * CELL + CELL / 2 + dr * CELL / 2; const alongX = dr !== 0;
      const y = f * FL;
      box(alongX ? CELL : .3, .5, alongX ? .3 : CELL, concrete, ex, y - .22, ez, level);
      box(alongX ? CELL : .03, 1.0, alongX ? .03 : CELL, glassM, ex, y + .55, ez, level);
      box(alongX ? CELL : .06, .06, alongX ? .06 : CELL, rail, ex, y + 1.08, ez, level);
      for (const s of [-1, 0, 1]) box(.05, 1.05, .05, rail, ex + (alongX ? s * 1.5 : 0), y + .53, ez + (alongX ? 0 : s * 1.5), level);
      if (f === 1) balcony.push({ p: new THREE.Vector3(ex - dc * 0.45, y, ez - dr * 0.45), n: new THREE.Vector3(-dc, 0, -dr), c: nc, r: nr, hy: y + .55, hw: 1.5, hh: 1.0 });
    }
  }
  for (const [c, r] of [[6, 6], [13, 6], [6, 12], [13, 12], [9.5, 6], [9.5, 12]]) { const col = new THREE.Mesh(new THREE.CylinderGeometry(.3, .3, TOP, 14), concrete); col.position.set(c * CELL, TOP / 2, r * CELL); level.add(col); }
  // glass roof over the atrium
  const roof = new THREE.Mesh(new THREE.PlaneGeometry(7 * CELL, 6 * CELL), new THREE.MeshStandardMaterial({ color: 0x223040, emissive: 0x0c1824, roughness: .2, metalness: .6, side: THREE.DoubleSide }));
  roof.rotation.x = Math.PI / 2; roof.position.set(9.5 * CELL, TOP - .05, 9 * CELL); level.add(roof);
  for (let k = 0; k <= 7; k++) box(.12, .14, 6 * CELL, alu, (6 + k) * CELL, TOP - .12, 9 * CELL, level);
  // ---- stairs (inside their own stairwells) ----
  buildStairs();
  const stepM = new THREE.MeshStandardMaterial({ color: 0x8e8d88, roughness: .8 });
  for (const s of STAIRS) { const n = 15, L = s.zt - s.zb, x = s.c * CELL + CELL / 2, y0 = s.f0 * FL;
    for (let i = 0; i < n; i++) { const h = FL * (i + 1) / n; const z = s.zb + L * (i + .5) / n; box(2.8, h, Math.abs(L) / n + .01, stepM, x, y0 + h / 2, z, level); }
    for (const sd of [-1, 1]) { const g = new THREE.Mesh(new THREE.BoxGeometry(.06, .06, Math.hypot(L, FL)), rail); g.position.set(x + sd * 1.35, y0 + FL / 2 + 1.0, (s.zb + s.zt) / 2); g.rotation.x = -Math.atan2(FL, L); level.add(g); }
    const sg = canvasTex(256, 128, (g, w, h) => { g.fillStyle = '#0a3d1c'; g.fillRect(0, 0, w, h); g.fillStyle = '#7dffa8'; g.font = '900 54px Cairo, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = 'rtl'; g.fillText('سلم ⬆ ' + (s.f0 + 2), w / 2, h / 2); });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1.1, .55), new THREE.MeshBasicMaterial({ map: sg })); m.position.set(x, y0 + 2.7, s.zb + Math.sign(s.zb - s.zt) * .2); m.rotation.y = s.zb > s.zt ? 0 : Math.PI; level.add(m);
  }
  // ---- props ----
  for (let f = 0; f < NF; f++) for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const ch = mapAt(c, r, f), p = centerOf(c, r); p.y = f * FL; let o = null;
    if (ch === 'd') o = makeDesk(p, f); if (ch === 't') o = makeMeetingTable(p); if (ch === 'K') o = makeReception(p);
    if (ch === 'L') o = makePlant(p); if (ch === 'Q') o = makeChairs(p, Math.random() < .5 ? 0 : Math.PI);
    if (o) { o.position.y += f * FL; level.add(o); }
    if (ch === 'M') medkits.push(makeMedkit(p));
    if (ch === 'Z') spawns.push(p);
    if (ch === '@' && !f) player.pos.set(p.x, 0, p.z);
  }
  // the top storey is a gutted refit: corrugated sheets, block stacks, cement bags, a work lamp
  const free = f => { for (let k = 0; k < 60; k++) { const c = 1 + Math.floor(Math.random() * (COLS - 2)), r = 1 + Math.floor(Math.random() * (ROWS - 2)); if (mapAt(c, r, f) === '.' && !isVoid(c, r)) { const p = centerOf(c, r); p.y = f * FL; return p; } } return null; };
  const bagM = new THREE.MeshStandardMaterial({ color: 0xb8ab90, roughness: 1 });
  for (let k = 0; k < 9; k++) { const p = free(2); if (!p) continue; const o = new THREE.Group();
    const kind = k % 3; if (kind === 0) { for (let i = 0; i < 3; i++) { const sh = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 2.4), metalM); sh.position.set(i * .15 - .15, 1.15, i * .08); sh.rotation.x = -.25; o.add(sh); } }
    else if (kind === 1) { for (let i = 0; i < 8; i++) box(.4, .2, .2, blockM, (i % 2) * .42 - .21, .1 + Math.floor(i / 2) * .2, 0, o); }
    else { for (let i = 0; i < 4; i++) { const b = box(.6, .14, .4, bagM, rnd(-.1, .1), .07 + i * .14, rnd(-.1, .1), o); b.rotation.y = rnd(-.3, .3); } }
    o.position.set(p.x + rnd(-.9, .9), p.y, p.z + rnd(-.9, .9)); o.rotation.y = rnd(0, 6); level.add(o); }
  // ---- blood, scattered paper ----
  for (let k = 0; k < 30; k++) { const p = free(k % 3); if (!p) continue; p.x += rnd(-1, 1); p.z += rnd(-1, 1); bloodDecal(p, rnd(1, 2.2), k % 4 === 0); }
  const paper = new THREE.MeshStandardMaterial({ color: 0xece9e0, roughness: 1, side: THREE.DoubleSide });
  for (let k = 0; k < 90; k++) { const p = free(k % 3); if (!p) continue; const m = new THREE.Mesh(new THREE.PlaneGeometry(.21, .3), paper); m.rotation.set(-Math.PI / 2, 0, rnd(0, 6)); m.position.set(p.x + rnd(-1.3, 1.3), p.y + .015, p.z + rnd(-1.3, 1.3)); level.add(m); }
  // ---- light: panel lights on the office floors, amber work lamps up top, red beacons ----
  for (let f = 0; f < 2; f++) for (const [c, r] of [[3, 3], [9, 3], [15, 5], [3, 13], [9, 14], [15, 13], [4, 6], [15, 9]]) fluoro(centerOf(c, r), (f + 1) * FL - .35, 0xeaf4ff, 15);
  for (const [c, r] of [[4, 4], [14, 4], [4, 13], [14, 13]]) fluoro(centerOf(c, r), TOP - .4, 0xffb469, 12);
  { const l = new THREE.PointLight(0xcfe3ff, 34, 30, 1.2); l.position.set(9.5 * CELL, TOP - 1.5, 9 * CELL); level.add(l); levelFx.push({ l, base: 34, kind: 'steady' }); }
  const moon = new THREE.DirectionalLight(0x9fb8ff, .8); moon.position.set(W / 2 - 10, 40, D / 2 + 8); moon.target.position.set(W / 2, 0, D / 2); level.add(moon, moon.target);
  for (const [c, r, f] of [[9, 9, 0], [4, 9, 1], [14, 7, 2]]) { const p = centerOf(c, r); const l = new THREE.PointLight(0xff1a1a, 0, 13, 1.3); l.position.set(p.x, f * FL + 3.4, p.z); level.add(l); const bulb = new THREE.Mesh(new THREE.SphereGeometry(.13, 10, 8), new THREE.MeshBasicMaterial({ color: 0xff2020 })); bulb.position.copy(l.position).setY(f * FL + 3.9); level.add(bulb); levelFx.push({ l, base: 14, kind: 'pulse', ph: rnd(0, 6) }); }
  // hanging company sign over the lobby
  const hs = canvasTex(1024, 192, (g, w, h) => { g.fillStyle = '#0b0b10'; g.fillRect(0, 0, w, h); g.strokeStyle = '#ffb347'; g.lineWidth = 8; g.strokeRect(8, 8, w - 16, h - 16); g.font = '900 100px Cairo, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = 'rtl'; g.shadowColor = '#ffb347'; g.shadowBlur = 24; g.fillStyle = '#ffe2b0'; g.fillText('برج دبي للأعمال', w / 2, h / 2 + 6); });
  for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(7, 1.3), new THREE.MeshBasicMaterial({ map: hs })); m.position.set(9.5 * CELL, FL + 3.2, 9 * CELL + s * .02); m.rotation.y = s > 0 ? 0 : Math.PI; level.add(m); }
}
// ---- stairs: height along the flight, and which floor an entity is on ----
let STAIRS = [];
function buildStairs() {
  STAIRS = []; if (NFL() < 2) return;
  for (let f = 0; f + 1 < NFL(); f++) { const seen = new Set();
    for (let c = 0; c < COLS; c++) for (let r = 0; r < ROWS; r++) {
      const st = (cc, rr) => mapAt(cc, rr, f) === '/' && mapAt(cc, rr, f + 1) === '/';
      if (!st(c, r) || seen.has(c + ',' + r)) continue; let r1 = r; while (st(c, r1 + 1)) r1++; for (let k = r; k <= r1; k++) seen.add(c + ',' + k);
      const up = mapAt(c, r - 1, f + 1); const north = up !== ' ' && up !== '#' && up !== '/';
      STAIRS.push({ c, r0: r, r1, f0: f, zt: north ? r * CELL : (r1 + 1) * CELL, zb: north ? (r1 + 1) * CELL : r * CELL });
    } }
}
function stairOf(x, z, f = 0) { if (NFL() < 2) return null; const [c, r] = cellOf(x, z); return STAIRS.find(s => s.c === c && r >= s.r0 && r <= s.r1 && (s.f0 === f || s.f0 + 1 === f)) || null; }
const stairH = (s, z) => FL * THREE.MathUtils.clamp((z - s.zb) / (s.zt - s.zb), 0, 1);
function settle(e) { const s = stairOf(e.pos.x, e.pos.z, e.f || 0); if (s) { e.pos.y = s.f0 * FL + stairH(s, e.pos.z); e.f = e.pos.y > (s.f0 + 0.5) * FL ? s.f0 + 1 : s.f0; } else e.pos.y = (e.f || 0) * FL; }
function groundY(e) { const s = stairOf(e.pos.x, e.pos.z, e.f || 0); return s ? s.f0 * FL + stairH(s, e.pos.z) : (e.f || 0) * FL; }
// ---- doors: burst open when the player walks past, zombies pour out of the room ----
let doorSaid = false;
function burstDoor(d) {
  d.open = true; d.flying = true; flowFrom = '';
  d.v.copy(d.n).multiplyScalar(rnd(5, 8)).setY(rnd(2, 3.5)); d.w.set(rnd(-6, 6), rnd(-4, 4), rnd(-6, 6));
  const dist = d.home.distanceTo(player.pos); sfxSmash(); sfxGroan(.8, 1.2); player.shake = Math.max(player.shake, .45 * Math.max(.2, 1 - dist / 8)); landDust(d.home.clone().setY(d.f * FL));
  const types = normalTypes(); const n = 2 + (wave > 3 ? 1 : 0) + (Math.random() < .4 ? 1 : 0);
  for (let i = 0; i < n; i++) {
    const p = centerOf(d.c, d.r).addScaledVector(d.n, -(CELL * (0.9 + (i % 3) * 0.55))); p.x += rnd(-.7, .7); p.z += rnd(-.7, .7); p.y = d.f * FL;
    const [c, r] = cellOf(p.x, p.z); if (solidF(c, r, d.f)) p.copy(centerOf(d.c, d.r)).setY(d.f * FL);
    const z = new Zombie(types[Math.floor(Math.random() * types.length)], p); z.state = 'chase'; z.spd *= 1.15; zombies.push(z);
  }
  if (!doorSaid) { doorSaid = true; say('خلي بالك! الأوض مليانة زومبي', 2.2); }
  updateHud();
}
function updateDoors(dt) {
  for (const d of doors) {
    if (!d.open && player.alive && started && (player.f || 0) === d.f && !paused) { const dx = player.pos.x - d.home.x, dz = player.pos.z - d.home.z; if (dx * dx + dz * dz < 4.6 * 4.6) burstDoor(d); }
    if (d.flying) { d.v.y -= 14 * dt; d.leaf.position.addScaledVector(d.v, dt); d.leaf.rotation.x += d.w.x * dt; d.leaf.rotation.y += d.w.y * dt; d.leaf.rotation.z += d.w.z * dt;
      const floor = d.f * FL + .05; if (d.leaf.position.y < floor) { d.leaf.position.y = floor; d.flying = false; d.leaf.rotation.set(-Math.PI / 2, d.rotY + rnd(-.4, .4), 0, 'YXZ'); sfxThud(.6); } }
  }
}
function resetDoors() { for (const d of doors) { d.open = false; d.flying = false; d.leaf.position.copy(d.home); d.leaf.rotation.set(0, d.rotY, 0); } doorSaid = false; flowFrom = ''; }
function updateLevelFx(dt) {
  const t = performance.now() / 1000;
  for (const f of levelFx) {
    if (f.kind === 'pulse') f.l.intensity = f.base * Math.max(0, Math.sin(t * 3 + f.ph)) ** 2;
    else if (f.kind === 'flicker') { if (Math.random() < .06) { const on = Math.random() < .6; f.l.intensity = on ? f.base : f.base * .05; if (f.t) f.t.visible = on; } }
  }
}
const hospFloor = {
  HH: texL('h_floor.webp', [1, 1]), '.': checker('#b2bcb7', '#a3ada8'), X: checker('#c8ccd2', '#b9bec6'), N: checker('#cfd6cf', '#bfc8c0'),
  W: checker('#b4c9bf', '#a2b8ad'), I: checker('#b3bfcc', '#a1aebb'), O: checker('#8fb8b0', '#80aaa2'), Y: checker('#dadedb', '#c9cecb'),
};
const AMBIENCE = {
  mall: { fog: 0x140f22, dens: 0.03, bg: 0x07060c, sky: 0x8a7aaa, gnd: 0x241830, hi: 1.5 },
  hospital: { fog: 0x18221f, dens: 0.018, bg: 0x0a1010, sky: 0xc8e2dc, gnd: 0x3a4644, hi: 2.4 },
  office: { fog: 0x10141c, dens: 0.016, bg: 0x05070c, sky: 0xbfcde6, gnd: 0x33302c, hi: 2.2 },
};
function markLevelButtons() { document.querySelectorAll('.lvl').forEach(b => b.classList.toggle('on', b.dataset.l === LEVEL)); const sub = document.querySelector('#menu .sub'); if (sub) sub.textContent = LEVEL === 'office' ? 'برج المكاتب اتقفل على الموظفين… 3 أدوار مليانة مدراء ورجال أعمال زومبي. اطلع لفوق واطلع حي.' : LEVEL === 'hospital' ? 'المستشفى اتحوّل لكابوس. الممرضات والمرضى بقوا زومبي… لف في الأجنحة واطلع حي.' : 'المول اتملى زومبي. لف في المحلات وخلّص عليهم قبل ما يعضّوك.'; }
window.__pickLevel = id => { if (started || id === LEVEL) return; clearMenuScene(); setLevel(id); if (loadReady) setupMenuScene(); };
function setLevel(id) {
  if (!LEVELS[id]) return; LEVEL = id; try { localStorage.setItem('zd_level', id); } catch {}
  for (const o of [...level.children]) level.remove(o);
  spawns.length = 0; medkits.length = 0; neonLights.length = 0; balcony.length = 0; levelFx.length = 0;
  MAP = LEVELS[id].map; MAP2 = LEVELS[id].map2; MAPS = [MAP, MAP2, LEVELS[id].map3].filter(Boolean); ROWS = MAP.length; COLS = MAP[0].length; flowFrom = ''; CF = 0; doors.length = 0; doorState.clear(); STAIRS = []; player.f = 0;
  const a = AMBIENCE[id]; scene.fog.color.setHex(a.fog); scene.fog.density = a.dens; scene.background.setHex(a.bg); hemi.color.setHex(a.sky); hemi.groundColor.setHex(a.gnd); hemi.intensity = a.hi;
  buildLevel(); player.safe.copy(player.pos); markLevelButtons();
}

// ---------- state ----------
const player = { f: 0, safe: new THREE.Vector3(), pos: new THREE.Vector3(), yaw: 0, pitch: 0, hp: 100, alive: true, bob: 0, shake: 0 };
const spawns = [], medkits = [], neonLights = [];
const zombies = [], projectiles = [];
let wave = 0, kills = 0, weaponIdx = 0, started = false, paused = false;
const assets = { z: {}, w: {} };

// ---------- loading ----------
window.__gameStarted = true;
const loader = new GLTFLoader();
const files = [...Object.values(ZTYPES).map(z => z.file), ...WEAPONS.map(w => w.file)];
const prog = {}; let total = 0;
let loadReady = false;
function setProg() { if (loadReady) return; const got = Object.values(prog).reduce((a, b) => a + b, 0); const pct = Math.min(99, got / 20e6 * 100); document.querySelector('#bar i').style.width = pct + '%'; document.getElementById('load').textContent = `جاري التحميل… ${Math.round(pct)}%`; }
const BLOBS = { 'businessman.glb': '5efeb33cd297a96e7300e94bf99195e8', 'manager.glb': '118d08a32eb83bc6e72605ca75ebeef8', 'officegirl.glb': '489ea290e48e732e3d7df47e3f9c558b', 'w2_smg.glb': '9c5b899c9afae3e836cf293c0a30bf68', 'w3_shotgun.glb': '75dea2586158d6100c62817784d2335f', 'w4_rifle.glb': '34d1fa2b6dc832697adefee62b2c923e', 'w5_minigun.glb': '9e1edd86fecf21c4ed29493dc8d36498',
  'screamer.glb': 'b4f75878e6b29bcdabc27ef583ada8a1', 'burner.glb': '4b138391385504f0010ad5be680116df', 'bloater.glb': '700fdbe969c8a04e6a68377c9ab27d2e', 'brute.glb': 'f6d1762cb6dba8acfe135585b5e45724',
  'delivery.glb': 'a66c5012873c71d2bdc30e7dd45b092e', 'barber.glb': '2479e23ff5faac7da7b94c37cd39a863', 'cleaner.glb': 'ccf06a14945f0a6714f1eaa6bbac64f4', 'emirati_w.glb': 'e387c8fc57fa611c9be43cddc221d2cf',
  'armless.glb': 'de0faf620e1cdb5e3438607a1a4cd968', 'gardener.glb': '287ecc58ac9fb44296ac6f2c7c3765cd',
  'engineer.glb': 'd1c8ed801fab7ca73e6721959bf0d420', 'accountant.glb': 'd4debb7999cc8f429ddeca8168fe33c3', 'nurse.glb': 'd39cb0d95443795b10062263f9ea3a30',
  'emirati_m.glb': '659b69818c3a7b190a5928a5c2d07710', 'moroccan.glb': 'c8db4106ee95d1d668bbee2762af4dec', 'security.glb': 'ae7f46dc6e41ff363364226f0e73f1c0', 'chef.glb': '1541c425af4dcace09b5e182a1329333',
  'carpenter.glb': '9ed8ca21873df19268f72f28e117b7cc', 'violinist.glb': '503790ab7d83a8a861321b73757e58fb', 'plumber.glb': 'd92c9172a9d4e2d7acc536a6307d0bc0', 'doctor.glb': '226534264bd4302b7bac627a8fea545b', 'surgeon.glb': '384aa873ccff09be97c451f23b321795', 'patient.glb': '5982e329e2832435ec4ff599c544bbf5', 'shopper.glb': '270ff9b8b632fa92957c899cc709ed0d' };
const LOCAL = /github\.io$|^localhost$|^127\./.test(location.hostname) || location.protocol === 'file:';
const urlOf = f => (!LOCAL && BLOBS[f]) ? '/_blob/' + BLOBS[f] : 'models/' + f;
function loadOnce(f, ms) {
  return new Promise((res, rej) => {
    let done = false, last = performance.now();
    const t = setInterval(() => { if (!done && performance.now() - last > ms) { done = true; clearInterval(t); rej(new Error('timeout')); } }, 1000);
    loader.load(urlOf(f), g => { if (done) return; done = true; clearInterval(t); res(g); },
      e => { last = performance.now(); prog[f] = e.loaded; setProg(); },
      e => { if (done) return; done = true; clearInterval(t); rej(e); });
  });
}
async function loadGLB(f) {
  for (let a = 0; a < 3; a++) {
    try { return await loadOnce(f, 25000); }
    catch (e) { window.__err && __err(f + ' محاولة ' + (a + 1) + ': ' + (e && (e.message || e.type || e))); prog[f] = 0; await new Promise(r => setTimeout(r, 1500)); }
  }
  throw new Error('فشل تحميل ' + f);
}

function stripRootMotion(clip) {
  for (const t of clip.tracks) if (/Hips\.position$/.test(t.name)) {
    const v = t.values, x0 = v[0], z0 = v[2];
    for (let i = 0; i < v.length; i += 3) { v[i] = x0; v[i + 2] = z0; }
  }
  return clip;
}

function prepZombie(k, g) {
  const clips = {}; for (const a of g.animations) { const id = a.name.slice(-3); clips[id] = stripRootMotion(a); }
  g.scene.traverse(o => { if (o.isMesh) { o.frustumCulled = false; o.castShadow = false; if (o.material) { const m = o.material; m.envMapIntensity = 1; if (m.map) { m.emissiveMap = m.map; m.emissive = new THREE.Color(1, 1, 1); m.emissiveIntensity = 0.28; } m.needsUpdate = true; } } });
  const box = new THREE.Box3().setFromObject(g.scene); const h = box.max.y - box.min.y;
  assets.z[k] = { scene: g.scene, clips, scale: ZTYPES[k].h / h };
}
// first load only the weapons + a few zombies so the game starts fast; the rest stream in while playing
const FIRST = ['delivery', 'nurse', 'armless', 'gardener'];
async function loadAll() {
  for (const w of WEAPONS) assets.w[w.id] = (await loadGLB(w.file)).scene;
  for (const k of FIRST) if (ZTYPES[k] && BLOBS[ZTYPES[k].file]) prepZombie(k, await loadGLB(ZTYPES[k].file));
  document.querySelector('#bar i').style.width = '100%';
  loadReady = true; document.getElementById('load').textContent = 'جاهز — اضغط ابدأ'; setupMenuScene();
  const b = document.getElementById('start'); b.disabled = false;
  for (const k of Object.keys(ZTYPES)) if (!assets.z[k] && BLOBS[ZTYPES[k].file]) { try { prepZombie(k, await loadGLB(ZTYPES[k].file)); } catch (e) { window.__err && __err('skip ' + k); } }
}

// ---------- menu background scene ----------
const menuZ = []; let menuLight = null, menuDir = null, menuT = 0;
function setupMenuScene() {
  if (started) return; CF = 0;
  const o = player.pos.clone(); let best = 0, bestYaw = 0;
  for (let k = 0; k < 16; k++) { const yaw = k / 16 * Math.PI * 2, dx = -Math.sin(yaw), dz = -Math.cos(yaw); let d = 0;
    while (d < 24) { const [c, r] = cellOf(o.x + dx * (d + .5), o.z + dz * (d + .5)); if (solid(c, r)) break; d += .5; } if (d > best) { best = d; bestYaw = yaw; } }
  menuDir = { yaw: bestYaw, dx: -Math.sin(bestYaw), dz: -Math.cos(bestYaw), max: Math.max(5.5, Math.min(14, best - 1)) };
  menuLight = new THREE.PointLight(0xff3020, 0, 14, 1.6); scene.add(menuLight);
  const types = Object.keys(assets.z).filter(k => !ZTYPES[k].special);
  for (let i = 0; i < 4; i++) {
    const k = types[i % types.length], a = assets.z[k]; const obj = SkeletonUtils.clone(a.scene); obj.scale.setScalar(a.scale);
    const mixer = new THREE.AnimationMixer(obj); const clip = a.clips[i === 0 ? '071' : '082'] || a.clips['082'] || Object.values(a.clips)[0];
    const act = mixer.clipAction(clip); act.play(); act.timeScale = rnd(.75, 1); mixer.update(rnd(0, 3));
    scene.add(obj); menuZ.push({ obj, mixer, idle: i === 0, d: i === 0 ? Math.min(4.2, menuDir.max) : rnd(5, menuDir.max), side: i === 0 ? .9 : rnd(-1.6, 1.6), sp: rnd(.35, .5) });
  }
}
function updateMenu(dt) {
  if (!menuDir) return; menuT += dt;
  const px = menuDir.dz, pz = -menuDir.dx; // right vector
  for (const z of menuZ) {
    z.mixer.update(dt);
    if (!z.idle) { z.d -= z.sp * dt; if (z.d < 3) { z.d = menuDir.max; z.side = rnd(-1.6, 1.6); } }
    const x = player.pos.x + menuDir.dx * z.d + px * z.side, zz = player.pos.z + menuDir.dz * z.d + pz * z.side;
    z.obj.position.set(x, 0, zz); z.obj.rotation.y = Math.atan2(player.pos.x - x, player.pos.z - zz);
  }
  const f = Math.random() < .04 ? rnd(0, 3) : 9 + Math.sin(menuT * 7) * 1.5;
  menuLight.intensity = f; menuLight.position.set(player.pos.x + menuDir.dx * 6, 3.2, player.pos.z + menuDir.dz * 6);
  camera.position.set(player.pos.x + Math.sin(menuT * .3) * .25, 1.55 + Math.sin(menuT * .5) * .04, player.pos.z);
  camera.rotation.set(-.04 + Math.sin(menuT * .4) * .015, menuDir.yaw - .22 + Math.sin(menuT * .23) * .05, 0);
}
function clearMenuScene() { for (const z of menuZ) scene.remove(z.obj); menuZ.length = 0; if (menuLight) scene.remove(menuLight); menuDir = null; }

// ---------- weapon view model ----------
const gunHolder = new THREE.Group(); camera.add(gunHolder);
let gun = null, gunKick = 0, fireCd = 0, spin = 0;
const ammo = WEAPONS.map(w => w.mag), reserve = WEAPONS.map(w => w.mag * 3); let reloadT = 0;
const ammoEl = document.getElementById('ammo'), rbtn = document.getElementById('rbtn');
function updateAmmo() {
  const w = WEAPONS[weaponIdx];
  ammoEl.innerHTML = reloadT > 0 ? '<b>بيغيّر الخزنة…</b>' : `<b>${ammo[weaponIdx]}</b> / ${reserve[weaponIdx]}`;
  ammoEl.classList.toggle('low', reloadT <= 0 && ammo[weaponIdx] <= Math.ceil(w.mag * 0.2));
}
function startReload() {
  const w = WEAPONS[weaponIdx]; if (reloadT > 0 || ammo[weaponIdx] >= w.mag) return;
  if (reserve[weaponIdx] <= 0) { if (!ammo[weaponIdx]) say('خلص الرصاص! دوّر على علب الذخيرة', 1); return; }
  reloadT = w.reload; spin = 0; sfxReload(w); updateAmmo();
}
const flashSprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: canvasTex(128, 128, (g, w, h) => { const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,250,210,1)'); gr.addColorStop(.3, 'rgba(255,170,50,.9)'); gr.addColorStop(1, 'rgba(255,90,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }), blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false }));
flashSprite.renderOrder = 999;
function equip(i) {
  weaponIdx = i; const w = WEAPONS[i];
  if (gun) gunHolder.remove(gun);
  gun = assets.w[w.id].clone();
  const box = new THREE.Box3().setFromObject(gun); const size = box.getSize(new THREE.Vector3()); const c = box.getCenter(new THREE.Vector3());
  gun.position.sub(c); const s = w.len / Math.max(size.x, size.z);
  const pivot = new THREE.Group(); pivot.add(gun); pivot.scale.setScalar(s); pivot.rotation.y = Math.PI;
  gun.traverse(o => { if (o.isMesh) { o.renderOrder = 10; o.material = o.material.clone(); o.material.depthTest = true; } });
  gun = pivot; gunHolder.add(gun);
  gunHolder.position.set(0.17, -0.17, -0.36); gunHolder.rotation.y = 0.06;
  flashSprite.position.set(0, 0.02, -w.len * 0.55 - 0.05); gunHolder.add(flashSprite); flashSprite.visible = false;
  document.getElementById('wbtn').textContent = w.name + ' ⟳';
  spin = 0; reloadT = 0; updateAmmo();
}

// ---------- zombies ----------
class Zombie {
  constructor(type, pos) {
    const a = assets.z[type]; this.type = type; this.t = ZTYPES[type];
    this.obj = SkeletonUtils.clone(a.scene); this.obj.scale.setScalar(a.scale * rnd(0.95, 1.06));
    this.obj.position.copy(pos); scene.add(this.obj); this.f = NFL() > 1 ? floorOfY(pos.y) : 0;
    this.mixer = new THREE.AnimationMixer(this.obj);
    this.actions = {};
    for (const k in CLIP) { const c = a.clips[CLIP[k]]; if (c) this.actions[k] = this.mixer.clipAction(c); }
    for (const k of ['jump', 'bite', 'throw', 'hit', 'die1', 'die2']) if (this.actions[k]) { this.actions[k].setLoop(THREE.LoopOnce); this.actions[k].clampWhenFinished = true; }
    this.hp = this.t.hp * (LEVEL === 'office' ? 1.3 : LEVEL === 'hospital' ? 1.2 : 1); this.state = 'idle'; this.timer = rnd(0, 1); this.cur = null; this.speed = 0;
    this.flank = rnd(-1, 1); this.spd = rnd(0.82, 1.18); this.wob = rnd(0, 6); this.decide = rnd(1, 3); this.screamCd = 0; this.atkCd = 0; this.groan = rnd(2, 8); this.dead = false; this.deadT = 0; this.lunge = null;
    this.cuts = {}; this.limbDmg = { armL: 0, armR: 0 }; this.stumps = []; this.headHit = false;
    this.bones = {}; for (const n of ['Head', 'LeftArm', 'RightArm', 'LeftForeArm', 'RightForeArm', 'Neck']) this.bones[n] = this.obj.getObjectByName(n);
    this.play('idle', 0);
    this.mixer.update(rnd(0, 3));
  }
  play(name, fade = 0.25, speed = 1) {
    const a = this.actions[name]; if (!a || this.cur === a) return a;
    a.reset(); a.timeScale = speed; a.enabled = true; a.setEffectiveWeight(1);
    if (this.cur) a.crossFadeFrom(this.cur, fade, false); a.play(); this.cur = a; this.curName = name; return a;
  }
  get pos() { return this.obj.position; }
  get lastPos() { return this._lp || (this._lp = this.obj.position.clone()); }
  get stuckT() { return this._st ?? 0.8; } set stuckT(v) { this._st = v; }
  get unstick() { return this._us ?? 0; } set unstick(v) { this._us = v; }
  get side() { return this._sd || (this._sd = new THREE.Vector3()); } set side(v) { this._sd = v; }
  damage(d, zone = 'body') {
    if (this.dead) return;
    if (zone === 'head') d *= 2.2; else if (zone !== 'body') d *= 0.7;
    this.hp -= d;
    const hb = zone === 'head' ? this.bones.Head : zone === 'armL' ? this.bones.LeftForeArm : zone === 'armR' ? this.bones.RightForeArm : null;
    const hp = hb ? hb.getWorldPosition(new THREE.Vector3()) : this.pos.clone().setY(1.2 + rnd(-.2, .3));
    spawnBlood(hp, zone === 'head' ? 14 : 6);
    if (zone === 'head') {
      if (this.hp <= 0 && !this.cuts.Head) { sever(this, 'Head', 2.2); }            // head blown clean off
      else if (!this.headHit) { this.headHit = true; spawnChunks(hp, 5, 0.09); }      // big chunk flies off
      else spawnChunks(hp, 2, 0.06);
    } else if (zone === 'armL' || zone === 'armR') {
      this.limbDmg[zone] += d; const bone = zone === 'armL' ? 'LeftArm' : 'RightArm';
      if (!this.cuts[bone] && this.limbDmg[zone] >= this.t.hp * 0.3) sever(this, bone, 1.2);
    }
    if (this.hp <= 0) { this.die(); return; }
    if (!['jump', 'throw', 'scream', 'drop'].includes(this.state) && Math.random() < (this.t.special === 'brute' ? 0.05 : 0.35)) { this.state = 'hit'; this.timer = 0.6; this.play('hit', 0.1, 1.4); }
    if (this.state === 'idle') this.state = 'chase';
  }
  die() {
    this.dead = true; this.state = 'dead'; kills++;
    if (this.t.special === 'bloater') explodeBloater(this);
    if (this.t.special || Math.random() < 0.15) addAmmoBox(this.pos);
    if (this.t.special === 'burner') spawnFire(this.pos.clone()); this.play(Math.random() < .5 ? 'die1' : 'die2', 0.15, 1.2); sfxGroan(0.6, 0.5);
  }
  applyCuts() { for (const n in this.cuts) { const b = this.bones[n]; if (b) b.scale.setScalar(this.cuts[n]); } }
  bleed(dt) {
    for (let i = this.stumps.length - 1; i >= 0; i--) { const st = this.stumps[i]; st.t -= dt; st.e -= dt;
      if (st.e <= 0) { st.e = 0.04; const b = this.bones[st.bone]; if (b) { const p = b.getWorldPosition(new THREE.Vector3()); spawnBlood(p, 2, st.up); } }
      if (st.t <= 0) this.stumps.splice(i, 1); }
  }
  update(dt) {
    this.mixer.update(dt); this.applyCuts(); this.bleed(dt);
    if (this.dead && this.state !== 'sunk') { const gy = groundY(this); if (this.obj.position.y > gy + 0.001) { this.vy = (this.vy || 0) - 16 * dt; this.obj.position.y = Math.max(gy, this.obj.position.y + this.vy * dt); if (this.obj.position.y <= gy) { landDust(this.pos); sfxThud(0.5); } } }
    if (this.dead) { this.deadT += dt; if (this.deadT > 7) this.obj.position.y -= dt * 0.3; return this.deadT < 10; }
    CF = this.f;
    const toP = player.pos.clone().sub(this.pos); toP.y = 0; const dist = toP.length(); const same = Math.abs(player.pos.y - this.pos.y) < 1.6;
    const see = dist < 22 && los(this.pos, player.pos);
    this.atkCd -= dt; this.screamCd -= dt; this.timer -= dt; this.decide -= dt; this.groan -= dt;
    if (this.groan < 0) { this.groan = rnd(4, 9); if (dist < 14) sfxGroan(Math.max(0, 1 - dist / 14) * 0.5, 1); }
    let face = toP;
    switch (this.state) {
      case 'idle':
        this.play('idle'); this.speed = 0;
        if (see && dist < 18 || dist < 8 || this.timer < -rnd(4, 9)) this.state = 'chase';
        break;
      case 'hit':
        this.speed = 0; if (this.timer <= 0) this.state = 'chase'; break;
      case 'drop': { // standing in the smashed second-floor window, then jumping down into the hall
        this.speed = 0; const d = this.drop; d.t += dt; face = d.n;
        if (d.t < d.wait) { this.play('idle', 0.1); if (!d.growl && d.t > d.wait * 0.4) { d.growl = true; sfxGroan(0.7, 1.2); } break; }
        if (!d.jumped) { d.jumped = true; this.play('jump', 0.08, 1.25); sfxWhoosh(); }
        const k = Math.min(1, (d.t - d.wait) / d.T);
        this.pos.x = d.from.x + (d.to.x - d.from.x) * k; this.pos.z = d.from.z + (d.to.z - d.from.z) * k;
        this.pos.y = Math.max(0, d.from.y * (1 - k * k) + Math.sin(k * Math.PI) * 0.7);
        if (k >= 1) {
          this.pos.y = 0; this.f = 0; landDust(this.pos); sfxThud(1);
          if (dist < 7) player.shake = Math.max(player.shake, 0.35 * (1 - dist / 7) + 0.1);
          this.state = 'hit'; this.timer = 0.6; this.play('hit', 0.08, 1.1); this.decide = rnd(0.4, 1);
        }
        break;
      }
      case 'chase': {
        const run = dist < 11; this.play(run ? 'run' : 'walk', 0.3, run ? 1 : 0.9);
        this.speed = (run ? this.t.run : this.t.walk) * this.spd;
        const direct = see && same && dist < 14 && walkable(this.pos, player.pos);
        face = direct ? toP.clone() : flowDir(this.pos, this.f);
        if (dist > 2.5) {
          const perp = new THREE.Vector3(-toP.z, 0, toP.x).normalize();
          this.wob += dt * rnd(1.5, 2.5);
          const side = this.flank * Math.min(1, (dist - 2.5) / 6) * (direct ? 1.1 : (MAP2 ? 0.2 : 0.7)) + Math.sin(this.wob) * (MAP2 && !direct ? 0.1 : 0.25);
          face.normalize().addScaledVector(perp, side);
        }
        if (this.unstick > 0) { this.unstick -= dt; face = flowDir(this.pos, this.f).normalize().addScaledVector(this.side, 0.8); }
        if (this.t.special === 'screamer' && see && dist < 16 && this.screamCd <= 0) { this.state = 'scream'; this.timer = 2.2; this.screamed = false; this.play('bite', 0.2, 0.55); this.screamCd = 14; break; }
        if (same && dist < (this.t.special === 'brute' ? 1.8 : 1.35) && this.atkCd <= 0) { this.state = 'bite'; this.timer = 1.1; this.hitDone = false; this.play('bite', 0.12, 1.7); }
        else if (this.decide < 0) {
          this.decide = rnd(1.5, 3.5);
          if (see && same && dist > 3 && dist < 7.5 && Math.random() < this.t.jumpy) { this.state = 'jump'; this.timer = 2.2; this.hitDone = false; this.play('jump', 0.15, 1.7); this.lunge = { from: this.pos.clone(), dir: toP.clone().normalize(), len: Math.max(0, dist - 0.9) }; }
          else if (this.t.throws && see && dist > 6 && dist < 15 && Math.random() < 0.35) { this.state = 'throw'; this.timer = 1.4; this.thrown = false; this.play('throw', 0.15, 1.6); }
        }
        break;
      }
      case 'bite':
        this.speed = 0;
        if (!this.hitDone && this.timer < 0.65) { this.hitDone = true; if (same && dist < (this.t.special === 'brute' ? 2.4 : 1.8) && player.alive) { hurt(this.t.bite || 10, 'bite'); if (this.t.special === 'brute') { const push = toP.clone().normalize().multiplyScalar(3.2); CF = player.f; moveWithCollision(player.pos, push, 0.4); settle(player); CF = this.f; player.shake = 0.9; sfxSmash(); } } }
        if (this.timer <= 0) { this.state = 'chase'; this.atkCd = 1.4; }
        break;
      case 'jump': {
        this.speed = 0; const el = 2.2 - this.timer; // lunge between 0.45 and 1.2 s of the (sped-up) clip
        const k = THREE.MathUtils.clamp((el - 0.45) / 0.75, 0, 1);
        if (this.lunge) { const target = this.lunge.from.clone().addScaledVector(this.lunge.dir, this.lunge.len * k); moveWithCollision(this.pos, target.sub(this.pos).setY(0), 0.35); settle(this); face = this.lunge.dir; }
        if (!this.hitDone && el > 1.15) { this.hitDone = true; if (same && dist < 1.9 && player.alive) hurt(22, 'jump'); }
        if (this.timer <= 0) { this.state = 'chase'; this.atkCd = 1.2; }
        break;
      }
      case 'scream':
        this.speed = 0;
        if (!this.screamed && this.timer < 1.7) { this.screamed = true; sfxScream(dist); player.shake = Math.max(player.shake, 0.4); callHorde(this, 3 + Math.min(4, wave >> 1)); say('الصريخ نادى زومبي تانيين!', 1.6); }
        if (this.timer <= 0) this.state = 'chase';
        break;
      case 'throw':
        this.speed = 0;
        if (!this.thrown && this.timer < 0.75) { this.thrown = true; throwAt(this); }
        if (this.timer <= 0) this.state = 'chase';
        break;
    }
    if (face.lengthSq() > 1e-4) { const want = Math.atan2(face.x, face.z); let d = want - this.obj.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); this.obj.rotation.y += d * Math.min(1, dt * 8); }
    if (this.speed > 0 && (dist > 1.0 || !same)) {
      // move along the wanted direction (not only the slowly-turning body) + keep distance from other zombies
      const dir = face.clone().setY(0); if (dir.lengthSq() < 1e-6) dir.set(Math.sin(this.obj.rotation.y), 0, Math.cos(this.obj.rotation.y)); dir.normalize();
      for (const o of zombies) { if (o === this || o.dead || Math.abs(o.pos.y - this.pos.y) > 1.5) continue; const dx = this.pos.x - o.pos.x, dz = this.pos.z - o.pos.z, dd = dx * dx + dz * dz; if (dd < 1.44 && dd > 1e-6) { const k = (1.2 - Math.sqrt(dd)) * 1.8; dir.x += dx * k; dir.z += dz * k; } }
      dir.normalize();
      moveWithCollision(this.pos, dir.multiplyScalar(this.speed * dt), 0.35); settle(this);
    }
    // stuck detection: if barely moved for a while, follow the corridor map and side-step
    this.stuckT -= dt;
    if (this.stuckT <= 0) {
      if (this.speed > 0 && dist > 1.5 && this.pos.distanceTo(this.lastPos) < this.speed * 0.8 * 0.25) { this.unstick = 1.2; this.side = new THREE.Vector3(rnd(-1, 1), 0, rnd(-1, 1)); }
      this.lastPos.copy(this.pos); this.stuckT = 0.8;
    }
    return true;
  }
}

// ---------- navigation ----------
let flow = null, flowFrom = '';
function buildFlow() {
  const [pc, pr] = cellOf(player.pos.x, player.pos.z); const pf = NFL() > 1 ? (player.f || 0) : 0; const key = pc + ',' + pr + ',' + pf; if (key === flowFrom) return; flowFrom = key;
  const N = ROWS * COLS, NF = NFL();
  flow = new Int32Array(N * NF).fill(1e9); const q = [pf * N + pr * COLS + pc]; flow[q[0]] = 0;
  for (let qi = 0; qi < q.length; qi++) { const i = q[qi], f = Math.floor(i / N), rc = i - f * N, r = Math.floor(rc / COLS), c = rc - r * COLS, d = flow[i];
    for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nc = c + dc, nr = r + dr; if (nc < 0 || nr < 0 || nc >= COLS || nr >= ROWS || solidF(nc, nr, f)) continue; const j = f * N + nr * COLS + nc; if (flow[j] > d + 1) { flow[j] = d + 1; q.push(j); } }
    if (NF > 1 && mapAt(c, r, f) === '/') for (const g of [f - 1, f + 1]) { if (g < 0 || g >= NF || mapAt(c, r, g) !== '/') continue; const j = g * N + rc; if (flow[j] > d + 1) { flow[j] = d + 1; q.push(j); } } }
}
function flowDir(p, f = 0) {
  if (NFL() < 2) f = 0; const N = ROWS * COLS;
  const [c, r] = cellOf(p.x, p.z); let best = null, bd = flow?.[f * N + r * COLS + c] ?? 1e9;
  for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nc = c + dc, nr = r + dr; if (solidF(nc, nr, f)) continue; const d = flow?.[f * N + nr * COLS + nc] ?? 1e9; if (d < bd) { bd = d; best = [nc, nr]; } }
  if (NFL() > 1 && mapAt(c, r, f) === '/') for (const g of [f - 1, f + 1]) { if (g < 0 || g >= NFL() || mapAt(c, r, g) !== '/') continue; const d = flow?.[g * N + r * COLS + c] ?? 1e9; if (d < bd) { const s = STAIRS.find(s => s.c === c && r >= s.r0 && r <= s.r1 && s.f0 === Math.min(f, g)); if (!s) continue; const up = Math.sign(s.zt - s.zb); return new THREE.Vector3((s.c * CELL + CELL / 2 - p.x) * 0.6, 0, g > f ? up : -up); } }
  if (!best) return player.pos.clone().sub(p).setY(0);
  return centerOf(best[0], best[1]).sub(p).setY(0);
}
function walkable(a, b) {
  const dx = b.x - a.x, dz = b.z - a.z, L = Math.hypot(dx, dz), n = Math.ceil(L / 0.4); if (L < 1e-3) return true;
  const px = -dz / L * 0.4, pz = dx / L * 0.4;
  for (let i = 1; i < n; i++) { const x = a.x + dx * i / n, z = a.z + dz * i / n;
    for (const s of [-1, 0, 1]) { const [c, r] = cellOf(x + px * s, z + pz * s); if (solid(c, r)) return false; } }
  return true;
}
function los(a, b) {
  const dx = b.x - a.x, dz = b.z - a.z, n = Math.ceil(Math.hypot(dx, dz) / 0.5);
  const fa = NFL() > 1 ? floorOfY(a.y) : 0, fb = NFL() > 1 ? floorOfY(b.y) : 0;
  if (fa !== fb) { const lo = fa < fb ? a : b, lf = Math.min(fa, fb), hf = Math.max(fa, fb); const [lc, lr] = cellOf(lo.x, lo.z); for (let g = lf + 1; g <= hf; g++) { const ch = mapAt(lc, lr, g); if (ch !== ' ' && ch !== '/') return false; } }
  const f = Math.max(fa, fb);
  for (let i = 1; i < n; i++) { const x = a.x + dx * i / n, z = a.z + dz * i / n; const [c, r] = cellOf(x, z); if (wallF(c, r, f)) return false; }
  return true;
}
function resolveCollision(p, rad) {
  for (let it = 0; it < 4; it++) {
    const [c0, r0] = cellOf(p.x, p.z); let any = false;
    for (let r = r0 - 1; r <= r0 + 1; r++) for (let c = c0 - 1; c <= c0 + 1; c++) {
      if (!solid(c, r)) continue;
      const minx = c * CELL, maxx = minx + CELL, minz = r * CELL, maxz = minz + CELL;
      const cx = THREE.MathUtils.clamp(p.x, minx, maxx), cz = THREE.MathUtils.clamp(p.z, minz, maxz);
      const ox = p.x - cx, oz = p.z - cz, dd = Math.hypot(ox, oz);
      if (dd >= rad) continue; any = true;
      if (dd > 1e-5) { const k = (rad - dd) / dd; p.x += ox * k; p.z += oz * k; }
      else { const l = p.x - minx, rr = maxx - p.x, t = p.z - minz, b = maxz - p.z, m = Math.min(l, rr, t, b);
        if (m === l) p.x = minx - rad; else if (m === rr) p.x = maxx + rad; else if (m === t) p.z = minz - rad; else p.z = maxz + rad; }
    }
    if (!any) break;
  }
}
function moveWithCollision(p, d, rad) {
  const n = Math.max(1, Math.ceil(Math.hypot(d.x, d.z) / (rad * 0.5)));
  for (let i = 0; i < n; i++) { p.x += d.x / n; p.z += d.z / n; resolveCollision(p, rad); }
}

// ---------- projectiles ----------
const panGeo = (() => { const g = new THREE.Group(); const pan = new THREE.Mesh(new THREE.CylinderGeometry(.2, .16, .06, 18), new THREE.MeshStandardMaterial({ color: 0x222222, metalness: .7, roughness: .4 })); const h = new THREE.Mesh(new THREE.BoxGeometry(.05, .04, .3), new THREE.MeshStandardMaterial({ color: 0x8a5a2b })); h.position.z = .32; g.add(pan, h); return g; })();
const bagGeo = (() => { const g = new THREE.Group(); const b = new THREE.Mesh(new THREE.BoxGeometry(.32, .24, .12), new THREE.MeshStandardMaterial({ color: 0x1e7a5a, roughness: .5 })); const s = new THREE.Mesh(new THREE.TorusGeometry(.1, .015, 6, 16, Math.PI), new THREE.MeshStandardMaterial({ color: 0xd4a640, metalness: .8 })); s.position.y = .12; g.add(b, s); return g; })();
const boxGeo = (() => { const g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.BoxGeometry(.42, .36, .42), new THREE.MeshStandardMaterial({ color: 0xb3261e, roughness: .7 }))); const s = new THREE.Mesh(new THREE.BoxGeometry(.44, .05, .1), new THREE.MeshStandardMaterial({ color: 0x222222 })); s.position.y = .2; g.add(s); return g; })();
const bucketGeo = (() => { const g = new THREE.Group(); const b = new THREE.Mesh(new THREE.CylinderGeometry(.2, .15, .3, 16, 1, true), new THREE.MeshStandardMaterial({ color: 0x9aa3a8, metalness: .7, roughness: .4, side: THREE.DoubleSide })); const h = new THREE.Mesh(new THREE.TorusGeometry(.19, .01, 6, 16, Math.PI), new THREE.MeshStandardMaterial({ color: 0x555555 })); h.position.y = .15; g.add(b, h); return g; })();
const scissorsGeo = (() => { const g = new THREE.Group(); const m = new THREE.MeshStandardMaterial({ color: 0xd0d4d8, metalness: .9, roughness: .25 }); for (const s of [-1, 1]) { const bl = new THREE.Mesh(new THREE.BoxGeometry(.03, .01, .22), m); bl.rotation.y = s * .25; bl.position.z = .1; g.add(bl); const r = new THREE.Mesh(new THREE.TorusGeometry(.035, .01, 6, 12), new THREE.MeshStandardMaterial({ color: 0x111111 })); r.position.set(s * .04, 0, -.05); r.rotation.x = Math.PI / 2; g.add(r); } g.scale.setScalar(1.4); return g; })();
const armGeo = (() => { const g = new THREE.Group(); const skin = new THREE.MeshStandardMaterial({ color: 0x8a9a8c, roughness: .8 }); const a = new THREE.Mesh(new THREE.CapsuleGeometry(.05, .45, 4, 8), skin); a.rotation.x = Math.PI / 2; g.add(a); const h = new THREE.Mesh(new THREE.SphereGeometry(.07, 8, 6), skin); h.position.z = .3; h.scale.set(1, .6, 1.3); g.add(h); const st = new THREE.Mesh(new THREE.CircleGeometry(.05, 10), new THREE.MeshStandardMaterial({ color: 0x5a0a0a })); st.position.z = -.28; st.rotation.y = Math.PI; g.add(st); return g; })();
const forkGeo = (() => { const g = new THREE.Group(); const wood = new THREE.MeshStandardMaterial({ color: 0x6b4a2b, roughness: .9 }), iron = new THREE.MeshStandardMaterial({ color: 0x5a4030, metalness: .6, roughness: .6 }); const s = new THREE.Mesh(new THREE.CylinderGeometry(.02, .02, 1.3, 6), wood); s.rotation.x = Math.PI / 2; g.add(s); for (const x of [-.06, 0, .06]) { const t = new THREE.Mesh(new THREE.CylinderGeometry(.008, .008, .25, 5), iron); t.rotation.x = Math.PI / 2; t.position.set(x, 0, .75); g.add(t); } const b = new THREE.Mesh(new THREE.BoxGeometry(.14, .02, .02), iron); b.position.z = .63; g.add(b); return g; })();
const syringeGeo = (() => { const g = new THREE.Group(); const b = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, .22, 10), new THREE.MeshStandardMaterial({ color: 0xcfe8ff, transparent: true, opacity: .7, roughness: .1 })); b.rotation.x = Math.PI / 2; g.add(b); const n = new THREE.Mesh(new THREE.CylinderGeometry(.004, .004, .12, 4), new THREE.MeshStandardMaterial({ color: 0xdddddd, metalness: .9 })); n.rotation.x = Math.PI / 2; n.position.z = .17; g.add(n); const p = new THREE.Mesh(new THREE.CylinderGeometry(.035, .035, .02, 10), new THREE.MeshStandardMaterial({ color: 0xffffff })); p.rotation.x = Math.PI / 2; p.position.z = -.12; g.add(p); g.scale.setScalar(1.6); return g; })();
const briefcaseGeo = (() => { const g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.BoxGeometry(.45, .32, .12), new THREE.MeshStandardMaterial({ color: 0x6b3a1f, roughness: .6 }))); const h = new THREE.Mesh(new THREE.TorusGeometry(.06, .012, 6, 12, Math.PI), new THREE.MeshStandardMaterial({ color: 0x2a1a10 })); h.position.y = .16; g.add(h); return g; })();
const helmetGeo = (() => { const g = new THREE.Group(); const m = new THREE.MeshStandardMaterial({ color: 0xf2f2f2, roughness: .4 }); const d = new THREE.Mesh(new THREE.SphereGeometry(.16, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), m); g.add(d); const r = new THREE.Mesh(new THREE.CylinderGeometry(.2, .2, .015, 16), m); g.add(r); return g; })();
const agalGeo = (() => { const g = new THREE.Group(); const m = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: .6 }); for (const y of [-.015, .015]) { const t = new THREE.Mesh(new THREE.TorusGeometry(.12, .012, 6, 20), m); t.rotation.x = Math.PI / 2; t.position.y = y; g.add(t); } return g; })();
const slipperGeo = (() => { const g = new THREE.Group(); const m = new THREE.MeshStandardMaterial({ color: 0xe0b52a, roughness: .7 }); const sole = new THREE.Mesh(new THREE.BoxGeometry(.11, .03, .28), m); g.add(sole); const top = new THREE.Mesh(new THREE.SphereGeometry(.07, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), m); top.scale.set(.8, .7, 1.4); top.position.z = .05; g.add(top); return g; })();
const pistolGeo = (() => { const g = new THREE.Group(); const m = new THREE.MeshStandardMaterial({ color: 0x1b1b1b, metalness: .7, roughness: .4 }); const sl = new THREE.Mesh(new THREE.BoxGeometry(.04, .05, .2), m); g.add(sl); const gr = new THREE.Mesh(new THREE.BoxGeometry(.035, .11, .05), m); gr.position.set(0, -.07, -.06); gr.rotation.x = -.2; g.add(gr); g.scale.setScalar(1.5); return g; })();
const hammerGeo = (() => { const g = new THREE.Group(); const h = new THREE.Mesh(new THREE.CylinderGeometry(.018, .022, .34, 8), new THREE.MeshStandardMaterial({ color: 0x8a5a2b, roughness: .8 })); h.rotation.x = Math.PI / 2; g.add(h); const head = new THREE.Mesh(new THREE.BoxGeometry(.04, .045, .16), new THREE.MeshStandardMaterial({ color: 0x555a60, metalness: .8, roughness: .35 })); head.rotation.y = Math.PI / 2; head.position.z = .17; g.add(head); return g; })();
const violinGeo = (() => { const g = new THREE.Group(); const wood = new THREE.MeshStandardMaterial({ color: 0x7a3b14, roughness: .45 }); const body = new THREE.Mesh(new THREE.SphereGeometry(.12, 14, 10), wood); body.scale.set(1, .35, 1.6); g.add(body); const neck = new THREE.Mesh(new THREE.BoxGeometry(.03, .02, .28), new THREE.MeshStandardMaterial({ color: 0x1a1a1a })); neck.position.z = .3; g.add(neck); const scroll = new THREE.Mesh(new THREE.SphereGeometry(.025, 8, 6), wood); scroll.position.z = .45; g.add(scroll); return g; })();
const pipeGeo = (() => { const g = new THREE.Group(); const m = new THREE.MeshStandardMaterial({ color: 0x7a3a22, metalness: .7, roughness: .55 }); const p = new THREE.Mesh(new THREE.CylinderGeometry(.035, .035, .6, 10), m); p.rotation.x = Math.PI / 2; g.add(p); for (const z of [-.3, .3]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(.048, .048, .07, 10), m); c.rotation.x = Math.PI / 2; c.position.z = z; g.add(c); } return g; })();
const clipboardGeo = (() => { const g = new THREE.Group(); const b = new THREE.Mesh(new THREE.BoxGeometry(.24, .32, .015), new THREE.MeshStandardMaterial({ color: 0x6b4a2a, roughness: .7 })); g.add(b);
  const p = new THREE.Mesh(new THREE.PlaneGeometry(.2, .26), new THREE.MeshStandardMaterial({ color: 0xeeeae0, roughness: 1 })); p.position.z = .009; p.position.y = -.01; g.add(p);
  const c = new THREE.Mesh(new THREE.BoxGeometry(.1, .03, .03), new THREE.MeshStandardMaterial({ color: 0xb8bcc0, metalness: .9, roughness: .3 })); c.position.y = .15; g.add(c); g.scale.setScalar(1.4); return g; })();
const scalpelGeo = (() => { const g = new THREE.Group(); const steel = new THREE.MeshStandardMaterial({ color: 0xdfe4e8, metalness: 1, roughness: .15 });
  const h = new THREE.Mesh(new THREE.BoxGeometry(.016, .14, .008), steel); g.add(h); const bl = new THREE.Mesh(new THREE.ConeGeometry(.018, .07, 3), steel); bl.position.y = .105; bl.scale.z = .25; g.add(bl);
  const bd = new THREE.Mesh(new THREE.BoxGeometry(.02, .04, .009), new THREE.MeshStandardMaterial({ color: 0x8a0010, roughness: .3 })); bd.position.y = .09; g.add(bd); g.scale.setScalar(2.2); return g; })();
const bedpanGeo = (() => { const g = new THREE.Group(); const steel = new THREE.MeshStandardMaterial({ color: 0xc9ced2, metalness: .95, roughness: .25, side: THREE.DoubleSide });
  const pan = new THREE.Mesh(new THREE.CylinderGeometry(.22, .18, .07, 24, 1, true), steel); g.add(pan); const bot = new THREE.Mesh(new THREE.CircleGeometry(.18, 24), steel); bot.rotation.x = -Math.PI / 2; bot.position.y = -.035; g.add(bot);
  const hd = new THREE.Mesh(new THREE.BoxGeometry(.05, .03, .2), steel); hd.position.set(0, 0, .28); g.add(hd); g.scale.setScalar(1.3); return g; })();
const teddyGeo = (() => { const g = new THREE.Group(); const m = new THREE.MeshStandardMaterial({ color: 0x8a5a32, roughness: 1 }), d = new THREE.MeshStandardMaterial({ color: 0xc9a07a, roughness: 1 }), k = new THREE.MeshBasicMaterial({ color: 0x111111 }); const sp = (r, x, y, z, mat = m) => { const o = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 9), mat); o.position.set(x, y, z); g.add(o); return o; }; sp(.11, 0, 0, 0).scale.set(1, 1.15, .85); sp(.08, 0, .16, 0); sp(.03, -.06, .23, 0); sp(.03, .06, .23, 0); sp(.035, 0, .14, .065, d); sp(.012, -.03, .18, .07, k); sp(.012, .03, .18, .07, k); for (const s of [-1, 1]) { sp(.038, s * .11, .03, .02).scale.set(1, 1.5, 1); sp(.042, s * .06, -.12, .03); } g.scale.setScalar(1.3); return g; })();
const laptopGeo = (() => { const g = new THREE.Group(); const m = new THREE.MeshStandardMaterial({ color: 0x1a1c20, metalness: .6, roughness: .35 }); const b = new THREE.Mesh(new THREE.BoxGeometry(.34, .02, .24), m); g.add(b); const l = new THREE.Mesh(new THREE.BoxGeometry(.34, .23, .015), m); l.position.set(0, .11, -.12); l.rotation.x = -.35; g.add(l); const sc = new THREE.Mesh(new THREE.PlaneGeometry(.3, .19), new THREE.MeshBasicMaterial({ color: 0x3a8fd0 })); sc.position.set(0, .11, -.11); sc.rotation.x = -.35; g.add(sc); return g; })();
const mugGeo = (() => { const g = new THREE.Group(); const m = new THREE.MeshStandardMaterial({ color: 0xf2f0ea, roughness: .4 }); g.add(new THREE.Mesh(new THREE.CylinderGeometry(.055, .05, .11, 14), m)); const h = new THREE.Mesh(new THREE.TorusGeometry(.035, .01, 6, 12), m); h.position.x = .065; g.add(h); return g; })();
const phoneGeo = (() => { const g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.BoxGeometry(.08, .16, .01), new THREE.MeshStandardMaterial({ color: 0x111111, metalness: .5, roughness: .3 }))); const sc = new THREE.Mesh(new THREE.PlaneGeometry(.07, .14), new THREE.MeshBasicMaterial({ color: 0x2e5e8a })); sc.position.z = .006; g.add(sc); return g; })();
const THROW_GEO = { laptop: laptopGeo, mug: mugGeo, phone: phoneGeo, clipboard: clipboardGeo, scalpel: scalpelGeo, bedpan: bedpanGeo, teddy: teddyGeo, pipe: pipeGeo, violin: violinGeo, hammer: hammerGeo, agal: agalGeo, slipper: slipperGeo, pistol: pistolGeo, syringe: syringeGeo, briefcase: briefcaseGeo, helmet: helmetGeo, arm: armGeo, fork: forkGeo, pan: panGeo, bag: bagGeo, box: boxGeo, bucket: bucketGeo, scissors: scissorsGeo };
function throwAt(z) {
  const o = (THROW_GEO[z.t.throws] || bagGeo).clone();
  const from = z.pos.clone(); from.y += 1.5; const to = player.pos.clone(); to.y += 1.3; to.add(new THREE.Vector3(rnd(-.5, .5), 0, rnd(-.5, .5)));
  const T = from.distanceTo(to) / 9; o.position.copy(from); scene.add(o);
  projectiles.push({ o, from, to, T, t: 0 }); sfxWhoosh();
}
// ---------- special zombie effects ----------
const hazards = [];
const dotTex = canvasTex(64, 64, (g, w, h) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 31); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.6, 'rgba(255,255,255,.95)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.beginPath(); g.arc(32, 32, 31, 0, Math.PI * 2); g.fill(); });
const toxicMat = new THREE.SpriteMaterial({ map: dotTex, color: 0x7dff3a, transparent: true, opacity: .8, depthWrite: false });
function explodeBloater(z) {
  const p = z.pos.clone(); p.y += 1.1; sfxSplat(); sfxBoom();
  for (let i = 0; i < 40; i++) { const s = new THREE.Sprite(toxicMat); s.scale.setScalar(rnd(.15, .4)); s.position.copy(p); scene.add(s); gore.push({ s, v: new THREE.Vector3(rnd(-4, 4), rnd(1, 5), rnd(-4, 4)), t: 0 }); }
  const l = new THREE.PointLight(0x7dff3a, 30, 9, 2); l.position.copy(p); scene.add(l); hazards.push({ kind: 'flash', l, t: 0, life: .5 });
  const d = z.pos.distanceTo(player.pos);
  if (d < 3.8 && player.alive) { hurt(Math.round(30 * (1 - d / 4.5)) + 8, 'toxic'); toxicT = 2.5; }
  for (const o of zombies) if (o !== z && !o.dead && o.pos.distanceTo(z.pos) < 3.5) o.damage(80);
  z.obj.visible = false;
}
function spawnFire(p) {
  const g = new THREE.Group(); g.position.copy(p); g.position.y += 0.02; scene.add(g);
  const disc = new THREE.Mesh(new THREE.CircleGeometry(1.5, 24), new THREE.MeshBasicMaterial({ color: 0xff5a00, transparent: true, opacity: .45, blending: THREE.AdditiveBlending, depthWrite: false }));
  disc.rotation.x = -Math.PI / 2; g.add(disc);
  const l = new THREE.PointLight(0xff6a1a, 18, 7, 2); l.position.y = 1; g.add(l);
  hazards.push({ kind: 'fire', g, l, disc, t: 0, life: 5, tick: 0 }); sfxFire();
}
function callHorde(z, n) {
  const types = normalTypes();
  for (let i = 0; i < n; i++) { const off = new THREE.Vector3(rnd(-3, 3), 0, rnd(-3, 3)); const p = z.pos.clone().add(off); const [c, r] = cellOf(p.x, p.z); CF = z.f || 0; if (solid(c, r) || isStair(c, r, z.f || 0)) p.copy(z.pos); const nz = new Zombie(types[Math.floor(Math.random() * types.length)], p); nz.state = 'chase'; zombies.push(nz); }
  updateHud();
}
let toxicT = 0;
function updateHazards(dt) {
  for (let i = hazards.length - 1; i >= 0; i--) { const h = hazards[i]; h.t += dt;
    if (h.kind === 'flash') { h.l.intensity = 30 * (1 - h.t / h.life); if (h.t > h.life) { scene.remove(h.l); hazards.splice(i, 1); } continue; }
    // fire: flicker, embers, burns the player standing in it
    h.l.intensity = 14 + Math.sin(h.t * 31) * 4 + Math.random() * 3; h.disc.material.opacity = .35 + Math.random() * .15;
    if (Math.random() < .5) { const s = new THREE.Sprite(fireMat.clone()); s.scale.setScalar(rnd(.15, .45)); s.position.copy(h.g.position).add(new THREE.Vector3(rnd(-1.2, 1.2), .2, rnd(-1.2, 1.2))); scene.add(s); gore.push({ s, v: new THREE.Vector3(rnd(-.3, .3), rnd(1.5, 3), rnd(-.3, .3)), t: 0, up: true }); }
    h.tick -= dt; if (h.tick <= 0 && player.alive && h.g.position.distanceTo(player.pos.clone().setY(player.pos.y + 0.02)) < 1.6) { h.tick = 0.4; hurt(6, 'fire'); }
    if (h.t > h.life) { scene.remove(h.g); hazards.splice(i, 1); }
  }
  if (toxicT > 0) { toxicT -= dt; bctx.fillStyle = `rgba(90,200,40,${Math.min(.35, toxicT * .14)})`; bctx.fillRect(0, 0, blood.width, blood.height); }
}
const fireMat = new THREE.SpriteMaterial({ map: dotTex, color: 0xffa030, transparent: true, opacity: .9, blending: THREE.AdditiveBlending, depthWrite: false });
function updateProjectiles(dt) {
  for (let i = projectiles.length - 1; i >= 0; i--) {
    const p = projectiles[i]; p.t += dt; const k = p.t / p.T;
    p.o.position.lerpVectors(p.from, p.to, Math.min(k, 1.3)); p.o.position.y += Math.sin(Math.min(k, 1) * Math.PI) * 1.2;
    p.o.rotation.x += dt * 12; p.o.rotation.y += dt * 7;
    if (k >= 1 && !p.done) { p.done = true; const d = Math.hypot(p.o.position.x - player.pos.x, p.o.position.z - player.pos.z); if (d < 1.1 && Math.abs(p.to.y - 1.3 - player.pos.y) < 2 && player.alive) hurt(10, 'throw'); }
    if (k > 1.3 || p.o.position.y < p.to.y - 2) { scene.remove(p.o); projectiles.splice(i, 1); }
  }
}

// ---------- blood ----------
const gore = [];
const bloodMat = new THREE.SpriteMaterial({ map: dotTex, color: 0x8a0010, transparent: true, depthWrite: false });
function spawnBlood(p, n = 6, up = 0) { if (gore.length > 400) n = 1; for (let i = 0; i < n; i++) { const s = new THREE.Sprite(bloodMat); s.scale.setScalar(rnd(.05, .13)); s.position.copy(p); scene.add(s); gore.push({ s, v: new THREE.Vector3(rnd(-1.5, 1.5), rnd(.5, 2.5) + up, rnd(-1.5, 1.5)), t: 0 }); } }
// ---------- dismemberment ----------
const gibs = [];
const fleshMat = new THREE.MeshStandardMaterial({ color: 0x6a0d0d, roughness: .45, metalness: 0 });
const boneMat = new THREE.MeshStandardMaterial({ color: 0xd9cdb4, roughness: .7 });
function addGib(obj, piv, v, spin, life = 9) {
  gibs.push({ obj, piv, v, w: spin, t: 0, life });
  while (gibs.length > 14) { const g = gibs.shift(); scene.remove(g.obj); if (g.piv !== g.obj) scene.remove(g.piv); }
}
function spawnChunks(p, n, size) {
  for (let i = 0; i < n; i++) {
    const m = new THREE.Mesh(new THREE.DodecahedronGeometry(size * rnd(.6, 1.3), 0), Math.random() < .25 ? boneMat : fleshMat);
    m.position.copy(p); scene.add(m);
    addGib(m, m, new THREE.Vector3(rnd(-2.5, 2.5), rnd(1.5, 4), rnd(-2.5, 2.5)), new THREE.Vector3(rnd(-9, 9), rnd(-9, 9), rnd(-9, 9)), 6);
  }
}
// cut a real body part off: copy the zombie, keep only that bone's branch and throw it
function sever(z, boneName, up) {
  if (z.cuts[boneName] || !z.bones[boneName]) return;
  z.obj.updateMatrixWorld(true);
  const g = SkeletonUtils.clone(z.obj); scene.add(g); g.updateMatrixWorld(true);
  const bone = g.getObjectByName(boneName), hips = g.getObjectByName('Hips');
  for (const n in z.cuts) { const b = g.getObjectByName(n); if (b) b.scale.setScalar(z.cuts[n]); }
  const piv = new THREE.Group(); piv.position.copy(bone.getWorldPosition(new THREE.Vector3())); scene.add(piv); piv.updateMatrixWorld(true);
  piv.attach(bone); bone.scale.setScalar(bone.scale.x || 1);
  if (hips) hips.scale.setScalar(1e-4);
  const away = z.pos.clone().sub(player.pos).setY(0).normalize();
  addGib(g, piv, away.multiplyScalar(rnd(1.5, 3)).add(new THREE.Vector3(rnd(-1, 1), up + rnd(1, 2.5), rnd(-1, 1))), new THREE.Vector3(rnd(-8, 8), rnd(-8, 8), rnd(-8, 8)));
  z.cuts[boneName] = 1e-4; z.applyCuts();
  z.stumps.push({ bone: boneName === 'Head' ? 'Neck' : boneName, t: boneName === 'Head' ? 2.5 : 1.6, e: 0, up: boneName === 'Head' ? 3 : 0.5 });
  spawnBlood(piv.position, 18, 1); spawnChunks(piv.position, 3, 0.05); sfxSplat();
}
function updateGibs(dt) {
  for (let i = gibs.length - 1; i >= 0; i--) { const g = gibs[i]; g.t += dt; const p = g.piv;
    g.v.y -= 9.8 * dt; p.position.addScaledVector(g.v, dt);
    p.rotation.x += g.w.x * dt; p.rotation.y += g.w.y * dt; p.rotation.z += g.w.z * dt;
    if (p.position.y < 0.08) { p.position.y = 0.08; if (g.v.y < 0) g.v.y *= -0.25; g.v.x *= 0.5; g.v.z *= 0.5; g.w.multiplyScalar(0.5); }
    if (g.t > g.life) { p.position.y -= dt * 0.2; if (g.t > g.life + 2) { scene.remove(g.obj); if (p !== g.obj) scene.remove(p); gibs.splice(i, 1); } }
  }
}
function updateGore(dt) { updateGibs(dt); for (let i = gore.length - 1; i >= 0; i--) { const g = gore[i]; g.t += dt; if (!g.up) g.v.y -= 9 * dt; else if (g.s.material !== bloodMat) g.s.material.opacity = Math.max(0, 1 - g.t); g.s.position.addScaledVector(g.v, dt); if (g.s.position.y < 0.02 || g.t > 1.5) { scene.remove(g.s); gore.splice(i, 1); } } }
const drops = [];
function screenBlood(n) { for (let i = 0; i < n; i++) drops.push({ x: rnd(0, blood.width), y: rnd(0, blood.height), r: rnd(12, 55), a: 0.9, life: rnd(1.2, 2.2), t: 0, s: Math.random() }); }
function drawBlood(dt) {
  bctx.clearRect(0, 0, blood.width, blood.height);
  for (let i = drops.length - 1; i >= 0; i--) {
    const d = drops[i]; d.t += dt; const a = d.a * Math.max(0, 1 - d.t / d.life); if (a <= 0) { drops.splice(i, 1); continue; }
    bctx.fillStyle = `rgba(120,0,10,${a})`; bctx.beginPath(); bctx.arc(d.x, d.y + d.t * 18, d.r, 0, 7); bctx.fill();
    for (let k = 0; k < 5; k++) { const ang = d.s * 9 + k * 1.3; bctx.beginPath(); bctx.arc(d.x + Math.cos(ang) * d.r * 1.3, d.y + Math.sin(ang) * d.r * 1.3 + d.t * 18, d.r * .25, 0, 7); bctx.fill(); }
  }
  if (player.hp < 35 && player.alive) { const g = bctx.createRadialGradient(blood.width / 2, blood.height / 2, blood.height * .35, blood.width / 2, blood.height / 2, blood.height * .8); g.addColorStop(0, 'rgba(120,0,0,0)'); g.addColorStop(1, `rgba(120,0,0,${.5 - player.hp / 100})`); bctx.fillStyle = g; bctx.fillRect(0, 0, blood.width, blood.height); }
}
function hurt(d, kind) {
  player.hp = Math.max(0, player.hp - d); player.shake = kind === 'bite' ? 0.35 : 0.5;
  screenBlood(kind === 'throw' || kind === 'fire' || kind === 'toxic' ? 3 : 7); sfxHurt(); updateHud();
  if (player.hp <= 0) gameOver();
}

// ---------- shooting ----------
let target = null;
const reticle = document.getElementById('reticle');
function pickTarget() {
  const w = WEAPONS[weaponIdx]; const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
  let best = null, bs = 1e9;
  for (const z of zombies) {
    if (z.dead) continue; const c = z.pos.clone(); c.y += 1.2; const d = c.clone().sub(camera.position); const dist = d.length();
    if (dist > w.range) continue; d.normalize(); const ang = Math.acos(THREE.MathUtils.clamp(d.dot(fwd), -1, 1));
    const lim = z === target ? 0.6 : 0.42; if (ang > lim) continue; if (!los(camera.position, c)) continue;
    const s = ang * 4 + dist * 0.05; if (s < bs) { bs = s; best = z; }
  }
  target = best;
}
function updateShooting(dt) {
  const w = WEAPONS[weaponIdx]; fireCd -= dt;
  if (reloadT > 0) { reloadT -= dt; if (reloadT <= 0) { reloadT = 0; const take = Math.min(w.mag - ammo[weaponIdx], reserve[weaponIdx]); ammo[weaponIdx] += take; reserve[weaponIdx] -= take; updateAmmo(); } }
  pickTarget();
  if (target) {
    const p = target.pos.clone(); p.y += 1.15; p.project(camera);
    reticle.style.left = ((p.x + 1) / 2 * innerWidth) + 'px'; reticle.style.top = ((1 - p.y) / 2 * innerHeight) + 'px'; reticle.classList.add('lock');
    if (w.spin) spin = Math.min(w.spin, spin + dt);
    if (reloadT <= 0 && fireCd <= 0 && (!w.spin || spin >= w.spin)) { if (ammo[weaponIdx] > 0) { fire(w); fireCd = w.rate; ammo[weaponIdx]--; updateAmmo(); if (!ammo[weaponIdx]) startReload(); } else startReload(); }
  } else { reticle.style.left = '50%'; reticle.style.top = '50%'; reticle.classList.remove('lock'); spin = Math.max(0, spin - dt * 0.5); }
}
function fire(w) {
  const dist = target.pos.distanceTo(player.pos);
  const dmgBy = {};
  for (let i = 0; i < w.pellets; i++) {
    const hitChance = w.pellets > 1 ? THREE.MathUtils.clamp(1.15 - dist / w.range, 0.15, 1) : THREE.MathUtils.clamp(1.05 - dist / (w.range * 1.6), 0.55, 1);
    if (Math.random() >= hitChance) continue;
    const r = Math.random(); const headP = w.id === 'rifle' ? 0.3 : 0.18;
    const zone = r < headP ? 'head' : r < headP + 0.24 ? (Math.random() < .5 ? 'armL' : 'armR') : 'body';
    dmgBy[zone] = (dmgBy[zone] || 0) + w.dmg;
  }
  for (const z in dmgBy) target.damage(dmgBy[z] * (Math.random() < 0.1 ? 1.6 : 1), z);
  gunKick = w.kick; muzzleLight.intensity = 25 * w.flash; flashSprite.visible = true; flashSprite.scale.setScalar(0.25 * w.flash * rnd(.8, 1.2)); flashSprite.material.rotation = rnd(0, 6);
  sfxShot(w);
}

// ---------- input ----------
const input = { mx: 0, mz: 0, keys: {} };
const joy = document.getElementById('joy'), knob = joy.firstElementChild;
let joyId = null, joyO = null, lookId = null, lookLast = null;
canvas.addEventListener('pointerdown', e => {
  if (!started) return;
  if (e.clientX < innerWidth * 0.45 && joyId === null) { joyId = e.pointerId; joyO = [e.clientX, e.clientY]; joy.style.display = 'block'; joy.style.left = (e.clientX - 60) + 'px'; joy.style.top = (e.clientY - 60) + 'px'; }
  else if (lookId === null) { lookId = e.pointerId; lookLast = [e.clientX, e.clientY]; }
  canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener('pointermove', e => {
  if (e.pointerId === joyId) { let dx = e.clientX - joyO[0], dy = e.clientY - joyO[1]; const l = Math.hypot(dx, dy), m = 50; if (l > m) { dx *= m / l; dy *= m / l; } knob.style.transform = `translate(${dx}px,${dy}px)`; input.mx = dx / m; input.mz = dy / m; }
  else if (e.pointerId === lookId) { const s = e.pointerType === 'mouse' ? 0.0045 : 0.006; player.yaw -= (e.clientX - lookLast[0]) * s; player.pitch = THREE.MathUtils.clamp(player.pitch - (e.clientY - lookLast[1]) * s, -1.1, 1.1); lookLast = [e.clientX, e.clientY]; }
});
const endP = e => { if (e.pointerId === joyId) { joyId = null; input.mx = input.mz = 0; joy.style.display = 'none'; knob.style.transform = ''; } if (e.pointerId === lookId) lookId = null; };
canvas.addEventListener('pointerup', endP); canvas.addEventListener('pointercancel', endP);
addEventListener('keydown', e => { input.keys[e.code] = true; if (e.code === 'KeyQ') nextWeapon(); });
addEventListener('keyup', e => { input.keys[e.code] = false; });
function nextWeapon() { equip((weaponIdx + 1) % WEAPONS.length); }
document.getElementById('wbtn').addEventListener('click', nextWeapon);
rbtn.addEventListener('click', startReload);
addEventListener('keydown', e => { if (e.code === 'KeyR') startReload(); });

// ---------- audio ----------
let ac = null, noiseBuf = null;
function initAudio() {
  try { ac = new (window.AudioContext || window.webkitAudioContext)(); noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } catch { ac = null; }
}
function noise(dur, freq, gain, type = 'lowpass', q = 0.7) {
  if (!ac) return; const t = ac.currentTime; const s = ac.createBufferSource(); s.buffer = noiseBuf; s.playbackRate.value = rnd(.9, 1.1);
  const f = ac.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q; const g = ac.createGain();
  g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur); s.connect(f).connect(g).connect(ac.destination); s.start(t, rnd(0, .5)); s.stop(t + dur);
}
function tone(f0, f1, dur, gain, type = 'sine') {
  if (!ac) return; const t = ac.currentTime; const o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  const g = ac.createGain(); g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + dur);
}
function sfxShot(w) { const [f, d] = w.snd; const p = rnd(.92, 1.08); noise(d * 2.2, f * 3 * p, 0.55); noise(d * 4, f * p, 0.5); tone(140 * p, 40, d * 2.5, 0.5); if (w.id === 'shotgun') setTimeout(() => { noise(.08, 2500, .25, 'bandpass', 3); setTimeout(() => noise(.08, 1800, .25, 'bandpass', 3), 140); }, 300); }
function sfxGroan(v, len) { if (!ac || v <= 0.02) return; const t = ac.currentTime; const o = ac.createOscillator(); o.type = 'sawtooth'; const base = rnd(70, 110); o.frequency.setValueAtTime(base, t); o.frequency.linearRampToValueAtTime(base * rnd(.6, .8), t + len);
  const lfo = ac.createOscillator(); lfo.frequency.value = rnd(5, 9); const lg = ac.createGain(); lg.gain.value = 12; lfo.connect(lg).connect(o.frequency);
  const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = rnd(400, 700); f.Q.value = 2; const g = ac.createGain(); g.gain.setValueAtTime(0.001, t); g.gain.linearRampToValueAtTime(v * .35, t + .15); g.gain.exponentialRampToValueAtTime(.001, t + len);
  o.connect(f).connect(g).connect(ac.destination); o.start(t); lfo.start(t); o.stop(t + len); lfo.stop(t + len); }
function sfxHurt() { noise(.25, 900, .5, 'bandpass', 1.5); tone(220, 90, .3, .25, 'square'); }
function sfxReload(w) { const T = w.reload * 1000; noise(.06, 3000, .35, 'bandpass', 4); setTimeout(() => noise(.05, 1400, .3, 'bandpass', 5), 180); setTimeout(() => { noise(.07, 2600, .4, 'bandpass', 4); tone(900, 500, .05, .12, 'square'); }, T * 0.6); setTimeout(() => { noise(.05, 3500, .45, 'bandpass', 5); setTimeout(() => noise(.06, 2200, .4, 'bandpass', 5), 90); }, T * 0.9); }
function sfxSplat() { noise(.18, 500, .45, 'lowpass', 1); setTimeout(() => noise(.12, 1200, .25, 'bandpass', 2), 60); }
function sfxScream(dist) { if (!ac) return; const t = ac.currentTime; const v = Math.max(.25, 1 - dist / 20); for (const f of [620, 930, 1240]) { const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f * rnd(.95, 1.05), t); o.frequency.linearRampToValueAtTime(f * 1.4, t + .4); o.frequency.linearRampToValueAtTime(f * .7, t + 1.5); const g = ac.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.12 * v, t + .08); g.gain.linearRampToValueAtTime(0, t + 1.6); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + 1.7); } noise(1.4, 3000, .25 * v, 'bandpass', 2); }
function sfxBoom() { noise(.6, 300, .8); tone(90, 30, .5, .6); }
function sfxSmash() { noise(.25, 500, .7); tone(70, 40, .3, .5); }
function sfxFire() { noise(2.5, 900, .2, 'bandpass', .8); }
function sfxGlass(dist) { const v = Math.max(0.15, 1 - dist / 25); noise(.6, 5000, .55 * v, 'highpass', .7); noise(.25, 1800, .4 * v, 'bandpass', 2); tone(140, 60, .2, .3 * v);
  for (let i = 0; i < 9; i++) setTimeout(() => tone(rnd(2600, 6000), rnd(1800, 3500), rnd(.05, .12), .1 * v, 'triangle'), 60 + i * rnd(25, 70)); }
function sfxTink(dist) { if (dist > 20) return; tone(rnd(3000, 6500), rnd(2500, 4000), .06, .05 * (1 - dist / 20), 'triangle'); }
function sfxThud(v) { tone(95, 38, .3, .6 * v); noise(.25, 350, .45 * v); }
function sfxWhoosh() { noise(.4, 600, .15, 'bandpass', 4); }

// ---------- HUD ----------
const hpBar = document.querySelector('#hp .t i'), stats = document.getElementById('stats'), msg = document.getElementById('msg');
function updateHud() { hpBar.style.width = player.hp + '%'; const alive = zombies.filter(z => !z.dead).length + spawnQueue + specialQueue.length + pendingDrops.length; stats.textContent = `الموجة ${wave} · فاضل ${alive} زومبي · قتلت ${kills}`; }
let msgT = 0; function say(t, d = 2.2) { msg.textContent = t; msg.style.opacity = 1; msgT = d; }

// ---------- ads (AdMob through Capacitor; nothing shows on the web) ----------
const ADS = { inter: 'ca-app-pub-2190356904946294/5597817624', reward: 'ca-app-pub-2190356904946294/7298746255' };
const AdMob = window.Capacitor?.isNativePlatform?.() ? window.Capacitor.Plugins?.AdMob : null;
let adsReady = false, interLoaded = false, rewardLoaded = false, lastInter = 0, rewarded = false, revived = false;
async function initAds() {
  if (!AdMob || adsReady) return;
  try {
    await AdMob.initialize({ maxAdContentRating: 'T' }); adsReady = true;
    AdMob.addListener('onRewardedVideoAdReward', () => { rewarded = true; });
    AdMob.addListener('onRewardedVideoAdDismissed', () => { if (rewarded) revive(); rewarded = false; loadReward(); });
    loadInter(); loadReward();
  } catch (e) { adsReady = false; }
}
async function loadInter() { try { await AdMob.prepareInterstitial({ adId: ADS.inter }); interLoaded = true; } catch { interLoaded = false; setTimeout(loadInter, 45000); } }
async function loadReward() { try { await AdMob.prepareRewardVideoAd({ adId: ADS.reward }); rewardLoaded = true; } catch { rewardLoaded = false; setTimeout(loadReward, 45000); } updateRevive(); }
async function showInter() {
  if (!adsReady || !interLoaded || performance.now() - lastInter < 150000) return; // at most one every 2.5 minutes
  interLoaded = false; lastInter = performance.now(); try { await AdMob.showInterstitial(); } catch {} loadInter();
}
function updateRevive() { const b = document.getElementById('revive'); if (b) b.style.display = adsReady && rewardLoaded && !revived && !player.alive ? 'inline-block' : 'none'; }
async function watchToRevive() { if (!adsReady || !rewardLoaded || revived) return; rewardLoaded = false; rewarded = false; updateRevive(); try { await AdMob.showRewardVideoAd(); } catch { loadReward(); } }
function revive() {
  revived = true; player.hp = 100; player.alive = true; document.getElementById('over').style.display = 'none';
  for (const z of zombies) if (!z.dead && z.pos.distanceTo(player.pos) < 7) z.damage(99999, 'body'); // shockwave clears the zombies around you
  player.shake = 0.6; say('رجعت للحياة! كمّل', 2); updateHud();
}

// ---------- waves ----------
// zombies come from every direction, mostly from where the player is NOT looking
function spawnPoint() {
  buildFlow();
  const fwd = new THREE.Vector3(-Math.sin(player.yaw), 0, -Math.cos(player.yaw));
  const cand = []; let wsum = 0; const N = ROWS * COLS;
  for (let f = 0; f < NFL(); f++) for (let r = 1; r < ROWS - 1; r++) for (let c = 1; c < COLS - 1; c++) {
    if (solidF(c, r, f) || isStair(c, r, f) || flow[f * N + r * COLS + c] >= 1e9) continue;
    const p = centerOf(c, r); p.y = f * FL; const d = p.clone().sub(player.pos); const dy = Math.abs(d.y); d.y = 0; const dist = d.length();
    if (dist + dy < 12 || dist > 28) continue;
    const dot = d.normalize().dot(fwd); // 1 = in front
    const w = (dot > 0.5 ? 0.4 : dot > -0.2 ? 2 : 3) * (f ? 0.8 : 1); cand.push([p, w]); wsum += w;
  }
  if (!cand.length) return spawns[Math.floor(Math.random() * spawns.length)].clone();
  let k = Math.random() * wsum; for (const [p, w] of cand) { if ((k -= w) <= 0) return p.clone().add(new THREE.Vector3(rnd(-1, 1), 0, rnd(-1, 1))); }
  return cand[0][0].clone();
}
let spawnQueue = 0, spawnT = 0, specialQueue = [], pendingDrops = [], dropSaid = false;
// ---- second-floor window smash + jump ----
const shards = [], holes = [];
const shardMat = new THREE.MeshStandardMaterial({ color: 0xcfe8ff, transparent: true, opacity: 0.55, roughness: 0.05, metalness: 0.6, side: THREE.DoubleSide, depthWrite: false });
const shardGeos = [0, 1, 2].map(() => { const g = new THREE.BufferGeometry(); const a = rnd(.05, .14), b2 = rnd(.08, .22); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, a, rnd(-.02, .05), 0, rnd(-.04, a), b2, 0], 3)); g.computeVertexNormals(); return g; });
const holeTex = canvasTex(256, 256, (g, w, h) => {
  // jagged dark opening with cracked glass round the edge
  g.clearRect(0, 0, w, h); const pts = []; for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2, rr = rnd(70, 118); pts.push([w / 2 + Math.cos(a) * rr * 0.8, h / 2 + Math.sin(a) * rr]); }
  g.fillStyle = 'rgba(205,230,255,.55)'; g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x * 1.06 - 7, y * 1.06 - 7) : g.moveTo(x * 1.06 - 7, y * 1.06 - 7)); g.fill();
  g.fillStyle = '#050307'; g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fill();
  g.strokeStyle = 'rgba(235,248,255,.9)'; g.lineWidth = 2.2;
  for (const [x, y] of pts) { g.beginPath(); g.moveTo(x, y); let px = x, py = y; for (let s = 0; s < 3; s++) { px += (x - w / 2) * rnd(.08, .2) + rnd(-6, 6); py += (y - h / 2) * rnd(.08, .2) + rnd(-6, 6); g.lineTo(px, py); } g.stroke(); }
});
const holeMat = new THREE.MeshBasicMaterial({ map: holeTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
function breakWindow(b) {
  const hole = new THREE.Mesh(new THREE.PlaneGeometry(b.hw || 2.1, b.hh || 2.3), holeMat);
  hole.position.copy(b.p).addScaledVector(b.n, b.hy ? 0.45 : -0.43); hole.position.y = b.hy || 6.35; hole.lookAt(hole.position.clone().add(b.n)); hole.rotation.z += rnd(-.3, .3); scene.add(hole); holes.push(hole);
  while (holes.length > 12) scene.remove(holes.shift());
  const t = new THREE.Vector3(-b.n.z, 0, b.n.x);
  for (let i = 0; i < 26; i++) {
    const m = new THREE.Mesh(shardGeos[i % 3], shardMat); m.position.copy(hole.position).addScaledVector(t, rnd(-.7, .7)); m.position.y += rnd(-.8, .8) * ((b.hh || 2.3) / 2.3);
    scene.add(m); shards.push({ m, v: b.n.clone().multiplyScalar(rnd(1.5, 4.5)).addScaledVector(t, rnd(-1.5, 1.5)).setY(rnd(-.5, 2.5)), w: new THREE.Vector3(rnd(-12, 12), rnd(-12, 12), rnd(-12, 12)), t: 0, rest: false });
  }
  while (shards.length > 160) scene.remove(shards.shift().m);
  sfxGlass(b.p.distanceTo(player.pos));
}
function updateShards(dt) {
  for (let i = shards.length - 1; i >= 0; i--) { const s = shards[i]; s.t += dt;
    if (!s.rest) { s.v.y -= 9.8 * dt; s.m.position.addScaledVector(s.v, dt); s.m.rotation.x += s.w.x * dt; s.m.rotation.y += s.w.y * dt; s.m.rotation.z += s.w.z * dt;
      if (s.m.position.y < 0.012) { s.m.position.y = 0.012; s.rest = true; s.m.rotation.set(-Math.PI / 2, 0, rnd(0, 6)); if (Math.random() < .3) sfxTink(s.m.position.distanceTo(player.pos)); } }
    if (s.t > 25) { scene.remove(s.m); shards.splice(i, 1); } }
}
const dustMat = new THREE.SpriteMaterial({ map: dotTex, color: 0x9a8f86, transparent: true, opacity: .35, depthWrite: false });
function landDust(p) { for (let i = 0; i < 10; i++) { const s = new THREE.Sprite(dustMat.clone()); s.scale.setScalar(rnd(.3, .7)); s.position.set(p.x + rnd(-.3, .3), .15, p.z + rnd(-.3, .3)); scene.add(s); gore.push({ s, v: new THREE.Vector3(rnd(-2, 2), rnd(.2, .8), rnd(-2, 2)), t: 0, up: true }); } }
function dropZombie(type) {
  const fwd = new THREE.Vector3(-Math.sin(player.yaw), 0, -Math.cos(player.yaw)); const cand = []; let wsum = 0;
  for (const b of balcony) { const d = b.p.clone().setY(0).sub(player.pos.clone().setY(0)); const dist = d.length(); if (dist < 5 || dist > 17 || (MAP2 && Math.hypot(b.p.x - player.pos.x, b.p.z - player.pos.z) < 7 && player.f)) continue;
    const w = d.normalize().dot(fwd) > 0.35 ? 4 : 1; cand.push([b, w]); wsum += w; }
  if (!cand.length) return false;
  let k = Math.random() * wsum, b = cand[0][0]; for (const [x, w] of cand) if ((k -= w) <= 0) { b = x; break; }
  const from = b.p.clone(); let to = from.clone().addScaledVector(b.n, rnd(1.8, 2.8)).setY(0); { CF = 0; const [c, r] = cellOf(to.x, to.z); if (solid(c, r) || isStair(c, r)) to = from.clone().addScaledVector(b.n, 0.9).setY(0); }
  const z = new Zombie(type, from); z.state = 'drop'; z.obj.rotation.y = Math.atan2(b.n.x, b.n.z);
  z.drop = { t: 0, wait: rnd(.55, 1.0), T: rnd(.75, .9), from, to, n: b.n.clone(), jumped: false };
  zombies.push(z); breakWindow(b);
  if (!dropSaid) { dropSaid = true; say('بيكسّروا القزاز وبينطّوا من الدور التاني!', 2.4); }
  return true;
}
function updateDrops(dt) { for (let i = pendingDrops.length - 1; i >= 0; i--) { const d = pendingDrops[i]; d.t -= dt; if (d.t <= 0) { pendingDrops.splice(i, 1); if (!dropZombie(d.type)) { const z = new Zombie(d.type, spawnPoint()); z.state = 'chase'; zombies.push(z); } } } }
const normalTypes = () => { const t = Object.keys(ZTYPES).filter(k => !ZTYPES[k].special && assets.z[k] && (!ZTYPES[k].hosp || LEVEL === 'hospital') && (!ZTYPES[k].office || LEVEL === 'office')); if (LEVEL === 'office') for (const k of ['businessman', 'manager', 'officegirl', 'businessman', 'officegirl']) if (assets.z[k]) t.push(k, k, k); if (LEVEL === 'hospital') for (const k of ['nurse', 'doctor', 'surgeon', 'patient']) if (assets.z[k]) t.push(k, k, k); return t; };
const SPECIAL_ORDER = ['bloater', 'burner', 'screamer', 'brute'];

const ammoBoxes = [];
const ammoCanGeo = (() => { const g = new THREE.Group();
  const can = new THREE.Mesh(new THREE.BoxGeometry(.5, .3, .26), new THREE.MeshStandardMaterial({ color: 0x4a5a2a, metalness: .5, roughness: .5, emissive: 0x1a2208 }));
  const lid = new THREE.Mesh(new THREE.BoxGeometry(.52, .04, .28), new THREE.MeshStandardMaterial({ color: 0x3a4820, metalness: .6, roughness: .4 })); lid.position.y = .17; can.add(lid);
  g.add(can);
  const brass = new THREE.MeshStandardMaterial({ color: 0xe0b040, metalness: .95, roughness: .25, emissive: 0x553300 }), tip = new THREE.MeshStandardMaterial({ color: 0xc06a30, metalness: .9, roughness: .3 });
  for (let i = 0; i < 5; i++) { const b = new THREE.Group(); const c = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, .16, 10), brass); const t = new THREE.Mesh(new THREE.ConeGeometry(.03, .07, 10), tip); t.position.y = .115; b.add(c, t); b.position.set(-.16 + i * .08, .27, 0); g.add(b); }
  return g; })();
function addAmmoBox(p) {
  const g = ammoCanGeo.clone(); const by = p.y || 0; g.position.set(p.x, by + .9, p.z); scene.add(g);
  const l = new THREE.PointLight(0xffc040, 4, 4, 2); l.position.y = .3; g.add(l);
  ammoBoxes.push({ g, p: new THREE.Vector3(p.x, by, p.z) });
  while (ammoBoxes.length > 8) scene.remove(ammoBoxes.shift().g);
}
function randomFloorNear(minD, maxD) {
  CF = 0;
  for (let k = 0; k < 60; k++) { const r = Math.floor(Math.random() * MAP.length), c = Math.floor(Math.random() * MAP[r].length); if (solid(c, r) || MAP[r][c] === ' ') continue; const p = centerOf(c, r); const d = p.distanceTo(player.pos); if (d >= minD && d <= maxD) return p; }
  return null;
}
function updateAmmoBoxes(dt) {
  const t = performance.now() / 300;
  for (let i = ammoBoxes.length - 1; i >= 0; i--) { const a = ammoBoxes[i]; a.g.rotation.y += dt * 2; a.g.position.y = a.p.y + .9 + Math.sin(t + i) * .1;
    if (player.alive && Math.hypot(a.p.x - player.pos.x, a.p.z - player.pos.z) < 1.3 && Math.abs(a.p.y - player.pos.y) < 2) { scene.remove(a.g); ammoBoxes.splice(i, 1); for (let j = 0; j < WEAPONS.length; j++) reserve[j] += WEAPONS[j].mag * (j === weaponIdx ? 2 : 1); say('+ذخيرة', 1.2); sfxReload(WEAPONS[weaponIdx]); updateAmmo(); if (!ammo[weaponIdx]) startReload(); } }
}
function nextWave() {
  wave++; spawnQueue = Math.min(30, 4 + wave * 3 + (LEVEL === 'office' ? 3 : LEVEL === 'hospital' ? 2 : 0)); spawnT = 0.5;
  specialQueue = [];
  if (wave >= 2) specialQueue.push(SPECIAL_ORDER[(wave - 2) % 4]);
  for (let i = 0; i < Math.floor(wave / 4); i++) specialQueue.push(SPECIAL_ORDER[Math.floor(Math.random() * 4)]);
  specialQueue = specialQueue.filter(k => assets.z[k]);
  say(`الموجة ${wave}`); updateHud();
  for (const m of medkits) { m.taken = false; m.g.visible = true; }
  for (let i = 0; i < 2 + (wave > 3 ? 1 : 0); i++) { const p = randomFloorNear(6, 30); if (p) addAmmoBox(p); }
}
function updateSpawns(dt) {
  if (spawnQueue <= 0) return; spawnT -= dt; if (spawnT > 0) return;
  const types = normalTypes();
  // a special zombie joins about halfway through the wave
  if (specialQueue.length && spawnQueue <= Math.ceil((4 + wave * 3) / 2)) { const k = specialQueue.shift(); const z = new Zombie(k, spawnPoint()); z.state = 'chase'; zombies.push(z); say({ brute: 'العملاق جاي!', bloater: 'المنفوخ! اقتله من بعيد', burner: 'المحروق جاي بسرعة!', screamer: 'خلي بالك من الصريخ!' }[k], 2); }
  // spawn in small groups (2-4) from one side, so the player has to turn and back off
  const g = Math.min(spawnQueue, 2 + Math.floor(Math.random() * 3)); const base = spawnPoint();
  // more and more of them come down from the second floor as the waves go on
  if (Math.random() < Math.min(0.6, 0.28 + wave * 0.06)) { for (let i = 0; i < g; i++) pendingDrops.push({ t: i * rnd(.5, 1.1), type: types[Math.floor(Math.random() * types.length)] }); spawnQueue -= g; spawnT = rnd(2.5, 5) * Math.max(0.5, 1 - wave * 0.07); updateHud(); return; }
  for (let i = 0; i < g; i++) { const z = new Zombie(types[Math.floor(Math.random() * types.length)], base.clone().add(new THREE.Vector3(rnd(-2, 2), 0, rnd(-2, 2)))); z.state = 'chase'; zombies.push(z); }
  spawnQueue -= g; spawnT = rnd(2.5, 5) * Math.max(0.5, 1 - wave * 0.07); updateHud();
}
function gameOver() { player.alive = false; document.getElementById('overtxt').textContent = `وصلت للموجة ${wave} وقتلت ${kills} زومبي`; let rated = false; try { rated = !!localStorage.getItem('zd_rated'); } catch {} document.getElementById('rate').style.display = wave >= 3 && !rated ? 'block' : 'none'; setTimeout(updateRevive, 950); setTimeout(() => document.getElementById('over').style.display = 'grid', 900); }
function restart() {
  for (let i = 0; i < WEAPONS.length; i++) { ammo[i] = WEAPONS[i].mag; reserve[i] = WEAPONS[i].mag * 3; } reloadT = 0; for (const a of ammoBoxes) scene.remove(a.g); ammoBoxes.length = 0;
  for (const z of zombies) scene.remove(z.obj); zombies.length = 0; for (const p of projectiles) scene.remove(p.o); projectiles.length = 0; for (const h of hazards) scene.remove(h.g || h.l); hazards.length = 0; specialQueue = []; pendingDrops = []; toxicT = 0; for (const s of shards) scene.remove(s.m); shards.length = 0; for (const h of holes) scene.remove(h); holes.length = 0;
  revived = false; wave = 0; kills = 0; player.hp = 100; player.alive = true; player.yaw = 0; player.pitch = 0;
  const s = MAP.findIndex(r => r.includes('@')); player.pos.copy(centerOf(MAP[s].indexOf('@'), s)); player.f = 0; player.safeF = 0; player.safe.copy(player.pos); CF = 0; resetDoors();
  for (const m of medkits) { m.taken = false; m.g.visible = true; }
  drops.length = 0; document.getElementById('over').style.display = 'none'; nextWave();
}
document.getElementById('again').addEventListener('click', () => { showInter(); restart(); });
document.getElementById('revive').addEventListener('click', watchToRevive);
document.getElementById('ratebtn').addEventListener('click', () => { try { localStorage.setItem('zd_rated', '1'); } catch {} document.getElementById('rate').style.display = 'none'; });

// ---------- loop ----------
const clock = new THREE.Clock(); let dbgT = 0;
function tick() {
  requestAnimationFrame(tick);
  const dt = Math.min(clock.getDelta(), 0.05);
  if (started) {
    // movement
    const k = input.keys; let mx = input.mx + (k.KeyD ? 1 : 0) - (k.KeyA ? 1 : 0), mz = input.mz + (k.KeyS ? 1 : 0) - (k.KeyW ? 1 : 0);
    const len = Math.hypot(mx, mz); if (len > 1) { mx /= len; mz /= len; }
    if (player.alive && len > 0.05) {
      const back = mz > 0 ? 0.7 : 1; const sp = 4.2 * back;
      const f = new THREE.Vector3(-Math.sin(player.yaw), 0, -Math.cos(player.yaw)), r = new THREE.Vector3(Math.cos(player.yaw), 0, -Math.sin(player.yaw));
      const d = f.multiplyScalar(-mz).add(r.multiplyScalar(mx)).multiplyScalar(sp * dt); CF = player.f; moveWithCollision(player.pos, d, 0.4); { const [pc, pr] = cellOf(player.pos.x, player.pos.z); if (solid(pc, pr)) { player.pos.copy(player.safe); player.f = player.safeF ?? player.f; } else { settle(player); player.safe.copy(player.pos); player.safeF = player.f; } } player.bob += dt * 9 * Math.min(1, len);
    }
    // pickups
    for (const m of medkits) { if (m.taken) continue; m.g.rotation.y += dt * 2; m.g.position.y = m.p.y + 1.0 + Math.sin(performance.now() / 300) * .12; if (Math.hypot(m.p.x - player.pos.x, m.p.z - player.pos.z) < 1.3 && Math.abs(m.p.y - player.pos.y) < 2 && player.hp < 100) { m.taken = true; m.g.visible = false; player.hp = Math.min(100, player.hp + 40); say('+٤٠ صحة', 1.2); updateHud(); } }
    player.shake = Math.max(0, player.shake - dt);
    const sh = player.shake * 0.25;
    camera.position.set(player.pos.x + rnd(-sh, sh) * .3, player.pos.y + 1.62 + Math.sin(player.bob) * 0.035 + rnd(-sh, sh) * .2, player.pos.z);
    camera.rotation.set(player.pitch + rnd(-sh, sh) * .1, player.yaw, 0);
    if (!player.alive) { camera.position.y = Math.max(player.pos.y + 0.4, camera.position.y - 1.2); camera.rotation.z = 0.5; }
    buildFlow();
    for (let i = zombies.length - 1; i >= 0; i--) if (!zombies[i].update(dt)) { scene.remove(zombies[i].obj); zombies.splice(i, 1); }
    // separation
    for (let i = 0; i < zombies.length; i++) for (let j = i + 1; j < zombies.length; j++) { const a = zombies[i], b = zombies[j]; if (a.dead || b.dead || a.state === 'drop' || b.state === 'drop' || Math.abs(a.pos.y - b.pos.y) > 1.5) continue; const d = a.pos.clone().sub(b.pos); d.y = 0; const l = d.length(); if (l < 0.75 && l > 1e-3) { d.multiplyScalar((0.75 - l) / l * 0.5); a.pos.add(d); b.pos.sub(d); } }
    if (player.alive) { updateShooting(dt); if (!paused) updateSpawns(dt); }
    updateDrops(dt); updateShards(dt); updateProjectiles(dt); updateDoors(dt); updateAmmoBoxes(dt); updateGore(dt); updateHazards(dt);
    // weapon sway / recoil
    gunKick = Math.max(0, gunKick - dt * 0.6);
    if (gun) { const W = WEAPONS[weaponIdx]; const rl = reloadT > 0 ? Math.sin(Math.PI * (1 - reloadT / W.reload)) : 0; gun.position.z = gunKick * 1.5; gun.rotation.x = gunKick * 3 - rl * 0.9; gun.rotation.z = rl * 0.5; gun.position.y = Math.sin(player.bob * 0.5) * 0.008 - rl * 0.22; }
    muzzleLight.intensity = Math.max(0, muzzleLight.intensity - dt * 400); if (muzzleLight.intensity < 1) flashSprite.visible = false;
    for (const l of neonLights) if (Math.random() < 0.01) l.intensity = l.intensity > 2 ? 1 : 14;
    if (spawnQueue <= 0 && !specialQueue.length && !pendingDrops.length && zombies.length && zombies.every(z => z.dead) && player.alive && !paused) { paused = true; say('المكان نضف! استعد للموجة الجاية', 2.5); if (wave % 3 === 0) setTimeout(showInter, 1200); setTimeout(() => { paused = false; nextWave(); }, 3000); }
    if (msgT > 0) { msgT -= dt; if (msgT <= 0) msg.style.opacity = 0; }
    if (Math.random() < 0.1) updateHud();
    drawBlood(dt);
  } else updateMenu(dt);
  updateLevelFx(dt);
  renderer.render(scene, camera);
}

// ---------- boot ----------
resize();
document.fonts?.load('900 64px Cairo').finally(() => { setLevel(LEVEL); camera.position.set(player.pos.x, 1.62, player.pos.z); camera.rotation.set(0, player.yaw, 0); });
loadAll().catch(err => { document.getElementById('load').textContent = 'حصلت مشكلة في التحميل: ' + err.message; });
document.getElementById('start').addEventListener('click', async () => {
  initAudio(); initAds(); try { await document.documentElement.requestFullscreen?.(); } catch {}
  try { await screen.orientation?.lock?.('landscape'); } catch {}
  document.getElementById('menu').style.display = 'none'; document.getElementById('hud').style.display = 'block';
  clearMenuScene(); equip(0); started = true; restart(); resize();
});
tick();
