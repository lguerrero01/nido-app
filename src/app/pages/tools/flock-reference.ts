export type FlockKind = 'layers' | 'broilers';

export interface IdealRange {
  min: number;
  max: number;
  text: string;
}

export interface FlockReference {
  stage: string;
  tasks: string;
  vaccines: readonly string[];
  feed_g: IdealRange;
  water_ml: IdealRange;
  temperature_c: IdealRange;
  humidity_pct: IdealRange;
  light_hours: IdealRange;
  weight_g: IdealRange;
  laying_pct?: IdealRange;
  weeklyFeed?: string;
  optional?: boolean;
}

const range = (min: number, max: number, text: string): IdealRange => ({ min, max, text });

const layerBlocks: readonly FlockReference[] = [
  {
    stage: 'Cría / Inicio',
    feed_g: range(13, 13, '13 g/ave/día'),
    water_ml: range(30, 30, '30 ml/ave/día'),
    temperature_c: range(32, 34, '32°C – 34°C'),
    humidity_pct: range(60, 65, '60% – 65%'),
    light_hours: range(23, 23, '23 horas'),
    weight_g: range(65, 75, '65 – 75 g'),
    vaccines: ['Newcastle + Bronquitis (días 5–7)'],
    tasks:
      'Revisar buche lleno en 24h, mantener fuente de calor sin corrientes de aire, ofrecer agua con electrolitos o azúcar al inicio si llegaron cansadas.',
  },
  {
    stage: 'Cría / Inicio',
    feed_g: range(19, 19, '19 g/ave/día'),
    water_ml: range(45, 45, '45 ml/ave/día'),
    temperature_c: range(29, 31, '29°C – 31°C'),
    humidity_pct: range(60, 65, '60% – 65%'),
    light_hours: range(22, 22, '22 horas'),
    weight_g: range(115, 130, '115 – 130 g'),
    vaccines: ['Gumboro (1ra dosis en granja, días 12–14)'],
    tasks: 'Ampliar cerco de cría, ajustar altura de comederos y bebederos, revisar cama seca.',
  },
  {
    stage: 'Cría / Inicio',
    feed_g: range(25, 25, '25 g/ave/día'),
    water_ml: range(60, 60, '60 ml/ave/día'),
    temperature_c: range(26, 28, '26°C – 28°C'),
    humidity_pct: range(55, 65, '55% – 65%'),
    light_hours: range(16, 18, '16 – 18 horas (reduciendo hacia levante)'),
    weight_g: range(180, 200, '180 – 200 g'),
    vaccines: ['Gumboro (refuerzo, días 18–21)'],
    tasks: 'Pesar muestra del lote, limpiar y desinfectar bebederos, revisar ventilación y amoníaco.',
  },
  {
    stage: 'Cría / Inicio',
    feed_g: range(32, 32, '32 g/ave/día'),
    water_ml: range(75, 75, '75 ml/ave/día'),
    temperature_c: range(23, 25, '23°C – 25°C'),
    humidity_pct: range(50, 65, '50% – 65%'),
    light_hours: range(12, 14, '12 – 14 horas'),
    weight_g: range(260, 290, '260 – 290 g'),
    vaccines: ['Viruela Aviar (punción en ala)'],
    tasks: 'Verificar uniformidad del lote, retirar cama húmeda o apelmazada, control de plagas.',
  },
  {
    stage: 'Cría / Transición',
    feed_g: range(38, 38, '38 g/ave/día'),
    water_ml: range(85, 85, '85 ml/ave/día'),
    temperature_c: range(20, 23, '20°C – 23°C'),
    humidity_pct: range(50, 65, '50% – 65%'),
    light_hours: range(10, 12, '10 – 12 horas'),
    weight_g: range(350, 385, '350 – 385 g'),
    vaccines: [],
    tasks: 'Pesar muestra semanal, revisar consumo vs. peso, ajustar altura de comederos y bebederos.',
  },
  {
    stage: 'Levante',
    feed_g: range(44, 44, '44 g/ave/día'),
    water_ml: range(95, 95, '95 ml/ave/día'),
    temperature_c: range(18, 22, '18°C – 22°C'),
    humidity_pct: range(50, 65, '50% – 65%'),
    light_hours: range(10, 12, '10 – 12 horas'),
    weight_g: range(450, 490, '450 – 490 g'),
    vaccines: ['Coriza Infecciosa (1ra dosis)'],
    tasks:
      'Transición gradual a alimento de crecimiento (si aplica), revisar uniformidad y desparasitación si lo indica el veterinario.',
  },
  {
    stage: 'Levante',
    feed_g: range(49, 49, '49 g/ave/día'),
    water_ml: range(105, 105, '105 ml/ave/día'),
    temperature_c: range(18, 22, '18°C – 22°C'),
    humidity_pct: range(50, 65, '50% – 65%'),
    light_hours: range(10, 12, '10 – 12 horas'),
    weight_g: range(550, 600, '550 – 600 g'),
    vaccines: [],
    tasks: 'Pesaje semanal, limpieza de bebederos, inspección respiratoria y de heces.',
  },
  {
    stage: 'Levante',
    feed_g: range(54, 54, '54 g/ave/día'),
    water_ml: range(115, 115, '115 ml/ave/día'),
    temperature_c: range(18, 22, '18°C – 22°C'),
    humidity_pct: range(50, 65, '50% – 65%'),
    light_hours: range(10, 12, '10 – 12 horas'),
    weight_g: range(650, 710, '650 – 710 g'),
    vaccines: ['Coriza Infecciosa / Encefalomielitis (según plan)'],
    tasks: 'Separar aves rezagadas o de bajo peso para darles manejo especial, revisar ventilación.',
  },
  {
    stage: 'Levante',
    feed_g: range(58, 58, '58 g/ave/día'),
    water_ml: range(125, 125, '125 ml/ave/día'),
    temperature_c: range(18, 22, '18°C – 22°C'),
    humidity_pct: range(50, 65, '50% – 65%'),
    light_hours: range(10, 12, '10 – 12 horas'),
    weight_g: range(750, 815, '750 – 815 g'),
    vaccines: [],
    tasks: 'Pesaje semanal, control de moscas y roedores, revisión de cama y comederos.',
  },
  {
    stage: 'Levante',
    feed_g: range(62, 62, '62 g/ave/día'),
    water_ml: range(135, 135, '135 ml/ave/día'),
    temperature_c: range(18, 22, '18°C – 22°C'),
    humidity_pct: range(50, 65, '50% – 65%'),
    light_hours: range(10, 12, '10 – 12 horas'),
    weight_g: range(840, 910, '840 – 910 g'),
    vaccines: ['Newcastle + Bronquitis (refuerzo)'],
    tasks: 'Pesar muestra del lote, revisar estado de plumaje y crestas, verificar calidad del agua.',
  },
  {
    stage: 'Levante',
    feed_g: range(66, 66, '66 g/ave/día'),
    water_ml: range(145, 145, '145 ml/ave/día'),
    temperature_c: range(18, 22, '18°C – 22°C'),
    humidity_pct: range(50, 65, '50% – 65%'),
    light_hours: range(10, 12, '10 – 12 horas'),
    weight_g: range(930, 1000, '930 – 1,000 g'),
    vaccines: [],
    tasks: 'Pesaje semanal, ajuste de altura de comederos y bebederos, limpieza general.',
  },
  {
    stage: 'Levante',
    feed_g: range(70, 70, '70 g/ave/día'),
    water_ml: range(150, 150, '150 ml/ave/día'),
    temperature_c: range(18, 22, '18°C – 22°C'),
    humidity_pct: range(50, 65, '50% – 65%'),
    light_hours: range(10, 12, '10 – 12 horas'),
    weight_g: range(1020, 1100, '1,020 – 1,100 g'),
    vaccines: [],
    tasks: 'Evaluar peso y uniformidad (meta >80%–85%), preparar transición a alimento de desarrollo.',
  },
  {
    stage: 'Desarrollo / Pre-postura',
    feed_g: range(74, 74, '74 g/ave/día'),
    water_ml: range(160, 160, '160 ml/ave/día'),
    temperature_c: range(18, 22, '18°C – 22°C'),
    humidity_pct: range(50, 65, '50% – 65%'),
    light_hours: range(10, 12, '10 – 12 horas'),
    weight_g: range(1110, 1190, '1,110 – 1,190 g'),
    vaccines: [],
    tasks: 'Pesaje semanal, revisar nidos o áreas de postura si están en piso, control de parásitos externos.',
  },
  {
    stage: 'Desarrollo / Pre-postura',
    feed_g: range(78, 78, '78 g/ave/día'),
    water_ml: range(170, 170, '170 ml/ave/día'),
    temperature_c: range(18, 22, '18°C – 22°C'),
    humidity_pct: range(50, 65, '50% – 65%'),
    light_hours: range(10, 12, '10 – 12 horas'),
    weight_g: range(1200, 1280, '1,200 – 1,280 g'),
    vaccines: ['Triple / Cuádruple inactivada (Pre-postura, semanas 14–16)'],
    tasks: 'Pesar muestra del lote, verificar desarrollo óseo y reservas corporales antes del pico.',
  },
  {
    stage: 'Pre-postura',
    feed_g: range(82, 82, '82 g/ave/día'),
    water_ml: range(180, 180, '180 ml/ave/día'),
    temperature_c: range(18, 22, '18°C – 22°C'),
    humidity_pct: range(50, 65, '50% – 65%'),
    light_hours: range(10, 12, '10 – 12 horas'),
    weight_g: range(1290, 1370, '1,290 – 1,370 g'),
    vaccines: [],
    tasks: 'Pesaje semanal, revisar suministro de calcio/alimento pre-postura según plan, limpieza de bebederos.',
  },
  {
    stage: 'Pre-postura',
    feed_g: range(86, 86, '86 g/ave/día'),
    water_ml: range(190, 190, '190 ml/ave/día'),
    temperature_c: range(18, 22, '18°C – 22°C'),
    humidity_pct: range(50, 65, '50% – 65%'),
    light_hours: range(12, 13, '12 – 13 horas (inicio gradual de estímulo lumínico)'),
    weight_g: range(1380, 1460, '1,380 – 1,460 g'),
    vaccines: [],
    tasks: 'Preparar nidos limpios con material seco, verificar peso corporal antes de estimular luz.',
  },
  {
    stage: 'Pre-postura / Inicio de postura',
    feed_g: range(92, 92, '92 g/ave/día'),
    water_ml: range(200, 200, '200 ml/ave/día'),
    temperature_c: range(18, 23, '18°C – 23°C'),
    humidity_pct: range(50, 65, '50% – 65%'),
    light_hours: range(13, 14, '13 – 14 horas'),
    weight_g: range(1460, 1550, '1,460 – 1,550 g'),
    vaccines: [],
    tasks: 'Subir horas de luz de forma gradual, observar primeros huevos, garantizar buen consumo de agua.',
  },
  {
    stage: 'Inicio de postura',
    feed_g: range(98, 98, '98 g/ave/día'),
    water_ml: range(215, 215, '215 ml/ave/día'),
    temperature_c: range(18, 23, '18°C – 23°C'),
    humidity_pct: range(50, 65, '50% – 65%'),
    light_hours: range(14, 14.5, '14 – 14.5 horas'),
    weight_g: range(1540, 1630, '1,540 – 1,630 g'),
    vaccines: [],
    tasks: 'Transición a alimento de postura, recolección frecuente de huevos para evitar roturas o picaje.',
  },
  {
    stage: 'Inicio de postura',
    feed_g: range(104, 104, '104 g/ave/día'),
    water_ml: range(230, 230, '230 ml/ave/día'),
    temperature_c: range(18, 23, '18°C – 23°C'),
    humidity_pct: range(50, 65, '50% – 65%'),
    light_hours: range(14.5, 15, '14.5 – 15 horas'),
    weight_g: range(1620, 1700, '1,620 – 1,700 g'),
    vaccines: [],
    tasks: 'Monitorear subida de postura y calidad de cáscara, ajustar luz según programa.',
  },
  {
    stage: 'Ascenso a pico de postura',
    feed_g: range(110, 110, '110 g/ave/día'),
    water_ml: range(240, 240, '240 ml/ave/día'),
    temperature_c: range(18, 24, '18°C – 24°C'),
    humidity_pct: range(50, 65, '50% – 65%'),
    light_hours: range(15, 15, '15 horas'),
    weight_g: range(1680, 1760, '1,680 – 1,760 g'),
    laying_pct: range(15, 30, '15% – 30%'),
    vaccines: [],
    tasks: 'Asegurar consumo completo del alimento de postura, revisar ventilación y nidos.',
  },
  {
    stage: 'Ascenso a pico de postura',
    feed_g: range(112, 112, '112 g/ave/día'),
    water_ml: range(245, 245, '245 ml/ave/día'),
    temperature_c: range(18, 24, '18°C – 24°C'),
    humidity_pct: range(50, 65, '50% – 65%'),
    light_hours: range(15, 15.5, '15 – 15.5 horas'),
    weight_g: range(1730, 1810, '1,730 – 1,810 g'),
    laying_pct: range(45, 60, '45% – 60%'),
    vaccines: [],
    tasks: 'Evitar estrés por calor o ruidos bruscos, recolectar huevos varias veces al día.',
  },
  {
    stage: 'Ascenso a pico de postura',
    feed_g: range(114, 114, '114 g/ave/día'),
    water_ml: range(250, 250, '250 ml/ave/día'),
    temperature_c: range(18, 24, '18°C – 24°C'),
    humidity_pct: range(50, 65, '50% – 65%'),
    light_hours: range(15.5, 15.5, '15.5 horas'),
    weight_g: range(1770, 1850, '1,770 – 1,850 g'),
    laying_pct: range(70, 82, '70% – 82%'),
    vaccines: [],
    tasks: 'Revisar calidad de cáscara, limpiar bebederos y mantener agua fresca.',
  },
  {
    stage: 'Ascenso a pico de postura',
    feed_g: range(115, 115, '115 g/ave/día'),
    water_ml: range(250, 250, '250 ml/ave/día'),
    temperature_c: range(18, 24, '18°C – 24°C'),
    humidity_pct: range(50, 65, '50% – 65%'),
    light_hours: range(16, 16, '16 horas'),
    weight_g: range(1800, 1880, '1,800 – 1,880 g'),
    laying_pct: range(82, 88, '82% – 88%'),
    vaccines: [],
    tasks: 'Completar estímulo lumínico a 16 horas, vigilar consumo de alimento por ave.',
  },
  {
    stage: 'Entrada a pico de postura',
    feed_g: range(116, 116, '116 g/ave/día'),
    water_ml: range(255, 255, '255 ml/ave/día'),
    temperature_c: range(18, 24, '18°C – 24°C'),
    humidity_pct: range(50, 65, '50% – 65%'),
    light_hours: range(16, 16, '16 horas'),
    weight_g: range(1830, 1910, '1,830 – 1,910 g'),
    laying_pct: range(88, 92, '88% – 92%'),
    vaccines: [],
    tasks: 'Verificar peso corporal y postura, mantener control de plagas y cama.',
  },
  {
    stage: 'Pico de postura',
    feed_g: range(116, 118, '116 – 118 g/ave/día'),
    water_ml: range(255, 260, '255 – 260 ml/ave/día'),
    temperature_c: range(18, 24, '18°C – 24°C'),
    humidity_pct: range(50, 65, '50% – 65%'),
    light_hours: range(16, 16, '16 horas'),
    weight_g: range(1850, 1950, '1,850 – 1,950 g'),
    laying_pct: range(92, 96, '92% – 96%'),
    vaccines: ['refuerzo Newcastle + Bronquitis (si toca cada 8–12 semanas según plan)'],
    tasks:
      'Sostener el pico de postura con alimento y agua constantes, recolectar huevos limpios, revisar calidad de cáscara.',
  },
  {
    stage: 'Producción sostenida',
    feed_g: range(115, 118, '115 – 118 g/ave/día'),
    water_ml: range(250, 260, '250 – 260 ml/ave/día'),
    temperature_c: range(18, 24, '18°C – 24°C'),
    humidity_pct: range(50, 65, '50% – 65%'),
    light_hours: range(16, 16, '16 horas'),
    weight_g: range(1860, 1960, '1,860 – 1,960 g'),
    laying_pct: range(84, 91, '84% – 91% (descenso gradual normal de ~0.3%–0.5% por semana)'),
    vaccines: ['refuerzo Newcastle + Bronquitis (si toca cada 8–12 semanas según plan)'],
    tasks:
      'Vigilar tamaño de huevo y resistencia de cáscara, ajustar calcio/vitamina D si hay huevos de cáscara débil, mantener limpieza de bebederos.',
  },
  {
    stage: 'Producción avanzada / Cierre de ciclo',
    feed_g: range(114, 117, '114 – 117 g/ave/día'),
    water_ml: range(250, 255, '250 – 255 ml/ave/día'),
    temperature_c: range(18, 24, '18°C – 24°C'),
    humidity_pct: range(50, 65, '50% – 65%'),
    light_hours: range(16, 16, '16 horas'),
    weight_g: range(1870, 1980, '1,870 – 1,980 g'),
    laying_pct: range(83, 83, 'Semana 56: ~83% | Semana 65: ~78% | Semana 75: ~72% | Semana 80: ~68% – 73%'),
    vaccines: ['refuerzo Newcastle + Bronquitis (si toca cada 8–12 semanas según plan)'],
    tasks:
      'Evaluar rentabilidad y descarte progresivo de aves improductivas, vigilar cáscara y calidad interna del huevo, planificar salida del lote y limpieza del galpón.',
  },
];

