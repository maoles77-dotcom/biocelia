"""Número fijo para cada pregunta, base del código de examen del Simulacro.

Cada pregunta (por su id) recibe un número que NO cambia nunca: los nuevos ids toman el siguiente número
libre y los que desaparecen conservan el suyo reservado. Así un código de examen generado hoy sigue
abriendo el mismo examen aunque el banco crezca.

Registro permanente: data/numeros-preguntas.json  (no borrar ni renumerar a mano)
Salida para las páginas: data/numeros-preguntas.js  (window.BIOCELIA_NUM = {id: número})
Uso: python tools/numerar_preguntas.py   (después de cambiar el banco de preguntas)
"""
import json
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(RAIZ / 'tools'))
from clasificar_temas import cargar_preguntas  # noqa: E402  (lee los cuatro orígenes de preguntas)

REGISTRO = RAIZ / 'data' / 'numeros-preguntas.json'
SALIDA = RAIZ / 'data' / 'numeros-preguntas.js'


def main():
    reg = json.loads(REGISTRO.read_text(encoding='utf-8')) if REGISTRO.exists() else {'siguiente': 1, 'ids': {}}
    nuevos = 0
    for pid in sorted(cargar_preguntas()):
        if pid not in reg['ids']:
            reg['ids'][pid] = reg['siguiente']
            reg['siguiente'] += 1
            nuevos += 1
    REGISTRO.write_text(json.dumps(reg, ensure_ascii=False, indent=0, sort_keys=True), encoding='utf-8')
    SALIDA.write_text(
        '/* Generado por tools/numerar_preguntas.py: número fijo de cada pregunta para el código de examen.\n'
        '   No editar a mano; el registro permanente está en data/numeros-preguntas.json. */\n'
        'window.BIOCELIA_NUM = ' + json.dumps(reg['ids'], ensure_ascii=False, separators=(',', ':')) + ';\n',
        encoding='utf-8')
    print(f"{len(reg['ids'])} preguntas numeradas ({nuevos} nuevas); siguiente número libre: {reg['siguiente']}")
    if reg['siguiente'] >= 32768:
        print('AVISO: se superan los 32 767 números que caben en 3 caracteres; hay que ampliar el código.')


if __name__ == '__main__':
    main()
