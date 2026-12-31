import * as THREE from 'three';

export interface ProceduralTexturePack {
  asphaltMap: THREE.CanvasTexture;
  asphaltBump: THREE.CanvasTexture;
  asphaltRough: THREE.CanvasTexture;
  groundMap: THREE.CanvasTexture;
  woodMap: THREE.CanvasTexture;
  woodBump: THREE.CanvasTexture;
  roofTileMap: THREE.CanvasTexture;
  roofTileBump: THREE.CanvasTexture;
  shroudMap: THREE.CanvasTexture;
  shroudBump: THREE.CanvasTexture;
  pocongFaceMap: THREE.CanvasTexture;
  contactShadowMap: THREE.CanvasTexture;
  fogPuffMap: THREE.CanvasTexture;
  paddyWaterMap: THREE.CanvasTexture;
  plasterMap: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

function seededRand(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s += 0x6d2b79f5;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function setupTex(
  canvas: HTMLCanvasElement,
  isColor: boolean,
  repeatX: number,
  repeatY: number,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = Math.min(8, maxAnisotropy);
  tex.needsUpdate = true;
  return tex;
}

export function createProceduralTextures(maxAnisotropy = 4): ProceduralTexturePack {
  const all: THREE.Texture[] = [];
  const track = <T extends THREE.Texture>(t: T): T => {
    all.push(t);
    return t;
  };

  // 1. Wet cracked rural Indonesian asphalt road
  const [ac, actx] = makeCanvas(512, 512);
  const [ab, abctx] = makeCanvas(512, 512);
  const [ar, arctx] = makeCanvas(512, 512);
  const rngA = seededRand(101);

  actx.fillStyle = '#1e242c';
  actx.fillRect(0, 0, 512, 512);
  abctx.fillStyle = '#808080';
  abctx.fillRect(0, 0, 512, 512);
  arctx.fillStyle = '#b8b8b8';
  arctx.fillRect(0, 0, 512, 512);

  // Muddy damp shoulders along left & right edges
  const leftGrad = actx.createLinearGradient(0, 0, 88, 0);
  leftGrad.addColorStop(0, '#2a2820');
  leftGrad.addColorStop(0.65, '#252626');
  leftGrad.addColorStop(1, 'rgba(30,36,44,0)');
  actx.fillStyle = leftGrad;
  actx.fillRect(0, 0, 88, 512);

  const rightGrad = actx.createLinearGradient(512, 0, 424, 0);
  rightGrad.addColorStop(0, '#2a2820');
  rightGrad.addColorStop(0.65, '#252626');
  rightGrad.addColorStop(1, 'rgba(30,36,44,0)');
  actx.fillStyle = rightGrad;
  actx.fillRect(424, 0, 88, 512);

  // Subtle damp asphalt aggregate speckle
  for (let i = 0; i < 6500; i++) {
    const x = rngA() * 512;
    const y = rngA() * 512;
    const sz = 1 + rngA() * 2.4;
    const v = 16 + Math.floor(rngA() * 26);
    actx.fillStyle = `rgb(${v},${v + 3},${v + 7})`;
    actx.fillRect(x, y, sz, sz);
    const bv = 90 + Math.floor(rngA() * 90);
    abctx.fillStyle = `rgb(${bv},${bv},${bv})`;
    abctx.fillRect(x, y, sz, sz);
  }

  // Subtle weathered tire wear (soft dark bands, no stark shiny stripes)
  arctx.fillStyle = '#cfcfcf';
  arctx.fillRect(0, 0, 512, 512);
  for (const tx of [168, 344]) {
    const tg = arctx.createLinearGradient(tx - 40, 0, tx + 40, 0);
    tg.addColorStop(0, 'rgba(155,155,155,0)');
    tg.addColorStop(0.5, 'rgba(128,128,128,0.65)');
    tg.addColorStop(1, 'rgba(155,155,155,0)');
    arctx.fillStyle = tg;
    arctx.fillRect(tx - 40, 0, 80, 512);

    const ag = actx.createLinearGradient(tx - 40, 0, tx + 40, 0);
    ag.addColorStop(0, 'rgba(8,12,18,0)');
    ag.addColorStop(0.5, 'rgba(8,12,18,0.28)');
    ag.addColorStop(1, 'rgba(8,12,18,0)');
    actx.fillStyle = ag;
    actx.fillRect(tx - 40, 0, 80, 512);
  }

  // Subtle organic damp patches (low glare)
  for (let i = 0; i < 8; i++) {
    const px = 90 + rngA() * 332;
    const py = rngA() * 512;
    const rx = 24 + rngA() * 48;
    const ry = 22 + rngA() * 40;
    const g = arctx.createRadialGradient(px, py, 2, px, py, Math.max(rx, ry));
    g.addColorStop(0, '#a0a0a0');
    g.addColorStop(1, 'rgba(207,207,207,0)');
    arctx.fillStyle = g;
    arctx.beginPath();
    arctx.ellipse(px, py, rx, ry, 0, 0, Math.PI * 2);
    arctx.fill();
  }

  // Faded weathered white center lane dashes
  actx.fillStyle = 'rgba(165, 168, 160, 0.36)';
  for (let y = 18; y < 512; y += 128) {
    actx.fillRect(250, y, 12, 68);
  }

  // Subtle dark cracks
  actx.strokeStyle = 'rgba(10,12,15,0.65)';
  abctx.strokeStyle = '#303030';
  actx.lineWidth = 1.5;
  abctx.lineWidth = 2;
  for (let i = 0; i < 14; i++) {
    let cx = 60 + rngA() * 392;
    let cy = rngA() * 512;
    actx.beginPath();
    abctx.beginPath();
    actx.moveTo(cx, cy);
    abctx.moveTo(cx, cy);
    for (let s = 0; s < 5; s++) {
      cx += (rngA() - 0.5) * 32;
      cy += (rngA() - 0.5) * 38;
      actx.lineTo(cx, cy);
      abctx.lineTo(cx, cy);
    }
    actx.stroke();
    abctx.stroke();
  }

  const asphaltMap = track(setupTex(ac, true, 1, 24, maxAnisotropy));
  const asphaltBump = track(setupTex(ab, false, 1, 24, maxAnisotropy));
  const asphaltRough = track(setupTex(ar, false, 1, 24, maxAnisotropy));

  // 2. Muddy rural grass/soil ground
  const [gc, gctx] = makeCanvas(256, 256);
  const rngG = seededRand(202);
  gctx.fillStyle = '#18211b';
  gctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2400; i++) {
    const x = rngG() * 256;
    const y = rngG() * 256;
    const sz = 2 + rngG() * 4;
    const tone = rngG();
    if (tone < 0.45) gctx.fillStyle = '#1e281d';
    else if (tone < 0.78) gctx.fillStyle = '#252118';
    else gctx.fillStyle = '#141b16';
    gctx.fillRect(x, y, sz, sz);
  }
  const groundMap = track(setupTex(gc, true, 16, 40, maxAnisotropy));

  // 3. Rice paddy water (subtle murky night sheen)
  const [pwc, pwctx] = makeCanvas(256, 256);
  const rngP = seededRand(303);
  pwctx.fillStyle = '#142026';
  pwctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 80; i++) {
    const y = rngP() * 256;
    pwctx.strokeStyle = `rgba(92, 118, 128, ${0.08 + rngP() * 0.12})`;
    pwctx.beginPath();
    pwctx.moveTo(0, y);
    pwctx.lineTo(256, y + (rngP() - 0.5) * 4);
    pwctx.stroke();
  }
  const paddyWaterMap = track(setupTex(pwc, true, 4, 10, maxAnisotropy));

