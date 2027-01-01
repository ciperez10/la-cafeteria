"""La Cafetería: pruebas automáticas. Abren el juego en un navegador de verdad y revisan que todo funcione.

Uso (desde la carpeta del juego):
  python -m pip install playwright && python -m playwright install chromium     (solo la primera vez)
  python pruebas/probar.py

Cada prueba dice OK o FALLA. Al final, si algo falló, termina con error (así GitHub avisa antes de publicar).
Las capturas quedan en pruebas/capturas/ para mirarlas (no se publican).
"""
import base64
import http.server
import json
import math
import random
import re
import socketserver
import subprocess
import sys
import threading
import time
import traceback
from functools import partial
from pathlib import Path

from playwright.sync_api import TimeoutError as SeAcabo, sync_playwright

CARPETA = Path(__file__).resolve().parent.parent
CAPTURAS = Path(__file__).resolve().parent / 'capturas'
CAPTURAS.mkdir(exist_ok=True)
TELEFONO = dict(viewport={'width': 390, 'height': 844}, device_scale_factor=2, is_mobile=True, has_touch=True)
IPAD = dict(viewport={'width': 810, 'height': 1080}, screen={'width': 810, 'height': 1080}, device_scale_factor=2, is_mobile=True, has_touch=True)
CERRAR = "() => document.querySelectorAll('.ver').forEach(x => x.id !== 'felizChip' && x.classList.remove('ver'))"


class Silencioso(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


class Servidor(socketserver.ThreadingTCPServer):
    request_queue_size = 128   # con la PC ocupada, la cola de 5 se llenaba y el navegador recibía «conexión rechazada»


def servir():
    srv = Servidor(('127.0.0.1', 0), partial(Silencioso, directory=str(CARPETA)))
    srv.handle_error = lambda *a: None  # el navegador a veces corta una descarga al cerrar: no es una falla
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv, f'http://127.0.0.1:{srv.server_address[1]}/'


def abrir(b, url, aparato=TELEFONO, guia=False, historia=False):
    c = b.new_context(**aparato)
    if not historia: c.add_init_script('window.SIN_HISTORIA = true')   # v3.70: una partida nueva empieza eligiendo personaje y los cuentos salen solos (p_historia los prueba)
    if not guia: c.add_init_script('window.SIN_GUIA = true')   # v3.67: una partida nueva empieza con la guía; aquí no (p_guia la prueba)
    pg = c.new_page()
    pg.errores, pg.malas = [], []
    pg.on('pageerror', lambda e: pg.errores.append(str(e)))
    pg.on('response', lambda r: r.status >= 400 and pg.malas.append(r.url))
    sin_llegar = []; pg.on('requestfailed', lambda r: sin_llegar.append(f'{r.url} {r.failure}'))
    pg.goto(url)
    try: pg.wait_for_function('() => typeof S !== "undefined" && !document.getElementById("carga")', timeout=120000)   # el juego espera a tener todo (v3.58): con la PC ocupada puede tardar
    except SeAcabo: raise AssertionError(('el juego no abrió en 2 minutos', pg.evaluate("[document.querySelector('#carga .barraC b')?.textContent, typeof S, typeof FALTAN === 'undefined' ? '' : [...FALTAN].slice(0, 5)]"), 'no llegaron', sin_llegar[:8], pg.errores[:3], pg.malas[:5]))
    pg.evaluate('() => { cargarResto = async () => {}; }')   # v3.58: aquí no hace falta bajar los 670 dibujos del catálogo en cada prueba
    pg.wait_for_function('() => !LUEGO.length && (pocoMovimiento.matches || ELENCO.every(id => VIVAS.has(fotoViva(id))))', timeout=60000)   # v3.66: las fotos vivas llegan con el juego ya abierto
    pg.evaluate('() => { EVENTO.desde = 999; S.evento = null; dibujar(); }')   # v3.69: sin el evento de la semana, que cambia lo que pagan y lo que se ve (p_eventos los prueba)
    pg.evaluate('() => { SUCESOS.desde = 999; }')   # v3.68: ni un imprevisto (p_cafe_viva los prueba)
    pg.evaluate('() => { ENCARGO.desde = ANTOJO.desde = 999; S.pedidos = S.pedidos.filter(p => !p || !p.extra); dibujar(); }')   # v3.78: sin los clientes de más (p_encargo los prueba)
    pg.evaluate('() => { PAQUETES.desde = 999; }')   # v3.50: que la oferta no se abra sola en medio de otra prueba (p_paquetes la prueba)
    pg.evaluate('() => OBRA.prueba.hora(12)')   # v3.40: la cafetería a mediodía (sin el tono de la tarde ni de la noche), salvo donde se prueba la noche
    pg.wait_for_timeout(300)
    return c, pg


def a_unir(pg, nivel=8):
    pg.evaluate(f"() => {{ guardar = () => {{}}; S.nivel = {nivel}; S.gotas = 30; }}")
    pg.evaluate(CERRAR)
    pg.evaluate("() => { $('app').classList.remove('cafe'); dibujar(); }")
    pg.wait_for_timeout(300)


def p_abre(b, url):
    c, pg = abrir(b, url)
    pg.evaluate("() => { S.nivel = 12; dibujar(); }")
    pg.evaluate('cambiarModo()')
    pg.wait_for_timeout(3500)
    pg.screenshot(path=str(CAPTURAS / 'telefono_unir.png'))
    assert not pg.errores, pg.errores
    assert not pg.malas, f'archivos que no cargan: {pg.malas[:5]}'
    assert pg.evaluate("$('tablero').children.length") == 63, 'el tablero no tiene 7 × 9 casillas'
    c.close()



def p_lento(b, url):
    """Internet lento: los archivos de js/ llegan uno por uno, como en el teléfono. Entre uno y otro el navegador ya dibuja,
    así que nada puede correr solo (relojes, observadores) antes de que llegue el último: eso se arranca en js/inicio.js."""
    orden = re.findall(r'<script src="(js/[^"]+)"', (CARPETA / 'index.html').read_text(encoding='utf-8'))

    class Lento(Silencioso):
        def do_GET(self):
            ruta = self.path.split('?')[0].lstrip('/')
            if ruta in orden:
                time.sleep(.09 * (orden.index(ruta) + 1))   # con 49 archivos son unos 18 s en total; si crecen mucho más, bajarlo: la página tiene 30 s para abrir
            return super().do_GET()
    srv = socketserver.ThreadingTCPServer(('127.0.0.1', 0), partial(Lento, directory=str(CARPETA)))
    srv.handle_error = lambda *a: None
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    try:
        for aparato in (TELEFONO, IPAD):
            c, pg = abrir(b, f'http://127.0.0.1:{srv.server_address[1]}/', aparato)
            pg.wait_for_timeout(1000)
            assert not pg.errores, pg.errores
            c.close()
    finally:
        srv.shutdown()


def p_archivo_falla(b, url):
    """v3.67: si un archivo del juego no llega (mala señal), la página se vuelve a pedir sola y el juego abre; antes se quedaba en 0 %."""
    for archivo in ('js/guia.js', 'css/base.css'):
        c = b.new_context(service_workers='block', **TELEFONO); pg = c.new_page(); veces = []
        def ruta(r):
            veces.append(1)
            r.abort() if len(veces) < 3 else r.continue_()
        pg.route('**/' + archivo, ruta); pg.goto(url, wait_until='commit')
        pg.wait_for_function('() => typeof S !== "undefined" && typeof yaCasi === "function" && !document.getElementById("carga")', timeout=60000)
        assert len(veces) == 3 and pg.evaluate("sessionStorage.getItem('cafeteria_falla')") is None, (archivo, len(veces))
        c.close()


def p_carga(b, url):
    """v3.58 (el dueño: «que el juego no se abra hasta que esté cargado»): abre con todo listo, aunque algún dibujo falle la primera vez;
    y si hay versión nueva o una partida más nueva en la nube, se cambia con la portada puesta, nunca con el juego ya abierto."""
    vistos, dados, nueva = {}, set(), {'config.js': False}

    class Falla(Silencioso):
        def do_GET(self):
            r = self.path.split('?')[0].lstrip('/')
            vistos[r] = vistos.get(r, 0) + 1
            if r.startswith('imagenes/') and (vistos[r] == 1 and len(r) % 4 == 0 or vistos[r] <= 4 and any(x in r for x in ('icono_moneda', 'grama', 'marea_poste'))):
                return self.send_error(503)
            if r == 'config.js' and nueva['config.js']:   # la primera vez llega la de antes; al preguntar, ya hay otra
                t = (CARPETA / 'config.js').read_text(encoding='utf-8')
                t = re.sub(r"const VERSION = '[^']*';", f"const VERSION = '{'vieja' if vistos[r] == 1 else 'nueva'}';", t, count=1).encode('utf-8')
                self.send_response(200); self.send_header('Content-Type', 'text/javascript'); self.send_header('Content-Length', str(len(t))); self.end_headers()
                return self.wfile.write(t)
            dados.add(r)
            return super().do_GET()
    srv = Servidor(('127.0.0.1', 0), partial(Falla, directory=str(CARPETA)))
    srv.handle_error = lambda *a: None
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    dir_ = f'http://127.0.0.1:{srv.server_address[1]}/'
    abierto = "() => typeof OBRA !== 'undefined' && (!document.getElementById('carga') || document.getElementById('carga').classList.contains('fuera'))"
    # Anota con qué versión y qué nivel se vio el juego abierto cada vez (sobrevive a las recargas)
    anota = """setInterval(() => { try { if (typeof OBRA !== 'undefined' && S && document.body && (!document.getElementById('carga') || document.getElementById('carga').classList.contains('fuera'))) {
      const l = JSON.parse(sessionStorage.abierto || '[]'), x = VERSION + '|' + S.nivel; if (!l.includes(x)) { l.push(x); sessionStorage.abierto = JSON.stringify(l); } } } catch (e) {} }, 20)"""
    try:
        # 1. Uno de cada tantos dibujos falla la primera vez, y cuatro (un ícono, uno del canvas y dos de un css) cuatro veces: al abrir están todos.
        # Antes uno que fallaba se quedaba faltando hasta cerrar el juego (en el iPhone del dueño, el marco de Tesoros)
        c = b.new_context(service_workers='block', **TELEFONO); pg = c.new_page()
        pg.goto(dir_); pg.wait_for_function(abierto, timeout=60000)
        # v3.66: lo que en este nivel todavía no se usa (fotos vivas, la semana…) no se espera: llega enseguida, con el juego ya abierto
        todos = "() => archivosDelJuego()FILTRO.map(u => decodeURI(new URL(u).pathname.slice(1)))"
        faltan = [x for x in pg.evaluate(todos.replace('FILTRO', '.filter(u => !esLuego(u))')) if x not in dados]
        assert not faltan, f'abrió sin estos dibujos: {faltan[:8]}'
        luego = pg.evaluate("() => archivosDelJuego().filter(esLuego).map(u => u.split('/').pop())")
        assert {'mary_anim.webp','sem_cerrar.webp','fest_taller.webp','temporada_taller.webp'} <= set(luego)
        assert not any(x.startswith(('cafe_', 'icono_moneda.', 'boton_', 'cuerpo_')) for x in luego), luego
        assert pg.evaluate("() => !esLuego(archivoDe(de3D(encargado()).pie.f)) && esLuego(archivoDe(de3D('cano').silla.f))")
        assert sum((CARPETA/x).stat().st_size for x in pg.evaluate(todos.replace('FILTRO', '.filter(u => !esLuego(u))')) if (CARPETA/x).is_file()) < 8000000, 'la entrada del nivel 1 volvió a superar 8 MB'
        pg.wait_for_function("() => !LUEGO.length && !FALTAN.size && ELENCO.every(id => VIVAS.has(fotoViva(id)))", timeout=60000)
        faltan = [x for x in pg.evaluate(todos.replace('FILTRO', '')) if x not in dados]
        assert not faltan and pg.evaluate("[...document.querySelectorAll('#clientes .cara img, #avatar img')].every(i => i.src.includes('_anim'))"), f'después de abrir no llegaron: {faltan[:8]}'
        assert pg.evaluate("[FALTAN.size, FALLAN.size, !!document.querySelector('#icoMoneda img')]") == [0, 0, True], 'abrió con dibujos que fallaron sin recuperar'
        assert pg.evaluate("OBRA.listo() && document.fonts.check('600 20px Fredoka')"), 'abrió con la cafetería a medio pintar'
        # Y si tuvo que abrir sin una pieza de los css, al llegar se pone sola en la ventana abierta
        r = pg.evaluate("""async () => { const u = new URL('imagenes/marea_poste_izq.webp', location.href).href, v = () => getComputedStyle(document.documentElement).getPropertyValue('--ui-marea_poste_izq');
          document.documentElement.style.setProperty('--ui-marea_poste_izq', 'url(nada.webp)'); FALTAN.add(u); await completar(); return [FALTAN.size, v().includes('marea_poste_izq.webp?n=')]; }""")
        assert r == [0, True], f'una pieza que llega tarde no se pone en la ventana: {r}'
        c.close()
        # Si Google no contesta con la letra, la página no se queda en blanco esperándola
        c = b.new_context(service_workers='block', **TELEFONO); pg = c.new_page(); letra = []
        # Si el índice de imágenes tampoco responde, el arranque sigue descargando los dibujos.
        pg.add_init_script("Object.defineProperty(navigator.serviceWorker,'controller',{value:{}}); caches.open=()=>new Promise(()=>{})")
        pg.route('**/fonts.googleapis.com/**', lambda r: letra.append(r))
        pg.goto(dir_, wait_until='commit'); pg.wait_for_function("() => typeof OBRA !== 'undefined' && !!S", timeout=10000)
        assert letra, 'no pidió la letra'
        letra[0].abort(); pg.wait_for_function(abierto, timeout=30000); c.close()
        # 2. Versión nueva y 3. partida más nueva en la nube: el juego solo se llega a ver ya cambiado
        for caso in ('version', 'nube'):
            vistos.clear(); nueva['config.js'] = caso == 'version'
            c = b.new_context(service_workers='block', **TELEFONO); pg = c.new_page(); pg.add_init_script(anota)
            if caso == 'nube':
                c2 = b.new_context(**TELEFONO); p2 = c2.new_page(); p2.goto(url); p2.wait_for_function(abierto, timeout=60000)
                partida = p2.evaluate("() => { S.nivel = 17; guardar(); return localStorage.getItem(GUARDADO); }"); c2.close()
                pg.route('**/partida', lambda r: r.fulfill(status=200, headers={'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*', 'Access-Control-Allow-Methods': '*'}, json={'rev': 5, 'partida': partida}))
                pg.add_init_script("localStorage.cafeteria_nube || localStorage.setItem('cafeteria_nube', JSON.stringify({ correo: 'prueba', token: 'x', rev: 1, sucio: false }))")
            pg.goto(dir_); pg.wait_for_function(abierto, timeout=60000); pg.wait_for_timeout(1500)
            vio = json.loads(pg.evaluate('sessionStorage.abierto'))
            assert len(vio) == 1 and (vio[0].startswith('nueva|') if caso == 'version' else vio[0].endswith('|17')), f'{caso}: se vio el juego abierto antes de cambiar: {vio}'
            c.close()
    finally:
        srv.shutdown()


def p_azar(b, url):
    random.seed(7)
    c, pg = abrir(b, url)
    a_unir(pg, 5)
    for k in range(500):
        if k % 60 == 0:
            pg.evaluate("(c) => { $('app').classList.toggle('cafe', c); c ? (dibujarCafe(), OBRA.centrar()) : dibujar(); }", k % 120 == 0)
        pg.evaluate(CERRAR)
        if random.random() < .8:
            pg.evaluate("() => { const cs = [...document.querySelectorAll('.celda')]; const a = cs[Math.floor(Math.random() * cs.length)]; a && a.dispatchEvent(new MouseEvent('click', { bubbles: true })); }")
        else:
            pg.evaluate(f"() => $('{random.choice(['tarjSemana', 'tarjMini', 'tarjPase', 'nivelBtn', 'turboBtn'])}').click()")
        pg.wait_for_timeout(10)
    pg.wait_for_timeout(1000)
    assert not pg.errores, pg.errores[:5]
    c.close()


def p_pedidos(b, url):
    c, pg = abrir(b, url)
    r = pg.evaluate("""() => { guardar = () => {}; let rep = 0, vacios = 0, max = 0;
      for (let n = 1; n <= 30; n++) { S.nivel = n; for (let i = 0; i < 300; i++) { const q = nuevoPedido();
        const k = q.items.map(x => x.c + '_' + x.l); if (new Set(k).size !== k.length) rep++; if (!k.length) vacios++; max = Math.max(max, k.length); } }
      return { rep, vacios, max }; }""")
    assert r['rep'] == 0, f"{r['rep']} pedidos repiten comida"
    assert r['vacios'] == 0 and r['max'] <= 3, r
    # Ni fácil ni imposible: ningún pedido de la fila pasa de TOPE_PEDIDO (una barra entera en los niveles altos, v3.78), y siempre hay uno fácil en la fila
    d = pg.evaluate("""() => { let caro = 0, sinFacil = 0;
      for (let n = 1; n <= 50; n++) { S.nivel = n; S.pedidos = [null, null, null, null]; S.pedidos.forEach((_, k) => S.pedidos[k] = nuevoPedido());
        for (let i = 0; i < 200; i++) { const k = Math.floor(Math.random() * 4); S.pedidos[k] = null; S.pedidos[k] = nuevoPedido();  // uno se va y llega otro
          caro = Math.max(caro, costoPedido(S.pedidos[k].items) / TOPE_PEDIDO(n)); if (!S.pedidos.some(p => p.tipo === 'facil')) sinFacil++; } }
      return { caro, sinFacil, tope: TOPE_PEDIDO(50) <= ENERGIA_MAX }; }""")
    assert d['caro'] <= 1 and d['tope'], f"hay pedidos que cuestan más que su tope: {d}"
    assert d['sinFacil'] == 0, d
    # Ningún generador suelta energía, cajas sorpresa ni monedas (v2.83), solo comidas
    extras = pg.evaluate("() => Object.keys(GENERADORES).flatMap(id => tablaGenerador(id).filter(x => !x.c).map(x => id + ':' + x.id))")
    assert not extras, extras
    # El colmado (v2.82) da harina/pan y papas; al mejorarlo da nivel 1 y 2 de las dos
    t = pg.evaluate("() => [4, 5, 9].map(n => tablaGenerador('colmado_' + n).map(x => x.id || x.c + '_' + x.obj[0]).sort().join(' '))")
    assert t == ['pan_1 papas_1', 'pan_1 pan_2 papas_1 papas_2', 'pan_1 pan_2 pan_3 pan_4 papas_1 papas_2 papas_3 papas_4'], t
    c.close()


def iniciar_invitacion(pg):
    pg.evaluate("() => { if (!enCafe()) return cambiarModo(); }")
    pg.click('#invitaCafe', timeout=4000)
    pg.wait_for_selector('#panel.ver .aceptarP', timeout=3000)
    pg.locator('.aceptarP').click(timeout=4000)
    pg.wait_for_function("() => cuento && !cuento.ocupado", timeout=5000)
    pg.locator('.cuSalta').click(timeout=4000)
    pg.locator('[data-cu=pedido]').click(timeout=4000)
    pg.wait_for_function("() => !enCafe() && !enCuento() && getComputedStyle($('olaH')).display === 'none'", timeout=5000)


def p_encargo(b, url):
    """v3.78: el gran encargo (uno por nivel, en un puesto de más, sin reloj), el antojo (al terminar una cadena que nadie pedía) y la víspera de un evento."""
    c, pg = abrir(b, url); a_unir(pg, 24)
    # Cada nivel pide platos que existen y tienen dibujo; mientras más nivel, cuestan más; nada de lo que la fila pide todos los días
    r = pg.evaluate("""() => { guardar = () => {}; ENCARGO.desde = 16; ANTOJO.desde = 17; const mal = [], c = []; for (let n = 16; n <= 75; n++) { S.nivel = n; const x = encargoDeNivel(n); if (!x.length || new Set(x.map(i => i.c)).size !== x.length || x.some(i => i.l < 8 || i.l > maxNivel(i.c) || !archivoDe(i.c + '_' + i.l))) mal.push(n); c[n] = costoPedido(x); }
      S.nivel = 24; const m = (a, z) => c.slice(a, z).reduce((s, x) => s + x, 0) / (z - a); return { mal, sube: m(16, 20) < m(20, 30) && m(20, 30) < m(30, 40) && m(30, 40) < m(40, 50), antes: encargoDeNivel(15).length, aviso: avisosDeNivel(24).some(a => a.etq === 'Gran encargo') }; }""")
    assert r == {'mal': [], 'sube': True, 'antes': 0, 'aviso': True}, r
    # Llega en un puesto de más, sin quitarle el suyo a nadie; uno por nivel, y si se sube de nivel sin terminarlo se queda esperando
    assert pg.evaluate("""() => { ENCARGO.desde = 999; ajustarFila(); ENCARGO.desde = 16; ajustarFila(true); ajustarFila(true); dibujar();
      return S.invitaciones.length === 1 && !S.pedidos.some(p => p.extra) && !$('invitaCafe').hidden && !$('invitaUnir'); }""")
    iniciar_invitacion(pg)
    r = pg.evaluate("""() => { const n = clientesEnFila(); const E = S.pedidos.filter(p => p.extra); S.nivel = 25; ajustarFila(true); dibujar();
      const el = [...$('clientes').children].find(x => x.classList.contains('encargo')), p = S.pedidos[S.pedidos.length - 1], px = PRECIO_YA(p.items[0].l);
      return [S.pedidos.length - n, E.length, S.pedidos.filter(p => p.extra).length, p.extra, S.encargo, !p.prisa, p.diamantes < px, !!el.querySelector('.avanceE b').textContent, n === clientesEnFila()]; }""")
    assert r == [1, 1, 1, 'encargo', 24, True, True, True, True], r
    # Lo que regala comidas de los pedidos no regala la suya; la barrita dice cuánto va y «¡Ya casi!» lo cuenta desde la mitad
    r = pg.evaluate("""() => { S.pedidos.forEach(p => { if (!p.extra) p.items = [{ c: 'pan', l: 4 }]; }); const k = S.pedidos.findIndex(p => p.extra), it = S.pedidos[k].items[0], regalo = Array.from({ length: 12 }, () => cosasParaPedidos(12)).flat().some(o => o.c === it.c), caja = Array.from({ length: 30 }, premiosElige).some(x => x[0].c === it.c && x[0].l === it.l);
      S.b = S.b.map(o => o && o.t === 'gen' ? o : null); const a = avanceEncargo(S.pedidos[k]), v = S.b.findIndex(o => !o); S.b[v] = { t: 'obj', c: it.c, l: it.l - 1 }; S.sel = -1; dibujar(); const b = avanceEncargo(S.pedidos[k]), t = $('clientes').children[k].querySelector('.avanceE b').textContent;
      return [regalo, caja, a, b, t, S.pedidos[k].items.length]; }""")
    assert r == [False, False, 0, .5, '50 %', 1], r
    # Al servirlo paga lo que dice, su puesto se va con él y llega el del nivel de ahora
    r = pg.evaluate("""() => { const k = S.pedidos.findIndex(p => p.extra), p = S.pedidos[k], m = S.monedas, d = S.diamantes, s = S.album.sobres; S.premios = 0; S.xp = 0; PROPINA = 0; p.items.forEach((it, n) => S.b[S.b.findIndex(o => !o)] = { t: 'obj', ...it }); dibujar(); servir(k);
      return [S.monedas - m >= p.monedas, S.diamantes - d >= p.diamantes, S.album.sobres - s, $('clientes').children[k].querySelector('.dice').textContent.length > 3]; }""".replace('PROPINA = 0; ', ''))
    assert r == [True, True, 1, True], r
    pg.wait_for_timeout(2600)
    assert pg.evaluate("S.invitaciones.length === 1 && !S.pedidos.some(p => p.extra)")
    pg.click('#panel.ver .cumplido .cerrar', timeout=4000)
    iniciar_invitacion(pg)
    r = pg.evaluate("() => [S.pedidos.length - clientesEnFila(), S.pedidos.every(Boolean), S.encargo, S.pedidos.filter(p => p.extra).length, new Set(S.pedidos.map(p => p.q)).size === S.pedidos.length]")
    assert r == [1, True, 25, 1, True], r
    # Dos que se despiden a la vez (el de más y uno de la fila): ningún puesto se queda vacío
    pg.evaluate("""() => { S.encargo = 99; S.b = S.b.map(o => o && o.t === 'gen' ? o : null); const k = S.pedidos.findIndex(p => p.extra); for (const n of [k, 1]) { S.pedidos[n].items.forEach(it => S.b[S.b.findIndex(o => !o)] = { t: 'obj', ...it }); servir(n); } }""")
    pg.wait_for_timeout(2600)
    r = pg.evaluate("() => [S.pedidos.length === clientesEnFila(), S.pedidos.every(p => p && !p.extra), extrasVan.size]"); assert r == [True, True, 0], r
    # El antojo: al unir hasta la última de una cadena que nadie pedía; si ya la piden, o hace poco hubo otro, no
    r = pg.evaluate("""() => { $('premio').classList.remove('ver'); const limpia = () => S.pedidos.forEach(p => { if (!p.extra) p.items = [{ c: 'pan', l: 4 }]; }), une = () => { const a = S.b.findIndex(o => !o); S.b[a] = { t: 'obj', c: 'tefrio', l: 6 }; const z = S.b.findIndex(o => !o); S.b[z] = { t: 'obj', c: 'tefrio', l: 6 }; soltar(a, z); }, hay = () => S.pedidos.filter(p => p.extra === 'antojo').length;
      S.antojo = 0; limpia(); S.pedidos[0].items = [{ c: 'tefrio', l: 7 }]; une(); const pedida = hay(); limpia(); une(); const si = hay(), p = S.pedidos.find(x => x.extra), listo = asignar(p).every(i => i >= 0); S.pedidos = S.pedidos.filter(x => !x.extra); dibujar(); une(); return [pedida, si, listo, hay()]; }""")
    assert r == [0, 1, True, 0], r
    # Se presenta una sola vez, con su nombre, y solo con el tablero quieto
    pg.evaluate("() => { S.encargo = 0; ajustarFila(); dibujar(); }")
    iniciar_invitacion(pg)
    # Al recargar durante la charla, el pedido guardado todavía no se ha presentado.
    pg.evaluate("() => { delete S.pedidos.find(p => p.extra).visto; ultimoToque = 0; avisoHasta = 0; document.querySelectorAll('.ver').forEach(x => x.classList.remove('ver')); presentaEncargo(); }")
    r = pg.evaluate("() => { const p = S.pedidos.find(x => x.extra); return [p.visto, $('aviso').classList.contains('ver'), $('aviso').textContent.includes(datos({ t: 'obj', ...p.items[0] }).nombre)]; }"); assert r == [1, True, True], r
    # La víspera: el día antes sale su tarjeta en la cafetería (no en el tablero) y cuenta qué llega
    r = pg.evaluate("""() => { EVENTOS_EXTRA.calendario = EVENTOS_EXTRA.sellos = true; const E = EVENTO.lista, dos = n => String(n).padStart(2, '0'), x = new Date(); x.setDate(x.getDate() + 1); const d = `${x.getFullYear()}-${dos(x.getMonth() + 1)}-${dos(x.getDate())}`; EVENTO.desde = 5; EVENTO.huecos = {}; E.forEach(e => { delete e.desde; delete e.hasta; }); E[1].desde = E[1].hasta = d; S.evento = null; S.tuto = -1; $('app').classList.remove('cafe'); dibujar();
      const b = $('tarjEvento'), tablero = b.offsetWidth, pase = $('tarjPase').offsetWidth > 0; $('app').classList.add('cafe'); dibujar(); const cafe = b.offsetWidth > 0, t = $('tarjEventoT').textContent; b.click();
      const v = $('panel').querySelector('.visperaV'); return [tablero, pase, cafe, t, !!v && v.textContent.includes(E[1].nombre) && v.textContent.includes(MUEBLES[E[1].recuerdo].nombre), $('panel').scrollHeight <= $('panel').clientHeight + 1]; }""")
    assert r == [0, True, True, 'Mañana', True, True], r
    # Quien ya tenía más experiencia de la que ahora pide su nivel sube solo, sin perder lo que le sobra
    pg.evaluate(CERRAR); pg.evaluate("() => { EVENTO.desde = 999; S.nivel = 30; S.xp = xpNecesaria() + 7; S.premios = 0; }"); pg.wait_for_timeout(1500)
    r = pg.evaluate('() => [S.nivel, S.xp]'); assert r == [31, 7], r
    # La meta de un evento se fija al empezar; uno empezado antes de v3.78 sigue con la suya
    r = pg.evaluate("() => { const ev = EVENTO.lista.find(e => e.cuenta === 'servir'); return [pasosEvento(ev, { nv: 25, meta: 60 })[5], pasosEvento(ev, { nv: 25 })[5], pasosEvento(ev, { nv: 17 })[5]]; }"); assert r == [60, 46, 64], r
    assert not pg.errores, pg.errores
    c.close()


def p_tablero_viejo(b, url):
    """Una partida del iPad de antes (8 × 8) pasa a 7 × 9 sin perder nada."""
    c, pg = abrir(b, url)
    antes = pg.evaluate("""() => { guardar = () => {};
      const g = JSON.parse(JSON.stringify(S)), b = Array(64).fill(null);
      for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) b[r * 8 + c] = c === 7 ? { t: 'obj', c: 'cafe', l: 1 + r % 3 } : (S.b[r * 7 + c] && JSON.parse(JSON.stringify(S.b[r * 7 + c])));
      g.b = b; g.regalos = [];
      const h = leerPartida(JSON.stringify(g)); const cuenta = a => a.filter(o => o && !o.bloq && o.t !== 'vacia').length;
      return { antes: cuenta(b), despues: cuenta(h.b) + h.regalos.length, largo: h.b.length }; }""")
    assert antes['largo'] == 63 and antes['antes'] == antes['despues'], antes
    c.close()


def p_guardar(b, url):
    """La partida sobrevive a recargar, a un guardado roto y a copiar/pegar el código."""
    c, pg = abrir(b, url)
    pg.evaluate("S.nivel = 7; S.tarea = 9; S.monedas = 1234; guardar()")
    pg.reload(); pg.wait_for_function('() => typeof S !== "undefined"'); pg.wait_for_timeout(1500)
    assert pg.evaluate("[S.nivel, S.monedas]") == [7, 1234], 'no se recuperó la partida al recargar'
    pg.evaluate("localStorage.setItem(GUARDADO, '{roto')")
    pg.reload(); pg.wait_for_function('() => typeof S !== "undefined"'); pg.wait_for_timeout(1500)
    assert pg.evaluate("[S.nivel, S.monedas]") == [7, 1234], 'con el guardado roto no usó la copia de respaldo'
    assert pg.evaluate("S.formato") == pg.evaluate("FORMATO_PARTIDA"), 'la partida no tiene el número de formato'
    assert not pg.errores, pg.errores
    c.close()


def p_tarjetas(b, url):
    c, pg = abrir(b, url)
    a_unir(pg, 5)
    pg.evaluate('() => { EVENTOS_EXTRA.marea=true; dibujar(); }')
    for t in ['tarjSemana', 'tarjMini']:
        pg.evaluate(f"() => $('{t}').click()"); pg.wait_for_timeout(500)
        assert pg.evaluate("$('panel').classList.contains('ver')"), f'{t} no abre su ventana'
        pg.evaluate(CERRAR); pg.wait_for_timeout(200)
    assert not pg.errores, pg.errores
    c.close()


def p_mesa(b, url):
    """v3.62: la orilla detrás del tablero, sencilla para destacar las fichas, con luz y la sombra de una
    palma; empieza debajo del mostrador, llega hasta abajo, no recibe toques y en la cafetería no se ve."""
    for nom, aparato in [('teléfono', TELEFONO), ('SE', dict(TELEFONO, viewport={'width': 375, 'height': 667})), ('ipad', IPAD)]:
        c, pg = abrir(b, url, aparato)
        a_unir(pg)
        r = pg.evaluate("""() => { const m = $('mesa'), R = e => e.getBoundingClientRect(), e = R($('app')).width / $('app').clientWidth;
          return [[...m.children].map(x => x.classList[0]), Math.abs(R(m).bottom - R($('app')).bottom) < 2, Math.abs(R(m).top - R($('zona')).top) < 12 * e, getComputedStyle(m).pointerEvents]; }""")
        assert r == [['meFrente', 'meSol', 'meSombra', 'meSombra'], True, True, 'none'], (nom, r)
        pg.evaluate("() => $('app').classList.add('cafe')")
        assert pg.evaluate("getComputedStyle($('mesa')).visibility") == 'hidden', nom
        assert not pg.errores, pg.errores
        c.close()


def p_bandejas(b, url):
    """Con 1, 2 o 3 comidas, cada comida mide lo mismo (teléfono y iPad)."""
    for nom, aparato in [('telefono', TELEFONO), ('ipad', IPAD)]:
        c, pg = abrir(b, url, aparato)
        a_unir(pg)
        pg.evaluate("""() => { const base = S.pedidos.find(x => x); const v = [{ c: 'cafe', l: 4 }, { c: 'pan', l: 5 }, { c: 'papas', l: 3 }];
          const conN = n => { const q = JSON.parse(JSON.stringify(base)); q.items = v.slice(0, n).map(o => Object.assign({}, base.items[0], o)); return q; };
          S.res.n = 3;
          S.pedidos = [conN(3), conN(1), conN(2)]; dibujar(); }""")
        pg.wait_for_timeout(1200)
        tam = pg.evaluate("() => [...document.querySelectorAll('#clientes .obj')].map(o => Math.round(o.getBoundingClientRect().width))")
        pg.screenshot(path=str(CAPTURAS / f'{nom}_bandejas.png'), clip={'x': 0, 'y': 0, 'width': aparato['viewport']['width'], 'height': 470 if nom == 'ipad' else 330})
        aro = pg.evaluate("""() => {
            const b = $('nivelBtn'), estilo = getComputedStyle(b,'::before');
            return [estilo.getPropertyValue('--p').trim(), Math.round(300 / RESENA_META(S.res.r)) + '%', estilo.backgroundImage];
        }""")
        assert aro[0] == aro[1] and 'conic-gradient' in aro[2], aro
        assert tam and len(set(tam)) == 1, f'{nom}: las comidas miden distinto {tam}'
        # Hasta tres premios junto al rostro y tres fichas debajo, sin pisar el turbo ni la siguiente bandeja.
        pg.evaluate(PON_EVENTO, ['cava', 15])
        pg.evaluate("""() => {
          const base = S.pedidos.find(Boolean);
          S.pedidos = [7, 16, 9].map(q => ({...base, q, monedas:1280, diamantes:2, resenas:1,
            items:[{c:'cafe',l:4},{c:'pan',l:5},{c:'papas',l:3}]}));
          dibujar();
        }""")
        pg.wait_for_timeout(950)
        fallos = pg.evaluate("""() => {
          const r = el => el.getBoundingClientRect(), mal = [];
          const caja = id => r($(id));
          if ($('nivelXP') || caja('estrellasBtn').right + 3 > caja('nivelBtn').left || caja('nivelBtn').right + 3 > caja('turboBtn').left ||
              caja('tienda').bottom + 3 > caja('turboBtn').top || caja('nivelBtn').bottom + 4 > caja('filaClientes').top) mal.push('barra');
          for (const el of $('clientes').children) {
            const premios = r(el.querySelector('.premios')), fichas = [...el.querySelectorAll('.gotaB,.fichaB,.ftBotin button')].map(r).sort((a,b) => a.left-b.left);
            if (premios.top <= r($('turboBtn')).bottom || premios.bottom >= r(el.querySelector('.bandeja')).top) mal.push('premios');
            if ([...el.querySelectorAll('.chip')].some(ch => ch.scrollWidth > ch.clientWidth+1)) mal.push('cifras');
            if (fichas.length !== 3 || fichas.some((f,i) => f.right > r(el).right+1 || i && f.left < fichas[i-1].right-1)) mal.push('fichas '+fichas.length);
          }
          return mal;
        }""")
        assert not fallos, (nom, fallos)
        assert not pg.errores, pg.errores
        c.close()


def p_deslizar(b, url):
    """Al deslizar la fila de clientes, las tarjetas de eventos se van con ellos (en la cafetería no se mueven)."""
    c, pg = abrir(b, url)
    a_unir(pg, 15)
    pg.evaluate("() => { while (S.pedidos.length < 5) S.pedidos.push(nuevoPedido()); dibujar(); }"); pg.wait_for_timeout(800)
    pg.evaluate("() => $('filaClientes').scrollLeft = 0")
    pg.wait_for_timeout(220)
    # El borde entre la última tarjeta y la bandeja se desplaza como una sola pieza.
    medidas = """() => {
      const f = $('filaClientes'), e = $('eventos'), c = $('clientes');
      const ultima = Math.max(...[...e.children].filter(el => el.getClientRects().length).map(el => el.getBoundingClientRect().right));
      const primera = Math.min(...[...c.children].map(el => el.getBoundingClientRect().left));
      return [f.scrollLeft, ultima, primera, e.scrollLeft, c.scrollLeft, $('panel').classList.contains('ver')];
    }"""
    x0, t0, p0, *_ = pg.evaluate(medidas)
    r = pg.locator('#tarjSemana').bounding_box()
    pg.mouse.move(r['x'] + r['width'] * .8, r['y'] + 20)
    pg.mouse.down(); pg.mouse.move(4, r['y'] + 20, steps=8); pg.mouse.up()
    pg.wait_for_timeout(320)
    x, t, p, ev, cli, abierto = pg.evaluate(medidas)
    assert x > x0 + 24 and not abierto and ev == cli == 0, (x, abierto, ev, cli)
    assert abs((t0 - t) - (p0 - p)) < 2 and 4 <= p - t <= 18, (t0, p0, t, p)
    pg.evaluate("() => $('filaClientes').scrollLeft = 9999")
    pg.wait_for_timeout(300)
    extremo = pg.evaluate("() => $('clientes').getBoundingClientRect().right - $('filaClientes').getBoundingClientRect().right")
    assert -22 <= extremo <= 1, f'la última bandeja termina a {extremo} px del borde'
    pg.evaluate("() => { $('app').classList.add('cafe'); dibujarCafe(); }"); pg.wait_for_timeout(300)
    assert pg.evaluate("() => $('temporadaBtn').getBoundingClientRect().left") > 0, 'en la cafetería las tarjetas quedaron corridas'
    assert not pg.errores, pg.errores
    c.close()


def p_ritmo(b, url):
    """Ritmo: el nivel 40 llega en unos 2 o 3 meses y, desde el 20, los niveles duran parecido: ninguno más del triple que otro (v3.78; antes el 50 duraba diez veces el 20)."""
    c, pg = abrir(b, url)
    dias, parejo = pg.evaluate("""() => { guardar = () => {}; let d = 0; const cada = [];
      for (let n = 1; n < 50; n++) { S.nivel = n; S.pedidos = [null, null, null]; S.pedidos.forEach((_, k) => S.pedidos[k] = nuevoPedido());
        let xp = 0, e = 0; for (let i = 0; i < 150; i++) { const k = i % 3; S.pedidos[k] = null; const q = nuevoPedido(); S.pedidos[k] = q; xp += q.xp; e += costoPedido(q.items); }
        cada[n] = xpNecesaria() / xp * e / 480; if (n < 40) d += cada[n]; }
      return [Math.round(d), Math.max(...cada.slice(20)) / Math.min(...cada.slice(20))]; }""")
    assert 50 <= dias <= 100, f'el nivel 40 llegaría en {dias} días'
    assert parejo <= 3, f'un nivel dura {parejo:.1f} veces más que otro'
    c.close()


def p_mini(b, url):
    """Tesoros de la marea: multiplicador, reserva al pasar de fase, libro, conchas y gotas en los pedidos. v3.27: el piso no se mueve
    (ni cambia con la pieza ni se sacude), lo soltado mal vuelve volando y la ventana cabe sin desplazarse. v3.57: ventana por capas, el
    generador es el botón grande, comprar gotas pide dos toques y la llave vuela a la almeja."""
    c, pg = abrir(b, url)
    a_unir(pg)
    pg.evaluate("() => { EVENTOS_EXTRA.marea=true; dibujar(); $('tarjMini').click(); }"); pg.wait_for_timeout(500)
    r = pg.evaluate("""() => {
      const ev = S.mini.ev, o = { c: MINI_SERIE, l: 8 }, id = idMini(o);
      const lista = [114,117,108].map(k => {
        S.mini.ev = k;
        return [temaMarea(), idMini(o) === id, picMini(o).includes('<img'), nombreMini(o)];
      });
      S.mini.ev = ev; return lista;
    }""")
    assert [t[:3] for t in r] == [['mar', True, True], ['mar_n', True, True], ['', True, True]] and len({t[3] for t in r}) == 3, r
    r = pg.evaluate("""() => { const M = S.mini; S.gotas = 100;
      M.multi = 2; const g0 = S.gotas; mGenerar(); const gasto = g0 - S.gotas;
      const F = faseMini(), a = libreCercaMini(0); M.b[a] = { c: MINI_SERIE, l: F.llave - 1 };
      const b2 = libreCercaMini(0); M.b[b2] = { c: MINI_SERIE, l: F.llave - 1 };
      const sobra = libreCercaMini(0); M.b[sobra] = { c: MINI_SERIE, l: 1 };
      mSoltar(a, b2); faseLista();
      const tras = [M.fase, M.reserva.length > 0];
      mGenerar(); const e0 = S.monedas; cobrarLibroMini(porCobrarLibro().map(idMini));
      return { gasto, tras, libro: S.monedas > e0, gotasPedido: S.pedidos.filter(Boolean).every(p => p.gotas >= 1 && p.gotas <= 3) }; }""")
    assert r['gasto'] == 2, f'×2 no gastó 2 gotas: {r}'
    assert r['tras'] == [2, True], f'al sacar la llave no pasó de fase o no guardó la reserva: {r}'
    assert r['libro'], 'el libro no dio su premio'
    assert pg.evaluate("[...document.querySelectorAll('#clientes .gotaB')].length") > 0, 'los pedidos no muestran sus gotas'
    # v3.27, «se mueve el piso»: el piso de una casilla no cambia con la pieza (antes las conchas llevaban piso rosado, lo especial
    # amarillo y la de un paso de la llave un brillo, y viajaban con ella); tocar la arena no mueve la casilla (suelta granitos)
    pg.evaluate("abrirMini()"); pg.wait_for_timeout(300)
    r = pg.evaluate("""() => { const M = S.mini, l = M.b.map((o, i) => o ? -1 : i).filter(i => i >= 0);
      M.b[l[0]] = { c: 'concha', l: 1 }; M.b[l[1]] = { e: 'moneda_1' }; M.b[l[2]] = { c: MINI_SERIE, l: faseMini().llave - 1 }; dibujarMini();
      const bg = i => { const s = getComputedStyle(mcEl(i)); return s.backgroundColor + s.backgroundImage + s.boxShadow; };
      const a = M.b.findIndex(o => o && o.arena); arenaMini(a);
      return { pisos: [bg(l[0]), bg(l[1]), bg(l[2]), bg(l[3])], arena: mcEl(a).getAnimations().length, granos: document.querySelectorAll('.granoM').length }; }""")
    assert len(set(r['pisos'])) == 1, f'el piso cambia con la pieza: {r}'
    assert r['arena'] == 0 and r['granos'] > 0, f'tocar la arena mueve la casilla o no suelta granitos: {r}'
    # Lo soltado fuera del tablero vuelve volando a su casilla (antes desaparecía de golpe)
    j = pg.evaluate("S.mini.b.findIndex(o => o && o.c === MINI_SERIE && !o.atr && !o.arena)")
    x, y = pg.evaluate(f"(() => {{ const r = mcEl({j}).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }})()")
    fx, fy = pg.evaluate("(() => { const r = $('panel').querySelector('.mrTabla').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()")
    pg.mouse.move(x, y); pg.mouse.down(); pg.mouse.move(x + 15, y + 15, steps=3); pg.mouse.move(fx, fy, steps=6); pg.mouse.up()
    assert pg.evaluate("document.querySelectorAll('.mFantasma').length") == 1, 'lo soltado fuera desaparece de golpe'
    pg.wait_for_timeout(450)
    assert pg.evaluate(f"[document.querySelectorAll('.mFantasma').length, mcEl({j}).classList.contains('levantada'), !!S.mini.b[{j}]]") == [0, False, True], 'no volvió a su casilla'
    # v3.57: la casilla del generador de antes queda libre (formato 14) y nada más cambia
    r = pg.evaluate("""() => { const g = JSON.parse(JSON.stringify(S)); g.formato = 13; g.mini.b[20] = { gen: 1 }; const antes = g.mini.b.filter(Boolean).length;
      const h = leerPartida(JSON.stringify(g)); return [h.formato === FORMATO_PARTIDA, h.mini.b[20], antes - h.mini.b.filter(Boolean).length, h.mini.b.length]; }""")
    assert r == [True, None, 1, 42], f'la partida de antes no pasó bien: {r}'
    # «¡Sacar!»: un toque saca UNA pieza y gasta lo que dice; la compra de gotas pide un segundo toque antes de gastar diamantes
    pg.evaluate("() => { S.mini.reserva = []; S.mini.multi = 1; S.gotas = 9; S.diamantes = 10; abrirMini(); }"); pg.wait_for_timeout(500)
    n = pg.evaluate("S.mini.b.filter(Boolean).length"); pg.click('#mGenB', force=True); pg.wait_for_timeout(150)
    assert pg.evaluate("[S.gotas, S.mini.b.filter(Boolean).length]") == [8, n + 1], 'el botón de sacar no sacó una pieza por una gota'
    pg.click('#panel .mrBase .mGotas', force=True); pg.wait_for_timeout(100); uno = pg.evaluate("[S.gotas, S.diamantes]")
    pg.click('#panel .mrBase .mGotas', force=True); pg.wait_for_timeout(100); dos = pg.evaluate("[S.gotas - MINI_COMPRA.gotas, S.diamantes + MINI_COMPRA.diamantes]")
    assert uno == dos == [8, 10], f'comprar gotas no pide dos toques: {uno} {dos}'
    # v3.58: después de comprar la pastilla vuelve a su número (el precio se quedaba pegado y descuadrado), también con 4 cifras
    r = pg.evaluate("""() => { const m = document.querySelector('#panel .mrBase .mGotas'), ve = s => m.querySelector(s).getBoundingClientRect().width > 0, pide = [m.classList.contains('pide'), ve('.precio'), ve('#mGotas')];
      S.gotas = 1288; dibujarMini(); const a = m.getBoundingClientRect(), n = $('mGotas').getBoundingClientRect(); return [pide, n.right <= a.right && n.left > a.left]; }""")
    assert r == [[False, False, True], True], f'la pastilla de las gotas queda mal después de comprar: {r}'
    # v3.58 (el dueño: «esas monedas tienen que ir para el dinero»): vuelan a su contador, que asoma encima de la ventana y va sumando
    r = pg.evaluate("""() => { const i = libreCercaMini(0), m0 = S.monedas; S.mini.b[i] = { e: 'moneda_2' }; dibujarMini(); dibujar(); recogerMini(i);
      const a = document.querySelector('.pill.asoma'); return [S.monedas - m0 === ESPECIALES.moneda_2.monedas, document.querySelectorAll('.vuela.recurso').length > 0, !!a && a.textContent.includes(String(m0)), document.querySelectorAll('#monedas').length]; }""")
    assert r == [True, True, True, 1], f'las monedas de Tesoros no vuelan a su contador: {r}'
    pg.wait_for_timeout(3600)
    assert pg.evaluate("[$('monedas').textContent === String(S.monedas), document.querySelectorAll('.pill.asoma, .vuela.recurso').length]") == [True, 0], 'el contador no quedó al día o la copia no se fue'
    pg.evaluate("() => { S.gotas = 18; dibujarMini(); }")
    # Las boyas dicen la fase y la «i» explica cómo se juega
    assert pg.evaluate("[...document.querySelectorAll('.mrBoyas>span')].map(b => b.className)") == ['ya', 'hoy', 'falta', 'falta'], 'las boyas no dicen la fase'
    pg.click('#panel .mrAyuda', force=True); pg.wait_for_timeout(200); assert pg.evaluate("document.querySelectorAll('.ayudaM .mrCarta div').length") == 4
    pg.click('#panel .mrBoton', force=True); pg.wait_for_timeout(300); assert pg.evaluate("!!$('mTab')"), '«¡A jugar!» no vuelve al tablero'
    # La ventana cabe sin desplazarse en cualquier pantalla, y sus botones se tocan (nada los tapa)
    for an, al in ((390, 640), (320, 568), (375, 667), (390, 797), (402, 812), (430, 932)):
        pg.set_viewport_size({'width': an, 'height': al}); pg.wait_for_timeout(400)
        r = pg.evaluate("""() => { const p = $('panel'), w = p.getBoundingClientRect(), mal = ['.cerrar', '.mrAyuda', '.mLibroB', '#mGenB', '.mMulti', '.mrBase .mGotas', '.mrAlmeja'].filter(s => {
          const e = p.querySelector(s), r = e.getBoundingClientRect(), q = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !q || q.closest(s) !== e || r.right > w.right + 1 || r.bottom > w.bottom + 1; });
          return [p.scrollHeight - p.clientHeight <= 0, mal]; }""")
        assert r == [True, []], f'Tesoros en {an}x{al}: {r}'
        # v3.58: los postes bajan enteros de la tabla a la arena (en el iPhone del dueño solo se veía el pedacito que traen las redes)
        r = pg.evaluate("""() => { const q = s => document.querySelector('#panel ' + s).getBoundingClientRect(), c = q('.mareaV'), u = c.width / 100, a = q('.mrTabla').bottom + 5 * u, b = q('.mrBase').top - 9 * u;
          document.querySelectorAll('.mrRed').forEach(e => e.style.visibility = 'hidden'); return [[c.left + 3 * u, c.right - 3.4 * u], [a, (a + b) / 2, b]]; }""")
        col = pg.evaluate("""async ([b64, xs, ys]) => { const im = new Image(); im.src = 'data:image/png;base64,' + b64; await im.decode(); const c = document.createElement('canvas'); c.width = im.width; c.height = im.height;
          const x = c.getContext('2d'); x.drawImage(im, 0, 0); return xs.flatMap(a => ys.map(b => [...x.getImageData(Math.round(a), Math.round(b), 1, 1).data].slice(0, 3))); }""", [base64.b64encode(pg.screenshot(scale='css')).decode(), *r])
        pg.evaluate("() => document.querySelectorAll('.mrRed').forEach(e => e.style.visibility = '')")
        assert all(R > 150 and R - B > 60 for R, G, B in col), f'los postes de Tesoros no llegan a la arena en {an}x{al}: {col}'
    # Al sacar la llave, vuela a la almeja y sale el premio de la fase
    pg.evaluate("() => { const l = S.mini.b.map((o, i) => o ? -1 : i).filter(i => i >= 0), n = faseMini().llave - 1; S.mini.b[l[0]] = { c: MINI_SERIE, l: n }; S.mini.b[l[1]] = { c: MINI_SERIE, l: n }; dibujarMini(); mSoltar(l[0], l[1]); }")
    pg.wait_for_selector('.mrVuela', state='attached', timeout=3000); pg.wait_for_selector('.mrAlmeja.abierta', timeout=5000)
    assert pg.evaluate("[S.mini.fase, document.querySelectorAll('.mrVuela').length]") == [3, 0], 'la llave no abrió la almeja'
    pg.wait_for_timeout(2600)   # los premios ya saltaron a la tabla
    # v3.58: los premios quedan en la tabla, la ventana cabe en todas las pantallas y al seguir los premios vuelan a su contador
    for an, al in ((320, 568), (390, 664), (430, 932)):
        pg.set_viewport_size({'width': an, 'height': al}); pg.wait_for_timeout(300)
        r = pg.evaluate("""() => { const p = $('panel'), t = p.querySelector('.mrTabla').getBoundingClientRect(), l = [...p.querySelectorAll('.premioFase .pic')].map(e => e.getBoundingClientRect());
          return [p.scrollHeight - p.clientHeight <= 0, l.length, l.every(r => r.width > 30 && r.left > t.left && r.right < t.right), p.querySelectorAll('.mrBoyas .ya').length]; }""")
        assert r == [True, 3, True, 2], f'«Fase lista» en {an}x{al}: {r}'
    pg.click('.faseM .mrBoton', force=True); pg.wait_for_timeout(250)
    assert pg.evaluate("[!!$('mTab'), document.querySelectorAll('.vuela.recurso').length > 0, !!document.querySelector('.pill.asoma')]") == [True, True, True], 'los premios de la fase no vuelan a su contador'
    assert not pg.errores, pg.errores
    c.close()



def p_resenas(b, url):
    """Ronda de reseñas (se llena, se cobra con cosas de los pedidos, la súper trae más) y cliente con prisa (se va al acabarse el tiempo)."""
    c, pg = abrir(b, url)
    a_unir(pg)
    r = pg.evaluate("""() => {
      S.pedidos = S.pedidos.map(() => nuevoPedido()); S.res = nuevaRonda(0);
      const p = S.pedidos[0]; p.resenas = 2;
      p.items.forEach(it => { const i = S.b.findIndex(o => !o); S.b[i] = { t: 'obj', c: it.c, l: it.l }; });
      servir(0); const tras = S.res.n;
      S.res.n = RESENA_META(0); const pide = new Set(S.pedidos.filter(Boolean).flatMap(q => q.items.map(i => i.c)));
      const cuantas = () => S.b.filter(Boolean).length + S.regalos.length, antes = cuantas();
      const nuevas = cobrarResenas() || [], bien = nuevas.every(o => o.t === 'obj' && pide.has(o.c)) && cuantas() - antes === nuevas.length;
      S.res = nuevaRonda(2); const sup = superActiva(); S.res.n = RESENA_META(2) - 1; sumarResenas(1); const cant = premioRonda();
      S.pedidos[1].prisa = Date.now() - 1000; revisarPrisa();
      return { tras, cobradas: nuevas.length, bien, ronda: S.res.r, sup, cant, base: RESENA_PREMIO(2), seFue: !S.pedidos[1] }; }""")
    assert r['tras'] == 2, f'servir no sumó las reseñas: {r}'
    assert r['cobradas'] == 7 and r['bien'], f'la ronda no trajo 7 cosas de lo que piden: {r}'
    assert r['sup'] and r['cant'] > r['base'], f'la súper no trae más: {r}'
    assert r['seFue'], 'el cliente con prisa no se fue al acabarse el tiempo'
    pg.wait_for_timeout(2200)
    assert pg.evaluate("!!S.pedidos[1]"), 'no llegó nadie en lugar del que se fue'
    assert not pg.errores, pg.errores
    c.close()


def p_inventario(b, url):
    """Inventario: se abre en el nivel 2, guarda arrastrando, se llena, se saca al tablero, se compra espacio y las partidas viejas lo reciben vacío."""
    c, pg = abrir(b, url)
    a_unir(pg, 1)
    r = pg.evaluate("""() => {
      const i = S.b.findIndex(o => !o); S.b[i] = { t: 'obj', c: 'pan', l: 3 }; S.inv = []; S.invEsp = INV_GRATIS; dibujar();
      guardarInv(i); const bloqueado = S.inv.length === 0 && !!S.b[i];
      S.nivel = 5; guardarInv(i); const guardo = S.inv.length === 1 && !S.b[i];
      for (let k = 0; k < 6; k++) { const j = S.b.findIndex(o => !o); S.b[j] = { t: 'esp', id: 'moneda_1' }; guardarInv(j); }
      const lleno = S.inv.length === INV_GRATIS && S.b.some(o => o && o.id === 'moneda_1');
      const enTablero = S.b.filter(Boolean).length; sacarInv(0); const saco = S.inv.length === INV_GRATIS - 1 && S.b.filter(Boolean).length === enTablero + 1;
      S.diamantes = 100; comprarEspacio(); const pregunto = S.invEsp === INV_GRATIS; comprarEspacio();
      const compro = S.invEsp === INV_GRATIS + 1 && S.diamantes === 100 - INV_PRECIOS[0];
      const g = leerPartida(JSON.stringify(S)), viejo = JSON.parse(JSON.stringify(S)); delete viejo.inv; delete viejo.invEsp; viejo.formato = 3;
      const v = leerPartida(JSON.stringify(viejo));
      $('panel').classList.remove('ver');
      return { bloqueado, guardo, lleno, saco, pregunto, compro, conserva: g.inv.length === S.inv.length && g.invEsp === S.invEsp, viejo: v.inv.length === 0 && v.invEsp === INV_GRATIS }; }""")
    assert all(r.values()), f'inventario: {r}'
    # Cambiar de orden no cambia la partida. El primer botón devuelve el artículo pedido aunque sea el segundo guardado.
    r = pg.evaluate("""() => {
      // Ningún otro cliente al azar debe pedir también el café guardado.
      S.pedidos.filter(Boolean).forEach(p => { p.items = [{c:'pan',l:2}]; });
      S.inv = [{t:'obj',c:'cafe',l:1},{t:'obj',c:'pan',l:2},{t:'obj',c:'pan',l:1}];
      const antes = JSON.stringify(S.inv), pedido = S.inv[1]; abrirInventario();
      const orden = id => { document.querySelector('[data-orden-inv="'+id+'"]').click(); return +document.querySelector('[data-inv]').dataset.inv; };
      const ult = orden('reciente'), pri = orden('pedido'), igual = JSON.stringify(S.inv) === antes;
      document.querySelector('[data-inv]').click(); $('panel').classList.remove('ver');
      return [ult,pri,igual,S.b.includes(pedido),S.inv.length];
    }""")
    assert r == [2,1,True,True,2], r
    # Arrastre de verdad: de una casilla al botón del inventario
    pg.evaluate("() => { S.inv = []; const i = S.b.findIndex(o => !o); S.b[i] = { t: 'obj', c: 'cafe', l: 2 }; window._i = i; dibujar(); }")
    pg.wait_for_timeout(300)
    a = pg.evaluate("() => { const r = celdaEl(window._i).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }")
    z = pg.evaluate("() => { const r = $('inventario').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }")
    pg.mouse.move(*a); pg.mouse.down(); pg.mouse.move(a[0] + 15, a[1] + 15, steps=3); pg.mouse.move(*z, steps=8); pg.mouse.up()
    pg.wait_for_timeout(500)
    assert pg.evaluate("S.inv.length === 1 && !S.b[window._i]"), 'arrastrar al inventario no lo guardó'
    assert pg.locator('#inventario .cuenta').inner_text() == '1'
    pg.tap('#inventario'); pg.wait_for_selector('#panel.ver .inventarioV', timeout=4000)
    assert not pg.errores, pg.errores
    c.close()


def p_proporciones(b, url):
    """Los dibujos conservan la proporción y los saldos largos caben en cada modo."""
    c, pg = abrir(b, url)
    a_unir(pg, 17)
    pg.evaluate(CAFE_LLENO)
    pg.evaluate("() => { S.energia=1234; S.monedas=123456; S.diamantes=67890; S.feliz=Date.now()+600000; }")
    for w,h in [(320,568), (360,800), (390,844), (810,1080)]:
        pg.set_viewport_size(dict(width=w, height=h))
        for cafe in [False, True]:
            pg.evaluate(CERRAR)
            pg.evaluate("""cafe => { $('app').classList.toggle('cafe',cafe); dibujar();
              if (cafe) { dibujarCafe(); OBRA.pedir(); } }""", cafe)
            pg.wait_for_timeout(350)
            errores = pg.evaluate("""() => {
              const fallos = [], rect = el => el.getBoundingClientRect();
              const botones = enCafe() ? ['batidorBtn'] : ['inventario','modoBtn'];
              for (const id of ['avatar','icoEnergia','icoMoneda','icoDiamante',...botones]) {
                const e = $(id);
                if (!e.offsetWidth || Math.abs(e.offsetWidth-e.offsetHeight)>1) fallos.push([id,e.offsetWidth,e.offsetHeight]);
              }
              for (const p of document.querySelectorAll('#barra .pill')) {
                const r = rect(p);
                if (rect(p.firstElementChild).left<r.left+1 || rect(p.lastElementChild).right>r.right-1) fallos.push(p.textContent);
              }
              if (!enCafe()) {
                const t = rect($('felizT'));
                if (t.width && t.right+4>rect($('estrellasBtn')).left) fallos.push('hora feliz');
              } else {
                const r = rect($('cajaCafe')), a = rect($('app'));
                if (r.width && (r.left<a.left || r.right>a.right || r.top<a.top || r.bottom>a.bottom)) fallos.push('caja cortada');
              }
              return fallos;
            }""")
            assert not errores, (w,h,cafe,errores)
    assert not pg.errores, pg.errores
    c.close()


def p_perfil(b, url):
    """Perfil sin deslizar la ventana y del mismo alto en Foto y en Marco. Ajustes aparte con su ventana de sesión.
    En el tablero: las tarjetas de eventos no tapan al primer cliente (con y sin regalos) y no quedan adornos viejos."""
    for aparato in (dict(TELEFONO, viewport={'width': 390, 'height': 664}), IPAD):
        c, pg = abrir(b, url, aparato)
        pg.evaluate(CERRAR); pg.evaluate("$('app').classList.remove('cafe'); dibujar()")
        for regalos in ([], [{'t': 'esp', 'id': 'cofre_1'}]):
            pg.evaluate("r => { S.regalos = r; S.monedas = 0; dibujar(); }", regalos); pg.wait_for_timeout(300)
            r = pg.evaluate("() => [$('eventos').getBoundingClientRect().right, document.querySelector('#clientes .cliente').getBoundingClientRect().left]")
            assert r[0] <= r[1], f'las tarjetas tapan al primer cliente (tarjetas hasta {r[0]}, cliente desde {r[1]})'
        assert not pg.evaluate("!!document.getElementById('deco')"), 'quedan adornos viejos en el tablero'
        assert pg.evaluate("""() => {
          const aro = $('avatar').getBoundingClientRect(), foto = $('avatar').querySelector('.pic').getBoundingClientRect();
          return aro.width > 0 && Math.abs(aro.width - aro.height) < .1 && Math.abs(foto.width - foto.height) < .1
            && Math.abs(aro.left + aro.right - foto.left - foto.right) < 1 && Math.abs(aro.top + aro.bottom - foto.top - foto.bottom) < 1;
        }"""), 'el marco del perfil debe ser redondo y la foto debe quedar centrada'
        assert not pg.is_visible('#ajustesBtn'), 'Ajustes debe aparecer solo en la cafetería'
        assert pg.evaluate("getComputedStyle($('tienda')).backgroundImage === 'none' && !!$('tienda').querySelector('img')")
        pg.screenshot(path=str(CAPTURAS / f'unir_{aparato["viewport"]["width"]}.png'), scale='css')
        pg.evaluate("borrador = null; abrirPerfil()"); pg.wait_for_timeout(300)
        r = pg.evaluate("""() => { const p = $('panel'), alto = () => p.querySelector('.caja').offsetHeight, foto = alto(); borrador.tab = 'marco'; abrirPerfil(); const marco = alto(); borrador.tab = 'avatar'; abrirPerfil();
          const fila = [...p.querySelectorAll('.avs button')];   // offset…: la ventana todavía entra con rebote
          return { sobra: p.scrollHeight - p.clientHeight, igual: foto === marco, fila: fila.length === ELENCO.length && new Set(fila.map(x => x.offsetTop)).size <= 3 && fila.every(x => x.offsetWidth >= 44 && Math.abs(x.offsetWidth - x.offsetHeight) <= 1),
            viejos: !!p.querySelector('[data-p=copiarP],[data-p=pegarP],.falta'), aros: p.querySelectorAll('.foto .fotoM').length === 1 && !p.querySelector('.foto .pz'), sesion: !!p.querySelector('[data-p=sesion]') } }""")
        pg.wait_for_timeout(700); pg.screenshot(path=str(CAPTURAS / f'perfil_{aparato["viewport"]["width"]}.png'), scale='css')
        assert r['sobra'] <= 4, f'hay que deslizar el perfil ({r["sobra"]} px de más)'
        assert r['igual'], 'la ventana cambia de alto entre Foto y Marco'
        assert r['fila'], 'las fotos no van en 2 o 3 filas, cuadradas y cómodas de tocar (v3.73)'
        assert not r['viejos'], 'quedan copiar/pegar partida o el texto de «te faltan»'
        assert r['aros'], 'la foto grande lleva un marco cuadrado además de su aro (v3.90, el dueño: «o uno o el otro»)'
        assert not r['sesion'] and not pg.locator('.perfilV [data-p=borrar],.perfilV .ajOpcion').count()
        pg.evaluate(CERRAR); pg.click('#modoBtn'); pg.wait_for_function("enCafe() && !cambiando")
        pg.click('#ajustesBtn', timeout=4000); pg.wait_for_timeout(700)
        pg.screenshot(path=str(CAPTURAS / f'ajustes_{aparato["viewport"]["width"]}.png'), scale='css')
        assert pg.evaluate("$('panel').scrollHeight <= $('panel').clientHeight + 1") and pg.locator('.ajustesV [data-p=sesion]').count()
        for clave in ('sonido', 'musica', 'vibrar'):
            opcion = pg.locator(f'.ajustesV [data-p={clave}]')
            antes = opcion.get_attribute('aria-pressed')
            opcion.click(); assert opcion.get_attribute('aria-pressed') != antes
            opcion.click(); assert opcion.get_attribute('aria-pressed') == antes
        pg.click('[data-p=borrar]'); pg.click('.deCeroV [data-p=ajustes]')
        pg.click('[data-p=sesion]'); pg.wait_for_timeout(200)
        assert pg.evaluate("!!document.querySelector('#panel.ver .sesionV #nubeCorreo')"), 'no abrió la ventana de sesión'
        pg.click('.sesionV .cerrar'); pg.wait_for_timeout(200)
        assert pg.evaluate("!!document.querySelector('#panel.ver .ajustesV')"), 'la ✕ de la sesión no volvió a Ajustes'
        assert not pg.errores, pg.errores
        c.close()


def p_encargado(b, url):
    """La encargada (v3.01): la de la foto del perfil atiende el mostrador y no llega como cliente; si no es Majo, Majo llega como clienta.
    Majo clienta no sale en la lista de fotos."""
    c, pg = abrir(b, url, TELEFONO)
    cosas = [{'n': 1, 'id': 'mostrador', 'u': 11, 'v': 19, 'g': 0, 'e': 0}]
    pg.evaluate("o => { const E = obraNueva(); E.cosas = o; E.sig = 9; E.intro = 1; S.obra = E; guardar(); }", cosas)
    pg.evaluate(CERRAR)
    majo, mariela = pg.evaluate("[CLIENTES.findIndex(c => c.id === 'majo'), CLIENTES.findIndex(c => c.id === 'mariela')]")
    assert majo >= 0 and not pg.evaluate("AVATARES.some(a => a.id === 'majo')"), 'Majo clienta falta o sale en las fotos'
    llegan = "() => { const r = new Set(); for (let i = 0; i < 400; i++) r.add(quienLlega()); return [...r]; }"
    assert pg.evaluate("() => OBRA.prueba.atiende()") == 'jugadora'
    assert majo not in pg.evaluate(llegan), 'Majo llega como clienta siendo la encargada'
    # v3.63: en las fotos solo están los del elenco (Majo, Christian, Mary, Mayer, Odilio y Heriberto de v3.64, Laura de v3.67; Fiorella, Yaneth, Gabriella y Sasha de v3.73)
    mary, av_mary = pg.evaluate("[CLIENTES.findIndex(c => c.id === 'mary'), AVATARES.findIndex(a => a.id === 'mary')]")
    pg.evaluate("q => { S.pedidos[0].q = q; dibujar(); }", mary)
    pg.evaluate("borrador = null; abrirPerfil()"); pg.wait_for_timeout(200)
    orden = pg.evaluate("[...document.querySelectorAll('#panel .avs button')].map(b => AVATARES[+b.dataset.av].id)")
    assert orden == ['jugadora', 'christian', 'mary', 'mayer', 'odilio', 'heriberto', 'laura', 'fiorella', 'yaneth', 'gabriella', 'sasha', 'cano', 'erito', 'jose', 'mayi'], orden
    # Mary está en la fila y se elige su foto: atiende ella, su pedido se lo queda otro y ya no llega
    pg.click(f'#panel [data-av="{av_mary}"]'); pg.click('#panel [data-p=guardar]'); pg.wait_for_timeout(300)
    r = pg.evaluate("q => ({ av: S.perfil.avatar, enFila: S.pedidos.some(p => p && p.q === q), atiende: OBRA.prueba.atiende() })", mary)
    assert r == {'av': av_mary, 'enFila': False, 'atiende': 'mary'}, r
    llega, fila = pg.evaluate(llegan), pg.evaluate("S.pedidos.filter(Boolean).map(p => p.q)")
    # el pedido de Mary pasa a otro al azar: si le tocó a Majo, ella ya está en la fila (y por eso no «llega»)
    assert mary not in llega and (majo in llega or majo in fila), f'llegan {llega}, fila {fila}'
    # Una partida de antes con la foto de alguien que ya no está (Mariela, v3.63): se ve y atiende Majo
    pg.evaluate("q => { S.perfil.avatar = q; soltarEncargado(); }", mariela + 1)
    assert pg.evaluate("() => OBRA.prueba.atiende()") == 'jugadora'
    # Majo clienta espera de pie frente al mostrador (atiende Christian)
    pg.evaluate("() => { S.perfil.avatar = AVATARES.findIndex(a => a.id === 'christian'); soltarEncargado(); }")
    pg.evaluate("q => { S.pedidos[0].q = q; $('app').classList.add('cafe'); OBRA.centrar(); }", majo); pg.wait_for_timeout(800)
    assert 'majo' in pg.evaluate("() => OBRA.prueba.quienEsta().pie.map(([s]) => s.id)"), 'Majo clienta no está frente al mostrador'
    pg.screenshot(path=str(CAPTURAS / 'encargado.png'))
    # v3.09: Christian se sienta también de espaldas, sin silla espera de pie y, si es la foto del perfil, atiende (v3.98: en el mundo, en 3D; ver p_majo)
    r = pg.evaluate("""() => { const q = CLIENTES.findIndex(c => c.id === 'christian'), r = {};
        S.perfil.avatar = 0; S.pedidos[0].q = q;
        const E = JSON.parse(JSON.stringify(S.obra)); E.cosas = [{ n: 1, id: 'mostrador', u: 11, v: 19, g: 0, e: 0 },
          { n: 2, id: 'mesa_cuadrada', u: 12, v: 20, g: 0, e: 0 }, { n: 3, id: 'silla', u: 12, v: 21, g: 2, e: 0 }]; E.sig = 4; S.obra = E;
        const e = OBRA.prueba.quienEsta(); r.silla = e.sillas.get(3) > 0;
        E.cosas = E.cosas.slice(0, 1); S.obra = JSON.parse(JSON.stringify(E)); r.pie = OBRA.prueba.quienEsta().pie.map(([s]) => s.id).includes('christian');
        S.perfil.avatar = AVATARES.findIndex(a => a.id === 'christian'); r.atiende = OBRA.prueba.atiende();
        r.dibujos = DIBUJOS.christian && en3D('christian'); return r; }""")
    assert r == {'silla': True, 'pie': True, 'atiende': 'christian', 'dibujos': True}, r
    # v3.18: Mary igual que Christian (sus 4 dibujos, sin silla); v3.60: y Mayer, que además puede atender; v3.64: y Odilio y Heriberto; v3.67: y Laura; v3.73: y Fiorella, Yaneth, Gabriella y Sasha
    for quien in ('mary', 'mayer', 'odilio', 'heriberto', 'laura', 'fiorella', 'yaneth', 'gabriella', 'sasha', 'cano', 'erito', 'jose', 'mayi'):
      r = pg.evaluate("""quien => { const q = CLIENTES.findIndex(c => c.id === quien), r = {};
        S.perfil.avatar = 0; S.pedidos[0].q = q;
        const E = JSON.parse(JSON.stringify(S.obra)); E.cosas = [{ n: 1, id: 'mostrador', u: 11, v: 19, g: 0, e: 0 },
          { n: 2, id: 'mesa_cuadrada', u: 12, v: 20, g: 0, e: 0 }, { n: 3, id: 'silla', u: 12, v: 21, g: 2, e: 0 }]; E.sig = 4; S.obra = E;
        r.silla = OBRA.prueba.quienEsta().sillas.get(3) > 0;
        E.cosas = E.cosas.slice(0, 1); S.obra = JSON.parse(JSON.stringify(E)); r.pie = OBRA.prueba.quienEsta().pie.map(([s]) => s.id).includes(quien);
        S.pedidos[0].q = 0; S.perfil.avatar = AVATARES.findIndex(a => a.id === quien); r.atiende = OBRA.prueba.atiende();
        r.dibujos = [quien, 'cuerpo_' + quien, `cuerpo_${quien}_sentad${quien.endsWith('o') ? 'o' : 'a'}`, `cuerpo_${quien}_espalda`].every(id => DIBUJOS[id] || en3D(quien) && DIBUJOS[hojaPaso(quien)]); return r; }""", quien)
      assert r == {'silla': True, 'pie': True, 'atiende': quien, 'dibujos': True}, r
    pg.wait_for_timeout(600)
    assert not pg.errores, pg.errores
    assert not pg.malas, pg.malas
    c.close()


def p_caras(b, url):
    """v3.64 (el dueño: «que se vean los rostros»): con cuatro en una mesa o la fila frente al mostrador, de lejos y de cerca, ninguna burbuja
    tapa una cara ni se monta sobre otra; y los clientes se sientan primero donde se les ve la cara."""
    mesa = [['mesa', 12, 19, 0], ['silla', 12, 20, 2], ['silla', 13, 19, 3], ['silla', 12, 18, 0], ['silla', 11, 19, 1]]
    barra = [['mostrador', 11, 18, 0], ['mostrador', 13, 18, 0]]
    for aparato in (TELEFONO, IPAD):
        c, pg = abrir(b, url, aparato); pg.evaluate(CERRAR)
        for cosas, n in ((mesa, 4), (mesa, 2), (barra, 5)):
            pg.evaluate("""([cosas, n]) => { guardar = () => {}; vivo().camino = 3; AFUERA.gente.max = 0; const E = obraNueva(); E.intro = 1; for (const [id, u, v, g] of cosas) E.cosas.push({ n: E.sig++, id, u, v, g, e: 0 });
                S.obra = E; S.perfil.avatar = 0; S.pedidos = ['heriberto', 'christian', 'mary', 'mayer', 'odilio'].slice(0, n).map((id, k) => ({ items: [{ c: 'cafe', l: 5 }, { c: 'pan', l: 5 }, { c: 'cafe', l: 7 }].slice(0, 2 + k % 2), monedas: 5, xp: 1, q: CLIENTES.findIndex(x => x.id === id) }));
                $('app').classList.add('cafe'); dibujar(); OBRA.centrar(); }""", [cosas, n])
            pg.wait_for_function("n => document.querySelectorAll('#pedidosCafe .toqueCliente').length === n", arg=n, timeout=10000)
            assert pg.locator('#pedidosCafe .obj, .toqueCliente .globo').count() == 0
            for zoom in (0, 3, -6):
                pg.evaluate("z => { const t = document.querySelector('#cafe canvas'), [x, y] = OBRA.prueba.casillaEn(12, 19); for (let i = 0; i < Math.abs(z); i++) t.dispatchEvent(new WheelEvent('wheel', { deltaY: z < 0 ? 200 : -200, clientX: x, clientY: y, bubbles: true, cancelable: true })); }", zoom)
                pg.wait_for_timeout(700)
                r = pg.evaluate("""() => { const { aPantalla, quienEsta } = OBRA.prueba, zb = +$('pedidosCafe').style.getPropertyValue('--zb');
                    const g = [...document.querySelectorAll('#pedidosCafe .pedidoCafe:not(.camino,.diceA)')].map(b => { const x = parseFloat(b.style.left), y = parseFloat(b.style.top), w = b.offsetWidth * zb, h = b.offsetHeight * zb; return [x - w / 2, y - h, x + w / 2, y]; });
                    const caras = quienEsta(Date.now()).caras.filter(c => c.ve).map(c => { const [x, y0] = aPantalla(c.u, c.v, c.h), y1 = aPantalla(c.u, c.v, c.cuello)[1], m = (y1 - y0) * .45; return [x - m, y0, x + m, y1]; });
                    const toca = (a, b) => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1])) / Math.min((a[2] - a[0]) * (a[3] - a[1]), (b[2] - b[0]) * (b[3] - b[1]));
                    return { ven: caras.length, cara: Math.max(0, ...g.flatMap(x => caras.map(y => toca(x, y)))), entre: Math.max(0, ...g.flatMap((x, i) => g.slice(i + 1).map(y => toca(x, y)))) }; }""")
                assert r['cara'] < .2 and r['entre'] < .15, f'{aparato["viewport"]["width"]} px, {n} clientes, zoom {zoom}: una burbuja tapa una cara o a otra burbuja {r}'
                if n == 2: assert r['ven'] >= 2, f'se sentaron de espaldas habiendo sillas de frente: {r}'
            if n == 4: pg.screenshot(path=str(CAPTURAS / f'caras_{aparato["viewport"]["width"]}.png'))
        assert not pg.errores, pg.errores
        c.close()


def p_elenco(b, url):
    """Solo Majo, Christian, Mary, Mayer, Odilio, Heriberto, Laura, Fiorella, Yaneth, Gabriella y Sasha (v3.63, v3.64, v3.67 y v3.73, pedido del dueño): en la fila están los que no atienden, con su foto viva, y la misma persona nunca
    queda al lado de sí misma. Una partida de antes con los que salieron cambia sola de cliente sin perder pedidos ni cromos."""
    c, pg = abrir(b, url, TELEFONO)
    a_unir(pg, 20)
    r = pg.evaluate("""() => {
        const elenco = new Set(['majo', 'christian', 'mary', 'mayer', 'odilio', 'heriberto', 'laura', 'fiorella', 'yaneth', 'gabriella', 'sasha', 'cano', 'erito', 'jose', 'mayi']), id = q => CLIENTES[q].id, r = {};
        r.todos = ELENCO.every(x => DIBUJOS[x] && fotoViva(x)) && TAREAS.every(t => elenco.has(t.quien));
        // una partida de antes: 5 pedidos de gente que ya no está
        S.pedidos = [0, 1, 2, 5, 12].map(q => ({ items: [{ c: 'cafe', l: 14 }], monedas: 77, xp: 1, q })); llenarPedidos(); dibujar();
        r.antes = S.pedidos.length === 5 && S.pedidos.every(p => p.monedas === 77 && elenco.has(id(p.q)) && id(p.q) !== 'majo');
        r.distintos = new Set(S.pedidos.map(p => p.q)).size;
        const fila = () => [...document.querySelectorAll('#clientes .cliente')].sort((a, b) => a.style.order - b.style.order).map(e => e.querySelector('.cara').title);
        r.juntos = 0; for (let n = 0; n < 300; n++) { const k = azar(0, 4); S.pedidos[k] = null; S.pedidos[k] = nuevoPedido(); if (n % 3) S.b[20 + n % 9] = { t: 'obj', ...S.pedidos[azar(0, 4)].items[0] };
          dibujar(); const f = fila(); if (f.some((x, i) => i && x === f[i - 1])) r.juntos++; }
        r.vivas = [...document.querySelectorAll('#clientes .cara img')].every(i => /(christian|mary|mayer|odilio|heriberto|laura|fiorella|yaneth|gabriella|sasha|cano|erito|jose|mayi)_anim/.test(i.src)) && /majo_anim/.test($('avatar').querySelector('img').src);
        return r; }""")
    assert r == {'todos': True, 'antes': True, 'distintos': 5, 'juntos': 0, 'vivas': True}, r
    # v3.65 (el dueño: «si ya hay más personajes, se repitieron los clientes»): una fila guardada con repetidos se arregla al abrir sin perder
    # pedidos (con 4 y con 5 puestos), y al servir no llega nadie que ya esté esperando
    r = pg.evaluate("""() => { const q = id => CLIENTES.findIndex(c => c.id === id), nv = S.nivel, r = { fila: [], servir: 0 };
        for (const [nivel, ids] of [[8, ['mayer', 'mary', 'christian', 'mayer']], [20, ['mayer', 'mary', 'mayer', 'mary', 'christian']]]) {
          S.nivel = nivel; S.pedidos = ids.map((id, k) => ({ items: [{ c: 'cafe', l: 14 }], monedas: 70 + k, xp: 1, q: q(id) })); llenarPedidos();
          r.fila.push(new Set(S.pedidos.map(p => p.q)).size, S.pedidos.map(p => p.monedas - 70).join(''), S.pedidos[0].q === q('mayer')); }
        for (let n = 0; n < 300; n++) { const k = azar(0, 4); saliendo[k] = S.pedidos[k].q; S.pedidos[k] = null; S.pedidos[k] = nuevoPedido(); delete saliendo[k]; if (new Set(S.pedidos.map(p => p.q)).size < 5) r.servir++; }
        S.nivel = nv; llenarPedidos(); dibujar(); return r; }""")
    assert r == {'fila': [4, '0123', True, 5, '01234', True], 'servir': 0}, f'se repite un cliente en la fila: {r}'
    # En la cafetería cada persona está una sola vez, aunque tenga dos pedidos, con un pedido encima de cada una
    r = pg.evaluate("() => { const E = obraNueva(); E.cosas = [{ n: 1, id: 'mostrador', u: 11, v: 19, g: 0, e: 0 }, { n: 2, id: 'mostrador', u: 13, v: 19, g: 0, e: 0 }]; E.sig = 3; E.intro = 1; S.obra = E; const e = OBRA.prueba.quienEsta(), g = e.globos.map(x => CLIENTES[S.pedidos[x.k].q].id); return [g.length, new Set(g).size]; }")
    assert r == [5, 5], r
    c.close()
    # Con movimiento reducido van las fotos quietas
    c, pg = abrir(b, url, {**TELEFONO, 'reduced_motion': 'reduce'})
    a_unir(pg)
    assert pg.evaluate("() => ELENCO.every(id => !fotoViva(id)) && [...document.querySelectorAll('#clientes .cara img, #avatar img')].every(i => !i.src.includes('_anim'))"), 'con movimiento reducido se ve la foto viva'
    assert not pg.errores, pg.errores
    c.close()


def p_logros(b, url):
    """Logros: al cumplir uno baja el letrero y da diamantes una sola vez; las partidas de antes (formato 5) reciben de una vez lo que ya habían hecho."""
    c, pg = abrir(b, url, TELEFONO)
    pg.evaluate(CERRAR)
    r = pg.evaluate("() => { const d = S.diamantes; S.logros.pedidos = 0; S.logros.hechos.pedidos = 0; sumarLogro('pedidos'); sumarLogro('pedidos');"
                    " return { d: S.diamantes - d, hechos: S.logros.hechos.pedidos, letrero: !!document.querySelector('.logro'), guardado: JSON.parse(localStorage.getItem(GUARDADO)).logros.hechos.pedidos }; }")
    assert r == {'d': pg.evaluate('LOGRO_DIAMANTES[0]'), 'hechos': 1, 'letrero': True, 'guardado': 1}, r
    assert pg.evaluate("() => S.logros.dias >= 1 && S.logros.hechos.dias >= 1"), 'el día de hoy cuenta'
    # v3.87: el letrero nunca tapa una ventana: si se abre una, queda detrás de ella (la ✕ se puede tocar); con una abierta espera y sale al cerrarla
    equis = "() => { const r = $('panel').querySelector('.cerrar').getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2, l = document.querySelector('.logro'); l.style.pointerEvents = 'auto'; const e = document.elementsFromPoint(x, y); l.style.pointerEvents = ''; return e.findIndex(q => q.closest('.logro')) !== 0 && !!e[0].closest('#panel'); }"
    limpia = "() => { document.querySelectorAll('.logro').forEach(x => x.remove()); filaLogros.length = 0; }"
    pg.evaluate(limpia); pg.evaluate("() => letreroLogro('Entra a jugar 3 días', 3)"); pg.wait_for_timeout(700); pg.evaluate('abrirPerfil()'); pg.wait_for_timeout(400)
    assert pg.evaluate(equis), 'el letrero tapa la ventana que se abrió'
    pg.wait_for_timeout(2600); pg.evaluate(limpia); pg.evaluate("() => letreroLogro('Entra a jugar 3 días', 3)"); pg.wait_for_timeout(700)
    assert not pg.evaluate("!!document.querySelector('.logro')"), 'el letrero salió con una ventana abierta'
    pg.evaluate(CERRAR); pg.wait_for_function("() => !!document.querySelector('.logro')", timeout=3000)
    # Partida de antes: 6 muebles y 3 tareas → logros de muebles (1 y 5) y de tareas (1 y 3), con un solo letrero al abrir
    pg.evaluate("""() => { const g = JSON.parse(localStorage.getItem(GUARDADO)); g.formato = 5; delete g.logros; g.tarea = 3; g.diamantes = 0;
        g.obra.cosas = [0, 1, 2, 3, 4, 5].map(n => ({ n, id: 'arbusto', u: 9 + n, v: 22, g: 0, e: 0 })); localStorage.setItem(GUARDADO, JSON.stringify(g)); }""")
    pg.reload(); pg.wait_for_function('() => typeof S !== "undefined" && !document.getElementById("carga")', timeout=60000)
    pg.wait_for_timeout(1500)
    r = pg.evaluate("() => ({ f: S.formato, m: S.logros.hechos.muebles, t: S.logros.hechos.tareas, d: S.diamantes, txt: [...document.querySelectorAll('.logro')].map(x => x.textContent).join(' | ') })")
    assert r['f'] == pg.evaluate('FORMATO_PARTIDA') and r['m'] == 2 and r['t'] == 2 and r['d'] >= pg.evaluate('2 * (LOGRO_DIAMANTES[0] + LOGRO_DIAMANTES[1])'), r
    assert 'Ya cumpliste 4 logros' in r['txt'] or 'Entra a jugar' in r['txt'], r
    assert not pg.errores, pg.errores
    c.close()


def p_guia(b, url):
    """La primera vez (v3.67): abre en el tablero y Majo enseña jugando (unir, servir, sacar), sin el regalo del día ni las tarjetas en medio; después, los
    clase lleva a poner el primer mueble y los consejos, a volver. Todo con toques de verdad donde apunta la luz. Una partida de antes nunca la ve."""
    for aparato in (TELEFONO, IPAD):
        c, pg = abrir(b, url, aparato, guia=True)
        en = lambda: pg.evaluate("() => S.tuto >= 0 ? S.tuto : pasoL ? pasoL.id.split(':')[1] : consejo ? consejo.id : ''")
        # el centro de lo que señala (con una ventana puesta o un movimiento a medias, espera)
        def senal(n=0):
            pg.wait_for_function("() => $('luzG').classList.contains('ver')", timeout=6000); pg.wait_for_timeout(700)
            for _ in range(12):   # la luz llega deslizándose: con la PC cargada tarda más (v3.79)
                p = pg.evaluate("n => { const g = pasoGuia(), r = senalados(g)[n].getBoundingClientRect(), l = $('luzG').getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2; return { x, y, dentro: x > l.left && x < l.right && y > l.top && y < l.bottom }; }", n)
                if p['dentro']: break
                pg.wait_for_timeout(250)
            return p
        def toca(n=0):
            p = senal(n); assert p['dentro'], (en(), p); pg.mouse.click(p['x'], p['y'])
        assert en() == 0 and not pg.evaluate("enCafe() || $('panel').classList.contains('ver')"), 'la guía no abre en el tablero'
        pg.click('#guia .ok'); assert en() == 1
        a, d = senal(0), senal(1); assert a['dentro'] and d['dentro'], (a, d)
        assert pg.evaluate("$('manoG').querySelector('svg') && $('manoG').classList.contains('ver')"), 'no se ve la manita'
        pg.mouse.move(a['x'], a['y']); pg.mouse.down(); pg.mouse.move(d['x'], d['y'], steps=8); pg.mouse.up()
        assert en() == 2, en()
        toca(); pg.wait_for_timeout(200); assert en() == 3, en()
        pg.wait_for_timeout(400); pg.click('#guia .ok'); assert en() == 4, en()   # v3.96: para qué son las monedas y las estrellas
        for _ in range(4): toca()
        assert en() == 5 and pg.evaluate('S.energia') == 96, en()
        # Majo no tapa lo que señala
        r = pg.evaluate("() => { const g = $('guia').getBoundingClientRect(), l = $('luzG').getBoundingClientRect(); return g.top > l.bottom || g.bottom < l.top; }"); assert r, 'el globito tapa lo que señala'
        pg.evaluate('() => { window.regaloDia = revisarRacha; revisarRacha = () => {}; }')   # el regalo del día llega a los 9 s: aquí se guarda para el final, que no caiga en medio
        m = pg.evaluate('S.monedas'); pg.click('#guia .ok'); pg.wait_for_timeout(400)
        assert pg.evaluate('[S.tuto, S.monedas]') == [-1, m + 80] and not pg.evaluate("document.body.classList.contains('conGuia')")
        # la clase (v3.96): la libreta, el mostrador, la caja y cobrar; después los consejos, hasta volver al tablero
        ya = lambda paso: pg.wait_for_function("p => S.tuto < 0 && (pasoL ? pasoL.id.split(':')[1] : consejo && consejo.id) === p", arg=paso, timeout=9000)
        ya('libreta'); toca(); pg.wait_for_timeout(500); pg.click('#panel .hacer')
        ya('carta'); toca(); ya('arrastra'); pg.wait_for_timeout(700)
        (x, y), (u, v) = pg.evaluate("senalados(pasoL).map(e => e.getBoundingClientRect()).map(r => [r.left + r.width / 2, r.top + r.height / 2])")
        pg.mouse.move(x, y); pg.mouse.down(); pg.mouse.move(u, v, steps=8); pg.mouse.up()
        ya('poner'); toca(); ya('carta'); toca(); ya('encima'); toca()
        ya('cobrar'); toca(); pg.wait_for_timeout(500); pg.click('#panel .hacer')
        ya('vista'); pg.wait_for_timeout(500); pg.click('#guia .ok'); ya('listo'); toca(); ya('camino')
        for k in range(3): pg.click('[data-k=camino]', force=True); pg.wait_for_function('n => S.vivo.camino === n', arg=k + 1); pg.wait_for_timeout(900)   # tres toques: el caminito
        ya('volver'); toca()
        pg.wait_for_function('() => !enCafe() && !cambiando', timeout=6000)
        assert pg.evaluate("[S.tarea, OBRA.cuanto('caja'), S.consejos.slice(0, 2), S.clases]") == [1, 1, ['camino', 'volver'], {'sabe': {'muebles': 1, 'vista': 1}, 'no': 0}], pg.evaluate('[S.consejos, S.clases]')
        # Al simular que ya vio todos los consejos salvo regalos, quitar también el de tienda si el reloj ya lo abrió.
        # Tocar el de regalos lo esconde un rato, no para siempre.
        r = pg.evaluate("() => { S.clases.no = 3; leccion = null; consejo = null; S.consejos = CONSEJOS.map(x => x.id).filter(x => x !== 'regalos'); S.regalos = [{ t: 'esp', id: 'cofre_1' }]; dibujar(); vidaGuia(); const a = consejo && consejo.id; $('guia').querySelector('.gGlobo').click(); vidaGuia(); const b = consejo; conCalma.regalos = 1; vidaGuia(); const d = consejo && consejo.id; $('regalos').click(); return [a, b, d, S.consejos.includes('regalos')]; }")
        assert r == ['regalos', None, 'regalos', True], (r, pg.evaluate("[S.clases, leccion, pasoL && pasoL.id, consejo && consejo.id, $('panel').className, $('premio').className, enCuento(), !!cambiando, S.regalos.length, S.b.filter(o => !o).length, $('regalos').offsetWidth, enCafe()]"))
        # el regalo del día esperó a que terminara
        pg.evaluate("() => { S.consejos = CONSEJOS.map(x => x.id); consejo = null; dibujarGuia(); regaloDia(); }"); assert pg.evaluate("$('panel').querySelector('.regaloV') !== null"), 'no llegó el regalo del día'
        assert not pg.errores, pg.errores
        c.close()
    # «Ya sé jugar»: da las monedas y no enseña a unir ni da consejos (las clases de construir sí: en otros juegos no es igual). Una partida de antes no tiene guía ni consejos
    c, pg = abrir(b, url, TELEFONO, guia=True)
    pg.click('#guia .gSaltar'); pg.wait_for_timeout(700)
    assert pg.evaluate("[S.tuto, S.monedas, !!S.consejos, pasoL && pasoL.id]") == [-1, 80, False, 'muebles:libreta:']
    assert pg.evaluate("() => { const g = JSON.parse(JSON.stringify(S)); g.tuto = -1; const a = leerPartida(JSON.stringify(g)); return [a.tuto, a.consejos === undefined]; }") == [-1, True]
    assert not pg.errores, pg.errores
    c.close()


def p_clases(b, url):
    """Las clases de construir (v3.96): un robot que solo hace lo que señala Majo arma la cafetería. Salen cuando la tarea pide algo que nunca ha hecho (no a quien ya lo hizo),
    «Ahora no» las esconde y a la tercera ya no salen solas, y el botón «?» enseña lo que ella escoja. Con toques de verdad."""
    PON = """([tarea, mon, mas]) => { guardar = () => {}; S.tuto = -1; S.consejos = CONSEJOS.map(x => x.id); S.clases = undefined; leccion = null; leccionNo = false; S.tarea = tarea; S.monedas = mon; S.nivel = 5; S.xp = 0; const E = obraNueva(); E.intro = 1;
        E.cosas = [['mostrador', 11, 19], ['caja', 11, 19], ['cafetera', 12, 19]].map(([id, u, v], k) => ({ n: k + 1, id, u, v, g: 0, e: 0, p: MUEBLES[id].precio })); E.sig = 9; mas && eval('(' + mas + ')')(E); S.obra = E; vivo().camino = 3; sumarXP = () => {}; letreroLogro = () => {}; $('app').classList.add('cafe'); dibujarCafe(); OBRA.centrar(); }"""
    MIRA = """() => ({ id: pasoL && pasoL.id.split(':').slice(0, 2).join(':'), ok: !!(pasoL && pasoL.ok), panel: $('panel').classList.contains('ver'), pts: pasoL ? senalados(pasoL).map(e => e.getBoundingClientRect()).map(r => [r.left + r.width / 2, r.top + r.height / 2]) : [] })"""
    def sigue(pg, hasta, max=45):   # hace lo que señala la guía hasta que se cumpla
        pasos = []
        for _ in range(max):
            pg.wait_for_timeout(550); e = pg.evaluate(MIRA)
            if pg.evaluate(hasta): return pasos
            if e['panel']: pg.click('#panel .hacer'); continue
            if not e['id']: continue
            pasos.append(e['id'])
            # Majo no tapa lo que señala
            if e['pts']: assert pg.evaluate("ps => { const g = $('guia').querySelector('.gGlobo').getBoundingClientRect(); return ps.every(([x, y]) => x < g.left || x > g.right || y < g.top || y > g.bottom); }", e['pts']), ('el globito tapa', e)
            if e['ok']: pg.click('#guia .ok')
            elif len(e['pts']) == 2: (x, y), (u, v) = e['pts']; pg.mouse.move(x, y); pg.mouse.down(); pg.mouse.move(u, v, steps=10); pg.mouse.up()
            elif e['pts']: pg.mouse.click(*e['pts'][0])
        raise AssertionError(('la guía no llegó', hasta, pasos[-12:]))
    c, pg = abrir(b, url, TELEFONO, guia=True)
    for tarea, mon, mas, hasta, pide in (
            (2, 200, None, 'S.tarea === 3 && !enObra()', ['mesas:mover', 'mesas:silla', 'mesas:cobrar', 'mesas:vista']),
            (4, 60, None, 'S.tarea === 5 && !enObra()', ['pintar:construir', 'pintar:pinta']),
            (6, 400, None, 'S.tarea === 7 && !enObra()', ['luces:noche']),
            (9, 400, "E => { E.parcelas.push('2,2'); E.compras = 1; }", 'S.tarea === 10 && !enObra()', ['piso:ponPiso', 'piso:cierra']),
            (3, 300, "E => { for (const k in E.paredes) if (k.endsWith(',22,a') || k.startsWith('15,')) delete E.paredes[k]; }", 'OBRA.clase.cerrado()', ['paredes:construir', 'paredes:cierra'])):
        pg.evaluate(PON, [tarea, mon, mas]); pasos = sigue(pg, hasta)
        assert all(x in pasos for x in pide), (tarea, pasos)
    # a quien ya puso mesas no le sale; «Ahora no» la esconde, y a la tercera ya no sale sola
    pg.evaluate("() => { OBRA.salir(); }"); pg.evaluate(PON, [2, 200, "E => { E.cosas.push({ n: 20, id: 'mesa', u: 13, v: 20, g: 0, e: 0, p: 30 }, { n: 21, id: 'silla', u: 12, v: 20, g: 1, e: 0, p: 15 }); }"])
    assert pg.evaluate('() => { vidaGuia(); return leccion; }') is None, 'le salió a quien ya sabe'
    pg.evaluate(PON, [2, 200, None]); pg.wait_for_function("() => pasoL && pasoL.id === 'mesas:construir:'"); pg.wait_for_timeout(500); pg.click('#guia .gNo'); pg.wait_for_timeout(600)
    r = pg.evaluate("() => { const a = [leccion, S.clases.no]; leccionNo = false; S.clases.no = 3; vidaGuia(); return [...a, leccion]; }"); assert r == [None, 1, None], r
    # el botón «?»: los ocho temas, sin nada cortado, y la clase que escoja
    for aparato in (TELEFONO, dict(TELEFONO, viewport={'width': 320, 'height': 568}), IPAD):
        if aparato is not TELEFONO: c.close(); c, pg = abrir(b, url, aparato, guia=True); pg.evaluate(PON, [3, 900, None]); pg.evaluate('S.clases = { sabe: {}, no: 3 }')
        pg.evaluate("OBRA.entrar('mirar')"); pg.wait_for_timeout(400); pg.click('#comoBtn'); pg.wait_for_timeout(700)
        r = pg.evaluate("() => { const k = $('panel').querySelector('.caja').getBoundingClientRect(), bs = [...document.querySelectorAll('[data-clase]')]; const t = document.createRange(); t.selectNodeContents($('panel').querySelector('h2')); return [t.getClientRects().length === 1 && bs.length, bs.every(b => { const t = b.querySelector('b'); return t.scrollWidth <= t.clientWidth + 1 && b.getBoundingClientRect().bottom < k.bottom; }), $('panel').scrollHeight <= $('panel').clientHeight + 1]; }")
        assert r == [8, True, True], (aparato['viewport'], r)
        pg.click('[data-clase="puertas"]'); pasos = sigue(pg, "!leccion"); assert pasos[-1] == 'puertas:sabe' and 'puertas:llevaPuerta' in pasos, pasos
        pg.click('#comoBtn'); pg.wait_for_timeout(400); pg.click('[data-clase="mover"]'); pasos = sigue(pg, "!leccion"); assert pasos[-1] == 'mover:sabe', pasos
    assert not pg.errores, pg.errores
    c.close()


def p_ya_casi(b, url):
    """Ganchos (v3.67): la barra de abajo dice lo que está por cumplirse y al tocarla abre lo suyo; lo que le falta a un pedido se puede tener ya con
    diamantes (con un segundo toque); sin energía, la ventana dice qué hacer mientras."""
    c, pg = abrir(b, url, TELEFONO)
    a_unir(pg, 17)
    r = pg.evaluate("""() => { S.sel = -1; S.diamantes = 20; S.xp = xpNecesaria() - 5; dibujar(); const a = yaCasi(); const t = $('info').innerText;
        S.xp = 0; S.res.n = 0; S.monedas = 0; S.metas.lista.forEach(m => m.n = 0); S.pedidos.forEach(p => { if (p) p.items = [{ c: 'cafe', l: 12 }]; });
        S.pedidos[0].items = [{ c: 'cafe', l: 9 }, { c: 'pan', l: 6 }]; S.b = S.b.map(o => o && o.t === 'gen' ? o : null); S.b[0] = { t: 'obj', c: 'cafe', l: 9 }; dibujar();
        const d = yaCasi(); S.b[0] = null; dibujar(); const nada = [yaCasi() === undefined, $('info').innerText.includes('Toca un objeto para ver más información')]; S.b[0] = { t: 'obj', c: 'cafe', l: 9 }; dibujar();
        return [a.abre, t.includes('¡Ya casi!'), d.abre, ...nada]; }""")
    assert r == ['nivel', True, 'pan_6', True, True], r
    pg.click('#info .yaCasi'); pg.wait_for_timeout(500)
    precio = pg.evaluate('PRECIO_YA(6)')
    pg.click('#panel [data-ya]'); assert pg.evaluate('S.diamantes') == 20, 'gastó con un solo toque'
    pg.click('#panel [data-ya]'); pg.wait_for_timeout(900)
    r = pg.evaluate("[S.diamantes, S.b.filter(o => o && o.c === 'pan' && o.l === 6).length, $('panel').classList.contains('ver'), !!document.querySelector('#clientes .servir')]")
    assert r == [20 - precio, 1, False, True], r
    # sin diamantes, lleva a la tienda; con el tablero lleno, va a la caja de regalos; tocando lo que ya está, no se ofrece
    r = pg.evaluate("""() => { const n = S.regalos.length; S.diamantes = 99; S.b = S.b.map(o => o || { t: 'obj', c: 'cafe', l: 1 }); abrirCadena('pan', 5, true); let b = document.querySelector('[data-ya]'); b.click(); b.click();
        const caja = S.regalos.length - n; S.diamantes = 0; abrirCadena('pan', 5, true); document.querySelector('[data-ya]').click(); const tienda = !!document.querySelector('#panel [data-tt]');
        abrirCadena('pan', 5); return [caja, tienda, document.querySelector('[data-ya]') === null]; }""")
    assert r == [1, True, True], r
    # sin energía: lo que se puede hacer mientras, y lleva ahí
    pg.evaluate("() => { $('panel').classList.remove('ver'); S.energia = 0; const T = temporadaDe; temporadaDe = () => T(new Date(2026, 11, 20)); revisarCartas(); S.album.sobres = 2; S.monedas = 5000; abrirSinEnergia(); }"); pg.wait_for_timeout(400)
    assert pg.evaluate("[...document.querySelectorAll('[data-mientras]')].map(x => x.dataset.mientras)") == ['sobre', 'tarea', 'cafe']
    assert pg.evaluate("$('panel').scrollHeight <= $('panel').clientHeight"), 'la ventana no cabe'
    pg.click('[data-mientras=cafe]'); pg.wait_for_function('() => enCafe() && !cambiando', timeout=5000)
    assert not pg.errores, pg.errores
    c.close()


def p_avisos(b, url):
    """Avisos (v3.29, Majo: «feos esos carteles de más 25»): letrero de madera con título y renglones chiquitos; los premios de las metas
    y la tienda vuelan a su contador en vez del aviso «+25»; el servido da las gracias en su globito; al abrir con la partida traída
    de la nube ya no sale nada (v3.29: el letrerito de arriba; antes, un aviso con la nube ☁️ que parecía el clima). Al entrar a la
    cuenta sí baja el letrerito con la foto."""
    c, pg = abrir(b, url, TELEFONO)
    a_unir(pg)
    r = pg.evaluate("""() => { aviso('Hola<br>uno<br>dos'); const a = $('aviso');
        return [a.querySelector('b').textContent, a.querySelector('small').innerHTML, getComputedStyle(a.querySelector('.avT')).borderImageSource.includes('aviso_marco'), a.classList.contains('ver')]; }""")
    assert r == ['Hola', 'uno<br>dos', True, True], r
    pg.wait_for_timeout(1900)
    assert not pg.evaluate("$('aviso').classList.contains('ver')"), 'el aviso no se va'
    # v3.62: un premio sale dibujado, cada cosa con su nombre debajo (nunca encima); lo que ya voló a su contador no se repite. Las flores no se rehacen
    r = pg.evaluate("""() => { const a = $('aviso'), f = a.querySelector('.avFlor'); avisoPremio('¡Premio!', { monedas: 5, id: 'cofre_dorado', sobre: 2 }, true);
        const c = [...a.querySelectorAll('.avCosas>span')]; return [a.classList.contains('premio'), c.map(x => x.lastElementChild.textContent), c.every(x => x.children[1].offsetTop >= x.children[0].offsetTop + x.children[0].offsetHeight), f === a.querySelector('.avFlor')]; }""")
    assert r == [True, ['Cofre dorado', '2 sobres'], True, True], r
    pg.wait_for_timeout(3000)
    assert not pg.evaluate("$('aviso').classList.contains('ver')"), 'el cartel del premio no se va'
    # Metas del día (v3.60): ya no tienen tarjeta; al cumplir una se paga sola una vez, con su letrerito y sin aviso; con las 5, cofre y hora feliz
    r = pg.evaluate("""() => { S.feliz = 0; const m = metasDeHoy(), i = m.lista.findIndex(x => METAS[x.t].premio.energia), x = m.lista[i], p = METAS[x.t].premio; x.n = x.meta - 1; x.cobrada = false;
        const e = S.energia; contar(x.t); const una = S.energia - e === p.energia; contar(x.t, 5); const otra = S.energia - e === p.energia, n = S.regalos.length;
        for (const y of m.lista) contar(y.t, y.meta);
        return [una, otra, m.lista.every(y => y.cobrada), m.cofre, S.regalos.length > n, felizActiva(), $('aviso').classList.contains('ver'), !!$('tarjMetas'), typeof abrirMetas]; }""")
    assert r == [True, True, True, True, True, True, False, False, 'function'], r
    pg.wait_for_function("() => !!document.querySelector('.logro .dm.energia')", timeout=4000)
    pg.evaluate("() => { document.querySelectorAll('.logro').forEach(x => x.remove()); S.metas.lista.forEach(y => { y.cobrada = true; }); }")
    # Tienda: la energía comprada vuela desde su botón
    r = pg.evaluate("""() => { S.diamantes = 999; S.monedas = 9999; abrirTienda(); const b = $('panel').querySelector('.compra[data-i="0"]'), e = S.energia,
        n = document.querySelectorAll('.vuela.recurso').length; b.click();
        return [S.energia > e, document.querySelectorAll('.vuela.recurso').length > n, $('aviso').classList.contains('ver')]; }""")
    assert r == [True, True, False], ('compra de energía', r)
    # Lo que no tiene contador arriba (gotas, cofres) queda para el aviso; sin desde dónde volar, todo en texto
    r = pg.evaluate("""() => { const rc = $('tarjMini').getBoundingClientRect(); return [premioVuela({ diamantes: 1, gotas: 3 }, rc), premioVuela({ monedas: 5 }, rc), premioVuela({ monedas: 5 })]; }""")
    assert r[0].startswith('+3 ') and r[1] == '' and r[2].startswith('+5 '), r
    # Servir: sin aviso; el cliente da las gracias en su globito mientras se va
    r = pg.evaluate("""() => { $('panel').classList.remove('ver'); S.pedidos = S.pedidos.map(() => nuevoPedido()); dibujar(); const p = S.pedidos[0];
        p.items.forEach(it => { const i = S.b.findIndex(o => !o); S.b[i] = { t: 'obj', c: it.c, l: it.l }; });
        $('aviso').classList.remove('ver'); servir(0); const el = $('clientes').children[0], d = el.querySelector('.dice');
        return [!!d && (despedidas[CLIENTES[p.q].id] ? [despedidas[CLIENTES[p.q].id], '¡Propina sorpresa!'] : [...GRACIAS, '¡Propina sorpresa!']).includes(d.textContent), el.classList.contains('sale'), $('aviso').classList.contains('ver')]; }""")
    assert r == [True, True, False], ('despedida al servir', r)
    pg.wait_for_timeout(2000)
    assert pg.evaluate("() => !$('clientes').children[0].classList.contains('sale') && !Object.keys(agradece).length"), 'el globito de las gracias se queda'
    # Al entrar a la cuenta: el letrerito de arriba con la foto, sin aviso en el medio
    pg.evaluate("() => sessionStorage.setItem('cafeteria_msg', '¡Hola otra vez!<br>Seguimos donde ibas: nivel 3')")
    pg.reload(); pg.wait_for_function('() => typeof S !== "undefined" && !document.getElementById("carga")', timeout=60000)
    pg.wait_for_function("() => !!document.querySelector('.logro .fotoL')", timeout=5000)
    r = pg.evaluate("() => { const l = document.querySelector('.logro'); return [l.querySelector('small').textContent, l.querySelector('.tx').textContent, !!l.querySelector('.dm'), $('aviso').classList.contains('ver')]; }")
    assert r == ['¡Hola otra vez!', '¡Hola otra vez!Seguimos donde ibas: nivel 3', False, False], r
    # v3.30 (el dueño: «es el aviso de la nube, quítalo»): cuando la partida se pone al día sola al abrir, no sale nada.
    # La nube es de mentira (pg.route): la prueba nunca toca la de verdad
    partida = pg.evaluate("() => localStorage.getItem(GUARDADO)")
    pedidos = []
    def nube_falsa(ruta):
        pedidos.append(ruta.request.method)
        ruta.fulfill(status=200, content_type='application/json', headers={'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*', 'Access-Control-Allow-Methods': '*'},
                     body=json.dumps({'rev': 99, 'partida': partida}))
    pg.route('**/*workers.dev/**', nube_falsa)
    pg.evaluate("() => { localStorage.setItem(NUBE, JSON.stringify({ correo: 'prueba@local', token: 'falso', rev: 1, sucio: false })); }")
    pg.reload()
    for _ in range(3):  # al ponerse al día recarga otra vez: espera a la página que queda
        try:
            pg.wait_for_function('() => typeof S !== "undefined" && !document.getElementById("carga") && nube && nube.rev === 99', timeout=30000); break
        except Exception:
            pg.wait_for_timeout(1000)
    pg.wait_for_timeout(2500)
    r = pg.evaluate("() => [!!document.querySelector('.logro'), $('aviso').classList.contains('ver')]")
    assert r == [False, False], ('aviso al sincronizar', r)
    # El envío pendiente se agrupa hasta 15 s. Comprobarlo aparte para no perder un aviso breve.
    pg.wait_for_function('() => nube && nube.rev === 99 && !nube.sucio && !subiendo', timeout=20000)
    assert 'GET' in pedidos, pedidos
    pg.evaluate("() => { localStorage.removeItem(NUBE); }"); pg.unroute('**/*workers.dev/**')
    assert not pg.errores, pg.errores
    c.close()


def p_pared(b, url):
    """Cosas de pared: van en paredes altas, nunca en puerta o ventana ni dos en la misma; los clientes de la fila están en la cafetería."""
    c, pg = abrir(b, url, TELEFONO)
    pg.evaluate(CERRAR)
    r = pg.evaluate("""() => { S.obra = obraNueva(); const cab = OBRA.prueba.cabe, E = S.obra, bien = { 0: [], 1: [] }, por = {};
        for (const k of Object.keys(E.paredes)) { const [u, v, e] = k.split(','), g = e === 'b' ? 1 : 0, x = cab('cuadro', +u, +v, g);
          if (!x) bien[g].push([+u, +v]); else por[x] = (por[x] || 0) + 1; }
        return { g0: bien[0].length, g1: bien[1].length, por, uno: bien[0][0] }; }""")
    assert r['g0'] > 0 and r['g1'] > 0, r
    assert 'Ahí hay una ventana' in r['por'] and 'Va colgado en una pared alta' in r['por'], r
    u, v = r['uno']
    # v3.07: la pared solo se baja si detrás hay un cuarto cerrado. Con una terraza de piso detrás de la pared del fondo, sigue alta
    # (se ve lo colgado); si la terraza se cierra con paredes, ahí sí se baja. La del frente (con el cuarto detrás) siempre bajita
    r = pg.evaluate("""() => { const { u0, u1, v0, v1 } = CUARTO, E = obraNueva(); S.obra = E; const b = OBRA.prueba.baja, r = {};
        for (let u = u0; u < u1; u++) E.pisos[u + ',' + (v0 - 1)] = 'terracota';
        S.obra = JSON.parse(JSON.stringify(E)); r.fondo = b(`${u0},${v0},a`); r.frente = b(`${u0},${v1},a`);
        r.cuadro = OBRA.prueba.cabe('cuadro', u0, v0, 0) || '';
        const C = JSON.parse(JSON.stringify(S.obra));
        for (let u = u0; u < u1; u++) C.paredes[`${u},${v0 - 1},a`] = { c: 'crema' };
        C.paredes[`${u0},${v0 - 1},b`] = { c: 'crema' }; C.paredes[`${u1},${v0 - 1},b`] = { c: 'crema' };
        S.obra = C; r.cerrada = b(`${u0},${v0},a`); S.obra = obraNueva(); return r; }""")
    assert r == {'fondo': False, 'frente': True, 'cuadro': '', 'cerrada': True}, r
    # v3.08: botón de paredes: recortadas → abajo → arriba → recortadas. Solo cambia cómo se ven (colgar sigue igual) y se recuerda en el aparato
    r = pg.evaluate("""() => { const { u0, v0, v1 } = CUARTO, b = OBRA.prueba.bajita, fondo = `${u0},${v0},a`, frente = `${u0},${v1},a`, r = [];
        const ver = () => [$('paredesBtn').dataset.v, b(fondo), b(frente), OBRA.prueba.cabe('cuadro', u0, v0, 0) || '', localStorage.getItem('cafeteria_paredes'), ($('paredesBtn').querySelector('img')?.src || '').includes('icono_paredes_' + $('paredesBtn').dataset.v)];   // v3.37: el dibujo de cada vista
        for (let i = 0; i < 3; i++) { r.push(ver()); $('paredesBtn').click(); }
        r.push(ver()); return r; }""")
    assert r == [['recorte', False, True, '', None, True], ['abajo', True, True, '', 'abajo', True], ['arriba', False, False, '', 'arriba', True],
                 ['recorte', False, True, '', 'recorte', True]], r
    # Ventanas 3D: la del cuartico se ve con su imagen (cada color en g0 y g1) y se baja al abrir
    r = pg.evaluate("""() => ({ fotos: Object.keys(VENTANAS).every(id => FOTOS[id] && FOTOS[id].colores.every(col => [0, 1].every(g => DIBUJOS['m3d_' + id + '_' + col + '_g' + g]))),
        puestas: OBRA.fotosPuestas().filter(n => n.startsWith('m3d_ventana_')).length })""")
    assert r['fotos'] and r['puestas'] >= 1, r
    r = pg.evaluate("""([u, v]) => { S.obra.cosas.push({ n: 50, id: 'bocina', u, v, g: 0, e: 0 }); S.obra = JSON.parse(JSON.stringify(S.obra));
        return [OBRA.prueba.cabe('cuadro', u, v, 0), OBRA.prueba.cabe('bocina', u, v, 0, 50), OBRA.prueba.cabe('cuadro', u, v + 3, 0)]; }""", [u, v])
    assert r[0] == 'Ya hay algo colgado ahí' and r[1] == '' and r[2] != '', r
    # Clientes de la fila: Christian en la única silla; Mary de pie frente al mostrador
    r = pg.evaluate("""() => { const q = id => CLIENTES.findIndex(c => c.id === id);
        S.pedidos = [{ items: [{ c: 'cafe', l: 1 }], monedas: 5, xp: 1, q: q('christian') }, { items: [{ c: 'cafe', l: 1 }], monedas: 5, xp: 1, q: q('mary') }];
        S.obra.cosas.push({ n: 60, id: 'mostrador', u: 12, v: 18, g: 0, e: 0 }, { n: 61, id: 'mesa_cuadrada', u: 13, v: 20, g: 0, e: 0 }, { n: 62, id: 'silla', u: 13, v: 19, g: 0, e: 0 });
        S.obra = JSON.parse(JSON.stringify(S.obra)); const e = OBRA.prueba.quienEsta();
        return { silla: [...e.sillas], pie: e.pie.map(([s, u, v]) => [s.id, u, v]) }; }""")
    assert len(r['silla']) == 1 and r['silla'][0][1] > 0, r
    assert len(r['pie']) == 1 and r['pie'][0][0] == 'mary', r
    pg.evaluate("() => { $('app').classList.add('cafe'); OBRA.centrar(); }"); pg.wait_for_timeout(600)
    # La sala queda limpia. Tocar a la persona sigue abriendo su bandeja.
    pg.wait_for_function("() => document.querySelectorAll('#pedidosCafe .toqueCliente').length === 2", timeout=10000)
    assert not pg.locator('#pedidosCafe .obj').count()
    pg.click('#pedidosCafe .toqueCliente[data-k="1"]', force=True)
    pg.wait_for_function("() => !enCafe() && senal && senal.k === 1", timeout=15000)
    assert pg.evaluate("() => $('clientes').children[1].classList.contains('senalado') || Date.now() > senal.hasta"), 'no se señaló el cliente'
    assert not pg.errores, pg.errores
    c.close()


def p_restaurante(b, url):
    """v3.31: las piezas de restaurante. Lámparas en el techo (encima de una mesa), puerta de vidrio con techito, pisos y pinturas nuevas."""
    c, pg = abrir(b, url, IPAD)
    pg.evaluate(CERRAR)
    # Todas en una categoría, con su imagen 3D en cada color y giro
    r = pg.evaluate("""() => { const en = new Set(CATEGORIAS.flatMap(x => x.ids)), sin = [], faltan = [];
        for (const [id, d] of Object.entries(MUEBLES)) { if (!en.has(id)) sin.push(id); const f = FOTOS[d.foto];
          if (!f) { faltan.push(d.foto); continue; } (d.tonos || f.colores).forEach(col => f.giros.forEach((x, g) => DIBUJOS[`m3d_${d.foto}_${col}_g${g}`] || faltan.push(`${d.foto}_${col}_g${g}`))); }
        return { sin, faltan: faltan.slice(0, 5), n: Object.keys(MUEBLES).length }; }""")
    assert not r['sin'] and not r['faltan'] and r['n'] >= 79, r
    r = pg.evaluate("""() => { S.obra = obraNueva(); const E = S.obra, cab = (...x) => OBRA.prueba.cabe(...x) || '';
        E.paredes['12,18,a'].a = 'puerta_vidrio';
        E.cosas.push({ n: 1, id: 'mesa_horquilla', u: 12, v: 20, g: 0, e: 0 }, { n: 2, id: 'mostrador', u: 10, v: 20, g: 0, e: 0 });
        S.obra = JSON.parse(JSON.stringify(E)); const r = {};
        r.lampMesa = cab('colgante_mimbre', 12, 20, 0); r.lampBarra = cab('colgante_campana', 10, 20, 0); r.lampSola = cab('colgante_hoja', 13, 21, 0); r.lampFuera = cab('colgante_hoja', 9, 20, 0);
        r.vela = cab('vela_mesa', 12, 20, 0); r.velaSuelo = cab('vela_mesa', 13, 21, 0);
        r.techito = cab('techito_tablas', 12, 18, 0); r.techitoPared = cab('techito_tablas', 14, 18, 0); r.cuadroPuerta = cab('cuadro', 12, 18, 0);
        S.obra.cosas.push({ n: 3, id: 'colgante_mimbre', u: 12, v: 20, g: 0, e: 0 }, { n: 4, id: 'techito_tablas', u: 12, v: 18, g: 0, e: 0 }, { n: 5, id: 'vela_mesa', u: 12, v: 20, g: 0, e: 0 });
        S.obra = JSON.parse(JSON.stringify(S.obra));
        r.otraLamp = cab('colgante_geometrica', 12, 20, 0); r.mesaBajoLamp = cab('mesa', 13, 21, 0); r.alto = OBRA.prueba.altoBase(5);
        r.mover = OBRA.prueba.porQueNoAbre({ a: 'puerta_vidrio', clave: '14,18,a', de: '12,18,a' });
        r.quedarse = OBRA.prueba.porQueNoAbre({ a: 'puerta_vidrio', clave: '12,18,a', de: '12,18,a' });
        r.fotos = OBRA.fotosPuestas().filter(n => /puerta_vidrio|colgante_mimbre|techito/.test(n)).sort();
        return r; }""")
    assert r == {'lampMesa': '', 'lampBarra': '', 'lampSola': '', 'lampFuera': 'Va adentro, entre las paredes', 'vela': '', 'velaSuelo': 'Va encima de un mostrador o una mesa',
                 'techito': '', 'techitoPared': 'Va encima de una puerta', 'cuadroPuerta': 'Ahí hay una puerta', 'otraLamp': 'Ya hay algo colgado ahí',
                 'mesaBajoLamp': '', 'alto': .76, 'mover': 'Primero quita el techito que tiene encima', 'quedarse': '',
                 'fotos': ['m3d_colgante_mimbre_globo_g0', 'm3d_puerta_vidrio_negra_g0', 'm3d_techito_tablas_nogal_g0']}, r
    # Pisos y pinturas nuevas: se pintan sin errores; la cafetería se ve (captura)
    pg.evaluate("""() => { const E = S.obra, ps = PISOS.map(p => p.id), ac = ACABADOS.map(a => a.id); let i = 0;
        for (let u = 10; u < 15; u++) for (let v = 18; v < 22; v++) E.pisos[u + ',' + v] = ps[(i++) % ps.length];
        Object.values(E.paredes).forEach((w, j) => { w.c = ac[ac.length - 1 - j % 4]; });
        S.obra = JSON.parse(JSON.stringify(E)); $('app').classList.add('cafe'); OBRA.centrar(); }""")
    pg.wait_for_timeout(1500)
    pg.evaluate("() => OBRA.pintar()"); pg.wait_for_timeout(300)
    pg.screenshot(path=str(CAPTURAS / 'restaurante.png'))
    assert not pg.errores, pg.errores
    c.close()


def p_tijeras(b, url):
    """Tijeras (v3.28): encima de un objeto de nivel 2 o más lo parten en dos del nivel de abajo (el otro a la casilla libre más
    cercana: con el tablero lleno, la que dejan las tijeras); con nivel 1 o generadores no hacen nada y no se gastan. Están en la tienda."""
    c, pg = abrir(b, url)
    a_unir(pg)
    r = pg.evaluate("""() => { S.b = S.b.map(() => null); S.regalos = [];
      const t = () => ({ t: 'esp', id: 'tijeras' }), cad = Object.keys(CADENAS)[0];
      S.b[0] = t(); S.b[1] = { t: 'obj', c: cad, l: 3 }; soltar(0, 1);
      const parte = [S.b[0], S.b[1]].concat(S.b.slice(2)).filter(Boolean).map(o => o.t + o.l).sort();
      S.b = S.b.map(() => null); S.b[0] = t(); S.b[1] = { t: 'obj', c: cad, l: 1 }; soltar(0, 1);
      const uno = [S.b[0] && S.b[0].id, S.b[1].l];
      S.b = S.b.map(() => null); S.b[0] = t(); S.b[1] = { t: 'gen', id: Object.keys(GENERADORES)[0] }; soltar(0, 1);
      const gen = S.b[0] && S.b[0].id;
      S.b = S.b.map(() => ({ t: 'obj', c: cad, l: 1 })); S.b[0] = t(); S.b[1] = { t: 'obj', c: cad, l: 5 }; soltar(0, 1);
      const lleno = [S.b[0].l, S.b[1].l, S.regalos.map(o => o.l)];
      return { parte, uno, gen, lleno, tienda: TIENDA.some(x => x.id === 'tijeras'), nivel: regalosDeNivel(9).some(x => x.id === 'tijeras') }; }""")
    assert r == {'parte': ['obj2', 'obj2'], 'uno': ['tijeras', 1], 'gen': 'tijeras', 'lleno': [4, 4, []], 'tienda': True, 'nivel': True}, r
    assert not pg.errores, pg.errores
    c.close()


def p_muebles_ajuste(b, url):
    """v3.28: la caja registradora se levanta (antes se contaba a sí misma como «algo encima»), tiene 4 giros y sobre un mostrador mira
    para donde mira él; las sillas se dibujan más cerca de la mesa que tienen al lado (de frente, de lado o en la esquina; con el
    respaldo hacia la mesa, no); el cartel de cada terreno se clava en su centro y crece un poco si cae sobre paredes tuyas."""
    c, pg = abrir(b, url)
    pg.evaluate(CERRAR)
    pg.evaluate("""() => { guardar = () => {}; const E = obraNueva(); E.parcelas.push('2,2');
      for (const [id, u, v, g] of [['mostrador', 10, 18, 1], ['mesa', 12, 19, 0], ['silla', 12, 18, 0], ['silla', 13, 19, 1], ['silla', 13, 20, 3], ['silla', 11, 19, 0], ['silla', 14, 21, 0]])
        E.cosas.push({ n: E.sig++, id, u, v, g, e: 0 });
      for (let u = 16; u < 24; u++) { E.paredes[`${u},16,a`] = { c: 'crema' }; E.paredes[`${u},24,a`] = { c: 'crema' }; }
      for (let v = 16; v < 24; v++) { E.paredes[`24,${v},b`] = { c: 'crema' }; E.paredes[`16,${v},b`] = { c: 'crema' }; }
      S.monedas = 500; S.obra = E; OBRA.entrar('muebles'); $('panel').classList.remove('ver'); }""")
    pg.wait_for_timeout(400)
    r = pg.evaluate("[2, 3, 4, 5, 6, 7].map(n => OBRA.prueba.acerca(n).map(x => Math.round(x * 100)))")
    # mesa (n 2); silla que la mira de frente: se acerca; de espaldas: no; en la esquina mirándola: en diagonal; de lado: también; lejos: no
    assert r == [[0, 0], [0, 26], [0, 0], [-20, -20], [26, 0], [0, 0]], r
    # La caja nueva sale sobre el mostrador mirando como él, y una vez puesta se puede levantar (el mostrador, con ella encima, no)
    pg.evaluate("() => { const b = document.querySelector('#obraPanel [data-cat=\"barra\"]'); if (b) b.click(); }"); pg.wait_for_timeout(80)
    pg.click('#obraPanel [data-mu="caja"]'); pg.wait_for_timeout(80); pg.click('#anillo [data-a="poner"]'); pg.wait_for_timeout(80)
    r = pg.evaluate("(() => { const k = S.obra.cosas.find(k => k.id === 'caja'); return [k.g, MUEBLES.caja.giros, OBRA.prueba.tieneEncima(k.n), OBRA.prueba.tieneEncima(1)]; })()")
    assert r == [1, 4, False, True], r
    # Carteles: el pie del poste en el centro del terreno; los que caen sobre las paredes del terreno comprado, un poquito más grandes
    pg.evaluate("() => { for (let i = 0; i < 4; i++) document.querySelector('#cafe canvas').dispatchEvent(new WheelEvent('wheel', { deltaY: 200, clientX: 195, clientY: 420, bubbles: true, cancelable: true })); }")   # de lejos
    pg.wait_for_timeout(300)
    pg.wait_for_function("OBRA.prueba.letreros().length >= 4 && OBRA.prueba.letreros().every(l => l.h > 32)", timeout=8000)   # con su dibujo (sin él, 30)
    r = pg.evaluate("OBRA.prueba.letreros().map(l => { const [x, y] = OBRA.prueba.centroTerreno(l.k, l.f); return [Math.round(Math.abs(l.x - x)), Math.round(Math.abs(l.y + .4 * l.h - y)), Math.round(l.h)]; })")
    assert all(dx <= 1 and dy <= 1 for dx, dy, _ in r), f'el cartel no está en el medio de su terreno: {r}'
    altos = sorted({h for *_, h in r})
    assert len(altos) == 2 and abs(altos[1] / altos[0] - 1.15) < .03, f'los carteles sobre paredes no crecen (o crecen todos): {r}'
    # v3.29: crecen y se achican con el zoom como las burbujas (zoom^0,75 entre 0,55 y 1,25). El zoom sale de la distancia entre
    # el centro de dos terrenos vecinos (8 casillas: 286 px del mundo)
    def medir():
        ls = pg.evaluate('OBRA.prueba.letreros()'); l = ls[0]
        (x0, y0), (x1, y1) = pg.evaluate(f"[OBRA.prueba.centroTerreno({l['k']}, {l['f']}), OBRA.prueba.centroTerreno({l['k'] + 1}, {l['f']})]")
        return math.hypot(x1 - x0, y1 - y0) / math.hypot(8 * 32, 8 * 16), min(x['h'] for x in ls)
    zc = lambda z: max(.55, min(1.25, z ** .75))
    z1, h1 = medir()   # aquí ya está en el zoom más lejano (0,3): se acerca un poco
    pg.evaluate("() => { for (let i = 0; i < 3; i++) document.querySelector('#cafe canvas').dispatchEvent(new WheelEvent('wheel', { deltaY: -200, clientX: 195, clientY: 420, bubbles: true, cancelable: true })); }")
    pg.wait_for_timeout(300)
    z2, h2 = medir()
    assert z2 > z1 and h2 > h1 and abs((h2 / h1) / (zc(z2) / zc(z1)) - 1) < .04, f'el cartel no crece y se achica con el zoom como las burbujas: zoom {z1:.2f} → {z2:.2f}, alto {h1:.0f} → {h2:.0f}'
    assert not pg.errores, pg.errores
    c.close()


def p_ofertas(b, url):
    """Ofertas del día en la tienda: salen de las cadenas de tus generadores, se compran con diamantes, van a la caja de regalos y no cambian en el día."""
    c, pg = abrir(b, url, TELEFONO)
    pg.evaluate(CERRAR)
    pg.evaluate("() => { S.diamantes = 60; S.regalos = []; }")
    pg.tap('#tienda')
    pg.wait_for_timeout(300)
    r = pg.evaluate("""() => { const tope = {}; S.b.filter(o => o && o.t === 'gen' && GENERADORES[o.id].produce).forEach(o => GENERADORES[o.id].produce.forEach(x => { tope[x.c] = Math.max(tope[x.c] || 0, x.obj[1]); }));
        return { n: document.querySelectorAll('#panel [data-o]').length, bien: S.compras.ofertas.every(x => tope[x.c] && x.l > tope[x.c] && x.l <= CADENAS[x.c].niveles.length), rara: S.compras.ofertas.filter(x => x.rara).length }; }""")
    assert r['n'] == 6 and r['bien'] and r['rara'] == 1, r
    # v3.61: siempre salen las 6 y ninguna repetida (antes una repetida dejaba su lugar vacío)
    r = pg.evaluate("""() => { const antes = S.compras.ofertas, n = []; for (let k = 0; k < 200; k++) { delete S.compras.ofertas; const l = ofertasDeHoy(); n.push(new Set(l.map(x => x.c + x.l)).size); }
        S.compras.ofertas = antes; abrirTienda(); return Math.min(...n); }""")
    assert r == 6, r
    x = pg.evaluate("() => ({ ...S.compras.ofertas[0], p: precioOferta(S.compras.ofertas[0]) })")
    pg.click('#panel [data-o="0"]'); pg.wait_for_timeout(200)
    pg.evaluate("() => { $('panel').classList.remove('ver'); abrirTienda(); }")
    r = pg.evaluate("() => ({ d: S.diamantes, regalo: S.regalos[0], quedan: S.compras.ofertas[0].quedan, guardado: JSON.parse(localStorage.getItem(GUARDADO)).compras.ofertas[0].quedan })")
    assert r == {'d': 60 - x['p'], 'regalo': {'t': 'obj', 'c': x['c'], 'l': x['l']}, 'quedan': x['quedan'] - 1, 'guardado': x['quedan'] - 1}, (x, r)
    assert not pg.errores, pg.errores
    c.close()


def p_pista_regalos(b, url):
    """Los premios se pueden bajar sin mover la fila. Con el tablero lleno se conservan."""
    c, pg = abrir(b, url)
    a_unir(pg, 10)
    pg.evaluate("""() => {
      S.regalos = [{t:'obj', c:'tefrio', l:5}, ...Array.from({length:5}, () => ({t:'esp', id:'cofre_1'}))];
      S.b.fill(null); while (S.pedidos.length < 5) S.pedidos.push(nuevoPedido());
      // Se prueba el recordatorio normal, sin que un cliente pida justo la jarrita.
      S.pedidos.filter(Boolean).forEach(p => { p.items = [{c:'pan',l:3}]; });
      dibujar(); $('filaClientes').scrollLeft = 9999;
      ultimoToque = Date.now(); esperaRegalos.desde = ultimoToque - 7500; pista();
    }""")
    p = pg.locator('#pistaRegalos')
    atajo = pg.locator('#atajoRegalo')
    assert p.is_visible() and '6 premios' in p.inner_text(), 'aunque siga tocando, hay que avisar'
    x = pg.evaluate("$('filaClientes').scrollLeft")
    assert pg.evaluate("$('regalos').getBoundingClientRect().right") < 0 and atajo.is_visible()
    atajo.tap()
    assert pg.evaluate("[S.regalos.length, S.b.filter(Boolean).map(o=>datos(o).id), $('filaClientes').scrollLeft]") == [5, ['tefrio_5'], x]
    assert '5 premios' in atajo.get_attribute('aria-label') and 'Jarrita' not in atajo.get_attribute('aria-label')
    pg.evaluate("""() => { S.b.fill({t:'obj',c:'pan',l:1}); dibujar(); }""")
    assert 'Une dos iguales' in p.inner_text() and 'Toca la caja' not in p.inner_text()
    atajo.tap()
    assert p.is_hidden() and pg.evaluate("S.regalos.length === 5 && S.b.every(o=>o.c === 'pan')")
    pg.evaluate("""() => {
      S.b[0] = null; dibujar(); avisoHasta = 0; esperaRegalos.proxima = 0;
      esperaRegalos.desde = ultimoToque = Date.now()-4000; pista();
    }""")
    assert 'Toca la caja' in p.inner_text()
    pg.evaluate("() => { $('panel').classList.add('ver'); pista(); }")
    assert p.is_hidden(), 'encima de una ventana'
    pg.evaluate("""() => {
      $('panel').classList.remove('ver'); $('filaClientes').scrollLeft = 0;
      S.regalos.length = 1; dibujar(); avisoHasta = 0; esperaRegalos.proxima = 0;
      esperaRegalos.desde = ultimoToque = Date.now()-4000; pista();
    }""")
    assert p.is_visible() and 'un premio' in p.inner_text() and atajo.is_hidden()
    pg.wait_for_timeout(420)
    assert pg.evaluate("""() => {
      const r = $('regalos').getBoundingClientRect(), luz = $('luzRegalos').getBoundingClientRect();
      return luz.left <= r.left && luz.right >= r.right && luz.top <= r.top && luz.bottom >= r.bottom
        && document.elementFromPoint(r.x+r.width/2, r.y+r.height/2).closest('#regalos')
        && document.querySelector('#pistaRegalos .gGlobo').getBoundingClientRect().top > $('zona').getBoundingClientRect().top;
    }"""), 'la caja se ilumina, sigue siendo táctil y el recordatorio queda fuera de la cabecera'
    pg.screenshot(path=str(CAPTURAS / 'pista_regalos.png'))
    r = pg.locator('#regalos').bounding_box()
    pg.touchscreen.tap(r['x']+r['width']/2, r['y']+r['height']+5)  # en la flechita
    assert pg.evaluate("!S.regalos.length && S.b[0].id === 'cofre_1' && $('regalos').hidden") and p.is_hidden()
    # Una sola indicación incluso si ya se estaban moviendo dos piezas.
    estados = pg.evaluate("""() => {
      const estado = () => [!$('pistaRegalos').hidden, !!mano,
        $('tablero').getAnimations({subtree:true}).some(a => a.id === 'pista')];
      const t = esperaRegalos, ahora = Date.now();
      t.fin = ultimaPista = avisoHasta = 0; ultimoToque = ahora - 4000; pista();
      const antes = estado();
      S.regalos = [{t:'esp', id:'cofre_1'}]; dibujar();
      t.desde = ahora - 4000; pista();
      const durante = estado();
      t.hasta = ahora - 1; ultimaPista = 0; pista();
      const alCerrar = estado();
      t.fin = ahora - 4000; pista();
      return [antes, durante, alCerrar, estado()];
    }""")
    assert estados == [[False, False, True], [True, False, False], [False, False, False], [False, False, True]], estados
    pg.evaluate("""() => {
      S.b[0] = null; dibujar(); esperaRegalos.proxima = 0;
      esperaRegalos.desde = ultimoToque = Date.now()-4000; pista();
    }""")
    assert p.is_visible()
    pg.locator('#tablero > :nth-child(2)').tap()
    assert p.is_hidden() and pg.evaluate("S.sel === 1 && S.regalos.length === 1"), 'tocar una pieza quita la pista y permite seguir jugando'
    assert not pg.errores, pg.errores
    c.close()


def p_regalo_pedido(b, url):
    """La caja adelanta el artículo exacto, sin gastar los demás ni bloquear un tablero lleno."""
    c, pg = abrir(b, url)
    a_unir(pg, 10)
    pg.evaluate("""() => {
      S.clases = {no:3,sabe:{}}; S.consejos = CONSEJOS.map(x => x.id).filter(id => id !== 'regalos');
      S.sel = -1; S.b.fill(null); S.b[0] = {t:'obj',c:'pan',l:1};
      S.pedidos = [S.pedidos[0],S.pedidos[1]];
      S.pedidos[0].items = [{c:'pan',l:2},{c:'cafe',l:3}];
      S.pedidos[1].q = CLIENTES.findIndex(x => x.id === 'christian');
      S.pedidos[1].items = [{c:'tefrio',l:5}];
      S.regalos = [{t:'esp',id:'cofre_1'},{t:'obj',c:'tefrio',l:4},{t:'obj',c:'pan',l:2},{t:'obj',c:'tefrio',l:5}];
      ultimoToque = Date.now(); conCalma.regalos = esperaRegalos.proxima = ultimoToque + 60000;
      dibujar(); $('filaClientes').scrollLeft = 0; vidaGuia();
    }""")
    p = pg.locator('#pistaRegalos')
    assert p.is_visible() and 'Christian' in p.inner_text() and 'Jarrita' in p.inner_text()
    assert pg.evaluate("!pasoGuia() && !mano && pideBajarRegalo()")
    pg.locator('#tablero > :first-child').tap()
    assert pg.evaluate("S.sel === -1 && S.regalos.length === 4 && pideBajarRegalo()"), 'otro toque no salta el paso'
    pg.evaluate("pistaRegalos(Date.now()+12000)")
    assert p.is_visible(), 'no vence como una pista de inactividad'
    pg.tap('#regalos')
    assert pg.evaluate("""() => asignar(S.pedidos[1])[0]>=0 && S.consejos.includes('regalos') && pideBajarRegalo() &&
      S.regalos.map(o=>datos(o).id).join() === 'cofre_1,tefrio_4,pan_2'""")
    pg.evaluate("""() => {
      while (S.pedidos.length<6) S.pedidos.push({...S.pedidos[1]});
      dibujar(); $('filaClientes').scrollLeft=9999;
    }""")
    pg.tap('#atajoRegalo', timeout=4000)
    assert p.is_hidden() and pg.evaluate("asignar(S.pedidos[0])[0]>=0 && S.regalos.map(o=>datos(o).id).join()==='cofre_1,tefrio_4'")
    pg.wait_for_timeout(650)
    pg.evaluate("""() => {
      S.regalos.push({t:'obj',c:'tefrio',l:5}); dibujar();
    }""")
    assert not pg.evaluate("pideBajarRegalo()"), 'ya hay una jarrita utilizable'
    pg.evaluate("""() => {
      S.b[asignar(S.pedidos[1])[0]].bloq='envuelto'; dibujar();
    }""")
    assert pg.evaluate('pideBajarRegalo()'), 'la pieza atrapada no se puede servir'
    pg.evaluate("""() => {S.b.fill({t:'obj',c:'pan',l:1}); S.sel=-1;dibujar()}""")
    assert not pg.evaluate('pideBajarRegalo()') and 'Une dos iguales' in p.inner_text()
    pg.locator('#tablero > :first-child').tap()
    assert pg.evaluate("S.sel===0 && S.regalos.length===3"), 'hay que poder hacer espacio'
    pg.evaluate("() => { S.b[17]=null; dibujar(); }")
    assert pg.evaluate("pideBajarRegalo()"), 'al liberar la casilla se señala otra vez'
    pg.evaluate("() => { $('panel').classList.add('ver'); pista(); }")
    assert p.is_hidden() and not pg.errores, pg.errores
    c.close()


def p_mano(b, url):
    """Manita: si falta lo que pide un cliente y no hay nada que unir, a los 2,5 s sin tocar toca el generador que lo da; se va al tocar.
    Con dos iguales en el tablero no sale: va la pista de unir (v2.86).
    El generador no tiene cuadro amarillo (solo el rayo y los destellos)."""
    c, pg = abrir(b, url, TELEFONO)
    a_unir(pg)
    r = pg.evaluate("""() => {
        const gi = S.b.findIndex(o => o && o.t === 'gen' && !o.bloq && produce(o.id)), g = GENERADORES[S.b[gi].id], cad = g.produce[0].c;
        S.b = S.b.map((o, k) => k === gi ? o : null);   // sin nada que unir
        S.pedidos.forEach(p => { if (p) p.items = [{ c: cad, l: 1 }]; }); dibujar(); ultimoToque = Date.now();
        return { gi, fondo: getComputedStyle($('tablero').children[gi]).backgroundImage }; }""")
    assert r['fondo'] == 'none', r
    pg.wait_for_timeout(1500)
    assert pg.evaluate("() => !document.getElementById('mano')"), 'la manita salió antes de tiempo'
    pg.wait_for_timeout(1700)
    m = pg.evaluate("() => mano && mano.i")
    assert m == r['gi'], (m, r)
    assert pg.evaluate("""() => {
        S.regalos = [{t:'esp',id:'cofre_1'}]; dibujar();
        esperaRegalos.desde = ultimoToque = Date.now()-3000; pista();
        const sinAnticipo = !mano && $('pistaRegalos').hidden;
        esperaRegalos.desde = ultimoToque = Date.now()-4000; pista();
        const soloPremio = !mano && !$('pistaRegalos').hidden;
        S.regalos = []; dibujar(); pista();
        const pausa = !mano && $('pistaRegalos').hidden;
        esperaRegalos.fin = Date.now()-3000; pista();
        return sinAnticipo && soloPremio && pausa && !!mano;
    }"""), 'el aviso de premios y la mano del generador deben turnarse'
    pg.mouse.click(5, 400); pg.wait_for_timeout(200)
    assert pg.evaluate("() => !document.getElementById('mano')"), 'la manita no se fue al tocar'
    # Con dos iguales para unir no sale la manita: sale la pista de unir
    r2 = pg.evaluate("""() => { const v = S.b.map((o, k) => o ? -1 : k).filter(k => k >= 0);
        const ob = { t: 'obj', c: 'pan', l: 3 }; S.b[v[0]] = { ...ob }; S.b[v[1]] = { ...ob }; dibujar(); ultimoToque = 0; ultimaPista = 0; return v.slice(0, 2); }""")
    pg.wait_for_timeout(600)
    assert pg.evaluate("() => !document.getElementById('mano')"), 'salió la manita habiendo dos iguales'
    assert pg.evaluate("() => [...$('tablero').querySelectorAll('.pic')].some(p => p.getAnimations().some(a => a.id === 'pista'))"), 'no salió la pista de unir'
    pg.evaluate("v => { v.forEach(k => S.b[k] = null); dibujar(); }", r2)
    pg.wait_for_timeout(700)
    assert pg.evaluate("() => !!document.getElementById('mano')"), 'sin los dos iguales, la manita no volvió'
    # Si ya no falta nada, se va (aunque nadie toque) y no vuelve
    pg.evaluate("() => { S.pedidos.forEach(p => { if (p) p.items = []; }); }")
    pg.wait_for_timeout(600)
    assert pg.evaluate("() => !document.getElementById('mano')"), 'la manita se quedó sin que faltara nada'
    assert not pg.errores, pg.errores
    c.close()


def p_playa(b, url):
    """Mundo de playa (v2.88): palmas, gaviotas, mariposas, flores y cositas 3D con medidas por color; mar y arena con textura;
    todo se baja en la pantalla de carga y la cafetería se pinta sin errores (con lo que vuela moviéndose)."""
    c, pg = abrir(b, url, TELEFONO)
    r = pg.evaluate("""() => {
        const piezas = ['palmera', 'gaviota', 'gaviota_parada', 'mariposa_naranja', 'mariposa_azul', 'mariposa_amarilla', 'flores_silvestres', 'playa'];
        const faltan = piezas.filter(k => !FOTOS[k] || !FOTOS[k].por);
        const nombres = piezas.flatMap(k => FOTOS[k] ? FOTOS[k].colores.flatMap(cl => FOTOS[k].por[cl].map((_, g) => `m3d_${k}_${cl}_g${g}`)) : [])
            .filter(n => !/gaviota/.test(n) || /gaviota_(arriba|medio|abajo|planeo)_g[13]$|parada_(tranquila_g[23]|mirando_g1)$/.test(n));   // v3.98: de las gaviotas, solo los giros que se dibujan (PARADAS y VUELAN)
        const sinDibujo = nombres.concat(['mar', 'arena']).filter(n => !DIBUJOS[n]);
        const carga = archivosDelJuego().join(' '), sinCargar = nombres.concat(['mar', 'arena']).filter(n => !carga.includes(n + '.'));
        return { faltan, sinDibujo, sinCargar: sinCargar.slice(0, 5), n: nombres.length }; }""")
    assert not r['faltan'] and not r['sinDibujo'] and not r['sinCargar'] and r['n'] >= 32, r
    pg.evaluate(CERRAR)
    pg.evaluate("() => { $('app').classList.add('cafe'); OBRA.centrar(); }")
    pg.wait_for_timeout(1500)
    assert not pg.errores, pg.errores
    c.close()


def p_camita(b, url):
    """La camita y el platito de la perrita (v3.77, el dueño: «la cama de Nani está en muebles y hay que ponerla»): son muebles de verdad.
    Se compran una vez, se ven al construir, se giran, se pintan, se mueven y se guardan (no se venden). Nani duerme adentro, despierta no se
    sube, y las partidas de antes conservan su camita donde estaba."""
    c, pg = abrir(b, url, TELEFONO)
    pg.evaluate("() => { S.mascota = null; S.monedas = 100; MASCOTA.noche = [24, 0]; }")
    pg.evaluate(CERRAR); pg.evaluate("() => enCafe() || cambiarModo()"); pg.wait_for_timeout(2500)
    muebles = "() => { OBRA.entrar('muebles'); $('panel').classList.remove('ver'); document.querySelector('#obraHerr [data-h=muebles]').click(); }"
    pg.evaluate(muebles); pg.wait_for_timeout(300)
    assert not pg.evaluate("() => !!document.querySelector('#obraPanel [data-cat=nani]')"), 'sin perrita no sale su categoría'
    pg.evaluate("() => { S.mascota = perritaNueva('Nani'); }"); pg.evaluate(muebles); pg.wait_for_timeout(300)
    assert 'De Nani' in pg.evaluate("() => document.querySelector('#obraPanel [data-cat=nani]').textContent")
    carta = "() => document.querySelector('#obraPanel [data-mu=camita_nani] .p').textContent.trim()"
    boton = "a => { document.querySelector(`#anillo [data-a=${a}]`).click(); }"
    estado = "() => [S.monedas, S.mascota.tiene, S.obra.cosas.filter(k => k.id === 'camita_nani').map(k => [k.g, k.e, k.p]), !!OBRA.prueba.mano()]"
    tomar = "() => { document.querySelector('#obraPanel [data-mu=camita_nani]').click(); }"
    pg.evaluate("() => document.querySelector('#obraPanel [data-cat=nani]').click()"); pg.wait_for_timeout(300)
    assert '500' in pg.evaluate(carta), pg.evaluate(carta)
    # Sin monedas no se compra
    pg.evaluate(tomar); pg.wait_for_timeout(300); pg.evaluate(boton, 'poner')
    assert pg.evaluate(estado) == [100, [], [], True], pg.evaluate(estado)
    # Se gira, se pinta y con ✓ se compra
    pg.evaluate("() => { S.monedas = 5000; }"); pg.evaluate(boton, 'girar'); pg.evaluate(boton, 'color'); pg.evaluate(boton, 'poner'); pg.wait_for_timeout(300)
    assert pg.evaluate(estado) == [4500, ['camita'], [[1, 1, 0]], False], pg.evaluate(estado)
    assert pg.evaluate(carta) == 'Mover', pg.evaluate(carta)
    # Tocarla otra vez la levanta a ella misma (hay una sola); quitarla la guarda; deshacer la devuelve a su sitio sin tocar las monedas
    pg.evaluate(tomar); pg.wait_for_timeout(300)
    assert pg.evaluate("() => OBRA.prueba.mano().n === OBRA.deNani('camita').n")
    assert 'se guarda' in pg.evaluate("() => document.querySelector('#anillo [data-a=vender]').title")
    for _ in range(2): pg.evaluate(boton, 'girar')   # solo tiene 2 giros: vuelve al de antes
    pg.evaluate(boton, 'vender'); pg.wait_for_timeout(300)
    assert pg.evaluate(estado) == [4500, ['camita'], [], False] and pg.evaluate(carta) == 'Poner', (pg.evaluate(estado), pg.evaluate(carta))
    pg.evaluate("() => OBRA.deshacer()"); pg.wait_for_timeout(200)
    assert pg.evaluate(estado) == [4500, ['camita'], [[1, 1, 0]], False], pg.evaluate(estado)
    # En la foto de construir se ve (antes la camita desaparecía al construir)
    assert pg.evaluate("() => OBRA.fotosPuestas().filter(x => /camita_nani/.test(x))") == ['m3d_camita_nani_lila_g1', 'm3d_camita_nani_frente_lila_g1']
    pg.evaluate("() => { const k = OBRA.deNani('camita'); [k.u, k.v] = [12, 20]; OBRA.prueba.rehacer(); OBRA.salir(); OBRA.centrar(); }"); pg.wait_for_timeout(600)
    for _ in range(10):   # despierta no se sube a su camita
        p = pg.evaluate("OBRA.prueba.perro()")
        assert not p or [p['u'], p['v']] != [12, 20], 'despierta se subió a la camita'
        pg.wait_for_timeout(600)
    pg.evaluate("() => { MASCOTA.noche = [0, 24]; OBRA.pedir(); }"); pg.wait_for_timeout(7000)
    p = pg.evaluate("OBRA.prueba.perro()")
    assert p == {'u': 12, 'v': 20} and pg.evaluate("poseNani()") == 'dormir', ('no se fue a dormir a su camita', p)
    pg.evaluate("() => { OBRA.prueba.rehacer(); }"); pg.wait_for_timeout(300)
    assert pg.evaluate("OBRA.prueba.perro()") == p, 'al rehacer la cafetería se cayó de su camita'
    pg.screenshot(path=str(CAPTURAS / 'camita.png'))
    pg.evaluate("() => { MASCOTA.noche = [24, 0]; OBRA.pedir(); }"); pg.wait_for_timeout(4000)   # primero se levanta (2 s)
    assert pg.evaluate("OBRA.prueba.perro()") != p, 'al despertar no se baja de su camita'
    pg.evaluate("() => { MASCOTA.noche = [0, 24]; OBRA.prueba.vender(OBRA.deNani('camita').n); OBRA.pedir(); }"); pg.wait_for_timeout(3000)
    assert pg.evaluate("() => { const p = OBRA.prueba.perro(); return !!S.obra.pisos[p.u + ',' + p.v]; }"), 'sin camita no duerme en el piso'
    # Una partida de antes (formato 15): la camita sigue donde estaba; si ahí hay un mueble, vuelve a lo de ella
    r = pg.evaluate("""() => { const g = JSON.parse(JSON.stringify(S)); g.formato = 15; g.mascota.tiene = ['camita', 'platito']; g.mascota.cosas = { camita: [12, 20], platito: [13, 21] };
        g.obra.cosas = [{ n: 1, id: 'mesa_horquilla', u: 13, v: 21, g: 0, e: 0 }]; g.obra.sig = 2; const x = leerPartida(JSON.stringify(g)); return [x.formato, x.obra.cosas.map(k => [k.n, k.id, k.u, k.v]), x.obra.sig, x.mascota.tiene, 'cosas' in x.mascota]; }""")
    assert r == [pg.evaluate('FORMATO_PARTIDA'), [[1, 'mesa_horquilla', 13, 21], [2, 'camita_nani', 12, 20]], 3, ['camita', 'platito'], False], r
    assert not pg.errores, pg.errores
    c.close()


def p_caja(b, url):
    """Caja de la cafetería: junta monedas sola hasta llenarse (más asientos, más le cabe); tocar la burbuja las cobra y se guarda."""
    c, pg = abrir(b, url, TELEFONO)
    cosas = [{'n': 1, 'id': 'mostrador', 'u': 11, 'v': 19, 'g': 0, 'e': 0}, {'n': 2, 'id': 'mesa_cuadrada', 'u': 12, 'v': 21, 'g': 0, 'e': 0},
             {'n': 3, 'id': 'silla', 'u': 12, 'v': 20, 'g': 0, 'e': 0}]
    pg.evaluate("o => { const E = obraNueva(); E.cosas = o; E.sig = 9; E.intro = 1; E.cajaT = Date.now() - 9 * 3600e3; S.obra = E; S.monedas = 100; guardar(); }", cosas)
    pg.evaluate(CERRAR)
    pg.evaluate("() => { $('app').classList.add('cafe'); OBRA.centrar(); }")
    pg.wait_for_timeout(800)
    tope = pg.evaluate("() => CAJA_CAFE.base + CAJA_CAFE.porAsiento")   # 1 asiento
    r = pg.evaluate("() => ({ txt: $('cajaCafe').querySelector('b').textContent, llena: $('cajaCafe').classList.contains('llena') })")
    assert r == {'txt': f'{tope}/{tope}', 'llena': True}, r
    bb = pg.locator('#cajaCafe').bounding_box()
    pg.touchscreen.tap(bb['x'] + bb['width'] / 2, bb['y'] + bb['height'] / 2)
    pg.wait_for_timeout(300)
    r = pg.evaluate("() => ({ monedas: S.monedas, guardada: JSON.parse(localStorage.getItem(GUARDADO)).monedas, txt: $('cajaCafe').querySelector('b').textContent })")
    assert r == {'monedas': 100 + tope, 'guardada': 100 + tope, 'txt': f'0/{tope}'}, r
    # A medias: cobra lo que lleva y no pierde lo que iba juntando para la siguiente moneda
    r = pg.evaluate("""() => { const ms = CAJA_CAFE.horas * 3600e3 / (CAJA_CAFE.base + CAJA_CAFE.porAsiento);
        S.obra.cajaT = Date.now() - 3.5 * ms; OBRA.caja(); $('cajaCafe').click(); return { monedas: S.monedas, resto: Math.round((Date.now() - S.obra.cajaT) / ms * 10) / 10 }; }""")
    assert r == {'monedas': 100 + tope + 3, 'resto': .5}, r
    # Construyendo no se ve (se esconde en el siguiente cuadro: en GitHub a veces se preguntaba antes y fallaba sin mensaje)
    pg.evaluate("() => OBRA.entrar('muebles')")
    pg.wait_for_function("() => getComputedStyle($('cajaCafe')).display === 'none'", timeout=5000)
    # Construyendo, las personas se desvanecen (las sillas quedan vacías) y vuelven al terminar
    # (se espera a que termine de desvanecerse: en GitHub el primer cuadro a veces llega tarde y 0,5 s fijos no alcanzaban)
    pg.wait_for_function("() => OBRA.prueba.gente() === 0", timeout=5000)
    pg.evaluate("() => { $('panel').classList.remove('ver'); OBRA.salir(); }")
    pg.wait_for_function("() => OBRA.prueba.gente() === 1", timeout=5000)
    # Aunque todavía no haya clientes, Majo mira al frente del mostrador al girarlo.
    pg.evaluate("""() => { S.obra.cosas.length = 1; S.pedidos = []; S.perfil.avatar = AVATARES.findIndex(a => a.id === 'jugadora');
        const pintar = pinta3D; pinta3D = (m, id, hoja, mov, a, u, v, o) => {
            const sale = pintar(m, id, hoja, mov, a, u, v, o);
            if (sale && id === 'jugadora' && hoja === 'pie') window.mirada = [mov, (mov === 'atras' ? 1 : de3D(id).pie.mira) * (o.espejo ? -1 : 1)];
            return sale;
        }; }""")
    for giro, lado in enumerate([-1, 1, 1, -1]):
        pg.evaluate("g => { window.mirada = 0; S.obra.cosas[0].g = g; OBRA.prueba.rehacer(); OBRA.pedir(); }", giro)
        pg.wait_for_function("() => mirada !== 0", timeout=5000)
        assert pg.evaluate("mirada") == ['pie' if giro < 2 else 'atras', lado], giro
    assert not pg.errores, pg.errores
    c.close()


SALON = [['mostrador', 10, 18, 0], ['mesa', 11, 20, 0], ['silla', 11, 19, 0], ['silla', 10, 20, 1], ['silla', 11, 21, 2], ['silla', 12, 20, 3]]   # queda libre la esquina 13,18 para el baño
ARMA = """cosas => { guardar(); const E = obraNueva(); E.intro = 1; E.parcelas = [...new Set([...E.parcelas])]; for (const [id, u, v, g] of cosas) E.cosas.push({ n: E.sig++, id, u, v, g, e: 0 });
    S.obra = E; S.nivel = 20; S.monedas = 5000; S.diamantes = 200; S.vivo = null; vivo().sigue = Date.now() + 9e9; OBRA.prueba.rehacer(); document.querySelectorAll('.logro').forEach(x => x.remove()); $('panel').classList.remove('ver');
    $('app').classList.add('cafe'); dibujar(); OBRA.centrar(); }"""


def p_bano(b, url):
    """Los baños (v3.68): cuentan para las tareas, se ensucian, se limpian frotando y pagan; los clientes los usan; quien los limpia por ti
    cuesta diamantes con dos toques, y sin inodoro dejan de contar. Se hacen a mano (v3.70, el dueño: «yo puedo poner las paredes, todas las
    cosas»): con el dedo, pared por pared, y el juego dice qué falta. En Baños solo están las piezas (v3.71: sin baño prehecho)."""
    for aparato in (TELEFONO, IPAD):
        c, pg = abrir(b, url, aparato); pg.evaluate(CERRAR); pg.evaluate(ARMA, SALON)
        pg.evaluate("() => { S.tarea = TAREAS.findIndex(t => t.pide.banos); OBRA.entrar('muebles'); }"); pg.wait_for_timeout(500)   # la tarea del baño abre en su categoría
        assert pg.evaluate("[...document.querySelectorAll('#obraPanel button')].map(x => x.dataset.mu || x.className)") == ['volver', 'inodoro', 'lavamanos', 'espejo_bano']
        assert pg.evaluate("$('obraPanel').scrollWidth <= $('obraPanel').clientWidth + 1"), 'las tres piezas no se ven sin deslizar'
        pg.screenshot(path=str(CAPTURAS / f'bano_piezas_{"ipad" if aparato is IPAD else "tel"}.png'))
        r = pg.evaluate("""() => { const E = S.obra; for (const k of ['13,18,b', '13,19,b', '13,20,a']) E.paredes[k] = { c: 'azulejo' }; E.paredes['14,20,a'] = { c: 'azulejo', a: 'puerta' };
            for (const [id, u] of [['inodoro', 13], ['lavamanos', 14]]) E.cosas.push({ n: E.sig++, id, u, v: 18, g: 0, e: 0, p: MUEBLES[id].precio }); OBRA.prueba.rehacer(); return [OBRA.cuanto('banos'), OBRA.cuanto('inodoro'), OBRA.cuanto('lavamanos')]; }""")
        assert r == [1, 1, 1], r
        pg.evaluate("OBRA.salir()"); pg.wait_for_timeout(500)
        # Se ensucia: sale su burbuja; tocarla abre la ventana y frotando se limpia
        pg.evaluate("() => { vivo().limpio = Date.now() - (BANO.horas + 1) * 3600e3; OBRA.pedir(); }"); pg.wait_for_selector('#pedidosCafe [data-k="bano"]')
        antes = pg.evaluate("[S.monedas, S.res.n]"); pg.evaluate("document.querySelector('#pedidosCafe [data-k=\"bano\"]').click()"); pg.wait_for_function("() => mugre && mugre.total > 100"); pg.wait_for_timeout(400)
        assert pg.evaluate("$('panel').scrollHeight <= $('panel').clientHeight + 1"), 'la ventana del baño no cabe'
        bb = pg.locator('.bnEsc').bounding_box(); pg.mouse.move(bb['x'] + 5, bb['y'] + 5); pg.mouse.down(); medio = None
        pasos = 15
        for k in range(pasos):
            y = bb['y'] + bb['height'] * (k + .5) / pasos
            for j in range(7):
                pg.mouse.move(bb['x'] + bb['width'] * (j / 6 if k % 2 == 0 else 1 - j / 6), y)
            if k == 6: medio = pg.evaluate("[mugre.queda.size / mugre.total, document.querySelector('.bnPie .barraR b').textContent]"); pg.screenshot(path=str(CAPTURAS / f'bano_frota_{"ipad" if aparato is IPAD else "tel"}.png'))
            if pg.evaluate("!mugre"): break
        pg.mouse.up(); pg.wait_for_timeout(1500); pg.screenshot(path=str(CAPTURAS / f'bano_limpio_{"ipad" if aparato is IPAD else "tel"}.png'))
        assert .2 < medio[0] < .8, medio
        r = pg.evaluate("[S.monedas, vivo().limpiezas, estadoBano()]"); assert r == [antes[0] + pg.evaluate('BANO.premio.monedas'), 1, 'limpio'], (antes, r)
        # Alguien lo limpia por ti: el primer toque avisa, el segundo cobra
        r = pg.evaluate("() => { const b = document.querySelector('.bnAyudante'), d = S.diamantes; b.click(); const uno = d - S.diamantes; b.click(); return [uno, d - S.diamantes, vivo().ayuda > Date.now() + 2 * 864e5]; }"); assert r == [0, 5, True], r
        pg.evaluate("() => { $('panel').classList.remove('ver'); vivo().limpio = Date.now() - (BANO.horas + 1) * 3600e3; OBRA.pedir(); }"); assert pg.evaluate("estadoBano()") == 'cobrar'
        pg.wait_for_selector('#pedidosCafe [data-k="bano"]'); pg.evaluate("document.querySelector('#pedidosCafe [data-k=\"bano\"]').click()"); assert pg.evaluate("[vivo().limpiezas, estadoBano(), $('panel').classList.contains('ver')]") == [2, 'limpio', False]
        # Los clientes lo usan: uno se levanta, el baño dice «Ocupado» y vuelve
        r = pg.evaluate("""async () => { const real = Date.now, c = BANO.cada * 1000, k = Math.floor(real() / c) + 2, n = async t => { Date.now = () => t; OBRA.pedir(); for (let i = 0; i < 4; i++) await new Promise(requestAnimationFrame); const r = [OBRA.caras().length, !!document.querySelector('#pedidosCafe .ocupado')]; Date.now = real; return r; };
            const q = id => CLIENTES.findIndex(x => x.id === id); S.pedidos = ['laura', 'christian', 'mary'].map(id => ({ items: [{ c: 'cafe', l: 1 }], monedas: 5, xp: 1, q: q(id) }));   // tres sentados seguros
            Object.assign(vivo(), { limpio: 1, ayuda: 0 }); await n(k * c + 500); const todos = (await n(k * c + 9000))[0];   // sucio no va nadie: los que hay en ese mismo momento
            vivo().limpio = real() + 9e6; await n(k * c + 500); return [await n(k * c + 9000), await n(k * c + BANO.dura * 1000 + 900), todos]; }""")
        assert r[0][1] and not r[1][1] and r[0][0] == r[2] - 1, r
        # Vendido el inodoro deja de ser baño y devuelve lo que costó; la partida guardada abre igual
        r = pg.evaluate("() => { const m = S.monedas, k = S.obra.cosas.find(x => x.id === 'inodoro'); OBRA.prueba.vender(k.n); OBRA.prueba.rehacer(); return [S.monedas - m, OBRA.cuanto('banos'), estadoBano()]; }"); assert r == [350, 0, ''], r
        assert not pg.errores, pg.errores
        c.close()
    for aparato in (TELEFONO, IPAD):   # hecho a mano: en el teléfono empieza por el inodoro y en el iPad por las paredes
        c, pg = abrir(b, url, aparato); pg.evaluate(CERRAR); pg.evaluate(ARMA, SALON); n = [0]; nom = 'ipad' if aparato is IPAD else 'tel'
        esquina = lambda u, v: pg.evaluate("([u, v]) => { const [x, y] = OBRA.prueba.casillaEn(u - .5, v - .5), q = $('cafe').querySelector('canvas'), r = q.getBoundingClientRect(), f = r.width / q.offsetWidth; return [r.left + x * f, r.top + y * f]; }", [u, v])
        def pieza(id, u, v):   # la elige en Baños, la lleva con un toque y ✓; devuelve lo que dice el juego
            pg.evaluate("() => { OBRA.entrar('muebles'); for (const q of ['.volver', '[data-cat=\"bano\"]']) document.querySelector('#obraPanel ' + q)?.click(); }")
            pg.click(f'#obraPanel [data-mu="{id}"]'); pg.wait_for_timeout(250); x, y = esquina(u + .5, v + .5); pg.touchscreen.tap(x, y); pg.wait_for_timeout(250); pg.click('#anillo [data-a="poner"]'); pg.wait_for_timeout(800)
            n[0] += 1; pg.screenshot(path=str(CAPTURAS / f'bano_amano_{n[0]}_{nom}.png')); return pg.inner_text('#aviso')
        def paredes():
            pg.evaluate("OBRA.entrar('pared')")
            for a, z in (((13, 18), (13, 20)), ((13, 20), (15, 20))):
                (x, y), (X, Y) = esquina(*a), esquina(*z); pg.mouse.move(x, y); pg.mouse.down(); pg.mouse.move((x + X) / 2, (y + Y) / 2, steps=4); pg.mouse.move(X, Y, steps=4); pg.mouse.up(); pg.wait_for_timeout(300)
        def puerta(): pg.evaluate("OBRA.entrar('puertas')"); pg.click('#obraPanel [data-ab="puerta"]'); pg.wait_for_timeout(250); pg.click('#anillo [data-a="poner"]'); pg.wait_for_timeout(800)   # sale sola en la pared del baño
        if aparato is TELEFONO:
            t = pieza('inodoro', 13, 18); assert 'Falta: paredes alrededor' in t and 'puerta, lavamanos' in t, t
            paredes(); t = pg.inner_text('#aviso'); assert 'Falta: puerta, lavamanos' in t, t
            puerta(); t = pg.inner_text('#aviso'); assert 'Falta: lavamanos' in t, t
        else:
            paredes(); puerta(); t = pieza('inodoro', 13, 18); assert 'Falta: lavamanos' in t, t
        t = pieza('lavamanos', 14, 18); assert '¡Ya es un baño!' in t, t
        assert pg.evaluate("[OBRA.cuanto('banos'), estadoBano()]") == [1, 'limpio']
        pg.evaluate("OBRA.salir()"); pg.wait_for_timeout(300)
        pg.evaluate("() => { vivo().limpio = Date.now() - (BANO.horas + 1) * 3600e3; OBRA.pedir(); }"); pg.wait_for_selector('#pedidosCafe [data-k="bano"]')
        # Con un inodoro suelto en el salón, el cuartico que se va cerrando aparte se reconoce igual: pide la puerta y lo suyo, no más paredes
        pg.evaluate("() => { S.obra.cosas = S.obra.cosas.filter(x => x.id !== 'inodoro' && x.id !== 'lavamanos'); for (const k of ['13,18,b', '13,19,b', '13,20,a', '14,20,a']) delete S.obra.paredes[k]; S.obra.cosas.push({ n: S.obra.sig++, id: 'inodoro', u: 14, v: 19, g: 0, e: 0 }); OBRA.prueba.rehacer(); }")
        assert pg.evaluate("OBRA.cuanto('banos')") == 0
        pg.evaluate("() => { for (const k of ['10,20,a', '11,20,a', '12,20,b', '12,21,b']) S.obra.paredes[k] = { c: 'crema' }; S.obra.cosas = S.obra.cosas.filter(x => x.id === 'inodoro'); OBRA.prueba.rehacer(); }")
        t = pieza('lavamanos', 10, 20); assert 'Falta: puerta, inodoro' in t, t
        assert not pg.errores, pg.errores
        c.close()


def p_cafe_viva(b, url):
    """La cafetería viva (v3.68): cada imprevisto se atiende y paga una vez, las estrellas piden, pagan y agrandan la caja, y un mueble con
    candado de nivel se abre con diamantes al segundo toque."""
    c, pg = abrir(b, url); pg.evaluate(CERRAR); pg.evaluate(ARMA, SALON); pg.wait_for_timeout(500)
    toca = "document.querySelector('#pedidosCafe [data-k=\"suceso\"]').click()"; hay = '#pedidosCafe [data-k="suceso"]'
    # No sale sin nivel o sin sillas, ni antes de su hora; a su hora sale uno solo
    assert pg.evaluate("() => { SUCESOS.desde = 4; vidaCafe(); const a = !!vivo().suc; vivo().sigue = 0; S.nivel = 3; vidaCafe(); const b = !!vivo().suc; S.nivel = 20; vidaCafe(); const c = !!vivo().suc; vivo().suc = null; vivo().sigue = Date.now() + 9e9; return [a, b, c]; }") == [False, False, True]
    for t in ('derrame', 'camioneta', 'foto', 'bolso'):
        m = pg.evaluate("[S.monedas, vivo().sucesos, S.regalos.length]"); pg.evaluate("t => nuevoSuceso(t)", t); pg.wait_for_selector(hay, timeout=9000); pg.wait_for_timeout(500)
        assert pg.evaluate("$('modoBtn').classList.contains('alerta')"), t; pg.screenshot(path=str(CAPTURAS / f'viva_{t}.png'))
        pg.evaluate(toca)
        if t == 'derrame':
            for _ in range(2): pg.wait_for_timeout(250); pg.evaluate(toca)
        if t == 'foto': pg.wait_for_timeout(1100); pg.screenshot(path=str(CAPTURAS / 'viva_foto_sale.png')); pg.evaluate("document.querySelector('.fotoCafe').click()")
        if t == 'bolso':
            pg.wait_for_timeout(500); pg.screenshot(path=str(CAPTURAS / 'viva_bolso_abre.png')); otro = pg.evaluate("[...document.querySelectorAll('.bsCarta')].map(x => x.dataset.bolso).find(x => x !== vivo().suc.id)")
            pg.click(f'[data-bolso="{otro}"]'); assert pg.evaluate("vivo().sucesos") == m[1], 'pagó con la persona equivocada'; pg.evaluate("document.querySelector(`[data-bolso=\"${vivo().suc.id}\"]`).click()")
        pg.wait_for_function("n => vivo().sucesos === n", arg=m[1] + 1, timeout=6000); pg.wait_for_timeout(900)
        r = pg.evaluate("[S.monedas, vivo().suc, S.regalos.length, vivo().sigue > Date.now() + 1.9 * 3600e3]")
        assert r[1] is None and r[3] and (r[2] == m[2] + 1 if t == 'camioneta' else r[0] > m[0]), (t, m, r); pg.evaluate(CERRAR)
    # Estrellas: con lo que pide, se gana una vez, da sus diamantes y la caja guarda más
    r = pg.evaluate("() => { const d = S.diamantes; abrirEstrellas(); const antes = [!!document.querySelector('.hacer[data-estrella]'), bonoCaja()]; ESTRELLAS.niveles[0].pide = { asientos: 4 }; vidaCafe(); abrirEstrellas(); const b = document.querySelector('.hacer[data-estrella]'); b.click(); b.click(); return [...antes, S.diamantes - d, vivo().estrellas, bonoCaja()]; }")
    assert r == [False, 1, pg.evaluate('ESTRELLAS.niveles[0].diamantes'), 1, 1.1], r; pg.wait_for_timeout(900); pg.screenshot(path=str(CAPTURAS / 'viva_estrellas.png'))
    # Abrir ya: dos toques seguidos
    r = pg.evaluate("""() => { $('panel').classList.remove('ver'); S.nivel = 17; const id = Object.keys(NIVEL_MUEBLE).find(x => NIVEL_MUEBLE[x] > 17), n = ABRIR_YA(NIVEL_MUEBLE[id] - 17), d = S.diamantes, cat = CATEGORIAS.find(x => x.ids && x.ids.includes(id)); OBRA.entrar('muebles');
        const atras = document.querySelector('#obraPanel .volver'); if (atras) atras.click(); document.querySelector(`#obraPanel [data-cat="${cat.id}"]`).click(); const t = () => document.querySelector(`#obraPanel [data-mu="${id}"]`).click(); t(); const a = d - S.diamantes; t(); return [a, d - S.diamantes === n, S.abiertos, id]; }""")
    assert r[0] == 0 and r[1] and r[2] == [r[3]], r
    assert not pg.errores, pg.errores
    c.close()


PON_EVENTO = """([ev, nivel]) => { EVENTOS_EXTRA.calendario = true; EVENTO.desde = 5; EVENTO.lista.forEach(e => { delete e.desde; delete e.hasta; delete e.cada; }); const d = new Date(), dos = n => String(n).padStart(2, '0'), z = n => { const x = new Date(d); x.setDate(x.getDate() + n); return `${x.getFullYear()}-${dos(x.getMonth() + 1)}-${dos(x.getDate())}`; };
  const e = EVENTO.lista.find(x => x.id === ev); e.desde = z(0); e.hasta = z(1); S.nivel = nivel; S.evento = null; ofrecerEvento = () => {}; dibujar(); }"""


def p_historia(b, url):
    """v3.70, pedido del dueño: se crea el personaje con su nombre (o se entra a la cuenta), el principio se cuenta, y al cumplir cada misión sale su pedacito y paga.
    v3.80: la historia siempre es la de Majo; con otra cara eres su gerente, la ves desde tu lado y nadie te pide algo a ti mismo. Al terminar el principio se le pone
    nombre a la cafetería. Una partida de antes empieza la historia nueva una vez y sigue con todo lo suyo."""
    def pasa(pg):   # toca hasta el final del cuento
        pg.wait_for_function("() => cuento && !cuento.ocupado", timeout=8000)
        for _ in range(30):
            if pg.evaluate("() => !cuento || cuento.acabo"): break
            pg.click('#cuento .cuLista', position={'x': 40, 'y': 150}); pg.wait_for_timeout(430)
        pg.wait_for_selector('#cuento .cuFin', timeout=4000); pg.wait_for_timeout(600)
        fuera = pg.evaluate("() => [...document.querySelectorAll('#cuento .cuGlobo')].filter(g => { const s = g.lastElementChild.getBoundingClientRect(), r = g.getBoundingClientRect(); return s.right > r.right + 1 || s.bottom > r.bottom + 1; }).map(g => g.textContent)")
        assert not fuera, f'el texto se sale del globito: {fuera}'   # v3.89
    # Los datos: cada renglón se entiende, los dibujos están, las misiones se pueden hacer y cada quien es alguien del elenco
    c, pg = abrir(b, url)
    r = pg.evaluate("""() => { const mal = []; HISTORIA.activa = true; S.historia = { m: 0, n: 0 };
        const gente = ['majo', ...ELENCO.filter(x => x !== 'jugadora')], mira = (txt, de) => { for (const [, r] of txt.matchAll(/\{(\w+)\}/g)) if (r !== 'cafe' && !gente.includes(r)) mal.push([de, r]); for (const [, x] of txt.matchAll(/^# .*? \| (\w+) \|/gm)) if (!!archivoDe(x) === HISTORIA.porLlegar.includes(x)) mal.push([de, x, 'HISTORIA.porLlegar']); try { leerEscena(txt).forEach(f => { if (f.img && !archivoDe(f.img)) mal.push([de, f.img]); if (f.t === 'glo' && !gente.includes(f.rol)) mal.push([de, f.rol]); if (f.txt && f.txt.length > 110) mal.push([de, 'largo', f.txt]); }); } catch (e) { mal.push([de, String(e)]); } };
        mira(HISTORIA.contexto, 'contexto'); mira(HISTORIA.inicio, 'inicio'); MISIONES.forEach((m, k) => { mira(m.escena, k); if (!textoMision(m)) mal.push([k, 'sin texto']); if (!(progresoMision(m).total > 0)) mal.push([k, 'sin cuenta']); if (m.pide.tarea > TAREAS.length) mal.push([k, 'tarea']); if (m.quien !== 'guia' && !gente.includes(m.quien)) mal.push([k, m.quien]); });
        ELENCO.forEach(id => { S.perfil.avatar = AVATARES.findIndex(a => a.id === id); if (!HISTORIA.quienes[id] || !HISTORIA.colores[id] || MISIONES.some(m => pideH(m) === id || !personaH(pideH(m)))) mal.push(id); });
        return [mal, MISIONES.length]; }""")
    assert r == [[], 24], r
    c.close()
    # v4.43: comprobar las tres filas y la descripción de Mayi en iPhone SE con y sin la barra de Safari.
    for alto in (553, 667):
        c, pg = abrir(b, url, {**TELEFONO, 'viewport': {'width': 375, 'height': alto}, 'screen': {'width': 375, 'height': alto}}, guia=True, historia=True)
        pg.click('[data-cr][title="Mayi"]')
        assert pg.evaluate("() => { const t = document.querySelector('.crQuien'); return t.textContent.includes('Tía de Christian') && t.scrollWidth <= t.clientWidth + 1; }")
        r = pg.evaluate("() => { const L = $('cuento').querySelector('.cuLista'), h = L.querySelector('h2').getBoundingClientRect(), n = $('crNombre').getBoundingClientRect(), p = $('cuento').querySelector('.cuPie').getBoundingClientRect(), f = [...L.querySelectorAll('[data-cr]')]; return [h.top >= 0, n.bottom <= p.top + 1, L.scrollHeight - L.clientHeight <= 1, f.length === ELENCO.length && f.every(x => x.offsetWidth >= 44)]; }")
        assert r == [True] * 4, (alto, r); c.close()
    for aparato in (TELEFONO, IPAD):
        nom = 'ipad' if aparato is IPAD else 'tel'
        # Partida nueva: elegir, ponerse nombre, el principio y después la guía
        c, pg = abrir(b, url, aparato, guia=True, historia=True)
        assert pg.evaluate("creando() && !$('guia').classList.contains('ver')"), 'una partida nueva no empieza eligiendo personaje'
        pg.click('[data-cu=entrar]'); pg.wait_for_selector('#panel.ver'); pg.locator('#panel .cerrar').click(); pg.wait_for_timeout(500); assert pg.evaluate("creando() && !$('panel').classList.contains('ver')"), 'al cerrar la sesión no vuelve a elegir personaje'
        pg.click('[data-cr]:nth-child(2)'); pg.fill('#crNombre', 'Ana <b>'); pg.screenshot(path=str(CAPTURAS / f'historia_crea_{nom}.png')); pg.click('[data-cu=crear]')
        pasa(pg); assert pg.evaluate("[S.perfil.nombre, encargado(), S.historia, document.querySelectorAll('#cuento .cuLista b b').length]") == ['Ana <b>', 'christian', {'m': 0, 'n': 0}, 0], pg.evaluate("S.perfil")
        pg.screenshot(path=str(CAPTURAS / f'historia_inicio_{nom}.png')); pg.click('[data-cu=bautizar]'); pg.wait_for_timeout(500)
        assert pg.evaluate("() => { const L = $('cuento').querySelector('.cuLista'), p = $('cuento').querySelector('.cuPie').getBoundingClientRect(); return [L.scrollHeight - L.clientHeight <= 1, $('caNombre').getBoundingClientRect().bottom <= p.top + 1, document.querySelector('.leT b').textContent]; }") == [True, True, 'Café Majo']
        pg.click('[data-idea]:nth-child(2)'); assert pg.evaluate("document.querySelector('.leT b').textContent") == 'Dulce Marea'
        pg.fill('#caNombre', ' Sol  <i>'); pg.screenshot(path=str(CAPTURAS / f'historia_nombre_{nom}.png')); pg.click('[data-cu=nombrar]'); pg.wait_for_function("() => !enCuento() && $('guia').classList.contains('ver')", timeout=6000)
        assert pg.evaluate('[S.cafe, JSON.parse(localStorage.getItem(GUARDADO)).cafe]') == ['Sol <i>'] * 2; assert pg.evaluate("document.querySelector('#info .mision') !== null"), 'la misión no sale en la barra de abajo'
        # La misión se cumple sirviendo; el cuento sale solo, paga una vez y enseña la que sigue
        pg.evaluate("() => { S.tuto = -1; S.consejos = CONSEJOS.map(x => x.id); consejo = null; dibujarGuia(); contarSemana('servir', 2); dibujar(); }"); d = pg.evaluate('[S.monedas, MISIONES[0].premio.monedas]')
        pg.wait_for_function("() => enCuento()", timeout=9000); pasa(pg); pg.screenshot(path=str(CAPTURAS / f'historia_fin_{nom}.png'))
        assert pg.evaluate('[S.monedas, S.historia]') == [d[0] + d[1], {'m': 1, 'n': 0}], (d, pg.evaluate('[S.monedas, S.historia]'))
        pg.click('[data-cu=cobrar]'); pg.wait_for_function("() => !enCuento() && !Object.values(enCamino).some(n => n)", timeout=9000)
        # v3.88: historia y construir en una sola fila. Solo hay una a la vez; una partida de antes sigue por la primera que le falte
        assert pg.evaluate("() => { const g = [S.tarea, S.historia], ve = (t, m) => { S.tarea = t; S.historia = { m, n: 0 }; return [(tareaActual() || {}).que || null, misionDe() ? MISIONES.indexOf(misionDe()) : null]; }, r = [ve(0, 0), ve(0, 1), ve(1, 1), ve(3, 8), ve(9, 8), ve(30, 3), ve(17, 24), ve(30, 24)]; [S.tarea, S.historia] = g; return r; }") == [[None, 0], ['Mostrador y caja', None], [None, 1], ['2 plantas', None], [None, 8], [None, 3], ['60 de encanto', None], [None, None]]
        assert pg.evaluate("[FILA.filter(p => p.t !== undefined).map(p => p.t).join() === TAREAS.map((_, k) => k).join(), FILA.filter(p => p.h !== undefined).length === MISIONES.length, FILA.every(p => p.h !== undefined || CUENTO_TAREA[p.t + 1]), Object.values(CUENTO_TAREA).every(x => leerEscena(x).every(f => f.t === 'glo' ? personaH(papel(f.rol)) && f.txt.length < 110 : f.t === 'nar'))]") == [True] * 4, 'la fila de misiones o los cuentos de las tareas'
        # La ventana: cabe, enseña la de ahora y un ✓ vuelve a contar lo de antes sin pagar
        pg.evaluate("() => { $('panel').classList.remove('ver'); abrirMisiones(); }"); pg.wait_for_timeout(500); assert pg.evaluate("$('panel').scrollHeight <= $('panel').clientHeight + 1"), 'la ventana de misiones no cabe'
        pg.screenshot(path=str(CAPTURAS / f'historia_ventana_{nom}.png')); m = pg.evaluate('S.monedas'); pg.click('.hiPaso.ya'); pasa(pg); pg.click('[data-cu=volver]'); pg.wait_for_function("() => !enCuento() && document.querySelector('#panel.ver .hiCamino')", timeout=6000)
        assert pg.evaluate("[S.monedas, S.historia.m]") == [m, 1]
        # Al cobrar una tarea que la historia no pide, quien la pidió suelta su cuento; una sola vez, y lo suyo ya es suyo
        pg.evaluate("() => { $('panel').classList.remove('ver'); window.cuantoV = OBRA.cuanto; OBRA.cuanto = () => 99; S.tarea = 5; S.historia = { m: 11, n: 0 }; abrirMisiones(); }"); pg.click('#panel .hacer'); pasa(pg); assert pg.evaluate("[S.tarea, document.querySelectorAll('#cuento .cuSig').length]") == [6, 1]
        pg.click('[data-cu=tarea]'); pg.wait_for_function("() => !enCuento()", timeout=6000); pg.evaluate("() => { OBRA.cuanto = cuantoV; S.regalos = []; }"); pg.wait_for_timeout(600)
        # ⏭ lleva al final; con la siguiente ya cumplida, «Luego» la deja para después y el «!» de la libreta la recuerda
        pg.evaluate("() => { $('panel').classList.remove('ver'); S.tarea = 5; S.historia = { m: 2, n: 1 }; contarMision(); }"); pg.wait_for_function("() => cuento && !cuento.ocupado", timeout=8000); pg.click('.cuSalta'); pg.wait_for_selector('#cuento [data-cu=luego]', timeout=4000); pg.wait_for_timeout(500)
        pg.click('[data-cu=luego]'); pg.wait_for_function("() => !enCuento()", timeout=6000); pg.wait_for_timeout(3500); assert pg.evaluate("[S.historia.m, S.historia.luego, misionEspera(), enCuento()]") == [3, 1, True, False], pg.evaluate('S.historia')
        # Uniendo de verdad se cumple la de hacer una comida
        assert pg.evaluate("() => { S.historia = { m: 2, n: 0 }; S.b.fill(null); const a = misionLista(); contarHistoria('cafe', 3); const b = misionLista(); contarHistoria('cafe', 4); return [a, b, misionLista()]; }") == [False, False, True]
        assert not pg.errores, pg.errores
        c.close()
    # Una partida de antes (con la historia de antes a medias): nada de elegir personaje; al rato sale el principio nuevo, una sola vez, y lo suyo queda igual
    c, pg = abrir(b, url, TELEFONO, historia=True)
    assert pg.evaluate("[enCuento(), S.tuto]") == [False, -1]
    pg.evaluate("() => { S.nivel = 17; S.tarea = 12; S.diamantes = 50; delete S.cuento; S.historia = { m: 7, n: 2 }; S.cafe = 'Brisa y Canela'; $('panel').classList.remove('ver'); paqDesde = Date.now() - 600000; abrirRacha(); }")
    # v3.86: aunque lleve rato jugando y le salga antes el Regalo del día, el principio no pierde su turno; y la libreta lo ofrece, sin decir que ya terminó
    pg.wait_for_timeout(3200); assert not pg.evaluate("enCuento()"), 'el cuento tapó el Regalo del día'
    pg.evaluate("() => { $('panel').classList.remove('ver'); abrirMisiones(); }"); assert pg.evaluate("[$('panel').querySelector('.hacer').textContent, $('panel').scrollHeight <= $('panel').clientHeight + 1]") == ['¡Cuéntame!', True]
    pg.evaluate("$('panel').classList.remove('ver')"); pg.wait_for_function("() => enCuento()", timeout=12000); pasa(pg); pg.click('[data-cu=empezar]'); pg.wait_for_function("() => !enCuento()", timeout=6000)
    assert pg.evaluate("[S.historia.m, S.tarea, S.diamantes, S.nivel, S.cuento, S.cafe]") == [0, 12, 50, 17, 2, 'Brisa y Canela'] and not pg.errores, pg.errores
    # Cada escena con vida tiene su dibujo, y la ventana cabe en un iPhone SE (375 × 667) con la foto puesta
    assert pg.evaluate("Object.keys(VIDA_H).concat(Object.keys(PIES)).filter(x => !archivoDe(x))") == []
    pg.set_viewport_size({'width': 375, 'height': 667}); pg.evaluate("abrirMisiones()"); pg.wait_for_timeout(500); assert pg.evaluate("[$('panel').scrollHeight <= $('panel').clientHeight + 1, document.querySelector('.hiFoto').offsetHeight > 60]") == [True, True], 'la ventana de misiones no cabe en el iPhone SE'
    pg.set_viewport_size(TELEFONO['viewport'])
    # El principio se vuelve a ver desde el capítulo 1 (‹) y no cambia nada
    pg.evaluate("() => { $('panel').classList.remove('ver'); abrirMisiones(); }"); pg.click('.hiCap [data-cap="-1"]'); pg.click('[data-mis=principio]'); pg.wait_for_function("() => enCuento()", timeout=6000); pasa(pg); pg.click('[data-cu=volver]'); pg.wait_for_function("() => !enCuento()", timeout=6000)
    assert pg.evaluate("[S.historia.m, S.diamantes]") == [0, 50] and not pg.errores, pg.errores
    c.close()


def p_nombre(b, url):
    """v3.80, el dueño: «que se pueda poner nombre a la cafetería». El letrero de la entrada está desde el principio con el nombre escrito, se alumbra de noche y al tocarlo
    se cambia; el nombre sale en el telón, en la historia, en la foto y en la ventana de las estrellas, y lo que se escriba nunca se lee como código."""
    for aparato in ({**TELEFONO, 'viewport': {'width': 375, 'height': 553}, 'screen': {'width': 375, 'height': 553}}, IPAD):
        c, pg = abrir(b, url, aparato)
        pg.evaluate("() => { S.nivel = 1; S.cafe = ''; if (!enCafe()) cambiarModo(); }"); pg.wait_for_timeout(500)
        assert pg.evaluate("[nombreCafe(), cosasVivas(Date.now()).some(x => x.pieza === 'letrero')]") == ['Café Majo', True]
        pg.wait_for_function('() => !cambiando'); pg.evaluate("tocaVivo('letrero')"); pg.wait_for_selector('#caNombre'); pg.wait_for_timeout(700)
        assert pg.evaluate("ideaCafe('Christian')") == 'Christian'
        pg.fill('#caNombre', 'W' * 15)
        assert pg.evaluate("[$('caNombre').value, document.querySelector('.leT b').scrollWidth <= document.querySelector('.leT').clientWidth]") == ['W' * 12, True]
        pg.fill('#caNombre', 'Café del Mar y más'); assert pg.evaluate("[$('caNombre').value, document.querySelector('.leT b').textContent]") == ['Café del Mar', 'Café del Mar']
        assert pg.evaluate("[...document.querySelectorAll('[data-idea]')].every(b => b.textContent.length <= 12)")
        pg.screenshot(path=str(CAPTURAS / f'nombre_{aparato["viewport"]["width"]}.png')); pg.click('[data-cu=nombrar]'); pg.wait_for_function('() => !enCuento()', timeout=6000)
        assert pg.evaluate("[S.cafe, conNombres('{cafe}')]") == ['Café del Mar', '<b>Café del Mar</b>']
        # Las partidas anteriores conservan su nombre, incluso al visitarlas.
        pg.evaluate("S.cafe = 'El Rinconcito de Majo'")
        assert pg.evaluate("cafeDe(S)") == 'El Rinconcito de Majo'
        # «Dejarlo como está» no cambia nada; desde el nivel de las estrellas, se cambia con el lápiz de su ventana
        pg.evaluate("() => { S.nivel = 9; tocaVivo('letrero'); }"); pg.wait_for_selector('#panel.ver .esNombre'); pg.wait_for_timeout(500); assert pg.evaluate("$('panel').scrollHeight <= $('panel').clientHeight + 1"), 'la ventana de las estrellas no cabe'
        pg.click('.esNombre'); pg.wait_for_selector('#caNombre'); pg.wait_for_timeout(700)
        assert pg.evaluate("escritoCafe()") == 'El Rinconcito de Majo'
        pg.fill('#caNombre', 'Otro'); pg.click('[data-cu=dejar]'); pg.wait_for_function('() => !enCuento()', timeout=6000); assert pg.evaluate('S.cafe') == 'El Rinconcito de Majo'
        # Solo dos casillas de flores. Las dos de los extremos quedan libres para caminar.
        pg.evaluate(ARMA, SALON)
        pg.evaluate("""() => { S.cafe = 'Sol y Café'; vivo().estrellas = 3; vivo().camino = 3; OBRA.prueba.hora(10);
          climaFijo = { llueve: 0, charcos: 0, arco: 0 }; dibujar(); OBRA.centrar(); }""")
        pg.wait_for_timeout(1600)
        assert pg.evaluate("""() => { const [x,y] = LETRERO, r = OBRA.ruta([x-1.5,y], [x+1.5,y]);
          return !OBRA.camino().some(([u,v]) => OBRA.prueba.enJardin(u,v)) && r && r.some(p => Math.abs(p[1]-y)>.7); }""")
        assert pg.evaluate("[-2,-1,0,1].map(i => OBRA.prueba.enJardin(LETRERO[0]+i, Math.floor(LETRERO[1])))") == [False, True, True, False]
        assert pg.locator('#estrellasBtn[data-n="3"] svg').count() == 5
        ancho = aparato['viewport']['width']
        pg.screenshot(path=str(CAPTURAS / f'jardin_{ancho}.png'), scale='css')
        # El jardín de Blender se exporta a la escala de los muebles, con su base en (80, 98).
        medidas = pg.evaluate("""async () => { const im = new Image(); im.src = archivoDe('jardin_cafe_3d'); await im.decode();
          return [im.naturalWidth / FOTO_ESCALA, im.naturalHeight / FOTO_ESCALA]; }""")
        assert medidas == [160, 140], medidas
        pg.evaluate("S.cafe = 'Café del Mar'; OBRA.prueba.hora(21)")
        pg.wait_for_timeout(1000); pg.screenshot(path=str(CAPTURAS / f'jardin_noche_{ancho}.png'), scale='css')
        # Un peatón o un vehículo puede tapar el letrero y recibir el toque. Probar el cartel con la calle libre.
        pg.evaluate("S.cafe = 'Sol y Café'; paseo.length = rodando.length = 0; proximoPaseo = proximaRueda = Date.now() + 8e5; OBRA.prueba.hora(10)"); pg.wait_for_timeout(450)
        x, y, objetivo = pg.evaluate("""() => { const [x,y] = OBRA.enPantalla(...LETRERO,.62);
          return [x,y,document.elementFromPoint(x,y)?.id]; }""")
        assert objetivo == 'lienzo', (ancho, x, y, objetivo)
        pg.touchscreen.tap(x, y); pg.wait_for_selector('#panel.ver .esNombre', timeout=4000)
        pg.wait_for_timeout(1200); pg.screenshot(path=str(CAPTURAS / f'estrellas_{ancho}.png'), scale='css')
        assert pg.locator('.esFila .si').count() == 3
        pg.click('#panel .cerrar'); pg.wait_for_timeout(400)
        pg.click('#ajustesBtn'); pg.wait_for_selector('.ajustesV'); pg.click('.ajustesV .cerrar'); pg.wait_for_timeout(400)
        # El telón lo lleva, y una etiqueta escrita como nombre sale tal cual
        assert pg.evaluate("() => { S.cafe = '<img src=x>'; cambiarModo(); return [document.querySelector('#telonN b').textContent, document.querySelectorAll('#telonN img').length]; }") == ['<img src=x>', 0]
        pg.wait_for_function('() => !cambiando')
        pg.evaluate("S.cafe = 'Sol y Café'; empezarFeliz(); dibujar()"); pg.wait_for_timeout(500)
        pg.screenshot(path=str(CAPTURAS / f'tablero_estrellas_{ancho}.png'), scale='css')
        assert pg.evaluate("$('felizChip').getBoundingClientRect().right <= $('estrellasBtn').getBoundingClientRect().left")
        pg.click('#estrellasBtn'); pg.wait_for_selector('#panel.ver .esNombre')
        assert pg.locator('.esFila .si').count() == 3
        assert not pg.errores, pg.errores; c.close()


def p_eventos(b, url):
    """La fábrica de eventos (v3.69): el calendario se turna solo y a nada le falta un dibujo; cada evento cambia algo de la cafetería, se ve afuera,
    cabe en las tres pantallas, paga cada premio una sola vez y deja un recuerdo que se pone, se guarda y no se vende."""
    # 53 semanas incluyen las tres fiestas anuales aunque hoy sea el día siguiente a una de ellas.
    r = subprocess.run(['node', 'herramientas/eventos.js', '53'], cwd=str(CARPETA), capture_output=True, text=True, encoding='utf-8'); assert r.returncode == 0, r.stderr
    lineas = [x for x in r.stdout.splitlines() if x]
    nombres = {x.split('  ')[1].strip() for x in lineas}
    assert len(lineas) >= 96, len(lineas)
    assert nombres == {'¡Llegó la guagua!', 'Fiesta sorpresa', 'Recuerdos de casa', 'Feria de cometas',
                       'Noche de faroles', 'Huellas en la arena', 'San Valentín', '¡Carnaval!', 'Día de las Madres'}, nombres
    for aparato in (TELEFONO, IPAD, {**TELEFONO, 'viewport': {'width': 320, 'height': 568}, 'screen': {'width': 320, 'height': 568}}):
        c, pg = abrir(b, url, aparato); pg.evaluate(CERRAR); nom = f"{aparato['viewport']['width']}"
        for ev in ('guagua', 'cumple', 'arma', 'cometas', 'faroles', 'cava', 'amor', 'carnaval', 'madres'):
            pg.evaluate(CERRAR); pg.evaluate(PON_EVENTO, [ev, 17]); pg.evaluate('abrirEvento()'); pg.wait_for_timeout(900); pg.screenshot(path=str(CAPTURAS / f'evento_{ev}_{nom}.png'))
            r = pg.evaluate("""() => { const p = $('panel'), k = p.querySelector('.caja').getBoundingClientRect(), h = p.querySelector('h2'), q = s => [...p.querySelectorAll(s)];
              return { sobra: p.scrollHeight - p.clientHeight, dentro: k.top >= 0 && k.bottom <= innerHeight && k.left >= 0 && k.right <= innerWidth, titulo: h.scrollHeight <= h.clientHeight + 4,
                fotos: q('.pic:not(.sobreP)').filter(x => !x.querySelector('img')).map(x => x.outerHTML.slice(0, 80)), tarjeta: !$('tarjEvento').hidden, mundo: mundoEvento().length + cielosEvento().length }; }""")
            assert r['sobra'] <= 0 and r['dentro'] and r['titulo'] and not r['fotos'] and r['tarjeta'] and r['mundo'], (nom, ev, r)
        assert not pg.errores and not pg.malas, (pg.errores, pg.malas); c.close()
    c, pg = abrir(b, url); pg.evaluate(CERRAR)
    # Antes de su nivel no hay nada
    pg.evaluate(PON_EVENTO, ['guagua', 4]); assert pg.evaluate("[miEvento(), $('tarjEvento').hidden, efectoEvento('caja')]") == [None, True, 1]
    # Entrega: lo que piden se puede hacer, las cajas son distintas, se marca en el tablero y cada ronda paga una vez
    pg.evaluate(PON_EVENTO, ['guagua', 17]); assert pg.evaluate("efectoEvento('caja')") == 1.5 and pg.evaluate('efectoEvento("propina")') == 1
    for ronda in range(4):
        r = pg.evaluate("""() => { const q = S.evento.cajas, it = q.flatMap(x => x.items), dos = new Set(it.map(i => i.c + i.l)).size === it.length;
          S.b.forEach((o, i) => { if (o && o.t !== 'gen') S.b[i] = null; }); let k = 0; S.b.forEach((o, i) => { if (!o && k < it.length) S.b[i] = { t: 'obj', ...it[k++] }; }); dibujar(); abrirEvento();
          return { n: q.length, dos, pedidos: it.every(i => pedidosVisibles().has(i.c + '_' + i.l)), m: S.monedas, d: S.diamantes, s: S.album.sobres, paga: q.reduce((s, x) => s + x.monedas, 0) }; }""")
        assert r['n'] == 3 and r['dos'] and r['pedidos'] and r['paga'] > 0, r
        for k in range(3): pg.evaluate('k => entregarCaja(k)', k)
        x = pg.evaluate("[S.monedas, S.diamantes, S.album.sobres, (S.recuerdos || {}).maletas || 0, S.evento.n]"); p = pg.evaluate('k => EVENTO.entrega.premios[k]', ronda)
        assert x == [r['m'] + r['paga'] + p.get('monedas', 0), r['d'] + p.get('diamantes', 0), r['s'] + p.get('sobre', 0), int(ronda == 3), ronda + 1], (ronda, r, x, p)
        pg.wait_for_timeout(1500)
    assert pg.evaluate("[acaboEvento(miEvento()), $('tarjEvento').hidden, !!document.querySelector('.evFin')]") == [True, True, True]
    # Carrera: servir y unir suman; cada premio se cobra una vez y lo que quede sin cobrar llega solo
    pg.evaluate(CERRAR); pg.evaluate('EVENTOS_EXTRA.festival = true'); pg.evaluate(PON_EVENTO, ['faroles', 17]); r = pg.evaluate("() => { sumarEvento('servir', 3); const a = S.evento.n; sumarEvento('unir', 1); return [a, S.evento.n]; }"); assert r == [0, 1], r
    r = pg.evaluate("() => { const P = pasosEvento(miEvento().ev, S.evento); S.evento.n = P[2]; abrirEvento(); const m = S.monedas; cobrarEvento(0); cobrarEvento(0); cobrarEvento(4); return [P.length, S.monedas - m, S.evento.cob]; }")
    assert r == [6, pg.evaluate('EVENTO.carrera.premios[0].monedas'), [0]], r
    pg.evaluate("document.querySelector('.faRecarga').click()")
    assert pg.evaluate("!!document.querySelector('.recargaV') && S.evento.cob.join()==='0'")
    pg.evaluate(CERRAR); r = pg.evaluate("() => { const d = S.monedas, s = S.album.sobres; EVENTO.desde = 999; miEvento(); return [S.evento, S.monedas - d, S.album.sobres - s]; }"); assert r == [None, 0, 1], r   # el tercero es un detalle de amistad (v3.88)
    # La Feria de cometas (v3.74) tiene su ventana por capas: la cinta dice qué hacer, la que sigue va despejada y las demás tras su nube; cada canasta paga una vez,
    # ningún hilo se cruza con otro y, con movimiento reducido, nada se mueve
    VE = """() => { const q = [...document.querySelectorAll('.feCom')].sort((a, b) => a.dataset.evcob - b.dataset.evcob); return { como: q.map(x => ['ya', 'lista', 'sig', 'falta'].find(c => x.classList.contains(c))).join(' '), cinta: document.querySelector('.feCinta').innerText, cuenta: document.querySelector('.feCuenta').innerText.trim(),
      hilos: [...document.querySelectorAll('.feHilos svg')].map(x => +x.dataset.k).sort().join('') }; }"""
    pg.evaluate("() => { EVENTO.desde = 1; }"); pg.evaluate(PON_EVENTO, ['cometas', 17]); pg.evaluate('abrirEvento()'); r = pg.evaluate(VE); P = pg.evaluate('pasosEvento(miEvento().ev, S.evento)')
    assert r['como'] == 'sig falta falta falta falta falta' and r['cinta'].startswith('Sirve pedidos y gana el premio') and r['cuenta'] == f'0/{P[0]}' and r['hilos'] == '0', r
    assert pg.evaluate("premiosEvento(miEvento().ev).every((p, k) => !p.diamantes || document.querySelectorAll(`[data-evcob='${k}'] .fePila img`).length === Math.min(p.diamantes, 2) + (p.mueble ? 1 : 0))")   # «+1» enseña un solo diamante
    pg.evaluate("document.querySelector('[data-evcob=\"3\"]').click()"); r = pg.evaluate(VE); assert f'le faltan {P[3]} puntos' in r['cinta'] and pg.evaluate('S.evento.cob') == [], r
    pg.evaluate('n => { S.evento.n = n; pintarVentanaEvento(); }', P[1]); r = pg.evaluate(VE); assert r['como'] == 'lista lista falta falta falta falta' and 'Toca la canasta' in r['cinta'], r
    m = pg.evaluate("() => { const m = S.monedas, b = document.querySelector('[data-evcob=\"0\"]'); b.click(); b.click(); return S.monedas - m; }"); assert m == pg.evaluate('EVENTO.carrera.premios[0].monedas'), m
    pg.evaluate("document.querySelector('[data-evcob=\"1\"]').click()"); pg.wait_for_timeout(700); r = pg.evaluate(VE); assert r['como'] == 'ya ya sig falta falta falta' and r['hilos'] == '012' and pg.evaluate('S.evento.cob') == [0, 1], r
    pg.evaluate('n => { S.evento.n = n; pintarVentanaEvento(); for (let k = 2; k < 6; k++) cobrarEvento(k); }', P[5]); pg.wait_for_timeout(4300); r = pg.evaluate(VE); pg.screenshot(path=str(CAPTURAS / 'feria_fin.png'))
    assert r['como'] == 'ya ya ya ya ya ya' and r['cinta'].startswith('¡Todas las cometas volaron!') and r['hilos'] == '012345' and pg.evaluate("[S.recuerdos.cometa_poste, acaboEvento(miEvento())]") == [1, True], r
    assert pg.evaluate("""() => { const v = document.querySelector('.feriaV'), { u, E, c } = v._m, L = [...v.querySelectorAll('.feHilos svg')].map(x => { const n = x.lastElementChild.getAttribute('d').match(/-?[\\d.]+/g).map(Number), a = parseFloat(x.style.left) / u, b = parseFloat(x.style.top) / u; return [a, b, a + n[4], b + n[5]]; });
      const g = (a, b, c, d, e, f) => Math.sign((c - a) * (f - b) - (d - b) * (e - a)), cruza = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]) > .1 && g(...p, q[0], q[1]) !== g(...p, q[2], q[3]) && g(...q, p[0], p[1]) !== g(...q, p[2], p[3]); return L.some((p, i) => L.some((q, j) => j > i && cruza(p, q))); }""") is False
    pg.evaluate(CERRAR); pg.emulate_media(reduced_motion='reduce'); pg.evaluate('abrirEvento()'); pg.wait_for_timeout(300)
    assert pg.evaluate("document.getAnimations().filter(a => a.effect.target?.closest('.feriaV') && a.effect.getTiming().iterations === Infinity && a.playState === 'running').length") == 0; pg.emulate_media(reduced_motion='no-preference')
    pg.evaluate(CERRAR); pg.evaluate("() => { EVENTO.desde = 999; miEvento(); }")
    # El recuerdo se pone gratis, se gasta, vuelve al quitarlo y no da monedas
    r = pg.evaluate("""() => { S.recuerdos = { maletas: 1 }; const E = S.obra, m = S.monedas; E.cosas.push({ n: 9001, id: 'maletas', u: 40, v: 40, g: 0, e: 0, p: 0 }); OBRA.prueba.rehacer(); const a = MUEBLES.maletas.precio;
      OBRA.prueba.vender(9001); return [a, S.monedas - m, S.recuerdos.maletas, E.cosas.some(k => k.n === 9001)]; }"""); assert r == [0, 0, 1, False], r
    # Para mirar otro día: el juego cree que es ese día y no guarda
    c.close(); c, pg = abrir(b, url + '?dia=2026-12-16'); r = pg.evaluate("[new Date().getDate(), eventoDel(Date.now()).ev.id, nube]"); assert r == [16, 'cumple', None], r
    assert not pg.errores, pg.errores
    c.close()


def p_eventos_nuevos(b, url):
    """v3.88: Nani cava en la playa, los recuerdos de la casa y las tres fechas del año. Cada premio se paga una sola vez, nada gasta energía y lo que quedó a medias sigue ahí."""
    c, pg = abrir(b, url); pg.evaluate(CERRAR); pg.evaluate("() => { guardar = () => {}; }")
    # Las fechas: caen donde deben, nadie pierde un evento a la mitad y, si una cae encima, el de siempre ni empieza
    r = pg.evaluate("""() => { const e = t => { const x = eventoDel(new Date(t + 'T12:00')); return x ? x.ev.id : ''; }, m = []; for (let a = 2027; a < 2032; a++) { const [i, f] = EVENTO.lista.find(x => x.id === 'madres').cada(a); m.push(f.getDay() === 0 && f.getMonth() === 4 && f.getDate() > 24 && Math.round((f - i) / 864e5) === 4); }
      let corta = 0, antes = null; for (let d = new Date(2027, 0, 1, 12); d < new Date(2029, 0, 1); d.setDate(d.getDate() + 1)) { const x = eventoDel(new Date(d)); if (antes && antes.fin > +d && (!x || x.clave !== antes.clave)) corta++; antes = x; }
      return [['2027-02-09', '2027-02-10', '2027-02-14', '2027-02-16', '2027-02-20', '2027-02-21', '2027-02-27', '2027-02-28', '2027-05-30', '2027-05-31'].map(e).map(x => ['amor', 'carnaval', 'madres'].includes(x) ? x : '-'), m.every(Boolean), corta]; }""")
    assert r == [['-', 'amor', 'amor', 'amor', '-', 'carnaval', 'carnaval', '-', 'madres', '-'], True, 0], r
    # La arena: sin palas no se cava; servir trae palas; los tesoros caben, no se tocan y se hallan todos; cada playa paga una vez y la última deja la casita
    pg.evaluate(PON_EVENTO, ['cava', 17]); pg.evaluate("() => { S.mascota = null; S.recuerdos = {}; }")
    assert pg.evaluate("() => { for (let n = 0; n < 4; n++) for (let v = 0; v < 60; v++) { const q = EVENTO.cava.playas[n], P = nuevaPlaya(n), l = P.t.flatMap(t => casillasT(t, q.c)); if (P.t.length !== q.t.length || new Set(l).size !== l.length || l.some(i => i < 0 || i >= q.c * q.f)) return false; if (P.t.some(t => t[1] + tamTesoro(t)[0] > q.c)) return false; } return true; }")
    r = pg.evaluate("() => { const E = miEvento().E; E.palas = 0; abrirEvento(); cavar(0); const a = E.playa.h.length; sumarEvento('servir', 3); sumarEvento('unir', 5); const b = E.palas, e = S.energia; document.querySelector('[data-cv=\"0\"]').click(); document.querySelector('[data-cv=\"0\"]').click(); return [a, b, E.palas, E.playa.h, S.energia - e]; }"); assert r == [0, 3, 2, [0], 0], r
    pg.wait_for_timeout(900); pg.screenshot(path=str(CAPTURAS / 'cava.png'))
    for n in range(4):
        r = pg.evaluate("() => { const E = S.evento, c = EVENTO.cava.playas[E.n].c; E.palas = 60; const a = [S.monedas, S.diamantes, S.album.sobres]; for (const t of E.playa.t) for (const i of casillasT(t, c)) cavar(i); return a; }")
        pg.wait_for_function('n => S.evento.n === n && !cvPasa', arg=n + 1, timeout=15000); p = pg.evaluate('n => EVENTO.cava.premios[n]', n)
        assert pg.evaluate("[S.monedas, S.diamantes, S.album.sobres]") == [r[0] + p.get('monedas', 0), r[1] + p.get('diamantes', 0), r[2] + p.get('sobre', 0)], (n, r, p)
    assert pg.evaluate("[S.recuerdos.casita_nani, acaboEvento(miEvento()), $('tarjEvento').hidden, !!document.querySelector('.cavaV.fin .evFin')]") == [1, True, True, True]
    # Cerrar a la mitad del último hallazgo no pierde el premio: al volver a abrir se cobra
    pg.evaluate(CERRAR); pg.evaluate(PON_EVENTO, ['cava', 17]); r = pg.evaluate("() => { const E = miEvento().E, m = S.monedas; E.playa.h = E.playa.t.flatMap(t => casillasT(t, 3)); abrirEvento(); return [E.n, S.monedas - m]; }"); assert r == [1, pg.evaluate('EVENTO.cava.premios[0].monedas')], r
    # El banco: la caja da sus piezas sin energía, dos iguales se unen (con el dedo), la que pide el objeto se pone, cada una paga una vez y con la tercera se queda el mueble y sigue el otro objeto
    pg.wait_for_timeout(1200); pg.evaluate(CERRAR); pg.evaluate("() => { delete S.arma; }"); pg.evaluate(PON_EVENTO, ['arma', 17]); pg.evaluate('abrirEvento()'); pg.wait_for_timeout(500)
    r = pg.evaluate("() => { const e = S.energia; for (let k = 0; k < 14; k++) document.querySelector('.arCaja').click(); const A = S.arma; return [A.b.filter(x => x === 1).length, A.caja, A.t > 0, S.energia - e]; }"); assert r == [12, 0, True, 0], r
    pg.evaluate("() => { S.arma.b = S.arma.b.map(() => 0); S.arma.b[0] = S.arma.b[8] = 3; S.arma.b[5] = 2; pintarArma(miEvento()); }"); pg.wait_for_timeout(500)
    def arrastra(a, z):
        p = [pg.evaluate("s => { const r = document.querySelector(s).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }", s) for s in (a, z)]
        pg.mouse.move(*p[0]); pg.mouse.down(); pg.mouse.move((p[0][0] + p[1][0]) / 2, (p[0][1] + p[1][1]) / 2, steps=4); pg.mouse.move(*p[1], steps=4); pg.mouse.up(); pg.wait_for_timeout(500)
    arrastra('[data-ar="0"]', '[data-ar="8"]'); arrastra('[data-ar="5"]', '[data-ar="8"]'); r = pg.evaluate("[S.arma.b[0], S.arma.b[8], S.arma.b[5]]"); assert r == [0, 2, 4], r   # 3 + 3 = 4, y distintas cambian de lugar
    m = pg.evaluate("S.monedas"); arrastra('[data-ar="5"]', '[data-arl="0"]'); pg.wait_for_timeout(700); r = pg.evaluate("m => [S.arma.p, S.arma.b[5], S.monedas - m, S.evento.n, document.querySelector('.arHecho').className]", m); assert r == [[1, 0, 0], 0, pg.evaluate('EVENTO.arma.premios[0].monedas'), 1, 'arHecho h1'], r
    arrastra('[data-ar="8"]', '[data-arl="1"]'); assert pg.evaluate("[S.arma.b[8], S.arma.p[1]]") == [2, 0]   # una que no es, vuelve a su sitio
    # Se va el evento y vuelve: el objeto sigue por donde iba
    pg.evaluate(CERRAR); pg.evaluate(PON_EVENTO, ['arma', 17]); assert pg.evaluate("[miEvento().E.n, S.arma.p, S.arma.b[8]]") == [1, [1, 0, 0], 2]
    pg.evaluate("() => { S.recuerdos = {}; S.arma.b[0] = 5; S.arma.b[1] = 6; abrirEvento(); document.querySelector('[data-arl=\"1\"]').click(); }"); pg.wait_for_timeout(900); d = pg.evaluate("S.diamantes"); pg.evaluate("() => { const b = document.querySelector('[data-arl=\"2\"]'); b.click(); b.click(); }")
    r = pg.evaluate("d => [S.recuerdos.radio_vieja, S.arma.k, S.arma.p, S.diamantes - d, S.evento.n]", d); assert r == [1, 1, [0, 0, 0], pg.evaluate('EVENTO.arma.premios[3].diamantes'), 4], r
    pg.wait_for_function("() => document.querySelector('#cuento') && $('cuento').classList.contains('ver')", timeout=15000); pg.screenshot(path=str(CAPTURAS / 'arma_cuento.png'))
    assert not pg.errores and not pg.malas, (pg.errores, pg.malas); c.close()


def p_afuera(b, url):
    """v3.88: el caminito llega siempre de la calle a la puerta y se pone con tres toques; la gente pasa, entra y saluda; cada hora hay algo distinto; llueve afuera y el faro se enciende al final de la historia."""
    c, pg = abrir(b, url, TELEFONO); pg.evaluate(CERRAR); pg.evaluate("() => { guardar = () => {}; S.nivel = 6; S.tarea = 3; vivo().camino = 0; if (!enCafe()) cambiarModo(); climaFijo = { llueve: 0, charcos: 0, arco: 0 }; AFUERA.gente.cada = [.05, .1]; OBRA.prueba.hora(9); dibujar(); }")
    r = pg.evaluate("() => { const c = OBRA.camino(), junto = c.every((q, i) => !i || Math.abs(q[0] - c[i - 1][0]) + Math.abs(q[1] - c[i - 1][1]) === 1), p = OBRA.puerta(), f = c.at(-1); return [c.length > 1, junto, c[0][1] >= 22, Math.hypot(f[0] + .5 - p[0], f[1] + .5 - p[1]) < 1.6]; }"); assert r == [True] * 4, r
    for k in range(3):
        pg.wait_for_selector('#pedidosCafe [data-k=camino]', timeout=10000); pg.wait_for_timeout(500); pg.evaluate("document.querySelector('#pedidosCafe [data-k=camino]').click()"); pg.wait_for_function('k => vivo().camino === k', arg=k + 1, timeout=8000)
    pg.wait_for_timeout(1500); assert pg.evaluate("caminitoHecho() && !document.querySelector('#pedidosCafe [data-k=camino]')")
    # La gente: cada quien es uno solo, nadie que ya está adentro, y con su dibujo
    pg.wait_for_function("() => paseo.filter(p => p.x).length >= 2", timeout=30000); pg.screenshot(path=str(CAPTURAS / 'afuera_coco.png'))
    r = pg.evaluate("() => { const v = new Set(); for (let i = 0; i < 300; i++) { paseo.length = 0; nuevoPaseo(new Set(['mary']), Date.now()); paseo.forEach(p => { v.add(p.tipo); if (p.id === 'mary' || !DIBUJOS[hojaPaso(p.id)]) v.add('mal'); }); } paseo.length = 0; return [...v].sort(); }"); assert r == ['pasa', 'saluda'], r
    # Cada hora, lo suyo
    for h, quien in ((9, 'coco'), (15, 'juegos'), (20, 'guitarra'), (3, None)):
        pg.evaluate("h => OBRA.prueba.hora(h)", h); pg.wait_for_function("q => (horaYa ? horaYa.id : null) === q", arg=quien, timeout=8000); pg.wait_for_timeout(500); pg.screenshot(path=str(CAPTURAS / f'afuera_{h}h.png'))
    # El coco se mueve con Heriberto. El carrito se queda aun si está dentro o su hoja todavía no llegó.
    r = pg.evaluate("""async () => {
      const i = new Image(); i.src = archivoDe(COCO_HERIBERTO); await i.decode();
      const c = document.createElement('canvas').getContext('2d'), vistos = [];
      c.drawImage = (im, x, y) => vistos.push([x, y]);
      function muestra(ms, quieto = false, dentro = false, carga = false) {
        const lista = [], m = { c, hora: 9, quieto, P: OBRA.aPantalla,
          foto: id => !carga && id === COCO_HERIBERTO && i, dMundo: () => vistos.push('carrito') };
        loDeLaHora(m, ms, { ids: new Set(dentro ? ['heriberto'] : []) }, 1, lista);
        lista.forEach(x => x.f());
      }
      muestra(0); muestra(2500); muestra(5000); muestra(2500,true); muestra(2500,false,true); muestra(2500,false,false,true);
      const antes = cuadroCoco(4000); ofertaCoco = { inicio:4000, desde:antes };
      const alTocar = [cuadroCoco(4000),cuadroCoco(4850),cuadroCoco(5100)]; ofertaCoco=null;
      return [i.naturalWidth,i.naturalHeight,alTocar,vistos];
    }""")
    assert r == [2300,2720,[64,41,45],['carrito',[0,0],'carrito',[0,1360],'carrito',[0,0],'carrito',[0,0],'carrito','carrito']], r
    # Odilio y la guitarra son una sola toma. No superponer el puesto vacío ni la pose de pie.
    r = pg.evaluate("""async () => {
      const i = new Image(); i.src = archivoDe(GUITARRA_ODILIO); await i.decode();
      const c = document.createElement('canvas').getContext('2d'), vistos = [];
      c.drawImage = (im, x, y) => vistos.push([im === i, x, y]);
      function muestra(ms, quieto = false, dentro = false, carga = false) {
        const lista = [], m = { c, hora: 20, quieto, P: OBRA.aPantalla, foto: id => !carga && id === GUITARRA_ODILIO && i, dMundo: () => vistos.push('vacío') };
        loDeLaHora(m, ms, { ids: new Set(dentro ? ['odilio'] : []) }, 1, lista);
        lista.forEach(x => x.f());
        return lista.filter(x => x.g?.ref === 'hora').length === 1;
      }
      const toca = [muestra(0), muestra(550), muestra(4000), muestra(550, true), muestra(550, false, true), muestra(550, false, false, true)];
      return [i.naturalWidth, i.naturalHeight, toca.every(Boolean), vistos];
    }""")
    assert r == [2640, 2624, True, [[True, 0, 0], [True, 264, 328], [True, 0, 0], [True, 0, 0], 'vacío', 'vacío']], r
    # El clima: la mitad de las veces llueve un rato; con todo a la vez no falla nada
    r = pg.evaluate("() => { climaFijo = null; let n = 0, a = 0; const T = 864e5 * 20000; for (let i = 0; i < 4000; i++) { const x = climaDe(T + i * 6e4, 12); if (x.llueve > 0) n++; if (x.arco > 0) a++; if (Object.values(x).some(v => !(v >= 0 && v <= 1))) return 'mal'; } return [n > 50 && n < 400, a > 30]; }"); assert r == [True, True], r
    pg.evaluate("() => { climaFijo = { llueve: 1, charcos: 1, arco: 1 }; OBRA.prueba.hora(12); OBRA.pedir(); }"); pg.wait_for_timeout(900); pg.screenshot(path=str(CAPTURAS / 'afuera_lluvia.png'))
    # El faro, apagado hasta que la historia termina
    r = pg.evaluate("() => { const H = S.historia; S.historia = { ...(H || {}), m: 2 }; const a = faroEncendido(); S.historia = { ...(H || {}), m: MISIONES.length }; return [a, faroEncendido()]; }"); assert r == [False, True], r
    pg.evaluate("() => { climaFijo = { llueve: 0, charcos: 0, arco: 0 }; OBRA.prueba.hora(21); }"); pg.wait_for_timeout(900)
    assert not pg.errores and not pg.malas, (pg.errores, pg.malas); c.close()


def p_gestos(b, url):
    """Mapa de la cafetería con el dedo: un dedo lo mueve sin zoom, también si quedó un dedo «colgado» (v2.85: antes hacía zoom)
    y si el arrastre empieza sobre la burbuja de un pedido (no se va al tablero)."""
    zoom = "(() => { const a = OBRA.prueba.aPantalla(0, 0), b = OBRA.prueba.aPantalla(1, 0); return [Math.round(a[0]), +((b[0] - a[0]) / 32).toFixed(3)]; })()"
    for aparato in (TELEFONO, IPAD):
        c, pg = abrir(b, url, aparato)
        cdp = c.new_cdp_session(pg)
        def toque(tipo, x, y, i=1): cdp.send('Input.dispatchTouchEvent', {'type': tipo, 'touchPoints': [{'x': x, 'y': y, 'id': i}]})
        def arrastre(x, y):
            antes = pg.evaluate(zoom); toque('touchStart', x, y)
            for k in range(1, 9): toque('touchMove', x + k * 8, y + k * 4)
            toque('touchEnd', x + 64, y + 32); pg.wait_for_timeout(150)
            return antes, pg.evaluate(zoom)
        pg.evaluate(CERRAR)
        pg.evaluate("""() => { const q = id => CLIENTES.findIndex(c => c.id === id); guardar = () => {};
            S.pedidos = [{ items: [{ c: 'cafe', l: 1 }], monedas: 5, xp: 1, q: q('christian') }];
            S.obra.cosas.push({ n: 60, id: 'mostrador', u: 12, v: 18, g: 0, e: 0 }); S.obra.sig = 61; S.obra = JSON.parse(JSON.stringify(S.obra));
            $('app').classList.add('cafe'); OBRA.centrar(); }""")
        w, h = pg.evaluate("[innerWidth, innerHeight]")
        a, d = arrastre(w * .45, h * .55)
        assert d[1] == a[1] and d[0] != a[0], ('un dedo', a, d)
        # Dedo colgado: el mapa no recibe que se levantó (se le quita la captura y se suelta encima de otra cosa)
        pg.evaluate("() => { window.ids = []; $('lienzo').addEventListener('pointerdown', e => ids.push(e.pointerId)); }")
        toque('touchStart', w * .3, h * .45, 5); pg.wait_for_timeout(50)
        pg.evaluate("() => { $('lienzo').releasePointerCapture(ids.at(-1)); window.tapa = document.createElement('div'); Object.assign(tapa.style, { position: 'fixed', inset: '0', zIndex: 99 }); document.body.append(tapa); }")
        toque('touchEnd', w * .3, h * .45, 5); pg.evaluate("() => tapa.remove()")
        a, d = arrastre(w * .45, h * .55)
        assert d[1] == a[1] and d[0] != a[0], ('después de un dedo colgado', a, d)
        # Arrastrar desde un cliente mueve el mapa sin abrir el pedido
        pg.evaluate("OBRA.centrar()")
        pg.wait_for_function("() => document.querySelectorAll('#pedidosCafe .toqueCliente').length === 1", timeout=10000)
        bb = pg.locator('#pedidosCafe .toqueCliente').bounding_box()
        a, d = arrastre(bb['x'] + bb['width'] / 2, bb['y'] + bb['height'] / 2)
        pg.wait_for_timeout(500)
        assert d[0] != a[0] and pg.evaluate("enCafe()"), ('desde un cliente', a, d)
        assert not pg.errores, pg.errores
        c.close()


# Elige una herramienta de construir; Pared, Puertas, Pintar y Piso están dentro de Obra (v3.03)
HERRAMIENTA = """h => { const b = document.querySelector(`#obraAbajo [data-h="${h}"]`); if (b) return b.click();
    document.querySelector('#obraAbajo [data-h="obra"]').click(); document.querySelector(`#obraPanel [data-ob="${h}"]`).click(); }"""


def p_obra_hud(b, url):
    """Construir (v2.92): Puertas, Pintar, Piso y Pared con tarjetas dibujadas como los muebles; Quitar también quita piso
    (un toque una casilla, arrastrando un rectángulo; sin cobrar) y deshacer lo devuelve."""
    c, pg = abrir(b, url, TELEFONO)
    pg.evaluate(CERRAR)
    pg.evaluate("() => { guardar = () => {}; S.obra.intro = 1; S.obra.cosas = []; S.obra = JSON.parse(JSON.stringify(S.obra)); $('app').classList.add('cafe'); OBRA.centrar(); OBRA.entrar('mirar'); $('panel').classList.remove('ver'); }")
    cuantas = {'puertas': 4, 'pintar': pg.evaluate("ACABADOS.length"), 'piso': pg.evaluate("PISOS.length") + 1, 'pared': 1}
    for h, n in cuantas.items():
        pg.evaluate(HERRAMIENTA, h); pg.wait_for_timeout(300)
        r = pg.evaluate("""() => [...document.querySelectorAll('#obraPanel .carta canvas')].map(lz => {
            const d = lz.getContext('2d').getImageData(0, 0, 128, 128).data; let n = 0; for (let i = 3; i < d.length; i += 4) n += d[i] > 0; return n; })""")
        assert len(r) == n and min(r) > 500, (h, r)   # cada tarjeta trae su dibujo
        assert pg.evaluate("document.querySelector('#obraHerr button.si').dataset.h") == 'obra', h   # dentro de Obra, Obra sigue marcada
    # v3.03: cuatro herramientas; Obra muestra sus cuatro partes dibujadas y ‹ vuelve a ellas; una tarea que pide pintura abre ahí
    assert pg.evaluate("[...document.querySelectorAll('#obraAbajo [data-h]')].map(b => b.dataset.h)") == ['mirar', 'obra', 'muebles', 'quitar']
    pg.evaluate("() => document.querySelector('#obraPanel .volver').click()"); pg.wait_for_timeout(300)
    r = pg.evaluate("""() => [...document.querySelectorAll('#obraPanel .cat')].map(b => { const d = b.querySelector('canvas').getContext('2d').getImageData(0, 0, 128, 128).data;
        let n = 0; for (let i = 3; i < d.length; i += 4) n += d[i] > 0; return [b.dataset.ob, n > 500]; })""")
    assert r == [['pared', True], ['puertas', True], ['pintar', True], ['piso', True]], r
    assert pg.evaluate("OBRA.prueba.herramienta()") == 'obra'
    pg.evaluate("() => OBRA.entrar('pintar')"); pg.wait_for_timeout(300)
    assert pg.evaluate("document.querySelector('#obraHerr button.si').dataset.h") == 'obra' and pg.locator('#obraPanel .carta').count() == pg.evaluate("ACABADOS.length")
    # v3.31 (video de Majo: en el iPhone la lista casi no se movía): con el dedo, en arco y empezando sobre una tarjeta, la lista sigue al dedo
    # y al soltar sigue un poquito (impulso); un toque sin moverse sí escoge la tarjeta
    cdp = c.new_cdp_session(pg)
    # Cada paso lleva su hora (uno cada 16 ms): si entre el último y soltar pasan más de 60 ms, el juego entiende que el dedo se detuvo
    # y no da impulso, y con la PC ocupada la prueba fallaba por eso
    hora = [time.time()]
    def toque(tipo, x, y):
        hora[0] += .016; cdp.send('Input.dispatchTouchEvent', {'type': tipo, 'timestamp': hora[0], 'touchPoints': [] if tipo == 'touchEnd' else [{'x': x, 'y': y, 'id': 1}]})
    bb = pg.locator('#obraPanel .carta').nth(2).bounding_box(); x, y = bb['x'] + bb['width'] / 2, bb['y'] + bb['height'] / 2
    toque('touchStart', x, y)
    for k in range(1, 11): toque('touchMove', x - 15 * k, y - 14 * k + k * k * 1.2); pg.wait_for_timeout(16)
    toque('touchEnd', 0, 0); pg.wait_for_timeout(800)
    r = pg.evaluate("[$('obraPanel').scrollLeft, OBRA.prueba.herramienta()]")
    assert r[0] >= 175 and r[1] == 'pintar', ('el dedo no desliza la lista (150 del arrastre + impulso)', r)
    antes = pg.evaluate("document.querySelector('#obraPanel .carta.si').dataset.ac")
    bb = pg.locator('#obraPanel .carta').nth(4).bounding_box(); x, y = bb['x'] + bb['width'] / 2, bb['y'] + bb['height'] / 2
    toque('touchStart', x, y); toque('touchMove', x + 3, y + 2); toque('touchEnd', 0, 0); pg.wait_for_timeout(300)
    assert pg.evaluate("document.querySelector('#obraPanel .carta.si').dataset.ac") != antes, 'un toque no escogió la pintura'
    pg.evaluate(HERRAMIENTA, 'quitar'); pg.wait_for_timeout(300)
    en = """(k => { const [u, v] = k.split(',').map(Number), [x, y] = OBRA.prueba.aPantalla(u + .5, v + .5), r = $('lienzo').getBoundingClientRect(); return [r.left + x * ESC, r.top + y * ESC]; })"""
    ks = pg.evaluate("Object.keys(S.obra.pisos)"); us = [int(k.split(',')[0]) for k in ks]; vs = [int(k.split(',')[1]) for k in ks]
    u, v = (min(us) + max(us)) // 2, (min(vs) + max(vs)) // 2
    m0 = pg.evaluate("S.monedas")
    x, y = pg.evaluate(en + f"('{u},{v}')"); pg.mouse.click(x, y); pg.wait_for_timeout(200)
    assert len(pg.evaluate("Object.keys(S.obra.pisos)")) == len(ks) - 1 and pg.evaluate(f"!S.obra.pisos['{u},{v}']"), 'un toque no quitó el piso'
    (xa, ya), (xz, yz) = pg.evaluate(en + f"('{u - 1},{v + 1}')"), pg.evaluate(en + f"('{u + 1},{v + 1}')")
    pg.mouse.move(xa, ya); pg.mouse.down(); pg.mouse.move(xz, yz, steps=8); pg.mouse.up(); pg.wait_for_timeout(200)
    assert len(pg.evaluate("Object.keys(S.obra.pisos)")) == len(ks) - 4 and pg.evaluate("S.monedas") == m0, 'arrastrar no quitó el rectángulo de piso'
    pg.evaluate("() => { OBRA.deshacer(); OBRA.deshacer(); }")
    assert len(pg.evaluate("Object.keys(S.obra.pisos)")) == len(ks), 'deshacer no devolvió el piso'
    assert not pg.errores, pg.errores
    c.close()


def p_puertas(b, url):
    """Puertas y ventanas como muebles (v2.96): la nueva sale en una pared con ✓/✕/🎨 y se arrastra con el dedo a otra; ✓ cobra;
    tocar una puesta la levanta (moverla no cobra, 🗑️ devuelve lo que costó); ✕ no pone nada; con Mirar también se levanta; deshacer vuelve."""
    en = "(([u, v, h]) => { const [x, y] = OBRA.prueba.aPantalla(u, v, h), r = $('lienzo').getBoundingClientRect(); return [r.left + x * ESC, r.top + y * ESC]; })"
    centro = "(k => { const [a, b, e] = k.split(','); return e === 'a' ? [+a + .5, +b, 1.1] : [+a, +b + .5, 1.1]; })"
    libres = """() => { const r = $('lienzo').getBoundingClientRect(), y0 = $('obraArriba').getBoundingClientRect().bottom + 20, y1 = $('obraAbajo').getBoundingClientRect().top - 20;
      return Object.entries(S.obra.paredes).filter(([k, w]) => !w.a).map(([k]) => { const [x, y] = OBRA.prueba.aPantalla(...CENTRO(k));
        return [k, r.left + x * ESC, r.top + y * ESC, OBRA.prueba.paredEn(x, y)]; }).filter(([k, X, Y, g]) => g === k && Y > y0 && Y < y1 && X > 20 && X < innerWidth - 20); }""".replace('CENTRO', centro)
    c, pg = abrir(b, url, TELEFONO)
    cdp = c.new_cdp_session(pg)
    def toque(tipo, x, y): cdp.send('Input.dispatchTouchEvent', {'type': tipo, 'touchPoints': [] if tipo == 'touchEnd' else [{'x': x, 'y': y, 'id': 1}]})
    def tocar(x, y): toque('touchStart', x, y); toque('touchEnd', x, y); pg.wait_for_timeout(150)
    def arrastrar(x0, y0, x1, y1):
        toque('touchStart', x0, y0)
        for k in range(1, 13): toque('touchMove', x0 + (x1 - x0) * k / 12, y0 + (y1 - y0) * k / 12)
        toque('touchEnd', x1, y1); pg.wait_for_timeout(200)
    def boton(a): pg.locator(f'#anillo [data-a="{a}"]').click(); pg.wait_for_timeout(150)
    def herramienta(h): pg.evaluate(HERRAMIENTA, h); pg.wait_for_timeout(200)
    mano = lambda: pg.evaluate("OBRA.prueba.enLaMano()")
    pared = lambda k: pg.evaluate(f"S.obra.paredes['{k}']")
    pg.evaluate(CERRAR)
    pg.evaluate("() => { guardar = () => {}; letreroLogro = () => {}; S.monedas = 1000; S.obra.intro = 1; S.obra = JSON.parse(JSON.stringify(S.obra)); $('app').classList.add('cafe'); OBRA.centrar(); OBRA.entrar('mirar'); $('panel').classList.remove('ver'); }")
    pg.wait_for_timeout(300)
    inicio, m0 = pg.evaluate("JSON.stringify(S.obra.paredes)"), pg.evaluate("S.monedas")
    herramienta('puertas')
    pg.locator('#obraPanel [data-ab="ventana"]').click(); pg.wait_for_timeout(200)
    m = mano(); assert m and m['a'] == 'ventana' and m['de'] is None and not pared(m['clave']).get('a'), m
    assert sorted(pg.evaluate("[...document.querySelectorAll('#anillo [data-a]')].map(b => b.dataset.a)")) == ['color', 'listo', 'poner']
    assert pg.evaluate("S.monedas") == m0, 'cobró antes del ✓'
    x0, y0 = pg.evaluate(en + "(" + centro + f"('{m['clave']}'))")
    dest = [l for l in pg.evaluate(libres) if l[0] != m['clave'] and abs(l[1] - x0) + abs(l[2] - y0) > 150][0]
    arrastrar(x0, y0, dest[1], dest[2]); assert mano()['clave'] == dest[0], 'arrastrada no se pasó a la otra pared'
    boton('color'); boton('poner')
    assert mano() is None and pared(dest[0]).get('a') == 'ventana' and pared(dest[0]).get('e') == 1 and pg.evaluate("S.monedas") == m0 - 30, pared(dest[0])
    tocar(dest[1], dest[2]); assert mano()['de'] == dest[0], 'tocar la puesta no la levantó'
    otra = [l for l in pg.evaluate(libres) if abs(l[1] - dest[1]) + abs(l[2] - dest[2]) > 150][0]
    arrastrar(dest[1], dest[2], otra[1], otra[2]); boton('poner')
    assert not pared(dest[0]).get('a') and pared(otra[0]).get('a') == 'ventana' and pg.evaluate("S.monedas") == m0 - 30, 'moverla no la movió (o cobró)'
    tocar(otra[1], otra[2]); boton('vender')
    assert not pared(otra[0]).get('a') and pg.evaluate("S.monedas") == m0, '🗑️ no la quitó o no devolvió'
    tocar(otra[1], otra[2]); boton('listo')
    assert not pared(otra[0]).get('a') and pg.evaluate("S.monedas") == m0, '✕ puso algo'
    herramienta('mirar'); tocar(otra[1], otra[2]); assert mano() is None, 'con Mirar, una pared lisa no se levanta'
    herramienta('puertas'); pg.locator('#obraPanel [data-ab="puerta"]').click(); pg.wait_for_timeout(200); k = mano()['clave']; boton('poner')
    herramienta('mirar'); x, y = pg.evaluate(en + "(" + centro + f"('{k}'))"); tocar(x, y)
    assert mano() and mano()['de'] == k, 'con Mirar no se levantó la puerta'
    boton('listo')
    for _ in range(5): pg.evaluate("OBRA.deshacer()")
    assert pg.evaluate("JSON.stringify(S.obra.paredes)") == inicio and pg.evaluate("S.monedas") == m0, 'deshacer no volvió al principio'
    assert not pg.errores, pg.errores
    c.close()


def p_construir(b, url):
    """Cafetería que se construye: la tarea se cumple sola y se cobra, deshacer devuelve las monedas y una partida vieja recupera lo de las tareas viejas."""
    for aparato, nombre in ((TELEFONO, 'telefono'), (IPAD, 'ipad')):
        c, pg = abrir(b, url, aparato)
        pg.evaluate(CERRAR)
        pg.evaluate("() => { S.monedas = 500; dibujarBarra(); OBRA.entrar('muebles'); $('panel').classList.remove('ver'); }")
        pg.wait_for_timeout(200)
        # El mueble nuevo sale solo en un sitio libre (lo de encima, sobre el mostrador)
        # (el catálogo abre en la categoría que pide la tarea; si no, se toca la de la barra) y se pone con el ✓ del anillo
        pg.evaluate("() => { const b = document.querySelector('#obraPanel [data-cat=\"barra\"]'); if (b) b.click(); }"); pg.wait_for_timeout(80)
        for id in ('mostrador', 'caja'):
            pg.click(f'#obraPanel [data-mu="{id}"]'); pg.wait_for_timeout(80); pg.click('#anillo [data-a="poner"]'); pg.wait_for_timeout(80)
        r = pg.evaluate("() => ({ cosas: S.obra.cosas.map(k => k.id), monedas: S.monedas, estado: estadoTarea(), propina: OBRA.propina() })")
        assert r == {'cosas': ['mostrador', 'caja'], 'monedas': 420, 'estado': 'cobrar', 'propina': 1}, r
        # Los muebles 3D (foto) tienen su imagen en cada color y giro (en la lista y en la carpeta)
        r = pg.evaluate("""async () => {
            const faltan = [];
            for (const [id, d] of Object.entries(MUEBLES)) if (d.foto) {
                const f = FOTOS[d.foto];
                if (!f) { faltan.push(id); continue; }
                if (d.tonos && (d.tonos.length !== 3 || d.tonos.some(t => !f.colores.includes(t)))) faltan.push(`${id} tonos`);
                for (const color of f.colores) for (let g = 0; g < f.giros.length; g++) {
                    const a = archivoDe(`m3d_${d.foto}_${color}_g${g}`);
                    if (!a || !(await fetch(a)).ok) faltan.push(`${id} ${color} ${g}`);
                }
            }
            return faltan;
        }""")
        assert r == [], r
        pg.screenshot(path=str(CAPTURAS / f'construir_{nombre}.png'))
        r = pg.evaluate("() => { const b = $('obraTarea'); return [b.classList.contains('lista'), b.innerText.includes('Cobrar'), b.scrollWidth <= b.clientWidth]; }")
        assert r == [True, True, True], ('el botón de cobrar la tarea sale cortado (v3.87)', r)
        pg.click('#obraTarea', force=True); pg.wait_for_timeout(200); pg.click('#panel .hacer'); pg.wait_for_timeout(300)
        assert pg.evaluate("[S.tarea, S.regalos.some(r => r.id === 'cofre_1')]") == [1, True], 'no se cobró la tarea'
        pg.click('#bDeshacer'); pg.wait_for_timeout(100)
        assert pg.evaluate("[S.obra.cosas.length, S.monedas]") == [1, 450], 'deshacer no quitó la caja ni devolvió sus monedas'
        assert not pg.errores, pg.errores
        c.close()
    # Partida de antes (formato 4) con 5 tareas hechas: se devuelven 60 + 105 + 150 + 210 + 270 = 795 monedas y las tareas empiezan de nuevo
    c, pg = abrir(b, url)
    pg.evaluate("() => { const g = JSON.parse(JSON.stringify(S)); g.formato = 4; g.tarea = 5; g.monedas = 100; g.estilos = {}; delete g.obra; localStorage.setItem(GUARDADO, JSON.stringify(g)); guardar = () => {}; }")
    pg.reload(); pg.wait_for_function('() => typeof S !== "undefined" && !document.getElementById("carga")', timeout=60000)
    r = pg.evaluate("() => [S.monedas, S.tarea, S.formato, S.obra.devuelto, Object.keys(S.obra.paredes).length]"); FORMATO = pg.evaluate("FORMATO_PARTIDA")
    assert r == [895, 0, FORMATO, 795, 18], r
    assert not pg.errores, pg.errores
    c.close()


def p_actualiza(b, url):
    """Al publicar, el juego se recarga solo y tiene que traer TODOS los archivos nuevos. En v2.68 salía la página nueva
    con el código viejo (GitHub deja guardar cada archivo 10 minutos) y los botones nuevos no respondían."""
    import os, shutil, tempfile
    tmp = Path(tempfile.mkdtemp())
    copia = tmp / 'juego'
    shutil.copytree(CARPETA, copia, ignore=shutil.ignore_patterns('.git', 'taller', 'pruebas', 'node_modules'))
    archivos = {n: (copia / n).read_text(encoding='utf-8') for n in ('config.js', 'index.html', 'js/cafeteria.js')}

    class ComoGitHub(Silencioso):
        def end_headers(self):
            self.send_header('Cache-Control', 'max-age=600')
            super().end_headers()
    srv = socketserver.ThreadingTCPServer(('127.0.0.1', 0), partial(ComoGitHub, directory=str(copia)))
    srv.handle_error = lambda *a: None
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    dir_ = f'http://127.0.0.1:{srv.server_address[1]}/'
    listo = '() => typeof S !== "undefined" && !document.getElementById("carga")'
    try:
        for sw in ('allow', 'block'):   # con y sin service worker (el navegador de dentro de otra app no lo tiene)
            antes = time.time() - 1000
            for n, t in archivos.items():
                (copia / n).write_text(t, encoding='utf-8'); os.utime(copia / n, (antes, antes))
            c = b.new_context(service_workers=sw, **TELEFONO)
            pg = c.new_page()
            errores = []
            pg.on('pageerror', lambda e: errores.append(str(e)))
            pg.goto(dir_); pg.wait_for_function(listo, timeout=60000); pg.wait_for_timeout(800)
            pg.reload(); pg.wait_for_function(listo, timeout=60000); pg.wait_for_timeout(800)
            # Se publica una versión nueva: cambian config.js, index.html y js/cafeteria.js
            (copia / 'config.js').write_text(re.sub(r"const VERSION = '[^']*';", "const VERSION = 'prueba nueva';", archivos['config.js'], count=1), encoding='utf-8')
            (copia / 'index.html').write_text(archivos['index.html'].replace('<body>', '<body><i id="marcaNueva" hidden></i>', 1), encoding='utf-8')
            (copia / 'js/cafeteria.js').write_text(archivos['js/cafeteria.js'] + chr(10) + 'window.MARCA_NUEVA = 1;' + chr(10), encoding='utf-8')
            with pg.expect_navigation(timeout=20000):
                pg.evaluate('() => { ultimaRevision = 0; revisarVersion(); }')
            pg.wait_for_function(listo, timeout=60000)
            d = pg.evaluate("() => [VERSION, !!document.getElementById('marcaNueva'), window.MARCA_NUEVA === 1]")
            assert d == ['prueba nueva', True, True], f'sw={sw}: quedó mezclado (versión, página nueva, código nuevo) = {d}'
            assert not errores, errores
            c.close()
    finally:
        srv.shutdown()
        shutil.rmtree(tmp, ignore_errors=True)


def p_amigos(b, url):
    """La gente de la bahía (v3.88): todos tienen lo suyo, un regalo sube la amistad, los premios se cobran una vez y los momentos se ven otra vez."""
    c, pg = abrir(b, url, TELEFONO); pg.evaluate(CERRAR)
    falta = pg.evaluate("""() => { const m = []; for (const id of gentePueblo().concat('majo')) { const G = AMISTAD.gente[id]; if (!G || !G.fav || G.dice.length !== 3 || G.momentos.length !== 2) { m.push(id); continue; }
        if (!archivoDe('rincon_' + id) || !RINCON[id]) m.push('rincon ' + id);
        for (const M of G.momentos) { if (!archivoDe(M.dib)) m.push(M.dib); if (!leerEscena(M.escena).some(f => f.t === 'rec' && f.img === M.dib)) m.push('escena ' + M.nombre); } }
      for (const d of DETALLES) if (!archivoDe('detalle_' + d)) m.push(d);
      for (let nv = 2; nv <= AMISTAD.niveles.length; nv++) if (!AMISTAD.premios[nv] === (AMISTAD.momentos[nv] === undefined)) m.push('nivel ' + nv); return m; }""")
    assert not falta, falta
    # Antes de su nivel no hay botón; servir suma una sola vez al día por persona
    r = pg.evaluate("""() => { S.nivel = AMISTAD.desde - 1; pintarAmigosBtn(); const a = $('amigosBtn').hidden; S.nivel = 12; S.amigos = null; pintarAmigosBtn();
      sirveAmigo('mary'); sirveAmigo('mary'); const p = amigoDe('mary').pts; amigoDe('mary').dia = 'ayer'; sirveAmigo('mary'); return [a, $('amigosBtn').hidden, p, amigoDe('mary').pts]; }""")
    assert r == [True, False, 1, 2], r
    # Por la pantalla: tocarlo, su favorito vale más, el premio del nivel se cobra una sola vez y lo que falta no se cobra
    pg.evaluate("() => { if (!enCafe()) cambiarModo(); }"); pg.wait_for_timeout(1500)
    pg.evaluate("() => { S.amigos = null; Object.assign(amigosS().r, { ramo: 1, coco: 2, libro: 0 }); }")
    pg.click('#amigosBtn'); assert pg.locator('.amTarj').count() == 11
    pg.click('[data-amigo=mayi]')
    assert pg.locator('.amReg.fav').get_attribute('data-amreg') == 'pulsera'
    assert pg.evaluate("() => {const p = [{id:'christian'}, {id:'mayi'}]; return sobremesa(p,0)[1].includes('tía') && p[0].id === 'mayi';}")
    pg.click('[data-amvolver]')
    pg.click('[data-amigo=christian]'); d = pg.evaluate('S.diamantes'); m = pg.evaluate('S.monedas')
    pg.click('[data-amreg=ramo]'); assert pg.evaluate("[amigoDe('christian').pts, S.amigos.r.ramo]") == [0, 1]
    pg.click('[data-amdar]'); assert pg.evaluate("[amigoDe('christian').pts, S.amigos.r.ramo, nivelAmigo('christian')]") == [2, 0, 1]
    pg.click('[data-amreg=coco]'); pg.click('[data-amdar]'); pg.click('.amFiesta [data-amfin]'); assert pg.evaluate("[amigoDe('christian').pts, nivelAmigo('christian'), amigoDe('christian').fav]") == [8, 3, 1]
    assert pg.locator('[data-amreg=coco].fav').count() == 1
    pg.click('[data-amreg=libro]'); assert pg.evaluate("amigoDe('christian').pts") == 8, 'sin regalos no suma'
    for _ in range(2): pg.click('[data-ampaso="2"]')
    pg.click('[data-ampaso="4"]'); assert pg.evaluate('[S.monedas, S.diamantes]') == [m + pg.evaluate('AMISTAD.premios[2].monedas'), d]
    # El momento: paga la primera vez, queda en su marco y se ve otra vez desde el librito sin pagar
    for vez in (1, 2):
        if vez == 2:
            pg.click('[data-amvolver]'); pg.click('[data-ammom]'); assert pg.locator('.amMom').count() == 22 and pg.locator('.amMom.ya').count() == 1
        pg.click('[data-ampaso="3"]' if vez == 1 else '.amMom.ya'); pg.wait_for_selector('.cuSalta'); pg.wait_for_function('() => cuento && !cuento.ocupado'); pg.click('.cuSalta')
        pg.click('[data-cu=amigo]'); pg.wait_for_function("() => !cuento && $('panel').classList.contains('ver')"); pg.wait_for_timeout(1200)
        assert pg.evaluate('S.diamantes') == d + pg.evaluate('AMISTAD.momento.diamantes'), vez
        assert pg.locator('.momentosV').count() == vez - 1
        if vez == 1: assert pg.locator('[data-ampaso="3"].ya .amQue img').count() == 2, 'el momento visto va en su marco'
    assert not pg.errores, pg.errores
    c.close()
    # Cabe sin deslizar en el iPhone SE
    c, pg = abrir(b, url, {**TELEFONO, 'viewport': {'width': 375, 'height': 553}, 'screen': {'width': 375, 'height': 553}}); pg.evaluate(CERRAR)
    pg.evaluate("() => { S.nivel=12; S.amigos=null; S.monedas=510; S.diamantes=10; abrirAmigos(); }")
    pg.click('[data-amtienda]'); pg.click('[data-amcompra="0"]')
    pg.click('[data-amfin]'); pg.click('[data-amtienda]')
    assert pg.is_disabled('[data-amcompra="0"]')
    for precio in (60, 70, 80, 90, 100, 110):
        assert pg.inner_text('[data-amcompra="1"] b').strip().endswith(str(precio))
        pg.click('[data-amcompra="1"]')
    assert pg.is_disabled('[data-amcompra="1"]')
    pg.click('[data-amcompra="2"]'); pg.click('[data-amcompra="3"]')
    assert pg.evaluate("[S.monedas,S.diamantes,S.amigos.r.pulsera,S.amigos.r.ramo,S.amigos.r.coco]") == [0,0,8,2,1]
    pg.evaluate("() => { S.amigos.tienda.dia='ayer'; pintarTiendaAmigos(); }")
    assert pg.is_enabled('[data-amcompra="0"]') and pg.is_enabled('[data-amcompra="1"]')
    for f in ("abrirAmigos()", "abrirMomentos()", "visitarAmigo('mary')"):
        pg.evaluate(f"() => {{ S.nivel = 12; {f}; }}"); pg.wait_for_timeout(900); r = pg.evaluate("$('panel').scrollHeight - $('panel').clientHeight"); assert r <= 1, (f, r)
        pg.screenshot(path=str(CAPTURAS / f"amigos_{f[:9]}.png"))
    assert not pg.errores, pg.errores
    c.close()


def p_llegada(b, url):
    """Nani no está desde el principio (v3.84, el dueño: «Nani no estar desde el principio… mejora eso en la historia»): no se ve en ningún lado hasta su misión;
    ahí sale una canasta que se mueve y, al ir a ver, la escena: 3 toques, sale, pide cariño y se le pone nombre. Con poco movimiento también, y se puede dejar para luego."""
    pone = """k => { guardar = () => {}; $('cuento').className = ''; $('cuento').innerHTML = ''; cuento = null; S.tuto = -1; S.cafe = 'Café de prueba'; S.cuento = HISTORIA.version; S.nivel = 6; S.monedas = 0; S.mascota = null;
      const E = obraNueva(); E.intro = 1; S.obra = E; window.K = MISIONES.findIndex(m => m.pide.perrita); S.historia = { m: K + k, n: 0 }; consejo = null; vidaHistoria = () => {}; dibujar();
      document.querySelectorAll('.ver').forEach(e => ['panel', 'premio'].includes(e.id) && e.classList.remove('ver')); $('app').classList.add('cafe'); OBRA.centrar(); dibujarCafe(); pintarPerroBtn(); }"""
    boton = "() => { const b = $('perroBtn'), r = b.getBoundingClientRect(), c = $('fthorno').getBoundingClientRect(); return [r.width > 0, b.classList.contains('misterio'), !!b.querySelector('.naniQ'), Math.round(c.top), Math.floor(r.height)]; }"
    for aparato, quieto in ((TELEFONO, False), ({**TELEFONO, 'viewport': {'width': 375, 'height': 667}}, True)):
        c, pg = abrir(b, url, {**aparato, 'service_workers': 'block', **({'reduced_motion': 'reduce'} if quieto else {})}, historia=True)
        fallan = []; c.route('**/llega_manta.webp*', lambda ruta: (fallan.append(1), ruta.abort())[1] if len(fallan) < 2 else ruta.continue_())   # la manta falla dos veces: se vuelve a pedir
        pg.evaluate(pone, -1); pg.wait_for_timeout(300); antes = pg.evaluate(boton)
        assert antes[:3] == [False, False, False], ('se ve antes de su misión', antes)
        r = pg.evaluate("() => { const t = textoMision(MISIONES[K]), n = ALBUM.temporadas.flatMap(todasCartas).filter(x => /perr|nani/i.test(x.nombre)).length; return [/perr/i.test(t), n]; }")
        assert r == [False, 0], ('algo la cuenta antes de tiempo', r)
        # Quien ya la tenía la sigue viendo, vaya por donde vaya la historia
        r = pg.evaluate("() => { S.mascota = perritaNueva('Luna'); S.historia.m = 0; pintarPerroBtn(); const b = $('perroBtn'), x = [!b.hidden, b.classList.contains('misterio'), b.querySelector('.nom').textContent]; S.mascota = null; return x; }")
        assert r == [True, False, 'Luna'], r
        pg.evaluate(pone, 0); pg.wait_for_timeout(300); r = pg.evaluate(boton)
        assert r[:3] == [True, True, False] and r[3] >= antes[3] + r[4], ('la canasta de su misión', antes, r)
        # Luego: se cierra sin guardar nada y la canasta sigue ahí
        pg.evaluate("irMision(MISIONES[K])"); pg.click('#cuento .cuSalta'); pg.wait_for_timeout(700); pg.click('.llLuego'); pg.wait_for_function('() => !enCuento()'); pg.wait_for_timeout(700)
        assert pg.evaluate("[S.mascota, escenaL, $('perroBtn').classList.contains('misterio')]") == [None, None, True]
        # La escena entera
        pg.click('#perroBtn', force=True); pg.wait_for_function("() => escenaL && escenaL.paso === 'canasta'"); w, h = pg.evaluate('[innerWidth, innerHeight]')
        # Las mariposas de la escena pueden terminar de cargar después de abrirse la canasta.
        pg.wait_for_function("() => [...document.querySelectorAll('.llEsc img')].every(i => i.complete && i.naturalWidth)", timeout=12000)
        falla = pg.evaluate("() => [...document.querySelectorAll('.llEsc img')].filter(i => !i.naturalWidth).map(i => i.src)"); assert not falla and len(fallan) == 2 and pg.evaluate("document.querySelectorAll('.llEsc > img, .llBulto > img').length") == 5, (falla, fallan)
        assert pg.evaluate("getComputedStyle(document.querySelector('.llNani')).transform") != 'none', 'se ve antes de destapar la canasta'
        pg.screenshot(path=str(CAPTURAS / f'llegada_canasta_{w}.png'))
        for k in range(3): pg.mouse.click(w / 2, h * .62); pg.wait_for_timeout(350)
        pg.wait_for_selector('.llNube', timeout=20000); pg.wait_for_timeout(500)
        assert pg.evaluate("[escenaL.c.pose, !!document.querySelector('.ll_lazo'), document.querySelector('.llHueco').classList.contains('fuera')]") == ['feliz', False, True]
        r = pg.evaluate("() => { const n = document.querySelector('.llNani').getBoundingClientRect(), g = document.querySelector('.llNube').getBoundingClientRect(); return [n.left >= -2, n.right <= innerWidth + 2, n.bottom < innerHeight, g.left >= 0, g.right <= innerWidth, g.bottom < n.top + n.height * .32]; }")
        assert all(r), ('algo se sale o el globito le tapa la cara', r)
        pg.mouse.move(w * .42, h * .62); pg.mouse.down()
        for k in range(16): pg.mouse.move(w * (.58 if k % 2 else .42), h * .62, steps=5)
        pg.mouse.up(); pg.wait_for_selector('.llPapel'); pg.wait_for_timeout(700); pg.screenshot(path=str(CAPTURAS / f'llegada_nombre_{w}.png'))
        r = pg.evaluate("() => { const p = document.querySelector('.llPapel').getBoundingClientRect(), n = document.querySelector('.llNani').getBoundingClientRect(); return [p.top >= 0, p.bottom < n.top + n.height * .32]; }")
        assert all(r), ('el papel le tapa la cara', r)
        pg.click('.llAdopta'); assert pg.evaluate('S.mascota') is None, 'se adoptó sin nombre'
        pg.fill('#nombrePerro', 'Nani'); pg.press('#nombrePerro', 'Enter')
        # Y de ahí, derecho a su pedacito de la historia, que paga una vez
        pg.wait_for_selector('#cuento.charla .cuFila', timeout=15000); pg.wait_for_timeout(1300)
        assert pg.evaluate("[S.mascota.nombre, escenaL, document.querySelectorAll('.llEsc').length, $('perroBtn').classList.contains('misterio')]") == ['Nani', None, 0, False]
        pg.click('#cuento .cuSalta'); pg.wait_for_selector('#cuento [data-cu=cobrar]'); assert pg.evaluate('S.historia.m - K') == 1
        # v3.86: quien ya la tenía la vive igual, como un recuerdo: sin pedir nombre, sin ropa y sin cambiarle nada
        pg.evaluate(pone, 0); pg.evaluate("() => { S.mascota = perritaNueva('Luna'); S.mascota.tiene = ['lazo']; S.mascota.ropa = ['lazo']; window.ANTES = JSON.stringify([S.mascota.nombre, S.mascota.nace, S.mascota.tiene]); contarMision(); }")
        pg.wait_for_function("() => escenaL && escenaL.paso === 'canasta'", timeout=15000); assert pg.evaluate("document.querySelector('.llTit').textContent") == '¿Te acuerdas de ese día?'
        pg.click('#cuento .cuSalta'); pg.wait_for_timeout(700); pg.screenshot(path=str(CAPTURAS / f'llegada_recuerdo_{w}.png'))
        assert pg.evaluate("[document.querySelector('.llPapel h3').textContent, !!$('nombrePerro')]") == ['Así llegó Luna', False]
        pg.click('.llSigue'); pg.wait_for_selector('#cuento.charla .cuFila', timeout=15000); assert pg.evaluate("[S.historia.llego, ANTES === JSON.stringify([S.mascota.nombre, S.mascota.nace, S.mascota.tiene])]") == [1, True]
        pg.click('#cuento .cuSalta'); pg.wait_for_selector('#cuento [data-cu=cobrar]'); assert pg.evaluate('S.historia.m - K') == 1
        assert not pg.errores, pg.errores
        assert not pg.malas, pg.malas[:5]
        c.close()


def p_mascota(b, url):
    """La perrita (v3.13; v3.19 cuidados, formato 8; v3.21 ventana nueva y cocina, formato 9; v3.26 más vida): partidas de antes (su bolsa
    y su comida pasan a la cocina), adoptarla, sus sonidos, su cocina (1 ⚡ por toque, unir, la pista de dos iguales), darle de comer desde
    la cocina (su retrato abre la boca), arrastrar la comida hasta ella (abre la boca, come con migas y la barra dice «+N»), su burbujita
    (pide lo que necesita y lleva ahí), la pista de comer, la ventana con la hora, cariño frotando (energía cada 2), popó, baño (la higiene
    sube de a poco), racha, regalo (corazones al tope), tienda (lo comprado se va de la tienda y aparece en su cuarto; la camita también
    va en la cafetería), dormir de noche, tristeza y la cafetería. También que todo empiece y termine suave (v3.26): la comida que no se
    da vuelve volando a su sitio, lo movido en la cocina llega desde el dedo, su dibujo cambia sin parpadeo (p_nani), las popós no se corren de lugar y la ventana cambia de alto despacito."""
    c, pg = abrir(b, url, TELEFONO)
    pg.evaluate("() => { MASCOTA.noche = [24, 0]; }")   # que no duerma mientras corre la prueba (salvo cuando se prueba dormir)
    # Partidas de antes: formato 6 sin perrito queda sin perrita; formato 7 con perrito pasa a perrita (nombre, pancita → comida, cariño → felicidad)
    r = pg.evaluate("() => { const g = JSON.parse(JSON.stringify(S)); g.formato = 6; delete g.mascota; const h = leerPartida(JSON.stringify(g)); return [h.formato === FORMATO_PARTIDA, h.mascota]; }")
    assert r == [True, None], r
    r = pg.evaluate("""() => { const g = JSON.parse(JSON.stringify(S)); g.formato = 7; g.regalos = [];
      g.mascota = { nombre: 'Canelo', nace: 1, t: Date.now(), pancita: 40, carino: 60, xp: 50, etapa: 1, dia: null };
      const h = leerPartida(JSON.stringify(g)), m = h.mascota;
      return [h.formato === FORMATO_PARTIDA, m.nombre, m.comida, m.feliz, m.higiene, 'etapa' in m, h.regalos.length, m.tab.length, m.tab[PGEN].gen, m.tab.filter(o => o && o.l).length]; }""")
    assert r == [True, 'Canelo', 40, 60, 90, False, 0, 42, 1, 3], r
    # Formato 8: la Bolsa de croquetas (la más alta) y la comida de perrito salen del tablero, del inventario y de los regalos y pasan a su cocina
    r = pg.evaluate("""() => { const g = JSON.parse(JSON.stringify(S)); g.formato = 8; g.mascota = JSON.parse(JSON.stringify(perritaNueva('Nani'))); delete g.mascota.tab; delete g.mascota.vista;
      g.b[5] = { t: 'gen', id: 'croquetas_3' }; g.b[6] = { t: 'obj', c: 'perro', l: 4 }; g.b[7] = { t: 'obj', c: 'pan', l: 2 };
      g.inv = [{ t: 'obj', c: 'perro', l: 2 }, { t: 'obj', c: 'cafe', l: 1 }]; g.regalos = [{ t: 'gen', id: 'croquetas_1' }, { t: 'obj', c: 'pan', l: 1 }];
      const h = leerPartida(JSON.stringify(g)), t = h.mascota.tab;
      return [h.b[5], h.b[6], h.b[7].c, h.inv.map(o => o.c), h.regalos.map(o => o.id || o.c), t[PGEN].gen, t.filter(o => o && o.l).map(o => o.l).sort(), h.mascota.vista]; }""")
    assert r == [None, None, 'pan', ['cafe'], ['pan'], 3, [2, 4], 4], r
    # Los clientes no piden su comida y no sale en las ofertas
    assert pg.evaluate("!cadenasAbiertas().includes('perro') && !tiposAbiertos().includes('croquetas')")
    cosas = [{'n': 1, 'id': 'mostrador', 'u': 11, 'v': 19, 'g': 0, 'e': 0}]
    pg.evaluate("o => { const E = obraNueva(); E.cosas = o; E.sig = 9; E.intro = 1; S.obra = E; S.mascota = null; S.regalos = []; guardar(); }", cosas)
    pg.evaluate(CERRAR)
    pg.evaluate("() => { $('app').classList.add('cafe'); OBRA.centrar(); pintarPerroBtn(); }"); pg.wait_for_timeout(500)
    assert pg.evaluate("$('perroBtn').classList.contains('alerta')"), 'el Tamagotchi no avisa que llegó una perrita'
    pg.click('#perroBtn', force=True); pg.click('#cuento .cuSalta'); pg.wait_for_timeout(700)   # (su llegada entera la prueba p_llegada)
    pg.click('.llAdopta'); pg.wait_for_timeout(200)
    assert pg.evaluate("S.mascota") is None, 'se adoptó sin nombre'
    pg.fill('#nombrePerro', 'Nani'); pg.click('.llAdopta'); pg.wait_for_selector('#panel.ver .perroV.hud .cuarto'); pg.wait_for_function('() => !enCuento()'); pg.wait_for_timeout(900)
    assert pg.evaluate("[S.mascota.nombre, S.regalos.length, !!$('panel').querySelector('.perroV.hud .cuarto')]") == ['Nani', 0, True]
    assert pg.evaluate("$('panel').querySelector('.perroNom span').textContent") == 'Nani'
    assert pg.evaluate("() => { SON.guau(2); SON.nam(); SON.burbuja(); SON.mimo(5); SON.sacude(); SON.boing(); return true; }")
    centro = lambda sel: pg.evaluate(f"(() => {{ const r = $('panel').querySelector('{sel}').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2, r.width, r.height]; }})()")
    def arrastra(a, z):
        pg.mouse.move(a[0], a[1]); pg.mouse.down(); pg.mouse.move(a[0], a[1] - 20, steps=3); pg.mouse.move(z[0], z[1], steps=8)
    # Su cocina: la bolsa gasta 1 ⚡ por toque y da croquetas; dos iguales se unen
    pg.evaluate("() => { S.energia = 50; S.recarga = Date.now(); S.mascota.tab = cocinaNueva(1); }")
    for ancho in (390, 375, 360, 320):   # v3.87: «Hacer comida» no toca la orilla de la ventana ni los gustitos
        pg.set_viewport_size({'width': ancho, 'height': 844}); pg.wait_for_timeout(150)
        r = pg.evaluate("() => { const f = $('panel').querySelector('.pieC').getBoundingClientRect(), h = $('panel').querySelector('.hacerC').getBoundingClientRect(), g = [...$('panel').querySelectorAll('.gustos .plato')].pop().getBoundingClientRect(); return [h.right <= f.right + 1, g.right <= h.left]; }")
        assert r == [True, True], (ancho, r)
    pg.set_viewport_size(TELEFONO['viewport']); pg.wait_for_timeout(200)
    pg.click('#panel [data-cocina]', force=True); pg.wait_for_timeout(300)
    assert pg.evaluate("!!$('pTab') && $('pTab').children.length") == 42
    pg.click('#pTab .mc.gen', force=True); pg.wait_for_timeout(100); pg.click('#pTab .mc.gen', force=True); pg.wait_for_timeout(100)
    r = pg.evaluate("() => [S.energia, S.mascota.tab.filter(o => o && o.l).map(o => o.l)]")
    assert r == [48, [1, 1]], r
    # La pista: si no toca nada, dos iguales se mueven (con el.animate(), así redibujar el tablerito no las corta a la mitad)
    pista = "[...$('pTab').querySelectorAll('.mc .pic')].filter(p => p.getAnimations().some(a => a.id === 'pistaP')).length"
    assert pg.evaluate(f"(pistaYa(), dibujarCocina(), {pista})") == 2
    ij = pg.evaluate("S.mascota.tab.map((o, i) => o && o.l ? i : -1).filter(i => i >= 0)")
    celda = lambda i: pg.evaluate(f"(() => {{ const r = $('pTab').children[{i}].getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }})()")
    a, z = celda(ij[0]), celda(ij[1])
    arrastra(a, z); pg.mouse.up(); pg.wait_for_timeout(200)
    assert pg.evaluate("S.mascota.tab.filter(o => o && o.l).map(o => o.l)") == [2], pg.evaluate("S.mascota.tab.filter(o => o && o.l)")
    # Soltada fuera del tablerito no desaparece de golpe: vuelve volando a su casilla (que se ve llena al llegar)
    i = pg.evaluate("S.mascota.tab.findIndex(o => o && o.l)")
    arrastra(celda(i), centro('h2')); pg.mouse.up()
    vuela = f"[document.querySelectorAll('.mFantasma.comidaF').length, $('pTab').children[{i}].classList.contains('levantada')]"
    assert pg.evaluate(vuela) == [1, True], ('no vuelve volando a su casilla', pg.evaluate(vuela))
    pg.wait_for_timeout(450)
    assert pg.evaluate(vuela) == [0, False] and pg.evaluate(f"S.mascota.tab[{i}].l") == 2, pg.evaluate(vuela)
    # En una casilla vacía se mueve y llega desde donde iba el dedo (con un rebotito, sin saltar)
    j = pg.evaluate(f"S.mascota.tab.findIndex((o, k) => !o && k !== {i} && k > {i})")
    arrastra(celda(i), celda(j)); pg.mouse.up()
    assert pg.evaluate(f"[S.mascota.tab[{i}], S.mascota.tab[{j}].l, $('pTab').children[{j}].querySelector('.pic').getAnimations().length > 0]") == [None, 2, True]
    pg.wait_for_timeout(300)
    pg.evaluate("() => { S.energia = 0; S.recarga = Date.now(); }")
    pg.click('#pTab .mc.gen', force=True); pg.wait_for_timeout(100)
    assert pg.evaluate("S.mascota.tab.filter(o => o && o.l).length") == 1, 'sin energía hizo comida'
    # Desde la cocina también se le da de comer: arrastrando la comida hasta su retrato (encima abre la boca)
    pg.evaluate("() => { S.mascota.comida = 20; S.mascota.tab[0] = { l: 3 }; dibujarCocina(); }")
    a = pg.evaluate("(() => { const r = $('pTab').children[0].getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()")
    arrastra(a, centro('.retratoP')); pg.wait_for_timeout(100)
    assert pg.evaluate("[poseNani(true), $('panel').querySelector('.retratoP').classList.contains('abre')]") == ['boca', True]
    pg.mouse.up(); pg.wait_for_timeout(300)
    r = pg.evaluate("[S.mascota.tab[0], Math.round(S.mascota.comida), poseNani(true)]")
    assert r == [None, 20 + pg.evaluate('MASCOTA.llena(3)'), 'comer'], r
    pg.click('#panel [data-volverc]', force=True); pg.wait_for_timeout(300)
    # Comer: se arrastra la comida hasta ella; encima abre la boca; al soltarla come (gratis, llena según el nivel) y mastica
    pg.evaluate("() => { const t = S.mascota.tab; t[0] = { l: 4 }; S.energia = 50; S.recarga = Date.now(); S.mascota.comida = 10; refrescarPerro(); }")
    assert pg.evaluate("[...$('panel').querySelectorAll('.plato.agua, .plato.hecha')].map(x => x.dataset.l)") == ['agua', '4', '2']
    arrastra(centro('.plato[data-l="4"]'), centro('.perroFig')); pg.wait_for_timeout(150)
    assert pg.evaluate("poseNani(true)") == 'boca', 'no abre la boca con la comida encima'
    pg.mouse.up(); pg.wait_for_timeout(300)
    r = pg.evaluate("() => ({ c: Math.round(S.mascota.comida), e: S.energia, n: S.mascota.tab.filter(o => o && o.l === 4).length, pose: poseNani(true) })")
    assert r == {'c': round(10 + pg.evaluate('MASCOTA.llena(4)')), 'e': 50, 'n': 0, 'pose': 'comer'}, r
    # Al subir, la barra brilla y dice «+N»; al comer salen migas
    assert pg.evaluate("[...$('panel').querySelectorAll('.barraP.comida .masP')].map(e => e.textContent)") == ['+%d' % pg.evaluate('MASCOTA.llena(4)')]
    assert pg.evaluate("document.querySelectorAll('.chispaP.miga').length") > 0, 'al comer no salen migas'
    # Soltarla lejos de ella no la da: vuelve volando a su plato
    arrastra(centro('.plato[data-l="2"]'), [centro('.tabsH')[0], centro('.tabsH')[1]]); pg.mouse.up()
    assert pg.evaluate("document.querySelectorAll('.mFantasma.comidaF').length") == 1, 'la comida desaparece de golpe en vez de volver a su plato'
    pg.wait_for_timeout(450)
    assert pg.evaluate("[document.querySelectorAll('.mFantasma.comidaF').length, S.mascota.tab.filter(o => o && o.l === 2).length]") == [0, 1], 'comió sin llegarle la comida'
    # Su burbujita: pide lo que más necesita (y la pestaña avisa); tocarla lleva ahí y lo hace brillar
    pg.evaluate("() => { posePerro = null; const m = S.mascota; m.comida = 30; m.popos = []; m.higiene = 90; m.feliz = 80; pestanaP = 'tienda'; refrescarPerro(); }")
    r = pg.evaluate("(() => { const g = $('panel').querySelector('.globoP'); return [g.classList.contains('ver'), g.dataset.pide, $('panel').querySelector('[data-hud=comida]').classList.contains('alerta')]; })()")
    assert r == [True, 'comida', True], r
    pg.wait_for_timeout(600); pg.click('#panel .globoP', force=True); pg.wait_for_function("document.querySelector('#panel .plato')", timeout=8000); pg.wait_for_timeout(150)   # con la PC cargada, la pestaña tarda
    assert pg.evaluate("[pestanaP, $('panel').querySelector('.plato.hecha').getAnimations().some(a => a.id === 'llama')]") == ['comida', True]
    pg.evaluate("() => { const m = S.mascota; m.comida = 90; m.feliz = 20; refrescarPerro(); }")
    assert pg.evaluate("$('panel').querySelector('.globoP').dataset.pide") == 'carino'
    pg.click('#panel .globoP', force=True); pg.wait_for_timeout(150)
    assert pg.evaluate("!!$('panel').querySelector('.cuarto .manoP')"), 'no sale la manita que enseña a frotarla'
    pg.evaluate("() => { S.mascota.feliz = 80; const t = piensa; piensa = pideAhora; refrescarPerro(); piensa = t; }")   # (sin los pensamientos de lo que le gusta, que salen 7 de cada 40 segundos)
    assert not pg.evaluate("$('panel').querySelector('.globoP').classList.contains('ver')"), 'la burbujita no se va cuando ya no necesita nada'
    # La pista de comer: con hambre y comida hecha, una copia de la comida va sola del plato a su boca
    pg.evaluate("() => { document.querySelectorAll('.pistaC').forEach(e => e.remove()); pistasComer = 0; S.mascota.comida = 30; refrescarPerro(); pistaYa(); }")
    assert pg.evaluate("document.querySelectorAll('.pistaC').length") == 1, 'no sale la pista de comer'
    # La ventana de su cuarto sigue la hora de verdad
    assert pg.evaluate("(() => { const h = new Date().getHours(), c = $('panel').querySelector('.cuarto').classList; return c.contains('noche') === (h >= 19 || h < 6) && c.contains('tarde') === (h >= 17 && h < 19); })()")
    # Cariño: un toque es un mimo; la energía se cobra uno sí y uno no; frotando salen varios
    pg.evaluate("() => { posePerro = null; S.mascota.feliz = 40; S.mascota.mimos = 0; S.energia = 50; S.recarga = Date.now(); refrescarPerro(); }")
    f = centro('.perroFig'); pg.mouse.click(f[0], f[1]); pg.wait_for_timeout(120); pg.mouse.click(f[0], f[1]); pg.wait_for_timeout(120)
    r = pg.evaluate("() => [Math.round(S.mascota.feliz), S.energia]")
    assert r == [40 + 2 * pg.evaluate('MASCOTA.mimo.sube'), 49], r
    bx = [f[0] - f[2] / 2, f[1], f[2]]
    pg.mouse.move(bx[0], bx[1]); pg.mouse.down()
    for k in range(14): pg.mouse.move(bx[0] + (bx[2] if k % 2 == 0 else 0), bx[1], steps=4)
    pg.mouse.up(); pg.wait_for_timeout(150)
    assert pg.evaluate("S.mascota.mimos") >= 5, ('frotar no dio mimos', pg.evaluate("S.mascota.mimos"))
    # Lleno de felicidad ya no gasta; sin energía no hay mimos
    pg.evaluate("() => { S.mascota.feliz = 100; S.mascota.regaloT = Date.now(); S.recarga = Date.now(); }"); e0 = pg.evaluate('S.energia')
    pg.mouse.click(f[0], f[1]); pg.wait_for_timeout(120)
    assert pg.evaluate('S.energia') == e0, 'gastó energía con la felicidad llena'
    pg.evaluate("() => { S.mascota.feliz = 40; S.mascota.mimos = 0; S.energia = 0; S.recarga = Date.now(); }")
    pg.mouse.click(f[0], f[1]); pg.wait_for_timeout(120)
    assert round(pg.evaluate('S.mascota.feliz')) == 40, 'mimo sin energía'
    # Popó: sale sola con las horas y se ve en su cuarto; tocarla (o «Limpiar popó» en Higiene) la limpia gratis
    pg.evaluate("() => { const m = S.mascota; m.popoH = MASCOTA.popoCada - .01; m.t = Date.now() - 60e3; m.higiene = 60; horasPerro(); m.popos.push(Date.now()); refrescarPerro(); }")
    assert pg.evaluate("[S.mascota.popos.length, $('panel').querySelectorAll('.popoP').length]") == [2, 2]
    otra = pg.evaluate("$('panel').querySelectorAll('.popoP')[1].className")
    pg.click('#panel .popoP', force=True); pg.wait_for_timeout(150)
    assert pg.evaluate("$('panel').querySelector('.popoP').className") == otra, 'al limpiar una popó, la otra se corre de lugar'
    pg.click('#panel [data-hud=higiene]', force=True); pg.wait_for_timeout(150)
    pg.click('#panel [data-limpia]', force=True); pg.wait_for_timeout(150)
    assert pg.evaluate("[S.mascota.popos.length, Math.round(S.mascota.higiene)]") == [0, 60 + 2 * pg.evaluate('MASCOTA.limpiar')]
    # Baño (pestaña Higiene): cuesta energía; sale la bañerita; frotando queda limpia
    pg.evaluate("() => { S.mascota.higiene = 20; S.energia = 30; S.recarga = Date.now(); posePerro = null; refrescarPerro(); }")
    assert pg.evaluate("limpiaNani()") < 30, 'sucia no se le ve el barro'
    pg.click('#panel .banioB', force=True); pg.wait_for_timeout(150)
    assert pg.evaluate("[S.energia, S.mascota.banio, $('panel').querySelector('.cuarto').classList.contains('banio')]") == [30 - pg.evaluate('MASCOTA.banio.energia'), 0, True]
    # Tres pasos (v3.82): la esponja la llena de espuma, la ducha se lleva la espuma y la toalla recoge las gotas. Solo cuenta pasándoselo por encima, y va sin ropa
    pg.wait_for_function("naniV.c.pose === 'banar'"); g = centro('.perroFig'); lado = g[2] * .25; pg.mouse.move(g[0] - g[2] * .7, g[1] - g[3] * .15); pg.mouse.down()
    for k in range(6): pg.mouse.move(g[0] - g[2] * .7 + k % 2 * 8, g[1] - g[3] * .15, steps=2)
    assert pg.evaluate("S.mascota.banio") == 0, 'se baña sin pasarle la esponja por encima'
    pasos, vistos = [], set()
    for k in range(400):
        pg.mouse.move(g[0] + (lado if k % 2 else -lado), g[1] + g[3] * (.2 + .05 * (k % 4)), steps=3)
        q = pg.evaluate("[S.mascota.banio == null ? -1 : pasoBanio(), $('panel').querySelector('.utilC').dataset.q, S.mascota.higiene, ropaNani().length, lavado.jabon[0], $('panel').querySelectorAll('.gotaB:not(.va)').length]")
        if q[0] < 0: break
        if q[0] not in vistos: vistos.add(q[0]); pasos.append(q)
        if q[0] == 0 and q[4] > .5: h = q[2]
    pg.mouse.up(); pg.wait_for_timeout(150)
    assert [q[:2] for q in pasos] == [[0, 'esponja'], [1, 'ducha'], [2, 'toalla']] and all(q[3] == 0 for q in pasos) and pasos[2][5] > 0, pasos
    assert 25 < h < 95, ('la higiene no sube de a poco al bañarla', h)
    assert pg.evaluate("[Math.round(S.mascota.higiene), 'banio' in S.mascota]") == [100, False], pg.evaluate("[S.mascota.higiene, S.mascota.banio, MASCOTA.banio.frote]")
    # Racha: comió, quedó limpia y tuvo mimos hoy → cuenta el día y da su premio
    assert pg.evaluate("[S.mascota.racha.n, S.mascota.racha.k === claveDia()]") == [1, True]
    # Regalo: con la felicidad al tope deja uno (sale en su cuarto); se abre y da su premio
    pg.evaluate("() => { const m = S.mascota; m.feliz = 97; m.regaloT = 0; m.mimos = 1; S.energia = 20; S.recarga = Date.now(); }")
    pg.mouse.click(f[0], f[1]); pg.wait_for_timeout(150)
    assert pg.evaluate("!!S.mascota.regalo"), 'no dejó regalo'
    assert pg.evaluate("document.querySelectorAll('.chispaP.corazon').length") > 0, 'al tope de felicidad no salen corazones'
    r0 = pg.evaluate("[S.monedas, S.energia, S.diamantes]")
    pg.evaluate("() => refrescarPerro()"); pg.click('#panel [data-regalo]', force=True); pg.wait_for_timeout(150)
    assert pg.evaluate("S.mascota.regalo") is None and pg.evaluate("[S.monedas, S.energia, S.diamantes]") != r0
    # Tienda: lo comprado se va de la tienda y aparece en su cuarto ; la ropa y los adornos se quedan en la Tienda: se compran y se ponen en el mismo sitio (v3.82, pedido del dueño)
    pg.evaluate("() => { S.monedas = 2000; }")
    pg.click('#panel [data-hud=tienda]', force=True)
    assert pg.evaluate("$('panel').querySelector('.hudCuerpo').getAnimations().length > 0"), 'la ventana cambia de alto de golpe al abrir la Tienda'
    pg.wait_for_timeout(150)
    pg.click('#panel [data-tab=ropa]', force=True); pg.wait_for_timeout(100)
    pg.click('#panel [data-compra=sueter]', force=True); pg.wait_for_timeout(150)
    r = pg.evaluate("() => [S.monedas, S.mascota.ropa, !!$('panel').querySelector('[data-compra=sueter]'), $('panel').querySelector('[data-viste^=ropa][data-viste$=sueter]').classList.contains('on')]")
    assert r == [2000 - pg.evaluate('MASCOTA.tienda.ropa.sueter[2]'), 'sueter', False, True], r
    assert pg.evaluate("$('panel').querySelectorAll('.cuarto [data-viste], .cuarto [data-ropa]').length") == 0, 'la ropa se elige también en el cuarto'
    pg.click('#panel [data-viste="ropa:sueter"]', force=True); pg.wait_for_timeout(100)
    assert pg.evaluate("[S.mascota.ropa, S.mascota.tiene.includes('sueter')]") == ['', True], 'tocar la ropa puesta no se la quita (o la pierde)'
    pg.click('#panel [data-viste="ropa:sueter"]', force=True); m0 = pg.evaluate("S.monedas"); pg.wait_for_timeout(100)
    # Lo demás se combina: cada cosa en su sitio y todo a la vez, sin cobrar nada; tocar lo puesto lo quita
    pg.click('#panel [data-tab=adornos]', force=True); pg.wait_for_timeout(100)
    for x in ('alas:alas', 'tocado:corona', 'collar:collar_mar', 'tocado:flores'): pg.click(f'#panel [data-viste="{x}"]', force=True); pg.wait_for_timeout(60)
    assert pg.evaluate("[ropaNani().join(), S.monedas]") == ['alas,sueter,collar_mar,flores', m0], pg.evaluate("ropaNani()")
    pg.click('#panel [data-viste="alas:alas"]', force=True); pg.wait_for_timeout(60); assert pg.evaluate("ropaNani().join()") == 'sueter,collar_mar,flores'
    pg.evaluate("() => { S.mascota.estilo.collar = S.mascota.estilo.tocado = ''; S.mascota.ropa = ''; }")
    pg.click('#panel [data-tab=juguetes]', force=True); pg.wait_for_timeout(100)
    pg.click('#panel [data-compra=dona]', force=True); pg.wait_for_timeout(100)
    assert pg.evaluate("[!!$('panel').querySelector('[data-compra=dona]'), !!$('panel').querySelector('.cuarto [data-juega=dona]')]") == [False, True]
    pg.evaluate("() => { S.mascota.feliz = 50; }")
    pg.click('#panel [data-juega=dona]', force=True); pg.wait_for_timeout(100)
    assert pg.evaluate("$('panel').querySelector('.cuarto [data-juega=dona]').getAnimations().length > 0"), 'el juguete no salta'
    pg.click('#panel [data-juega=dona]', force=True); pg.wait_for_timeout(100)
    assert round(pg.evaluate('S.mascota.feliz')) == 50 + pg.evaluate('MASCOTA.juguete.sube'), 'el juguete sube una sola vez por hora'
    pg.click('#panel [data-tab=cama]', force=True); pg.wait_for_timeout(100)
    pg.click('#panel [data-compra=camita]', force=True); pg.wait_for_timeout(200)
    assert pg.evaluate("!!$('panel').querySelector('.cuarto [data-pon=camita] .cuenta')"), 'la camita no está en su cuarto (con «!» para ponerla en la cafetería)'
    pg.click('#panel .cuarto [data-pon=camita]', force=True); pg.wait_for_timeout(300)
    assert pg.evaluate("[$('panel').classList.contains('ver'), (OBRA.prueba.mano() || {}).id]") == [False, 'camita_nani']   # v3.77: se abre Construir con ella en la mano
    m = pg.evaluate("S.monedas"); pg.evaluate("() => { document.querySelector('#anillo [data-a=poner]').click(); const k = OBRA.deNani('camita'); [k.u, k.v] = [12, 20]; OBRA.prueba.rehacer(); OBRA.salir(); }"); pg.wait_for_timeout(300)
    assert pg.evaluate("[!!OBRA.deNani('camita'), OBRA.prueba.mano(), S.monedas]") == [True, None, m], 'la camita no quedó puesta (o se cobró dos veces)'
    # Desde el tablero (a su ventana se llega sin energía) primero pasa a la cafetería
    pg.evaluate("() => { $('app').classList.remove('cafe'); abrirPerro(); $('panel').querySelector('.cuarto [data-pon=camita]').click(); }"); pg.wait_for_timeout(1500)
    assert pg.evaluate("[enCafe(), $('panel').classList.contains('ver'), (OBRA.prueba.mano() || {}).id]") == [True, False, 'camita_nani']
    pg.evaluate("() => OBRA.salir()"); pg.wait_for_timeout(300)
    # De noche duerme en su camita y no se le hacen mimos
    pg.evaluate("() => { MASCOTA.noche = [0, 24]; S.mascota.feliz = 50; S.mascota.comida = 80; S.energia = 20; S.recarga = Date.now(); }"); pg.wait_for_timeout(1500)
    assert pg.evaluate("OBRA.prueba.perro()") == {'u': 12, 'v': 20}, pg.evaluate("OBRA.prueba.perro()")
    assert pg.evaluate("poseNani() === 'dormir' && ['cama', 'sonar_cama'].includes(poseNani(true))")
    pg.screenshot(path=str(CAPTURAS / 'mascota_duerme.png'))
    pg.evaluate("() => abrirPerro()"); pg.wait_for_timeout(200)
    f = centro('.perroFig'); pg.mouse.click(f[0], f[1]); pg.wait_for_timeout(150)
    assert round(pg.evaluate('S.mascota.feliz')) == 50 and 'durmiendo' in pg.evaluate("$('aviso').textContent")
    pg.evaluate("() => { MASCOTA.noche = [24, 0]; }")
    # Con las horas baja todo y se pone triste: el Tamagotchi avisa
    pg.evaluate("() => { const m = S.mascota; m.comida = 80; m.feliz = 80; m.t = Date.now() - 10 * 3600e3; pintarPerroBtn(); }")
    r = pg.evaluate("() => [Math.round(S.mascota.comida), humorPerro(), $('perroBtn').classList.contains('alerta')]")
    assert r == [0, 'triste', True], r
    # Pasea por la cafetería y al tocarla se abre su ventana
    pg.evaluate("() => { const m = S.mascota; m.comida = 90; m.feliz = 90; m.higiene = 90; m.popos = []; $('panel').classList.remove('ver'); OBRA.centrar(); }"); pg.wait_for_timeout(1200)
    assert pg.evaluate("OBRA.prueba.perro()"), 'la perrita no está en la cafetería'
    pg.screenshot(path=str(CAPTURAS / 'mascota.png'))
    # (también parada junto a la puerta, donde el letrero se llevaba el toque hasta v3.84)
    pp = pg.evaluate("OBRA.prueba.perroEn()"); pg.mouse.click(pp[0], pp[1]); pg.wait_for_timeout(400)
    assert pg.evaluate("$('panel').classList.contains('ver') && !!$('panel').querySelector('.perroV.hud')"), 'tocarla no abre su ventana'
    assert not pg.errores, pg.errores
    c.close()


def p_nani(b, url):
    """Nani animada (v3.82, dibujos del dueño; js/nani242.js y js/nani.js): cada pose con cada prenda y adorno, con barro y con todo puesto, pinta todas sus
    capas, la ropa sigue puesta al cambiar de pose (también dormida), nunca se queda en blanco al cambiar, solo hay dos poses en la memoria,
    una hoja que falla se vuelve a pedir, agua, cepillo, pelota, paseo y siesta, sus necesidades con el reloj, partidas de antes y guardar y volver."""
    c, pg = abrir(b, url, TELEFONO)
    pg.evaluate("""() => { MASCOTA.noche = [24, 0]; S.mascota = perritaNueva('Nani'); Object.assign(S.mascota, { tiene: ['bandana', 'impermeable', 'sueter', 'vestido'], higiene: 50 }); S.energia = 50; S.recarga = Date.now(); S.monedas = 777; S.diamantes = 7; saludoT = Date.now(); }""")
    pg.evaluate(CERRAR); pg.evaluate("abrirPerro()"); pg.wait_for_function("naniV && naniV.c.listo", timeout=15000)
    # Cada pose tiene la hoja de cada prenda y adorno, del tamaño que dice el atlas (las de levantarse usan la de acostarse, de atrás hacia adelante)
    r = pg.evaluate("""async () => { const malas = [], T = Object.entries(NANI_ATLAS.poses).flatMap(([p, d]) => ['base', 'barro', ...NaniCuidados242.prendas.filter(x => x !== 'sin')].map(c => [p, c, d[0]]));
      const mide = async ([p, c, n]) => { try { const b = await createImageBitmap(await (await fetch(urlNani(`png/${p}/${c}`))).blob()); if (b.width !== 968 || b.height !== 384 * n / 4) malas.push([p, c, b.width, b.height]); b.close(); } catch (e) { malas.push([p, c]); } };
      for (let k = 0; k < T.length; k += 12) await Promise.all(T.slice(k, k + 12).map(mide)); return [T.length, malas]; }""")
    assert r[0] >= 18 * 14 and not r[1], r
    # En la ventana: cada pose sin ropa y con todo puesto, limpia y con barro, pinta todas sus capas
    r = pg.evaluate("""async () => { const malas = []; let n = 0; const reloj = refrescarPerro; refrescarPerro = () => {}; const E = S.mascota.estilo = { ...ESTILO_NANI };
      for (const pose of NaniCuidados242.poses) for (const todo of [0, 1]) for (const hig of [100, 30]) {
        Object.assign(E, todo ? { alas: 'alas', collar: 'collar_mar', tocado: 'corona' } : { alas: '', collar: '', tocado: '' }); S.mascota.ropa = todo ? 'vestido' : ''; S.mascota.higiene = hig; naniV.c.poner(pose);
        const quiere = ['base', ...(hig < 90 ? ['barro'] : []), ...(todo ? ['alas', 'vestido', 'collar_mar', 'corona'] : [])].join(), t0 = performance.now(); let bien = false;
        while (performance.now() - t0 < 8000 && !bien) { const l = naniV.c.lienzo, q = naniV.c.capas.filter(x => !/^cama/.test(x) && !(hig === 100 && x === 'barro'));   // (recién limpiada, la capa del barro sigue ahí sin verse)
         
          bien = naniV.c.pose === pose && q.join() === quiere && !!l && l.getContext('2d').getImageData(0, 0, 242, 384).data.some((v, i) => i % 4 === 3 && v > 200); if (!bien) await new Promise(r => setTimeout(r, 15)); }
        n++; if (!bien) malas.push([pose, todo, hig, naniV.c.pose, naniV.c.capas.join()]); }
      Object.assign(E, ESTILO_NANI); refrescarPerro = reloj; return [n, malas]; }""")
    assert r[0] >= 80 and not r[1], r
    assert pg.evaluate("$('panel').querySelectorAll('.perroFig .naniC').length") == 2, 'guarda más de dos poses en la memoria'
    # Cambiar rápido de pose (y de ropa en medio) nunca la deja en blanco
    r = pg.evaluate("""async () => { S.mascota.ropa = 'vestido'; let min = 9; const fin = performance.now() + 2500; let k = 0; const P = ['comer', 'saltar', 'mimos', 'sentada', 'boca', 'dormir'];
      refrescarPerro = (real => (...a) => real(...a))(refrescarPerro); const t = setInterval(() => { posePerro = { id: P[k++ % P.length], hasta: Date.now() + 9e3 }; if (k === 7) S.mascota.ropa = 'sueter'; refrescarPerro(); }, 170);
      while (performance.now() < fin) { await new Promise(r => requestAnimationFrame(r));
        const o = [...$('panel').querySelectorAll('.perroFig>.naniC, .perroFig>.naniQ')].filter(x => getComputedStyle(x).display !== 'none' && [...x.querySelectorAll('img, canvas')].some(i => i.tagName === 'CANVAS' ? i.getContext('2d').getImageData(0, 0, 242, 384).data.some((v, q) => q % 4 === 3 && v > 200) : i.complete && i.naturalWidth)).reduce((s, x) => s + +getComputedStyle(x).opacity, 0);
        min = Math.min(min, o); }
      clearInterval(t); posePerro = null; refrescarPerro(); return min; }""")
    assert r > .85, ('al cambiar de pose se ve un hueco', r)
    # Agua: se arrastra el tazón; bebe, no gasta nada y la barra sube. Sin sed no la quiere
    centro = lambda sel: pg.evaluate(f"(() => {{ const r = $('panel').querySelector('{sel}').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2, r.width, r.height]; }})()")
    def lleva():
        a, z = centro('.plato.agua'), centro('.perroFig')
        pg.mouse.move(a[0], a[1]); pg.mouse.down(); pg.mouse.move(a[0], a[1] - 20, steps=3); pg.mouse.move(z[0], z[1], steps=8); pg.mouse.up(); pg.wait_for_timeout(150)
    tiene = "[S.energia, S.monedas, S.diamantes]"
    pg.evaluate("() => { S.mascota.agua = 20; S.mascota.ropa = 'vestido'; pestanaP = 'comida'; refrescarPerro(); }"); antes = pg.evaluate(tiene)
    assert pg.evaluate("[$('panel').querySelector('.globoP').dataset.pide, humorPerro()]") == ['agua', 'triste']
    lleva()
    assert pg.evaluate("[Math.round(S.mascota.agua), poseNani(true), $('panel').querySelector('.cuarto').classList.contains('bebe') || naniV.c.pose !== 'beber']") == [20 + pg.evaluate('MASCOTA.beber'), 'beber', True]
    pg.evaluate("() => { S.mascota.agua = 100; posePerro = null; refrescarPerro(); }"); lleva()
    assert pg.evaluate("[Math.round(S.mascota.agua), poseNani(true) === 'beber']") == [100, False], 'bebe sin sed'
    # La mirada sigue al dedo y cada tanto parpadea; al soltar, vuelve al frente
    pg.evaluate("() => { posePerro = null; naniV.c.poner('sentada'); }"); pg.wait_for_function("naniV.c.pose === 'sentada' && OJOS_LISTOS.sentada && OJOS_LISTOS.sentada.c", timeout=15000)
    r = pg.evaluate("() => { const [x, y, e] = anclaN('cabeza'), v = [[90, 0], [-90, 0], [0, -90], [0, 90], [0, 0]].map(([a, b]) => miraNani(x + a * e, y + b * e)); parpN = performance.now() - 110; const o = ojoAhora(performance.now()); miraNani(); return [v, o.startsWith('parpado_'), miraN]; }")
    assert r == [['e', 'o', 'n', 's', 'centro'], True, ''], r
    # Los gustitos no llenan ni cuestan; el favorito trae su corazón
    r = pg.evaluate("() => { const a = S.mascota.comida, t = [S.energia, S.monedas]; elegirN('bocado', 'pollo'); posePerro = null; const ok = darBocado('pollo'); return [ok, S.mascota.comida - a < .1, S.energia === t[0] && S.monedas === t[1], poseNani(true), cuencoN, !!$('panel').querySelector('.plato.fav')]; }")
    assert r == [True, True, True, 'comer', 'pollo', True], r
    # Cepillo: se elige y se pasa con el dedo; llega hasta su tope, el barro se va aclarando y no da cariño
    pg.evaluate("() => { const m = S.mascota; m.higiene = 30; m.feliz = 50; m.mimos = 0; pestanaP = 'higiene'; refrescarPerro(); }"); pg.wait_for_timeout(300)
    pg.click('#panel .cepilloB', force=True); f = centro('.perroFig'); barro = "100 - limpiaNani()"
    b0 = pg.evaluate(barro); pg.mouse.move(f[0] - 60, f[1]); pg.mouse.down()
    for k in range(8): pg.mouse.move(f[0] + (60 if k % 2 == 0 else -60), f[1], steps=5)
    assert pg.evaluate("[poseNani(true), $('panel').querySelector('.utilC').classList.contains('ver')]") == ['limpiar', True], 'el cepillo no sigue al dedo'
    assert 30 < pg.evaluate("S.mascota.higiene") < pg.evaluate('MASCOTA.cepillo.tope')
    for k in range(14): pg.mouse.move(f[0] + (60 if k % 2 == 0 else -60), f[1], steps=5)
    pg.mouse.up(); pg.wait_for_timeout(300)
    assert pg.evaluate("[Math.round(S.mascota.higiene), Math.round(S.mascota.feliz)]") == [pg.evaluate('MASCOTA.cepillo.tope'), 50], pg.evaluate("[S.mascota.higiene, S.mascota.feliz]")
    assert pg.evaluate(barro) < b0, 'el barro no se aclara al cepillarla'
    pg.click('#panel .cepilloB', force=True)
    # Pasarle el dedo: por la cabecita cierra los ojitos, por el cuerpo se pone contenta
    for alto, pose in ((.35, 'mimos'), (.85, 'boca')):
        pg.evaluate("() => { posePerro = null; S.mascota.feliz = 50; refrescarPerro(); }"); pg.mouse.click(f[0], f[1] - f[3] / 2 + f[3] * alto); pg.wait_for_timeout(120)
        assert pg.evaluate("poseNani(true)") == pose, (alto, pg.evaluate("poseNani(true)"))
    # Pelota y paseo: gastan su energía y la ensucian; no dan cariño ni tocan lo de la jugadora. Cansada no juega
    antes = pg.evaluate(tiene); pg.evaluate("() => { const m = S.mascota; posePerro = null; m.energia = 80; m.higiene = 90; m.feliz = 50; pestanaP = 'jugar'; refrescarPerro(); }"); pg.wait_for_timeout(250)
    pg.click('#panel .plato[data-l="j:pelota"]', force=True); pg.wait_for_timeout(100)
    assert pg.evaluate("[poseNani(true), Math.round(S.mascota.energia), Math.round(S.mascota.higiene), Math.round(S.mascota.feliz)]") == ['saltar', 72, 84, 50]
    pg.evaluate("() => { posePerro = null; }"); pg.click('#panel [data-paseo]', force=True); pg.wait_for_timeout(100)
    assert pg.evaluate("[poseNani(true), Math.round(S.mascota.energia), figPerro().getAnimations().some(a => a.id === 'paseo')]") == ['caminar', 67, True]
    assert pg.evaluate(tiene) == antes, 'jugar cambió la energía, las monedas o los diamantes de la jugadora'
    pg.evaluate("() => { posePerro = null; S.mascota.energia = 5; refrescarPerro(); }"); pg.click('#panel .plato[data-l="j:pelota"]', force=True); pg.wait_for_timeout(100)
    assert pg.evaluate("[poseNani(true), pideAhora()[0]]") == ['triste', 'sueno'], 'cansada juega'
    # Siesta: duerme con su ropa (en su camita si la tiene), no se le hacen mimos, recupera energía con el reloj y despierta sola al llenarse
    pg.click('#panel [data-duerme]', force=True); pg.wait_for_timeout(700)
    assert pg.evaluate("[durmiendo(), naniV.c.pose, naniV.c.capas.includes('vestido')]") == [True, 'acostarse', True]
    pg.evaluate("() => { posePerro = null; refrescarPerro(); }"); pg.wait_for_function("['dormir', 'sonar'].includes(naniV.c.pose) && naniV.c.capas.includes('vestido')", timeout=8000)
    pg.evaluate("() => { S.mascota.tiene.push('camita'); S.mascota.estilo = { ...ESTILO_NANI, cama: 'luna' }; refrescarPerro(); }"); pg.wait_for_function("['cama', 'sonar_cama'].includes(naniV.c.pose) && naniV.c.capas.includes('vestido')", timeout=8000)
    assert pg.evaluate("naniV.c.capas[0]") == pg.evaluate("NANI_COSAS.camas.luna[1].split('/').pop()"), 'no duerme en la cama elegida'
    pg.wait_for_function("getComputedStyle($('panel').querySelector('.cosaC.camita')).opacity === '0'", timeout=3000)   # la del piso se guarda: solo se ve la grande
    r = pg.evaluate("() => { const m = S.mascota; m.siesta -= 2 * 3600e3; m.t -= 2 * 3600e3; horasPerro(); return [Math.round(m.energia), !!m.siesta]; }")
    assert r == [5 + 2 * pg.evaluate('MASCOTA.duerme.sube'), True], r
    # guardar dormida y volver: sigue dormida, con su ropa y lo que necesita (todo de una vez: con el reloj en medio cambiaban los números)
    r = pg.evaluate("() => { guardar(); const a = S.mascota, g = leerPartida(localStorage.getItem(GUARDADO)).mascota; return ['siesta', 'ropa', 'agua', 'energia', 'higiene', 'feliz', 'comida', 'tiene'].filter(k => JSON.stringify(a[k]) !== JSON.stringify(g[k])); }")
    assert r == [], ('no se guardó', r)
    assert pg.evaluate("() => { const m = S.mascota; m.t -= 5 * 3600e3; horasPerro(); return [m.siesta, m.energia > 80]; }") == [0, True], 'no despierta sola'
    # Las barras bajan con el reloj de siempre (6 horas despierta); dormida de noche recupera la energía
    r = pg.evaluate("""() => { const m = S.mascota; Object.assign(m, { agua: 100, comida: 100, feliz: 100, energia: 100, higiene: 100, popos: [], popoH: 0, t: Date.now() - 6 * 3600e3 }); horasPerro();
      const B = MASCOTA.baja; return [m.agua - (100 - 6 * B.agua), m.energia - (100 - 6 * B.energia), m.comida - (100 - 6 * B.comida)].map(x => Math.abs(x) < .5); }""")
    assert r == [True] * 3, r   # (el cariño baja más si hay popó: p_mascota)
    # Partida de antes (formato 16): gana agua y energía, conserva lo demás; sin perrita sigue sin perrita
    r = pg.evaluate("""() => { const g = JSON.parse(JSON.stringify(S)); g.formato = 16; const m = g.mascota; for (const k of ['agua', 'energia', 'siesta']) delete m[k]; Object.assign(m, { comida: 33, feliz: 44, higiene: 55, ropa: 'sueter', t: Date.now() });
      const h = leerPartida(JSON.stringify(g)), x = h.mascota; g.mascota = null; return [h.formato, x.agua, x.energia, x.siesta, x.comida, x.feliz, x.higiene, x.ropa, h.monedas === S.monedas, leerPartida(JSON.stringify(g)).mascota]; }""")
    assert r == [pg.evaluate('FORMATO_PARTIDA'), 85, 85, 0, 33, 44, 55, 'sueter', True, None], r
    assert not pg.errores and not pg.malas, (pg.errores, pg.malas)
    c.close()
    # Si una hoja no llega, sigue viéndose y se vuelve a pedir hasta que aparece
    c, pg = abrir(b, url, TELEFONO); veces = []
    def corta(ruta):
        veces.append(1); ruta.abort() if len(veces) < 3 else ruta.continue_()
    c.route('**/nani/png/comer/base.webp*', corta)
    pg.evaluate("() => { bajarNani = async () => {}; MASCOTA.noche = [24, 0]; S.mascota = perritaNueva('Nani'); saludoT = Date.now(); }"); pg.evaluate(CERRAR); pg.evaluate("abrirPerro(); poseNani = () => posePerro ? posePerro.id : 'sentada'")
    pg.wait_for_function("naniV && naniV.c.pose === 'sentada'", timeout=15000); pg.evaluate("() => { posePerro = { id: 'comer', hasta: Date.now() + 30e3 }; refrescarPerro(); }")
    pg.wait_for_timeout(250); assert pg.evaluate("naniV.c.pose") == 'sentada', 'sin la hoja nueva se quedó en blanco'
    pg.wait_for_function("naniV.c.pose === 'comer'", timeout=15000)
    c.close()


def p_cuartos(b, url):
    """Los cuartos de Nani (v3.82, js/nani_cuartos.js, NANI_CUARTOS en config.js): Brisa del Caribe viene incluido; los demás se prueban sin pagar ni guardar, se
    confirman con su nombre y su precio, se compran una sola vez (aunque se toque dos veces) y se cambian gratis. Se guardan con la partida (también la que va a la
    nube), una partida de antes conserva todo lo suyo, cada cosa queda en su sitio sin deformarse y si un fondo no llega se ve el incluido."""
    c, pg = abrir(b, url, TELEFONO)
    pg.evaluate("() => { MASCOTA.noche = [24, 0]; aviso = t => { window.dijo = t; }; S.mascota = perritaNueva('Nani'); Object.assign(S.mascota, { tiene: ['camita', 'platito', 'dona', 'vestido'], ropa: 'vestido' }); S.monedas = 800; saludoT = Date.now(); guardar(); }")
    pg.evaluate(CERRAR); pg.evaluate("abrirPerro()"); visto = "$('panel').querySelector('.capaF:last-of-type')?.dataset.c"
    ve = lambda id: pg.wait_for_function(f"[...$('panel').querySelectorAll('.capaF')].map(x => x.dataset.c).join() === '{id}'", timeout=15000)
    ve('nani_playa')
    for x in ('[data-hud=tienda]', '[data-tab=cuarto]', '[data-cuarto]'):   # con la PC lenta la ventana todavía viene entrando y el toque caía en otro lado
        pg.wait_for_selector(f'#panel {x}', timeout=8000); x == '[data-cuarto]' or pg.evaluate("x => $('panel').querySelector(x).click()", x)
    todos = pg.evaluate("[...$('panel').querySelectorAll('[data-cuarto]')].map(x => x.dataset.cuarto)")
    assert todos == pg.evaluate("Object.keys(NANI_CUARTOS)") and len(todos) == 8, todos
    toca = lambda sel: (pg.click(f'#panel {sel}', force=True), pg.wait_for_timeout(80))
    estado = "(() => { const g = JSON.parse(localStorage.getItem(GUARDADO)); return [S.monedas, S.mascota.cuarto, S.mascota.cuartos.join(), g.monedas, g.mascota.cuarto, g.mascota.cuartos.join()]; })()"
    antes = pg.evaluate(estado)
    # Probar: se ve al momento, no cobra ni guarda; cancelar, cambiar de pestaña o cerrar devuelve el suyo
    toca('[data-cuarto=nani_nieve]'); ve('nani_nieve')
    pg.evaluate("guardar()"); assert pg.evaluate(estado) == antes, 'probar cobra o guarda'
    toca('[data-cancelac]'); ve('nani_playa')
    toca('[data-cuarto=nani_nieve]'); ve('nani_nieve'); toca('[data-tab=ropa]'); ve('nani_playa'); toca('[data-tab=cuarto]')
    toca('[data-cuarto=nani_nieve]'); ve('nani_nieve'); pg.evaluate(CERRAR); pg.evaluate("abrirPerro()"); ve('nani_playa')
    assert pg.evaluate(estado) == antes
    # Sin monedas suficientes no se puede y dice cuánto falta
    toca('[data-cuarto=nani_paris]'); assert pg.evaluate("[$('panel').querySelector('[data-comprac]').disabled, /Te faltan 200/.test($('panel').querySelector('.pruebaC').textContent)]") == [True, True]
    pg.evaluate("compraCuarto()"); assert pg.evaluate(estado) == antes, 'se compró sin monedas'
    # Comprar: primero pregunta con el nombre y el precio; «No» no cobra. Un doble toque rápido no cuenta como el sí, y cobra una sola vez
    toca('[data-cuarto=nani_nieve]'); toca('[data-comprac]')
    t = pg.evaluate("$('panel').querySelector('.pruebaC').textContent"); assert '¿Comprar Chalet nevado por 750' in t and 'Sí, comprar' in t, t
    toca('[data-cancelac]'); assert pg.evaluate(estado) == antes
    toca('[data-cuarto=nani_nieve]'); pg.evaluate("() => { const b = () => $('panel').querySelector('[data-comprac]').click(); b(); b(); b(); }"); assert pg.evaluate(estado) == antes, 'el doble toque compró sin confirmar'
    pg.evaluate("() => { S.monedas = 750; }"); pg.wait_for_timeout(500)
    pg.evaluate("() => { compraCuarto(); compraCuarto(); compraCuarto(); }"); ve('nani_nieve')
    assert pg.evaluate(estado) == [0, 'nani_nieve', 'nani_nieve'] * 2, pg.evaluate(estado)
    # Cambiar entre los suyos es gratis, y volver a tocar uno comprado no lo cobra
    toca('[data-cuarto=nani_playa]'); ve('nani_playa'); toca('[data-cuarto=nani_nieve]'); ve('nani_nieve')
    assert pg.evaluate(estado) == [0, 'nani_nieve', 'nani_nieve'] * 2 and not pg.evaluate("!!$('panel').querySelector('.pruebaC')")
    # Cada cosa en su sitio de la guía, sin deformarse: las patitas sobre la alfombra, los cuencos abajo a la derecha, la camita a la izquierda
    r = pg.evaluate("""() => { const cu = $('panel').querySelector('.cuarto').getBoundingClientRect(), f = $('panel').querySelectorAll('.capaF > span.escenaN')[2].getBoundingClientRect(), k = f.width / 480;
      const en = s => { const r = $('panel').querySelector(s).getBoundingClientRect(); return [(r.left - f.left) / k, (r.top - f.top) / k, r.width / k, r.height / k].map(Math.round); };
      return [Math.abs(f.width - f.height) < 1, Math.abs(f.bottom - cu.bottom) < 1.5, en('.perroFig'), en('.cosaC.platito'), en('.cosaC.aguaC'), en('.cosaC.camita').slice(0, 3)]; }""")
    cerca = lambda a, z: all(abs(x - y) <= 2 for x, y in zip(a, z))
    assert r[0] and r[1] and cerca(r[2], [119, 34, 242, 384]) and cerca(r[3], [304, 371, 79, 79]) and cerca(r[4], [380, 361, 76, 76]) and cerca(r[5], [13, 279, 142]), r
    # Los cuencos dicen cuánto le queda; el de agua se toca para beber
    assert pg.evaluate("() => { S.mascota.agua = 5; S.mascota.comida = 60; refrescarPerro(); return [...$('panel').querySelectorAll('.suyasC .aguaC img, .suyasC .platito img')].map(i => i.src.slice(-13, -5)); }") == ['a_rosa_2', 'rquesa_0']
    toca('.suyasC .aguaC'); assert pg.evaluate("poseNani(true)") == 'beber'
    # Al volver a abrir el juego sigue su cuarto
    pg.evaluate("guardar()"); pg.reload(); pg.wait_for_function("window.S !== undefined || typeof S !== 'undefined' && S && S.mascota", timeout=20000)
    assert pg.evaluate("[S.monedas, cuartoPuesto(), S.mascota.ropa]") == [0, 'nani_nieve', 'vestido']
    # Una partida de antes (formato 16) recibe el incluido y conserva lo suyo; la de la nube es la misma partida entera; un cuarto que esta versión no conoce no se borra
    r = pg.evaluate("""() => { const g = JSON.parse(JSON.stringify(S)); g.formato = 16; g.monedas = 321; const m = g.mascota; for (const k of ['cuartos', 'cuarto', 'estilo', 'agua', 'energia', 'siesta']) delete m[k]; Object.assign(m, { comida: 33, feliz: 44, higiene: 55, t: Date.now() });
      const h = leerPartida(JSON.stringify(g)), x = h.mascota, n = leerPartida(JSON.stringify(S)).mascota; const f = JSON.parse(JSON.stringify(S)); f.mascota.cuarto = 'nani_marte'; f.mascota.cuartos.push('nani_marte'); const y = leerPartida(JSON.stringify(f)), o = S; S = y; const p = cuartoPuesto(); S = o;
      return [h.formato, h.monedas, x.cuarto, x.cuartos, x.comida, x.feliz, x.higiene, x.ropa, x.tiene.join(), [n.cuarto, n.cuartos.join()], [p, y.mascota.cuarto, y.mascota.cuartos.length]]; }""")
    assert r == [pg.evaluate('FORMATO_PARTIDA'), 321, 'nani_playa', [], 33, 44, 55, 'vestido', 'camita,platito,dona,vestido', ['nani_nieve', 'nani_nieve'], ['nani_playa', 'nani_marte', 2]], r
    assert not pg.errores and not pg.malas, (pg.errores, pg.malas)
    c.close()
    # Si un fondo no llega, se queda el que estaba (o el incluido) y se vuelve a pedir
    c, pg = abrir(b, url, TELEFONO); corta = [True]
    c.route('**/cuartos/fondos/luna.webp*', lambda ruta: ruta.abort() if corta[0] else ruta.continue_())
    pg.evaluate("() => { bajarNani = async () => {}; S.mascota = perritaNueva('Nani'); S.mascota.cuartos = ['nani_luna']; S.mascota.cuarto = 'nani_luna'; saludoT = Date.now(); }"); pg.evaluate(CERRAR); pg.evaluate("abrirPerro()")
    pg.wait_for_function("$('panel').querySelector('.capaF')?.dataset.c === 'nani_playa'", timeout=15000); assert pg.evaluate("S.mascota.cuarto") == 'nani_luna'
    corta[0] = False; pg.wait_for_function("[...$('panel').querySelectorAll('.capaF')].map(x => x.dataset.c).join() === 'nani_luna'", timeout=30000)
    c.close()


def p_equis(b, url):
    """v3.24: la ✕ de las ventanas se toca en un círculo más grande que su dibujo y cierra al soltar el dedo (en iPhone a veces no
    llegaba el click, pasó en el pase); el click de después no toca lo que estaba debajo, y la ✕ de la sesión vuelve a Ajustes."""
    c, pg = abrir(b, url, TELEFONO)
    pg.evaluate(CERRAR)
    pg.evaluate('EVENTOS_EXTRA.sellos = true')
    for f in ('abrirPase()', 'abrirTienda()', 'abrirPerfil()'):
        pg.evaluate(CERRAR); pg.evaluate(f); pg.wait_for_timeout(500)
        x, y, w = pg.evaluate("(() => { const r = $('panel').querySelector('.cerrar').getBoundingClientRect(); return [r.left + r.width/2, r.top + r.height/2, r.width]; })()")
        pg.touchscreen.tap(x - (w / 2 + 4) * .7071, y + (w / 2 + 4) * .7071)   # 4 px afuera del dibujo, abajo a la izquierda
        pg.wait_for_timeout(600)
        assert not pg.evaluate("$('panel').classList.contains('ver')"), f'{f}: la ✕ no cerró con un toque al borde'
    # Solo con pointerup (sin click, como a veces en iPhone) también cierra
    pg.evaluate("abrirPase()"); pg.wait_for_timeout(500)
    pg.evaluate("""(() => { const x = $('panel').querySelector('.cerrar');
      for (const t of ['pointerdown', 'pointerup']) x.dispatchEvent(new PointerEvent(t, { bubbles: true, pointerId: 1, isPrimary: true })); })()""")
    assert not pg.evaluate("$('panel').classList.contains('ver')"), 'sin click la ✕ no cierra'
    pg.wait_for_timeout(500)
    # La ✕ de la sesión vuelve a Ajustes
    pg.evaluate("abrirSesion()"); pg.wait_for_timeout(400)
    pg.locator('#panel .sesionV .cerrar').click(); pg.wait_for_timeout(400)
    assert pg.evaluate("$('panel').classList.contains('ver') && !!$('panel').querySelector('.ajustesV')"), 'la ✕ de la sesión no volvió a Ajustes'
    c.close()


def p_sentidos(b, url):
    """v3.22, lo que se siente (js/sentidos.js): vibra con los sonidos (no con los botones), la música suena después de un toque y
    se calla con su botón o con el sonido apagado, las ventanas rebotan solo al abrirse (no al redibujarse), subir de nivel sale
    por etapas (Recoger escondido al principio), el regalo del día se abre con 3 toques y lo de un cofre sale volando a su casilla."""
    c, pg = abrir(b, url, TELEFONO)
    pg.evaluate(CERRAR); pg.evaluate("$('app').classList.remove('cafe'); dibujar()")
    pg.mouse.click(195, 420); pg.wait_for_timeout(200); pg.evaluate(CERRAR)   # un toque: desde ahí el navegador deja sonar y vibrar
    pg.evaluate("window._vib = []; navigator.vibrate = p => (window._vib.push(p), true); SON.une(3); SON.toc(); SON.sale()")
    assert pg.evaluate("window._vib") == [[18], [10]], pg.evaluate("window._vib")
    pg.evaluate("sinVibrar = true; window._vib = []; SON.une(3); sinVibrar = false")
    assert pg.evaluate("window._vib") == [], 'vibra con la vibración apagada'
    # Música
    assert pg.evaluate("MUSICA.prueba.suena()"), 'la música no suena después de tocar'
    pg.evaluate("MUSICA.cambiar()")
    assert not pg.evaluate("MUSICA.prueba.suena()") and pg.evaluate("localStorage.getItem('cafeteria_musica')") == '0', 'la música no se apaga'
    pg.evaluate("MUSICA.cambiar(); mudo = true; MUSICA.revisar()")
    assert not pg.evaluate("MUSICA.prueba.suena()"), 'la música suena con el sonido apagado'
    pg.evaluate("mudo = false; MUSICA.revisar()"); pg.wait_for_timeout(100)
    assert pg.evaluate("MUSICA.prueba.suena()"), 'la música no vuelve con el sonido'
    # Las ventanas rebotan al abrirse, no cada vez que se redibujan por dentro
    r = pg.evaluate("""async () => { abrirPerfil(); await new Promise(r => requestAnimationFrame(r));
      const a = $('panel').querySelector('.caja').getAnimations().map(x => x.animationName);
      await new Promise(r => setTimeout(r, 600)); abrirPerfil(); await new Promise(r => requestAnimationFrame(r));
      return [a, $('panel').querySelector('.caja').getAnimations().map(x => x.animationName)]; }""")
    assert r == [['cajaEntra'], []], r
    # Subir de nivel por etapas: Recoger aparece al final
    pg.evaluate(CERRAR); pg.evaluate("S.premios = 1; mostrarPremio()")
    vis = "s => getComputedStyle(document.querySelector(s)).visibility"
    assert pg.evaluate(vis, '#premio .recoger') == 'hidden', 'Recoger se ve desde el principio'
    pg.wait_for_timeout(1900)
    assert pg.evaluate(vis, '#premio .recoger') == 'visible', 'Recoger no aparece'
    pg.click('#premio .recoger'); pg.wait_for_timeout(200)
    assert not pg.evaluate("$('premio').classList.contains('ver')"), 'Recoger no cierra la ventana de nivel'
    # Regalo del día (v3.60): la puerta de hoy está cerrada; se toca y se abre
    pg.evaluate("S.racha = { dia: claveDia(), dias: 2 }; abrirRacha()"); pg.wait_for_timeout(1300)
    assert pg.evaluate(vis, '#panel .recogerR') == 'hidden', '¡Recoger! se ve con la puerta cerrada'
    pg.click('#panel .rgHueco.hoy .rgPuerta', force=True); pg.wait_for_timeout(1500)
    assert pg.evaluate("$('panel').querySelector('.rgHueco.hoy').classList.contains('abierta')") and pg.evaluate(vis, '#panel .recogerR') == 'visible', 'la puerta de hoy no se abre'
    pg.click('#panel .recogerR', force=True); pg.wait_for_timeout(200)
    assert not pg.evaluate("$('panel').classList.contains('ver')"), '¡Recoger! no cierra el regalo'
    # Cofre del tablero: lo que trae sale volando y aterriza
    k = pg.evaluate("() => { const id = Object.keys(COFRE_TRAE)[0], k = S.b.findIndex(x => !x); S.b[k] = { t: 'esp', id, listo: Date.now() - 1000 }; dibujar(); return k; }")
    pg.evaluate(f"usarEspecial({k})")
    assert pg.evaluate("enVuelo.size") > 0, 'lo del cofre no sale volando'
    pg.wait_for_timeout(1600)
    assert pg.evaluate("enVuelo.size") == 0, 'algo del cofre se quedó volando'
    assert not pg.errores, pg.errores
    c.close()

def p_nombres(b, url):
    """Ningún nombre repetido (v3.26): los js/ son scripts comunes y los css/ comparten las animaciones, así que una función o un
    @keyframes con el nombre de otro archivo lo pisa sin dar ningún error (pasó con «respira» y casi pasa con «chispas»)."""
    vistos = {}
    for f in sorted((CARPETA / 'js').glob('*.js')) + [CARPETA / 'config.js']:
        for n in re.findall(r'^function\s+([\w$]+)', f.read_text(encoding='utf-8'), re.M): vistos.setdefault(n + '()', []).append(f.name)
    for f in sorted((CARPETA / 'css').glob('*.css')):
        for n in re.findall(r'@keyframes\s+([\w-]+)', f.read_text(encoding='utf-8')): vistos.setdefault('@keyframes ' + n, []).append(f.name)
    repetidos = {n: v for n, v in vistos.items() if len(v) > 1}
    assert not repetidos, ('nombres repetidos', repetidos)
    # v3.89: una clase suelta con tamaño o sitio, usada también por otro css, le cambia la forma a la ventana ajena: los globos de la fiesta dejaron en
    # 58 px los globitos de la historia, con el texto por fuera. Estas se comparten a propósito (y las ev…, de los eventos); una nueva lleva otro nombre
    A_PROPOSITO = set('arPie bsBolso capasR carta cEst celda cvPie esG esReloj gotaB letreroC mFantasma mc pic pill pz redondo sueltaV vuela'.split()); sueltas, usan = {}, {}
    for f in sorted((CARPETA / 'css').glob('*.css')):
        if f.name in ('vida.css', 'pantallas.css'): continue
        for sel, cuerpo in re.findall(r'([^{}]+)\{([^{}]*)\}', re.sub(r'/\*.*?\*/', '', f.read_text(encoding='utf-8'), flags=re.S)):
            for s in sel.split(','):
                for x in re.findall(r'\.([A-Za-z][\w-]*)', s): usan.setdefault(x, set()).add(f.name)
                m = re.fullmatch(r'\s*\.([A-Za-z][\w-]*)\s*', s)
                if m and re.search(r'(^|;)\s*(width|height|position):', cuerpo): sueltas.setdefault(m[1], set()).add(f.name)
    choca = {x: sorted(usan[x]) for x in sueltas if len(usan[x]) > 1 and x not in A_PROPOSITO and not x.startswith('ev')}
    assert not choca, f'clases sueltas que pisan a otro css: {choca}'


def p_noche(b, url):
    """v3.41: de noche las lámparas alumbran su cuarto (piso y paredes; más cerca, más luz), afuera sigue oscuro y por el vidrio de la
    ventana se ve la noche; al mediodía no hay capa de luz."""
    c, pg = abrir(b, url, IPAD)
    pg.evaluate(CERRAR)
    pg.evaluate("""() => { guardar = () => {}; const E = obraNueva(); E.intro = 1; let n = 1; const pon = (id, u, v, g = 0) => E.cosas.push({ n: n++, id, u, v, g, e: 0 });
      pon('mesa_pedestal', 13, 19); pon('colgante_mimbre', 13, 19); pon('lampara', 14, 21); E.sig = n; S.obra = E; $('app').classList.add('cafe'); OBRA.centrar(); }""")
    pg.wait_for_timeout(600)
    assert pg.evaluate("OBRA.prueba.luzVisible()") is False, 'al mediodía no debería haber capa de luz'
    pg.evaluate("() => OBRA.prueba.hora(22)"); pg.wait_for_timeout(900)
    r = pg.evaluate("""() => ({ visible: OBRA.prueba.luzVisible(), mezcla: getComputedStyle($('luzLienzo')).mixBlendMode, lampara: OBRA.prueba.luz(13.5, 19.5),
        rincon: OBRA.prueba.luz(10.5, 20.5), pared: OBRA.prueba.luz(12.5, 18, 1.2), afuera: OBRA.prueba.luz(18.5, 25), letrero: OBRA.prueba.luz(LETRERO[0], LETRERO[1], .62), vidrio: OBRA.prueba.luz(11.5, 18.06, 1.45) })""")
    assert r['visible'] and r['mezcla'] == 'multiply', f'de noche la capa de luz no se ve: {r}'
    assert sum(r['lampara']) > sum(r['afuera']) + 250, f'la lámpara no alumbra el piso: {r}'
    assert sum(r['letrero']) > sum(r['afuera']) + 150, f'el letrero con el nombre no se lee de noche (v3.80): {r}'
    assert sum(r['pared']) > sum(r['afuera']) + 150, f'la lámpara no alumbra la pared: {r}'
    assert sum(r['lampara']) > sum(r['rincon']) + 150, f'lejos de la lámpara debería verse más oscuro: {r}'
    assert sum(r['rincon']) > sum(r['afuera']) + 40, f'un cuarto con lámparas se aclara entero un poco: {r}'
    assert sum(r['vidrio']) < min(sum(r['pared']) - 120, sum(r['afuera']) + 100), f'por el vidrio de la ventana debería verse la noche: {r}'
    pg.screenshot(path=str(CAPTURAS / 'noche.png'))
    assert not pg.errores, pg.errores
    c.close()


def p_comentan(b, url):
    """v3.41: el cliente que llega después de poner un mueble nuevo lo comenta («¡Qué linda la lámpara nueva!», con el/la bien dicho);
    lo que ya no está puesto no se comenta."""
    c, pg = abrir(b, url)
    a_unir(pg)
    r = pg.evaluate("""() => { const r = {};
      S.obra.cosas.push({ n: S.obra.sig++, id: 'lampara', u: 11, v: 19, g: 0, e: 0 }); notarMueble('lampara'); llegada(0, 0); r.uno = llegadas[0].frase;
      S.obra.cosas.push({ n: S.obra.sig++, id: 'farol', u: 12, v: 23, g: 0, e: 0 }); notarMueble('farol'); llegada(1, 0); r.dos = llegadas[1].frase;
      notarMueble('sofa'); llegada(2, 0); r.tres = llegadas[2].frase;
      r.formas = ['lampara', 'farol', 'letras_luz', 'regalos_navidad', 'sofa'].map(id => DICE_NUEVO[0](formasMueble(id)));
      dibujar(); return r; }""")
    assert 'lámpara' in r['uno'] and 'farol' in r['dos'], f'no comentan el mueble nuevo: {r}'
    assert 'sofá' not in r['tres'], f'comentó un mueble que no está puesto: {r}'
    assert r['formas'] == ['¡Qué linda la lámpara nueva!', '¡Qué lindo el farol nuevo!', '¡Qué lindas las letras nuevas!', '¡Qué lindos los regalos nuevos!',
                           '¡Qué lindo el sofá nuevo!'], r['formas']
    pg.wait_for_timeout(500)
    assert pg.evaluate("document.querySelectorAll('#clientes .dice.larga').length") >= 1, 'el comentario largo no lleva su burbuja ancha'
    assert not pg.errores, pg.errores
    c.close()


def p_tipos(b, url):
    """v3.41: tareas por tipo: «2 luces» cuenta cualquier cosa que alumbra (y el catálogo abre en Luces), «2 plantas» cualquier planta,
    y al final hay tres más (pared, luces y plantas)."""
    c, pg = abrir(b, url)
    pg.evaluate(CERRAR)
    r = pg.evaluate("""() => { guardar = () => {}; const E = obraNueva(); E.intro = 1; let n = 1; const pon = (id, u, v, g = 0) => E.cosas.push({ n: n++, id, u, v, g, e: 0 });
      pon('vela_mesa', 12, 20); pon('farol', 13, 23); pon('topiario_mesa', 11, 20); pon('arbusto', 9, 23); pon('cuadro', 12, 18, 0); E.sig = n; S.obra = E;
      const r = { luces: OBRA.cuanto('luces'), plantas: OBRA.cuanto('plantas'), pared: OBRA.cuanto('pared'), total: TAREAS.length, finales: TAREAS.slice(19, 22).map(t => Object.keys(t.pide)[0]) };
      S.tarea = 6; r.t6 = progresoTarea(tareaActual()).lista; S.tarea = 3; r.t3 = progresoTarea(tareaActual()).lista; return r; }""")
    assert r == {'luces': 2, 'plantas': 2, 'pared': 1, 'total': 30, 'finales': ['pared', 'luces', 'plantas'], 't6': True, 't3': True}, r
    pg.evaluate("() => { S.tarea = 6; S.monedas = 500; OBRA.entrar('muebles'); $('panel').classList.remove('ver'); }")
    pg.wait_for_timeout(300)
    assert pg.evaluate("() => TIPOS_PIDE.luces.ids.includes(document.querySelector('#obraPanel [data-mu]').dataset.mu)"), 'con la tarea de las luces, el catálogo no abre en Luces'
    assert not pg.errores, pg.errores
    c.close()



def p_economia(b, url):
    """v3.66: los números del juego (herramientas/simular.js): energía, monedas y diamantes al día, y cuánto duran el pase y la semana.
    Los muebles de antes devuelven lo que costaban y los de ahora lo que costaron; la semana pide según el nivel del lunes."""
    r = subprocess.run(['node', 'herramientas/simular.js'], cwd=str(CARPETA), capture_output=True, text=True, encoding='utf-8')
    assert r.returncode == 0, r.stderr or r.stdout
    c, pg = abrir(b, url); pg.evaluate(CERRAR)
    r = pg.evaluate("""() => { guardar = () => {}; const W = { c: {}, hechos: [] }, sube = [0, 1, 2, 3, 4, 5, 6].every(d => SEMANA_RETOS[d].every(([t, m], k) => retoDe(W, d, k)[1] === m && retoDe({ ...W, nv: 17 }, d, k)[1] >= m));
      S.semana = null; S.nivel = 17; semanaActual(); return { sube, nv: S.semana.nv, pide: [retoDe(S.semana, 6, 3)[1], retoDe(S.semana, 6, 0)[1]],
        rebajas: [PAQUETES.bienvenida, ...PAQUETES.lista].map(rebajaPaq), muebles: Object.values(MUEBLES).filter(m => !m.recuerdo && !m.nani).every(m => m.precio >= m.antes && m.antes > 0), basicos: ['silla', 'mesa', 'caja'].map(x => MUEBLES[x].precio - MUEBLES[x].antes) }; }""")
    assert r['sube'] and r['nv'] == 17 and r['pide'] == [90, 7] and r['muebles'] and r['basicos'] == [0, 0, 0], r
    assert all(20 <= x <= 55 for x in r['rebajas']), r
    # Vender: el de antes (sin p) devuelve su precio viejo; el comprado ahora, lo que costó
    r = pg.evaluate("""() => { const E = S.obra, o = MUEBLES.sofa; E.cosas.push({ n: 9001, id: 'sofa', u: 40, v: 40, g: 0, e: 0 }, { n: 9002, id: 'sofa', u: 44, v: 40, g: 0, e: 0, p: o.precio }); OBRA.prueba.rehacer();
      const m = S.monedas; OBRA.prueba.vender(9001); const a = S.monedas - m; OBRA.prueba.vender(9002); return [a === o.antes, S.monedas - m - a === o.precio, o.precio > o.antes]; }""")
    assert r == [True, True, True], r
    assert not pg.errores, pg.errores
    c.close()


def p_dificultad(b, url):
    """v3.42: más reto. La energía se recarga 1 cada 3 minutos (v3.81; antes 2) y las burbujas dan la mitad; quien tenía más de 150 guardada queda en 150
    una sola vez (formato 10, y otra vez en el 15, v3.72); después puede pasar. Y en Tesoros y la cocina el tablero no salta al levantar una pieza (antes la clase chocaba con Tareas)."""
    c, pg = abrir(b, url)
    pg.evaluate(CERRAR)
    r = pg.evaluate("""() => { guardar = () => {}; const g = JSON.parse(JSON.stringify(S)); g.formato = 9; g.energia = 700; const h = leerPartida(JSON.stringify(g));
      const g2 = JSON.parse(JSON.stringify(S)); g2.formato = 9; g2.energia = 90; const h2 = leerPartida(JSON.stringify(g2));
      const g3 = JSON.parse(JSON.stringify(h)); g3.energia = 400; const h3 = leerPartida(JSON.stringify(g3));
      const g4 = JSON.parse(JSON.stringify(h)); g4.formato = 14; g4.energia = 320; g4.diamantes = 999; g4.monedas = 8888; const h4 = leerPartida(JSON.stringify(g4));   // solo se toca la energía
      return [h4.energia, h4.diamantes, h4.monedas, h.energia, h.formato === FORMATO_PARTIDA, h2.energia, h3.energia, SEGUNDOS_POR_ENERGIA, textoRecarga(), ESPECIALES.energia_1.energia, ESPECIALES.energia_4.energia]; }""")
    assert r == [150, 999, 8888, 150, True, 90, 400, 180, '1 cada 3 minutos', 5, 75], r
    for abre, tab in (('abrirMini()', 'mTab'), ('abrirCocina()', 'pTab')):
        pg.evaluate(f"() => {{ S.nivel = 14; S.gotas = 40; if (!S.mascota) S.mascota = perritaNueva('Nani'); MASCOTA.noche = [24, 0]; {abre}; }}")
        pg.wait_for_timeout(600)
        r = pg.evaluate(f"() => {{ const t = $('{tab}'), a = t.offsetHeight; t.children[0].classList.add('levantada'); const d = t.offsetHeight; t.children[0].classList.remove('levantada'); return [a, d]; }}")
        assert r[0] == r[1], f'{abre}: el tablero cambia de alto al levantar una pieza {r}'
        pg.evaluate(CERRAR); pg.wait_for_timeout(200)
    # Muebles por nivel: con candado y «Nivel 16» antes; abiertos desde su nivel; la ventana de nivel lo anuncia
    r = pg.evaluate("() => [Object.keys(NIVEL_MUEBLE).filter(id => !MUEBLES[id]), Object.keys(NIVEL_MUEBLE).filter(id => TAREAS.some(t => (t.abre || []).includes(id) || t.pide[id])), avisosDeNivel(16).some(a => a.etq === 'Muebles nuevos')]")
    assert r == [[], [], True], r
    carta = "() => { const c = document.querySelector('#obraPanel [data-mu=\"colgante_mimbre\"]'); return c && [c.classList.contains('cerrada'), c.querySelector('.p').textContent.trim().endsWith('Nivel 16')]; }"
    pg.evaluate("() => { S.nivel = 14; S.tarea = 6; S.monedas = 500; OBRA.entrar('muebles'); $('panel').classList.remove('ver'); }"); pg.wait_for_timeout(300)   # la tarea 6 (luces) abre en Luces
    assert pg.evaluate(carta) == [True, True], pg.evaluate(carta)
    pg.evaluate("() => { S.nivel = 16; OBRA.entrar('muebles'); $('panel').classList.remove('ver'); }"); pg.wait_for_timeout(300)
    assert pg.evaluate(carta)[0] is False, pg.evaluate(carta)
    assert not pg.errores, pg.errores
    c.close()



def p_visita(b, url):
    """v3.91: desde el concurso se toca a alguien, sale su ficha (con sus horas jugadas) y se visita su cafetería. La partida propia no se toca."""
    c, pg = abrir(b, url); pg.evaluate(CERRAR)
    # Su cafetería, con cosas que el juego no conoce y un nombre con código: nada de eso puede entrar
    suya = pg.evaluate("""() => { const E = obraNueva(); E.cosas = [{ n: 1, id: 'mostrador', u: 11, v: 19, g: 0, e: 0 }, { n: 2, id: 'mesa_cuadrada', u: 12, v: 20, g: 0 }, { n: 3, id: 'silla', u: 12, v: 21, g: 2 },
      { n: 4, id: 'no_existe', u: 13, v: 20, g: 0 }, { n: 5, id: 'constructor', u: 13, v: 20, g: 0 }, { n: 6, id: 'silla', u: 'x', v: 1, g: 0 }, null]; E.paredes['rara'] = { c: 'crema' }; E.paredes['12,18,a'] = { c: 'nada', a: 'hueco' };
      return { id: 'A', nom: 'Ana<b>', foto: AVATARES.findIndex(a => a.id === 'mary'), nv: 20, jug: 151200, cafe: 'Dulce <i>Marea', hist: 2, estrellas: 3, camino: 3, mascota: { nombre: 'Luna', ropa: 'bandana', tiene: ['bandana', 7], estilo: { cama: 3, otra: 'x' } }, obra: E }; }""")
    cab = {'Access-Control-Allow-Origin': '*', 'Content-Type': 'application/json'}; falla = [False]
    c.route('**/visita?*', lambda r: r.fulfill(status=404 if falla[0] else 200, headers=cab, body=json.dumps({} if falla[0] else suya)))
    pg.evaluate("""() => { S.nivel = 12; S.monedas = 77; S.perfil.nombre = 'Yo'; S.perfil.avatar = 0; S.logros.pedidos = 10; S.logros.dias = 2; delete S.jugado; rankingT = Date.now() + 1e9;
      rankingNube = { filas: [{ id: 'A', nom: 'Ana<b>', foto: 13, nv: 20, sem: periodo(7).id, pts: 500, jug: 151200, cafe: '' }, { id: 'B', nom: 'Bea', foto: 1, nv: 4, sem: 0, pts: 0 }] }; guardar(); window.mia = S; }""")
    # Las horas: lo de antes se calcula (10 pedidos y 2 días) y desde ahí cada segundo tocando cuenta; sin tocar un rato, no
    r = pg.evaluate("() => { ultimoToque = Date.now(); const a = jugadoYa(); contarJugado(); contarJugado(); const b = S.jugado; ultimoToque = Date.now() - JUGADO.pausa * 1000 - 1; contarJugado(); const c = S.jugado; ultimoToque = Date.now(); delete S.jugado; nube = { rev: 4000 }; const d = jugadoYa(); nube = null; S.jugado = c; return [a, b - a, c - b, d, horasT(40), horasT(1500), horasT(151200)]; }")
    assert r == [10 * 90 + 2 * 300, 2, 0, 60000, '1 min', '25 min', '42 h'], r
    pg.evaluate('() => abrirConcurso()'); pg.wait_for_timeout(600)
    assert pg.evaluate("[...document.querySelectorAll('#panel [data-jug]')].map(x => !!x.querySelector('.vjCasa')).join()") == 'true,false,true', 'la casita va en las demás, no en la tuya'
    pg.evaluate("() => document.querySelector('#panel .cFila.yo').click()")
    assert pg.evaluate("[!!document.querySelector('.vjFicha .vjDatos'), document.querySelector('.vjIr')]") == [True, None], 'tu ficha sale sin el botón de visitar'
    pg.evaluate("() => { document.querySelector('.vjFicha [data-vj=atras]').click(); document.querySelector('#panel [data-jug=\"0\"]').click(); }"); pg.wait_for_timeout(500)
    r = pg.evaluate("[document.querySelector('.vjFicha h2').textContent, document.querySelector('.vjDatos b').textContent, document.querySelector('.vjFicha .letreroC b').textContent, $('panel').scrollHeight <= $('panel').clientHeight]")
    assert r == ['Ana<b>', '42 h', 'Café Ana<b>', True], r
    pg.screenshot(path=str(CAPTURAS / 'visita_ficha.png'))
    # Si no contesta, se queda donde estaba y se puede intentar otra vez
    falla[0] = True; pg.evaluate("() => document.querySelector('.vjIr').click()"); pg.wait_for_function("() => document.querySelector('.vjIr') && !document.querySelector('.vjIr').disabled"); assert pg.evaluate('!VISITA && S === window.mia')
    falla[0] = False; pg.evaluate("() => document.querySelector('.vjIr').click()"); pg.wait_for_function('() => VISITA && !cambiando')
    r = pg.evaluate("""() => { const antes = localStorage.getItem(GUARDADO); S.monedas = 5; guardar(); const barra = getComputedStyle($('monedas')).visibility, q = OBRA.prueba.quienEsta();
      return [S !== window.mia, VISITA.mia === window.mia, antes === localStorage.getItem(GUARDADO), S.obra.cosas.map(k => k.n).join(), 'rara' in S.obra.paredes, S.obra.paredes['12,18,a'].a, S.mascota.nombre, S.mascota.tiene.join(), S.mascota.estilo.cama, nadaAbierto(), barra,
        encargado(), q.globos.length, document.querySelector('.vjDe>b').textContent, document.querySelectorAll('#pedidosCafe.ver, #cajaCafe.ver').length]; }""")
    assert r == [True, True, True, '1,2,3', False, None, 'Luna', 'bandana', 'rosa', False, 'hidden', 'mary', 1, 'Dulce <i>Marea', 0], r
    pg.evaluate("() => { dibujar(); dispatchEvent(new Event('resize')); }")
    pg.wait_for_timeout(1300); pg.screenshot(path=str(CAPTURAS / 'visita.png'))   # (y el reloj de cada segundo corre sin tocar nada)
    assert pg.evaluate("() => { const a = window.mia.jugado; ultimoToque = Date.now(); contarJugado(); return window.mia.jugado - a; }") == 1, 'de visita también se está jugando'
    pg.click('[data-vj=volver]'); pg.wait_for_function('() => !VISITA && !cambiando'); pg.wait_for_timeout(300)
    r = pg.evaluate("[S === window.mia, S.monedas, $('app').classList.contains('visita'), ventanaAbierta('.concursoV') && 1, $('visitaV').innerHTML, getComputedStyle($('monedas')).visibility]")
    assert r == [True, 77, False, 1, '', 'visible'], r
    # Si se va a otra app estando de visita, tu partida vuelve antes que nada
    pg.evaluate("() => { document.querySelector('#panel [data-jug=\"0\"]').click(); document.querySelector('.vjIr').click(); }"); pg.wait_for_function('() => VISITA && !cambiando')
    assert pg.evaluate("() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange', { bubbles: true })); const r = !VISITA && S === window.mia; delete document.hidden; return r; }")
    assert not pg.errores, pg.errores
    c.close()


def p_retos(b, url):
    """v3.45: retos de la semana (7 días, cada uno abre 5 retos; puntos que llenan una barra de premios). v3.49: el concurso de cocina
    es el ranking de las cuentas por nivel, ya no hay regalo de nivel y estos botones solo se ven en la cafetería. Formato 11 (S.regNv)."""
    c, pg = abrir(b, url)
    pg.evaluate(CERRAR); pg.wait_for_timeout(300)
    r = pg.evaluate("""() => { guardar = () => {}; const g = JSON.parse(JSON.stringify(S)); g.formato = 10; delete g.regNv; const h = leerPartida(JSON.stringify(g));
      return [h.regNv, h.formato === FORMATO_PARTIDA, FORMATO_PARTIDA >= 11]; }""")
    assert r == [0, True, True], r
    # Retos de la semana: lo que se cuenta en las metas cuenta también aquí; se cobra el reto y luego un premio de la barra
    r = pg.evaluate("""() => { S.nivel = 10; S.semana = null; S.monedas = 0; contar('servir', 12); const W = semanaActual();
      const listos = retosListos(); abrirSemana(0); return [W.c.servir, W.c.dias, listos >= 2, !!$('panel').querySelector('[data-sr="1"]')]; }""")
    assert r == [12, 1, True, True], r
    # Espera la entrada del boleto. Después sigue meciéndose y nunca se queda quieto.
    pg.wait_for_function("""() => !$('panel').classList.contains('abre') && !document.querySelector('[data-sr="1"]').closest('.sReto').getAnimations().some(a => a.effect.getComputedTiming().iterations !== Infinity && a.playState === 'running')""")
    pg.click('#panel [data-sr="1"]', force=True); pg.wait_for_timeout(300)
    r = pg.evaluate("() => [S.semana.pts, S.monedas, S.semana.hechos.includes(1), $('panel').scrollHeight - $('panel').clientHeight, document.querySelectorAll('#panel .sDia.cerrado').length, diaSemana()]")
    assert r[:3] == [150, pg.evaluate('METAS.servir.premio.monedas'), True], r   # el reto y la meta del día de servir
    assert r[3] <= 4, f'hay que deslizar los retos de la semana ({r[3]} px)'
    assert r[4] == 6 - r[5], r
    # v3.59: al cobrar cae el sello, el boleto baja al final y la ventana no se arma de nuevo (Christian y los faroles siguen en lo suyo)
    r = pg.evaluate("() => { window.chris = $('panel').querySelector('.smChris'); return !!$('panel').querySelector('.sReto.hecho .smSello'); }")
    assert r, 'el reto cobrado no lleva su sello'
    pg.wait_for_timeout(1100)
    r = pg.evaluate("""() => { const p = $('panel'), f = [...p.querySelectorAll('.sReto')].map(x => x.dataset.rk); p.querySelector('.sDia[data-sd="6"]').click();
      const cerrado = diaSemana() < 6 ? p.querySelector('.smGlobo').textContent.includes('se abren') : true; p.querySelector('.sDia[data-sd="0"]').click(); p.querySelector('[data-sp="5"]').click();
      return [f[4], p.querySelector('.sPts0').textContent, window.chris === p.querySelector('.smChris'), p.querySelectorAll('.sDia').length, p.querySelectorAll('.sDia.hoy').length, cerrado, p.querySelector('.smGlobo').textContent.startsWith('Con '+RUTA_TEMPORADA[5].pts+' puntos')]; }""")
    assert r == ['1', '150', True, 7, 1, True, True], r
    pg.screenshot(path=str(CAPTURAS / 'retos_semana.png'))
    pg.evaluate("() => { S.semana.pts = 600; S.energia = 0; abrirSemana(0); }"); pg.wait_for_timeout(200)
    pg.click('#panel [data-sp="0"]', force=True); pg.wait_for_timeout(300)
    r = pg.evaluate("() => [S.energia, S.semana.cob, S.regalos.at(-1)?.id]")
    assert r == [0, [0], 'cofre_energia'], r
    # Concurso (v3.88): ranking de la semana por puntos (clientes, eventos y construcciones). Cada foto lleva su nivel en la estrella (v3.90). Quien no ha jugado esta semana va con 0; tu fila va con los de este aparato
    pg.evaluate(CERRAR)
    r = pg.evaluate("""() => { const sem = periodo(7).id; S.puntos = null; const cero = puntosSemana().t; rankingT = Date.now();
      rankingNube = { filas: [{ id: 'A', nom: 'Ana', foto: 0, nv: 3, sem, pts: 500 }, { id: S.perfil.id, nom: 'Vieja', foto: 0, nv: 5, sem, pts: 900 }, { id: 'B', nom: 'Bea', foto: 1, nv: 40, sem: sem - 1, pts: 9999 }] };
      S.nivel = 12; for (let k = 0; k < 12; k++) sumarPuntos('cl'); sumarPuntos('ev'); S.obra.cosas.push({ n: 999991 }, { n: 999992 }); const con2 = puntosSemana().t; S.obra.cosas.splice(-2); const sin2 = puntosSemana().t;
      const sin = tablaConcurso(); nube = { token: 'x' }; const con = tablaConcurso(); nube = null; abrirConcurso(); pintarRetos();
      const v = [cero, con2, sin2, sin.filas.map(f => f.pts), sin.lugar, con.filas.length, con.lugar, document.querySelectorAll('#panel .cFila:not(.libre)').length, [...document.querySelectorAll('#panel .cFila:not(.libre)')].map(x => x.querySelector('.cEst').textContent).join(), $('concursoBtnT').textContent, $('panel').scrollHeight <= $('panel').clientHeight + 1];
      // Lunes: vuelve a cero y guarda cómo le fue
      S.puntos.sem--; S.puntos.lugar = 2; const N = puntosSemana(); return [...v, N.t, N.antes]; }""")
    assert r == [0, 210, 180, [900, 500, 180, 0], 3, 3, 2, 4, '5,3,12,40', '3.º', True, 0, {'pts': 180, 'lugar': 2}], r
    pg.screenshot(path=str(CAPTURAS / 'concurso_ranking.png'))
    # Un premio del concurso viejo (v3.45–3.48) que quedó sin cobrar se cobra una vez
    r = pg.evaluate("() => { S.diamantes = 0; S.regalos = []; S.concurso = { id: 1, pts: 50, fin: 1 }; abrirConcurso(); return !!$('panel').querySelector('[data-cc]'); }")
    assert r, 'no sale el premio del concurso viejo'
    pg.wait_for_timeout(500)   # la ventana entra con rebote: tocar mientras se mueve a veces caía fuera del botón
    pg.click('#panel [data-cc]', force=True); pg.wait_for_timeout(300)
    r = pg.evaluate("() => [S.diamantes, S.regalos.some(x => x.id === 'cofre_dorado'), S.concurso.cob, typeof abrirRegaloNv, !!$('regaloNvBtn')]")
    assert r == [15, True, True, 'undefined', False], r
    # El horno y sus guantes no reactivan los demás eventos del festival.
    pg.evaluate("""() => { S.nivel=12; S.tuto=-1; S.mascota=perritaNueva('Nani'); EVENTO.desde=5;
      S.festival=null; S.evento={k:'en pausa'}; S.pase={t:-1,pts:400,cob:[1]};
      dibujar(); pintarPerroBtn(); pintarRetos(); }"""); pg.wait_for_timeout(350)
    assert pg.evaluate("""() => {
        const p=S.pedidos.find(Boolean); FEST.servir(p); FEST.unir(); sumarSellos(5);
        return !miEvento() && !eventoAhora() && !visperaEvento() && !paqueteAhora() && !accesoSellos() &&
          FEST.bandeja({...p,gotas:2}).includes('data-ft="horno"') && !$('clientes').querySelector('.fichaB') && S.festival.barco>=1 &&
          S.evento.k==='en pausa' && S.pase.pts===400 && !avisosDeNivel(6).some(x=>x.etq==='Festival');
    }""")
    for _ in range(2):
        r = pg.evaluate("""() => { const vis = x => !!x.getBoundingClientRect().width;
          const col = l => { const r = l.map(id => $(id).getBoundingClientRect()); return r.every((a, i) => !i || a.top >= r[i - 1].bottom + 4) && r[r.length - 1].bottom < innerHeight; };
          const izq = [...$('retosFila').children].filter(vis).map(x => x.id), der = $('temporadaBtn').getBoundingClientRect().left > innerWidth / 2;
          const ev = [...$('eventos').querySelectorAll('.tarjeta')].filter(vis).map(x => x.id);
          const unir = ['nivelBtn','estrellasBtn','turboBtn','libretaBtn'], cafe = ['albumBtn','paredesBtn','concursoBtn','ajustesBtn'];
          if (!enCafe()) return ['tablero', vis($('retosFila')), vis($('albumBtn')), vis($('bonoMapa')) || cafe.some(id=>vis($(id))), unir.every(id=>vis($(id))), ev];
          const fila = ids => ids.every((id,i) => vis($(id)) && (!i || $(ids[i-1]).getBoundingClientRect().right <= $(id).getBoundingClientRect().left));
          return ['cafe', izq, der && col(izq) && vis($('bonoMapa')) && col(['bonoMapa','temporadaBtn','ftguantes','nvFaro']) && !vis($('tarjSemana')) && !vis($('ftrecarga')) && !$('ftmetas') && !$('ftbono'), ev,
            fila(['tareasBtn','amigosBtn','construirBtn','batidorBtn']) && fila(cafe) && !unir.some(id=>vis($(id)))]; }""")
        if r[0] == 'tablero': assert r == ['tablero', False, False, False, True, ['tarjSemana','uRio','uHorno']], r
        else: assert r == ['cafe', ['perroBtn','ftruleta','fthorno'], True, ['temporadaBtn'], True], r
        if r[0] == 'tablero':
            pg.locator('#tarjSemana').click()
            pg.wait_for_selector('#panel.ver .semanaV', timeout=4000)
            pg.evaluate(CERRAR)
        else:
            pg.locator('#amigosBtn').click()
            pg.wait_for_selector('#panel.ver .amTarj', timeout=3000)
            pg.evaluate(CERRAR)
        pg.screenshot(path=str(CAPTURAS / f'retos_{r[0]}.png'))
        pg.evaluate("() => cambiarModo()"); pg.wait_for_timeout(1500)
    assert not pg.errores, pg.errores
    c.close()


def p_regalo(b, url):
    """v3.60: el regalo del día es un mueble de casilleros que llena cualquier pantalla sin deslizarse; nada se monta sobre nada (el dueño: los
    números y los ✓ «que no estén arriba de nada»); la puerta de otro día no se abre y dice qué trae; la caja de los días en total se da sola."""
    for vista in (TELEFONO, {**TELEFONO, 'viewport': {'width': 375, 'height': 553}}, IPAD):
        c, pg = abrir(b, url, vista)
        pg.evaluate(CERRAR); pg.wait_for_timeout(300)
        # Día 5 seguido y 15 en total: da el premio del día y, además, la caja de los 15 días
        r = pg.evaluate("""() => { guardar = () => {}; const p5 = RACHA[4], d = S.diamantes, n = S.regalos.length; S.logros.dia = 'ayer'; S.logros.dias = 14; S.racha = { dia: claveAyer(), dias: 4 };
          const t = cajaTotal(15), esp = (p5.diamantes || 0) + (t.premio.diamantes || 0); revisarRacha(); const otra = S.diamantes; revisarRacha();
          return [S.racha.dias, S.logros.dias, t.dia, S.diamantes === otra && S.diamantes - d >= esp, S.regalos.length - n, $('panel').classList.contains('ver'), cajaTotal(8) === undefined, cajaTotal(37).dia]; }""")
        assert r == [5, 15, 15, True, 1, True, True, 7], r
        pg.wait_for_timeout(1900)
        mide = """() => { const p = $('panel'), m = p.querySelector('.regaloV').getBoundingClientRect(), R = x => x.getBoundingClientRect(), choca = (a, b, g = 1) => a.left < b.right - g && b.left < a.right - g && a.top < b.bottom - g && b.top < a.bottom - g;
          const mal = []; for (const h of p.querySelectorAll('.rgHueco, .rgCaja')) { const v = [...h.querySelectorAll('.gp b, .rgListo, .gp .pic')].filter(x => R(x).width && getComputedStyle(x).visibility === 'visible' && getComputedStyle(x).display !== 'none');
            v.forEach((a, i) => v.slice(i + 1).forEach(b => { if (!a.contains(b) && !b.contains(a) && choca(R(a), R(b), 2.5)) mal.push(h.className + ': ' + (a.className || a.textContent) + ' / ' + (b.className || b.textContent)); })); }
          const fuera = ['.rgTitulo', '.rgMueble', '.cerrar', '.rgAbajo'].filter(s => { const r = R(p.querySelector(s)); return r.left < m.left - 2 || r.right > m.right + 2 || r.top < m.top - 2 || r.bottom > m.bottom + 2; });
          return [p.scrollHeight - p.clientHeight <= 2, mal, fuera]; }"""
        r = pg.evaluate(mide); assert r == [True, [], []], r
        # Una puerta que falta: no se abre y la tabla dice qué trae. La de hoy: se abre, la caja también, y sale ¡Recoger!
        r = pg.evaluate("""() => { const p = $('panel'); p.querySelector('.d7 .rgPuerta').click(); return [p.querySelector('.d7').classList.contains('abierta'), p.querySelector('.rgDice').textContent.startsWith('Día 7:'), p.querySelectorAll('.rgHueco.ya').length]; }""")
        assert r == [False, True, 4], r
        pg.click('#panel .rgHueco.hoy .rgPuerta', force=True); pg.wait_for_timeout(2300)
        r = pg.evaluate("() => [!!$('panel').querySelector('.rgCaja.hoy.abierta'), getComputedStyle($('panel').querySelector('.recogerR')).visibility]")
        assert r == [True, 'visible'], r
        r = pg.evaluate(mide); assert r == [True, [], []], r
        pg.screenshot(path=str(CAPTURAS / f'regalo_{vista["viewport"]["width"]}x{vista["viewport"]["height"]}.png'))
        pg.click('#panel .recogerR', force=True); pg.wait_for_timeout(1200)
        assert not pg.evaluate("$('panel').classList.contains('ver')") and not pg.errores, pg.errores
        c.close()


def p_elige(b, url):
    """v3.60: la Caja tú eliges. Se abre con el segundo toque en el tablero; trae 3 premios que no cambian al cerrarla; se queda el que se
    escoge en su misma casilla y la caja se gasta. Cabe sin deslizarse; sale en la tienda, en la racha y en los niveles 6, 12, 18…"""
    for vista in (TELEFONO, {**TELEFONO, 'viewport': {'width': 375, 'height': 667}}, IPAD):
        c, pg = abrir(b, url, vista)
        a_unir(pg, 10); pg.evaluate(CERRAR); pg.wait_for_timeout(300)
        i = pg.evaluate("() => { guardar = () => {}; const i = S.b.findIndex(o => !o); S.b[i] = { t: 'esp', id: 'caja_elige' }; S.sel = -1; dibujar(); return i; }")
        pg.evaluate("i => tocar(i)", i); pg.wait_for_timeout(100)
        assert not pg.evaluate("$('panel').classList.contains('ver')"), 'la caja se abre con un solo toque'
        pg.evaluate("i => tocar(i)", i); pg.wait_for_timeout(2000)
        r = pg.evaluate("""i => { const p = $('panel'), o = S.b[i], antes = JSON.stringify(o.op), bien = o.op.length === 3 && o.op.every(x => x.t === 'esp' ? ESPECIALES[x.id] : CADENAS[x.c] && x.l >= 1 && x.l <= maxNivel(x.c)) && o.op[0].c !== o.op[1].c;
          const cabe = [...p.querySelectorAll('.elCarta, h2, .elPie')].every(x => { const r = x.getBoundingClientRect(), m = p.getBoundingClientRect(); return r.top >= m.top && r.bottom <= m.bottom && r.left >= m.left - 1 && r.right <= m.right + 1; });
          const flecha = $('masAbajo').classList.contains('ver');
          p.classList.remove('ver'); abrirElige(i); return [bien, cabe, flecha, p.querySelectorAll('.elCarta').length, JSON.stringify(S.b[i].op) === antes, getComputedStyle(p.querySelector('.elQuiero')).visibility]; }""", i)
        assert r == [True, True, False, 3, True, 'hidden'], r
        pg.wait_for_timeout(1900); pg.evaluate("() => $('panel').querySelector('[data-elige=\"1\"]').click()"); pg.wait_for_timeout(700)
        pg.screenshot(path=str(CAPTURAS / f'elige_{vista["viewport"]["width"]}.png'))
        r = pg.evaluate("i => { const q = JSON.stringify(S.b[i].op[1]); $('panel').querySelector('.elQuiero').click(); return [JSON.stringify(S.b[i]) === q, $('panel').classList.contains('ver')]; }", i)
        assert r == [True, False], r
        pg.wait_for_timeout(1000)
        assert pg.evaluate("i => !enVuelo.has(i)", i), 'el premio elegido se quedó volando'
        r = pg.evaluate("() => [RACHA.some(r => r.id === 'caja_elige'), DIAS_TOTAL.some(x => x.premio.id === 'caja_elige'), TIENDA.findIndex(x => x.id === 'caja_elige') === TIENDA.length - 1, regalosDeNivel(12).some(x => x.id === 'caja_elige'), regalosDeNivel(13).some(x => x.id === 'caja_elige')]")
        assert r == [True, True, True, True, False], r
        assert not pg.errores, pg.errores
        c.close()


def p_semana(b, url):
    """v3.59: la ventana de Retos de la semana por capas (quiosco de Christian) llena cualquier pantalla sin deslizarse, los textos caben en
    su boleto, el jugo llega justo a cada platillo y con movimiento reducido todo queda quieto."""
    chica = dict(viewport={'width': 375, 'height': 553}, device_scale_factor=2, is_mobile=True, has_touch=True)
    # `ancho` es lo que se puede correr a los lados: el resplandor del farol de hoy sobresale (los domingos, el último de la fila) y #panel lo recorta
    se, yo, pc = dict(chica, viewport={'width': 375, 'height': 667}), dict(chica, viewport={'width': 402, 'height': 812}), dict(viewport={'width': 1280, 'height': 800})
    for n, vista in (('chica', chica), ('SE', se), ('yo', yo), ('iPad', IPAD), ('PC', pc)):
        c, pg = abrir(b, url, dict(vista, reduced_motion='reduce'))
        pg.evaluate(CERRAR); pg.wait_for_timeout(300)
        r = pg.evaluate("""() => { guardar = () => {}; S.nivel = 12; S.semana = null; abrirSemana(); const p = $('panel'), c = p.querySelector('.semanaV'), q = s => c.querySelector(s).getBoundingClientRect(), k = c.getBoundingClientRect(), larga = [];
          for (let d = 0; d < 7; d++) { abrirSemana(d); c.querySelectorAll('.sTxt>b').forEach(b => { if (b.scrollWidth > b.clientWidth + 1) larga.push(d + ': ' + b.textContent); }); }
          const jugo = tramoQuiosco(S.semana).slice(0, -1).map((x, i) => { const v = q('.smVidrio'), s = c.querySelector(`[data-sp="${i}"]`).getBoundingClientRect(); return Math.abs(v.left + v.width * jugoSemana(x.pts) - (s.left + s.width / 2)) / k.width * 100; });
          const bol = [...c.querySelectorAll('.sReto')].map(x => x.getBoundingClientRect()), g = q('.smGlobo');
          return { desliza: p.scrollHeight - p.clientHeight, ancho: getComputedStyle(p).overflowX === 'hidden' ? 0 : p.scrollWidth - p.clientWidth, larga, jugo: Math.max(...jugo), lleno: jugoSemana(7500), alto: k.bottom <= innerHeight + 1 && k.top >= 0, boletos: bol.length, junto: bol[4].bottom <= q('.smEstante').top + 2 && bol[0].top >= q('.smFaroles').bottom - 2,
            globo: g.right <= k.right && g.top >= q('.smPlaca').top, quieto: document.getAnimations().filter(a => a.playState === 'running' && a.effect.target && a.effect.target.closest('.semanaV')).length }; }""")
        assert r['desliza'] <= 2 and r['ancho'] <= 2 and r['alto'], (n, r)
        assert not r['larga'] and r['jugo'] < 1.2 and r['lleno'] == 1 and r['boletos'] == 5 and r['junto'] and r['globo'] and r['quieto'] == 0, (n, r)
        pg.screenshot(path=str(CAPTURAS / f'semana_{n}.png'))
        assert not pg.errores and not pg.malas, (pg.errores, pg.malas)
        c.close()


def p_carteles(b, url):
    """La estación solo cuenta el viaje, conserva los cobros y separa los avisos por edición."""
    c, pg = abrir(b, url + '?dia=2026-12-23')
    ev = pg.evaluate
    ev(CERRAR)
    ev("""() => { S.tuto=-1; S.nivel=9; $('app').classList.add('cafe'); dibujar(); }""")
    assert ev("['nvCombo','nvChef','nvFaro'].every(k=>$(k).offsetWidth>0)")
    assert ev("""() => {
      const botones = id => [...$(id).children].filter(b=>b.offsetWidth && b.tagName==='BUTTON');
      if ($('nvMas') || $('tarjMini').offsetWidth || $('tarjSemana').offsetWidth || botones('eventos').length!==6) return false;
      const lado=$('nvFaro').offsetWidth;
      if (![...botones('eventos'),...botones('retosFila')].every(b=>b.offsetWidth===lado && b.offsetHeight===lado)) return false;
      if (!['nvCombo','nvChef'].every(id=>$(id).querySelector('.ico img'))) return false;
      const mas = document.createElement('button'); mas.textContent='Otro'; $('eventos').prepend(mas);
      FIESTAS.limites(); const espera=mas.classList.contains('nvEspera');
      $('nvChef').hidden=true; FIESTAS.limites();
      const entra=!mas.classList.contains('nvEspera');
      mas.remove(); $('nvChef').hidden=false; FIESTAS.limites();
      return espera && entra;
    }""")
    r = ev("""() => {
      const g=S.gotas, f=S.festival;
      FEST.servir({gotas:3,items:[{}],q:1});
      $('ftruleta').click();
      const clic=k=>$('panel').querySelector('[data-ft='+k+']:not(:disabled)').click();
      clic('rio'); clic('cobrar'); clic('ruleta');
      const antes=f.boleto; clic('girar');
      return [antes,!!f.ultimo,S.gotas===g,S.hornoMajo.guante>=5, f.rayo];
    }""")
    assert r == [1,True,True,True,150], r
    ev(CERRAR)
    r = ev("""() => {
      const saldo=()=>JSON.stringify([S.energia,S.diamantes,S.monedas,S.regalos,S.hornoMajo.guante]);
      const antes=saldo();
      for (const k of ['nvCombo','nvChef']) {
        $(k).click();
        for (const b of $('panel').querySelectorAll('[data-nv]')) b.click();
        $('panel').querySelector('.cerrar').click();
      }
      $('nvFaro').click();
      const clic=s=>$('panel').querySelector(s).click();
      clic('[data-nv=vip]'); clic('.nvViaje');
      const f=S.festival;
      $('ftPaso').click(); $('ftPaso').click();
      const dos=[f.rayo,f.paso,f.piezas,$('ftPaso').disabled];
      clic('[data-ft=recarga]');
      const primero=$('panel').querySelector('[data-meta="60"]');
      primero.click(); primero.click();
      const uno=f.rayo;
      clic('[data-nv=cobro]:not([data-meta])');
      const todo=f.rayo;
      for (let i=2;i<8;i++) {
        f.marca=Date.now()-150*FESTIVAL.recarga;
        clic('.nvViaje'); $('ftPaso').click(); clic('[data-ft=recarga]');
      }
      clic('[data-nv=cobro]:not([data-meta])');
      return [antes===saldo(),dos,uno,todo,f.paso,f.piezas,f.cobros.length,FIESTAS.listos(f),$('panel').querySelectorAll('.nvHecho').length];
    }""")
    assert r == [True,[30,2,2,True],45,60,8,8,7,0,7], r
    ev(CERRAR)
    ev("""() => { S.nivel=3; FIESTAS.entrada(); }""")
    # No mostrar el fondo del álbum vacío, ni confundir su anuncio con el de la temporada.
    for titulo in ['Navidad en la bahía','Objetivos del restaurante','Cartas de la bahía']:
        pg.wait_for_function("() => {FIESTAS.avisar();return !!document.querySelector('#panel.ver .nvEstreno')}", timeout=15000)
        cartel=pg.locator('#panel.ver .nvEstreno')
        assert cartel.locator('header b').text_content()==titulo
        assert cartel.evaluate("v=>[...v.querySelectorAll('.nvPostal img')].every(i=>i.complete&&i.naturalWidth>0)")
        if titulo=='Cartas de la bahía':
            assert cartel.locator('.ctArte img[src*="carta_nav_"]').count()==3
            assert cartel.locator('img[src*="carta_sobre"]').count()==1
        cartel.locator('[data-nv=bien]').click()
    ev("FIESTAS.entrada()")
    pg.wait_for_timeout(3200)
    assert not ev("() => {FIESTAS.avisar();return !!document.querySelector('#panel.ver .nvEstreno')}")
    assert not pg.errores and not pg.malas, (pg.errores,pg.malas)
    c.close()

def p_festin(b, url):
    """Horno independiente. Un guante produce una pieza por horno y un solo uso."""
    c, pg = abrir(b, url)
    ev = pg.evaluate
    ev(CERRAR)
    ev("() => {S.nivel=5; S.tuto=-1; $('app').classList.remove('cafe'); dibujar()}")
    assert ev("!S.hornoMajo && $('uHorno').hidden && $('ftguantes').hidden")
    r = ev("""() => {
      S.nivel=6; S.pedidos=[]; llenarPedidos(); S.b.fill(null);
      const p=S.pedidos[0]; p.items=[{c:'pan',l:3}]; p.gotas=3; dibujar(); servir(0);
      const f=S.hornoMajo, antes=f.guante;
      S.b[24]={t:'obj',c:'pan',l:3}; dibujar(); servir(0); servir(0);
      return [antes,f.guante,f.usos,FEST.bandeja({q:0,items:[{}]}),f.horno.length];
    }""")
    assert r == [2,5,0,'',49],r
    pg.wait_for_timeout(2000)
    ev(CERRAR)
    ev("FEST.abrir('horno')")
    pg.locator('.fnHornos').click()
    assert ev('[S.hornoMajo.usos,S.hornoMajo.guante]') == [1,4]
    for e,postre in enumerate([4,7,10],2):
        ev("""n=>{const f=S.hornoMajo; f.horno[30]=f.horno[31]=n-1; FEST.abrir('horno')}""",postre)
        pg.locator('[data-ftcelda="30"]').click()
        pg.locator('[data-ftcelda="31"]').click()
        r = ev("""()=>{const f=S.hornoMajo, a=f.horno.filter(Boolean).length;
          document.querySelector('.fnHornos').click();
          return [f.horno.filter(Boolean).length-a,f.guante,f.usos,f.horno[31]]}""")
        assert r == [e,5-e,e,postre],r
    r = ev("""()=>{ const f=S.hornoMajo;
      f.horno.fill(1); FEST.abrir('horno'); document.querySelector('.fnHornos').click();
      const a=[f.usos,f.guante]; f.horno.fill(0); f.guante=0; document.querySelector('.fnHornos').click();
      f.horno[21]=26; document.querySelector('.fnNani').click();
      return [...a, f.usos, f.guante, f.horno[21],f.canjes]; }""")
    assert r == [4,1,4,0,13,1],r
    r = ev("""()=>{const f=S.hornoMajo; f.guante=1; f.usos=29; f.cobros=[5,10,15,20]; FEST.abrir('horno');
      const clic=s=>$('panel').querySelector(s).click();
      clic('.fnHornos'); clic('.fnRuta');
      const antes=JSON.stringify(S); clic('.pFila[data-n="5"] .vip'); clic('[data-cerrarvip]');
      const igual=antes===JSON.stringify(S); clic('[data-meta="25"]'); clic('.paTodo'); clic('.paTodo');
      const copia=JSON.parse(localStorage.getItem(GUARDADO)).hornoMajo;
      return [igual,f.usos,f.guante,copia.cobros,copia.guante,!!document.querySelector('.paTodo:disabled')];}""")
    assert r == [True,30,2,[5,10,15,20,25,30],2,True], r
    r = ev("""()=>{const f=S.hornoMajo; f.vistos=Array.from({length:36},(_,i)=>i+1); FEST.abrir('horno');
      const a=S.energia, d=S.diamantes, s=S.album.sobres;
      const clic=q=>$('ftV').querySelector(q).click();
      clic('.fnLibro');
      for(let i=1;i<=36;i++){ const q='[data-id="'+i+'"]'; clic(q); clic(q); $('ftV').querySelector('.fnOk')?.click(); }
      const faltas=[...$('ftV').querySelectorAll('.fnGrupo')].some(x=>x.scrollWidth>x.clientWidth+1);
      const premios=[S.energia-a,S.diamantes-d,S.album.sobres-s,f.guante,f.libro.length,faltas];
      f.t--; FEST.pintar(); return premios.concat(S.hornoMajo.usos,S.hornoMajo.guante,S.hornoMajo.libro.length);
    }""")
    assert r == [306,10,2,10,36,False,0,2,0], r
    assert not pg.errores, pg.errores
    c.close()


def p_festival(b, url):
    """Circuito del festival en una partida de prueba. El saldo, la energía y el tablero principal son independientes."""
    c, pg = abrir(b, url)
    ev = pg.evaluate
    pg.set_default_timeout(5000)
    ev('EVENTOS_EXTRA.festival = EVENTOS_EXTRA.sellos = true')
    a_unir(pg, 5)
    assert ev("() => !$('clientes').querySelector('.ftBotin') && $('ftisla').hidden && $('ftrecarga').hidden && $('fthorno').hidden")
    assert ev("""() => { S.nivel=6; dibujar(); const a=[$('fthorno').hidden,$('ftrio').hidden];
      S.nivel=7; dibujar(); return a.concat([$('ftrio').hidden,$('ftisla').hidden]); }""") == [False,True,False,True]
    r = ev("""() => {
      S.nivel=15; S.energia=81; S.recarga=Date.now(); S.pedidos=[]; llenarPedidos(); S.b.fill(null);
      const p=S.pedidos[0]; p.items=[{c:'pan',l:3}]; p.gotas=3; dibujar(); servir(0);
      const f=S.festival, antes=f.barco;
      S.b[24]={t:'obj',c:'pan',l:3}; dibujar(); servir(0); servir(0);
      return [antes,f.barco,f.pedidos]; }""")
    assert r == [0,3,1],r
    pg.wait_for_timeout(2200)
    ev(CERRAR)
    estado = '[S.energia,S.diamantes,S.monedas,JSON.stringify(S.b)]'
    ev("document.querySelector('.ftBotin [data-ft=rio]').click()")
    pg.click('#ftV nav [data-ft=cobrar]')
    assert ev('[S.festival.boleto,S.festival.muelle]') == [1,1]
    pg.click('#ftV [data-ft=ruleta]')
    ev("() => {const b=$('ftV').querySelector('[data-ft=girar]');b.click();b.click()}")
    pg.wait_for_function("() => $('ftGanado').textContent.includes('Ganaste')")
    assert ev("S.festival.boleto===0 && S.festival.rueda.vistos.length===1 && S.festival.rueda.extras.length===1")
    saldo = ev(estado)   # el giro sí puede entregar energía. El viaje y el horno siguen separados.
    def ver(k):
        ev("k => $('ft'+k).click()", k)
        if k in ('horno', 'isla'):
            pg.click('#panel.ver .estrenoB .pbIr', timeout=3000)
        pg.wait_for_timeout(350)
    def accion(k):
        ev("k => $('ftV').querySelector('nav [data-ft='+k+']').click()", k)
    ver('horno')
    ev("() => { S.festival.guante=8; S.pase.pts=costoPase(); }")
    inicial = ev("sellosGanados()")
    for _ in range(2): accion('sacar')
    assert ev("sellosGanados()") == inicial + 2
    pg.wait_for_timeout(450)
    pg.drag_and_drop('[data-ftcelda="0"]','[data-ftcelda="1"]')
    assert ev("S.festival.horno.slice(0,2)") == [0,2]
    assert ev("sellosGanados()") == inicial + 3
    ev("() => {S.pase.pts=7*costoPase(); S.festival.guante=2;}")
    for _ in range(2): accion('sacar')
    ev("""() => { const x = $('ftV').querySelectorAll('[data-ftcelda]'); x[0].click(); x[2].click();
      S.formato=FORMATO_PARTIDA; S=leerPartida(JSON.stringify(S)); }""")
    assert ev("[S.festival.panes,S.festival.guante,S.festival.horno[1]]") == [1,0,2]
    accion('metas')
    ev("""() => {for(let i=0;i<2;i++) $('ftV').querySelector('[data-num="2"]').click()}""")
    assert ev("S.festival.cobros") == [2]
    ev("() => { S.festival.rayo=0; S.festival.marca=Date.now(); }")
    ver('isla')
    accion('paso')
    assert ev("S.festival.paso") == 0
    for k in range(2):
        ev("() => {S.festival.marca-=20*FESTIVAL.recarga; FEST.pintar()}")
        assert ev("S.festival.rayo") == 12
        for _ in range(4): accion('paso')
        assert ev("S.festival.rayo") == 0
    accion('bolsa')
    for _ in range(8): accion('sacar')
    ev("""() => {for (const [i,j] of [[0,1],[2,3],[4,5],[6,7],[1,3],[5,7],[3,7]]) {
        const x=$('ftV').querySelectorAll('[data-ftcelda]'); x[i].click(); x[j].click(); } }""")
    assert ev("[S.festival.paso,S.festival.piezas,S.festival.luces]") == [8,0,1]
    assert ev(estado) == saldo
    ev("() => {S.festival.t--; FEST.pintar();}")
    assert ev("[S.festival.paso,S.festival.luces,S.festival.boleto]") == [0,0,0]
    # Las cuatro recargas cuentan solo energía de viaje gastada. Compartimos el cobro con Retos.
    r = ev("""() => {
      const q = s => $('panel').querySelector(s), f = S.festival, sellos = paseActual().pts;
      FEST.abrir('recarga'); const vacia = q('.paTodo').disabled;
      q('[data-ft=isla]').click(); f.rayo=12;
      for (let i=0;i<4;i++) $('ftPaso').click();
      q('.ftRecarga').click();
      const hay = $('panel').querySelectorAll('[data-parada]').length;
      q('[data-ft=verVip]').click(); q('[data-cerrarvip]').click();
      const sinGasto = f.rayo===0 && paseActual().pts===sellos;
      q('[data-parada]').click(); q('.paTodo').click(); q('.paTodo').click();
      const primero = f.rayo;
      FEST.abrir('metas'); q('[data-ft=recarga]').click(); const alDia = q('.paTodo').disabled;
      f.rayo=12; FEST.abrir('isla');
      for (let i=0;i<3;i++) $('ftPaso').click();
      q('.ftRecarga').click(); q('.paTodo').click();
      S.formato = FORMATO_PARTIDA; S = leerPartida(JSON.stringify(S));
      FEST.abrir('recarga');
      const total = [S.festival.rayo, q('.paTodo').disabled, S.festival.cobros.length];
      S.festival.cobros=[5]; S.festival.paso=4; FEST.abrir('recarga');
      return [vacia,hay,sinGasto,primero,alDia,total,q('.paTodo').disabled,$('panel').querySelectorAll('.pCarta.hecho').length];
    }""")
    assert r == [True,2,True,2,True,[5,True,4],True,4],r
    assert ev(estado) == saldo
    # Se descuenta un giro, los premios no se repiten, el VIP no cobra y cada canje se entrega una vez.
    pg.emulate_media(reduced_motion='reduce')
    r = ev("""() => {
      const q=k=>$('ftV').querySelector('.ruVelo [data-ft='+k+']') || $('ftV').querySelector('[data-ft='+k+']');
      const clic=k=>q(k).click();
      FEST.abrir('ruleta');
      const f=S.festival, r=f.rueda;
      f.boleto=56; FEST.abrir('ruleta');
      const niveles=[];
      for (let i=1;i<=24;i++) {
        clic('girar');
        if (new Set(r.vistos).size!==i%8) return 'casilla repetida';
        if (i%8===0) niveles.push([r.nivel,f.boleto]);
      }
      const saldo=JSON.stringify([S.energia,S.monedas,S.diamantes,S.regalos,f.boleto,r.cupon]);
      clic('extraR'); clic('salirR'); clic('ayudaR'); clic('probR'); clic('ayudaR'); clic('salirR');
      if (saldo!==JSON.stringify([S.energia,S.monedas,S.diamantes,S.regalos,f.boleto,r.cupon])) return 'cobro por mirar';
      r.cupon=0; clic('tiendaR'); clic('verR');
      if (!q('canjeR').disabled) return 'canje sin saldo';
      clic('tiendaR'); r.cupon=RULETA.fases.flat().reduce((s,[n])=>s+n,0);
      for (let j=0;j<18;j++) {
        const productos=$('ftV').querySelectorAll('[data-ft=verR]');
        if (productos[j].disabled || (j<15 && !productos[j+3].disabled)) return 'fase incorrecta';
        productos[j].click(); const boton=q('canjeR'); boton.click(); boton.click();
        clic('tiendaR');
      }
      const n=S.regalos.length;
      clic('cofreR'); const fin=q('finalR'); fin.click(); fin.click();
      S.formato=FORMATO_PARTIDA; S=leerPartida(JSON.stringify(S));
      const guardada=S.festival.rueda;
      return [niveles,guardada.extras.length,guardada.canjes.length,guardada.cupon,guardada.cofre,S.regalos.length-n];
    }""")
    assert r == [[[1,48],[2,32],[2,0]],24,18,0,True,1],r
    assert not pg.errores, pg.errores
    c.close()


def p_invitaciones(b, url):
    """El pedido sobrevive a una recarga. Solo servir entrega fichas y las pantallas de ayuda no gastan recursos."""
    c, pg = abrir(b, url + '?dia=2026-12-20')
    a_unir(pg, 18)
    pg.set_default_timeout(6000)
    r = pg.evaluate("""() => {
      S.pedidos = []; S.album = albumNuevo(); revisarCartas(); S.perfil.avatar = 0;
      llegaVisita(); ENCARGO.desde = 16; ajustarFila(); dibujar();
      S.formato = FORMATO_PARTIDA; S = leerPartida(JSON.stringify(S)); llenarPedidos(); dibujar();
      const todos = S.pedidos.concat(S.invitaciones);
      return [S.invitaciones.length, S.invitaciones[0].visita, todos.length === new Set(todos.map(p => p.q)).size, S.pedidos.length === clientesEnFila()];
    }""")
    assert r == [2, 'mayer', True, True], r
    assert not pg.locator('#invitaUnir').count()
    pg.evaluate("() => cambiarModo()")
    assert pg.evaluate("() => invitaEnMapa('mayer')")
    pg.wait_for_selector('#panel.ver .aceptarP')
    pg.click('#panel .cerrar')
    pg.click('#invitaCafe'); pg.click('.aceptarP')
    pg.wait_for_function("() => cuento && !cuento.ocupado")
    assert pg.evaluate("leerPartida(JSON.stringify(S)).pedidos.filter(p => p?.visita === 'mayer').length") == 1
    for _ in range(4): pg.click('#cuento .cuLista')
    pg.wait_for_function("() => document.querySelector('.postalChat img')?.naturalWidth > 0")
    pg.click('[data-cu=pedido]')
    pg.wait_for_function("() => !enCuento() && getComputedStyle($('olaH')).display === 'none'")
    assert pg.evaluate("S.invitaciones.length === 1 && S.invitaciones[0].extra === 'encargo' && !$('invitaCafe').hidden && !$('invitaUnir')")
    pg.evaluate("() => { ENCARGO.desde=999; S.invitaciones=[]; S.pedidos=[]; S.b.fill(null); llenarPedidos(); dibujar(); }")
    for ev, clave, f, cant in [('cometas','n','feria_rombo',2),('amor','n','fe_amor_carta',33),('cava','palas','cava_pala',3)]:
        pg.evaluate(PON_EVENTO, [ev,18])
        r = pg.evaluate("""([k,n]) => { const p=S.pedidos[0]; p.gotas=n; p.items=[{c:'pan',l:3}]; dibujar();
          const btn=document.querySelector('.fichaB'), E=miEvento().E, inicio=E[k];
          servir(0); const sin=E[k]-inicio;
          S.b[24]={t:'obj',c:'pan',l:3}; dibujar(); servir(0); servir(0);
          return [sin, +btn.querySelector('b').textContent, E[k]-inicio, btn.querySelector('img').src];
        }""", [clave,cant])
        assert r[:3] == [0,min(15,cant),min(15,cant)] and f in r[3], r
        pg.wait_for_timeout(1950)
    pg.evaluate(PON_EVENTO,['faroles',18])
    assert not pg.locator('.fichaB').count()
    pg.evaluate(CERRAR)
    pg.evaluate("() => { S.nivel=9; S.turbo=1; dibujar(); }")
    energia = pg.evaluate("S.energia")
    pg.click('#turboBtn'); pg.click('.turboV .aceptarP')
    assert pg.evaluate('[turboActual(), S.energia]') == [1,energia]
    pg.evaluate("() => { S.nivel=10; S.premios=1; mostrarPremio(); }")
    pg.evaluate("document.querySelector('.recoger').click()")
    pg.wait_for_selector('.turboV .aceptarP:visible')
    pg.click('.turboV .aceptarP')
    assert pg.evaluate('turboActual()') == 1
    pg.click('#turboBtn')
    assert pg.evaluate('turboActual()') == 2
    pg.evaluate("abrirAjustes()")
    saldo = pg.evaluate('[S.monedas,S.diamantes,S.energia,S.regalos.length]')
    pg.click('[data-p=hoy]')
    assert pg.locator('.metaHoy').count() == 5
    pg.click('.metasHoy .aceptarP'); pg.click('[data-hoy]')
    assert pg.evaluate('[S.monedas,S.diamantes,S.energia,S.regalos.length]') == saldo
    pg.evaluate("abrirAjustes()"); pg.click('[data-p=valorar]')
    assert pg.locator('.valorarV .aceptarP').is_disabled()
    pg.click('[data-valor="4"]'); pg.click('.valorarV .aceptarP')
    assert pg.evaluate('leerPartida(JSON.stringify(S)).valoracion') == 4
    assert pg.locator('.estrellasV .oro').count() == 4
    assert not pg.errores, pg.errores
    c.close()


def p_visitas_cartas(b, url):
    """Los pedidos con sobre no ocupan otro pedido. Se guardan, se entregan una vez y respetan la rareza aun con duplicados."""
    c, pg = abrir(b, url + '?dia=2026-12-20')
    pg.evaluate(CERRAR)
    pg.evaluate("""() => {
        S.nivel = 18; S.pedidos = []; S.xp = 0; S.album = albumNuevo(); revisarCartas();
        S.album.sobres = 2; S.b.fill(null); S.perfil.avatar = 0;
        llegaVisita(); llegaVisita(); dibujar();
    }""")
    for i, (id_, cartas, estrellas) in enumerate([('mayer', 1, 2), ('odilio', 2, 3), ('fiorella', 4, 4)]):
        if i:
            pg.wait_for_timeout(1950)
            pg.evaluate("() => { llegaVisita(); dibujar(); }")
        assert pg.evaluate("S.invitaciones.map(p => p.visita)") == [id_]
        assert pg.evaluate("!S.pedidos.some(p => p?.visita) && !S.album.visitados?.[S.invitaciones[0].visita]")
        pg.evaluate("() => { $('invitaCafe').click(); $('panel').querySelector('.cerrar').click(); }")
        assert pg.evaluate("!$('invitaCafe').hidden && !$('panel').classList.contains('ver')")
        iniciar_invitacion(pg)
        assert pg.evaluate("$('invitaCafe').hidden && !$('invitaUnir')")
        assert pg.evaluate("S.pedidos.filter(Boolean).map(p => p.visita)") == [id_]
        assert pg.evaluate("document.querySelector('.postalB b').textContent") == '×' + str(cartas)
        pg.wait_for_function("""id => { const r = document.querySelector('.postal .retratoVisita img');
            return r && r.src.includes('visita_' + id) && r.naturalWidth > 0 && r.naturalWidth === r.naturalHeight * 2 &&
                   Math.abs(r.offsetWidth - r.offsetHeight) < 2; }""", arg=id_, timeout=6000)
        r = pg.evaluate("""() => {
            const k = S.pedidos.findIndex(p => p?.visita), p = S.pedidos[k];
            servir(k); const antes = sobresDisponibles();
            p.items.forEach((it,j) => { S.b[j] = {t:'obj', ...it}; dibujar(); });
            const cli = $('clientes').children[k];
            const listo = cli.matches('.lista:has(.servir)') && cli.querySelectorAll('.obj.ok').length === p.items.length &&
                getComputedStyle(cli.querySelector('.obj.ok'), '::after').backgroundImage.includes('image/svg+xml');
            servir(k); servir(k);
            S.album = JSON.parse(JSON.stringify(S.album));
            const tras = sobresDisponibles(), sale = sacarSobre(temporadaDe().T);
            return [antes, listo, tras, sale.length, Math.max(...sale.map(x => x.c.est)), S.album.sobres];
        }""")
        assert r[:4] == [2, True, 3, cartas] and r[4] >= estrellas and r[5] == 2, r
        pg.wait_for_selector('#panel.ver .cumplido', timeout=6000)
        saldo = pg.evaluate('[S.monedas, S.diamantes, sobresDisponibles()]')
        pg.click('.cumplido .aceptarP')
        pg.wait_for_function('() => cuento && !cuento.ocupado', timeout=5000)
        pg.click('.cuSalta')
        pg.click('[data-cu=dejar]')
        pg.wait_for_function('() => !enCuento()')
        assert pg.evaluate('[S.monedas, S.diamantes, sobresDisponibles()]') == saldo
    pg.wait_for_timeout(1950)
    r = pg.evaluate("""() => {
        llegaVisita(); const hay = S.pedidos.some(p => p?.visita);
        const normal = sacarSobre(temporadaDe().T).length;
        const ok = ALBUM.temporadas.every(T => {
          for (const x of todasCartas(T)) S.album.c[x.id] = x.est >= 2 ? 1 : 0;
          for (const v of Object.values(VISITAS_CARTAS))
            for (let n=0;n<100;n++) if (cartaAlAzar(T,v.min).est < v.min) return false;
          return true;
        });
        return [hay,normal,ok];
    }""")
    assert r == [False, 3, True] and not pg.errores, (r, pg.errores)
    c.close()


def p_album(b, url):
    """v3.88: cartas por temporada (formato 18). El álbum de antes se paga una sola vez; los sobres traen 3 cartas (las repetidas dan monedas) y se abren con su
    animación; un tema y la colección entera se cobran una vez; al acabarse la temporada lo completo llega solo y lo demás se vacía."""
    c, pg = abrir(b, url + '?dia=2026-12-20')
    pg.evaluate(CERRAR); pg.wait_for_timeout(300)
    # Los datos: 6 temas de 6 cartas con su dibujo, y las temporadas no se pisan en todo el año
    r = pg.evaluate("""() => { guardar = () => {}; const r = {};
      r.cartas = ALBUM.temporadas.every(T => T.temas.length === 6 && T.temas.every(x => x.cartas.length === 6 && x.est.length === 6) && todasCartas(T).every(k => DIBUJOS['carta_' + k.id]) && MUEBLES[T.premio.mueble].gana.includes(T.nombre));
      const d = (a, m, x) => { const t = temporadaDe(new Date(a, m - 1, x, 12)); return [t.clave, t.hay]; };
      r.dias = [d(2026, 12, 17), d(2026, 12, 18), d(2027, 1, 6), d(2027, 1, 7), d(2027, 2, 8), d(2027, 2, 27), d(2027, 2, 28), d(2027, 4, 5), d(2027, 7, 10), d(2027, 10, 24), d(2027, 10, 25)]; return r; }""")
    assert r == {'cartas': True, 'dias': [['nav2026', False], ['nav2026', True], ['nav2026', True], ['car2027', False], ['car2027', True], ['car2027', True], ['flo2027', False], ['flo2027', True], ['ver2027', True], ['cos2027', True], ['nav2027', False]]}, r
    # El álbum de antes: cada cromo paga sus monedas y un grupo lleno sin cobrar, su premio (el cobrado no). Los sobres se quedan
    r = pg.evaluate("""() => { const g = JSON.parse(JSON.stringify(S)); g.formato = 17; g.nivel = 10; const ids = k => Object.fromEntries(Object.keys(ALBUM.viejo[k][2]).map(x => [x, 2]));
      const con = (c, hechos) => { g.album = { c, sobres: 4, hechos, fam: 12 }; const h = leerPartida(JSON.stringify(g)); return [h.monedas - g.monedas, h.diamantes - g.diamantes, h.energia - g.energia, h.album.sobres, Object.keys(h.album.c).length, !!h.album.pago, h.formato === FORMATO_PARTIDA]; };
      return [con(ids(0), []), con(ids(0), ['vecinos']), con({}, [])]; }""")
    assert r == [[105, 8, 12, 4, 0, True, True], [105, 0, 0, 4, 0, True, True], [0, 0, 0, 4, 0, False, True]], r
    r = pg.evaluate("() => { S.nivel = 8; S.album = { ...albumNuevo(), sobres: 9 }; S.monedas = 0; pintarRetos(); revisarCartas(); pintarRetos(); return [S.album.t, S.album.sobres, S.monedas, $('albumBtn').hidden, $('albumBtn').classList.contains('alerta')]; }")
    assert r == ['nav2026', 5, 100, False, True], r
    # Abrir un sobre: la capa, 3 cartas, «Toca para recoger» y al tocar se va
    pg.evaluate(CERRAR); pg.evaluate("() => { $('logroAviso')?.remove(); abrirAlbum(null); }"); pg.wait_for_timeout(500); pg.click('#panel [data-asob]', force=True); pg.wait_for_timeout(2800)
    r = pg.evaluate("() => [S.album.sobres, Object.values(S.album.c).reduce((a, b) => a + b, 0), document.querySelectorAll('#sobreCapa .sSitio .carta').length, $('sobreCapa').classList.contains('listo')]")
    assert r == [4, 3, 3, True], r
    pg.screenshot(path=str(CAPTURAS / 'album_sobre.png'), scale='css')
    pg.click('#sobreCapa', force=True); pg.wait_for_timeout(1500)
    r = pg.evaluate("() => [!!$('sobreCapa'), $('panel').classList.contains('ver'), !!$('panel').querySelector('.albumV')]")
    assert r == [False, True, True], r
    # Un tema lleno se cobra una sola vez; la colección entera da el premio mayor con su mueble
    r = pg.evaluate("""() => { const T = temporadaDe().T, P = $('panel'), m = S.monedas; S.album.c = {}; cartasDe(T, T.temas[0]).forEach(k => S.album.c[k.id] = 1); abrirAlbum(0);
      const a = !!P.querySelector('[data-acob="0"]'); cobrarAlbum(0, P); cobrarAlbum(0, P); cobrarAlbum('gran', P); const uno = [a, S.monedas - m, [...S.album.hechos], !!(S.recuerdos || {}).bici_majo];
      todasCartas(T).forEach(k => S.album.c[k.id] = 1); abrirAlbum(null); const g = !!P.querySelector('[data-acob="gran"]'), d = S.diamantes; cobrarAlbum('gran', P); cobrarAlbum('gran', P);
      return [uno, g, S.diamantes - d - T.premio.diamantes, S.recuerdos.bici_majo, S.album.hechos]; }""")
    assert r == [[True, 40, ['cena'], False], True, 0, 1, ['cena', 'gran']], r
    # Se acabó la temporada: los 5 temas llenos sin cobrar llegan solos, una vez, y las cartas se vacían
    r = pg.evaluate("""() => { const T = ALBUM.temporadas[0], m = S.monedas, hecha = T.temas.slice(1).reduce((s, x) => s + (x.premio.monedas || 0), 0); S.album.t = 'nav2025'; revisarCartas(); const x = S.monedas - m; revisarCartas();
      return [x - hecha, S.monedas - m - x, Object.keys(S.album.c).length, S.album.hechos.length, S.album.t]; }""")
    assert r == [0, 0, 0, 0, 'nav2026'], r
    pg.evaluate(CERRAR)
    # Subir de nivel da un sobre (vuela al álbum)
    r = pg.evaluate("() => { S.album.sobres = 0; S.nivel = 9; S.premios = 1; mostrarPremio(); return !!$('premio').querySelector('.nvSobre'); }")
    assert r
    pg.wait_for_timeout(2500); pg.click('#premio .recoger', force=True); pg.wait_for_timeout(400)
    assert pg.evaluate("S.album.sobres") == 1
    assert not pg.errores, pg.errores
    c.close()
    # La ventana cabe sin deslizar en todos: la colección, cada tema y la espera entre temporadas
    CABE = "() => { document.getAnimations().forEach(a => { if (a.effect.getComputedTiming().iterations !== Infinity) a.finish(); }); const P = $('panel'), w = P.querySelector('.caja').getBoundingClientRect(); return [P.scrollHeight - P.clientHeight, [...P.querySelectorAll('.carta,.ctTema,.ctGran')].filter(x => { const r = x.getBoundingClientRect(); return r.left < w.left - 1 || r.right > w.right + 1; }).length]; }"
    for nom, ap in (('tel', TELEFONO), ('se', {**TELEFONO, 'viewport': {'width': 375, 'height': 553}, 'screen': {'width': 375, 'height': 553}}), ('ipad', IPAD)):
        for dia in ('2026-12-20', '2027-02-10', '2027-01-20') + (('2027-04-10', '2027-07-10', '2027-10-10') if nom == 'se' else ()):
            c, pg = abrir(b, url + '?dia=' + dia, ap); pg.evaluate(CERRAR)
            pg.evaluate("() => { guardar = () => {}; S.nivel = 12; S.album = { ...albumNuevo(), sobres: 3 }; revisarCartas(); const l = todasCartas(temporadaDe().T); l.forEach((x, k) => { if (k < 9 || k % 4 === 1) S.album.c[x.id] = 1 + k % 3; }); abrirAlbum(null); }"); pg.wait_for_timeout(900)
            r = [pg.evaluate(CABE)]; pg.screenshot(path=str(CAPTURAS / f'album_{nom}_{dia[:7]}.png'))
            if dia != '2027-01-20':
                for k in range(6): pg.evaluate('k => abrirAlbum(k)', k); r.append(pg.evaluate(CABE))
                pg.evaluate('abrirAlbum(1)'); pg.wait_for_timeout(700); pg.screenshot(path=str(CAPTURAS / f'album_{nom}_{dia[:7]}_tema.png'), scale='css')
                if dia == '2026-12-20':
                    assert not pg.locator('.ctCartas .falta .ctVer').count()
                    antes = pg.evaluate('S.album')
                    pg.evaluate("nuevasAlbum.add(document.querySelector('.ctCartas .carta').dataset.cr); abrirAlbum(1)")
                    pg.locator('.ctCartas .nuevo .ctVer').first.click(); pg.wait_for_timeout(500)
                    assert pg.locator('dialog[open] .nuevo .ctNom').count()
                    pg.screenshot(path=str(CAPTURAS / f'carta_{nom}.png'), scale='css')
                    pg.click('dialog .ctVolver'); pg.wait_for_selector('dialog.ctDetalle', state='detached')
                    assert pg.evaluate('S.album') == antes and not pg.locator('.ctCartas .nuevo').count()
            assert all(x[0] <= 4 and not x[1] for x in r), (nom, dia, r)
            assert not pg.errores, pg.errores
            c.close()


def p_pompa(b, url):
    """v3.46: a veces, al unir, sale una copia en una burbuja (bloq 'pompa'): no se une ni se mueve, se revienta con diamantes
    y si no, se va sola a su hora."""
    c, pg = abrir(b, url)
    pg.evaluate(CERRAR); pg.wait_for_timeout(300)
    pg.evaluate("() => enCafe() && cambiarModo()"); pg.wait_for_timeout(1500); pg.evaluate(CERRAR)
    r = pg.evaluate("""() => { guardar = () => {}; S.nivel = 10; BURBUJA.prob = 1; S.b = S.b.map(o => o && o.t === 'obj' ? null : o);
      const v = S.b.map((o, i) => o ? -1 : i).filter(i => i >= 0); S.b[v[0]] = { t: 'obj', c: 'cafe', l: 3 }; S.b[v[1]] = { t: 'obj', c: 'cafe', l: 3 };
      soltar(v[0], v[1]); const k = S.b.findIndex(o => o && o.bloq === 'pompa'); BURBUJA.prob = 0;
      return [k >= 0, k >= 0 && S.b[k].l, S.b[v[1]].l, k]; }""")
    assert r[:3] == [True, 4, 4], r
    k = r[3]
    pg.wait_for_timeout(600)
    # Encima no se une; tocarla dice cuánto cuesta y se revienta
    r = pg.evaluate(f"""() => {{ const j = S.b.findIndex((o, i) => o && o.t === 'obj' && !o.bloq && o.c === 'cafe' && o.l === 4); soltar(j, {k});
      const sigue = S.b[{k}].bloq === 'pompa'; S.diamantes = 10; tocar({k}); return [sigue, !!$('reventar'), !!document.querySelector('.celda.pompa .pompaB')]; }}""")
    assert r == [True, True, True], r
    pg.screenshot(path=str(CAPTURAS / 'burbuja.png'))
    pg.click('#reventar'); pg.wait_for_timeout(300)
    r = pg.evaluate(f"() => [S.diamantes, S.b[{k}].bloq || null, S.b[{k}].l]")
    assert r == [7, None, 4], r
    # La que pasó su hora se va sola
    r = pg.evaluate(f"() => {{ S.b[{k}] = {{ t: 'obj', c: 'cafe', l: 4, bloq: 'pompa', hasta: Date.now() - 1 }}; vencerPompas(); return S.b[{k}]; }}")
    assert r is None, r
    assert not pg.errores, pg.errores
    c.close()



def p_tema(b, url):
    """v3.47, línea gráfica: los dibujos de los css y los colores salen de css/tema.css, y un tema de evento cambia solo lo que trae."""
    import re
    css = {p.name: p.read_text(encoding='utf-8') for p in (CARPETA / 'css').glob('*.css')}
    fuera = [n for n, t in css.items() if n != 'tema.css' and re.search(r'url\(\.\./imagenes/', t)]
    assert not fuera, f'dibujos puestos a mano fuera de tema.css: {fuera}'
    usadas = {m for t in css.values() for m in re.findall(r'var\(--ui-([a-z0-9_]+)\)', t)}
    definidas = set(re.findall(r'--ui-([a-z0-9_]+):', css['tema.css']))
    # v3.76: en un style="…" la ruta se lee desde la página y no desde css/: en internet (que vive en /la-cafeteria/) el dibujo no se encuentra
    enjs = [p.name for p in (CARPETA / 'js').glob('*.js') if 'var(--ui-' in p.read_text(encoding='utf-8')]; assert not enjs, f'dibujos --ui- puestos desde js: {enjs}'
    assert usadas <= definidas, usadas - definidas
    # v3.89 (el dueño: «no me gusta texto con tanto ancho entre las dos filas»): lo que separa los renglones sale de --renT, --ren y --renL, nunca de un número suelto
    anchos = [(n, x) for n, t in css.items() for x in re.findall(r'line-height:(\d*\.?\d+)(?=[;}])', t) if 1.05 < float(x) < 4]
    assert not anchos, f'renglones separados a mano (usa var(--ren)): {anchos}'
    # v3.90: debajo de un dibujo que se estira va su color; sin él, en las uniones de sus pedazos se ve una rayita del fondo
    solas = [(n, x.split('{')[0].strip()[-50:]) for n, t in css.items() for x in re.findall(r'[^{}]*\{[^{}]*border-image:[^;}]*\bfill[^{}]*\}', t) if re.search(r'background:(none|transparent|#0000)[;}]', x)]
    assert not solas, f'dibujos estirados sin su color debajo: {solas}'
    c, pg = abrir(b, url)
    pg.evaluate(CERRAR); pg.wait_for_timeout(300)
    # Los dibujos de los css se encuentran (la ruta de la variable se lee bien desde cualquier css)
    r = pg.evaluate("""async () => { const u = getComputedStyle($('info')).borderImageSource.match(/url\\("?([^")]+)/)[1];
      return [u, (await fetch(u)).ok]; }""")
    assert r[1] and 'barra_info' in r[0], r
    # Un tema de prueba: trae un dibujo y un color; lo demás queda igual, y al quitarlo vuelve todo
    r = pg.evaluate("""() => { DIBUJOS_TEMA.prueba = { ventana_cinta: '../boton_verde.webp' }; TEMAS.push({ id: 'prueba', desde: '2000-01-01', hasta: '2999-01-01', colores: { '--caja1': '#ff00ff' } });
      const hoy = temaDeHoy(); ponerTema('prueba'); const st = getComputedStyle(document.documentElement);
      const en = [hoy, archivoDe('ventana_cinta'), st.getPropertyValue('--ui-ventana_cinta').includes('boton_verde'), st.getPropertyValue('--caja1').trim(), archivoDe('ventana_marco')];
      ponerTema(''); const st2 = getComputedStyle(document.documentElement);
      return [en, [archivoDe('ventana_cinta'), st2.getPropertyValue('--ui-ventana_cinta').includes('ventana_cinta'), st2.getPropertyValue('--caja1').trim()]]; }""")
    assert r[0] == ['prueba', 'imagenes/temas/../boton_verde.webp', True, '#ff00ff', 'imagenes/ventana_marco.webp'], r
    assert r[1] == ['imagenes/ventana_cinta.webp', True, '#37c3b4'], r
    # v3.48: con cartel_<v> y arte_<v> la ventana lleva su cartel y su dibujo grande, y sigue cabiendo sin deslizar; sin ellos, como siempre (v3.89: la mayoría ya son lugares; se mira en una de las que quedan)
    r = pg.evaluate("""async () => { guardar = () => {}; S.nivel = 10; S.concurso = { fin: 1 }; const suyo = [DIBUJOS.cartel_concurso, DIBUJOS.arte_concurso]; DIBUJOS.cartel_concurso = 'boton_verde.webp'; DIBUJOS.arte_concurso = 'fondo_marina.webp';
      resultadoConcurso(); await new Promise(f => requestAnimationFrame(() => requestAnimationFrame(f)));
      const p = $('panel'), h = p.querySelector('h2'), a = p.querySelector('.arteV');
      const con = [h.className, getComputedStyle(h).backgroundImage.includes('boton_verde'), !!a && a.querySelector('img').src.includes('fondo_marina'), p.scrollHeight - p.clientHeight <= 2];
      delete DIBUJOS.cartel_concurso; delete DIBUJOS.arte_concurso; resultadoConcurso(); const sin = [p.querySelector('h2').className, !!p.querySelector('.arteV')]; [DIBUJOS.cartel_concurso, DIBUJOS.arte_concurso] = suyo;
      return [con, sin]; }""")
    assert r == [['cartelV', True, True, True], ['', False]], r
    assert not pg.errores, pg.errores
    c.close()



def p_kit(b, url):
    """v3.56: el kit de un evento (cinta, adornos del marco y patrón de las listas) viste las ventanas sin alargarlas; un evento sin
    dibujos no se enciende aunque sea su fecha, y al quitarlo todo vuelve."""
    for vista in (TELEFONO, IPAD):
        c, pg = abrir(b, url, vista)
        pg.evaluate(CERRAR); pg.evaluate('() => { guardar = () => {}; S.nivel = 10; ponerTema(""); }')
        r = pg.evaluate("""async () => { const p = $('panel'), espera = () => new Promise(f => requestAnimationFrame(() => requestAnimationFrame(f)));
          const mira = async () => { $('panel').classList.remove('ver'); abrirSemana(); await espera(); const lista = getComputedStyle(p.querySelector('.smFondo')).backgroundImage.includes('boton_verde'); S.concurso = { fin: 1 }; resultadoConcurso(); await espera(); const k = p.querySelector('.caja'), f = q => getComputedStyle(k, q).backgroundImage;
            return { alto: p.scrollHeight - p.clientHeight, cinta: !!p.querySelector('h2.cintaV'), copete: f('::before') !== 'none', base: f('::after') !== 'none', lista, h: k.offsetHeight }; };
          const antes = await mira();
          TEMAS.unshift({ id: 'pruebaKit', desde: '2000-01-01', hasta: '2999-01-01' }); const vacio = temaDeHoy() !== 'pruebaKit';
          const x = '../boton_verde.webp'; DIBUJOS_TEMA.pruebaKit = { cinta: x, copete_marco: x, base_marco: x, esquina: x, esquina_d: x, patron: x };
          const hoy = temaDeHoy(); ponerTema(hoy); const con = await mira(); ponerTema(''); return { antes, vacio, hoy, con, luego: await mira() }; }""")
        assert r['vacio'] and r['hoy'] == 'pruebaKit', r
        assert all(r['con'][k] for k in ('cinta', 'copete', 'base', 'lista')) and r['con']['alto'] <= 2 and r['con']['h'] <= r['antes']['h'] + 4, r
        assert r['luego'] == r['antes'] and not any(r['antes'][k] for k in ('cinta', 'copete', 'base', 'lista')), r
        # La portada del evento también cambia la de la pantalla de carga
        r = pg.evaluate("""() => { const d = document.createElement('div'); d.id = 'carga'; d.innerHTML = '<div class="arteP"><picture><source media="(min-width:9999px)"><img src="imagenes/portada_fondo.webp"></picture></div>'; document.body.append(d);
          DIBUJOS_TEMA.pruebaKit.portada_fondo = '../boton_verde.webp'; const i = d.querySelector('img'); ponerTema('pruebaKit'); const con = i.src; ponerTema(''); const sin = i.src; d.remove(); return [con, sin]; }""")
        assert 'boton_verde' in r[0] and r[1].endswith('imagenes/portada_fondo.webp'), r
        assert not pg.errores, pg.errores
        c.close()


def p_pase(b, url):
    """Sellos de la bahía. Solo la lista se desplaza y el VIP es una vista previa."""
    for vista in (TELEFONO, IPAD):
        c, pg = abrir(b, url, vista)
        pg.evaluate(CERRAR); pg.wait_for_timeout(300)
        r = pg.evaluate("""async () => { guardar = () => {}; EVENTOS_EXTRA.sellos=true; S.nivel=10; S.pase=null; const P = paseActual(); const nueva = [P.pts === P.costo, P.costo === PASE_COSTO(S.nivel), costoPase({ pts: 9 }) === 25]; P.pts = 3 * P.costo + 5; P.cob = [1];
          abrirPase(); await new Promise(f => requestAnimationFrame(() => requestAnimationFrame(f)));
          const p = $('panel'), filas = p.querySelectorAll('.pFila');
          const a = [filas.length, p.querySelectorAll('.pCarta.vip').length, p.querySelectorAll('.pCarta.gratis.listo').length, p.querySelectorAll('.pFila.alc').length, p.scrollHeight - p.clientHeight <= 2];
          const d = S.regalos.length; p.querySelector('.pCarta.gratis.listo').click(); await new Promise(f => setTimeout(f, 50));
          const b2 = [paseActual().cob.join(), S.regalos.length - d, S.regalos.at(-1)];
          p.querySelector('[data-pasevip]').click(); await new Promise(f => requestAnimationFrame(() => requestAnimationFrame(f)));
          const c2 = [p.querySelectorAll('.paCompara .pRegs').length, p.scrollHeight - p.clientHeight <= 2];
          p.querySelector('[data-cerrarvip]').click();
          return [a, b2, c2, !!p.querySelector('.paseLista'), nueva]; }""")
        assert r == [[30, 30, 2, 3, True], ['1,2', 1, {'t':'obj','c':'pan','l':4}], [2, True], True, [True, True, True]], r   # v3.66: el costo sale del nivel y el primer premio ya viene ganado
        r = pg.evaluate("""() => {
          const P = paseActual(), q = s => $('panel').querySelector(s);
          q('[data-pasetodo]').click(); const cob = P.cob.join();
          q('[data-pasetodo]').click(); const unaVez = P.cob.join()===cob;
          q('[data-juegos]').click(); q('[data-jugar=marea]').click();
          const m = S.mini, ini = sellosGanados();
          m.vistos=[]; m.b.fill(null); m.multi=2; m.reserva=[]; S.gotas=0;
          sumarXP(1); mGenerar(); const vacio = sellosGanados();
          S.gotas=2; mGenerar(); const gasto = sellosGanados();
          m.vistos=[]; m.b.fill(null);
          for (let i=0;i<4;i++) m.b[i]={c:MINI_SERIE,l:1};
          dibujarMini(); mSoltar(0,1); mSoltar(2,3);
          q('[data-sellos]').click();
          return [cob,unaVez,vacio===ini,gasto-vacio,sellosGanados()-gasto,!!q('.paseLista')];
        }""")
        assert r == ['1,2,3', True, True, 2, 1, True], r
        r = pg.evaluate("""() => {
          const pistas = [PASE, PASE_VIP, SEMANA_PREMIOS.map(x=>x.premio), SEMANA_PREMIOS.map(x=>x.vip)];
          const uno = pistas.every(l => l.every((r,k) => Object.keys(r).length===1 && picsPremio(r).length===1 &&
            tiposPremio(r).length===1 && !!textoPremio(r) && (!r.carta || k>=l.length*2/3) && (!r.diamantes || k>=l.length/2)));
          S.album.postales = []; const sobres = S.album.sobres;
          const P = paseActual(); P.pts = P.costo * 21; P.cob=Array.from({length:20},(_,k)=>k+1);
          abrirPase(); $('panel').querySelector('[data-pase="21"]').click(); cobrarPase([21]);
          const postal = S.album.postales.slice(), sale = sacarSobre(ALBUM.temporadas[0]);
          return [uno,postal,sale.length,S.album.sobres===sobres,S.album.postales.length];
        }""")
        assert r == [True, ['ruta'], 1, True, 0], r
        assert pg.evaluate("""() => {
          const p=paseActual(); p.pts=5*p.costo; sumarSellos(7);
          const cruza=sellosGanados()===27 && avanceTramo()===2 && metaTramo()===10;
          p.pts=p.costo*29.5; sumarSellos(15);
          return cruza && escalonPase()===30 && marcaSellos()==='✓' && sellosGanados()===META_SELLOS.at(-1);
        }""")
        assert not pg.errores, pg.errores
        c.close()


def p_temporada(b, url):
    """Las misiones y los premios se cobran una sola vez entre la temporada y el quiosco."""
    for vista in (TELEFONO, IPAD):
        c, pg = abrir(b, url+'?dia=2026-12-23', vista)
        ev = pg.evaluate
        ev(CERRAR)
        ev("""() => { S.nivel=15; S.tuto=-1; S.semana=null; $('app').classList.add('cafe');
          const W=semanaActual(); W.pts=450; S.energia=10; S.paq.visto=paqueteAhora()?.clave; dibujar(); }""")
        pg.click('#temporadaBtn', timeout=4000)
        assert ev("""() => !document.querySelector('.tpDias,.tpMarca small') &&
          $('tpReloj').textContent==='17d 9h' && $('temporadaBtnT').textContent===$('tpReloj').textContent &&
          $('temporadaBtn').dataset.dibujo==='trineo' && document.querySelectorAll('.tpFila .tpGratis .tpLote>.pic').length===50 &&
          [2,3].every(n=>document.querySelector('.tpVIP .tpLote.n'+n))""")
        assert ev("""() => {const v=$('panel').querySelector('.temporadaV'), l=v.querySelector('.paseLista'), r=v.querySelector('.tpRetos');
          return v.querySelectorAll('.tpFila').length===50 && v.querySelectorAll('.tpFicha').length===5*(diaSemana()+1) &&
            l.scrollHeight>l.clientHeight && r.scrollWidth>r.clientWidth && $('tpDia').textContent && $('tpReloj').textContent}""")
        # Las vistas previas de las dos columnas no gastan recursos ni entregan premios.
        assert ev("""() => {
          const v=document.querySelector('.temporadaV'), w=JSON.stringify(S.semana);
          for(const b of v.querySelectorAll('.tpFila [data-tvip]')){
            b.click();
            if(!v.querySelector('.tpAviso,.tpConsulta')) return false;
            v.querySelector('[data-cerrarvip]')?.click();
          }
          return w===JSON.stringify(S.semana) && RUTA_TEMPORADA.every(({premio,vip}) =>
            [premio].concat(vip).every(p => textoPremio(p) && picsPremio(p).length===1));
        }""")
        azules=ev("S.regalos.filter(x=>x.id==='cofre_energia').length")
        antes=ev('[S.monedas,S.diamantes,S.energia]')
        pg.click('.tpEtiquetas [data-tvip]',timeout=3500)
        pg.click('[data-cerrarvip]', timeout=3500)
        assert ev('[S.monedas,S.diamantes,S.energia]') == antes
        pg.click('[data-treto="0"]',timeout=3500)
        pg.click('[data-tpremio="0"]',timeout=3500)
        r=ev("""() => {const w=S.semana; abrirSemana(0);
          cobrarReto(0,null); cobrarPremioSemana(0,null);
          S.formato=FORMATO_PARTIDA; S=leerPartida(JSON.stringify(S)); abrirTemporada(0);
          return [S.semana.pts, S.semana.hechos, S.semana.cob, S.monedas, S.energia,
            $('panel').querySelector('[data-tpremio="0"].cobrado .tpHecho')!==null,$('panel').querySelector('[data-treto="0"]').disabled]; }""")
        assert r == [600,[0],[0],antes[0],antes[2],True,True], (r,pg.errores)
        assert ev("S.regalos.filter(x=>x.id==='cofre_energia').length")==azules+1
        # Semana ya empezada. Cada misión da una flor, sin pérdida de sobrantes ni doble cobro.
        r=ev("""() => {
          const w=S.semana; delete w.cofres; w.pts=40;
          w.hechos=Array.from({length:23},(_,i)=>Math.floor(i/5)*10+i%5);
          const antes=[S.energia,S.regalos.length]; abrirTemporada();
          const q=s=>$('panel').querySelector(s);
          q('[data-cofresem]').click();
          const abrir=q('[data-abrircofre]'); abrir.click(); abrir.click();
          const uno=[w.pts,floresSemana(w),w.cofres];
          q('.tpDetalle [data-cerrarcofre]').click(); q('[data-cofresem]').click(); q('[data-abrircofre]').click();
          S=leerPartida(JSON.stringify(S)); const fin=semanaActual();
          return [uno,fin.pts,floresSemana(fin),fin.cofres,tomarCofreSemana(fin),S.energia-antes[0],
            S.regalos.slice(antes[1]).map(o=>o.id),fin.cob]; }""")
        assert r == [[1350,12,1],2100,1,2,False,60,['caja_sorpresa','caja_sorpresa'],[0]], r
        ev(CERRAR)
        a_unir(pg)
        r=ev("""() => {
          S.nivel=15; S.semana=null; const w=semanaActual();
          const meta=retoDe(w,0,1)[1]; w.c.servir=meta-1;
          S.pedidos[0]=nuevoPedido(); S.pedidos[0].items.forEach(it=>{S.b[S.b.findIndex(o=>!o)]={t:'obj',c:it.c,l:it.l};});
          servir(0);
          const tras=[w.c.servir===meta,w.pts,floresSemana(w)];
          abrirTemporada(0); $('panel').querySelector('[data-treto="1"]').click();
          return [tras,w.pts,floresSemana(w),tomarReto(w,0,1),tomarCofreSemana(w)]; }""")
        assert r == [[True,0,0],150,1,False,False],r
        # Ruta corta, la misma cuenta para todas las metas y sin triplicar las uniones.
        assert ev("""() => {
          const w={nv:10,c:{servir:5,unir:10,generar:15,dias:1},hechos:[],pts:0};
          for(const k of [0,1,2]) tomarReto(w,0,k,0);
          const metas=SEMANA_RETOS.slice(0,4).flatMap((dia,d)=>dia.map((_,k)=>retoDe(w,d,k))).filter(x=>x[0]==='servir');
          const g=leerPartida(JSON.stringify({...S,formato:19,semana:{...w,c:{monedas:750}}}));
          const avanzada=leerPartida(JSON.stringify({...S,formato:19,semana:{...w,nv:36,c:{resenas:4,monedas:600}}}));
          return w.pts===450 && RUTA_TEMPORADA[2].pts===450 && RUTA_TEMPORADA[9].pts===1875 &&
            RUTA_TEMPORADA.at(-1).pts===18750 && metas.map(x=>x[1]).join()==='3,5,7,10,13,16,22,31,41' &&
            retoCumplido(avanzada.semana,1,4) && !retoCumplido(avanzada.semana,2,2) &&
            retoCumplido(g.semana,2,2) && g.semana.pts===450 && g.semana.hechos.join()==='0,1,2' &&
            !tomarReto(w,0,2,0) && retoDe(w,2,1)[1]===50 && retoDe(w,2,3)[1]===75;
        }""")
        # Siete días de misiones, 417 horas de premios. Un lunes no reinicia el cofre.
        r=ev("""() => {
          S.semana=null; S.nivel=15;
          const w=semanaActual(), inicio=Date.now(), fin=w.fin;
          w.pts=2700; w.cob=[0,2]; w.hechos=[0,1,2]; w.c={};
          const fecha=window.Date;
          const avanzar=t=>{window.Date=class extends fecha{constructor(...a){super(...(a.length?a:[t]))} static now(){return t}}};
          try {
            avanzar(inicio+7*864e5);
            const a=semanaActual(), datos=[a.pts,a.fin===fin,floresSemana(a),a.cob, a.hechos.length];
            a.c={}; a.pts=0;
            avanzar(fin-1); const sigue=semanaActual().fin===fin;
            avanzar(fin); const nueva=semanaActual();
            return [Math.round((fin-inicio)/36e5),datos,sigue,nueva.fin===fin+417*36e5,nueva.pts,floresSemana(nueva)];
          } finally { window.Date=fecha }
        }""")
        assert r == [417,[2700,True,3,[0,2],0],True,True,0,0],r
        assert ev("""() => {
          S.semana=null;
          const w=semanaActual(); delete w.fin; w.pts=7500; w.cob=[0,1,2,3,4,5];
          const g=leerPartida(JSON.stringify({...S,formato:18}));
          return g.semana.pts===7500 && g.semana.cob.every((k,i) => k===HITOS_ANTERIORES[i]-1 &&
            RUTA_TEMPORADA[k].pts<=SEMANA_PREMIOS[i].pts && RUTA_TEMPORADA[k].premio) &&
            RUTA_TEMPORADA[0].premio.id==='cofre_energia' && RUTA_TEMPORADA[4].premio.energia===40 &&
            RUTA_TEMPORADA.every(({pts,premio,vip},k)=> (k===0||pts>RUTA_TEMPORADA[k-1].pts) &&
            picsPremio(premio).length===1 && [].concat(vip).every(x=>picsPremio(x).length===1 &&
              (!x.comida||CADENAS[x.comida.c].niveles[x.comida.l-1])));
        }""")
        assert not pg.errores and not pg.malas, (pg.errores,pg.malas)
        c.close()


def p_bienvenida(b, url):
    """El pack usa el cofre diario. La guía del álbum deja intactos los sobres."""
    c, pg = abrir(b, url + '?dia=2026-12-25')
    ev = pg.evaluate
    ev(CERRAR)
    ev("""() => {
        S.nivel = 2; S.tarea = 1; S.regalos = []; S.compras = null;
        S.monedas = 475; S.diamantes = 27; dibujar();
    }""")
    pg.click('#tienda')
    cara = pg.locator('#panel.ver .estrenoB .pbCara img')
    assert cara.evaluate("im => im.decode().then(() => im.getAttribute('src') !== archivoDe('es_fiorella_1'))", timeout=4000), 'Fiorella sin el brazo de la tienda'
    pg.click('#panel.ver .estrenoB .pbIr', timeout=4000)
    boton = pg.locator('.primerCofre .compra')
    i = int(boton.get_attribute('data-i', timeout=3000))
    boton.click()
    ev('i => comprar(i)', i)
    estado = ev('[S.monedas, S.diamantes, S.regalos.map(x => x.id), !!S.paq.inicio]')
    assert estado == [475, 27, ['cofre_sencillo'], False], (estado, pg.errores)
    ev(CERRAR)
    ev("""() => {
        S.nivel = 15; S.album = albumNuevo(); revisarCartas(); S.album.sobres = 1;
        $('app').classList.add('cafe'); dibujar(); $('albumBtn').click();
    }""")
    for _ in range(3):
        pg.click('#panel.ver .estrenoB .pbIr', timeout=4000)
    assert ev('S.album.vista === temporadaDe().clave && S.album.sobres === 1 && !sobreEnCurso'), (ev('[S.album,sobreEnCurso]'), pg.errores)
    pg.click('.ctAyuda')
    pg.click('.estrenoB .cerrar')
    assert ev("!!document.querySelector('#panel.ver [data-asob]') && S.album.sobres === 1"), (ev("[$('panel').className,S.album]"), pg.errores)
    ev(CERRAR)
    antes = ev('[S.xp, S.monedas, S.diamantes, S.regalos]')
    ev("() => abrirPerfil()")
    pg.click('#panel .regaloN', timeout=4000)
    pg.click('#ftbono', timeout=4000)
    assert ev("document.querySelector('.bnPide b').textContent === 'nivel 16' && document.querySelectorAll('.bnRegalos > .pic').length === regalosDeNivel(16).length")
    assert pg.locator('#ftV .bnIr').inner_text() == 'OK'
    pg.click('#ftV .bnIr', timeout=4000)
    pg.wait_for_selector('#panel.ver', state='hidden', timeout=4000)
    assert ev('[S.xp, S.monedas, S.diamantes, S.regalos]') == antes, 'ver el bono cambió los premios'
    assert not pg.errores, pg.errores
    c.close()


def p_paquetes(b, url):
    """v3.50: paquetes de oferta (formato 13) con reloj, pagados con diamantes o monedas: el de bienvenida una vez y después uno por franja.
    Se abre solo una vez por paquete al entrar al juego; su tarjeta y su anuncio en la tienda."""
    c, pg = abrir(b, url)
    pg.evaluate(CERRAR); pg.wait_for_timeout(300)
    r = pg.evaluate("""() => { guardar = () => {}; const g = JSON.parse(JSON.stringify(S)); g.formato = 12; delete g.paq; const h = leerPartida(JSON.stringify(g));
      EVENTOS_EXTRA.ofertas = true; PAQUETES.desde = 4; S.paq = paqNuevo(); S.nivel = 3; const antes = paqueteAhora(); S.nivel = 6; const A = paqueteAhora();
      return [JSON.stringify(h.paq), h.formato === FORMATO_PARTIDA, antes, A.clave, Math.round((A.fin - Date.now()) / 3600e3)]; }""")
    assert r == ['{"franja":-1,"bienv":0,"bienvB":false,"visto":""}', True, None, 'bienvenida', 48], r
    # Se abre sola una vez (con nada más en pantalla), y no vuelve a salir al cerrarla
    r = pg.evaluate("""() => { paqDesde = Date.now() - 7000; S.tuto = -1; ofrecerPaquete(); const v = !!$('panel').querySelector('.paqV');
      $('panel').classList.remove('ver'); ofrecerPaquete(); return [v, S.paq.visto, $('panel').classList.contains('ver')]; }""")
    assert r == [True, 'bienvenida', False], r
    # Botón redondo con la rebaja y el reloj; anuncio en la tienda
    r = pg.evaluate("() => { pintarRetos(); abrirTienda('ofertas'); return [$('paqueteBtn').hidden, $('paqueteBtnR').textContent, !!$('panel').querySelector('.pqAnuncio')]; }")
    assert r == [False, f"-{pg.evaluate('rebajaPaq(PAQUETES.bienvenida)')}%", True], r
    # Sin diamantes no se compra; con diamantes llega todo
    r = pg.evaluate("""() => { S.diamantes = 3; abrirPaquete(); $('panel').querySelector('[data-pq]').click(); const no = [S.diamantes, S.paq.bienvB];
      S.diamantes = 20; S.energia = 10; S.monedas = 0; S.regalos = []; S.album = albumNuevo(); abrirPaquete();
      const cabe = $('panel').scrollHeight - $('panel').clientHeight <= 2; $('panel').querySelector('[data-pq]').click();
      return [no, S.diamantes, S.energia, S.monedas, S.regalos.map(x => x.id).join(), S.album.sobres, S.paq.bienvB, cabe]; }""")
    assert r == [[3, False], 8, 70, 300, 'cofre_dorado', 2, True, True], r
    # Después, el de la franja: uno por franja y el botón se va al comprarlo
    r = pg.evaluate("""() => { const A = paqueteAhora(); const p = A.p; S.diamantes = 99; S.monedas = 9999; abrirPaquete(); $('panel').querySelector('[data-pq]').click();
      pintarRetos(); return [A.clave.startsWith('f'), paqueteAhora().comprado, $('paqueteBtn').hidden]; }""")
    assert r == [True, True, True], r
    pg.evaluate("() => { pintarRetos(); abrirPaquete(); }"); pg.wait_for_timeout(500)
    pg.screenshot(path=str(CAPTURAS / 'paquete.png'))
    assert not pg.errores, pg.errores
    c.close()


def p_revision(b, url):
    """v3.61: los errores que salieron en la revisión a fondo (cafetería, tablero, ventanas, premios sin cobrar y trabajo de más)."""
    c, pg = abrir(b, url)
    pg.evaluate(CERRAR)
    # Cafetería: una lámpara de techo no carga con lo de la mesa; nada encima de la camita; las monedas de la caja no vuelven al deshacer
    r = pg.evaluate("""() => { guardar = () => {}; const E = obraNueva(), r = {}; S.monedas = 900;
        E.cosas.push({ n: 1, id: 'mesa_horquilla', u: 12, v: 20, g: 0, e: 0 }, { n: 2, id: 'vela_mesa', u: 12, v: 20, g: 0, e: 0 }, { n: 3, id: 'colgante_mimbre', u: 12, v: 20, g: 0, e: 0 });
        E.sig = 9; E.intro = 1; E.cajaT = 1000; S.obra = E; S.mascota = S.mascota || perritaNueva('Nani'); E.cosas.push({ n: 5, id: 'camita_nani', u: 13, v: 21, g: 0, e: 0, p: 0 });
        OBRA.prueba.cabe('mesa_horquilla', 0, 0, 0); r.mesa = OBRA.prueba.tieneEncima(1); r.lamp = OBRA.prueba.tieneEncima(3);
        r.camita = OBRA.prueba.cabe('mesa_horquilla', 13, 21, 0); r.alfombra = OBRA.prueba.cabe(Object.keys(MUEBLES).find(k => MUEBLES[k].piso && MUEBLES[k].tam[0] === 1 && MUEBLES[k].tam[1] === 1) || 'piedras', 13, 21, 0);
        $('app').classList.add('cafe'); dibujarCafe(); OBRA.centrar(); r.burbuja = $('cajaCafe').classList.contains('ver') || (OBRA.caja(), $('cajaCafe').classList.contains('ver'));
        OBRA.entrar('quitar'); $('panel').classList.remove('ver'); return r; }""")
    assert r['mesa'] and not r['lamp'] and r['camita'] == 'Ahí no cabe' and r['alfombra'] != 'Ahí no cabe' and r['burbuja'], r
    # Quitar la pared de un cuarto con algo colgado del techo avisa y la pared se queda
    antes = pg.evaluate("() => Object.keys(S.obra.paredes).length")
    pg.wait_for_timeout(500)
    x, y = pg.evaluate("""() => { const r = $('lienzo').getBoundingClientRect(), [x, y] = OBRA.prueba.aPantalla(14.5, 18, .25); return [r.left + x * ESC, r.top + y * ESC]; }""")
    ref = pg.evaluate("([x, y]) => { const r = $('lienzo').getBoundingClientRect(); return OBRA.prueba.paredEn((x - r.left) / ESC, (y - r.top) / ESC); }", [x, y])
    assert ref, ref
    pg.touchscreen.tap(x, y); pg.wait_for_timeout(200)
    r = pg.evaluate("() => [Object.keys(S.obra.paredes).length, S.monedas, $('aviso').textContent]")
    assert r[0] == antes and r[1] == 900 and 'techo' in r[2], (ref, antes, r)
    r = pg.evaluate("""() => { OBRA.entrar('muebles'); OBRA.colocar('platito'); OBRA.salir(); const suelto = OBRA.prueba.mano();
        $('bDeshacer').disabled = false; return { suelto, caja: S.obra.cajaT }; }""")
    assert r['suelto'] is None, r
    # Después de arrastrar el mapa se pinta otra vez unas 20 veces por segundo, 30 si alguien camina o pasa la guagua (antes, 60: cada cuadro dejaba su propio reloj)
    pg.evaluate("() => { window.cuadros = 0; const f = requestAnimationFrame; window.requestAnimationFrame = g => { cuadros++; return f(g); }; for (let k = 0; k < 40; k++) setTimeout(() => OBRA.pedir(), k * 16); }")
    pg.wait_for_timeout(1500)
    r = pg.evaluate("async () => { const a = cuadros; await new Promise(r => setTimeout(r, 2000)); return (cuadros - a) / 2; }")
    assert r < 42, f'{r} cuadros por segundo con la cafetería quieta'
    # La llamita de la perrita no cierra su ventana
    r = pg.evaluate("() => { abrirPerro(); $('panel').querySelector('.rachaC').click(); return $('panel').classList.contains('ver'); }")
    assert r, 'la llamita cerró la ventana de la perrita'
    # Sin internet el ranking se pide una vez, no cada segundo
    r = pg.evaluate("""async () => { S.nivel = 12; const f = fetch; let n = 0; window.fetch = (u, o) => String(u).includes('/ranking') ? (n++, Promise.reject(new Error('sin internet'))) : f(u, o);
        rankingT = 0; for (let k = 0; k < 5; k++) { pintarRetos(); await new Promise(r => setTimeout(r, 30)); } window.fetch = f; return n; }""")
    assert r <= 1, r
    a_unir(pg, 12)
    # Lo que sale del generador sigue escondido si se vuelve a dibujar mientras vuela, y después se ve
    r = pg.evaluate("""async () => { S.energia = 90; S.turbo = 1; const g = S.b.findIndex(o => o && o.t === 'gen' && !o.bloq && produce(o.id)), antes = S.b.map(Boolean); usarGenerador(g);
        const i = S.b.findIndex((o, k) => o && !antes[k]); dibujar(); const vuela = celdaEl(i).classList.contains('llega');
        await new Promise(r => setTimeout(r, 900)); dibujar(); return [vuela, celdaEl(i).classList.contains('llega'), enVuelo.size]; }""")
    assert r == [True, False, 0], r
    # El cofre dorado: los contadores solo suben
    r = pg.evaluate("""async () => { S.energia = 10; S.monedas = 100; S.diamantes = 20; const i = S.b.findIndex(o => !o); S.b[i] = { t: 'esp', id: 'cofre_dorado' }; S.sel = i; dibujar();
        const lee = () => ['monedas', 'diamantes'].map(t => parseInt($(t).textContent.replace(/\\D/g, ''))), v = [lee()]; usarEspecial(i);
        for (let k = 0; k < 45; k++) { await new Promise(r => setTimeout(r, 50)); v.push(lee()); }
        return { baja: v.some((x, k) => k && (x[0] < v[k - 1][0] || x[1] < v[k - 1][1])), fin: v[v.length - 1], S: [S.monedas, S.diamantes] }; }""")
    assert not r['baja'] and r['fin'] == r['S'] and r['S'][0] > 100, r
    # La Concha con perla se paga aunque se haya cerrado la ventana antes; una oferta de otro día no se cobra; la hora atrasada no frena la energía
    r = pg.evaluate("""async () => { const r = {}; abrirMini(); S.mini.perla = false; S.mini.b[S.mini.b.findIndex(o => !o)] = { c: 'concha', l: MINI_CONCHAS.length }; $('panel').classList.remove('ver');
        const d = S.diamantes; abrirMini(); await new Promise(r => setTimeout(r, 1100)); r.perla = S.mini.perla === true && S.diamantes > d;
        S.diamantes = 99; abrirTienda('ofertas'); S.compras.ofertas = null; const g = S.regalos.length; comprarOferta(0); r.oferta = S.diamantes === 99 && S.regalos.length === g; comprarOferta(0); r.compra = S.diamantes < 99;
        $('panel').classList.remove('ver'); r.cerrada = !ventanaAbierta('.caja'); S.energia = 50; S.recarga = Date.now() + 9e7; actualizarEnergia(); r.recarga = S.recarga <= Date.now(); return r; }""")
    assert all(r.values()), r
    # Lo ganado sin cobrar se paga al terminar el pase y la semana (y lo cobrado no se paga otra vez)
    r = pg.evaluate("""async () => { S.monedas = 0; S.diamantes = 0; S.energia = 0; S.gotas = 0; window.letreros = []; letreroLogro = (t, p, ti) => letreros.push([ti, p]);
        S.pase = { t: 'viejo', pts: PASE_ANTES * 4, cob: [1] }; const antes = S.regalos.length; paseActual(); const pase = [S.monedas, S.energia, S.diamantes, S.gotas, S.regalos.slice(antes).map(o=>datos(o).id)];
        const [t, m, pts] = SEMANA_RETOS[0][0]; S.monedas = 0; S.energia = 0;
        S.semana = { id: 'vieja', c: { [t]: m }, hechos: [], pts: 40 - pts / ESCALA_TEMPORADA, cob: [], hoy: '' }; semanaActual(); const sem = [S.monedas, S.energia];
        await new Promise(r => setTimeout(r, 1700)); return { pase, sem, pts, n: letreros.length, paseNuevo: S.pase.pts - S.pase.costo, semNueva: S.semana.pts }; }""")
    assert r['pase'] == [0, pg.evaluate('PASE[2].energia'), 0, 0, ['pan_4','cafe_4']] and r['sem'][0] == 0 and r['sem'][1] == pg.evaluate('SEMANA_PREMIOS[0].premio.energia') and r['n'] == 2 and r['paseNuevo'] == r['semNueva'] == 0, r
    # Los números de los premios van debajo del dibujo, nunca encima (el dueño), y el dibujo no se sale de su cuadrito
    r = pg.evaluate("""async () => { const mal = [], mira = (caja, sel) => { for (const q of $('panel').querySelectorAll(sel)) { const d = q.querySelector('.pic').getBoundingClientRect(), n = q.querySelector('b').getBoundingClientRect(), c = (caja ? q : q.parentElement).getBoundingClientRect();
            if (n.top < d.bottom - 1 || d.left < c.left - 1 || d.right > c.right + 1 || n.bottom > c.bottom + 1) mal.push(sel); } return $('panel').querySelectorAll(sel).length; };
        EVENTOS_EXTRA.ofertas = true; PAQUETES.desde = 4; S.nivel = 12; S.paq.bienvB = true; abrirPaquete(); await new Promise(r => setTimeout(r, 900)); const a = mira(1, '.pqCosa'); const T = temporadaDe; temporadaDe = () => T(new Date(2026, 11, 20)); revisarCartas(); abrirAlbum(null); await new Promise(r => setTimeout(r, 900)); const b = mira(0, '.ctPremio>span:has(b:not(:empty))'); temporadaDe = T; revisarCartas();
        EVENTOS_EXTRA.ofertas = false; PAQUETES.desde = 999; $('panel').classList.remove('ver'); return [a > 1, b > 1, mal.join()]; }""")
    assert r == [True, True, ''], r
    # Si pasa la medianoche jugando, el regalo del día sale solo
    pg.evaluate(CERRAR)
    pg.evaluate("() => { S.racha = { dia: claveAyer(), dias: 2 }; }")
    pg.wait_for_timeout(1600)
    r = pg.evaluate("() => [S.racha.dia === claveDia(), S.racha.dias, !!ventanaAbierta('.regaloV')]")
    assert r == [True, 3, True], r
    # Un evento termina a la medianoche de aquí, no a la de Londres
    r = pg.evaluate("""() => { const D = Date; DIBUJOS_TEMA.navidad = DIBUJOS_TEMA.navidad || {}; let x;
        try { Date = class extends D { constructor(...a) { a.length ? super(...a) : super(2027, 0, 6, 20, 30); } }; x = temaDeHoy(); } finally { Date = D; } return x; }""")
    assert r == 'navidad', r
    assert not pg.errores, pg.errores
    c.close()


# v3.92: una cafetería con dos mesas adentro, dos afuera, un banco y la fila en orden
CAFE_LLENO = """() => { guardar=()=>{}; siguienteLogro=()=>{}; S.nivel=17; S.monedas=64000; S.tuto=-1; S.vivo=Object.assign(vivo(),{camino:3});
 const E={parcelas:['1,2','2,2','1,1'],compras:2,paredes:{},pisos:{},cosas:[],sig:1,intro:1}, u0=9,u1=17,v0=13,v1=20;
 for(let u=u0;u<u1;u++)for(let v=v0;v<v1;v++)E.pisos[u+','+v]='madera';
 for(let u=u0;u<u1;u++){E.paredes[`${u},${v0},a`]={c:'crema'};E.paredes[`${u},${v1},a`]={c:'crema'};}
 for(let v=v0;v<v1;v++){E.paredes[`${u0},${v},b`]={c:'crema'};E.paredes[`${u1},${v},b`]={c:'crema'};}
 E.paredes[`11,${v0},a`].a='ventana';E.paredes[`14,${v0},a`].a='ventana';E.paredes[`12,${v1},a`].a='puerta';
 const c=(id,u,v,g=0,e=0)=>E.cosas.push({n:E.sig++,id,u,v,g,e});
 c('mostrador',12,14);c('mostrador',14,14);c('caja',14,14);
 const mesa=(u,v)=>{c('mesa_cuadrada',u,v);c('silla',u-1,v,1);c('silla',u+1,v,3);};
 mesa(11,17); mesa(15,17); c('silla',15,16,0); mesa(19,18); mesa(19,21); c('banco',9,22,0); c('arbusto',21,17); c('palma',18,16); c('arbusto',8,21);
 S.obra=E; const q=['christian','mary','laura','sasha'].map(id=>CLIENTES.findIndex(x=>x.id===id));
 S.pedidos=q.map(q=>({items:[{c:'cafe',l:3}],monedas:5,xp:1,q})); dibujar(); }"""

def p_limpieza(b, url):
    """v3.92: lo sucio se ve (nunca detrás de un mueble) y se ve cómo se limpia: el trapeador borra la mancha en tres pasadas y la escoba se lleva la popó."""
    c, pg = abrir(b, url, TELEFONO); pg.evaluate(CERRAR); pg.evaluate(CAFE_LLENO); pg.evaluate(CERRAR)
    # El contador de píxeles marrones también detecta pelo y zapatos. Mantener el piso libre para medir solo el café.
    pg.evaluate("""() => {
      S.pedidos.fill(null); S.obra.cosas = S.obra.cosas.filter(k => !['silla','banco'].includes(k.id));
      olvidaPasos(); olvidaRonda(); proximaRonda = proximaQueja = proximaRueda = Date.now() + 8e5;
      climaFijo = { llueve: 0, charcos: 0, arco: 0 }; OBRA.prueba.hora(12); OBRA.prueba.rehacer();
      if (!enCafe()) return cambiarModo();
    }"""); pg.wait_for_timeout(1500)
    assert pg.evaluate("() => [...Array(40)].every(() => { vivo().suc = null; nuevoSuceso('derrame'); const s = vivo().suc; return OBRA.estorbo(s.u, s.v) < 4; })"), 'el derrame cayó donde no se ve'
    # Uno que ya estaba escondido (una partida de antes, o un mueble que le pusieron delante) se pasa solo
    assert pg.evaluate("() => { const s = vivo().suc, m = S.obra.cosas.find(k => MUEBLES[k.id].mesa); s.u = m.u - 1; s.v = m.v - 1; const a = OBRA.estorbo(s.u, s.v); vidaCafe(); return a >= 4 && OBRA.estorbo(s.u, s.v) < 4; }"), 'siguió escondido'
    pg.evaluate("() => { const s = vivo().suc; s.u = 10; s.v = 18; OBRA.pedir(); }"); pg.wait_for_timeout(700)   # despejada y en la pantalla
    # cuánto café se ve en el piso (puntos marrones alrededor de la mancha, sin la burbuja, que es de la página)
    cafe = """() => { const s = window.donde || (window.donde = { ...vivo().suc }), [x, y] = OBRA.enPantalla(s.u + .5, s.v + .5, 0), cv = $('obra') || document.querySelector('canvas'), r = cv.getBoundingClientRect(), K = cv.width / r.width;
      const d = cv.getContext('2d').getImageData((x - r.left - 32) * K, (y - r.top - 17) * K, 64 * K, 34 * K).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] < 140 && d[i] - d[i + 2] > 30 && d[i + 1] < 95) n++; return n; }"""
    toca = "document.querySelector('#pedidosCafe [data-k=\"suceso\"]').click()"; m0 = pg.evaluate(cafe); ve = [m0]; assert m0 > 200, m0
    pg.screenshot(path=str(CAPTURAS / 'limpieza_sucio.png')); mon = pg.evaluate("S.monedas")
    for k in range(2):
        pg.evaluate(toca); pg.wait_for_timeout(500); pg.screenshot(path=str(CAPTURAS / f'limpieza_{k + 1}.png')); pg.wait_for_timeout(1000); ve.append(pg.evaluate(cafe))
        assert pg.evaluate("document.querySelectorAll('#pedidosCafe .pasadas .si').length") == k + 1
    pg.evaluate(toca); pg.wait_for_function("() => !vivo().suc", timeout=5000); pg.wait_for_timeout(900); ve.append(pg.evaluate(cafe)); pg.screenshot(path=str(CAPTURAS / 'limpieza_brilla.png'))
    assert ve[1] < m0 * .9 and ve[2] < ve[1] * .6 and ve[3] < m0 * .06, ve
    assert pg.evaluate("S.monedas") > mon or pg.evaluate("S.monedas + (enCamino.monedas || 0)") > mon
    # Si el juego se cerró en la última pasada, la mancha no se queda trabada
    assert pg.evaluate("() => { nuevoSuceso('derrame'); vivo().suc.n = 3; vidaCafe(); const n = vivo().suc.n; vivo().suc = null; vivo().sigue = Date.now() + 9e9; return n; }") == 2
    # La popó: se toca en el piso, pasa la escoba y queda limpio
    pg.evaluate("() => { S.mascota = perritaNueva('Nani'); S.mascota.popos = [Date.now()]; dibujar(); OBRA.pedir(); }"); pg.wait_for_function("() => OBRA.prueba.perro()", timeout=9000); pg.wait_for_timeout(900)
    pg.mouse.move(60, 480); pg.mouse.wheel(0, 500); pg.wait_for_timeout(500)   # de lejos, para que quepa todo
    x, y = pg.evaluate("() => { const p = OBRA.prueba.popo(); return OBRA.enPantalla(p[0] + .5, p[1] + .5, .1); }")
    pg.mouse.click(x, y); assert pg.evaluate("[S.mascota.popos.length, barridas.length]") == [0, 1]; pg.wait_for_timeout(350); pg.screenshot(path=str(CAPTURAS / 'limpieza_popo.png'))
    pg.wait_for_timeout(1200); assert pg.evaluate("barridas.length + mojados.length") <= 1
    c.close()


def p_pasos(b, url):
    """v3.92 (el dueño: «que los clientes entren caminando… que se sienten en el exterior, que se quejen si no hay baños o luz»): cada quien anda por la puerta, sin cruzar paredes ni muebles."""
    c, pg = abrir(b, url); errores = []; pg.on('pageerror', lambda e: errores.append(str(e))); pg.evaluate(CERRAR); pg.evaluate(CAFE_LLENO); pg.evaluate(CERRAR)
    pg.evaluate("() => { climaFijo = { llueve: 0, charcos: 0, arco: 0 }; proximaQueja = Date.now() + 9e5; proximaRueda = Date.now() + 8e5; if (!enCafe()) return cambiarModo(); }"); pg.wait_for_timeout(1500)
    # Al abrir ya están en su sitio; nadie está dos veces, y hay alguien sentado afuera
    r = pg.evaluate("""() => { const e = OBRA.prueba.quienEsta(Date.now()), l = [...e.sillas].filter(x => x[1]).map(([n, i]) => [n, OBRA.sentado(i)]), fuera = l.filter(([n]) => { const k = S.obra.cosas.find(x => x.n === n); return k.u < 9 || k.u > 16 || k.v > 19; });
      return [l.length >= 5, new Set(l.map(x => x[1])).size === l.length, fuera.length > 0, !l.some(x => x[1] === idPaseo(encargado()))]; }"""); assert r == [True, True, True, True], r
    # El camino de la acera a una silla de adentro pasa por la puerta y no pisa nada; a un cuarto sin puerta no hay camino
    r = pg.evaluate("""() => { const a = OBRA.asiento(5), R = OBRA.ruta([6, 24.85], [a.u, a.v]), malo = [], lleno = new Set(S.obra.cosas.filter(k => !/^(silla|banco)/.test(k.id)).map(k => k.u + ',' + k.v)), L = largoDe(R); let puerta = false;
      for (let s = 0; s < L; s += .05) { const x = enRuta(R, s); if (lleno.has(Math.floor(x.u) + ',' + Math.floor(x.v))) malo.push([x.u, x.v]); if (Math.abs(x.v - 20) < .06) puerta = Math.floor(x.u) === 12; }
      const P = S.obra.paredes['12,20,a'], era = P.a; delete P.a; OBRA.prueba.rehacer(); const sin = OBRA.ruta([6, 24.85], [a.u, a.v]); P.a = era; OBRA.prueba.rehacer(); return [malo.length, puerta, sin]; }"""); assert r == [0, True, None], r
    # Le sirven a Mary: se levanta, sale caminando y se va; quien llega entra por la acera y solo entonces se ve sentado y con su pedido
    pg.evaluate("() => { S.pedidos[1].q = CLIENTES.findIndex(x => x.id === 'fiorella'); andando.delete('fiorella'); }"); pg.wait_for_function("() => { const m = andando.get('mary'), f = andando.get('fiorella'); return m && m.sale && m.t0 && f && f.ruta && f.t0; }", timeout=15000)
    r = pg.evaluate("() => { const f = andando.get('fiorella'); return [f.visto, f.ruta[0][1] > 22 || f.ruta[0][1] > 0, andando.get('mary').clave]; }"); assert r == ['', True, 'sale'], r
    pg.wait_for_timeout(2500); pg.screenshot(path=str(CAPTURAS / 'pasos.png'))
    pg.wait_for_function("() => { const f = andando.get('fiorella'); return f && !f.ruta && /^[sp]/.test(f.visto); }", timeout=30000); pg.wait_for_function("() => !andando.has('mary') || !andando.get('mary').sale", timeout=30000)
    # Se quejan de lo que falta y tocar el globito abre Construir en esa categoría; arreglado, lo dicen
    pg.evaluate("() => { OBRA.prueba.hora(12); proximaQueja = 1; }"); pg.wait_for_function("() => queja && queja.que === 'bano'", timeout=8000); pg.wait_for_selector('#pedidosCafe [data-k=queja]', timeout=8000); pg.wait_for_timeout(400); pg.screenshot(path=str(CAPTURAS / 'queja_bano.png'))
    pg.evaluate("document.querySelector('#pedidosCafe [data-k=queja]').click()"); pg.wait_for_selector('#obraPanel [data-mu=inodoro]', timeout=8000); assert pg.evaluate("!queja && proximaQueja > Date.now() + 5 * 6e4"); pg.evaluate("OBRA.salir()"); pg.wait_for_timeout(700)
    r = pg.evaluate("() => { const de = n => OBRA.oscuro(n); OBRA.prueba.hora(21); const a = de(5); S.obra.cosas.push({ n: S.obra.sig++, id: 'lampara', u: 10, v: 15, g: 0, e: 0 }); OBRA.prueba.rehacer(); const b = de(5); OBRA.prueba.hora(12); return [a, b, de(5)]; }"); assert r == [True, False, False], r
    # Alguien va a ver lo nuevo
    pg.evaluate("() => { novedades.length = 0; verNuevo('lampara', [11, 15]); }"); assert pg.evaluate("!!estreno"); pg.wait_for_function("() => estreno && estreno.hasta", timeout=30000); pg.wait_for_selector('#pedidosCafe [data-k=mira]', timeout=5000); pg.wait_for_timeout(300); pg.screenshot(path=str(CAPTURAS / 'estreno.png')); pg.wait_for_function("() => !estreno", timeout=9000)
    # Al construir nadie camina: todos quedan quietos en su sitio
    pg.evaluate("OBRA.entrar('muebles')"); pg.wait_for_timeout(900); assert pg.evaluate("[...andando.values()].every(g => !g.ruta)"); assert not errores, errores[:3]; c.close()
    # Con movimiento reducido nadie camina: aparecen en su sitio, como antes
    c, pg = abrir(b, url, {**TELEFONO, 'reduced_motion': 'reduce'}); pg.evaluate(CERRAR); pg.evaluate(CAFE_LLENO); pg.evaluate("() => { if (!enCafe()) return cambiarModo(); }"); pg.wait_for_timeout(1200)
    pg.evaluate("() => { S.pedidos[1].q = CLIENTES.findIndex(x => x.id === 'fiorella'); OBRA.pedir(); }"); pg.wait_for_timeout(900); assert pg.evaluate("andando.size > 0 && [...andando.values()].every(g => !g.ruta) && !rodando.length"); c.close()

def p_majo(b, url):
    """v3.98 (el dueño: «utiliza sus movimientos y expresiones originales»): Majo y Christian en 3D; v3.99: también Mary y Heriberto; v4.01: y Odilio, Mayer, Fiorella y Laura. Sus hojas están completas, hacen lo suyo en la cafetería, se sientan y se levantan, ponen cara de lo que pasa y salen a las mesas."""
    c, pg = abrir(b, url); errores = []; pg.on('pageerror', lambda e: errores.append(str(e))); pg.evaluate(CERRAR); pg.evaluate(CAFE_LLENO); pg.evaluate(CERRAR)
    # Cada hoja mide lo que dicen sus medidas y cada movimiento cabe en ella
    r = pg.evaluate("""async () => { const mal = [], medida = {}; for (const [q, hojas] of Object.entries(HOJAS3D)) for (const [n, H] of Object.entries(hojas)) { const i = new Image(); i.src = archivoDe(H.f); await i.decode(); const total = Math.max(...Object.values(H.de).map(([a, q]) => a + q));
        if (i.naturalWidth !== H.w * H.c || i.naturalHeight !== H.h * Math.ceil(total / H.c) || Math.max(i.naturalWidth, i.naturalHeight) > 4096) mal.push([q, n, i.naturalWidth, i.naturalHeight]); medida[n] = [...(medida[n] || []), Object.keys(H.de).join()]; }
      return [mal, Object.entries(medida).filter(([, l]) => l.length !== ELENCO.length || new Set(l).size > 1), Object.keys(DIBUJOS).filter(d => /^majo_(risa|duda|sorpresa|guino)|^cuerpo_jugadora/.test(d) || en3D((/^(?:cuerpo|camina)_([a-z]+)/.exec(d) || [])[1]))]; }"""); assert r == [[], [], []], r   # v3.97: el 3D es solo para la cafetería; sus fotos y sus ventanas son dibujos
    # v4.00: el nombre de cada hoja lleva la marca de lo que trae. Si cambia con el mismo nombre, el teléfono usa la vieja que tiene guardada con las medidas nuevas (Majo salía partida)
    import hashlib
    for f in pg.evaluate("Object.values(HOJAS3D).flatMap(H => Object.values(H).map(h => h.f))"): m = hashlib.sha1((CARPETA / 'imagenes' / f'{f}.webp').read_bytes()).hexdigest()[:6]; assert f.endswith('_' + m), f'{f}: cambió su dibujo y no su nombre (armar.py se lo pone): {m}'
    # En el mostrador: al tocarla saluda, al cobrar la caja se alegra
    pg.evaluate("() => { proximaQueja = proximaRueda = Date.now() + 9e5; olvidaRonda(); proximaRonda = Date.now() + 8e5; window.pintado = []; const f = pinta3D; pinta3D = (m, id, hoja, mov, ...x) => { const r = f(m, id, hoja, mov, ...x); if (r) { const s = idPaseo(id) + ':' + hoja + ':' + mov; if (pintado[pintado.length - 1] !== s) pintado.push(s); } return r; }; if (!enCafe()) return cambiarModo(); }"); pg.wait_for_timeout(1500)
    pg.wait_for_function("() => pintado.includes('majo:pie:pie')", timeout=8000); pg.evaluate("() => { m3foto(HOJAS3D.majo.gestos.f); gestoM.ya = 0; tocaVivo('yo', { left: 100, top: 100, width: 10, height: 10 }); }")
    assert pg.evaluate("/saluda|contenta/.test(gestoM.que)"); pg.wait_for_function("() => pintado.some(x => x === 'majo:gestos:' + gestoM.que)", timeout=6000)
    # Cada personaje 3D tiene sus tomas de merienda y foto, también las tres últimas incorporaciones.
    assert pg.evaluate("""() => Object.keys(HOJAS3D).every(id => {
      const h = SERVICIO3D[id];
      return h && DIBUJOS[h.f] && ['pose','taza','tazaA','come','comeA'].every(k => h.de[k]?.[1] > 1);
    })""")
    # La ronda: va caminando a una mesa, pregunta, le contestan y vuelve a su sitio; no da ni quita nada
    pg.evaluate("() => { window.antes = [S.monedas, S.diamantes, S.energia]; gestoM.ya = gestoM.t0 = 0; gestoM.que = ''; proximaRonda = 1; pintado.length = 0; }"); pg.wait_for_function("() => ronda && ronda.t0", timeout=15000)
    r = pg.evaluate("() => { const lleno = new Set(S.obra.cosas.filter(k => !/^(silla|banco)/.test(k.id)).map(k => k.u + ',' + k.v)); for (let s = 0; s < ronda.largo; s += .05) { const x = enRuta(ronda.ruta, s); if (lleno.has(Math.floor(x.u) + ',' + Math.floor(x.v))) return [x.u, x.v]; } return 'bien'; }"); assert r == 'bien', r
    pg.wait_for_function("() => ronda && ronda.fase === 'habla'", timeout=20000); pg.wait_for_selector('#pedidosCafe [data-k=yo]', timeout=5000); pg.wait_for_timeout(900); pg.screenshot(path=str(CAPTURAS / 'majo_ronda.png'))
    assert pg.evaluate("pintado.some(x => /^majo:(paso|bandeja):/.test(x)) && !!andando.get(ronda.con).dice"); pg.wait_for_function("() => !ronda", timeout=25000); pg.wait_for_timeout(300)
    assert pg.evaluate("[S.monedas, S.diamantes].join() === antes.slice(0, 2).join() && proximaRonda > Date.now() + 5000"); pg.evaluate("() => { pintado.length = 0; }"); pg.wait_for_function("() => pintado.includes('majo:pie:pie')", timeout=5000)
    # Si se abre Construir a mitad de camino, vuelve a su sitio
    pg.evaluate("() => { proximaRonda = 1; }"); pg.wait_for_function("() => ronda && ronda.t0", timeout=15000); pg.evaluate("OBRA.entrar('muebles')"); pg.wait_for_function("() => !ronda", timeout=5000); pg.evaluate("OBRA.salir()")
    # Cuando llegan de clientes: caminan, se sientan, ponen cara de lo que pasa, se levantan y se van; todo sale de sus hojas, nadie está dos veces y los pies no brincan
    for quien, atiende in (('mary', 'majo'), ('heriberto', 'mary'), ('christian', 'heriberto'), ('majo', 'christian'), ('yaneth', 'gabriella'), ('gabriella', 'sasha'), ('sasha', 'yaneth')):
        pg.evaluate("([q, a]) => { olvidaRonda(); proximaRonda = Date.now() + 8e5; proximaQueja = Date.now() + 9e5; S.perfil.avatar = AVATARES.findIndex(x => x.id === a); S.pedidos.forEach((p, k) => { if (p && k) S.pedidos[k] = null; }); S.pedidos[0].q = CLIENTES.findIndex(x => x.id === q); andando.clear(); paseo.length = 0; proximoPaseo = Date.now() + 8e5; pintado.length = 0; OBRA.pedir(); }", [quien, atiende])
        pg.wait_for_function("q => pintado.some(x => x.startsWith(q + ':paso:')) && (andando.get(q) || {}).sento", arg=quien, timeout=40000); pg.wait_for_function("q => pintado.some(x => x.startsWith(q + ':sienta:sienta'))", arg=quien, timeout=8000)
        pg.wait_for_function("q => pintado.some(x => x.startsWith(q + ':silla:') || x.startsWith(q + ':caras:'))", arg=quien, timeout=8000); pg.screenshot(path=str(CAPTURAS / f'3d_{quien}_silla.png'))
        r = pg.evaluate("q => { const g = andando.get(q), t = Date.now(), antes = queja, r = []; g.dice = 'Hola'; g.diceT = t + 900; g.diceDe = 0; r.push(cara3D(q, g, t), cara3D(q, g, t + 1000)); queja = { id: q, que: 'luz' }; r.push(cara3D(q, g, t)); queja.que = 'ya'; r.push(cara3D(q, g, t)); queja = antes; return r; }", quien); assert r == ['habla', 'risa', 'duda', 'risa'], r
        assert pg.evaluate("q => [...OBRA.prueba.quienEsta().sillas.values()].filter(i => i && OBRA.sentado(i) === q).length + ' ' + (OBRA.prueba.atiende() === q)", quien) == '1 false'
        pg.evaluate("() => { pintado.length = 0; window.unPedido = S.pedidos[0]; S.pedidos[0] = null; OBRA.pedir(); }"); pg.wait_for_function("q => { const i = pintado.findIndex(x => x.startsWith(q + ':sienta:para')); return i >= 0 && pintado.slice(i).some(x => x.startsWith(q + ':paso:')); }", arg=quien, timeout=12000)
        pg.evaluate("() => { S.pedidos[0] = { ...unPedido }; }")
    # v4.01: los papás de Majo, Fiorella y Laura llegan juntos; todos caminan, se sientan y siguen en 3D
    cuatro = ['odilio', 'mayer', 'fiorella', 'laura']
    pg.evaluate("l => { olvidaRonda(); proximaRonda = Date.now() + 8e5; S.perfil.avatar = AVATARES.findIndex(x => x.id === 'majo'); l.forEach((id, k) => { S.pedidos[k] = { items: [{ c: 'cafe', l: 3 }], monedas: 5, xp: 1, q: CLIENTES.findIndex(x => x.id === id) }; }); andando.clear(); pintado.length = 0; OBRA.pedir(); }", cuatro)
    pg.wait_for_function("l => l.every(q => pintado.some(x => x.startsWith(q + ':paso:')) && pintado.some(x => x.startsWith(q + ':sienta:sienta')) && pintado.some(x => x.startsWith(q + ':silla:') || x.startsWith(q + ':caras:')))", arg=cuatro, timeout=60000); pg.screenshot(path=str(CAPTURAS / '3d_cuatro.png'))
    pg.evaluate(CAFE_LLENO); pg.evaluate("() => { S.perfil.avatar = AVATARES.findIndex(x => x.id === 'christian'); andando.clear(); proximaRonda = 1; pintado.length = 0; OBRA.pedir(); }"); pg.wait_for_function("() => ronda && ronda.id === 'christian' && ronda.t0 && pintado.some(x => /^christian:paso:/.test(x))", timeout=25000); assert not errores, errores[:3]; c.close()
    # Con movimiento reducido: quieta, sin gestos y sin ronda
    c, pg = abrir(b, url, {**TELEFONO, 'reduced_motion': 'reduce'}); pg.evaluate(CERRAR); pg.evaluate(CAFE_LLENO); pg.evaluate("() => { proximaRonda = 1; gesto3D('saluda'); if (!enCafe()) return cambiarModo(); }"); pg.wait_for_timeout(1500)
    assert pg.evaluate("[!ronda, gestoM.que]") == [True, '']; c.close()

def p_calle_y_mar(b, url):
    """v3.92: la calle (guagua, bicicleta y pasola), construir con polvo y el mar de detrás del tablero según la hora."""
    c, pg = abrir(b, url); errores = []; pg.on('pageerror', lambda e: errores.append(str(e))); pg.evaluate(CERRAR); pg.evaluate(CAFE_LLENO); pg.evaluate(CERRAR)
    assert pg.evaluate("['motor','bici','guagua','carro'].every(t => AFUERA.calle.tipos[t]?.vel > 0) && DIBUJOS.carro_bahia && ['motor', 'motor_v', 'bici1', 'bici4_v', 'guagua_v'].every(k => DIBUJOS['m3d_calle_' + k + '_g0'])")
    # El mar: cada pieza con su dibujo; al mediodía claro, en la tarde el sol y de noche la luna y las lucecitas
    pg.evaluate("() => { if (enCafe()) return cambiarModo(); }"); pg.wait_for_timeout(1200)
    assert pg.evaluate("[...document.querySelectorAll('#marE img')].length >= 12 && [...document.querySelectorAll('#marE img')].every(i => i.complete && i.naturalWidth)")
    for h, t, n in ((12, 0, 0), (17.9, 1, 0), (22, 0, 1)):
        pg.evaluate("h => { OBRA.prueba.hora(h); marHora(); }", h); pg.wait_for_timeout(2800); pg.screenshot(path=str(CAPTURAS / f'mar_{int(h)}h.png'))
        r = pg.evaluate("['.solM', '.lunaM'].map(s => +getComputedStyle(document.querySelector(s)).opacity)"); assert r == [t, n], (h, r)
    assert pg.evaluate("(() => { const t = document.elementFromPoint(innerWidth / 2, 100); return !t.closest('#marE'); })()")
    # La pasola viene por un pedido, se para, se lo llevan volando y se va; la guagua deja a alguien que sigue por la acera
    pg.evaluate("() => { OBRA.prueba.hora(12); climaFijo = { llueve: 0, charcos: 0, arco: 0 }; return cambiarModo(); }"); pg.wait_for_timeout(1500)
    pg.evaluate("() => { proximaRueda = Date.now() + 8e5; rodando.length = 0; const r = ponerEnCalle('motor', -1, Date.now()); r.u = r.para + 4; }"); pg.wait_for_function("() => rodando[0] && rodando[0].parado", timeout=15000)
    pg.wait_for_selector("#pedidosCafe [data-k='rueda:motor']", timeout=5000); pg.wait_for_function("() => rodando[0] && rodando[0].hizo", timeout=9000); pg.screenshot(path=str(CAPTURAS / 'pasola.png')); pg.wait_for_function("() => !rodando.length", timeout=40000)
    pg.evaluate("() => { paseo.length = 0; proximoPaseo = Date.now() + 8e5; const r = ponerEnCalle('guagua', -1, Date.now()); r.u = r.para + 4; }"); pg.wait_for_function("() => rodando[0] && rodando[0].hizo", timeout=15000); assert pg.evaluate("paseo.some(p => p.ruta[0][1] > 24.9) || ELENCO.map(idPaseo).every(id => id === idPaseo(encargado()) || andando.has(id) || quienHora() === id)")   # si todos están ocupados, no baja nadie
    # Al poner un mueble cae y levanta polvo; al construir la calle se queda quieta
    pg.evaluate("() => { S.monedas = 5000; S.tarea = 25; OBRA.abrirCat('mesas'); document.querySelector('#obraPanel [data-mu=mesa_cuadrada]').click(); }"); pg.wait_for_timeout(500); assert pg.evaluate("!rodando.length")
    pg.click('#anillo [data-a="poner"]'); pg.wait_for_function("() => polvos.length > 0", timeout=3000); pg.wait_for_function("() => !polvos.length", timeout=5000); assert not errores, errores[:3]; c.close()

def p_costumbres(b, url):
    """Los gestos y las luces respetan el tablero, las visitas y la opción de reducir movimiento."""
    c, pg = abrir(b, url, TELEFONO)
    errores = []
    pg.on('pageerror', lambda e: errores.append(str(e)))
    pg.evaluate(CERRAR)
    pg.evaluate("()=>{guardar=()=>{};S.tuto=-1; S.nivel=17; if(enCafe())return cambiarModo()}")
    pg.evaluate(CERRAR)
    tonos = pg.evaluate("""() => [2,4,7,maxNivel('cafe')].map(l => {
      S.b[30]={t:'obj',c:'cafe',l:l-1}; S.b[31]={...S.b[30]}; dibujar(); soltar(30,31);
      const luz = [...document.querySelectorAll('.luzMezcla')].pop();
      return [S.b[31].l===l,luz.classList[1],!!luz.querySelector('b'),getComputedStyle(luz).pointerEvents];
    })""")
    assert tonos == [[True, 'tono'+str(n), n==3, 'none'] for n in range(4)], tonos
    pg.emulate_media(reduced_motion='reduce')
    pg.wait_for_function("()=>pocoMovimiento.matches && !document.querySelector('.luzMezcla')")
    assert pg.evaluate("""async()=>{destelloUnion(31);salirVolando(30,31);await Promise.resolve();
      return !enVuelo.has(31) && !document.querySelector('.luzMezcla')}""")
    pg.emulate_media(reduced_motion='no-preference')
    pg.evaluate(CAFE_LLENO)
    pg.evaluate(CERRAR)
    resultado = pg.evaluate("""async()=>{
      for (const h of Object.values(COSTUMBRES3D)) {
        const im=new Image(); im.src=archivoDe(h.f); await im.decode();
        if(im.naturalWidth!==h.w*h.c || Object.values(h.de).some(([i,n])=>i+n>h.c*im.naturalHeight/h.h)) return h.f;
      }
      const pareja=[{id:'laura',visto:'s5'},{id:'mayer',visto:'s6'}];
      sobremesa(pareja,10000);
      const actos=[], m={foto:()=>null};
      const pintar=pinta3D;
      try {
        pinta3D=(m,id,h,mov)=>actos.push(mov);
        for(const id of ['jose','fiorella','laura']) for(const t of [4000,12600]) ocioMesa(m,id,{desde:0,pausa:0},t,0,0,{},false);
      } finally {pinta3D=pintar}
      return [pareja[0].id,pareja[0].plato.invita,actos];
    }""")
    assert resultado == ['mayer','tarta',['juego','musica','selfie','video','libro','libro']], resultado
    assert not errores, errores[:3]
    c.close()


def p_recuerdos(b, url):
    """La cámara selecciona ilustraciones y guarda solo datos. La partida anterior conserva su progreso."""
    c, pg = abrir(b, url, TELEFONO)
    errores = []
    pg.on('pageerror', lambda e: errores.append(str(e)))
    pg.evaluate(CERRAR)
    assert pg.evaluate("""() => {
      const g = JSON.parse(JSON.stringify(S));
      g.formato = 20; delete g.albumBahia; g.recuerdos = { banco: 2 };
      const h = leerPartida(JSON.stringify(g));
      return h.formato === FORMATO_PARTIDA && !h.albumBahia.length && h.recuerdos.banco === 2 && h.nivel === g.nivel &&
        h.monedas === g.monedas && h.diamantes === g.diamantes && h.b.length === g.b.length;
    }""")
    pg.evaluate("() => { S.nivel = 17; S.mascota = perritaNueva('Nani'); S.cafe = 'Café Sol'; abrirAmigos(); }")
    pg.click('[data-recuerdos]')
    pg.click('[data-rb=nueva]')
    pg.click('[data-rb=pose]')
    assert pg.evaluate("""() => {
        const fotos = [...document.querySelectorAll('.rbElige button')];
        return fotos.length === tomasBahia.length && tomasBahia.every(t => DIBUJOS['postal_' + t.hoja]) &&
          fotos[4].getBoundingClientRect().top >= fotos[0].getBoundingClientRect().bottom &&
          escenaPara(['heriberto','mary']).clave === 'sol2';
    }""")
    pg.click('.rbElige [data-clave="pareja3"]')
    pg.click('[data-rb=foto]')
    pg.wait_for_function("document.querySelector('.rbCopias .rbLamina img')?.naturalWidth > 0")
    assert pg.evaluate("""() => { const f = leerPartida(localStorage.getItem(GUARDADO)).albumBahia[0];
        return [...new Set(ELENCO.map(idPaseo))].every(id => escenaPara([id])?.ids[0] === id) &&
          escenaPara(['christian','mayi']).clave === 'vacaciones1' && escenaPara(['mayi','nani']).clave === 'vacaciones2' &&
          escenaPara(['majo','christian']).ids.length === 2 && escenaPara(['mayer','odilio']).ids.length === 2 &&
          f.clave === 'pareja3' && f.cafe === 'Café Sol' && f.fecha > 0 && f.mascota === 'Nani'; }""")
    pg.evaluate("() => { S.cafe = 'Café Luna'; abrirAmigos(); }")
    pg.click('[data-recuerdos]')
    assert 'Café Sol' in pg.inner_text('.rbHojas')
    pg.click('[data-rb=ver-0]')
    pg.click('[data-rb=lista]')
    pg.click('[data-rb=volver]')
    pg.wait_for_selector('[data-ammom]')
    pg.evaluate(CERRAR)
    pg.evaluate(CAFE_LLENO)
    # Con lluvia las visitas sin pedido se refugian. La prueba de la terraza abierta usa tiempo seco.
    assert pg.evaluate("""() => {
      S.pedidos.fill(null); climaFijo = { llueve: 1, charcos: 1, arco: 0 };
      const plazas = [...OBRA.prueba.quienEsta(Date.now()).sillas].filter(([n,i]) => i);
      return plazas.length && plazas.every(([n]) => {
        const k = S.obra.cosas.find(c => c.n === n);
        return !!S.obra.pisos[k.u + ',' + k.v];
      });
    }""")
    assert not errores, errores
    c.close()

PRUEBAS = [
    ('Ningún nombre repetido entre archivos (funciones y animaciones)', p_nombres),
    ('Los números del juego: cuánto da al día y cuánto dura cada cosa', p_economia),
    ('Más reto: energía cada 3 min, tope 150 una vez y tableritos quietos', p_dificultad),
    ('Visitar la cafetería de otra jugadora y las horas jugadas', p_visita),
    ('Retos de la semana, concurso (ranking de la semana) y botones de la cafetería', p_retos),
    ('La ventana de Retos de la semana: cabe en todas las pantallas y movimiento reducido', p_semana),
    ('Regalo del día: casilleros en la playa, nada montado sobre nada y la caja de los días en total', p_regalo),
    ('Caja tú eliges: 1 de 3 premios con el segundo toque', p_elige),
    ('Cartas por temporada: sobres, temas, premio mayor y el álbum de antes', p_album),
    ('Burbuja al unir: se revienta con diamantes o se va sola', p_pompa),
    ('Línea gráfica: paleta y dibujos en tema.css; un tema de evento cambia solo lo suyo', p_tema),
    ('Kit de un evento: cinta, adornos del marco y patrón; sin dibujos no se enciende', p_kit),
    ('Primer cofre gratuito y guía de cartas sin gastar sobres', p_bienvenida),
    ('Paquetes de oferta: bienvenida, uno por franja, botón y anuncio en la tienda', p_paquetes),
    ('Sellos de la bahía y vista previa VIP', p_pase),
    ('Temporada y misiones del día', p_temporada),
    ('El juego abre sin errores y con todos sus archivos', p_abre),
    ('Con internet lento (los archivos llegan uno por uno) abre sin errores', p_lento),
    ('Si un archivo del juego no llega, lo vuelve a pedir y abre', p_archivo_falla),
    ('el juego abre solo cuando todo está cargado', p_carga),
    ('500 jugadas al azar sin errores', p_azar),
    ('Revisión a fondo (v3.61): lo corregido sigue corregido', p_revision),
    ('Pedidos: máximo 3 comidas, nunca repetidas, ni fáciles ni imposibles', p_pedidos),
    ('Partida vieja de 8 × 8 pasa a 7 × 9 sin perder nada', p_tablero_viejo),
    ('La partida se guarda y se recupera', p_guardar),
    ('Las tarjetas de eventos abren su ventana', p_tarjetas),
    ('La mesa detrás del tablero: simple, en su sitio y sin estorbar', p_mesa),
    ('Bandejas parejas en teléfono y iPad', p_bandejas),
    ('Las tarjetas se deslizan junto con los clientes', p_deslizar),
    ('Ritmo: nivel 40 en 2 o 3 meses y niveles parejos', p_ritmo),
    ('El gran encargo, el antojo y la víspera de un evento', p_encargo),
    ('Tesoros de la marea: multiplicador, reserva, libro y gotas', p_mini),
    ('Reseñas: la ronda se llena y se cobra; el cliente con prisa se va', p_resenas),
    ('Inventario: guardar, sacar, comprar espacio y partidas viejas', p_inventario),
    ('Perfil sin deslizar, sesión, y tarjetas que no tapan al cliente', p_perfil),
    ('La encargada es la de la foto; Majo llega como clienta', p_encargado),
    ('Solo los del elenco, con su foto viva y sin repetirse al lado', p_elenco),
    ('Salón sin carteles de comida y sin avisos encima de las caras', p_caras),
    ('La gente de la bahía: regalos, niveles, premios una vez y momentos que se ven otra vez', p_amigos),
    ('La llegada de Nani: escondida hasta su misión, la canasta, el cariño y su nombre', p_llegada),
    ('La perrita: su ventana, su burbujita, su cocina, comer arrastrando (también desde la cocina), cariño, popó, baño, racha, regalo, tienda y dormir', p_mascota),
    ('Nani animada: cada pose con cada prenda, agua, cepillo, pelota, paseo, siesta, guardar y partidas de antes', p_nani),
    ('Los cuartos de Nani: probar, confirmar, comprar una vez, elegir, guardar y partidas de antes', p_cuartos),
    ('La camita de la perrita: un mueble de verdad; duerme adentro (o en el piso) y despierta no se sube', p_camita),
    ('Cafetería para construir: tareas, deshacer y partidas viejas', p_construir),
    ('Caja de la cafetería: junta monedas sola y se cobran tocando la burbuja', p_caja),
    ('Mapa de la cafetería con el dedo: un dedo lo mueve sin zoom', p_gestos),
    ('Construir: tarjetas en puertas, pintura y piso; Quitar también quita piso', p_obra_hud),
    ('Puertas y ventanas como muebles: se arrastran de pared, ✓ las pone, 🗑️ las quita', p_puertas),
    ('Tienda: ofertas del día con diamantes', p_ofertas),
    ('Tijeras: parten un objeto en dos del nivel de abajo', p_tijeras),
    ('Caja registradora que se levanta y gira, sillas junto a la mesa y carteles en el medio', p_muebles_ajuste),
    ('Logros: letrero, diamantes y partidas de antes', p_logros),
    ('La guía de la primera vez: Majo enseña a unir, servir y poner el primer mueble', p_guia),
    ('Las clases de construir: siguiendo la manita se arma la cafetería, y el botón «?»', p_clases),
    ('Los baños: poner, usar, ensuciar, limpiar frotando y ayudante', p_bano),
    ('La cafetería viva: imprevistos, estrellas y abrir ya un mueble', p_cafe_viva),
    ('La fábrica de eventos: calendario, los eventos de cada semana y sus recuerdos', p_eventos),
    ('Nani cava en la playa, los recuerdos de la casa y las fechas especiales', p_eventos_nuevos),
    ('Afuera: el caminito, la gente que pasa, cada hora, el clima y el faro', p_afuera),
    ('El modo historia: crear personaje, el principio, las misiones y volver a verlas', p_historia),
    ('El nombre de la cafetería: el letrero, el telón y la historia', p_nombre),
    ('¡Ya casi!, «Tenerlo ya» con diamantes y qué hacer sin energía', p_ya_casi),
    ('Avisos bonitos: los premios vuelan, el cliente da las gracias y la nube no avisa al abrir', p_avisos),
    ('Cosas de pared, clientes de la fila en la cafetería y sus pedidos', p_pared),
    ('Restaurantes: lámparas en el techo sobre las mesas, puerta de vidrio con techito, pisos y pinturas nuevas', p_restaurante),
    ('Manita que toca el generador de lo que falta en los pedidos', p_mano),
    ('Pista de premios pendientes, flecha y tablero lleno', p_pista_regalos),
    ('Se siente: vibración, música, ventanas que rebotan, nivel por etapas, la puerta del regalo y cofres', p_sentidos),
    ('La ✕ de las ventanas: toque al borde, sin click (iPhone) y la de la sesión', p_equis),
    ('Majo y Christian en 3D: sus hojas, cómo se sientan, sus caras y la ronda', p_majo),
    ('Los clientes caminan: entran, se sientan adentro y afuera, se quejan de lo que falta y se van', p_pasos),
    ('Lo sucio se ve y se ve cómo se limpia: el derrame, el piso mojado y la popó', p_limpieza),
    ('La calle, el polvo al construir y el mar de detrás del tablero según la hora', p_calle_y_mar),
    ('Mundo de playa: palmas, gaviotas, mariposas, flores, mar y arena', p_playa),
    ('Noche: las lámparas alumbran su cuarto, afuera oscuro y por el vidrio se ve la noche', p_noche),
    ('Los clientes comentan el mueble nuevo (el/la bien dicho)', p_comentan),
    ('Tareas por tipo: luces, plantas y cosas en la pared', p_tipos),
    ('Al publicar, se recarga sola con todos los archivos nuevos', p_actualiza),
    ('Visitas especiales y cantidades y estrellas de las cartas', p_visitas_cartas),
    ('Invitaciones, fichas al servir, turbo, metas y valoración', p_invitaciones),
    ('Carteles, escaparate y energía del faro', p_carteles),
    ('El festín de Nani y Manos al horno', p_festin),
    ('Festival, ruleta, energía de viaje y dos tableros separados', p_festival),
    ('Recuerdos, cámara familiar y terraza con lluvia', p_recuerdos),
    ('Gestos de la bahía y luces según la fusión', p_costumbres),
    ('Proporciones de los iconos y espacio para los saldos', p_proporciones),
    ('Los pedidos encuentran su artículo en la caja', p_regalo_pedido),
]

if __name__ == '__main__':
    # Sin nada, todas · `p_bano p_caja`: solo esas (para revisar rápido lo que se tocó) · `--parte 3/10`: una de cada 10 (así las reparte GitHub)
    args = sys.argv[1:]
    if args[:1] == ['--parte']:
        k, n = map(int, args[1].split('/')); PRUEBAS = PRUEBAS[k - 1::n]
    elif args:
        falta = set(args) - {f.__name__ for _, f in PRUEBAS}; assert not falta, f'no existe: {falta}'
        PRUEBAS = [x for x in PRUEBAS if x[1].__name__ in args]
    srv, url = servir()
    fallas = 0
    with sync_playwright() as p:
        b = p.chromium.launch()
        for nombre, f in PRUEBAS:
            t = time.time()
            try:
                f(b, url)
                print('OK    ', nombre, f'({time.time() - t:.0f} s)', flush=True)
            except Exception as e:
                fallas += 1
                print('FALLA ', nombre, '->', e if isinstance(e, AssertionError) else traceback.format_exc(limit=2), flush=True)
        b.close()
    srv.shutdown()
    print(f'\n{len(PRUEBAS) - fallas} de {len(PRUEBAS)} pruebas bien')
    sys.exit(1 if fallas else 0)
