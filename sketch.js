// ==========================================
// 淡江大學 3D 校園半開放世界漫遊 (sketch.js / 純 p5.js WEBGL)
// WASD / 方向鍵：移動 | 滑鼠拖曳：旋轉視角 | 空白鍵/E：互動與對話
// 靠近路人右鍵：自由搏擊（連點左鍵攻擊，打贏飄在身後）
// 游泳逾10秒：溺斃效果 -> 寵物騎水上摩托車救援上岸
// 五格互動任務 + 全部完成特效獎勵
// ==========================================

let hud;
let camDist = 620;
let camYaw = 0.65;
let camPitch = 0.50;

let isDragging = false;
let dragPrevX = 0;
let dragPrevY = 0;
let dragDistance = 0;

const DAY_CYCLE_SECONDS = 60;
let cycleTimer = DAY_CYCLE_SECONDS;

const WEATHER_MODES = ['sunny', 'rain', 'mist'];
let weatherIndex = 0;

const SWIM_DROWN_SECONDS = 10;

const C = {
  waterSunny: '#8fd3e0',
  waterRain: '#658f9c',
  waterMist: '#9ab6bd',
  waterNight: '#121c29',
  islandBase: '#6f777e',
  grass: '#87be64',
  grassRain: '#69994c',
  grassNight: '#2c4430',
  tile: '#e8e0d2',
  tileAccent: '#d6cbb9',
  tileNight: '#5e5a54',
  track: '#d6654d',
  court: '#5685b5',
  wood: '#a87449',
  woodDark: '#7a5030',
  tkuRed: '#c93b2b',
  tkuGreen: '#2e6f40',
  libGlass: '#7ec8e3',
  libWall: '#f4f1ea',
  eggWhite: '#faf8f5',
  orange: '#e8743b',
  yellow: '#f2c230',
  dark: '#2f353b',
  leaves: ['#96c274', '#7fb363', '#add188']
};

const SCALE = 22;
let platforms = [];
let bridges = [];
let trees = [];
let bushes = [];
let benches = [];
let lanterns = [];
let streetLamps = [];
let groundUmbrellas = [];
let rainDrops = [];
let cyclists = [];
let crashSparks = [];
let swimRipples = [];
let drownBubbles = [];
let rewardParticles = [];

let walkRects = [];
let blockRects = [];
let blockCircles = [];
let interactables = [];
let balls = [];
let npcs = [];
let keysDown = {};

let player = {
  x: 0, y: 0, z: 14.5,
  rotY: 0,
  phase: 0,
  punchAnim: 0,
  shirt: '#e8743b',
  pants: '#2c3e50',
  swimsuit: '#1e90ff',
  hair: '#2b1d14',
  bag: '#4a77d4',
  hasUmbrella: false,
  umbrellaColor: '#f2c230',
  hasSwimsuit: false,
  isSwimming: false,
  swimTimer: 0,
  isDrowned: false,
  stunTimer: 0
};

let pet = {
  name: "橘皮",
  x: 1.1,
  z: 14.5,
  rotY: 0,
  phase: 0,
  color: '#f39c12',
  stripe: '#b95d00',
  isSwimming: false,
  hasJetski: false,
  rescuePhase: 'idle'
};

let fightState = {
  active: false,
  target: null,
  enemyHp: 100,
  enemyMaxHp: 100,
  timer: 8.0,
  clickCount: 0,
  hitFlash: 0
};

// 五格互動任務系統
let quests = [
  { id: 1, title: "跟老師拿泳衣", hint: "靠近陳教授或林老師按 [空白鍵]", done: false },
  { id: 2, title: "下水游泳體驗", hint: "到水邊按 [空白鍵] 下水游泳", done: false },
  { id: 3, title: "搏擊打贏路人", hint: "靠近路人按 [右鍵] 開戰，連點 [左鍵] 獲勝", done: false },
  { id: 4, title: "借書或長椅休息", hint: "到圖書館借書或坐長椅按 [空白鍵]", done: false },
  { id: 5, title: "運動場踢球/探索", hint: "到運動場踢球或探索校門／廣場", done: false }
];
let allQuestsRewarded = false;
let rewardBannerTimer = 0;

let state = {
  isSitting: false,
  sittingBench: null,
  isNight: false,
  borrowedBooks: [],
  bookCatalog: [
    "《教學設計與多媒體數位教材》",
    "《p5.js 互動程式與創意視覺》",
    "《認知負荷理論與學習成效》",
    "《遊戲化學習與情境式教學》",
    "《教育科技與數位學習評量》"
  ],
  dialogBox: null,
  nearestInteractable: null,
  shakeTimer: 0
};

function completeQuest(questId) {
  const q = quests.find(item => item.id === questId);
  if (q && !q.done) {
    q.done = true;
    checkAllQuestsCompleted();
  }
}

function getCompletedQuestCount() {
  return quests.filter(q => q.done).length;
}

function checkAllQuestsCompleted() {
  if (!allQuestsRewarded && quests.every(q => q.done)) {
    allQuestsRewarded = true;
    rewardBannerTimer = 7.0;
    state.shakeTimer = 0.55;
    spawnRewardBurst();
    state.dialogBox = {
      title: "🎉 五格任務全數完成！特效獎勵啟動！",
      text: "恭喜解鎖【淡江傳奇光環】與全場慶典特效！你已完整體驗校園各項互動！",
      timer: 7.0
    };
  }
}

function spawnRewardBurst() {
  const palette = ['#ffd166', '#ff595e', '#4cc9f0', '#70e000', '#f72585', '#ffffff'];
  for (let i = 0; i < 65; i++) {
    const ang = random(TWO_PI);
    const spd = random(3, 11);
    rewardParticles.push({
      x: player.x,
      y: 1.5 + random(0, 2.5),
      z: player.z,
      vx: cos(ang) * spd,
      vy: random(4, 11),
      vz: sin(ang) * spd,
      size: random(0.14, 0.28),
      color: random(palette),
      life: random(1.8, 3.2)
    });
  }
}

function getWeather() {
  return WEATHER_MODES[weatherIndex];
}

function isRaining() {
  return getWeather() === 'rain';
}

function setup() {
  const cnv = createCanvas(windowWidth, windowHeight, WEBGL);
  cnv.elt.addEventListener('contextmenu', (e) => e.preventDefault());

  hud = createGraphics(windowWidth, windowHeight);
  hud.textFont('Noto Sans TC, Microsoft JhengHei, PingFang TC, sans-serif');
  initWorld();
  initRain();
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  hud.resizeCanvas(windowWidth, windowHeight);
}

