import { VARIANT_RARITIES, getVariant, getVariantCollection, unlockVariant, getVariantPortraitStyle } from './variants.js';
import catalog from './catalog.json';
import { ElemWorld3D } from './world3d.js';
import { sfx } from './audio.js';
import { STORY_CHAPTERS } from './story.js';
import {
  TYPE_META,
  SPHERE_TYPES,
  CRAFT_RECIPES,
  BASE_STATIONS,
  UPGRADES,
  ACHIEVEMENTS,
  CHALLENGES,
  resolveElementType,
  getCharacterCombatStats,
  getCharacterPrice,
  getRarityLabel,
  getUpgradeEffects,
  generateBountyTrio
} from './economy.js';

const $ = (q) => document.querySelector(q);
const KEY = 'elemgirls-openworld-v5';
const SETTINGS_KEY = 'elemgirls-settings-v1';

const BIOME_NAMES = {
  base: 'Campamento Base',
  meadow: 'Pradera Oeste',
  coast: 'Costa Estelar',
  observatory: 'Observatorio Norte',
  crater: 'Cráter Sur'
};

const RESOURCE_LABELS = {
  crystal: 'Cristales',
  wood: 'Madera',
  berry: 'Bayas Lumis',
  essence: 'Esencia',
  sphere_basic: 'LumiEsfera',
  sphere_super: 'Súper Esfera',
  sphere_ultra: 'Ultra Esfera',
  potion: 'Poción Vital',
  lumis: 'Lumis'
};

const DIFFICULTIES = {
  relaxed: { lumis: 60, spheres: 5, mult: 1.0, dmgTaken: 0.75, desc: 'Comienzas con 60 Lumis, 5 LumiEsferas y recibes menos daño.' },
  standard: { lumis: 0, spheres: 3, mult: 1.0, dmgTaken: 1.0, desc: 'Empiezas desde cero (0 Lumis, Nv.1, 3 LumiEsferas) en mundo abierto.' },
  challenge: { lumis: 0, spheres: 3, mult: 1.4, dmgTaken: 1.35, desc: 'Empiezas desde cero, enemigos más agresivos y +40% Lumis.' }
};

function defaultSettings() {
  return {
    quality: 'high',
    cameraDist: 11.2,
    cameraSens: 1.0,
    showRadar: true,
    showHints: true,
    musicEnabled: sfx.musicEnabled,
    volume: 75,
    muted: sfx.muted
  };
}

let settings;
try {
  const savedSet = JSON.parse(localStorage.getItem(SETTINGS_KEY) || 'null');
  settings = { ...defaultSettings(), ...(savedSet || {}) };
} catch {
  settings = defaultSettings();
}

function freshState(starterId = 'EG-001', playerName = 'Exploradora', difficulty = 'standard') {
  const diff = DIFFICULTIES[difficulty] || DIFFICULTIES.standard;
  return {
    playerName: (playerName || 'Exploradora').trim().slice(0, 20) || 'Exploradora',
    difficulty: DIFFICULTIES[difficulty] ? difficulty : 'standard',
    pet: starterId,
    party: [starterId, null, null, null, null],
    activeSlot: 0,
    armyChetoMode: true,
    playerHp: 100,
    lumis: diff.lumis,
    pets: {
      [starterId]: { xp: 0, level: 1 }
    },
    variantFragments: 0,
    variantCollection: {},
    activeVariants: {},
    inventory: {
      sphere_basic: diff.spheres,
      sphere_super: 0,
      sphere_ultra: 0,
      potion: 1,
      crystal: 0,
      wood: 0,
      berry: 0,
      essence: 0
    },
    selectedSphere: 'basic',
    baseWorkers: {
      mine: null,
      farm: null,
      forge: null
    },
    hackiRecovery: { team: [], phase: 0, started: false, completed: false },
    day: 1,
    chapter: 0,
    story: {
      chapterIdx: 0,
      stepIdx: 0,
      coinProgress: 0,
      rareProgress: 0,
      dashProgress: 0,
      gatherProgress: 0,
      defeatProgress: 0,
      captureProgress: 0,
      alphaProgress: 0,
      specialProgress: 0,
      craftProgress: 0,
      effectiveProgress: 0,
      dodgeProgress: 0,
      lastCutsceneChap: 0,
      maxComboReached: 0,
      photoDone: false,
      completed: false
    },
    stats: {
      totalCoins: 0,
      rareCoins: 0,
      dashes: 0,
      captures: 0,
      defeats: 0,
      alphasCleared: 0,
      effectiveHits: 0,
      perfectDodges: 0,
      nodesGathered: 0,
      itemsCrafted: 0,
      specialsUsed: 0,
      photosTaken: 0,
      combo4Hits: 0,
      chaptersCleared: 0
    },
    photoZones: [],
    claimedChallenges: {},
    bountyRound: 1,
    bounties: generateBountyTrio(1, {}),
    zone: 'base',
    visitedBiomes: ['base'],
    upgrades: {},
    achievements: {},
    last: Date.now()
  };
}

function hasSavedGame() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return false;
    const parsed = JSON.parse(raw);
    return Boolean(parsed && parsed.pets && Object.keys(parsed.pets).length > 0);
  } catch {
    return false;
  }
}

let s;
try {
  const saved = JSON.parse(localStorage.getItem(KEY) || 'null');
  if (saved && saved.pets && Object.keys(saved.pets).length > 0) {
    const base = freshState(saved.pet || 'EG-001', saved.playerName || 'Exploradora', saved.difficulty || 'standard');
    const mergedStats = { ...base.stats, ...(saved.stats || {}) };
    const party = Array.isArray(saved.party)
      ? (saved.party.length >= 5 ? saved.party.slice(0, 5) : [...saved.party, ...Array(5 - saved.party.length).fill(null)])
      : [saved.pet || 'EG-001', null, null, null, null];
    const armyChetoMode = saved.armyChetoMode !== undefined ? Boolean(saved.armyChetoMode) : true;
    s = {
      ...base,
      ...saved,
      party,
      armyChetoMode,
      inventory: { ...base.inventory, ...(saved.inventory || {}) },
      baseWorkers: { ...base.baseWorkers, ...(saved.baseWorkers || {}) },
      hackiRecovery: {
        ...base.hackiRecovery,
        ...(saved.hackiRecovery || {}),
        team: Array.isArray(saved.hackiRecovery?.team) ? saved.hackiRecovery.team.slice(0, 3) : []
      },
      story: { ...base.story, ...(saved.story || {}) },
      stats: mergedStats,
      photoZones: Array.isArray(saved.photoZones) ? saved.photoZones : [],
      claimedChallenges: { ...(saved.claimedChallenges || {}) },
      bountyRound: saved.bountyRound || 1,
      bounties: Array.isArray(saved.bounties) && saved.bounties.length === 3
        ? saved.bounties
        : generateBountyTrio(saved.bountyRound || 1, mergedStats),
      upgrades: { ...(saved.upgrades || {}) },
      achievements: { ...(saved.achievements || {}) },
      visitedBiomes: Array.isArray(saved.visitedBiomes) && saved.visitedBiomes.length ? saved.visitedBiomes : ['base']
    };
  } else {
    s = freshState();
  }
} catch {
  s = freshState();
}

if (!Number.isFinite(s.variantFragments)) s.variantFragments = 0;
if (!s.variantCollection || typeof s.variantCollection !== 'object') s.variantCollection = {};
if (!s.activeVariants || typeof s.activeVariants !== 'object') s.activeVariants = {};
const getPet = (id = s.pet) => catalog.find((x) => x.id === id) || catalog[0];
const getOwnedCharacters = () => catalog.filter((x) => Boolean(s.pets[x.id]));
const getPetStats = (id = s.pet) => {
  if (!s.pets[id]) s.pets[id] = { xp: 0, level: 1 };
  return s.pets[id];
};
const getPetMaxHp = (id = s.pet) => {
  const c = getPet(id);
  const st = getPetStats(id);
  const baseMax = getCharacterCombatStats(c, st.level || 1, false).maxHp;
  return baseMax + (getUpgradeEffects(s.upgrades).bonusPlayerHp || 0);
};
const getPetHp = (id = s.pet) => {
  const st = getPetStats(id);
  const maxHp = getPetMaxHp(id);
  if (typeof st.hp !== 'number' || Number.isNaN(st.hp)) st.hp = maxHp;
  st.hp = Math.min(maxHp, Math.max(0, st.hp));
  return st.hp;
};
const setPetHp = (id, hpVal) => {
  const st = getPetStats(id);
  const maxHp = getPetMaxHp(id);
  st.hp = Math.min(maxHp, Math.max(0, Math.round(hpVal)));
  return st.hp;
};
const syncArmySquadToWorld = () => {
  if (typeof world === 'undefined' || inMenu) return;
  if (!Array.isArray(s.party)) s.party = [s.pet, null, null, null, null];
  const squad = [];
  for (let i = 0; i < 5; i++) {
    const charId = s.party[i];
    if (charId && s.pets[charId]) {
      const char = { ...getPet(charId), activeVariant: s.activeVariants?.[charId] || 'normal' };
      const lvl = getPetStats(charId).level;
      const hp = getPetHp(charId);
      const maxHp = getPetMaxHp(charId);
      squad.push({
        slotIndex: i,
        character: char,
        level: lvl,
        currentHp: hp,
        maxHp: maxHp,
        isAlive: hp > 0
      });
    }
  }
  if (squad.length === 0) {
    const fallbackChar = { ...getPet(), activeVariant: s.activeVariants?.[s.pet] || 'normal' };
    squad.push({
      slotIndex: 0,
      character: fallbackChar,
      level: getPetStats().level,
      currentHp: getPetHp(),
      maxHp: getPetMaxHp(),
      isAlive: getPetHp() > 0
    });
  }
  world.setArmySquad(squad, Boolean(s.armyChetoMode));
};
const syncActiveCharacterToWorld = syncArmySquadToWorld;

function toggleChetoMode() {
  s.armyChetoMode = !s.armyChetoMode;
  if (typeof world !== 'undefined') {
    world.setArmyChetoMode(s.armyChetoMode);
  }
  if (s.armyChetoMode) {
    sfx.action();
    notify('⭐ ¡Modo Ejército Cheto ACTIVADO! Daño x3, Nova Sincronizada y Auto-Regeneración.');
  } else {
    sfx.menuSelect();
    notify('Modo Ejército Estándar activado.');
  }
  save();
  updateHUD();
}

function recruitChetoArmy() {
  const eliteTeam = ['EG-001', 'EG-007', 'EG-015', 'EG-022', 'EG-030'];
  eliteTeam.forEach((id) => {
    if (!s.pets[id]) {
      s.pets[id] = { xp: 0, level: 10 };
    } else {
      s.pets[id].level = Math.max(s.pets[id].level || 1, 10);
    }
    const maxHp = getPetMaxHp(id);
    setPetHp(id, maxHp);
  });

  s.party = [...eliteTeam];
  s.activeSlot = 0;
  s.pet = 'EG-001';
  s.armyChetoMode = true;

  if (s.inventory) {
    s.inventory.potion = Math.max(s.inventory.potion || 0, 5);
    s.inventory.sphere_ultra = Math.max(s.inventory.sphere_ultra || 0, 5);
  }

  syncArmySquadToWorld();
  sfx.heal();
  notify('⭐ ¡Ejército Cheto (5 ElemGirls Nv.10) en formación 3D listo para el combate!');
  say('¡Mi Comandante! Las 5 guerreras elementales están en posición de combate. ¡Vamos a arrasar!');
  save();
  updateHUD();
  renderCatalog();
}
const getAssignedWorkerCount = () => Object.values(s.baseWorkers || {}).filter(Boolean).length;
const portraitSrc = (c) => c.image || `./characters/${c.id}.svg`;

const HACKI_RECOVERY_PHASES = [
  { title: '1. Diagnóstico del núcleo', system: 'Núcleo de energía inestable', task: 'Localizar el origen de los pulsos que interrumpen el sistema.', line: (name) => `${name}: Estoy leyendo las señales... ¡Encontré el patrón! El núcleo está recibiendo pulsos desordenados.` },
  { title: '2. Reparación del código', system: 'Secuencia de código corrupta', task: 'Reconstruir la secuencia de instrucciones de Hacki.', line: (name) => `${name}: Ya aislé la secuencia defectuosa. Voy a reconstruirla sin tocar los recuerdos de Hacki.` },
  { title: '3. Recuperación de memoria', system: 'Índice de recuerdos fragmentado', task: 'Restaurar las conexiones entre recuerdos y registros.', line: (name) => `${name}: ¡Los recuerdos siguen aquí! Solo estaban desconectados. Estoy ordenando sus referencias.` },
  { title: '4. Verificación final', system: 'Puente de conexión fuera de sincronía', task: 'Comprobar que todos los módulos vuelvan a comunicarse.', line: (name) => `${name}: Prueba completada. Los módulos responden y Hacki vuelve a estar estable.` }
];
const rewardMultiplier = () => (DIFFICULTIES[s.difficulty]?.mult || 1.0);
const dmgTakenMult = () => (DIFFICULTIES[s.difficulty]?.dmgTaken || 1.0);

let ownershipFilter = 'all';
let workshopTab = 'base';
let comboCount = 0;
let lastCoinTime = 0;
let comboTimer = 0;
let inMenu = true;
let selectedStarterId = s.pet || 'EG-001';
let selectedDifficulty = s.difficulty || 'standard';

function save() {
  s.last = Date.now();
  localStorage.setItem(KEY, JSON.stringify(s));
}

function saveSettings() {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}

function notify(msg) {
  const el = $('#toast');
  if (!el) return;
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(notify.timer);
  notify.timer = setTimeout(() => el.classList.remove('show'), 2600);
}

function spawnWorldPopup(text, sx, sy, color = '#ffd46b') {
  const host = $('#world-popups');
  if (!host || inMenu) return;
  const el = document.createElement('span');
  el.className = 'world-popup';
  el.textContent = text;
  el.style.left = `${Math.round(sx)}px`;
  el.style.top = `${Math.round(sy)}px`;
  el.style.color = color;
  host.appendChild(el);
  window.setTimeout(() => el.remove(), 950);
}

