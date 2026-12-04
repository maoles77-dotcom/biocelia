"""Datos de «Contesta y corrígete» (practica-pau/corrige.html).

Toma del banco histórico (data/preguntas-historico.js) las preguntas cuyo criterio
oficial tiene palabras clave (<mark class="clave-criterio">) y divide cada línea del
criterio en partes puntuables: cada parte termina en su puntuación «(0,4 p)» y lleva
sus palabras clave y, si el criterio lo dice («0,2 p cada una», «Solo dos»), cuántas
hacen falta para la puntuación completa.

Salida: practica-pau/datos-corrige.js  (window.CORRIGE = {preguntas: [...]})
Uso: python tools/corrige_pau_datos.py
"""
import json
import re
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
ORIGEN = RAIZ / 'data' / 'preguntas-historico.js'
SALIDA = RAIZ / 'practica-pau' / 'datos-corrige.js'

MARCA = re.compile(r'<mark class="clave-criterio">(.*?)</mark>', re.S)
REDACTADO = re.compile(r'\s*<span class="redactado">(.*?)</span>', re.S)
PUNTOS = re.compile(r'\((?:hasta\s+)?(\d+(?:[,.]\d+)?)\s*(?:p|ptos?|puntos?)\.?\)', re.I)
CADA = re.compile(r'(\d+(?:[,.]\d+)?)\s*(?:p|ptos?|puntos?)\.?\s*(?:cada|por\s+cada|por)\b', re.I)
CADA2 = re.compile(r'\ba\s+(\d+(?:[,.]\d+)?)\s*(?:p|ptos?|puntos?)\b', re.I)
CUANTAS = re.compile(r'(?:^|[.;:(]\s*|\bsolo\s+|\bsólo\s+)(dos|tres|cuatro|cinco)\b\s*[,:()]', re.I)
UNA = re.compile(r'\b(?:basta(?:\s+con)?|una\s+sola|un\s+solo)\s+(una|uno|dos|tres|razón|definición|ejemplo)\b'
                 r'|\buna\s+sola\s+\w+\s+basta', re.I)
CADA_PAREN = re.compile(r'\((?:[^()]*?\D,\s*)?(\d+(?:[,.]\d+)?)\s*(?:p|ptos?|puntos?)?\.?\s+(?:cada|por)\s+\w+\)', re.I)
NUM = {'dos': 2, 'tres': 3, 'cuatro': 4, 'cinco': 5, 'una': 1, 'uno': 1}
ETIQ = re.compile(r'<[^>]+>')


def num(t):
    return float(t.replace(',', '.'))


def cargar():
    s = ORIGEN.read_text(encoding='utf-8')
    d = json.loads(s[s.index('{'):s.rstrip().rstrip(';').rindex('}') + 1])
    vistas, out = set(), []
    for e in d['entrenamiento'] + d['simulacro']:
        if e['id'] not in vistas:
            vistas.add(e['id'])
            out.append(e)
    return out