  // 4. Weathered Indonesian timber planks
  const [wc, wctx] = makeCanvas(256, 256);
  const [wb, wbctx] = makeCanvas(256, 256);
  const rngW = seededRand(404);
  wctx.fillStyle = '#3c2c20';
  wctx.fillRect(0, 0, 256, 256);
  wbctx.fillStyle = '#808080';
  wbctx.fillRect(0, 0, 256, 256);
  for (let row = 0; row < 8; row++) {
    const y = row * 32;
    const base = 42 + Math.floor(rngW() * 24);
    wctx.fillStyle = `rgb(${base + 14}, ${base}, ${base - 12})`;
    wctx.fillRect(0, y + 1, 256, 30);
    // Grain streaks
    for (let g = 0; g < 18; g++) {
      wctx.fillStyle = `rgba(20, 12, 6, ${0.08 + rngW() * 0.18})`;
      wctx.fillRect(0, y + rngW() * 30, 256, 1 + rngW() * 2);
      wbctx.fillStyle = `rgba(40,40,40,0.35)`;
      wbctx.fillRect(0, y + rngW() * 30, 256, 1);
    }
    wctx.fillStyle = '#18100a';
    wctx.fillRect(0, y, 256, 2);
    wbctx.fillStyle = '#202020';
    wbctx.fillRect(0, y, 256, 3);
  }
  const woodMap = track(setupTex(wc, true, 2, 2, maxAnisotropy));
  const woodBump = track(setupTex(wb, false, 2, 2, maxAnisotropy));