function showCelebration(kicker, title, rewardText = '') {
  const banner = $('#celebration-banner');
  if (!banner) return;
  $('#celeb-kicker').textContent = kicker;
  $('#celeb-title').textContent = title;
  $('#celeb-reward').textContent = rewardText;
  banner.classList.remove('hidden');
  requestAnimationFrame(() => banner.classList.add('show'));
  clearTimeout(showCelebration.timer);
  showCelebration.timer = window.setTimeout(() => {
    banner.classList.remove('show');
    window.setTimeout(() => banner.classList.add('hidden'), 260);
  }, 3200);
}

function unlockAchievement(id) {
  if (!s.achievements) s.achievements = {};
  if (s.achievements[id]) return false;
  const ach = ACHIEVEMENTS.find((a) => a.id === id);
  if (!ach) return false;
  s.achievements[id] = Date.now();
  s.lumis += ach.reward;
  sfx.achievement();
  showCelebration('LOGRO DESBLOQUEADO', ach.title, `+${ach.reward} Lumis`);
  save();
  updateHUD();
  renderWorkshop();
  return true;
}

function getMetricValue(metric) {
  if (metric === 'ownedCount') return Object.keys(s.pets || {}).length;
  if (metric === 'chaptersCleared') {
    return s.story?.completed ? STORY_CHAPTERS.length : (s.story?.chapterIdx || 0);
  }
  return s.stats?.[metric] || 0;
}

function getTotalUpgradeLevels() {
  return Object.values(s.upgrades || {}).reduce((acc, v) => acc + (v || 0), 0);
}

function checkAchievements() {
  const st = s.stats || {};
  const ownedCount = Object.keys(s.pets || {}).length;
  const maxLvl = Math.max(1, ...Object.values(s.pets || {}).map((p) => p.level || 1));
  const totalUpgrades = getTotalUpgradeLevels();

  if ((st.captures || 0) >= 1) unlockAchievement('first_capture');
  if ((st.captures || 0) >= 10) unlockAchievement('capture_10');
  if ((st.captures || 0) >= 30) unlockAchievement('capture_30');
  if ((st.captures || 0) >= 60) unlockAchievement('capture_60');
  if ((st.alphasCleared || 0) >= 1) unlockAchievement('alpha_1');
  if ((st.alphasCleared || 0) >= 5) unlockAchievement('alpha_5');
  if ((st.alphasCleared || 0) >= 15) unlockAchievement('alpha_15');
  if ((st.defeats || 0) >= 20) unlockAchievement('ko_20');
  if ((st.defeats || 0) >= 60) unlockAchievement('ko_60');
  if ((st.effectiveHits || 0) >= 25) unlockAchievement('eff_25');
  if ((st.perfectDodges || 0) >= 10) unlockAchievement('dodge_10');
  if ((st.itemsCrafted || 0) >= 5) unlockAchievement('craft_5');
  if ((st.itemsCrafted || 0) >= 20) unlockAchievement('craft_20');
  if (getAssignedWorkerCount() >= 3) unlockAchievement('base_full');
  if ((st.nodesGathered || 0) >= 15) unlockAchievement('gather_15');
  if ((st.nodesGathered || 0) >= 60) unlockAchievement('gather_60');
  if ((s.visitedBiomes || []).length >= 5) unlockAchievement('towers_all');
  if ((st.totalCoins || 0) >= 1) unlockAchievement('first_coin');
  if ((st.totalCoins || 0) >= 120) unlockAchievement('coin_120');
  if ((st.dashes || 0) >= 40) unlockAchievement('dash_40');
  if ((st.photosTaken || 0) >= 1) unlockAchievement('photo_1');
  if ((s.photoZones || []).length >= 5) unlockAchievement('photo_all');
  if (totalUpgrades >= 1) unlockAchievement('upgrader');
  if (totalUpgrades >= 12) unlockAchievement('max_upgrades');
  if (ownedCount >= 5) unlockAchievement('collector_5');
  if (ownedCount >= 20) unlockAchievement('collector_20');
  if (ownedCount >= 50) unlockAchievement('collector_50');
  if (ownedCount >= 80) unlockAchievement('collector_80');
  if (ownedCount >= 100) unlockAchievement('collector_100');
  if (maxLvl >= 10) unlockAchievement('level_10');
  if (s.story?.completed) unlockAchievement('campaign_clear');
}

function say(msg, speakerName = getPet().name) {
  $('#dialogue-speaker').textContent = speakerName;
  $('#dialogue').textContent = msg;
}

function awardXp(xpGain) {
  const st = getPetStats();
  st.xp += xpGain;
  let leveledUp = false;
  while (st.xp >= 100) {
    st.xp -= 100;
    st.level += 1;
    s.lumis += 45;
    setPetHp(s.pet, getPetMaxHp(s.pet));
    leveledUp = true;
    sfx.levelUp();
    showCelebration('¡SUBIDA DE NIVEL!', `${getPet().name} · Nv.${st.level}`, '+45 Lumis · HP 100%');
    if (typeof world !== 'undefined' && world.companionGroup) {
      world.emitWorldPopup(world.companionGroup.position.clone().setY(2.2), `★ Nivel ${st.level}!`, '#ffd46b');
    }
  }
  if (leveledUp) {
    if (typeof world !== 'undefined') world.activePetLevel = st.level;
    checkAchievements();
    evaluateStoryProgress();
  }
}

function getActiveChapter() {
  if (s.story.completed) return null;
  return STORY_CHAPTERS[s.story.chapterIdx] || null;
}

function getActiveStep() {
  const chap = getActiveChapter();
  if (!chap) return null;
  return chap.steps[s.story.stepIdx] || null;
}

function formatStepLabel(step) {
  if (!step) return '';
  if (step.type === 'gather_nodes') return `${step.label} (${Math.min(step.targetCount, s.story.gatherProgress || 0)}/${step.targetCount})`;
  if (step.type === 'defeat_wild') return `${step.label} (${Math.min(step.targetCount, s.story.defeatProgress || 0)}/${step.targetCount})`;
  if (step.type === 'capture_wild') return `${step.label} (${Math.min(step.targetCount, s.story.captureProgress || 0)}/${step.targetCount})`;
  if (step.type === 'clear_alpha') return `${step.label} (${Math.min(step.targetCount, s.story.alphaProgress || 0)}/${step.targetCount})`;
  if (step.type === 'effective_hits') return `${step.label} (${Math.min(step.targetCount, s.story.effectiveProgress || 0)}/${step.targetCount})`;
  if (step.type === 'perfect_dodge') return `${step.label} (${Math.min(step.targetCount, s.story.dodgeProgress || 0)}/${step.targetCount})`;
  if (step.type === 'assign_base') return `${step.label} (${Math.min(step.targetCount, getAssignedWorkerCount())}/${step.targetCount})`;
  if (step.type === 'craft_item') return `${step.label} (${Math.min(step.targetCount, s.story.craftProgress || 0)}/${step.targetCount})`;
  if (step.type === 'use_special') return `${step.label} (${Math.min(step.targetCount, s.story.specialProgress || 0)}/${step.targetCount})`;
  if (step.type === 'collect_coins') return `${step.label} (${Math.min(step.targetCount, s.story.coinProgress || 0)}/${step.targetCount})`;
  if (step.type === 'collect_rare') return `${step.label} (${Math.min(step.targetCount, s.story.rareProgress || 0)}/${step.targetCount})`;
  if (step.type === 'use_dash') return `${step.label} (${Math.min(step.targetCount, s.story.dashProgress || 0)}/${step.targetCount})`;
  if (step.type === 'combo') return `${step.label} (x${Math.min(step.targetCombo, s.story.maxComboReached || 0)}/x${step.targetCombo})`;
  if (step.type === 'upgrade_level') return `${step.label} (${Math.min(step.targetTotal, getTotalUpgradeLevels())}/${step.targetTotal})`;
  if (step.type === 'own_count') return `${step.label} (${Math.min(step.targetCount, Object.keys(s.pets).length)}/${step.targetCount})`;
  if (step.type === 'pet_level') return `${step.label} (Nv.${getPetStats().level}/${step.targetLevel})`;
  return step.label;
}

function showChapterCutscene(chap) {
  if (!chap || inMenu) return;
  const box = $('#chapter-cutscene');
  if (!box) return;
  const pet = getPet();
  s.story.lastCutsceneChap = chap.id;
  $('#cut-portrait').src = portraitSrc(pet);
  $('#cut-act').textContent = chap.act || 'Campaña de Lumina';
  $('#cut-title').textContent = `Capítulo ${String(chap.id).padStart(2, '0')} · ${chap.title}`;
  $('#cut-dialogue').textContent = chap.dialogue ? `«${chap.dialogue}»` : '';
  $('#cut-summary').textContent = chap.summary || '';
  box.classList.remove('hidden');
  sfx.chapterFanfare();
  save();
}

function closeChapterCutscene() {
  const box = $('#chapter-cutscene');
  if (box) box.classList.add('hidden');
}

function syncWorldStoryObjective() {
  if (typeof world === 'undefined' || inMenu) return;
  world.setStoryObjective(getActiveStep());
}

function advanceStoryStep() {
  const chap = getActiveChapter();
  if (!chap) return;
  s.story.stepIdx += 1;
  s.story.coinProgress = 0;
  s.story.rareProgress = 0;
  s.story.dashProgress = 0;
  s.story.gatherProgress = 0;
  s.story.defeatProgress = 0;
  s.story.captureProgress = 0;
  s.story.alphaProgress = 0;
  s.story.specialProgress = 0;
  s.story.craftProgress = 0;
  s.story.effectiveProgress = 0;
  s.story.dodgeProgress = 0;
  s.story.maxComboReached = 0;
  s.story.photoDone = false;

  if (s.story.stepIdx >= chap.steps.length) {
    s.lumis += chap.rewardLumis;
    awardXp(chap.rewardXp);
    s.day += 1;
    if (s.stats) s.stats.chaptersCleared = Math.max(s.stats.chaptersCleared || 0, chap.id);
    sfx.captureSuccess();
    showCelebration(`CAPÍTULO ${chap.id} COMPLETADO`, chap.title, `+${chap.rewardLumis} Lumis`);
    say(`¡Lo logramos, ${s.playerName}! Completamos "${chap.title}" (+${chap.rewardLumis} Lumis).`);

    s.story.chapterIdx += 1;
    s.story.stepIdx = 0;
    if (s.story.chapterIdx >= STORY_CHAPTERS.length) {
      s.story.completed = true;
      s.story.chapterIdx = STORY_CHAPTERS.length - 1;
      unlockAchievement('campaign_clear');
    } else {
      const nextChap = STORY_CHAPTERS[s.story.chapterIdx];
      setTimeout(() => {
        showChapterCutscene(nextChap);
      }, 1500);
    }
  } else {
    sfx.action();
    const nextStep = getActiveStep();
    if (nextStep) notify(`Nuevo objetivo: ${nextStep.label}`);
  }

  s.chapter = s.story.completed ? STORY_CHAPTERS.length : s.story.chapterIdx;
  save();
  checkAchievements();
  evaluateStoryProgress();
  syncWorldStoryObjective();
  updateHUD();
}

function evaluateStoryProgress() {
  const step = getActiveStep();
  if (!step) return;

  if (step.type === 'visit_zone' && s.zone === step.zone) advanceStoryStep();
  else if (step.type === 'gather_nodes' && (s.story.gatherProgress || 0) >= step.targetCount) advanceStoryStep();
  else if (step.type === 'defeat_wild' && (s.story.defeatProgress || 0) >= step.targetCount) advanceStoryStep();
  else if (step.type === 'capture_wild' && (s.story.captureProgress || 0) >= step.targetCount) advanceStoryStep();
  else if (step.type === 'clear_alpha' && (s.story.alphaProgress || 0) >= step.targetCount) advanceStoryStep();
  else if (step.type === 'effective_hits' && (s.story.effectiveProgress || 0) >= step.targetCount) advanceStoryStep();
  else if (step.type === 'perfect_dodge' && (s.story.dodgeProgress || 0) >= step.targetCount) advanceStoryStep();
  else if (step.type === 'assign_base' && getAssignedWorkerCount() >= step.targetCount) advanceStoryStep();
  else if (step.type === 'craft_item' && (s.story.craftProgress || 0) >= step.targetCount) advanceStoryStep();
  else if (step.type === 'use_special' && (s.story.specialProgress || 0) >= step.targetCount) advanceStoryStep();
  else if (step.type === 'collect_coins' && (s.story.coinProgress || 0) >= step.targetCount) advanceStoryStep();
  else if (step.type === 'collect_rare' && (s.story.rareProgress || 0) >= step.targetCount) advanceStoryStep();
  else if (step.type === 'use_dash' && (s.story.dashProgress || 0) >= step.targetCount) advanceStoryStep();
  else if (step.type === 'combo' && (s.story.maxComboReached || 0) >= step.targetCombo) advanceStoryStep();
  else if (step.type === 'upgrade_level' && getTotalUpgradeLevels() >= step.targetTotal) advanceStoryStep();
  else if (step.type === 'take_photo' && s.story.photoDone) advanceStoryStep();
  else if (step.type === 'own_count' && Object.keys(s.pets).length >= step.targetCount) advanceStoryStep();
  else if (step.type === 'pet_level' && getPetStats().level >= step.targetLevel) advanceStoryStep();
}

function updateComboBadge() {
  const badge = $('#combo-badge');
  if (!badge) return;
  if (comboCount >= 2) {
    badge.textContent = `x${comboCount}`;
    badge.classList.remove('hidden');
  } else {
    badge.classList.add('hidden');
  }
}

function syncBaseWorkersToWorld() {
  if (typeof world === 'undefined' || inMenu) return;
  const list = [];
  for (const st of BASE_STATIONS) {
    const cid = s.baseWorkers?.[st.id];
    if (cid && s.pets[cid]) {
      const char = getPet(cid);
      list.push({ stationId: st.id, character: char });
    }
  }
  world.setBaseWorkers(list);
}

function switchPartySlot(slotIdx) {
  const charId = s.party?.[slotIdx];
  if (!charId || !s.pets[charId]) {
    notify(`Espacio [${slotIdx + 1}] vacío. Captura o asigna desde ElemDex.`);
    return;
  }
  s.activeSlot = slotIdx;
  s.pet = charId;
  const char = getPet(charId);
  const alive = getPetHp(charId) > 0;
  syncActiveCharacterToWorld();
  if (!alive) {
    sfx.error();
    notify(`¡${char.name} está debilitada (0 HP)! Usa Poción (V) o cúrala en la Base/Torre.`);
  } else {
    sfx.action();
    say(`¡Adelante, ${char.name}! (${TYPE_META[resolveElementType(char)]?.label || 'Arte'})`);
  }
  save();
  updateHUD();
}

