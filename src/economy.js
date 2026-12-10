// Open-World RPG Combat Types, Crafting Recipes, Base Stations, Explorer Upgrades & Deep Mastery Progression

export const CURRENCY_NAME = 'Lumis';

export const TYPE_META = {
  cosmos: { label: 'Cosmos', color: '#8ab8ff', beats: 'tech', weak: 'magic' },
  nature: { label: 'Naturaleza', color: '#7ee6a8', beats: 'magic', weak: 'creature' },
  magic: { label: 'Magia', color: '#d79bff', beats: 'cosmos', weak: 'nature' },
  tech: { label: 'Tecnología', color: '#7be3ff', beats: 'creature', weak: 'cosmos' },
  creature: { label: 'Criatura', color: '#ffb570', beats: 'nature', weak: 'art' },
  art: { label: 'Arte', color: '#ff8ec8', beats: 'creature', weak: 'tech' }
};

export function resolveElementType(c) {
  const g = `${c?.group || ''} ${c?.species || ''}`.toLowerCase();
  const em = c?.emoji || '';
  if (g.includes('tecnolog') || g.includes('abismo') || '🤖👾🎮⚙️💾🔌🎧⚛️🔬💿⚡'.includes(em)) return 'tech';
  if (g.includes('criatura') || g.includes('cielos') || '🐉🦊🧜‍♀️🪽🪶🦌🫧🦁🕸️🐲'.includes(em)) return 'creature';
  if (g.includes('magia') || g.includes('dimensi') || '🪄🔮🔯⚗️🔣💎💠💖'.includes(em)) return 'magic';
  if (g.includes('naturaleza') || g.includes('pradera') || g.includes('costa') || g.includes('jard') || g.includes('cráter') || '🌸🍄🦋🪸❄️🌋💧🌊🍃🌱🌺☁️⛈️🌩️🔥'.includes(em)) return 'nature';
  if (g.includes('cosmos') || g.includes('estrell') || g.includes('santuar') || '🪐🌌✨☀️🌙🛰️♾️🪼🌑⏳🌟⭐🌀'.includes(em)) return 'cosmos';
  return 'art';
}

export function getTypeEffectiveness(attackerType, defenderType) {
  const meta = TYPE_META[attackerType];
  if (!meta) return 1.0;
  if (meta.beats === defenderType) return 1.5;
  if (meta.weak === defenderType) return 0.75;
  return 1.0;
}

export function getCharacterCombatStats(character, level = 1, isAlpha = false, rarity = 'normal') {
  const num = parseInt(String(character?.id || '1').replace(/\D+/g, ''), 10) || 1;
  const ch = character?.chapter || 1;
  const type = resolveElementType(character);
  const alphaMult = isAlpha ? 2.15 : 1.0;
  const rMult = RARITIES[rarity]?.mult || 1.0;
  const maxHp = Math.round((90 + ch * 15 + (num % 5) * 6 + (level - 1) * 20) * alphaMult * rMult);
  const atk = Math.round((16 + ch * 2.8 + (num % 4) * 2 + (level - 1) * 3.8) * (isAlpha ? 1.4 : 1) * rMult);
  const spd = 1.0 + ((num % 6) * 0.04);
  return { type, maxHp, atk, spd };
}

export function getCharacterPrice(character) {
  if (!character) return 0;
  if (character.id === 'EG-001') return 0;
  const num = parseInt(String(character.id).replace(/\D+/g, ''), 10) || 1;
  const ch = character.chapter || 1;
  const base = 110 + ch * 55;
  const variance = ((num * 17) % 5) * 15;
  return Math.round((base + variance) / 10) * 10;
}

export function getRarityLabel(character) {
  const price = getCharacterPrice(character);
  if (price === 0) return 'Inicial';
  if (price <= 220) return 'Común';
  if (price <= 360) return 'Especial';
  if (price <= 500) return 'Rara';
  return 'Legendaria';
}

export const SPHERE_TYPES = {
  basic: { id: 'basic', name: 'LumiEsfera', power: 1.0, color: '#7be3ff' },
  super: { id: 'super', name: 'Súper Esfera', power: 1.75, color: '#c48aff' },
  ultra: { id: 'ultra', name: 'Ultra Esfera', power: 2.8, color: '#ffd46b' }
};

