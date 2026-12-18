/* ══════════════════════════════════════════════════════════════
   La Fortaleza Celular · juego online · BioCelia
   Campaña de pantallas que se desbloquean. Muestra: escenario animal, pantallas 1 y 2.
   Datos del Tribunal y de los orgánulos: ../datos.js (window.FORTALEZA), comprobados con los apuntes.
   Dibujos de los orgánulos: estructuras.js (estructura real con estética medieval).
   ══════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  const F = window.FORTALEZA, E = window.ESTRUCTURAS;
  const $ = (id) => document.getElementById(id);
  const esc = (t) => { const d = document.createElement('div'); d.textContent = t; return d.innerHTML; };
  const barajar = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const ORG = Object.fromEntries(F.organulos.map((o) => [o.lugar, o]));
  const ALMACEN = 'biocelia-fortaleza-online';
  const leerProg = () => { try { return JSON.parse(localStorage.getItem(ALMACEN)) || { e: {} }; } catch (e) { return { e: {} }; } };
  const guardarProg = (p) => { try { localStorage.setItem(ALMACEN, JSON.stringify(p)); } catch (e) { /* sin almacenamiento */ } };

  // ── Sonido (Web Audio, sin archivos) ──
  let sonido = true, actx = null;
  function tono(frec, dur = .12, tipo = 'triangle', vol = .12, retardo = 0) {
    if (!sonido) return;
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      const o = actx.createOscillator(), g = actx.createGain(), t = actx.currentTime + retardo;
      o.type = tipo; o.frequency.value = frec; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
      o.connect(g).connect(actx.destination); o.start(t); o.stop(t + dur);
    } catch (e) { /* sin audio */ }
  }
  const sOk = () => { tono(523); tono(659, .12, 'triangle', .12, .1); tono(784, .2, 'triangle', .12, .2); };
  const sKo = () => { tono(196, .25, 'sawtooth', .08); };
  const sPaso = () => tono(330 + Math.random() * 60, .05, 'square', .03);
  const sFin = () => [523, 659, 784, 1046].forEach((f, i) => tono(f, .3, 'triangle', .12, i * .14));
  $('son').addEventListener('click', () => { sonido = !sonido; $('son').textContent = sonido ? '🔊 Sonido' : '🔇 Sin sonido'; $('son').setAttribute('aria-pressed', sonido); });

  // ══ ESCENARIO ANIMAL: lugares (parada del guardián), dibujo y caminos ══
  const LUGARES = {
    permeasas: { x: 660, y: 1520, nombre: 'Puerta de las Permeasas', real: 'proteína transportadora de la membrana', org: 'Puertas de la muralla', dib: [430, 1470, 0.9], et: [690, 1680] },
    bomba: { x: 1700, y: 640, nombre: 'Torre de la Bomba', real: 'transporte activo (con ATP)', org: 'Puertas de la muralla', dib: [1700, 470, 0.9], et: [1700, 770] },
    muelle: { x: 3530, y: 1290, nombre: 'Muelle de Vesículas', real: 'exocitosis y endocitosis', org: 'Puertas de la muralla', dib: [3690, 1170, 0.9], et: [3540, 1430] },
    citosol: { x: 1080, y: 1880, nombre: 'Plaza del Citosol', real: 'citosol y ribosomas libres', org: 'Plaza del Citosol', dib: [1080, 1840, 1.0], et: [1080, 2040] },
    centrosoma: { x: 1150, y: 1050, nombre: 'Centrosoma', real: 'dos centriolos (diplosoma)', org: 'Centrosoma', dib: [1150, 980, 0.85], et: [1150, 1215] },
    biblioteca: { x: 2050, y: 1380, nombre: 'Gran Biblioteca', real: 'núcleo', org: 'Gran Biblioteca', dib: [2050, 1300, 1.2], et: [2050, 1765] },
    forja: { x: 2920, y: 920, nombre: 'Forja del RER', real: 'retículo endoplasmático rugoso', org: 'Forja del RER', dib: [2920, 850, 0.95], et: [2920, 1085] },
    alquimia: { x: 2880, y: 2120, nombre: 'Taller de Alquimia', real: 'retículo endoplasmático liso', org: 'Taller de Alquimia', dib: [2900, 2060, 0.95], et: [2880, 2300] },
    golgi: { x: 3250, y: 1650, nombre: 'Puerto de Golgi', real: 'aparato de Golgi', org: 'Puerto de Golgi', dib: [3250, 1560, 0.95], et: [3250, 1885] },
    mazmorra: { x: 2200, y: 2290, nombre: 'Mazmorra Ácida', real: 'lisosoma', org: 'Mazmorra Ácida', dib: [2200, 2240, 0.85], et: [2200, 2470] },
    fragua: { x: 1600, y: 2330, nombre: 'Fragua de la Mitocondria', real: 'mitocondria', org: 'Fragua de la Mitocondria', dib: [1560, 2300, 0.9], et: [1600, 2515] },
  };
  const CAMINOS = [['permeasas', 'citosol'], ['permeasas', 'centrosoma'], ['bomba', 'centrosoma'], ['bomba', 'forja'], ['citosol', 'centrosoma'],
    ['citosol', 'biblioteca'], ['citosol', 'fragua'], ['fragua', 'mazmorra'], ['mazmorra', 'alquimia'], ['alquimia', 'golgi'], ['alquimia', 'muelle'],
    ['forja', 'biblioteca'], ['citosol', 'mazmorra']];
  const CALZADAS = [['centrosoma', 'forja'], ['forja', 'golgi'], ['golgi', 'muelle'], ['centrosoma', 'fragua']];
  const VECINOS = {};
  [...CAMINOS, ...CALZADAS].forEach(([a, b]) => { (VECINOS[a] = VECINOS[a] || []).push(b); (VECINOS[b] = VECINOS[b] || []).push(a); });
  function ruta(a, b) {
    const prev = { [a]: null }, cola = [a];
    while (cola.length) { const x = cola.shift(); if (x === b) break; (VECINOS[x] || []).forEach((v) => { if (!(v in prev)) { prev[v] = x; cola.push(v); } }); }
    const r = []; for (let x = b; x; x = prev[x]) r.unshift(x); return r;
  }

  // ── Dibujar el tablero ──
  function dibujarTablero() {
    const cx = 2100, cy = 1540, rx = 1700, ry = 1150;
    let s = E.DEFS;
    s += `<rect width="4200" height="2970" fill="#a9c7c4"/><rect width="4200" height="2970" fill="url(#olasE)"/>`;
    s += `<text x="3700" y="260" text-anchor="middle" font-family="Cinzel" font-size="64" font-weight="800" fill="#23484e">Mar extracelular</text>`;
    s += `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="url(#perg)"/>`;
    // glucocáliz: estandartes solo por fuera
    for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8 + .2, x = cx + (rx + 70) * Math.cos(a), y = cy + (ry + 70) * Math.sin(a); s += `<g transform="translate(${x.toFixed(0)} ${y.toFixed(0)}) rotate(${(a * 180 / Math.PI + 90).toFixed(0)})"><line y1="0" y2="-80" stroke="#2e1f0c" stroke-width="5"/><path d="M0 -80 l44 12 l-44 12 z" fill="#7b4bb7" stroke="#2e1f0c" stroke-width="2"/></g>`; }
    s += E.bicapa(cx, cy, rx, ry, 230, 22, 74);                          // MURALLA = bicapa lipídica
    // proteínas integrales: torres que atraviesan la bicapa
    [0.9, 2.1, 2.9, 4.0, 5.2].forEach((a) => { const x = cx + rx * Math.cos(a), y = cy + ry * Math.sin(a); s += `<g transform="translate(${x.toFixed(0)} ${y.toFixed(0)}) rotate(${(a * 180 / Math.PI + 90).toFixed(0)})"><rect x="-34" y="-70" width="68" height="140" rx="22" fill="#8fb4d9" stroke="#2e1f0c" stroke-width="5"/></g>`; });
    // caminos (tierra) y calzadas de microtúbulos (tubos de tubulina)
    const curva = (a, b, k = .12) => { const A = LUGARES[a], B = LUGARES[b], mx = (A.x + B.x) / 2 - (B.y - A.y) * k, my = (A.y + B.y) / 2 + (B.x - A.x) * k; return `M${A.x} ${A.y} Q${mx.toFixed(0)} ${my.toFixed(0)} ${B.x} ${B.y}`; };
    CAMINOS.forEach(([a, b]) => { const d = curva(a, b); s += `<path d="${d}" fill="none" stroke="#7a5a2a" stroke-width="40" stroke-linecap="round" opacity=".55"/><path d="${d}" fill="none" stroke="#d9bd84" stroke-width="28" stroke-linecap="round" stroke-dasharray="2 36"/>`; });
    CALZADAS.forEach(([a, b]) => { const d = curva(a, b, 0); s += `<path d="${d}" fill="none" stroke="#2e1f0c" stroke-width="54" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#8fb4d9" stroke-width="42" stroke-linecap="round"/><path d="${d}" fill="none" stroke="#5d7fa8" stroke-width="42" stroke-dasharray="10 22"/>`; });
    // edificios (estructura real) y estandartes con su nombre
    Object.entries(LUGARES).forEach(([k, L]) => {
      const [x, y, e] = L.dib;
      s += `<g transform="translate(${x} ${y})">${E.D[k](e)}</g>`;
      const [ex, ey] = L.et, w = Math.max(L.nombre.length, L.real.length) * 21 + 60;
      s += `<g transform="translate(${ex} ${ey})"><path d="M${-w / 2} -34 h${w} l-22 34 l22 34 h${-w} l22 -34 z" fill="#f3e3bf" stroke="#2e1f0c" stroke-width="4"/>` +
        `<text y="-4" text-anchor="middle" font-family="Cinzel" font-size="36" font-weight="800" fill="#2e1f0c">${esc(L.nombre)}</text>` +
        `<text y="26" text-anchor="middle" font-family="Cormorant Garamond, serif" font-size="28" font-style="italic" fill="#5a3b14">${esc(L.real)}</text></g>`;
    });
    $('rutas').innerHTML = s;
    // zonas pulsables
    Object.entries(LUGARES).forEach(([k, L]) => {
      const b = document.createElement('button');
      b.className = 'lugar'; b.dataset.k = k;
      b.style.left = (L.x / 42) + '%'; b.style.top = (L.y / 29.7) + '%';
      b.setAttribute('aria-label', `${L.nombre} (${L.real})`);
      b.addEventListener('click', () => caminar(k));
      b.addEventListener('mouseenter', () => rotulo(k));
      b.addEventListener('mouseleave', () => { const r = document.querySelector('.rotulo'); if (r) r.remove(); });
      $('tablero').appendChild(b);
    });
    const p = document.createElement('div');
    p.className = 'peon'; p.id = 'peon';
    p.innerHTML = `<svg class="cuerpo" viewBox="0 0 100 120"><path d="M50 4 L92 18 V58 C92 88 70 106 50 116 C30 106 8 88 8 58 V18 Z" fill="#c8952c" stroke="#2e1f0c" stroke-width="6"/><path d="M50 18 L80 28 V58 C80 80 64 94 50 102 C36 94 20 80 20 58 V28 Z" fill="#8e2a1c"/><path d="M50 30 v60 M30 52 h40" stroke="#f1c35a" stroke-width="9" stroke-linecap="round"/></svg>`;
    $('tablero').appendChild(p);
  }
  function rotulo(k) {
    const L = LUGARES[k]; let r = document.querySelector('.rotulo'); if (r) r.remove();
    r = document.createElement('div'); r.className = 'rotulo'; r.textContent = `${L.nombre} · ${L.real}`;
    r.style.left = (L.x / 42) + '%'; r.style.top = (L.y / 29.7 + 4) + '%'; $('tablero').appendChild(r);
  }
  function flotante(k, texto) {
    const L = LUGARES[k], f = document.createElement('div');
    f.className = 'flotante'; f.textContent = texto; f.style.left = (L.x / 42) + '%'; f.style.top = (L.y / 29.7) + '%';
    $('tablero').appendChild(f); setTimeout(() => f.remove(), 1700);
  }
  function colocarPeon(k) { const L = LUGARES[k], p = $('peon'); p.style.left = (L.x / 42) + '%'; p.style.top = (L.y / 29.7) + '%'; }

  // ══ ESTADO DE LA PARTIDA ══
  let S = null, ocupado = false;
  // si se toca un edificio mientras el juego está ocupado, el guardián irá en cuanto termine
  setInterval(() => { if (S && S.pendiente && !ocupado && !document.querySelector('.velo, .llega')) { const d = S.pendiente; S.pendiente = null; caminar(d); } }, 200);
  function caminar(destino) {
    if (!S) return;
    if (ocupado || document.querySelector('.velo, .llega')) { S.pendiente = destino; return; }
    if (destino === S.pos) { llegar(destino); return; }
    const r = ruta(S.pos, destino);
    ocupado = true; $('peon').classList.add('anda');
    let i = 1;
    const paso = () => {
      if (i >= r.length) { $('peon').classList.remove('anda'); ocupado = false; S.pos = destino; llegar(destino); return; }
      colocarPeon(r[i]); sPaso(); i++; setTimeout(paso, 340);
    };
    paso();
  }
  function llegar(k) { if (S.pantalla.llegar) S.pantalla.llegar(k); }
  function marcarObjetivo(k) { document.querySelectorAll('.lugar').forEach((b) => b.classList.toggle('objetivo', b.dataset.k === k)); }
  function marcarHecho(k) { const b = document.querySelector(`.lugar[data-k="${k}"]`); if (b) b.classList.add('hecho'); }
  function setPista(t) { $('pista').textContent = t; }
  function error() { S.errores++; $('errores').textContent = S.errores; sKo(); }
  function inventario() {
    const I = { glucosa: ['⬡', 'glucosa'], aa: ['🔸', 'aminoácidos'], nuc: ['🧩', 'nucleótidos'], arnm: ['📜', 'ARNm'], prot: ['⚙️', 'proteína'], protM: ['🎁', 'proteína madura'], lip: ['💧', 'lípidos'], tub: ['🧵', 'tubulina'] };
    const items = Object.entries(S.inv).filter(([, v]) => v > 0);
    $('panelInv').classList.toggle('oculto', !S.pantalla.conInventario);
    $('inventario').innerHTML = items.length ? items.map(([k, v]) => `<span class="ficha" data-f="${k}"><i>${I[k][0]}</i>${v} ${I[k][1]}</span>`).join('') : '<em>Vacío</em>';
  }
  function ganar(k, f, n) { S.inv[f] = (S.inv[f] || 0) + n; inventario(); const el = document.querySelector(`.ficha[data-f="${f}"]`); if (el) el.classList.add('pop'); flotante(k, `${n > 0 ? '+' : ''}${n} ${NOMBRE_F[f] || f}`); }
  function objetivos(lista, actual) {
    $('objetivos').innerHTML = lista.map((t, i) => `<li class="${i < actual ? 'ok' : i === actual ? 'ahora' : ''}">${esc(t)}</li>`).join('');
  }

  // ══ VENTANAS (modal) ══
  function modal(html, opciones = {}) {
    cerrarModal();
    const v = document.createElement('div');
    v.className = 'velo'; v.innerHTML = `<div class="modal perg" role="dialog" aria-modal="true">${html}</div>`;
    $('capa').appendChild(v);
    const btn = v.querySelector('button, textarea'); if (btn && !opciones.sinFoco) setTimeout(() => btn.focus(), 50);
    return v.querySelector('.modal');
  }
  let liberar3D = null;
  function cerrarModal() { if (liberar3D) { liberar3D(); liberar3D = null; } $('capa').innerHTML = ''; }

  // ── Pergamino de misión: cae, se desenrolla, se sella y vuela al panel de la misión ──
  function pergaminoMision(titulo, texto, etiqueta = 'Nueva misión') {
    return new Promise((fin) => {
      ocupado = true;
      const v = document.createElement('div');
      v.className = 'llega';
      v.innerHTML = `<div class="rollo"><div class="papel"><span class="sello lacre">✠</span><div class="sub">${esc(etiqueta)}</div><h2>${esc(titulo)}</h2><p>${esc(texto)}</p>
        <button class="boton oro">Aceptar la misión</button></div></div>`;
      document.body.appendChild(v);
      tono(300, .25, 'sine', .08); setTimeout(() => tono(150, .2, 'square', .06), 900);
      const aceptar = () => {
        const destino = $('pista').getBoundingClientRect(), rollo = v.querySelector('.rollo').getBoundingClientRect();
        const dx = destino.left + destino.width / 2 - (rollo.left + rollo.width / 2), dy = destino.top + destino.height / 2 - (rollo.top + rollo.height / 2);
        v.querySelector('.rollo').style.transform = `translate(${dx}px, ${dy}px) scale(.12) rotate(8deg)`;
        v.classList.add('vuela'); sPaso();
        setTimeout(() => { v.remove(); ocupado = false; setPista(texto); $('pista').classList.add('recibida'); setTimeout(() => $('pista').classList.remove('recibida'), 900); fin(); }, 650);
      };
      v.querySelector('button').addEventListener('click', aceptar);
      setTimeout(() => v.querySelector('button').focus(), 1200);
    });
  }
  function confeti() {
    const col = ['#c8952c', '#8e2a1c', '#2f62d6', '#1f8a5b', '#f1c35a'];
    for (let i = 0; i < 70; i++) {
      const c = document.createElement('div'); c.className = 'confeti';
      c.style.left = Math.random() * 100 + 'vw'; c.style.background = col[i % 5];
      c.style.animationDuration = 1.6 + Math.random() * 1.6 + 's'; c.style.animationDelay = Math.random() * .5 + 's';
      document.body.appendChild(c); setTimeout(() => c.remove(), 4000);
    }
  }
  const dibujoGrande = (k, e = .42) => `<svg viewBox="-330 -260 660 560" width="220" height="186" aria-hidden="true">${E.DEFS}${E.D[k](e * 2.2)}</svg>`;

  // ── Ficha de orgánulo con una pregunta rápida ──
  function fichaOrganulo(k, tipo) {
    return new Promise((fin) => {
      const L = LUGARES[k], o = ORG[L.org];
      const otros = F.organulos.filter((x) => x !== o);
      let pregunta, correcta, opciones;
      if (tipo === 'membranas') {
        pregunta = '¿Cuántas membranas rodean esta estructura?';
        correcta = String(o.membranas);
        opciones = ['0', '1', '2'].map((v) => [v, v === '0' ? 'Ninguna: no está rodeada de membrana' : v === '1' ? 'Una membrana' : 'Dos membranas']);
      } else if (tipo === 'poder') {
        pregunta = '¿Cuál de estas palabras pertenece a esta estructura?';
        correcta = barajar(o.poder)[0];
        const ajenas = barajar(otros.flatMap((x) => x.poder).filter((p) => !o.poder.includes(p))).slice(0, 3);
        opciones = barajar([correcta, ...ajenas]).map((v) => [v, v]);
      } else {
        pregunta = '¿Con qué otras partes de la fortaleza se relaciona?';
        correcta = o.conexion;
        opciones = barajar([o.conexion, ...barajar(otros.map((x) => x.conexion)).slice(0, 2)]).map((v) => [v, v]);
      }
      const m = modal(`<div class="sub">Ficha de la fortaleza</div><h2>${esc(L.nombre)} = ${esc(o.organulo)}</h2><span class="sello">${o.membranas}</span>
        <div class="carta-org"><div class="anillos"><div class="m3d" id="m3d">${dibujoGrande(k)}</div>${window.Modelos3D && Modelos3D.tiene(k) ? '<small class="gira">🖐 Gira la maqueta y acércala para ver su ultraestructura</small>' : ''}<div class="cuenta"><b>${o.membranas}</b>membrana${o.membranas === 1 ? '' : 's'}</div></div>
        <div><p class="anat"><b>Anatomía:</b> ${esc(o.anatomia)}</p><p class="chips">${o.poder.map((p) => `<span class="chip">${esc(p)}</span>`).join('')}</p></div></div>
        <hr style="border:0;border-top:2px dashed #b99b62;margin:14px 0">
        <p><b>Prueba del guardián:</b> ${pregunta}</p><div class="opciones" id="opsF"></div><p class="msg" id="msgF"></p><div class="acciones" id="accF"></div>`);
      // la pregunta se tapa la respuesta: se oculta la información que la delata
      if (tipo === 'membranas') ['.cuenta', '.sello', '.anat'].forEach((q) => { m.querySelector(q).style.visibility = 'hidden'; });
      if (window.Modelos3D && Modelos3D.tiene(k)) Modelos3D.montar($('m3d'), k).then((d) => { liberar3D = d; }).catch(() => { /* sin 3D: queda el dibujo */ });
      if (tipo === 'poder') m.querySelector('.chips').style.visibility = 'hidden';
      let fallos = 0;
      opciones.forEach(([v, t]) => {
        const b = document.createElement('button'); b.className = 'op'; b.textContent = t;
        b.addEventListener('click', () => {
          if (v === correcta) {
            b.classList.add('ok'); sOk(); m.querySelectorAll('.op').forEach((x) => { x.disabled = true; });
            ['.cuenta', '.sello', '.chips', '.anat'].forEach((q) => { m.querySelector(q).style.visibility = ''; });
            $('msgF').textContent = fallos ? '¡Correcto ahora!' : '¡Correcto!'; $('msgF').className = 'msg ok';
            const sig = document.createElement('button'); sig.className = 'boton oro'; sig.textContent = 'Seguir la misión ⟶';
            sig.addEventListener('click', () => { cerrarModal(); fin(fallos); });
            $('accF').appendChild(sig); sig.focus();
          } else { fallos++; error(); b.classList.add('ko'); b.disabled = true; $('msgF').textContent = 'No es esa. Vuelve a intentarlo.'; $('msgF').className = 'msg ko'; }
        });
        $('opsF').appendChild(b);
      });
    });
  }

  // ── Motor de palabras clave (el mismo criterio que «Contesta y corrígete») ──
  const VACIAS = new Set('de del la el los las lo le un una unos unas y o e u ni a al en por para con sin su sus se que es son como mas etc ya entre sobre cada'.split(' '));
  const NUMS = { uno: '1', una: '1', dos: '2', tres: '3', cuatro: '4', cinco: '5', seis: '6', nueve: '9' };
  const normal = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const palabras = (s) => (normal(s).match(/[a-zñ0-9]+/g) || []).map((w) => NUMS[w] || w);
  const singular = (w) => w.length > 4 && /[^aeiou]es$/.test(w) ? w.slice(0, -2) : w.length > 3 && /s$/.test(w) ? w.slice(0, -1) : w;
  function parecida(k, a) {
    if (k === a) return true; if (k.length <= 3 || a.length <= 3) return false;
    k = singular(k); a = singular(a); if (k === a) return true;
    let cp = 0; while (cp < k.length && cp < a.length && k[cp] === a[cp]) cp++;
    if (k.length <= 4) return cp === k.length && a.length <= k.length + 1;
    const corta = Math.min(k.length, a.length);
    return cp >= corta - 2 && cp >= 4 && Math.abs(k.length - a.length) <= 3 || cp >= Math.max(6, Math.ceil(0.75 * k.length));
  }
  function contiene(clave, resp) {
    return clave.split(/\s+o\s+|\//).some((alt) => {
      const ws = palabras(alt).filter((w) => !VACIAS.has(w));
      if (!ws.length) return false;
      const n = ws.filter((w) => resp.some((a) => parecida(w, a))).length;
      return n / ws.length >= (ws.length <= 2 ? 1 : .67);
    });
  }

  // ── La Prueba del Tribunal: escribir la respuesta con las palabras clave ──
  function tribunal(mazo, segundos = 60, filtro = () => true) {
    return new Promise((fin) => {
      const todas = F.preguntas.filter((q) => (!mazo || q.mazo === mazo) && filtro(q));
      const pool = todas.filter((q) => !S.usadas.has(q.id));
      const q = barajar(pool.length ? pool : todas)[0];
      S.usadas.add(q.id);
      const M = F.mazos[q.mazo];
      const m = modal(`<div class="tribunal"><div class="sub">Prueba del Tribunal · mazo ${q.mazo} · ${esc(M.nombre)}</div><h2>El Tribunal pregunta</h2>
        <span class="sello" style="background:radial-gradient(circle at 35% 30%, ${M.color}, #2e1f0c)">${q.mazo}</span>
        <p class="pregunta">${esc(q.pregunta)}</p>
        <p style="font-size:.95rem;color:#5a3b14">Escribe tu respuesta. Como en la PAU, cuentan las <b>palabras clave exactas</b> (${q.claves.length}).</p>
        <div class="reloj"><span>⏳</span><div class="arena"><span id="arena" style="width:100%"></span></div><span id="seg">${segundos}</span></div>
        <textarea id="respT" aria-label="Tu respuesta al Tribunal" placeholder="Escribe aquí tu respuesta…"></textarea>
        <div class="acciones"><button class="boton" id="presentar">⚖ Presentar ante el Tribunal</button></div><div id="veredicto"></div></div>`);
      let t = segundos;
      const reloj = setInterval(() => { t--; $('seg').textContent = t; $('arena').style.width = (100 * t / segundos) + '%'; if (t <= 5 && t > 0) tono(880, .05, 'square', .04); if (t <= 0) juzgar(); }, 1000);
      function juzgar() {
        clearInterval(reloj);
        const resp = palabras($('respT').value);
        const res = q.claves.map((k) => [k, contiene(k, resp)]);
        const n = res.filter((r) => r[1]).length;
        const nivel = n === q.claves.length ? 'todas' : n ? 'algunas' : 'ninguna';
        S.clavesOk += n; S.clavesTot += q.claves.length;
        if (S.equipos) { const e = S.equipos[S.turnoEq]; e.claves += n; e.tot += q.claves.length; } $('claves').textContent = `${S.clavesOk}/${S.clavesTot}`;
        res.filter((r) => !r[1]).forEach((r) => S.olvidadas.push(r[0]));
        $('presentar').disabled = true; $('respT').readOnly = true;
        (nivel === 'ninguna' ? sKo : sOk)();
        $('veredicto').innerHTML = `<p class="msg ${nivel === 'ninguna' ? 'ko' : 'ok'}">${nivel === 'todas' ? '⚖ ¡El Tribunal da por buena la prueba! Has dicho todas las palabras clave.' : nivel === 'algunas' ? '⚖ Prueba superada, pero incompleta: te ha faltado alguna palabra clave.' : '⚖ El Tribunal no acepta la respuesta: no aparece ninguna palabra clave.'}</p>
          <ul class="veredicto">${res.map(([k, ok]) => `<li class="${ok ? 'si' : 'no'}">${ok ? '✔' : '✘'} ${esc(k)}</li>`).join('')}</ul>
          <div class="respuesta"><b>Respuesta del Tribunal:</b> ${esc(q.respuesta)}</div>
          <div class="acciones"><button class="boton oro" id="trSig">Continuar ⟶</button></div>`;
        $('trSig').addEventListener('click', () => { cerrarModal(); fin(nivel); });
        $('trSig').focus();
      }
      $('presentar').addEventListener('click', juzgar);
    });
  }

  // ══ PANTALLA 1 · Conoce tu fortaleza ══
  const P1 = {
    id: 1, titulo: 'Conoce tu fortaleza', escenario: 'animal',
    resumen: 'Recorre la fortaleza y descubre qué orgánulo es cada edificio: su estructura y su función.',
    pistas: [
      ['biblioteca', 'Busca la torre de doble muralla donde se guardan los planos de todo el reino: el ADN.', 'membranas'],
      ['forja', 'Ahora la forja cubierta de ribosomas, comunicada con la envoltura nuclear, donde se fabrican las proteínas que saldrán de la fortaleza.', 'poder'],
      ['golgi', 'Encuentra el puerto que recibe esas proteínas por su cara cis, las modifica y las despacha en vesículas por su cara trans.', 'conexion'],
      ['fragua', 'Ve a la fragua de doble muralla, con la interior plegada en crestas, donde se obtiene la mayor parte del ATP del reino.', 'membranas'],
      ['alquimia', 'Busca el taller de túbulos sin ribosomas donde se fabrican lípidos y se neutralizan venenos.', 'poder'],
      ['mazmorra', 'Encuentra la mazmorra ácida, llena de enzimas digestivas (hidrolasas), donde se destruye lo que entra o lo que ya no sirve.', 'conexion'],
      ['centrosoma', 'Busca la torre de los dos centriolos perpendiculares, cada uno de 9 tripletes de microtúbulos, que organiza el huso.', 'membranas'],
      ['citosol', 'Ve a la plaza abierta donde trabajan los ribosomas libres y donde la glucosa empieza a degradarse (glucólisis).', 'poder'],
      ['permeasas', 'Termina en la muralla: la puerta por la que entran sustancias a favor de su gradiente gracias a proteínas transportadoras.', 'poder'],
    ],
    empezar() {
      S.paso = 0; S.pos = 'muelle'; colocarPeon('muelle');
      this.siguiente();
    },
    siguiente() {
      if (S.paso >= this.pistas.length) return terminar();
      const [k, t] = this.pistas[S.paso];
      objetivos(this.pistas.map(([x], i) => i < S.paso ? `${LUGARES[x].nombre} = ${LUGARES[x].real}` : `Pista ${i + 1}`), S.paso);
      marcarObjetivo(null);
      pergaminoMision(`Pista ${S.paso + 1} de ${this.pistas.length}`, t, 'El Consejo de la Fortaleza te encarga');
    },
    pista() { S.pistasUsadas++; marcarObjetivo(this.pistas[S.paso][0]); },
    async llegar(k) {
      const [obj, , tipo] = this.pistas[S.paso] || [];
      if (k !== obj) { flotante(k, 'No es aquí'); rotulo(k); setTimeout(() => { const r = document.querySelector('.rotulo'); if (r) r.remove(); }, 1600); return; }
      ocupado = true; sOk(); marcarObjetivo(null);
      await fichaOrganulo(k, tipo);
      ocupado = false; marcarHecho(k); S.paso++; this.siguiente();
    },
    estrellas: () => (S.errores === 0 && S.pistasUsadas === 0 ? 3 : S.errores + S.pistasUsadas <= 3 ? 2 : 1),
  };

  // ══ PANTALLA 2 · La vida en la fortaleza: la primera proteína ══
  const P2 = {
    id: 2, titulo: 'La vida en la fortaleza', escenario: 'animal', conInventario: true,
    resumen: 'Haz entrar los materiales por la muralla, copia un plano del ADN y fabrica tu primera proteína.',
    pasos: [
      ['permeasas', 'La fortaleza necesita materias primas. Ve a la Puerta de las Permeasas y decide por qué puerta de la muralla entra cada sustancia.'],
      ['biblioteca', 'Con los nucleótidos, ve a la Gran Biblioteca y copia el plano del gen en un pergamino de ARNm (transcripción).'],
      ['citosol', 'Lleva el ARNm a la Plaza del Citosol: los ribosomas libres lo leerán para unir los aminoácidos (traducción).'],
    ],
    objetivos: ['Entrar los materiales por la muralla', 'Transcribir el gen en la Gran Biblioteca', 'Traducir el ARNm con los ribosomas libres'],
    empezar() { S.paso = 0; S.pos = 'centrosoma'; S.inv = {}; colocarPeon('centrosoma'); inventario(); this.siguiente(); },
    siguiente() {
      if (S.paso >= this.pasos.length) return terminar();
      objetivos(this.objetivos, S.paso);
      pergaminoMision(this.objetivos[S.paso], this.pasos[S.paso][1], `Misión ${S.paso + 1} de ${this.pasos.length}`).then(() => marcarObjetivo(this.pasos[S.paso][0]));
    },
    pista() { S.pistasUsadas++; marcarObjetivo(this.pasos[S.paso][0]); setPista(this.pasos[S.paso][1] + ' (El edificio brilla en el tablero.)'); },
    async llegar(k) {
      const obj = (this.pasos[S.paso] || [])[0];
      if (k !== obj) { flotante(k, 'Aquí no toca'); return; }
      ocupado = true; marcarObjetivo(null);
      if (S.paso === 0) { await puertasMuralla(); await tribunal('C', 75, (q) => ['C02', 'C03', 'C04'].includes(q.id)); ganar(k, 'nuc', 5); setTimeout(() => ganar(k, 'aa', 4), 450); setTimeout(() => ganar(k, 'glucosa', 1), 900); }
      if (S.paso === 1) { await transcripcion(); await tribunal('B', 75, (q) => ['B05', 'B06', 'B08'].includes(q.id)); ganar(k, 'nuc', -5); setTimeout(() => ganar(k, 'arnm', 1), 450); }
      if (S.paso === 2) { await traduccion(); await tribunal('B', 75, (q) => ['B09', 'B10', 'B11', 'B12'].includes(q.id)); ganar(k, 'arnm', -1); setTimeout(() => ganar(k, 'aa', -4), 300); setTimeout(() => ganar(k, 'prot', 1), 700); }
      ocupado = false; marcarHecho(k); S.paso++; setTimeout(() => this.siguiente(), 900);
    },
    estrellas: () => { const t = S.clavesTot ? S.clavesOk / S.clavesTot : 0; const fallos = S.errores + S.pistasUsadas; return fallos <= 1 && t >= .99 ? 3 : fallos <= 5 && t >= .5 ? 2 : 1; },
  };

  // ── Minijuego: ¿por qué puerta de la muralla entra cada sustancia? ──
  function puertasMuralla() {
    return new Promise((fin) => {
      const PUERTAS = [['bicapa', 'Entre los sillares (bicapa)', 'difusión simple: moléculas pequeñas y sin carga, a favor de gradiente'],
        ['permeasa', 'Puerta de las Permeasas', 'difusión facilitada por proteínas transportadoras, a favor de gradiente, sin gasto de ATP'],
        ['bomba', 'Torre de la Bomba', 'transporte activo: en contra de gradiente, con gasto de ATP']];
      const MOL = barajar([['O₂', 'bicapa'], ['CO₂', 'bicapa'], ['Glucosa', 'permeasa'], ['Aminoácido', 'permeasa'], ['Na⁺ hacia fuera, en contra de su gradiente', 'bomba'], ['K⁺ hacia dentro, en contra de su gradiente', 'bomba']]);
      const m = modal(`<div class="sub">Minijuego · transporte a través de la membrana</div><h2>Las puertas de la muralla</h2>
        <p>Toca una sustancia y después la puerta por la que cruza la membrana. También puedes arrastrarla.</p>
        <div class="moleculas" id="mols">${MOL.map(([n, d], i) => `<button class="mol" data-i="${i}" data-d="${d}">${esc(n)}</button>`).join('')}</div>
        <div class="puertas">${PUERTAS.map(([k, n, t]) => `<div class="puerta" data-p="${k}" tabindex="0" role="button"><h4>${n}</h4><small>${t}</small><div class="moleculas"></div></div>`).join('')}</div>
        <p class="msg" id="msgP"></p><div class="acciones" id="accP"></div>`, { sinFoco: true });
      let sel = null, colocadas = 0;
      const soltar = (mol, puerta) => {
        if (!mol || mol.classList.contains('colocada')) return;
        if (mol.dataset.d === puerta.dataset.p) {
          mol.classList.remove('sel'); mol.classList.add('ok', 'colocada'); puerta.querySelector('.moleculas').appendChild(mol); sOk(); colocadas++;
          $('msgP').textContent = ''; sel = null;
          if (colocadas === MOL.length) {
            $('msgP').textContent = '¡Muralla dominada! La membrana tiene permeabilidad selectiva.'; $('msgP').className = 'msg ok';
            const b = document.createElement('button'); b.className = 'boton oro'; b.textContent = 'Recoger los materiales ⟶';
            b.addEventListener('click', () => { cerrarModal(); fin(); }); $('accP').appendChild(b); b.focus();
          }
        } else {
          error(); mol.classList.add('ko'); setTimeout(() => mol.classList.remove('ko'), 400);
          $('msgP').textContent = mol.dataset.d === 'bomba' ? 'Va en contra de su gradiente: así no puede pasar.' : mol.dataset.d === 'bicapa' ? 'Es pequeña y sin carga: no necesita puerta.' : 'Es polar o grande: necesita una proteína, pero va a favor de gradiente.';
          $('msgP').className = 'msg ko';
        }
      };
      m.querySelectorAll('.mol').forEach((b) => {
        b.addEventListener('click', () => { if (b.classList.contains('colocada')) return; m.querySelectorAll('.mol').forEach((x) => x.classList.remove('sel')); b.classList.add('sel'); sel = b; m.querySelectorAll('.puerta').forEach((p) => p.classList.add('lista')); });
        b.draggable = true; b.addEventListener('dragstart', (ev) => { sel = b; ev.dataTransfer.setData('text', b.dataset.i); });
      });
      m.querySelectorAll('.puerta').forEach((p) => {
        p.addEventListener('click', () => { soltar(sel, p); m.querySelectorAll('.puerta').forEach((x) => x.classList.remove('lista')); });
        p.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); soltar(sel, p); } });
        p.addEventListener('dragover', (ev) => { ev.preventDefault(); p.classList.add('lista'); });
        p.addEventListener('dragleave', () => p.classList.remove('lista'));
        p.addEventListener('drop', (ev) => { ev.preventDefault(); p.classList.remove('lista'); soltar(sel, p); });
      });
    });
  }

  // ── Minijuego: transcripción (ARNm complementario de la hebra molde) ──
  // Gen de muestra: hebra molde 3'-TAC CGA AAG CCT ATT-5' → ARNm 5'-AUG GCU UUC GGA UAA-3'
  const MOLDE = 'TACCGAAAGCCTATT', COMPL = { T: 'A', A: 'U', C: 'G', G: 'C' };
  const ARNM = [...MOLDE].map((b) => COMPL[b]).join('');
  function transcripcion() {
    return new Promise((fin) => {
      const m = modal(`<div class="sub">Minijuego · transcripción</div><h2>Copia el plano en un pergamino</h2>
        <p>La ARN polimerasa lee la hebra molde del ADN en sentido 3' → 5' y fabrica el ARNm 5' → 3' con bases complementarias. <b>Recuerda: en el ARN no hay timina, hay uracilo.</b></p>
        <p style="margin-bottom:0"><b>Hebra molde del ADN</b> (3' → 5')</p><div class="hebra" id="molde"></div>
        <p style="margin:6px 0 0"><b>ARNm</b> (5' → 3')</p><div class="hebra" id="arnm"></div>
        <div class="teclas">${['A', 'U', 'G', 'C'].map((b) => `<button class="tecla base ${b}" data-b="${b}" aria-label="Base ${b}">${b}</button>`).join('')}</div>
        <p class="msg" id="msgT"></p><div class="acciones" id="accT"></div>`, { sinFoco: true });
      const grupos = (txt, cls) => txt.match(/.{3}/g).map((c, i) => `<span class="cod">${[...c].map((b, j) => `<span class="base ${cls ? cls : b}" data-n="${i * 3 + j}">${cls ? '' : b}</span>`).join('')}</span>`).join('');
      $('molde').innerHTML = grupos(MOLDE); $('arnm').innerHTML = grupos(ARNM, 'vacia');
      let pos = 0;
      const marca = () => { m.querySelectorAll('#arnm .base').forEach((b) => b.classList.toggle('actual', +b.dataset.n === pos)); m.querySelectorAll('#molde .base').forEach((b) => b.style.outline = +b.dataset.n === pos ? '3px solid #c8952c' : ''); };
      marca();
      const pulsar = (b) => {
        if (pos >= ARNM.length) return;
        if (b === ARNM[pos]) {
          const casilla = m.querySelector(`#arnm .base[data-n="${pos}"]`); casilla.className = `base ${b}`; casilla.textContent = b; tono(440 + pos * 20, .06); pos++; marca();
          if (pos === ARNM.length) {
            m.querySelectorAll('#molde .base').forEach((x) => { x.style.outline = ''; });
            $('msgT').textContent = '¡Pergamino copiado! ARNm: 5\'-AUG GCU UUC GGA UAA-3\'. Ahora, el Tribunal.'; $('msgT').className = 'msg ok'; sOk();
            const s = document.createElement('button'); s.className = 'boton oro'; s.textContent = 'Ante el Tribunal ⟶';
            s.addEventListener('click', () => { cerrarModal(); fin(); }); $('accT').appendChild(s); s.focus();
          }
        } else { error(); $('msgT').textContent = MOLDE[pos] === 'A' && b === 'T' ? 'En el ARN no hay timina: frente a la A va el uracilo (U).' : `Frente a ${MOLDE[pos]} va su base complementaria.`; $('msgT').className = 'msg ko'; }
      };
      m.querySelectorAll('.tecla').forEach((t) => t.addEventListener('click', () => pulsar(t.dataset.b)));
      const teclado = (ev) => { const k = ev.key.toUpperCase(); if ('AUGC'.includes(k) && k.length === 1) pulsar(k); if (k === 'T') pulsar('T'); };
      document.addEventListener('keydown', teclado);
      const obs = new MutationObserver(() => { if (!document.body.contains(m)) { document.removeEventListener('keydown', teclado); obs.disconnect(); } });
      obs.observe($('capa'), { childList: true });
    });
  }

  // ── Minijuego: traducción con la tabla del código genético ──
  const CODIGO = { AUG: 'Met', GCU: 'Ala', UUC: 'Phe', GGA: 'Gly', UAA: 'STOP', AAA: 'Lys', UGG: 'Trp', CCU: 'Pro', GAU: 'Asp', UUU: 'Phe' };
  function traduccion() {
    return new Promise((fin) => {
      const codones = ARNM.match(/.{3}/g);
      const AAS = barajar([...new Set(Object.values(CODIGO))]);
      const m = modal(`<div class="sub">Minijuego · traducción</div><h2>Los ribosomas leen el pergamino</h2>
        <p>El ribosoma lee el ARNm de 5' a 3', codón a codón, empezando por el codón de inicio <b>AUG</b>. Elige el aminoácido de cada codón con la tabla. El codón de parada no tiene aminoácido: termina la proteína.</p>
        <div class="tabla-cod">${Object.entries(CODIGO).map(([c, a]) => `<div><b>${c}</b> → ${a}</div>`).join('')}</div>
        <div class="cadena" id="cadena">${codones.map((c, i) => `<div style="text-align:center"><div class="hebra" style="margin:0;justify-content:center"><span class="cod">${[...c].map((b) => `<span class="base ${b}">${b}</span>`).join('')}</span></div><div class="aa" data-i="${i}">?</div></div>`).join('')}</div>
        <div class="opciones" id="opsAA">${AAS.map((a) => `<button class="op" data-a="${a}" style="text-align:center">${a}</button>`).join('')}</div>
        <p class="msg" id="msgR"></p><div class="acciones" id="accR"></div>`, { sinFoco: true });
      let i = 0;
      const resalta = () => m.querySelectorAll('.aa').forEach((x) => { x.style.outline = +x.dataset.i === i ? '3px solid #c8952c' : ''; });
      resalta();
      m.querySelectorAll('#opsAA .op').forEach((b) => b.addEventListener('click', () => {
        if (i >= codones.length) return;
        if (b.dataset.a === CODIGO[codones[i]]) {
          const c = m.querySelector(`.aa[data-i="${i}"]`); c.textContent = b.dataset.a; c.classList.add('puesto'); tono(500 + i * 40, .08); i++; resalta();
          if (i === codones.length) {
            $('msgR').textContent = '¡Cadena terminada: el péptido Met-Ala-Phe-Gly, el comienzo de una proteína! Al llegar al codón de parada UAA, la cadena se libera del ribosoma.'; $('msgR').className = 'msg ok'; sOk();
            const s = document.createElement('button'); s.className = 'boton oro'; s.textContent = 'Ante el Tribunal ⟶';
            s.addEventListener('click', () => { cerrarModal(); fin(); }); $('accR').appendChild(s); s.focus();
          }
        } else { error(); b.classList.add('ko'); setTimeout(() => b.classList.remove('ko'), 400); $('msgR').textContent = `Busca ${codones[i]} en la tabla.`; $('msgR').className = 'msg ko'; }
      }));
    });
  }


  // ══════════════════════════════════════════════════════════════
  //  EL REINO: rondas, ATP, Homeostasis, acciones, amenazas y misiones (pantallas 3 a 7)
  //  Reglas del juego de mesa (reglamento.html): 3 acciones por ronda, 1 ATP de gasto basal al final
  //  de cada ronda; en el Tribunal, todas las palabras clave → la acción sale y ganas un sello; algunas →
  //  sale, pero cuesta 1 ATP más; ninguna → falla y pierdes la acción (sin pagar el coste).
  // ══════════════════════════════════════════════════════════════
  // preguntas del Tribunal que corresponden a cada acción (ids de ../datos.js)
  const POOL = {
    transcribir: ['B05', 'B06', 'B07', 'B08', 'A13'], replicar: ['B01', 'B02', 'B03', 'B04', 'B13'],
    traducir: ['B08', 'B09', 'B10', 'B11', 'B12', 'C09', 'A07'], tubulina: ['B11', 'B12', 'B08'],
    madurar: ['C11', 'C05'], respirar: ['D03', 'D04', 'D05', 'D15', 'C17', 'D02', 'D14', 'A14'],
    fermentar: ['D01', 'D06', 'D07', 'D08'], fermentarNAD: ['D07', 'D06'], lipidos: ['C10', 'A04', 'A05', 'A06'], destox: ['C10'],
    fagocitar: ['F07', 'F14', 'C05', 'F01'], digerir: ['C12', 'F07'], autofagia: ['C12'],
    huso: ['C14', 'C15'], citocinesis: ['C15'], virus: ['F10', 'F08', 'F06'], reparar: ['B14', 'B15'],
  };
  const NOMBRE_F = { atp: 'ATP', glucosa: 'glucosa', aa: 'aminoácidos', nuc: 'nucleótidos', arnm: 'ARNm', prot: 'proteína', protM: 'proteína madura', lip: 'lípidos', tub: 'tubulina' };

  async function prueba(clave) { return tribunal(null, 60, (q) => POOL[clave].includes(q.id)); }
  const tiene = (f, n = 1) => (S.inv[f] || 0) >= n;
  function pagar(costes) { Object.entries(costes).forEach(([f, n]) => { if (f === 'atp') S.r.atp -= n; else S.inv[f] -= n; }); }
  function puedePagar(costes, extra = 0) { return Object.entries(costes).every(([f, n]) => f === 'atp' ? S.r.atp >= n + extra : tiene(f, n)); }
  const SINGULAR = { aa: 'aminoácido', nuc: 'nucleótido', lip: 'lípido' };
  const textoCoste = (c) => Object.entries(c).map(([f, n]) => `${n} ${n === 1 && SINGULAR[f] ? SINGULAR[f] : NOMBRE_F[f]}`).join(' + ') || 'gratis';

  function reinoUI() {
    const R = S.r; if (!R) { $('panelReino').classList.add('oculto'); return; }
    $('panelReino').classList.remove('oculto');
    const eq = S.equipos ? `<div class="marcador"><span>Turno de: <b>${esc(S.equipos[S.turnoEq].nombre)}</b></span></div>` : '';
    $('reino').innerHTML = eq +
      `<div class="marcador"><span>⚡ ATP: <b>${R.atp}</b></span><span>Ronda <b>${R.ronda}</b>${S.pantalla.rondas ? ` de ${S.pantalla.rondas}` : ''}</span></div>
       <div class="homeo" title="Homeostasis">${[...Array(10)].map((_, i) => `<span class="${i < R.homeo ? 'vivo' : ''}">♥</span>`).join('')}</div>
       <div class="marcador"><span>Acciones: <b class="acc">${'●'.repeat(Math.max(0, R.acc))}${'○'.repeat(Math.max(0, 3 - R.acc))}</b></span><span>Sellos: <b>${R.sellos}</b> ✠</span></div>
       ${R.activas.length ? `<div class="amenazas">${R.activas.map((a) => `<span class="amenaza">☠ ${esc(a)}</span>`).join('')}</div>` : ''}`;
  }
  function activas() {
    const R = S.r, l = [];
    if (R.m.bacterias) l.push(`${R.m.bacterias} bacteria${R.m.bacterias > 1 ? 's' : ''} junto al Muelle`);
    if (R.m.fagosomas) l.push(`${R.m.fagosomas} fagosoma${R.m.fagosomas > 1 ? 's' : ''} por digerir`);
    if (R.m.virus) l.push('virus: Puerta de las Permeasas cerrada');
    if (R.m.veneno) l.push('veneno en la Plaza del Citosol');
    if (R.m.envejecido) l.push('Fragua envejecida (autofagia)');
    if (R.m.uv) l.push('ADN dañado por UV');
    if (R.t.cianuro) l.push('cianuro: Fragua bloqueada');
    if (R.t.sinO2) l.push('sin O₂: Fragua parada');
    if (R.t.ayuno) l.push('ayuno: sin glucosa en las puertas');
    if (R.t.helada) l.push('helada: recoger cuesta 2 acciones');
    if (R.t.banquete) l.push('banquete: +1 ficha al recoger');
    if (R.t.colchicina) l.push(`colchicina: sin huso (${R.t.colchicina} ronda${R.t.colchicina > 1 ? 's' : ''})`);
    R.activas = l; reinoUI();
  }

  // ── Acciones de cada edificio ──
  function accionesDe(k) {
    const R = S.r, P = S.pantalla, A = [];
    const recoger = (gratis) => ({
      id: gratis ? 'permeasa' : 'bomba', nombre: gratis ? 'Recoger por difusión facilitada' : 'Recoger por transporte activo',
      coste: gratis ? {} : { atp: 1 }, acciones: R.t.helada ? 2 : 1,
      info: gratis ? '2 fichas a favor de gradiente, sin gastar ATP' : '3 fichas en contra de gradiente, gastando ATP',
      bloqueo: () => (gratis && R.m.virus ? 'Un virus ha cerrado la puerta' : null),
      hace: async () => elegirFichas(k, (gratis ? 2 : 3) + (R.t.banquete ? 1 : 0)),
    });
    if (k === 'permeasas') A.push(recoger(true));
    if (k === 'bomba') A.push(recoger(false));
    if (k === 'biblioteca') {
      A.push({ id: 'transcribir', nombre: 'Transcribir un ARNm', coste: { nuc: 1, atp: 1 }, trib: 'transcribir', info: 'copia un gen en un pergamino de ARNm',
        hace: async () => { if (R.m.uv) { R.m.uv = false; flotante(k, 'ARNm defectuoso (UV)'); sKo(); return; } ganar(k, 'arnm', 1); marcaHecho('transcribir'); } });
      if (R.m.uv) A.push({ id: 'reparar', nombre: 'Reparar el ADN dañado', coste: { atp: 1 }, trib: 'reparar', info: 'los mecanismos de reparación corrigen el daño', hace: async () => { R.m.uv = false; flotante(k, 'ADN reparado'); } });
      if (P.division) A.push({ id: 'replicar', nombre: 'Replicar el ADN (fase S)', coste: { nuc: 2, atp: 2 }, trib: 'replicar', info: 'duplica el ADN antes de dividirse',
        antes: () => (S.vistos.replicacion ? null : replicacionMini()), bloqueo: () => (R.adn ? 'El ADN ya está replicado' : null), hace: async () => { R.adn = true; flotante(k, 'ADN replicado'); marcaHecho('replicar'); } });
    }
    if (k === 'forja') A.push({ id: 'traducir', nombre: 'Traducir: proteína de secreción o de membrana', coste: { arnm: 1, aa: 2, atp: 1 }, trib: 'traducir', info: 'los ribosomas del RER sintetizan la proteína dentro del retículo', hace: async () => { ganar(k, 'prot', 1); marcaHecho('traducir'); } });
    if (k === 'golgi') A.push({ id: 'madurar', nombre: 'Madurar y empaquetar la proteína', coste: { prot: 1, atp: 1 }, trib: 'madurar', info: 'glucosilación y envío en vesículas por la cara trans', hace: async () => { ganar(k, 'protM', 1); marcaHecho('madurar'); } });
    const lipido = !tiene('glucosa') && tiene('lip');
    if (k === 'fragua') A.push({ id: 'respirar', nombre: lipido ? 'Respirar un lípido (β-oxidación de los ácidos grasos)' : 'Respirar una glucosa', coste: lipido ? { lip: 1 } : { glucosa: 1 }, trib: 'respirar', info: '+4 ATP (respiración aerobia)',
      antes: () => (S.vistos.rutaGlucosa || !P.rutaGlucosa ? null : rutaGlucosaMini()),
      bloqueo: () => (R.t.cianuro ? 'El cianuro bloquea la cadena respiratoria' : R.t.sinO2 ? 'Sin O₂, último aceptor de electrones, no hay respiración' : R.m.envejecido ? 'La Fragua está envejecida: autofagia en la Mazmorra' : null),
      hace: async () => { R.atp += 4; flotante(k, '+4 ATP'); marcaHecho('respirar'); } });
    if (k === 'citosol') {
      A.push({ id: 'fermentar', nombre: 'Fermentar (fermentación láctica)', coste: { glucosa: 1 }, trib: R.t.sinO2 || R.t.cianuro ? 'fermentarNAD' : 'fermentar', info: 'regenera el NAD⁺ sin O₂: la glucólisis sigue dando ATP',
        antes: () => (S.vistos.fermentacion ? null : fermentacionMini()), hace: async () => { R.atp += 1; flotante(k, '+1 ATP'); marcaHecho('fermentar'); } });
      if (P.division) A.push({ id: 'tubulina', nombre: 'Ribosomas libres: fabricar tubulina', coste: { arnm: 1, aa: 2, atp: 1 }, trib: 'tubulina', info: 'proteína del citosol para los microtúbulos del huso', hace: async () => { ganar(k, 'tub', 1); marcaHecho('tubulina'); } });
      if (S.misionesActivas && S.misionesActivas.includes('reservas')) A.push({ id: 'glucogeno', nombre: 'Guardar reservas: glucógeno', coste: { glucosa: 3, atp: 1 }, info: 'polisacárido de reserva animal', hace: async () => { completarMision('reservas'); R.atp += 2; } });
    }
    if (k === 'alquimia') {
      A.push({ id: 'lipidos', nombre: 'Fabricar lípidos', coste: { glucosa: 1, atp: 1 }, trib: 'lipidos', info: '+2 lípidos (REL)', hace: async () => { ganar(k, 'lip', 2); } });
      if (R.m.veneno) A.push({ id: 'destox', nombre: 'Destoxificar el veneno', coste: { atp: 1 }, trib: 'destox', info: 'el REL neutraliza sustancias tóxicas', hace: async () => { R.m.veneno = false; flotante(k, 'Veneno neutralizado'); marcaHecho('destox'); } });
    }
    if (k === 'muelle') {
      if (tiene('protM') && S.misionesActivas && S.misionesActivas.includes('hormona')) A.push({ id: 'exocitosis', nombre: 'Exocitosis: secretar la hormona', coste: { protM: 1 }, info: 'la vesícula se fusiona con la membrana', hace: async () => { flotante(k, '¡Hormona secretada!'); completarMision('hormona'); } });
      if (R.m.virus) A.push({ id: 'virus', nombre: 'Mostrar en la membrana las proteínas del virus', coste: { protM: 1 }, trib: 'virus', info: 'para que los linfocitos T citotóxicos reconozcan la célula infectada', hace: async () => { R.m.virus = false; flotante(k, 'Virus eliminado'); marcaHecho('virus'); } });
      if (R.m.bacterias) A.push({ id: 'fagocitar', nombre: 'Capturar una bacteria (fagocitosis)', coste: { atp: 1 }, trib: 'fagocitar', info: 'se engloba en un fagosoma: llévalo a la Mazmorra',
        antes: () => (S.vistos.fagocitosis ? null : fagocitosisMini()), hace: async () => { R.m.bacterias--; R.m.fagosomas++; flotante(k, 'Fagosoma formado'); } });
    }
    if (k === 'mazmorra') {
      if (R.m.fagosomas) A.push({ id: 'digerir', nombre: 'Digerir el fagosoma', coste: {}, trib: 'digerir', info: 'los lisosomas se fusionan con él: sus hidrolasas digieren la bacteria', hace: async () => { R.m.fagosomas--; R.digeridas = (R.digeridas || 0) + 1; ganar(k, 'aa', 1); setTimeout(() => ganar(k, 'nuc', 1), 400); } });
      if (R.m.envejecido) A.push({ id: 'autofagia', nombre: 'Autofagia del orgánulo envejecido', coste: { atp: 1 }, trib: 'autofagia', info: 'se digiere y recicla el orgánulo viejo', hace: async () => { R.m.envejecido = false; flotante(k, 'Fragua renovada'); } });
      if (tiene('protM') && S.misionesActivas && S.misionesActivas.includes('mazmorra')) A.push({ id: 'entregaM', nombre: 'Entregar enzimas hidrolíticas', coste: { protM: 1 }, info: 'nuevas hidrolasas para el lisosoma', hace: async () => completarMision('mazmorra') });
    }
    if (k === 'centrosoma' && P.division) A.push({ id: 'huso', nombre: 'Montar el huso acromático', coste: { tub: 1, atp: 2 }, trib: 'huso', info: 'los microtúbulos del huso separarán los cromosomas',
      antes: () => (S.vistos.mitosis ? null : mitosisMini()), bloqueo: () => (R.t.colchicina ? 'La colchicina impide polimerizar los microtúbulos' : R.huso ? 'El huso ya está montado' : !R.adn ? 'Primero hay que replicar el ADN' : null), hace: async () => { R.huso = true; flotante(k, 'Huso montado'); marcaHecho('huso'); } });
    if (['permeasas', 'bomba', 'muelle'].includes(k)) {
      if (P.division && R.huso) A.push({ id: 'citocinesis', nombre: 'Citocinesis: anillo contráctil', coste: { atp: 2 }, trib: 'citocinesis', info: 'un anillo de actina y miosina estrangula la célula', hace: async () => { flotante(k, '¡Dos células hijas!'); completarMision('division'); marcaHecho('citocinesis'); } });
      if (tiene('lip', 2) && S.misionesActivas && S.misionesActivas.includes('muralla')) A.push({ id: 'muralla', nombre: 'Reparar la muralla con lípidos', coste: { lip: 2 }, info: 'nuevos fosfolípidos para la bicapa', hace: async () => completarMision('muralla') });
      if (k === 'bomba' && tiene('protM') && S.misionesActivas && S.misionesActivas.includes('bomba')) A.push({ id: 'instalar', nombre: 'Instalar una bomba nueva', coste: { protM: 1 }, info: 'proteína de membrana para el transporte activo', hace: async () => completarMision('bomba') });
    }
    return A;
  }

  // ── Menú de acciones al llegar a un edificio ──
  function menuAcciones(k) {
    const L = LUGARES[k], A = accionesDe(k), R = S.r;
    const m = modal(`<div class="sub">${esc(L.real)}</div><h2>${esc(L.nombre)}</h2>
      <p>Te quedan <b>${R.acc}</b> ${R.acc === 1 ? 'acción' : 'acciones'} esta ronda y tienes <b>${R.atp} ATP</b>.</p>
      <div class="menu-acc">${A.length ? A.map((a, i) => {
        const b = a.bloqueo && a.bloqueo(), pagable = puedePagar(a.coste);
        return `<button class="op acc-op" data-i="${i}" ${b || !pagable ? 'disabled' : ''}><b>${esc(a.nombre)}</b><small>${esc(a.info || '')}</small>
          <span class="coste">Coste: ${esc(textoCoste(a.coste))}${a.acciones > 1 ? ` · ${a.acciones} acciones` : ''}${a.trib ? ' · ⚖ Tribunal' : ''}</span>
          ${b ? `<em class="bloq">✖ ${esc(b)}</em>` : !pagable ? '<em class="bloq">✖ Te faltan fichas o ATP</em>' : ''}</button>`;
      }).join('') : '<p><em>Aquí no hay nada que hacer ahora mismo.</em></p>'}</div>
      <div class="acciones"><button class="boton sec" id="soloMirar">Seguir caminando</button></div>`);
    m.querySelectorAll('.acc-op').forEach((b) => b.addEventListener('click', () => { cerrarModal(); hacer(A[+b.dataset.i], k); }));
    $('soloMirar').addEventListener('click', cerrarModal);
  }
  async function hacer(a, k) {
    const R = S.r; ocupado = true;
    if (a.antes) await a.antes();
    let extra = 0;
    if (a.trib) {
      const r = await prueba(a.trib);
      if (r === 'ninguna') { flotante(k, 'La acción falla'); ocupado = false; return gastar(a.acciones || 1); }
      if (r === 'todas') { R.sellos++; flotante(k, '+1 sello ✠'); }
      if (r === 'algunas') extra = 1;
    }
    if (extra && R.atp < (a.coste.atp || 0) + 1) { R.homeo--; flotante(k, '−1 Homeostasis (sin ATP extra)'); extra = 0; }
    pagar(a.coste); R.atp -= extra; inventario();
    try { await a.hace(); } finally { ocupado = false; }
    inventario(); activas(); sOk();
    if (comprobarFin()) return;
    gastar(a.acciones || 1);
  }
  function gastar(n) { const R = S.r; R.acc -= n; reinoUI(); if (R.acc <= 0) { ocupado = true; setTimeout(() => { ocupado = false; finRonda(); }, 500); } }

  // ── Elegir las fichas al recoger en una puerta ──
  function elegirFichas(k, n) {
    return new Promise((fin) => {
      const ops = [['glucosa', '⬡ Glucosa'], ['aa', '🔸 Aminoácido'], ['nuc', '🧩 Nucleótido']].filter(([f]) => !(f === 'glucosa' && S.r.t.ayuno));
      const elegidas = [];
      const m = modal(`<div class="sub">Recoger en la muralla</div><h2>Elige ${n} fichas</h2>${S.r.t.ayuno ? '<p><b>Ayuno:</b> las puertas no dan glucosa esta ronda.</p>' : ''}
        <div class="opciones">${ops.map(([f, t]) => `<button class="op" data-f="${f}" style="text-align:center">${t}</button>`).join('')}</div>
        <p class="msg" id="msgE">Elegidas: ninguna</p><div class="acciones"><button class="boton oro" id="okE" disabled>Recoger</button></div>`);
      m.querySelectorAll('.op').forEach((b) => b.addEventListener('click', () => {
        if (elegidas.length >= n) return;
        elegidas.push(b.dataset.f); tono(500 + elegidas.length * 60, .06);
        $('msgE').textContent = 'Elegidas: ' + elegidas.map((f) => NOMBRE_F[f]).join(', '); $('okE').disabled = elegidas.length < n;
      }));
      $('okE').addEventListener('click', () => {
        cerrarModal(); elegidas.forEach((f) => { S.inv[f] = (S.inv[f] || 0) + 1; }); inventario();
        elegidas.forEach((f, i) => setTimeout(() => flotante(k, `+1 ${NOMBRE_F[f]}`), i * 250)); fin();
      });
    });
  }

  // ── Fin de ronda: gasto basal, amenazas activas, nueva amenaza ──
  async function finRonda() {
    const R = S.r, P = S.pantalla;
    if (S.equipos && S.turnoEq < S.equipos.length - 1) { S.turnoEq++; R.acc = 3; reinoUI(); await pergaminoMision(`Turno de ${S.equipos[S.turnoEq].nombre}`, 'Vuestro equipo tiene 3 acciones. Elegid bien: la fortaleza es de todos.', 'Cambio de turno'); return; }
    if (S.equipos) S.turnoEq = 0;
    const partes = [];
    if (R.atp > 0) { R.atp--; partes.push('La fortaleza paga 1 ATP de gasto basal.'); } else { R.homeo--; partes.push('¡No queda ATP para el gasto basal! −1 Homeostasis.'); }
    if (R.m.bacterias) { R.homeo -= R.m.bacterias; partes.push(`Las bacterias atacan: −${R.m.bacterias} Homeostasis.`); }
    if (R.m.veneno) { R.homeo--; partes.push('El veneno daña la célula: −1 Homeostasis.'); }
    Object.assign(R.t, { cianuro: false, sinO2: false, ayuno: false, helada: false, banquete: false });
    if (R.t.colchicina) R.t.colchicina--;
    R.ronda++; R.acc = 3; activas();
    if (R.homeo <= 0) return derrota();
    await pergaminoMision(`Fin de la ronda ${R.ronda - 1}`, partes.join(' '), 'Crónica de la fortaleza');
    if (P.rondas && R.ronda > P.rondas) { if (!comprobarFin(true)) derrota('Se acabó el tiempo antes de cumplir la misión.'); return; }
    const am = P.amenazaDe ? P.amenazaDe(R.ronda) : null;
    if (am) await amenaza(am);
    if (R.homeo <= 0) return derrota();
    comprobarFin();
  }
  async function amenaza(nombre) {
    const a = F.amenazas.find((x) => x.nombre === nombre), R = S.r;
    sKo();
    await pergaminoMision(`☠ ${a.nombre}`, `${a.efecto} ¿Por qué? ${a.porque}`, a.tipo === 'suceso' ? 'Suceso' : '¡Amenaza sobre la fortaleza!');
    ({
      'Bacteria invasora': () => { R.m.bacterias++; },
      'Virus en la muralla': () => { R.m.virus = true; },
      'Maldición de la colchicina': () => { R.t.colchicina = 2; },
      'Veneno de cianuro': () => { R.t.cianuro = true; },
      'Falta de oxígeno': () => { R.t.sinO2 = true; },
      'Medio hipotónico': () => { R.homeo -= 2; },
      'Medio hipertónico': () => { R.homeo -= 1; },
      'Helada': () => { R.t.helada = true; },
      'Rayos ultravioleta': () => { R.m.uv = true; },
      'Fiebre muy alta': () => { if (tiene('protM')) S.inv.protM--; else if (tiene('prot')) S.inv.prot--; else R.homeo--; },
      'Ayuno': () => { R.t.ayuno = true; },
      'Veneno liposoluble': () => { R.m.veneno = true; },
      'Orgánulo envejecido': () => { R.m.envejecido = true; },
      'Antibiótico en el medio': () => { if (R.m.bacterias) R.m.bacterias--; },
      'Banquete': () => { R.t.banquete = true; },
    }[nombre] || (() => {}))();
    inventario(); activas();
  }

  // ── Misiones ──
  const MISIONES = {
    hormona: ['Secretar una hormona', 'Biblioteca (ARNm) → Forja del RER (proteína) → Puerto de Golgi (madurar) → Muelle (exocitosis).'],
    mazmorra: ['Rearmar la mazmorra', 'Fabrica enzimas hidrolíticas por la ruta Biblioteca → Forja → Golgi y entrégalas en la Mazmorra.'],
    bomba: ['Instalar una bomba', 'Fabrica una proteína de membrana (Biblioteca → Forja → Golgi) e instálala en la Torre de la Bomba.'],
    muralla: ['Reparar la muralla', 'Fabrica 2 lípidos en el Taller de Alquimia (REL) y entrégalos en cualquier puerta.'],
    reservas: ['Guardar reservas', '3 glucosas + 1 ATP en la Plaza del Citosol para formar glucógeno.'],
    division: ['Expansión del reino (división)', 'Replica el ADN, fabrica tubulina, monta el huso y haz la citocinesis.'],
  };
  function completarMision(id) {
    if (!S.misionesHechas.includes(id)) { S.misionesHechas.push(id); confeti(); sFin(); S.r.homeo = Math.min(10, S.r.homeo + 2); flotante(S.pos, `Misión cumplida: ${MISIONES[id][0]}`); }
    objetivosReino();
  }
  function marcaHecho(id) { S.hechos[id] = true; objetivosReino(); }
  function objetivosReino() {
    const lista = S.pantalla.objetivosR();
    $('objetivos').innerHTML = lista.map(([t, ok]) => `<li class="${ok ? 'ok' : ''}">${esc(t)}</li>`).join('');
  }
  function comprobarFin(finalRondas) {
    const P = S.pantalla;
    if (P.victoria(finalRondas)) { setTimeout(terminar, 600); return true; }
    return false;
  }
  function derrota(motivo) {
    sKo();
    modal(`<div class="sub">La fortaleza ha caído</div><h2>La célula no ha resistido</h2>
      <p>${esc(motivo || 'La Homeostasis ha llegado a cero: la célula ya no puede mantener su equilibrio interno.')}</p>
      <p>Consejo: vigila el ATP (cada ronda cuesta 1) y resuelve primero las amenazas que restan Homeostasis.</p>
      <div class="acciones"><button class="boton oro" id="reintentar">↺ Intentarlo de nuevo</button><button class="boton" id="alMapa2">Mapa de la campaña</button></div>`);
    $('reintentar').addEventListener('click', () => jugar(S.pantalla));
    $('alMapa2').addEventListener('click', volverMapa);
  }
  function iniciarReino(P, inicial) {
    S.r = { atp: inicial.atp, homeo: 10, ronda: 1, acc: 3, sellos: 0, activas: [], m: { bacterias: 0, fagosomas: 0, virus: false, veneno: false, envejecido: false, uv: false }, t: { colchicina: 0 } };
    S.inv = Object.assign({}, inicial.inv); S.hechos = {}; S.misionesHechas = []; S.vistos = {};
    S.pos = inicial.pos || 'citosol'; colocarPeon(S.pos); inventario(); activas(); objetivosReino();
  }

  // ── Minijuego genérico: ordenar pasos tocándolos en orden ──
  function ordenar(titulo, intro, pasos, cierre) {
    return new Promise((fin) => {
      const m = modal(`<div class="sub">Minijuego</div><h2>${esc(titulo)}</h2><p>${intro}</p>
        <ol class="orden-hecho" id="ordHecho"></ol><div class="opciones" id="ordOps">${barajar(pasos.map((p, i) => [p, i])).map(([p, i]) => `<button class="op" data-i="${i}">${esc(p)}</button>`).join('')}</div>
        <p class="msg" id="msgO"></p><div class="acciones" id="accO"></div>`, { sinFoco: true });
      let sig = 0;
      m.querySelectorAll('#ordOps .op').forEach((b) => b.addEventListener('click', () => {
        if (+b.dataset.i === sig) {
          b.disabled = true; b.classList.add('ok'); const li = document.createElement('li'); li.textContent = pasos[sig]; $('ordHecho').appendChild(li); tono(440 + sig * 60, .08); sig++;
          if (sig === pasos.length) { $('msgO').innerHTML = cierre; $('msgO').className = 'msg ok'; sOk(); const c = document.createElement('button'); c.className = 'boton oro'; c.textContent = 'Continuar ⟶'; c.addEventListener('click', () => { cerrarModal(); fin(); }); $('accO').appendChild(c); c.focus(); }
        } else { error(); b.classList.add('ko'); setTimeout(() => b.classList.remove('ko'), 400); $('msgO').textContent = 'Ese no va ahora. Piensa qué ocurre antes.'; $('msgO').className = 'msg ko'; }
      }));
    });
  }
  // ── Minijuego: el ciclo del NAD⁺ (fermentación láctica cuando falta O₂) ──
  // Glucólisis: glucosa → 2 piruvato, con 2 ATP netos y reducción de 2 NAD⁺ a 2 NADH.
  // Sin O₂ la cadena respiratoria no reoxida el NADH; la lactato deshidrogenasa reduce el piruvato a lactato
  // con ese NADH y regenera el NAD⁺ que la glucólisis necesita para seguir funcionando.
  function fermentacionMini() {
    S.vistos.fermentacion = true;
    return new Promise((fin) => {
      const HUECOS = [['h1', '2 piruvato'], ['h2', 'NAD⁺'], ['h3', 'NADH'], ['h4', '2 ATP'], ['h5', 'NADH'], ['h6', 'lactato'], ['h7', 'NAD⁺']];
      const PIEZAS = barajar(['2 piruvato', 'NAD⁺', 'NADH', '2 ATP', 'lactato', 'O₂', 'acetil-CoA']);
      const hueco = (id) => `<span class="hueco-f" data-h="${id}" tabindex="0" role="button">?</span>`;
      const m = modal(`<div class="sub">Minijuego · fermentación láctica</div><h2>Sin oxígeno: el ciclo del NAD⁺</h2>
        <p>Sin O₂, la cadena respiratoria se para y el NADH no puede devolver sus electrones. Sin NAD⁺ libre, la glucólisis también se detendría… salvo que la célula <b>fermente</b>. Toca una pieza y después el hueco donde va (sirven varias veces).</p>
        <div class="ciclo-f">
          <div class="fila-f"><span class="mol-f">glucosa</span><span class="flecha-f">— glucólisis (citosol) →</span>${hueco('h1')}</div>
          <div class="fila-f sub-f">en la glucólisis: ${hueco('h2')} <span class="flecha-f">se reduce a</span> ${hueco('h3')} · y se obtienen ${hueco('h4')} netos</div>
          <div class="fila-f"><span class="mol-f">piruvato</span> + ${hueco('h5')} <span class="flecha-f">— lactato deshidrogenasa →</span> ${hueco('h6')} + ${hueco('h7')}</div>
          <div class="vuelta-f">↺ el NAD⁺ regenerado vuelve a la glucólisis, que puede seguir dando ATP</div>
        </div>
        <div class="moleculas" id="piezasF">${PIEZAS.map((p) => `<button class="mol" data-p="${esc(p)}">${esc(p)}</button>`).join('')}</div>
        <p class="msg" id="msgF2"></p><div class="acciones" id="accF2"></div>`, { sinFoco: true });
      let sel = null, puestas = 0;
      m.querySelectorAll('#piezasF .mol').forEach((b) => b.addEventListener('click', () => { m.querySelectorAll('#piezasF .mol').forEach((x) => x.classList.remove('sel')); b.classList.add('sel'); sel = b.dataset.p; }));
      const poner = (h) => {
        if (!sel || h.classList.contains('ok')) return;
        const bien = HUECOS.find(([id]) => id === h.dataset.h)[1];
        if (sel === bien) {
          h.textContent = sel; h.classList.add('ok'); puestas++; tono(500 + puestas * 50, .08);
          if (puestas === HUECOS.length) {
            $('msgF2').innerHTML = '¡Ciclo cerrado! La fermentación no obtiene más energía: su papel es <b>regenerar el NAD⁺</b> para que la glucólisis siga dando 2 ATP por glucosa (frente a unos 36-38 de la respiración aerobia). En las levaduras, la fermentación alcohólica da etanol y CO₂.';
            $('msgF2').className = 'msg ok'; sOk();
            const c = document.createElement('button'); c.className = 'boton oro'; c.textContent = 'Continuar ⟶';
            c.addEventListener('click', () => { cerrarModal(); fin(); }); $('accF2').appendChild(c); c.focus();
          }
        } else {
          error(); h.classList.add('ko'); setTimeout(() => h.classList.remove('ko'), 400);
          $('msgF2').textContent = sel === 'O₂' ? 'Precisamente falta el O₂: por eso la célula fermenta.' : sel === 'acetil-CoA' ? 'El acetil-CoA se forma en la mitocondria cuando hay O₂; en la fermentación el piruvato no entra en ella.' : 'Esa pieza no va en ese hueco.';
          $('msgF2').className = 'msg ko';
        }
      };
      m.querySelectorAll('.hueco-f').forEach((h) => { h.addEventListener('click', () => poner(h)); h.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); poner(h); } }); });
    });
  }
  async function rutaGlucosaMini() {
    S.vistos.rutaGlucosa = true;
    await ordenar('La ruta de la glucosa en la Fragua', 'Ordena las etapas de la <b>respiración celular aerobia</b> de una glucosa, de la primera a la última.',
      ['Glucólisis en el citosol: glucosa → 2 piruvatos', 'Descarboxilación oxidativa del piruvato en la matriz: acetil-CoA', 'Ciclo de Krebs en la matriz mitocondrial: CO₂, NADH y FADH₂',
        'Cadena respiratoria en la membrana interna (crestas): el O₂ acepta los electrones y se forma agua', 'ATP sintasa: los protones vuelven a la matriz y se fabrica ATP (fosforilación oxidativa)'],
      'Por eso la respiración aerobia rinde unos 36-38 ATP por glucosa y la fermentación solo 2: la glucosa se oxida por completo hasta CO₂ y agua.');
  }
  async function fagocitosisMini() {
    S.vistos.fagocitosis = true;
    await ordenar('Cómo se digiere a un invasor', 'Ordena los pasos de la <b>fagocitosis</b>, como en un macrófago.',
      ['Reconocimiento y adhesión de la bacteria a la membrana', 'Emisión de pseudópodos que la engloban: se forma el fagosoma', 'Fusión del fagosoma con los lisosomas: fagolisosoma',
        'Digestión por las hidrolasas ácidas', 'Expulsión de los restos no digeridos por exocitosis'],
      'Así actúan los fagocitos (macrófagos y neutrófilos) en la defensa inespecífica.');
  }
  async function mitosisMini() {
    S.vistos.mitosis = true;
    await ordenar('Las fases de la división', 'Ordena las fases de la <b>mitosis</b> y la citocinesis de una célula animal.',
      ['Profase: los cromosomas se condensan, desaparece la envoltura nuclear y se forma el huso', 'Metafase: los cromosomas se alinean en la placa ecuatorial',
        'Anafase: las cromátidas hermanas se separan hacia los polos', 'Telofase: se forma de nuevo la envoltura nuclear y los cromosomas se descondensan',
        'Citocinesis: un anillo contráctil de actina y miosina estrangula la célula'],
      'Resultado: dos células hijas con la misma información genética que la madre.');
  }
  function replicacionMini() {
    S.vistos.replicacion = true;
    return new Promise((fin) => {
      const dib = (a, b) => `<svg viewBox="0 0 60 120" width="46" height="92"><rect x="8" y="6" width="14" height="108" rx="4" fill="${a}" stroke="#2e1f0c" stroke-width="2"/><rect x="38" y="6" width="14" height="108" rx="4" fill="${b}" stroke="#2e1f0c" stroke-width="2"/></svg>`;
      const V = '#2f62d6', N = '#f1c35a', ops = [
        ['semi', 'Cada hija con una cadena antigua y otra nueva', dib(V, N) + dib(N, V)],
        ['cons', 'Una hija con las dos cadenas antiguas y otra con las dos nuevas', dib(V, V) + dib(N, N)],
        ['disp', 'Cadenas mezcladas a trozos', dib('url(#mezcla)', 'url(#mezcla)') + dib('url(#mezcla)', 'url(#mezcla)')]];
      const m = modal(`<div class="sub">Minijuego · replicación del ADN</div><h2>¿Cómo se copia el ADN?</h2>
        <svg width="0" height="0"><defs><pattern id="mezcla" width="10" height="24" patternUnits="userSpaceOnUse"><rect width="10" height="12" fill="${V}"/><rect y="12" width="10" height="12" fill="${N}"/></pattern></defs></svg>
        <p>Azul = cadena antigua (molde); dorado = cadena nueva. Elige cómo quedan las dos moléculas hijas según el experimento de Meselson y Stahl.</p>
        <div class="opciones">${ops.map(([v, t, d]) => `<button class="op" data-v="${v}" style="text-align:center">${d}<br>${t}</button>`).join('')}</div><p class="msg" id="msgS"></p><div class="acciones" id="accS"></div>`, { sinFoco: true });
      m.querySelectorAll('.op').forEach((b) => b.addEventListener('click', () => {
        if (b.dataset.v === 'semi') {
          b.classList.add('ok'); m.querySelectorAll('.op').forEach((x) => { x.disabled = true; }); sOk();
          $('msgS').textContent = '¡Exacto! La replicación es semiconservativa: cada molécula hija conserva una cadena de la madre.'; $('msgS').className = 'msg ok';
          const c = document.createElement('button'); c.className = 'boton oro'; c.textContent = 'Ante el Tribunal ⟶'; c.addEventListener('click', () => { cerrarModal(); fin(); }); $('accS').appendChild(c); c.focus();
        } else { error(); b.classList.add('ko'); b.disabled = true; $('msgS').textContent = 'No: así sería si la replicación no fuera semiconservativa.'; $('msgS').className = 'msg ko'; }
      }));
    });
  }

  // ══ PANTALLAS 3 a 7 ══
  const conReino = (P) => Object.assign(P, {
    conInventario: true,
    llegar(k) { menuAcciones(k); },
    pista() { S.pistasUsadas++; const o = this.objetivoActual && this.objetivoActual(); if (o) { marcarObjetivo(o); setTimeout(() => marcarObjetivo(null), 4000); } },
  });
  const estrellasReino = () => { const R = S.r, t = S.clavesTot ? S.clavesOk / S.clavesTot : 0; return R.homeo >= 8 && t >= .8 ? 3 : R.homeo >= 5 && t >= .5 ? 2 : 1; };

  const P3 = conReino({
    id: 3, titulo: 'Todos dependen de todos', escenario: 'animal',
    resumen: 'Exporta una hormona por la ruta de secreción sin quedarte sin ATP: cada orgánulo depende de los demás.',
    empezar() {
      S.misionesActivas = ['hormona']; iniciarReino(this, { atp: 6, inv: { glucosa: 1 }, pos: 'centrosoma' });
      pergaminoMision('Secretar una hormona', 'La fortaleza necesita enviar una hormona al exterior. Consigue nucleótidos y aminoácidos en las puertas, transcribe en la Biblioteca, traduce en la Forja del RER, madura en el Puerto de Golgi y secrétala en el Muelle. Cada ronda tienes 3 acciones y la fortaleza gasta 1 ATP: obtén energía en la Fragua.', 'Misión de la pantalla 3');
    },
    objetivoActual() { const h = S.hechos; return !h.transcribir ? (tiene('nuc') ? 'biblioteca' : 'permeasas') : !h.traducir ? (tiene('aa', 2) ? 'forja' : 'permeasas') : !h.madurar ? 'golgi' : 'muelle'; },
    objetivosR() { const h = S.hechos; return [['Transcribir un ARNm en la Biblioteca', h.transcribir], ['Traducirlo en la Forja del RER', h.traducir], ['Madurar la proteína en el Puerto de Golgi', h.madurar], ['Secretar la hormona en el Muelle', S.misionesHechas.includes('hormona')], ['Respirar al menos una vez en la Fragua', h.respirar]]; },
    victoria() { return S.misionesHechas.includes('hormona'); },
    estrellas: () => (S.r.ronda <= 6 && S.clavesOk >= S.clavesTot * .8 ? 3 : S.r.ronda <= 9 ? 2 : 1),
  });
  const P4 = conReino({
    id: 4, titulo: 'La energía del reino', escenario: 'animal', rondas: 7, rutaGlucosa: true,
    resumen: 'Mantén la energía de la fortaleza 7 rondas mientras llegan venenos, ayuno y falta de oxígeno.',
    empezar() {
      S.misionesActivas = []; iniciarReino(this, { atp: 5, inv: { glucosa: 2 }, pos: 'citosol' });
      pergaminoMision('La energía del reino', 'Resiste 7 rondas. Estudia en la Fragua la ruta de la glucosa, obtén ATP respirando o fermentando y neutraliza en el Taller de Alquimia el veneno que llegue. Si falta el oxígeno o la Fragua se bloquea, fermenta en la Plaza del Citosol: así se regenera el NAD⁺ y la glucólisis sigue dando ATP. Si hay ayuno, la Fragua quema lípidos.', 'Misión de la pantalla 4');
    },
    amenazaDe: (r) => ({ 2: 'Veneno de cianuro', 3: 'Ayuno', 4: 'Veneno liposoluble', 5: 'Falta de oxígeno', 6: 'Orgánulo envejecido' }[r]),
    objetivoActual() { return !S.vistos.rutaGlucosa ? 'fragua' : S.r.m.veneno ? 'alquimia' : S.r.m.envejecido ? 'mazmorra' : null; },
    objetivosR() { return [['Recorrer la ruta de la glucosa en la Fragua', !!S.vistos.rutaGlucosa], ['Neutralizar el veneno en el Taller de Alquimia', !!S.hechos.destox], ['Fermentar para regenerar el NAD⁺ sin oxígeno', !!S.hechos.fermentar && !!S.vistos.fermentacion], [`Resistir hasta el final de la ronda 7 (ronda ${S.r.ronda})`, S.r.ronda > 7]]; },
    victoria(fin) { return fin && S.vistos.rutaGlucosa && S.hechos.destox && S.vistos.fermentacion; },
    estrellas: estrellasReino,
  });
  const P5 = conReino({
    id: 5, titulo: 'El asedio', escenario: 'animal', rondas: 9,
    resumen: 'Bacterias y virus atacan la fortaleza: fagocitosis, lisosomas y la ayuda de los linfocitos T.',
    empezar() {
      S.misionesActivas = []; iniciarReino(this, { atp: 6, inv: { glucosa: 2, aa: 2, nuc: 1 }, pos: 'centrosoma' });
      pergaminoMision('El asedio', 'Llegan invasores. Captura las bacterias en el Muelle (fagocitosis) y digiérelas en la Mazmorra Ácida. Si un virus cierra una puerta, fabrica una proteína de membrana (Biblioteca → Forja → Golgi) y muéstrala en el Muelle para que los linfocitos T citotóxicos actúen. Tienes 9 rondas.', 'Misión de la pantalla 5');
    },
    amenazaDe: (r) => ({ 2: 'Bacteria invasora', 3: 'Virus en la muralla', 5: 'Bacteria invasora', 6: 'Medio hipotónico' }[r]),
    objetivoActual() { const m = S.r.m; return m.fagosomas ? 'mazmorra' : m.bacterias ? 'muelle' : m.virus ? (tiene('protM') ? 'muelle' : tiene('prot') ? 'golgi' : tiene('arnm') ? 'forja' : 'biblioteca') : null; },
    objetivosR() { return [[`Digerir 2 bacterias (${S.r.digeridas || 0}/2)`, (S.r.digeridas || 0) >= 2], ['Eliminar el virus con ayuda de los linfocitos T', !!S.hechos.virus], ['Ordenar los pasos de la fagocitosis', !!S.vistos.fagocitosis]]; },
    victoria() { return (S.r.digeridas || 0) >= 2 && S.hechos.virus; },
    estrellas: estrellasReino,
  });
  const P6 = conReino({
    id: 6, titulo: 'Renovar la fortaleza', escenario: 'animal', rondas: 10, division: true,
    resumen: 'Divide la fortaleza: replica el ADN, fabrica tubulina, monta el huso y haz la citocinesis.',
    empezar() {
      S.misionesActivas = ['division']; iniciarReino(this, { atp: 6, inv: { glucosa: 2, nuc: 3, aa: 2 }, pos: 'citosol' });
      pergaminoMision('Expansión del reino', 'Es hora de dividir la fortaleza. Replica el ADN en la Biblioteca (fase S), transcribe un ARNm y fabrica tubulina con los ribosomas libres, monta el huso en el Centrosoma y termina con la citocinesis en una puerta de la muralla. Tienes 10 rondas.', 'Misión de la pantalla 6');
    },
    amenazaDe: (r) => ({ 3: 'Maldición de la colchicina', 5: 'Rayos ultravioleta', 7: 'Fiebre muy alta' }[r]),
    objetivoActual() { const R = S.r, h = S.hechos; return !R.adn ? 'biblioteca' : !tiene('tub') && !R.huso ? (tiene('arnm') ? 'citosol' : 'biblioteca') : !R.huso ? 'centrosoma' : 'permeasas'; },
    objetivosR() { const R = S.r, h = S.hechos; return [['Replicar el ADN en la Biblioteca', !!R.adn], ['Fabricar tubulina en los ribosomas libres', !!h.tubulina], ['Montar el huso en el Centrosoma', !!R.huso], ['Citocinesis con el anillo contráctil', S.misionesHechas.includes('division')]]; },
    victoria() { return S.misionesHechas.includes('division'); },
    estrellas: estrellasReino,
  });
  const P7 = conReino({
    id: 7, titulo: 'El Gran Tribunal', escenario: 'animal', rondas: 10, division: true, rutaGlucosa: true,
    resumen: 'El juego completo: dos misiones al azar, amenazas en cada ronda y modo clase por equipos.',
    async empezar() {
      const n = await new Promise((ok) => {
        modal(`<div class="sub">El Gran Tribunal</div><h2>¿Cuántos equipos defienden la fortaleza?</h2><p>En modo clase, los equipos se turnan (3 acciones cada uno) y defienden la misma fortaleza. Gana la fortaleza si se cumplen las dos misiones; al final se ve qué equipo acertó más palabras clave.</p>
          <div class="opciones">${[1, 2, 3, 4].map((x) => `<button class="op" data-n="${x}" style="text-align:center">${x === 1 ? 'Juego individual' : x + ' equipos'}</button>`).join('')}</div>`);
        document.querySelectorAll('.op[data-n]').forEach((b) => b.addEventListener('click', () => { cerrarModal(); ok(+b.dataset.n); }));
      });
      S.equipos = n > 1 ? [...Array(n)].map((_, i) => ({ nombre: `Equipo ${['del León', 'del Halcón', 'del Roble', 'de la Torre'][i]}`, claves: 0, tot: 0 })) : null; S.turnoEq = 0;
      S.misionesActivas = barajar(['hormona', 'mazmorra', 'bomba', 'muralla', 'reservas', 'division']).slice(0, 2);
      iniciarReino(this, { atp: 6, inv: { glucosa: 2, aa: 2, nuc: 2 }, pos: 'centrosoma' });
      this.mazo = barajar(F.amenazas.filter((a) => a.celula !== 'vegetal').flatMap((a) => Array(a.copias || 1).fill(a.nombre)));
      objetivosReino();
      await pergaminoMision('Las misiones del Gran Tribunal', S.misionesActivas.map((id) => `${MISIONES[id][0]}: ${MISIONES[id][1]}`).join(' — ') + ' Cada ronda llega una amenaza.', 'El Consejo de la Fortaleza');
      if (S.equipos) await pergaminoMision(`Turno de ${S.equipos[0].nombre}`, 'Vuestro equipo tiene 3 acciones.', 'Empieza la partida');
    },
    amenazaDe(r) { return r >= 2 ? this.mazo.pop() : null; },
    objetivoActual() { return null; },
    objetivosR() { return (S.misionesActivas || []).map((id) => [`${MISIONES[id][0]}: ${MISIONES[id][1]}`, S.misionesHechas.includes(id)]); },
    victoria() { return (S.misionesActivas || []).length > 0 && S.misionesActivas.every((id) => S.misionesHechas.includes(id)); },
    estrellas: estrellasReino,
  });

  // ══ CAMPAÑA ══
  const REINOS = [
    { id: 'animal', nombre: '🏰 Reino Animal', texto: 'La célula eucariota animal.' },
    { id: 'vegetal', nombre: '🌿 Reino Vegetal', texto: 'Pared celular, cloroplastos y la gran vacuola.', pronto: true },
    { id: 'bacteria', nombre: '🦠 Campamento Bacteriano', texto: 'Una célula procariota: nucleoide sin envoltura, ribosomas 70S, pared, plásmidos, flagelos y pili.', pronto: true },
  ];
  const PANTALLAS = [P1, P2, P3, P4, P5, P6, P7];
  function pintarMapa() {
    const prog = leerProg();
    $('pantallas').innerHTML = REINOS.map((r) => `<h2 style="grid-column:1/-1;color:#f6dc9a;margin:14px 0 0;text-shadow:0 2px 0 #3c0f07">${r.nombre}${r.pronto ? ' <small style="font-size:.6em;color:#e0c890">· en la forja</small>' : ''}</h2><p style="grid-column:1/-1;color:#f0dfb8;margin:0">${r.texto}</p>` +
      (r.pronto ? '' : PANTALLAS.map((p, i) => {
        const est = prog.e[p.id] || 0, abierta = !p.pronto && (i === 0 || (prog.e[PANTALLAS[i - 1].id] || 0) > 0);
        return `<button class="pantalla perg${abierta ? '' : ' bloq'}${p.pronto ? ' pronto' : ''}" data-i="${i}" ${abierta ? '' : 'aria-disabled="true"'}>
          <span class="num">PANTALLA ${p.id}</span><h3>${esc(p.titulo)}</h3><p>${esc(p.resumen)}</p>
          <span class="estrellas">${[1, 2, 3].map((n) => `<span class="${n <= est ? '' : 'no'}">★</span>`).join('')}</span></button>`;
      }).join(''))).join('');
    $('pantallas').querySelectorAll('.pantalla').forEach((b) => b.addEventListener('click', () => { if (!b.classList.contains('bloq')) jugar(PANTALLAS[+b.dataset.i]); }));
  }
  function jugar(p) {
    S = { pantalla: p, pos: null, errores: 0, pistasUsadas: 0, clavesOk: 0, clavesTot: 0, olvidadas: [], usadas: new Set(), inv: {}, r: null, equipos: null };
    reinoUI();
    $('mapa').classList.add('oculto'); $('juego').classList.remove('oculto');
    $('tituloPantalla').textContent = `Pantalla ${p.id} · ${p.titulo}`;
    $('errores').textContent = 0; $('claves').textContent = '0';
    document.querySelectorAll('.lugar').forEach((b) => b.classList.remove('hecho', 'objetivo'));
    inventario();
    modal(`<div class="sub">Pantalla ${p.id}</div><h2>${esc(p.titulo)}</h2><p>${esc(p.resumen)}</p>
      <p>Pulsa un edificio del tablero y el guardián caminará hasta él por los caminos. Las calzadas azules son <b>microtúbulos</b>: por ellos se viaja deprisa.</p>
      <div class="acciones"><button class="boton oro" id="empezar">⚔ Empezar</button></div>`);
    $('empezar').addEventListener('click', () => { cerrarModal(); p.empezar(); });
    try { window.goatcounter && window.goatcounter.count({ path: `fortaleza-online-p${p.id}`, title: `Fortaleza online · pantalla ${p.id}`, event: true }); } catch (e) { /* nada */ }
  }
  function terminar() {
    const p = S.pantalla, est = p.estrellas(), prog = leerProg();
    prog.e[p.id] = Math.max(prog.e[p.id] || 0, est); guardarProg(prog);
    sFin(); confeti();
    const idx = PANTALLAS.indexOf(p), sig = PANTALLAS[idx + 1];
    const olv = [...new Set(S.olvidadas)];
    modal(`<div class="sub">Pantalla ${p.id} superada</div><h2>¡La fortaleza te lo agradece!</h2>
      <div class="fin-estrellas">${[1, 2, 3].map((n) => `<span class="${n <= est ? '' : 'no'}">★</span>`).join('')}</div>
      <p>Errores: <b>${S.errores}</b> · pistas del sabio: <b>${S.pistasUsadas}</b>${S.clavesTot ? ` · palabras clave ante el Tribunal: <b>${S.clavesOk} de ${S.clavesTot}</b>` : ''}.</p>
      ${S.r ? `<p>Homeostasis final: <b>${S.r.homeo}</b> · rondas: <b>${S.r.ronda}</b> · sellos del Tribunal: <b>${S.r.sellos}</b>.</p>` : ''}
      ${S.equipos ? `<p><b>Palabras clave por equipo:</b> ${S.equipos.map((e) => `${esc(e.nombre)}: ${e.claves}/${e.tot}`).join(' · ')}</p>` : ''}
      ${olv.length ? `<p><b>Palabras clave para repasar:</b> ${olv.map(esc).join(', ')}.</p>` : ''}
      <div class="acciones"><button class="boton sec" id="otraVez">↺ Repetir</button>${sig && !sig.pronto ? '<button class="boton oro" id="sigP">Siguiente pantalla ⟶</button>' : ''}<button class="boton" id="alMapa">Mapa de la campaña</button></div>`);
    $('otraVez').addEventListener('click', () => jugar(p));
    if ($('sigP')) $('sigP').addEventListener('click', () => jugar(sig));
    $('alMapa').addEventListener('click', volverMapa);
  }
  function volverMapa() { cerrarModal(); S = null; $('juego').classList.add('oculto'); $('mapa').classList.remove('oculto'); pintarMapa(); }
  $('volverMapa').addEventListener('click', volverMapa);
  $('btnPista').addEventListener('click', () => { if (S && S.pantalla.pista && !ocupado) S.pantalla.pista(); });

  $('finTurno').addEventListener('click', () => { if (S && S.r && !ocupado) { S.r.acc = 0; reinoUI(); finRonda(); } });
  dibujarTablero();
  pintarMapa();
})();