function assignToPartySlot(charId, slotIdx) {
  if (!s.pets[charId]) return;
  if (!Array.isArray(s.party) || s.party.length < 5) {
    s.party = [...(s.party || [s.pet]), ...Array(Math.max(0, 5 - (s.party?.length || 0))).fill(null)].slice(0, 5);
  }
  const prevIdx = s.party.indexOf(charId);
  if (prevIdx !== -1 && prevIdx !== slotIdx) {
    s.party[prevIdx] = s.party[slotIdx] || null;
  }
  s.party[slotIdx] = charId;
  if (s.activeSlot === slotIdx || !s.pets[s.pet]) {
    s.activeSlot = slotIdx;
    s.pet = charId;
  }
  syncArmySquadToWorld();
  sfx.action();
  notify(`${getPet(charId).name} asignada al Equipo [${slotIdx + 1}].`);
  save();
  updateHUD();
  renderCatalog();
}

function cycleActiveSphere() {
  const order = ['basic', 'super', 'ultra'];
  const curIdx = order.indexOf(s.selectedSphere || 'basic');
  s.selectedSphere = order[(curIdx + 1) % order.length];
  sfx.menuSelect();
  save();
  updateHUD();
}

function triggerCaptureThrow() {
  if (inMenu) return;
  let type = s.selectedSphere || 'basic';
  const key = `sphere_${type}`;
  if ((s.inventory?.[key] || 0) <= 0) {
    const fallback = ['basic', 'super', 'ultra'].find((t) => (s.inventory?.[`sphere_${t}`] || 0) > 0);
    if (!fallback) {
      sfx.error();
      notify('Sin LumiEsferas. Recolecta Cristales/Madera y fabrica en tu Base.');
      return;
    }
    type = fallback;
    s.selectedSphere = type;
  }
  const thrown = world.throwCaptureSphere(type);
  if (thrown) {
    s.inventory[`sphere_${type}`] = Math.max(0, (s.inventory[`sphere_${type}`] || 0) - 1);
    save();
    updateHUD();
  }
}

function useVitalPotion() {
  if (inMenu) return;
  if ((s.inventory?.potion || 0) <= 0) {
    sfx.error();
    notify('No tienes Pociones Vitales. Fabrícalas con Bayas Lumis en la Base.');
    return;
  }
  const partyIds = (Array.isArray(s.party) ? s.party : [s.pet]).filter((id) => Boolean(id && s.pets[id]));
  const targetIds = partyIds.length ? partyIds : [s.pet];
  const needsHeal = targetIds.some((id) => getPetHp(id) < getPetMaxHp(id));
  if (!needsHeal) {
    notify('Tu equipo de ElemGirls ya está al 100% de salud.');
    return;
  }

  s.inventory.potion -= 1;
  let revivedAny = false;
  targetIds.forEach((id) => {
    const prev = getPetHp(id);
    const maxHp = getPetMaxHp(id);
    if (prev <= 0) revivedAny = true;
    setPetHp(id, prev + Math.round(maxHp * 0.65));
  });
  syncActiveCharacterToWorld();
  sfx.heal();
  const fxPos = world.companionReady && world.companionGroup ? world.companionGroup.position : world.playerGroup?.position;
  if (fxPos) {
    world.spawnBurst(fxPos.clone().setY(fxPos.y + 1.1), 0x8de0ad);
    world.emitWorldPopup(fxPos.clone().setY(fxPos.y + 2.0), revivedAny ? '¡REVIVIDA +65%!' : '+65% HP Equipo', '#8de0ad');
  }
  notify(revivedAny ? '¡Poción Vital usada! Equipo revivido y curado.' : '¡Poción Vital usada! Salud del equipo restaurada.');
  save();
  updateHUD();
}

