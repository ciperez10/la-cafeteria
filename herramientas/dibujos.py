"""La Cafetería: prepara los dibujos y arma la lista dibujos.js.

Uso (desde la carpeta del juego):
  python herramientas/dibujos.py                  -> solo vuelve a armar dibujos.js con lo que hay en imagenes/
  python herramientas/dibujos.py nuevo.png ...    -> prepara esos dibujos y luego arma la lista

Preparar un dibujo = achicarlo a 256 px como máximo (sin deformarlo) y guardarlo como WebP liviano en
imagenes/<mismo nombre>.webp. El nombre del archivo es el id del objeto (por ejemplo cafe_3.png -> cafe_3).
Para preparar dibujos hace falta Pillow:  python -m pip install pillow

Temas de eventos (v3.47, línea gráfica):
  python herramientas/dibujos.py --tema carnaval ventana_cinta.png boton_cerrar.png ...
  -> cada uno va a imagenes/temas/carnaval/<mismo nombre>.webp, del MISMO tamaño que el dibujo de siempre con ese nombre
     (así cae justo en su sitio), y la lista DIBUJOS_TEMA de dibujos.js lo suma al tema.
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


def preparar_tema(tema, ruta):
    from PIL import Image
    nombre = Path(ruta).stem
    base = next((IMAGENES / (nombre + e) for e in PREFERIDOS if (IMAGENES / (nombre + e)).exists()), None)
    if base is None:
        sys.exit(f'{nombre}: no hay un dibujo de siempre con ese nombre en imagenes/ (el del tema lo reemplaza; revisa el nombre)')
    w, h = Image.open(base).size
    im = Image.open(ruta).convert('RGBA')
    if abs(im.width / im.height - w / h) > .04:
        print(f'  ojo: {Path(ruta).name} no tiene la misma forma que {base.name} ({im.width}×{im.height} vs {w}×{h}); se ajusta igual')
    im = im.resize((w, h), Image.LANCZOS)
    carpeta = IMAGENES / 'temas' / tema
    carpeta.mkdir(parents=True, exist_ok=True)
    destino = carpeta / (nombre + '.webp')
    im.save(destino, 'WEBP', quality=88, method=6)
    print(f'{Path(ruta).name} -> imagenes/temas/{tema}/{destino.name} ({w}×{h}, {destino.stat().st_size // 1024} KB)')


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
    temas = {}
    carpeta = IMAGENES / 'temas'
    for t in sorted(carpeta.iterdir()) if carpeta.exists() else []:
        if t.is_dir():
            temas[t.name] = {f.stem: f'{t.name}/{f.name}' for f in sorted(t.iterdir()) if f.suffix.lower() in PREFERIDOS}
    texto += ('// Dibujos de los temas de eventos (imagenes/temas/<tema>/): ganan a los de siempre mientras el tema está puesto\n'
              'const DIBUJOS_TEMA = ' + json.dumps(temas, ensure_ascii=False, sort_keys=True) + ';\n')
    (CARPETA / 'dibujos.js').write_text(texto, encoding='utf-8')
    print(f'dibujos.js listo: {len(lista)} dibujos' + (f' y {len(temas)} temas' if temas else ''))


if __name__ == '__main__':
    args = sys.argv[1:]
    if args[:1] == ['--tema']:
        for r in args[2:]:
            preparar_tema(args[1], r)
    else:
        for r in args:
            preparar(r)
    armar_lista()