// ==========================================
// 1. 初始化平台、橋樑、各大校園地點、路燈、自行車與路人
// ==========================================
function initWorld() {
  addPlatform(0, 14, 16, 10, C.tile);        // 南側：淡江校門廣場
  addPlatform(0, 0, 22, 16, C.tile);         // 中央：書卷廣場
  addPlatform(0, -22, 20, 16, C.grass);     // 北側：覺生紀念圖書館
  addPlatform(24, 0, 18, 22, C.grass);      // 東側：運動場
  addPlatform(-22, 0, 15, 16, C.tile);      // 西側：教育科技系館
  addPlatform(-22, -20, 15, 14, C.tile);    // 西北側：文館

  addBridge(0, 8.5, 5.4, 3.6, 'z');
  addBridge(0, -11.5, 5.4, 7.2, 'z');
  addBridge(13, 0, 6.2, 5.4, 'x');
  addBridge(-13, 0, 5.6, 5.4, 'x');
  addBridge(-22, -10.5, 5.2, 5.2, 'z');

  blockCircles.push({ x: -3.6, z: 16.5, r: 0.75 }, { x: 3.6, z: 16.5, r: 0.75 });
  interactables.push({
    type: 'gate',
    x: 0, z: 16.2,
    radius: 3.2,
    prompt: '按 [空白鍵] 查看「淡江校門」介紹'
  });

  blockCircles.push({ x: 0, z: 0, r: 2.2 });
  interactables.push({
    type: 'landmark',
    x: 0, z: 0,
    radius: 3.8,
    prompt: '按 [空白鍵] 查看「書卷廣場」介紹'
  });

  lanterns.push({ x: -5.5, z: -5.5 }, { x: 5.5, z: -5.5 }, { x: -5.5, z: 5.5 }, { x: 5.5, z: 5.5 });
  lanterns.forEach(l => blockCircles.push({ x: l.x, z: l.z, r: 0.85 }));

  const lampCoords = [
    { x: -3.4, z: 11.5 }, { x: 3.4, z: 11.5 },
    { x: -3.2, z: -6.8 }, { x: 3.2, z: -6.8 },
    { x: 16.5, z: -4.5 }, { x: 16.5, z: 4.5 },
    { x: -16.2, z: -4.5 }, { x: -16.2, z: -18.5 },
    { x: -5.5, z: -16.2 }, { x: 5.5, z: -16.2 }
  ];
  lampCoords.forEach(lc => {
    streetLamps.push(lc);
    blockCircles.push({ x: lc.x, z: lc.z, r: 0.35 });
  });

  addGroundUmbrella(2.6, 2.8, '#e8743b', "廣場橘色雨傘");
  addGroundUmbrella(-4.2, -16.0, '#4a90e2', "圖書館藍色雨傘");
  addGroundUmbrella(17.8, 1.5, '#f2c230', "運動場黃色雨傘");

  addBench(-4.2, 0, HALF_PI, "書卷廣場長椅");
  addBench(4.2, 0, -HALF_PI, "廣場側長椅");
  addBench(-6.5, -18.2, 0.4, "圖書館前長椅");
  addBench(16.8, -6.5, HALF_PI, "運動場長椅");
  addBench(-17.8, 5.2, -HALF_PI, "系館外長椅");
  addBench(-17.8, -16.5, -HALF_PI, "文館外長椅");

  addTree(-6.2, 15.5, 1.0);
  addTree(6.2, 15.5, 1.0);
  addTree(-8.5, -6.5, 1.1);
  addTree(8.5, 6.5, 1.0);
  addTree(7.5, -18.2, 1.2);
  addTree(-7.5, -26.2, 1.0);
  addTree(17.2, 8.5, 1.1);
  addTree(-27.2, -23.5, 1.0);

  bushes = [
    { x: -8.8, z: 5.2, r: 0.55 },
    { x: 8.8, z: -5.2, r: 0.55 },
    { x: -7.8, z: -16.8, r: 0.5 },
    { x: 7.8, z: -25.0, r: 0.5 },
    { x: 17.5, z: -8.5, r: 0.55 },
    { x: -26.8, z: -14.8, r: 0.5 }
  ];
  bushes.forEach(bs => blockCircles.push({ x: bs.x, z: bs.z, r: bs.r }));

  blockRects.push({ minX: -5.3, maxX: 5.3, minZ: -27.7, maxZ: -21.3 });
  interactables.push({
    type: 'library',
    x: 0, z: -20.1,
    radius: 2.3,
    borrowed: false,
    prompt: '按 [空白鍵] 進入「覺生紀念圖書館」借書'
  });

  blockRects.push({ minX: -27.2, maxX: -20.2, minZ: -4.4, maxZ: 4.4 });
  interactables.push({
    type: 'dept',
    x: -19.2, z: 0,
    radius: 2.6,
    prompt: '按 [空白鍵] 查看「教育科技系館」介紹'
  });

  blockRects.push({ minX: -27.5, maxX: -20.2, minZ: -24.2, maxZ: -16.2 });
  interactables.push({
    type: 'arts',
    x: -19.2, z: -20.0,
    radius: 2.6,
    prompt: '按 [空白鍵] 查看「文館」介紹'
  });

  blockCircles.push({ x: 24.5, z: 6.2, r: 0.4 });
  addBall(24.5, 3.2, 0.32, '#e8611a', "籃球");
  addBall(23.5, -2.0, 0.28, '#f7e354', "排球");

  cyclists = [
    {
      name: "騎單車的同學A",
      frameColor: '#2e6f40',
      shirt: '#f2c230',
      pants: '#2c3e50',
      hair: '#1c1c1c',
      waypoints: [
        { x: -7.5, z: 5.5 },
        { x: 7.5, z: 5.5 },
        { x: 7.5, z: -5.5 },
        { x: -7.5, z: -5.5 }
      ],
      wpIndex: 1,
      x: -7.5, z: 5.5, rotY: HALF_PI,
      wheelPhase: 0,
      cooldown: 0,
      defeatedFloating: false,
      floatIndex: 0
    },
    {
      name: "騎單車的同學B",
      frameColor: '#3b5998',
      shirt: '#e66c7a',
      pants: '#2c3e50',
      hair: '#3d2b1f',
      waypoints: [
        { x: -18.0, z: -6.5 },
        { x: -18.0, z: -14.5 },
        { x: -25.5, z: -14.5 },
        { x: -25.5, z: -6.5 }
      ],
      wpIndex: 1,
      x: -18.0, z: -6.5, rotY: 0,
      wheelPhase: 1.5,
      cooldown: 0,
      defeatedFloating: false,
      floatIndex: 0
    }
  ];

  npcs = [
    {
      role: "teacher",
      name: "教科系陳教授",
      x: -4.5, z: 4.2, rotY: 0.4, phase: 0,
      shirt: '#3b5998', pants: '#1f2937', hair: '#666666', glasses: true, bag: null,
      hasSpareUmbrella: true, umbrellaColor: '#2e6f40',
      defeatedFloating: false,
      floatIndex: 0,
      dialogues: [
        "陳教授：「做數位教材時，記得先分析學習者起點行為與認知負荷，不要把畫面塞太滿。」",
        "陳教授：「把互動遊戲結合教學目標，例如用 p5.js 或 3D 場景做情境模擬，學習動機通常會提升很多。」",
        "陳教授：「下課後也可以去北邊的覺生紀念圖書館找教學設計與多媒體學習的參考書喔！」"
      ],
      idx: 0
    },
    {
      role: "teacher",
      name: "多媒體林老師",
      x: -3.2, z: -19.2, rotY: 0, phase: 1,
      shirt: '#2e6f40', pants: '#2c3e50', hair: '#3d2b1f', glasses: true, bag: C.yellow,
      hasSpareUmbrella: true, umbrellaColor: '#e66c7a',
      defeatedFloating: false,
      floatIndex: 0,
      dialogues: [
        "林老師：「教育科技不只是會用軟體，更重要的是『為什麼要用這個媒體』以及它如何幫助理解。」",
        "林老師：「做簡報或專題時，視覺階層、對比與留白都很重要，能讓重點一眼被看見。」"
      ],
      idx: 0
    },
    {
      role: "student",
      name: "教科大二小美",
      x: 4.5, z: 4.2, rotY: -0.3, phase: 1.5,
      shirt: '#e66c7a', pants: '#2c3e50', hair: '#231815', glasses: false, bag: '#f2c230',
      hasSpareUmbrella: true, umbrellaColor: '#7ec8e3',
      defeatedFloating: false,
      floatIndex: 0,
      dialogues: [
        "小美：「我們這週教科小組作業在討論互動式教學網站，你覺得加音效跟即時回饋會不會更好玩？」",
        "小美：「想下水游泳的話，先跟老師拿泳衣，再到平台邊緣的水域按空白鍵就能下水囉！」"
      ],
      idx: 0
    },
    {
      role: "student",
      name: "教科大三阿傑",
      x: 20.5, z: -3.5, rotY: 0, phase: 2,
      shirt: '#4a77d4', pants: '#2c3e50', hair: '#1c1c1c', glasses: false, bag: '#ffffff',
      hasSpareUmbrella: false, umbrellaColor: '#e8743b',
      defeatedFloating: false,
      floatIndex: 0,
      patrol: [{ x: 20.5, z: -3.5 }, { x: 20.5, z: 3.5 }],
      pIdx: 0,
      dialogues: [
        "阿傑：「我在做專題原型時，發現先把核心互動跑通再慢慢加細節，比較不容易卡關！」",
        "阿傑：「運動場這裡活動一下很紓壓，按空白鍵就能踢球，走過去撞到球也會滾動喔！」"
      ],
      idx: 0
    }
  ];

  npcs.forEach(npc => {
    blockCircles.push({
      get x() { return npc.defeatedFloating ? -999 : npc.x; },
      get z() { return npc.defeatedFloating ? -999 : npc.z; },
      r: 0.45
    });
    interactables.push({
      type: 'npc',
      npcObj: npc,
      get x() { return npc.x; },
      get z() { return npc.z; },
      radius: 2.5,
      get active() { return !npc.defeatedFloating; },
      get prompt() {
        const tag = npc.role === 'teacher' ? '老師' : '同學';
        if (npc.role === 'teacher' && !player.hasSwimsuit) {
          return `按 [空白鍵] 拿泳衣｜[右鍵] 自由搏擊「${npc.name}」`;
        }
        return `按 [空白鍵] 對話｜[右鍵] 自由搏擊「${npc.name}」`;
      }
    });
  });
}

function addGroundUmbrella(x, z, color, label) {
  const u = { x, z, color, label, picked: false };
  groundUmbrellas.push(u);
  interactables.push({
    type: 'umbrella',
    umbObj: u,
    get x() { return u.x; },
    get z() { return u.z; },
    radius: 1.8,
    get active() { return !u.picked; },
    prompt: `按 [空白鍵] 撿起${label}`
  });
}

function initRain() {
  rainDrops = [];
  for (let i = 0; i < 170; i++) {
    rainDrops.push({
      x: random(-36, 36),
      y: random(2, 24),
      z: random(-34, 22),
      speed: random(18, 26)
    });
  }
}

function addPlatform(x, z, w, d, topColor) {
  platforms.push({ x, z, w, d, topColor });
  walkRects.push({
    minX: x - w / 2 + 0.25,
    maxX: x + w / 2 - 0.25,
    minZ: z - d / 2 + 0.25,
    maxZ: z + d / 2 - 0.25
  });
}

function addBridge(x, z, w, d, dir) {
  bridges.push({ x, z, w, d, dir });
  walkRects.push({
    minX: x - w / 2 + 0.35,
    maxX: x + w / 2 - 0.35,
    minZ: z - d / 2 + 0.35,
    maxZ: z + d / 2 - 0.35
  });
}

function addTree(x, z, scale) {
  trees.push({ x, z, scale });
  blockCircles.push({ x, z, r: 0.55 * scale });
}

function addBench(x, z, rotY, label) {
  benches.push({ x, z, rotY, label });
  blockCircles.push({ x, z, r: 0.65 });
  interactables.push({
    type: 'bench',
    x, z, rotY,
    radius: 2.0,
    prompt: `按 [空白鍵] 坐下休息 / 起身（${label}）`
  });
}

function addBall(x, z, r, color, name) {
  const b = {
    x, y: r + 1.2, z, r, color, name,
    vx: 0, vy: 0, vz: 0,
    rotX: 0, rotZ: 0,
    bounds: { minX: 16.2, maxX: 31.8, minZ: -9.8, maxZ: 9.8 }
  };
  balls.push(b);
  interactables.push({
    type: 'ball',
    ballObj: b,
    get x() { return b.x; },
    get z() { return b.z; },
    radius: 1.7,
    prompt: `按 [空白鍵] 踢出 / 投擲${name}`
  });
}

function isOnLand(x, z) {
  return walkRects.some(r => x >= r.minX - 0.25 && x <= r.maxX + 0.25 && z >= r.minZ - 0.25 && z <= r.maxZ + 0.25);
}

function isNearWaterEdge() {
  if (player.isSwimming) return true;
  const checkDirs = [
    [1.1, 0], [-1.1, 0], [0, 1.1], [0, -1.1],
    [0.8, 0.8], [-0.8, 0.8], [0.8, -0.8], [-0.8, -0.8]
  ];
  return checkDirs.some(([dx, dz]) => !isOnLand(player.x + dx, player.z + dz));
}

function findNearbyWaterPoint() {
  const checkDirs = [
    [1.2, 0], [-1.2, 0], [0, 1.2], [0, -1.2],
    [0.9, 0.9], [-0.9, 0.9], [0.9, -0.9], [-0.9, -0.9]
  ];
  for (const [dx, dz] of checkDirs) {
    const wx = player.x + dx;
    const wz = player.z + dz;
    if (!isOnLand(wx, wz) && abs(wx) < 38 && wz > -36 && wz < 24) {
      return { x: wx, z: wz };
    }
  }
  return null;
}

function findNearbyLandPoint() {
  for (let r = 0.5; r <= 4.5; r += 0.5) {
    for (let a = 0; a < TWO_PI; a += PI / 6) {
      const lx = player.x + cos(a) * r;
      const lz = player.z + sin(a) * r;
      if (isOnLand(lx, lz) && canStandAt(lx, lz, false)) {
        return { x: lx, z: lz };
      }
    }
  }
  return { x: 0, z: 9.0 };
}

// ==========================================
// 2. 攝影機基礎、滑鼠右鍵開戰、連點左鍵搏擊與拖曳轉視角
// ==========================================
function getCameraBasis() {
  const shakeX = state.shakeTimer > 0 ? sin(millis() * 0.08) * 7 : 0;
  const shakeY = state.shakeTimer > 0 ? cos(millis() * 0.09) * 6 : 0;

  const px = player.x * SCALE + shakeX;
  const pz = player.z * SCALE;
  const tx = px;
  const ty = -1.2 * SCALE + shakeY;
  const tz = pz;

  const horizDist = camDist * Math.cos(camPitch);
  const camY = ty - camDist * Math.sin(camPitch);
  const camX = tx + horizDist * Math.sin(camYaw);
  const camZ = tz + horizDist * Math.cos(camYaw);

  let fx = tx - camX, fy = ty - camY, fz = tz - camZ;
  const flen = Math.hypot(fx, fy, fz) || 1;
  fx /= flen; fy /= flen; fz /= flen;

  let rx = fz, ry = 0, rz = -fx;
  const rlen = Math.hypot(rx, ry, rz) || 1;
  rx /= rlen; ry /= rlen; rz /= rlen;

  const ux = ry * fz - rz * fy;
  const uy = rz * fx - rx * fz;
  const uz = rx * fy - ry * fx;

  return { camX, camY, camZ, tx, ty, tz, fx, fy, fz, rx, ry, rz, ux, uy, uz };
}