function drawRadar(state) {
  const canvas = $('#radar-canvas');
  if (!canvas || !settings.showRadar) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const w = canvas.width;
  const h = canvas.height;
  const cx = w / 2;
  const cy = h / 2;
  const radius = w * 0.44;
  const bounds = Math.max(10, state.bounds || 74);
  const scale = radius / bounds;

  ctx.clearRect(0, 0, w, h);

  ctx.strokeStyle = 'rgba(123, 227, 255, 0.16)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(cx, cy, radius * 0.5, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(cx - radius, cy);
  ctx.lineTo(cx + radius, cy);
  ctx.moveTo(cx, cy - radius);
  ctx.lineTo(cx, cy + radius);
  ctx.stroke();

  // Resources (small emerald dots)
  for (const res of state.resources || []) {
    ctx.fillStyle = '#5ee8a2';
    ctx.fillRect(cx + res.x * scale - 1.3, cy + res.z * scale - 1.3, 2.6, 2.6);
  }

  // Coins
  for (const coin of state.coins || []) {
    ctx.fillStyle = coin.rare ? '#7be3ff' : '#ffd46b';
    ctx.beginPath();
    ctx.arc(cx + coin.x * scale, cy + coin.z * scale, coin.rare ? 2.5 : 1.7, 0, Math.PI * 2);
    ctx.fill();
  }

  // Wild creatures & Alpha Bosses
  for (const wild of state.wilds || []) {
    ctx.fillStyle = wild.alpha ? '#ff4d6d' : '#ff9f66';
    ctx.beginPath();
    ctx.arc(cx + wild.x * scale, cy + wild.z * scale, wild.alpha ? 3.8 : 2.3, 0, Math.PI * 2);
    ctx.fill();
  }

  if (state.storyTarget) {
    const sx = cx + Math.max(-radius, Math.min(radius, state.storyTarget.x * scale));
    const sz = cy + Math.max(-radius, Math.min(radius, state.storyTarget.z * scale));
    ctx.fillStyle = '#ff6ec7';
    ctx.strokeStyle = '#ffd46b';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(sx, sz - 5);
    ctx.lineTo(sx + 5, sz);
    ctx.lineTo(sx, sz + 5);
    ctx.lineTo(sx - 5, sz);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  if (state.companion) {
    ctx.fillStyle = '#8de0ad';
    ctx.beginPath();
    ctx.arc(cx + state.companion.x * scale, cy + state.companion.z * scale, 2.8, 0, Math.PI * 2);
    ctx.fill();
  }

  if (state.player) {
    const px = cx + state.player.x * scale;
    const pz = cy + state.player.z * scale;
    ctx.save();
    ctx.translate(px, pz);
    ctx.rotate(-state.player.yaw);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(0, 5);
    ctx.lineTo(-3.6, -3.6);
    ctx.lineTo(3.6, -3.6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

function renderPartySlots() {
  const host = $('#party-slots');
  if (!host) return;
  if (!Array.isArray(s.party) || s.party.length < 5) {
    s.party = [...(s.party || [s.pet]), ...Array(Math.max(0, 5 - (s.party?.length || 0))).fill(null)].slice(0, 5);
  }
  const slots = s.party;
  host.innerHTML = [0, 1, 2, 3, 4].map((idx) => {
    const id = slots[idx];
    const isActive = idx === (s.activeSlot || 0);
    if (!id || !s.pets[id]) {
      return `
        <button class="party-slot empty" data-party-slot="${idx}" type="button" title="Espacio ${idx + 1} vacío (captura o asigna en ElemDex)">
          <span class="party-slot-key">[${idx + 1}]</span>
          <span class="party-slot-name">+ Vacío</span>
        </button>
      `;
    }
    const c = getPet(id);
    const st = getPetStats(id);
    const hp = getPetHp(id);
    const maxHp = getPetMaxHp(id);
    const hpPct = Math.round((hp / Math.max(1, maxHp)) * 100);
    const isKo = hp <= 0;
    const typeMeta = TYPE_META[resolveElementType(c)];
    return `
      <button class="party-slot ${isActive ? 'active' : ''} ${isKo ? 'ko' : ''}" data-party-slot="${idx}" type="button" title="${c.name} · Nv.${st.level} · ${hp}/${maxHp} HP · ${typeMeta?.label || 'Arte'} (Tecla ${idx + 1})">
        <img src="${portraitSrc(c)}" alt="${c.name}" referrerpolicy="no-referrer">
        <div class="party-slot-info">
          <div class="party-slot-top">
            <span class="party-slot-key">[${idx + 1}]</span>
            <span class="party-slot-name">${c.name}</span>
            ${isKo ? '<span class="party-ko-tag">K.O.</span>' : ''}
          </div>
          <div class="party-slot-hp"><span style="width:${hpPct}%"></span></div>
        </div>
      </button>
    `;
  }).join('');
}

function updateStoryUI() {
  const chap = getActiveChapter();
  const step = getActiveStep();

  if (s.story.completed || !chap) {
    $('#quest-kicker').textContent = 'CAMPAÑA COMPLETADA';
    $('#quest-title').textContent = 'Campeona de Lumina';
    $('#quest-step-label').textContent = 'Explora el mundo abierto, captura las 100 ElemGirls o reinicia.';
    $('#quest-bar-fill').style.width = '100%';
    $('#quest-goto-zone').classList.add('hidden');

    $('#chapter-num').textContent = '★';
    $('#chapter-title').textContent = `Campaña completada (${STORY_CHAPTERS.length} / ${STORY_CHAPTERS.length})`;
    $('#chapter-state').textContent = 'Todos los biomas de Lumina dominados';
    $('#story-button').textContent = 'Reiniciar campaña';
    $('#story-text').textContent = `¡Has completado los ${STORY_CHAPTERS.length} capítulos por el mundo abierto de Lumina!`;
    $('#story-steps-list').innerHTML = '<div class="step-row done"><span>✓ Todos los objetivos completados</span><strong>100%</strong></div>';
  } else {
    const totalSteps = chap.steps.length;
    const pct = Math.round((s.story.stepIdx / totalSteps) * 100);
    $('#quest-kicker').textContent = `CAP. ${chap.id}/${STORY_CHAPTERS.length} · ${chap.difficulty.toUpperCase()}`;
    $('#quest-title').textContent = chap.title;
    $('#quest-step-label').textContent = formatStepLabel(step);
    $('#quest-bar-fill').style.width = `${pct}%`;

    const gotoBtn = $('#quest-goto-zone');
    if (step && step.zone && step.zone !== s.zone) {
      gotoBtn.textContent = `Ir a ${BIOME_NAMES[step.zone] || step.zone}`;
      gotoBtn.dataset.targetZone = step.zone;
      gotoBtn.classList.remove('hidden');
    } else {
      gotoBtn.classList.add('hidden');
    }

      $('#chapter-num').textContent = String(chap.id).padStart(2, '0');
    $('#chapter-title').textContent = `${chap.title} (${chap.difficulty})`;
    $('#chapter-state').textContent = `${chap.act} · Paso ${s.story.stepIdx + 1} / ${totalSteps} · +${chap.rewardLumis} Lumis`;
    $('#story-button').textContent = 'Seguir jugando en 3D';
    $('#story-text').textContent = chap.summary;

    $('#story-steps-list').innerHTML = chap.steps.map((st, idx) => {
      const isDone = idx < s.story.stepIdx;
      const isActive = idx === s.story.stepIdx;
      const icon = isDone ? '✓' : isActive ? '▶' : '○';
      const cls = isDone ? 'done' : isActive ? 'active' : '';
      const label = isActive ? formatStepLabel(st) : st.label;
      return `<div class="step-row ${cls}"><span>${icon} ${label}</span><small>${BIOME_NAMES[st.zone] || ''}</small></div>`;
    }).join('');
  }

  let lastAct = '';
  $('#story-chapters-list').innerHTML = STORY_CHAPTERS.map((c, idx) => {
    const isDone = s.story.completed || idx < s.story.chapterIdx;
    const isActive = !s.story.completed && idx === s.story.chapterIdx;
    const cls = isDone ? 'done' : isActive ? 'active' : '';
    const status = isDone ? 'Completado' : isActive ? 'En curso' : `${c.steps.length} pasos · ${c.difficulty}`;
    const actHeader = c.act && c.act !== lastAct ? `<div class="act-heading">${c.act}</div>` : '';
    lastAct = c.act || lastAct;
    return `${actHeader}<div class="chapter-row ${cls}"><span>${String(c.id).padStart(2, '0')} · ${c.title}</span><small>${status} (+${c.rewardLumis} Lumis)</small></div>`;
  }).join('');
}

function updateHUD() {
  const c = getPet();
  const st = getPetStats();
  const typeMeta = TYPE_META[resolveElementType(c)] || TYPE_META.art;
  const maxHp = getPetMaxHp();
  const curHp = getPetHp();
  const hpPct = Math.round((curHp / Math.max(1, maxHp)) * 100);

  renderPartySlots();

  const hpLabel = $('#hud-hp-label');
  if (hpLabel) hpLabel.textContent = curHp <= 0 ? 'K.O.' : 'HP';
  const hpBar = $('#player-hp-bar');
  if (hpBar) {
    hpBar.style.width = `${hpPct}%`;
    hpBar.classList.toggle('low', hpPct <= 30);
  }
  const hpText = $('#player-hp-text');
  if (hpText) hpText.textContent = `${curHp}/${maxHp}`;

  const compMeta = $('#hud-companion-meta');
  if (compMeta) {
    compMeta.textContent = curHp <= 0
      ? `${c.name} · DEBILITADA · Usa Poción (V) o Torre`
      : `${c.name} · Nv.${st.level} · ${typeMeta.label} · ${st.xp}/100 XP`;
  }

  const sp = SPHERE_TYPES[s.selectedSphere || 'basic'] || SPHERE_TYPES.basic;
  const spQty = s.inventory?.[`sphere_${sp.id}`] || 0;
  $('#sphere-dot').style.background = sp.color;
  $('#sphere-name').textContent = sp.name;
  $('#sphere-count').textContent = `×${spQty}`;
  $('#potion-count').textContent = `×${s.inventory?.potion || 0}`;

  $('#current-zone-label').textContent = BIOME_NAMES[s.zone] || 'Campamento Base';
  document.querySelectorAll('[data-zone]').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.zone === s.zone);
  });

  $('#lumis-balance').textContent = String(s.lumis);
  $('#modal-lumis').textContent = String(s.lumis);
  const wLumis = $('#workshop-lumis');
  if (wLumis) wLumis.textContent = String(s.lumis);
  const chProg = $('#challenges-progress');
  if (chProg) {
    const claimed = CHALLENGES.filter((ch) => Boolean(s.claimedChallenges?.[ch.id])).length;
    chProg.textContent = `${claimed} / ${CHALLENGES.length} desafíos`;
  }
  const achProg = $('#achievements-progress');
  if (achProg) {
    const unlocked = ACHIEVEMENTS.filter((a) => Boolean(s.achievements?.[a.id])).length;
    achProg.textContent = `${unlocked} / ${ACHIEVEMENTS.length} logros`;
  }

  const ownedChars = getOwnedCharacters();
  $('#unlocked-count').textContent = `${ownedChars.length} / ${catalog.length} registradas`;
  $('#collection').innerHTML = ownedChars
    .map((x) => `<span class="collection-item">${x.id} · ${x.name}</span>`)
    .join('');

  $('#btn-toggle-audio').textContent = sfx.muted ? 'Silencio' : 'Sonido';
  $('#btn-menu-audio').textContent = sfx.muted ? 'Sonido silenciado' : 'Sonido activo';

  const chetoPill = $('#cheto-status-pill');
  if (chetoPill) {
    chetoPill.textContent = s.armyChetoMode ? 'CHETO' : 'OFF';
  }
  const btnCheto = $('#btn-army-cheto');
  if (btnCheto) {
    btnCheto.classList.toggle('active', Boolean(s.armyChetoMode));
  }
  const mToggleCheto = $('#btn-m-toggle-cheto');
  if (mToggleCheto) {
    mToggleCheto.classList.toggle('active', Boolean(s.armyChetoMode));
    mToggleCheto.textContent = s.armyChetoMode ? 'ACTIVADO' : 'DESACTIVADO';
  }
  const mDrawerArmyBadge = $('#m-drawer-army-badge');
  if (mDrawerArmyBadge) {
    const activeAlive = (s.party || []).filter((id) => id && s.pets[id] && getPetHp(id) > 0).length;
    const totalSquad = (s.party || []).filter((id) => id && s.pets[id]).length;
    mDrawerArmyBadge.textContent = `⚔️ ${activeAlive}/${totalSquad} ElemGirls Activas`;
  }
  const mPotionQty = $('#m-potion-qty');
  if (mPotionQty) {
    mPotionQty.textContent = `×${s.inventory?.potion || 0}`;
  }
  const mDexCount = $('#m-dex-count');
  if (mDexCount) {
    mDexCount.textContent = `${ownedChars.length}/${catalog.length}`;
  }
  const mStoryBadge = $('#m-story-badge');
  if (mStoryBadge) {
    mStoryBadge.textContent = `Capítulo ${(s.story?.chapterIdx || 0) + 1}/30`;
  }
  const mSoundSub = $('#m-sound-sub');
  if (mSoundSub) {
    mSoundSub.textContent = sfx.muted ? 'Silenciado' : 'Activo';
  }

  updateChallengeReadyBadge();
  updateStoryUI();
}

function applyAllSettings() {
  sfx.setMuted(settings.muted);
  sfx.setVolume((settings.volume ?? 75) / 100);
  sfx.setMusicEnabled(settings.musicEnabled !== false);
  $('#radar-widget').classList.toggle('hidden', !settings.showRadar);
  $('#dock-hint').classList.toggle('hidden', !settings.showHints);
  if (typeof world !== 'undefined') {
    world.applySettings({
      quality: settings.quality,
      cameraSens: settings.cameraSens,
      cameraDist: settings.cameraDist
    });
  }
  updateHUD();
}

// Initialize 3D Engine (Open-World Continent + Animated 3D Menu)
const worldMount = $('#world-canvas');
const world = new ElemWorld3D(worldMount, {
  startInMenu: true,
  catalog,
  onCoinCollect: (isRare, worldPos) => {
    const now = Date.now();
    comboCount = (now - lastCoinTime < 4500) ? Math.min(4, comboCount + 1) : 1;
    lastCoinTime = now;
    clearTimeout(comboTimer);
    comboTimer = setTimeout(() => {
      comboCount = 0;
      updateComboBadge();
    }, 4500);

    const effects = getUpgradeEffects(s.upgrades);
    const baseGain = isRare ? 45 : 18;
    const totalGain = Math.round(baseGain * comboCount * rewardMultiplier() * effects.lumisMult);
    s.lumis += totalGain;
    awardXp((isRare ? 12 : 6) * comboCount);

    const step = getActiveStep();
    if (step && step.type === 'collect_coins') s.story.coinProgress = (s.story.coinProgress || 0) + 1;
    else if (step && step.type === 'collect_rare' && isRare) s.story.rareProgress = (s.story.rareProgress || 0) + 1;
    else if (step && step.type === 'combo') s.story.maxComboReached = Math.max(s.story.maxComboReached || 0, comboCount);

    s.stats.totalCoins = (s.stats.totalCoins || 0) + 1;
    if (isRare) s.stats.rareCoins = (s.stats.rareCoins || 0) + 1;
    if (comboCount >= 4) s.stats.combo4Hits = (s.stats.combo4Hits || 0) + 1;

    sfx.coin();
    if (worldPos) {
      const label = comboCount >= 2 ? `+${totalGain} Lumis x${comboCount}` : `+${totalGain} Lumis`;
      world.emitWorldPopup(worldPos.clone().setY(worldPos.y + 0.7), label, isRare ? '#7be3ff' : '#ffd46b');
    }
    if (isRare) world.addCameraShake(0.12);
    if (comboCount >= 4) unlockAchievement('combo_max');

    checkAchievements();
    save();
    updateComboBadge();
    evaluateStoryProgress();
    updateHUD();
  },
  onResourceGather: (kind, qty, worldPos) => {
    if (!s.inventory) s.inventory = {};
    s.inventory[kind] = (s.inventory[kind] || 0) + qty;
    s.stats.nodesGathered = (s.stats.nodesGathered || 0) + 1;
    const step = getActiveStep();
    if (step && step.type === 'gather_nodes') s.story.gatherProgress = (s.story.gatherProgress || 0) + 1;
    awardXp(8);
    sfx.coin();
    const label = `+${qty} ${RESOURCE_LABELS[kind] || kind}`;
    if (worldPos) world.emitWorldPopup(worldPos.clone().setY(worldPos.y + 1.4), label, '#8de0ad');
    notify(label);
    checkAchievements();
    save();
    evaluateStoryProgress();
    updateHUD();
    renderWorkshop();
  },
  onWildHit: (isEffective, isFinisher) => {
    sfx.hit(isEffective, isFinisher);
    if (isEffective) {
      s.stats.effectiveHits = (s.stats.effectiveHits || 0) + 1;
      const step = getActiveStep();
      if (step && step.type === 'effective_hits') s.story.effectiveProgress = (s.story.effectiveProgress || 0) + 1;
      checkAchievements();
      save();
      evaluateStoryProgress();
      updateHUD();
    }
  },
  onPerfectDodge: () => {
    sfx.perfectDodge();
    s.stats.perfectDodges = (s.stats.perfectDodges || 0) + 1;
    const step = getActiveStep();
    if (step && step.type === 'perfect_dodge') s.story.dodgeProgress = (s.story.dodgeProgress || 0) + 1;
    checkAchievements();
    save();
    evaluateStoryProgress();
    updateHUD();
  },
  onBossEncounter: (wild) => {
    sfx.bossAppear();
    notify(`¡Jefa Alfa ${wild.character.name} (Nv.${wild.level}) bloquea el paso!`);
  },
  onNoTargetAttack: () => {
    sfx.hit(false, false);
  },
  onSpecialUsed: () => {
    sfx.special();
    s.stats.specialsUsed = (s.stats.specialsUsed || 0) + 1;
    const step = getActiveStep();
    if (step && step.type === 'use_special') s.story.specialProgress = (s.story.specialProgress || 0) + 1;
    checkAchievements();
    save();
    evaluateStoryProgress();
    updateHUD();
  },
  onWildDefeated: (wild) => {
    const effects = getUpgradeEffects(s.upgrades);
    const lumisGain = Math.round((30 + wild.level * 12) * (wild.isAlpha ? 2.5 : 1) * rewardMultiplier() * effects.lumisMult);
    const xpGain = (26 + wild.level * 6) * (wild.isAlpha ? 2 : 1);
    s.lumis += lumisGain;
    s.inventory.essence = (s.inventory.essence || 0) + (wild.isAlpha ? 3 : 1);
    s.stats.defeats = (s.stats.defeats || 0) + 1;
    if (wild.isAlpha) s.stats.alphasCleared = (s.stats.alphasCleared || 0) + 1;

    const step = getActiveStep();
    if (step && step.type === 'defeat_wild') s.story.defeatProgress = (s.story.defeatProgress || 0) + 1;
    if (step && step.type === 'clear_alpha' && wild.isAlpha) s.story.alphaProgress = (s.story.alphaProgress || 0) + 1;

    awardXp(xpGain);
    sfx.coin();
    const prefix = wild.isAlpha ? '¡Jefa Alfa derrotada!' : `Venciste a ${wild.character.name}`;
    notify(`${prefix} · +${lumisGain} Lumis y Esencia`);
    say(`¡Buen combate, ${s.playerName}! Derrotamos a ${wild.character.name} (+${lumisGain} Lumis).`);
    checkAchievements();
    save();
    evaluateStoryProgress();
    updateHUD();
  },
  onSphereThrown: () => {
    sfx.throwSphere();
  },
  onSphereShake: () => {
    sfx.sphereShake();
  },
  onWildCaptured: (wild) => {
    const c = wild.character;
    const isNew = !s.pets[c.id];
    if (isNew) {
      s.pets[c.id] = { xp: 0, level: Math.max(1, Math.min(wild.level, 5)) };
      const emptySlot = s.party.findIndex((slot) => !slot);
      if (emptySlot !== -1) s.party[emptySlot] = c.id;
    }
    const lumisBonus = isNew ? 65 : 35;
    const fragmentGain = wild.isAlpha ? 3 : 1;
    s.variantFragments = (s.variantFragments || 0) + fragmentGain;
    s.lumis += lumisBonus;
    s.stats.captures = (s.stats.captures || 0) + 1;
    if (wild.isAlpha) s.stats.alphasCleared = (s.stats.alphasCleared || 0) + 1;

    const step = getActiveStep();
    if (step && step.type === 'capture_wild') s.story.captureProgress = (s.story.captureProgress || 0) + 1;
    if (step && step.type === 'clear_alpha' && wild.isAlpha) s.story.alphaProgress = (s.story.alphaProgress || 0) + 1;

    awardXp(wild.isAlpha ? 55 : 32);
    sfx.captureSuccess();
    showCelebration(isNew ? '¡NUEVA ELEMGIRL CAPTURADA!' : 'CAPTURA COMPLETADA', `${c.name} (Nv.${wild.level})`, `+${lumisBonus} Lumis · +${fragmentGain} Fragmento de Aura`);
    say(`¡${c.name} se unió a nuestra ElemDex!`, c.name);

    checkAchievements();
    save();
    evaluateStoryProgress();
    updateHUD();
    renderCatalog();
    renderWorkshop();
  },
  onCaptureFailed: (wild) => {
    sfx.error();
    notify(`¡${wild.character.name} rompió la esfera! Debilítala más o usa Súper/Ultra Esfera.`);
  },
  onCaptureError: (msg) => {
    sfx.error();
    notify(msg);
  },
  onCompanionDamaged: (dmg, slotIdx) => {
    const party = Array.isArray(s.party) ? s.party : [s.pet];
    const targetId = (slotIdx !== undefined && party[slotIdx]) ? party[slotIdx] : s.pet;
    if (!targetId || !s.pets[targetId]) return;
    const actual = Math.max(4, Math.round(dmg * dmgTakenMult()));
    const nextHp = setPetHp(targetId, getPetHp(targetId) - actual);
    sfx.error();
    if (nextHp <= 0) {
      const fallenName = getPet(targetId).name;
      const nextHealthySlot = party.findIndex((id, idx) => id && idx !== (s.activeSlot || 0) && getPetHp(id) > 0);
      if (nextHealthySlot !== -1 && targetId === s.pet) {
        const nextId = party[nextHealthySlot];
        s.activeSlot = nextHealthySlot;
        s.pet = nextId;
        syncArmySquadToWorld();
        notify(`¡${fallenName} cayó debilitada! Sale ${getPet(nextId).name} a liderar el escuadrón.`);
        say(`¡Aguanta, ${fallenName}! ¡Tomo el mando, ${s.playerName}!`, getPet(nextId).name);
      } else {
        syncArmySquadToWorld();
        notify(`¡${fallenName} cayó! Usa Poción (V) para revivirla sin perder tu posición.`);
      }
    }
    save();
    updateHUD();
  },
  onCompanionKnockedOut: () => {
    sfx.error();
    notify('Tu ElemGirl activa está debilitada (0 HP). Usa Poción (V), cambia con 1-3/ElemDex o ve a una Torre.');
  },
  onHealAtBase: () => {
    Object.keys(s.pets || {}).forEach((id) => {
      setPetHp(id, getPetMaxHp(id));
    });
    syncActiveCharacterToWorld();
    sfx.heal();
    notify('¡Todas tus ElemGirls revividas y curadas al 100%!');
    save();
    updateHUD();
  },
  onOpenBaseModal: () => {
    workshopTab = 'base';
    closeModals();
    document.querySelectorAll('#workshop-tabs .filter-tab').forEach((t) => {
      t.classList.toggle('active', t.dataset.wtab === 'base');
    });
    $('#workshop-view-base').classList.remove('hidden');
    $('#workshop-view-challenges').classList.add('hidden');
    $('#workshop-view-upgrades').classList.add('hidden');
    $('#workshop-view-achievements').classList.add('hidden');
    $('#workshop-view-recovery').classList.add('hidden');
    updateHUD();
    renderWorkshop();
    $('#modal-workshop').classList.remove('hidden');
  },
  onBiomeChange: (biomeId) => {
    s.zone = biomeId;
    if (!Array.isArray(s.visitedBiomes)) s.visitedBiomes = ['base'];
    if (!s.visitedBiomes.includes(biomeId)) {
      s.visitedBiomes.push(biomeId);
      notify(`¡Nuevo bioma descubierto: ${BIOME_NAMES[biomeId] || biomeId}!`);
    }
    checkAchievements();
    evaluateStoryProgress();
    save();
    updateHUD();
  },
  onStoryBeacon: (beaconId) => {
    const step = getActiveStep();
    if (step && step.type === 'beacon' && step.beaconId === beaconId) {
      world.addCameraShake(0.18);
      advanceStoryStep();
    }
  },
  onWorldPopup: (text, sx, sy, color) => {
    spawnWorldPopup(text, sx, sy, color);
  },
  onJump: () => sfx.jump(),
  onDash: () => {
    sfx.dash();
    world.addCameraShake(0.09);
    s.stats.dashes = (s.stats.dashes || 0) + 1;
    const step = getActiveStep();
    if (step && step.type === 'use_dash') s.story.dashProgress = (s.story.dashProgress || 0) + 1;
    checkAchievements();
    evaluateStoryProgress();
    updateHUD();
  },
  onStep: (sprint) => sfx.step(sprint),
  onLand: () => sfx.land(),
  onFrameState: (state) => {
    if (inMenu) return;

    const promptEl = $('#interact-prompt');
    if (state.nearestPrompt) {
      $('#interact-label').textContent = state.nearestPrompt;
      promptEl.classList.remove('hidden');
    } else {
      promptEl.classList.add('hidden');
    }

    // Target Lock Enemy HUD
    const targetHud = $('#target-hud');
    if (state.lockedTarget) {
      const lt = state.lockedTarget;
      const tMeta = TYPE_META[lt.type] || TYPE_META.art;
      const spKey = s.selectedSphere || 'basic';
      const pctChance = spKey === 'ultra' ? lt.captureUltra : spKey === 'super' ? lt.captureSuper : lt.captureBasic;
      $('#target-alpha-tag').classList.toggle('hidden', !lt.isAlpha);
      $('#target-name').textContent = lt.name;
      $('#target-meta').textContent = `Nv.${lt.level} · ${tMeta.label}`;
      $('#target-capture').textContent = `${SPHERE_TYPES[spKey]?.name || 'LumiEsfera'} ${pctChance}%`;
      $('#target-hp-fill').style.width = `${Math.round((lt.hp / Math.max(1, lt.maxHp)) * 100)}%`;
      $('#target-hp-text').textContent = `${lt.hp} / ${lt.maxHp} HP`;

      const effEl = $('#target-eff');
      if (effEl) {
        if (lt.effectiveness > 1.05) {
          effEl.textContent = '¡SÚPER EFICAZ x1.5!';
          effEl.className = 'target-eff super';
        } else if (lt.effectiveness < 0.95) {
          effEl.textContent = 'Poco eficaz x0.75';
          effEl.className = 'target-eff resist';
        } else {
          effEl.className = 'target-eff hidden';
        }
      }
      targetHud.classList.remove('hidden');
    } else {
      targetHud.classList.add('hidden');
    }

    const atkBtn = $('#btn-attack');
    if (atkBtn) {
      atkBtn.classList.toggle('combo-ready', Boolean(state.comboReady));
      atkBtn.textContent = state.comboReady ? 'Remate (F)' : 'Atacar (F)';
    }

    const distEl = $('#quest-distance');
    if (distEl) {
      if (state.storyDistance !== null && state.storyDistance !== undefined) {
        distEl.textContent = `${state.storyDistance} m`;
        distEl.classList.remove('hidden');
      } else {
        distEl.classList.add('hidden');
      }
    }

    const dashPct = Math.round(Math.min(1, Math.max(0, state.dashRatio)) * 100);
    $('#dash-fill').style.width = `${dashPct}%`;
    $('#btn-dash').classList.toggle('ready', Boolean(state.dashReady));
    $('#dash-status').textContent = state.dashReady ? 'Dash listo' : `Dash ${dashPct}%`;

    const specPct = Math.round(Math.min(1, Math.max(0, state.specialRatio)) * 100);
    $('#special-fill').style.width = `${specPct}%`;
    $('#btn-special').classList.toggle('ready', Boolean(state.specialReady));

    drawRadar(state);
  },
  onContextLost: () => $('#webgl-fallback').classList.remove('hidden'),
  onContextRestored: () => $('#webgl-fallback').classList.add('hidden')
});

// --- 3D START MENU & SETTINGS CONTROLLERS ---
function renderStarterGrid() {
  const starters = catalog.slice(0, 12);
  $('#create-starter-grid').innerHTML = starters.map((c) => `
    <button class="starter-card ${c.id === selectedStarterId ? 'active' : ''}" data-starter="${c.id}" type="button" title="${c.name} · ${c.species}">
      <img src="${portraitSrc(c)}" alt="${c.name}" referrerpolicy="no-referrer">
      <span>${c.name}</span>
    </button>
  `).join('');
}

function showMenuView(viewName) {
  $('#menu-view-home').classList.toggle('hidden', viewName !== 'home');
  $('#menu-view-create').classList.toggle('hidden', viewName !== 'create');
  $('#menu-view-settings').classList.toggle('hidden', viewName !== 'settings');
}

function syncContinueButton() {
  const hasSave = hasSavedGame();
  const btn = $('#btn-menu-continue');
  const createBtn = $('#btn-menu-create');
  btn.disabled = !hasSave;
  btn.classList.toggle('primary', hasSave);
  createBtn.classList.toggle('primary', !hasSave);

  if (hasSave) {
    const pet = getPet();
    const chapText = s.story.completed
      ? `Campaña ${STORY_CHAPTERS.length}/${STORY_CHAPTERS.length}`
      : `Cap. ${(s.story.chapterIdx || 0) + 1}/${STORY_CHAPTERS.length}`;
    $('#continue-meta').textContent = `${pet.name} · ${BIOME_NAMES[s.zone] || 'Base'} · ${Object.keys(s.pets).length} ElemGirls · ${chapText}`;
    $('#create-overwrite-note').classList.remove('hidden');
  } else {
    $('#continue-meta').textContent = 'Sin partida guardada — empieza desde cero';
    $('#create-overwrite-note').classList.add('hidden');
  }
}

function syncSettingsForm() {
  $('#set-audio-mute').textContent = settings.muted ? 'Silenciado' : 'Sonido activo';
  $('#set-audio-volume').value = String(settings.volume);
  $('#set-audio-val').textContent = `${settings.volume}%`;
  document.querySelectorAll('#set-quality-group .seg-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.quality === settings.quality);
  });
  $('#set-cam-dist').value = String(settings.cameraDist);
  $('#set-cam-dist-val').textContent = `${Number(settings.cameraDist).toFixed(1)} m`;
  $('#set-cam-sens').value = String(settings.cameraSens);
  $('#set-cam-sens-val').textContent = `${Number(settings.cameraSens).toFixed(1)}x`;
  $('#set-music-enabled').checked = settings.musicEnabled !== false;
  $('#set-show-radar').checked = Boolean(settings.showRadar);
  $('#set-show-hints').checked = Boolean(settings.showHints);
}

