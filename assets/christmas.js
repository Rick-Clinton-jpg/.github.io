/* Christmas, from 1 December to 6 January (by the visitor's own date). Outside those dates
   this file does nothing, so the page goes back to normal by itself and returns next December.
   It adds pixel snow with an on/off button, a snowman and a tree in the bottom corners, and a
   cozy room after "The person behind the work" whose gifts open AI safety sites. */
(() => {
  'use strict';

  const today = new Date();
  const inSeason = today.getMonth() === 11 || (today.getMonth() === 0 && today.getDate() <= 6);
  if (!inSeason) return;

  const GIFTS = [
    { name: 'AISafety.info', note: 'Plain answers to common questions about AI risk', url: 'https://aisafety.info/' },
    { name: 'AISafety.com', note: 'Courses, communities, events and jobs in one place', url: 'https://www.aisafety.com/' },
    { name: 'BlueDot Impact', note: 'Free online courses in AI safety and governance', url: 'https://bluedot.org/' },
    { name: '80,000 Hours', note: 'Why losing control of AI is a pressing problem', url: 'https://80000hours.org/problem-profiles/loss-of-control/' },
    { name: 'Center for AI Safety', note: 'An overview of catastrophic AI risks', url: 'https://safe.ai/ai-risk' },
    { name: 'International AI Safety Report', note: 'The 2026 global scientific assessment', url: 'https://internationalaisafetyreport.org/' }
  ];

  const root = document.documentElement;
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const store = {
    get(key) { try { return localStorage.getItem(key); } catch { return null; } },
    set(key, value) { try { localStorage.setItem(key, value); } catch { /* private mode */ } }
  };

  /* ---------- Pixel drawing ---------- */

  // Small seeded random numbers, so textures look the same on every frame.
  function seeded(seed) {
    return () => {
      seed = (seed + 0x6D2B79F5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // Half-width of an arch (straight sides, round top) on row y.
  const archHalf = (top, r, y) => {
    const cy = top + r;
    return y >= cy ? r : Math.round(Math.sqrt(Math.max(0, (r + 0.5) ** 2 - (cy - y) ** 2)));
  };

  function painter(ctx) {
    const fill = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); };
    const dot = (x, y, c) => fill(x, y, 1, 1, c);
    const ellipse = (cx, cy, rx, ry, c) => {
      ctx.fillStyle = c;
      for (let dy = -ry; dy <= ry; dy++) {
        const half = Math.round(rx * Math.sqrt(Math.max(0, 1 - (dy / (ry + 0.5)) ** 2)));
        ctx.fillRect(cx - half, cy + dy, half * 2 + 1, 1);
      }
    };
    const arch = (cx, top, bottom, r, c) => {
      ctx.fillStyle = c;
      for (let y = top; y <= bottom; y++) {
        const half = archHalf(top, r, y);
        ctx.fillRect(cx - half, y, half * 2 + 1, 1);
      }
    };
    // Rectangle with its corners clipped by one pixel.
    const box = (x, y, w, h, c) => { fill(x + 1, y, w - 2, h, c); fill(x, y + 1, w, h - 2, c); };
    const glow = (alpha, draw) => { ctx.globalAlpha = alpha; draw(); ctx.globalAlpha = 1; };
    const sprite = (x, y, rows, colors) => {
      rows.forEach((row, j) => {
        for (let i = 0; i < row.length; i++) if (colors[row[i]]) dot(x + i, y + j, colors[row[i]]);
      });
    };
    return { ctx, fill, dot, ellipse, arch, box, glow, sprite };
  }

  /* ---------- The cozy room (256 × 144 art pixels) ---------- */

  const W = 256, H = 144;
  const C = {
    wall: '#222a48', wallDot: '#2b3456', wallTop: '#1b2140',
    rail: '#6b4532', railHi: '#8a5a3e', panel: '#3a2925', panelLine: '#2b1e1b', panelHi: '#4b352f', base: '#2b1e1b',
    floor: ['#56382a', '#5e3d2c', '#513426', '#63412f'], floorLine: '#36231a', floorHi: '#6c4733',
    frame: '#6b4532', frameHi: '#8a5a3e', frameShade: '#4c2f22',
    sky: ['#111a3c', '#152049', '#1a2756', '#213066'], moon: '#f4e6a8', star: '#e8e2cf',
    house: '#2a2440', houseLit: '#ffcf73', snow: '#e6edf5', snowShade: '#a9b8cc',
    wire: '#151a30', bulbOff: '#4b4f63', lights: ['#ffe08a', '#ff9b6a', '#9be7ff', '#b5f28a', '#ff8fbf'],
    wreath: '#245f3b', wreathMid: '#2f7a4c', wreathHi: '#43966a', berry: '#e2483b', bow: '#d23b30', bowHi: '#ef6150', bowDark: '#8f241d',
    stone: ['#7d736c', '#73695f', '#857a71', '#6c635b'], stoneHi: '#988c81', mortar: '#4f4741', stoneDark: '#3d3632',
    firebox: '#120b0a', brick: '#241310', hearth: '#5e554e', hearthHi: '#7a6f66',
    mantel: '#6b4532', mantelHi: '#8f5f42', mantelShade: '#4c2f22', mantelDeep: '#2e1d16',
    fire: ['#fff0b5', '#ffc44d', '#ff8a2e', '#e24b2b'], log: '#5b3a24', logHi: '#7d5233', logEnd: '#b08a5e', grate: '#26262c',
    candle: '#efe3c8', candleShade: '#c9b994',
    tree: '#1f5b3a', treeHi: '#2c7a4b', treeHi2: '#43966a', treeShade: '#174a2f', treeDeep: '#0e3020', trunk: '#5b3a24',
    star: '#ffd65a', starHi: '#fff3b8', garland: '#e9c46a', skirt: '#a8392f', skirtHi: '#c8463a', trim: '#f4f1ea',
    baubles: ['#e2483b', '#f2c230', '#5aa9e6', '#e98aa6', '#f4f1ea', '#b06cd1'],
    sofa: '#ad593e', sofaHi: '#c4704f', sofaShade: '#8d4632', sofaDeep: '#6a3123', wood: '#2e1d16',
    sofa2: '#3e6074', sofa2Hi: '#557c90', sofa2Shade: '#2f4a5c', sofa2Deep: '#213c4b',
    pillow: '#e7c79a', pillowShade: '#c9a774', blanket: '#2f6f6a', blanketShade: '#24564f', blanketStripe: '#e7c79a',
    rugBorder: '#8f3a30', rug: '#6e2a27', rugRing: '#c9a25c',
    cat: '#8b8e99', catHi: '#a7aab3', catShade: '#6c6f7a', catWhite: '#e9e6df', catLine: '#3b3d47',
    outline: '#1a1420', hover: '#dc977a', mug: '#efe3c8'
  };

  const GIFT_LOOK = [
    { box: '#c8463a', hi: '#df6a56', shade: '#9c3329', ribbon: '#f2c230', ribbonShade: '#c99a1c' },
    { box: '#2f7a4e', hi: '#43966a', shade: '#225c3a', ribbon: '#e2483b', ribbonShade: '#ad3329', dots: '#9ed3a6' },
    { box: '#3e6aa8', hi: '#5a86c2', shade: '#2c4f80', ribbon: '#f4f1ea', ribbonShade: '#c9c3b5' },
    { box: '#e0a93a', hi: '#f0c45e', shade: '#b5832a', ribbon: '#c8463a', ribbonShade: '#9c3329', dots: '#fff0c2' },
    { box: '#efe3c8', hi: '#fff8ea', shade: '#cdbd9c', ribbon: '#2f7a4e', ribbonShade: '#225c3a', dots: '#c8463a' },
    { box: '#7a4f9a', hi: '#9469b5', shade: '#5c3a76', ribbon: '#f2c230', ribbonShade: '#c99a1c' }
  ];
  // Back row first, front row last, so the front gifts sit on top.
  const GIFT_SPOTS = [
    { x: 152, y: 104, w: 18, h: 14 }, { x: 172, y: 100, w: 14, h: 18 }, { x: 189, y: 106, w: 18, h: 12 },
    { x: 209, y: 103, w: 14, h: 15 }, { x: 160, y: 118, w: 20, h: 14 }, { x: 189, y: 117, w: 16, h: 15 }
  ];
  const TREE_X = 186;

  function drawWall(P) {
    P.fill(0, 0, W, 100, C.wall);
    P.fill(0, 0, W, 2, C.wallTop);
    for (let y = 14, row = 0; y < 68; y += 9, row++) {
      for (let x = row % 2 ? 6 : 1; x < W; x += 10) {
        P.dot(x, y - 1, C.wallDot); P.dot(x - 1, y, C.wallDot); P.dot(x + 1, y, C.wallDot); P.dot(x, y + 1, C.wallDot);
      }
    }
    P.fill(0, 70, W, 1, C.railHi); P.fill(0, 71, W, 2, C.rail); P.fill(0, 73, W, 23, C.panel);
    for (let x = 3; x < W; x += 28) {
      P.fill(x, 77, 22, 1, C.panelLine); P.fill(x, 77, 1, 16, C.panelLine);
      P.fill(x, 93, 22, 1, C.panelHi); P.fill(x + 21, 77, 1, 17, C.panelHi);
    }
    P.fill(0, 96, W, 1, C.railHi); P.fill(0, 97, W, 3, C.base);
  }

  function drawFloor(P) {
    const rand = seeded(7);
    for (let y = 100, row = 0; y < H; y += 5, row++) {
      let x = -((row * 13) % 30);
      while (x < W) {
        const len = 26 + Math.floor(rand() * 14);
        P.fill(x, y, len, 5, C.floor[Math.floor(rand() * C.floor.length)]);
        P.fill(x, y, len, 1, C.floorHi);
        P.fill(x, y, 1, 5, C.floorLine);
        x += len;
      }
      P.fill(0, y + 4, W, 1, C.floorLine);
    }
  }

  function drawStringLights(P, t, still) {
    const bulbs = [];
    for (let x = 0; x < W; x++) {
      const y = 3 + Math.round(Math.sin(((x % 32) / 32) * Math.PI) * 4);
      P.dot(x, y, C.wire);
      if (x % 6 === 3) bulbs.push([x, y + 1]);
    }
    bulbs.forEach(([x, y], i) => {
      const on = still || (i * 7 + t) % 9 > 1;
      const colour = C.lights[i % C.lights.length];
      if (on) P.glow(0.3, () => P.fill(x - 1, y - 1, 3, 4, colour));
      P.fill(x, y, 1, 2, on ? colour : C.bulbOff);
    });
  }

  function drawWindow(P, t, still) {
    const cx = 34, top = 13, r = 17, bottom = 61;
    P.arch(cx, 9, 65, 21, C.frameShade);
    P.arch(cx, 10, 64, 20, C.frame);
    for (let y = 10; y <= 64; y++) P.dot(cx - archHalf(10, 20, y), y, C.frameHi);
    for (let y = top; y <= bottom; y++) {
      const half = archHalf(top, r, y);
      P.fill(cx - half, y, half * 2 + 1, 1, C.sky[Math.min(3, Math.floor((y - top) / 12))]);
    }
    [[24, 20], [29, 15], [41, 31], [22, 33], [47, 27], [38, 17], [27, 41], [45, 40]].forEach(([x, y], i) => {
      if (still || (t + i * 3) % 11 !== 0) P.dot(x, y, C.star);
    });
    P.ellipse(42, 22, 3, 3, C.moon);
    P.ellipse(44, 21, 3, 3, C.sky[0]);
    // Snowy houses outside.
    const house = (x, w, roofY) => {
      for (let i = 0; i <= w / 2; i++) P.fill(x + i, roofY + (w / 2 - i), w - i * 2, 1, i < 2 ? C.snow : C.house);
      P.fill(x + 1, roofY + w / 2 + 1, w - 2, 57 - (roofY + w / 2 + 1), C.house);
      P.fill(x + Math.floor(w / 2) - 1, roofY + w / 2 + 3, 2, 2, C.houseLit);
    };
    house(18, 12, 44);
    house(37, 14, 42);
    P.fill(cx - r, 56, r * 2 + 1, 6, C.snow);
    P.fill(cx - r, 56, r * 2 + 1, 1, C.snowShade);
    // Snow falling outside.
    for (let i = 0; i < 14; i++) {
      const fx = cx - r + ((i * 11 + (still ? 0 : Math.round(Math.sin((t + i * 5) / 5)))) % (r * 2 + 1) + r * 2 + 1) % (r * 2 + 1);
      const fy = top + ((i * 17 + Math.floor((still ? 0 : t) * (0.5 + (i % 3) * 0.25))) % 44);
      if (fy < 56 && Math.abs(fx - cx) <= archHalf(top, r, fy)) P.dot(fx, fy, C.snow);
    }
    P.fill(cx - 1, top, 2, bottom - top + 1, C.frame);
    P.fill(cx - 1, top, 1, bottom - top + 1, C.frameHi);
    P.fill(cx - r, 36, r * 2 + 1, 2, C.frame);
    P.fill(cx - r, 36, r * 2 + 1, 1, C.frameHi);
    P.fill(10, 64, 49, 2, C.frameHi);
    P.fill(10, 66, 49, 1, C.frameShade);
  }

  function drawWreath(P) {
    const cx = 120, cy = 28;
    P.ellipse(cx, cy, 12, 12, C.wreath);
    const rand = seeded(3);
    for (let i = 0; i < 110; i++) {
      const a = rand() * Math.PI * 2, d = 7 + rand() * 5;
      P.dot(Math.round(cx + Math.cos(a) * d), Math.round(cy + Math.sin(a) * d), rand() < 0.55 ? C.wreathMid : C.wreathHi);
    }
    P.ellipse(cx, cy, 6, 6, C.wall);
    [[-9, -4], [8, -6], [-4, 8], [9, 4], [-10, 4], [2, -10], [-6, -9]].forEach(([dx, dy]) => {
      P.fill(cx + dx, cy + dy, 2, 2, C.berry); P.dot(cx + dx, cy + dy, C.bowHi);
    });
    P.sprite(cx - 4, cy + 9, ['.bb...bb.', 'bHbb.bbHb', '.bbbkbbb.', '...b.b...', '..b...b..'],
      { b: C.bow, H: C.bowHi, k: C.bowDark });
  }

  function drawFireplace(P, t, still) {
    const x0 = 90, x1 = 150, y0 = 54, y1 = 104;
    P.fill(x0, y0, x1 - x0 + 1, y1 - y0, C.mortar);
    const rand = seeded(11);
    for (let y = y0, row = 0; y < y1; y += 5, row++) {
      let x = x0 - (row % 2 ? 5 : 0);
      while (x <= x1) {
        const len = 7 + Math.floor(rand() * 5);
        const sx = Math.max(x, x0), ex = Math.min(x + len - 2, x1);
        if (ex >= sx) {
          P.fill(sx, y, ex - sx + 1, 4, C.stone[Math.floor(rand() * C.stone.length)]);
          P.fill(sx, y, ex - sx + 1, 1, C.stoneHi);
        }
        x += len;
      }
    }
    P.glow(0.28, () => P.fill(x1 - 5, y0, 6, y1 - y0, '#000'));
    // Opening and firebox.
    P.arch(120, 65, 103, 21, C.stoneDark);
    P.arch(120, 68, 103, 18, C.firebox);
    for (let y = 74; y < 100; y += 4) {
      const half = archHalf(68, 18, y) - 2;
      P.fill(120 - half, y, half * 2 + 1, 1, C.brick);
    }
    const flicker = still ? 0 : 0.06 * Math.sin(t * 1.3) + 0.03 * Math.sin(t * 3.1);
    P.glow(0.2 + flicker, () => P.arch(120, 72, 103, 15, '#ff7a2e'));
    // Back log, flames, front log.
    P.fill(108, 94, 24, 3, C.log); P.fill(108, 94, 24, 1, C.logHi); P.fill(131, 94, 2, 3, C.logEnd);
    for (let x = 106; x <= 134; x++) {
      const w = 1 - Math.abs(x - 120) / 15;
      const wave = still ? 0 : 2.5 * Math.sin(t * 0.9 + x * 1.7) + 1.5 * Math.sin(t * 1.9 + x * 0.6);
      const h = Math.max(1, Math.min(23, Math.round(5 + 15 * w + wave)));
      for (let k = 0; k < h; k++) {
        const f = k / h;
        P.dot(x, 97 - k, f < 0.25 ? C.fire[0] : f < 0.5 ? C.fire[1] : f < 0.78 ? C.fire[2] : C.fire[3]);
      }
    }
    if (!still) {
      for (let i = 0; i < 3; i++) P.dot(110 + ((t * 7 + i * 13) % 21), 80 - ((t * 2 + i * 9) % 10), C.fire[1]);
    }
    P.fill(104, 97, 32, 4, C.log); P.fill(104, 97, 32, 1, C.logHi);
    P.fill(103, 97, 2, 4, C.logEnd); P.fill(135, 97, 2, 4, C.logEnd);
    P.fill(102, 101, 36, 2, C.grate); P.fill(104, 103, 2, 1, C.grate); P.fill(134, 103, 2, 1, C.grate);
    // Hearth and mantel.
    P.fill(84, 104, 73, 4, C.hearth); P.fill(84, 104, 73, 1, C.hearthHi); P.fill(84, 107, 73, 1, C.stoneDark);
    P.fill(90, 53, 5, 5, C.mantelShade); P.fill(146, 53, 5, 5, C.mantelShade);
    P.fill(82, 46, 77, 2, C.mantelHi); P.fill(82, 48, 77, 4, C.mantel); P.fill(82, 52, 77, 1, C.mantelShade);
    P.fill(86, 53, 69, 1, C.mantelDeep);
    // Pine garland with small lights along the mantel.
    const pine = seeded(5);
    for (let x = 82; x <= 158; x++) {
      const h = 2 + Math.round(pine() * 2);
      P.fill(x, 46 - h, 1, h, pine() < 0.5 ? C.wreath : C.wreathMid);
      if (pine() < 0.25) P.dot(x, 46 - h, C.wreathHi);
    }
    for (let x = 85, i = 0; x < 158; x += 7, i++) {
      const on = still || (i * 3 + t) % 7 > 0;
      P.dot(x, 43 + (i % 2), on ? C.lights[i % C.lights.length] : C.bulbOff);
    }
    // Candles.
    [93, 146].forEach((x, i) => {
      P.fill(x, 37, 3, 7, C.candle); P.fill(x + 2, 37, 1, 7, C.candleShade);
      const lean = still ? 0 : (t + i * 2) % 4 === 0 ? 1 : 0;
      P.glow(0.3, () => P.ellipse(x + 1, 33, 2, 2, C.fire[1]));
      P.dot(x + 1 + lean, 34, C.fire[1]); P.dot(x + 1, 35, C.fire[0]); P.dot(x + 1, 36, C.wood);
    });
    // Stockings.
    const stocking = (x, body, shade, stripe) => {
      P.dot(x + 3, 50, C.wood);
      P.fill(x + 1, 55, 6, 8, body);
      if (stripe) for (let y = 56; y < 63; y += 3) P.fill(x + 1, y, 6, 1, stripe);
      P.fill(x + 1, 63, 9, 3, body); P.fill(x + 2, 66, 7, 1, shade);
      P.fill(x + 6, 55, 1, 8, shade); P.fill(x + 9, 63, 1, 3, shade);
      P.fill(x, 51, 8, 4, C.trim); P.fill(x, 54, 8, 1, '#cfc9bb');
    };
    stocking(99, '#c8463a', '#9c3329');
    stocking(115, '#2f7a4e', '#225c3a');
    stocking(131, '#efe3c8', '#cdbd9c', '#c8463a');
  }

  function drawRug(P) {
    P.ellipse(122, 122, 47, 11, C.rugBorder);
    P.ellipse(122, 122, 44, 9, C.rug);
    P.ellipse(122, 122, 37, 7, C.rugRing);
    P.ellipse(122, 122, 35, 6, C.rug);
    P.ellipse(122, 122, 13, 3, C.rugBorder);
    P.ellipse(122, 122, 10, 2, C.rugRing);
    for (let y = 118; y <= 126; y += 2) { P.dot(74, y, C.rugRing); P.dot(170, y, C.rugRing); }
  }

  function drawFirelight(P, t, still) {
    const flicker = still ? 0 : 0.03 * Math.sin(t * 1.3) + 0.02 * Math.sin(t * 2.7);
    P.glow(0.1 + flicker, () => P.ellipse(120, 112, 70, 16, '#ff9a4a'));
    P.glow(0.08 + flicker, () => P.ellipse(120, 108, 38, 7, '#ffc46a'));
  }

  function drawSofaLeft(P, t, still) {
    P.glow(0.35, () => P.ellipse(42, 113, 36, 2, '#000'));
    // Back.
    P.box(12, 76, 61, 24, C.sofa);
    P.fill(13, 76, 59, 1, C.sofaHi); P.fill(12, 77, 61, 1, C.sofaHi);
    [32, 52].forEach(x => P.fill(x, 80, 1, 15, C.sofaShade));
    [[22, 84], [42, 84], [62, 84], [22, 90], [42, 90], [62, 90]].forEach(([x, y]) => P.dot(x, y, C.sofaDeep));
    P.fill(12, 95, 61, 3, C.sofaShade);
    // Seat cushions.
    P.fill(20, 95, 45, 8, C.sofa); P.fill(20, 95, 45, 1, C.sofaHi);
    P.fill(20, 100, 45, 3, C.sofaShade); P.fill(42, 95, 1, 8, C.sofaDeep);
    // Skirt and legs.
    P.fill(10, 103, 65, 7, C.sofaShade); P.fill(10, 109, 65, 1, C.sofaDeep);
    P.fill(11, 110, 3, 3, C.wood); P.fill(71, 110, 3, 3, C.wood);
    // Arms.
    [[8, 20], [64, 64]].forEach(([x, inner]) => {
      P.box(x, 86, 13, 25, C.sofa);
      P.fill(x + 1, 86, 11, 1, C.sofaHi); P.fill(x, 87, 13, 2, C.sofaHi);
      P.fill(inner, 89, 1, 21, C.sofaShade);
      P.fill(x + 1, 108, 11, 2, C.sofaDeep);
    });
    P.fill(76, 89, 1, 21, C.sofaDeep);
    // Cushion on the left.
    P.box(23, 84, 12, 11, C.pillow);
    P.fill(23, 93, 12, 1, C.pillowShade); P.fill(34, 85, 1, 9, C.pillowShade);
    P.sprite(26, 86, ['..s..', '.s.s.', 's.s.s', '.s.s.', '..s..'], { s: C.sofa });
    // Blanket over the right arm.
    P.fill(59, 78, 13, 3, C.blanket);
    P.fill(62, 81, 12, 25, C.blanket);
    for (let y = 84; y < 106; y += 6) P.fill(62, y, 12, 1, C.blanketStripe);
    P.fill(73, 81, 1, 25, C.blanketShade); P.fill(59, 80, 13, 1, C.blanketShade);
    for (let x = 62; x < 74; x += 2) P.dot(x, 106, C.blanketStripe);
    // Mug of cocoa on the left arm, with steam.
    P.fill(12, 81, 4, 5, C.mug); P.fill(12, 83, 4, 1, C.berry); P.fill(16, 82, 1, 2, C.mug); P.fill(15, 81, 1, 5, '#cdbd9c');
    P.fill(12, 81, 4, 1, '#5b3a24');
    const s = still ? 0 : t % 4;
    P.glow(0.55, () => { P.dot(13 + (s % 2), 78 - (s > 1 ? 1 : 0), '#e9e6df'); P.dot(14 - (s % 2), 76 - (s > 1 ? 1 : 0), '#e9e6df'); });
  }

  function drawCat(P) {
    const cx = 103, cy = 116;
    P.glow(0.3, () => P.ellipse(cx, cy + 4, 12, 1, '#000'));
    P.ellipse(cx, cy, 10, 4, C.catLine);
    P.ellipse(cx, cy, 9, 3, C.cat);
    P.fill(cx - 5, cy - 3, 10, 1, C.catHi);
    [cx - 2, cx + 1, cx + 4].forEach(x => P.fill(x, cy - 3, 1, 2, C.catShade));
    // Tail curled along the front.
    P.fill(cx - 6, cy + 3, 15, 1, C.catLine); P.fill(cx - 5, cy + 2, 13, 1, C.catShade);
    // Head resting on the left.
    P.ellipse(cx - 9, cy + 1, 4, 3, C.catLine);
    P.ellipse(cx - 9, cy + 1, 3, 2, C.cat);
    P.dot(cx - 12, cy - 2, C.catLine); P.dot(cx - 11, cy - 2, C.catLine); P.dot(cx - 7, cy - 2, C.catLine); P.dot(cx - 6, cy - 2, C.catLine);
    P.dot(cx - 11, cy - 1, C.catShade); P.dot(cx - 7, cy - 1, C.catShade);
    P.fill(cx - 11, cy + 1, 2, 1, C.catLine); P.fill(cx - 8, cy + 1, 2, 1, C.catLine);
    P.fill(cx - 10, cy + 2, 3, 1, C.catWhite);
  }

  function drawTree(P, t, still) {
    const cx = TREE_X;
    P.glow(0.35, () => P.ellipse(cx, 106, 30, 2, '#000'));
    P.fill(cx - 3, 96, 7, 9, C.trunk); P.fill(cx + 2, 96, 2, 9, C.mantelShade);
    P.ellipse(cx, 105, 25, 3, C.skirt);
    P.ellipse(cx, 104, 22, 2, C.skirtHi);
    for (let x = cx - 24; x <= cx + 24; x += 3) P.dot(x, 105 + (Math.abs(x - cx) < 18 ? 2 : 1), C.trim);
    const tiers = [[72, 98, 8, 28], [52, 80, 6, 23], [35, 60, 4, 17], [20, 42, 1, 11]];
    const spans = {};
    const rand = seeded(19);
    tiers.forEach(([y0, y1, w0, w1]) => {
      for (let y = y0; y <= y1; y++) {
        const f = (y - y0) / (y1 - y0);
        const half = Math.max(0, Math.round(w0 + (w1 - w0) * f) - ((y - y0) % 7 < 2 ? 2 : 0));
        const l = cx - half, width = half * 2 + 1;
        P.fill(l, y, width, 1, C.tree);
        P.fill(l, y, Math.max(1, Math.round(half * 0.55)), 1, C.treeHi);
        const shadeFrom = cx + Math.round(half * 0.45);
        P.fill(shadeFrom, y, cx + half - shadeFrom + 1, 1, C.treeShade);
        P.dot(l, y, C.treeHi2); P.dot(cx + half, y, C.treeDeep);
        for (let k = 0; k < half / 3; k++) {
          const x = l + Math.floor(rand() * width);
          P.dot(x, y, x < cx ? C.treeHi2 : C.treeDeep);
        }
        spans[y] = [l, cx + half];
      }
      const last = spans[y1];
      P.fill(last[0] + 2, y1 + 1, Math.max(0, last[1] - last[0] - 3), 1, C.treeDeep);
    });
    const inside = (x, y) => spans[y] && x > spans[y][0] && x < spans[y][1];
    // Gold bead garland, one strand per tier.
    tiers.forEach(([y0, y1, , w1]) => {
      for (let x = cx - w1; x <= cx + w1; x += 2) {
        const y = Math.round(y0 + 5 + (x - (cx - w1)) * 0.32);
        if (y < y1 && inside(x, y)) P.dot(x, y, C.garland);
      }
    });
    // Baubles.
    [[-16, 92], [9, 94], [-3, 86], [17, 83], [-20, 78], [3, 74], [-10, 69], [12, 66], [-4, 60],
      [8, 52], [-9, 50], [2, 44], [-5, 36], [5, 31], [0, 26], [-22, 96], [22, 96]].forEach(([dx, y], i) => {
      const x = cx + dx;
      if (!inside(x - 1, y) || !inside(x + 1, y)) return;
      const colour = C.baubles[i % C.baubles.length];
      P.dot(x, y - 2, C.garland);
      P.fill(x - 1, y - 1, 3, 3, colour); P.fill(x - 2, y, 5, 1, colour); P.fill(x, y + 2, 1, 1, colour);
      P.dot(x - 1, y - 1, '#ffffff');
      P.glow(0.35, () => P.fill(x, y + 1, 2, 1, '#000'));
    });
    // Twinkling lights.
    const lightRand = seeded(23);
    for (let i = 0; i < 26; i++) {
      const y = 24 + Math.floor(lightRand() * 72);
      if (!spans[y]) continue;
      const [l, r] = spans[y];
      const x = l + 1 + Math.floor(lightRand() * Math.max(1, r - l - 1));
      const on = still || (i * 5 + t) % 7 !== 0;
      const colour = C.lights[i % C.lights.length];
      if (on) P.glow(0.35, () => P.fill(x - 1, y - 1, 3, 3, colour));
      P.dot(x, y, on ? colour : C.bulbOff);
    }
    // Star.
    const pulse = still ? 0.5 : 0.35 + 0.25 * Math.sin(t * 0.8);
    P.glow(pulse, () => {
      P.fill(cx, 8, 1, 3, C.starHi); P.fill(cx - 8, 14, 3, 1, C.starHi); P.fill(cx + 6, 14, 3, 1, C.starHi);
      P.dot(cx - 6, 9, C.starHi); P.dot(cx + 6, 9, C.starHi);
    });
    P.sprite(cx - 4, 12, ['....s....', '...sHs...', 'ssssHssss', '.sssHsss.', '..sssss..', '.sss.sss.', '.ss...ss.'],
      { s: C.star, H: C.starHi });
  }

  function drawGift(P, i, state) {
    const { x, w, h } = GIFT_SPOTS[i];
    const look = GIFT_LOOK[i];
    const lifted = state.hover === i;
    const opened = state.opened.has(i);
    const y = GIFT_SPOTS[i].y - (lifted ? 1 : 0);
    const edge = lifted ? C.hover : C.outline;
    const rx = x + Math.floor(w / 2) - 1;
    P.glow(0.4, () => P.ellipse(x + Math.floor(w / 2), GIFT_SPOTS[i].y + h, Math.floor(w / 2) + 1, 1, '#000'));
    // Body.
    P.fill(x + 1, y + 4, w - 2, h - 4, edge);
    P.fill(x + 2, y + 4, w - 4, h - 5, look.box);
    P.fill(x + 2, y + 4, 1, h - 5, look.hi);
    P.fill(x + w - 4, y + 4, 2, h - 5, look.shade);
    if (look.dots) {
      for (let yy = y + 6; yy < y + h - 1; yy += 3) {
        for (let xx = x + 3 + ((yy - y) % 2); xx < x + w - 3; xx += 3) P.dot(xx, yy, look.dots);
      }
    }
    const band = y + 4 + Math.floor((h - 5) / 2);
    P.fill(x + 2, band, w - 4, 2, look.ribbon); P.fill(x + 2, band + 1, w - 4, 1, look.ribbonShade);
    P.fill(rx, y + 4, 2, h - 5, look.ribbon); P.fill(rx + 1, y + 4, 1, h - 5, look.ribbonShade);
    P.fill(x + 2, y + 4, w - 4, 1, look.shade);
    if (opened) {
      // Open: dark inside, a little light, and the lid set to one side.
      P.fill(x + 2, y + 4, w - 4, 2, C.outline);
      P.glow(0.35, () => { P.fill(x + 4, y - 4, 2, 8, '#fff3b8'); P.fill(x + w - 7, y - 6, 2, 10, '#fff3b8'); P.fill(rx, y - 8, 2, 12, '#fff3b8'); });
      P.dot(rx - 3, y - 2, '#fff3b8'); P.dot(rx + 4, y - 5, '#ffffff'); P.dot(rx + 1, y - 9, '#ffe08a');
      const ly = y - 7, lx = x + 3;
      P.fill(lx, ly, w, 4, edge); P.fill(lx + 1, ly + 1, w - 2, 2, look.box); P.fill(lx + 1, ly + 1, w - 2, 1, look.hi);
      P.fill(lx + Math.floor(w / 2) - 1, ly + 1, 2, 2, look.ribbon);
      return;
    }
    // Lid and bow.
    P.fill(x, y, w, 4, edge);
    P.fill(x + 1, y + 1, w - 2, 2, look.box); P.fill(x + 1, y + 1, w - 2, 1, look.hi);
    P.fill(rx, y + 1, 2, 2, look.ribbon);
    P.sprite(rx - 3, y - 3, ['.rr..rr.', 'r..kk..r', '.rr..rr.'], { r: look.ribbon, k: look.ribbonShade });
  }

  function drawSofaRight(P) {
    P.glow(0.35, () => P.ellipse(244, 123, 22, 1, '#000'));
    P.box(230, 90, 30, 22, C.sofa2);
    P.fill(231, 90, 28, 1, C.sofa2Hi); P.fill(230, 91, 30, 1, C.sofa2Hi);
    P.fill(245, 94, 1, 12, C.sofa2Shade);
    P.fill(236, 104, 24, 8, C.sofa2); P.fill(236, 104, 24, 1, C.sofa2Hi); P.fill(236, 109, 24, 3, C.sofa2Shade);
    P.fill(230, 112, 30, 7, C.sofa2Shade); P.fill(230, 118, 30, 1, C.sofa2Deep);
    P.fill(232, 119, 3, 3, C.wood);
    P.box(225, 100, 12, 22, C.sofa2);
    P.fill(226, 100, 10, 1, C.sofa2Hi); P.fill(225, 101, 12, 2, C.sofa2Hi);
    P.fill(236, 103, 1, 18, C.sofa2Shade); P.fill(226, 119, 10, 2, C.sofa2Deep);
    P.fill(227, 122, 3, 2, C.wood);
    P.box(240, 95, 11, 10, C.sofa);
    P.fill(240, 103, 11, 1, C.sofaShade); P.fill(250, 96, 1, 8, C.sofaShade);
    P.sprite(243, 97, ['.p.p.', 'p.p.p', '.p.p.'], { p: C.pillow });
  }

  function drawRoom(P, t, state) {
    const still = state.still;
    drawWall(P);
    drawStringLights(P, t, still);
    drawWindow(P, t, still);
    drawWreath(P);
    drawFloor(P);
    drawRug(P);
    drawFireplace(P, t, still);
    drawFirelight(P, t, still);
    drawSofaLeft(P, t, still);
    drawCat(P);
    drawTree(P, t, still);
    GIFT_SPOTS.forEach((_, i) => drawGift(P, i, state));
    drawSofaRight(P);
  }

  function buildRoom() {
    const about = document.getElementById('background');
    if (!about) return;
    const section = document.createElement('section');
    section.className = 'xmas-room';
    section.id = 'christmas';
    section.setAttribute('aria-labelledby', 'xmas-title');
    section.innerHTML = `<div class="wrap">
      <div class="xmas-marker">Season’s greetings</div>
      <div class="xmas-head"><h2 id="xmas-title">Pull up a seat. <em class="xmas-nowrap">Open a gift.</em></h2>
        <p>Six gifts under the tree. Each one opens a good place to start learning about AI safety.</p></div>
      <div class="xmas-scroller"><div class="xmas-stage">
        <canvas width="${W}" height="${H}" aria-hidden="true"></canvas>
        <div class="xmas-gifts" role="group" aria-label="Gifts under the tree"></div>
      </div></div>
      <p class="xmas-hint"><span class="hint-wide">Point at a gift to see what’s inside. Each one opens in a new tab.</span><span class="hint-narrow">Swipe to look around. Tap a gift to open it in a new tab.</span></p>
    </div>`;
    about.after(section);

    const canvas = section.querySelector('canvas');
    const stage = section.querySelector('.xmas-stage');
    const scroller = section.querySelector('.xmas-scroller');
    const giftLayer = section.querySelector('.xmas-gifts');
    const P = painter(canvas.getContext('2d'));
    const state = { hover: -1, opened: new Set(), still: reduceMotion.matches };
    let frame = 0;
    const render = () => { state.still = reduceMotion.matches; drawRoom(P, frame, state); };

    GIFTS.forEach((gift, i) => {
      const spot = GIFT_SPOTS[i];
      const link = document.createElement('a');
      link.className = 'xmas-gift';
      link.href = gift.url;
      link.target = '_blank';
      link.rel = 'noopener';
      link.setAttribute('aria-label', `Gift ${i + 1}: ${gift.name}. ${gift.note}. Opens in a new tab.`);
      link.style.left = `${((spot.x - 2) / W) * 100}%`;
      link.style.top = `${((spot.y - 5) / H) * 100}%`;
      link.style.width = `${((spot.w + 4) / W) * 100}%`;
      link.style.height = `${((spot.h + 7) / H) * 100}%`;
      const tag = document.createElement('span');
      tag.className = 'xmas-tag';
      tag.setAttribute('aria-hidden', 'true');
      tag.innerHTML = '<b></b><span></span>';
      tag.querySelector('b').textContent = gift.name;
      tag.querySelector('span').textContent = gift.note;
      link.append(tag);
      const point = on => { state.hover = on ? i : state.hover === i ? -1 : state.hover; render(); };
      link.addEventListener('pointerenter', () => point(true));
      link.addEventListener('pointerleave', () => point(false));
      link.addEventListener('focus', () => point(true));
      link.addEventListener('blur', () => point(false));
      link.addEventListener('click', () => { state.opened.add(i); render(); });
      giftLayer.append(link);
    });

    // Whole-number scaling keeps the pixels square. Phones get a wider room they can swipe.
    let centred = false;
    const fit = () => {
      const available = section.querySelector('.wrap').clientWidth;
      const scale = Math.min(4, Math.floor(available / W));
      const narrow = scale < 2;
      section.classList.toggle('is-narrow', narrow);
      stage.style.width = `${(narrow ? 3 : scale) * W}px`;
      if (narrow && !centred) {
        scroller.scrollLeft = TREE_X * 3 - scroller.clientWidth / 2;
        centred = true;
      }
      if (!narrow) centred = false;
    };
    fit();
    addEventListener('resize', fit);

    // Animate at about 8 frames a second, only while the room is on screen.
    let timer = 0, visible = false;
    const loop = () => {
      clearInterval(timer);
      timer = 0;
      if (visible && !reduceMotion.matches && !document.hidden) timer = setInterval(() => { frame++; render(); }, 125);
    };
    new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; loop(); }).observe(section);
    document.addEventListener('visibilitychange', loop);
    reduceMotion.addEventListener('change', () => { render(); loop(); });
    render();
  }

  /* ---------- Corner snowman and tree ---------- */

  function drawSnowman(P) {
    const line = '#2b3350', snow = '#f7f9fc', shade = '#c8d3e2';
    const ball = (cx, cy, r) => {
      P.ellipse(cx, cy, r + 1, r + 1, line);
      P.ellipse(cx, cy, r, r, shade);
      P.ellipse(cx - 1, cy - 1, r - 1, r - 1, snow);
    };
    P.ellipse(11, 30, 10, 1, line); P.ellipse(11, 30, 9, 0, shade);
    ball(11, 24, 5);
    ball(11, 16, 4);
    ball(11, 9, 3);
    // Stick arms.
    P.sprite(1, 10, ['.b....', '..b...', 'b..b..', '.b..b.', '.....b'], { b: '#6b4532' });
    P.sprite(15, 10, ['....b.', '...b..', '..b..b', '.b..b.', 'b.....'], { b: '#6b4532' });
    // Hat.
    P.fill(8, 1, 7, 4, '#1c1d26'); P.fill(9, 1, 1, 3, '#3a3c4d'); P.fill(8, 4, 7, 1, '#c8463a');
    P.fill(6, 5, 11, 1, '#1c1d26');
    // Face.
    P.dot(10, 8, line); P.dot(12, 8, line);
    P.fill(11, 10, 3, 1, '#f08a2c'); P.dot(13, 10, '#d96a1c');
    P.dot(9, 11, line); P.dot(11, 12, line); P.dot(13, 11, line);
    // Scarf and buttons.
    P.fill(7, 12, 9, 2, '#c8463a'); P.fill(7, 13, 9, 1, '#9c3329');
    P.fill(13, 14, 2, 5, '#c8463a'); P.fill(14, 14, 1, 5, '#9c3329'); P.dot(13, 19, '#c8463a');
    P.dot(11, 16, line); P.dot(11, 18, line); P.dot(11, 23, line); P.dot(11, 26, line);
  }

  function drawCornerTree(P) {
    const cx = 11, line = '#12321f';
    P.fill(6, 26, 11, 6, '#ad593e'); P.fill(5, 25, 13, 2, '#c46f51'); P.fill(16, 27, 1, 5, '#8d4632');
    P.fill(5, 24, 13, 1, line);
    P.fill(10, 23, 3, 2, '#5b3a24');
    const tiers = [[15, 23, 4, 10], [9, 17, 3, 8], [4, 11, 1, 6]];
    tiers.forEach(([y0, y1, w0, w1]) => {
      for (let y = y0; y <= y1; y++) {
        const half = Math.round(w0 + ((w1 - w0) * (y - y0)) / (y1 - y0));
        P.fill(cx - half - 1, y, half * 2 + 3, 1, line);
      }
      P.fill(cx - w1, y1 + 1, w1 * 2 + 1, 1, line);
    });
    tiers.forEach(([y0, y1, w0, w1]) => {
      for (let y = y0; y <= y1; y++) {
        const half = Math.round(w0 + ((w1 - w0) * (y - y0)) / (y1 - y0));
        P.fill(cx - half, y, half * 2 + 1, 1, '#1f5b3a');
        P.fill(cx - half, y, Math.max(1, Math.round(half * 0.6)), 1, '#2c7a4b');
        P.fill(cx + Math.round(half * 0.5), y, half - Math.round(half * 0.5) + 1, 1, '#174a2f');
      }
      P.fill(cx - w0 - 1, y0, 3, 1, '#f7f9fc');
    });
    [[7, 21, '#e2483b'], [14, 19, '#f2c230'], [10, 15, '#5aa9e6'], [13, 12, '#e2483b'], [9, 9, '#f2c230'], [15, 22, '#e98aa6']]
      .forEach(([x, y, colour]) => { P.fill(x, y, 2, 2, colour); P.dot(x, y, '#ffffff'); });
    P.sprite(cx - 2, 0, ['..s..', 'sssss', '.sss.', '.s.s.'], { s: '#ffd65a' });
  }

  function buildCorners() {
    const make = (className, draw) => {
      const canvas = document.createElement('canvas');
      canvas.width = 22;
      canvas.height = 32;
      canvas.className = `xmas-corner ${className}`;
      canvas.setAttribute('aria-hidden', 'true');
      draw(painter(canvas.getContext('2d')));
      document.body.append(canvas);
    };
    make('xmas-snowman', drawSnowman);
    make('xmas-tree', drawCornerTree);
    // Step the corners aside near the room and the footer, where they would crowd the page.
    const near = new Set();
    const watch = new IntersectionObserver(entries => {
      entries.forEach(entry => (entry.isIntersecting ? near.add(entry.target) : near.delete(entry.target)));
      root.classList.toggle('xmas-away', near.size > 0);
    }, { rootMargin: '0px 0px -10% 0px' });
    document.querySelectorAll('#christmas, .site-footer').forEach(el => watch.observe(el));
  }

  /* ---------- Snow over the page ---------- */

  function buildSnow() {
    const SCALE = 3;
    const canvas = document.createElement('canvas');
    canvas.className = 'xmas-snow';
    canvas.setAttribute('aria-hidden', 'true');
    document.body.append(canvas);
    const ctx = canvas.getContext('2d');
    let flakes = [], raf = 0, last = 0;
    const flake = anywhere => ({
      x: Math.random() * canvas.width,
      y: anywhere ? Math.random() * canvas.height : -3,
      speed: 5 + Math.random() * 9,
      big: Math.random() < 0.22,
      phase: Math.random() * Math.PI * 2,
      sway: 0.6 + Math.random() * 2.4
    });
    const size = () => {
      canvas.width = Math.ceil(innerWidth / SCALE);
      canvas.height = Math.ceil(innerHeight / SCALE);
      const count = Math.min(140, Math.round((canvas.width * canvas.height) / 1000));
      flakes = flakes.slice(0, count);
      while (flakes.length < count) flakes.push(flake(true));
    };
    const step = now => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      flakes.forEach((f, i) => {
        f.y += f.speed * dt;
        f.phase += dt * 1.2;
        if (f.y > canvas.height + 2) flakes[i] = f = flake(false);
        const x = Math.round(f.x + Math.sin(f.phase) * f.sway), y = Math.round(f.y), s = f.big ? 2 : 1;
        ctx.fillStyle = 'rgba(52,72,110,.38)';
        ctx.fillRect(x + 1, y + 1, s, s);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(x, y, s, s);
      });
      raf = requestAnimationFrame(step);
    };
    size();
    let resizeTimer = 0;
    addEventListener('resize', () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(size, 150); });
    return on => {
      cancelAnimationFrame(raf);
      canvas.hidden = !on;
      if (!on) { ctx.clearRect(0, 0, canvas.width, canvas.height); return; }
      last = performance.now();
      raf = requestAnimationFrame(step);
    };
  }

  function buildSnowToggle(setSnow) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'xmas-toggle';
    button.setAttribute('aria-label', 'Falling snow');
    const icon = ['...#...', '.#.#.#.', '..###..', '#######', '..###..', '.#.#.#.', '...#...'];
    let rects = '';
    icon.forEach((row, y) => [...row].forEach((c, x) => { if (c === '#') rects += `<rect x="${x}" y="${y}" width="1" height="1"/>`; }));
    button.innerHTML = `<svg viewBox="0 0 7 7" width="14" height="14" shape-rendering="crispEdges" aria-hidden="true">${rects}</svg><span></span>`;
    document.body.append(button);
    const show = on => {
      setSnow(on);
      button.setAttribute('aria-pressed', String(on));
      button.querySelector('span').textContent = on ? 'Snow on' : 'Snow off';
    };
    const saved = store.get('xmas-snow');
    let on = saved ? saved === 'on' : !reduceMotion.matches;
    show(on);
    button.addEventListener('click', () => { on = !on; store.set('xmas-snow', on ? 'on' : 'off'); show(on); });
    reduceMotion.addEventListener('change', () => {
      if (store.get('xmas-snow')) return;
      on = !reduceMotion.matches;
      show(on);
    });
  }

  buildRoom();
  buildCorners();
  buildSnowToggle(buildSnow());
})();
