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
};