export const CRAFT_RECIPES = [
  {
    id: 'craft_basic',
    itemKey: 'sphere_basic',
    name: 'LumiEsfera x2',
    desc: 'Esfera estándar para capturar ElemGirls salvajes debilitadas.',
    costs: { crystal: 1, wood: 1, lumis: 20 },
    grantQty: 2
  },
  {
    id: 'craft_super',
    itemKey: 'sphere_super',
    name: 'Súper Esfera x2',
    desc: 'Aumenta x1.75 la tasa de captura ante criaturas de nivel medio.',
    costs: { crystal: 3, essence: 1, lumis: 65 },
    grantQty: 2
  },
  {
    id: 'craft_ultra',
    itemKey: 'sphere_ultra',
    name: 'Ultra Esfera x1',
    desc: 'Esfera dorada x2.8 ideal para Jefas Alfa y especies Legendarias.',
    costs: { crystal: 4, essence: 3, lumis: 120 },
    grantQty: 1
  },
  {
    id: 'craft_potion',
    itemKey: 'potion',
    name: 'Poción Vital x2',
    desc: 'Restaura 65% de Salud al equipo y a la exploradora en combate (Tecla V).',
    costs: { berry: 2, essence: 1, lumis: 25 },
    grantQty: 2
  }
];

export const BASE_STATIONS = [
  {
    id: 'mine',
    name: 'Mina de Cristales',
    desc: 'La compañera asignada extrae Cristales y Lumis automáticamente.',
    produces: 'crystal',
    bonusLumis: 16,
    intervalSec: 12
  },
  {
    id: 'farm',
    name: 'Huerto de Bayas',
    desc: 'Cultiva Bayas Lumis para fabricar Pociones Vitales.',
    produces: 'berry',
    bonusLumis: 12,
    intervalSec: 11
  },
  {
    id: 'forge',
    name: 'Generador de Esencia',
    desc: 'Condensa Esencia Elemental y Madera para fabricar Súper/Ultra Esferas.',
    produces: 'essence',
    bonusLumis: 22,
    intervalSec: 14
  }
];

export const UPGRADES = [
  {
    id: 'glove',
    name: 'Guante Capturador',
    desc: 'Aumenta permanentemente tu tasa de captura y el daño elemental de tu equipo.',
    maxLevel: 3,
    costs: [110, 240, 420],
    bonusLabels: ['+15% captura y daño', '+30% captura y daño', '+50% captura y daño']
  },
  {
    id: 'boots',
    name: 'Botas de Exploradora',
    desc: 'Aumenta velocidad en mundo abierto, altura de salto y Salud máxima.',
    maxLevel: 3,
    costs: [100, 210, 360],
    bonusLabels: ['+14% vel · +30 HP', '+28% vel · +65 HP', '+42% vel · +110 HP']
  },
  {
    id: 'dash',
    name: 'Núcleo Turbo',
    desc: 'Reduce la recarga del Dash invulnerable (Q) y la Nova Especial (R).',
    maxLevel: 3,
    costs: [100, 220, 360],
    bonusLabels: ['-20% recarga', '-38% recarga', '-54% recarga']
  },
  {
    id: 'magnet',
    name: 'Imán y Fortuna',
    desc: 'Amplía el radio de recolección de orbes y multiplica los Lumis ganados.',
    maxLevel: 3,
    costs: [120, 240, 400],
    bonusLabels: ['+30% Lumis y radio', '+60% Lumis y radio', '+95% Lumis y radio']
  }
];

export function getUpgradeEffects(upgrades = {}) {
  const g = upgrades.glove || 0;
  const b = upgrades.boots || 0;
  const d = upgrades.dash || 0;
  const m = upgrades.magnet || 0;

  return {
    captureMult: [1.0, 1.15, 1.3, 1.5][Math.min(3, g)],
    damageMult: [1.0, 1.15, 1.3, 1.5][Math.min(3, g)],
    speedMult: [1.0, 1.14, 1.28, 1.42][Math.min(3, b)],
    jumpVel: [8.0, 8.6, 9.2, 9.8][Math.min(3, b)],
    bonusPlayerHp: [0, 30, 65, 110][Math.min(3, b)],
    dashCooldown: [1.3, 1.05, 0.82, 0.62][Math.min(3, d)],
    specialCooldown: [6.0, 4.8, 3.8, 2.8][Math.min(3, d)],
    pickupRadius: [1.6, 2.3, 3.0, 3.8][Math.min(3, m)],
    lumisMult: [1.0, 1.3, 1.6, 1.95][Math.min(3, m)]
  };
}