function findNearestPedestrian(maxDist = 3.2) {
  let best = null;
  let minD = maxDist;
  for (const npc of npcs) {
    if (npc.defeatedFloating) continue;
    const d = hypot(player.x - npc.x, player.z - npc.z);
    if (d < minD) {
      minD = d;
      best = npc;
    }
  }
  for (const cy of cyclists) {
    if (cy.defeatedFloating) continue;
    const d = hypot(player.x - cy.x, player.z - cy.z);
    if (d < minD) {
      minD = d;
      best = cy;
    }
  }
  return best;
}

function startFreeFight(ped) {
  fightState.active = true;
  fightState.target = ped;
  fightState.enemyHp = 100;
  fightState.enemyMaxHp = 100;
  fightState.timer = 8.0;
  fightState.clickCount = 0;
  fightState.hitFlash = 0;
  player.rotY = atan2(ped.x - player.x, ped.z - player.z);
  ped.rotY = atan2(player.x - ped.x, player.z - ped.z);

  state.dialogBox = {
    title: `🥊 自由搏擊開戰：${ped.name}！`,
    text: "快【連點滑鼠左鍵】出拳攻擊，把對手血條打空就能讓他飄在你身後！",
    timer: 4.5
  };
}

function registerFightHit() {
  if (!fightState.active || !fightState.target) return;
  fightState.clickCount += 1;
  fightState.enemyHp = max(0, fightState.enemyHp - 12);
  fightState.hitFlash = 0.16;
  player.punchAnim = 0.25;
  state.shakeTimer = max(state.shakeTimer, 0.12);

  const ped = fightState.target;
  const ang = atan2(ped.x - player.x, ped.z - player.z);
  crashSparks.push({
    x: ped.x, y: 1.1, z: ped.z,
    vx: cos(ang) * random(2, 5),
    vy: random(1.5, 4),
    vz: sin(ang) * random(2, 5),
    size: random(0.1, 0.18),
    color: random(['#ffd166', '#ff595e', '#ffffff']),
    life: 0.35
  });

  if (fightState.enemyHp <= 0) {
    ped.defeatedFloating = true;
    ped.floatIndex = getFloatingCount();
    fightState.active = false;
    fightState.target = null;
    completeQuest(3);
    state.dialogBox = {
      title: `🏆 搏擊勝利！${ped.name} 已被打服！`,
      text: `${ped.name} 變成飄浮小跟班跟在你身後囉！（任務3完成）`,
      timer: 5
    };
  }
}

function getFloatingCount() {
  let count = 0;
  npcs.forEach(n => { if (n.defeatedFloating) count++; });
  cyclists.forEach(c => { if (c.defeatedFloating) count++; });
  return count;
}

function mousePressed() {
  if (mouseButton === RIGHT && !player.isDrowned) {
    const ped = findNearestPedestrian(3.2);
    if (ped && !fightState.active) {
      startFreeFight(ped);
      return false;
    }
  }

  if (mouseButton === LEFT && fightState.active) {
    registerFightHit();
  }

  isDragging = true;
  dragPrevX = mouseX;
  dragPrevY = mouseY;
  dragDistance = 0;
}

function mouseDragged() {
  dragDistance += dist(mouseX, mouseY, dragPrevX, dragPrevY);
}

function mouseReleased() {
  if (mouseButton === LEFT && fightState.active && dragDistance > 6) {
    registerFightHit();
  }
  isDragging = false;
}

// ==========================================
// 3. 主迴圈 draw()
// ==========================================
function draw() {
  const dt = min(deltaTime / 1000, 0.05);

  if (isDragging) {
    const dx = mouseX - dragPrevX;
    const dy = mouseY - dragPrevY;
    dragPrevX = mouseX;
    dragPrevY = mouseY;
    camYaw -= dx * 0.009;
    camPitch = constrain(camPitch + dy * 0.008, 0.16, PI * 0.44);
  }

  updateWorld(dt);

  const wMode = getWeather();
  if (state.isNight) {
    background(C.waterNight);
  } else if (wMode === 'rain') {
    background(C.waterRain);
  } else if (wMode === 'mist') {
    background(C.waterMist);
  } else {
    background(C.waterSunny);
  }

  perspective(PI / 4, width / height, 10, 4500);

  const basis = getCameraBasis();
  camera(basis.camX, basis.camY, basis.camZ, basis.tx, basis.ty, basis.tz, 0, 1, 0);

  if (state.isNight) {
    ambientLight(70, 82, 105);
    directionalLight(95, 110, 135, -0.5, -1, -0.4);
  } else if (wMode === 'rain') {
    ambientLight(125, 138, 145);
    directionalLight(165, 178, 190, -0.5, -1, -0.4);
  } else if (wMode === 'mist') {
    ambientLight(150, 162, 165);
    directionalLight(190, 200, 205, -0.5, -1, -0.4);
  } else {
    ambientLight(168, 178, 172);
    directionalLight(255, 246, 226, -0.6, -1.2, -0.5);
  }

  noStroke();
  drawWaterSurface();
  drawSwimRipples();
  drawDrownBubbles();
  drawPlatformsAndBridges();
  drawCampusGate(0, 16.5);
  drawEggRollSculpture(0, 0);
  lanterns.forEach(l => drawPalaceLantern(l.x, l.z));
  streetLamps.forEach(sl => drawStreetLamp(sl.x, sl.z));
  drawLibrary(0, -24.5);
  drawSportsGround(24.5, 0);
  drawDeptBuilding(-23.5, 0);
  drawArtsBuilding(-23.5, -20.2);
  benches.forEach(b => drawBench(b));
  trees.forEach(t => drawTree(t));
  bushes.forEach(bs => drawBush(bs));
  groundUmbrellas.forEach(u => { if (!u.picked) drawUmbrellaProp(u.x, 0.15, u.z, u.color, false); });
  balls.forEach(b => drawBall(b));

  cyclists.forEach(cy => drawCyclist(cy));
  drawPet(pet);
  drawChibi(player, state.isSitting, player.isSwimming, player.isDrowned, 0, false);
  if (allQuestsRewarded) {
    drawRewardAura(player.x, player.isSwimming ? -1.4 : 0, player.z);
  }
  npcs.forEach(npc => drawChibi(npc, false, false, false, 0, npc.defeatedFloating));
  drawCrashSparks();
  drawRewardParticles();

  if (isRaining()) {
    drawRain();
  }

  drawHUD();
  resetMatrix();
  ortho(-width / 2, width / 2, -height / 2, height / 2, -100, 100);
  noLights();
  image(hud, -width / 2, -height / 2);
}

// ==========================================
// 4. 3D 建築、獎勵光環與粒子、寵物摩托車、溺斃氣泡與自行車
// ==========================================
function drawRewardAura(x, y, z) {
  push();
  translate(x * SCALE, -(y + 0.15) * SCALE, z * SCALE);
  rotateX(HALF_PI);
  rotateZ(millis() * 0.002);
  fill('#ffd166');
  torus(1.05 * SCALE, 0.06 * SCALE, 20, 8);
  fill('#4cc9f0');
  torus(1.32 * SCALE, 0.04 * SCALE, 20, 8);
  pop();
}

function drawRewardParticles() {
  rewardParticles.forEach(rp => {
    push();
    translate(rp.x * SCALE, -rp.y * SCALE, rp.z * SCALE);
    fill(rp.color);
    sphere(rp.size * SCALE, 8, 8);
    pop();
  });
}

function drawBox(w, h, d, col, x, y, z) {
  push();
  translate(x * SCALE, -y * SCALE, z * SCALE);
  fill(col);
  box(w * SCALE, h * SCALE, d * SCALE);
  pop();
}

function drawCyl(r, h, col, x, y, z, detailX = 16) {
  push();
  translate(x * SCALE, -y * SCALE, z * SCALE);
  fill(col);
  cylinder(r * SCALE, h * SCALE, detailX, 1);
  pop();
}

function drawWaterSurface() {
  const pulse = sin(millis() * 0.002) * 0.03;
  const col = state.isNight ? '#172638' : (isRaining() ? '#709aa6' : '#9adbe8');
  drawBox(160, 0.04, 160, col, 0, -1.55 + pulse, 0);
}

function drawSwimRipples() {
  swimRipples.forEach(rp => {
    push();
    translate(rp.x * SCALE, -1.52 * SCALE, rp.z * SCALE);
    rotateX(HALF_PI);
    fill('rgba(255,255,255,0.65)');
    torus(rp.r * SCALE, 0.03 * SCALE, 14, 6);
    pop();
  });
}

function drawDrownBubbles() {
  drownBubbles.forEach(bb => {
    push();
    translate(bb.x * SCALE, -bb.y * SCALE, bb.z * SCALE);
    fill('rgba(220,248,255,0.85)');
    sphere(bb.r * SCALE, 8, 8);
    pop();
  });
}

function drawPlatformsAndBridges() {
  platforms.forEach(p => {
    drawBox(p.w, 1.8, p.d, C.islandBase, p.x, -0.95, p.z);
    let surfColor = p.topColor;
    if (state.isNight) {
      surfColor = p.topColor === C.grass ? C.grassNight : C.tileNight;
    } else if (isRaining() && p.topColor === C.grass) {
      surfColor = C.grassRain;
    }
    drawBox(p.w, 0.12, p.d, surfColor, p.x, 0, p.z);
    drawBox(p.w + 0.12, 0.16, 0.16, C.yellow, p.x, -0.1, p.z + p.d / 2);
    drawBox(0.16, 0.16, p.d + 0.12, C.yellow, p.x + p.w / 2, -0.1, p.z);
    drawBox(p.w - 0.6, 0.35, p.d - 0.6, '#5c636a', p.x, -1.85, p.z);
  });

  bridges.forEach(b => {
    drawBox(b.w, 0.28, b.d, C.wood, b.x, -0.02, b.z);
    if (b.dir === 'z') {
      drawBox(b.w + 0.2, 0.12, 0.4, C.woodDark, b.x, -0.18, b.z - b.d * 0.3);
      drawBox(b.w + 0.2, 0.12, 0.4, C.woodDark, b.x, -0.18, b.z + b.d * 0.3);
      drawCyl(0.26, 1.4, C.islandBase, b.x - b.w * 0.35, -0.85, b.z, 10);
      drawCyl(0.26, 1.4, C.islandBase, b.x + b.w * 0.35, -0.85, b.z, 10);
      drawBox(0.12, 0.48, b.d, C.tkuRed, b.x - b.w / 2 + 0.15, 0.26, b.z);
      drawBox(0.12, 0.48, b.d, C.tkuRed, b.x + b.w / 2 - 0.15, 0.26, b.z);
    } else {
      drawBox(0.4, 0.12, b.d + 0.2, C.woodDark, b.x - b.w * 0.3, -0.18, b.z);
      drawBox(0.4, 0.12, b.d + 0.2, C.woodDark, b.x + b.w * 0.3, -0.18, b.z);
      drawCyl(0.26, 1.4, C.islandBase, b.x, -0.85, b.z - b.d * 0.35, 10);
      drawCyl(0.26, 1.4, C.islandBase, b.x, -0.85, b.z + b.d * 0.35, 10);
      drawBox(b.w, 0.48, 0.12, C.tkuRed, b.x, 0.26, b.z - b.d / 2 + 0.15);
      drawBox(b.w, 0.48, 0.12, C.tkuRed, b.x, 0.26, b.z + b.d / 2 - 0.15);
    }
  });
}

