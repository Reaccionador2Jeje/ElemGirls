// Economy, Explorer Upgrades, 24 Achievements & Infinite Escalating Challenges for ElemGirls 3D

export const CURRENCY_NAME = 'Lumis';
export const STARTING_LUMIS = 350;

export const REWARDS = {
  coinNormal: 20,
  coinRare: 45,
  feed: 10,
  play: 18,
  talk: 14,
  rest: 8,
  interactProp: 25,
  storyChapter: 60
};

export function getCharacterPrice(character) {
  if (!character) return 0;
  if (character.id === 'EG-001') return 0;
  const num = parseInt(String(character.id).replace(/\D+/g, ''), 10) || 1;
  const ch = character.chapter || 1;
  const base = 100 + ch * 48;
  const variance = ((num * 17) % 5) * 15;
  return Math.round((base + variance) / 10) * 10;
}

export function getRarityLabel(character) {
  const price = getCharacterPrice(character);
  if (price === 0) return 'Inicial';
  if (price <= 200) return 'Común';
  if (price <= 340) return 'Especial';
  if (price <= 480) return 'Rara';
  return 'Legendaria';
}

export const UPGRADES = [
  {
    id: 'magnet',
    name: 'Imán Lumínico',
    desc: 'Amplía el radio para atraer orbes de Lumis automáticamente.',
    maxLevel: 3,
    costs: [90, 190, 340],
    bonusLabels: ['+55% radio', '+105% radio', '+165% radio']
  },
  {
    id: 'boots',
    name: 'Botas Estelares',
    desc: 'Aumenta tu velocidad de movimiento y potencia de salto.',
    maxLevel: 3,
    costs: [110, 220, 360],
    bonusLabels: ['+14% velocidad', '+28% velocidad', '+42% velocidad']
  },
  {
    id: 'dash',
    name: 'Núcleo Turbo',
    desc: 'Reduce el tiempo de recarga del impulso Dash (Q).',
    maxLevel: 3,
    costs: [100, 210, 350],
    bonusLabels: ['1.1s recarga', '0.85s recarga', '0.65s recarga']
  },
  {
    id: 'fortune',
    name: 'Amuleto de Fortuna',
    desc: 'Multiplica los Lumis obtenidos al recoger orbes y combos.',
    maxLevel: 3,
    costs: [140, 260, 420],
    bonusLabels: ['+25% Lumis', '+50% Lumis', '+80% Lumis']
  }
];

export function getUpgradeEffects(upgrades = {}) {
  const m = upgrades.magnet || 0;
  const b = upgrades.boots || 0;
  const d = upgrades.dash || 0;
  const f = upgrades.fortune || 0;

  return {
    pickupRadius: [1.4, 2.15, 2.85, 3.7][Math.min(3, m)],
    speedMult: [1.0, 1.14, 1.28, 1.42][Math.min(3, b)],
    jumpVel: [7.8, 8.4, 9.0, 9.6][Math.min(3, b)],
    dashCooldown: [1.4, 1.1, 0.85, 0.65][Math.min(3, d)],
    lumisMult: [1.0, 1.25, 1.5, 1.8][Math.min(3, f)]
  };
}

