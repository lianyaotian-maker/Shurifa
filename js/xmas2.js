/* 草原小屋 · 圣诞节（续）：让那一天更浪漫一些
   - 夜空里的极光：月亮旁边，绿色到玫瑰紫的光幕慢慢飘动
   - 通往小屋的灯光小径：小路上一道道缠着松枝和暖灯的拱门，两边是装着蜡烛的玻璃罐，雪地上一圈圈暖光
   - 门廊下挂着槲寄生，站到下面会冒出爱心
   - 小屋屋檐挂着冰凌
   - 山顶长椅上：一条格子毛毯、两杯冒着热气的热可可、一盏提灯，适合坐着看极光
   - 镜头前飘过几片大大的、虚焦的雪花 */
(function () {
  'use strict';
  const X = G.Xmas;
  const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const PI = Math.PI;
  let H; // xmas.js 里的小工具
  const pools = []; // 雪地上的暖光：{ mesh, base }

  /* ---------- 小路上的位置：沿着小路走 s 米，返回中心点和方向 ---------- */
  function pathAt(z) {
    const P = G.Field.PATH;
    for (let i = 0; i < P.length - 1; i++) {
      const a = P[i], b = P[i + 1];
      if ((z <= a[1] && z >= b[1]) || (z >= a[1] && z <= b[1])) {
        const t = (z - a[1]) / (b[1] - a[1] || 1);
        const x = a[0] + (b[0] - a[0]) * t, dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1;
        return { x, z, dir: v3(dx / l, 0, dz / l) };
      }
    }
    return { x: 0, z, dir: v3(0, 0, -1) };
  }

  /* ---------- 雪地上的一圈暖光（平放的柔光圆片） ---------- */
  const poolTex = G.tex(G.canvas(128, 128, (x) => {
    const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.35, 'rgba(255,255,255,0.45)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g;
    x.fillRect(0, 0, 128, 128);
  }));
  function addPools(parent, list, color, base) {
    const geo = new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2);
    const m = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ map: poolTex, color, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }), list.length);
    const m4 = new THREE.Matrix4();
    list.forEach((p, i) => m.setMatrixAt(i, m4.compose(v3(p[0], p[1] + 0.06, p[2]), new THREE.Quaternion(), v3(p[3], 1, p[3]))));
    m.renderOrder = 2;
    parent.add(m);
    pools.push({ mesh: m, base });
  }

  /* ================= 灯光小径 ================= */
  function buildPath(scene) {
    const g = new THREE.Group();
    scene.add(g);
    const { lam } = H;
    const iron = lam(0x23262c, 0.04), pine = lam(0x23472c, 0.05);
    const arches = [], tufts = [], pos = [], pl = [];
    const rnd = G.rng(2512);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion();
    // 六道拱门，从出生点一直排到小屋前
    for (const z of [26.5, 23, 19.5, 16, 12.5, 9.2]) {
      const c = pathAt(z), side = v3(-c.dir.z, 0, c.dir.x);
      const W = 1.45, Ht = 2.55, n = 24, pts = [];
      for (let i = 0; i <= n; i++) {
        const a = (i / n) * PI;
        const px = c.x + side.x * Math.cos(a) * W, pz = c.z + side.z * Math.cos(a) * W;
        const gy = G.Field.height(px, pz);
        pts.push(v3(px, gy - 0.1 + Math.pow(Math.sin(a), 0.55) * Ht, pz));
      }
      arches.push(pts);
      // 拱门：细细的黑铁弧，缠着一圈松枝
      g.add(new THREE.Mesh(H.tube(pts, 0.03, 0.03, 6, 40), iron));
      const curve = new THREE.CatmullRomCurve3(pts);
      for (let k = 0; k < 110; k++) {
        const P = curve.getPointAt(Math.min(1, (k + rnd() * 0.8) / 110));
        const dir = v3(rnd() - 0.5, rnd() - 0.2, rnd() - 0.5).normalize();
        tufts.push(m4.compose(P.clone(), q.setFromUnitVectors(v3(0, 1, 0), dir).clone(), v3(1, 0.7 + rnd() * 0.6, 1)).clone());
      }
      // 拱门顶上一个红丝绒蝴蝶结
      const top = pts[n / 2];
      const b = H.bow(g, top.x, top.y + 0.02, top.z, 0xb01826, 1.5);
      b.rotation.set(PI / 2, Math.atan2(side.x, side.z) + PI / 2, 0, 'YXZ');
      // 两边的玻璃罐蜡烛
      for (const sd of [-1, 1]) {
        const jx = c.x + side.x * sd * 1.2 + c.dir.x * 1.6, jz = c.z + side.z * sd * 1.2 + c.dir.z * 1.6;
        const jy = G.Field.height(jx, jz);
        pos.push([jx, jy, jz]);
        pl.push([jx, jy, jz, 2.4]);
      }
      pl.push([c.x, G.Field.height(c.x, c.z), c.z, 3.0]);
    }
    const tm = new THREE.InstancedMesh(new THREE.ConeGeometry(0.03, 0.15, 5).translate(0, 0.075, 0), pine, tufts.length);
    tufts.forEach((mm, i) => tm.setMatrixAt(i, mm));
    g.add(tm);
    H.lightString(arches.map((a) => a.map((p) => p.clone().add(v3(0, -0.02, 0)))), 0.17, ['#ffd9a0', '#ffe9c4', '#ffcf8a'], g, { bulb: 0.022, glow: 0.2, wire: 0x2a2a22 });
    // 玻璃罐：透明的罐身、麻绳、里面一根短蜡烛
    const jarG = new THREE.LatheGeometry([[0, 0], [0.075, 0], [0.085, 0.02], [0.085, 0.17], [0.07, 0.2], [0.068, 0.23], [0.075, 0.24]].map((p) => new THREE.Vector2(p[0], p[1])), 18);
    const jars = new THREE.InstancedMesh(jarG, G.lambert({ color: 0xe8f2ff, emissive: 0x302a24, transparent: true, opacity: 0.35, depthWrite: false, side: THREE.DoubleSide }), pos.length);
    const twine = new THREE.InstancedMesh(new THREE.TorusGeometry(0.071, 0.006, 5, 16).rotateX(PI / 2), lam(0xb89a6a, 0.1), pos.length * 2);
    const candles = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.03, 0.03, 0.08, 12), lam(0xf6f0e2, 0.35), pos.length);
    const fl = [], fc = [];
    pos.forEach((p, i) => {
      jars.setMatrixAt(i, m4.makeTranslation(p[0], p[1] - 0.01, p[2]));
      twine.setMatrixAt(i * 2, m4.makeTranslation(p[0], p[1] + 0.2, p[2]));
      twine.setMatrixAt(i * 2 + 1, m4.makeTranslation(p[0], p[1] + 0.212, p[2]));
      candles.setMatrixAt(i, m4.makeTranslation(p[0], p[1] + 0.04, p[2]));
      fl.push(p[0], p[1] + 0.11, p[2]);
      fc.push(1, 0.72, 0.38);
    });
    jars.renderOrder = 5;
    g.add(candles, twine, jars);
    const flames = H.glowPts(fl, fc, 0.3);
    flames.material.uniforms.uTw.value = 1.6; // 烛光比灯泡闪得厉害
    g.add(flames);
    addPools(g, pl, 0xffb46a, 0.32);
    H.parts.push({ obj: g, delay: 0.9, pop: false });
  }

  /* ================= 屋檐的冰凌 ================= */
  function buildIcicles(scene) {
    const g = new THREE.Group();
    scene.add(g);
    const rnd = G.rng(31);
    const list = [];
    for (const sz of [1, -1]) {
      for (let x = -3.95; x <= 3.95; x += 0.07 + rnd() * 0.12) {
        if (rnd() < 0.25) continue;
        const l = 0.06 + Math.pow(rnd(), 2.2) * 0.42;
        list.push([x, 2.63, sz * 3.27, l]);
      }
    }
    const geo = new THREE.ConeGeometry(1, 1, 7).rotateX(PI).translate(0, -0.5, 0);
    const ice = G.patch(new THREE.MeshPhongMaterial({ color: 0xdcecff, emissive: 0x24324a, specular: 0xffffff, shininess: 120, transparent: true, opacity: 0.82 }), null, 'xmas-ice');
    const m = new THREE.InstancedMesh(geo, ice, list.length), m4 = new THREE.Matrix4();
    list.forEach((p, i) => m.setMatrixAt(i, m4.compose(v3(p[0], p[1], p[2]), new THREE.Quaternion(), v3(0.018 + p[3] * 0.05, p[3], 0.018 + p[3] * 0.05))));
    g.add(m);
    H.parts.push({ obj: g, delay: 0.5, pop: false });
  }

  /* ================= 门廊下的槲寄生 ================= */
  const MIST = { x: 0.0, z: 3.35, y: 2.58, near: false, cool: 0 };
  function buildMistletoe(scene) {
    const g = new THREE.Group();
    g.position.set(MIST.x, MIST.y, MIST.z);
    scene.add(g);
    const { lam, mesh } = H;
    const rib = lam(0xb01826, 0.2);
    mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.36, 4), rib, 0, -0.18, 0, g);
    const sprig = new THREE.Group();
    sprig.position.y = -0.4;
    g.add(sprig);
    const leafG = new THREE.SphereGeometry(1, 10, 6);
    const leaf = lam(0x7a9a52, 0.12), stem = lam(0x6a7a3a, 0.08), berry = G.patch(new THREE.MeshPhongMaterial({ color: 0xf8f6ee, emissive: 0x3a3a34, specular: 0xffffff, shininess: 90 }), null, 'xmas-berry');
    const rnd = G.rng(14);
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * PI * 2, d = v3(Math.cos(a) * 0.12, -0.05 - rnd() * 0.08, Math.sin(a) * 0.12);
      sprig.add(new THREE.Mesh(H.tube([v3(0, 0, 0), d.clone().multiplyScalar(0.5).add(v3(0, 0.02, 0)), d], 0.006, 0.004, 4, 5), stem));
      for (const sd of [-1, 1]) {
        const l = mesh(leafG, leaf, d.x + sd * 0.025, d.y - 0.02, d.z, sprig);
        l.scale.set(0.022, 0.06, 0.01);
        l.rotation.set(0, -a, sd * 0.6);
      }
      for (let k = 0; k < 2; k++) mesh(new THREE.SphereGeometry(0.014, 8, 6), berry, d.x * 0.6 + (rnd() - 0.5) * 0.03, d.y * 0.6 - 0.01, d.z * 0.6 + (rnd() - 0.5) * 0.03, sprig);
    }
    const b = H.bow(sprig, 0, 0.03, 0, 0xb01826, 1.3);
    b.rotation.x = PI / 2;
    MIST.g = g;
    H.parts.push({ obj: g, delay: 0.7 });
  }
  function updateMistletoe(dt, P) {
    MIST.g.rotation.y += dt * 0.25;
    MIST.cool = Math.max(0, MIST.cool - dt);
    const near = X.amt > 0.5 && !(G.Moon && G.Moon.on) && Math.hypot(P.x - MIST.x, P.z - MIST.z) < 0.75;
    if (near && !MIST.near && !MIST.cool) {
      MIST.cool = 8;
      G.Audio.sfx('magic', 0.55);
      G.Things.emit('heart', v3(MIST.x, MIST.y - 0.3, MIST.z), 10, { spread: 0.5, velRand: 0.5, vel: v3(0, 0.35, 0), stagger: 0.6 });
      G.UI.toast(LINES[MIST.i++ % LINES.length]);
    }
    MIST.near = near;
  }
  const LINES = ['你站到了槲寄生下面……传说站在这里的人，会被好好地爱着', '槲寄生下许个愿吧：明年也一起看雪', '槲寄生说：今晚要开开心心的'];
  MIST.i = 0;

  /* ================= 山顶长椅：毛毯、热可可、提灯 ================= */
  function plaid() {
    return G.tex(G.canvas(128, 128, (x) => {
      x.fillStyle = '#9e2430';
      x.fillRect(0, 0, 128, 128);
      x.fillStyle = 'rgba(30,50,40,0.55)';
      for (const p of [16, 80]) {
        x.fillRect(p, 0, 30, 128);
        x.fillRect(0, p, 128, 30);
      }
      x.fillStyle = 'rgba(240,220,170,0.6)';
      for (const p of [8, 64, 120]) {
        x.fillRect(p, 0, 3, 128);
        x.fillRect(0, p, 128, 3);
      }
    }), true);
  }
  const BENCH = {};
  function buildBench(scene) {
    const bx = -31.4, bz = 10.3, by = G.Field.height(bx, bz);
    const f = v3(G.U.uSunDir.value.x, 0, G.U.uSunDir.value.z).normalize();
    const g = new THREE.Group();
    g.position.set(bx, by, bz);
    g.rotation.y = Math.atan2(f.x, f.z);
    scene.add(g);
    const { lam, mesh } = H;
    // 毛毯：一半铺在椅面上，一半从前沿垂下来，边上一排流苏
    const pm = G.lambert({ map: plaid(), emissive: 0x1a0a0a });
    const on = mesh(new THREE.BoxGeometry(0.55, 0.035, 0.36), pm, -0.32, 0.505, 0.02, g);
    on.rotation.z = 0.02;
    const hang = mesh(new THREE.BoxGeometry(0.55, 0.3, 0.03), pm, -0.32, 0.36, 0.215, g);
    hang.rotation.x = -0.12;
    for (let i = 0; i < 12; i++) mesh(new THREE.BoxGeometry(0.008, 0.05, 0.008), lam(0xf0dcaa, 0.15), -0.57 + i * 0.045, 0.19, 0.235, g);
    // 两杯热可可：一红一白，上面漂着棉花糖
    const mug = new THREE.LatheGeometry([[0, 0], [0.04, 0], [0.042, 0.005], [0.044, 0.09], [0.04, 0.09], [0.038, 0.012], [0, 0.012]].map((p) => new THREE.Vector2(p[0], p[1])), 18);
    BENCH.mugs = [];
    for (const [x, c] of [[0.05, 0xc0252f], [0.17, 0xf4efe6]]) {
      const mg = new THREE.Group();
      mg.position.set(x, 0.49, 0.05);
      g.add(mg);
      mesh(mug, lam(c, 0.15), 0, 0, 0, mg);
      const h = mesh(new THREE.TorusGeometry(0.025, 0.007, 6, 12, PI), lam(c, 0.15), 0.044, 0.05, 0, mg);
      h.rotation.z = -PI / 2;
      mesh(new THREE.CylinderGeometry(0.039, 0.039, 0.004, 16), lam(0x5a3020, 0.12), 0, 0.078, 0, mg);
      for (let i = 0; i < 3; i++) mesh(new THREE.BoxGeometry(0.016, 0.012, 0.016), lam(0xfff8f0, 0.3), -0.012 + i * 0.012, 0.083, (i % 2) * 0.012 - 0.006, mg).rotation.y = i;
      BENCH.mugs.push(mg);
    }
    // 提灯：放在长椅右边的雪地上
    const lg = new THREE.Group();
    lg.position.set(0.95, 0, 0.25);
    g.add(lg);
    const metal = lam(0x2a2a30, 0.05);
    mesh(new THREE.CylinderGeometry(0.1, 0.11, 0.03, 8), metal, 0, 0.015, 0, lg);
    mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.24, 8, 1, true), G.lambert({ color: 0xfff2d8, emissive: 0x6a5030, transparent: true, opacity: 0.4, side: THREE.DoubleSide, depthWrite: false }), 0, 0.15, 0, lg);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * PI * 2 + PI / 4;
      mesh(new THREE.BoxGeometry(0.012, 0.25, 0.012), metal, Math.cos(a) * 0.088, 0.15, Math.sin(a) * 0.088, lg);
    }
    mesh(new THREE.ConeGeometry(0.11, 0.08, 8), metal, 0, 0.31, 0, lg);
    mesh(new THREE.TorusGeometry(0.04, 0.007, 6, 14), metal, 0, 0.38, 0, lg);
    mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.07, 10), lam(0xf6f0e2, 0.35), 0, 0.07, 0, lg);
    g.updateMatrixWorld(true);
    const fp = lg.localToWorld(v3(0, 0.13, 0));
    const fl = H.glowPts([fp.x, fp.y, fp.z], [1, 0.72, 0.38], 0.55);
    fl.material.uniforms.uTw.value = 1.4;
    scene.add(fl);
    const lw = lg.localToWorld(v3(0, 0, 0));
    addPools(scene, [[lw.x, by, lw.z, 3.2]], 0xffb06a, 0.45);
    // 椅背顶上搭一串小灯（灯串放在长椅自己的坐标里，跟着长椅转）
    const back = [];
    for (let i = 0; i <= 14; i++) {
      const t = i / 14;
      back.push(v3(-0.66 + t * 1.32, 1.03 - Math.sin(t * PI) * 0.05, -0.17));
    }
    const sg = new THREE.Group();
    g.add(sg);
    H.lightString(back, 0.1, ['#ffd9a0', '#ffe9c4'], sg, { bulb: 0.018, glow: 0.18 });
    BENCH.steamAt = g.localToWorld(v3(0.11, 0.6, 0.05));
    H.parts.push({ obj: g, delay: 0.4 }, { obj: fl, delay: 0.4, pop: false });
  }

  /* ================= 极光 ================= */
  const AUR_FS = `
uniform float uTime; uniform float uAmt; varying vec2 vUv;
float h1(float x){ return fract(sin(x * 127.1) * 43758.5); }
float n1(float x){ float i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(h1(i), h1(i + 1.0), f); }
void main(){
  float u = vUv.x, v = vUv.y;
  // 竖直的光束：几层噪声叠在一起，慢慢左右流动
  float rays = n1(u * 90.0 + uTime * 0.35) * 0.55 + n1(u * 230.0 - uTime * 0.6) * 0.3 + n1(u * 30.0 + uTime * 0.12) * 0.4;
  rays = pow(clamp(rays, 0.0, 1.0), 1.6);
  // 下沿亮、往上慢慢淡掉；下沿高低起伏
  float edge = 0.08 + 0.06 * n1(u * 12.0 + uTime * 0.2);
  float vert = smoothstep(edge - 0.06, edge + 0.04, v) * pow(1.0 - v, 1.4);
  float ends = smoothstep(0.0, 0.15, u) * smoothstep(1.0, 0.85, u);
  float band = 0.55 + 0.45 * n1(u * 5.0 - uTime * 0.07);
  vec3 col = mix(vec3(0.25, 1.0, 0.62), vec3(0.5, 0.9, 0.85), smoothstep(0.1, 0.35, v));
  col = mix(col, vec3(0.85, 0.42, 0.85), smoothstep(0.35, 0.85, v));
  float a = vert * ends * band * (0.35 + rays) * uAmt;
  gl_FragColor = vec4(col * a * 0.55, 1.0);
}`;
  function buildAurora(scene) {
    const g = new THREE.Group();
    g.visible = false;
    scene.add(g);
    const sd = G.U.uSunDir.value, az = Math.atan2(sd.z, sd.x);
    const mat = new THREE.ShaderMaterial({
      uniforms: { uTime: G.U.uTime, uAmt: { value: 0 } },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: AUR_FS
    });
    // 两道帘子：主帘在月亮右边，后面一道淡一些的
    for (const [off, span, r, y0, y1, ph] of [[0.95, 1.5, 250, 55, 175, 0], [1.25, 1.2, 290, 80, 190, 2.1]]) {
      const NU = 90, pos = [], uv = [], idx = [];
      for (let i = 0; i <= NU; i++) {
        const t = i / NU, a = az + off + (t - 0.5) * span;
        // 帘子弯弯曲曲的褶皱
        const rr = r + Math.sin(t * 9 + ph) * 18 + Math.sin(t * 23 + ph) * 6;
        for (let j = 0; j <= 1; j++) {
          pos.push(Math.cos(a) * rr, j ? y1 : y0, Math.sin(a) * rr);
          uv.push(t, j);
        }
      }
      for (let i = 0; i < NU; i++) {
        const a = i * 2;
        idx.push(a, a + 1, a + 2, a + 2, a + 1, a + 3);
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      geo.setIndex(idx);
      const m = new THREE.Mesh(geo, mat);
      m.frustumCulled = false;
      m.renderOrder = -50;
      g.add(m);
    }
    X.aurora = { g, mat };
  }

  /* ================= 镜头前飘过的大雪花（虚焦） ================= */
  function buildBokeh(scene) {
    const n = 46, pos = new Float32Array(n * 3), seed = [];
    for (let i = 0; i < n; i++) seed.push([Math.random(), Math.random(), Math.random(), 0.6 + Math.random() * 0.8, Math.random() * 6.28]);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const sz = new Float32Array(n);
    for (let i = 0; i < n; i++) sz[i] = seed[i][3];
    geo.setAttribute('aS', new THREE.BufferAttribute(sz, 1));
    const p = new THREE.Points(geo, new THREE.ShaderMaterial({
      uniforms: { uPx: G.U.uPx, uAmt: { value: 0 } },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: 'attribute float aS; uniform float uPx; varying float vD; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); vD = -mv.z; gl_PointSize = clamp(aS * 0.09 * uPx / max(-mv.z, 0.3), 2.0, 110.0); gl_Position = projectionMatrix * mv; }',
      // 虚焦的雪花：中间淡、边上一圈稍亮，离得太近或太远都淡掉
      fragmentShader: 'uniform float uAmt; varying float vD; void main(){ float d = length(gl_PointCoord - 0.5) * 2.0; float a = (smoothstep(1.0, 0.82, d) * (0.45 + 0.55 * smoothstep(0.55, 0.9, d))) * smoothstep(0.6, 1.4, vD) * smoothstep(7.0, 4.0, vD); gl_FragColor = vec4(vec3(0.85, 0.9, 1.0) * a * 0.16 * uAmt, 1.0); }'
    }));
    p.frustumCulled = false;
    p.renderOrder = 20;
    p.userData.keep = true;
    scene.add(p);
    X.bokeh = { p, seed, pos: geo.attributes.position };
  }
  function updateBokeh(dt, t, P) {
    const B = X.bokeh, amt = X.amt * (0.4 + 0.6 * G.U.uNight.value) * (G.Moon && G.Moon.on ? 0 : 1) * (P.inHouse(P.x, P.z) ? 0 : 1);
    B.p.material.uniforms.uAmt.value = amt;
    B.p.visible = amt > 0.01;
    if (!B.p.visible) return;
    // 在镜头周围 8 米的盒子里慢慢往下飘，掉出去就从上面回来
    for (let i = 0; i < B.seed.length; i++) {
      const s = B.seed[i];
      const x = ((s[0] * 8 + Math.sin(t * 0.3 + s[4]) * 0.6 + t * 0.15) % 8 + 8) % 8 - 4;
      const y = (((s[1] * 6 - t * (0.25 + s[3] * 0.15)) % 6) + 6) % 6 - 2.5;
      const z = ((s[2] * 8 + Math.cos(t * 0.27 + s[4]) * 0.6) % 8 + 8) % 8 - 4;
      B.pos.setXYZ(i, P.x + x, P.y + y, P.z + z);
    }
    B.pos.needsUpdate = true;
  }

  /* ================= 梦幻的圣诞树：满树的小灯、光晕、从星星垂下来的灯帘、往上飘的光点 ================= */
  const TREEFX = {};
  function buildTreeGlow(scene) {
    const T = X.TREE, tg = X.tree, gy = tg.position.y, P = v3(0, 0, 0), rnd = G.rng(77);
    // 再绕两圈暖白的细灯串（和彩灯错开）
    for (const [turns, off, cols, step, bulb] of [[9, 0.9, ['#fff1d6', '#ffe2b0'], 0.075, 0.014], [7.5, 2.4, ['#ffd27a', '#ffffff', '#ffb0c8'], 0.12, 0.018]]) {
      const lp = [];
      for (let i = 0; i <= 500; i++) {
        const k = i / 500, y = 1.0 + k * 3.55, a = k * PI * 2 * turns + off;
        let r = 0.1;
        for (const Ti of X.TIERS) if (y >= Ti.edge - 0.05 && y <= Ti.top) r = Math.max(r, 0.08 + ((Ti.top - y) / (Ti.top - Ti.edge)) * (Ti.R - 0.08));
        lp.push(v3(Math.cos(a) * (r * 0.97 + 0.02), y + 0.03 * Math.sin(a * 2), Math.sin(a) * (r * 0.97 + 0.02)));
      }
      H.lightString(lp, step, cols, tg, { bulb, glow: 0.17, wire: 0x16301c });
    }
    // 藏在树枝里面一闪一闪的小光点
    const fp = [], fc = [];
    const pal = [[1, 0.86, 0.6], [1, 0.95, 0.85], [1, 0.75, 0.5], [1, 0.7, 0.85], [0.8, 0.9, 1]];
    for (let i = 0; i < 420; i++) {
      const ti = Math.floor(rnd() * 8), a = rnd() * PI * 2;
      X.treePoint(Math.min(7, ti), 0.35 + rnd() * 0.6, a, P);
      fp.push(P.x * 0.96, P.y - 0.03, P.z * 0.96);
      const c = pal[i % pal.length];
      fc.push(c[0], c[1], c[2]);
    }
    tg.add(H.glowPts(fp, fc, 0.11));
    // 从星星垂到地上的灯帘（像一顶发光的帐篷）
    const top = X.TIERS[7].top + 0.05, strands = [];
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * PI * 2 + 0.3, pts = [];
      for (let k = 0; k <= 24; k++) {
        const t = k / 24, r = 0.12 + t * 2.15 + Math.sin(t * PI) * 0.35;
        pts.push(v3(Math.cos(a) * r, top - t * (top - 0.15) + Math.sin(t * PI) * 0.25, Math.sin(a) * r));
      }
      strands.push(pts);
    }
    H.lightString(strands, 0.16, ['#fff3dc', '#ffe0a8'], tg, { bulb: 0.016, glow: 0.18, wire: 0x2a2a22 });
    // 光晕和雪地上的暖光
    TREEFX.halo = G.glow(0xffcf8a, 9, 0);
    TREEFX.halo.position.set(T.x, gy + 2.4, T.z);
    TREEFX.halo2 = G.glow(0xffe8c0, 4.5, 0);
    TREEFX.halo2.position.set(T.x, gy + 3.2, T.z);
    scene.add(TREEFX.halo, TREEFX.halo2);
    H.parts.push({ obj: TREEFX.halo, delay: 0, pop: false }, { obj: TREEFX.halo2, delay: 0, pop: false });
    addPools(scene, [[T.x, gy, T.z, 8.5]], 0xffc070, 0.2);
    // 往上飘的金色光点
    const n = 70, sp = new Float32Array(n * 3), sc = [];
    TREEFX.sp = [];
    for (let i = 0; i < n; i++) {
      TREEFX.sp.push({ a: rnd() * PI * 2, r: 0.6 + rnd() * 1.9, y: rnd() * 6, v: 0.25 + rnd() * 0.35, w: (rnd() - 0.5) * 0.6 });
      sc.push(1, 0.85 + rnd() * 0.15, 0.55 + rnd() * 0.3);
    }
    TREEFX.spark = H.glowPts(Array.from(sp), sc, 0.13);
    TREEFX.spark.material.uniforms.uTw.value = 1.2;
    scene.add(TREEFX.spark);
    H.parts.push({ obj: TREEFX.spark, delay: 0.5, pop: false });
    TREEFX.base = v3(T.x, gy, T.z);
  }
  function updateTreeGlow(dt, t) {
    const n = G.U.uNight.value * X.amt;
    TREEFX.halo.material.opacity = 0.16 * n * (0.9 + 0.1 * Math.sin(t * 1.3));
    TREEFX.halo2.material.opacity = 0.2 * n * (0.85 + 0.15 * Math.sin(t * 1.9 + 1));
    const at = TREEFX.spark.geometry.attributes.position, b = TREEFX.base;
    TREEFX.sp.forEach((s, i) => {
      s.y += s.v * dt;
      if (s.y > 6.2) s.y = 0.3;
      s.a += s.w * dt;
      const r = s.r * (1 - s.y / 8);
      at.setXYZ(i, b.x + Math.cos(s.a) * r, b.y + s.y, b.z + Math.sin(s.a) * r);
    });
    at.needsUpdate = true;
  }

  /* ================= 草原上更多的小灯 ================= */
  function buildMoreLights(scene) {
    const g = new THREE.Group();
    scene.add(g);
    const warm = ['#ffd9a0', '#ffe9c4', '#ffcf8a'];
    // 1) 小路两边：插在雪里的小木桩，桩和桩之间垂着一串灯
    const sides = [[], []], stakes = [], pl = [];
    for (let z = 29.5; z >= 5.2; z -= 1.5) {
      const c = pathAt(z), side = v3(-c.dir.z, 0, c.dir.x);
      [-1, 1].forEach((sd, k) => {
        const x = c.x + side.x * sd * 1.05, zz = c.z + side.z * sd * 1.05, y = G.Field.height(x, zz) + 0.42;
        const pts = sides[k];
        if (pts.length) {
          const prev = pts[pts.length - 1];
          const sw = H.swag(prev, v3(x, y, zz), 0.09, 6);
          sw.shift();
          pts.push(...sw);
        } else pts.push(v3(x, y, zz));
        stakes.push([x, y, zz]);
        if (Math.round(z * 2) % 6 === 0) pl.push([x, y - 0.42, zz, 1.6]);
      });
    }
    H.lightString(sides, 0.14, warm, g, { bulb: 0.017, glow: 0.17, wire: 0x2a2a22 });
    const sm = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.02, 0.025, 0.5, 6), H.lam(0x4a3426, 0.05), stakes.length), m4 = new THREE.Matrix4();
    stakes.forEach((p, i) => sm.setMatrixAt(i, m4.makeTranslation(p[0], p[1] - 0.2, p[2])));
    g.add(sm);
    addPools(g, pl, 0xffc080, 0.22);
    // 2) 小屋屋檐到圣诞树：三串垂下来的灯
    const T = X.TREE, ty = G.Field.height(T.x, T.z);
    const ga = [];
    for (const [from, to, sag] of [[v3(3.7, 2.6, 3.28), v3(T.x - 0.35, ty + 3.6, T.z), 0.55], [v3(2.4, 2.6, 3.28), v3(T.x - 0.6, ty + 2.6, T.z - 0.2), 0.5], [v3(3.75, 2.6, 1.2), v3(T.x + 0.1, ty + 4.1, T.z - 0.2), 0.7]]) ga.push(H.swag(from, to, sag, 24));
    H.lightString(ga, 0.14, ['#fff1d6', '#ffd27a', '#ffb0c8'], g, { bulb: 0.018, glow: 0.2, wire: 0x2a2a22 });
    // 3) 附近光秃秃的树上：树干绕一圈灯，树冠里挂满小光点
    const fp = [], fc = [], trunks = [], rnd = G.rng(9);
    for (const t of G.Field.TREES) {
      if (Math.hypot(t.x - 2, t.z - 10) > 26) continue;
      const by = G.Field.height(t.x, t.z), s = t.s;
      const pine = t.type === 'pine', oak = t.type === 'oak';
      const cy = by + (oak ? 4.7 : 3.5) * s, cr = (oak ? 2.6 : 2.1) * s;
      const n = pine ? 110 : 190;
      for (let i = 0; i < n; i++) {
        let x, y, z;
        if (pine) {
          const h = rnd(), r = (1 - h) * 1.7 * s * (0.8 + rnd() * 0.25), a = rnd() * PI * 2;
          x = t.x + Math.cos(a) * r; y = by + (1.5 + h * 4.5) * s; z = t.z + Math.sin(a) * r;
        } else {
          const u = rnd() * 2 - 1, a = rnd() * PI * 2, rr = Math.sqrt(1 - u * u) * cr * (0.75 + rnd() * 0.3);
          x = t.x + Math.cos(a) * rr; y = cy + u * cr * 0.7; z = t.z + Math.sin(a) * rr;
        }
        fp.push(x, y, z);
        const c = rnd() < 0.8 ? [1, 0.88, 0.65] : [1, 0.75, 0.85];
        fc.push(c[0], c[1], c[2]);
      }
      if (!pine) {
        const sp = [];
        for (let i = 0; i <= 60; i++) {
          const k = i / 60, a = k * PI * 2 * 5;
          sp.push(v3(t.x + Math.cos(a) * 0.3 * s, by + 0.4 + k * 2.6 * s, t.z + Math.sin(a) * 0.3 * s));
        }
        trunks.push(sp);
      }
    }
    if (trunks.length) H.lightString(trunks, 0.13, warm, g, { bulb: 0.016, glow: 0.16 });
    g.add(H.glowPts(fp, fc, 0.13));
    H.parts.push({ obj: g, delay: 0.3, pop: false });
  }

  /* ================= 许愿牌：圣诞树旁边一个小木架，挂着空白的许愿卡 ================= */
  function buildWishStand(scene) {
    const T = X.TREE, x = T.x - 2.05, z = T.z + 1.55, y = G.Field.height(x, z);
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = -0.9; // 正面朝着小路
    scene.add(g);
    const { lam, mesh } = H;
    const wood = lam(0x7a4e30, 0.1), dark = lam(0x4a3020, 0.06);
    for (const sx of [-0.42, 0.42]) mesh(new THREE.BoxGeometry(0.07, 1.5, 0.07), wood, sx, 0.75, 0, g);
    mesh(new THREE.BoxGeometry(1.0, 0.06, 0.08), wood, 0, 1.15, 0, g);
    // 小屋檐，盖着雪
    for (const sd of [-1, 1]) {
      const r = mesh(new THREE.BoxGeometry(1.12, 0.03, 0.3), dark, 0, 1.58, sd * 0.12, g);
      r.rotation.x = sd * 0.55;
      const sn = mesh(new THREE.BoxGeometry(1.12, 0.03, 0.29), lam(0xf2f4fa, 0.15), 0, 1.605, sd * 0.125, g);
      sn.rotation.x = sd * 0.55;
    }
    // 牌子：许愿
    const sign = mesh(new THREE.PlaneGeometry(0.62, 0.22), G.lambert({ map: G.tex(G.canvas(256, 92, (c) => {
      c.fillStyle = '#7a1c22';
      c.fillRect(0, 0, 256, 92);
      c.strokeStyle = '#e8c25a';
      c.lineWidth = 5;
      c.strokeRect(6, 6, 244, 80);
      c.fillStyle = '#fbe9b8';
      c.font = '700 46px "Kaiti SC","STKaiti","KaiTi",serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText('许 愿', 128, 49);
    })), emissive: 0x3a2a1a }), 0, 1.33, 0.045, g);
    sign.renderOrder = 2;
    // 横杆上挂着一排写满愿望的小卡片（红绳、木牌）
    const cols = [0xfbf3e0, 0xffe3ea, 0xe6f2ff, 0xfff4c8];
    for (let i = 0; i < 7; i++) {
      const cx = -0.36 + i * 0.12, l = 0.05 + (i % 3) * 0.025;
      mesh(new THREE.CylinderGeometry(0.003, 0.003, l, 3), lam(0xc0252f, 0.2), cx, 1.12 - l / 2, 0.03, g);
      const tag = mesh(new THREE.BoxGeometry(0.07, 0.11, 0.006), lam(cols[i % 4], 0.25), cx, 1.12 - l - 0.055, 0.03, g);
      tag.rotation.z = (i % 2 ? 1 : -1) * 0.08;
    }
    // 旁边一个装着空白卡片和笔的小木盒
    mesh(new THREE.BoxGeometry(0.3, 0.14, 0.2), wood, 0, 0.07, 0.22, g);
    mesh(new THREE.BoxGeometry(0.22, 0.03, 0.14), lam(0xfbf3e0, 0.3), 0, 0.15, 0.22, g);
    const pen = mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.18, 6), lam(0xc0252f, 0.2), 0.05, 0.17, 0.25, g);
    pen.rotation.z = PI / 2.3;
    // 小灯
    const lp = [];
    for (let i = 0; i <= 12; i++) lp.push(v3(-0.5 + i / 12, 1.47 - Math.sin((i / 12) * PI) * 0.06, 0.2));
    H.lightString(lp, 0.08, ['#ffd9a0', '#ffe9c4'], g, { bulb: 0.014, glow: 0.14 });
    G.Colliders.circles.push({ x, z, r: 0.5 });
    const e = G.Tap.add(G.Tap.proxy(g, 0.6, 0, 1.0, 0), 6, () => G.UI.wish(), {
      hint: (v) => v.set(x, y + 1.95, z),
      hintDist: 12,
      enabled: () => X.amt > 0.5 && !(G.Moon && G.Moon.on)
    });
    e.prio = true;
    H.parts.push({ obj: g, delay: 0.8 });
  }

  /* ================= 组装和每帧 ================= */
  X.buildMore = function (scene) {
    H = X.h;
    buildTreeGlow(scene);
    buildMoreLights(scene);
    buildWishStand(scene);
    buildPath(scene);
    buildIcicles(scene);
    buildMistletoe(scene);
    buildBench(scene);
    buildAurora(scene);
    buildBokeh(scene);
  };
  // 圣诞节的夜色：地平线带一点玫瑰紫，天顶更深更蓝
  X.tint = function (S, k) {
    const n = G.Night.k * k;
    if (n <= 0) return;
    const mix = (a, b, t) => { for (let i = 0; i < 3; i++) a[i] += (b[i] - a[i]) * t; };
    mix(S.hor, [0.27, 0.2, 0.4], 0.55 * n);
    mix(S.zen, [0.035, 0.045, 0.15], 0.5 * n);
    mix(S.glow, [0.36, 0.26, 0.5], 0.5 * n);
  };
  X.updateMore = function (dt, t, P) {
    const night = G.U.uNight.value, a = X.amt;
    for (const p of pools) {
      p.mesh.visible = a > 0.01;
      p.mesh.material.opacity = p.base * a * (0.25 + 0.75 * night) * (0.9 + 0.1 * Math.sin(t * 7 + p.base * 10));
    }
    const au = X.aurora, amt = a * G.smooth(0.5, 1, night) * (G.Moon && G.Moon.on ? 0 : 1);
    au.mat.uniforms.uAmt.value = amt;
    au.g.visible = amt > 0.01;
    au.g.position.set(P.x, 0, P.z);
    updateMistletoe(dt, P);
    updateTreeGlow(dt, t);
    updateBokeh(dt, t, P);
    // 热可可冒热气（走近了才看得清）
    BENCH.steam = (BENCH.steam || 0) - dt;
    if (a > 0.5 && BENCH.steam <= 0 && Math.hypot(P.x - BENCH.steamAt.x, P.z - BENCH.steamAt.z) < 9) {
      BENCH.steam = 0.45;
      G.Things.emit('puff', BENCH.steamAt, 1, { spread: 0.08, velRand: 0.05, vel: v3(0.02, 0.18, 0), size: 0.35, life: 2 });
    }
  };
})();
