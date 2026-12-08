// Playable Escalating 3D Story Campaign ("La ciudad de los cien vínculos")
// 15 progressive chapters (3 -> 15 steps) across Casa, Café, Parque y Observatorio.
export const STORY_CHAPTERS = [
  {
    id: 1,
    difficulty: 'Intro',
    title: 'Primeros Pasos en Casa',
    summary: 'Empiezas tu viaje desde cero en Lumina. Reúne tus primeros Lumis, prueba el sintetizador y enciende la primera baliza.',
    rewardLumis: 80,
    rewardXp: 50,
    steps: [
      { id: 'c1-coins', type: 'collect_coins', targetCount: 3, zone: 'house', label: 'Recoge tus primeros 3 orbes de Lumis' },
      { id: 'c1-synth', type: 'interact', targetId: 'synth', zone: 'house', label: 'Toca una melodía en el Sintetizador de Casa' },
      { id: 'c1-beacon', type: 'beacon', beaconId: 'beacon-c1', pos: [-6.5, 7.2], zone: 'house', label: 'Activa la 1.ª Baliza de Historia en Casa Elemental' }
    ]
  },
  {
    id: 2,
    difficulty: 'Normal',
    title: 'Despertar del Café Estelar',
    summary: 'Los ecos luminosos cruzan hacia la plaza del Café Estelar. Explora sus canales, recoge Lumis y sintoniza el muelle.',
    rewardLumis: 120,
    rewardXp: 75,
    steps: [
      { id: 'c2-visit', type: 'visit_zone', zone: 'cafe', label: 'Viaja al distrito Café Estelar' },
      { id: 'c2-coins', type: 'collect_coins', targetCount: 5, zone: 'cafe', label: 'Recoge 5 orbes de Lumis entre las terrazas' },
      { id: 'c2-cafe', type: 'interact', targetId: 'cafe-counter', zone: 'cafe', label: 'Visita la Barra Café Estelar' },
      { id: 'c2-beacon', type: 'beacon', beaconId: 'beacon-c2', pos: [12.4, 1.5], zone: 'cafe', label: 'Sintoniza la Baliza del Muelle junto al canal' }
    ]
  },
  {
    id: 3,
    difficulty: 'Moderado',
    title: 'Ecos del Parque Elemental',
    summary: 'Amplía tu grupo para estabilizar los portales del Parque. Adopta una nueva compañera, salúdala y alcanza la fuente.',
    rewardLumis: 170,
    rewardXp: 100,
    steps: [
      { id: 'c3-visit', type: 'visit_zone', zone: 'park', label: 'Viaja al Parque Elemental' },
      { id: 'c3-own', type: 'own_count', targetCount: 2, zone: 'park', label: 'Adopta al menos 2 ElemGirls en la Enciclopedia' },
      { id: 'c3-greet', type: 'greet', targetCount: 1, zone: 'park', label: 'Saluda a 1 compañera residente en el mundo 3D' },
      { id: 'c3-fountain', type: 'interact', targetId: 'fountain', zone: 'park', label: 'Pide un deseo en la Fuente Elemental' },
      { id: 'c3-beacon', type: 'beacon', beaconId: 'beacon-c3', pos: [-8.2, 8.8], zone: 'park', label: 'Activa la Baliza junto a la Glorieta Botánica' }
    ]
  },
  {
    id: 4,
    difficulty: 'Desafiante',
    title: 'Armonía entre Distritos',
    summary: 'La energía entre el Café y el Parque exige compañeras más fuertes. Sube al Nivel 2 y activa dos balizas en los puentes.',
    rewardLumis: 240,
    rewardXp: 140,
    steps: [
      { id: 'c4-level', type: 'pet_level', targetLevel: 2, zone: 'house', label: 'Alcanza el Nivel 2 con tu compañera activa' },
      { id: 'c4-gazebo', type: 'interact', targetId: 'gazebo', zone: 'park', label: 'Descansa en la Glorieta Botánica del Parque' },
      { id: 'c4-coins', type: 'collect_coins', targetCount: 8, zone: 'cafe', label: 'Recoge 8 orbes de Lumis por la ciudad' },
      { id: 'c4-jukebox', type: 'interact', targetId: 'jukebox', zone: 'cafe', label: 'Toca música en el Escenario del Muelle (Café)' },
      { id: 'c4-beacon-east', type: 'beacon', beaconId: 'beacon-c4a', pos: [8.5, 1.8], zone: 'park', label: 'Activa la Baliza del Puente Este del Parque' },
      { id: 'c4-beacon-west', type: 'beacon', beaconId: 'beacon-c4b', pos: [-8.5, 1.8], zone: 'park', label: 'Activa la Baliza del Puente Oeste del Parque' }
    ]
  },
  {
    id: 5,
    difficulty: 'Difícil',
    title: 'La Red de los Portales',
    summary: 'El Observatorio Lumínico guarda la clave celeste. Reúne 4 ElemGirls, conversa con residentes y calibra la Esfera Armilar.',
    rewardLumis: 340,
    rewardXp: 190,
    steps: [
      { id: 'c5-visit', type: 'visit_zone', zone: 'observatory', label: 'Viaja al Observatorio Lumínico' },
      { id: 'c5-own', type: 'own_count', targetCount: 4, zone: 'observatory', label: 'Adopta al menos 4 ElemGirls en la Enciclopedia' },
      { id: 'c5-greet', type: 'greet', targetCount: 2, zone: 'observatory', label: 'Saluda a 2 compañeras residentes en el mundo 3D' },
      { id: 'c5-scope', type: 'interact', targetId: 'scope-0', zone: 'observatory', label: 'Observa las estrellas en el Telescopio Oeste' },
      { id: 'c5-coins', type: 'collect_coins', targetCount: 12, zone: 'observatory', label: 'Recoge 12 orbes de Lumis bajo las estrellas' },
      { id: 'c5-armillary', type: 'interact', targetId: 'armillary', zone: 'observatory', label: 'Sintoniza la Esfera Armilar Central' },
      { id: 'c5-beacon', type: 'beacon', beaconId: 'beacon-c5', pos: [0, -14.5], zone: 'observatory', label: 'Activa la Baliza del Ala Norte del Observatorio' }
    ]
  },
  {
    id: 6,
    difficulty: 'Avanzado',
    title: 'Gran Convergencia de Lumina',
    summary: 'Forma un equipo de 6 ElemGirls, alcanza el Nivel 3, mima a tu compañera y despierta tres balizas entre distritos.',
    rewardLumis: 480,
    rewardXp: 240,
    steps: [
      { id: 'c6-own', type: 'own_count', targetCount: 6, zone: 'house', label: 'Reúne al menos 6 ElemGirls en tu colección' },
      { id: 'c6-level', type: 'pet_level', targetLevel: 3, zone: 'house', label: 'Sube a Nivel 3 a tu compañera activa' },
      { id: 'c6-care', type: 'care', targetCount: 3, zone: 'house', label: 'Realiza 3 acciones de cuidado (alimentar, jugar o hablar)' },
      { id: 'c6-coins', type: 'collect_coins', targetCount: 14, zone: 'park', label: 'Recoge 14 orbes de Lumis por la ciudad' },
      { id: 'c6-beacon-cafe', type: 'beacon', beaconId: 'beacon-c6a', pos: [-11.5, -10.5], zone: 'cafe', label: 'Enciende la Baliza Solar en la plaza del Café' },
      { id: 'c6-beacon-park', type: 'beacon', beaconId: 'beacon-c6b', pos: [0, -14.8], zone: 'park', label: 'Enciende la Baliza Acuática al norte del Parque' },
      { id: 'c6-scope2', type: 'interact', targetId: 'scope-1', zone: 'observatory', label: 'Calibra el Telescopio Este en el Observatorio' },
      { id: 'c6-beacon-final', type: 'beacon', beaconId: 'beacon-c6c', pos: [0, 6.2], zone: 'observatory', label: 'Despierta el Núcleo Maestro del Observatorio' }
    ]
  },
  {
    id: 7,
    difficulty: 'Veterano',
    title: 'Destellos del Taller Estelar',
    summary: 'Domina tus nuevas habilidades: instala mejoras de exploradora, practica el Dash y captura tu primera postal 3D.',
    rewardLumis: 580,
    rewardXp: 290,
    steps: [
      { id: 'c7-upgrade', type: 'upgrade_level', targetTotal: 1, zone: 'house', label: 'Instala al menos 1 mejora en Taller y Logros' },
      { id: 'c7-dash', type: 'use_dash', targetCount: 5, zone: 'house', label: 'Ejecuta 5 impulsos Dash (tecla Q)' },
      { id: 'c7-pet', type: 'pet_companion', targetCount: 2, zone: 'house', label: 'Acaricia 2 veces a tu compañera en 3D (tecla E)' },
      { id: 'c7-rare', type: 'collect_rare', targetCount: 2, zone: 'cafe', label: 'Recoge 2 orbes raros cian' },
      { id: 'c7-photo', type: 'take_photo', zone: 'cafe', label: 'Captura una postal 3D (P) en el Café Estelar' },
      { id: 'c7-table', type: 'interact', targetId: 'table', zone: 'house', label: 'Comparte una merienda en la Mesa de Casa' },
      { id: 'c7-coins', type: 'collect_coins', targetCount: 16, zone: 'cafe', label: 'Reúne 16 orbes de Lumis en tu recorrido' },
      { id: 'c7-beacon-a', type: 'beacon', beaconId: 'beacon-c7a', pos: [6.8, 5.5], zone: 'house', label: 'Activa la Baliza del Salón Este en Casa' },
      { id: 'c7-beacon-b', type: 'beacon', beaconId: 'beacon-c7b', pos: [0, 12.2], zone: 'cafe', label: 'Activa la Baliza Sur de la Plaza del Café' }
    ]
  },
  {
    id: 8,
    difficulty: 'Experto',
    title: 'Guardianas del Canal y la Fuente',
    summary: 'Las corrientes acuáticas de Lumina aceleran. Consigue un Combo x3, fortalece el vínculo y enlaza las plazas.',
    rewardLumis: 700,
    rewardXp: 340,
    steps: [
      { id: 'c8-own', type: 'own_count', targetCount: 8, zone: 'park', label: 'Adopta al menos 8 ElemGirls en tu colección' },
      { id: 'c8-combo', type: 'combo', targetCombo: 3, zone: 'park', label: 'Alcanza un Combo x3 recogiendo orbes seguidos' },
      { id: 'c8-friend', type: 'friendship', targetValue: 40, zone: 'park', label: 'Alcanza 40% de Amistad con tu compañera' },
      { id: 'c8-rare', type: 'collect_rare', targetCount: 3, zone: 'park', label: 'Recoge 3 orbes raros cian' },
      { id: 'c8-fountain', type: 'interact', targetId: 'fountain', zone: 'park', label: 'Sintoniza la Fuente Elemental' },
      { id: 'c8-greet', type: 'greet', targetCount: 3, zone: 'park', label: 'Saluda a 3 residentes en el Parque o Café' },
      { id: 'c8-dash', type: 'use_dash', targetCount: 8, zone: 'cafe', label: 'Realiza 8 impulsos Dash (Q) entre puentes' },
      { id: 'c8-coins', type: 'collect_coins', targetCount: 18, zone: 'park', label: 'Recoge 18 orbes de Lumis' },
      { id: 'c8-beacon-a', type: 'beacon', beaconId: 'beacon-c8a', pos: [11.5, -8.2], zone: 'park', label: 'Enciende la Baliza del Jardín Noreste (Parque)' },
      { id: 'c8-beacon-b', type: 'beacon', beaconId: 'beacon-c8b', pos: [12.4, -7.2], zone: 'cafe', label: 'Enciende la Baliza Norte del Muelle (Café)' }
    ]
  },
  {
    id: 9,
    difficulty: 'Maestro',
    title: 'Sinfonía del Muelle y la Glorieta',
    summary: 'Dos escenarios musicales resuenan a la vez. Mejora tu equipo en el Taller y dirige una gira por tres distritos.',
    rewardLumis: 850,
    rewardXp: 400,
    steps: [
      { id: 'c9-upgrade', type: 'upgrade_level', targetTotal: 3, zone: 'house', label: 'Suma 3 niveles totales en el Taller de Exploradora' },
      { id: 'c9-level', type: 'pet_level', targetLevel: 4, zone: 'house', label: 'Sube a Nivel 4 a tu compañera activa' },
      { id: 'c9-synth', type: 'interact', targetId: 'synth', zone: 'house', label: 'Graba una base en el Sintetizador de Casa' },
      { id: 'c9-jukebox', type: 'interact', targetId: 'jukebox', zone: 'cafe', label: 'Activa el Escenario Musical del Café Estelar' },
      { id: 'c9-gazebo', type: 'interact', targetId: 'gazebo', zone: 'park', label: 'Lleva el acorde a la Glorieta del Parque' },
      { id: 'c9-photo', type: 'take_photo', zone: 'park', label: 'Captura una postal 3D (P) en el Parque Elemental' },
      { id: 'c9-pet', type: 'pet_companion', targetCount: 3, zone: 'park', label: 'Acaricia 3 veces a tu compañera (E)' },
      { id: 'c9-coins', type: 'collect_coins', targetCount: 22, zone: 'cafe', label: 'Recoge 22 orbes de Lumis' },
      { id: 'c9-beacon-a', type: 'beacon', beaconId: 'beacon-c9a', pos: [-4.5, -5.5], zone: 'cafe', label: 'Activa la Baliza Central de las Terrazas' },
      { id: 'c9-beacon-b', type: 'beacon', beaconId: 'beacon-c9b', pos: [11.5, 10.5], zone: 'park', label: 'Activa la Baliza del Prado Sureste (Parque)' }
    ]
  },
  {
    id: 10,
    difficulty: 'Maestro',
    title: 'Constelaciones Perdidas',
    summary: 'La aurora del Observatorio revela rutas secretas. Reúne 10 ElemGirls y alcanza la racha máxima x4.',
    rewardLumis: 1000,
    rewardXp: 480,
    steps: [
      { id: 'c10-own', type: 'own_count', targetCount: 10, zone: 'observatory', label: 'Reúne al menos 10 ElemGirls en tu colección' },
      { id: 'c10-combo', type: 'combo', targetCombo: 4, zone: 'observatory', label: 'Alcanza el Combo máximo x4 recogiendo orbes' },
      { id: 'c10-rare', type: 'collect_rare', targetCount: 4, zone: 'observatory', label: 'Recoge 4 orbes raros cian bajo la aurora' },
      { id: 'c10-scope0', type: 'interact', targetId: 'scope-0', zone: 'observatory', label: 'Apunta el Telescopio Oeste al cielo norte' },
      { id: 'c10-scope1', type: 'interact', targetId: 'scope-1', zone: 'observatory', label: 'Apunta el Telescopio Este a la constelación' },
      { id: 'c10-armillary', type: 'interact', targetId: 'armillary', zone: 'observatory', label: 'Alinea los aros de la Esfera Armilar' },
      { id: 'c10-photo', type: 'take_photo', zone: 'observatory', label: 'Captura una postal 3D (P) en el Observatorio' },
      { id: 'c10-greet', type: 'greet', targetCount: 4, zone: 'observatory', label: 'Saluda a 4 residentes en el mundo 3D' },
      { id: 'c10-coins', type: 'collect_coins', targetCount: 25, zone: 'observatory', label: 'Recoge 25 orbes de Lumis' },
      { id: 'c10-beacon-a', type: 'beacon', beaconId: 'beacon-c10a', pos: [-14.5, 3.5], zone: 'observatory', label: 'Enciende la Baliza Lunar Oeste' },
      { id: 'c10-beacon-b', type: 'beacon', beaconId: 'beacon-c10b', pos: [14.5, 3.5], zone: 'observatory', label: 'Enciende la Baliza Solar Este' }
    ]
  },
  {
    id: 11,
    difficulty: 'Heroico',
    title: 'Alianza de Doce Vínculos',
    summary: 'La ciudad entera responde a tu equipo. Reúne 12 compañeras, mejora tu equipo al nivel 5 acumulado y cuida a tu pareja.',
    rewardLumis: 1200,
    rewardXp: 550,
    steps: [
      { id: 'c11-own', type: 'own_count', targetCount: 12, zone: 'house', label: 'Adopta al menos 12 ElemGirls en la Enciclopedia' },
      { id: 'c11-upgrade', type: 'upgrade_level', targetTotal: 5, zone: 'house', label: 'Alcanza 5 niveles totales de mejora en el Taller' },
      { id: 'c11-friend', type: 'friendship', targetValue: 65, zone: 'house', label: 'Llega a 65% de Amistad con tu compañera' },
      { id: 'c11-care', type: 'care', targetCount: 5, zone: 'house', label: 'Realiza 5 acciones de cuidado en la barra' },
      { id: 'c11-bed', type: 'interact', targetId: 'bed', zone: 'house', label: 'Recupera fuerzas en la Cama de Casa' },
      { id: 'c11-sofa', type: 'interact', targetId: 'sofa', zone: 'house', label: 'Descansa en el Sofá Principal' },
      { id: 'c11-dash', type: 'use_dash', targetCount: 12, zone: 'park', label: 'Ejecuta 12 impulsos Dash (Q)' },
      { id: 'c11-rare', type: 'collect_rare', targetCount: 5, zone: 'park', label: 'Recoge 5 orbes raros cian' },
      { id: 'c11-coins', type: 'collect_coins', targetCount: 28, zone: 'park', label: 'Reúne 28 orbes de Lumis' },
      { id: 'c11-beacon-a', type: 'beacon', beaconId: 'beacon-c11a', pos: [-9.2, -1.5], zone: 'house', label: 'Activa la Baliza del Hogar Oeste (Casa)' },
      { id: 'c11-beacon-b', type: 'beacon', beaconId: 'beacon-c11b', pos: [-13.5, -6.5], zone: 'park', label: 'Activa la Baliza del Bosque Oeste (Parque)' },
      { id: 'c11-beacon-c', type: 'beacon', beaconId: 'beacon-c11c', pos: [-14.5, 4.5], zone: 'cafe', label: 'Activa la Baliza del Paseo Oeste (Café)' }
    ]
  },
  {
    id: 12,
    difficulty: 'Heroico',
    title: 'Tormenta de Orbes Raros',
    summary: 'Una lluvia celeste multiplica los orbes por los cuatro distritos. Velocidad, reflejos y Combo x4 serán decisivos.',
    rewardLumis: 1450,
    rewardXp: 640,
    steps: [
      { id: 'c12-level', type: 'pet_level', targetLevel: 5, zone: 'cafe', label: 'Alcanza el Nivel 5 con tu compañera activa' },
      { id: 'c12-combo', type: 'combo', targetCombo: 4, zone: 'cafe', label: 'Consigue un Combo x4' },
      { id: 'c12-dash', type: 'use_dash', targetCount: 15, zone: 'cafe', label: 'Realiza 15 impulsos Dash (Q)' },
      { id: 'c12-rare', type: 'collect_rare', targetCount: 6, zone: 'observatory', label: 'Recoge 6 orbes raros cian' },
      { id: 'c12-coins', type: 'collect_coins', targetCount: 32, zone: 'park', label: 'Recoge 32 orbes de Lumis por Lumina' },
      { id: 'c12-pet', type: 'pet_companion', targetCount: 4, zone: 'park', label: 'Acaricia 4 veces a tu compañera (E)' },
      { id: 'c12-greet', type: 'greet', targetCount: 5, zone: 'cafe', label: 'Saluda a 5 residentes en el mundo 3D' },
      { id: 'c12-cafe', type: 'interact', targetId: 'cafe-counter', zone: 'cafe', label: 'Repón energías en la Barra Café Estelar' },
      { id: 'c12-fountain', type: 'interact', targetId: 'fountain', zone: 'park', label: 'Toca el agua en la Fuente Elemental' },
      { id: 'c12-beacon-a', type: 'beacon', beaconId: 'beacon-c12a', pos: [9.5, 1.5], zone: 'house', label: 'Activa la Baliza Oriental en Casa' },
      { id: 'c12-beacon-b', type: 'beacon', beaconId: 'beacon-c12b', pos: [-8.5, -13.5], zone: 'observatory', label: 'Activa la Baliza Estelar Noroeste' },
      { id: 'c12-beacon-c', type: 'beacon', beaconId: 'beacon-c12c', pos: [8.5, -13.5], zone: 'observatory', label: 'Activa la Baliza Estelar Noreste' }
    ]
  },
  {
    id: 13,
    difficulty: 'Supremo',
    title: 'Cumbre del Observatorio',
    summary: 'Solo las exploradoras más preparadas dominan las alturas celestes. Lleva 16 compañeras y 7 niveles de Taller.',
    rewardLumis: 1750,
    rewardXp: 750,
    steps: [
      { id: 'c13-own', type: 'own_count', targetCount: 16, zone: 'observatory', label: 'Reúne al menos 16 ElemGirls en tu colección' },
      { id: 'c13-upgrade', type: 'upgrade_level', targetTotal: 7, zone: 'observatory', label: 'Suma 7 niveles totales en Taller y Logros' },
      { id: 'c13-level', type: 'pet_level', targetLevel: 6, zone: 'observatory', label: 'Sube a Nivel 6 a tu compañera activa' },
      { id: 'c13-friend', type: 'friendship', targetValue: 85, zone: 'observatory', label: 'Alcanza 85% de Amistad con tu compañera' },
      { id: 'c13-rare', type: 'collect_rare', targetCount: 7, zone: 'observatory', label: 'Recoge 7 orbes raros cian' },
      { id: 'c13-coins', type: 'collect_coins', targetCount: 36, zone: 'observatory', label: 'Recoge 36 orbes de Lumis' },
      { id: 'c13-dash', type: 'use_dash', targetCount: 18, zone: 'observatory', label: 'Ejecuta 18 impulsos Dash (Q)' },
      { id: 'c13-armillary', type: 'interact', targetId: 'armillary', zone: 'observatory', label: 'Calibra la Esfera Armilar Central' },
      { id: 'c13-scope0', type: 'interact', targetId: 'scope-0', zone: 'observatory', label: 'Inspecciona el Telescopio Oeste' },
      { id: 'c13-scope1', type: 'interact', targetId: 'scope-1', zone: 'observatory', label: 'Inspecciona el Telescopio Este' },
      { id: 'c13-photo', type: 'take_photo', zone: 'house', label: 'Toma una postal 3D (P) en Casa Elemental' },
      { id: 'c13-beacon-a', type: 'beacon', beaconId: 'beacon-c13a', pos: [0, 16.5], zone: 'observatory', label: 'Enciende la Baliza del Mirador Sur' },
      { id: 'c13-beacon-b', type: 'beacon', beaconId: 'beacon-c13b', pos: [0, 6.2], zone: 'house', label: 'Enciende la Baliza del Atrio de Casa' }
    ]
  },
  {
    id: 14,
    difficulty: 'Legendario',
    title: 'Santuario de las Veinte Almas',
    summary: 'Un gran consejo de 20 ElemGirls se prepara para el ritual final. Demuestra maestría total en los cuatro distritos.',
    rewardLumis: 2200,
    rewardXp: 900,
    steps: [
      { id: 'c14-own', type: 'own_count', targetCount: 20, zone: 'park', label: 'Reúne 20 ElemGirls adoptadas en la Enciclopedia' },
      { id: 'c14-upgrade', type: 'upgrade_level', targetTotal: 9, zone: 'house', label: 'Suma 9 niveles totales en el Taller de Exploradora' },
      { id: 'c14-level', type: 'pet_level', targetLevel: 7, zone: 'house', label: 'Alcanza el Nivel 7 con tu compañera activa' },
      { id: 'c14-combo', type: 'combo', targetCombo: 4, zone: 'park', label: 'Consigue un Combo x4' },
      { id: 'c14-rare', type: 'collect_rare', targetCount: 8, zone: 'park', label: 'Recoge 8 orbes raros cian' },
      { id: 'c14-coins', type: 'collect_coins', targetCount: 42, zone: 'cafe', label: 'Recoge 42 orbes de Lumis' },
      { id: 'c14-greet', type: 'greet', targetCount: 6, zone: 'park', label: 'Saluda a 6 residentes en el mundo 3D' },
      { id: 'c14-care', type: 'care', targetCount: 6, zone: 'house', label: 'Realiza 6 acciones de cuidado con tu compañera' },
      { id: 'c14-pet', type: 'pet_companion', targetCount: 5, zone: 'cafe', label: 'Acaricia 5 veces a tu compañera (E)' },
      { id: 'c14-jukebox', type: 'interact', targetId: 'jukebox', zone: 'cafe', label: 'Activa el Escenario Musical del Muelle' },
      { id: 'c14-gazebo', type: 'interact', targetId: 'gazebo', zone: 'park', label: 'Reúne al grupo en la Glorieta Botánica' },
      { id: 'c14-beacon-a', type: 'beacon', beaconId: 'beacon-c14a', pos: [12.4, 1.5], zone: 'cafe', label: 'Enciende la Baliza Real del Café' },
      { id: 'c14-beacon-b', type: 'beacon', beaconId: 'beacon-c14b', pos: [0, -14.8], zone: 'park', label: 'Enciende la Baliza Real del Parque' },
      { id: 'c14-beacon-c', type: 'beacon', beaconId: 'beacon-c14c', pos: [0, -14.5], zone: 'observatory', label: 'Enciende la Baliza Real del Observatorio' }
    ]
  },
  {
    id: 15,
    difficulty: 'Mítico',
    title: 'Corazón Eterno de Lumina',
    summary: 'La prueba suprema de Lumina: vínculo al 100%, 25 ElemGirls, todas las mejoras al máximo y un tour épico por toda la ciudad.',
    rewardLumis: 3500,
    rewardXp: 1500,
    steps: [
      { id: 'c15-own', type: 'own_count', targetCount: 25, zone: 'house', label: 'Reúne al menos 25 ElemGirls adoptadas' },
      { id: 'c15-upgrade', type: 'upgrade_level', targetTotal: 12, zone: 'house', label: 'Maximiza todas las mejoras del Taller (12/12)' },
      { id: 'c15-level', type: 'pet_level', targetLevel: 8, zone: 'house', label: 'Sube a Nivel 8 a tu compañera activa' },
      { id: 'c15-friend', type: 'friendship', targetValue: 100, zone: 'house', label: 'Alcanza el 100% de Amistad perfecta' },
      { id: 'c15-combo', type: 'combo', targetCombo: 4, zone: 'cafe', label: 'Ejecuta un Combo x4 perfecto' },
      { id: 'c15-dash', type: 'use_dash', targetCount: 25, zone: 'park', label: 'Realiza 25 impulsos Dash (Q)' },
      { id: 'c15-rare', type: 'collect_rare', targetCount: 10, zone: 'observatory', label: 'Recoge 10 orbes raros cian' },
      { id: 'c15-coins', type: 'collect_coins', targetCount: 50, zone: 'observatory', label: 'Recoge 50 orbes de Lumis' },
      { id: 'c15-greet', type: 'greet', targetCount: 8, zone: 'park', label: 'Saluda a 8 residentes por Lumina' },
      { id: 'c15-pet', type: 'pet_companion', targetCount: 6, zone: 'observatory', label: 'Acaricia 6 veces a tu compañera (E)' },
      { id: 'c15-photo', type: 'take_photo', zone: 'observatory', label: 'Captura la Postal Mítica (P) en el Observatorio' },
      { id: 'c15-beacon-1', type: 'beacon', beaconId: 'beacon-c15a', pos: [-6.5, 7.2], zone: 'house', label: 'Sella el Núcleo de Casa Elemental' },
      { id: 'c15-beacon-2', type: 'beacon', beaconId: 'beacon-c15b', pos: [-11.5, -10.5], zone: 'cafe', label: 'Sella el Núcleo del Café Estelar' },
      { id: 'c15-beacon-3', type: 'beacon', beaconId: 'beacon-c15c', pos: [8.5, 1.8], zone: 'park', label: 'Sella el Núcleo del Parque Elemental' },
      { id: 'c15-beacon-4', type: 'beacon', beaconId: 'beacon-c15d', pos: [0, 6.2], zone: 'observatory', label: 'Despierta el Corazón Eterno de Lumina' }
    ]
  }
];
