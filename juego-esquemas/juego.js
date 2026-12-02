// Taller de Esquemas · BioCelia
// Tres modos con los esquemas SVG de los apuntes (datos en datos.js, generados por tools/juego_esquemas_datos.py):
//   rotular  → se tapan los rótulos y se numeran; el alumno coloca cada nombre en su hueco
//   dibujar  → se pide dibujar el esquema con tiempo; luego se muestra el modelo y se marcan las partes acertadas
//   adivinar → se muestra el esquema sin rótulos y hay que elegir qué es entre cuatro opciones
(function () {
  'use strict';
  const D = window.ESQUEMAS;
  const $ = (id) => document.getElementById(id);
  const MAX_HUECOS = 8, MAX_LISTA = 12;
  const NS = 'http://www.w3.org/2000/svg';
  const cache = {};
  const S = { modo: 'rotular', lista: [], ronda: 0, rondas: 10, equipos: [], turno: 0, clase: false,
              aciertos: 0, total: 0, fallos: [], reloj: null, actual: null, huecos: [], sel: null, fichaSel: null };

  const barajar = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const unicos = (rot) => [...new Set(rot.map((r) => r[1]))];
  const guardar = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* sin almacenamiento */ } };
  const leer = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const contar = (path, title) => { try { window.goatcounter && window.goatcounter.count({ path, title, event: true }); } catch (e) { /* nada */ } };

  // ───────── Configuración ─────────
  function rellenarFiltros() {
    const b = $('bloque');
    b.innerHTML = '<option value="">Todos los bloques</option>' +
      Object.entries(D.bloques).map(([k, v]) => `<option value="${k}">${v}</option>`).join('');
    b.addEventListener('change', rellenarTemas);
    $('tema').addEventListener('change', actualizarDisponibles);
    rellenarTemas();
  }
  function rellenarTemas() {
    const bl = $('bloque').value;
    $('tema').innerHTML = '<option value="">Todos los temas</option>' + Object.entries(D.temas)
      .filter(([k]) => !bl || k[0] === bl)
      .map(([k, v]) => `<option value="${k}">${k.toUpperCase()} · ${v}</option>`).join('');
    actualizarDisponibles();
  }
  function filtrados() {
    const bl = $('bloque').value, te = $('tema').value;
    return D.esquemas.filter((e) => (!bl || e.tema[0] === bl) && (!te || e.tema === te) &&
      (S.modo !== 'dibujar' || unicos(e.rotulos).length >= 4));
  }
  function actualizarDisponibles() {
    const n = filtrados().length;
    $('disponibles').textContent = `${n} esquema${n === 1 ? '' : 's'} disponible${n === 1 ? '' : 's'} con estos filtros.`;
    $('empezar').disabled = n === 0;
  }
  document.querySelectorAll('.modo').forEach((b) => b.addEventListener('click', () => {
    document.querySelectorAll('.modo').forEach((x) => x.setAttribute('aria-pressed', x === b ? 'true' : 'false'));
    S.modo = b.dataset.modo;
    actualizarDisponibles();
  }));
  function pintarEquipos() {
    const clase = document.querySelector('input[name=jug]:checked').value === 'clase';
    $('equipos').classList.toggle('ver', clase);
    $('numEqWrap').classList.toggle('oculto', !clase);
    const n = +$('numEq').value, prev = [...$('equipos').querySelectorAll('input')].map((i) => i.value);
    $('equipos').innerHTML = Array.from({ length: n }, (_, i) =>
      `<input type="text" aria-label="Nombre del equipo ${i + 1}" value="${(prev[i] || 'Equipo ' + (i + 1)).replace(/"/g, '&quot;')}">`).join('');
  }
  document.querySelectorAll('input[name=jug]').forEach((r) => r.addEventListener('change', pintarEquipos));
  $('numEq').addEventListener('change', pintarEquipos);

  $('empezar').addEventListener('click', empezar);
  $('otra').addEventListener('click', empezar);
  $('cambiar').addEventListener('click', () => { mostrar('config'); });

  function mostrar(id) {
    ['config', 'juego', 'final'].forEach((x) => $(x).classList.toggle('oculto', x !== id));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function empezar() {
    const lista = filtrados();
    if (!lista.length) return;
    S.clase = document.querySelector('input[name=jug]:checked').value === 'clase';
    S.equipos = S.clase ? [...$('equipos').querySelectorAll('input')].map((i, k) => ({ nombre: i.value.trim() || `Equipo ${k + 1}`, puntos: 0 })) : [];
    S.rondas = Math.min(+$('rondas').value, lista.length);
    S.lista = barajar(lista).slice(0, S.rondas);
    S.ronda = 0; S.turno = 0; S.aciertos = 0; S.total = 0; S.fallos = [];
    document.body.classList.toggle('grande', S.clase);
    contar(`esquemas-${S.modo}${S.clase ? '-clase' : ''}`, `Taller de Esquemas: ${S.modo}`);
    mostrar('juego');
    siguiente();
  }

  // ───────── Rondas ─────────
  function pintarMarcador() {
    $('marcador').innerHTML = S.clase
      ? S.equipos.map((e, i) => `<div class="${i === S.turno ? 'turno' : ''}">${escapar(e.nombre)} <small>${e.puntos} pts</small></div>`).join('')
      : `<div>Aciertos <small>${S.aciertos} / ${S.total}</small></div>`;
  }
  function escapar(t) { const d = document.createElement('div'); d.textContent = t; return d.innerHTML; }

  async function siguiente() {
    pararReloj();
    if (S.ronda >= S.lista.length) return terminar();
    const e = S.lista[S.ronda];
    S.actual = e;
    $('progreso').innerHTML = `Ronda <b>${S.ronda + 1}</b> de ${S.lista.length}` +
      (S.clase ? ` · turno de <b>${escapar(S.equipos[S.turno].nombre)}</b>` : '');
    $('temaActual').textContent = `${e.tema.toUpperCase()} · ${D.temas[e.tema]}`;
    $('msg').textContent = ''; $('msg').className = 'msg';
    $('zona').innerHTML = ''; $('acciones').innerHTML = ''; $('reloj').classList.add('oculto');
    $('lienzo').classList.remove('oculto'); $('lienzo').innerHTML = '<p class="nota">Cargando el esquema…</p>';
    pintarMarcador();
    let svg;
    try { svg = await cargar(e.src); } catch (err) {
      $('lienzo').innerHTML = '<p class="msg ko">No se ha podido cargar el esquema. Si has abierto el archivo desde el ordenador, usa la web publicada.</p>';
      boton('Saltar', () => { S.ronda++; siguiente(); });
      return;
    }
    if (S.modo === 'rotular') rondaRotular(e, svg);
    else if (S.modo === 'dibujar') rondaDibujar(e, svg);
    else rondaAdivinar(e, svg);
  }

  async function cargar(src) {
    if (!cache[src]) {
      const r = await fetch(src);
      if (!r.ok) throw new Error(r.status);
      cache[src] = await r.text();
    }
    $('lienzo').innerHTML = cache[src];
    const svg = $('lienzo').querySelector('svg');
    svg.querySelectorAll('title').forEach((t) => t.remove());
    svg.removeAttribute('role');
    svg.setAttribute('aria-hidden', 'true');
    return svg;
  }

  function boton(texto, fn, sec) {
    const b = document.createElement('button');
    b.className = 'boton' + (sec ? ' sec' : '');
    b.textContent = texto;
    b.addEventListener('click', fn);
    $('acciones').appendChild(b);
    return b;
  }
  function puntuar(ok, total) {
    S.aciertos += ok; S.total += total;
    if (S.clase) S.equipos[S.turno].puntos += ok;
    pintarMarcador();
  }
  function pasar() {
    S.ronda++;
    if (S.clase) S.turno = (S.turno + 1) % S.equipos.length;
    siguiente();
  }

  // ───────── Rotular ─────────
  function rondaRotular(e, svg) {
    $('enunciado').textContent = 'Identifica las estructuras numeradas';
    const textos = [...svg.querySelectorAll('text')];
    const elegidos = new Set(barajar(unicos(e.rotulos)).slice(0, MAX_HUECOS));
    const rot = e.rotulos.filter(([i, t]) => elegidos.has(t) && textos[i]);
    S.huecos = []; S.sel = null; S.fichaSel = null;
    rot.forEach(([i, t], k) => {
      const el = textos[i];
      let bb;
      try { bb = el.getBBox(); } catch (err) { return; }
      if (!bb.width) return;
      const g = document.createElementNS(NS, 'g');
      g.setAttribute('class', 'hueco');
      g.setAttribute('tabindex', '0');
      g.setAttribute('role', 'button');
      if (el.getAttribute('transform')) g.setAttribute('transform', el.getAttribute('transform'));
      const fs = parseFloat(el.getAttribute('font-size')) || 14;
      const rect = document.createElementNS(NS, 'rect');
      const w = Math.max(bb.width, fs * 2.2) + 8;
      rect.setAttribute('x', bb.x - 4 - (w - bb.width - 8) / 2); rect.setAttribute('y', bb.y - 3);
      rect.setAttribute('width', w); rect.setAttribute('height', bb.height + 6); rect.setAttribute('rx', 6);
      const tx = document.createElementNS(NS, 'text');
      tx.setAttribute('x', bb.x + bb.width / 2); tx.setAttribute('y', bb.y + bb.height / 2);
      tx.setAttribute('text-anchor', 'middle'); tx.setAttribute('dominant-baseline', 'central');
      tx.setAttribute('font-size', fs);
      tx.textContent = k + 1;
      g.append(rect, tx);
      el.style.visibility = 'hidden';
      el.after(g);
      const h = { g, tx, correcto: t, puesto: null, num: k + 1 };
      g.setAttribute('aria-label', `Hueco ${k + 1}`);
      g.addEventListener('click', () => elegirHueco(h));
      g.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); elegirHueco(h); } });
      S.huecos.push(h);
    });
    // fichas (una por hueco; si un nombre se repite, aparece tantas veces como huecos)
    const zona = document.createElement('div');
    zona.className = 'fichas';
    barajar(S.huecos.map((h) => h.correcto)).forEach((t) => {
      const f = document.createElement('button');
      f.className = 'ficha'; f.textContent = t;
      f.addEventListener('click', () => elegirFicha(f));
      zona.appendChild(f);
    });
    $('zona').innerHTML = '<p class="nota">Toca un número del esquema y después su nombre (o al revés).</p>';
    $('zona').appendChild(zona);
    boton('Comprobar', comprobarRotulos);
    boton('Saltar', () => { S.fallos.push(e.titulo); puntuar(0, S.huecos.length); pasar(); }, true);
  }
  function marcarSel() { S.huecos.forEach((h) => h.g.classList.toggle('sel', h === S.sel)); }
  function elegirHueco(h) {
    if (h.g.classList.contains('ok') || h.g.classList.contains('ko')) return;
    if (S.fichaSel) { colocar(h, S.fichaSel); S.fichaSel.style.outline = ''; S.fichaSel = null; return; }
    S.sel = S.sel === h ? null : h; marcarSel();
  }
  function elegirFicha(f) {
    if (f.classList.contains('usada')) return;
    if (S.sel) { colocar(S.sel, f); S.sel = null; marcarSel(); return; }
    if (S.fichaSel) S.fichaSel.style.outline = '';
    S.fichaSel = S.fichaSel === f ? null : f;
    if (S.fichaSel) f.style.outline = '3px solid #c77d00';
  }
  function colocar(h, f) {
    if (h.puesto) h.puesto.classList.remove('usada');
    h.puesto = f; f.classList.add('usada');
    h.tx.textContent = `${h.num}. ${f.textContent}`;
  }
  function comprobarRotulos() {
    let ok = 0;
    S.huecos.forEach((h) => {
      const bien = h.puesto && h.puesto.textContent === h.correcto;
      if (bien) ok++;
      h.g.classList.add(bien ? 'ok' : 'ko');
      h.tx.textContent = bien ? h.correcto : `${h.num}. ${h.correcto}`;
    });
    if (ok < S.huecos.length) S.fallos.push(`${S.actual.titulo}: ${S.huecos.filter((h) => !(h.puesto && h.puesto.textContent === h.correcto)).map((h) => h.correcto).join(', ')}`);
    puntuar(ok, S.huecos.length);
    $('msg').textContent = ok === S.huecos.length ? `¡Todo correcto! ${ok} de ${ok}.` : `${ok} de ${S.huecos.length} correctos. En rojo, la respuesta buena.`;
    $('msg').className = 'msg ' + (ok === S.huecos.length ? 'ok' : 'ko');
    $('zona').innerHTML = '';
    $('acciones').innerHTML = '';
    boton(S.ronda + 1 < S.lista.length ? 'Siguiente' : 'Ver resultados', pasar);
  }

  // ───────── Dibujar ─────────
  function rondaDibujar(e, svg) {
    const partes = unicos(e.rotulos).slice(0, MAX_LISTA);
    $('enunciado').textContent = `Dibuja el esquema: ${e.titulo}`;
    $('lienzo').classList.add('oculto');
    $('zona').innerHTML = `<p>Haz el dibujo en papel e <b>indica al menos ${Math.min(partes.length, 6)} partes</b> con sus nombres. Cuando termines, compáralo con el modelo.</p>
      <div class="fila"><label for="minutos">Tiempo</label><select id="minutos"><option value="2">2 min</option><option value="3" selected>3 min</option><option value="5">5 min</option><option value="0">Sin reloj</option></select></div>`;
    $('minutos').addEventListener('change', () => arrancarReloj(+$('minutos').value));
    arrancarReloj(3);
    boton('Ya he terminado: ver el modelo', () => mostrarModelo(e, partes));
  }
  function arrancarReloj(min) {
    pararReloj();
    const r = $('reloj');
    if (!min) { r.classList.add('oculto'); return; }
    let s = min * 60;
    r.classList.remove('oculto', 'fin');
    const pinta = () => { r.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
    pinta();
    S.reloj = setInterval(() => { s--; pinta(); if (s <= 0) { pararReloj(); r.classList.add('fin'); r.textContent = '¡Tiempo!'; } }, 1000);
  }
  function pararReloj() { if (S.reloj) clearInterval(S.reloj); S.reloj = null; }
  function mostrarModelo(e, partes) {
    pararReloj();
    $('reloj').classList.add('oculto');
    $('lienzo').classList.remove('oculto');
    $('zona').innerHTML = '<p><b>Marca las partes que aparecían bien nombradas en tu dibujo:</b></p><ul class="lista">' +
      partes.map((p, i) => `<li><label><input type="checkbox" id="p${i}"> ${escapar(p)}</label></li>`).join('') + '</ul>';
    $('acciones').innerHTML = '';
    boton('Puntuar', () => {
      const ok = partes.filter((_, i) => $('p' + i).checked).length;
      if (ok < partes.length / 2) S.fallos.push(e.titulo);
      puntuar(ok, partes.length);
      $('msg').textContent = `${ok} de ${partes.length} partes.` + (ok >= partes.length * 0.8 ? ' ¡Muy completo!' : ' Repasa las que te faltaban: en la PAU se pide nombrarlas.');
      $('msg').className = 'msg ' + (ok >= partes.length * 0.6 ? 'ok' : 'ko');
      $('acciones').innerHTML = '';
      boton(S.ronda + 1 < S.lista.length ? 'Siguiente' : 'Ver resultados', () => { $('lienzo').classList.remove('oculto'); pasar(); });
    });
  }

  // ───────── Adivinar ─────────
  function rondaAdivinar(e, svg) {
    $('enunciado').textContent = '¿Qué representa este esquema?';
    // se tapan los rótulos y títulos internos, también las palabras cortas («Cera», «agua», «Timo») y las siglas
    // que delatan el esquema; quedan a la vista los símbolos y fórmulas (OH, CH₂, COOH), aminoácidos y codones
    const rotulos = new Set(e.rotulos.map((r) => r[0]));
    const SIGLAS = /^(RER|REL|Ig[GMAED]|G[012]|ADN\w*|ARN\w*|STOP)$/;
    svg.querySelectorAll('text').forEach((t, i) => {
      const x = t.textContent.trim();
      if (x.length > 4 || rotulos.has(i) || /[a-záéíóúüñ]{3}/.test(x) || SIGLAS.test(x)) t.style.visibility = 'hidden';
    });
    const mismos = D.esquemas.filter((x) => x !== e && x.tema[0] === e.tema[0] && x.titulo !== e.titulo);
    const otros = D.esquemas.filter((x) => x !== e && x.titulo !== e.titulo);
    const distractores = barajar(mismos.length >= 3 ? mismos : otros).slice(0, 3).map((x) => x.titulo);
    const ops = barajar([e.titulo, ...distractores]);
    const zona = document.createElement('div');
    zona.className = 'opciones';
    ops.forEach((t) => {
      const b = document.createElement('button');
      b.className = 'opcion'; b.textContent = t;
      b.addEventListener('click', () => {
        const bien = t === e.titulo;
        zona.querySelectorAll('.opcion').forEach((o) => { o.disabled = true; if (o.textContent === e.titulo) o.classList.add('ok'); });
        if (!bien) { b.classList.add('ko'); S.fallos.push(e.titulo); }
        svg.querySelectorAll('text').forEach((x) => { x.style.visibility = ''; });
        puntuar(bien ? 1 : 0, 1);
        $('msg').textContent = bien ? '¡Correcto! Ahora puedes ver el esquema con sus rótulos.' : 'No es ese. Fíjate en el esquema con sus rótulos.';
        $('msg').className = 'msg ' + (bien ? 'ok' : 'ko');
        boton(S.ronda + 1 < S.lista.length ? 'Siguiente' : 'Ver resultados', pasar);
      });
      zona.appendChild(b);
    });
    $('zona').appendChild(zona);
  }

  // ───────── Final ─────────
  function terminar() {
    pararReloj();
    mostrar('final');
    const pct = S.total ? Math.round(100 * S.aciertos / S.total) : 0;
    if (S.clase) {
      const orden = S.equipos.slice().sort((a, b) => b.puntos - a.puntos);
      $('finTitulo').textContent = orden.length && orden[0].puntos > (orden[1] ? orden[1].puntos : -1)
        ? `¡Gana ${orden[0].nombre}!` : '¡Empate!';
      $('finCuerpo').innerHTML = '<ol class="resumen">' + orden.map((e) => `<li><b>${escapar(e.nombre)}</b>: ${e.puntos} puntos</li>`).join('') + '</ol>';
    } else {
      const clave = 'biocelia-esquemas-' + S.modo, antes = +(leer(clave) || 0);
      if (pct > antes) guardar(clave, pct);
      $('finTitulo').textContent = `${pct} % de aciertos`;
      $('finCuerpo').innerHTML = `<p>${S.aciertos} de ${S.total} ${S.modo === 'adivinar' ? 'esquemas reconocidos' : 'partes'}${pct > antes && antes ? ` · ¡nuevo récord! (antes ${antes} %)` : antes ? ` · tu récord: ${Math.max(antes, pct)} %` : ''}.</p>` +
        (S.fallos.length ? '<p><b>Para repasar:</b></p><ul class="resumen">' + S.fallos.map((f) => `<li>${escapar(f)}</li>`).join('') + '</ul>' : '<p>¡Sin fallos!</p>');
    }
  }

  rellenarFiltros();
  pintarEquipos();
})();
