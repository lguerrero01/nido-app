-- Generado por scripts/build-seed.mjs a partir de seed-data.
begin;

insert into public.library_articles (section_id, slug, title, body, data, sort_order, published)
values
  (
    (select id from public.library_sections where slug = $text$ponedoras$text$),
    $text$isa-brown$text$,
    $text$ISA Brown$text$,
    $md$## Beneficios
- Excelente conversión alimenticia
- Temperamento sumamente dócil y fácil manejo para principiantes
- Alta persistencia de postura hasta las 80-90 semanas

## Desventajas
- Propensa a hígado graso si se sobrealimenta
- El tamaño del huevo crece demasiado al final del ciclo debilitando la cáscara

## Clima
- Climas ideales: templado, cálido.
- Tolerancia al calor: alta.
- Tolerancia al frío: media.
- Tolera bien climas tropicales siempre que cuente con ventilación adecuada.

## Manejo
- Sistemas recomendados: jaula, piso, pastoreo.
- Consumo diario de alimento: 110–115 g por ave.
- Temperamento: muy dócil.
- Reproducible en granja: no.$md$,
    $json${
  "id": "isa-brown",
  "nombre": "ISA Brown",
  "categoria": "hibrida",
  "huevo": {
    "color": "marron",
    "postura_anual_min": 300,
    "postura_anual_max": 320,
    "pico_postura_porcentaje": 95,
    "semana_inicio_postura": 18,
    "peso_promedio_gramos": 63,
    "duracion_ciclo_semanas": 85
  },
  "clima": {
    "ideal": [
      "templado",
      "calido"
    ],
    "tolerancia_calor": "alta",
    "tolerancia_frio": "media",
    "notas": "Tolera bien climas tropicales siempre que cuente con ventilaciÃ³n adecuada."
  },
  "manejo": {
    "sistemas_recomendados": [
      "jaula",
      "piso",
      "pastoreo"
    ],
    "consumo_alimento_diario_g": {
      "min": 110,
      "max": 115
    },
    "temperamento": "muy_docil",
    "reproducible_en_granja": false
  },
  "beneficios": [
    "Excelente conversiÃ³n alimenticia",
    "Temperamento sumamente dÃ³cil y fÃ¡cil manejo para principiantes",
    "Alta persistencia de postura hasta las 80-90 semanas"
  ],
  "desventajas": [
    "Propensa a hÃ­gado graso si se sobrealimenta",
    "El tamaÃ±o del huevo crece demasiado al final del ciclo debilitando la cÃ¡scara"
  ]
}$json$::jsonb,
    1, true
  ),
  (
    (select id from public.library_sections where slug = $text$ponedoras$text$),
    $text$lohmann-brown$text$,
    $text$Lohmann Brown$text$,
    $md$## Beneficios
- Cáscara marrón muy uniforme y resistente
- Alta viabilidad y baja mortalidad en crianza y postura
- Excelente calidad interna del huevo

## Desventajas
- Exigente en calidad nutricional (aminoácidos y calcio precisos)
- Puede presentar picaje si hay hacinamiento o exceso de luz

## Clima
- Climas ideales: templado, fresco.
- Tolerancia al calor: media.
- Tolerancia al frío: alta.
- Soporta calor moderado si se controla el estrés calórico.

## Manejo
- Sistemas recomendados: jaula, piso, aviario.
- Consumo diario de alimento: 110–116 g por ave.
- Temperamento: dócil.
- Reproducible en granja: no.$md$,
    $json${
  "id": "lohmann-brown",
  "nombre": "Lohmann Brown",
  "variantes": [
    "Classic",
    "Lite"
  ],
  "categoria": "hibrida",
  "huevo": {
    "color": "marron",
    "postura_anual_min": 310,
    "postura_anual_max": 320,
    "pico_postura_porcentaje": 95,
    "semana_inicio_postura": 18,
    "peso_promedio_gramos": 63,
    "duracion_ciclo_semanas": 85
  },
  "clima": {
    "ideal": [
      "templado",
      "fresco"
    ],
    "tolerancia_calor": "media",
    "tolerancia_frio": "alta",
    "notas": "Soporta calor moderado si se controla el estrÃ©s calÃ³rico."
  },
  "manejo": {
    "sistemas_recomendados": [
      "jaula",
      "piso",
      "aviario"
    ],
    "consumo_alimento_diario_g": {
      "min": 110,
      "max": 116
    },
    "temperamento": "docil",
    "reproducible_en_granja": false
  },
  "beneficios": [
    "CÃ¡scara marrÃ³n muy uniforme y resistente",
    "Alta viabilidad y baja mortalidad en crianza y postura",
    "Excelente calidad interna del huevo"
  ],
  "desventajas": [
    "Exigente en calidad nutricional (aminoÃ¡cidos y calcio precisos)",
    "Puede presentar picaje si hay hacinamiento o exceso de luz"
  ]
}$json$::jsonb,
    2, true
  ),
  (
    (select id from public.library_sections where slug = $text$ponedoras$text$),
    $text$hy-line-brown$text$,
    $text$Hy-Line Brown$text$,
    $md$## Beneficios
- Mejor pigmentación de cáscara marrón del mercado
- Bajo consumo de alimento por docena producida
- Gran resistencia ósea en ciclos largos de hasta 100 semanas

## Desventajas
- Algo más nerviosa ante ruidos bruscos o cambios de personal en el galpón

## Clima
- Climas ideales: cálido, tropical.
- Tolerancia al calor: alta.
- Tolerancia al frío: media.
- Destaca en climas cálidos y húmedos frente a otras líneas marrones.

## Manejo
- Sistemas recomendados: jaula, piso.
- Consumo diario de alimento: 108–114 g por ave.
- Temperamento: moderado.
- Reproducible en granja: no.$md$,
    $json${
  "id": "hy-line-brown",
  "nombre": "Hy-Line Brown",
  "categoria": "hibrida",
  "huevo": {
    "color": "marron_intenso",
    "postura_anual_min": 315,
    "postura_anual_max": 330,
    "pico_postura_porcentaje": 95,
    "semana_inicio_postura": 18,
    "peso_promedio_gramos": 63,
    "duracion_ciclo_semanas": 95
  },
  "clima": {
    "ideal": [
      "calido",
      "tropical"
    ],
    "tolerancia_calor": "alta",
    "tolerancia_frio": "media",
    "notas": "Destaca en climas cÃ¡lidos y hÃºmedos frente a otras lÃ­neas marrones."
  },
  "manejo": {
    "sistemas_recomendados": [
      "jaula",
      "piso"
    ],
    "consumo_alimento_diario_g": {
      "min": 108,
      "max": 114
    },
    "temperamento": "moderado",
    "reproducible_en_granja": false
  },
  "beneficios": [
    "Mejor pigmentaciÃ³n de cÃ¡scara marrÃ³n del mercado",
    "Bajo consumo de alimento por docena producida",
    "Gran resistencia Ã³sea en ciclos largos de hasta 100 semanas"
  ],
  "desventajas": [
    "Algo mÃ¡s nerviosa ante ruidos bruscos o cambios de personal en el galpÃ³n"
  ]
}$json$::jsonb,
    3, true
  ),
  (
    (select id from public.library_sections where slug = $text$ponedoras$text$),
    $text$hy-line-w36$text$,
    $text$Hy-Line W-36$text$,
    $md$## Beneficios
- Consumo mínimo de alimento y altísima eficiencia económica
- Excelente calidad y resistencia de cáscara en ciclos largos
- Sobresaliente tolerancia al calor

## Desventajas
- Temperamento muy nervioso y asustadizo
- No recomendada para pastoreo abierto (vuela fácil y sufre estrés)
- Bajo valor de carne de descarte por su poco peso

## Clima
- Climas ideales: cálido, templado.
- Tolerancia al calor: muy alta.
- Tolerancia al frío: baja.
- Su bajo peso corporal (1.5-1.6 kg) y cresta grande disipan muy bien el calor.

## Manejo
- Sistemas recomendados: jaula, aviario.
- Consumo diario de alimento: 95–102 g por ave.
- Temperamento: nervioso.
- Reproducible en granja: no.$md$,
    $json${
  "id": "hy-line-w36",
  "nombre": "Hy-Line W-36",
  "categoria": "hibrida",
  "huevo": {
    "color": "blanco",
    "postura_anual_min": 320,
    "postura_anual_max": 340,
    "pico_postura_porcentaje": 96,
    "semana_inicio_postura": 18,
    "peso_promedio_gramos": 61,
    "duracion_ciclo_semanas": 95
  },
  "clima": {
    "ideal": [
      "calido",
      "templado"
    ],
    "tolerancia_calor": "muy_alta",
    "tolerancia_frio": "baja",
    "notas": "Su bajo peso corporal (1.5-1.6 kg) y cresta grande disipan muy bien el calor."
  },
  "manejo": {
    "sistemas_recomendados": [
      "jaula",
      "aviario"
    ],
    "consumo_alimento_diario_g": {
      "min": 95,
      "max": 102
    },
    "temperamento": "nervioso",
    "reproducible_en_granja": false
  },
  "beneficios": [
    "Consumo mÃ­nimo de alimento y altÃ­sima eficiencia econÃ³mica",
    "Excelente calidad y resistencia de cÃ¡scara en ciclos largos",
    "Sobresaliente tolerancia al calor"
  ],
  "desventajas": [
    "Temperamento muy nervioso y asustadizo",
    "No recomendada para pastoreo abierto (vuela fÃ¡cil y sufre estrÃ©s)",
    "Bajo valor de carne de descarte por su poco peso"
  ]
}$json$::jsonb,
    4, true
  ),
  (
    (select id from public.library_sections where slug = $text$ponedoras$text$),
    $text$dekalb-white$text$,
    $text$Dekalb White$text$,
    $md$## Beneficios
- Campeona absoluta en volumen total de huevos por ciclo
- Muy baja conversión alimenticia
- Gran persistencia de postura

## Desventajas
- Ave asustadiza sensible a cambios de manejo
- No apta para sistemas camperos abiertos

## Clima
- Climas ideales: templado, cálido.
- Tolerancia al calor: muy alta.
- Tolerancia al frío: baja.
- Excelente rendimiento en zonas cálidas con manejo intensivo.

## Manejo
- Sistemas recomendados: jaula, aviario.
- Consumo diario de alimento: 98–105 g por ave.
- Temperamento: nervioso.
- Reproducible en granja: no.$md$,
    $json${
  "id": "dekalb-white",
  "nombre": "Dekalb White",
  "categoria": "hibrida",
  "huevo": {
    "color": "blanco",
    "postura_anual_min": 330,
    "postura_anual_max": 350,
    "pico_postura_porcentaje": 96,
    "semana_inicio_postura": 18,
    "peso_promedio_gramos": 62,
    "duracion_ciclo_semanas": 95
  },
  "clima": {
    "ideal": [
      "templado",
      "calido"
    ],
    "tolerancia_calor": "muy_alta",
    "tolerancia_frio": "baja",
    "notas": "Excelente rendimiento en zonas cÃ¡lidas con manejo intensivo."
  },
  "manejo": {
    "sistemas_recomendados": [
      "jaula",
      "aviario"
    ],
    "consumo_alimento_diario_g": {
      "min": 98,
      "max": 105
    },
    "temperamento": "nervioso",
    "reproducible_en_granja": false
  },
  "beneficios": [
    "Campeona absoluta en volumen total de huevos por ciclo",
    "Muy baja conversiÃ³n alimenticia",
    "Gran persistencia de postura"
  ],
  "desventajas": [
    "Ave asustadiza sensible a cambios de manejo",
    "No apta para sistemas camperos abiertos"
  ]
}$json$::jsonb,
    5, true
  ),
  (
    (select id from public.library_sections where slug = $text$ponedoras$text$),
    $text$bovans-brown$text$,
    $text$Bovans Brown$text$,
    $md$## Beneficios
- Gran rusticidad y adaptabilidad a diferentes ambientes
- Bajo índice de huevos puestos fuera del nido en piso o pastoreo

## Desventajas
- Ligero mayor consumo de alimento comparado con otras líneas comerciales

## Clima
- Climas ideales: tropical, templado, variado.
- Tolerancia al calor: alta.
- Tolerancia al frío: media.
- Rinde muy bien en climas tropicales y condiciones de manejo más rústicas.

## Manejo
- Sistemas recomendados: piso, pastoreo, jaula.
- Consumo diario de alimento: 115–120 g por ave.
- Temperamento: dócil.
- Reproducible en granja: no.$md$,
    $json${
  "id": "bovans-brown",
  "nombre": "Bovans Brown",
  "categoria": "hibrida",
  "huevo": {
    "color": "marron",
    "postura_anual_min": 315,
    "postura_anual_max": 330,
    "pico_postura_porcentaje": 95,
    "semana_inicio_postura": 18,
    "peso_promedio_gramos": 63,
    "duracion_ciclo_semanas": 85
  },
  "clima": {
    "ideal": [
      "tropical",
      "templado",
      "variado"
    ],
    "tolerancia_calor": "alta",
    "tolerancia_frio": "media",
    "notas": "Rinde muy bien en climas tropicales y condiciones de manejo mÃ¡s rÃºsticas."
  },
  "manejo": {
    "sistemas_recomendados": [
      "piso",
      "pastoreo",
      "jaula"
    ],
    "consumo_alimento_diario_g": {
      "min": 115,
      "max": 120
    },
    "temperamento": "docil",
    "reproducible_en_granja": false
  },
  "beneficios": [
    "Gran rusticidad y adaptabilidad a diferentes ambientes",
    "Bajo Ã­ndice de huevos puestos fuera del nido en piso o pastoreo"
  ],
  "desventajas": [
    "Ligero mayor consumo de alimento comparado con otras lÃ­neas comerciales"
  ]
}$json$::jsonb,
    6, true
  ),
  (
    (select id from public.library_sections where slug = $text$ponedoras$text$),
    $text$novogen-brown$text$,
    $text$Novogen Brown$text$,
    $md$## Beneficios
- Excelente comportamiento social en grupos grandes sin jaula
- Buena calidad de plumaje y resistencia general

## Desventajas
- Consumo de alimento ligeramente superior en pastoreo abierto

## Clima
- Climas ideales: templado, frío moderado.
- Tolerancia al calor: media.
- Tolerancia al frío: alta.
- Diseñada especialmente para sistemas alternativos y libres de jaula.

## Manejo
- Sistemas recomendados: pastoreo, aviario, piso.
- Consumo diario de alimento: 114–120 g por ave.
- Temperamento: muy dócil.
- Reproducible en granja: no.$md$,
    $json${
  "id": "novogen-brown",
  "nombre": "Novogen Brown",
  "categoria": "hibrida",
  "huevo": {
    "color": "marron",
    "postura_anual_min": 310,
    "postura_anual_max": 325,
    "pico_postura_porcentaje": 94,
    "semana_inicio_postura": 18,
    "peso_promedio_gramos": 63,
    "duracion_ciclo_semanas": 85
  },
  "clima": {
    "ideal": [
      "templado",
      "frio_moderado"
    ],
    "tolerancia_calor": "media",
    "tolerancia_frio": "alta",
    "notas": "DiseÃ±ada especialmente para sistemas alternativos y libres de jaula."
  },
  "manejo": {
    "sistemas_recomendados": [
      "pastoreo",
      "aviario",
      "piso"
    ],
    "consumo_alimento_diario_g": {
      "min": 114,
      "max": 120
    },
    "temperamento": "muy_docil",
    "reproducible_en_granja": false
  },
  "beneficios": [
    "Excelente comportamiento social en grupos grandes sin jaula",
    "Buena calidad de plumaje y resistencia general"
  ],
  "desventajas": [
    "Consumo de alimento ligeramente superior en pastoreo abierto"
  ]
}$json$::jsonb,
    7, true
  ),
  (
    (select id from public.library_sections where slug = $text$ponedoras$text$),
    $text$leghorn-blanca$text$,
    $text$Leghorn Blanca$text$,
    $md$## Beneficios
- No suele encluecarse (no pierde días de postura incubando)
- Excelente forrajeadora y bajo consumo de alimento
- Puede reproducirse en la granja manteniendo su genética

## Desventajas
- Muy nerviosa, ruidosa y difícil de contener con cercas bajas

## Clima
- Climas ideales: cálido, seco.
- Tolerancia al calor: muy alta.
- Tolerancia al frío: baja.
- Su cresta grande es propensa a congelación en climas de frío extremo.

## Manejo
- Sistemas recomendados: intensivo, semi intensivo.
- Consumo diario de alimento: 100–110 g por ave.
- Temperamento: nervioso.
- Reproducible en granja: sí.$md$,
    $json${
  "id": "leghorn-blanca",
  "nombre": "Leghorn Blanca",
  "categoria": "raza_pura",
  "huevo": {
    "color": "blanco",
    "postura_anual_min": 280,
    "postura_anual_max": 320,
    "pico_postura_porcentaje": 90,
    "semana_inicio_postura": 19,
    "peso_promedio_gramos": 58,
    "duracion_ciclo_semanas": 75
  },
  "clima": {
    "ideal": [
      "calido",
      "seco"
    ],
    "tolerancia_calor": "muy_alta",
    "tolerancia_frio": "baja",
    "notas": "Su cresta grande es propensa a congelaciÃ³n en climas de frÃ­o extremo."
  },
  "manejo": {
    "sistemas_recomendados": [
      "intensivo",
      "semi_intensivo"
    ],
    "consumo_alimento_diario_g": {
      "min": 100,
      "max": 110
    },
    "temperamento": "nervioso",
    "reproducible_en_granja": true
  },
  "beneficios": [
    "No suele encluecarse (no pierde dÃ­as de postura incubando)",
    "Excelente forrajeadora y bajo consumo de alimento",
    "Puede reproducirse en la granja manteniendo su genÃ©tica"
  ],
  "desventajas": [
    "Muy nerviosa, ruidosa y difÃ­cil de contener con cercas bajas"
  ]
}$json$::jsonb,
    8, true
  ),
  (
    (select id from public.library_sections where slug = $text$ponedoras$text$),
    $text$rhode-island-red$text$,
    $text$Rhode Island Red$text$,
    $md$## Beneficios
- Ave sumamente rústica y resistente a enfermedades comunes
- Buen peso corporal (2.5-3 kg) para aprovechar carne al descarte
- Reproducible en granja

## Desventajas
- Alto consumo de alimento diario que reduce rentabilidad en huevo convencional

## Clima
- Climas ideales: frío, templado.
- Tolerancia al calor: media.
- Tolerancia al frío: muy alta.
- Muy resistente al frío, humedad y cambios bruscos de temperatura.

## Manejo
- Sistemas recomendados: pastoreo, traspatio.
- Consumo diario de alimento: 130–145 g por ave.
- Temperamento: tranquilo.
- Reproducible en granja: sí.$md$,
    $json${
  "id": "rhode-island-red",
  "nombre": "Rhode Island Red",
  "categoria": "raza_pura",
  "huevo": {
    "color": "marron_claro",
    "postura_anual_min": 250,
    "postura_anual_max": 280,
    "pico_postura_porcentaje": 82,
    "semana_inicio_postura": 21,
    "peso_promedio_gramos": 60,
    "duracion_ciclo_semanas": 72
  },
  "clima": {
    "ideal": [
      "frio",
      "templado"
    ],
    "tolerancia_calor": "media",
    "tolerancia_frio": "muy_alta",
    "notas": "Muy resistente al frÃ­o, humedad y cambios bruscos de temperatura."
  },
  "manejo": {
    "sistemas_recomendados": [
      "pastoreo",
      "traspatio"
    ],
    "consumo_alimento_diario_g": {
      "min": 130,
      "max": 145
    },
    "temperamento": "tranquilo",
    "reproducible_en_granja": true
  },
  "beneficios": [
    "Ave sumamente rÃºstica y resistente a enfermedades comunes",
    "Buen peso corporal (2.5-3 kg) para aprovechar carne al descarte",
    "Reproducible en granja"
  ],
  "desventajas": [
    "Alto consumo de alimento diario que reduce rentabilidad en huevo convencional"
  ]
}$json$::jsonb,
    9, true
  ),
  (
    (select id from public.library_sections where slug = $text$ponedoras$text$),
    $text$plymouth-rock$text$,
    $text$Plymouth Rock (Barrada)$text$,
    $md$## Beneficios
- Doble propósito real (carne de buena calidad y huevo)
- Muy dócil, ideal para crianza familiar, agroturismo o huevo gourmet

## Desventajas
- Menor frecuencia de postura que las líneas comerciales
- Tendencia a acumular grasa si no tiene espacio para ejercitarse

## Clima
- Climas ideales: frío, humedo, templado.
- Tolerancia al calor: baja.
- Tolerancia al frío: muy alta.
- Continúa poniendo aceptablemente durante meses fríos o de invierno.

## Manejo
- Sistemas recomendados: pastoreo, doble proposito.
- Consumo diario de alimento: 135–150 g por ave.
- Temperamento: muy dócil.
- Reproducible en granja: sí.$md$,
    $json${
  "id": "plymouth-rock",
  "nombre": "Plymouth Rock (Barrada)",
  "categoria": "raza_pura",
  "huevo": {
    "color": "marron_claro",
    "postura_anual_min": 200,
    "postura_anual_max": 250,
    "pico_postura_porcentaje": 75,
    "semana_inicio_postura": 22,
    "peso_promedio_gramos": 58,
    "duracion_ciclo_semanas": 70
  },
  "clima": {
    "ideal": [
      "frio",
      "humedo",
      "templado"
    ],
    "tolerancia_calor": "baja",
    "tolerancia_frio": "muy_alta",
    "notas": "ContinÃºa poniendo aceptablemente durante meses frÃ­os o de invierno."
  },
  "manejo": {
    "sistemas_recomendados": [
      "pastoreo",
      "doble_proposito"
    ],
    "consumo_alimento_diario_g": {
      "min": 135,
      "max": 150
    },
    "temperamento": "muy_docil",
    "reproducible_en_granja": true
  },
  "beneficios": [
    "Doble propÃ³sito real (carne de buena calidad y huevo)",
    "Muy dÃ³cil, ideal para crianza familiar, agroturismo o huevo gourmet"
  ],
  "desventajas": [
    "Menor frecuencia de postura que las lÃ­neas comerciales",
    "Tendencia a acumular grasa si no tiene espacio para ejercitarse"
  ]
}$json$::jsonb,
    10, true
  ),
  (
    (select id from public.library_sections where slug = $text$ponedoras$text$),
    $text$australorp$text$,
    $text$Australorp$text$,
    $md$## Beneficios
- Mayor capacidad de postura entre las razas puras pesadas
- Extremadamente dócil y excelente forrajeadora
- Buena producción de carne

## Desventajas
- Mayor consumo de alimento que una híbrida
- Cierta tendencia a la cloquez en primavera/verano

## Clima
- Climas ideales: templado, frío.
- Tolerancia al calor: media.
- Tolerancia al frío: alta.
- Muy adaptable tanto al frío como al calor moderado.

## Manejo
- Sistemas recomendados: pastoreo, semi intensivo.
- Consumo diario de alimento: 125–135 g por ave.
- Temperamento: muy dócil.
- Reproducible en granja: sí.$md$,
    $json${
  "id": "australorp",
  "nombre": "Australorp",
  "categoria": "raza_pura",
  "huevo": {
    "color": "marron_claro",
    "postura_anual_min": 250,
    "postura_anual_max": 300,
    "pico_postura_porcentaje": 85,
    "semana_inicio_postura": 20,
    "peso_promedio_gramos": 60,
    "duracion_ciclo_semanas": 75
  },
  "clima": {
    "ideal": [
      "templado",
      "frio"
    ],
    "tolerancia_calor": "media",
    "tolerancia_frio": "alta",
    "notas": "Muy adaptable tanto al frÃ­o como al calor moderado."
  },
  "manejo": {
    "sistemas_recomendados": [
      "pastoreo",
      "semi_intensivo"
    ],
    "consumo_alimento_diario_g": {
      "min": 125,
      "max": 135
    },
    "temperamento": "muy_docil",
    "reproducible_en_granja": true
  },
  "beneficios": [
    "Mayor capacidad de postura entre las razas puras pesadas",
    "Extremadamente dÃ³cil y excelente forrajeadora",
    "Buena producciÃ³n de carne"
  ],
  "desventajas": [
    "Mayor consumo de alimento que una hÃ­brida",
    "Cierta tendencia a la cloquez en primavera/verano"
  ]
}$json$::jsonb,
    11, true
  ),
  (
    (select id from public.library_sections where slug = $text$ponedoras$text$),
    $text$sussex$text$,
    $text$Light Sussex$text$,
    $md$## Beneficios
- Excelente ave de doble propósito
- Muy mansa y gran buscadora de alimento en pastoreo

## Desventajas
- Poca tolerancia a olas de calor intenso

## Clima
- Climas ideales: frío, humedo.
- Tolerancia al calor: baja.
- Tolerancia al frío: muy alta.
- Su plumaje denso la protege muy bien del frío y la lluvia.

## Manejo
- Sistemas recomendados: pastoreo, doble proposito.
- Consumo diario de alimento: 130–145 g por ave.
- Temperamento: muy dócil.
- Reproducible en granja: sí.$md$,
    $json${
  "id": "sussex",
  "nombre": "Light Sussex",
  "categoria": "raza_pura",
  "huevo": {
    "color": "crema_marron",
    "postura_anual_min": 240,
    "postura_anual_max": 260,
    "pico_postura_porcentaje": 78,
    "semana_inicio_postura": 22,
    "peso_promedio_gramos": 60,
    "duracion_ciclo_semanas": 72
  },
  "clima": {
    "ideal": [
      "frio",
      "humedo"
    ],
    "tolerancia_calor": "baja",
    "tolerancia_frio": "muy_alta",
    "notas": "Su plumaje denso la protege muy bien del frÃ­o y la lluvia."
  },
  "manejo": {
    "sistemas_recomendados": [
      "pastoreo",
      "doble_proposito"
    ],
    "consumo_alimento_diario_g": {
      "min": 130,
      "max": 145
    },
    "temperamento": "muy_docil",
    "reproducible_en_granja": true
  },
  "beneficios": [
    "Excelente ave de doble propÃ³sito",
    "Muy mansa y gran buscadora de alimento en pastoreo"
  ],
  "desventajas": [
    "Poca tolerancia a olas de calor intenso"
  ]
}$json$::jsonb,
    12, true
  ),
  (
    (select id from public.library_sections where slug = $text$de-engorde$text$),
    $text$cobb-500$text$,
    $text$Cobb 500$text$,
    $md$## Beneficios
- La conversión alimenticia más eficiente del mercado
- Crecimiento muy rápido en etapas tempranas
- Excelente uniformidad de lote y buen desempeño con dietas de menor costo

## Desventajas
- Susceptible a problemas metabólicos (ascitis, muerte súbita) si falla la ventilación
- Propensa a problemas de patas si crece demasiado rápido sin control

## Clima
- Climas ideales: templado, cálido.
- Tolerancia al calor: media alta.
- Tolerancia al frío: media.
- Muy usada en Latinoamérica; requiere excelente ventilación a partir de la semana 4.

## Manejo
- Sistemas recomendados: galpón abierto, ambiente controlado.
- Densidad en clima cálido: 9 aves/m².
- Reproducible en granja: no.$md$,
    $json${
  "id": "cobb-500",
  "nombre": "Cobb 500",
  "categoria": "hibrida_rapida",
  "produccion": {
    "dias_sacrificio_min": 35,
    "dias_sacrificio_max": 42,
    "peso_vivo_min_kg": 2.4,
    "peso_vivo_max_kg": 3,
    "conversion_alimenticia_fcr": {
      "min": 1.55,
      "max": 1.65
    },
    "rendimiento_canal_porcentaje": 74
  },
  "clima": {
    "ideal": [
      "templado",
      "calido"
    ],
    "tolerancia_calor": "media_alta",
    "tolerancia_frio": "media",
    "notas": "Muy usada en LatinoamÃ©rica; requiere excelente ventilaciÃ³n a partir de la semana 4."
  },
  "manejo": {
    "sistemas_recomendados": [
      "galpon_abierto",
      "ambiente_controlado"
    ],
    "densidad_aves_m2_clima_calido": 9,
    "reproducible_en_granja": false
  },
  "beneficios": [
    "La conversiÃ³n alimenticia mÃ¡s eficiente del mercado",
    "Crecimiento muy rÃ¡pido en etapas tempranas",
    "Excelente uniformidad de lote y buen desempeÃ±o con dietas de menor costo"
  ],
  "desventajas": [
    "Susceptible a problemas metabÃ³licos (ascitis, muerte sÃºbita) si falla la ventilaciÃ³n",
    "Propensa a problemas de patas si crece demasiado rÃ¡pido sin control"
  ]
}$json$::jsonb,
    1, true
  ),
  (
    (select id from public.library_sections where slug = $text$de-engorde$text$),
    $text$ross-308$text$,
    $text$Ross 308$text$,
    $md$## Beneficios
- Mayor rendimiento de pechuga deshuesada (ideal para despiece)
- Gran robustez cardiovascular y alta viabilidad
- Excelente ganancia de peso en aves llevadas a pesos pesados (>3 kg)

## Desventajas
- Exige dietas de alta densidad nutricional y aminoácidos para alcanzar su potencial

## Clima
- Climas ideales: templado, fresco.
- Tolerancia al calor: media.
- Tolerancia al frío: alta.
- Rinde mejor en climas templados o galpones con buena extracción de aire.

## Manejo
- Sistemas recomendados: galpón abierto, ambiente controlado.
- Densidad en clima cálido: 8 aves/m².
- Reproducible en granja: no.$md$,
    $json${
  "id": "ross-308",
  "nombre": "Ross 308",
  "categoria": "hibrida_rapida",
  "produccion": {
    "dias_sacrificio_min": 38,
    "dias_sacrificio_max": 45,
    "peso_vivo_min_kg": 2.5,
    "peso_vivo_max_kg": 3.2,
    "conversion_alimenticia_fcr": {
      "min": 1.58,
      "max": 1.68
    },
    "rendimiento_canal_porcentaje": 75
  },
  "clima": {
    "ideal": [
      "templado",
      "fresco"
    ],
    "tolerancia_calor": "media",
    "tolerancia_frio": "alta",
    "notas": "Rinde mejor en climas templados o galpones con buena extracciÃ³n de aire."
  },
  "manejo": {
    "sistemas_recomendados": [
      "galpon_abierto",
      "ambiente_controlado"
    ],
    "densidad_aves_m2_clima_calido": 8,
    "reproducible_en_granja": false
  },
  "beneficios": [
    "Mayor rendimiento de pechuga deshuesada (ideal para despiece)",
    "Gran robustez cardiovascular y alta viabilidad",
    "Excelente ganancia de peso en aves llevadas a pesos pesados (>3 kg)"
  ],
  "desventajas": [
    "Exige dietas de alta densidad nutricional y aminoÃ¡cidos para alcanzar su potencial"
  ]
}$json$::jsonb,
    2, true
  ),
  (
    (select id from public.library_sections where slug = $text$de-engorde$text$),
    $text$hubbard-classic$text$,
    $text$Hubbard Classic$text$,
    $md$## Beneficios
- Alta resistencia al estrés calórico y variaciones de manejo
- Patas fuertes con muy baja incidencia de cojeras
- Emplume rápido y buena respuesta inmunológica

## Desventajas
- Rendimiento de pechuga ligeramente menor que Ross 308 en pesos muy altos

## Clima
- Climas ideales: cálido, tropical.
- Tolerancia al calor: alta.
- Tolerancia al frío: media.
- Sobresaliente resistencia al calor y humedad tropical.

## Manejo
- Sistemas recomendados: galpón abierto, semi intensivo.
- Densidad en clima cálido: 9 aves/m².
- Reproducible en granja: no.$md$,
    $json${
  "id": "hubbard-classic",
  "nombre": "Hubbard Classic",
  "categoria": "hibrida_rapida",
  "produccion": {
    "dias_sacrificio_min": 38,
    "dias_sacrificio_max": 42,
    "peso_vivo_min_kg": 2.4,
    "peso_vivo_max_kg": 2.9,
    "conversion_alimenticia_fcr": {
      "min": 1.6,
      "max": 1.7
    },
    "rendimiento_canal_porcentaje": 73
  },
  "clima": {
    "ideal": [
      "calido",
      "tropical"
    ],
    "tolerancia_calor": "alta",
    "tolerancia_frio": "media",
    "notas": "Sobresaliente resistencia al calor y humedad tropical."
  },
  "manejo": {
    "sistemas_recomendados": [
      "galpon_abierto",
      "semi_intensivo"
    ],
    "densidad_aves_m2_clima_calido": 9,
    "reproducible_en_granja": false
  },
  "beneficios": [
    "Alta resistencia al estrÃ©s calÃ³rico y variaciones de manejo",
    "Patas fuertes con muy baja incidencia de cojeras",
    "Emplume rÃ¡pido y buena respuesta inmunolÃ³gica"
  ],
  "desventajas": [
    "Rendimiento de pechuga ligeramente menor que Ross 308 en pesos muy altos"
  ]
}$json$::jsonb,
    3, true
  ),
  (
    (select id from public.library_sections where slug = $text$de-engorde$text$),
    $text$arbor-acres$text$,
    $text$Arbor Acres$text$,
    $md$## Beneficios
- Gran equilibrio entre velocidad de crecimiento, conversión y rendimiento de carne
- Alta uniformidad en parvada

## Desventajas
- Sensible a humedad en cama (riesgo de dermatitis plantar si no se mantiene seca)

## Clima
- Climas ideales: templado, cálido.
- Tolerancia al calor: media alta.
- Tolerancia al frío: media.
- Muy adaptable a distintas altitudes y temperaturas con buen manejo de ventilación.

## Manejo
- Sistemas recomendados: galpón abierto, ambiente controlado.
- Densidad en clima cálido: 9 aves/m².
- Reproducible en granja: no.$md$,
    $json${
  "id": "arbor-acres",
  "nombre": "Arbor Acres",
  "categoria": "hibrida_rapida",
  "produccion": {
    "dias_sacrificio_min": 38,
    "dias_sacrificio_max": 44,
    "peso_vivo_min_kg": 2.5,
    "peso_vivo_max_kg": 3.1,
    "conversion_alimenticia_fcr": {
      "min": 1.58,
      "max": 1.68
    },
    "rendimiento_canal_porcentaje": 74
  },
  "clima": {
    "ideal": [
      "templado",
      "calido"
    ],
    "tolerancia_calor": "media_alta",
    "tolerancia_frio": "media",
    "notas": "Muy adaptable a distintas altitudes y temperaturas con buen manejo de ventilaciÃ³n."
  },
  "manejo": {
    "sistemas_recomendados": [
      "galpon_abierto",
      "ambiente_controlado"
    ],
    "densidad_aves_m2_clima_calido": 9,
    "reproducible_en_granja": false
  },
  "beneficios": [
    "Gran equilibrio entre velocidad de crecimiento, conversiÃ³n y rendimiento de carne",
    "Alta uniformidad en parvada"
  ],
  "desventajas": [
    "Sensible a humedad en cama (riesgo de dermatitis plantar si no se mantiene seca)"
  ]
}$json$::jsonb,
    4, true
  ),
  (
    (select id from public.library_sections where slug = $text$de-engorde$text$),
    $text$hubbard-redbro$text$,
    $text$Hubbard Redbro$text$,
    $md$## Beneficios
- Excelente vitalidad y movilidad para pastoreo sin problemas cardíacos ni de patas
- Carne de textura firme y sabor tradicional muy valorada en mercados camperos

## Desventajas
- Ciclo más largo (8 a 10 semanas) y mayor consumo acumulado de alimento

## Clima
- Climas ideales: tropical, templado, variado.
- Tolerancia al calor: muy alta.
- Tolerancia al frío: alta.
- Plumaje rojo rústico ideal para crianza al aire libre en climas cálidos.

## Manejo
- Sistemas recomendados: pastoreo, campero, semi intensivo.
- Densidad en clima cálido: 7 aves/m².
- Reproducible en granja: no.$md$,
    $json${
  "id": "hubbard-redbro",
  "nombre": "Hubbard Redbro",
  "categoria": "crecimiento_lento",
  "produccion": {
    "dias_sacrificio_min": 56,
    "dias_sacrificio_max": 70,
    "peso_vivo_min_kg": 2.2,
    "peso_vivo_max_kg": 2.6,
    "conversion_alimenticia_fcr": {
      "min": 2.1,
      "max": 2.3
    },
    "rendimiento_canal_porcentaje": 71
  },
  "clima": {
    "ideal": [
      "tropical",
      "templado",
      "variado"
    ],
    "tolerancia_calor": "muy_alta",
    "tolerancia_frio": "alta",
    "notas": "Plumaje rojo rÃºstico ideal para crianza al aire libre en climas cÃ¡lidos."
  },
  "manejo": {
    "sistemas_recomendados": [
      "pastoreo",
      "campero",
      "semi_intensivo"
    ],
    "densidad_aves_m2_clima_calido": 7,
    "reproducible_en_granja": false
  },
  "beneficios": [
    "Excelente vitalidad y movilidad para pastoreo sin problemas cardÃ­acos ni de patas",
    "Carne de textura firme y sabor tradicional muy valorada en mercados camperos"
  ],
  "desventajas": [
    "Ciclo mÃ¡s largo (8 a 10 semanas) y mayor consumo acumulado de alimento"
  ]
}$json$::jsonb,
    5, true
  ),
  (
    (select id from public.library_sections where slug = $text$de-engorde$text$),
    $text$sasso-label-rouge$text$,
    $text$Sasso (LÃ­nea Label Rouge)$text$,
    $md$## Beneficios
- Estándar mundial para pollo campero y orgánico gourmet
- Excelente forrajeadora y resistencia natural a enfermedades

## Desventajas
- Requiere venderse a precio diferencial para ser rentable por su conversión alimenticia

## Clima
- Climas ideales: templado, cálido, tropical.
- Tolerancia al calor: muy alta.
- Tolerancia al frío: alta.
- Altísima rusticidad para sistemas extensivos y climas exigentes.

## Manejo
- Sistemas recomendados: pastoreo, organico, campero.
- Densidad en clima cálido: 6 aves/m².
- Reproducible en granja: no.$md$,
    $json${
  "id": "sasso-label-rouge",
  "nombre": "Sasso (LÃ­nea Label Rouge)",
  "categoria": "crecimiento_lento",
  "produccion": {
    "dias_sacrificio_min": 70,
    "dias_sacrificio_max": 84,
    "peso_vivo_min_kg": 2.1,
    "peso_vivo_max_kg": 2.5,
    "conversion_alimenticia_fcr": {
      "min": 2.3,
      "max": 2.5
    },
    "rendimiento_canal_porcentaje": 70
  },
  "clima": {
    "ideal": [
      "templado",
      "calido",
      "tropical"
    ],
    "tolerancia_calor": "muy_alta",
    "tolerancia_frio": "alta",
    "notas": "AltÃ­sima rusticidad para sistemas extensivos y climas exigentes."
  },
  "manejo": {
    "sistemas_recomendados": [
      "pastoreo",
      "organico",
      "campero"
    ],
    "densidad_aves_m2_clima_calido": 6,
    "reproducible_en_granja": false
  },
  "beneficios": [
    "EstÃ¡ndar mundial para pollo campero y orgÃ¡nico gourmet",
    "Excelente forrajeadora y resistencia natural a enfermedades"
  ],
  "desventajas": [
    "Requiere venderse a precio diferencial para ser rentable por su conversiÃ³n alimenticia"
  ]
}$json$::jsonb,
    6, true
  ),
  (
    (select id from public.library_sections where slug = $text$de-engorde$text$),
    $text$doble-proposito-pura$text$,
    $text$Razas Puras (Plymouth Rock / Sussex)$text$,
    $md$## Beneficios
- Reproducible en la propia granja (pie de cría propio)
- Doble propósito (carne y huevo) y altísima rusticidad

## Desventajas
- Crecimiento muy lento y alto consumo de alimento por kilo de carne

## Clima
- Climas ideales: frío, templado.
- Tolerancia al calor: baja.
- Tolerancia al frío: muy alta.
- Excelentes en zonas frías o de montaña.

## Manejo
- Sistemas recomendados: pastoreo, traspatio.
- Densidad en clima cálido: 5 aves/m².
- Reproducible en granja: sí.$md$,
    $json${
  "id": "doble-proposito-pura",
  "nombre": "Razas Puras (Plymouth Rock / Sussex)",
  "categoria": "raza_pura",
  "produccion": {
    "dias_sacrificio_min": 90,
    "dias_sacrificio_max": 120,
    "peso_vivo_min_kg": 2.5,
    "peso_vivo_max_kg": 3.2,
    "conversion_alimenticia_fcr": {
      "min": 2.8,
      "max": 3.2
    },
    "rendimiento_canal_porcentaje": 68
  },
  "clima": {
    "ideal": [
      "frio",
      "templado"
    ],
    "tolerancia_calor": "baja",
    "tolerancia_frio": "muy_alta",
    "notas": "Excelentes en zonas frÃ­as o de montaÃ±a."
  },
  "manejo": {
    "sistemas_recomendados": [
      "pastoreo",
      "traspatio"
    ],
    "densidad_aves_m2_clima_calido": 5,
    "reproducible_en_granja": true
  },
  "beneficios": [
    "Reproducible en la propia granja (pie de crÃ­a propio)",
    "Doble propÃ³sito (carne y huevo) y altÃ­sima rusticidad"
  ],
  "desventajas": [
    "Crecimiento muy lento y alto consumo de alimento por kilo de carne"
  ]
}$json$::jsonb,
    7, true
  )
on conflict (slug) do update set
  title = excluded.title,
  body = excluded.body,
  data = excluded.data,
  sort_order = excluded.sort_order,
  updated_at = now();

commit;