function drawCampusGate(x, z) {
  push();
  translate(x * SCALE, 0, z * SCALE);
  drawBox(1.1, 3.8, 1.1, C.libWall, -3.6, 1.9, 0);
  drawBox(1.1, 3.8, 1.1, C.libWall, 3.6, 1.9, 0);
  drawBox(1.3, 0.3, 1.3, C.tkuRed, -3.6, 3.9, 0);
  drawBox(1.3, 0.3, 1.3, C.tkuRed, 3.6, 3.9, 0);
  drawBox(8.6, 0.9, 0.7, C.tkuRed, 0, 4.35, 0);
  drawBox(7.8, 0.5, 0.76, C.yellow, 0, 4.35, 0);
  pop();
}

function drawStreetLamp(x, z) {
  push();
  translate(x * SCALE, 0, z * SCALE);
  drawCyl(0.18, 0.26, C.dark, 0, 0.13, 0, 10);
  drawCyl(0.06, 2.9, C.dark, 0, 1.5, 0, 10);
  drawBox(0.78, 0.07, 0.07, C.dark, 0.36, 2.95, 0);
  drawBox(0.26, 0.12, 0.22, C.dark, 0.7, 2.98, 0);

  push();
  translate(0.7 * SCALE, -2.84 * SCALE, 0);
  if (state.isNight) {
    emissiveMaterial(255, 220, 95);
    fill('#fff8bd');
  } else {
    fill('#cfd6dc');
  }
  sphere(0.22 * SCALE, 12, 10);
  pop();
  pop();
}

function drawEggRollSculpture(x, z) {
  push();
  translate(x * SCALE, 0, z * SCALE);
  drawCyl(2.3, 0.22, C.tileAccent, 0, 0.11, 0, 24);
  drawCyl(2.0, 0.32, '#d8d2c7', 0, 0.26, 0, 24);
  push();
  translate(0, -1.85 * SCALE, 0);
  rotateZ(-0.16);
  fill(C.eggWhite);
  cylinder(1.05 * SCALE, 3.1 * SCALE, 20, 1);
  translate(0.12 * SCALE, 0, 0);
  fill('#e2dcd0');
  cylinder(0.7 * SCALE, 3.25 * SCALE, 16, 1);
  pop();
  pop();
}

function drawPalaceLantern(x, z) {
  push();
  translate(x * SCALE, 0, z * SCALE);
  drawBox(1.4, 0.2, 1.4, C.tileAccent, 0, 0.1, 0);
  drawBox(1.25, 0.22, 1.25, C.eggWhite, 0, 0.28, 0);
  for (const px of [-0.42, 0.42]) {
    for (const pz of [-0.42, 0.42]) {
      drawCyl(0.08, 2.1, C.tkuRed, px, 1.35, pz, 8);
    }
  }
  push();
  translate(0, -2.75 * SCALE, 0);
  rotateX(PI);
  rotateY(QUARTER_PI);
  fill(C.tkuGreen);
  cone(1.3 * SCALE, 0.9 * SCALE, 4, 1);
  pop();

  push();
  translate(0, -1.85 * SCALE, 0);
  if (state.isNight) emissiveMaterial(255, 200, 75);
  fill('#fff3b0');
  box(0.4 * SCALE, 0.5 * SCALE, 0.4 * SCALE);
  pop();
  pop();
}

function drawLibrary(x, z) {
  push();
  translate(x * SCALE, 0, z * SCALE);
  drawBox(11.4, 0.22, 7.2, C.tileAccent, 0, 0.11, 0.4);
  drawBox(10.5, 5.2, 6.2, C.libWall, 0, 2.7, 0);
  drawBox(8.8, 3.8, 0.2, C.libGlass, 0, 2.8, 3.12);
  for (const wx of [-3.0, -1.0, 1.0, 3.0]) {
    drawBox(0.12, 3.8, 0.24, C.dark, wx, 2.8, 3.14);
  }
  drawBox(10.9, 0.35, 6.6, C.dark, 0, 5.45, 0);
  drawBox(3.0, 1.3, 3.0, C.tkuRed, 0, 6.1, 0);
  drawBox(4.0, 0.25, 1.5, C.orange, 0, 1.8, 3.65);

  const libInt = interactables.find(i => i.type === 'library');
  drawCyl(1.0, 0.08, libInt && libInt.borrowed ? '#4caf50' : C.orange, 0, 0.18, 4.4, 24);
  pop();
}

function drawSportsGround(x, z) {
  push();
  translate(x * SCALE, 0, z * SCALE);
  drawBox(13.5, 0.06, 17.5, C.track, 0, 0.04, 0);
  drawBox(12.2, 0.07, 0.12, '#ffffff', 0, 0.045, -7.8);
  drawBox(12.2, 0.07, 0.12, '#ffffff', 0, 0.045, 7.8);
  drawBox(0.12, 0.07, 15.6, '#ffffff', -6.1, 0.045, 0);
  drawBox(0.12, 0.07, 15.6, '#ffffff', 6.1, 0.045, 0);

  const grassCol = state.isNight ? C.grassNight : (isRaining() ? C.grassRain : C.grass);
  drawBox(9.8, 0.07, 13.8, grassCol, 0, 0.05, 0);

  drawBox(7.2, 0.08, 5.2, C.court, 0, 0.06, -3.5);
  drawBox(7.2, 0.09, 0.1, '#ffffff', 0, 0.065, -3.5);
  drawCyl(0.08, 2.1, C.dark, -3.7, 1.05, -3.5, 8);
  drawCyl(0.08, 2.1, C.dark, 3.7, 1.05, -3.5, 8);
  drawBox(7.3, 0.65, 0.05, '#ffffff', 0, 1.7, -3.5);

  const hoopZ = 6.2;
  drawCyl(0.12, 3.1, C.dark, 0, 1.55, hoopZ, 10);
  drawBox(1.5, 0.95, 0.1, '#ffffff', 0, 2.8, hoopZ - 0.3);
  drawBox(0.75, 0.45, 0.05, C.tkuRed, 0, 2.75, hoopZ - 0.36);

  push();
  translate(0, -2.5 * SCALE, (hoopZ - 0.72) * SCALE);
  rotateX(HALF_PI);
  fill(C.orange);
  torus(0.36 * SCALE, 0.04 * SCALE, 16, 8);
  pop();
  pop();
}

function drawDeptBuilding(x, z) {
  push();
  translate(x * SCALE, 0, z * SCALE);
  drawBox(7.6, 0.22, 9.4, C.tileAccent, 0, 0.11, 0);
  drawBox(6.8, 4.4, 8.6, C.libWall, 0, 2.3, 0);
  drawBox(7.1, 0.35, 8.9, C.tkuRed, 0, 4.6, 0);
  drawBox(1.8, 0.22, 4.2, C.tkuRed, 3.9, 3.2, 0);
  for (const wz of [-2.4, 0, 2.4]) {
    drawBox(0.2, 1.1, 1.5, C.libGlass, 3.42, 2.8, wz);
    drawBox(0.2, 1.1, 1.5, C.libGlass, 3.42, 1.2, wz);
  }
  pop();
}

function drawArtsBuilding(x, z) {
  push();
  translate(x * SCALE, 0, z * SCALE);
  drawBox(7.8, 0.22, 8.8, C.tileAccent, 0, 0.11, 0);
  drawBox(7.0, 4.6, 8.0, '#efe8dc', 0, 2.4, 0);
  drawBox(7.4, 0.4, 8.4, C.tkuGreen, 0, 4.8, 0);
  for (const wz of [-2.0, 2.0]) {
    drawBox(0.2, 1.3, 1.4, C.libGlass, 3.52, 2.8, wz);
  }
  pop();
}

function drawBench(b) {
  push();
  translate(b.x * SCALE, 0, b.z * SCALE);
  rotateY(b.rotY);
  drawBox(1.8, 0.12, 0.6, C.wood, 0, 0.48, 0);
  drawBox(1.8, 0.45, 0.1, C.wood, 0, 0.8, -0.25);
  for (const s of [-0.7, 0.7]) {
    drawBox(0.1, 0.48, 0.55, C.dark, s, 0.24, 0);
  }
  pop();
}

function drawTree(t) {
  push();
  translate(t.x * SCALE, 0, t.z * SCALE);
  scale(t.scale);
  drawCyl(0.26, 1.7, C.wood, 0, 0.85, 0, 10);
  const crowns = [
    { x: 0, y: 2.2, z: 0, r: 1.05, c: C.leaves[0] },
    { x: 0.6, y: 1.85, z: 0.35, r: 0.8, c: C.leaves[1] },
    { x: -0.55, y: 1.95, z: -0.3, r: 0.75, c: C.leaves[2] }
  ];
  crowns.forEach(cr => {
    push();
    translate(cr.x * SCALE, -cr.y * SCALE, cr.z * SCALE);
    fill(cr.c);
    sphere(cr.r * SCALE, 7, 5);
    pop();
  });
  pop();
}

function drawBush(bs) {
  push();
  translate(bs.x * SCALE, -bs.r * 0.65 * SCALE, bs.z * SCALE);
  fill('#6ba64e');
  sphere(bs.r * SCALE, 8, 6);
  pop();
}

function drawUmbrellaProp(x, y, z, col, heldAboveHead) {
  push();
  translate(x * SCALE, -y * SCALE, z * SCALE);
  if (!heldAboveHead) rotateZ(0.35);
  fill('#d8c7a8');
  cylinder(0.03 * SCALE, 0.95 * SCALE, 8, 1);
  push();
  translate(0, -0.38 * SCALE, 0);
  fill(col);
  cone(0.85 * SCALE, 0.35 * SCALE, 12, 1);
  pop();
  pop();
}

function drawBall(b) {
  push();
  translate(b.x * SCALE, -b.y * SCALE, b.z * SCALE);
  rotateX(b.rotX);
  rotateZ(b.rotZ);
  fill(b.color);
  sphere(b.r * SCALE, 14, 12);
  pop();
}