export const ACHIEVEMENTS = [
  { id: 'first_coin', title: 'Primer Destello', desc: 'Recoge tu primer orbe de Lumis en 3D.', reward: 30 },
  { id: 'coin_50', title: 'Buscadora de Lumis', desc: 'Recoge 50 orbes de Lumis en total.', reward: 90 },
  { id: 'coin_250', title: 'Tormenta Dorada', desc: 'Recoge 250 orbes de Lumis en total.', reward: 220 },
  { id: 'rare_10', title: 'Cazadora Celeste', desc: 'Recoge 10 orbes raros cian.', reward: 110 },
  { id: 'rare_40', title: 'Guardiana del Zafiro', desc: 'Recoge 40 orbes raros cian.', reward: 280 },
  { id: 'combo_max', title: 'Racha Imparable', desc: 'Alcanza un Combo x4 recogiendo orbes.', reward: 65 },
  { id: 'combo4_10', title: 'Maestra del Ritmo', desc: 'Consigue 10 orbes en Combo x4.', reward: 160 },
  { id: 'dash_25', title: 'Relámpago de Lumina', desc: 'Ejecuta 25 impulsos Dash (Q).', reward: 80 },
  { id: 'dash_120', title: 'Velocidad Estelar', desc: 'Ejecuta 120 impulsos Dash (Q).', reward: 200 },
  { id: 'pet_10', title: 'Caricias Sinceras', desc: 'Acaricia 10 veces a tu compañera (E).', reward: 85 },
  { id: 'greet_15', title: 'Alma Sociable', desc: 'Saluda 15 veces a residentes en el mundo 3D.', reward: 110 },
  { id: 'photo_1', title: 'Postal de Lumina', desc: 'Captura tu primera foto 3D (P).', reward: 45 },
  { id: 'photo_all', title: 'Fotógrafa Oficial', desc: 'Captura postales 3D en los 4 distritos.', reward: 160 },
  { id: 'explorer_all', title: 'Trotamundos', desc: 'Visita los 4 distritos de Lumina.', reward: 80 },
  { id: 'upgrader', title: 'Ingeniera Estelar', desc: 'Mejora una habilidad de exploradora.', reward: 50 },
  { id: 'max_upgrades', title: 'Taller Legendario', desc: 'Completa los 12 niveles de mejoras del Taller.', reward: 320 },
  { id: 'first_adopt', title: 'Nuevo Vínculo', desc: 'Adopta a tu segunda ElemGirl.', reward: 50 },
  { id: 'collector_5', title: 'Escuadrón Lumina', desc: 'Reúne 5 ElemGirls en tu colección.', reward: 120 },
  { id: 'collector_20', title: 'Consejo de Lumina', desc: 'Reúne 20 ElemGirls en tu colección.', reward: 350 },
  { id: 'collector_50', title: 'Colección Dorada', desc: 'Reúne 50 ElemGirls en tu colección.', reward: 750 },
  { id: 'collector_100', title: 'Las Cien Almas', desc: 'Adopta a las 100 ElemGirls de la Enciclopedia.', reward: 2000 },
  { id: 'level_3', title: 'Vínculo Radiante', desc: 'Sube a una compañera al Nivel 3.', reward: 100 },
  { id: 'level_8', title: 'Espíritu Supremo', desc: 'Sube a una compañera al Nivel 8.', reward: 260 },
  { id: 'campaign_clear', title: 'Leyenda Eterna', desc: 'Completa los 15 capítulos de la campaña.', reward: 1000 }
];

