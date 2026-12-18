/* ══════════════════════════════════════════════════════════════
   Filtro por temas · BioCelia
   Permite elegir, dentro de cada bloque, los temas que ya se han dado.
   Usa data/temas-preguntas.js (generado por tools/clasificar_temas.py).
   Una pregunta que toca varios temas solo sale si están marcados todos los suyos.
   La selección se guarda en el navegador.
   ══════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  const T = window.BIOCELIA_TEMAS;
  if (!T) { window.FiltroTemas = null; return; }

  const LETRAS = { a: 'A · Biomoléculas', b: 'B · Genética molecular', c: 'C · Biología celular', d: 'D · Metabolismo',
                   e: 'E · Microbiología y biotecnología', f: 'F · Inmunología', g: 'Fuera de las directrices' };
  const letra = (cod) => cod === 'gm' ? 'g' : cod[0];
  const etiqueta = (cod) => cod === 'gm' ? T.temas.gm : `${cod.toUpperCase()} · ${T.temas[cod]}`;
  const ALMACEN = 'biocelia-temas-excluidos';
  const leer = () => { try { return new Set(JSON.parse(localStorage.getItem(ALMACEN)) || []); } catch (e) { return new Set(); } };
  const guardar = (s) => { try { localStorage.setItem(ALMACEN, JSON.stringify([...s])); } catch (e) { /* sin almacenamiento */ } };

  let excluidos = leer();
  const temasDe = (q) => T.preguntas[q.id] || [];
  const admite = (q) => temasDe(q).every((c) => !excluidos.has(c));

  /**
   * opciones: { contenedor, select, preguntas: () => array con todas las preguntas, alCambiar: fn,
   *             bloqueDe: q => bloque de la pregunta (por defecto q.block) }
   */
  function estilos() {
    if (document.getElementById('ft-estilos')) return;
    const st = document.createElement('style');
    st.id = 'ft-estilos';
    st.textContent = `
.filtro-temas{text-align:left;margin:10px 0 14px;border:1px solid #d5dee6;border-radius:12px;background:#f8fafc;font-size:.92rem}
.filtro-temas summary{cursor:pointer;padding:10px 14px;display:flex;flex-wrap:wrap;gap:4px 10px;align-items:baseline;list-style-position:inside}
.filtro-temas .ft-tit{font-weight:800;color:#1f3b57}
.filtro-temas .ft-res{color:#5b6b7b;font-size:.85rem}
.filtro-temas .ft-cuerpo{padding:0 14px 12px}
.filtro-temas .ft-ayuda{color:#5b6b7b;font-size:.85rem;margin:0 0 8px}
.filtro-temas .ft-acciones{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:8px}
.filtro-temas .ft-acciones button{font:inherit;font-size:.82rem;font-weight:700;padding:5px 12px;border-radius:999px;border:1.5px solid #b9c7d3;background:#fff;color:#1f3b57;cursor:pointer}
.filtro-temas .ft-grupo{border:0;margin:6px 0 0;padding:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:2px 14px}
.filtro-temas legend{grid-column:1/-1;font-weight:800;font-size:.8rem;text-transform:uppercase;letter-spacing:.05em;color:#0e8f74;margin:6px 0 2px;padding:0}
.filtro-temas .ft-tema{display:flex;gap:7px;align-items:baseline;padding:3px 0;cursor:pointer;line-height:1.35}
.filtro-temas .ft-tema small{color:#7b8a98}
.filtro-temas .ft-fuera{color:#8a5a00}
.filtro-temas .ft-aviso{color:#c0392b;font-weight:700;margin:8px 0 0}
@media print{.filtro-temas{display:none}}`;
    document.head.appendChild(st);
  }

  function montar(op) {
    estilos();
    const caja = document.createElement('details');
    caja.className = 'filtro-temas';
    op.contenedor.appendChild(caja);

    function temasVisibles() {
      const b = op.select.value;
      if (!b || b === 'all') return Object.keys(T.temas);
      const lista = T.bloques[b] || Object.keys(T.temas).filter((c) => (T.bloques[b] || []).includes(c));
      return lista.length ? lista : Object.keys(T.temas);
    }

    function pintar() {
      const b = op.select.value;
      const bloqueDe = op.bloqueDe || ((q) => q.block);
      const base = op.preguntas().filter((q) => !b || b === 'all' || bloqueDe(q) === b);
      const cuenta = {};
      base.forEach((q) => temasDe(q).forEach((c) => { cuenta[c] = (cuenta[c] || 0) + 1; }));
      const vis = temasVisibles().filter((c) => cuenta[c]);
      const marcados = vis.filter((c) => !excluidos.has(c)).length;
      const disponibles = base.filter(admite).length;
      const abierto = caja.open;
      const grupos = {};
      vis.forEach((c) => { (grupos[letra(c)] = grupos[letra(c)] || []).push(c); });
      caja.innerHTML =
        `<summary><span class="ft-tit">📚 Temas que entran</span> <span class="ft-res">${marcados === vis.length ? 'todos' : `${marcados} de ${vis.length}`} · ${disponibles} preguntas</span></summary>` +
        '<div class="ft-cuerpo">' +
        '<p class="ft-ayuda">Desmarca los temas que aún no habéis dado. Una pregunta que mezcla varios temas solo sale si están marcados todos.</p>' +
        '<div class="ft-acciones"><button type="button" data-acc="todos">Marcar todos</button><button type="button" data-acc="ninguno">Desmarcar todos</button></div>' +
        Object.keys(grupos).sort().map((l) =>
          `<fieldset class="ft-grupo"><legend>${LETRAS[l]}</legend>` +
          grupos[l].sort().map((c) =>
            `<label class="ft-tema${c === 'gm' ? ' ft-fuera' : ''}"><input type="checkbox" value="${c}"${excluidos.has(c) ? '' : ' checked'}><span>${etiqueta(c)} <small>(${cuenta[c]})</small></span></label>`).join('') +
          '</fieldset>').join('') +
        (disponibles ? '' : '<p class="ft-aviso">⚠ Con estos temas no hay preguntas: marca alguno más.</p>') +
        '</div>';
      caja.open = abierto;
      caja.querySelectorAll('input[type=checkbox]').forEach((i) => i.addEventListener('change', () => {
        if (i.checked) excluidos.delete(i.value); else excluidos.add(i.value);
        cambio();
      }));
      caja.querySelectorAll('[data-acc]').forEach((btn) => btn.addEventListener('click', () => {
        vis.forEach((c) => { if (btn.dataset.acc === 'todos') excluidos.delete(c); else excluidos.add(c); });
        cambio();
      }));
    }
    function cambio() { guardar(excluidos); pintar(); if (op.alCambiar) op.alCambiar(); }
    op.select.addEventListener('change', pintar);
    pintar();
    return { pintar };
  }

  window.FiltroTemas = {
    admite,
    temasDe,
    montar,
    estilos,
    firma: () => [...excluidos].sort().join(','),
    activo: () => excluidos.size > 0,
  };
})();
