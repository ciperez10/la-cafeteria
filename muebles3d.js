// Muebles 3D de la cafetería: medidas de cada imagen (la arma herramientas/muebles3d.py; no se edita a mano).
// Las imágenes (imagenes/m3d_<pieza>_<color>_g<giro>.webp) están 4 veces más grandes que la cafetería.
// giros: [ancho, alto, x, y] en px de la imagen; x, y = dónde cae el centro de la huella del mueble en el piso.
const FOTO_ESCALA = 4;
const FOTOS = {
  silla: {"colores": ["conac", "azul", "mostaza"], "giros": [[208, 218, 69.9, 183.0], [208, 218, 78.7, 183.0], [208, 216, 78.7, 178.5], [208, 216, 69.9, 178.5]]},
  mesa: {"colores": ["verde", "blanca", "nogal"], "giros": [[268, 240, 107.1, 182.0]]},
  puesta: {"colores": ["blanca", "celeste", "terracota"], "giros": [[140, 103, 69.3, 63.9]]},
  banqueta: {"colores": ["mostaza", "verde", "terracota"], "giros": [[203, 236, 63.3, 201.2], [203, 236, 70.3, 201.2], [203, 235, 70.3, 197.7], [203, 235, 63.3, 197.7]]},
  barra: {"colores": ["blanco", "verde", "madera"], "giros": [[424, 339, 177.5, 259.1], [424, 339, 174.9, 259.1], [424, 345, 174.9, 260.4], [424, 345, 177.5, 260.4]]},
  columna: {"colores": ["blanco", "verde", "gris"], "giros": [[320, 495, 71.2, 455.2]]},
  helecho: {"colores": ["terracota", "blanca", "negra"], "giros": [[292, 199, 134.6, 144.3]]},
  silla_azul: {"colores": ["azul", "conac", "verde"], "giros": [[193, 211, 65.5, 175.3], [169, 211, 69.0, 175.3], [169, 185, 69.0, 146.6], [193, 185, 65.5, 146.6]]},
  monstera: {"colores": ["blanca", "terracota", "negra"], "giros": [[335, 250, 127.8, 218.3]]},
  sofa: {"colores": ["conac", "verde", "azul"], "giros": [[410, 330, 145.5, 256.8], [376, 330, 199.2, 256.8], [376, 294, 199.2, 199.5], [410, 294, 145.5, 199.5]]},
  estante: {"colores": ["blanco", "verde", "madera"], "giros": [[468, 531, 115.4, 472.2], [468, 531, 194.8, 472.2], [468, 533, 194.8, 432.5], [468, 533, 115.4, 432.5]]},
  caja: {"colores": ["laton", "negra", "menta"], "giros": [[120, 108, 53.3, 77.3]]},
  cafetera: {"colores": ["acero", "roja", "menta"], "giros": [[145, 127, 60.4, 94.0]]},
  florero: {"colores": ["rosas", "girasoles", "lavanda"], "giros": [[95, 101, 28.6, 85.3]]},
  mesa_redonda: {"colores": ["blanca", "verde", "nogal"], "giros": [[272, 221, 109.6, 181.6]]},
  lampara_pie: {"colores": ["negra", "laton", "blanca"], "giros": [[236, 336, 59.4, 308.7]]},
  palmita: {"colores": ["blanca", "terracota", "negra"], "giros": [[585, 450, 232.4, 412.0]]},
  estante_chico: {"colores": ["nogal", "blanco", "negro"], "giros": [[302, 384, 49.5, 356.7], [302, 384, 130.1, 356.7], [302, 385, 130.1, 316.4], [302, 385, 49.5, 316.4]]},
  alfombra: {"colores": ["terracota", "azul", "verde"], "giros": [[476, 247, 237.6, 123.7]]},
  arbolito: {"colores": ["blanca", "terracota", "negra"], "giros": [[319, 350, 108.7, 319.2]]},
  jardinera: {"colores": ["nogal", "clara", "negra"], "giros": [[448, 327, 189.5, 269.0]]},
  barandal: {"colores": ["nogal", "clara", "negra"], "giros": [[218, 240, 75.7, 197.9], [218, 240, 75.7, 197.9], [218, 240, 75.7, 197.9], [218, 240, 75.7, 197.9]]},
  arbusto: {"colores": ["verde", "florido", "oscuro"], "giros": [[240, 206, 102.3, 153.6]]},
  cantero: {"colores": ["mixtas", "rosadas", "amarillas"], "giros": [[237, 157, 109.6, 98.4]]},
  farol: {"colores": ["negro", "verde", "laton"], "giros": [[204, 344, 40.5, 319.3]]},
  banco: {"colores": ["nogal", "clara", "verde"], "giros": [[325, 279, 127.9, 210.8], [315, 279, 142.5, 210.8], [315, 249, 142.5, 179.6], [325, 249, 127.9, 179.6]]},
  piedras: {"colores": ["gris", "arena", "pizarra"], "giros": [[174, 105, 81.9, 48.0]]},
  fuente: {"colores": ["gris", "blanca", "terracota"], "giros": [[507, 356, 237.6, 232.8]]},
};