  // 5. Damp plaster wall texture
  const [plc, plctx] = makeCanvas(256, 256);
  const rngPl = seededRand(505);
  plctx.fillStyle = '#4c4f50';
  plctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 650; i++) {
    const x = rngPl() * 256;
    const y = rngPl() * 256;
    const rad = 6 + rngPl() * 22;
    plctx.fillStyle = rngPl() < 0.5 ? 'rgba(26, 32, 28, 0.14)' : 'rgba(105, 108, 104, 0.08)';
    plctx.beginPath();
    plctx.arc(x, y, rad, 0, Math.PI * 2);
    plctx.fill();
  }
  // Damp rising moss along base
  const moss = plctx.createLinearGradient(0, 180, 0, 256);
  moss.addColorStop(0, 'rgba(28,38,24,0)');
  moss.addColorStop(1, 'rgba(22,30,20,0.68)');
  plctx.fillStyle = moss;
  plctx.fillRect(0, 180, 256, 76);
  const plasterMap = track(setupTex(plc, true, 1, 1, maxAnisotropy));

  // 6. Clay roof tiles (genteng)
  const [rc, rctx] = makeCanvas(256, 256);
  const [rb, rbctx] = makeCanvas(256, 256);
  const rngR = seededRand(606);
  rctx.fillStyle = '#4a261c';
  rctx.fillRect(0, 0, 256, 256);
  rbctx.fillStyle = '#606060';
  rbctx.fillRect(0, 0, 256, 256);
  const cols = 8;
  const rows = 10;
  const tw = 256 / cols;
  const th = 256 / rows;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const shade = Math.floor(rngR() * 24) - 12;
      rctx.fillStyle = `rgb(${84 + shade}, ${44 + Math.floor(shade * 0.6)}, ${34 + Math.floor(shade * 0.4)})`;
      rctx.fillRect(c * tw + 2, r * th + 2, tw - 4, th - 3);
      rctx.fillStyle = 'rgba(0,0,0,0.38)';
      rctx.fillRect(c * tw, r * th + th - 4, tw, 4);
      rbctx.fillStyle = '#d0d0d0';
      rbctx.fillRect(c * tw + 4, r * th + 3, tw - 8, th - 6);
    }
  }
  const roofTileMap = track(setupTex(rc, true, 3, 2, maxAnisotropy));
  const roofTileBump = track(setupTex(rb, false, 3, 2, maxAnisotropy));

  // 7. Dirty burial shroud (kain kafan) for Pocong
  const [sc, sctx] = makeCanvas(256, 512);
  const [sb, sbctx] = makeCanvas(256, 512);
  const rngS = seededRand(707);
  sctx.fillStyle = '#c8c3b4';
  sctx.fillRect(0, 0, 256, 512);
  sbctx.fillStyle = '#808080';
  sbctx.fillRect(0, 0, 256, 512);

  // Subtle woven linen lines
  sctx.strokeStyle = 'rgba(90, 82, 68, 0.14)';
  for (let y = 0; y < 512; y += 4) {
    sctx.beginPath();
    sctx.moveTo(0, y);
    sctx.lineTo(256, y);
    sctx.stroke();
  }
  for (let x = 0; x < 256; x += 6) {
    sctx.beginPath();
    sctx.moveTo(x, 0);
    sctx.lineTo(x, 512);
    sctx.stroke();
  }

  // Vertical fabric creases / folds
  for (let i = 0; i < 20; i++) {
    const x = rngS() * 256;
    const w = 4 + rngS() * 14;
    const g = sctx.createLinearGradient(x, 0, x + w, 0);
    g.addColorStop(0, 'rgba(30,26,20,0)');
    g.addColorStop(0.5, `rgba(45, 40, 30, ${0.18 + rngS() * 0.2})`);
    g.addColorStop(1, 'rgba(30,26,20,0)');
    sctx.fillStyle = g;
    sctx.fillRect(x, 0, w, 512);

    const bg = sbctx.createLinearGradient(x, 0, x + w, 0);
    bg.addColorStop(0, 'rgba(128,128,128,0)');
    bg.addColorStop(0.5, 'rgba(20,20,20,0.85)');
    bg.addColorStop(1, 'rgba(128,128,128,0)');
    sbctx.fillStyle = bg;
    sbctx.fillRect(x, 0, w, 512);
  }

  // Grave dirt & damp bottom mud stains
  const mudGrad = sctx.createLinearGradient(0, 320, 0, 512);
  mudGrad.addColorStop(0, 'rgba(56, 46, 32, 0)');
  mudGrad.addColorStop(0.6, 'rgba(48, 38, 26, 0.55)');
  mudGrad.addColorStop(1, 'rgba(32, 24, 16, 0.85)');
  sctx.fillStyle = mudGrad;
  sctx.fillRect(0, 320, 256, 192);

  for (let i = 0; i < 55; i++) {
    const x = rngS() * 256;
    const y = rngS() * 512;
    const r = 8 + rngS() * 24;
    sctx.fillStyle = `rgba(68, 56, 40, ${0.06 + rngS() * 0.14})`;
    sctx.beginPath();
    sctx.arc(x, y, r, 0, Math.PI * 2);
    sctx.fill();
  }
  const shroudMap = track(setupTex(sc, true, 1, 1, maxAnisotropy));
  const shroudBump = track(setupTex(sb, false, 1, 1, maxAnisotropy));

  // 8. Terrifying pale Pocong face texture
  const [fc, fctx] = makeCanvas(256, 256);
  const fGrad = fctx.createRadialGradient(128, 122, 18, 128, 128, 126);
  fGrad.addColorStop(0, '#c9d0c6');
  fGrad.addColorStop(0.65, '#8c948b');
  fGrad.addColorStop(1, '#262b28');
  fctx.fillStyle = fGrad;
  fctx.fillRect(0, 0, 256, 256);

  // Dark sunken eye sockets
  for (const ex of [88, 168]) {
    const eg = fctx.createRadialGradient(ex, 108, 6, ex, 108, 38);
    eg.addColorStop(0, '#040404');
    eg.addColorStop(0.55, '#121010');
    eg.addColorStop(1, 'rgba(30,28,28,0)');
    fctx.fillStyle = eg;
    fctx.beginPath();
    fctx.ellipse(ex, 108, 32, 26, 0, 0, Math.PI * 2);
    fctx.fill();
  }
  // Gaunt cheekbone hollows
  fctx.fillStyle = 'rgba(20, 22, 20, 0.38)';
  fctx.beginPath();
  fctx.ellipse(62, 152, 22, 34, 0.25, 0, Math.PI * 2);
  fctx.ellipse(194, 152, 22, 34, -0.25, 0, Math.PI * 2);
  fctx.fill();
  // Dark nose nostrils
  fctx.fillStyle = '#0f0e0e';
  fctx.beginPath();
  fctx.ellipse(119, 146, 7, 10, 0.25, 0, Math.PI * 2);
  fctx.ellipse(137, 146, 7, 10, -0.25, 0, Math.PI * 2);
  fctx.fill();
  // Screaming hollow mouth with faint decay creases
  fctx.fillStyle = '#090404';
  fctx.beginPath();
  fctx.ellipse(128, 192, 34, 24, 0, 0, Math.PI * 2);
  fctx.fill();
  fctx.strokeStyle = 'rgba(40,28,24,0.65)';
  fctx.lineWidth = 2;
  for (let i = -3; i <= 3; i++) {
    fctx.beginPath();
    fctx.moveTo(128 + i * 9, 166);
    fctx.lineTo(128 + i * 9, 178);
    fctx.stroke();
  }
  const pocongFaceMap = track(setupTex(fc, true, 1, 1, maxAnisotropy));
  pocongFaceMap.wrapS = THREE.ClampToEdgeWrapping;
  pocongFaceMap.wrapT = THREE.ClampToEdgeWrapping;

  // 9. Soft radial contact shadow disc
  const [csc, csctx] = makeCanvas(128, 128);
  const csg = csctx.createRadialGradient(64, 64, 6, 64, 64, 62);
  csg.addColorStop(0, 'rgba(0, 0, 0, 0.72)');
  csg.addColorStop(0.55, 'rgba(0, 0, 0, 0.36)');
  csg.addColorStop(1, 'rgba(0, 0, 0, 0)');
  csctx.fillStyle = csg;
  csctx.fillRect(0, 0, 128, 128);
  const contactShadowMap = track(new THREE.CanvasTexture(csc));
  contactShadowMap.needsUpdate = true;

  // 10. Soft ground fog puff sprite
  const [fpc, fpctx] = makeCanvas(128, 128);
  const fpg = fpctx.createRadialGradient(64, 64, 4, 64, 64, 62);
  fpg.addColorStop(0, 'rgba(130, 152, 176, 0.42)');
  fpg.addColorStop(0.5, 'rgba(85, 106, 130, 0.16)');
  fpg.addColorStop(1, 'rgba(40, 56, 74, 0)');
  fpctx.fillStyle = fpg;
  fpctx.fillRect(0, 0, 128, 128);
  const fogPuffMap = track(new THREE.CanvasTexture(fpc));
  fogPuffMap.colorSpace = THREE.SRGBColorSpace;
  fogPuffMap.needsUpdate = true;

  return {
    asphaltMap,
    asphaltBump,
    asphaltRough,
    groundMap,
    woodMap,
    woodBump,
    roofTileMap,
    roofTileBump,
    shroudMap,
    shroudBump,
    pocongFaceMap,
    contactShadowMap,
    fogPuffMap,
    paddyWaterMap,
    plasterMap,
    dispose: () => {
      all.forEach((t) => t.dispose());
    },
  };
}