function openStartMenu(view = 'home') {
  inMenu = true;
  closeModals();
  $('#game-hud').classList.add('hidden');
  $('#start-menu').classList.remove('hidden');
  showMenuView(view);
  syncContinueButton();
  syncSettingsForm();
  renderStarterGrid();

  const hasSave = hasSavedGame();
  const showcase = hasSave ? getPet() : (catalog.find((x) => x.id === selectedStarterId) || catalog[0]);
  const support = hasSave && getOwnedCharacters().length > 1 ? getOwnedCharacters() : catalog.slice(0, 3);
  world.setMenuMode(true, showcase, support);
  updateHUD();
}

function enterGameWorld() {
  inMenu = false;
  $('#start-menu').classList.add('hidden');
  $('#game-hud').classList.remove('hidden');
  world.setMenuMode(false);
  world.teleportToBiome(s.zone || 'base', true);
  syncActiveCharacterToWorld();
  world.setUpgradeStats(getUpgradeEffects(s.upgrades));
  syncBaseWorkersToWorld();
  applyAllSettings();
  sfx.startMusicLoop();
  checkAchievements();
  evaluateStoryProgress();
  syncWorldStoryObjective();
  updateHUD();
  renderCatalog();
  renderWorkshop();

  const activeChap = getActiveChapter();
  if (activeChap && s.story.lastCutsceneChap !== activeChap.id) {
    setTimeout(() => showChapterCutscene(activeChap), 450);
  }
}

function closeZoneMenu() {
  $('#zone-menu').classList.add('hidden');
  $('#btn-zone-toggle').setAttribute('aria-expanded', 'false');
}

function fastTravelToBiome(biomeId) {
  s.zone = biomeId;
  if (!Array.isArray(s.visitedBiomes)) s.visitedBiomes = ['base'];
  if (!s.visitedBiomes.includes(biomeId)) s.visitedBiomes.push(biomeId);
  world.teleportToBiome(biomeId, false);
  sfx.portal();
  closeZoneMenu();
  say(`Viaje rápido a ${BIOME_NAMES[biomeId] || biomeId}, ${s.playerName}.`);
  checkAchievements();
  evaluateStoryProgress();
  syncWorldStoryObjective();
  if (hasSavedGame()) save();
  updateHUD();
}

function adoptOrActivate(id) {
  const c = catalog.find((x) => x.id === id);
  if (!c) return;
  const isOwned = Boolean(s.pets[id]);
  if (!isOwned) {
    const price = getCharacterPrice(c);
    if (s.lumis < price) {
      sfx.error();
      notify(`Necesitas ${price - s.lumis} Lumis más o captúrala salvaje con LumiEsfera.`);
      return;
    }
    s.lumis -= price;
    s.pets[id] = { xp: 0, level: 1 };
    const emptySlot = s.party.findIndex((sl) => !sl);
    if (emptySlot !== -1) s.party[emptySlot] = id;
    sfx.captureSuccess();
    notify(`¡Adoptaste a ${c.name} por ${price} Lumis!`);
    say(`¡Hola, ${s.playerName}! Lista para explorar el mundo abierto contigo.`, c.name);
  } else {
    if (!s.party.includes(id)) {
      s.party[s.activeSlot || 0] = id;
    } else {
      s.activeSlot = s.party.indexOf(id);
    }
    sfx.action();
    notify(`${c.name} ahora combate a tu lado.`);
  }

  s.pet = id;
  syncActiveCharacterToWorld();
  checkAchievements();
  evaluateStoryProgress();
  syncWorldStoryObjective();
  save();
  updateHUD();
  renderCatalog();
  renderWorkshop();
  closeModals();
}

function assignBaseWorker(stationId, charId) {
  if (!s.baseWorkers) s.baseWorkers = {};
  if (charId) {
    Object.keys(s.baseWorkers).forEach((k) => {
      if (s.baseWorkers[k] === charId) s.baseWorkers[k] = null;
    });
  }
  s.baseWorkers[stationId] = charId || null;
  syncBaseWorkersToWorld();
  sfx.action();
  checkAchievements();
  evaluateStoryProgress();
  save();
  updateHUD();
  renderWorkshop();
}

function craftRecipe(recipeId) {
  const r = CRAFT_RECIPES.find((x) => x.id === recipeId);
  if (!r) return;
  for (const [k, req] of Object.entries(r.costs)) {
    const have = k === 'lumis' ? s.lumis : (s.inventory?.[k] || 0);
    if (have < req) {
      sfx.error();
      notify(`Faltan materiales (${RESOURCE_LABELS[k] || k}).`);
      return;
    }
  }
  for (const [k, req] of Object.entries(r.costs)) {
    if (k === 'lumis') s.lumis -= req;
    else s.inventory[k] -= req;
  }
  s.inventory[r.itemKey] = (s.inventory[r.itemKey] || 0) + r.grantQty;
  s.stats.itemsCrafted = (s.stats.itemsCrafted || 0) + 1;
  const step = getActiveStep();
  if (step && step.type === 'craft_item') s.story.craftProgress = (s.story.craftProgress || 0) + 1;

  sfx.craft();
  notify(`¡Fabricaste ${r.name}!`);
  checkAchievements();
  evaluateStoryProgress();
  save();
  updateHUD();
  renderWorkshop();
}

function updateChallengeReadyBadge() {
  const badge = $('#challenge-ready-badge');
  if (!badge) return;
  let ready = 0;
  for (const ch of CHALLENGES) {
    if (!s.claimedChallenges?.[ch.id] && getMetricValue(ch.metric) >= ch.target) ready += 1;
  }
  for (const b of s.bounties || []) {
    const progress = Math.max(0, getMetricValue(b.metric) - (b.startVal || 0));
    if (!b.claimed && progress >= b.targetDelta) ready += 1;
  }
  badge.textContent = String(ready);
  badge.classList.toggle('hidden', ready === 0);
}