function drawPet(p) {
  push();
  const yBase = p.hasJetski ? -1.42 : (p.isSwimming ? -1.48 : 0);
  const bob = (p.isSwimming || p.hasJetski) ? sin(millis() * 0.01) * 0.05 : 0;
  translate(p.x * SCALE, -(yBase + bob) * SCALE, p.z * SCALE);
  rotateY(p.rotY);

  if (p.hasJetski) {
    drawBox(0.62, 0.24, 1.35, '#ff3b30', 0, 0.12, 0);
    drawBox(0.46, 0.16, 0.55, '#ffffff', 0, 0.26, 0.25);
    drawBox(0.54, 0.12, 0.12, C.dark, 0, 0.42, 0.22);
  }

  const petY = p.hasJetski ? 0.26 : 0;

  push();
  translate(0, -(0.24 + petY) * SCALE, 0);
  fill(p.color);
  sphere(0.22 * SCALE, 12, 10);
  pop();

  push();
  translate(0, -(0.44 + petY) * SCALE, 0.16 * SCALE);
  fill(p.color);
  sphere(0.19 * SCALE, 12, 10);

  push();
  translate(-0.11 * SCALE, -0.17 * SCALE, 0);
  fill(p.stripe);
  cone(0.07 * SCALE, 0.14 * SCALE, 6, 1);
  pop();

  push();
  translate(0.11 * SCALE, -0.17 * SCALE, 0);
  fill(p.stripe);
  cone(0.07 * SCALE, 0.14 * SCALE, 6, 1);
  pop();
  pop();

  push();
  translate(0, -(0.3 + petY) * SCALE, -0.22 * SCALE);
  rotateY(sin(millis() * 0.012) * 0.6);
  rotateX(-0.5);
  fill(p.stripe);
  cylinder(0.04 * SCALE, 0.34 * SCALE, 8, 1);
  pop();

  pop();
}

function drawCyclist(cy) {
  push();
  const floatOffset = cy.defeatedFloating ? 1.15 + sin(millis() * 0.006 + cy.floatIndex) * 0.18 : 0;
  translate(cy.x * SCALE, -floatOffset * SCALE, cy.z * SCALE);
  rotateY(cy.rotY);

  if (!cy.defeatedFloating) {
    for (const wz of [-0.45, 0.45]) {
      push();
      translate(0, -0.34 * SCALE, wz * SCALE);
      rotateY(HALF_PI);
      rotateZ(cy.wheelPhase);
      fill(C.dark);
      torus(0.34 * SCALE, 0.06 * SCALE, 14, 8);
      pop();
    }

    drawBox(0.12, 0.12, 0.95, cy.frameColor, 0, 0.52, 0);
    drawBox(0.1, 0.48, 0.1, cy.frameColor, 0, 0.72, 0.38);
    drawBox(0.55, 0.08, 0.08, C.dark, 0, 0.96, 0.38);

    push();
    translate(0, -0.92 * SCALE, 0.46 * SCALE);
    if (state.isNight) {
      emissiveMaterial(255, 235, 130);
      fill('#fff9c4');
    } else {
      fill('#d0d7de');
    }
    sphere(0.11 * SCALE, 10, 8);
    pop();
  }

  const isTarget = fightState.active && fightState.target === cy;
  const bodyCol = (isTarget && fightState.hitFlash > 0) ? '#ffffff' : cy.shirt;

  push();
  translate(0, -1.02 * SCALE, -0.05 * SCALE);
  fill(bodyCol);
  cylinder(0.22 * SCALE, 0.48 * SCALE, 10, 1);
  pop();

  push();
  translate(0, -1.46 * SCALE, 0.02 * SCALE);
  fill('#ffdfc4');
  sphere(0.32 * SCALE, 14, 12);
  push();
  translate(0, -0.07 * SCALE, -0.03 * SCALE);
  fill(cy.hair);
  sphere(0.33 * SCALE, 14, 10);
  pop();
  pop();

  pop();
}

function drawCrashSparks() {
  crashSparks.forEach(sp => {
    push();
    translate(sp.x * SCALE, -sp.y * SCALE, sp.z * SCALE);
    fill(sp.color);
    sphere(sp.size * SCALE, 8, 6);
    pop();
  });
}

function drawRain() {
  push();
  fill('#d8f3ff');
  rainDrops.forEach(rd => {
    push();
    const rx = (player.x + rd.x) * SCALE;
    const ry = -rd.y * SCALE;
    const rz = (player.z + rd.z) * SCALE;
    translate(rx, ry, rz);
    rotateZ(0.12);
    box(0.03 * SCALE, 0.65 * SCALE, 0.03 * SCALE);
    pop();
  });
  pop();
}

// ==========================================
// 5. 大頭公仔角色繪製
// ==========================================
function drawChibi(ch, isSitting = false, isSwimming = false, isDrowned = false, floatIdx = 0, isFloatingBehind = false) {
  push();
  const sitOffset = isSitting ? -0.18 : 0;
  let yPos = sitOffset;
  if (isDrowned) {
    yPos = -1.78 + sin(millis() * 0.01) * 0.05;
  } else if (isSwimming) {
    yPos = -1.42 + sin(millis() * 0.007) * 0.05;
  } else if (isFloatingBehind) {
    yPos = 1.15 + sin(millis() * 0.006 + floatIdx) * 0.18;
  }

  translate(ch.x * SCALE, -yPos * SCALE, ch.z * SCALE);
  rotateY(ch.rotY);

  if (isDrowned) {
    rotateZ(HALF_PI * 0.85);
  } else if (isSwimming) {
    rotateX(HALF_PI * 0.65);
  }

  const isTarget = fightState.active && fightState.target === ch;
  let bodyCol = (ch === player && player.hasSwimsuit) ? player.swimsuit : ch.shirt;
  if (isTarget && fightState.hitFlash > 0) bodyCol = '#ffffff';
  const legCol = (ch === player && player.hasSwimsuit) ? player.swimsuit : ch.pants;

  push();
  translate(0, -0.65 * SCALE, 0);
  fill(bodyCol);
  cylinder(0.26 * SCALE, 0.55 * SCALE, 12, 1);
  pop();

  if (ch.bag && !isSwimming && !isDrowned) {
    drawBox(0.36, 0.38, 0.18, ch.bag, 0, 0.68, -0.24);
  }

  push();
  translate(0, -1.22 * SCALE, 0);
  fill('#ffdfc4');
  sphere(0.38 * SCALE, 16, 14);

  push();
  translate(0, -0.08 * SCALE, -0.04 * SCALE);
  fill(ch.hair);
  sphere(0.39 * SCALE, 16, 12);
  pop();

  for (const ex of [-0.13, 0.13]) {
    push();
    translate(ex * SCALE, 0.02 * SCALE, 0.35 * SCALE);
    fill('#1a1a1a');
    sphere(0.04 * SCALE, 8, 8);
    pop();
  }

  if (ch.glasses) {
    drawBox(0.16, 0.11, 0.04, '#222222', -0.13, -0.02, 0.37);
    drawBox(0.16, 0.11, 0.04, '#222222', 0.13, -0.02, 0.37);
    drawBox(0.08, 0.02, 0.04, '#222222', 0, -0.02, 0.37);
  }
  pop();

  if (ch.hasUmbrella && !isSwimming && !isDrowned) {
    drawUmbrellaProp(0.25, 1.35, 0.12, ch.umbrellaColor, true);
  }

  const punchThrust = (ch === player && player.punchAnim > 0) ? -1.35 : 0;
  const sw = (isSitting || isDrowned) ? 0 : sin(ch.phase) * (isSwimming ? 0.9 : 0.7);
  const legAngleL = isSitting ? HALF_PI : sw;
  const legAngleR = isSitting ? HALF_PI : -sw;
  const armAngleL = punchThrust || (isSwimming ? -1.1 + sw * 0.5 : (ch.hasUmbrella ? -0.9 : (isSitting ? 0.2 : -sw)));
  const armAngleR = punchThrust || (isSwimming ? -1.1 - sw * 0.5 : (isSitting ? 0.2 : sw));

  drawLimb(-0.34, 0.85, 0.32, 0.075, bodyCol, armAngleL);
  drawLimb(0.34, 0.85, 0.32, 0.075, bodyCol, armAngleR);
  drawLimb(-0.14, 0.42, 0.34, 0.085, legCol, legAngleL);
  drawLimb(0.14, 0.42, 0.34, 0.085, legCol, legAngleR);

  pop();
}

function drawLimb(x, y, len, r, col, rotX) {
  push();
  translate(x * SCALE, -y * SCALE, 0);
  rotateX(rotX);
  translate(0, (len / 2) * SCALE, 0);
  fill(col);
  cylinder(r * SCALE, len * SCALE, 8, 1);
  pop();
}

// ==========================================
// 6. 更新迴圈
// ==========================================
function triggerCrashEffect(cx, cz, cyclistName) {
  state.shakeTimer = 0.45;
  player.stunTimer = 0.6;

  const colors = ['#ffd166', '#ff595e', '#ffffff', '#ffca3a'];
  for (let i = 0; i < 18; i++) {
    const ang = (TWO_PI / 18) * i + random(-0.2, 0.2);
    const spd = random(2.5, 6.5);
    crashSparks.push({
      x: cx, y: 1.0, z: cz,
      vx: cos(ang) * spd,
      vy: random(2.0, 5.5),
      vz: sin(ang) * spd,
      size: random(0.12, 0.24),
      color: random(colors),
      life: 0.65
    });
  }

  state.dialogBox = {
    title: "💥 自行車碰撞事故！",
    text: `小心！你與「${cyclistName}」發生碰撞，請注意校園騎車安全！`,
    timer: 3.5
  };
}

function triggerDrownAndRescue() {
  if (player.isDrowned) return;
  player.isDrowned = true;
  pet.hasJetski = true;
  pet.rescuePhase = 'rushing';
  state.shakeTimer = 0.5;
  completeQuest(2);

  state.dialogBox = {
    title: "🫧 游泳超過 10 秒，溺斃危機！",
    text: `你在水裡待太久溺水了！寵物「${pet.name}」騎著水上摩托車火速衝過來救你！（任務2完成）`,
    timer: 5.5
  };
}

