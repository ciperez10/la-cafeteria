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

Kit completo de un evento (v3.56, el pedido kits.zip):
  python herramientas/dibujos.py --kit navidad carpeta_con_las_imagenes
  -> toma navidad_cinta.png, navidad_copete_marco.png, … (las que haya), les quita el aire, les da el tamaño y el nombre que usa
     el juego (KIT) y las pone en imagenes/temas/navidad/. Avisa si una que va sin fondo no lo trae transparente.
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


# Las piezas de un kit: nombre en el pedido -> (nombre en el juego, ancho, alto, cómo entra).
# llena = opaca, cubre todo el tamaño; cabe = entera y centrada; ancho = de lado a lado, pegada abajo
KIT = {
    'copete_marco': ('copete_marco', 900, 270, 'ancho'), 'base_marco': ('base_marco', 900, 190, 'ancho'),
    'cinta': ('cinta', 900, 206, 'cabe'), 'esquina': ('esquina', 330, 330, 'cabe'),
    'x_redonda': ('boton_cerrar', 112, 112, 'cabe'), 'boton_redondo': ('boton_redondo', 105, 105, 'cabe'),
    'monton': ('monton', 1000, 350, 'ancho'), 'patron': ('patron', 256, 256, 'llena'),
    'cielo': ('cielo_playa', 1200, 500, 'llena'), 'portada': ('portada_fondo', 864, 1872, 'llena'),
}


def preparar_kit(tema, origen):
    from PIL import Image, ImageOps
    carpeta = IMAGENES / 'temas' / tema
    for f in sorted(Path(origen).rglob(f'{tema}_*')):
        pieza = f.stem[len(tema) + 1:]
        if pieza not in KIT:
            print(f'  {f.name}: el juego todavía no usa esta pieza; se queda fuera')
            continue
        nombre, w, h, modo = KIT[pieza]
        im = Image.open(f).convert('RGBA')
        if modo == 'llena':
            im = ImageOps.fit(im, (w, h), Image.LANCZOS)
        else:
            if im.getchannel('A').getextrema()[0] > 8:
                print(f'  ojo: {f.name} no tiene el fondo transparente; se queda fuera')
                continue
            im = im.crop(im.getchannel('A').point(lambda a: 255 if a > 8 else 0).getbbox())
            k = min(w / im.width, h / im.height)
            im = im.resize((w if modo == 'ancho' else round(im.width * k), min(h, round(im.height * (w / im.width if modo == 'ancho' else k)))), Image.LANCZOS)
            lienzo = Image.new('RGBA', (w, h))
            # La esquina se queda pegada arriba a la izquierda
            x, y = (0, 0) if pieza == 'esquina' else ((w - im.width) // 2, h - im.height if modo == 'ancho' else (h - im.height) // 2)
            lienzo.paste(im, (x, y))
            im = lienzo
        carpeta.mkdir(parents=True, exist_ok=True)
        im.save(carpeta / (nombre + '.webp'), 'WEBP', quality=88, method=6)
        if pieza == 'esquina':
            ImageOps.mirror(im).save(carpeta / 'esquina_d.webp', 'WEBP', quality=88, method=6)
        print(f'{f.name} -> imagenes/temas/{tema}/{nombre}.webp ({w}×{h})')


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
    elif args[:1] == ['--kit']:
        preparar_kit(args[1], args[2])
    else:
        for r in args:
            preparar(r)
    armar_lista()
