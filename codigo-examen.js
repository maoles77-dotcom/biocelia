/* ══════════════════════════════════════════════════════════════
   Código de examen · BioCelia
   Convierte las 8 preguntas de un simulacro (2 de la Parte I y las opciones A y B de las
   preguntas 3, 4 y 5) en un código corto, y al revés. Cada pregunta tiene un número fijo
   (data/numeros-preguntas.js), escrito con 3 caracteres en base 32 (alfabeto de Crockford,
   sin I, L, O ni U para que no se confundan al teclearlo), más un carácter de control.
   Formato: BC-XXXXX-XXXXX-XXXXX-XXXXX-XXXXX
   ══════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  const ALFA = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
  const NUM = window.BIOCELIA_NUM || {};
  const ID = {};
  Object.keys(NUM).forEach((id) => { ID[NUM[id]] = id; });

  const control = (vals) => ALFA[vals.reduce((s, v, i) => (s + v * (i + 3)) % 32, 7)];

  /** ids (8, en orden) → código, o null si alguna pregunta aún no tiene número */
  function crear(ids) {
    const vals = [];
    for (const id of ids) {
      const n = NUM[id];
      if (!n) return null;
      vals.push(Math.floor(n / 1024), Math.floor(n / 32) % 32, n % 32);
    }
    const cuerpo = vals.map((v) => ALFA[v]).join('') + control(vals);
    return 'BC-' + cuerpo.match(/.{1,5}/g).join('-');
  }

  /** código → {ids} o {error} */
  function leer(texto) {
    let t = String(texto || '').toUpperCase().replace(/^.*?BC[-\s]?/, '').replace(/[\s-]/g, '')
      .replace(/O/g, '0').replace(/[IL]/g, '1');
    if (t.length !== 25) return { error: 'El código debe tener 25 caracteres después de «BC-».' };
    const vals = [];
    for (const c of t) {
      const v = ALFA.indexOf(c);
      if (v < 0) return { error: `El carácter «${c}» no puede aparecer en un código.` };
      vals.push(v);
    }
    const chk = vals.pop();
    if (ALFA[chk] !== control(vals)) return { error: 'El código no es correcto: revisa si hay algún carácter mal copiado.' };
    const ids = [];
    for (let i = 0; i < 24; i += 3) {
      const id = ID[vals[i] * 1024 + vals[i + 1] * 32 + vals[i + 2]];
      if (!id) return { error: 'El código contiene una pregunta que no existe en el banco.' };
      ids.push(id);
    }
    return { ids };
  }

  window.CodigoExamen = { crear, leer };
})();
