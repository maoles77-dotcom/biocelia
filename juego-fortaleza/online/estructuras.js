/* ══════════════════════════════════════════════════════════════
   Estructuras de la Fortaleza Celular · BioCelia
   Cada edificio dibuja la ESTRUCTURA REAL del orgánulo con estética medieval:
   – Membrana: bicapa de fosfolípidos (cabezas hidrófilas como sillares por fuera y por dentro,
     colas hidrófobas en el centro), con proteínas integrales como torres.
   – Núcleo: envoltura de doble membrana (doble muralla) con poros (puertas), cromatina y nucléolo sin membrana.
   – RER: sacos aplanados comunicados, con ribosomas en la cara externa.
   – REL: red de túbulos sin ribosomas.
   – Golgi: pila de cisternas curvas con cara cis y cara trans, y vesículas.
   – Mitocondria: doble membrana; la interna, plegada en crestas; matriz con ADN y ribosomas.
   – Lisosoma: una membrana, interior ácido con hidrolasas.
   – Centrosoma: dos centriolos perpendiculares de 9 tripletes de microtúbulos.
   – Citosol: ribosomas libres (dos subunidades) y glucólisis.
   Todas se dibujan centradas en (0,0) a unos 600 × 450 unidades.
   ══════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  const T = '#2e1f0c';            // tinta
  const PIEDRA = '#cdb994', PIEDRA2 = '#a8946c', MADERA = '#8a5a2b';
  const rnd = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();

  // sillares de una muralla a lo largo de una elipse (una capa de cabezas de fosfolípido)
  function anillo(cx, cy, rx, ry, n, r, color, tinta = T, ancho = 3) {
    let s = '';
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      s += `<circle cx="${(cx + rx * Math.cos(a)).toFixed(1)}" cy="${(cy + ry * Math.sin(a)).toFixed(1)}" r="${r}" fill="${color}" stroke="${tinta}" stroke-width="${ancho}"/>`;
    }
    return s;
  }
  // bicapa: dos anillos de cabezas con colas entre ellos
  function bicapa(cx, cy, rx, ry, n, r, sep, colorCab = PIEDRA) {
    let colas = '';
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2, c = Math.cos(a), sn = Math.sin(a);
      const x1 = cx + (rx + sep / 2 - r) * c, y1 = cy + (ry + sep / 2 - r) * sn;
      const x2 = cx + (rx - sep / 2 + r) * c, y2 = cy + (ry - sep / 2 + r) * sn;
      colas += `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="#7a5a2a" stroke-width="${Math.max(2, r / 5)}" stroke-dasharray="${r * 0.9} ${r * 0.35}"/>`;
    }
    return `<g>${colas}${anillo(cx, cy, rx + sep / 2, ry + sep / 2, n, r, colorCab)}${anillo(cx, cy, rx - sep / 2, ry - sep / 2, n, r, colorCab)}</g>`;
  }
  const ribosoma = (x, y, e = 1) => `<g transform="translate(${x} ${y}) scale(${e})"><ellipse cx="0" cy="-5" rx="11" ry="8" fill="#5b3a1e" stroke="${T}" stroke-width="2"/><ellipse cx="0" cy="7" rx="8" ry="6" fill="#7b5230" stroke="${T}" stroke-width="2"/></g>`;
  const llama = (x, y, e = 1) => `<g transform="translate(${x} ${y}) scale(${e})"><path d="M0 30 C -22 10 -12 -10 0 -34 C 12 -10 22 10 0 30 Z" fill="#f08a1c" stroke="${T}" stroke-width="3"/><path d="M0 24 C -10 12 -6 0 0 -14 C 6 0 10 12 0 24 Z" fill="#ffd45a"/></g>`;
  const almena = (x, y, w, h, n) => {
    let s = `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${PIEDRA}" stroke="${T}" stroke-width="3"/>`;
    const p = w / (n * 2 - 1);
    for (let i = 0; i < n; i++) s += `<rect x="${x + i * 2 * p}" y="${y - p * .8}" width="${p}" height="${p * .8}" fill="${PIEDRA}" stroke="${T}" stroke-width="3"/>`;
    return s;
  };
  const banderin = (x, y, color = '#8e2a1c', alto = 60) => `<line x1="${x}" y1="${y}" x2="${x}" y2="${y - alto}" stroke="${T}" stroke-width="4"/><path d="M${x} ${y - alto} l38 10 l-38 10 z" fill="${color}" stroke="${T}" stroke-width="2"/>`;

  const D = {};

  // Núcleo · Gran Biblioteca
  D.biblioteca = (e = 1) => {
    let s = `<g transform="scale(${e})">`;
    s += `<circle r="300" fill="#e9d3a2"/>`;
    s += bicapa(0, 0, 315, 315, 64, 13, 34, '#c9b48a');                 // membrana externa de la envoltura
    s += bicapa(0, 0, 262, 262, 54, 12, 30, '#d7c49c');                 // membrana interna
    for (let i = 0; i < 6; i++) {                                         // poros nucleares = puertas
      const a = i * Math.PI / 3 + 0.3, x = 289 * Math.cos(a), y = 289 * Math.sin(a), g = a * 180 / Math.PI + 90;
      s += `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${g.toFixed(1)})"><rect x="-26" y="-34" width="52" height="68" fill="#e9d3a2"/><path d="M-20 34 V-6 A20 20 0 0 1 20 -6 V34 Z" fill="${MADERA}" stroke="${T}" stroke-width="4"/><line x1="0" y1="-24" x2="0" y2="34" stroke="${T}" stroke-width="2"/></g>`;
    }
    s += `<circle r="235" fill="#f3e4c0"/>`;
    // cromatina: pergaminos enrollados (fibras)
    for (let i = 0; i < 9; i++) {
      const x = (rnd() - .5) * 300, y = (rnd() - .5) * 300;
      if (x * x + y * y > 190 * 190) continue;
      s += `<path d="M${x.toFixed(0)} ${y.toFixed(0)} c 20 -30 40 30 60 0 s 40 30 60 0" fill="none" stroke="#6b4a8c" stroke-width="7" stroke-linecap="round"/>`;
    }
    // nucléolo: torreón macizo SIN muralla (sin membrana)
    s += `<circle cx="55" cy="40" r="72" fill="#5e3f6e" stroke="${T}" stroke-width="3"/><circle cx="35" cy="22" r="18" fill="#7d5a90"/><circle cx="78" cy="58" r="13" fill="#7d5a90"/>`;
    s += `<path d="M-120 -60 h70 v-90 l-35 -40 l-35 40 z" fill="${PIEDRA}" stroke="${T}" stroke-width="4"/><rect x="-97" y="-120" width="24" height="34" rx="12" fill="${T}"/>`;
    s += banderin(-85, -190, '#2f62d6', 50);
    return s + '</g>';
  };
  // RER · Forja
  D.forja = (e = 1) => {
    let s = `<g transform="scale(${e})">`;
    for (let i = 0; i < 4; i++) {
      const y = -120 + i * 72, w = 470 - i * 24;
      s += `<path d="M${-w / 2} ${y} C ${-w / 4} ${y - 26} ${w / 4} ${y + 26} ${w / 2} ${y} L ${w / 2} ${y + 36} C ${w / 4} ${y + 62} ${-w / 4} ${y + 10} ${-w / 2} ${y + 36} Z" fill="#e2b98a" stroke="${T}" stroke-width="4"/>`;
      for (let k = 0; k < 11; k++) { const t = k / 10, x = -w / 2 + t * w; const yy = y + 13 * Math.sin(t * Math.PI * 2) * -1 - 6; s += ribosoma(x, yy - 6, .8); }
    }
    // conexión entre sacos
    s += `<path d="M-230 -84 q -40 60 0 120 M230 -12 q 40 60 0 120" fill="none" stroke="${T}" stroke-width="4"/>`;
    s += `<path d="M150 150 h90 l-10 30 h-70 z" fill="#5a5a5a" stroke="${T}" stroke-width="4"/>` + llama(196, 120, .9);
    return s + '</g>';
  };
  // REL · Taller de Alquimia
  D.alquimia = (e = 1) => {
    let s = `<g transform="scale(${e})">`;
    const tubos = ['M-230 -40 C -150 -140 -60 40 20 -60 S 170 -120 230 -30', 'M-210 60 C -120 -20 -40 140 50 40 S 180 30 230 90',
      'M-120 -95 C -100 -20 -140 40 -110 110', 'M40 -60 C 80 0 20 40 60 100', 'M150 -110 C 120 -40 190 20 160 80'];
    tubos.forEach((d) => { s += `<path d="${d}" fill="none" stroke="${T}" stroke-width="40" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#9ed0b0" stroke-width="30" stroke-linecap="round"/>`; });
    // alambique
    s += `<g transform="translate(-10 150)"><circle r="44" fill="#bfe3f0" stroke="${T}" stroke-width="4"/><path d="M-12 -44 v-40 h24 v40" fill="#bfe3f0" stroke="${T}" stroke-width="4"/><path d="M-30 10 q30 -20 60 0" fill="#7cc6a0"/></g>`;
    return s + '</g>';
  };
  // Golgi · Puerto
  D.golgi = (e = 1) => {
    let s = `<g transform="scale(${e})">`;
    for (let i = 0; i < 5; i++) {
      const y = -110 + i * 52, w = 420 - Math.abs(i - 2) * 50;
      s += `<path d="M${-w / 2} ${y + 30} Q 0 ${y - 40} ${w / 2} ${y + 30} Q ${w / 2 + 14} ${y + 46} ${w / 2 - 6} ${y + 52} Q 0 ${y - 10} ${-w / 2 + 6} ${y + 52} Q ${-w / 2 - 14} ${y + 46} ${-w / 2} ${y + 30} Z" fill="#c99a62" stroke="${T}" stroke-width="4"/>`;
      // tablones de muelle
      s += `<path d="M${-w / 4} ${y + 22} v16 M0 ${y + 12} v16 M${w / 4} ${y + 22} v16" stroke="#6b4420" stroke-width="3"/>`;
    }
    // vesículas = barriles que salen por la cara trans
    [[-170, 200], [-40, 225], [100, 210], [215, 175]].forEach(([x, y]) => { s += `<g transform="translate(${x} ${y})"><circle r="28" fill="#e9c88f" stroke="${T}" stroke-width="4"/><path d="M-20 -10 h40 M-20 10 h40" stroke="#6b4420" stroke-width="3"/></g>`; });
    [[-210, -150], [160, -160]].forEach(([x, y]) => { s += `<circle cx="${x}" cy="${y}" r="22" fill="#e9c88f" stroke="${T}" stroke-width="4"/>`; });
    s += `<text x="0" y="-150" text-anchor="middle" font-family="Cinzel, serif" font-size="34" font-weight="800" fill="${T}">cara cis</text>`;
    s += `<text x="0" y="285" text-anchor="middle" font-family="Cinzel, serif" font-size="34" font-weight="800" fill="${T}">cara trans</text>`;
    return s + '</g>';
  };
  // Mitocondria · Fragua
  D.fragua = (e = 1) => {
    let s = `<g transform="scale(${e})">`;
    s += `<ellipse rx="290" ry="165" fill="#d9a77a"/>`;
    s += bicapa(0, 0, 290, 165, 60, 12, 30, '#c9a07a');                      // membrana externa
    s += `<ellipse rx="245" ry="122" fill="#f2c27a" stroke="${T}" stroke-width="5"/>`;  // membrana interna
    // crestas: pliegues de la membrana interna hacia la matriz
    for (let i = -3; i <= 3; i++) {
      const x = i * 62, top = i % 2 ? -1 : 1;
      s += `<path d="M${x - 16} ${top * 122} L ${x - 16} ${top * 25} Q ${x} ${top * 5} ${x + 16} ${top * 25} L ${x + 16} ${top * 122}" fill="#f2c27a" stroke="${T}" stroke-width="5"/>`;
    }
    s += `<ellipse rx="70" ry="40" fill="url(#fuegoE)" opacity=".9"/>` + llama(-20, 0, 1.1) + llama(40, 8, .8);
    s += `<circle cx="-150" cy="-30" r="22" fill="none" stroke="#6b4a8c" stroke-width="5"/>` + ribosoma(150, 30, .7) + ribosoma(120, -40, .7);
    return s + '</g>';
  };
  // Lisosoma · Mazmorra Ácida
  D.mazmorra = (e = 1) => {
    let s = `<g transform="scale(${e})">`;
    s += `<circle r="190" fill="#4f6d2a"/>` + anillo(0, 0, 190, 190, 44, 16, PIEDRA2);
    s += `<circle r="168" fill="url(#acidoE)"/>`;
    for (let i = 0; i < 10; i++) s += `<circle cx="${((rnd() - .5) * 240).toFixed(0)}" cy="${((rnd() - .5) * 240).toFixed(0)}" r="${(8 + rnd() * 12).toFixed(0)}" fill="#d6ff8a" opacity=".75"/>`;
    // hidrolasas = tijeras
    [[-60, -40], [50, 30], [-20, 70]].forEach(([x, y]) => { s += `<g transform="translate(${x} ${y})"><path d="M-18 -18 L18 18 M18 -18 L-18 18" stroke="${T}" stroke-width="6" stroke-linecap="round"/><circle cx="-20" cy="20" r="8" fill="none" stroke="${T}" stroke-width="4"/><circle cx="20" cy="20" r="8" fill="none" stroke="${T}" stroke-width="4"/></g>`; });
    s += `<path d="M-60 -175 v-40 h120 v40" fill="none" stroke="${T}" stroke-width="6"/><path d="M-50 -215 v50 M-25 -215 v50 M0 -215 v50 M25 -215 v50 M50 -215 v50" stroke="#555" stroke-width="5"/>`;
    s += `<text y="10" text-anchor="middle" font-family="Cinzel, serif" font-size="44" font-weight="800" fill="#1d3008">pH 5</text>`;
    return s + '</g>';
  };
  // Centrosoma: dos centriolos perpendiculares (diplosoma), 9 tripletes cada uno
  D.centrosoma = (e = 1) => {
    let s = `<g transform="scale(${e})">`;
    s += `<circle r="210" fill="#e8dcc0" opacity=".85" stroke="${T}" stroke-width="2" stroke-dasharray="8 10"/>`;
    // centriolo visto en sección: 9 tripletes (torre circular)
    s += `<circle cx="-70" cy="0" r="105" fill="${PIEDRA}" stroke="${T}" stroke-width="4"/>`;
    for (let i = 0; i < 9; i++) {
      const a = i * 2 * Math.PI / 9, x = -70 + 76 * Math.cos(a), y = 76 * Math.sin(a), g = a * 180 / Math.PI + 30;
      s += `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${g.toFixed(1)})"><circle cx="-14" r="9" fill="#6d8fbf" stroke="${T}" stroke-width="2"/><circle cx="0" r="9" fill="#6d8fbf" stroke="${T}" stroke-width="2"/><circle cx="14" r="9" fill="#6d8fbf" stroke="${T}" stroke-width="2"/></g>`;
    }
    // centriolo perpendicular, visto de lado (cilindro)
    s += `<rect x="70" y="-120" width="90" height="240" rx="14" fill="${PIEDRA}" stroke="${T}" stroke-width="4"/>`;
    for (let k = 0; k < 5; k++) s += `<line x1="${84 + k * 16}" y1="-110" x2="${84 + k * 16}" y2="110" stroke="#6d8fbf" stroke-width="7"/>`;
    s += banderin(115, -120, '#1f8a5b', 55);
    return s + '</g>';
  };
  // Citosol: plaza con ribosomas libres y glucosa
  D.citosol = (e = 1) => {
    let s = `<g transform="scale(${e})">`;
    s += `<ellipse rx="250" ry="130" fill="#e6d2a4" stroke="${T}" stroke-width="3" stroke-dasharray="14 10"/>`;
    for (let i = 0; i < 14; i++) s += ribosoma((rnd() - .5) * 380, (rnd() - .5) * 170, 1.1);
    s += `<g transform="translate(-40 -10)"><polygon points="0,-34 30,-17 30,17 0,34 -30,17 -30,-17" fill="#fff1c4" stroke="${T}" stroke-width="4"/><text y="10" text-anchor="middle" font-family="Cinzel" font-size="24" font-weight="800">G</text></g>`;
    s += `<path d="M90 -20 h80 l-12 -40 h-56 z" fill="#b5652b" stroke="${T}" stroke-width="3"/><path d="M90 -20 v46 M170 -20 v46" stroke="${T}" stroke-width="5"/>`;
    return s + '</g>';
  };
  // Muelle de vesículas: exocitosis, una vesícula fusionándose con la membrana
  D.muelle = (e = 1) => {
    let s = `<g transform="scale(${e})">`;
    s += `<path d="M-200 -30 h400" stroke="${T}" stroke-width="6"/>`;
    for (let i = 0; i < 9; i++) s += `<rect x="${-195 + i * 44}" y="-30" width="36" height="16" fill="${MADERA}" stroke="${T}" stroke-width="3"/>`;
    s += `<path d="M-40 -14 a60 60 0 1 0 80 0" fill="#e9c88f" stroke="${T}" stroke-width="5"/>`;      // vesícula abriéndose
    for (let i = 0; i < 5; i++) s += `<circle cx="${-30 + i * 15}" cy="${-60 - (i % 2) * 18}" r="8" fill="#8e2a1c"/>`;
    s += `<g transform="translate(130 70)"><circle r="38" fill="#e9c88f" stroke="${T}" stroke-width="5"/><path d="M-26 -10 h52 M-26 10 h52" stroke="#6b4420" stroke-width="3"/></g>`;
    return s + '</g>';
  };
  // Puerta de las permeasas: proteína transportadora en la bicapa
  D.permeasas = (e = 1) => {
    let s = `<g transform="scale(${e})">`;
    s += `<rect x="-70" y="-120" width="140" height="240" rx="50" fill="#8fb4d9" stroke="${T}" stroke-width="5"/><path d="M-22 -120 v240 M22 -120 v240" stroke="${T}" stroke-width="4"/>`;
    s += `<path d="M-30 120 V30 A30 30 0 0 1 30 30 V120 Z" fill="${MADERA}" stroke="${T}" stroke-width="4"/>`;
    s += `<polygon points="0,-60 18,-50 18,-30 0,-20 -18,-30 -18,-50" fill="#fff1c4" stroke="${T}" stroke-width="3"/>`;
    return s + '</g>';
  };
  // Torre de la Bomba: transporte activo con gasto de ATP
  D.bomba = (e = 1) => {
    let s = `<g transform="scale(${e})">`;
    s += almena(-80, -110, 160, 220, 4) + `<rect x="-30" y="-40" width="60" height="80" rx="14" fill="#e27b54" stroke="${T}" stroke-width="4"/>`;
    s += `<path d="M0 60 v-130 M-16 -54 l16 -18 l16 18" fill="none" stroke="${T}" stroke-width="6"/>`;
    s += `<g transform="translate(110 -40)"><circle r="34" fill="#ffd45a" stroke="${T}" stroke-width="4"/><text y="10" text-anchor="middle" font-family="Cinzel" font-size="24" font-weight="800">ATP</text></g>`;
    return s + '</g>';
  };

  const DEFS = `<defs>
    <radialGradient id="fuegoE"><stop offset="0" stop-color="#fff1a8"/><stop offset=".5" stop-color="#ffb02e"/><stop offset="1" stop-color="#ff5a14" stop-opacity="0"/></radialGradient>
    <radialGradient id="acidoE"><stop offset="0" stop-color="#b8ff5a"/><stop offset="1" stop-color="#3d7a14"/></radialGradient>
    <pattern id="perg" width="400" height="400" patternUnits="userSpaceOnUse"><rect width="400" height="400" fill="#ecd8ad"/><circle cx="90" cy="120" r="140" fill="#f4e4c0" opacity=".6"/><circle cx="300" cy="310" r="120" fill="#e0c690" opacity=".5"/></pattern>
    <pattern id="olasE" width="160" height="60" patternUnits="userSpaceOnUse"><path d="M0 30 q40 -26 80 0 t80 0" fill="none" stroke="#7fa9b0" stroke-width="5" opacity=".55"/></pattern>
  </defs>`;

  window.ESTRUCTURAS = { D, DEFS, bicapa, anillo, T };
})();