function updateWorld(dt) {
  if (state.shakeTimer > 0) state.shakeTimer = max(0, state.shakeTimer - dt);
  if (player.stunTimer > 0) player.stunTimer = max(0, player.stunTimer - dt);
  if (player.punchAnim > 0) player.punchAnim = max(0, player.punchAnim - dt);
  if (fightState.hitFlash > 0) fightState.hitFlash = max(0, fightState.hitFlash - dt);
  if (rewardBannerTimer > 0) rewardBannerTimer = max(0, rewardBannerTimer - dt);

  if (fightState.active) {
    fightState.timer -= dt;
    if (fightState.timer <= 0) {
      fightState.active = false;
      fightState.target = null;
      state.dialogBox = {
        title: "⏱️ 搏擊時間到！",
        text: "差一點就把對手打趴了！靠近路人再按一次【右鍵】即可重新開戰。",
        timer: 3.5
      };
    }
  }

  for (let i = crashSparks.length - 1; i >= 0; i--) {
    const sp = crashSparks[i];
    sp.life -= dt;
    sp.vy -= 14 * dt;
    sp.x += sp.vx * dt;
    sp.y = max(0.08, sp.y + sp.vy * dt);
    sp.z += sp.vz * dt;
    if (sp.life <= 0) crashSparks.splice(i, 1);
  }

  for (let i = rewardParticles.length - 1; i >= 0; i--) {
    const rp = rewardParticles[i];
    rp.life -= dt;
    rp.vy -= 9 * dt;
    rp.x += rp.vx * dt;
    rp.y = max(0.1, rp.y + rp.vy * dt);
    rp.z += rp.vz * dt;
    if (rp.life <= 0) rewardParticles.splice(i, 1);
  }

  if (allQuestsRewarded && random() < 0.25) {
    const ang = random(TWO_PI);
    rewardParticles.push({
      x: player.x + cos(ang) * 0.6,
      y: (player.isSwimming ? -1.2 : 0.4) + random(0, 1.2),
      z: player.z + sin(ang) * 0.6,
      vx: cos(ang) * 1.5,
      vy: random(1.8, 3.8),
      vz: sin(ang) * 1.5,
      size: random(0.1, 0.18),
      color: random(['#ffd166', '#4cc9f0', '#ff595e', '#70e000']),
      life: 1.0
    });
  }

  for (let i = swimRipples.length - 1; i >= 0; i--) {
    const rp = swimRipples[i];
    rp.life -= dt;
    rp.r += 1.4 * dt;
    if (rp.life <= 0) swimRipples.splice(i, 1);
  }

  for (let i = drownBubbles.length - 1; i >= 0; i--) {
    const bb = drownBubbles[i];
    bb.life -= dt;
    bb.y += 1.5 * dt;
    if (bb.life <= 0) drownBubbles.splice(i, 1);
  }

  cycleTimer -= dt;
  if (cycleTimer <= 0) {
    cycleTimer = DAY_CYCLE_SECONDS;
    state.isNight = !state.isNight;
    state.dialogBox = {
      title: state.isNight ? "🌙 進入黑夜模式（路燈與車燈亮起）" : "☀️ 進入白天模式",
      text: state.isNight
        ? "一分鐘到，天色轉為黑夜，校園路燈與自行車前燈已亮起！"
        : "一分鐘到，晨光灑落淡江校園，白天模式開始！",
      timer: 4.5
    };
  }

  if (isRaining()) {
    rainDrops.forEach(rd => {
      rd.y -= rd.speed * dt;
      rd.x -= 2.2 * dt;
      if (rd.y < 0.1) {
        rd.y = random(18, 25);
        rd.x = random(-36, 36);
        rd.z = random(-34, 22);
      }
    });
  }

  if (player.isSwimming && !player.isDrowned) {
    player.swimTimer += dt;
    if (player.swimTimer >= SWIM_DROWN_SECONDS) {
      triggerDrownAndRescue();
    }
  } else if (!player.isSwimming) {
    player.swimTimer = 0;
  }

  if (player.isDrowned && random() < 0.45) {
    drownBubbles.push({
      x: player.x + random(-0.4, 0.4),
      y: -1.6,
      z: player.z + random(-0.4, 0.4),
      r: random(0.07, 0.15),
      life: 0.9
    });
  }

  let forwardIn = 0;
  let rightIn = 0;
  if (keysDown['w'] || keysDown['arrowup']) forwardIn += 1;
  if (keysDown['s'] || keysDown['arrowdown']) forwardIn -= 1;
  if (keysDown['d'] || keysDown['arrowright']) rightIn += 1;
  if (keysDown['a'] || keysDown['arrowleft']) rightIn -= 1;

  if (!state.isSitting && !fightState.active && !player.isDrowned && player.stunTimer <= 0 && (forwardIn !== 0 || rightIn !== 0)) {
    const fwdX = -sin(camYaw);
    const fwdZ = -cos(camYaw);
    const rgtX = cos(camYaw);
    const rgtZ = -sin(camYaw);

    let mx = fwdX * forwardIn + rgtX * rightIn;
    let mz = fwdZ * forwardIn + rgtZ * rightIn;
    const mLen = hypot(mx, mz) || 1;
    mx /= mLen;
    mz /= mLen;

    const speed = player.isSwimming ? 5.2 * dt : 7.0 * dt;
    const nx = player.x + mx * speed;
    const nz = player.z + mz * speed;

    if (canStandAt(nx, nz, player.isSwimming)) {
      player.x = nx;
      player.z = nz;
    } else if (canStandAt(nx, player.z, player.isSwimming)) {
      player.x = nx;
    } else if (canStandAt(player.x, nz, player.isSwimming)) {
      player.z = nz;
    }

    const targetAngle = atan2(mx, mz);
    let diff = targetAngle - player.rotY;
    while (diff < -PI) diff += TWO_PI;
    while (diff > PI) diff -= TWO_PI;
    player.rotY += diff * 0.24;
    player.phase += dt * (player.isSwimming ? 8 : 11);

    if (player.isSwimming && random() < 0.25) {
      swimRipples.push({ x: player.x, z: player.z, r: 0.2, life: 0.7 });
    }
  } else {
    player.phase = 0;
  }

  if (player.isDrowned && pet.rescuePhase === 'rushing') {
    const dx = player.x - pet.x;
    const dz = player.z - pet.z;
    const dist = hypot(dx, dz);
    if (dist > 0.6) {
      const spd = 14.0 * dt;
      pet.x += (dx / dist) * spd;
      pet.z += (dz / dist) * spd;
      pet.rotY = atan2(dx, dz);
      if (random() < 0.4) swimRipples.push({ x: pet.x, z: pet.z, r: 0.3, life: 0.65 });
    } else {
      pet.rescuePhase = 'returning';
    }
  } else if (player.isDrowned && pet.rescuePhase === 'returning') {
    const safeLand = findNearbyLandPoint();
    const dx = safeLand.x - pet.x;
    const dz = safeLand.z - pet.z;
    const dist = hypot(dx, dz);
    if (dist > 0.35) {
      const spd = 11.5 * dt;
      pet.x += (dx / dist) * spd;
      pet.z += (dz / dist) * spd;
      pet.rotY = atan2(dx, dz);
      player.x = pet.x;
      player.z = pet.z;
      if (random() < 0.35) swimRipples.push({ x: pet.x, z: pet.z, r: 0.3, life: 0.65 });
    } else {
      player.x = safeLand.x;
      player.z = safeLand.z;
      player.isSwimming = false;
      player.isDrowned = false;
      player.swimTimer = 0;
      pet.hasJetski = false;
      pet.rescuePhase = 'idle';
      state.dialogBox = {
        title: `🚤 寵物「${pet.name}」救援成功！`,
        text: `「${pet.name}」騎著水上摩托車把你平安救回岸邊了！`,
        timer: 5.5
      };
    }
  } else {
    const followDist = 1.15;
    const goalX = player.x - sin(player.rotY) * followDist;
    const goalZ = player.z - cos(player.rotY) * followDist;
    const pdx = goalX - pet.x;
    const pdz = goalZ - pet.z;
    const pdist = hypot(pdx, pdz);
    if (pdist > 0.25) {
      const pSpd = min(pdist * 4.5, 7.5) * dt;
      pet.x += (pdx / pdist) * pSpd;
      pet.z += (pdz / pdist) * pSpd;
      pet.rotY = atan2(pdx, pdz);
      pet.phase += dt * 12;
    }
    pet.isSwimming = !isOnLand(pet.x, pet.z);
  }

  let floatOrder = 0;
  npcs.forEach(npc => {
    if (npc.defeatedFloating) {
      const offsetDist = 1.25 + floatOrder * 0.75;
      const sideOffset = (floatOrder % 2 === 0 ? -0.65 : 0.65);
      const bx = player.x - sin(player.rotY) * offsetDist + cos(player.rotY) * sideOffset;
      const bz = player.z - cos(player.rotY) * offsetDist - sin(player.rotY) * sideOffset;
      npc.x = lerp(npc.x, bx, min(1, dt * 7));
      npc.z = lerp(npc.z, bz, min(1, dt * 7));
      npc.rotY = player.rotY;
      floatOrder++;
    } else if (npc.patrol) {
      const target = npc.patrol[npc.pIdx];
      const dx = target.x - npc.x;
      const dz = target.z - npc.z;
      const dist = hypot(dx, dz);
      if (dist < 0.2) {
        npc.pIdx = (npc.pIdx + 1) % npc.patrol.length;
      } else {
        const step = 1.8 * dt;
        npc.x += (dx / dist) * step;
        npc.z += (dz / dist) * step;
        npc.rotY = atan2(dx, dz);
        npc.phase += dt * 7;
      }
    }
  });

  cyclists.forEach(cy => {
    if (cy.defeatedFloating) {
      const offsetDist = 1.25 + floatOrder * 0.75;
      const sideOffset = (floatOrder % 2 === 0 ? -0.65 : 0.65);
      const bx = player.x - sin(player.rotY) * offsetDist + cos(player.rotY) * sideOffset;
      const bz = player.z - cos(player.rotY) * offsetDist - sin(player.rotY) * sideOffset;
      cy.x = lerp(cy.x, bx, min(1, dt * 7));
      cy.z = lerp(cy.z, bz, min(1, dt * 7));
      cy.rotY = player.rotY;
      floatOrder++;
      return;
    }

    if (cy.cooldown > 0) cy.cooldown = max(0, cy.cooldown - dt);
    const wp = cy.waypoints[cy.wpIndex];
    const dx = wp.x - cy.x;
    const dz = wp.z - cy.z;
    const dist = hypot(dx, dz);
    if (dist < 0.25) {
      cy.wpIndex = (cy.wpIndex + 1) % cy.waypoints.length;
    } else {
      const spd = 4.2 * dt;
      cy.x += (dx / dist) * spd;
      cy.z += (dz / dist) * spd;
      cy.rotY = atan2(dx, dz);
      cy.wheelPhase += dt * 14;
    }

    if (!state.isSitting && !player.isSwimming && !fightState.active && cy.cooldown <= 0) {
      const cDist = hypot(player.x - cy.x, player.z - cy.z);
      if (cDist < 0.95) {
        cy.cooldown = 1.6;
        const pushAng = atan2(player.x - cy.x, player.z - cy.z);
        const bx = player.x + sin(pushAng) * 0.9;
        const bz = player.z + cos(pushAng) * 0.9;
        if (canStandAt(bx, bz, false)) {
          player.x = bx;
          player.z = bz;
        }
        triggerCrashEffect((player.x + cy.x) * 0.5, (player.z + cy.z) * 0.5, cy.name);
      }
    }
  });

  balls.forEach(b => {
    const bdx = b.x - player.x;
    const bdz = b.z - player.z;
    const bdist = hypot(bdx, bdz);
    if (bdist < b.r + 0.45 && bdist > 0.001) {
      b.vx += (bdx / bdist) * 4.5;
      b.vz += (bdz / bdist) * 4.5;
      b.vy = max(b.vy, 2.5);
    }

    b.vy -= 18 * dt;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.z += b.vz * dt;
    b.rotX += b.vz * dt * 2;
    b.rotZ -= b.vx * dt * 2;

    if (b.y <= b.r + 0.05) {
      b.y = b.r + 0.05;
      b.vy = abs(b.vy) > 1.2 ? -b.vy * 0.65 : 0;
      b.vx *= 0.94;
      b.vz *= 0.94;
    }

    if (b.x < b.bounds.minX) { b.x = b.bounds.minX; b.vx *= -0.7; }
    if (b.x > b.bounds.maxX) { b.x = b.bounds.maxX; b.vx *= -0.7; }
    if (b.z < b.bounds.minZ) { b.z = b.bounds.minZ; b.vz *= -0.7; }
    if (b.z > b.bounds.maxZ) { b.z = b.bounds.maxZ; b.vz *= -0.7; }
  });

  let best = null, minD = Infinity;
  interactables.forEach(item => {
    if (item.active === false) return;
    const d = hypot(player.x - item.x, player.z - item.z);
    if (d < item.radius && d < minD) {
      minD = d;
      best = item;
    }
  });
  state.nearestInteractable = best;

  if (state.dialogBox) {
    state.dialogBox.timer -= dt;
    if (state.dialogBox.timer <= 0) state.dialogBox = null;
  }
}

