/* Yaser's Room: a small top-down pixel-art room. Walk around and bump into things to read about me.
   All art is drawn in code (no external sprites): a small warm palette, brick floor, cream walls,
   dark outlines on everything, and the room floating in a purple void. The PC launches Fraud Hunt. */
(() => {
  const RW = 256, RH = 192;                 // room size (world coords)
  const OX = 12, OY = 6;                    // room offset inside the view
  const LW = 280, LH = 210;                 // view size in pixels (4:3)
  const cv = document.getElementById('room');
  if (!cv) return;
  const out = cv.getContext('2d');
  const low = document.createElement('canvas'); low.width = LW; low.height = LH;
  const g = low.getContext('2d');
  const bgc = document.createElement('canvas'); bgc.width = LW; bgc.height = LH;
  const b = bgc.getContext('2d');

  const box = document.getElementById('dlgBox');
  const boxText = document.getElementById('dlgText');
  const boxActs = document.getElementById('dlgActs');

  /* ---------------- palette + helpers ---------------- */
  const K = {
    void: '#311047', ol: '#311047', sand: '#e2ae60', sandL: '#ecc27c', rust: '#b25c34', rustD: '#7e3a2a',
    cream: '#f7efba', paper: '#fffbe0', wine: '#8b2747', wineD: '#64193a', blue: '#6f6abf', blue2: '#5752a2',
    sky: '#a9b8ff', grn: '#6c855d', grn2: '#9fb364', yel: '#e5db48', red: '#e2483b', slate: '#3e2f5b', slateL: '#58467a'
  };
  const R = (c, x, y, w, h, col) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
  // outlined box: dark 1px outline, flat fill, optional cream highlight on top
  const ob = (c, x, y, w, h, fill, hl) => { R(c, x, y, w, h, K.ol); R(c, x + 1, y + 1, w - 2, h - 2, fill); if (hl) R(c, x + 1, y + 1, w - 2, 1, hl); };

  function line(c, x0, y0, x1, y1, col) {
    c.fillStyle = col;
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) || 1;
    for (let i = 0; i <= n; i++) c.fillRect(Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), 1, 1);
  }

  function drawStatic() {
    const c = b;
    R(c, 0, 0, LW, LH, K.void);
    c.save(); c.translate(OX, OY);

    // door tab sticking out at the bottom
    R(c, 111, 186, 34, 14, K.ol); R(c, 112, 186, 32, 13, K.sand);
    for (let y = 188; y < 199; y += 4) { R(c, 112, y + 3, 32, 1, K.rust); for (let x = 112 + ((y / 4) % 2) * 4; x < 144; x += 8) R(c, x, y, 1, 3, K.rust); }

    // floor: brick pattern
    R(c, 4, 28, 248, 160, K.sand);
    for (let row = 0; row < 40; row++) {
      const y = 28 + row * 4;
      R(c, 4, y + 3, 248, 1, K.rust);
      const off = (row % 2) * 4;
      for (let x = 4 + off; x < 252; x += 8) {
        R(c, x, y, 1, 3, K.rust);
        if (((x * 13 + row * 7) % 5) === 0) R(c, x + 2, y + 1, 3, 1, K.cream);
        else if (((x * 7 + row * 11) % 9) === 0) R(c, x + 2, y + 1, 2, 1, K.sandL);
      }
    }
    // walls: flat cream band with a rust floor line
    R(c, 4, 4, 248, 24, K.cream);
    R(c, 4, 27, 248, 1, K.rust);
    R(c, 4, 26, 248, 1, '#eadfa4');
    // room outline against the void
    R(c, 3, 3, 250, 1, K.ol); R(c, 3, 3, 1, 186, K.ol); R(c, 252, 3, 1, 186, K.ol);
    R(c, 3, 188, 109, 1, K.ol); R(c, 144, 188, 109, 1, K.ol);

    // rug
    ob(c, 84, 96, 88, 54, K.wine);
    R(c, 87, 99, 82, 1, K.cream); R(c, 87, 146, 82, 1, K.cream); R(c, 87, 99, 1, 48, K.cream); R(c, 168, 99, 1, 48, K.cream);
    for (let i = 0; i < 5; i++) {
      const x = 98 + i * 15, y = 122;
      R(c, x, y - 2, 1, 1, K.yel); R(c, x - 1, y - 1, 3, 1, K.yel); R(c, x - 2, y, 5, 1, K.yel); R(c, x - 1, y + 1, 3, 1, K.yel); R(c, x, y + 2, 1, 1, K.yel);
    }
    [[90, 102], [164, 102], [90, 142], [164, 142]].forEach(([x, y]) => { R(c, x, y, 2, 1, K.cream); R(c, x, y + 1, 1, 1, K.cream); });

    // bookshelf
    ob(c, 8, 10, 32, 52, K.rust, '#c77048');
    R(c, 10, 13, 28, 47, K.rustD);
    const books = [K.blue, K.cream, K.wine, K.grn2, K.blue2, K.yel, K.paper];
    [13, 29, 45].forEach((sy, s) => {
      let x = 11, k = s * 2;
      while (x < 36) {
        const w = 3 + ((x + s) % 2), h = 10 + ((x * 3 + s) % 4);
        R(c, x, sy + 14 - h, w, h, K.ol); R(c, x, sy + 15 - h, w - 1, h - 1, books[k % books.length]);
        R(c, x, sy + 17 - h, w - 1, 1, 'rgba(49,16,71,.35)');
        x += w; k++;
      }
      R(c, 9, sy + 14, 30, 2, K.rust); R(c, 9, sy + 14, 30, 1, '#c77048');
    });

    // whiteboard
    ob(c, 47, 6, 50, 19, K.paper);
    R(c, 48, 7, 48, 1, '#ffffff');
    const nodes = [[55, 12], [63, 19], [69, 11], [58, 20]];
    [[0, 1], [1, 2], [0, 2], [1, 3]].forEach(([i, j]) => line(c, nodes[i][0], nodes[i][1], nodes[j][0], nodes[j][1], K.blue));
    nodes.forEach(([x, y]) => R(c, x - 1, y - 1, 3, 3, K.blue2));
    // "∀x" and a few lines of notes
    R(c, 75, 11, 1, 6, K.wine); R(c, 79, 11, 1, 6, K.wine); R(c, 75, 11, 5, 1, K.wine); R(c, 76, 14, 3, 1, K.wine);
    R(c, 82, 12, 1, 1, K.ol); R(c, 83, 13, 1, 1, K.ol); R(c, 84, 14, 1, 1, K.ol); R(c, 84, 12, 1, 1, K.ol); R(c, 82, 14, 1, 1, K.ol);
    R(c, 87, 13, 6, 1, K.ol);
    R(c, 75, 19, 16, 1, K.slateL); R(c, 75, 21, 11, 1, K.slateL);
    ob(c, 58, 24, 28, 3, K.rust); R(c, 64, 24, 3, 1, K.blue); R(c, 70, 24, 3, 1, K.red);

    // window frame (glass animated later)
    ob(c, 101, 4, 38, 23, K.paper);
    R(c, 99, 25, 42, 3, K.ol); R(c, 100, 25, 40, 2, K.rust);

    // GNN poster
    ob(c, 144, 6, 19, 20, K.wine);
    const pn = [[148, 11], [154, 9], [159, 14], [150, 19], [157, 21]];
    [[0, 1], [1, 2], [0, 3], [3, 4], [2, 4], [1, 3]].forEach(([i, j]) => line(c, pn[i][0], pn[i][1], pn[j][0], pn[j][1], '#c46a6a'));
    pn.forEach(([x, y], i) => R(c, x - 1, y - 1, 2, 2, i === 2 ? K.cream : K.yel));

    // certificate
    ob(c, 233, 7, 16, 15, K.yel);
    R(c, 235, 9, 12, 11, K.paper);
    R(c, 237, 11, 8, 1, K.rust); R(c, 237, 14, 8, 1, K.sand); R(c, 237, 16, 6, 1, K.sand); R(c, 243, 17, 3, 3, K.wine);

    // desk
    ob(c, 165, 35, 66, 8, K.rust, '#c77048');
    ob(c, 165, 42, 66, 15, K.rustD);
    ob(c, 169, 45, 22, 9, K.rust); R(c, 178, 49, 4, 1, K.yel);
    R(c, 166, 56, 3, 5, K.ol); R(c, 227, 56, 3, 5, K.ol);
    // PC tower
    ob(c, 168, 20, 12, 18, K.blue2, K.blue);
    R(c, 170, 24, 8, 1, K.slate); R(c, 170, 26, 8, 1, K.slate);
    // monitor
    ob(c, 183, 12, 32, 22, K.ol);
    R(c, 197, 33, 4, 3, K.ol); ob(c, 191, 35, 16, 3, K.slate);
    // keyboard + mouse + mug
    ob(c, 186, 38, 22, 4, K.paper); for (let x = 188; x < 206; x += 2) R(c, x, 39, 1, 1, K.sand);
    ob(c, 210, 38, 4, 4, K.paper);
    ob(c, 219, 30, 7, 8, K.paper); R(c, 220, 31, 5, 1, K.wine); R(c, 226, 32, 2, 4, K.ol); R(c, 226, 33, 1, 2, K.paper);
    // chair (blue, like a comfy desk chair)
    ob(c, 190, 57, 18, 6, K.blue2, K.blue);
    ob(c, 191, 62, 16, 9, K.blue); R(c, 192, 63, 14, 1, '#8c88d6');
    R(c, 192, 71, 2, 3, K.ol); R(c, 204, 71, 2, 3, K.ol);

    // wardrobe with the uniform peeking out
    ob(c, 4, 72, 31, 42, K.rust, '#c77048');
    R(c, 19, 74, 1, 39, K.ol);
    ob(c, 7, 76, 11, 34, K.rustD);
    ob(c, 20, 75, 12, 16, K.grn); R(c, 21, 76, 10, 2, '#566b49'); R(c, 25, 80, 2, 2, K.yel);
    ob(c, 20, 90, 12, 20, K.rustD);
    R(c, 16, 92, 2, 4, K.yel); R(c, 21, 92, 2, 4, K.yel);

    // bed
    ob(c, 4, 136, 42, 51, K.rust, '#c77048');
    ob(c, 6, 138, 38, 47, K.paper);
    ob(c, 9, 140, 32, 9, '#ffffff');
    R(c, 10, 147, 30, 1, K.cream);
    ob(c, 6, 151, 38, 34, K.wine);
    for (let y = 156; y < 184; y += 7) R(c, 7, y, 36, 2, '#a3385a');
    R(c, 7, 152, 36, 1, '#a3385a');
    // lamp + bedside table
    ob(c, 47, 140, 12, 11, K.rust, '#c77048');
    R(c, 52, 133, 2, 7, K.ol);
    ob(c, 48, 127, 10, 7, K.yel, '#fff59a');

    // server rack (MLOps)
    ob(c, 231, 63, 22, 46, K.slate, K.slateL);
    for (let y = 67; y < 105; y += 6) { ob(c, 233, y, 18, 5, '#2a1d40'); R(c, 244, y + 2, 5, 1, K.slateL); }

    // coffee corner
    ob(c, 225, 127, 28, 23, K.rust, '#c77048');
    R(c, 238, 131, 1, 16, K.ol); R(c, 236, 138, 1, 4, K.yel); R(c, 240, 138, 1, 4, K.yel);
    ob(c, 228, 114, 14, 15, K.blue2, K.blue); R(c, 230, 117, 10, 3, K.slate);
    ob(c, 232, 122, 6, 6, K.ol); R(c, 233, 124, 4, 3, K.paper);
    ob(c, 243, 121, 6, 7, K.paper); R(c, 244, 122, 4, 1, K.rustD);

    // plant
    ob(c, 235, 173, 16, 14, K.rust, '#c77048'); R(c, 236, 176, 14, 1, K.rustD);
    [[236, 160, 7, 9], [243, 157, 7, 11], [239, 153, 6, 9], [233, 165, 6, 7], [246, 163, 6, 8]].forEach(([x, y, w, h], i) => {
      ob(c, x, y, w, h, i % 2 ? K.grn : K.grn2); R(c, x + 2, y + 2, 1, h - 4, i % 2 ? K.grn2 : K.cream);
    });

    // doormat
    ob(c, 114, 178, 28, 9, K.wine); R(c, 116, 180, 24, 1, K.cream); R(c, 116, 184, 24, 1, K.cream);

    /* ---- extra life: shading, shadows and small details ---- */
    const shade = 'rgba(49,16,71,.22)';
    // shadows cast on the floor under furniture (bottom + right edge)
    [[8, 62, 32], [165, 61, 66], [4, 114, 31], [231, 109, 22], [225, 150, 28], [47, 151, 12], [190, 74, 18]].forEach(([x, y, w]) => R(c, x + 1, y, w, 2, shade));
    R(c, 40, 12, 2, 50, shade); R(c, 35, 74, 2, 40, shade);
    // shadows under wall frames
    [[47, 25, 50], [101, 27, 38], [144, 26, 19], [233, 22, 16]].forEach(([x, y, w]) => R(c, x + 1, y, w, 1, '#e5d79c'));
    // window light falling on the floor
    c.fillStyle = 'rgba(255,251,224,.16)';
    c.beginPath(); c.moveTo(103, 29); c.lineTo(137, 29); c.lineTo(148, 62); c.lineTo(110, 62); c.closePath(); c.fill();
    // book spine labels
    for (let y of [17, 33, 49]) for (let x = 12; x < 36; x += 4) R(c, x, y + ((x / 4) % 2), 1, 2, 'rgba(255,251,224,.55)');
    // a book lying on top of the shelf + a small stack on the floor
    ob(c, 12, 7, 12, 4, K.blue); R(c, 13, 8, 10, 1, K.cream);
    ob(c, 42, 54, 9, 4, K.wine); ob(c, 43, 51, 8, 4, K.grn2); ob(c, 42, 48, 9, 4, K.blue2); R(c, 44, 49, 5, 1, K.cream);
    // chair cushion + PC cable to the wall
    R(c, 193, 64, 12, 5, '#8c88d6'); R(c, 194, 65, 10, 1, '#a9a6e6');
    R(c, 173, 38, 1, 4, K.ol); R(c, 173, 41, 1, 1, K.ol);
    // paper dropped near the desk
    ob(c, 214, 66, 9, 7, K.paper); R(c, 216, 68, 5, 1, K.sand); R(c, 216, 70, 4, 1, K.sand);
    // bed quilt pattern + stitching, folded top
    for (let y = 154; y < 184; y += 6) for (let x = 7 + ((y / 6) % 2) * 6; x < 43; x += 12) R(c, x, y, Math.min(6, 43 - x), Math.min(6, 184 - y), '#9c3352');
    for (let x = 8; x < 43; x += 3) R(c, x, 153, 1, 1, K.cream);
    R(c, 7, 151, 36, 2, '#f0d6c0');
    // rug fringe on the short sides
    for (let y = 99; y < 148; y += 3) { R(c, 82, y, 2, 1, K.cream); R(c, 172, y, 2, 1, K.cream); }
    // wardrobe: hanger hook + darker panel edges
    R(c, 25, 76, 2, 1, K.ol); R(c, 7, 109, 11, 1, '#5e2a20'); R(c, 20, 109, 12, 1, '#5e2a20');
    // a few worn bricks + a dropped sock
    [[70, 78], [150, 162], [60, 120], [200, 140], [118, 70]].forEach(([x, y]) => R(c, x, y, 5, 3, K.sandL));
    ob(c, 66, 172, 6, 4, K.cream); R(c, 66, 175, 3, 2, K.ol); R(c, 67, 175, 2, 1, K.cream); R(c, 67, 173, 4, 1, K.red);
    // sticky note on the whiteboard
    R(c, 90, 8, 5, 5, K.yel); R(c, 91, 10, 3, 1, K.rust);
    c.restore();
  }

  /* ---------------- player sprite (14x20 chibi, outlined) ---------------- */
  const PAL = { h: '#3a2232', H: '#6b4256', s: '#f4c494', S: '#dc9c6c', e: '#311047', r: '#ef9a80', m: '#a8503a',
    w: '#fffbe0', W: '#e3d6a6', n: '#5752a2', N: '#7a75cc', d: '#3f3a80', p: '#3e2f5b', P: '#2a1f44', b: '#311047' };
  const headDown = blink => [
    '.....hhhhh....', '...hhhhhhhh.h.', '..hhHHHHhhhh..', '.hhHHhhhhhhhh.', '.hhhhhhhhhhhh.', '.hhhhhhhhhhhh.',
    '.hhshhhhhshhh.', '.hssssssssssh.',
    blink ? 'shsssssssssshs' : 'shssessssesshs',
    'ssssessssessss', '.ssrssmmssrss.', '...ssssssss...'];
  const HEAD_U = ['.....hhhhh....', '...hhhhhhhh.h.', '..hhhhhHHHhh..', '.hhhhhhhhHHhh.', '.hhhhhhhhhhhh.', '.hhhhhhhhhhhh.',
    '.hhhhhhhhhhhh.', '.hhhhhhhhhhhh.', 'shhhhhhhhhhhhs', 'sshhhhhhhhhhss', '.sshhhhhhhhss.', '...ssssssss...'];
  const headSide = blink => [
    '.....hhhhh....', '...hhhhhhhh.h.', '..hhhHHHHhhh..', '.hhhHHhhhhhhh.', '.hhhhhhhhhhhh.', '.hhhhhhhhhhhh.',
    '.hhhhhhhhhhhhh', '.hhhhSsssssss.', blink ? '.hhhSSsssssss.' : '.hhhSSssssess.', '.hhhhSssssess.',
    '..hhhssssssr..', '...hsssssmss..'];
  const BODY_D = ['..dnNwwwwNnd..', '.dnnNwWWwNnnd.', '.dnnnNwwNnnnd.', '.snnnnwwnnnns.', '..nnnnnnnnnn..'];
  const BODY_U = ['..dnnnnnnnnd..', '.dnnnnnnnnnnd.', '.dnnnnddnnnnd.', '.snnnnddnnnns.', '..nnnnnnnnnn..'];
  const BODY_S = ['....dnNwwnd...', '....dnnNwnnd..', '....dnddnnnd..', '....nnsdnnnn..', '....nnnnnnnn..'];
  const LEGS_D = [['...pppPPppp...', '....pp..pp....', '...bbb..bbb...'], ['...pppPPppp...', '...bbb..pp....', '........bbb...'],
    ['...pppPPppp...', '....pp..pp....', '...bbb..bbb...'], ['...pppPPppp...', '....pp..bbb...', '...bbb........']];
  const LEGS_S = [['....ppppppp...', '.....pp.pp....', '....bbb.bbb...'], ['....ppppppp...', '....pp...pp...', '...bbb...bbb..'],
    ['....ppppppp...', '.....pp.pp....', '....bbb.bbb...'], ['....ppppppp...', '......ppp.....', '.....bbbb.....']];
  function sprite(dir, f, blink) {
    if (dir === 'down') return [...headDown(blink), ...BODY_D, ...LEGS_D[f]];
    if (dir === 'up') return [...HEAD_U, ...BODY_U, ...LEGS_D[f]];
    return [...headSide(blink), ...BODY_S, ...LEGS_S[f]];
  }
  const SPR_W = 14, SPR_H = 20;
  function drawPlayer(p, t) {
    const f = p.moving ? (Math.floor(t * 9) % 4) : 0;
    const blink = !p.moving && (t % 3.6) < 0.14;
    const rows = sprite(p.dir, f, blink);
    const flip = p.dir === 'left';
    const bob = p.moving && (f === 1 || f === 3) ? 1 : 0;
    const breathe = !p.moving && (t % 2.4) > 1.2 ? 1 : 0;
    const x0 = Math.round(p.x) - 7 + OX, y0 = Math.round(p.y) - SPR_H + OY - bob;
    // soft shadow
    R(g, Math.round(p.x) - 6 + OX, Math.round(p.y) - 1 + OY, 12, 2, 'rgba(49,16,71,.30)');
    R(g, Math.round(p.x) - 5 + OX, Math.round(p.y) + 1 + OY, 10, 1, 'rgba(49,16,71,.18)');
    const px = (x, y) => [x0 + (flip ? SPR_W - 1 - x : x), y0 + y + (breathe && y < 12 ? 1 : 0)];
    g.fillStyle = K.ol;
    rows.forEach((row, y) => [...row].forEach((ch, x) => {
      if (ch === '.') return;
      const [X, Y] = px(x, y);
      g.fillRect(X - 1, Y, 1, 1); g.fillRect(X + 1, Y, 1, 1); g.fillRect(X, Y - 1, 1, 1); g.fillRect(X, Y + 1, 1, 1);
    }));
    rows.forEach((row, y) => [...row].forEach((ch, x) => {
      if (ch === '.') return;
      const [X, Y] = px(x, y);
      g.fillStyle = PAL[ch]; g.fillRect(X, Y, 1, 1);
    }));
  }

  /* ---------------- world ---------------- */
  const solids = [
    // top wall segments (decor ids)
    { x: 0, y: 0, w: 47, h: 29 }, { x: 47, y: 0, w: 50, h: 29, id: 'whiteboard' }, { x: 97, y: 0, w: 4, h: 29 },
    { x: 101, y: 0, w: 38, h: 29, id: 'window' }, { x: 139, y: 0, w: 5, h: 29 }, { x: 144, y: 0, w: 19, h: 29, id: 'poster' },
    { x: 163, y: 0, w: 69, h: 29 }, { x: 232, y: 0, w: 24, h: 29, id: 'certificate' },
    { x: 0, y: 0, w: 4, h: RH }, { x: 252, y: 0, w: 4, h: RH },
    { x: 0, y: 188, w: 112, h: 4 }, { x: 144, y: 188, w: 112, h: 4 }, { x: 112, y: 196, w: 32, h: 4, id: 'door' },
    // furniture
    { x: 8, y: 10, w: 32, h: 52, id: 'bookshelf' },
    { x: 165, y: 20, w: 66, h: 41, id: 'pc' }, { x: 190, y: 57, w: 18, h: 14, id: 'pc' },
    { x: 4, y: 72, w: 31, h: 42, id: 'wardrobe' },
    { x: 4, y: 136, w: 55, h: 51, id: 'bed' },
    { x: 231, y: 63, w: 22, h: 46, id: 'server' },
    { x: 225, y: 114, w: 28, h: 36, id: 'coffee' },
    { x: 233, y: 153, w: 20, h: 34, id: 'plant' }
  ];

  const GH = 'https://github.com/Yaser-Shawdfi';
  const TEXT = {
    intro: { t: "Hey, I'm Yaser. Welcome to my room. Walk around with the arrow keys or WASD, or hold the mouse (or your finger) where you want to go. Bump into things to find out more about me. The PC has a little game on it." },
    pc: { t: "My PC. Most of my projects started here: graph neural networks for fraud detection, a RAG service in Rust with a local LLM, and an MLOps platform. I also made a small game on it about catching fraud in a transaction graph. Want to play?", a: [{ l: 'Play Fraud Hunt', play: true }, { l: 'My GitHub', h: GH }] },
    bookshelf: { t: "Python, PyTorch, PyTorch Geometric, scikit-learn, XGBoost, LightGBM, Hugging Face, FastAPI, Docker, MLflow, and a bit of Rust. The shelf is getting full." },
    whiteboard: { t: "Logic, sets, combinatorics, graph theory, proofs. Since Feb 2026 I've been teaching Discrete Mathematics at the Arab Academy as a part-time teaching assistant. Graphs are still my favourite part." },
    window: { t: "Alexandria, Egypt. That blue line is the Mediterranean. Well, close enough." },
    poster: { t: "GNN Fraud Detection. GCN, GAT, GraphSAGE and GIN on a 200K+ node Bitcoin transaction graph and a 3.7M-node fintech graph, with time-based splits so the model never gets to peek at the future.", a: [{ l: 'See the code', h: GH + '/gnn-fraud-detection' }] },
    certificate: { t: "B.Sc. in Artificial Intelligence (Data Science) from the Arab Academy for Science, Technology & Maritime Transport, Jan 2025. Pinned next to it: IELTS Academic, band 7.5." },
    wardrobe: { t: "My uniform from military service (Jul 2025 – Sep 2026). I worked as a database developer there: a central personnel database, and a system that matched people to placements based on their skills." },
    server: { t: "My MLOps corner. Experiment tracking and a model registry with MLflow, drift detection with PSI and KS tests, automatic retraining, A/B tests, and Prometheus and Grafana watching all of it.", a: [{ l: 'See the code', h: GH + '/mlops-platform' }] },
    coffee: { t: "Coffee. A lot of it went into late nights at Outlier, writing instructions that walk LLMs through math proofs and algorithm problems, and figuring out where they go wrong." },
    bed: { t: "Not now. There's a model still training." },
    plant: { t: "Still alive. Which is more than I can say for some of my first models." },
    door: { t: "Leaving already? Thanks for stopping by. Here's how to reach me.", a: [{ l: 'My CV', h: 'Yaser_Salah_ElDin_CV.pdf' }, { l: 'Email', h: 'mailto:YaserSalah00@outlook.com' }, { l: 'LinkedIn', h: 'https://www.linkedin.com/in/yaser-salah-2b26b5431/' }, { l: 'GitHub', h: GH }] }
  };

  const P = { x: 128, y: 172, dir: 'up', moving: false, speed: 62 };
  const ZOOM = 1.6, cam = { x: 0, y: 0, snap: true };
  const keys = {};
  let pointer = null;          // {x,y} in room coords while held
  let running = false, raf = 0, last = 0, t = 0;
  let talking = false, typing = null, lastBump = null, introShown = false, stepT = 0, stepAlt = false;

  const hit = (a, s) => a.x < s.x + s.w && a.x + a.w > s.x && a.y < s.y + s.h && a.y + a.h > s.y;
  const feet = (x, y) => ({ x: x - 4, y: y - 4, w: 8, h: 4 });

  function tryMove(dx, dy) {
    let bumped = null;
    if (dx) { const f = feet(P.x + dx, P.y); const s = solids.find(s => hit(f, s)); if (s) bumped = s; else P.x += dx; }
    if (dy) { const f = feet(P.x, P.y + dy); const s = solids.find(s => hit(f, s)); if (s) bumped = bumped || s; else P.y += dy; }
    return bumped;
  }

  function near(s) { const f = feet(P.x, P.y); return hit({ x: f.x - 3, y: f.y - 3, w: f.w + 6, h: f.h + 6 }, s); }

  function update(dt) {
    if (talking) { P.moving = false; return; }
    let vx = 0, vy = 0;
    if (keys.ArrowLeft || keys.a) vx -= 1;
    if (keys.ArrowRight || keys.d) vx += 1;
    if (keys.ArrowUp || keys.w) vy -= 1;
    if (keys.ArrowDown || keys.s) vy += 1;
    if (!vx && !vy && pointer) {
      const dx = pointer.x - P.x, dy = pointer.y - (P.y - 6), d = Math.hypot(dx, dy);
      if (d > 3) { vx = dx / d; vy = dy / d; }
    }
    P.moving = !!(vx || vy);
    if (!P.moving) { stepT = 0.2; return; }
    stepT += dt;
    if (stepT > 0.27) { stepT = 0; stepAlt = !stepAlt; window.SFX && SFX.step(stepAlt); }
    const len = Math.hypot(vx, vy); vx /= len; vy /= len;
    if (Math.abs(vx) > Math.abs(vy)) P.dir = vx > 0 ? 'right' : 'left'; else P.dir = vy > 0 ? 'down' : 'up';
    // move in small steps so slow frames never skip through thin walls
    const dist = P.speed * dt, steps = Math.max(1, Math.ceil(dist / 1.5));
    let s = null;
    for (let i = 0; i < steps && !s; i++) s = tryMove(vx * dist / steps, vy * dist / steps);
    if (lastBump && !near(lastBump)) lastBump = null;
    if (s && s.id && s !== lastBump && !(lastBump && lastBump.id === s.id)) { lastBump = s; say(s.id); }
  }

  /* ---------------- dialogue ---------------- */
  function say(id) {
    const d = TEXT[id]; if (!d) return;
    talking = true; pointer = null; Object.keys(keys).forEach(k => keys[k] = false);
    box.hidden = false; boxText.textContent = ''; boxActs.innerHTML = '';
    window.SFX && SFX.open();
    let i = 0;
    clearInterval(typing);
    const finish = () => {
      clearInterval(typing); typing = null; boxText.textContent = d.t;
      (d.a || []).forEach(a => {
        const el = document.createElement(a.h ? 'a' : 'button');
        el.className = 'dlg-act'; el.textContent = a.l;
        if (a.h) { el.href = a.h; if (!a.h.startsWith('mailto')) { el.target = '_blank'; el.rel = 'noopener'; } }
        if (a.play) el.onclick = () => { closeTalk(); window.YRoom.onPlay && window.YRoom.onPlay(); };
        boxActs.appendChild(el);
      });
      const close = document.createElement('button'); close.className = 'dlg-act ghost'; close.textContent = 'Close'; close.onclick = closeTalk;
      boxActs.appendChild(close);
    };
    box._finish = finish;
    let tick = 0;
    typing = setInterval(() => { i += 2; boxText.textContent = d.t.slice(0, i); if (++tick % 3 === 0 && window.SFX) SFX.blip(); if (i >= d.t.length) finish(); }, 16);
  }
  function closeTalk() { if (talking && window.SFX) SFX.close(); clearInterval(typing); typing = null; box.hidden = true; talking = false; }

  /* ---------------- render ---------------- */
  function drawDynamic() {
    g.save(); g.translate(OX, OY);
    // window glass: sky, sun, drifting cloud, sea with moving waves
    g.save(); g.beginPath(); g.rect(102, 5, 36, 21); g.clip();
    R(g, 102, 5, 36, 21, K.sky);
    R(g, 128, 8, 5, 5, K.yel); R(g, 129, 7, 3, 1, K.yel); R(g, 129, 13, 3, 1, K.yel);
    const cx = (t * 4) % 48 - 10;
    R(g, 102 + cx, 11, 9, 2, K.paper); R(g, 104 + cx, 10, 5, 1, K.paper);
    R(g, 102, 19, 36, 7, K.blue2); R(g, 102, 19, 36, 1, K.blue);
    for (let x = 0; x < 36; x += 7) R(g, 102 + ((x + Math.floor(t * 6)) % 36), 21 + ((x / 7) % 2) * 2, 3, 1, K.sky);
    g.restore();
    R(g, 119, 5, 2, 21, K.paper); R(g, 102, 15, 36, 1, K.paper); R(g, 119, 5, 1, 21, K.cream);

    // monitor: scrolling code + a falling loss curve
    R(g, 184, 13, 30, 20, '#24143a');
    const off = Math.floor(t * 6);
    for (let i = 0; i < 7; i++) {
      const row = (i + off) % 9, y = 15 + i * 2;
      const w = 4 + ((row * 7) % 11), ind = (row % 3) * 2;
      R(g, 186 + ind, y, w, 1, [K.grn2, K.yel, K.sky, K.cream][row % 4]);
    }
    for (let x = 0; x < 10; x++) R(g, 202 + x, 31 - Math.round(12 * Math.exp(-x / 3)), 1, 1, K.yel);
    R(g, 184, 13, 30, 1, K.slate);
    // PC LED
    R(g, 172, 34, 2, 1, Math.floor(t * 2) % 2 ? K.grn2 : K.grn);
    // server LEDs
    for (let y = 67, i = 0; y < 105; y += 6, i++) {
      R(g, 235, y + 2, 1, 1, (Math.floor(t * 5 + i * 1.7) % 3) ? K.grn2 : K.grn);
      R(g, 237, y + 2, 1, 1, (Math.floor(t * 3 + i) % 4 === 0) ? K.yel : K.slateL);
    }
    // coffee steam
    for (let i = 0; i < 3; i++) { const y = 119 - ((t * 10 + i * 4) % 10); R(g, 246 + Math.round(Math.sin(t * 3 + i)), Math.round(y), 1, 2, 'rgba(247,239,186,.75)'); }
    // warm lamp glow
    g.fillStyle = 'rgba(229,219,72,.10)'; g.beginPath(); g.arc(53, 132, 16, 0, 7); g.fill();
    g.restore();
  }

  function hintNear() {
    const s = solids.find(s => s.id && near(s));
    return s ? s.id : null;
  }

  function frame(ts) {
    if (!running) return;
    const dt = Math.min(0.25, (ts - (last || ts)) / 1000); last = ts; t += dt;
    update(dt);
    g.drawImage(bgc, 0, 0);
    drawDynamic();
    drawPlayer(P, t);
    if (!talking && hintNear()) {
      const x = Math.round(P.x) + OX, y = Math.round(P.y) + OY;
      R(g, x - 2, y - 31, 4, 7, K.ol); R(g, x - 1, y - 30, 2, 4, K.yel); R(g, x - 2, y - 25, 4, 3, K.ol); R(g, x - 1, y - 24, 2, 1, K.yel);
    }
    // camera: zoomed in and following the player (smoothly), clamped to the view
    const vw = LW / ZOOM, vh = LH / ZOOM;
    const tx = Math.max(0, Math.min(LW - vw, P.x + OX - vw / 2)), ty = Math.max(0, Math.min(LH - vh, P.y + OY - 10 - vh / 2));
    cam.x += (tx - cam.x) * Math.min(1, dt * 8); cam.y += (ty - cam.y) * Math.min(1, dt * 8);
    if (cam.snap) { cam.x = tx; cam.y = ty; cam.snap = false; }
    out.imageSmoothingEnabled = false;
    out.fillStyle = K.void; out.fillRect(0, 0, cv.width, cv.height);
    const sx = Math.round(cam.x), sy = Math.round(cam.y);
    out.drawImage(low, sx, sy, vw, vh, 0, 0, cv.width, cv.height);
    raf = requestAnimationFrame(frame);
  }

  /* ---------------- input ---------------- */
  const KEYMAP = { ArrowLeft: 1, ArrowRight: 1, ArrowUp: 1, ArrowDown: 1, a: 1, d: 1, w: 1, s: 1, A: 1, D: 1, W: 1, S: 1 };
  addEventListener('keydown', e => {
    if (!running) return;
    if (talking && (e.key === ' ' || e.key === 'Enter' || e.key === 'Escape')) {
      e.preventDefault();
      if (typing && e.key !== 'Escape') box._finish(); else closeTalk();
      return;
    }
    if (KEYMAP[e.key]) { e.preventDefault(); keys[e.key.length === 1 ? e.key.toLowerCase() : e.key] = true; }
    if ((e.key === 'e' || e.key === 'E' || e.key === ' ' || e.key === 'Enter') && !talking) { const id = hintNear(); if (id) { e.preventDefault(); say(id); } }
  });
  addEventListener('keyup', e => { if (KEYMAP[e.key]) keys[e.key.length === 1 ? e.key.toLowerCase() : e.key] = false; });
  const toRoom = e => { const r = cv.getBoundingClientRect(); return { x: cam.x + (e.clientX - r.left) * (LW / ZOOM) / r.width - OX, y: cam.y + (e.clientY - r.top) * (LH / ZOOM) / r.height - OY }; };
  cv.addEventListener('pointerdown', e => { if (talking) return; e.preventDefault(); cv.setPointerCapture(e.pointerId); pointer = toRoom(e); });
  cv.addEventListener('pointermove', e => { if (pointer) pointer = toRoom(e); });
  const up = () => { pointer = null; };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);

  drawStatic();

  window.YRoom = {
    onPlay: null,
    open() {
      cv.width = LW * 4; cv.height = LH * 4;
      running = true; last = 0; cam.snap = true; cancelAnimationFrame(raf); raf = requestAnimationFrame(frame);
      if (!introShown) { introShown = true; setTimeout(() => say('intro'), 250); }
    },
    close() { running = false; cancelAnimationFrame(raf); closeTalk(); pointer = null; Object.keys(keys).forEach(k => keys[k] = false); }
  };
})();
