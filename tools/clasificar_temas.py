"""Asigna cada pregunta de Entrenamiento y Simulacro a uno o varios de los 22 temas de los apuntes.

Método: se compara el texto de la pregunta (enunciado, título y criterio) con el vocabulario de los apuntes
completos de cada tema (temas/<código>-*.html) mediante TF-IDF y similitud del coseno. Se prefieren los temas
del bloque de la pregunta. Una pregunta lleva un segundo o tercer tema si su parecido es cercano al del primero.
Las correcciones manuales van en data/temas-correcciones.json ({"id": ["a2", "a3"]}) y mandan sobre lo automático.

Salida: data/temas-preguntas.js  (window.BIOCELIA_TEMAS = {temas: {...}, bloques: {...}, preguntas: {id: [...]}})
Uso: python tools/clasificar_temas.py [--informe]
"""
import html
import json
import math
import re
import sys
import unicodedata
from collections import Counter
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
SALIDA = RAIZ / 'data' / 'temas-preguntas.js'
CORRECCIONES = RAIZ / 'data' / 'temas-correcciones.json'

# temas que se ofrecen para cada valor de «block» de las preguntas
TEMAS_DE_BLOQUE = {
    'Biomoléculas': ['a1', 'a2', 'a3', 'a4', 'a5', 'a6', 'a7', 'a8'],
    'Genética': ['b1', 'b2', 'b3'],
    'Célula': ['c1', 'c2', 'c3'],
    'Metabolismo': ['d1', 'd2', 'd3', 'd4', 'd5'],
    'Biotecnología': ['e1', 'e2'],
    'Microbiología': ['e1', 'e2'],
    'Inmunología': ['f1'],
}
VACIAS = set('''a al algo algun alguna algunas alguno algunos ante antes asi aun bien cada como con contra cual cuales
cuando de del desde donde dos e el ella ellas ello ellos en entre era es esa esas ese eso esos esta estas este esto estos
fue fueron ha han hasta hay la las le les lo los mas me mediante mismo muy ni no nos o otra otras otro otros para pero poco
por porque puede pueden que quien se segun ser si sin sobre son su sus tambien tan tanto te tiene tienen todo todos tras
tres un una unas uno unos y ya cuatro cinco seis respuesta pregunta apartado puntos punto indique explique razone cite
defina describa justifique nombre senale identifique conteste figura imagen esquema siguiente siguientes ejemplo ejemplos
dibujo tipo tipos funcion funciones caracteristicas proceso procesos estructura estructuras importancia biologica
diferencias diferencia relacion vista letras numeros numero redactado mark clave criterio span class br b i p'''.split())


def normal(t):
    t = unicodedata.normalize('NFD', t.lower())
    return ''.join(c for c in t if unicodedata.category(c) != 'Mn')


def raiz(w):
    # raíz aproximada: sin plural y truncada, para que «glúcido/glúcidos» o «enzima/enzimática» coincidan
    if len(w) > 4 and w.endswith('es'):
        w = w[:-2]
    elif len(w) > 3 and w.endswith('s'):
        w = w[:-1]
    return w[:7]


def tokens(texto):
    texto = re.sub(r'<[^>]+>', ' ', html.unescape(texto))
    ws = re.findall(r'[a-zñ0-9]+', normal(texto))
    return [raiz(w) for w in ws if len(w) > 2 and w not in VACIAS and not w.isdigit()]


def cargar_temas():
    temas, textos = {}, {}
    for f in sorted((RAIZ / 'temas').glob('*.html')):
        if f.stem.endswith(('-presentacion', '-resumen')):
            continue
        cod = f.stem.split('-')[0]
        s = f.read_text(encoding='utf-8')
        tit = re.search(r'<title>(.*?)</title>', s, re.S).group(1)
        tit = html.unescape(re.sub(r'\s*[·|–-]\s*BioCelia.*$', '', tit)).strip()
        temas[cod] = re.sub(r'^Tema\s+[A-F]\d\s*[·:.-]\s*', '', tit)
        cuerpo = re.sub(r'<(script|style)[^>]*>.*?</\1>', ' ', s, flags=re.S)
        textos[cod] = tokens(cuerpo) + tokens(temas[cod]) * 30   # el título del tema pesa mucho
    return temas, textos


