/* ══════════════════════════════════════════════════════════════
   Corrige tu examen · BioCelia (Simulacro)
   Corrección de un simulacro completo a partir de su código: la alumna indica qué opción contestó
   en las preguntas 3, 4 y 5, sube las fotos o el PDF de su examen (no salen de su dispositivo) y,
   pregunta por pregunta, marca las palabras clave del criterio oficial que escribió (o pega el texto
   de su respuesta para que se marquen solas). En las preguntas sin criterio con palabras clave se
   muestra la respuesta y ella misma se pone la nota. Nota orientativa sobre 10, historial de
   simulacros y palabras olvidadas a la lista de repaso de «Contesta y corrígete».
   También imprime la hoja de soluciones del examen.
   Usa practica-pau/datos-corrige.js (se carga al corregir) y las funciones formatQ y figuraDe del Simulacro.
   ══════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const escapar = (t) => { const d = document.createElement('div'); d.textContent = t; return d.innerHTML; };
  const coma = (x) => (Math.round(x * 100) / 100).toString().replace('.', ',');
  const leerJSON = (k) => { try { return JSON.parse(localStorage.getItem(k)) || null; } catch (e) { return null; } };
  const guardarJSON = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* sin almacenamiento */ } };
  const HISTORIAL = 'biocelia-examenes';
  const REPASO = 'biocelia-corrige';

  // ── Comparación de palabras (el mismo criterio que «Contesta y corrígete») ──
  const VACIAS = new Set('de del la el los las lo le un una unos unas y o e u ni a al en por para con sin su sus se que es son como mas etc ya entre sobre ante tras cada este esta estos estas ese esa'.split(' '));
  const NUMS = { uno: '1', una: '1', dos: '2', tres: '3', cuatro: '4', cinco: '5', seis: '6', siete: '7', ocho: '8', nueve: '9', diez: '10' };
  const SUB = '₀₁₂₃₄₅₆₇₈₉';
  const normal = (s) => s.toLowerCase().replace(/[₀-₉]/g, (d) => String(SUB.indexOf(d))).normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const palabras = (s) => (normal(s).match(/[a-zñ0-9]+/g) || []).map((w) => NUMS[w] || w);
  const singular = (w) => w.length > 4 && /[^aeiou]es$/.test(w) ? w.slice(0, -2) : w.length > 3 && /s$/.test(w) ? w.slice(0, -1) : w;
  function parecida(k, a) {
    if (k === a) return true;
    if (k.length <= 3 || a.length <= 3) return false;
    k = singular(k); a = singular(a);
    if (k === a) return true;
    let cp = 0;
    while (cp < k.length && cp < a.length && k[cp] === a[cp]) cp++;
    if (k.length <= 4) return cp === k.length && a.length <= k.length + 1;
    const corta = Math.min(k.length, a.length);
    return cp >= corta - 2 && cp >= 4 && Math.abs(k.length - a.length) <= 3 || cp >= Math.max(6, Math.ceil(0.75 * k.length));
  }
  function alternativas(clave) {
    const sinPar = clave.replace(/\([^)]*\)/g, ' ');
    const dentro = (clave.match(/\(([^)]*)\)/g) || []).map((x) => x.slice(1, -1));
    return [sinPar, ...dentro].flatMap((t) => t.split(/\s+o\s+|\s*\/\s*|\s+u\s+/))
      .map((t) => palabras(t).filter((w) => !VACIAS.has(w))).filter((ws) => ws.length);
  }
  function buscar(clave, resp) {
    let mejor = 'no', fr = 0;
    for (const ws of alternativas(clave)) {
      const n = ws.filter((w) => resp.some((a) => parecida(w, a))).length;
      const f = n / ws.length;
      if (f > fr) { fr = f; mejor = f >= (ws.length <= 2 ? 1 : 0.67) ? 'si' : 'no'; }
    }
    return mejor;
  }

  // ── Datos de los criterios (palabras clave y partes puntuables) ──
  let CRIT = null;
  function cargarDatos() {
    if (CRIT) return Promise.resolve();
    return new Promise((ok) => {
      const listo = () => { CRIT = new Map(((window.CORRIGE && window.CORRIGE.preguntas) || []).map((q) => [q.id, q])); ok(); };
      if (window.CORRIGE) return listo();
      const sc = document.createElement('script');
      sc.src = 'practica-pau/datos-corrige.js';
      sc.onload = listo; sc.onerror = listo;
      document.head.appendChild(sc);
    });
  }

  // ── Estado de la corrección ──
  let E = null;
  const examen = () => (typeof examenActual !== 'undefined' ? examenActual : null);
  function preguntas() {
    const ex = examen();
    return [
      { n: 1, q: ex.parte1[0] }, { n: 2, q: ex.parte1[1] },
      ...[0, 1, 2].map((i) => ({ n: i + 3, q: ex.parte2[i * 2 + (E.opc[i] === 'B' ? 1 : 0)], opc: E.opc[i] })),
    ];
  }
  function nuevoEstado(q) {
    const cr = CRIT.get(q.id);
    return cr ? { tipo: 'claves', cr, marcas: cr.k.map(() => 'pend') } : { tipo: 'manual', nota: null };
  }
  function notaDe(st) {
    if (st.tipo === 'manual') return st.nota;
    if (st.marcas.every((m) => m === 'pend')) return null;
    let tot = 0, max = 0;
    st.cr.s.forEach(([, ks, need, pts]) => {
      const n = ks.filter((k) => st.marcas[k] === 'si').length;
      tot += pts * Math.min(1, n / need); max += pts;
    });
    return max ? 2 * tot / max : 0;
  }

  // ── Pintar ──
  function estilos() {
    if ($('ce-estilos')) return;
    const st = document.createElement('style');
    st.id = 'ce-estilos';
    st.textContent = `
.correccion-examen{display:none;max-width:1180px;margin:26px auto 40px;padding:0 16px;font-family:inherit}
.correccion-examen.abierta{display:block}
.ce-cab{background:#1a2b4a;color:#fff;border-radius:14px;padding:18px 20px;margin-bottom:14px}
.ce-cab h2{margin:0 0 4px;font-size:1.4rem}.ce-cab p{margin:0;opacity:.9;font-size:.92rem}
.ce-cab code{font:700 .9rem 'IBM Plex Mono',ui-monospace,monospace;background:rgba(255,255,255,.15);padding:2px 8px;border-radius:6px}
.ce-paso{background:#fff;border:1px solid #dfe7ef;border-radius:12px;padding:14px 16px;margin-bottom:12px}
.ce-paso h3{margin:0 0 8px;font-size:1.02rem}
.ce-opc{display:flex;flex-wrap:wrap;gap:6px 16px;align-items:center;margin:6px 0;font-size:.92rem}
.ce-opc b{min-width:7.5em}.ce-opc label{cursor:pointer}.ce-opc small{color:#6b7785}
.ce-doble{display:grid;grid-template-columns:minmax(0,1fr);gap:14px}
.ce-doble.con-fotos{grid-template-columns:minmax(0,5fr) minmax(0,6fr)}
.ce-fotos{position:sticky;top:8px;align-self:start;max-height:calc(100vh - 16px);overflow:auto;background:#fff;border:1px solid #dfe7ef;border-radius:12px;padding:10px}
.ce-fotos img{display:block;max-width:100%;height:auto;margin-bottom:8px;border-radius:6px;border:1px solid #e5ecf2}
.ce-fotos object{width:100%;height:80vh;border:0}
@media(max-width:860px){.ce-doble.con-fotos{grid-template-columns:minmax(0,1fr)}.ce-fotos{position:static;max-height:none}}
.ce-q{background:#fff;border:1px solid #dfe7ef;border-radius:12px;padding:14px 16px;margin-bottom:12px}
.ce-q-cab{display:flex;flex-wrap:wrap;gap:6px 12px;align-items:baseline;justify-content:space-between}
.ce-q-cab h3{margin:0;font-size:1.05rem}.ce-q-cab .ce-nota{font:700 1rem 'IBM Plex Mono',ui-monospace,monospace;color:#1a2b4a}
.ce-q details{margin:8px 0}.ce-q summary{cursor:pointer;font-weight:700;color:#2a5d9f;font-size:.9rem}
.ce-enun{font-size:.93rem;margin-top:6px}
.ce-crit p{margin:.45rem 0;padding:7px 9px;border-radius:8px;background:#fbfcfd;border:1px solid #e5ecf2;font-size:.93rem}
.ce-crit .lp{float:right;margin-left:8px;font:600 .75rem 'IBM Plex Mono',ui-monospace,monospace;color:#6b7785;background:#eef3f7;border-radius:6px;padding:1px 6px}
.ce-crit .ampl{display:block;margin-top:3px;color:#7c3aed;font-style:italic;font-size:.9rem}
.ce-crit mark.k{cursor:pointer;padding:0 3px;border-radius:4px;font-weight:700;background:#eef1f4;color:inherit;outline:2px solid #c9d3dc}
.ce-crit mark.k.si{background:#d4f1df;outline-color:#1e8e4e}.ce-crit mark.k.no{background:#fde8e6;outline-color:#c8423b}
.ce-modelo{font-size:.93rem}.ce-modelo .redactado{color:#7c3aed;font-style:italic}
.ce-manual{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:8px;font-weight:700;font-size:.92rem}
.ce-manual select{font:inherit;padding:6px 8px;border-radius:8px;border:1.5px solid #c9d3dc}
.ce-q textarea{width:100%;min-height:110px;font:inherit;font-size:.92rem;padding:8px 10px;border:1px solid #c9d3dc;border-radius:8px}
.ce-btn{font:inherit;font-weight:700;font-size:.86rem;padding:7px 14px;border-radius:8px;border:0;background:#1a2b4a;color:#fff;cursor:pointer}
.ce-btn.sec{background:#fff;color:#1a2b4a;border:1.5px solid #1a2b4a}
.ce-total{position:sticky;bottom:0;z-index:5;display:flex;flex-wrap:wrap;gap:8px 16px;align-items:center;justify-content:space-between;background:#fff;border:2px solid #1a2b4a;border-radius:12px;padding:10px 16px;box-shadow:0 -6px 18px rgba(20,40,60,.12)}
.ce-total .grande{font-weight:800;font-size:1.5rem;color:#1a2b4a}
.ce-leyenda{font-size:.82rem;color:#6b7785;margin:4px 0 0}
.ce-ok{color:#1e8e4e;font-weight:700}
.ce-hist{margin:14px 0 4px;border:1px solid #dfe7ef;border-radius:10px;background:#f8fafc;font-size:.9rem}
.ce-hist summary{cursor:pointer;padding:9px 12px;font-weight:700}
.ce-hist ul{list-style:none;margin:0;padding:0 12px 10px}
.ce-hist li{display:grid;grid-template-columns:auto 1fr auto auto;gap:8px;align-items:center;padding:4px 0;border-top:1px solid #e5ecf2}
.ce-hist .barra{height:9px;border-radius:5px;background:linear-gradient(90deg,#2980b9,#1a5276)}
.ce-hist .pista{background:#e5ecf2;border-radius:5px;height:9px;overflow:hidden}
.ce-hist button{font:inherit;font-size:.8rem;padding:3px 10px;border-radius:6px;border:1px solid #1a2b4a;background:#fff;color:#1a2b4a;cursor:pointer}
.soluciones-examen h1{font-size:16pt;margin:0 0 4pt}.soluciones-examen h2{font-size:12pt;margin:14pt 0 4pt;border-bottom:1pt solid #999}
.soluciones-examen p{margin:3pt 0;font-size:10.5pt}.soluciones-examen .redactado{color:#555;font-style:italic}
.soluciones-examen mark{background:none;font-weight:700;text-decoration:underline}`;
    document.head.appendChild(st);
  }

  function abrir() {
    const ex = examen();
    if (!ex) return;
    estilos();
    cargarDatos().then(() => {
      E = { opc: ['A', 'A', 'A'], est: {}, fotos: [] };
      [...ex.parte1, ...ex.parte2].forEach((q) => { E.est[q.id] = nuevoEstado(q); });
      pintar();
      $('correccionExamen').scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }
  function cerrar() {
    const sec = $('correccionExamen');
    if (sec) { sec.classList.remove('abierta'); sec.innerHTML = ''; }
    if (E) E.fotos.forEach((f) => URL.revokeObjectURL(f.url));
    E = null;
  }

  function pintar() {
    const ex = examen(), sec = $('correccionExamen');
    sec.classList.add('abierta');
    const opcion = (i) => {
      const a = ex.parte2[i * 2], b = ex.parte2[i * 2 + 1];
      return `<div class="ce-opc"><b>Pregunta ${i + 3}</b>
        <label><input type="radio" name="ce-o${i}" value="A"${E.opc[i] === 'A' ? ' checked' : ''}> Opción A <small>(${escapar(a.topic)})</small></label>
        <label><input type="radio" name="ce-o${i}" value="B"${E.opc[i] === 'B' ? ' checked' : ''}> Opción B <small>(${escapar(b.topic)})</small></label></div>`;
    };
    sec.innerHTML = `
      <div class="ce-cab"><h2>✅ Corrige tu examen</h2>
        <p>Código <code>${escapar(ex.codigo || 'sin código')}</code> · Compara cada respuesta con el criterio oficial. La nota es orientativa: cuenta las palabras clave que usaste, no si las relacionaste bien.</p></div>
      <div class="ce-paso"><h3>1 · ¿Qué opción contestaste en cada pregunta?</h3>${[0, 1, 2].map(opcion).join('')}</div>
      <div class="ce-paso"><h3>2 · Sube las fotos o el PDF de tu examen (opcional)</h3>
        <input type="file" id="ce-archivo" accept="image/*,application/pdf" multiple>
        <p class="ce-leyenda">Puedes elegir varias páginas. Se quedan en tu dispositivo: no se envían a ningún sitio. Aparecerán al lado para que compares.</p></div>
      <div class="ce-doble" id="ce-doble"><div class="ce-fotos" id="ce-fotos" hidden></div><div id="ce-preguntas"></div></div>
      <div class="ce-total" id="ce-total"></div>`;
    [0, 1, 2].forEach((i) => sec.querySelectorAll(`input[name=ce-o${i}]`).forEach((r) => r.addEventListener('change', () => { E.opc[i] = r.value; pintarPreguntas(); })));
    $('ce-archivo').addEventListener('change', (ev) => {
      E.fotos.forEach((f) => URL.revokeObjectURL(f.url));
      E.fotos = [...ev.target.files].map((f) => ({ url: URL.createObjectURL(f), pdf: f.type === 'application/pdf' }));
      const caja = $('ce-fotos');
      caja.hidden = !E.fotos.length;
      $('ce-doble').classList.toggle('con-fotos', !!E.fotos.length);
      caja.innerHTML = E.fotos.map((f, i) => f.pdf ? `<object data="${f.url}" type="application/pdf">PDF</object>` : `<img src="${f.url}" alt="Tu examen, página ${i + 1}">`).join('');
    });
    pintarPreguntas();
  }

  function pintarPreguntas() {
    $('ce-preguntas').innerHTML = preguntas().map(({ n, q, opc }) => {
      const st = E.est[q.id];
      const enun = `<details><summary>Ver el enunciado</summary><div class="ce-enun">${typeof figuraDe === 'function' ? figuraDe(q) : ''}${typeof formatQ === 'function' ? formatQ(q.q) : q.q}</div></details>`;
      let cuerpo;
      if (st.tipo === 'claves') {
        cuerpo = `<p class="ce-leyenda">Toca cada palabra clave: <b class="ce-ok">verde</b> si la escribiste, roja si no.</p>
          <div class="ce-crit">${st.cr.c.map((l, i) => `<p data-l="${i}"><span class="lp"></span>${l.h}${l.a ? `<span class="ampl">${l.a}</span>` : ''}</p>`).join('')}</div>
          <details><summary>¿Tienes tu respuesta como texto? Pégala y se marcan solas</summary>
            <textarea aria-label="Tu respuesta a la pregunta ${n}" placeholder="Pega aquí el texto de tu respuesta (por ejemplo, copiado de la foto con Google Lens)"></textarea>
            <button type="button" class="ce-btn" data-auto>Marcar las palabras clave</button></details>`;
      } else {
        const ops = ['<option value="">— elige —</option>'].concat([...Array(9)].map((_, i) => { const v = i * 0.25; return `<option value="${v}"${st.nota === v ? ' selected' : ''}>${coma(v)}</option>`; })).join('');
        cuerpo = `<p class="ce-leyenda">Esta pregunta no tiene criterio oficial con palabras clave: compara tu respuesta con la solución y ponte la nota.</p>
          <div class="ce-modelo">${(q.c || []).map((c) => `<p>${c}</p>`).join('')}</div>
          <label class="ce-manual">Tu nota en esta pregunta <select data-manual>${ops}</select> / 2</label>`;
      }
      return `<article class="ce-q" data-id="${escapar(q.id)}"><div class="ce-q-cab"><h3>Pregunta ${n}${opc ? ` · opción ${opc}` : ''} <small style="font-weight:400;color:#6b7785">${escapar(q.topic)}</small></h3><span class="ce-nota"></span></div>${enun}${cuerpo}</article>`;
    }).join('');
    $('ce-preguntas').querySelectorAll('.ce-q').forEach((art) => {
      const st = E.est[art.dataset.id];
      art.querySelectorAll('mark.k').forEach((m) => {
        m.tabIndex = 0; m.setAttribute('role', 'button');
        const cambiar = () => { const i = +m.dataset.k; st.marcas[i] = st.marcas[i] === 'si' ? 'no' : 'si'; refrescar(); };
        m.addEventListener('click', cambiar);
        m.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); cambiar(); } });
      });
      const auto = art.querySelector('[data-auto]');
      if (auto) auto.addEventListener('click', () => {
        const resp = palabras(art.querySelector('textarea').value);
        if (!resp.length) return;
        st.marcas = st.cr.k.map((k) => buscar(k, resp));
        refrescar();
      });
      const sel = art.querySelector('[data-manual]');
      if (sel) sel.addEventListener('change', () => { st.nota = sel.value === '' ? null : +sel.value; refrescar(); });
    });
    refrescar();
  }

  function refrescar() {
    let total = 0, hechas = 0;
    preguntas().forEach(({ q }) => {
      const st = E.est[q.id], art = document.querySelector(`.ce-q[data-id="${CSS.escape(q.id)}"]`);
      const nota = notaDe(st);
      if (nota != null) { total += nota; hechas++; }
      if (!art) return;
      art.querySelector('.ce-nota').textContent = nota == null ? '— / 2' : `${coma(nota)} / 2`;
      if (st.tipo === 'claves') {
        art.querySelectorAll('mark.k').forEach((m) => { const e = st.marcas[+m.dataset.k]; m.className = 'k' + (e === 'pend' ? '' : ' ' + e); });
        // puntos por línea del criterio
        const porLinea = st.cr.c.map(() => [0, 0]);
        let max = 0;
        st.cr.s.forEach(([l, ks, need, pts]) => { const n = ks.filter((k) => st.marcas[k] === 'si').length; porLinea[l][0] += pts * Math.min(1, n / need); porLinea[l][1] += pts; max += pts; });
        const f = max ? 2 / max : 0;
        art.querySelectorAll('.ce-crit p[data-l]').forEach((p) => { const [a, b] = porLinea[+p.dataset.l]; p.querySelector('.lp').textContent = b ? `${coma(a * f)} / ${coma(b * f)}` : ''; });
      }
    });
    $('ce-total').innerHTML = `<div><span class="grande">${coma(total)} / 10</span> <span style="color:#6b7785;font-size:.88rem">nota orientativa · ${hechas} de 5 preguntas corregidas</span></div>
      <div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="ce-btn" id="ce-guardar">Guardar en mi historial</button><button type="button" class="ce-btn sec" id="ce-cerrar">Cerrar</button></div>`;
    $('ce-guardar').addEventListener('click', () => guardar(total, hechas));
    $('ce-cerrar').addEventListener('click', () => { cerrar(); $('examWrapper').scrollIntoView({ behavior: 'smooth' }); });
  }

  function guardar(total, hechas) {
    const ex = examen();
    if (!hechas) { $('ce-guardar').textContent = 'Corrige al menos una pregunta'; return; }
    const det = preguntas().map(({ q }) => notaDe(E.est[q.id]));
    const h = (leerJSON(HISTORIAL) || []).filter((x) => x.c !== ex.codigo || !ex.codigo);
    h.push({ c: ex.codigo, f: Date.now(), n: Math.round(total * 100) / 100, d: det, o: E.opc.join(''), k: hechas });
    guardarJSON(HISTORIAL, h.slice(-100));
    // palabras clave que faltaron → lista de repaso de «Contesta y corrígete»
    const r = leerJSON(REPASO) || {};
    r.fallos = r.fallos || {};
    preguntas().forEach(({ q }) => {
      const st = E.est[q.id];
      if (st.tipo !== 'claves' || st.marcas.includes('pend')) return;
      st.cr.k.forEach((k, i) => {
        const clave = k.toLowerCase(), f = r.fallos[clave] || { k, ids: [] };
        f.ids = f.ids.filter((x) => x !== q.id);
        if (st.marcas[i] !== 'si') f.ids.push(q.id);
        if (f.ids.length) r.fallos[clave] = f; else delete r.fallos[clave];
      });
    });
    guardarJSON(REPASO, r);
    $('ce-guardar').textContent = '✓ Guardado';
    pintarHistorial();
  }

  // ── Historial de simulacros corregidos ──
  function pintarHistorial() {
    const caja = $('historialExamenes');
    if (!caja) return;
    const h = leerJSON(HISTORIAL) || [];
    if (!h.length) { caja.innerHTML = ''; return; }
    estilos();
    const media = h.reduce((s, x) => s + x.n * 5 / (x.k || 5), 0) / h.length;
    const filas = h.slice().reverse().slice(0, 15).map((x) => {
      const nota = x.k && x.k < 5 ? `${coma(x.n)} (${x.k}/5)` : coma(x.n);
      const fecha = new Date(x.f).toLocaleDateString('es-ES', { day: '2-digit', month: 'short' });
      const pct = Math.max(2, Math.min(100, 10 * x.n * 5 / (x.k || 5)));
      return `<li><span>${fecha}</span><span class="pista"><span class="barra" style="display:block;width:${pct}%"></span></span><b>${nota}</b>${x.c ? `<button type="button" data-c="${escapar(x.c)}">Reabrir</button>` : '<span></span>'}</li>`;
    }).join('');
    caja.innerHTML = `<details class="ce-hist"><summary>📈 Mis simulacros corregidos: ${h.length} · media ${coma(Math.round(media * 100) / 100)} sobre 10</summary><ul>${filas}</ul>
      <p class="ce-leyenda" style="padding:0 12px 10px">Se guardan solo en este navegador. Entre paréntesis, las preguntas corregidas si no fueron las cinco (la media las proyecta sobre 10).</p></details>`;
    caja.querySelectorAll('[data-c]').forEach((b) => b.addEventListener('click', () => {
      $('codigoEntrada').value = b.dataset.c;
      if (typeof abrirPorCodigo === 'function') abrirPorCodigo(true, b.dataset.c);
    }));
  }

  // ── Hoja de soluciones imprimible ──
  function imprimirSoluciones() {
    const ex = examen();
    if (!ex) return;
    estilos();
    const bloque = (titulo, q) => `<h2>${titulo} · ${escapar(q.block)} · ${escapar(q.topic)}</h2>${(q.c || []).map((c) => `<p>${c}</p>`).join('')}<p style="font-size:8.5pt;color:#777">Código de la pregunta: ${escapar(q.id)}</p>`;
    $('solucionesExamen').innerHTML = `<h1>Soluciones · Simulacro PAU Biología</h1><p>Código del examen: <b>${escapar(ex.codigo || '—')}</b>. Resaltadas, las palabras clave de los criterios oficiales; en cursiva, explicaciones añadidas por BioCelia.</p>` +
      bloque('Pregunta 1', ex.parte1[0]) + bloque('Pregunta 2', ex.parte1[1]) +
      [0, 1, 2].map((i) => bloque(`Pregunta ${i + 3} · opción A`, ex.parte2[i * 2]) + bloque(`Pregunta ${i + 3} · opción B`, ex.parte2[i * 2 + 1])).join('');
    document.body.classList.add('modo-soluciones');
    const fin = () => { document.body.classList.remove('modo-soluciones'); window.removeEventListener('afterprint', fin); };
    window.addEventListener('afterprint', fin);
    window.print();
    setTimeout(fin, 1500);
  }

  window.CorrigeExamen = { abrir, cerrar, imprimirSoluciones, pintarHistorial };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', pintarHistorial); else pintarHistorial();
})();