export const ACHIEVEMENTS = [
  { id: 'first_capture', title: 'Primera Captura', desc: 'Captura una ElemGirl salvaje con una LumiEsfera (C).', reward: 50 },
  { id: 'capture_10', title: 'Cazadora de Campo', desc: 'Captura 10 ElemGirls en el mundo abierto.', reward: 160 },
  { id: 'capture_30', title: 'Maestra de LumiEsferas', desc: 'Captura 30 ElemGirls en el mundo abierto.', reward: 420 },
  { id: 'capture_60', title: 'Coleccionista Suprema', desc: 'Captura 60 ElemGirls en el mundo abierto.', reward: 900 },
  { id: 'alpha_1', title: 'Caza-Alfas', desc: 'Derrota o captura a tu primera Jefa Alfa.', reward: 140 },
  { id: 'alpha_5', title: 'Leyenda de Alfas', desc: 'Vence o captura a 5 Jefas Alfa.', reward: 380 },
  { id: 'alpha_15', title: 'Azote de Titanes', desc: 'Vence o captura a 15 Jefas Alfa.', reward: 950 },
  { id: 'ko_20', title: 'Guerrera de Lumina', desc: 'Derrota 20 ElemGirls salvajes en combate.', reward: 180 },
  { id: 'ko_60', title: 'Campeona de Arena', desc: 'Derrota 60 ElemGirls salvajes en combate.', reward: 520 },
  { id: 'eff_25', title: 'Estratega Elemental', desc: 'Asesta 25 golpes Súper Eficaces (x1.5).', reward: 220 },
  { id: 'dodge_10', title: 'Instinto Ultra', desc: 'Realiza 10 Esquives Perfectos con Dash (Q).', reward: 260 },
  { id: 'craft_5', title: 'Artesana de Base', desc: 'Fabrica 5 lotes de objetos en la Forja.', reward: 90 },
  { id: 'craft_20', title: 'Maestra Armera', desc: 'Fabrica 20 lotes de objetos en la Forja.', reward: 320 },
  { id: 'base_full', title: 'Fábrica Activa', desc: 'Asigna compañeras a las 3 estaciones de la Base.', reward: 120 },
  { id: 'gather_15', title: 'Recolectora Experta', desc: 'Recolecta 15 nodos de Cristales, Madera o Bayas.', reward: 100 },
  { id: 'gather_60', title: 'Magnate de Recursos', desc: 'Recolecta 60 nodos de recursos en Lumina.', reward: 360 },
  { id: 'towers_all', title: 'Red de Torres', desc: 'Descubre los 5 biomas del mundo abierto.', reward: 150 },
  { id: 'first_coin', title: 'Primer Destello', desc: 'Recoge tu primer orbe de Lumis.', reward: 30 },
  { id: 'coin_120', title: 'Tormenta Dorada', desc: 'Recoge 120 orbes de Lumis en total.', reward: 180 },
  { id: 'combo_max', title: 'Racha Imparable', desc: 'Alcanza un Combo x4 recogiendo orbes.', reward: 75 },
  { id: 'dash_40', title: 'Reflejos Relámpago', desc: 'Ejecuta 40 impulsos Dash (Q).', reward: 95 },
  { id: 'photo_1', title: 'Postal Abierta', desc: 'Captura tu primera foto 3D (P).', reward: 45 },
  { id: 'photo_all', title: 'Exploradora Visual', desc: 'Captura fotos en los 5 biomas del mundo.', reward: 200 },
  { id: 'upgrader', title: 'Equipo Mejorado', desc: 'Instala tu primera mejora en el Taller.', reward: 60 },
  { id: 'max_upgrades', title: 'Arsenal Completo', desc: 'Lleva las 4 mejoras al nivel máximo (12/12).', reward: 400 },
  { id: 'collector_5', title: 'Escuadrón Inicial', desc: 'Reúne 5 ElemGirls en tu ElemDex.', reward: 120 },
  { id: 'collector_20', title: 'Consejo de Lumina', desc: 'Reúne 20 ElemGirls en tu ElemDex.', reward: 350 },
  { id: 'collector_50', title: 'Colección Dorada', desc: 'Reúne 50 ElemGirls en tu ElemDex.', reward: 800 },
  { id: 'collector_80', title: 'Casi Legendaria', desc: 'Reúne 80 ElemGirls en tu ElemDex.', reward: 1400 },
  { id: 'collector_100', title: 'Las Cien Almas', desc: 'Completa las 100 ElemGirls de la ElemDex.', reward: 3000 },
  { id: 'level_10', title: 'Vínculo Titánico', desc: 'Sube una compañera al Nivel 10.', reward: 450 },
  { id: 'campaign_clear', title: 'Leyenda de los 30 Capítulos', desc: 'Completa los 30 capítulos épicos de la campaña.', reward: 3500 }
];

