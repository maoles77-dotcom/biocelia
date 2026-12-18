/* ══════════════════════════════════════════════════════════════
   Filtro por bancos de preguntas · BioCelia
   Permite elegir de qué bancos salen las preguntas: PAU Andalucía, Aragón, otras comunidades,
   preguntas competenciales de BioCelia y preguntas con figura de los documentos de clase.
   El banco se deduce del código de la pregunta. La selección se guarda en el navegador y vale
   para Entrenamiento, Simulacro y Contesta y corrígete. Usa los estilos de filtro-temas.js.
   ══════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  const BANCOS = [
    ['andalucia', 'PAU Andalucía', 'exámenes oficiales con su criterio de corrección'],
    ['aragon', 'Aragón', 'banco de la comisión de Aragón, con respuestas de BioCelia'],
    ['otras', 'Otras comunidades', 'Madrid, Cantabria, Murcia, Canarias, Navarra, Castilla y León, Asturias, La Rioja, Valencia, Galicia…'],
    ['biocelia', 'Preguntas competenciales de BioCelia', 'redactadas en BioCelia con el formato de la PAU'],
    ['clase', 'Preguntas con figura de los documentos de clase', ''],
  ];
  const OTRAS = /-(asturias|castilla-leon|castilla-la-mancha|madrid|murcia|canarias|cantabria|galicia|la-rioja|navarra|valencia|extremadura|baleares|pais-vasco|cataluna)-/;
  function bancoDe(q) {
    const id = q.id || '';
    if (/^(ent|sim)-/.test(id)) return 'biocelia';
    if (/^docx-/.test(id)) return 'clase';
    if (/-aragon-/.test(id)) return 'aragon';
    if (OTRAS.test(id)) return 'otras';
    return 'andalucia';
  }
  const ALMACEN = 'biocelia-bancos-excluidos';
  const leer = () => { try { return new Set(JSON.parse(localStorage.getItem(ALMACEN)) || []); } catch (e) { return new Set(); } };
  const guardar = (s) => { try { localStorage.setItem(ALMACEN, JSON.stringify([...s])); } catch (e) { /* sin almacenamiento */ } };
  let excluidos = leer();
  const admite = (q) => !excluidos.has(bancoDe(q));

  /** opciones: { contenedor, select, preguntas: () => array, alCambiar: fn, bloqueDe: q => bloque } */
  function montar(op) {
    if (window.FiltroTemas && FiltroTemas.estilos) FiltroTemas.estilos();
    const caja = document.createElement('details');
    caja.className = 'filtro-temas filtro-bancos';
    op.contenedor.appendChild(caja);
    function pintar() {
      const b = op.select ? op.select.value : '';
      const bloqueDe = op.bloqueDe || ((q) => q.block);
      const base = op.preguntas().filter((q) => !b || b === 'all' || bloqueDe(q) === b);
      const cuenta = {};
      base.forEach((q) => { const k = bancoDe(q); cuenta[k] = (cuenta[k] || 0) + 1; });
      const vis = BANCOS.filter(([k]) => cuenta[k]);
      const marcados = vis.filter(([k]) => !excluidos.has(k)).length;
      const disponibles = base.filter(admite).length;
      const abierto = caja.open;
      caja.innerHTML =
        `<summary><span class="ft-tit">🗂️ Bancos de preguntas</span> <span class="ft-res">${marcados === vis.length ? 'todos' : `${marcados} de ${vis.length}`} · ${disponibles} preguntas</span></summary>` +
        '<div class="ft-cuerpo">' +
        '<p class="ft-ayuda">Elige de qué bancos salen las preguntas. Se combina con «Temas que entran».</p>' +
        '<fieldset class="ft-grupo"><legend>Bancos</legend>' +
        vis.map(([k, nom, desc]) =>
          `<label class="ft-tema"><input type="checkbox" value="${k}"${excluidos.has(k) ? '' : ' checked'}><span>${nom} <small>(${cuenta[k]})</small>${desc ? `<br><small>${desc}</small>` : ''}</span></label>`).join('') +
        '</fieldset>' +
        (disponibles ? '' : '<p class="ft-aviso">⚠ Con estos bancos no hay preguntas: marca alguno más.</p>') +
        '</div>';
      caja.open = abierto;
      caja.querySelectorAll('input[type=checkbox]').forEach((i) => i.addEventListener('change', () => {
        if (i.checked) excluidos.delete(i.value); else excluidos.add(i.value);
        guardar(excluidos); pintar(); if (op.alCambiar) op.alCambiar();
      }));
    }
    if (op.select) op.select.addEventListener('change', pintar);
    pintar();
    return { pintar };
  }

  window.FiltroBancos = {
    admite, bancoDe, montar,
    nombre: (k) => (BANCOS.find((b) => b[0] === k) || [k, k])[1],
    firma: () => [...excluidos].sort().join(','),
    activo: () => excluidos.size > 0,
  };
})();
