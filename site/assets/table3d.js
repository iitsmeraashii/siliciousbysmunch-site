// The turning wooden table in the hero, drawn with Three.js.
// Rotation comes from window.SILI.rot (set by the scroll in site.js) plus any drag.
import * as THREE from 'three';

const stage = document.getElementById('stage');
const canvas = stage && stage.querySelector('canvas');
const SILI = window.SILI = window.SILI || { rot: 0 };
const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function start() {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch (e) { stage.classList.add('nogl'); return; }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);

  // ---- Wood ----
  const R = 5, T = 0.34;
  function woodTop() {
    const s = 1024, c = document.createElement('canvas'); c.width = c.height = s;
    const g = c.getContext('2d'), h = s / 2;
    const base = g.createRadialGradient(h, h, 0, h, h, h);
    base.addColorStop(0, '#7a5030'); base.addColorStop(.45, '#5e3c22'); base.addColorStop(1, '#40271a');
    g.fillStyle = base; g.fillRect(0, 0, s, s);
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let r = 6; r < h; r += 3 + rnd() * 7) {
      g.beginPath();
      const ph = rnd() * 6.28, amp = 1 + r * .006;
      for (let a = 0; a <= 6.30; a += .02) {
        const rr = r + Math.sin(a * 3 + ph) * amp + Math.sin(a * 7 + ph * 2) * amp * .4;
        const x = h + Math.cos(a) * rr, y = h + Math.sin(a) * rr;
        a === 0 ? g.moveTo(x, y) : g.lineTo(x, y);
      }
      g.strokeStyle = `rgba(${rnd() < .5 ? '35,18,8' : '120,80,45'},${.08 + rnd() * .16})`;
      g.lineWidth = .6 + rnd() * 2.2; g.stroke();
    }
    for (let i = 0; i < 260; i++) { // fine radial checks
      const a = rnd() * 6.283, r0 = rnd() * h * .9, len = 8 + rnd() * 40;
      g.beginPath(); g.moveTo(h + Math.cos(a) * r0, h + Math.sin(a) * r0);
      g.lineTo(h + Math.cos(a) * (r0 + len), h + Math.sin(a) * (r0 + len));
      g.strokeStyle = 'rgba(25,12,5,.10)'; g.lineWidth = .7; g.stroke();
    }
    const sheen = g.createRadialGradient(h * .7, h * .6, 0, h * .7, h * .6, h * 1.1);
    sheen.addColorStop(0, 'rgba(255,230,190,.10)'); sheen.addColorStop(1, 'rgba(0,0,0,.18)');
    g.fillStyle = sheen; g.fillRect(0, 0, s, s);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = renderer.capabilities.getMaxAnisotropy(); return t;
  }
  function softDisc(alpha) {
    const s = 256, c = document.createElement('canvas'); c.width = c.height = s;
    const g = c.getContext('2d'), gr = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    gr.addColorStop(0, `rgba(0,0,0,${alpha})`); gr.addColorStop(.55, `rgba(0,0,0,${alpha * .6})`); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(0, 0, s, s);
    return new THREE.CanvasTexture(c);
  }

  const table = new THREE.Group();
  scene.add(table);
  const topMat = new THREE.MeshStandardMaterial({ map: woodTop(), roughness: .62, metalness: 0 });
  const sideMat = new THREE.MeshStandardMaterial({ color: 0x2c1a0e, roughness: .7 });
  const slab = new THREE.Mesh(new THREE.CylinderGeometry(R, R * .985, T, 160, 1), [sideMat, topMat, sideMat]);
  table.add(slab);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(R, .07, 16, 200), new THREE.MeshStandardMaterial({ color: 0x24150b, roughness: .5 }));
  rim.rotation.x = Math.PI / 2; rim.position.y = T / 2 - .02; table.add(rim);

  // Ground shadow under the table
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(R * 2.5, R * 2.5), new THREE.MeshBasicMaterial({ map: softDisc(.42), transparent: true, depthWrite: false }));
  ground.rotation.x = -Math.PI / 2; ground.position.set(.5, -.9, .5); scene.add(ground);

  // ---- Plates (real photos cut out as discs) ----
  const DISHES = ['pizza', 'chilli-paneer', 'momos', 'noodles', 'burger', 'pasta', 'nachos', 'fried-rice'];
  const P = 2.05, ringR = R - P / 2 - .32, loader = new THREE.TextureLoader();
  const shadowTex = softDisc(.6);
  const plateGeo = new THREE.PlaneGeometry(P, P);
  DISHES.forEach((d, i) => {
    const a = i * Math.PI / 4; // plate 0 starts at the front (+z)
    const x = Math.sin(a) * ringR, z = Math.cos(a) * ringR;
    const sh = new THREE.Mesh(new THREE.PlaneGeometry(P * 1.25, P * 1.25), new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false }));
    sh.rotation.x = -Math.PI / 2; sh.position.set(x + .12, T / 2 + .004, z + .16); table.add(sh);
    const tex = loader.load(`assets/plates/plate-${d}.webp`, () => draw(true));
    tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
    const m = new THREE.Mesh(plateGeo, new THREE.MeshStandardMaterial({ map: tex, transparent: true, alphaTest: .02, roughness: .55 }));
    m.rotation.x = -Math.PI / 2; m.rotation.z = [0, .25, -.15, .1, -.2, .18, -.08, .3][i];
    m.position.set(x, T / 2 + .03 + i * .0005, z); table.add(m);
  });

  // ---- Light ----
  scene.add(new THREE.HemisphereLight(0xfff1dc, 0x0e3b38, 1.15));
  const key = new THREE.DirectionalLight(0xffe2b8, 2.1); key.position.set(-5, 9, 4); scene.add(key);
  const fill = new THREE.DirectionalLight(0x9fd6cf, .35); fill.position.set(6, 3, -4); scene.add(fill);

  // ---- Camera framing: a half-visible table ----
  // Desktop: table centre just past the right edge, so its left half shows beside the text.
  // Phone: table centre just below the bottom edge, so its top half rises under the text.
  const target = new THREE.Vector3();
  let base = -Math.PI / 2; // which side of the table faces the viewer (-x = left, π = top)
  function frame() {
    const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return;
    renderer.setSize(w, h, false);
    const mobile = window.innerWidth < 860;
    let D, cx, cy, elev;
    if (mobile) {
      // Start the table's top edge a little below the last line of hero text
      D = Math.min(w * 1.9, 860); cx = w / 2; elev = 66; base = Math.PI;
      const last = document.querySelector('.hero-copy .hours');
      const sr = stage.getBoundingClientRect();
      const textBottom = last ? last.getBoundingClientRect().bottom - sr.top : h * .55;
      const top = textBottom + 28;
      cy = Math.max(top + (D / 2) * Math.sin(elev * Math.PI / 180), h + D * .04);
    } else {
      D = Math.min(h * 1.25, 1200); cx = w + D * .06; cy = h / 2 + h * .02; elev = 74; base = -Math.PI / 2;
    }
    // Render a larger virtual view centred on the table, then show only the stage's slice of it
    const fullW = 2 * Math.max(cx, w - cx), fullH = 2 * Math.max(cy, h - cy);
    camera.aspect = fullW / fullH;
    const tanH = Math.tan(camera.fov * Math.PI / 360);
    const d = R * fullH / (D * tanH);
    const e = elev * Math.PI / 180;
    target.set(0, 0, 0);
    camera.position.set(0, d * Math.sin(e), d * Math.cos(e));
    camera.lookAt(target);
    camera.setViewOffset(fullW, fullH, fullW / 2 - cx, fullH / 2 - cy, w, h);
    camera.updateProjectionMatrix();
    draw(true);
  }

  // ---- Drag to turn ----
  let drag = null, dragOff = 0, cur = -Math.PI / 2 + (SILI.rot || 0);
  const STEP = Math.PI / 4;
  stage.addEventListener('pointerdown', e => {
    drag = { x: e.clientX, y: e.clientY, off: dragOff, moved: false };
    stage.classList.add('drag');
  });
  window.addEventListener('pointermove', e => {
    if (!drag) return;
    const dx = e.clientX - drag.x;
    if (!drag.moved && Math.abs(dx) < 6) return;
    drag.moved = true;
    dragOff = drag.off + dx / Math.max(260, stage.clientWidth * .5) * Math.PI;
    draw(true);
  });
  const end = () => { if (!drag) return; stage.classList.remove('drag'); dragOff = Math.round(dragOff / STEP) * STEP; drag = null; draw(true); };
  window.addEventListener('pointerup', end); window.addEventListener('pointercancel', end);

  // ---- Render loop: only while the hero is on screen and something is moving ----
  let visible = true, raf = 0;
  function tick() {
    raf = 0;
    const goal = base + (SILI.rot || 0) + dragOff;
    const k = reduce || drag ? 1 : .09;
    cur += (goal - cur) * k;
    table.rotation.y = cur;
    renderer.render(scene, camera);
    if (Math.abs(goal - cur) > 1e-4) draw();
  }
  function draw(force) { if ((visible || force) && !raf) raf = requestAnimationFrame(tick); }
  let lastRot = SILI.rot;
  (function watch() { // cheap poll for scroll-driven changes
    if (SILI.rot !== lastRot) { lastRot = SILI.rot; draw(); }
    requestAnimationFrame(watch);
  })();
  new IntersectionObserver(es => { visible = es[0].isIntersecting; if (visible) draw(); }).observe(stage);
  const ro = new ResizeObserver(frame); ro.observe(stage);
  const copy = document.querySelector('.hero-copy'); if (copy) ro.observe(copy);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(frame);
  frame();
  stage.classList.add('ready');
}

if (stage && canvas) {
  try { start(); } catch (e) { console.error(e); stage.classList.add('nogl'); }
}
