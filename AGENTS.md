# La Cafetería: instrucciones para Codex

**Antes de cambiar nada, lee completo `CLAUDE.md` y síguelo.** Ahí están todas las reglas del juego: cómo está hecho, dónde está cada cosa, cómo probar y cómo publicar. Si una regla cambia, se cambia en `CLAUDE.md`, no aquí.

Lo que más se olvida:
- **Todo en español:** textos del juego, comentarios, mensajes de commit y respuestas al dueño.
- **Trae lo último de `main` antes de empezar** (`git pull`). El juego también se edita con Claude: nunca deshagas ni pises cambios que no son tuyos.
- **Número de versión:** cada cambio del juego que se publica sube `VERSION` en `config.js`. Antes de elegirlo, mira cuál tiene `origin/main`; nunca se repite uno. Los cambios que solo tocan pruebas o guías no lo suben.
- **No romper las partidas guardadas** de Majo (ver «No romper las partidas guardadas» en `CLAUDE.md`).
- **No cambies precios, cobros ni la economía** sin preguntarle al dueño.
- **El 3D de los personajes va solo en la cafetería y en la calle**, nunca en fotos, portada, Pase, eventos ni historia.
- **Las imágenes nuevas pasan por** `python herramientas/dibujos.py`.
- **Prueba antes de publicar:** `python pruebas/probar.py <pruebas de lo que tocaste> p_nombres`, y mira capturas en teléfono y iPad.
- **Publicar:** cambios normales, directo a `main` (commit y push). Después revisa que las pruebas de GitHub salgan en verde.
