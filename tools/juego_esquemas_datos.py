"""Genera juego-esquemas/datos.js a partir de los esquemas SVG de los apuntes (assets/temas/<tema>/*.svg).

Para cada esquema guarda el tema, el título (<title> del SVG) y qué textos son rótulos que el juego puede tapar:
nombres cortos (de 1 a 6 palabras, con al menos tres letras minúsculas), no fórmulas ni símbolos de átomos.
El índice de cada rótulo es su posición entre los <text> del SVG, en orden.

Uso: python tools/juego_esquemas_datos.py
"""
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
TEMAS = ROOT / 'assets' / 'temas'
SALIDA = ROOT / 'juego-esquemas' / 'datos.js'
BLOQUES = {'a': 'A · Biomoléculas', 'b': 'B · Genética molecular', 'c': 'C · Biología celular',
           'd': 'D · Metabolismo', 'e': 'E · Biotecnología y microbiología', 'f': 'F · Inmunología'}
RE_TEXT = re.compile(r'<text\b[^>]*>(.*?)</text>', re.S)


def nombre_tema(codigo):
    pagina = next((p for p in (ROOT / 'temas').glob(f'{codigo}-*.html')
                   if not p.stem.endswith(('-resumen', '-presentacion'))), None)
    if not pagina:
        return codigo.upper()
    m = re.search(r'<title>(.*?)</title>', pagina.read_text(encoding='utf-8'), re.S)
    return m.group(1).split('·')[0].strip() if m else codigo.upper()


ENLACES = {'de', 'del', 'la', 'el', 'los', 'las', 'y', 'o', 'para', 'con', 'en', 'a', 'al', 'que', 'si', 'se',
           'por', 'un', 'una', 'sin', 'más', 'como', 'e', 'ni', 'su', 'sus', 'lo', 'pero', 'aunque', 'porque'}


def es_rotulo(t):
    """Nombre corto que se puede tapar: no fórmulas ni trozos de una nota que sigue en otra línea."""
    palabras = t.split()
    return (len(re.findall(r'[a-záéíóúüñ]', t)) >= 3 and 1 <= len(palabras) <= 6 and len(t) <= 42
            and not t.endswith((':', '.', ',', ';')) and not t.startswith(('(', '+', '–', '-', '·', '•', '✓', '✗', '¿', '¡', '…'))
            and ':' not in t and '=' not in t and '→' not in t and t.count('(') == t.count(')')
            and palabras[0].lower() not in ENLACES and palabras[-1].lower() not in ENLACES)


esquemas, temas = [], {}
for svg in sorted(TEMAS.glob('*/*.svg')):
    codigo = svg.parent.name
    s = svg.read_text(encoding='utf-8')
    titulo = re.search(r'<title>(.*?)</title>', s, re.S)
    titulo = re.sub(r'\s+', ' ', titulo.group(1)).strip() if titulo else svg.stem.replace('-', ' ')
    textos = [re.sub(r'\s+', ' ', re.sub(r'<[^>]+>', '', t)).strip() for t in RE_TEXT.findall(s)]
    rotulos = [[i, t] for i, t in enumerate(textos) if es_rotulo(t) and t.lower() != titulo.lower()]
    if len({t for _, t in rotulos}) < 3:
        continue
    temas.setdefault(codigo, nombre_tema(codigo))
    esquemas.append({'src': f'../assets/temas/{codigo}/{svg.name}', 'tema': codigo, 'titulo': titulo,
                     'rotulos': rotulos})

datos = {'bloques': BLOQUES, 'temas': temas, 'esquemas': esquemas}
SALIDA.parent.mkdir(exist_ok=True)
SALIDA.write_text('// Generado por tools/juego_esquemas_datos.py: no editar a mano.\n'
                  f'window.ESQUEMAS = {json.dumps(datos, ensure_ascii=False, separators=(",", ":"))};\n',
                  encoding='utf-8')
print(f'{len(esquemas)} esquemas de {len(temas)} temas -> {SALIDA.relative_to(ROOT)}')