function renderHackiRecovery() {
  const panel = $('#workshop-view-recovery');
  if (!panel) return;
  const hackiOwned = Boolean(s.pets?.['EG-007']);
  const experts = getOwnedCharacters().filter((c) => c.id !== 'EG-007');
  const recovery = s.hackiRecovery || (s.hackiRecovery = { team: [], phase: 0, started: false, completed: false });
  const team = Array.isArray(recovery.team) ? recovery.team : [];
  const phase = Math.min(recovery.phase || 0, HACKI_RECOVERY_PHASES.length);
  const done = Boolean(recovery.completed);

  if (!hackiOwned) {
    panel.innerHTML = `<section class="hacki-recovery-hero"><span class="hacki-recovery-kicker">PROTOCOLO ESPECIAL · LUMINA</span><h3>🤖 Hacki necesita ayuda</h3><p>Hacki todavía no forma parte de tu colección. Cuando la adoptes, podrás reunir a las expertas ElemGirls para iniciar su recuperación.</p><strong>Objetivo: adoptar a Hacki (EG-007).</strong></section>`;
    return;
  }
  if (experts.length < 3) {
    panel.innerHTML = `<section class="hacki-recovery-hero"><span class="hacki-recovery-kicker">PROTOCOLO ESPECIAL · LUMINA</span><h3>🤖 Hacki: «Creo que algo no funciona...»</h3><p>Para iniciar el protocolo necesitas a Hacki y tres ElemGirls más en tu colección. Las especialistas de Tecnología pueden aportar experiencia adicional.</p><strong>Expertas disponibles: ${experts.length} / 3</strong></section>`;
    return;
  }

  const roles = [
    { label: 'Analista de diagnóstico', hint: 'Investiga las señales y localiza el origen.' },
    { label: 'Especialista de reparación', hint: 'Reconstruye los módulos dañados.' },
    { label: 'Verificadora del sistema', hint: 'Comprueba que Hacki vuelva a funcionar.' }
  ];
  const options = (selected) => ['<option value="">— Elegir ElemGirl —</option>', ...experts.map((c) => `<option value="${c.id}" ${selected === c.id ? 'selected' : ''}>${c.emoji} ${c.name} · ${c.group}</option>`)].join('');
  const teamReady = roles.every((_, i) => Boolean(team[i] && experts.some((c) => c.id === team[i]))) && new Set(team.slice(0, 3)).size === 3;
  const active = done ? null : HACKI_RECOVERY_PHASES[phase];

  panel.innerHTML = `
    <section class="hacki-recovery-hero">
      <span class="hacki-recovery-kicker">PROTOCOLO ESPECIAL · LUMINA</span>
      <h3>🤖 Hacki Recovery Protocol</h3>
      <p>«No quiero desconectarme... ¿pueden revisar qué me está pasando?» — Hacki</p>
      <div class="hacki-recovery-status ${done ? 'is-done' : ''}"><span>${done ? 'SISTEMA ESTABLE' : recovery.started ? 'RECUPERACIÓN EN CURSO' : 'ESPERANDO EQUIPO'}</span><strong>${done ? '100%' : `${Math.round((phase / HACKI_RECOVERY_PHASES.length) * 100)}%`}</strong></div>
      <div class="challenge-bar"><span style="width:${done ? 100 : Math.round((phase / HACKI_RECOVERY_PHASES.length) * 100)}%"></span></div>
    </section>
    <h3 class="workshop-section-title">Forma el equipo de especialistas</h3>
    <div class="hacki-team-grid">
      ${roles.map((role, i) => `<label class="hacki-role-card"><span class="hacki-role-number">0${i + 1}</span><strong>${role.label}</strong><small>${role.hint}</small><select class="station-select" data-hacki-team="${i}" ${recovery.started || done ? 'disabled' : ''}>${options(team[i] || '')}</select></label>`).join('')}
    </div>
    <h3 class="workshop-section-title">Registro de recuperación</h3>
    <div class="hacki-phase-list">
      ${HACKI_RECOVERY_PHASES.map((item, i) => `<div class="hacki-phase-row ${i < phase || done ? 'is-complete' : i === phase && recovery.started ? 'is-active' : ''}"><span>${i < phase || done ? '✓' : i + 1}</span><div><strong>${item.title}</strong><small>${item.system}</small></div><em>${i < phase || done ? 'Completado' : i === phase && recovery.started ? 'En curso' : 'Pendiente'}</em></div>`).join('')}
    </div>
    <div class="hacki-current-task">
      <strong>${done ? '¡Hacki está recuperada!' : recovery.started ? active.title : 'Preparada para comenzar'}</strong>
      <p>${done ? 'Las expertas lograron estabilizar el núcleo, recuperar los recuerdos y restablecer todas las conexiones.' : recovery.started ? active.task : 'Selecciona tres ElemGirls diferentes para comenzar el diagnóstico colaborativo.'}</p>
      <button class="workshop-btn claim-ready" id="btn-hacki-recovery" type="button" ${done || (!recovery.started && !teamReady) ? 'disabled' : ''}>${done ? 'Protocolo completado ✓' : recovery.started ? (phase === HACKI_RECOVERY_PHASES.length - 1 ? 'Verificar y finalizar reparación' : 'Ejecutar siguiente fase') : 'Iniciar Hacki Recovery Protocol'}</button>
    </div>`;
}

function advanceHackiRecovery() {
  const recovery = s.hackiRecovery || (s.hackiRecovery = { team: [], phase: 0, started: false, completed: false });
  if (recovery.completed || !s.pets?.['EG-007']) return;
  if (!recovery.started) {
    const selected = [...document.querySelectorAll('[data-hacki-team]')].sort((a, b) => Number(a.dataset.hackiTeam) - Number(b.dataset.hackiTeam)).map((el) => el.value);
    const owned = new Set(getOwnedCharacters().map((c) => c.id));
    if (selected.length !== 3 || selected.some((id) => !owned.has(id) || id === 'EG-007') || new Set(selected).size !== 3) {
      notify('Selecciona tres ElemGirls diferentes de tu colección.');
      sfx.error();
      return;
    }
    recovery.team = selected;
    recovery.started = true;
    recovery.phase = 0;
    say(`Hacki: ¡Gracias por venir! ${selected.map((id) => getPet(id).name).join(', ')}, ¿pueden revisar mi núcleo?`, 'Hacki');
    notify('¡Equipo reunido! Comienza el diagnóstico de Hacki.');
    sfx.action();
    save();
    renderWorkshop();
    return;
  }

  const index = Math.min(recovery.phase || 0, HACKI_RECOVERY_PHASES.length - 1);
  const expert = getPet(recovery.team[index % recovery.team.length]);
  const phase = HACKI_RECOVERY_PHASES[index];
  say(phase.line(expert.name), expert.name);
  recovery.phase = index + 1;
  sfx.craft();

  if (recovery.phase >= HACKI_RECOVERY_PHASES.length) {
    recovery.completed = true;
    s.lumis += 200;
    awardXp(150);
    sfx.achievement();
    showCelebration('PROTOCOLO COMPLETADO', '¡Hacki está recuperada!', '+200 Lumis · +150 XP');
    say('¡Estoy funcionando otra vez! Y no fue gracias a una sola persona: ¡lo conseguimos en equipo! 🤖💙', 'Hacki');
    notify('¡Hacki Recovery Protocol completado!');
  } else {
    notify(`Fase ${recovery.phase}/${HACKI_RECOVERY_PHASES.length} completada.`);
  }
  save();
  updateHUD();
  renderWorkshop();
}

function renderWorkshop() {
  const resStrip = $('#resources-strip');
  const stationsGrid = $('#base-stations-grid');
  const craftGrid = $('#craft-recipes-grid');
  const bountiesGrid = $('#bounties-grid');
  const chGrid = $('#challenges-grid');
  const upGrid = $('#workshop-view-upgrades');
  const achGrid = $('#workshop-view-achievements');
  const roundEl = $('#bounty-round');
  if (!upGrid || !achGrid) return;

  if (roundEl) roundEl.textContent = String(s.bountyRound || 1);

  if (resStrip) {
    const inv = s.inventory || {};
    resStrip.innerHTML = `
      <span>Cristales: <strong>${inv.crystal || 0}</strong></span>
      <span>Madera: <strong>${inv.wood || 0}</strong></span>
      <span>Bayas: <strong>${inv.berry || 0}</strong></span>
      <span>Esencia: <strong>${inv.essence || 0}</strong></span>
      <span>LumiEsferas: <strong>${inv.sphere_basic || 0}</strong></span>
      <span>Súper: <strong>${inv.sphere_super || 0}</strong></span>
      <span>Ultra: <strong>${inv.sphere_ultra || 0}</strong></span>
      <span>Pociones: <strong>${inv.potion || 0}</strong></span>
    `;
  }

  if (stationsGrid) {
    const owned = getOwnedCharacters();
    stationsGrid.innerHTML = BASE_STATIONS.map((st) => {
      const assignedId = s.baseWorkers?.[st.id] || '';
      const options = [
        '<option value="">— Sin trabajadora —</option>',
        ...owned.map((c) => `<option value="${c.id}" ${assignedId === c.id ? 'selected' : ''}>${c.name} (${c.id})</option>`)
      ].join('');
      return `
        <div class="workshop-card ${assignedId ? 'done' : ''}">
          <div class="workshop-card-head">
            <strong>${st.name}</strong>
            <span class="workshop-lvl">${assignedId ? 'Activa en 3D' : 'Libre'}</span>
          </div>
          <p class="workshop-desc">${st.desc}</p>
          <div class="workshop-meta tabular">+1 ${RESOURCE_LABELS[st.produces]} · +${st.bonusLumis} Lumis / ${st.intervalSec}s</div>
          <select class="station-select" data-station-select="${st.id}" aria-label="Asignar trabajadora a ${st.name}">
            ${options}
          </select>
        </div>
      `;
    }).join('');
  }

  if (craftGrid) {
    craftGrid.innerHTML = CRAFT_RECIPES.map((r) => {
      const canCraft = Object.entries(r.costs).every(([k, req]) => (k === 'lumis' ? s.lumis : (s.inventory?.[k] || 0)) >= req);
      const costText = Object.entries(r.costs).map(([k, req]) => `${req} ${RESOURCE_LABELS[k] || k}`).join(' · ');
      const stock = s.inventory?.[r.itemKey] || 0;
      return `
        <div class="workshop-card">
          <div class="workshop-card-head">
            <strong>${r.name}</strong>
            <span class="workshop-lvl tabular">Stock: ${stock}</span>
          </div>
          <p class="workshop-desc">${r.desc}</p>
          <div class="workshop-meta tabular">Costo: ${costText}</div>
          <button class="workshop-btn ${canCraft ? 'claim-ready' : ''}" data-craft="${r.id}" type="button" ${canCraft ? '' : 'disabled'}>
            ${canCraft ? `Fabricar ${r.name}` : 'Faltan materiales'}
          </button>
        </div>
      `;
    }).join('');
  }

  if (bountiesGrid) {
    bountiesGrid.innerHTML = (s.bounties || []).map((b) => {
      const cur = Math.min(b.targetDelta, Math.max(0, getMetricValue(b.metric) - (b.startVal || 0)));
      const pct = Math.round((cur / Math.max(1, b.targetDelta)) * 100);
      const ready = !b.claimed && cur >= b.targetDelta;
      return `
        <div class="workshop-card ${b.claimed ? 'done' : ''}">
          <div class="workshop-card-head">
            <strong>${b.title}</strong>
            <span class="workshop-lvl tabular">${cur} / ${b.targetDelta}</span>
          </div>
          <p class="workshop-desc">${b.desc}</p>
          <div class="challenge-bar"><span style="width:${pct}%"></span></div>
          <div class="workshop-meta tabular">+${b.reward} Lumis · +${b.xp} XP</div>
          <button class="workshop-btn ${ready ? 'claim-ready' : ''}" data-claim-bounty="${b.id}" type="button" ${ready ? '' : 'disabled'}>
            ${b.claimed ? 'Reclamado ✓' : ready ? `Reclamar +${b.reward} Lumis` : 'En progreso'}
          </button>
        </div>
      `;
    }).join('');
  }

  if (chGrid) {
    chGrid.innerHTML = CHALLENGES.map((ch) => {
      const claimed = Boolean(s.claimedChallenges?.[ch.id]);
      const cur = Math.min(ch.target, getMetricValue(ch.metric));
      const pct = Math.round((cur / Math.max(1, ch.target)) * 100);
      const ready = !claimed && cur >= ch.target;
      return `
        <div class="workshop-card ${claimed ? 'done' : ''}">
          <div class="workshop-card-head">
            <strong>${ch.title}</strong>
            <span class="workshop-lvl tabular">${cur} / ${ch.target}</span>
          </div>
          <p class="workshop-desc">${ch.desc}</p>
          <div class="challenge-bar"><span style="width:${pct}%"></span></div>
          <div class="workshop-meta tabular">+${ch.reward} Lumis · +${ch.xp} XP</div>
          <button class="workshop-btn ${ready ? 'claim-ready' : ''}" data-claim-challenge="${ch.id}" type="button" ${ready ? '' : 'disabled'}>
            ${claimed ? 'Completado ✓' : ready ? `Reclamar +${ch.reward} Lumis` : 'En progreso'}
          </button>
        </div>
      `;
    }).join('');
  }

  upGrid.innerHTML = UPGRADES.map((u) => {
    const curLvl = s.upgrades?.[u.id] || 0;
    const maxed = curLvl >= u.maxLevel;
    const nextCost = maxed ? 0 : u.costs[curLvl];
    const canAfford = !maxed && s.lumis >= nextCost;
    const bonusNow = curLvl > 0 ? u.bonusLabels[curLvl - 1] : 'Nivel base';
    const nextBonus = maxed ? 'Máximo alcanzado' : `Siguiente: ${u.bonusLabels[curLvl]}`;
    return `
      <div class="workshop-card ${maxed ? 'done' : ''}">
        <div class="workshop-card-head">
          <strong>${u.name}</strong>
          <span class="workshop-lvl tabular">Nv. ${curLvl} / ${u.maxLevel}</span>
        </div>
        <p class="workshop-desc">${u.desc}</p>
        <div class="workshop-meta tabular">${bonusNow} · ${nextBonus}</div>
        <button class="workshop-btn" data-upgrade="${u.id}" type="button" ${maxed || !canAfford ? 'disabled' : ''}>
          ${maxed ? 'Mejora al máximo' : `Mejorar · ${nextCost} Lumis`}
        </button>
      </div>
    `;
  }).join('');

  achGrid.innerHTML = ACHIEVEMENTS.map((a) => {
    const unlocked = Boolean(s.achievements?.[a.id]);
    return `
      <div class="workshop-card ${unlocked ? 'done' : ''}">
        <div class="workshop-card-head">
          <strong>${a.title}</strong>
          <span class="workshop-lvl">${unlocked ? '✓ Desbloqueado' : 'Pendiente'}</span>
        </div>
        <p class="workshop-desc">${a.desc}</p>
        <div class="workshop-meta tabular">Recompensa: +${a.reward} Lumis</div>
      </div>
    `;
  }).join('');

  renderHackiRecovery();
}

function claimChallenge(id) {
  const ch = CHALLENGES.find((c) => c.id === id);
  if (!ch || s.claimedChallenges?.[id]) return;
  if (getMetricValue(ch.metric) < ch.target) return;
  if (!s.claimedChallenges) s.claimedChallenges = {};
  s.claimedChallenges[id] = Date.now();
  s.lumis += ch.reward;
  awardXp(ch.xp || 40);
  sfx.achievement();
  showCelebration('DESAFÍO COMPLETADO', ch.title, `+${ch.reward} Lumis`);
  save();
  updateHUD();
  renderWorkshop();
}