export const CHALLENGES = [
  { id: 'ch_cap_1', title: 'Capturadora I', desc: 'Captura 3 ElemGirls salvajes.', metric: 'captures', target: 3, reward: 90, xp: 45 },
  { id: 'ch_cap_2', title: 'Capturadora II', desc: 'Captura 12 ElemGirls salvajes.', metric: 'captures', target: 12, reward: 240, xp: 110 },
  { id: 'ch_cap_3', title: 'Capturadora III', desc: 'Captura 30 ElemGirls salvajes.', metric: 'captures', target: 30, reward: 560, xp: 240 },
  { id: 'ch_cap_4', title: 'Capturadora IV', desc: 'Captura 60 ElemGirls salvajes.', metric: 'captures', target: 60, reward: 1100, xp: 420 },
  { id: 'ch_ko_1', title: 'Duelo Elemental I', desc: 'Vence a 8 ElemGirls salvajes en combate.', metric: 'defeats', target: 8, reward: 100, xp: 50 },
  { id: 'ch_ko_2', title: 'Duelo Elemental II', desc: 'Vence a 30 ElemGirls salvajes en combate.', metric: 'defeats', target: 30, reward: 320, xp: 150 },
  { id: 'ch_ko_3', title: 'Duelo Elemental III', desc: 'Vence a 75 ElemGirls salvajes en combate.', metric: 'defeats', target: 75, reward: 780, xp: 310 },
  { id: 'ch_eff_1', title: 'Ventaja de Tipo I', desc: 'Asesta 15 golpes Súper Eficaces (x1.5).', metric: 'effectiveHits', target: 15, reward: 160, xp: 80 },
  { id: 'ch_eff_2', title: 'Ventaja de Tipo II', desc: 'Asesta 60 golpes Súper Eficaces (x1.5).', metric: 'effectiveHits', target: 60, reward: 460, xp: 210 },
  { id: 'ch_dodge_1', title: 'Esquive Perfecto', desc: 'Ejecuta 8 Esquives Perfectos con Dash (Q).', metric: 'perfectDodges', target: 8, reward: 240, xp: 120 },
  { id: 'ch_alpha_1', title: 'Cazadora de Alfas I', desc: 'Vence o captura 2 Jefas Alfa.', metric: 'alphasCleared', target: 2, reward: 190, xp: 90 },
  { id: 'ch_alpha_2', title: 'Cazadora de Alfas II', desc: 'Vence o captura 8 Jefas Alfa.', metric: 'alphasCleared', target: 8, reward: 540, xp: 240 },
  { id: 'ch_alpha_3', title: 'Cazadora de Alfas III', desc: 'Vence o captura 20 Jefas Alfa.', metric: 'alphasCleared', target: 20, reward: 1250, xp: 480 },
  { id: 'ch_gather_1', title: 'Minería de Campo I', desc: 'Recolecta 10 nodos de recursos.', metric: 'nodesGathered', target: 10, reward: 95, xp: 45 },
  { id: 'ch_gather_2', title: 'Minería de Campo II', desc: 'Recolecta 50 nodos de recursos.', metric: 'nodesGathered', target: 50, reward: 340, xp: 160 },
  { id: 'ch_craft_1', title: 'Maestra de Forja I', desc: 'Fabrica 8 lotes en la Base.', metric: 'itemsCrafted', target: 8, reward: 160, xp: 80 },
  { id: 'ch_craft_2', title: 'Maestra de Forja II', desc: 'Fabrica 25 lotes en la Base.', metric: 'itemsCrafted', target: 25, reward: 480, xp: 220 },
  { id: 'ch_dash_1', title: 'Evasión Táctica', desc: 'Ejecuta 40 impulsos Dash (Q).', metric: 'dashes', target: 40, reward: 140, xp: 65 },
  { id: 'ch_coins_1', title: 'Cosecha de Lumis', desc: 'Recoge 100 orbes de Lumis en el mapa.', metric: 'totalCoins', target: 100, reward: 220, xp: 100 },
  { id: 'ch_special_1', title: 'Poder Desatado', desc: 'Usa la Nova Especial (R) 25 veces.', metric: 'specialsUsed', target: 25, reward: 220, xp: 100 },
  { id: 'ch_own_15', title: 'Equipo en Crecimiento', desc: 'Reúne 15 ElemGirls en tu ElemDex.', metric: 'ownedCount', target: 15, reward: 320, xp: 140 },
  { id: 'ch_own_50', title: 'Gran Gremio', desc: 'Reúne 50 ElemGirls en tu ElemDex.', metric: 'ownedCount', target: 50, reward: 980, xp: 360 },
  { id: 'ch_own_100', title: 'ElemDex Completa', desc: 'Reúne las 100 ElemGirls.', metric: 'ownedCount', target: 100, reward: 3200, xp: 1000 },
  { id: 'ch_chaps_10', title: 'Diez Capítulos', desc: 'Completa 10 capítulos de la campaña.', metric: 'chaptersCleared', target: 10, reward: 500, xp: 220 },
  { id: 'ch_chaps_20', title: 'Veinte Capítulos', desc: 'Completa 20 capítulos de la campaña.', metric: 'chaptersCleared', target: 20, reward: 1200, xp: 480 },
  { id: 'ch_chaps_30', title: 'Campeona Absoluta', desc: 'Completa los 30 capítulos épicos.', metric: 'chaptersCleared', target: 30, reward: 2800, xp: 1000 }
];

