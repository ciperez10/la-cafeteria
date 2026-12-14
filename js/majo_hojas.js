// La Cafetería · las hojas de cuadros de Majo en 3D: dónde está cada movimiento (no se edita a mano: la escribe taller/personajes/majo/3d/armar_majo.py)
const HOJAS_MAJO = {
  pie: {"f": "majo_pie", "w": 128, "h": 326, "c": 8, "x": 67, "y": 320, "e": 0.2222, "de": {"pie": [0, 16, 3200]}},
  gestos: {"f": "majo_gestos", "w": 173, "h": 340, "c": 8, "x": 109, "y": 334, "e": 0.2222, "de": {"saluda": [0, 16, 1900], "contenta": [16, 16, 1350], "sirve": [32, 16, 2600]}},
  paso: {"f": "majo_paso", "w": 167, "h": 335, "c": 8, "x": 84, "y": 313, "e": 0.2222, "de": {"frente": [0, 16, 1.05], "atras": [16, 16, 1.05]}},
  silla: {"f": "majo_silla", "w": 202, "h": 308, "c": 6, "x": 101, "y": 182, "e": 0.2222, "de": {"frente": [0, 12, 3000], "atras": [12, 12, 3000]}, "alto": 0.46},
};