function canStandAt(nx, nz, allowWater) {
  const onGround = walkRects.some(r => nx >= r.minX && nx <= r.maxX && nz >= r.minZ && nz <= r.maxZ);
  if (!onGround) {
    if (!allowWater) return false;
    if (abs(nx) > 38 || nz < -36 || nz > 24) return false;
  }
  const hitRect = blockRects.some(r => nx >= r.minX - 0.35 && nx <= r.maxX + 0.35 && nz >= r.minZ - 0.35 && nz <= r.maxZ + 0.35);
  if (hitRect) return false;
  const hitCircle = blockCircles.some(c => hypot(nx - c.x, nz - c.z) < c.r + 0.32);
  if (hitCircle) return false;
  return true;
}

window.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  keysDown[k] = true;

  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k) || e.code === 'Space') {
    e.preventDefault();
  }

  if (e.code === 'Space' || e.key === ' ' || k === 'e') {
    if (fightState.active) {
      registerFightHit();
    } else {
      triggerInteraction();
    }
    return;
  }
  if (k === 'n') {
    state.isNight = !state.isNight;
    cycleTimer = DAY_CYCLE_SECONDS;
  }
  if (k === 'f') {
    weatherIndex = (weatherIndex + 1) % WEATHER_MODES.length;
    if (!isRaining()) {
      player.hasUmbrella = false;
    }
    const labels = { sunny: '☀️ 晴朗天氣', rain: '🌧️ 下雨中', mist: '🌫️ 微霧午後' };
    state.dialogBox = {
      title: "🌤️ 天氣切換",
      text: `目前天氣：${labels[getWeather()]}`,
      timer: 3
    };
  }
  if (k === 'r') {
    camDist = 620;
    camYaw = 0.65;
    camPitch = 0.50;
  }
});

window.addEventListener('keyup', (e) => {
  keysDown[e.key.toLowerCase()] = false;
});

window.addEventListener('blur', () => {
  keysDown = {};
});

function mouseWheel(event) {
  camDist = constrain(camDist + event.delta * 0.45, 320, 1200);
  return false;
}

function triggerInteraction() {
  if (player.isDrowned) return;

  if (state.isSitting) {
    state.isSitting = false;
    const b = state.sittingBench;
    player.x = b.x + sin(b.rotY) * 1.1;
    player.z = b.z + cos(b.rotY) * 1.1;
    state.sittingBench = null;
    return;
  }

  if (player.isSwimming) {
    const land = findNearbyLandPoint();
    player.x = land.x;
    player.z = land.z;
    player.isSwimming = false;
    player.swimTimer = 0;
    state.dialogBox = {
      title: "🏖️ 順利上岸！",
      text: `你和${pet.name}一起游回岸邊了！`,
      timer: 3.5
    };
    return;
  }

  const target = state.nearestInteractable;
  if (target) {
    if (target.type === 'bench') {
      state.isSitting = true;
      state.sittingBench = target;
      player.x = target.x;
      player.z = target.z;
      player.rotY = target.rotY;
      completeQuest(4);
      state.dialogBox = {
        title: `🪑 ${target.label}`,
        text: "你坐上長椅休息了，再按一次「空白鍵」即可起身。（任務4完成）",
        timer: 3.5
      };
      return;
    } else if (target.type === 'umbrella') {
      const u = target.umbObj;
      u.picked = true;
      player.hasUmbrella = true;
      player.umbrellaColor = u.color;
      state.dialogBox = {
        title: "☂️ 撿到雨傘！",
        text: `你在場景裡找到了「${u.label}」，現在可以遮雨囉！`,
        timer: 4.5
      };
      return;
    } else if (target.type === 'npc') {
      const npc = target.npcObj;
      npc.rotY = atan2(player.x - npc.x, player.z - npc.z);

      if (npc.role === 'teacher' && !player.hasSwimsuit) {
        player.hasSwimsuit = true;
        player.hasUmbrella = false;
        completeQuest(1);
        state.dialogBox = {
          title: `🩱 收到${npc.name}給的泳衣！`,
          text: `${npc.name}：「這套泳衣給你！走到水邊按「空白鍵」下水吧！」（任務1完成）`,
          timer: 6.5
        };
        return;
      }

      if (isRaining() && !player.hasUmbrella) {
        const borrowChance = npc.hasSpareUmbrella ? 0.65 : 0.2;
        if (random() < borrowChance) {
          player.hasUmbrella = true;
          player.umbrellaColor = npc.umbrellaColor;
          state.dialogBox = {
            title: `☂️ 向${npc.name}借傘成功！`,
            text: `${npc.name}：「看你沒帶傘會淋濕，這把雨傘先借你撐吧！」`,
            timer: 5.5
          };
          return;
        } else {
          state.dialogBox = {
            title: `${npc.name}（借傘未果）`,
            text: `${npc.name}：「拍謝，我今天剛好沒多帶傘耶！你可以再去廣場或圖書館附近找找看。」`,
            timer: 5.5
          };
          return;
        }
      }

      const msg = npc.dialogues[npc.idx % npc.dialogues.length];
      npc.idx++;
      state.dialogBox = {
        title: `${npc.name}（${npc.role === 'teacher' ? '教科老師' : '教科同學'}）`,
        text: msg,
        timer: 7
      };
      return;
    } else if (target.type === 'library') {
      const available = state.bookCatalog.filter(b => !state.borrowedBooks.includes(b));
      completeQuest(4);
      if (available.length > 0) {
        const picked = random(available);
        state.borrowedBooks.push(picked);
        target.borrowed = true;
        state.dialogBox = {
          title: "📚 覺生紀念圖書館 - 借書成功！",
          text: `你借閱了 ${picked}（任務4完成！目前共借閱 ${state.borrowedBooks.length} 本書）`,
          timer: 6
        };
      } else {
        state.dialogBox = {
          title: "📚 覺生紀念圖書館",
          text: "你已經把推薦書單全部借完囉！（任務4完成）",
          timer: 5
        };
      }
      return;
    } else if (target.type === 'ball') {
      const b = target.ballObj;
      b.vx = sin(player.rotY) * 9.5;
      b.vz = cos(player.rotY) * 9.5;
      b.vy = 6.5;
      completeQuest(5);
      state.dialogBox = {
        title: `⚽ 運動場互動`,
        text: `你用力踢/投出了${b.name}！（任務5完成）`,
        timer: 2.5
      };
      return;
    } else if (target.type === 'gate') {
      completeQuest(5);
      state.dialogBox = {
        title: "🚪 淡江大學校門",
        text: "歡迎來到淡江大學！往北過橋可達書卷廣場與覺生紀念圖書館。（任務5完成）",
        timer: 6
      };
      return;
    } else if (target.type === 'landmark') {
      completeQuest(5);
      state.dialogBox = {
        title: "🏛️ 書卷廣場",
        text: "北往圖書館、東往運動場、西往教育科技系館與文館、南往校門。（任務5完成）",
        timer: 6.5
      };
      return;
    } else if (target.type === 'dept') {
      state.dialogBox = {
        title: "💻 教育科技系館",
        text: "教育科技學系區域，可與陳教授交流數位教材與拿泳衣。",
        timer: 6
      };
      return;
    } else if (target.type === 'arts') {
      state.dialogBox = {
        title: "📖 文館",
        text: "淡江文館區域，適合人文與跨域課程交流。",
        timer: 6
      };
      return;
    }
  }

  if (isNearWaterEdge()) {
    if (!player.hasSwimsuit) {
      state.dialogBox = {
        title: "🩱 還沒有泳衣喔！",
        text: "先去找老師（如教科系陳教授或多媒體林老師）對話拿到泳衣，再來水邊按「空白鍵」下水游泳！",
        timer: 5
      };
      return;
    }
    const wPt = findNearbyWaterPoint();
    if (wPt) {
      player.x = wPt.x;
      player.z = wPt.z;
      player.isSwimming = true;
      player.swimTimer = 0;
      completeQuest(2);
      swimRipples.push({ x: player.x, z: player.z, r: 0.25, life: 0.9 });
      state.dialogBox = {
        title: "🏊 下水游泳囉！（任務2完成）",
        text: `你跳進水裡游泳了！注意：游泳超過 ${SWIM_DROWN_SECONDS} 秒會溺斃，${pet.name}會騎水上摩托車來救你！`,
        timer: 5
      };
      return;
    }
  }

  state.dialogBox = {
    title: "💡 互動提示",
    text: "照著左上角 1～5 任務格完成互動，全部完成可獲得全場特效獎勵！",
    timer: 4
  };
}

// ==========================================
// 7. 360度永遠可見文字投影、左上角五格任務卡與獎勵特效 HUD
// ==========================================
function worldToScreen360(wx, wy, wz) {
  const b = getCameraBasis();
  const vx = wx * SCALE - b.camX;
  const vy = -wy * SCALE - b.camY;
  const vz = wz * SCALE - b.camZ;

  const camSpaceX = vx * b.rx + vy * b.ry + vz * b.rz;
  const camSpaceY = vx * b.ux + vy * b.uy + vz * b.uz;
  const camSpaceZ = vx * b.fx + vy * b.fy + vz * b.fz;

  const fov = PI / 4;
  const tanHalf = Math.tan(fov / 2);

  if (camSpaceZ <= 4) {
    const ang = Math.atan2(camSpaceY, camSpaceX);
    const edgeX = width * 0.5 + Math.cos(ang) * (width * 0.42);
    const edgeY = height * 0.5 - Math.sin(ang) * (height * 0.40);
    return {
      x: constrain(edgeX, 90, width - 90),
      y: constrain(edgeY, 60, height - 60),
      behind: true
    };
  }

  const halfH = tanHalf * camSpaceZ;
  const halfW = halfH * (width / height);

  const sx = (camSpaceX / halfW + 1) * 0.5 * width;
  const sy = (1 - camSpaceY / halfH) * 0.5 * height;

  return {
    x: constrain(sx, 90, width - 90),
    y: constrain(sy, 60, height - 60),
    behind: false
  };
}