def cargar_preguntas():
    preguntas = {}
    s = (RAIZ / 'data' / 'preguntas-historico.js').read_text(encoding='utf-8')
    d = json.loads(s[s.index('{'):s.rstrip().rstrip(';').rindex('}') + 1])
    for e in d['entrenamiento'] + d['simulacro']:
        partes = []
        titulos = e['topic'].split(' · ')
        trozos_q = re.split(r'<b>\s*(?:I|II|III|IV)\.\s*</b>', e['q'])[1:]
        if len(titulos) > 1 and len(trozos_q) == len(titulos):
            for i, (tit, tq) in enumerate(zip(titulos, trozos_q)):
                marca = ['I', 'II', 'III', 'IV'][i]
                tc = ' '.join(c for c in e['c'] if re.match(rf'\s*<b>\s*{marca}\.', c))
                partes.append(tit + ' ' + tit + ' ' + tq + ' ' + tc)
        preguntas.setdefault(e['id'], {'b': e['block'], 't': e['topic'], 'partes': partes,
                                       'txt': e['topic'] + ' ' + e['topic'] + ' ' + e['q'] + ' ' + ' '.join(e['c'])})
    # preguntas con figura de los documentos de clase (data/preguntas-figuras.js)
    s = (RAIZ / 'data' / 'preguntas-figuras.js').read_text(encoding='utf-8')
    for e in json.loads(s[s.index('['):s.rstrip().rstrip(';').rindex(']') + 1]):
        preguntas.setdefault(e['id'], {'b': e['block'], 't': e['topic'], 'partes': [],
                                       'txt': e['topic'] + ' ' + e['q'] + ' ' + ' '.join(e.get('c') or [])})
    # bancos propios escritos dentro de las páginas
    for pag in ('Entrenamientopau.html', 'simulacropau.html'):
        s = (RAIZ / pag).read_text(encoding='utf-8')
        ini = s.index('const database = [')
        trozo = s[ini:s.index('\n];', ini)]
        cortes = [m for m in re.finditer(r'"?id"?\s*:\s*"((?:ent|sim)-[^"]+)"', trozo)]
        for i, m in enumerate(cortes):
            bloque_txt = trozo[m.end(): cortes[i + 1].start() if i + 1 < len(cortes) else len(trozo)]
            b = re.search(r'"?block"?\s*:\s*"([^"]+)"', bloque_txt)
            t = re.search(r'"?topic"?\s*:\s*"([^"]+)"', bloque_txt)
            preguntas.setdefault(m.group(1), {'b': b.group(1) if b else '', 't': t.group(1) if t else '', 'partes': [],
                                               'txt': ((t.group(1) + ' ') * 2 if t else '') + bloque_txt})
    return preguntas


MENDEL = re.compile(r'mendel|homocig|heterocig|genotip|fenotip|codominan|herencia intermedia|ligad[ao]s? al sexo|'
                    r'retrocruz|cruzamiento|arbol genealog|pedigri|alelo|dihibrid|monohibrid|\bf1\b|\bf2\b|daltonism|hemofilia|grupo sanguineo')
MENDEL_TIT = 'Genética mendeliana (no entra en las directrices 2026-27)'

# refuerzos: si el texto nombra varias veces conceptos inequívocos de un tema, ese tema se añade
REFUERZOS = {
    'e1': re.compile(r'virus|viric|fago\b|bacteriofag|viroide|prion|capsid|litico|lisogen'),
    'f1': re.compile(r'anticuerp|antigen|linfocit|inmun|vacun|macrofag'),
    'c2': re.compile(r'mitosis|meiosis|cromatida|huso acromatico|profase|metafase|anafase|telofase'),
}


