// «Contesta y corrígete» · BioCelia
// Pregunta real del banco → respuesta escrita (o foto/PDF de la hoja) → criterio oficial con las palabras
// clave encontradas y las que faltan, nota orientativa por partes y lista personal de palabras para repasar.
(function () {
  'use strict';
  const Q = window.CORRIGE.preguntas;
  const $ = (id) => document.getElementById(id);
  const escapar = (t) => { const d = document.createElement('div'); d.textContent = t; return d.innerHTML; };
  const coma = (x) => (Math.round(x * 100) / 100).toString().replace('.', ',');
  const ALMACEN = 'biocelia-corrige';
  const leer = () => { try { return JSON.parse(localStorage.getItem(ALMACEN)) || {}; } catch (e) { return {}; } };
  const guardar = (v) => { try { localStorage.setItem(ALMACEN, JSON.stringify(v)); } catch (e) { /* sin almacenamiento */ } };

  // ── Comparación de palabras: sin tildes ni mayúsculas, admite plurales y variantes de terminación ──
  const VACIAS = new Set('de del la el los las lo le un una unos unas y o e u ni a al en por para con sin su sus se que es son como mas etc ya entre sobre ante tras cada este esta estos estas ese esa'.split(' '));
  const NUMS = { uno: '1', una: '1', dos: '2', tres: '3', cuatro: '4', cinco: '5', seis: '6', siete: '7', ocho: '8', nueve: '9', diez: '10' };
  const SUB = '₀₁₂₃₄₅₆₇₈₉';
  const normal = (s) => s.toLowerCase().replace(/[₀-₉]/g, (d) => String(SUB.indexOf(d)))
    .normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ß/g, 'b');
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
  // una clave puede traer alternativas: «ARN o ADN», «bivalente o tétrada», «linfocito B (célula plasmática)»
  function alternativas(clave) {
    const sinPar = clave.replace(/\([^)]*\)/g, ' ');
    const dentro = (clave.match(/\(([^)]*)\)/g) || []).map((x) => x.slice(1, -1));
    const alts = [sinPar, ...dentro].flatMap((t) => t.split(/\s+o\s+|\s*\/\s*|\s+u\s+/));
    return alts.map((t) => palabras(t).filter((w) => !VACIAS.has(w))).filter((ws) => ws.length);
  }
  // devuelve 'si', 'casi' o 'no' y las posiciones de la respuesta que han coincidido
  function buscar(clave, resp) {
    let mejor = { e: 'no', frac: 0, pos: [] };
    for (const ws of alternativas(clave)) {
      const pos = [];
      let n = 0;
      ws.forEach((w) => {
        let hallada = false;
        resp.forEach((a, i) => { if (parecida(w, a.w)) { hallada = true; pos.push(i); } });
        if (hallada) n++;
      });
      const frac = n / ws.length;
      const e = frac >= (ws.length <= 2 ? 1 : 0.67) ? 'si' : frac >= 0.34 && ws.length >= 2 ? 'casi' : 'no';
      if (frac > mejor.frac) mejor = { e, frac, pos };
    }
    return mejor;
  }

  // ── Selección de preguntas ──
  const BLOQUES = [...new Set(Q.map((q) => q.b))];
  $('bloque').innerHTML = '<option value="">Todos</option>' + BLOQUES.map((b) => `<option>${escapar(b)}</option>`).join('');
  const disponibles = () => {
    const b = $('bloque').value, t = normal($('buscar').value.trim());
    return Q.filter((q) => (!b || q.b === b) && (!t || normal(q.t + ' ' + q.q).includes(t)) && (!window.FiltroTemas || FiltroTemas.admite(q)) && (!window.FiltroBancos || FiltroBancos.admite(q)));
  };
  const contar = () => { const n = disponibles().length; $('disponibles').textContent = n ? `${n} preguntas disponibles.` : 'Ninguna pregunta con ese filtro.'; };
  $('bloque').addEventListener('change', contar);
  if (window.FiltroTemas) {
    const cambia = () => { contar(); if (ft) ft.pintar(); if (fb) fb.pintar(); };
    const ft = FiltroTemas.montar({ contenedor: $('filtroTemas'), select: $('bloque'), bloqueDe: (q) => q.b, alCambiar: cambia,
      preguntas: () => window.FiltroBancos ? Q.filter(FiltroBancos.admite) : Q });
    const fb = window.FiltroBancos && FiltroBancos.montar({ contenedor: $('filtroBancos'), select: $('bloque'), bloqueDe: (q) => q.b, alCambiar: cambia,
      preguntas: () => Q.filter(FiltroTemas.admite) });
  }
  $('buscar').addEventListener('input', contar);
  contar();

  const S = { q: null, modo: 'escribir', fotos: [], estado: [], t0: 0, timer: null };
  const mostrar = (...ids) => ['pregunta', 'contestar', 'correccion'].forEach((x) => $(x).classList.toggle('oculto', !ids.includes(x)));

  function nueva(q) {
    if (!q) {
      const lst = disponibles();
      if (!lst.length) return;
      const hechas = new Set((leer().hechas || []).map((h) => h.id));
      const nuevas = lst.filter((x) => !hechas.has(x.id));
      const de = nuevas.length ? nuevas : lst;
      q = de[Math.floor(Math.random() * de.length)];
    }
    S.q = q;
    pararCrono();
    $('reloj').textContent = '0:00'; $('reloj').classList.remove('pasado');
    $('qEti').textContent = q.e; $('qTema').textContent = q.t; $('qId').textContent = q.id;
    $('qPuntos').textContent = coma(q.p) + (q.p === 1 ? ' punto' : ' puntos');
    $('qMin').textContent = Math.round(q.p * 9);
    $('qTexto').innerHTML = q.q + (q.img ? `<img src="../${q.img}" alt="${escapar(q.alt || 'Figura de la pregunta')}" loading="lazy">` : '');
    $('texto').value = ''; $('archivo').value = ''; S.fotos.forEach((f) => URL.revokeObjectURL(f.url)); S.fotos = [];
    $('aviso').textContent = '';
    mostrar('pregunta', 'contestar');
    $('pregunta').scrollIntoView({ behavior: 'smooth', block: 'start' });
    try { window.goatcounter && window.goatcounter.count({ path: 'practica-corrige', title: 'Contesta y corrígete', event: true }); } catch (e) { /* nada */ }
  }
  $('empezar').addEventListener('click', () => nueva());
  $('saltar').addEventListener('click', () => nueva());
  $('otra').addEventListener('click', () => nueva());
  $('repetir').addEventListener('click', () => nueva(S.q));

  // cronómetro
  function pararCrono() { clearInterval(S.timer); S.timer = null; $('crono').textContent = 'Empezar cronómetro'; }
  $('crono').addEventListener('click', () => {
    if (S.timer) return pararCrono();
    S.t0 = Date.now();
    const lim = Math.round(S.q.p * 9) * 60;
    S.timer = setInterval(() => {
      const s = Math.floor((Date.now() - S.t0) / 1000);
      $('reloj').textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
      $('reloj').classList.toggle('pasado', s > lim);
    }, 500);
    $('crono').textContent = 'Parar';
  });

  // pestañas
  document.querySelectorAll('[role=tab]').forEach((b) => b.addEventListener('click', () => {
    S.modo = b.dataset.p;
    document.querySelectorAll('[role=tab]').forEach((x) => x.setAttribute('aria-selected', x === b ? 'true' : 'false'));
    $('pEscribir').classList.toggle('oculto', S.modo !== 'escribir');
    $('pFoto').classList.toggle('oculto', S.modo !== 'foto');
  }));
  $('archivo').addEventListener('change', () => {
    S.fotos.forEach((f) => URL.revokeObjectURL(f.url));
    S.fotos = [...$('archivo').files].map((f) => ({ url: URL.createObjectURL(f), pdf: f.type === 'application/pdf' }));
  });

  // ── Corrección ──
  $('corregir').addEventListener('click', () => {
    const q = S.q;
    if (S.modo === 'escribir' && $('texto').value.trim().length < 15) { $('aviso').textContent = 'Escribe tu respuesta antes de corregir.'; $('aviso').className = 'msg ko'; return; }
    if (S.modo === 'foto' && !S.fotos.length) { $('aviso').textContent = 'Elige primero la foto o el PDF de tu respuesta.'; $('aviso').className = 'msg ko'; return; }
    pararCrono();
    const tiempo = $('reloj').textContent;
    let resp = [], hits = new Set();
    if (S.modo === 'escribir') {
      const txt = $('texto').value;
      const re = /[\p{L}\p{N}₀-₉]+/gu;
      let m;
      while ((m = re.exec(txt))) { const w = palabras(m[0])[0]; if (w) resp.push({ w, a: m.index, b: m.index + m[0].length }); }
      // apartados de la respuesta («a)», «b)»…) para comparar cada línea del criterio con su apartado
      const cortes = [];
      const reAp = /(^|\n)\s*(?:[IV]+\.\s*)?([a-h])\s*\)/g;
      while ((m = reAp.exec(txt))) cortes.push({ l: m[2], a: m.index });
      const apDe = (pos) => { let l = null; cortes.forEach((c) => { if (c.a <= pos) l = c.l; }); return l; };
      resp.forEach((r) => { r.ap = apDe(r.a); });
      let letra = null;
      const letraLinea = q.c.map((c) => {
        const mm = c.h.replace(/<[^>]+>/g, '').match(/^\s*(?:[IV]+\.\s*)?([a-h])(?:-[a-h])?\s*\)/);
        if (mm) letra = mm[1];
        return letra;
      });
      const lineaDe = {};
      q.s.forEach(([l, ks]) => ks.forEach((k) => { lineaDe[k] = l; }));
      const usarAps = cortes.length >= 2;
      S.estado = q.k.map((k, i) => {
        const l = letraLinea[lineaDe[i]];
        const idx = resp.map((_, j) => j).filter((j) => !usarAps || !l || !cortes.some((c) => c.l === l) || resp[j].ap === l);
        const r = buscar(k, idx.map((j) => resp[j]));
        if (r.e === 'si') r.pos.forEach((p) => hits.add(idx[p]));
        return r.e;
      });
    } else {
      S.estado = q.k.map(() => 'pend');
    }
    // criterio con las claves clicables
    $('criterio').innerHTML = q.c.map((l, i) => `<p data-l="${i}"><span class="lp"></span>${l.h}${l.a ? `<span class="ampl">${l.a}</span>` : ''}</p>`).join('');
    $('criterio').querySelectorAll('mark.k').forEach((m) => {
      m.tabIndex = 0; m.setAttribute('role', 'button');
      const cambiar = () => {
        const i = +m.dataset.k;
        S.estado[i] = S.estado[i] === 'si' ? 'no' : 'si';
        pintarEstado();
      };
      m.addEventListener('click', cambiar);
      m.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); cambiar(); } });
    });
    const foto = S.modo === 'foto';
    $('doble').classList.toggle('con-foto', foto);
    $('fotos').classList.toggle('oculto', !foto);
    $('fotos').innerHTML = foto ? S.fotos.map((f) => f.pdf ? `<object data="${f.url}" type="application/pdf">PDF</object>` : `<img src="${f.url}" alt="Tu respuesta">`).join('') : '';
    $('leyenda').innerHTML = foto
      ? '<span><mark class="k">gris</mark> sin marcar</span><span><mark class="k si">verde</mark> la he escrito</span><span><mark class="k no">rojo</mark> no la he escrito</span>'
      : '<span><mark class="k si">verde</mark> la has usado</span><span><mark class="k casi">naranja</mark> solo en parte: revísala</span><span><mark class="k no">rojo</mark> no aparece</span>';
    $('instr').textContent = foto
      ? 'Busca en tu hoja cada palabra clave y tócala: verde si la has escrito (o un término equivalente exacto), roja si no. La nota se calcula según las que marques.'
      : 'Si has usado un término equivalente que el corrector no ha reconocido, toca la palabra para cambiarla. Cuidado: el tribunal pide el término exacto, no una descripción aproximada.';
    // tu respuesta con las coincidencias resaltadas
    if (!foto) {
      const txt = $('texto').value;
      let out = '', pos = 0;
      resp.forEach((r, i) => { if (hits.has(i)) { out += escapar(txt.slice(pos, r.a)) + `<span class="hit">${escapar(txt.slice(r.a, r.b))}</span>`; pos = r.b; } });
      out += escapar(txt.slice(pos));
      $('tuRespuesta').innerHTML = `<h2 class="enun" style="margin-top:16px">Tu respuesta${tiempo !== '0:00' ? ` <span class="nota">(${tiempo} min)</span>` : ''}</h2><div class="respuesta">${out}</div>`;
    } else $('tuRespuesta').innerHTML = '';
    S.tiempo = tiempo;
    S.guardada = false;
    pintarEstado();
    mostrar('pregunta', 'correccion');
    $('correccion').scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  function calcular() {
    const q = S.q;
    const porLinea = q.c.map(() => [0, 0]);
    let total = 0, max = 0;
    q.s.forEach(([l, ks, need, pts]) => {
      const n = ks.filter((k) => S.estado[k] === 'si').length;
      const g = pts * Math.min(1, n / need);
      porLinea[l][0] += g; porLinea[l][1] += pts;
      total += g; max += pts;
    });
    const f = max ? q.p / max : 0; // si el criterio no suma el total, se reescala
    return { nota: total * f, porLinea: porLinea.map(([a, b]) => [a * f, b * f]) };
  }
  function pintarEstado() {
    const q = S.q;
    $('criterio').querySelectorAll('mark.k').forEach((m) => {
      const e = S.estado[+m.dataset.k];
      m.className = 'k' + (e === 'pend' ? '' : ' ' + e);
      m.setAttribute('aria-label', `${m.textContent}: ${e === 'si' ? 'incluida' : e === 'pend' ? 'sin marcar' : 'no incluida'}`);
    });
    const r = calcular();
    $('criterio').querySelectorAll('p[data-l]').forEach((p) => {
      const [a, b] = r.porLinea[+p.dataset.l];
      p.querySelector('.lp').textContent = b ? `${coma(a)} / ${coma(b)}` : '';
    });
    const usadas = S.estado.filter((e) => e === 'si').length;
    $('nota').textContent = `${coma(r.nota)} / ${coma(q.p)}`;
    $('notaTxt').textContent = `${usadas} de ${q.k.length} palabras clave` + (S.estado.includes('pend') ? ' · marca las que hayas escrito' : '');
    registrar(r.nota);
  }

  // guarda la nota y las palabras que faltan (se actualiza al tocar las claves)
  function registrar(nota) {
    const q = S.q, d = leer();
    d.hechas = (d.hechas || []).filter((h) => h.id !== q.id);
    d.hechas.push({ id: q.id, n: Math.round(nota * 100) / 100, p: q.p, f: Date.now() });
    d.hechas = d.hechas.slice(-300);
    d.fallos = d.fallos || {};
    const pend = S.estado.includes('pend');
    q.k.forEach((k, i) => {
      const clave = k.toLowerCase();
      const f = d.fallos[clave] || { k, ids: [] };
      f.ids = f.ids.filter((x) => x !== q.id);
      if (!pend && S.estado[i] !== 'si') f.ids.push(q.id);
      if (f.ids.length) d.fallos[clave] = f; else delete d.fallos[clave];
    });
    guardar(d);
    pintarRepaso();
  }

  function pintarRepaso() {
    const d = leer(), hechas = d.hechas || [];
    const fallos = Object.values(d.fallos || {}).sort((a, b) => b.ids.length - a.ids.length).slice(0, 25);
    if (!hechas.length) { $('repaso').innerHTML = ''; return; }
    const media = hechas.reduce((s, h) => s + h.n / h.p, 0) / hechas.length;
    $('repaso').innerHTML = `<details class="ayuda repaso"><summary>Tu repaso: ${hechas.length} pregunta${hechas.length > 1 ? 's' : ''} corregida${hechas.length > 1 ? 's' : ''} · media ${coma(10 * media)} sobre 10</summary>` +
      (fallos.length ? `<p>Palabras clave que te han faltado (toca una para volver a su pregunta):</p><ul>` +
        fallos.map((f) => `<li><button class="enlace" data-id="${escapar(f.ids[f.ids.length - 1])}">${escapar(f.k)}</button>${f.ids.length > 1 ? `<span class="chip">×${f.ids.length}</span>` : ''}</li>`).join('') + '</ul>' : '<p>¡No te ha faltado ninguna palabra clave!</p>') +
      '<p><button class="enlace" id="borrar">Borrar mi repaso</button></p></details>';
    $('repaso').querySelectorAll('[data-id]').forEach((b) => b.addEventListener('click', () => nueva(Q.find((q) => q.id === b.dataset.id))));
    $('borrar').addEventListener('click', () => { if (confirm('¿Borrar tu historial de preguntas y palabras para repasar?')) { guardar({}); pintarRepaso(); } });
  }
  pintarRepaso();

  // enlace directo a una pregunta: corrige.html#pau2018-...
  const inicial = location.hash && Q.find((q) => q.id === decodeURIComponent(location.hash.slice(1)));
  if (inicial) nueva(inicial);
})();