const BOUNTY_POOL = [
  { metric: 'captures', verb: 'Captura', unit: 'ElemGirls salvajes', base: 2, step: 1, rewardBase: 90 },
  { metric: 'defeats', verb: 'Derrota', unit: 'enemigas salvajes', base: 3, step: 2, rewardBase: 85 },
  { metric: 'effectiveHits', verb: 'Asesta', unit: 'golpes Súper Eficaces (x1.5)', base: 4, step: 2, rewardBase: 100 },
  { metric: 'nodesGathered', verb: 'Recolecta', unit: 'nodos de recursos', base: 4, step: 2, rewardBase: 75 },
  { metric: 'totalCoins', verb: 'Recoge', unit: 'orbes de Lumis', base: 8, step: 4, rewardBase: 70 },
  { metric: 'specialsUsed', verb: 'Usa', unit: 'Novas Especiales (R)', base: 3, step: 2, rewardBase: 85 },
  { metric: 'dashes', verb: 'Ejecuta', unit: 'esquives Dash (Q)', base: 6, step: 3, rewardBase: 65 },
  { metric: 'alphasCleared', verb: 'Vence/Captura', unit: 'Jefa Alfa', base: 1, step: 1, rewardBase: 155 },
  { metric: 'itemsCrafted', verb: 'Fabrica', unit: 'lotes en tu Base', base: 2, step: 1, rewardBase: 90 }
];

export function generateBountyTrio(round = 1, baselineStats = {}) {
  const trio = [];
  const count = BOUNTY_POOL.length;
  for (let i = 0; i < 3; i++) {
    const pick = BOUNTY_POOL[(round * 3 + i) % count];
    const tier = Math.floor((round - 1) / 2);
    const delta = pick.base + tier * pick.step;
    const reward = Math.round((pick.rewardBase + tier * 35) / 5) * 5;
    trio.push({
      id: `bounty-${round}-${i}`,
      title: `Encargo #${round}.${i + 1}`,
      desc: `${pick.verb} ${delta} ${pick.unit}.`,
      metric: pick.metric,
      startVal: baselineStats[pick.metric] || 0,
      targetDelta: delta,
      reward,
      xp: 45 + tier * 20,
      claimed: false
    });
  }
  return trio;
}

export const RARITIES = {
  normal: { id: 'normal', name: 'Normal', mult: 1.0, color: '#b8d8ff', badgeColor: '#7be3ff' },
  rare: { id: 'rare', name: 'Rara', mult: 1.25, color: '#c48aff', badgeColor: '#b46aff' },
  epic: { id: 'epic', name: 'Épica', mult: 1.55, color: '#ff8cf8', badgeColor: '#ff4db8' },
  legendary: { id: 'legendary', name: 'Legendaria', mult: 1.95, color: '#ffd46b', badgeColor: '#ffb300' },
  celestial: { id: 'celestial', name: 'Celestial', mult: 2.5, color: '#7befff', badgeColor: '#00e5ff' }
};

export const RARITY_ORDER = ['normal', 'rare', 'epic', 'legendary', 'celestial'];
export const RARITY_FRAGMENTS_REQ = {
  rare: 5,
  epic: 15,
  legendary: 35,
  celestial: 75
};
