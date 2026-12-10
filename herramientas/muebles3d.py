"""Pasa los muebles 3D (hechos en Blender en taller/muebles_3d) al juego.

Cada mueble sale de Blender con la misma vista y escala de la cafetería, en sus giros y colores, y muebles.json dice
dónde cae el centro de su huella en el piso («apoyo»). Aquí:
  1. cada imagen se guarda como WebP en imagenes/m3d_<pieza>_<color>_g<giro>.webp (tal cual, 4 veces el tamaño
     de la cafetería, para que se vea nítida con zoom y en pantallas retina);
  2. se escribe muebles3d.js con las medidas (no se edita a mano);
  3. se rearma la lista de dibujos (dibujos.py).
En config.js, el mueble que usa una pieza 3D lleva foto: '<pieza>' (ver MUEBLES); solo esas piezas pasan al juego.
Lo del mundo (palmas, gaviotas, mariposas, flores, cositas de playa) está en mundo.json y pasa siempre (v2.87). Ahí cada
«color» es otra forma (palma recta, inclinada…): si la pieza trae «porColor», cada color lleva sus propias medidas.

Uso (en la carpeta del juego, necesita Pillow):  python herramientas/muebles3d.py
"""
import json
import os
import re
import subprocess
import sys

from PIL import Image

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SALIDA = os.path.join(RAIZ, 'taller', 'muebles_3d', 'salida')
IMAGENES = os.path.join(RAIZ, 'imagenes')
CONFIG = os.path.join(RAIZ, 'config.js')


def main():
    datos = json.load(open(os.path.join(SALIDA, 'muebles.json'), encoding='utf-8'))
    mundo = json.load(open(os.path.join(SALIDA, 'mundo.json'), encoding='utf-8'))
    # Solo pasan las piezas que usa algún mueble (foto: '<pieza>' en MUEBLES); las demás se quedan en el taller. Las del mundo, todas
    usadas = set(re.findall(r"foto: '(\w+)'", open(CONFIG, encoding='utf-8').read())) | set(mundo)
    datos = {**datos, **mundo}
    # v3.39: los cuadros de una pieza que gira (gira en MUEBLES: <pieza>_c1…_cN) pasan con su pieza
    usadas |= {p for p in datos if re.sub(r'_c\d+$', '', p) in usadas}
    faltan = usadas - set(datos)
    if faltan:
        sys.exit(f'config.js usa piezas que no están en muebles.json: {", ".join(sorted(faltan))}')
    for viejo in os.listdir(IMAGENES):   # las de antes se borran (por si una pieza cambió de nombre o se quitó)
        if viejo.startswith('m3d_'):
            os.remove(os.path.join(IMAGENES, viejo))
    fotos, n = {}, 0
    for pieza, d in datos.items():
        if pieza not in usadas:
            continue
        giros = [d['giros'][str(g)] for g in range(len(d['giros']))]
        medida = lambda x: [x['ancho'], x['alto'], x['apoyo'][0], x['apoyo'][1]]
        for color in d['colores']:
            for g in range(len(giros)):
                im = Image.open(os.path.join(SALIDA, f'{pieza}_{color}_g{g}.png')).convert('RGBA')
                if 'porColor' in d:   # comprueba que las medidas son de esta imagen
                    x = d['porColor'][color][str(g)]
                    if im.size != (x['ancho'], x['alto']):
                        sys.exit(f'{pieza}_{color}_g{g}.png mide {im.size}, pero mundo.json dice {x["ancho"]}×{x["alto"]}')
                im.save(os.path.join(IMAGENES, f'm3d_{pieza}_{color}_g{g}.webp'), 'WEBP', quality=82, method=6)
                n += 1
        fotos[pieza] = {'colores': d['colores'], 'giros': [medida(x) for x in giros]}
        if 'porColor' in d:
            fotos[pieza]['por'] = {cl: [medida(d['porColor'][cl][str(g)]) for g in range(len(giros))] for cl in d['colores']}
        escala = d['escala']
    lineas = ['// Muebles 3D de la cafetería: medidas de cada imagen (la arma herramientas/muebles3d.py; no se edita a mano).',
              f'// Las imágenes (imagenes/m3d_<pieza>_<color>_g<giro>.webp) están {escala} veces más grandes que la cafetería.',
              '// giros: [ancho, alto, x, y] en px de la imagen; x, y = dónde cae el centro de la huella del mueble en el piso.',
              '// por (lo del mundo): las mismas medidas, aparte para cada color (cada uno es otra forma).',
              f'const FOTO_ESCALA = {escala};', 'const FOTOS = {']
    for pieza, f in fotos.items():
        lineas.append(f'  {pieza}: {json.dumps(f, ensure_ascii=False)},')
    lineas.append('};')
    open(os.path.join(RAIZ, 'muebles3d.js'), 'w', encoding='utf-8', newline='\n').write('\n'.join(lineas) + '\n')
    print(f'{n} imágenes y muebles3d.js listos')
    subprocess.run([sys.executable, os.path.join(RAIZ, 'herramientas', 'dibujos.py')], check=True, cwd=RAIZ)


if __name__ == '__main__':
    main()