function claimBounty(id) {
  const idx = (s.bounties || []).findIndex((b) => b.id === id);
  if (idx === -1) return;
  const b = s.bounties[idx];
  const progress = Math.max(0, getMetricValue(b.metric) - (b.startVal || 0));
  if (b.claimed || progress < b.targetDelta) return;

  b.claimed = true;
  s.lumis += b.reward;
  awardXp(b.xp || 35);
  sfx.achievement();
  showCelebration('RETO RELÁMPAGO', b.title, `+${b.reward} Lumis`);

  if (s.bounties.every((item) => item.claimed)) {
    s.bountyRound = (s.bountyRound || 1) + 1;
    s.bounties = generateBountyTrio(s.bountyRound, s.stats || {});
    setTimeout(() => notify(`¡Nueva Ronda ${s.bountyRound} de Retos Relámpago disponible!`), 1500);
  }
  save();
  updateHUD();
  renderWorkshop();
}

function buyUpgrade(id) {
  const up = UPGRADES.find((u) => u.id === id);
  if (!up) return;
  if (!s.upgrades) s.upgrades = {};
  const curLvl = s.upgrades[id] || 0;
  if (curLvl >= up.maxLevel) return;
  const cost = up.costs[curLvl];
  if (s.lumis < cost) {
    sfx.error();
    notify(`Necesitas ${cost - s.lumis} Lumis más.`);
    return;
  }

  s.lumis -= cost;
  s.upgrades[id] = curLvl + 1;
  world.setUpgradeStats(getUpgradeEffects(s.upgrades));
  Object.keys(s.pets || {}).forEach((pid) => {
    if (getPetHp(pid) > 0) setPetHp(pid, getPetHp(pid) + 25);
  });
  sfx.captureSuccess();
  showCelebration('MEJORA INSTALADA', `${up.name} Nv.${s.upgrades[id]}`, up.bonusLabels[curLvl]);
  checkAchievements();
  evaluateStoryProgress();
  save();
  updateHUD();
  renderWorkshop();
}

function takePhoto() {
  if (inMenu) return;
  const hud = $('#game-hud');
  const flash = $('#photo-flash');
  sfx.shutter();
  s.stats.photosTaken = (s.stats.photosTaken || 0) + 1;
  if (!Array.isArray(s.photoZones)) s.photoZones = [];
  if (!s.photoZones.includes(s.zone)) s.photoZones.push(s.zone);

  const step = getActiveStep();
  if (step && step.type === 'take_photo' && (!step.zone || step.zone === s.zone)) {
    s.story.photoDone = true;
  }

  if (flash) {
    flash.classList.add('flash');
    requestAnimationFrame(() => requestAnimationFrame(() => flash.classList.remove('flash')));
  }
  hud.classList.add('hidden');
  requestAnimationFrame(() => {
    try {
      const dataUrl = world.capturePhoto();
      const link = document.createElement('a');
      link.href = dataUrl;
      link.download = `ElemGirls-${s.zone || 'lumina'}-${Date.now()}.png`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      notify('¡Postal 3D guardada!');
    } finally {
      hud.classList.remove('hidden');
      checkAchievements();
      save();
      evaluateStoryProgress();
      updateHUD();
    }
  });
}

function handleStoryButtonClick() {
  if (s.story.completed) {
    s.story = {
      chapterIdx: 0,
      stepIdx: 0,
      coinProgress: 0,
      rareProgress: 0,
      dashProgress: 0,
      gatherProgress: 0,
      defeatProgress: 0,
      captureProgress: 0,
      alphaProgress: 0,
      specialProgress: 0,
      craftProgress: 0,
      effectiveProgress: 0,
      dodgeProgress: 0,
      lastCutsceneChap: 0,
      maxComboReached: 0,
      photoDone: false,
      completed: false
    };
    s.chapter = 0;
    save();
    syncWorldStoryObjective();
    updateHUD();
    notify('¡Campaña reiniciada! Comienza en el Campamento Base.');
    closeModals();
    showChapterCutscene(STORY_CHAPTERS[0]);
  } else {
    closeModals();
  }
}

function renderCatalog() {
  const q = ($('#search')?.value || '').toLocaleLowerCase('es').trim();
  const g = $('#group-filter')?.value || '';

  const list = catalog.filter((c) => {
    const owned = Boolean(s.pets[c.id]);
    if (ownershipFilter === 'owned' && !owned) return false;
    if (ownershipFilter === 'locked' && owned) return false;
    if (g && c.group !== g) return false;
    if (q && !`${c.name} ${c.id} ${c.species}`.toLocaleLowerCase('es').includes(q)) return false;
    return true;
  });

  $('#catalog-count').textContent = `${list.length} / ${catalog.length}`;

  $('#choices').innerHTML = list.map((c) => {
    const owned = Boolean(s.pets[c.id]);
    const isActive = s.pet === c.id;
    const price = getCharacterPrice(c);
    const canAfford = s.lumis >= price;
    const rarity = getRarityLabel(c);
    const typeMeta = TYPE_META[resolveElementType(c)] || TYPE_META.art;
    const cStats = getCharacterCombatStats(c, s.pets[c.id]?.level || 1, false);

    let btnClass = 'buy-locked';
    let btnLabel = `Adoptar · ${price} Lumis`;
    if (isActive) {
      btnClass = 'owned';
      btnLabel = 'Activa en 3D';
    } else if (owned) {
      btnClass = 'owned';
      btnLabel = 'Elegir compañera';
    } else if (canAfford) {
      btnClass = 'buy-ok';
      btnLabel = `Adoptar · ${price} Lumis`;
    }

    const slotBtns = owned ? `
      <div class="char-slot-row">
        ${[0, 1, 2, 3, 4].map((idx) => `
          <button class="slot-mini-btn ${s.party?.[idx] === c.id ? 'assigned' : ''}" data-assign-slot="${idx}" data-char-id="${c.id}" type="button">Eq ${idx + 1}</button>
        `).join('')}
      </div>
    ` : '';
    const variants = owned ? getVariantCollection(s.variantCollection, c.id) : [];
    const activeVariant = s.activeVariants?.[c.id] || 'normal';
    const portraitFilter = getVariantPortraitStyle(activeVariant);
    const variantPanel = owned ? `
      <div class="variant-collection">
        <div class="variant-collection-head"><span>Variantes</span><small>${variants.length}/5 · ${s.variantFragments || 0} Fragmentos</small></div>
        <div class="variant-chip-list">
          ${VARIANT_RARITIES.map((rarity) => {
            const variant = getVariant(rarity.id);
            const unlocked = variants.includes(rarity.id);
            const affordable = (s.variantFragments || 0) >= variant.fragmentCost;
            return `<button class="variant-chip rarity-${rarity.id} ${unlocked ? 'unlocked' : ''}" data-unlock-variant="${rarity.id}" data-char-id="${c.id}" type="button" ${unlocked || !affordable ? 'disabled' : ''} title="${variant.description}">
              <span>${rarity.icon} ${rarity.label}</span><small>${unlocked ? 'Desbloqueada' : affordable ? 'Desbloquear' : variant.fragmentCost + ' frag.'}</small>
            </button>`;
          }).join('')}
        </div>
      </div>
    ` : '';

    return `
      <div class="char-card ${isActive ? 'active-pet' : ''}">
        <div class="char-thumb-box">
          <img class="char-thumb" style="filter:${portraitFilter}" src="${portraitSrc(c)}" alt="${c.name}" loading="lazy" decoding="async" referrerpolicy="no-referrer">
        </div>
        <strong>${c.name}</strong>
        <div class="char-meta-line">${typeMeta.label} · ATK ${cStats.atk} · ${rarity}</div>
        ${slotBtns}
        ${variantPanel}
        <button class="char-action-btn ${btnClass}" data-pick="${c.id}" type="button">${btnLabel}</button>
      </div>
    `;
  }).join('');
}

function closeModals() {
  $('#modal-catalog').classList.add('hidden');
  $('#modal-story').classList.add('hidden');
  $('#modal-workshop').classList.add('hidden');
  closeZoneMenu();
}

function openWorkshopModal(tab = 'base') {
  workshopTab = tab;
  closeModals();
  document.querySelectorAll('#workshop-tabs .filter-tab').forEach((t) => {
    t.classList.toggle('active', t.dataset.wtab === workshopTab);
  });
  $('#workshop-view-base').classList.toggle('hidden', workshopTab !== 'base');
  $('#workshop-view-challenges').classList.toggle('hidden', workshopTab !== 'challenges');
  $('#workshop-view-upgrades').classList.toggle('hidden', workshopTab !== 'upgrades');
  $('#workshop-view-achievements').classList.toggle('hidden', workshopTab !== 'achievements');
  $('#workshop-view-recovery').classList.toggle('hidden', workshopTab !== 'recovery');
  updateHUD();
  renderWorkshop();
  $('#modal-workshop').classList.remove('hidden');
}

// Populate Group Filter
const groups = [...new Set(catalog.map((x) => x.group))];
const groupSelect = $('#group-filter');
groups.forEach((g) => {
  const opt = document.createElement('option');
  opt.value = g;
  opt.textContent = g;
  groupSelect.appendChild(opt);
});

// Start Menu Listeners
$('#btn-menu-continue').addEventListener('click', () => {
  if (!hasSavedGame()) return;
  sfx.menuConfirm();
  enterGameWorld();
});

$('#btn-menu-create').addEventListener('click', () => {
  sfx.menuSelect();
  selectedStarterId = catalog[0].id;
  $('#create-player-name').value = hasSavedGame() ? (s.playerName || 'Exploradora') : 'Exploradora';
  renderStarterGrid();
  const starter = catalog.find((x) => x.id === selectedStarterId);
  if (starter) world.setMenuPreviewCharacter(starter);
  showMenuView('create');
});

$('#btn-menu-settings').addEventListener('click', () => {
  sfx.menuSelect();
  syncSettingsForm();
  showMenuView('settings');
});

$('#btn-menu-audio').addEventListener('click', () => {
  settings.muted = sfx.toggleMute();
  saveSettings();
  updateHUD();
  syncSettingsForm();
});

$('#create-starter-grid').addEventListener('click', (e) => {
  const card = e.target.closest('[data-starter]');
  if (!card) return;
  selectedStarterId = card.dataset.starter;
  renderStarterGrid();
  const char = catalog.find((x) => x.id === selectedStarterId);
  if (char) {
    sfx.menuSelect();
    world.setMenuPreviewCharacter(char);
  }
});

$('#create-difficulty-group').addEventListener('click', (e) => {
  const btn = e.target.closest('[data-diff]');
  if (!btn) return;
  selectedDifficulty = btn.dataset.diff;
  document.querySelectorAll('#create-difficulty-group .seg-btn').forEach((b) => {
    b.classList.toggle('active', b === btn);
  });
  $('#create-diff-desc').textContent = DIFFICULTIES[selectedDifficulty]?.desc || '';
  sfx.menuSelect();
});

$('#btn-create-start').addEventListener('click', () => {
  const pName = $('#create-player-name').value || 'Exploradora';
  s = freshState(selectedStarterId, pName, selectedDifficulty);
  save();
  sfx.captureSuccess();
  enterGameWorld();
  notify(`¡Aventura iniciada en mundo abierto con ${getPet().name}!`);
});

$('#btn-create-back').addEventListener('click', () => {
  sfx.menuSelect();
  world.setMenuPreviewCharacter(getPet());
  showMenuView('home');
});

// Settings View Listeners
$('#set-audio-mute').addEventListener('click', () => {
  settings.muted = !settings.muted;
  applyAllSettings();
  syncSettingsForm();
  if (!settings.muted) sfx.menuSelect();
});
$('#set-audio-volume').addEventListener('input', (e) => {
  settings.volume = Number(e.target.value);
  $('#set-audio-val').textContent = `${settings.volume}%`;
  applyAllSettings();
});
$('#set-audio-volume').addEventListener('change', () => sfx.menuSelect());
$('#set-quality-group').addEventListener('click', (e) => {
  const btn = e.target.closest('[data-quality]');
  if (!btn) return;
  settings.quality = btn.dataset.quality;
  sfx.menuSelect();
  applyAllSettings();
  syncSettingsForm();
});
$('#set-cam-dist').addEventListener('input', (e) => {
  settings.cameraDist = Number(e.target.value);
  $('#set-cam-dist-val').textContent = `${settings.cameraDist.toFixed(1)} m`;
  applyAllSettings();
});
$('#set-cam-sens').addEventListener('input', (e) => {
  settings.cameraSens = Number(e.target.value);
  $('#set-cam-sens-val').textContent = `${settings.cameraSens.toFixed(1)}x`;
  applyAllSettings();
});
$('#set-music-enabled').addEventListener('change', (e) => {
  settings.musicEnabled = Boolean(e.target.checked);
  applyAllSettings();
  sfx.menuSelect();
});
$('#set-show-radar').addEventListener('change', (e) => {
  settings.showRadar = Boolean(e.target.checked);
  applyAllSettings();
  sfx.menuSelect();
});
$('#set-show-hints').addEventListener('change', (e) => {
  settings.showHints = Boolean(e.target.checked);
  applyAllSettings();
  sfx.menuSelect();
});
$('#btn-settings-save').addEventListener('click', () => {
  saveSettings();
  sfx.menuConfirm();
  showMenuView('home');
  notify('Configuración guardada');
});
$('#btn-settings-reset').addEventListener('click', () => {
  settings = defaultSettings();
  saveSettings();
  applyAllSettings();
  syncSettingsForm();
  sfx.menuSelect();
  notify('Ajustes restablecidos');
});

// In-Game HUD Listeners
$('#btn-open-menu').addEventListener('click', () => {
  if (hasSavedGame()) save();
  sfx.menuSelect();
  openStartMenu('home');
});

$('#btn-zone-toggle').addEventListener('click', (e) => {
  e.stopPropagation();
  const menu = $('#zone-menu');
  const closed = menu.classList.toggle('hidden');
  $('#btn-zone-toggle').setAttribute('aria-expanded', closed ? 'false' : 'true');
});

document.addEventListener('click', (e) => {
  if (!e.target.closest('#zone-picker')) closeZoneMenu();
});

$('#party-slots').addEventListener('click', (e) => {
  const btn = e.target.closest('[data-party-slot]');
  if (btn) switchPartySlot(Number(btn.dataset.partySlot));
});

