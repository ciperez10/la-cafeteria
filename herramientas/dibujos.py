"""La Cafetería: prepara los dibujos y arma la lista dibujos.js.

Uso (desde la carpeta del juego):
  python herramientas/dibujos.py                  -> solo vuelve a armar dibujos.js con lo que hay en imagenes/
  python herramientas/dibujos.py nuevo.png ...    -> prepara esos dibujos y luego arma la lista

Preparar un dibujo = achicarlo a 256 px como máximo (sin deformarlo) y guardarlo como WebP liviano en
imagenes/<mismo nombre>.webp. El nombre del archivo es el id del objeto (por ejemplo cafe_3.png -> cafe_3).
Para preparar dibujos hace falta Pillow:  python -m pip install pillow
"""
import json
import sys
from pathlib import Path

CARPETA = Path(__file__).resolve().parent.parent
IMAGENES = CARPETA / 'imagenes'
LADO_MAX = 256
PREFERIDOS = ['.webp', '.png', '.jpg', '.jpeg']  # si un dibujo está en dos formatos, gana el primero


def preparar(ruta):
    try:
        from PIL import Image
    except ImportError:
        sys.exit('Falta Pillow para preparar dibujos. Instálalo con:  python -m pip install pillow')
    im = Image.open(ruta)
    im.thumbnail((LADO_MAX, LADO_MAX))
    destino = IMAGENES / (Path(ruta).stem + '.webp')
    im.save(destino, 'WEBP', quality=88, method=6)
    viejo = IMAGENES / (Path(ruta).stem + '.png')
    print(f'{Path(ruta).name} -> imagenes/{destino.name} ({destino.stat().st_size // 1024} KB)')
    if viejo.exists() and viejo.resolve() != Path(ruta).resolve():
        print(f'  ojo: también existe imagenes/{viejo.name}; el juego usará el .webp. Si ya no sirve, bórralo.')


def armar_lista():
    lista = {}
    for f in sorted(IMAGENES.iterdir()):
        ext = f.suffix.lower()
        if ext not in PREFERIDOS:
            continue
        ya = lista.get(f.stem)
        if ya is None or PREFERIDOS.index(ext) < PREFERIDOS.index(Path(ya).suffix.lower()):
            lista[f.stem] = f.name
    texto = ('// Lista de dibujos que existen en imagenes/ (id -> archivo). NO se edita a mano:\n'
             '// se arma con  python herramientas/dibujos.py  cada vez que agregas, cambias o borras un dibujo.\n'
             '// Lo que no está aquí se ve con su emoji.\n'
             'const DIBUJOS = ' + json.dumps(lista, ensure_ascii=False, indent=0, sort_keys=True).replace('\n', '') + ';\n')
    (CARPETA / 'dibujos.js').write_text(texto, encoding='utf-8')
    print(f'dibujos.js listo: {len(lista)} dibujos')


if __name__ == '__main__':
    for r in sys.argv[1:]:
        preparar(r)
    armar_lista()