function drawTag(wx, wy, wz, label, bgCol = 'rgba(255,255,255,0.96)', txtCol = '#182028') {
  const s = worldToScreen360(wx, wy, wz);
  const textToShow = s.behind ? "↻ " + label : label;

  hud.push();
  hud.textSize(14);
  hud.textStyle(BOLD);
  const tw = hud.textWidth(textToShow) + 24;
  hud.rectMode(CENTER);
  hud.stroke(20, 28, 36, 220);
  hud.strokeWeight(2);
  hud.fill(bgCol);
  hud.rect(s.x, s.y, tw, 30, 15);

  hud.noStroke();
  hud.fill(txtCol);
  hud.textAlign(CENTER, CENTER);
  hud.text(textToShow, s.x, s.y);
  hud.pop();
}

function drawQuestCard() {
  const doneCnt = getCompletedQuestCount();
  const cardW = 290;
  const cardH = 188;
  const x = 18;
  const y = 18;

  hud.push();
  hud.fill(255, 255, 255, 242);
  hud.stroke(allQuestsRewarded ? '#f2a900' : '#d5dde5');
  hud.strokeWeight(allQuestsRewarded ? 3 : 1.5);
  hud.rect(x, y, cardW, cardH, 16);

  hud.noStroke();
  hud.fill('#1c2530');
  hud.textAlign(LEFT, TOP);
  hud.textSize(16);
  hud.textStyle(BOLD);
  hud.text("淡江校園互動任務", x + 16, y + 14);

  hud.fill('#64748b');
  hud.textSize(12);
  hud.textStyle(NORMAL);
  hud.text(allQuestsRewarded ? "已解鎖五格特效獎勵！" : `完成 ${doneCnt} / 5`, x + 16, y + 36);

  // 1～5 圓圈進度格（仿照參考圖左上角）
  const startX = x + 30;
  const circleY = y + 66;
  const gap = 46;
  for (let i = 0; i < quests.length; i++) {
    const q = quests[i];
    const cx = startX + i * gap;
    hud.push();
    hud.rectMode(CENTER);
    if (q.done) {
      hud.fill('#2e9e5b');
      hud.noStroke();
      hud.circle(cx, circleY, 28);
      hud.fill('#ffffff');
      hud.textAlign(CENTER, CENTER);
      hud.textSize(14);
      hud.textStyle(BOLD);
      hud.text("✓", cx, circleY + 1);
    } else {
      hud.fill('#e2e8f0');
      hud.stroke('#cbd5e1');
      hud.strokeWeight(1.5);
      hud.circle(cx, circleY, 28);
      hud.noStroke();
      hud.fill('#64748b');
      hud.textAlign(CENTER, CENTER);
      hud.textSize(13);
      hud.textStyle(BOLD);
      hud.text(String(q.id), cx, circleY + 1);
    }
    hud.pop();
  }

  // 目前未完成的第一個任務提示
  const nextQuest = quests.find(q => !q.done);
  hud.textAlign(LEFT, TOP);
  if (nextQuest) {
    hud.fill('#c93b2b');
    hud.textSize(13);
    hud.textStyle(BOLD);
    hud.text(`目前任務：${nextQuest.title}`, x + 16, y + 92);

    hud.fill('#334155');
    hud.textSize(12);
    hud.textStyle(NORMAL);
    hud.text(nextQuest.hint, x + 16, y + 114);
  } else {
    hud.fill('#b45309');
    hud.textSize(13);
    hud.textStyle(BOLD);
    hud.text("★ 五格全數完成！特效獎勵生效中 ★", x + 16, y + 94);
    hud.fill('#334155');
    hud.textSize(12);
    hud.textStyle(NORMAL);
    hud.text("角色光環與慶典粒子已啟動！", x + 16, y + 116);
  }

  const mins = Math.floor(cycleTimer / 60);
  const secs = Math.floor(cycleTimer % 60).toString().padStart(2, '0');
  hud.fill('#475569');
  hud.textSize(11);
  hud.text(`WASD移動・右鍵搏擊・空白鍵互動・${state.isNight ? '黑夜' : '白天'} ${mins}:${secs}`, x + 16, y + 148);
  hud.text(`泳衣:${player.hasSwimsuit ? '有' : '無'}・借書:${state.borrowedBooks.length}本・跟班:${getFloatingCount()}人`, x + 16, y + 164);
  hud.pop();
}

function drawHUD() {
  hud.clear();

  // 360度永遠可見的地點與物件標示
  drawTag(0, 5.4, 16.5, "① 淡江校門", 'rgba(255,248,225,0.96)', '#9e2a1c');
  drawTag(0, 4.4, 0, "② 書卷廣場", 'rgba(255,255,255,0.96)', '#1d2b3a');
  drawTag(0, 7.4, -24.5, "③ 覺生紀念圖書館", 'rgba(232,246,255,0.96)', '#12436b');
  drawTag(24.5, 4.4, -3.5, "④ 運動場", 'rgba(235,250,235,0.96)', '#1f5c2e');
  drawTag(-23.5, 5.7, 0, "⑤ 教育科技系館", 'rgba(255,240,238,0.96)', '#8f2419');
  drawTag(-23.5, 5.8, -20.2, "⑥ 文館", 'rgba(244,240,255,0.96)', '#3b2d6b');

  const petLabel = pet.hasJetski ? `🚤 ${pet.name}（水上摩托車救援中！）` : `🐱 寵物：${pet.name}`;
  drawTag(pet.x, pet.isSwimming ? -0.6 : 1.15, pet.z, petLabel, 'rgba(255,236,194,0.96)', '#7a3e00');

  cyclists.forEach(cy => {
    const label = cy.defeatedFloating
      ? `🎈 飄浮跟班：${cy.name}`
      : "🚲 " + cy.name + (state.isNight ? " 💡" : "");
    drawTag(cy.x, 2.3, cy.z, label, cy.defeatedFloating ? 'rgba(255,214,102,0.95)' : 'rgba(46,111,64,0.94)', '#1a1a1a');
  });

  groundUmbrellas.forEach(u => {
    if (!u.picked) {
      drawTag(u.x, 1.4, u.z, "☂️ " + u.label, 'rgba(255,250,220,0.95)', '#222');
    }
  });

  npcs.forEach(npc => {
    const label = npc.defeatedFloating
      ? `🎈 飄浮跟班：${npc.name}`
      : (npc.role === 'teacher' ? '👩‍🏫 老師｜' : '🎓 同學｜') + npc.name;
    drawTag(npc.x, 2.15, npc.z, label, npc.defeatedFloating ? 'rgba(255,214,102,0.95)' : 'rgba(34,49,66,0.94)', npc.defeatedFloating ? '#1a1a1a' : '#fff');
  });

  if (player.isDrowned) {
    drawTag(player.x, 0.8, player.z, "🫧 溺斃中！等待寵物摩托車救援！", '#d32f2f', '#fff');
  } else if (state.isSitting) {
    drawTag(player.x, 2.3, player.z, "按 [空白鍵] 起身離開長椅", '#e8743b', '#fff');
  } else if (player.isSwimming) {
    const leftSec = max(0, (SWIM_DROWN_SECONDS - player.swimTimer)).toFixed(1);
    drawTag(player.x, 0.5, player.z, `🏊 游泳中（剩 ${leftSec}s 溺水）｜按 [空白鍵] 上岸`, '#0288d1', '#fff');
  } else if (state.nearestInteractable) {
    const t = state.nearestInteractable;
    drawTag(t.x, 2.35, t.z, t.prompt, '#e8743b', '#fff');
  } else if (isNearWaterEdge()) {
    drawTag(player.x, 2.2, player.z, player.hasSwimsuit ? "按 [空白鍵] 下水游泳" : "需先跟老師拿泳衣才能下水", '#0288d1', '#fff');
  }

  // 左上角五格任務卡片
  drawQuestCard();

  // 五格全數完成時的獎勵橫幅
  if (rewardBannerTimer > 0) {
    hud.push();
    const bw = min(560, width - 40);
    const bx = width / 2 - bw / 2;
    const by = 24;
    hud.fill(255, 248, 214, 248);
    hud.stroke('#f2a900');
    hud.strokeWeight(3);
    hud.rect(bx, by, bw, 54, 14);
    hud.noStroke();
    hud.fill('#9a3412');
    hud.textAlign(CENTER, CENTER);
    hud.textSize(16);
    hud.textStyle(BOLD);
    hud.text("🏆 五格任務全數完成！解鎖【淡江傳奇光環】特效獎勵！", width / 2, by + 27);
    hud.pop();
  }

  // 自由搏擊血條 HUD
  if (fightState.active && fightState.target) {
    hud.push();
    const fw = 420;
    const fx = width / 2 - fw / 2;
    const fy = 88;
    hud.fill(20, 24, 32, 235);
    hud.stroke('#ff595e');
    hud.strokeWeight(3);
    hud.rect(fx, fy, fw, 88, 12);

    hud.noStroke();
    hud.fill('#ffd166');
    hud.textSize(15);
    hud.textStyle(BOLD);
    hud.textAlign(LEFT, TOP);
    hud.text(`🥊 自由搏擊：${fightState.target.name}（剩餘 ${fightState.timer.toFixed(1)}s）`, fx + 16, fy + 12);

    hud.fill(70, 75, 85);
    hud.rect(fx + 16, fy + 38, fw - 32, 18, 6);
    const hpRatio = fightState.enemyHp / fightState.enemyMaxHp;
    hud.fill('#ff595e');
    hud.rect(fx + 16, fy + 38, (fw - 32) * hpRatio, 18, 6);

    hud.fill('#fff');
    hud.textSize(12);
    hud.text(`【連點左鍵】出拳！已連擊 ${fightState.clickCount} 下 ｜ 敵方 HP: ${fightState.enemyHp}%`, fx + 16, fy + 62);
    hud.pop();
  }

  if (state.dialogBox) {
    hud.push();
    const boxW = min(680, width - 40);
    const bx = width / 2 - boxW / 2;
    const by = height - 122;
    hud.fill(255, 255, 255, 252);
    hud.stroke('#e8743b');
    hud.strokeWeight(3);
    hud.rect(bx, by, boxW, 96, 14);

    hud.noStroke();
    hud.fill('#c93b2b');
    hud.textAlign(LEFT, TOP);
    hud.textSize(15);
    hud.textStyle(BOLD);
    hud.text(state.dialogBox.title, bx + 20, by + 18);

    hud.fill('#222');
    hud.textSize(14);
    hud.textStyle(NORMAL);
    hud.text(state.dialogBox.text, bx + 20, by + 48);
    hud.pop();
  }
}

function hypot(a, b) {
  return Math.hypot(a, b);
}