// Progressive Mastery Challenges (claimable with progress bar)
export const CHALLENGES = [
  { id: 'ch_coins_1', title: 'Recolectora I', desc: 'Recoge 15 orbes de Lumis.', metric: 'totalCoins', target: 15, reward: 60, xp: 30 },
  { id: 'ch_coins_2', title: 'Recolectora II', desc: 'Recoge 80 orbes de Lumis.', metric: 'totalCoins', target: 80, reward: 180, xp: 80 },
  { id: 'ch_coins_3', title: 'Recolectora III', desc: 'Recoge 200 orbes de Lumis.', metric: 'totalCoins', target: 200, reward: 420, xp: 160 },
  { id: 'ch_rare_1', title: 'Cazadora de Zafiros I', desc: 'Recoge 5 orbes raros cian.', metric: 'rareCoins', target: 5, reward: 95, xp: 45 },
  { id: 'ch_rare_2', title: 'Cazadora de Zafiros II', desc: 'Recoge 25 orbes raros cian.', metric: 'rareCoins', target: 25, reward: 290, xp: 120 },
  { id: 'ch_dash_1', title: 'Agilidad Turbo I', desc: 'Usa el impulso Dash (Q) 15 veces.', metric: 'dashes', target: 15, reward: 75, xp: 35 },
  { id: 'ch_dash_2', title: 'Agilidad Turbo II', desc: 'Usa el impulso Dash (Q) 60 veces.', metric: 'dashes', target: 60, reward: 210, xp: 95 },
  { id: 'ch_combo4_1', title: 'Fiebre de Combo', desc: 'Consigue 6 recolecciones en Combo x4.', metric: 'combo4Hits', target: 6, reward: 140, xp: 65 },
  { id: 'ch_pet_1', title: 'Corazón Cálido I', desc: 'Acaricia a tu compañera 5 veces (E).', metric: 'petsGiven', target: 5, reward: 70, xp: 40 },
  { id: 'ch_pet_2', title: 'Corazón Cálido II', desc: 'Acaricia a tu compañera 25 veces (E).', metric: 'petsGiven', target: 25, reward: 240, xp: 110 },
  { id: 'ch_greet_1', title: 'Embajadora de Lumina', desc: 'Saluda a 10 residentes en el mundo 3D.', metric: 'greets', target: 10, reward: 130, xp: 60 },
  { id: 'ch_care_1', title: 'Cuidados Diarios', desc: 'Realiza 15 acciones de cuidado en la barra.', metric: 'careActions', target: 15, reward: 150, xp: 75 },
  { id: 'ch_photo_1', title: 'Álbum de Viaje', desc: 'Captura 4 postales 3D (tecla P).', metric: 'photosTaken', target: 4, reward: 120, xp: 55 },
  { id: 'ch_own_10', title: 'Equipo en Crecimiento', desc: 'Adopta 10 ElemGirls distintas.', metric: 'ownedCount', target: 10, reward: 260, xp: 120 },
  { id: 'ch_own_35', title: 'Gran Gremio', desc: 'Adopta 35 ElemGirls distintas.', metric: 'ownedCount', target: 35, reward: 680, xp: 260 },
  { id: 'ch_own_100', title: 'Enciclopedia Completa', desc: 'Adopta a las 100 ElemGirls.', metric: 'ownedCount', target: 100, reward: 2500, xp: 800 },
  { id: 'ch_chaps_8', title: 'Crónica Media', desc: 'Completa 8 capítulos de la campaña.', metric: 'chaptersCleared', target: 8, reward: 400, xp: 180 },
  { id: 'ch_chaps_15', title: 'Maestra de la Historia', desc: 'Completa los 15 capítulos de la campaña.', metric: 'chaptersCleared', target: 15, reward: 1200, xp: 500 }
];

const BOUNTY_POOL = [
  { metric: 'totalCoins', verb: 'Recoge', unit: 'orbes de Lumis', base: 8, step: 4, rewardBase: 65 },
  { metric: 'rareCoins', verb: 'Recoge', unit: 'orbes raros cian', base: 2, step: 1, rewardBase: 85 },
  { metric: 'dashes', verb: 'Ejecuta', unit: 'impulsos Dash (Q)', base: 6, step: 3, rewardBase: 60 },
  { metric: 'greets', verb: 'Saluda a', unit: 'residentes en 3D', base: 2, step: 1, rewardBase: 70 },
  { metric: 'petsGiven', verb: 'Acaricia', unit: 'veces a tu compañera', base: 2, step: 1, rewardBase: 65 },
  { metric: 'careActions', verb: 'Realiza', unit: 'acciones de cuidado', base: 3, step: 2, rewardBase: 70 },
  { metric: 'combo4Hits', verb: 'Consigue', unit: 'orbes en Combo x4', base: 2, step: 1, rewardBase: 95 },
  { metric: 'photosTaken', verb: 'Toma', unit: 'postales 3D (P)', base: 1, step: 1, rewardBase: 60 }
];

export function generateBountyTrio(round = 1, baselineStats = {}) {
  const trio = [];
  const count = BOUNTY_POOL.length;
  for (let i = 0; i < 3; i++) {
    const pick = BOUNTY_POOL[(round * 3 + i) % count];
    const tier = Math.floor((round - 1) / 2);
    const delta = pick.base + tier * pick.step;
    const reward = Math.round((pick.rewardBase + tier * 28) / 5) * 5;
    trio.push({
      id: `bounty-${round}-${i}`,
      title: `Reto Relámpago #${round}.${i + 1}`,
      desc: `${pick.verb} ${delta} ${pick.unit}.`,
      metric: pick.metric,
      startVal: baselineStats[pick.metric] || 0,
      targetDelta: delta,
      reward,
      xp: 35 + tier * 15,
      claimed: false
    });
  }
  return trio;
}
