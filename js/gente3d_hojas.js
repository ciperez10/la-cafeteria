// La Cafetería · las hojas de cuadros de la gente en 3D: dónde está cada movimiento (no se edita a mano: la escribe taller/personajes/pareja_3d/armar.py)
const HOJAS3D = {
  majo: {
    pie: {"f": "majo_pie_797f03", "w": 115, "h": 289, "c": 10, "x": 56, "y": 281, "e": 0.2487, "de": {"pie": [0, 20, 3900, 1]}, "mira": 1},
    gestos: {"f": "majo_gestos_9ef5ab", "w": 129, "h": 289, "c": 12, "x": 70, "y": 281, "e": 0.2487, "de": {"saluda": [0, 39, 2600], "habla": [39, 30, 2500], "contenta": [69, 20, 1700]}},
    paso: {"f": "majo_paso_a4a389", "w": 148, "h": 298, "c": 11, "x": 74, "y": 281, "e": 0.2487, "de": {"frente": [0, 22, 1.059], "atras": [22, 22, 1.059]}},
    silla: {"f": "majo_silla_03a9d2", "w": 176, "h": 263, "c": 10, "x": 88, "y": 229, "e": 0.2487, "de": {"frente": [0, 20, 4600, 1], "atras": [20, 20, 4600, 1]}, "alto": 0.04},
    caras: {"f": "majo_caras_6154d1", "w": 131, "h": 261, "c": 12, "x": 88, "y": 227, "e": 0.2487, "de": {"habla": [0, 12, 4600, 1], "risa": [12, 12, 4600, 1], "duda": [24, 12, 4600, 1], "guino": [36, 12, 4600, 1]}},
    sienta: {"f": "majo_sienta_ad9dfb", "w": 204, "h": 327, "c": 12, "x": 102, "y": 293, "e": 0.2487, "de": {"sienta": [0, 24, 2000], "sienta_atras": [24, 24, 2000], "para": [48, 22, 1830], "para_atras": [70, 22, 1830]}},
  },
  christian: {
    pie: {"f": "christian_pie_615694", "w": 102, "h": 302, "c": 10, "x": 52, "y": 293, "e": 0.2487, "de": {"pie": [0, 20, 3900, 1]}, "mira": -1},
    gestos: {"f": "christian_gestos_3525cc", "w": 129, "h": 302, "c": 12, "x": 54, "y": 293, "e": 0.2487, "de": {"saluda": [0, 39, 2600], "habla": [39, 30, 2500], "contenta": [69, 20, 1700]}},
    paso: {"f": "christian_paso_8097b1", "w": 150, "h": 314, "c": 11, "x": 75, "y": 296, "e": 0.2487, "de": {"frente": [0, 22, 1.058], "atras": [22, 22, 1.058]}},
    silla: {"f": "christian_silla_c4b5c0", "w": 166, "h": 280, "c": 10, "x": 83, "y": 245, "e": 0.2487, "de": {"frente": [0, 20, 4600, 1], "atras": [20, 20, 4600, 1]}, "alto": 0.04},
    caras: {"f": "christian_caras_e25d98", "w": 114, "h": 276, "c": 12, "x": 83, "y": 241, "e": 0.2487, "de": {"habla": [0, 12, 4600, 1], "risa": [12, 12, 4600, 1], "duda": [24, 12, 4600, 1], "guino": [36, 12, 4600, 1]}},
    sienta: {"f": "christian_sienta_cd9875", "w": 189, "h": 343, "c": 12, "x": 95, "y": 308, "e": 0.2487, "de": {"sienta": [0, 24, 2000], "sienta_atras": [24, 24, 2000], "para": [48, 22, 1830], "para_atras": [70, 22, 1830]}},
  },
  mary: {
    pie: {"f": "mary_pie_9253b7", "w": 104, "h": 289, "c": 10, "x": 54, "y": 281, "e": 0.2487, "de": {"pie": [0, 20, 3900, 1]}, "mira": -1},
    gestos: {"f": "mary_gestos_411f69", "w": 147, "h": 289, "c": 12, "x": 97, "y": 281, "e": 0.2487, "de": {"saluda": [0, 39, 2600], "habla": [39, 30, 2500], "contenta": [69, 20, 1700]}},
    paso: {"f": "mary_paso_6110ab", "w": 152, "h": 300, "c": 11, "x": 76, "y": 282, "e": 0.2487, "de": {"frente": [0, 22, 1.059], "atras": [22, 22, 1.059]}},
    silla: {"f": "mary_silla_645737", "w": 160, "h": 264, "c": 10, "x": 80, "y": 230, "e": 0.2487, "de": {"frente": [0, 20, 4600, 1], "atras": [20, 20, 4600, 1]}, "alto": 0.04},
    caras: {"f": "mary_caras_c94eeb", "w": 127, "h": 262, "c": 12, "x": 80, "y": 228, "e": 0.2487, "de": {"habla": [0, 12, 4600, 1], "risa": [12, 12, 4600, 1], "duda": [24, 12, 4600, 1], "guino": [36, 12, 4600, 1]}},
    sienta: {"f": "mary_sienta_e3ea6f", "w": 184, "h": 328, "c": 12, "x": 92, "y": 294, "e": 0.2487, "de": {"sienta": [0, 24, 2000], "sienta_atras": [24, 24, 2000], "para": [48, 22, 1830], "para_atras": [70, 22, 1830]}},
  },
  heriberto: {
    pie: {"f": "heriberto_pie_f1177e", "w": 130, "h": 291, "c": 10, "x": 65, "y": 282, "e": 0.2487, "de": {"pie": [0, 20, 3900, 1]}, "mira": -1},
    gestos: {"f": "heriberto_gestos_ee905c", "w": 169, "h": 291, "c": 12, "x": 104, "y": 282, "e": 0.2487, "de": {"saluda": [0, 39, 2600], "habla": [39, 30, 2500], "contenta": [69, 20, 1700]}},
    paso: {"f": "heriberto_paso_184ae6", "w": 149, "h": 302, "c": 11, "x": 74, "y": 284, "e": 0.2487, "de": {"frente": [0, 22, 0.957], "atras": [22, 22, 0.957]}},
    silla: {"f": "heriberto_silla_fabfe5", "w": 166, "h": 271, "c": 10, "x": 83, "y": 236, "e": 0.2487, "de": {"frente": [0, 20, 4600, 1], "atras": [20, 20, 4600, 1]}, "alto": 0.04},
    caras: {"f": "heriberto_caras_1dd62f", "w": 120, "h": 267, "c": 12, "x": 83, "y": 232, "e": 0.2487, "de": {"habla": [0, 12, 4600, 1], "risa": [12, 12, 4600, 1], "duda": [24, 12, 4600, 1], "guino": [36, 12, 4600, 1]}},
    sienta: {"f": "heriberto_sienta_15f41b", "w": 220, "h": 329, "c": 12, "x": 110, "y": 294, "e": 0.2487, "de": {"sienta": [0, 24, 2000], "sienta_atras": [24, 24, 2000], "para": [48, 22, 1830], "para_atras": [70, 22, 1830]}},
  },
};
