/* ══════════════════════════════════════════════════════════════
   Maquetas 3D de la Fortaleza Celular · BioCelia
   Orgánulos en 3D, cortados por la mitad para ver su interior y con la estructura real,
   vestidos de estética medieval (piedra, madera, fuego). Se giran con el ratón o el dedo
   y se acercan con la rueda o pellizcando. Usa Three.js r128 (cdnjs) y OrbitControls.
   – Núcleo: envoltura de DOBLE membrana con poros nucleares, cromatina y nucléolo (sin membrana).
   – Mitocondria: doble membrana; la interna se pliega en crestas; matriz con ADN y ribosomas.
   – Aparato de Golgi: pila de cisternas aplanadas y curvadas, cara cis y cara trans, vesículas.
   ══════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  const URLS = ['https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js',
    'https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/controls/OrbitControls.js'];
  let carga = null;
  function cargar() {
    if (window.THREE && THREE.OrbitControls) return Promise.resolve();
    if (carga) return carga;
    carga = URLS.reduce((p, url) => p.then(() => new Promise((ok, ko) => {
      const s = document.createElement('script'); s.src = url; s.onload = ok; s.onerror = ko; document.head.appendChild(s);
    })), Promise.resolve());
    return carga;
  }

  // ── Texturas hechas en un lienzo: sillares de piedra y tablones de madera ──
  function texturaPiedra(base = '#cdb994', junta = '#6b5a3e') {
    const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
    g.fillStyle = junta; g.fillRect(0, 0, 256, 256);
    for (let f = 0; f < 8; f++) for (let k = 0; k < 6; k++) {
      const x = k * 44 + (f % 2) * 22 - 22, y = f * 32;
      const l = 0.82 + Math.random() * 0.3;
      g.fillStyle = shade(base, l); g.fillRect(x + 2, y + 2, 40, 28);
    }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
  }
  function texturaMadera() {
    const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
    for (let i = 0; i < 8; i++) { g.fillStyle = shade('#8a5a2b', 0.85 + Math.random() * 0.3); g.fillRect(0, i * 32, 256, 30); g.fillStyle = '#4a2c10'; g.fillRect(0, i * 32 + 30, 256, 2); }
    for (let i = 0; i < 40; i++) { g.strokeStyle = 'rgba(60,30,10,.25)'; g.beginPath(); const y = Math.random() * 256; g.moveTo(0, y); g.bezierCurveTo(80, y + 6, 160, y - 6, 256, y); g.stroke(); }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
  }
  function shade(hex, f) {
    const n = parseInt(hex.slice(1), 16), r = Math.min(255, ((n >> 16) & 255) * f), gg = Math.min(255, ((n >> 8) & 255) * f), b = Math.min(255, (n & 255) * f);
    return `rgb(${r | 0},${gg | 0},${b | 0})`;
  }
  function rotulo(texto) {
    const c = document.createElement('canvas'), g = c.getContext('2d'), FUENTE = 'bold 48px Cinzel, Georgia, serif';
    g.font = FUENTE; const w = Math.max(360, Math.ceil(g.measureText(texto).width) + 110);
    c.width = w; c.height = 112;
    g.fillStyle = 'rgba(243,227,191,.94)'; g.strokeStyle = '#2e1f0c'; g.lineWidth = 6;
    g.beginPath(); g.moveTo(16, 8); g.lineTo(w - 16, 8); g.lineTo(w - 38, 56); g.lineTo(w - 16, 104); g.lineTo(16, 104); g.lineTo(38, 56); g.closePath(); g.fill(); g.stroke();
    g.font = FUENTE; g.fillStyle = '#2e1f0c'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(texto, w / 2, 58);
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: false }));
    sp.scale.set(0.2 * w / 112, 0.2, 1); sp.renderOrder = 10; return sp;
  }

  // corte: se elimina la mitad delantera (z > 0) de las membranas para ver el interior
  const CORTE = () => [new THREE.Plane(new THREE.Vector3(0, 0, -1), 0)];
  const mat = (o) => new THREE.MeshStandardMaterial(Object.assign({ roughness: .85, metalness: .05, side: THREE.DoubleSide }, o));

  // ── Núcleo · Gran Biblioteca ──
  function nucleo() {
    const g = new THREE.Group(), piedra = texturaPiedra('#cdb994'); piedra.repeat.set(6, 3);
    const externa = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 48), mat({ map: piedra, clippingPlanes: CORTE() }));
    const piedra2 = texturaPiedra('#dccaa2'); piedra2.repeat.set(6, 3);
    const interna = new THREE.Mesh(new THREE.SphereGeometry(0.9, 64, 48), mat({ map: piedra2, clippingPlanes: CORTE() }));
    g.add(externa, interna);
    // espacio perinuclear visible en el corte: anillo entre las dos membranas
    const corte = new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 96), mat({ color: '#efd9a8' })); g.add(corte);
    // poros nucleares: aros que atraviesan las dos membranas, con su puerta de madera
    const madera = mat({ map: texturaMadera() }), aro = mat({ color: '#8a6a3a', metalness: .3, roughness: .5 });
    for (let i = 0; i < 26; i++) {
      const v = new THREE.Vector3().setFromSphericalCoords(1, Math.acos(2 * Math.random() - 1), Math.random() * Math.PI * 2);
      if (v.z > -0.05) continue;                                                   // solo en la mitad que se conserva
      const poro = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.03, 10, 24), aro);
      poro.position.copy(v.clone().multiplyScalar(0.95)); poro.lookAt(v.clone().multiplyScalar(2)); g.add(poro);
      const puerta = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.14, 16), madera);
      puerta.position.copy(poro.position); puerta.lookAt(v.clone().multiplyScalar(2)); puerta.rotateX(Math.PI / 2); g.add(puerta);
    }
    // cromatina: fibras (pergaminos) en el nucleoplasma
    const crom = mat({ color: '#6b4a8c', roughness: .6 });
    for (let i = 0; i < 7; i++) {
      const pts = []; let p = new THREE.Vector3((Math.random() - .5) * .9, (Math.random() - .5) * .9, -Math.random() * .6);
      for (let k = 0; k < 7; k++) { pts.push(p.clone()); p.add(new THREE.Vector3((Math.random() - .5) * .35, (Math.random() - .5) * .35, (Math.random() - .5) * .25)); p.clampLength(0, .78); if (p.z > 0) p.z = -p.z; }
      g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, 0.028, 8, false), crom));
    }
    // nucléolo: masa densa SIN membrana
    const nucleolo = new THREE.Mesh(new THREE.IcosahedronGeometry(0.26, 2), mat({ color: '#4e3260', roughness: .95, flatShading: true }));
    nucleolo.position.set(0.2, -0.12, -0.25); g.add(nucleolo);
    return { g, rotulos: [['envoltura (2 membranas)', [0, 1.18, -.2]], ['poro nuclear', [-.95, .25, -.35]], ['nucléolo', [.28, -.5, -.1]], ['cromatina', [-.35, -.42, -.1]]] };
  }

  // ── Mitocondria · Fragua ──
  function mitocondria() {
    const g = new THREE.Group(), escala = new THREE.Vector3(1.6, .75, .75);
    const piedra = texturaPiedra('#c9a07a'); piedra.repeat.set(8, 3);
    const externa = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 40), mat({ map: piedra, clippingPlanes: CORTE() }));
    externa.scale.copy(escala); g.add(externa);
    const interna = new THREE.Mesh(new THREE.SphereGeometry(.9, 64, 40), mat({ color: '#e6a95e', clippingPlanes: CORTE() }));
    interna.scale.copy(escala); g.add(interna);
    // crestas: pliegues de la membrana interna que nacen de ella y entran hacia la matriz, alternando arriba y abajo
    const cresta = mat({ color: '#e0a052', clippingPlanes: CORTE() });
    for (let i = 0; i < 9; i++) {
      const x = -1.12 + i * 0.28, f = Math.sqrt(Math.max(0, 1 - (x / 1.44) ** 2));
      const hy = 0.675 * f, hz = 0.675 * f, largo = 1.15 * hy, arriba = i % 2 === 0;
      const placa = new THREE.Mesh(new THREE.BoxGeometry(0.07, largo, 1.7 * hz), cresta);
      placa.position.set(x, (arriba ? 1 : -1) * (hy - largo / 2), 0); g.add(placa);
      const punta = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.7 * hz, 12), cresta);   // borde redondeado del pliegue
      punta.rotation.x = Math.PI / 2; punta.position.set(x, (arriba ? 1 : -1) * (hy - largo), 0); g.add(punta);
    }
    // matriz: el fuego de la fragua, con ADN mitocondrial circular y ribosomas
    const luz = new THREE.PointLight(0xff9a3a, 0.8, 2.5); luz.position.set(0, 0, -.2); g.add(luz);
    for (let i = 0; i < 5; i++) { const f = new THREE.Mesh(new THREE.SphereGeometry(0.06 + Math.random() * 0.05, 16, 12), mat({ color: '#ffb13a', emissive: '#ff7a1a', emissiveIntensity: 0.8 })); f.position.set(-0.6 + i * 0.3, (Math.random() - .5) * .2, -0.2); g.add(f); }
    const adn = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.018, 8, 40), mat({ color: '#6b4a8c' })); adn.position.set(-0.75, 0.05, -0.25); g.add(adn);
    for (let i = 0; i < 6; i++) { const r = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), mat({ color: '#5b3a1e' })); r.position.set(0.3 + Math.random() * 0.6, (Math.random() - .5) * .3, -0.3); g.add(r); }
    return { g, rotulos: [['membrana externa', [0, .95, -.1]], ['crestas', [-.55, -.8, 0]], ['matriz', [.55, .02, .05]], ['ADN circular', [-.85, .3, 0]]] };
  }

  // ── Aparato de Golgi · Puerto ──
  function golgi() {
    const g = new THREE.Group(), tablon = texturaMadera(); tablon.repeat.set(3, 1);
    for (let i = 0; i < 5; i++) {
      const r = 1.0 - Math.abs(i - 2) * 0.1;
      // cisterna: casquete aplanado y curvado (cóncavo hacia la cara trans)
      const cis = new THREE.Mesh(new THREE.SphereGeometry(r, 48, 12, 0, Math.PI * 2, 0, 0.62), mat({ map: tablon, color: '#d8a86a' }));
      cis.scale.set(1, 0.32, 1); cis.position.y = -0.55 + i * 0.24; g.add(cis);
      const borde = new THREE.Mesh(new THREE.TorusGeometry(r * Math.sin(0.62), 0.045, 10, 48), mat({ color: '#8a5a2b' }));
      borde.rotation.x = Math.PI / 2; borde.position.y = cis.position.y + r * Math.cos(0.62) * 0.32; g.add(borde);
    }
    // vesículas: barriles que llegan por la cara cis y salen por la trans
    const ves = mat({ color: '#e9c88f', roughness: .6 });
    [[0.75, -0.75, 0.2], [-0.6, -0.8, 0.35], [0.2, -0.85, -0.6]].forEach((p) => { const v = new THREE.Mesh(new THREE.SphereGeometry(0.09, 16, 12), ves); v.position.set(...p); g.add(v); });
    [[0.95, 0.65, 0.1], [-0.85, 0.7, -0.2], [0.3, 0.85, 0.6], [-0.2, 0.9, -0.7], [0.65, 1.0, -0.45]].forEach((p) => { const v = new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 12), ves); v.position.set(...p); g.add(v); });
    return { g, rotulos: [['cara cis', [0, -1.05, 0.4]], ['cara trans', [0, 1.25, 0.2]], ['cisternas', [1.25, 0, 0]], ['vesículas', [-1.1, .95, 0]]] };
  }

  // ── RER · Forja: sacos aplanados comunicados, con ribosomas en la cara externa (citosólica) ──
  function rer() {
    const g = new THREE.Group(), memb = mat({ color: '#e2b98a', clippingPlanes: CORTE() }), rib = mat({ color: '#5b3a1e', roughness: .7 });
    const geoRib = new THREE.SphereGeometry(0.035, 10, 8);
    for (let i = 0; i < 4; i++) {
      const y = -0.45 + i * 0.3, saco = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), memb);
      saco.scale.set(1.15 - i * 0.05, 0.09, 0.75); saco.position.y = y; g.add(saco);
      // ribosomas pegados por fuera (arriba y abajo de cada saco)
      for (let k = 0; k < 46; k++) {
        const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * 0.95;
        const x = (1.15 - i * 0.05) * r * Math.cos(a), z = 0.75 * r * Math.sin(a);
        if (z > 0.02) continue;
        const h = 0.09 * Math.sqrt(Math.max(0, 1 - r * r)) + 0.03, m = new THREE.Mesh(geoRib, rib);
        m.position.set(x, y + (k % 2 ? h : -h), z); g.add(m);
      }
    }
    // comunicación entre sacos (la luz del retículo es continua)
    for (let i = 0; i < 3; i++) {
      const t = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.22, 16), memb);
      t.position.set(i % 2 ? 1.0 : -1.0, -0.3 + i * 0.3, -0.2); g.add(t);
    }
    return { g, rotulos: [['sacos aplanados', [0, .85, -.2]], ['ribosomas', [1.25, -.1, 0]], ['luz del retículo', [-.95, -.75, 0]]] };
  }

  // ── REL · Taller de Alquimia: red de túbulos ramificados, sin ribosomas ──
  function rel() {
    const g = new THREE.Group(), memb = mat({ color: '#9ed0b0', roughness: .7 });
    const nodos = [];
    for (let i = 0; i < 20; i++) nodos.push(new THREE.Vector3((Math.random() - .5) * 2.2, (Math.random() - .5) * 1.3, (Math.random() - .5) * 1.4));
    for (let i = 0; i < nodos.length; i++) {
      const cerca = nodos.map((n, j) => [n.distanceTo(nodos[i]), j]).filter(([, j]) => j !== i).sort((a, b) => a[0] - b[0]).slice(0, 3);
      cerca.forEach(([, j]) => {
        if (j < i) return;
        const a = nodos[i], b = nodos[j], m = a.clone().lerp(b, .5).add(new THREE.Vector3(0, (Math.random() - .5) * .3, 0));
        g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(a, m, b), 30, 0.09, 12, false), memb));
      });
      const nudo = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 12), memb); nudo.position.copy(nodos[i]); g.add(nudo);
    }
    // alambique: síntesis de lípidos y destoxificación
    const vidrio = new THREE.Mesh(new THREE.SphereGeometry(0.2, 24, 16), mat({ color: '#bfe3f0', transparent: true, opacity: .75, roughness: .1 }));
    vidrio.position.set(1.05, -0.6, 0.3); g.add(vidrio);
    return { g, rotulos: [['túbulos sin ribosomas', [0, .95, 0]], ['lípidos y destoxificación', [.6, -.95, .3]]] };
  }

  // ── Lisosoma · Mazmorra Ácida: una membrana, interior ácido con hidrolasas, digiriendo una bacteria ──
  function lisosoma() {
    const g = new THREE.Group(), piedra = texturaPiedra('#a8946c'); piedra.repeat.set(6, 3);
    g.add(new THREE.Mesh(new THREE.SphereGeometry(0.95, 56, 40), mat({ map: piedra, clippingPlanes: CORTE() })));
    const acido = new THREE.Mesh(new THREE.SphereGeometry(0.88, 48, 32), mat({ color: '#7cc63a', emissive: '#3d7a14', emissiveIntensity: .5, transparent: true, opacity: .55, clippingPlanes: CORTE() }));
    g.add(acido);
    const luz = new THREE.PointLight(0xb8ff5a, 0.7, 2.5); luz.position.set(0, 0, -.2); g.add(luz);
    // hidrolasas ácidas
    const enz = mat({ color: '#2e1f0c', metalness: .4, roughness: .4 });
    for (let i = 0; i < 12; i++) { const e = new THREE.Mesh(new THREE.OctahedronGeometry(0.06), enz); e.position.setFromSphericalCoords(0.3 + Math.random() * .45, Math.random() * Math.PI, Math.PI + Math.random() * Math.PI); g.add(e); }
    // bacteria fagocitada a medio digerir
    const bac = new THREE.Group(), mb = mat({ color: '#8a6a9c', roughness: .9, flatShading: true });
    bac.add(new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.35, 16), mb));
    [-0.175, 0.175].forEach((y) => { const e = new THREE.Mesh(new THREE.SphereGeometry(0.13, 16, 12), mb); e.position.y = y; bac.add(e); });
    bac.rotation.z = 1; bac.position.set(0.1, 0, -0.35); g.add(bac);
    return { g, rotulos: [['una membrana', [0, 1.1, -.2]], ['hidrolasas ácidas (pH ≈ 5)', [-.2, -.65, .2]], ['bacteria fagocitada', [.75, .35, 0]]] };
  }

  // ── Centrosoma: dos centriolos perpendiculares (diplosoma), cada uno de 9 tripletes de microtúbulos ──
  function centrosoma() {
    const g = new THREE.Group(), tub = mat({ color: '#6d8fbf', roughness: .5 });
    function centriolo() {
      const c = new THREE.Group(), geo = new THREE.CylinderGeometry(0.035, 0.035, 0.9, 10);
      for (let i = 0; i < 9; i++) {
        const a = i * 2 * Math.PI / 9;
        for (let k = 0; k < 3; k++) {                                       // triplete: 3 microtúbulos inclinados
          const r = 0.25 + k * 0.06, ang = a + k * 0.12;
          const m = new THREE.Mesh(geo, tub); m.position.set(r * Math.cos(ang), 0, r * Math.sin(ang)); c.add(m);
        }
      }
      return c;
    }
    const c1 = centriolo(); c1.position.set(-0.35, 0, 0); g.add(c1);
    const c2 = centriolo(); c2.rotation.x = Math.PI / 2; c2.position.set(0.45, 0.05, 0); g.add(c2);
    // material pericentriolar: nube de la que salen los microtúbulos del áster
    g.add(new THREE.Mesh(new THREE.SphereGeometry(1.0, 32, 24), mat({ color: '#e8dcc0', transparent: true, opacity: .25, depthWrite: false })));
    for (let i = 0; i < 14; i++) {
      const d = new THREE.Vector3().setFromSphericalCoords(1, Math.acos(2 * Math.random() - 1), Math.random() * 6.28);
      const m = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.7, 6), mat({ color: '#8fb4d9' }));
      m.position.copy(d.clone().multiplyScalar(0.95)); m.lookAt(d.clone().multiplyScalar(3)); m.rotateX(Math.PI / 2); g.add(m);
    }
    return { g, rotulos: [['centriolo (9 tripletes)', [-.35, .75, 0]], ['centriolo perpendicular', [.75, -.6, 0]], ['material pericentriolar', [0, 1.15, 0]]] };
  }

  // ── Citosol: ribosomas libres (subunidad mayor y menor) leyendo un ARNm, y glucosa ──
  function citosol() {
    const g = new THREE.Group(), mayor = mat({ color: '#5b3a1e' }), menor = mat({ color: '#8a5a32' });
    const arnm = new THREE.CatmullRomCurve3([[-1.2, -.1, 0], [-.6, .1, -.1], [0, -.1, 0], [.6, .1, -.1], [1.2, -.05, 0]].map((p) => new THREE.Vector3(...p)));
    g.add(new THREE.Mesh(new THREE.TubeGeometry(arnm, 80, 0.025, 8, false), mat({ color: '#2f62d6' })));
    [-.75, 0, .75].forEach((x) => {
      const p = arnm.getPoint((x + 1.2) / 2.4);
      const M = new THREE.Mesh(new THREE.SphereGeometry(0.22, 24, 16), mayor); M.scale.set(1, .8, 1); M.position.set(p.x, p.y + .2, p.z); g.add(M);
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.15, 24, 16), menor); m.scale.set(1.2, .6, 1); m.position.set(p.x, p.y - .12, p.z); g.add(m);
    });
    const glu = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.08, 6), mat({ color: '#fff1c4' })); glu.position.set(-.6, -.65, .3); glu.rotation.x = .6; g.add(glu);
    return { g, rotulos: [['ribosomas libres', [0, .75, 0]], ['subunidad menor', [.75, -.55, .2]], ['ARNm', [1.2, .25, 0]], ['glucosa (glucólisis)', [-.6, -.95, .3]]] };
  }

  // ── Membrana plasmática: bicapa de fosfolípidos con proteínas (permeasa, bomba o vesícula) ──
  function membrana(variante) {
    return () => {
      const g = new THREE.Group(), N = 13, paso = 0.16;
      const cab = new THREE.InstancedMesh(new THREE.SphereGeometry(0.065, 14, 10), mat({ color: '#cdb994' }), N * N * 2);
      const cola = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.014, 0.014, 0.3, 6), mat({ color: '#7a5a2a' }), N * N * 4);
      const o = new THREE.Object3D(); let ic = 0, it = 0;
      for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
        const x = (i - N / 2) * paso, z = (j - N / 2) * paso;
        if (Math.hypot(x, z) < 0.26) continue;                                // hueco de la proteína
        [1, -1].forEach((s) => {
          o.position.set(x, s * 0.42, z); o.rotation.set(0, 0, 0); o.updateMatrix(); cab.setMatrixAt(ic++, o.matrix);
          [-0.025, 0.025].forEach((dx) => { o.position.set(x + dx, s * 0.22, z); o.updateMatrix(); cola.setMatrixAt(it++, o.matrix); });
        });
      }
      cab.count = ic; cola.count = it; g.add(cab, cola);
      const prot = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 1.1, 24, 1, true), mat({ color: variante === 'bomba' ? '#e27b54' : '#8fb4d9' }));
      g.add(prot);
      if (variante === 'bomba') { const atp = new THREE.Mesh(new THREE.SphereGeometry(0.1, 16, 12), mat({ color: '#ffd45a', emissive: '#a87000', emissiveIntensity: .4 })); atp.position.set(0.3, -0.62, 0); g.add(atp); }
      if (variante === 'muelle') { const v = new THREE.Mesh(new THREE.SphereGeometry(0.3, 24, 16, 0, Math.PI * 2, 0, 2.4), mat({ color: '#e9c88f' })); v.position.set(0, -0.62, 0); v.rotation.x = Math.PI; g.add(v); }
      // glucocáliz: solo en la cara externa
      for (let i = 0; i < 6; i++) { const a = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.3, 6), mat({ color: '#7b4bb7' })); a.position.set(-0.8 + i * 0.32, 0.6, (i % 2 - .5) * .5); g.add(a); }
      const nombre = variante === 'bomba' ? 'bomba (transporte activo, ATP)' : variante === 'muelle' ? 'vesícula (exocitosis)' : 'proteína transportadora';
      return { g, rotulos: [['bicapa lipídica', [-1.2, 0, 0]], [nombre, [0, 1.0, 0]], ['glucocáliz (exterior)', [.85, .8, 0]]] };
    };
  }


  // ── Cloroplasto · Torre del Sol: doble membrana, tilacoides apilados en grana, estroma con ADN, ribosomas y almidón ──
  function cloroplasto() {
    const g = new THREE.Group(), esc = new THREE.Vector3(1.55, .7, .85);
    const ext = new THREE.Mesh(new THREE.SphereGeometry(1, 56, 36), mat({ color: '#8fc26e', clippingPlanes: CORTE() })); ext.scale.copy(esc); g.add(ext);
    const int = new THREE.Mesh(new THREE.SphereGeometry(.92, 56, 36), mat({ color: '#c9e6b0', clippingPlanes: CORTE() })); int.scale.copy(esc); g.add(int);
    const tila = mat({ color: '#2f7a33', roughness: .6 }), geo = new THREE.CylinderGeometry(0.17, 0.17, 0.05, 28);
    [-.95, -.5, -.05, .4, .85].forEach((x, i) => {
      const y0 = (i % 2 ? .05 : -.1);
      for (let k = 0; k < 6; k++) { const t = new THREE.Mesh(geo, tila); t.position.set(x, y0 - .15 + k * .065, -.15); g.add(t); }   // granum
      if (i < 4) { const l = new THREE.Mesh(new THREE.BoxGeometry(.35, .02, .14), tila); l.position.set(x + .22, y0 + .02, -.15); l.rotation.z = i % 2 ? -.35 : .35; g.add(l); }   // tilacoide del estroma
    });
    const adn = new THREE.Mesh(new THREE.TorusGeometry(.09, .016, 8, 32), mat({ color: '#6b4a8c' })); adn.position.set(-1.1, -.3, -.2); g.add(adn);
    const alm = new THREE.Mesh(new THREE.SphereGeometry(.13, 20, 14), mat({ color: '#fff6dc' })); alm.scale.set(1.3, .8, 1); alm.position.set(.95, -.35, -.2); g.add(alm);
    return { g, rotulos: [['doble membrana', [0, .9, -.1]], ['grana (tilacoides)', [-.5, .45, .1]], ['estroma', [.45, -.6, .1]], ['ADN circular', [-1.15, -.6, 0]], ['almidón', [1.15, -.1, 0]]] };
  }
  // ── Vacuola · Gran Aljibe: una membrana (tonoplasto) con jugo vacuolar ──
  function vacuola() {
    const g = new THREE.Group();
    const ton = new THREE.Mesh(new THREE.SphereGeometry(1, 56, 40), mat({ color: '#7fb6d6', clippingPlanes: CORTE() })); ton.scale.set(1.4, .85, .9); g.add(ton);
    const jugo = new THREE.Mesh(new THREE.SphereGeometry(.97, 48, 32), mat({ color: '#cfe6f2', transparent: true, opacity: .6, clippingPlanes: CORTE() })); jugo.scale.set(1.4, .85, .9); g.add(jugo);
    for (let i = 0; i < 14; i++) { const d = new THREE.Mesh(new THREE.IcosahedronGeometry(.05), mat({ color: ['#e8a317', '#8e2a1c', '#2f62d6'][i % 3] })); d.position.set((Math.random() - .5) * 2, (Math.random() - .5) * 1.1, -Math.random() * .6); g.add(d); }
    return { g, rotulos: [['tonoplasto (1 membrana)', [0, 1.0, -.1]], ['jugo vacuolar: agua y solutos', [.2, -.3, .2]]] };
  }
  // ── Huso sin centriolos (célula vegetal) ──
  function husoVegetal() {
    const g = new THREE.Group(), mt = mat({ color: '#6d8fbf' });
    [-1.1, 1.1].forEach((x) => { const z = new THREE.Mesh(new THREE.SphereGeometry(.22, 20, 14), mat({ color: '#d8c69a', transparent: true, opacity: .7 })); z.scale.set(.6, 1.4, 1.2); z.position.x = x; g.add(z); });
    for (let i = 0; i < 16; i++) {
      const a = i / 16 * Math.PI * 2, r = .45, mid = new THREE.Vector3(0, r * Math.cos(a), r * Math.sin(a));
      const curva = new THREE.QuadraticBezierCurve3(new THREE.Vector3(-1.1, 0, 0), mid.clone().multiplyScalar(1.3), new THREE.Vector3(1.1, 0, 0));
      g.add(new THREE.Mesh(new THREE.TubeGeometry(curva, 30, .018, 6, false), mt));
    }
    for (let i = 0; i < 4; i++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, .32, 12), mat({ color: '#6b4a8c' })); c.position.set(0, -.3 + i * .2, (i % 2 - .5) * .3); c.rotation.z = Math.PI / 2; g.add(c); }
    return { g, rotulos: [['polo sin centriolos', [-1.1, .55, 0]], ['microtúbulos del huso', [0, .85, 0]], ['cromosomas en la placa ecuatorial', [0, -.75, 0]]] };
  }
  // ── Bacteria (célula procariota) cortada: cápsula, pared, membrana, nucleoide, plásmidos, ribosomas 70S, flagelo, fimbrias y pilus ──
  function bacteria() {
    const g = new THREE.Group(), largo = 1.3, r = .55;
    const capsula = (rad, color, op) => {
      const m = mat({ color, transparent: op < 1, opacity: op, clippingPlanes: CORTE(), depthWrite: op >= 1 });
      const c = new THREE.Group();
      const cil = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad, largo, 40, 1, true), m); cil.rotation.z = Math.PI / 2; c.add(cil);
      [-1, 1].forEach((s) => { const e = new THREE.Mesh(new THREE.SphereGeometry(rad, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), m); e.rotation.z = -s * Math.PI / 2; e.position.x = s * largo / 2; c.add(e); });
      return c;
    };
    g.add(capsula(r + .16, '#c9b0e6', .35), capsula(r + .06, '#c9a46a', 1), capsula(r, '#efd9a8', 1));
    const nuc = [], crv = []; for (let i = 0; i < 40; i++) { const a = i * .7; crv.push(new THREE.Vector3(Math.cos(a) * (.25 + .1 * Math.sin(i)), Math.sin(a * .8) * .2, -.15 - .1 * Math.cos(a))); }
    g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(crv, true), 200, .018, 6, true), mat({ color: '#6b4a8c' })));
    [[-.75, .2], [.7, -.25]].forEach(([x, y]) => { const p = new THREE.Mesh(new THREE.TorusGeometry(.07, .014, 8, 24), mat({ color: '#2f62d6' })); p.position.set(x, y, -.2); g.add(p); });
    for (let i = 0; i < 18; i++) { const rb = new THREE.Mesh(new THREE.SphereGeometry(.03, 10, 8), mat({ color: '#5b3a1e' })); rb.position.set((Math.random() - .5) * 1.6, (Math.random() - .5) * .7, -.1 - Math.random() * .35); g.add(rb); }
    const flag = new THREE.CatmullRomCurve3([[largo / 2 + .6, 0, 0], [largo / 2 + .9, .25, 0], [largo / 2 + 1.2, -.2, 0], [largo / 2 + 1.5, .2, 0]].map((v) => new THREE.Vector3(...v)));
    g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(largo / 2 + .5, 0, 0), ...flag.points]), 60, .025, 8, false), mat({ color: '#8a6a3a' })));
    for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2, f = new THREE.Mesh(new THREE.CylinderGeometry(.008, .008, .22, 6), mat({ color: '#2e1f0c' })); const x = (i / 14 - .5) * largo; f.position.set(x, (r + .2) * Math.cos(a), -(r + .2) * Math.abs(Math.sin(a))); f.lookAt(new THREE.Vector3(x, 0, 0)); f.rotateX(Math.PI / 2); g.add(f); }
    const pilus = new THREE.Mesh(new THREE.CylinderGeometry(.02, .02, .7, 8), mat({ color: '#7b4bb7' })); pilus.position.set(-largo / 2 - .75, .1, 0); pilus.rotation.z = Math.PI / 2; g.add(pilus);
    g.scale.setScalar(.8);
    return { g, rotulos: [['cápsula', [0, 1.0, -.2]], ['pared + membrana', [-.6, .78, 0]], ['nucleoide (ADN circular)', [0, -.45, .2]], ['plásmido', [-.85, .45, 0]], ['ribosomas 70S', [.65, .45, 0]], ['flagelo', [1.75, .45, 0]], ['pilus sexual', [-1.55, .4, 0]]] };
  }

  const MODELOS = { biblioteca: nucleo, fragua: mitocondria, golgi, forja: rer, alquimia: rel, mazmorra: lisosoma, centrosoma, citosol,
    permeasas: membrana('permeasa'), bomba: membrana('bomba'), muelle: membrana('muelle'),
    sol: cloroplasto, aljibe: vacuola, polos: husoVegetal,
    nucleoide: bacteria, plasmidos: bacteria, ribos70: bacteria, inclusiones: bacteria, membranaB: bacteria, paredB: bacteria, capsula: bacteria, flagelo: bacteria, pili: bacteria };

  /** Monta la maqueta del lugar k en el contenedor. Devuelve una función para liberarla. */
  async function montar(contenedor, k) {
    await cargar();
    const w = contenedor.clientWidth || 280, h = contenedor.clientHeight || 260;
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); renderer.setSize(w, h); renderer.localClippingEnabled = true;
    renderer.outputEncoding = THREE.sRGBEncoding;
    contenedor.innerHTML = ''; contenedor.appendChild(renderer.domElement);
    const escena = new THREE.Scene();
    const cam = new THREE.PerspectiveCamera(36, w / h, 0.1, 50); cam.position.set(2.3, 1.5, 4.6);
    escena.add(new THREE.HemisphereLight(0xfff2d6, 0x5a3b14, 0.75));
    const sol = new THREE.DirectionalLight(0xffe2b0, 0.9); sol.position.set(3, 4, 5); escena.add(sol);
    // pedestal de madera con aro dorado
    const base = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.65, 0.18, 48), mat({ map: texturaMadera() }));
    base.position.y = -1.05; escena.add(base);
    const aro = new THREE.Mesh(new THREE.TorusGeometry(1.52, 0.035, 8, 64), mat({ color: '#c8952c', metalness: .7, roughness: .3 }));
    aro.rotation.x = Math.PI / 2; aro.position.y = -0.96; escena.add(aro);
    const { g, rotulos } = MODELOS[k]();
    escena.add(g);
    rotulos.forEach(([t, p]) => { const s = rotulo(t); s.position.set(...p); g.add(s); });
    const ctl = new THREE.OrbitControls(cam, renderer.domElement);
    ctl.enableDamping = true; ctl.autoRotate = true; ctl.autoRotateSpeed = 1.2; ctl.minDistance = 2.2; ctl.maxDistance = 8; ctl.target.set(0, 0, 0);
    renderer.domElement.addEventListener('pointerdown', () => { ctl.autoRotate = false; });
    let vivo = true;
    (function bucle() { if (!vivo) return; ctl.update(); renderer.render(escena, cam); requestAnimationFrame(bucle); })();
    return () => { vivo = false; ctl.dispose(); renderer.dispose(); escena.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) { (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => { if (m.map) m.map.dispose(); m.dispose(); }); } }); };
  }

  window.Modelos3D = { tiene: (k) => k in MODELOS, montar, cargar };
})();