$('#btn-cycle-sphere').addEventListener('click', cycleActiveSphere);

$('#btn-open-catalog').addEventListener('click', () => {
  closeModals();
  renderCatalog();
  $('#modal-catalog').classList.remove('hidden');
});
$('#btn-close-catalog').addEventListener('click', closeModals);

$('#btn-open-base').addEventListener('click', () => openWorkshopModal('base'));
$('#btn-open-workshop').addEventListener('click', () => openWorkshopModal('challenges'));
$('#btn-close-workshop').addEventListener('click', closeModals);

$('#btn-open-story').addEventListener('click', () => {
  closeModals();
  updateHUD();
  $('#modal-story').classList.remove('hidden');
});
$('#btn-close-story').addEventListener('click', closeModals);

$('#modal-catalog').addEventListener('click', (e) => {
  if (e.target === $('#modal-catalog')) closeModals();
});
$('#modal-story').addEventListener('click', (e) => {
  if (e.target === $('#modal-story')) closeModals();
});
$('#modal-workshop').addEventListener('click', (e) => {
  if (e.target === $('#modal-workshop')) closeModals();
});

$('#workshop-tabs').addEventListener('click', (e) => {
  const tab = e.target.closest('[data-wtab]');
  if (!tab) return;
  openWorkshopModal(tab.dataset.wtab);
  sfx.menuSelect();
});

$('#workshop-view-base').addEventListener('change', (e) => {
  const sel = e.target.closest('[data-station-select]');
  if (sel) assignBaseWorker(sel.dataset.stationSelect, sel.value);
});
$('#workshop-view-base').addEventListener('click', (e) => {
  const btn = e.target.closest('[data-craft]');
  if (btn) craftRecipe(btn.dataset.craft);
});

$('#workshop-view-recovery').addEventListener('change', (e) => {
  const select = e.target.closest('[data-hacki-team]');
  if (!select || s.hackiRecovery?.started) return;
  const index = Number(select.dataset.hackiTeam);
  if (!Array.isArray(s.hackiRecovery.team)) s.hackiRecovery.team = [];
  s.hackiRecovery.team[index] = select.value || null;
  save();
  renderHackiRecovery();
});
$('#workshop-view-recovery').addEventListener('click', (e) => {
  if (e.target.closest('#btn-hacki-recovery')) advanceHackiRecovery();
});

$('#workshop-view-challenges').addEventListener('click', (e) => {
  const bBtn = e.target.closest('[data-claim-bounty]');
  if (bBtn) {
    claimBounty(bBtn.dataset.claimBounty);
    return;
  }
  const cBtn = e.target.closest('[data-claim-challenge]');
  if (cBtn) claimChallenge(cBtn.dataset.claimChallenge);
});

$('#workshop-view-upgrades').addEventListener('click', (e) => {
  const btn = e.target.closest('[data-upgrade]');
  if (btn) buyUpgrade(btn.dataset.upgrade);
});

$('#btn-photo').addEventListener('click', takePhoto);

$('#btn-toggle-audio').addEventListener('click', () => {
  settings.muted = sfx.toggleMute();
  saveSettings();
  updateHUD();
});

$('#btn-quest-collapse').addEventListener('click', () => {
  const card = $('#quest-tracker');
  const min = card.classList.toggle('minimized');
  $('#btn-quest-collapse').textContent = min ? '+' : '−';
});
$('#quest-open-journal').addEventListener('click', () => {
  closeModals();
  updateHUD();
  $('#modal-story').classList.remove('hidden');
});
$('#quest-goto-zone').addEventListener('click', () => {
  const z = $('#quest-goto-zone').dataset.targetZone;
  if (z) fastTravelToBiome(z);
});

const dockWrap = $('#bottom-dock-wrap');
const dockToggle = $('#btn-toggle-dock');
function toggleDock() {
  const collapsed = dockWrap.classList.toggle('collapsed');
  dockToggle.textContent = collapsed ? 'Mostrar barra (H)' : 'Ocultar barra (H)';
}
dockToggle.addEventListener('click', toggleDock);

window.addEventListener('keydown', (e) => {
  if (inMenu) return;
  if (e.target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;
  if (e.key === 'Enter' && !$('#chapter-cutscene').classList.contains('hidden')) {
    closeChapterCutscene();
    return;
  }
  if (e.key === '1') switchPartySlot(0);
  else if (e.key === '2') switchPartySlot(1);
  else if (e.key === '3') switchPartySlot(2);
  else if (e.key === '4') switchPartySlot(3);
  else if (e.key === '5') switchPartySlot(4);
  else if (e.key === 'c' || e.key === 'C') triggerCaptureThrow();
  else if (e.key === 'v' || e.key === 'V') useVitalPotion();
  else if (e.key === 'h' || e.key === 'H') toggleDock();
  else if (e.key === 'p' || e.key === 'P') takePhoto();
  else if (e.key === 'Escape') {
    closeChapterCutscene();
    closeModals();
  }
});

$('#search').addEventListener('input', renderCatalog);
groupSelect.addEventListener('change', renderCatalog);

$('#ownership-tabs').addEventListener('click', (e) => {
  const tab = e.target.closest('[data-own]');
  if (!tab) return;
  ownershipFilter = tab.dataset.own;
  document.querySelectorAll('#ownership-tabs .filter-tab').forEach((t) => {
    t.classList.toggle('active', t === tab);
  });
  renderCatalog();
});

$('#choices').addEventListener('click', (e) => {
  const selectVariantBtn = e.target.closest('[data-select-variant]');
  if (selectVariantBtn) {
    const characterId = selectVariantBtn.dataset.charId;
    const rarityId = selectVariantBtn.dataset.selectVariant;
    if (!getVariantCollection(s.variantCollection, characterId).includes(rarityId)) return;
    s.activeVariants[characterId] = rarityId;
    save();
    renderCatalog();
    return;
  }
  const variantBtn = e.target.closest('[data-unlock-variant]');
  if (variantBtn) {
    const characterId = variantBtn.dataset.charId;
    const rarityId = variantBtn.dataset.unlockVariant;
    const result = unlockVariant(s.variantCollection, s.variantFragments || 0, characterId, rarityId);
    if (!result.ok) { notify(result.reason); return; }
    s.variantCollection = result.collection;
    s.variantFragments = result.fragments;
    sfx.captureSuccess();
    notify('¡Variante ' + getPet(characterId).name + ' ' + getVariant(rarityId).label + ' desbloqueada!');
    save();
    renderCatalog();
    return;
  }
  const slotBtn = e.target.closest('[data-assign-slot]');
  if (slotBtn) {
    assignToPartySlot(slotBtn.dataset.charId, Number(slotBtn.dataset.assignSlot));
    return;
  }
  const btn = e.target.closest('[data-pick]');
  if (btn) adoptOrActivate(btn.dataset.pick);
});

document.querySelectorAll('[data-zone]').forEach((btn) => {
  btn.addEventListener('click', () => fastTravelToBiome(btn.dataset.zone));
});

$('#interact-prompt').addEventListener('click', () => world.interactNearest());
$('#btn-attack').addEventListener('click', () => world.attackNearest());
$('#btn-special').addEventListener('click', () => world.specialAttack());
$('#btn-capture').addEventListener('click', triggerCaptureThrow);
$('#btn-potion').addEventListener('click', useVitalPotion);
$('#btn-jump').addEventListener('click', () => world.jump());
$('#btn-dash').addEventListener('click', () => world.dash());
$('#story-button').addEventListener('click', handleStoryButtonClick);
$('#btn-cutscene-close').addEventListener('click', closeChapterCutscene);

// Army Cheto Mode Toggles & Recruitment
$('#btn-army-cheto')?.addEventListener('click', toggleChetoMode);
$('#btn-m-toggle-cheto')?.addEventListener('click', toggleChetoMode);
$('#btn-m-recruit-army')?.addEventListener('click', () => {
  recruitChetoArmy();
  closeMobileDrawer();
});
$('#btn-dex-recruit-army')?.addEventListener('click', () => {
  recruitChetoArmy();
});

// Mobile Slide-Over Drawer
const mobileDrawer = $('#mobile-nav-drawer');
function openMobileDrawer() {
  if (!mobileDrawer) return;
  mobileDrawer.classList.remove('hidden');
  updateHUD();
}
function closeMobileDrawer() {
  if (!mobileDrawer) return;
  mobileDrawer.classList.add('hidden');
}
$('#btn-mobile-menu')?.addEventListener('click', openMobileDrawer);
$('#btn-m-drawer-close')?.addEventListener('click', closeMobileDrawer);
$('#m-drawer-scrim')?.addEventListener('click', closeMobileDrawer);

$('#btn-m-open-dex')?.addEventListener('click', () => {
  closeMobileDrawer();
  closeModals();
  renderCatalog();
  $('#modal-catalog').classList.remove('hidden');
});
$('#btn-m-open-base')?.addEventListener('click', () => {
  closeMobileDrawer();
  openWorkshopModal('base');
});
$('#btn-m-open-story')?.addEventListener('click', () => {
  closeMobileDrawer();
  closeModals();
  renderStoryJournal();
  $('#modal-story').classList.remove('hidden');
});
$('#btn-m-toggle-sound')?.addEventListener('click', () => {
  sfx.setMuted(!sfx.muted);
  updateHUD();
});
$('#btn-m-open-menu')?.addEventListener('click', () => {
  closeMobileDrawer();
  openStartMenu('home');
});

$('#m-biomes-grid')?.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-zone]');
  if (btn) {
    fastTravelToBiome(btn.dataset.zone);
    closeMobileDrawer();
  }
});

// Mobile Touch Virtual D-Pad (Smooth Continuous Movement & Cardinal Buttons)
const dpadWrap = $('#mobile-dpad-wrap');
let dpadActive = false;

function updateDpadFromCoords(clientX, clientY) {
  if (!dpadWrap || inMenu) return;
  const rect = dpadWrap.getBoundingClientRect();
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;
  const dx = clientX - cx;
  const dy = clientY - cy;
  const dist = Math.hypot(dx, dy);
  if (dist > 8) {
    const maxR = rect.width * 0.42;
    const nx = Math.max(-1, Math.min(1, dx / maxR));
    const nz = Math.max(-1, Math.min(1, dy / maxR));
    world.setVirtualMove(nx, nz);
    const stick = $('#dpad-center .dpad-stick');
    if (stick) {
      stick.style.transform = `translate(${Math.max(-20, Math.min(20, dx * 0.4))}px, ${Math.max(-20, Math.min(20, dy * 0.4))}px)`;
    }
  } else {
    world.clearVirtualMove();
  }
}

function stopDpad() {
  dpadActive = false;
  world.clearVirtualMove();
  const stick = $('#dpad-center .dpad-stick');
  if (stick) stick.style.transform = 'translate(0px, 0px)';
}

if (dpadWrap) {
  dpadWrap.addEventListener('pointerdown', (e) => {
    dpadActive = true;
    dpadWrap.setPointerCapture?.(e.pointerId);
    updateDpadFromCoords(e.clientX, e.clientY);
  });
  dpadWrap.addEventListener('pointermove', (e) => {
    if (dpadActive) updateDpadFromCoords(e.clientX, e.clientY);
  });
  dpadWrap.addEventListener('pointerup', stopDpad);
  dpadWrap.addEventListener('pointercancel', stopDpad);
}

$('#dpad-up')?.addEventListener('pointerdown', (e) => { e.stopPropagation(); world.setVirtualMove(0, -1); });
$('#dpad-up')?.addEventListener('pointerup', stopDpad);
$('#dpad-down')?.addEventListener('pointerdown', (e) => { e.stopPropagation(); world.setVirtualMove(0, 1); });
$('#dpad-down')?.addEventListener('pointerup', stopDpad);
$('#dpad-left')?.addEventListener('pointerdown', (e) => { e.stopPropagation(); world.setVirtualMove(-1, 0); });
$('#dpad-left')?.addEventListener('pointerup', stopDpad);
$('#dpad-right')?.addEventListener('pointerdown', (e) => { e.stopPropagation(); world.setVirtualMove(1, 0); });
$('#dpad-right')?.addEventListener('pointerup', stopDpad);

// Mobile Touch Action Buttons
$('#m-touch-attack')?.addEventListener('click', (e) => {
  e.preventDefault();
  world.attackNearest();
});
$('#m-touch-special')?.addEventListener('click', (e) => {
  e.preventDefault();
  world.specialAttack();
});
$('#m-touch-dash')?.addEventListener('click', (e) => {
  e.preventDefault();
  world.dash();
});
$('#m-touch-jump')?.addEventListener('click', (e) => {
  e.preventDefault();
  world.jump();
});
$('#m-touch-potion')?.addEventListener('click', (e) => {
  e.preventDefault();
  useVitalPotion();
});
$('#m-touch-capture')?.addEventListener('click', (e) => {
  e.preventDefault();
  triggerCaptureThrow();
});
$('#m-touch-interact')?.addEventListener('click', (e) => {
  e.preventDefault();
  world.interactNearest();
});

// Horizontal Wheel Scroll on Top RPG HUD Bar
const hudTopbar = document.querySelector('.hud-topbar');
if (hudTopbar) {
  hudTopbar.addEventListener('wheel', (e) => {
    if (e.deltaY !== 0 && hudTopbar.scrollWidth > hudTopbar.clientWidth) {
      e.preventDefault();
      hudTopbar.scrollLeft += e.deltaY;
    }
  }, { passive: false });
}

// Palworld-style Passive Base Production Tick (every 12s)
window.setInterval(() => {
  if (inMenu || !hasSavedGame()) return;
  let produced = false;
  let totalBonusLumis = 0;
  for (const st of BASE_STATIONS) {
    const workerId = s.baseWorkers?.[st.id];
    if (workerId && s.pets[workerId]) {
      s.inventory[st.produces] = (s.inventory[st.produces] || 0) + 1;
      if (st.id === 'forge') s.inventory.wood = (s.inventory.wood || 0) + 1;
      totalBonusLumis += st.bonusLumis;
      produced = true;
    }
  }
  if (produced) {
    s.lumis += totalBonusLumis;
    save();
    updateHUD();
    if (!$('#modal-workshop').classList.contains('hidden')) renderWorkshop();
  }
}, 12000);

// Boot Directly Into Animated 3D Start Menu (Starts from ZERO if no v5 save exists)
applyAllSettings();
openStartMenu('home');