const broilerWeeks: readonly FlockReference[] = [
  {
    stage: 'Cría / Pre-iniciador',
    feed_g: range(23, 25, '160 – 175 g acumulados en la semana (~23 – 25 g/ave/día promedio)'),
    water_ml: range(35, 50, '35 – 50 ml/ave/día (1.8 – 2.0 L por cada kg de alimento)'),
    temperature_c: range(30, 34, '32°C – 34°C (Días 1–3) / 30°C – 32°C (Días 4–7)'),
    humidity_pct: range(60, 70, '60% – 70%'),
    light_hours: range(23, 23, '23 horas de luz + 1 hora de oscuridad'),
    weight_g: range(185, 205, '185 – 205 g'),
    weeklyFeed: '160 – 175 g acumulados en la semana',
    vaccines: ['Newcastle + Bronquitis (días 5–7)'],
    tasks:
      'Verificar llenado de buche a las 8 y 24 horas (meta >95%), mantener fuente de calor sin corrientes de aire, ofrecer agua fresca limpia y ampliar cerco de cría según avance.',
  },
  {
    stage: 'Iniciador',
    feed_g: range(55, 58, '380 – 410 g en la semana (~540 – 580 g acumulados; ~55 – 58 g/ave/día)'),
    water_ml: range(100, 115, '100 – 115 ml/ave/día (1.8 – 2.0 L por cada kg de alimento)'),
    temperature_c: range(28, 30, '28°C – 30°C'),
    humidity_pct: range(50, 65, '50% – 65%'),
    light_hours: range(18, 20, '18 – 20 horas de luz + 4 – 6 horas de oscuridad'),
    weight_g: range(480, 520, '480 – 520 g'),
    weeklyFeed: '380 – 410 g en la semana',
    vaccines: ['Gumboro (1ra dosis, días 10–12)'],
    tasks:
      'Transición gradual a alimento iniciador, ajustar altura de comederos y bebederos al dorso del ave, pesar muestra del lote y revisar cama seca.',
  },
  {
    stage: 'Iniciador / Crecimiento',
    feed_g: range(94, 100, '660 – 700 g en la semana (~1,200 – 1,280 g acumulados; ~94 – 100 g/ave/día)'),
    water_ml: range(170, 200, '170 – 200 ml/ave/día (1.8 – 2.0 L por cada kg de alimento)'),
    temperature_c: range(25, 27, '25°C – 27°C'),
    humidity_pct: range(50, 65, '50% – 65%'),
    light_hours: range(18, 20, '18 – 20 horas de luz + 4 – 6 horas de oscuridad'),
    weight_g: range(940, 1000, '940 – 1,000 g'),
    weeklyFeed: '660 – 700 g en la semana',
    vaccines: ['Gumboro refuerzo (días 16–18)', 'Newcastle refuerzo (días 18–21, según plan/zona)'],
    tasks:
      'Pesar muestra del lote (1%–2%), voltear o retirar cama húmeda para evitar amoníaco, limpiar bebederos y vigilar signos respiratorios o digestivos.',
  },
  {
    stage: 'Engorde / Crecimiento',
    feed_g: range(135, 143, '950 – 1,000 g en la semana (~2,150 – 2,250 g acumulados; ~135 – 143 g/ave/día)'),
    water_ml: range(240, 285, '240 – 285 ml/ave/día (aumentar si hay calor)'),
    temperature_c: range(22, 24, '22°C – 24°C'),
    humidity_pct: range(50, 65, '50% – 65%'),
    light_hours: range(18, 20, '18 – 20 horas de luz + 4 – 6 horas de oscuridad'),
    weight_g: range(1520, 1620, '1,520 – 1,620 g'),
    weeklyFeed: '950 – 1,000 g en la semana',
    vaccines: [],
    tasks:
      'Pasar a alimento de engorde/crecimiento, asegurar buena ventilación para evitar golpes de calor o ascitis, pesar muestra y revisar patas y movilidad.',
  },
  {
    stage: 'Engorde / Pre-finalización',
    feed_g: range(164, 171, '1,150 – 1,200 g en la semana (~3,300 – 3,450 g acumulados; ~164 – 171 g/ave/día)'),
    water_ml: range(300, 340, '300 – 340 ml/ave/día'),
    temperature_c: range(18, 22, '18°C – 22°C'),
    humidity_pct: range(50, 65, '50% – 65%'),
    light_hours: range(18, 20, '18 – 20 horas de luz'),
    weight_g: range(2200, 2320, '2,200 – 2,320 g'),
    weeklyFeed: '1,150 – 1,200 g en la semana',
    vaccines: [],
    tasks:
      'Pesar muestra del lote, mantener cama seca y ventilación constante, vigilar aves con bajo peso o problemas de patas y planificar venta/salida.',
  },
  {
    stage: 'Finalizador / Salida a mercado',
    feed_g: range(185, 193, '1,300 – 1,350 g en la semana (~4,600 – 4,800 g acumulados; ~185 – 193 g/ave/día)'),
    water_ml: range(330, 385, '330 – 385 ml/ave/día'),
    temperature_c: range(18, 22, '18°C – 22°C'),
    humidity_pct: range(50, 65, '50% – 65%'),
    light_hours: range(22, 23, '22 – 23 horas de luz (últimos días previo a captura/salida)'),
    weight_g: range(2900, 3050, '2,900 – 3,050 g'),
    weeklyFeed: '1,300 – 1,350 g en la semana',
    vaccines: [],
    tasks:
      'Usar alimento finalizador/retiro, respetar tiempos de retiro de medicamentos si aplicaron, pesar muestra para calcular ganancia y conversión alimenticia y coordinar logística de venta.',
  },
  {
    stage: 'Finalización extendida / Cierre de lote',
    feed_g: range(193, 207, '~1,350 – 1,450 g adicionales en la semana (~193 – 207 g/ave/día)'),
    water_ml: range(350, 410, '350 – 410 ml/ave/día'),
    temperature_c: range(18, 22, '18°C – 22°C'),
    humidity_pct: range(50, 65, '50% – 65%'),
    light_hours: range(22, 23, '22 – 23 horas de luz'),
    weight_g: range(3450, 3650, '3,450 – 3,650 g'),
    weeklyFeed: '~1,350 – 1,450 g adicionales en la semana',
    optional: true,
    vaccines: [],
    tasks:
      'Evaluar peso vs. costo de alimento extra para confirmar rentabilidad de extender, mantener cama y ventilación óptimas y registrar cierre del lote.',
  },
];

function advancedLaying(week: number, original: IdealRange): IdealRange {
  const [start, end, low, high, base] =
    week <= 65 ? [56, 65, 78, 78, 83] : week <= 75 ? [65, 75, 72, 72, 78] : [75, 80, 68, 73, 72];
  const progress = (week - start) / (end - start);
  return range(base + (low - base) * progress, base + (high - base) * progress, original.text);
}

export const FLOCK_REFERENCE: Readonly<Record<FlockKind, readonly FlockReference[]>> = {
  layers: Array.from({ length: 80 }, (_, index) => {
    if (index < 24) return layerBlocks[index];
    if (index < 35) return layerBlocks[24];
    if (index < 55) return layerBlocks[25];
    const advanced = layerBlocks[26];
    return { ...advanced, laying_pct: advancedLaying(index + 1, advanced.laying_pct!) };
  }),
  broilers: broilerWeeks,
};
