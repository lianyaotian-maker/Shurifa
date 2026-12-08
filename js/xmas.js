/* 草原小屋 · 圣诞节（只在 12 月 25 日出现；把日期条拨到这一天也能看到）
   屋前一棵挂满彩球、彩灯和金色珠链的圣诞树，顶上一颗金星，树下铺着红绒树裙、堆着礼物（其中一份是一封信）；
   小屋屋檐挂上暖白色的灯串，门上挂花环，窗台上点着北欧的七枝烛台；屋里挂松枝和圣诞袜，桌上一盘姜饼人；
   雪人戴上圣诞帽，鸡柳戴上驯鹿角；夜里一队驯鹿拉着雪橇从月亮前飞过；
   月亮上的玉兔围上红围巾，桂花树挂上小灯；这一天写的留言会变成发光的小球挂到圣诞树上 */
(function () {
  'use strict';
  const X = { on: false, amt: 0 };
  // 礼物里那封信的内容
  X.LETTER = '好好吃饭 好好睡觉 前路会明朗的';
  const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const PI = Math.PI;
  const TREE = (X.TREE = { x: 4.6, z: 7.6 });
  const KAI = '"Kaiti SC","STKaiti","KaiTi","Songti SC",serif';
  const parts = []; // { obj, delay } 出现时依次弹出来
  const lights = []; // 灯串：{ pts, n, offset }

  /* ---------- 小工具 ---------- */
  const lam = (c, e, extra) => G.lambert(Object.assign({ color: c, emissive: new THREE.Color(c).multiplyScalar(e || 0) }, extra || {}));
  const phong = (c, e, shin) => G.patch(new THREE.MeshPhongMaterial({ color: c, emissive: new THREE.Color(c).multiplyScalar(e || 0), specular: 0xffffff, shininess: shin || 60 }), null, 'xmas-phong');
  function mesh(geo, mat, x, y, z, parent) {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    if (parent) parent.add(m);
    return m;
  }
  // 粗细渐变的管子
  function tube(pts, r0, r1, rs, ts, closed) {
    const curve = new THREE.CatmullRomCurve3(pts, !!closed);
    const fr = curve.computeFrenetFrames(ts, !!closed);
    const pos = [], nor = [], idx = [];
    const P = new THREE.Vector3(), N = new THREE.Vector3();
    for (let i = 0; i <= ts; i++) {
      const t = i / ts;
      curve.getPointAt(closed ? t % 1 : t, P);
      const r = r0 + (r1 - r0) * t;
      for (let j = 0; j <= rs; j++) {
        const a = (j / rs) * PI * 2;
        N.copy(fr.normals[i]).multiplyScalar(Math.cos(a)).addScaledVector(fr.binormals[i], Math.sin(a));
        pos.push(P.x + N.x * r, P.y + N.y * r, P.z + N.z * r);
        nor.push(N.x, N.y, N.z);
      }
    }
    for (let i = 0; i < ts; i++) for (let j = 0; j < rs; j++) {
      const a = i * (rs + 1) + j, b = a + rs + 1;
      idx.push(a, a + 1, b, b, a + 1, b + 1);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setIndex(idx);
    return g;
  }
  // 一组会一闪一闪的小灯（发光点），cols 是每个灯的颜色
  function glowPts(pos, cols, size) {
    const g = new THREE.BufferGeometry(), n = pos.length / 3, ph = new Float32Array(n), ord = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      ph[i] = Math.random();
      ord[i] = i / Math.max(1, n - 1);
    }
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
    g.setAttribute('aPh', new THREE.BufferAttribute(ph, 1));
    g.setAttribute('aOrd', new THREE.BufferAttribute(ord, 1));
    const m = new THREE.ShaderMaterial({
      uniforms: { uTime: G.U.uTime, uPx: G.U.uPx, uNight: G.U.uNight, uOn: { value: 0 }, uSize: { value: size }, uTw: { value: 1 } },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexColors: true,
      vertexShader: [
        'attribute float aPh; attribute float aOrd; uniform float uTime; uniform float uPx; uniform float uNight; uniform float uOn; uniform float uSize; uniform float uTw;',
        'varying vec3 vC; varying float vA;',
        'void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); vC = color;',
        // 亮灯时沿着灯串一盏盏亮起来；夜里更亮；轻轻闪烁
        '  float on = smoothstep(aOrd * 0.85, aOrd * 0.85 + 0.15, uOn);',
        '  vA = on * (0.45 + 0.75 * uNight) * (1.0 - uTw * 0.35 * (0.5 + 0.5 * sin(uTime * (1.2 + aPh * 2.5) + aPh * 40.0)));',
        '  gl_PointSize = clamp(uSize * uPx / max(-mv.z, 0.2), 2.0, 64.0) * step(0.01, vA); gl_Position = projectionMatrix * mv; }'
      ].join('\n'),
      fragmentShader: 'varying vec3 vC; varying float vA; void main(){ float d2 = dot(gl_PointCoord - 0.5, gl_PointCoord - 0.5) * 4.0; vec3 c = vC * exp(-d2 * 5.0) * 0.75 + mix(vC, vec3(1.0), 0.6) * exp(-d2 * 40.0); gl_FragColor = vec4(c * vA, 1.0); }'
    });
    const p = new THREE.Points(g, m);
    p.frustumCulled = false;
    lights.push(m);
    return p;
  }
  // 两点之间垂下来的弧线（灯串、花环）
  function swag(a, b, sag, n) {
    const out = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      out.push(v3(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t - Math.sin(t * PI) * sag, a.z + (b.z - a.z) * t));
    }
    return out;
  }
  // 一串灯：沿着点列每隔 step 放一个灯泡（带灯座的小玻璃泡）+ 发光点 + 电线
  const BULB = new THREE.SphereGeometry(1, 10, 8), SOCK = new THREE.CylinderGeometry(1, 1, 1, 8);
  // path 可以是一条点列，也可以是好几条（合成一组，省绘制次数）
  function lightString(path, step, colors, parent, opts) {
    opts = opts || {};
    const paths = Array.isArray(path[0]) ? path : [path];
    const curves = paths.map((p) => new THREE.CatmullRomCurve3(p));
    const counts = curves.map((cv) => Math.max(2, Math.floor(cv.getLength() / step)));
    const n = counts.reduce((a, b) => a + b, 0);
    const pos = [], cols = [], P = v3(0, 0, 0), wires = [];
    const bulbs = new THREE.InstancedMesh(BULB, new THREE.MeshBasicMaterial({ color: 0xffffff }), n), socks = new THREE.InstancedMesh(SOCK, lam(0x1e3a22, 0.05), n);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = v3(1, 1, 1), c = new THREE.Color();
    const br = opts.bulb || 0.028;
    let k = 0;
    curves.forEach((curve, ci) => {
      for (let i = 0; i < counts[ci]; i++, k++) {
        curve.getPointAt((i + 0.5) / counts[ci], P);
        c.set(colors[k % colors.length]);
        pos.push(P.x, P.y - br * 1.2, P.z);
        cols.push(c.r, c.g, c.b);
        m4.compose(v3(P.x, P.y - br * 1.2, P.z), q, s.set(br * 0.8, br * 1.25, br * 0.8));
        bulbs.setMatrixAt(k, m4);
        bulbs.setColorAt(k, c.clone().lerp(new THREE.Color(1, 1, 1), 0.35));
        m4.compose(v3(P.x, P.y - br * 0.05, P.z), q, s.set(br * 0.55, br * 0.6, br * 0.55));
        socks.setMatrixAt(k, m4);
      }
      const sp = curve.getSpacedPoints(counts[ci] * 3);
      for (let i = 1; i < sp.length; i++) wires.push(sp[i - 1], sp[i]);
    });
    const wire = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(wires), new THREE.LineBasicMaterial({ color: opts.wire || 0x1a2a1c }));
    parent.add(bulbs, socks, wire);
    parent.add(glowPts(pos, cols, opts.glow || 0.2));
    return { bulbs };
  }

  /* ================= 圣诞树 ================= */
  // 第 i 层树枝：外缘半径、顶部和外缘的高度
  const TIERS = [];
  for (let i = 0; i < 8; i++) {
    const t = i / 7;
    TIERS.push({ R: 1.45 - t * 1.18, top: 1.05 + i * 0.42 + 0.62, edge: 0.92 + i * 0.42, nb: Math.round(17 - t * 9), ph: i * 1.7 });
  }
  // 树枝表面：中心高、外缘垂下来，每根枝条是一道棱，枝梢略往上翘
  function tierR(T, a) {
    return T.R * (1 + 0.07 * Math.sin(a * T.nb + T.ph) + 0.04 * Math.sin(a * 3.1 + T.ph * 2) + 0.03 * Math.sin(a * T.nb * 5 + T.ph));
  }
  function tierY(T, u, a) {
    const ridge = Math.pow(Math.abs(Math.cos((a * T.nb + T.ph) / 2)), 3);
    return T.top - (T.top - T.edge) * Math.pow(u, 1.3) + 0.06 * T.R * ridge * u + 0.05 * Math.pow(u, 6);
  }
  function tierPoint(T, u, a, out) {
    const r = 0.08 + u * (tierR(T, a) - 0.08);
    return out.set(Math.cos(a) * r, tierY(T, u, a), Math.sin(a) * r);
  }
  // 整棵树的外轮廓（某个高度上大约多宽）
  function envR(y) {
    let r = 0.1;
    for (const T of TIERS) if (y >= T.edge - 0.05 && y <= T.top) r = Math.max(r, 0.08 + (T.top - y) / (T.top - T.edge) * (T.R - 0.08));
    return r;
  }
  function buildTree(scene) {
    const g = new THREE.Group();
    const gy = G.Field.height(TREE.x, TREE.z) - 0.02;
    g.position.set(TREE.x, gy, TREE.z);
    scene.add(g);
    X.tree = g;
    const rnd = G.rng(1225);
    // 树干
    mesh(new THREE.CylinderGeometry(0.11, 0.17, 1.6, 12), lam(0x5a3a26, 0.05), 0, 0.75, 0, g);
    // 一层层的树枝（双面，顶上落着雪）
    const AS = 192, US = 9;
    const pos = [], col = [], idx = [];
    const P = v3(0, 0, 0);
    TIERS.forEach((T, ti) => {
      const base = pos.length / 3;
      for (let j = 0; j <= US; j++) {
        const u = j / US;
        for (let i = 0; i <= AS; i++) {
          const a = (i / AS) * PI * 2;
          tierPoint(T, u, a, P);
          pos.push(P.x, P.y, P.z);
          const ridge = Math.pow(Math.abs(Math.cos((a * T.nb + T.ph) / 2)), 3);
          const n = G.vnoise(Math.cos(a) * 3 + ti * 5, Math.sin(a) * 3 + u * 4);
          let k = 0.55 + 0.5 * u + 0.15 * ridge + 0.15 * (n - 0.5);
          let c = [0.1 * k, 0.24 * k, 0.15 * k];
          // 雪：落在枝条朝上的地方，靠外侧多一些
          const snow = G.smooth(0.74, 0.92, n * 0.6 + ridge * 0.35 + u * 0.15) * G.smooth(0.35, 0.7, u) * 0.85;
          c = c.map((v, q) => v + ([0.9, 0.92, 0.97][q] - v) * snow);
          col.push(c[0], c[1], c[2]);
        }
      }
      for (let j = 0; j < US; j++) for (let i = 0; i < AS; i++) {
        const a = base + j * (AS + 1) + i, b = a + AS + 1;
        idx.push(a, b, a + 1, a + 1, b, b + 1);
      }
    });
    const tg = new THREE.BufferGeometry();
    tg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    tg.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    tg.setIndex(idx);
    tg.computeVertexNormals();
    X.treeMat = G.lambert({ vertexColors: true, side: THREE.DoubleSide, emissive: 0x050a06 });
    mesh(tg, X.treeMat, 0, 0, 0, g);
    // 枝梢的针叶簇：让轮廓毛茸茸的
    const tuftG = new THREE.ConeGeometry(0.022, 0.17, 4).translate(0, 0.085, 0);
    const tufts = [], snowB = [];
    const q = new THREE.Quaternion(), m4 = new THREE.Matrix4(), dir = v3(0, 0, 0), up = v3(0, 1, 0);
    TIERS.forEach((T) => {
      for (let b = 0; b < T.nb; b++) {
        const a0 = ((b * 2 * PI) / T.nb) - T.ph / T.nb;
        for (let k = 0; k < 9; k++) {
          const a = a0 + (rnd() - 0.5) * (PI / T.nb) * 1.6, u = 0.82 + rnd() * 0.22;
          tierPoint(T, Math.min(u, 1), a, P);
          dir.set(Math.cos(a), -0.25 - rnd() * 0.25, Math.sin(a)).normalize();
          q.setFromUnitVectors(up, dir);
          tufts.push(m4.compose(P.clone(), q.clone(), v3(1, 0.7 + rnd() * 0.6, 1)).clone());
        }
        // 枝条上的一小团积雪
        if (rnd() < 0.35) {
          const a = a0 + (rnd() - 0.5) * 0.2, u = 0.55 + rnd() * 0.35;
          tierPoint(T, u, a, P);
          snowB.push(m4.compose(P.clone().add(v3(0, 0.025, 0)), new THREE.Quaternion().setFromAxisAngle(up, -a), v3(0.13 + rnd() * 0.08, 0.035, 0.08)).clone());
        }
      }
    });
    X.tuftMat = lam(0x1f3f27, 0.04);
    const tm = new THREE.InstancedMesh(tuftG, X.tuftMat, tufts.length);
    tufts.forEach((mm, i) => tm.setMatrixAt(i, mm));
    g.add(tm);
    const sm = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 6), lam(0xeef1f8, 0.08), snowB.length);
    snowB.forEach((mm, i) => sm.setMatrixAt(i, mm));
    g.add(sm);
    // 彩球：挂在枝条之间，红、金、银、深蓝
    const COLS = [0xc4202c, 0xd9a82e, 0xc8ccd6, 0x1f3f8a, 0xb01e3a, 0xe0b84a];
    const balls = [], caps = [];
    const n = 84;
    for (let i = 0; i < n; i++) {
      const ti = Math.floor(Math.pow(rnd(), 0.8) * 7.2), T = TIERS[Math.min(7, ti)];
      const a = rnd() * PI * 2;
      tierPoint(T, 1, a, P);
      const r = (0.05 + rnd() * 0.035) * (1 - ti * 0.05);
      P.x *= 1.02;
      P.z *= 1.02;
      P.y -= r + 0.03;
      balls.push([P.clone(), r, COLS[i % COLS.length]]);
    }
    X.ballMat = phong(0xffffff, 0.12, 90);
    const bm = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 16, 12), X.ballMat, n);
    const cm = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 1, 8), phong(0xd8b45a, 0.2, 60), n);
    balls.forEach(([p, r, c], i) => {
      bm.setMatrixAt(i, m4.compose(p, q.identity(), v3(r, r, r)));
      bm.setColorAt(i, new THREE.Color(c));
      cm.setMatrixAt(i, m4.compose(p.clone().add(v3(0, r * 1.02, 0)), q.identity(), v3(r * 0.3, r * 0.3, r * 0.3)));
      caps.push(p);
    });
    g.add(bm, cm);
    // 金色珠链：一圈圈绕下来，每一段微微下垂
    const bead = [];
    for (let i = 0; i <= 360; i++) {
      const s = i / 360, y = 0.95 + s * 3.0, a = s * PI * 2 * 4.5 + 1.2;
      const r = envR(y) * 1.02 + 0.03;
      bead.push(v3(Math.cos(a) * r, y - 0.07 * Math.abs(Math.sin(s * PI * 2 * 4.5 * 2.5)), Math.sin(a) * r));
    }
    mesh(tube(bead, 0.014, 0.01, 6, 720), phong(0xe8c25a, 0.25, 80), 0, 0, 0, g);
    // 彩灯：一圈圈螺旋往上
    const lp = [];
    for (let i = 0; i <= 300; i++) {
      const s = i / 300, y = 0.85 + s * 3.25, a = -s * PI * 2 * 6.5;
      const r = envR(y) * 1.03 + 0.04;
      lp.push(v3(Math.cos(a) * r, y + 0.04 * Math.sin(a * 3), Math.sin(a) * r));
    }
    X.treeLights = lightString(lp, 0.16, ['#ff4a3a', '#ffd25a', '#4aa8ff', '#5ad27a', '#ffffff', '#ff8ad0'], g, { bulb: 0.024, glow: 0.24 });
    // 顶上的金星（带斜面），后面一圈柔光和光芒
    const st = new THREE.Shape();
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * PI * 2 + PI / 2, r = i % 2 ? 0.11 : 0.27;
      st[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r);
    }
    const star = new THREE.Group();
    star.position.set(0, TIERS[7].top + 0.24, 0);
    g.add(star);
    mesh(new THREE.ExtrudeGeometry(st, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.035, bevelSize: 0.025, bevelSegments: 2 }).translate(0, 0, -0.025), phong(0xffcf4a, 0.55, 120), 0, 0, 0, star);
    mesh(new THREE.CylinderGeometry(0.03, 0.05, 0.22, 8), phong(0xd9a82e, 0.3), 0, -0.3, 0, star);
    const sg = G.glow(0xffd77a, 1.6, 0.7);
    star.add(sg);
    const rays = new THREE.Sprite(new THREE.SpriteMaterial({ map: G.tex(G.canvas(128, 128, (x, w) => {
      x.translate(w / 2, w / 2);
      for (let i = 0; i < 12; i++) {
        x.rotate(PI / 6);
        const gr = x.createLinearGradient(0, 0, 0, -60);
        gr.addColorStop(0, 'rgba(255,236,180,0.9)');
        gr.addColorStop(1, 'rgba(255,236,180,0)');
        x.fillStyle = gr;
        x.beginPath();
        x.moveTo(-(i % 2 ? 1.5 : 3), 0);
        x.lineTo(0, -(i % 2 ? 40 : 62));
        x.lineTo(i % 2 ? 1.5 : 3, 0);
        x.fill();
      }
    })), color: 0xffe6a8, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
    rays.scale.set(1.9, 1.9, 1);
    star.add(rays);
    X.star = { g: star, glow: sg, rays };
    // 红绒树裙：花边，外圈一道白色绒毛
    const skirt = new THREE.Shape();
    for (let i = 0; i <= 96; i++) {
      const a = (i / 96) * PI * 2, r = 1.85 + 0.08 * Math.cos(a * 12);
      skirt[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r);
    }
    const sk = mesh(new THREE.ShapeGeometry(skirt, 2).rotateX(-PI / 2), lam(0x9e1826, 0.06), 0, 0.03, 0, g);
    sk.renderOrder = 1;
    const trim = [];
    for (let i = 0; i < 96; i++) {
      const a = (i / 96) * PI * 2, r = 1.85 + 0.08 * Math.cos(a * 12);
      trim.push(v3(Math.cos(a) * r, 0.05, Math.sin(a) * r));
    }
    mesh(tube(trim, 0.045, 0.045, 7, 192, true), lam(0xf6f3ee, 0.15), 0, 0, 0, g);
    G.Colliders.circles.push({ x: TREE.x, z: TREE.z, r: 1.7 });
    // 点一下圣诞树：星星亮一下、冒一圈小星星
    G.Tap.add(G.Tap.proxy(g, 1.0, 0, 2.4, 0), 8, (h, x, y) => {
      X.star.flash = 1;
      G.Audio.sfx('magic', 0.6);
      G.Things.emit('star', v3(TREE.x, gy + 4.3, TREE.z), 14, { spread: 0.5, velRand: 0.8, vel: v3(0, 0.3, 0), size: 1.2 });
      G.UI.pop(TREE_LINES[X.treeLine++ % TREE_LINES.length], x, y);
      setTimeout(() => G.UI.wish(), 700); // 再打开许愿的小卡片
    }, { enabled: () => X.amt > 0.5 && !(G.Moon && G.Moon.on) });
    X.treeLine = 0;
    parts.push({ obj: g, delay: 0 });
    buildGifts(g, rnd);
    // 树枝表面上的一点（树自己的坐标），给 xmas2.js 挂小灯用
    X.treePoint = (ti, u, a, out) => tierPoint(TIERS[ti], u, a, out);
    X.TIERS = TIERS;
    X.wishAnchor = (seed, out) => {
      const r2 = G.rng(seed), ti = 1 + Math.floor(r2() * 5), T = TIERS[ti], a = r2() * PI * 2;
      tierPoint(T, 0.92, a, out);
      out.y -= 0.12;
      return out.applyMatrix4(g.matrixWorld);
    };
  }
  const TREE_LINES = ['圣诞快乐！许个愿吧', '对着圣诞树许个愿吧', '顶上的星星会听见你的愿望', '树下有一份写给你的礼物，也许个愿吧'];

  /* ---------- 树下的礼物 ---------- */
  const GIFT_LINES = ['一盒圣诞限定火鸡面（加辣版）', '给鸡柳的猫条，嘘', '一条和雪人同款的红围巾', '一罐会发光的萤火虫零食', '一张写着“明年也一起看雪”的小卡片'];
  function bow(parent, x, y, z, col, s) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.scale.setScalar(s);
    parent.add(g);
    const m = phong(col, 0.12, 50);
    for (const sx of [-1, 1]) {
      const loop = mesh(new THREE.TorusGeometry(0.06, 0.018, 8, 20), m, sx * 0.055, 0.035, 0, g);
      loop.rotation.set(0, sx * 0.35, sx * 0.5);
      loop.scale.set(1, 0.75, 0.55);
      const tail = mesh(new THREE.BoxGeometry(0.035, 0.012, 0.11), m, sx * 0.035, 0.006, 0.07, g);
      tail.rotation.set(0.2, sx * 0.5, 0);
    }
    mesh(new THREE.SphereGeometry(0.026, 10, 8), m, 0, 0.03, 0, g);
    return g;
  }
  function giftBox(parent, o) {
    const g = new THREE.Group();
    g.position.set(o.x, o.h / 2 + 0.035, o.z);
    g.rotation.y = o.ry;
    parent.add(g);
    const paper = o.tex ? G.lambert({ map: o.tex, emissive: 0x141414 }) : lam(o.c, 0.08);
    mesh(new THREE.BoxGeometry(o.w, o.h, o.d), paper, 0, 0, 0, g);
    mesh(new THREE.BoxGeometry(o.w + 0.02, o.h * 0.18, o.d + 0.02), paper, 0, o.h / 2 - o.h * 0.09 + 0.005, 0, g); // 盒盖
    const rib = phong(o.r, 0.12, 50);
    mesh(new THREE.BoxGeometry(o.w + 0.026, o.h + 0.012, o.d * 0.14), rib, 0, 0.003, 0, g);
    mesh(new THREE.BoxGeometry(o.w * 0.14, o.h + 0.014, o.d + 0.026), rib, 0, 0.004, 0, g);
    bow(g, 0, o.h / 2 + 0.008, 0, o.r, Math.min(o.w, o.d) * 2.6);
    return g;
  }
  function stripes(a, b, rep) {
    const t = G.tex(G.canvas(64, 64, (x) => {
      x.fillStyle = a;
      x.fillRect(0, 0, 64, 64);
      x.fillStyle = b;
      for (let i = -64; i < 64; i += 16) {
        x.beginPath();
        x.moveTo(i, 64);
        x.lineTo(i + 8, 64);
        x.lineTo(i + 72, 0);
        x.lineTo(i + 64, 0);
        x.fill();
      }
    }), true);
    if (rep) t.repeat.set(rep, rep);
    return t;
  }
  function dots(a, b, rep) {
    const t = G.tex(G.canvas(64, 64, (x) => {
      x.fillStyle = a;
      x.fillRect(0, 0, 64, 64);
      x.fillStyle = b;
      for (const [px, py] of [[16, 16], [48, 48], [48, 16], [16, 48]]) {
        x.beginPath();
        x.arc(px, py, 5, 0, PI * 2);
        x.fill();
      }
    }), true);
    if (rep) t.repeat.set(rep, rep);
    return t;
  }
  function buildGifts(g, rnd) {
    const list = [
      { x: 0.75, z: 1.1, w: 0.42, h: 0.3, d: 0.34, ry: 0.4, c: 0xb81e2c, r: 0xf2d06a },
      { x: -0.75, z: 1.05, w: 0.3, h: 0.36, d: 0.3, ry: -0.3, tex: stripes('#f4efe6', '#c42230', 3), r: 0x2c6a3a },
      { x: 1.2, z: 0.45, w: 0.26, h: 0.2, d: 0.26, ry: 0.9, c: 0x2c5a8e, r: 0xe8e2d6 },
      { x: -1.2, z: 0.4, w: 0.36, h: 0.24, d: 0.28, ry: 0.2, tex: dots('#2d6a44', '#f4efe6', 3), r: 0xc42230 },
      { x: 0.45, z: 1.5, w: 0.22, h: 0.17, d: 0.22, ry: 0.6, c: 0xd9a82e, r: 0x9e1826 }
    ];
    list.forEach((o, i) => {
      const b = giftBox(g, o);
      G.Tap.add(G.Tap.proxy(b, Math.max(o.w, o.h) * 0.75, 0, 0, 0), 5, (h, x, y) => {
        G.Audio.sfx('crinkle');
        G.Things.emit('heart', b.getWorldPosition(v3(0, 0, 0)).add(v3(0, 0.3, 0)), 3, { spread: 0.2, velRand: 0.3, vel: v3(0, 0.3, 0) });
        G.UI.pop(GIFT_LINES[i], x, y);
      }, { enabled: () => X.amt > 0.5 && !(G.Moon && G.Moon.on) }).prio = true;
    });
    // 最前面那份：奶白色的盒子、酒红丝带，丝带下面别着一封信
    const o = { x: -0.05, z: 1.45, w: 0.5, h: 0.36, d: 0.4, ry: -0.15, c: 0xf3ede0, r: 0x8e1424 };
    const gb = giftBox(g, o);
    const env = new THREE.Group();
    env.position.set(0.02, 0.02, o.d / 2 + 0.012);
    env.rotation.set(-0.05, 0, 0.08);
    gb.add(env);
    mesh(new THREE.BoxGeometry(0.26, 0.17, 0.006), lam(0xfbf6ea, 0.2), 0, 0, 0, env);
    const flap = mesh(new THREE.ConeGeometry(0.108, 0.07, 4, 1), lam(0xf1e8d4, 0.15), 0, 0.03, 0.004, env);
    flap.rotation.set(PI / 2, PI / 4, 0);
    flap.scale.set(1.2, 0.05, 0.8);
    mesh(new THREE.CylinderGeometry(0.022, 0.024, 0.008, 18).rotateX(PI / 2), lam(0xa61c2a, 0.25), 0, 0.0, 0.008, env);
    // 小吊牌
    const tag = mesh(new THREE.PlaneGeometry(0.12, 0.07), G.lambert({ map: G.tex(G.canvas(128, 72, (x) => {
      x.fillStyle = '#f7efdc';
      x.fillRect(0, 0, 128, 72);
      x.fillStyle = '#8e1424';
      x.font = '600 30px ' + KAI;
      x.textAlign = 'center';
      x.textBaseline = 'middle';
      x.fillText('给你', 64, 38);
    })), emissive: 0x1a1612, side: THREE.DoubleSide }), 0.2, o.h / 2 + 0.03, o.d / 2 + 0.03, gb);
    tag.rotation.set(-0.3, 0.3, 0.2);
    const e = G.Tap.add(G.Tap.proxy(gb, 0.36, 0, 0, 0.1), 5, () => {
      G.Audio.sfx('paper');
      G.Audio.sfx('magic', 0.5);
      G.Things.emit('star', gb.getWorldPosition(v3(0, 0, 0)).add(v3(0, 0.35, 0)), 16, { spread: 0.3, velRand: 0.7, vel: v3(0, 0.6, 0), size: 1.1 });
      G.UI.letter(X.LETTER);
    }, { hint: () => gb.getWorldPosition(v3(0, 0, 0)).add(v3(0, 0.55, 0)), hintDist: 10, enabled: () => X.amt > 0.5 && !(G.Moon && G.Moon.on) });
    e.prio = true;
    // 提示用的星星位置要是一个函数：things.js 支持 hint(v) 形式
    e.hint = (v) => gb.getWorldPosition(v).add(v3(0, 0.55, 0));
  }

  /* ================= 小屋：屋檐灯串、门上花环、窗台烛台 ================= */
  function buildHouse(scene) {
    const H = G.House, g = new THREE.Group();
    scene.add(g);
    const warm = ['#ffd9a0', '#ffe6c0', '#ffcf8a'];
    // 前后屋檐：每隔 1 米一个挂钩，中间垂下来
    for (const sz of [1, -1]) {
      const pts = [];
      for (let i = 0; i < 8; i++) {
        const a = v3(-4 + i, 2.6, sz * 3.24), b = v3(-3 + i, 2.6, sz * 3.24);
        const s = swag(a, b, 0.09, 8);
        if (i) s.shift();
        pts.push(...s);
      }
      lightString(pts, 0.2, warm, g, { bulb: 0.026, glow: 0.22 });
    }
    // 左边山墙的屋脊线
    const rake = [];
    for (let i = 0; i <= 24; i++) {
      const z = 3.22 - (i / 24) * 6.44;
      rake.push(v3(-4.03, 4.93 - Math.abs(z) * 0.643 + 0.03, z));
    }
    lightString(rake, 0.22, warm, g, { bulb: 0.024, glow: 0.2 });
    // 门框一圈
    const FY = H.FY, door = [];
    const dz = 2.93;
    for (let i = 0; i <= 10; i++) door.push(v3(-0.66, FY + 0.15 + i * 0.215, dz));
    for (let i = 1; i <= 8; i++) door.push(v3(-0.66 + i * 0.165, FY + 2.3 + Math.sin((i / 8) * PI) * 0.06, dz));
    for (let i = 1; i <= 10; i++) door.push(v3(0.66, FY + 2.3 - i * 0.215, dz));
    lightString(door, 0.16, warm, g, { bulb: 0.022, glow: 0.18 });
    // 花环挂在门左边的墙上（门走近会自动打开，挂在门上反而看不到）
    wreath(g, -1.05, FY + 1.55, 2.84);
    // 前窗窗台上的北欧七枝烛台（从外面透过玻璃能看到）
    for (const mx of [-2.15, 2.15]) candleArch(g, mx, FY + 0.95, 2.6);
    parts.push({ obj: g, delay: 0.6 });
  }
  function wreath(parent, x, y, z) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    parent.add(g);
    const rnd = G.rng(77);
    const tuftG = new THREE.ConeGeometry(0.025, 0.12, 5).translate(0, 0.06, 0), n = 150;
    const tm = new THREE.InstancedMesh(tuftG, lam(0x23472c, 0.05), n), m4 = new THREE.Matrix4(), q = new THREE.Quaternion();
    for (let i = 0; i < n; i++) {
      const a = (i / n) * PI * 2 * 3 + rnd(), rr = 0.2 + (rnd() - 0.5) * 0.06;
      const p = v3(Math.cos(a) * rr, Math.sin(a) * rr, (rnd() - 0.5) * 0.05);
      const dir = v3(-Math.sin(a), Math.cos(a), 0).multiplyScalar(0.6).add(v3(Math.cos(a), Math.sin(a), 0.6).multiplyScalar(rnd())).normalize();
      tm.setMatrixAt(i, m4.compose(p, q.setFromUnitVectors(v3(0, 1, 0), dir), v3(1, 0.7 + rnd() * 0.6, 1)));
    }
    g.add(tm);
    mesh(new THREE.TorusGeometry(0.2, 0.045, 8, 32), lam(0x1a3620, 0.03), 0, 0, -0.01, g);
    // 红果子和小松果
    const berry = phong(0xc81e28, 0.15, 90);
    for (let c = 0; c < 6; c++) {
      const a = (c / 6) * PI * 2 + 0.5;
      for (let k = 0; k < 3; k++) mesh(new THREE.SphereGeometry(0.018, 8, 6), berry, Math.cos(a) * 0.2 + (rnd() - 0.5) * 0.04, Math.sin(a) * 0.2 + (rnd() - 0.5) * 0.04, 0.05, g);
    }
    for (const a of [0.9, 2.4, 4.0]) {
      const cone = mesh(new THREE.ConeGeometry(0.03, 0.08, 7), lam(0x6a4428, 0.05), Math.cos(a) * 0.21, Math.sin(a) * 0.21, 0.04, g);
      cone.rotation.set(PI / 2, 0, a);
    }
    // 下面一个丝绒红蝴蝶结
    const b = bow(g, 0, -0.2, 0.05, 0xb01826, 1.6);
    b.rotation.x = PI / 2;
    const tl = phong(0xb01826, 0.12, 50);
    for (const sx of [-1, 1]) {
      const tail = mesh(new THREE.BoxGeometry(0.045, 0.16, 0.01), tl, sx * 0.04, -0.3, 0.05, g);
      tail.rotation.z = sx * 0.25;
    }
  }
  function candleArch(parent, x, y, z) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    parent.add(g);
    const wood = lam(0x8a5a36, 0.15), white = lam(0xf6f2ea, 0.3);
    // 阶梯形的木架：中间最高
    const steps = [0.0, 0.05, 0.1, 0.15, 0.1, 0.05, 0.0];
    const sh = new THREE.Shape();
    sh.moveTo(-0.42, 0);
    steps.forEach((h, i) => {
      const x0 = -0.42 + i * 0.12;
      sh.lineTo(x0, 0.06 + h);
      sh.lineTo(x0 + 0.12, 0.06 + h);
    });
    sh.lineTo(0.42, 0);
    sh.lineTo(-0.42, 0);
    mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.05, bevelEnabled: false }), wood, 0, 0, -0.025, g);
    const pos = [], cols = [];
    steps.forEach((h, i) => {
      const cx = -0.36 + i * 0.12, cy = 0.06 + h;
      mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.1, 10), white, cx, cy + 0.05, 0, g);
      mesh(new THREE.SphereGeometry(0.016, 8, 6).scale(1, 1.6, 1), new THREE.MeshBasicMaterial({ color: 0xffd9a0 }), cx, cy + 0.12, 0, g);
      pos.push(x + cx, y + cy + 0.12, z);
      cols.push(1, 0.8, 0.5);
    });
    parent.add(glowPts(pos, cols, 0.25));
  }

  /* ================= 屋里：松枝花环、圣诞袜、一盘姜饼人 ================= */
  function buildInterior(scene) {
    const SH = G.SH, FY = G.House.FY, g = new THREE.Group();
    scene.add(g);
    const pine = SH.room(0x2a5233, null), red = SH.room(0xb5202c, null, {}), fur = SH.room(0xf7f3ea, null);
    const rnd = G.rng(5);
    // 后墙货架顶上一条松枝，挂着暖色小灯
    const pts = [];
    for (let i = 0; i < 6; i++) {
      const s = swag(v3(-3.3 + i * 1.1, FY + 2.32, -2.17), v3(-2.2 + i * 1.1, FY + 2.32, -2.17), 0.2, 10);
      if (i) s.shift();
      pts.push(...s);
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    const n = 260, tg = new THREE.ConeGeometry(0.03, 0.13, 5).translate(0, 0.065, 0);
    const tm = new THREE.InstancedMesh(tg, pine, n), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), P = v3(0, 0, 0);
    for (let i = 0; i < n; i++) {
      curve.getPointAt(i / n, P);
      const dir = v3(rnd() - 0.5, rnd() - 0.3, rnd() * 0.8).normalize();
      tm.setMatrixAt(i, m4.compose(P.clone().add(v3(0, 0, (rnd() - 0.5) * 0.04)), q.setFromUnitVectors(v3(0, 1, 0), dir).clone(), v3(1, 0.8 + rnd() * 0.5, 1)));
    }
    g.add(tm);
    mesh(tube(pts, 0.035, 0.035, 6, 200), pine, 0, 0, 0, g);
    lightString(pts.map((p) => p.clone().add(v3(0, 0.02, 0.05))), 0.22, ['#ffd9a0', '#ffcf8a'], g, { bulb: 0.02, glow: 0.16 });
    // 挂钩处挂着圣诞袜：红色、条纹、绿色，白色绒毛袜口
    const sock = new THREE.Shape();
    sock.moveTo(-0.07, 0);
    sock.lineTo(0.07, 0);
    sock.lineTo(0.07, -0.26);
    sock.quadraticCurveTo(0.08, -0.32, 0.15, -0.33);
    sock.quadraticCurveTo(0.2, -0.34, 0.2, -0.39);
    sock.quadraticCurveTo(0.2, -0.43, 0.13, -0.43);
    sock.lineTo(-0.02, -0.43);
    sock.quadraticCurveTo(-0.08, -0.43, -0.08, -0.36);
    sock.lineTo(-0.07, 0);
    const sockG = new THREE.ExtrudeGeometry(sock, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.012, bevelSegments: 2 });
    {
      const uv = sockG.attributes.uv;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 6, uv.getY(i) * 6); // 条纹密一点
    }
    const kt = (a, b) => SH.room(0xffffff, stripes(a, b));
    const knits = [red, kt('#b5202c', '#f4efe6'), SH.room(0x2a6a44, null), red, kt('#2a6a44', '#f4efe6')];
    for (let i = 0; i < 5; i++) {
      const hx = -2.2 + i * 1.1, hy = FY + 2.32;
      const s = new THREE.Group();
      s.position.set(hx, hy - 0.06, -2.13);
      s.rotation.z = (rnd() - 0.5) * 0.12;
      g.add(s);
      const m = new THREE.Mesh(sockG, knits[i]);
      m.position.y = -0.06;
      s.add(m);
      mesh(new THREE.BoxGeometry(0.17, 0.07, 0.085), fur, 0, -0.04, 0.025, s);
      mesh(new THREE.TorusGeometry(0.025, 0.006, 6, 12), fur, -0.05, 0.02, 0.025, s);
    }
    // 桌上一盘姜饼人（蛋糕的位置）
    const T = { x: 2.35, z: 0.95 }, TY = FY + 0.74;
    const plate = new THREE.Group();
    plate.position.set(T.x + 0.05, TY + 0.012, T.z - 0.2);
    g.add(plate);
    mesh(new THREE.LatheGeometry([[0, 0], [0.13, 0], [0.17, 0.015], [0.18, 0.025], [0.165, 0.025], [0.12, 0.008], [0, 0.008]].map((p) => new THREE.Vector2(p[0], p[1])), 28), SH.room(0xf6f2ea, null), 0, 0, 0, plate);
    const gm = new THREE.Shape();
    gm.absarc(0, 0.075, 0.03, 0, PI * 2, false);
    const man = new THREE.Shape();
    man.moveTo(-0.025, 0.045);
    man.lineTo(-0.07, 0.03);
    man.quadraticCurveTo(-0.08, 0.012, -0.06, 0.008);
    man.lineTo(-0.024, 0.012);
    man.lineTo(-0.045, -0.06);
    man.quadraticCurveTo(-0.04, -0.078, -0.02, -0.07);
    man.lineTo(0, -0.03);
    man.lineTo(0.02, -0.07);
    man.quadraticCurveTo(0.04, -0.078, 0.045, -0.06);
    man.lineTo(0.024, 0.012);
    man.lineTo(0.06, 0.008);
    man.quadraticCurveTo(0.08, 0.012, 0.07, 0.03);
    man.lineTo(0.025, 0.045);
    man.lineTo(-0.025, 0.045);
    const icing = G.tex(G.canvas(128, 128, (x) => {
      x.fillStyle = '#9a5526';
      x.fillRect(0, 0, 128, 128);
      x.strokeStyle = '#fffaf2';
      x.fillStyle = '#fffaf2';
      x.lineWidth = 5;
      x.lineCap = 'round';
      // 坐标：形状的 x、y（-0.08..0.08）映射到贴图 0..128
      const X0 = (v) => (v / 0.16 + 0.5) * 128, Y0 = (v) => (0.5 - v / 0.16) * 128;
      x.beginPath();
      x.arc(X0(-0.011), Y0(0.082), 4.5, 0, PI * 2);
      x.fill();
      x.beginPath();
      x.arc(X0(0.011), Y0(0.082), 4.5, 0, PI * 2);
      x.fill();
      x.beginPath();
      x.arc(X0(0), Y0(0.07), 9, 0.2 * PI, 0.8 * PI);
      x.stroke();
      for (const by of [0.025, 0.0, -0.025]) {
        x.beginPath();
        x.arc(X0(0), Y0(by), 5.5, 0, PI * 2);
        x.fillStyle = '#d8323c';
        x.fill();
      }
      x.strokeStyle = '#fff8ee';
      for (const sx of [-1, 1]) {
        x.beginPath();
        x.moveTo(X0(sx * 0.05), Y0(0.03));
        x.quadraticCurveTo(X0(sx * 0.058), Y0(0.018), X0(sx * 0.05), Y0(0.012));
        x.stroke();
        x.beginPath();
        x.moveTo(X0(sx * 0.03), Y0(-0.058));
        x.quadraticCurveTo(X0(sx * 0.04), Y0(-0.062), X0(sx * 0.038), Y0(-0.05));
        x.stroke();
      }
    }));
    const cookieM = [SH.room(0xffffff, icing), SH.room(0x8a4a20, null)];
    const shapeAll = [man, gm];
    const cookieG = new THREE.ExtrudeGeometry(shapeAll, { depth: 0.012, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 1 });
    // 屋里的材质不认贴图的缩放：直接把形状坐标换算成 0..1 的贴图坐标
    {
      const pp = cookieG.attributes.position, uv = cookieG.attributes.uv;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, pp.getX(i) / 0.16 + 0.5, pp.getY(i) / 0.16 + 0.5);
    }
    // 四个姜饼人头朝外摆成一圈，中间再叠一个斜靠着
    for (let i = 0; i < 5; i++) {
      const c = new THREE.Mesh(cookieG, cookieM);
      c.scale.setScalar(0.72);
      if (i < 4) {
        const a = (i / 4) * PI * 2 + PI / 4;
        c.rotation.set(-PI / 2, 0, a - PI / 2, 'YXZ');
        c.rotation.order = 'YXZ';
        c.rotation.set(-PI / 2, -a + PI / 2, 0);
        c.position.set(Math.cos(a) * 0.07, 0.012, -Math.sin(a) * 0.07);
      } else {
        c.rotation.order = 'YXZ';
        c.rotation.set(-PI / 2 + 0.35, 0.4, 0);
        c.position.set(0, 0.035, 0);
      }
      plate.add(c);
    }
    parts.push({ obj: g, delay: 0.3 });
  }

  /* ================= 雪人戴圣诞帽 ================= */
  function buildSnowmanHat() {
    const S = G.Things.snowman;
    if (!S || !S.g) return;
    const hat = new THREE.Group();
    hat.position.set(0, 1.5, 0);
    S.g.add(hat);
    // 软软的帽身：往一边垂下来
    const pts = [v3(0, 0.02, 0), v3(0, 0.16, -0.01), v3(0.04, 0.29, -0.03), v3(0.14, 0.34, -0.05), v3(0.22, 0.28, -0.06)];
    const curve = new THREE.CatmullRomCurve3(pts), pos = [], idx = [], rs = 16, ts = 24;
    const fr = curve.computeFrenetFrames(ts, false), P = v3(0, 0, 0), N = v3(0, 0, 0);
    for (let i = 0; i <= ts; i++) {
      const t = i / ts, r = 0.19 * Math.pow(1 - t, 0.9) + 0.012;
      curve.getPointAt(t, P);
      for (let j = 0; j <= rs; j++) {
        const a = (j / rs) * PI * 2;
        N.copy(fr.normals[i]).multiplyScalar(Math.cos(a)).addScaledVector(fr.binormals[i], Math.sin(a));
        pos.push(P.x + N.x * r, P.y + N.y * r, P.z + N.z * r);
      }
    }
    for (let i = 0; i < ts; i++) for (let j = 0; j < rs; j++) {
      const a = i * (rs + 1) + j, b = a + rs + 1;
      idx.push(a, a + 1, b, b, a + 1, b + 1);
    }
    const hg = new THREE.BufferGeometry();
    hg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    hg.setIndex(idx);
    hg.computeVertexNormals();
    mesh(hg, lam(0xc41c2a, 0.12, { side: THREE.DoubleSide }), 0, 0, 0, hat);
    // 毛茸茸的白边和绒球（表面带一点起伏）
    const brim = new THREE.TorusGeometry(0.19, 0.045, 10, 36), bp = brim.attributes.position;
    for (let i = 0; i < bp.count; i++) {
      const x = bp.getX(i), y = bp.getY(i), z = bp.getZ(i), k = 1 + 0.12 * (G.vnoise(x * 30, y * 30 + z * 30) - 0.5);
      bp.setXYZ(i, x * (1 + (k - 1) * 0.2), y * (1 + (k - 1) * 0.2), z * k);
    }
    brim.computeVertexNormals();
    const furM = lam(0xf8f6f2, 0.18);
    mesh(brim, furM, 0, 0.03, 0, hat).rotation.x = PI / 2;
    const pom = new THREE.IcosahedronGeometry(0.055, 2), pp = pom.attributes.position;
    for (let i = 0; i < pp.count; i++) {
      const v = v3(pp.getX(i), pp.getY(i), pp.getZ(i)), k = 1 + 0.18 * (G.vnoise(v.x * 60, v.y * 60 + v.z * 40) - 0.5);
      pp.setXYZ(i, v.x * k, v.y * k, v.z * k);
    }
    pom.computeVertexNormals();
    mesh(pom, furM, 0.235, 0.25, -0.06, hat);
    hat.visible = false;
    X.snowHat = hat;
  }

  /* ================= 月亮上：玉兔的红围巾、桂花树上的小灯 ================= */
  function buildMoon() {
    const M = G.Moon;
    if (!M || !M.rabbit) return;
    const R = M.rabbit, sc = new THREE.Group();
    sc.position.set(0, 0.45, 0.07);
    R.g.add(sc);
    const red = lam(0xc41c2a, 0.3);
    const ring = mesh(new THREE.TorusGeometry(0.135, 0.04, 10, 26), red, 0, 0, 0, sc);
    ring.rotation.x = PI / 2 - 0.25;
    ring.scale.set(1, 0.95, 1);
    // 前面垂下两条，末端一排白色流苏
    const white = lam(0xf8f6f2, 0.3);
    for (const [x, rz, l] of [[0.05, -0.18, 0.2], [0.1, -0.42, 0.15]]) {
      const t = new THREE.Group();
      t.position.set(x, -0.02, 0.13);
      t.rotation.z = rz;
      sc.add(t);
      mesh(new THREE.BoxGeometry(0.06, l, 0.022), red, 0, -l / 2, 0, t);
      for (let i = 0; i < 4; i++) mesh(new THREE.BoxGeometry(0.008, 0.035, 0.008), white, -0.022 + i * 0.015, -l - 0.015, 0, t);
    }
    sc.visible = false;
    X.rabbitScarf = sc;
    // 桂花树的小灯
    const C = M.C, ox = C.x - 7.5, oz = C.z - 2.5, pos = [], cols = [], r = G.rng(8);
    for (let i = 0; i < 160; i++) {
      const u = r() * 1.3 - 0.3, a = r() * PI * 2, rr = Math.sqrt(Math.max(0, 1 - u * u));
      pos.push(ox + Math.cos(a) * rr * 2.15, 4.0 + u * 1.3, oz + Math.sin(a) * rr * 2.15);
      const c = new THREE.Color(['#ffd9a0', '#ffe6b0', '#ffc070'][i % 3]);
      cols.push(c.r, c.g, c.b);
    }
    const p = glowPts(pos, cols, 0.32);
    M.group.add(p);
    M.layer(p);
    p.visible = false;
    X.moonLights = p;
  }

  /* ================= 夜空里飞过月亮的驯鹿雪橇（剪影） ================= */
  function reindeer(mat) {
    const g = new THREE.Group();
    const body = mesh(new THREE.SphereGeometry(0.5, 12, 8), mat, 0, 0, 0, g);
    body.scale.set(0.55, 0.5, 1.25);
    const neck = mesh(new THREE.CylinderGeometry(0.14, 0.2, 0.7, 8), mat, 0, 0.35, 0.55, g);
    neck.rotation.x = 0.7;
    const head = new THREE.Group();
    head.position.set(0, 0.62, 0.85);
    g.add(head);
    const hm = mesh(new THREE.SphereGeometry(0.2, 10, 8), mat, 0, 0, 0, head);
    hm.scale.set(0.8, 0.8, 1.4);
    for (const sx of [-1, 1]) {
      const ant = [v3(sx * 0.08, 0.12, -0.05), v3(sx * 0.22, 0.4, -0.1), v3(sx * 0.3, 0.62, -0.05), v3(sx * 0.42, 0.78, 0.05)];
      head.add(new THREE.Mesh(tube(ant, 0.03, 0.015, 5, 10), mat));
      head.add(new THREE.Mesh(tube([v3(sx * 0.2, 0.36, -0.1), v3(sx * 0.12, 0.55, 0.05), v3(sx * 0.1, 0.66, 0.12)], 0.02, 0.01, 5, 6), mat));
      head.add(new THREE.Mesh(tube([v3(sx * 0.29, 0.6, -0.05), v3(sx * 0.2, 0.76, 0.0)], 0.018, 0.008, 5, 4), mat));
    }
    const legs = [];
    for (const [x, z] of [[-0.18, 0.4], [0.18, 0.4], [-0.18, -0.45], [0.18, -0.45]]) {
      const l = new THREE.Group();
      l.position.set(x, -0.15, z);
      g.add(l);
      mesh(new THREE.CylinderGeometry(0.06, 0.04, 0.8, 6), mat, 0, -0.4, 0, l);
      legs.push(l);
    }
    const tail = mesh(new THREE.SphereGeometry(0.1, 6, 5), mat, 0, 0.12, -0.62, g);
    tail.scale.set(0.6, 1, 0.6);
    return { g, legs, head };
  }
  function buildSleigh(scene) {
    const mat = new THREE.MeshBasicMaterial({ color: 0x0c0a18, fog: false });
    const g = new THREE.Group();
    g.visible = false;
    scene.add(g);
    const deer = [];
    for (let i = 0; i < 8; i++) {
      const r = reindeer(mat), row = Math.floor(i / 2);
      r.g.position.set((i % 2 ? 0.55 : -0.55), Math.sin(row) * 0.1, 3.4 + row * 2.2);
      r.ph = row * 0.7 + (i % 2) * 0.3;
      g.add(r.g);
      deer.push(r);
    }
    // 雪橇：弯弯的底橇、车身、坐着的人和鼓鼓的礼物袋
    const runner = [v3(0, -0.55, -1.3), v3(0, -0.62, 0), v3(0, -0.55, 1.1), v3(0, -0.2, 1.45), v3(0, 0.1, 1.3)];
    for (const sx of [-0.55, 0.55]) g.add(new THREE.Mesh(tube(runner.map((p) => p.clone().add(v3(sx, 0, 0))), 0.05, 0.05, 5, 16), mat));
    const shell = mesh(new THREE.BoxGeometry(1.3, 0.75, 2.2), mat, 0, -0.05, 0, g);
    shell.scale.set(1, 1, 1);
    const back = mesh(new THREE.SphereGeometry(0.75, 10, 8), mat, 0, 0.35, -0.85, g);
    back.scale.set(0.9, 0.9, 0.4);
    const santa = mesh(new THREE.SphereGeometry(0.42, 10, 8), mat, 0, 0.6, 0.1, g);
    santa.scale.set(1, 1.15, 0.9);
    mesh(new THREE.SphereGeometry(0.22, 10, 8), mat, 0, 1.15, 0.2, g);
    const hat = mesh(new THREE.ConeGeometry(0.2, 0.5, 8), mat, 0.05, 1.45, 0.15, g);
    hat.rotation.z = -0.5;
    mesh(new THREE.SphereGeometry(0.5, 10, 8), mat, 0, 0.6, -0.7, g).scale.set(1, 1.1, 0.9);
    // 缰绳
    const reins = [];
    for (const sx of [-0.4, 0.4]) reins.push(v3(sx * 0.5, 0.5, 0.4), v3(sx, 0.1, 9.6));
    g.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(reins), new THREE.LineBasicMaterial({ color: 0x0c0a18, fog: false })));
    g.scale.setScalar(2.4);
    // 后面拖着一条金色的星尘
    const tn = 90, tp = new Float32Array(tn * 3), tc = [];
    for (let i = 0; i < tn; i++) tc.push(1, 0.85, 0.5);
    const trail = glowPts(Array.from(tp), tc, 1.2);
    trail.material.uniforms.uTw.value = 0;
    scene.add(trail);
    X.sleigh = { g, deer, trail, tp: trail.geometry.attributes.position, t: -1, next: 25, k: 0 };
  }
  function flySleigh(dt, t) {
    const S = X.sleigh, night = G.U.uNight.value;
    if (S.t < 0) {
      if (night < 0.75 || (G.Moon && G.Moon.on)) return;
      S.next -= dt;
      if (S.next > 0) return;
      S.t = 0;
      S.next = 70 + Math.random() * 40;
      S.side = Math.random() < 0.5 ? 1 : -1;
      G.Audio.sfx('sleigh', 0.8);
      S.g.visible = S.trail.visible = true;
      S.trail.material.uniforms.uOn.value = 1;
    }
    S.t += dt;
    const dur = 16, k = S.t / dur;
    if (k >= 1.2) {
      S.t = -1;
      S.g.visible = S.trail.visible = false;
      return;
    }
    // 从月亮的一侧飞到另一侧，正好经过月亮前面，带一点起伏
    const sd = G.U.uSunDir.value, f = v3(sd.x, 0, sd.z).normalize(), side = v3(-f.z, 0, f.x).multiplyScalar(S.side);
    const D = 190, u = Math.min(k, 1) * 2 - 1;
    const p = f.clone().multiplyScalar(D).addScaledVector(side, u * 150);
    p.y = D * Math.tan(Math.asin(sd.y)) + 6 - u * u * 18 + Math.sin(k * 12) * 1.5;
    S.g.position.copy(p).add(G.Player.camera ? v3(G.Player.x, 0, G.Player.z) : v3(0, 0, 0));
    S.g.lookAt(S.g.position.clone().add(side)); // 模型的 +z 是车头：朝着飞的方向
    for (const d of S.deer) {
      const ph = t * 7 + d.ph;
      d.legs[0].rotation.x = Math.sin(ph) * 0.9;
      d.legs[1].rotation.x = Math.sin(ph + 0.4) * 0.9;
      d.legs[2].rotation.x = -Math.sin(ph) * 0.9;
      d.legs[3].rotation.x = -Math.sin(ph + 0.4) * 0.9;
      d.g.position.y = Math.sin(ph) * 0.12;
    }
    // 星尘：每隔一会儿在雪橇后面留下一个点
    S.k = (S.k + 1) % 90;
    const back = S.g.localToWorld(v3(0, -0.4, -1.6));
    S.tp.setXYZ(S.k, back.x + (Math.random() - 0.5) * 2, back.y + (Math.random() - 0.5) * 2, back.z + (Math.random() - 0.5) * 2);
    S.tp.needsUpdate = true;
  }

  /* ================= 留言：这一天写的留言挂成发光的小球 ================= */
  X.wishes = [];
  let wishTried = false;
  // 圣诞愿望：在许愿牌那里写的，留言里以 🎄 开头；12 月 25 日写的普通留言也算
  X.WISH = '🎄';
  const isWish = (r) => {
    const b = (r.body || '').trim(), d = new Date(r.created_at);
    return b && (b.startsWith(X.WISH) || (d.getMonth() === 11 && d.getDate() === 25));
  };
  const wishText = (b) => (b || '').replace(/^🎄\s*/, '');
  async function loadWishes() {
    wishTried = true;
    let rows = null;
    try {
      rows = await G.Board.list();
    } catch (e) {
      const c = G.Board.cached();
      rows = c ? c.rows : null;
    }
    if (!rows) {
      wishTried = false;
      return;
    }
    for (const r of rows.filter(isWish).slice(0, 60)) X.hangWish(r);
  }
  const WCOLS = [0xffd27a, 0xff9ab8, 0x9ad8ff, 0xb8ffb0, 0xffffff];
  // 把一个愿望挂到树上（from：从哪里飞过去）
  X.hangWish = function (r, from) {
    if (X.wishes.some((w) => w.id === r.id || (w.body === r.body && w.name === (r.name || null)))) return;
    const P = X.wishAnchor(typeof r.id === 'number' ? r.id * 31 + 7 : Math.floor(Math.random() * 1e6), v3(0, 0, 0));
    const c = WCOLS[X.wishes.length % WCOLS.length];
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.075, 14, 10), new THREE.MeshBasicMaterial({ color: c }));
    orb.position.copy(from || P);
    const gl = G.glow(c, 0.7, 0.6);
    orb.add(gl);
    X.scene.add(orb);
    const text = wishText(r.body);
    const e = G.Tap.add(orb, 6, (h, x, y) => {
      G.Audio.sfx('heart', 0.8);
      G.UI.pop((r.name || '无名的旅人') + ' 的愿望：' + text.slice(0, 40) + (text.length > 40 ? '…' : ''), x, y);
    }, { enabled: () => X.amt > 0.5 && !(G.Moon && G.Moon.on) });
    e.prio = true;
    X.wishes.push({ id: r.id, body: r.body, name: r.name || null, orb, gl, to: P, from: from ? from.clone() : null, t: 0 });
  };


  /* ---------- 合并：同一种材质的小零件合成一个网格，省绘制次数（手机上更流畅） ---------- */
  function mergeStatic(root, skip) {
    root.updateMatrixWorld(true);
    const inv = new THREE.Matrix4().copy(root.matrixWorld).invert(), m = new THREE.Matrix4(), nm = new THREE.Matrix3();
    const buckets = new Map();
    root.traverse((o) => {
      if (!o.isMesh || o.isInstancedMesh || !o.visible || Array.isArray(o.material) || o.userData.tap) return;
      for (let p = o; p && p !== root; p = p.parent) if (skip && skip.includes(p)) return;
      const k = o.material.uuid;
      if (!buckets.has(k)) buckets.set(k, []);
      buckets.get(k).push(o);
    });
    for (const list of buckets.values()) {
      if (list.length < 2) continue;
      const P = [], N = [], UV = [];
      for (const o of list) {
        const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry;
        const pos = g.attributes.position, nor = g.attributes.normal, uv = g.attributes.uv;
        m.multiplyMatrices(inv, o.matrixWorld);
        nm.getNormalMatrix(m);
        const v = new THREE.Vector3(), n = new THREE.Vector3();
        for (let i = 0; i < pos.count; i++) {
          v.fromBufferAttribute(pos, i).applyMatrix4(m);
          P.push(v.x, v.y, v.z);
          if (nor) n.fromBufferAttribute(nor, i).applyMatrix3(nm).normalize();
          else n.set(0, 1, 0);
          N.push(n.x, n.y, n.z);
          UV.push(uv ? uv.getX(i) : 0, uv ? uv.getY(i) : 0);
        }
        o.parent.remove(o);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2));
      root.add(new THREE.Mesh(g, list[0].material));
    }
  }

  // 给 xmas2.js 用的小工具
  X.h = { lam, phong, mesh, tube, glowPts, swag, lightString, stripes, bow, parts, lights };

  /* ================= 组装和每帧 ================= */
  X.build = function (scene) {
    X.scene = scene;
    buildTree(scene);
    buildHouse(scene);
    buildInterior(scene);
    buildSnowmanHat();
    buildMoon();
    buildSleigh(scene);
    if (X.buildMore) X.buildMore(scene);
    for (const p of parts) mergeStatic(p.obj, [X.star.g]);
    X.tree.updateMatrixWorld(true);
    for (const p of parts) {
      p.obj.visible = false;
      if (p.pop !== false) p.obj.scale.setScalar(0.001);
    }
    X.t = 0;
  };
  // amt：0 平常，1 圣诞节；on：今天是不是 12 月 25 日
  X.update = function (dt, t, P) {
    if (!X.tree) return;
    const a = X.amt, show = a > 0.01;
    X.t = show ? X.t + dt : 0;
    // 依次“长”出来：弹一下
    for (const p of parts) {
      p.obj.visible = show;
      if (!show || p.pop === false) continue;
      const k = G.clamp((X.t - p.delay) / 0.9, 0, 1) * a;
      const e = k < 1 ? 1 - Math.pow(1 - k, 3) * Math.cos(k * 8) : 1;
      p.obj.scale.setScalar(Math.max(0.001, e));
    }
    // 灯一盏盏亮起来
    const on = G.clamp((X.t - 0.8) / 3, 0, 1) * a;
    for (const m of lights) m.uniforms.uOn.value = on;
    if (X.snowHat) {
      X.snowHat.visible = show;
      const S = G.Things.snowman;
      if (S.cup) S.cup.visible = S.band.visible = !show;
    }
    if (X.rabbitScarf) X.rabbitScarf.visible = X.moonLights.visible = show;
    for (const w of X.wishes) w.orb.visible = show;
    // 星星：慢慢转，被点时亮一下
    const st = X.star;
    st.g.rotation.y = Math.sin(t * 0.6) * 0.5;
    st.flash = Math.max(0, (st.flash || 0) - dt * 0.8);
    st.glow.material.opacity = (0.45 + 0.35 * G.U.uNight.value + 0.6 * st.flash) * a;
    st.rays.material.opacity = (0.35 + 0.45 * G.U.uNight.value + 0.5 * st.flash) * a;
    st.rays.material.rotation = t * 0.15;
    const ss = 1.9 + 0.15 * Math.sin(t * 1.3) + st.flash * 0.8;
    st.rays.scale.set(ss, ss, 1);
    for (const w of X.wishes) {
      w.gl.material.opacity = (0.35 + 0.4 * G.U.uNight.value) * (0.8 + 0.2 * Math.sin(t * 2 + (Number(w.id) || 0)));
      // 刚许下的愿望：沿一道弧线飞到树上
      if (w.from && w.t < 1) {
        w.t = Math.min(1, w.t + dt / 2.2);
        const k = w.t * w.t * (3 - 2 * w.t);
        w.orb.position.lerpVectors(w.from, w.to, k);
        w.orb.position.y += Math.sin(k * PI) * 1.6;
        if (w.t >= 1) {
          G.Audio.sfx('magic', 0.6);
          G.Things.emit('star', w.to, 12, { spread: 0.2, velRand: 0.6, size: 1.1 });
        }
      }
    }
    if (X.on && !wishTried && G.Board.ready() && Math.hypot(P.x - TREE.x, P.z - TREE.z) < 40) loadWishes();
    // 夜里整棵树被自己的灯照亮：枝叶和彩球泛着暖光
    const glow = a * G.U.uNight.value;
    X.treeMat.emissive.setRGB(0.02 + 0.16 * glow, 0.035 + 0.17 * glow, 0.025 + 0.07 * glow);
    X.tuftMat.emissive.setRGB(0.012 + 0.13 * glow, 0.025 + 0.15 * glow, 0.016 + 0.06 * glow);
    X.ballMat.emissive.setRGB(0.12 + 0.3 * glow, 0.12 + 0.24 * glow, 0.12 + 0.16 * glow);
    if (X.updateMore) X.updateMore(dt, t, P);
    if (X.on) flySleigh(dt, t);
    else if (X.sleigh.t >= 0) {
      X.sleigh.t = -1;
      X.sleigh.g.visible = X.sleigh.trail.visible = false;
    }
  };

  G.Xmas = X;
})();
