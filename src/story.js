// Epic 30-Chapter / 6-Act Open-World Campaign ("Crónica de las Cien Almas")
// Biomes: 'base' (0,0), 'meadow' (-48, 8), 'coast' (48, -6), 'observatory' (0, -54), 'crater' (0, 52)
export const STORY_CHAPTERS = [
  // ================= ACTO I: EL DESPERTAR DE LUMINA (Cap. 1–5) =================
  {
    id: 1,
    act: 'Acto I · Despertar de Lumina',
    difficulty: 'Intro',
    title: 'Chispa en el Campamento',
    summary: 'Despiertas en el corazón de Lumina con 3 LumiEsferas y tu primera compañera. Reúne materiales, prueba el combate elemental y logra tu primera captura salvaje.',
    dialogue: 'El continente entero está conectado. Extraigamos cristales de la Base y atrapemos nuestra primera aliada en la Pradera Oeste.',
    rewardLumis: 120,
    rewardXp: 80,
    steps: [
      { id: 'c1-gather', type: 'gather_nodes', targetCount: 3, zone: 'base', label: 'Extrae 3 nodos de Cristales, Madera o Bayas (E)' },
      { id: 'c1-coins', type: 'collect_coins', targetCount: 4, zone: 'base', label: 'Recoge 4 orbes de Lumis en los caminos' },
      { id: 'c1-defeat', type: 'defeat_wild', targetCount: 2, zone: 'meadow', label: 'Derrota a 2 ElemGirls salvajes en combate (F o Click)' },
      { id: 'c1-capture', type: 'capture_wild', targetCount: 1, zone: 'meadow', label: 'Debilita y captura 1 ElemGirl con LumiEsfera (C)' }
    ]
  },
  {
    id: 2,
    act: 'Acto I · Despertar de Lumina',
    difficulty: 'Normal',
    title: 'Cimientos de la Base',
    summary: 'Al estilo de las grandes expediciones, automatiza tu Base asignando trabajadoras y forja tus propias LumiEsferas para no quedarte sin munición.',
    dialogue: 'Cada compañera que trabaja en la Base produce recursos y Lumis mientras exploramos el mundo.',
    rewardLumis: 170,
    rewardXp: 110,
    steps: [
      { id: 'c2-assign', type: 'assign_base', targetCount: 1, zone: 'base', label: 'Asigna 1 compañera a trabajar en tu Base' },
      { id: 'c2-craft', type: 'craft_item', targetCount: 2, zone: 'base', label: 'Fabrica 2 lotes de Esferas o Pociones en la Forja' },
      { id: 'c2-meadow', type: 'visit_zone', zone: 'meadow', label: 'Cruza hacia la Pradera Oeste' },
      { id: 'c2-beacon', type: 'beacon', beaconId: 'beacon-c2', pos: [-48, 8], zone: 'meadow', label: 'Activa la Torre de la Pradera Oeste' }
    ]
  },
  {
    id: 3,
    act: 'Acto I · Despertar de Lumina',
    difficulty: 'Normal',
    title: 'Estrategia Elemental',
    summary: 'Cada ElemGirl domina un elemento (Cosmos, Naturaleza, Magia, Tecnología, Criatura o Arte). Cambia de compañera con 1-3 para golpear puntos débiles.',
    dialogue: '¡Mira el indicador de eficacia sobre el enemigo! Un golpe Súper Eficaz x1.5 cambia cualquier duelo.',
    rewardLumis: 220,
    rewardXp: 140,
    steps: [
      { id: 'c3-own', type: 'own_count', targetCount: 3, zone: 'meadow', label: 'Forma un equipo completo de 3 ElemGirls' },
      { id: 'c3-eff', type: 'effective_hits', targetCount: 4, zone: 'meadow', label: 'Asesta 4 golpes Súper Eficaces (x1.5)' },
      { id: 'c3-special', type: 'use_special', targetCount: 3, zone: 'meadow', label: 'Desata 3 Novas Especiales (R)' },
      { id: 'c3-capture', type: 'capture_wild', targetCount: 2, zone: 'meadow', label: 'Captura 2 ElemGirls salvajes' },
      { id: 'c3-level', type: 'pet_level', targetLevel: 3, zone: 'meadow', label: 'Sube a Nivel 3 a tu compañera activa' }
    ]
  },
  {
    id: 4,
    act: 'Acto I · Despertar de Lumina',
    difficulty: 'Moderado',
    title: 'La Guardiana del Arroyo',
    summary: 'Una Jefa Alfa custodia los puentes de la Pradera Oeste. Esquiva sus ráfagas con Dash (Q) y véncela o captúrala con una LumiEsfera.',
    dialogue: 'Las Jefas Alfa tienen corona carmesí y atacan con furia. ¡Usa tu Dash invulnerable en el momento exacto!',
    rewardLumis: 280,
    rewardXp: 170,
    steps: [
      { id: 'c4-dash', type: 'use_dash', targetCount: 8, zone: 'meadow', label: 'Ejecuta 8 esquives Dash (Q)' },
      { id: 'c4-gather', type: 'gather_nodes', targetCount: 5, zone: 'meadow', label: 'Recolecta 5 nodos de recursos en el campo' },
      { id: 'c4-defeat', type: 'defeat_wild', targetCount: 4, zone: 'meadow', label: 'Derrota a 4 salvajes en la Pradera' },
      { id: 'c4-alpha', type: 'clear_alpha', targetCount: 1, zone: 'meadow', label: 'Vence o captura a 1 Jefa Alfa' },
      { id: 'c4-photo', type: 'take_photo', zone: 'meadow', label: 'Captura una postal 3D (P) de la victoria' }
    ]
  },
  {
    id: 5,
    act: 'Acto I · Despertar de Lumina',
    difficulty: 'Moderado',
    title: 'Expansión del Santuario',
    summary: 'Antes de cruzar hacia el Este, fortalece tu equipo en el Taller y pon a trabajar dos estaciones simultáneas en la Base.',
    dialogue: 'Con dos estaciones produciendo y las primeras mejoras instaladas, estaremos listas para la Costa Estelar.',
    rewardLumis: 340,
    rewardXp: 210,
    steps: [
      { id: 'c5-assign', type: 'assign_base', targetCount: 2, zone: 'base', label: 'Asigna 2 trabajadoras activas en la Base' },
      { id: 'c5-up', type: 'upgrade_level', targetTotal: 2, zone: 'base', label: 'Instala 2 mejoras de Exploradora en el Taller' },
      { id: 'c5-craft', type: 'craft_item', targetCount: 3, zone: 'base', label: 'Fabrica 3 lotes de equipo en la Forja' },
      { id: 'c5-own', type: 'own_count', targetCount: 6, zone: 'base', label: 'Alcanza 6 ElemGirls en tu ElemDex' },
      { id: 'c5-coins', type: 'collect_coins', targetCount: 10, zone: 'meadow', label: 'Recoge 10 orbes de Lumis' },
      { id: 'c5-beacon', type: 'beacon', beaconId: 'beacon-c5', pos: [0, -10], zone: 'base', label: 'Sincroniza el Núcleo Central de la Base' }
    ]
  },

  // ================= ACTO II: MAREAS DE LA COSTA ESTELAR (Cap. 6–10) =================
  {
    id: 6,
    act: 'Acto II · Mareas de la Costa',
    difficulty: 'Desafiante',
    title: 'Sendero al Muelle Este',
    summary: 'Viaja al Este rumbo a la Costa Estelar. Nuevas criaturas marinas y artistas patrullan el Café Estelar y el gran muelle de madera.',
    dialogue: '¡Siente la brisa del océano! Aquí las criaturas tienen niveles más altos y recompensas más jugosas.',
    rewardLumis: 400,
    rewardXp: 250,
    steps: [
      { id: 'c6-visit', type: 'visit_zone', zone: 'coast', label: 'Explora la Costa Estelar en el Este' },
      { id: 'c6-beacon', type: 'beacon', beaconId: 'beacon-c6', pos: [48, -6], zone: 'coast', label: 'Sintoniza la Torre del Muelle Estelar' },
      { id: 'c6-gather', type: 'gather_nodes', targetCount: 6, zone: 'coast', label: 'Recolecta 6 Cristales o Bayas en la Costa' },
      { id: 'c6-defeat', type: 'defeat_wild', targetCount: 5, zone: 'coast', label: 'Derrota a 5 ElemGirls salvajes en la Costa' },
      { id: 'c6-capture', type: 'capture_wild', targetCount: 3, zone: 'coast', label: 'Captura 3 criaturas de la Costa' },
      { id: 'c6-rare', type: 'collect_rare', targetCount: 2, zone: 'coast', label: 'Recoge 2 orbes raros cian' }
    ]
  },
  {
    id: 7,
    act: 'Acto II · Mareas de la Costa',
    difficulty: 'Desafiante',
    title: 'Ingeniería de Súper Esferas',
    summary: 'Las especies de la Costa resisten las esferas básicas. Consigue Esencia Elemental y fabrica Súper Esferas para elevar tus probabilidades.',
    dialogue: 'Las Súper Esferas multiplican x1.75 la captura. ¡Son indispensables para especies Raras!',
    rewardLumis: 470,
    rewardXp: 290,
    steps: [
      { id: 'c7-assign', type: 'assign_base', targetCount: 3, zone: 'base', label: 'Pon a trabajar las 3 estaciones de tu Base' },
      { id: 'c7-craft', type: 'craft_item', targetCount: 4, zone: 'base', label: 'Fabrica 4 lotes en la Forja (incluyendo Súper Esferas)' },
      { id: 'c7-level', type: 'pet_level', targetLevel: 4, zone: 'coast', label: 'Sube a Nivel 4 a tu compañera activa' },
      { id: 'c7-eff', type: 'effective_hits', targetCount: 8, zone: 'coast', label: 'Asesta 8 golpes Súper Eficaces (x1.5)' },
      { id: 'c7-own', type: 'own_count', targetCount: 10, zone: 'coast', label: 'Reúne 10 ElemGirls en tu ElemDex' },
      { id: 'c7-dodge', type: 'perfect_dodge', targetCount: 2, zone: 'coast', label: 'Realiza 2 Esquives Perfectos atravesando ataques (Q)' }
    ]
  },
  {
    id: 8,
    act: 'Acto II · Mareas de la Costa',
    difficulty: 'Difícil',
    title: 'Sirena del Muelle Nocturno',
    summary: 'En la punta del muelle aparece la Jefa Alfa de la Costa. Combina golpes eficaces, Novas Especiales y esquives para vencerla.',
    dialogue: 'Ten cuidado con sus ondas expansivas en el muelle. ¡Lanza tu Nova Especial cuando esté cerca!',
    rewardLumis: 550,
    rewardXp: 340,
    steps: [
      { id: 'c8-special', type: 'use_special', targetCount: 5, zone: 'coast', label: 'Lanza 5 Novas Especiales (R)' },
      { id: 'c8-combo', type: 'combo', targetCombo: 3, zone: 'coast', label: 'Alcanza un Combo x3 recogiendo Lumis' },
      { id: 'c8-coins', type: 'collect_coins', targetCount: 14, zone: 'coast', label: 'Recoge 14 orbes de Lumis' },
      { id: 'c8-defeat', type: 'defeat_wild', targetCount: 6, zone: 'coast', label: 'Derrota 6 criaturas salvajes' },
      { id: 'c8-alpha', type: 'clear_alpha', targetCount: 1, zone: 'coast', label: 'Vence o captura a la Jefa Alfa de la Costa' },
      { id: 'c8-capture', type: 'capture_wild', targetCount: 3, zone: 'coast', label: 'Captura 3 criaturas salvajes' },
      { id: 'c8-photo', type: 'take_photo', zone: 'coast', label: 'Captura una postal 3D (P) junto al mar' }
    ]
  },
  {
    id: 9,
    act: 'Acto II · Mareas de la Costa',
    difficulty: 'Difícil',
    title: 'Alianza de las Doce',
    summary: 'Tu escuadrón crece rápidamente. Equipa mejoras de nivel 4 y recorre los senderos entre Pradera y Costa buscando balizas ocultas.',
    dialogue: 'Cuantas más ElemGirls registremos, más versátil será nuestro equipo de 3.',
    rewardLumis: 630,
    rewardXp: 380,
    steps: [
      { id: 'c9-own', type: 'own_count', targetCount: 14, zone: 'base', label: 'Reúne 14 ElemGirls en tu colección' },
      { id: 'c9-up', type: 'upgrade_level', targetTotal: 4, zone: 'base', label: 'Alcanza 4 niveles acumulados en el Taller' },
      { id: 'c9-gather', type: 'gather_nodes', targetCount: 8, zone: 'meadow', label: 'Recolecta 8 nodos de recursos (E)' },
      { id: 'c9-dash', type: 'use_dash', targetCount: 14, zone: 'coast', label: 'Ejecuta 14 impulsos Dash (Q)' },
      { id: 'c9-alpha', type: 'clear_alpha', targetCount: 2, zone: 'meadow', label: 'Vence o captura 2 Jefas Alfa' },
      { id: 'c9-beacon1', type: 'beacon', beaconId: 'beacon-c9a', pos: [-34, -22], zone: 'meadow', label: 'Activa la Baliza del Valle Noroeste' },
      { id: 'c9-beacon2', type: 'beacon', beaconId: 'beacon-c9b', pos: [34, 24], zone: 'coast', label: 'Activa la Baliza del Cabo Sureste' }
    ]
  },
  {
    id: 10,
    act: 'Acto II · Mareas de la Costa',
    difficulty: 'Avanzado',
    title: 'Prueba del Doble Horizonte',
    summary: 'Cierra el Acto II demostrando dominio total en las llanuras y costas antes de ascender a las montañas del Norte.',
    dialogue: 'Arriba, en el Observatorio Norte, las estrellas guardan secretos antiguos. ¡Vamos por ello!',
    rewardLumis: 740,
    rewardXp: 440,
    steps: [
      { id: 'c10-level', type: 'pet_level', targetLevel: 5, zone: 'base', label: 'Sube a Nivel 5 a tu compañera activa' },
      { id: 'c10-own', type: 'own_count', targetCount: 18, zone: 'base', label: 'Reúne 18 ElemGirls en tu ElemDex' },
      { id: 'c10-eff', type: 'effective_hits', targetCount: 12, zone: 'coast', label: 'Asesta 12 golpes Súper Eficaces (x1.5)' },
      { id: 'c10-defeat', type: 'defeat_wild', targetCount: 8, zone: 'coast', label: 'Vence 8 criaturas salvajes' },
      { id: 'c10-capture', type: 'capture_wild', targetCount: 4, zone: 'meadow', label: 'Captura 4 criaturas salvajes' },
      { id: 'c10-rare', type: 'collect_rare', targetCount: 4, zone: 'coast', label: 'Recoge 4 orbes raros cian' },
      { id: 'c10-alpha', type: 'clear_alpha', targetCount: 2, zone: 'coast', label: 'Vence o captura 2 Jefas Alfa' },
      { id: 'c10-beacon', type: 'beacon', beaconId: 'beacon-c10', pos: [56, -6], zone: 'coast', label: 'Enciende el Faro del Fin del Muelle' }
    ]
  },

  // ================= ACTO III: CIUDADELA ASTRAL DEL NORTE (Cap. 11–15) =================
  {
    id: 11,
    act: 'Acto III · Ciudadela Astral',
    difficulty: 'Avanzado',
    title: 'Escalada al Observatorio Norte',
    summary: 'Sube por las rampas del Norte hasta la Ciudadela de Mármol. Especies Cosmos y Magia de nivel 6 a 11 patrullan bajo los domos estelares.',
    dialogue: 'El cielo cambia al subir a la meseta astral. ¡Prepárate para combates intensos!',
    rewardLumis: 850,
    rewardXp: 500,
    steps: [
      { id: 'c11-visit', type: 'visit_zone', zone: 'observatory', label: 'Asciende al Observatorio Norte' },
      { id: 'c11-beacon', type: 'beacon', beaconId: 'beacon-c11', pos: [0, -54], zone: 'observatory', label: 'Sintoniza la Torre del Observatorio' },
      { id: 'c11-gather', type: 'gather_nodes', targetCount: 8, zone: 'observatory', label: 'Condensa 8 nodos de Cristal y Esencia' },
      { id: 'c11-coins', type: 'collect_coins', targetCount: 18, zone: 'observatory', label: 'Recoge 18 orbes de Lumis' },
      { id: 'c11-defeat', type: 'defeat_wild', targetCount: 8, zone: 'observatory', label: 'Derrota 8 guardianas del Observatorio' },
      { id: 'c11-capture', type: 'capture_wild', targetCount: 4, zone: 'observatory', label: 'Captura 4 ElemGirls Astrales' },
      { id: 'c11-dodge', type: 'perfect_dodge', targetCount: 3, zone: 'observatory', label: 'Logra 3 Esquives Perfectos (Q)' }
    ]
  },
  {
    id: 12,
    act: 'Acto III · Ciudadela Astral',
    difficulty: 'Veterano',
    title: 'Secretos de la Esfera Armilar',
    summary: 'La Jefa Alfa Astral protege el gran telescopio central. Lleva equipo tipo Magia o Criatura bien entrenado para dominarla.',
    dialogue: 'Recuerda: Magia vence a Cosmos x1.5. ¡Ajusta tu equipo con las teclas 1, 2 y 3!',
    rewardLumis: 980,
    rewardXp: 560,
    steps: [
      { id: 'c12-level', type: 'pet_level', targetLevel: 6, zone: 'observatory', label: 'Sube a Nivel 6 a tu compañera activa' },
      { id: 'c12-up', type: 'upgrade_level', targetTotal: 6, zone: 'base', label: 'Alcanza 6 niveles de mejoras en el Taller' },
      { id: 'c12-craft', type: 'craft_item', targetCount: 5, zone: 'base', label: 'Fabrica 5 lotes en tu Base' },
      { id: 'c12-special', type: 'use_special', targetCount: 7, zone: 'observatory', label: 'Lanza 7 Novas Especiales (R)' },
      { id: 'c12-eff', type: 'effective_hits', targetCount: 14, zone: 'observatory', label: 'Asesta 14 golpes Súper Eficaces (x1.5)' },
      { id: 'c12-alpha', type: 'clear_alpha', targetCount: 2, zone: 'observatory', label: 'Vence o captura 2 Jefas Alfa' },
      { id: 'c12-own', type: 'own_count', targetCount: 24, zone: 'observatory', label: 'Reúne 24 ElemGirls en tu ElemDex' },
      { id: 'c12-photo', type: 'take_photo', zone: 'observatory', label: 'Captura una postal 3D (P) bajo los domos' }
    ]
  },
  {
    id: 13,
    act: 'Acto III · Ciudadela Astral',
    difficulty: 'Veterano',
    title: 'Sinfonía de Ultra Esferas',
    summary: 'Es momento de forjar tus primeras Ultra Esferas doradas usando Esencia Astral y atrapar especies raras de nivel elevado.',
    dialogue: 'Con Ultra Esferas incluso las Jefas Alfa más feroces tienen altísima probabilidad de unirse a nosotros.',
    rewardLumis: 1120,
    rewardXp: 640,
    steps: [
      { id: 'c13-gather', type: 'gather_nodes', targetCount: 10, zone: 'observatory', label: 'Recolecta 10 nodos de Esencia y Cristal' },
      { id: 'c13-craft', type: 'craft_item', targetCount: 6, zone: 'base', label: 'Fabrica 6 lotes en tu Forja (¡prueba Ultra Esfera!)' },
      { id: 'c13-combo', type: 'combo', targetCombo: 4, zone: 'observatory', label: 'Consigue un Combo x4' },
      { id: 'c13-rare', type: 'collect_rare', targetCount: 6, zone: 'observatory', label: 'Recoge 6 orbes raros cian' },
      { id: 'c13-defeat', type: 'defeat_wild', targetCount: 10, zone: 'observatory', label: 'Derrota 10 criaturas salvajes' },
      { id: 'c13-capture', type: 'capture_wild', targetCount: 5, zone: 'observatory', label: 'Captura 5 criaturas salvajes' },
      { id: 'c13-beacon1', type: 'beacon', beaconId: 'beacon-c13a', pos: [26, -38], zone: 'observatory', label: 'Activa la Baliza Astral Noreste' },
      { id: 'c13-beacon2', type: 'beacon', beaconId: 'beacon-c13b', pos: [-26, -38], zone: 'observatory', label: 'Activa la Baliza Astral Noroeste' }
    ]
  },
  {
    id: 14,
    act: 'Acto III · Ciudadela Astral',
    difficulty: 'Experto',
    title: 'Consejo de las Treinta',
    summary: 'Treinta ElemGirls responden a tu llamado. Lidera una cacería coordinada entre la Costa Estelar y el Observatorio Norte.',
    dialogue: 'Ya somos un verdadero gremio. Nuestras tres estaciones trabajan sin descanso mientras cazamos.',
    rewardLumis: 1280,
    rewardXp: 720,
    steps: [
      { id: 'c14-own', type: 'own_count', targetCount: 30, zone: 'base', label: 'Reúne 30 ElemGirls en tu ElemDex' },
      { id: 'c14-level', type: 'pet_level', targetLevel: 7, zone: 'observatory', label: 'Alcanza el Nivel 7 con tu compañera' },
      { id: 'c14-dash', type: 'use_dash', targetCount: 18, zone: 'observatory', label: 'Ejecuta 18 impulsos Dash (Q)' },
      { id: 'c14-defeat', type: 'defeat_wild', targetCount: 12, zone: 'coast', label: 'Derrota 12 criaturas salvajes' },
      { id: 'c14-capture', type: 'capture_wild', targetCount: 6, zone: 'observatory', label: 'Captura 6 criaturas salvajes' },
      { id: 'c14-alpha', type: 'clear_alpha', targetCount: 3, zone: 'observatory', label: 'Vence o captura 3 Jefas Alfa' },
      { id: 'c14-coins', type: 'collect_coins', targetCount: 24, zone: 'observatory', label: 'Recoge 24 orbes de Lumis' },
      { id: 'c14-beacon', type: 'beacon', beaconId: 'beacon-c14', pos: [0, -64], zone: 'observatory', label: 'Enciende el Cénit Astral del Norte' }
    ]
  },
  {
    id: 15,
    act: 'Acto III · Ciudadela Astral',
    difficulty: 'Experto',
    title: 'Sello de la Primera Mitad',
    summary: 'Completa el tercer Acto purificando los tres biomas exteriores y alcanzando mejoras de Exploradora de rango alto.',
    dialogue: 'El Sur guarda un cráter energético antiguo. ¡Crucemos la mitad de la gran odisea!',
    rewardLumis: 1450,
    rewardXp: 820,
    steps: [
      { id: 'c15-up', type: 'upgrade_level', targetTotal: 8, zone: 'base', label: 'Alcanza 8 niveles de mejoras en el Taller' },
      { id: 'c15-own', type: 'own_count', targetCount: 36, zone: 'base', label: 'Reúne 36 ElemGirls distintas' },
      { id: 'c15-eff', type: 'effective_hits', targetCount: 18, zone: 'observatory', label: 'Asesta 18 golpes Súper Eficaces (x1.5)' },
      { id: 'c15-special', type: 'use_special', targetCount: 10, zone: 'observatory', label: 'Lanza 10 Novas Especiales (R)' },
      { id: 'c15-dodge', type: 'perfect_dodge', targetCount: 4, zone: 'observatory', label: 'Logra 4 Esquives Perfectos (Q)' },
      { id: 'c15-defeat', type: 'defeat_wild', targetCount: 14, zone: 'observatory', label: 'Vence 14 criaturas salvajes' },
      { id: 'c15-capture', type: 'capture_wild', targetCount: 6, zone: 'observatory', label: 'Captura 6 criaturas salvajes' },
      { id: 'c15-alpha', type: 'clear_alpha', targetCount: 3, zone: 'observatory', label: 'Vence o captura 3 Jefas Alfa' },
      { id: 'c15-beacon', type: 'beacon', beaconId: 'beacon-c15', pos: [-56, -12], zone: 'meadow', label: 'Sella el Altar Occidental' }
    ]
  },

  // ================= ACTO IV: ABISMO DEL CRÁTER SUR (Cap. 16–20) =================
  {
    id: 16,
    act: 'Acto IV · Abismo del Cráter',
    difficulty: 'Experto',
    title: 'Descenso al Cráter Sur',
    summary: 'Adéntrate en el cañón cristalino del Sur. Especies Tecnología y Legendarias de nivel 9 a 15 custodian los cristales violeta.',
    dialogue: 'La energía aquí es brutal. ¡Mantén Pociones Vitales listas con la tecla V!',
    rewardLumis: 1650,
    rewardXp: 920,
    steps: [
      { id: 'c16-visit', type: 'visit_zone', zone: 'crater', label: 'Desciende al Cráter Sur' },
      { id: 'c16-beacon', type: 'beacon', beaconId: 'beacon-c16', pos: [0, 52], zone: 'crater', label: 'Activa la Torre del Cráter Sur' },
      { id: 'c16-gather', type: 'gather_nodes', targetCount: 12, zone: 'crater', label: 'Extrae 12 Cristales y Esencias del Cráter' },
      { id: 'c16-coins', type: 'collect_coins', targetCount: 25, zone: 'crater', label: 'Recoge 25 orbes de Lumis' },
      { id: 'c16-defeat', type: 'defeat_wild', targetCount: 12, zone: 'crater', label: 'Derrota 12 criaturas salvajes en el Cráter' },
      { id: 'c16-capture', type: 'capture_wild', targetCount: 6, zone: 'crater', label: 'Captura 6 ElemGirls del Cráter' },
      { id: 'c16-alpha', type: 'clear_alpha', targetCount: 2, zone: 'crater', label: 'Vence o captura 2 Jefas Alfa en el Cráter' }
    ]
  },
  {
    id: 17,
    act: 'Acto IV · Abismo del Cráter',
    difficulty: 'Maestro',
    title: 'Arsenal al Límite',
    summary: 'Maximiza las 4 tecnologías de Exploradora (12/12) y lleva a tu compañera principal hasta el Nivel 8.',
    dialogue: 'Con el arsenal al máximo (12/12) nuestra velocidad, captura y daño alcanzarán niveles épicos.',
    rewardLumis: 1900,
    rewardXp: 1050,
    steps: [
      { id: 'c17-up', type: 'upgrade_level', targetTotal: 10, zone: 'base', label: 'Alcanza 10 niveles de mejoras en el Taller' },
      { id: 'c17-level', type: 'pet_level', targetLevel: 8, zone: 'crater', label: 'Sube a Nivel 8 a tu compañera activa' },
      { id: 'c17-craft', type: 'craft_item', targetCount: 7, zone: 'base', label: 'Fabrica 7 lotes en la Forja' },
      { id: 'c17-own', type: 'own_count', targetCount: 44, zone: 'crater', label: 'Reúne 44 ElemGirls en tu ElemDex' },
      { id: 'c17-rare', type: 'collect_rare', targetCount: 8, zone: 'crater', label: 'Recoge 8 orbes raros cian' },
      { id: 'c17-eff', type: 'effective_hits', targetCount: 22, zone: 'crater', label: 'Asesta 22 golpes Súper Eficaces (x1.5)' },
      { id: 'c17-defeat', type: 'defeat_wild', targetCount: 14, zone: 'crater', label: 'Vence 14 criaturas salvajes' },
      { id: 'c17-photo', type: 'take_photo', zone: 'crater', label: 'Captura una postal 3D (P) en la arena del Cráter' }
    ]
  },
  {
    id: 18,
    act: 'Acto IV · Abismo del Cráter',
    difficulty: 'Maestro',
    title: 'Furia de la Emperatriz Alfa',
    summary: 'La Jefa Alfa de nivel 15 del Cráter Sur desata tormentas de energía. Usa Esquives Perfectos y Novas Especiales para doblegarla.',
    dialogue: '¡Cuidado con los círculos rojos de choque! Esquiva con Q y contragolpea con R.',
    rewardLumis: 2150,
    rewardXp: 1180,
    steps: [
      { id: 'c18-dodge', type: 'perfect_dodge', targetCount: 5, zone: 'crater', label: 'Ejecuta 5 Esquives Perfectos (Q)' },
      { id: 'c18-special', type: 'use_special', targetCount: 12, zone: 'crater', label: 'Lanza 12 Novas Especiales (R)' },
      { id: 'c18-dash', type: 'use_dash', targetCount: 24, zone: 'crater', label: 'Ejecuta 24 impulsos Dash (Q)' },
      { id: 'c18-defeat', type: 'defeat_wild', targetCount: 15, zone: 'crater', label: 'Derrota 15 salvajes de élite' },
      { id: 'c18-capture', type: 'capture_wild', targetCount: 7, zone: 'crater', label: 'Captura 7 criaturas del Cráter' },
      { id: 'c18-alpha', type: 'clear_alpha', targetCount: 4, zone: 'crater', label: 'Vence o captura 4 Jefas Alfa' },
      { id: 'c18-beacon', type: 'beacon', beaconId: 'beacon-c18', pos: [0, 63], zone: 'crater', label: 'Activa la Baliza Abisal del Sur' }
    ]
  },
  {
    id: 19,
    act: 'Acto IV · Abismo del Cráter',
    difficulty: 'Maestro',
    title: 'Mitad de la Gran ElemDex',
    summary: 'Supera las 50 ElemGirls registradas y completa las mejoras al 12/12 mientras abasteces tus reservas de Ultra Esferas.',
    dialogue: '¡Más de cincuenta compañeras en nuestro registro! Nada en Lumina podrá detenernos.',
    rewardLumis: 2450,
    rewardXp: 1320,
    steps: [
      { id: 'c19-own', type: 'own_count', targetCount: 52, zone: 'base', label: 'Reúne 52 ElemGirls en tu ElemDex' },
      { id: 'c19-up', type: 'upgrade_level', targetTotal: 12, zone: 'base', label: 'Completa las 12 mejoras del Taller (12/12)' },
      { id: 'c19-level', type: 'pet_level', targetLevel: 9, zone: 'crater', label: 'Sube a Nivel 9 a tu compañera activa' },
      { id: 'c19-gather', type: 'gather_nodes', targetCount: 14, zone: 'crater', label: 'Recolecta 14 nodos de recursos' },
      { id: 'c19-craft', type: 'craft_item', targetCount: 8, zone: 'base', label: 'Fabrica 8 lotes de Esferas o Pociones' },
      { id: 'c19-combo', type: 'combo', targetCombo: 4, zone: 'crater', label: 'Logra un Combo x4 en recolección' },
      { id: 'c19-coins', type: 'collect_coins', targetCount: 30, zone: 'crater', label: 'Recoge 30 orbes de Lumis' },
      { id: 'c19-capture', type: 'capture_wild', targetCount: 8, zone: 'crater', label: 'Captura 8 ElemGirls salvajes' }
    ]
  },
  {
    id: 20,
    act: 'Acto IV · Abismo del Cráter',
    difficulty: 'Heroico',
    title: 'Eclipse de los Cuatro Puntos',
    summary: 'Un pulso de energía recorre los cuatro biomas exteriores. Sella las cuatro balizas cardinales y vence a una Alfa en cada región.',
    dialogue: '¡Recorrido épico! Sellar las cuatro fronteras abrirá el camino hacia las pruebas Legendarias.',
    rewardLumis: 2800,
    rewardXp: 1500,
    steps: [
      { id: 'c20-own', type: 'own_count', targetCount: 60, zone: 'base', label: 'Reúne 60 ElemGirls en tu ElemDex' },
      { id: 'c20-defeat', type: 'defeat_wild', targetCount: 16, zone: 'crater', label: 'Derrota 16 criaturas salvajes' },
      { id: 'c20-capture', type: 'capture_wild', targetCount: 8, zone: 'observatory', label: 'Captura 8 criaturas salvajes' },
      { id: 'c20-alpha', type: 'clear_alpha', targetCount: 4, zone: 'crater', label: 'Vence o captura 4 Jefas Alfa' },
      { id: 'c20-eff', type: 'effective_hits', targetCount: 25, zone: 'crater', label: 'Asesta 25 golpes Súper Eficaces (x1.5)' },
      { id: 'c20-b1', type: 'beacon', beaconId: 'beacon-c20w', pos: [-52, 24], zone: 'meadow', label: 'Sella el Sello del Bosque Sur' },
      { id: 'c20-b2', type: 'beacon', beaconId: 'beacon-c20e', pos: [52, -24], zone: 'coast', label: 'Sella el Sello del Faro Norte' },
      { id: 'c20-b3', type: 'beacon', beaconId: 'beacon-c20n', pos: [0, -64], zone: 'observatory', label: 'Sella el Sello del Cénit Astral' },
      { id: 'c20-b4', type: 'beacon', beaconId: 'beacon-c20s', pos: [-24, 42], zone: 'crater', label: 'Sella el Sello del Cañón Oeste' }
    ]
  },

  // ================= ACTO V: CONVERGENCIA DE CIEN VÍNCULOS (Cap. 21–25) =================
  {
    id: 21,
    act: 'Acto V · Cien Vínculos',
    difficulty: 'Heroico',
    title: 'Forja de Campeonas',
    summary: 'Alcanza el Nivel 10 con tu compañera principal y lidera un escuadrón veterano para cazar en el Observatorio y el Cráter.',
    dialogue: 'Nivel 10... El vínculo entre exploradora y compañera brilla como una estrella.',
    rewardLumis: 3100,
    rewardXp: 1650,
    steps: [
      { id: 'c21-level', type: 'pet_level', targetLevel: 10, zone: 'base', label: 'Alcanza el Nivel 10 con tu compañera activa' },
      { id: 'c21-own', type: 'own_count', targetCount: 66, zone: 'base', label: 'Reúne 66 ElemGirls en tu ElemDex' },
      { id: 'c21-craft', type: 'craft_item', targetCount: 10, zone: 'base', label: 'Fabrica 10 lotes de equipo en la Base' },
      { id: 'c21-gather', type: 'gather_nodes', targetCount: 16, zone: 'crater', label: 'Recolecta 16 nodos de recursos' },
      { id: 'c21-special', type: 'use_special', targetCount: 14, zone: 'crater', label: 'Lanza 14 Novas Especiales (R)' },
      { id: 'c21-defeat', type: 'defeat_wild', targetCount: 18, zone: 'crater', label: 'Derrota 18 criaturas salvajes' },
      { id: 'c21-capture', type: 'capture_wild', targetCount: 9, zone: 'crater', label: 'Captura 9 criaturas salvajes' },
      { id: 'c21-alpha', type: 'clear_alpha', targetCount: 5, zone: 'crater', label: 'Vence o captura 5 Jefas Alfa' }
    ]
  },
  {
    id: 22,
    act: 'Acto V · Cien Vínculos',
    difficulty: 'Supremo',
    title: 'Danza Entre Proyectiles',
    summary: 'La maestría del movimiento: domina el Esquive Perfecto, las cadenas de golpes eficaces y la caza intensiva de Alfas.',
    dialogue: 'Esquiva, contraataca con ventaja elemental y atrapa antes de que respiren.',
    rewardLumis: 3450,
    rewardXp: 1800,
    steps: [
      { id: 'c22-dodge', type: 'perfect_dodge', targetCount: 6, zone: 'crater', label: 'Ejecuta 6 Esquives Perfectos (Q)' },
      { id: 'c22-dash', type: 'use_dash', targetCount: 28, zone: 'observatory', label: 'Ejecuta 28 impulsos Dash (Q)' },
      { id: 'c22-eff', type: 'effective_hits', targetCount: 28, zone: 'crater', label: 'Asesta 28 golpes Súper Eficaces (x1.5)' },
      { id: 'c22-rare', type: 'collect_rare', targetCount: 10, zone: 'observatory', label: 'Recoge 10 orbes raros cian' },
      { id: 'c22-coins', type: 'collect_coins', targetCount: 36, zone: 'coast', label: 'Recoge 36 orbes de Lumis' },
      { id: 'c22-defeat', type: 'defeat_wild', targetCount: 20, zone: 'crater', label: 'Derrota 20 criaturas salvajes' },
      { id: 'c22-capture', type: 'capture_wild', targetCount: 10, zone: 'observatory', label: 'Captura 10 criaturas salvajes' },
      { id: 'c22-alpha', type: 'clear_alpha', targetCount: 5, zone: 'crater', label: 'Vence o captura 5 Jefas Alfa' },
      { id: 'c22-own', type: 'own_count', targetCount: 72, zone: 'base', label: 'Reúne 72 ElemGirls en tu ElemDex' }
    ]
  },
  {
    id: 23,
    act: 'Acto V · Cien Vínculos',
    difficulty: 'Supremo',
    title: 'Ochenta Estrellas Unidas',
    summary: 'Ochenta por ciento de la enciclopedia viva bajo tu estandarte. Reúne recursos masivos y limpia oleadas en los cuatro confines.',
    dialogue: '¡Casi ochenta almas reunidas! Lumina resuena con nuestro poder.',
    rewardLumis: 3900,
    rewardXp: 2000,
    steps: [
      { id: 'c23-own', type: 'own_count', targetCount: 80, zone: 'base', label: 'Reúne 80 ElemGirls en tu ElemDex' },
      { id: 'c23-level', type: 'pet_level', targetLevel: 11, zone: 'crater', label: 'Sube a Nivel 11 a tu compañera activa' },
      { id: 'c23-gather', type: 'gather_nodes', targetCount: 18, zone: 'meadow', label: 'Recolecta 18 nodos de recursos' },
      { id: 'c23-craft', type: 'craft_item', targetCount: 10, zone: 'base', label: 'Fabrica 10 lotes en la Base' },
      { id: 'c23-special', type: 'use_special', targetCount: 16, zone: 'crater', label: 'Lanza 16 Novas Especiales (R)' },
      { id: 'c23-defeat', type: 'defeat_wild', targetCount: 22, zone: 'crater', label: 'Derrota 22 criaturas salvajes' },
      { id: 'c23-capture', type: 'capture_wild', targetCount: 10, zone: 'crater', label: 'Captura 10 criaturas salvajes' },
      { id: 'c23-alpha', type: 'clear_alpha', targetCount: 6, zone: 'crater', label: 'Vence o captura 6 Jefas Alfa' },
      { id: 'c23-beacon', type: 'beacon', beaconId: 'beacon-c23', pos: [48, 12], zone: 'coast', label: 'Activa la Baliza del Arrecife Sur' }
    ]
  },
  {
    id: 24,
    act: 'Acto V · Cien Vínculos',
    difficulty: 'Legendario',
    title: 'Tormenta de los Titanes Alfa',
    summary: 'Las Jefas Alfa aparecen con poder desbordado en todo el continente. Encadena seis victorias Alfa y eleva tu nivel al 12.',
    dialogue: 'Cada batalla contra una Alfa ahora es un espectáculo total. ¡Adelante!',
    rewardLumis: 4400,
    rewardXp: 2200,
    steps: [
      { id: 'c24-level', type: 'pet_level', targetLevel: 12, zone: 'crater', label: 'Alcanza el Nivel 12 con tu compañera' },
      { id: 'c24-own', type: 'own_count', targetCount: 85, zone: 'base', label: 'Reúne 85 ElemGirls en tu ElemDex' },
      { id: 'c24-eff', type: 'effective_hits', targetCount: 32, zone: 'crater', label: 'Asesta 32 golpes Súper Eficaces (x1.5)' },
      { id: 'c24-dodge', type: 'perfect_dodge', targetCount: 7, zone: 'crater', label: 'Ejecuta 7 Esquives Perfectos (Q)' },
      { id: 'c24-defeat', type: 'defeat_wild', targetCount: 24, zone: 'crater', label: 'Derrota 24 criaturas salvajes' },
      { id: 'c24-capture', type: 'capture_wild', targetCount: 11, zone: 'observatory', label: 'Captura 11 criaturas salvajes' },
      { id: 'c24-alpha', type: 'clear_alpha', targetCount: 6, zone: 'crater', label: 'Vence o captura 6 Jefas Alfa' },
      { id: 'c24-coins', type: 'collect_coins', targetCount: 40, zone: 'observatory', label: 'Recoge 40 orbes de Lumis' },
      { id: 'c24-photo', type: 'take_photo', zone: 'observatory', label: 'Captura una postal 3D (P) bajo las estrellas' }
    ]
  },
  {
    id: 25,
    act: 'Acto V · Cien Vínculos',
    difficulty: 'Legendario',
    title: 'Umbral del Trono Eterno',
    summary: 'Última preparación antes del Acto Final. Reúne 90 especies, acumula reservas legendarias y enciende los pilares cardinales.',
    dialogue: 'Solo falta el Acto Final. Prepárate para escribir tu nombre en la historia de Lumina.',
    rewardLumis: 5000,
    rewardXp: 2500,
    steps: [
      { id: 'c25-own', type: 'own_count', targetCount: 90, zone: 'base', label: 'Reúne 90 ElemGirls en tu ElemDex' },
      { id: 'c25-level', type: 'pet_level', targetLevel: 13, zone: 'crater', label: 'Sube a Nivel 13 a tu compañera activa' },
      { id: 'c25-craft', type: 'craft_item', targetCount: 12, zone: 'base', label: 'Fabrica 12 lotes en tu Forja' },
      { id: 'c25-rare', type: 'collect_rare', targetCount: 12, zone: 'crater', label: 'Recoge 12 orbes raros cian' },
      { id: 'c25-special', type: 'use_special', targetCount: 18, zone: 'crater', label: 'Lanza 18 Novas Especiales (R)' },
      { id: 'c25-defeat', type: 'defeat_wild', targetCount: 26, zone: 'crater', label: 'Derrota 26 criaturas salvajes' },
      { id: 'c25-capture', type: 'capture_wild', targetCount: 12, zone: 'crater', label: 'Captura 12 criaturas salvajes' },
      { id: 'c25-alpha', type: 'clear_alpha', targetCount: 7, zone: 'crater', label: 'Vence o captura 7 Jefas Alfa' },
      { id: 'c25-b1', type: 'beacon', beaconId: 'beacon-c25a', pos: [-48, 8], zone: 'meadow', label: 'Despierta la Torre Oeste' },
      { id: 'c25-b2', type: 'beacon', beaconId: 'beacon-c25b', pos: [48, -6], zone: 'coast', label: 'Despierta la Torre Este' }
    ]
  },

  // ================= ACTO VI: TRONO ETERNO Y LEYENDA ABSOLUTA (Cap. 26–30) =================
  {
    id: 26,
    act: 'Acto VI · Trono Eterno',
    difficulty: 'Mítico',
    title: 'Juicio de la Pradera Primigenia',
    summary: 'Acto Final: el pulso primordial despierta oleadas feroces en la Pradera Oeste. Demuestra maestría absoluta en tu primer bioma.',
    dialogue: 'Volvemos donde comenzó todo, pero ahora somos invencibles. ¡Por Lumina!',
    rewardLumis: 5500,
    rewardXp: 2700,
    steps: [
      { id: 'c26-own', type: 'own_count', targetCount: 93, zone: 'meadow', label: 'Alcanza 93 ElemGirls en tu ElemDex' },
      { id: 'c26-gather', type: 'gather_nodes', targetCount: 20, zone: 'meadow', label: 'Recolecta 20 nodos de recursos' },
      { id: 'c26-eff', type: 'effective_hits', targetCount: 35, zone: 'meadow', label: 'Asesta 35 golpes Súper Eficaces (x1.5)' },
      { id: 'c26-dodge', type: 'perfect_dodge', targetCount: 8, zone: 'meadow', label: 'Realiza 8 Esquives Perfectos (Q)' },
      { id: 'c26-defeat', type: 'defeat_wild', targetCount: 28, zone: 'meadow', label: 'Derrota 28 criaturas salvajes' },
      { id: 'c26-capture', type: 'capture_wild', targetCount: 12, zone: 'meadow', label: 'Captura 12 criaturas salvajes' },
      { id: 'c26-alpha', type: 'clear_alpha', targetCount: 7, zone: 'meadow', label: 'Vence o captura 7 Jefas Alfa' },
      { id: 'c26-beacon', type: 'beacon', beaconId: 'beacon-c26', pos: [-58, 0], zone: 'meadow', label: 'Consagra el Santuario Occidental' }
    ]
  },
  {
    id: 27,
    act: 'Acto VI · Trono Eterno',
    difficulty: 'Mítico',
    title: 'Tempestad del Océano Estelar',
    summary: 'Segundo sello del Acto Final en la Costa Estelar. Combina rachas de orbes, capturas rápidas y poder Alfa.',
    dialogue: 'Las olas brillan con polvo estelar mientras completamos el segundo sello.',
    rewardLumis: 6200,
    rewardXp: 3000,
    steps: [
      { id: 'c27-level', type: 'pet_level', targetLevel: 14, zone: 'coast', label: 'Sube a Nivel 14 a tu compañera activa' },
      { id: 'c27-own', type: 'own_count', targetCount: 95, zone: 'coast', label: 'Reúne 95 ElemGirls en tu ElemDex' },
      { id: 'c27-combo', type: 'combo', targetCombo: 4, zone: 'coast', label: 'Alcanza el Combo x4 recogiendo orbes' },
      { id: 'c27-coins', type: 'collect_coins', targetCount: 48, zone: 'coast', label: 'Recoge 48 orbes de Lumis' },
      { id: 'c27-special', type: 'use_special', targetCount: 20, zone: 'coast', label: 'Lanza 20 Novas Especiales (R)' },
      { id: 'c27-defeat', type: 'defeat_wild', targetCount: 30, zone: 'coast', label: 'Derrota 30 criaturas salvajes' },
      { id: 'c27-capture', type: 'capture_wild', targetCount: 12, zone: 'coast', label: 'Captura 12 criaturas salvajes' },
      { id: 'c27-alpha', type: 'clear_alpha', targetCount: 8, zone: 'coast', label: 'Vence o captura 8 Jefas Alfa' },
      { id: 'c27-beacon', type: 'beacon', beaconId: 'beacon-c27', pos: [60, -6], zone: 'coast', label: 'Consagra el Muelle Estelar Eterno' }
    ]
  },
  {
    id: 28,
    act: 'Acto VI · Trono Eterno',
    difficulty: 'Divino',
    title: 'Coro Celestial del Norte',
    summary: 'Tercer sello del Acto Final en el Observatorio. Casi toda la enciclopedia está completa y los astros se alinean.',
    dialogue: '97 de 100... ¡Siente la energía cósmica en el observatorio!',
    rewardLumis: 7000,
    rewardXp: 3400,
    steps: [
      { id: 'c28-own', type: 'own_count', targetCount: 97, zone: 'observatory', label: 'Reúne 97 ElemGirls en tu ElemDex' },
      { id: 'c28-dash', type: 'use_dash', targetCount: 35, zone: 'observatory', label: 'Ejecuta 35 impulsos Dash (Q)' },
      { id: 'c28-rare', type: 'collect_rare', targetCount: 14, zone: 'observatory', label: 'Recoge 14 orbes raros cian' },
      { id: 'c28-eff', type: 'effective_hits', targetCount: 40, zone: 'observatory', label: 'Asesta 40 golpes Súper Eficaces (x1.5)' },
      { id: 'c28-dodge', type: 'perfect_dodge', targetCount: 9, zone: 'observatory', label: 'Logra 9 Esquives Perfectos (Q)' },
      { id: 'c28-defeat', type: 'defeat_wild', targetCount: 32, zone: 'observatory', label: 'Derrota 32 criaturas salvajes' },
      { id: 'c28-capture', type: 'capture_wild', targetCount: 13, zone: 'observatory', label: 'Captura 13 criaturas salvajes' },
      { id: 'c28-alpha', type: 'clear_alpha', targetCount: 9, zone: 'observatory', label: 'Vence o captura 9 Jefas Alfa' },
      { id: 'c28-beacon', type: 'beacon', beaconId: 'beacon-c28', pos: [0, -64], zone: 'observatory', label: 'Consagra la Esfera Celeste Suprema' }
    ]
  },
  {
    id: 29,
    act: 'Acto VI · Trono Eterno',
    difficulty: 'Divino',
    title: 'Las Cien Almas de Lumina',
    summary: 'Penúltimo capítulo: completa las 100 ElemGirls de la ElemDex mediante capturas salvajes o adopción y lleva tu equipo al Nivel 15.',
    dialogue: '¡Cien corazones elementales latiendo juntos! Solo nos separa un paso de la leyenda.',
    rewardLumis: 8500,
    rewardXp: 4000,
    steps: [
      { id: 'c29-own', type: 'own_count', targetCount: 100, zone: 'base', label: 'Completa las 100 ElemGirls de la ElemDex (100/100)' },
      { id: 'c29-level', type: 'pet_level', targetLevel: 15, zone: 'crater', label: 'Alcanza el Nivel 15 con tu compañera activa' },
      { id: 'c29-craft', type: 'craft_item', targetCount: 14, zone: 'base', label: 'Fabrica 14 lotes de equipo en la Forja' },
      { id: 'c29-gather', type: 'gather_nodes', targetCount: 22, zone: 'crater', label: 'Recolecta 22 nodos de recursos' },
      { id: 'c29-special', type: 'use_special', targetCount: 22, zone: 'crater', label: 'Lanza 22 Novas Especiales (R)' },
      { id: 'c29-defeat', type: 'defeat_wild', targetCount: 35, zone: 'crater', label: 'Derrota 35 criaturas salvajes' },
      { id: 'c29-alpha', type: 'clear_alpha', targetCount: 10, zone: 'crater', label: 'Vence o captura 10 Jefas Alfa' },
      { id: 'c29-beacon', type: 'beacon', beaconId: 'beacon-c29', pos: [0, 52], zone: 'crater', label: 'Enciende el Pilar del Cráter Eterno' }
    ]
  },
  {
    id: 30,
    act: 'Acto VI · Trono Eterno',
    difficulty: 'Divino',
    title: 'Corona del Mundo Abierto',
    summary: 'Gran Final de Lumina: enfrenta la prueba suprema en todo el continente, vence a 12 Jefas Alfa y reclama la Corona Eterna.',
    dialogue: 'Este es el clímax de nuestro viaje. ¡Que resuene la leyenda de las Cien ElemGirls!',
    rewardLumis: 15000,
    rewardXp: 6000,
    steps: [
      { id: 'c30-coins', type: 'collect_coins', targetCount: 60, zone: 'crater', label: 'Recoge 60 orbes de Lumis por el continente' },
      { id: 'c30-rare', type: 'collect_rare', targetCount: 16, zone: 'observatory', label: 'Recoge 16 orbes raros cian' },
      { id: 'c30-eff', type: 'effective_hits', targetCount: 45, zone: 'crater', label: 'Asesta 45 golpes Súper Eficaces (x1.5)' },
      { id: 'c30-dodge', type: 'perfect_dodge', targetCount: 10, zone: 'crater', label: 'Ejecuta 10 Esquives Perfectos (Q)' },
      { id: 'c30-special', type: 'use_special', targetCount: 25, zone: 'crater', label: 'Lanza 25 Novas Especiales (R)' },
      { id: 'c30-defeat', type: 'defeat_wild', targetCount: 40, zone: 'crater', label: 'Derrota 40 criaturas salvajes' },
      { id: 'c30-capture', type: 'capture_wild', targetCount: 15, zone: 'crater', label: 'Captura 15 criaturas salvajes' },
      { id: 'c30-alpha', type: 'clear_alpha', targetCount: 12, zone: 'crater', label: 'Vence o captura 12 Jefas Alfa' },
      { id: 'c30-photo', type: 'take_photo', zone: 'base', label: 'Captura la Postal de la Campeona (P) en la Base' },
      { id: 'c30-beacon1', type: 'beacon', beaconId: 'beacon-c30a', pos: [-48, 8], zone: 'meadow', label: 'Corona el Altar de la Pradera' },
      { id: 'c30-beacon2', type: 'beacon', beaconId: 'beacon-c30b', pos: [48, -6], zone: 'coast', label: 'Corona el Altar de la Costa' },
      { id: 'c30-beacon3', type: 'beacon', beaconId: 'beacon-c30c', pos: [0, -54], zone: 'observatory', label: 'Corona el Altar Astral' },
      { id: 'c30-beacon4', type: 'beacon', beaconId: 'beacon-c30d', pos: [0, 52], zone: 'crater', label: 'Despierta el Trono Eterno de Lumina' }
    ]
  }
];