def trocear(linea, claves):
    """Devuelve (html con <mark data-k>, lista de partes) para una línea del criterio."""
    m = REDACTADO.search(linea)
    ampl = ''
    if m:
        ampl = ' '.join(x.strip() for x in REDACTADO.findall(linea))
        linea = REDACTADO.sub('', linea).strip()
    partes, actual = [], {'k': [], 'txt': ''}
    html, pos = [], 0
    # recorremos marcas y puntuaciones en orden
    eventos = [(mm.start(), mm.end(), 'k', mm) for mm in MARCA.finditer(linea)]
    for rx in (PUNTOS, CADA_PAREN):
        for mp in rx.finditer(linea):
            if not any(a <= mp.start() < b for a, b, _, _ in eventos):
                eventos.append((mp.start(), mp.end(), 'p' if rx is PUNTOS else 'c', mp))
    eventos.sort(key=lambda x: x[0])
    for a, b, tipo, mm in eventos:
        html.append(linea[pos:a])
        actual['txt'] += ETIQ.sub('', linea[pos:a])
        if tipo == 'k':
            i = len(claves)
            claves.append(ETIQ.sub('', mm.group(1)).strip())
            actual['k'].append(i)
            actual['txt'] += claves[-1]
            html.append(f'<mark class="k" data-k="{i}">{mm.group(1)}</mark>')
        elif tipo == 'c' and not actual['k']:
            # «(Solo tres, 0,1 p cada uno)» delante de la lista: no cierra parte, la anuncia
            html.append(linea[a:b])
            actual['txt'] += linea[a:b]
        else:
            html.append(linea[a:b])
            actual['txt'] += linea[a:b]
            if tipo == 'c':
                # «… (0,2 p cada uno)» detrás de la lista: cuenta cada clave
                actual['pts'] = num(mm.group(1)) * len(actual['k'])
                actual['fijo'] = True
            else:
                actual['pts'] = num(mm.group(1))
            partes.append(actual)
            actual = {'k': [], 'txt': ''}
        pos = b
    html.append(linea[pos:])
    actual['txt'] += ETIQ.sub('', linea[pos:])
    if actual['k']:
        partes.append(actual)
    elif partes:
        partes[-1]['txt'] += actual['txt']
    # cuántas claves hacen falta en cada parte
    for p in partes:
        p['need'] = len(p['k'])
        t = p['txt']
        if re.search(r'\betc\b', t) and len(p['k']) > 1:
            p['need'] = len(p['k']) - 1
        mc = CADA.search(t) or CADA2.search(t)
        cada = num(mc.group(1)) if mc else 0
        if cada > 0 and p.get('pts') and not p.get('fijo'):
            p['need'] = max(1, min(len(p['k']), round(p['pts'] / cada)))
        mq = CUANTAS.search(t)
        if mq:
            p['need'] = max(1, min(len(p['k']), NUM[mq.group(1).lower()]))
        mu = UNA.search(t)
        if mu:
            p['need'] = max(1, min(len(p['k']), NUM.get((mu.group(1) or 'una').lower(), 1)))
        if cada > 0 and 'pts' not in p:
            p['pts'] = round(cada * p['need'], 3)
        p.pop('fijo', None)
        del p['txt']
    return ''.join(html), partes, ampl


def preparar(e):
    claves, lineas, partes = [], [], []
    for c in e['c']:
        h, ps, ampl = trocear(c, claves)
        for p in ps:
            p['l'] = len(lineas)
        lineas.append({'h': h, 'a': ampl} if ampl else {'h': h})
        partes.extend(p for p in ps if p['k'])
    if not claves:
        return None
    # partes sin puntuación: reparten lo que falte hasta el total, según su nº de claves
    sabidas = sum(p.get('pts', 0) for p in partes)
    sin = [p for p in partes if 'pts' not in p]
    resto = max(0.0, e['puntos'] - sabidas)
    nk = sum(len(p['k']) for p in sin) or 1
    for p in sin:
        p['pts'] = round(resto * len(p['k']) / nk, 3) if resto > 0.01 else 0
    if sum(p['pts'] for p in partes) <= 0:
        for p in partes:
            p['pts'] = round(e['puntos'] * len(p['k']) / len(claves), 3)
    q = {
        'id': e['id'], 'b': e['block'], 't': e['topic'], 'e': e['etiqueta'],
        'p': e['puntos'], 'q': e['q'].replace('src="assets/', 'src="../assets/'),  # figuras dentro del enunciado: la página está en practica-pau/
        'k': claves, 'c': lineas,
        's': [[p['l'], p['k'], p['need'], round(p['pts'], 3)] for p in partes],
    }
    if e.get('imgSrc'):
        q['img'] = e['imgSrc']
        if e.get('imageDesc'):
            q['alt'] = e['imageDesc']
    return q


def main():
    preguntas = [q for q in (preparar(e) for e in cargar()) if q]
    raros = [q['id'] for q in preguntas if abs(sum(s[3] for s in q['s']) - q['p']) > 0.06]
    SALIDA.write_text(
        '/* Generado por tools/corrige_pau_datos.py desde data/preguntas-historico.js. No editar a mano. */\n'
        'window.CORRIGE = ' + json.dumps({'preguntas': preguntas}, ensure_ascii=False, separators=(',', ':')) + ';\n',
        encoding='utf-8')
    print(f'{len(preguntas)} preguntas; {sum(len(q["k"]) for q in preguntas)} palabras clave; '
          f'{len(raros)} con puntos del criterio distintos del total (se reescalan)')
    print('ejemplos raros:', raros[:12])


if __name__ == '__main__':
    main()