def refuerzos(texto):
    t = normal(re.sub(r'<[^>]+>', ' ', texto))
    return [cod for cod, rx in REFUERZOS.items() if len(rx.findall(t)) >= 3]


def es_mendel(texto):
    t = normal(re.sub(r'<[^>]+>', ' ', texto))
    return len(MENDEL.findall(t)) >= 3


def letras_bloque(b):
    # bloques compuestos como «Genética y Biotecnología»
    out = []
    for k, v in TEMAS_DE_BLOQUE.items():
        if k.lower() in b.lower():
            out += v
    return out


def main():
    temas, textos = cargar_temas()
    preguntas = cargar_preguntas()
    # IDF a partir de los temas (documentos) y de las preguntas
    docs = list(textos.values()) + [tokens(p['txt']) for p in preguntas.values()]
    df = Counter()
    for d in docs:
        df.update(set(d))
    N = len(docs)
    idf = {w: math.log(N / (1 + n)) for w, n in df.items()}

    def vector(ts):
        c = Counter(ts)
        v = {w: (1 + math.log(n)) * idf.get(w, 0) for w, n in c.items()}
        norma = math.sqrt(sum(x * x for x in v.values())) or 1
        return {w: x / norma for w, x in v.items()}

    vt = {cod: vector(ts) for cod, ts in textos.items()}
    correcciones = json.loads(CORRECCIONES.read_text(encoding='utf-8')) if CORRECCIONES.exists() else {}
    asignados, dudosas = {}, []

    def clasificar(texto, prefer, castigo):
        if es_mendel(texto):
            return ['gm'], []
        vq = vector(tokens(texto))
        punt = {}
        for cod, v in vt.items():
            s = sum(x * v.get(w, 0) for w, x in vq.items())
            punt[cod] = s * (1.0 if not prefer or cod in prefer else castigo)
        orden = sorted(punt, key=punt.get, reverse=True)
        mejor = punt[orden[0]]
        duda = [(c, round(punt[c], 3)) for c in orden[:3]] if punt[orden[1]] >= 0.92 * mejor else []
        return sorted(set([c for c in orden[:3] if punt[c] >= 0.8 * mejor] + refuerzos(texto))), duda

    for pid, p in preguntas.items():
        prefer = set(letras_bloque(p['b']))
        if pid in correcciones:
            elegidos = correcciones[pid]
        elif p['partes']:
            # pregunta fusionada (I, II): cada parte puede ser de otro bloque, se clasifica por separado
            elegidos = []
            for parte in p['partes']:
                el, duda = clasificar(parte, prefer, 0.85)
                elegidos += el
                if duda:
                    dudosas.append((pid, p['b'], parte[:70], duda))
        else:
            elegidos, duda = clasificar(p['txt'], prefer, 0.45)
            if duda:
                dudosas.append((pid, p['b'], p['t'], duda))
        asignados[pid] = sorted(set(elegidos))
    temas['gm'] = MENDEL_TIT

    bloques = {b: v + (['gm'] if b == 'Genética' else []) for b, v in TEMAS_DE_BLOQUE.items()}
    SALIDA.write_text(
        '/* Generado por tools/clasificar_temas.py: tema(s) de cada pregunta. No editar a mano;\n'
        '   las correcciones van en data/temas-correcciones.json. */\n'
        'window.BIOCELIA_TEMAS = ' + json.dumps({'temas': temas, 'bloques': bloques, 'preguntas': asignados},
                                                ensure_ascii=False, separators=(',', ':')) + ';\n', encoding='utf-8')
    cuenta = Counter(c for v in asignados.values() for c in v)
    print(f'{len(asignados)} preguntas clasificadas; {sum(len(v) > 1 for v in asignados.values())} con más de un tema; '
          f'{len(dudosas)} dudosas')
    print(' '.join(f'{c}:{cuenta[c]}' for c in sorted(temas)))
    if '--informe' in sys.argv:
        for d in dudosas:
            print(d)


if __name__ == '__main__':
    main()
