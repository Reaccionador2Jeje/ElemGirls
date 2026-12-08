import catalog from './catalog.json';
import { ElemWorld3D } from './world3d.js';
import { sfx } from './audio.js';
import { STORY_CHAPTERS } from './story.js';
import {
  REWARDS,
  UPGRADES,
  ACHIEVEMENTS,
  CHALLENGES,
  generateBountyTrio,
  getUpgradeEffects,
  getCharacterPrice,
  getRarityLabel
} from './economy.js';

const $ = (q) => document.querySelector(q);
const KEY = 'elemgirls-3d-save-v4';
const SETTINGS_KEY = 'elemgirls-settings-v1';

const ZONE_NAMES = {
  house: 'Casa Elemental',
  cafe: 'Café Estelar',
  park: 'Parque Elemental',
  observatory: 'Observatorio Lumínico'
};

const DIFFICULTIES = {
  relaxed: { lumis: 50, mult: 1.0, desc: 'Comienzas con 50 Lumis y menor gasto de energía.' },
  standard: { lumis: 0, mult: 1.0, desc: 'Empiezas desde cero (0 Lumis, Nivel 1) con progresión clásica.' },
  challenge: { lumis: 0, mult: 1.4, desc: 'Empiezas desde cero (0 Lumis), gastos mayores y +40% Lumis al explorar.' }
};

function defaultSettings() {
  return {
    quality: 'high',
    cameraDist: 10.2,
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
    lumis: diff.lumis,
    pets: {
      [starterId]: { hunger: 85, energy: 85, happiness: 85, friendship: 0, xp: 0, level: 1 }
    },
    day: 1,
    chapter: 0,
    story: {
      chapterIdx: 0,
      stepIdx: 0,
      coinProgress: 0,
      rareProgress: 0,
      dashProgress: 0,
      petProgress: 0,
      greetProgress: 0,
      careProgress: 0,
      maxComboReached: 0,
      photoDone: false,
      completed: false
    },
    stats: {
      totalCoins: 0,
      rareCoins: 0,
      dashes: 0,
      petsGiven: 0,
      greets: 0,
      careActions: 0,
      photosTaken: 0,
      combo4Hits: 0,
      chaptersCleared: 0
    },
    photoZones: [],
    claimedChallenges: {},
    bountyRound: 1,
    bounties: generateBountyTrio(1, {}),
    zone: 'house',
    visitedZones: ['house'],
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
    const base = freshState();
    const mergedStats = { ...base.stats, ...(saved.stats || {}) };
    s = {
      ...base,
      ...saved,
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
      visitedZones: Array.isArray(saved.visitedZones) && saved.visitedZones.length ? saved.visitedZones : ['house']
    };
  } else {
    s = freshState();
  }
} catch {
  s = freshState();
}

const clamp = (n) => Math.max(0, Math.min(100, Math.round(n)));
const getPet = () => catalog.find((x) => x.id === s.pet) || catalog[0];
const getOwnedCharacters = () => catalog.filter((x) => Boolean(s.pets[x.id]));
const getPetStats = (id = s.pet) => {
  if (!s.pets[id]) {
    s.pets[id] = { hunger: 80, energy: 80, happiness: 80, friendship: 0, xp: 0, level: 1 };
  }
  return s.pets[id];
};
const portraitSrc = (c) => c.image || `./characters/${c.id}.svg`;
const rewardMultiplier = () => (DIFFICULTIES[s.difficulty]?.mult || 1.0);

let ownershipFilter = 'all';
let workshopTab = 'challenges';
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
  const maxLvl = Math.max(...Object.values(s.pets || {}).map((p) => p.level || 1));
  const totalUpgrades = getTotalUpgradeLevels();

  if ((st.totalCoins || 0) >= 1) unlockAchievement('first_coin');
  if ((st.totalCoins || 0) >= 50) unlockAchievement('coin_50');
  if ((st.totalCoins || 0) >= 250) unlockAchievement('coin_250');
  if ((st.rareCoins || 0) >= 10) unlockAchievement('rare_10');
  if ((st.rareCoins || 0) >= 40) unlockAchievement('rare_40');
  if ((st.combo4Hits || 0) >= 10) unlockAchievement('combo4_10');
  if ((st.dashes || 0) >= 25) unlockAchievement('dash_25');
  if ((st.dashes || 0) >= 120) unlockAchievement('dash_120');
  if ((st.petsGiven || 0) >= 10) unlockAchievement('pet_10');
  if ((st.greets || 0) >= 15) unlockAchievement('greet_15');
  if ((st.photosTaken || 0) >= 1) unlockAchievement('photo_1');
  if ((s.photoZones || []).length >= 4) unlockAchievement('photo_all');
  if ((s.visitedZones || []).length >= 4) unlockAchievement('explorer_all');
  if (totalUpgrades >= 1) unlockAchievement('upgrader');
  if (totalUpgrades >= 12) unlockAchievement('max_upgrades');
  if (ownedCount >= 2) unlockAchievement('first_adopt');
  if (ownedCount >= 5) unlockAchievement('collector_5');
  if (ownedCount >= 20) unlockAchievement('collector_20');
  if (ownedCount >= 50) unlockAchievement('collector_50');
  if (ownedCount >= 100) unlockAchievement('collector_100');
  if (maxLvl >= 3) unlockAchievement('level_3');
  if (maxLvl >= 8) unlockAchievement('level_8');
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
    s.lumis += 40;
    leveledUp = true;
    sfx.levelUp();
    showCelebration('¡SUBIDA DE NIVEL!', `${getPet().name} · Nivel ${st.level}`, '+40 Lumis');
    if (typeof world !== 'undefined' && world.companionGroup) {
      world.emitWorldPopup(world.companionGroup.position.clone().setY(2.2), `★ Nivel ${st.level}!`, '#ffd46b');
    }
  }
  if (leveledUp) {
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
  if (step.type === 'collect_coins') {
    const cur = Math.min(step.targetCount, s.story.coinProgress || 0);
    return `${step.label} (${cur}/${step.targetCount})`;
  }
  if (step.type === 'collect_rare') {
    const cur = Math.min(step.targetCount, s.story.rareProgress || 0);
    return `${step.label} (${cur}/${step.targetCount})`;
  }
  if (step.type === 'use_dash') {
    const cur = Math.min(step.targetCount, s.story.dashProgress || 0);
    return `${step.label} (${cur}/${step.targetCount})`;
  }
  if (step.type === 'pet_companion') {
    const cur = Math.min(step.targetCount, s.story.petProgress || 0);
    return `${step.label} (${cur}/${step.targetCount})`;
  }
  if (step.type === 'combo') {
    const cur = Math.min(step.targetCombo, s.story.maxComboReached || 0);
    return `${step.label} (x${cur}/x${step.targetCombo})`;
  }
  if (step.type === 'upgrade_level') {
    const cur = Math.min(step.targetTotal, getTotalUpgradeLevels());
    return `${step.label} (${cur}/${step.targetTotal})`;
  }
  if (step.type === 'friendship') {
    const cur = getPetStats().friendship;
    return `${step.label} (${cur}%/${step.targetValue}%)`;
  }
  if (step.type === 'own_count') {
    const cur = Math.min(step.targetCount, Object.keys(s.pets).length);
    return `${step.label} (${cur}/${step.targetCount})`;
  }
  if (step.type === 'greet') {
    const cur = Math.min(step.targetCount, s.story.greetProgress || 0);
    return `${step.label} (${cur}/${step.targetCount})`;
  }
  if (step.type === 'care') {
    const cur = Math.min(step.targetCount, s.story.careProgress || 0);
    return `${step.label} (${cur}/${step.targetCount})`;
  }
  if (step.type === 'pet_level') {
    const cur = getPetStats().level;
    return `${step.label} (Nv.${cur}/${step.targetLevel})`;
  }
  return step.label;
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
  s.story.petProgress = 0;
  s.story.greetProgress = 0;
  s.story.careProgress = 0;
  s.story.maxComboReached = 0;
  s.story.photoDone = false;

  if (s.story.stepIdx >= chap.steps.length) {
    s.lumis += chap.rewardLumis;
    awardXp(chap.rewardXp);
    s.day += 1;
    if (s.stats) s.stats.chaptersCleared = Math.max(s.stats.chaptersCleared || 0, chap.id);
    sfx.adopt();
    showCelebration(`CAPÍTULO ${chap.id} COMPLETADO`, chap.title, `+${chap.rewardLumis} Lumis`);
    say(`¡Lo logramos, ${s.playerName}! Completamos "${chap.title}" y ganamos ${chap.rewardLumis} Lumis.`);

    s.story.chapterIdx += 1;
    s.story.stepIdx = 0;
    if (s.story.chapterIdx >= STORY_CHAPTERS.length) {
      s.story.completed = true;
      s.story.chapterIdx = STORY_CHAPTERS.length - 1;
      unlockAchievement('campaign_clear');
    } else {
      const nextChap = STORY_CHAPTERS[s.story.chapterIdx];
      setTimeout(() => {
        notify(`Cap. ${nextChap.id} (${nextChap.difficulty}): ${nextChap.steps.length} objetivos`);
      }, 1600);
    }
  } else {
    sfx.action();
    const nextStep = getActiveStep();
    if (nextStep) {
      notify(`Nuevo objetivo: ${nextStep.label}`);
    }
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

  if (step.type === 'visit_zone' && s.zone === step.zone) {
    advanceStoryStep();
  } else if (step.type === 'collect_coins' && (s.story.coinProgress || 0) >= step.targetCount) {
    advanceStoryStep();
  } else if (step.type === 'collect_rare' && (s.story.rareProgress || 0) >= step.targetCount) {
    advanceStoryStep();
  } else if (step.type === 'use_dash' && (s.story.dashProgress || 0) >= step.targetCount) {
    advanceStoryStep();
  } else if (step.type === 'pet_companion' && (s.story.petProgress || 0) >= step.targetCount) {
    advanceStoryStep();
  } else if (step.type === 'combo' && (s.story.maxComboReached || 0) >= step.targetCombo) {
    advanceStoryStep();
  } else if (step.type === 'upgrade_level' && getTotalUpgradeLevels() >= step.targetTotal) {
    advanceStoryStep();
  } else if (step.type === 'friendship' && getPetStats().friendship >= step.targetValue) {
    advanceStoryStep();
  } else if (step.type === 'take_photo' && s.story.photoDone) {
    advanceStoryStep();
  } else if (step.type === 'own_count' && Object.keys(s.pets).length >= step.targetCount) {
    advanceStoryStep();
  } else if (step.type === 'greet' && (s.story.greetProgress || 0) >= step.targetCount) {
    advanceStoryStep();
  } else if (step.type === 'care' && (s.story.careProgress || 0) >= step.targetCount) {
    advanceStoryStep();
  } else if (step.type === 'pet_level' && getPetStats().level >= step.targetLevel) {
    advanceStoryStep();
  }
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
  const bounds = Math.max(4, state.bounds || 7);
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

  for (const coin of state.coins || []) {
    ctx.fillStyle = coin.rare ? '#7be3ff' : '#ffd46b';
    ctx.beginPath();
    ctx.arc(cx + coin.x * scale, cy + coin.z * scale, coin.rare ? 3.2 : 2.3, 0, Math.PI * 2);
    ctx.fill();
  }

  for (const res of state.residents || []) {
    ctx.fillStyle = '#c59bff';
    ctx.beginPath();
    ctx.arc(cx + res.x * scale, cy + res.z * scale, 2.8, 0, Math.PI * 2);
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
    ctx.arc(cx + state.companion.x * scale, cy + state.companion.z * scale, 3.6, 0, Math.PI * 2);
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
    ctx.moveTo(0, 5.5);
    ctx.lineTo(-4, -4);
    ctx.lineTo(4, -4);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

function updateStoryUI() {
  const chap = getActiveChapter();
  const step = getActiveStep();

  if (s.story.completed || !chap) {
    $('#quest-kicker').textContent = 'CAMPAÑA COMPLETADA';
    $('#quest-title').textContent = 'Leyenda de Lumina';
    $('#quest-step-label').textContent = 'Explora libremente o reinicia desde el diario.';
    $('#quest-bar-fill').style.width = '100%';
    $('#quest-goto-zone').classList.add('hidden');

    $('#chapter-num').textContent = '★';
    $('#chapter-title').textContent = `Campaña completada (${STORY_CHAPTERS.length} / ${STORY_CHAPTERS.length})`;
    $('#chapter-state').textContent = 'Todos los portales de Lumina están en armonía';
    $('#story-button').textContent = 'Reiniciar campaña';
    $('#story-text').textContent = `¡Has completado los ${STORY_CHAPTERS.length} capítulos crecientes por toda Lumina! Puedes reiniciar para volver a jugar las misiones.`;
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
      gotoBtn.textContent = `Ir a ${ZONE_NAMES[step.zone] || step.zone}`;
      gotoBtn.dataset.targetZone = step.zone;
      gotoBtn.classList.remove('hidden');
    } else {
      gotoBtn.classList.add('hidden');
    }

    $('#chapter-num').textContent = String(chap.id).padStart(2, '0');
    $('#chapter-title').textContent = `${chap.title} (${chap.difficulty})`;
    $('#chapter-state').textContent = `Paso ${s.story.stepIdx + 1} / ${totalSteps} · Recompensa +${chap.rewardLumis} Lumis`;
    $('#story-button').textContent = 'Seguir jugando en 3D';
    $('#story-text').textContent = chap.summary;

    $('#story-steps-list').innerHTML = chap.steps.map((st, idx) => {
      const isDone = idx < s.story.stepIdx;
      const isActive = idx === s.story.stepIdx;
      const icon = isDone ? '✓' : isActive ? '▶' : '○';
      const cls = isDone ? 'done' : isActive ? 'active' : '';
      const label = isActive ? formatStepLabel(st) : st.label;
      return `<div class="step-row ${cls}"><span>${icon} ${label}</span><small>${ZONE_NAMES[st.zone] || ''}</small></div>`;
    }).join('');
  }

  $('#story-chapters-list').innerHTML = STORY_CHAPTERS.map((c, idx) => {
    const isDone = s.story.completed || idx < s.story.chapterIdx;
    const isActive = !s.story.completed && idx === s.story.chapterIdx;
    const cls = isDone ? 'done' : isActive ? 'active' : '';
    const status = isDone ? 'Completado' : isActive ? 'En curso' : `${c.steps.length} pasos · ${c.difficulty}`;
    return `<div class="chapter-row ${cls}"><span>${String(c.id).padStart(2, '0')} · ${c.title}</span><small>${status} (+${c.rewardLumis} Lumis)</small></div>`;
  }).join('');
}

function updateHUD() {
  const c = getPet();
  const st = getPetStats();

  $('#hud-portrait').src = portraitSrc(c);
  $('#hud-portrait').alt = c.name;
  $('#hud-name').textContent = c.name;
  $('#hud-level').textContent = `Nivel ${st.level}`;
  $('#hud-xp').textContent = `${st.xp}/100 XP`;

  $('#hud-stats').innerHTML = `
    <span>Hambre ${st.hunger}%</span>
    <span>Energía ${st.energy}%</span>
    <span>Felicidad ${st.happiness}%</span>
    <span>Amistad ${st.friendship}%</span>
  `;

  $('#lumis-balance').textContent = String(s.lumis);
  $('#modal-lumis').textContent = String(s.lumis);
  const wLumis = $('#workshop-lumis');
  if (wLumis) wLumis.textContent = String(s.lumis);
  const chProg = $('#challenges-progress');
  if (chProg) {
    const claimed = CHALLENGES.filter((c) => Boolean(s.claimedChallenges?.[c.id])).length;
    chProg.textContent = `${claimed} / ${CHALLENGES.length} desafíos`;
  }
  const achProg = $('#achievements-progress');
  if (achProg) {
    const unlocked = ACHIEVEMENTS.filter((a) => Boolean(s.achievements?.[a.id])).length;
    achProg.textContent = `${unlocked} / ${ACHIEVEMENTS.length} logros`;
  }
  $('#day').textContent = `Día ${s.day}`;

  const ownedChars = getOwnedCharacters();
  $('#unlocked-count').textContent = `${ownedChars.length} / ${catalog.length} adoptadas`;

  $('#collection').innerHTML = ownedChars
    .map((x) => `<span class="collection-item">${x.id} · ${x.name}</span>`)
    .join('');

  $('#btn-toggle-audio').textContent = sfx.muted ? 'Silencio' : 'Sonido';
  $('#btn-menu-audio').textContent = sfx.muted ? 'Sonido silenciado' : 'Sonido activo';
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

// Initialize 3D Engine (boots directly into Animated 3D Start Menu)
const worldMount = $('#world-canvas');
const world = new ElemWorld3D(worldMount, {
  startInMenu: true,
  onCoinCollect: (isRare, worldPos) => {
    const now = Date.now();
    if (now - lastCoinTime < 4500) {
      comboCount = Math.min(4, comboCount + 1);
    } else {
      comboCount = 1;
    }
    lastCoinTime = now;
    clearTimeout(comboTimer);
    comboTimer = setTimeout(() => {
      comboCount = 0;
      updateComboBadge();
    }, 4500);

    const effects = getUpgradeEffects(s.upgrades);
    const baseGain = isRare ? REWARDS.coinRare : REWARDS.coinNormal;
    const totalGain = Math.round(baseGain * comboCount * rewardMultiplier() * effects.lumisMult);
    s.lumis += totalGain;
    awardXp((isRare ? 12 : 6) * comboCount);

    const step = getActiveStep();
    if (step && step.type === 'collect_coins') {
      s.story.coinProgress = (s.story.coinProgress || 0) + 1;
    } else if (step && step.type === 'collect_rare' && isRare) {
      s.story.rareProgress = (s.story.rareProgress || 0) + 1;
    } else if (step && step.type === 'combo') {
      s.story.maxComboReached = Math.max(s.story.maxComboReached || 0, comboCount);
    }

    if (!s.stats) s.stats = {};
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
  onPropInteract: (actionType, message, propId) => {
    const st = getPetStats();
    if (actionType === 'rest') {
      st.energy = clamp(st.energy + 20);
      s.lumis += REWARDS.rest;
    } else if (actionType === 'feed') {
      st.hunger = clamp(st.hunger + 20);
      st.happiness = clamp(st.happiness + 6);
      s.lumis += REWARDS.feed;
    } else {
      st.happiness = clamp(st.happiness + 12);
      st.friendship = clamp(st.friendship + 10);
      s.lumis += REWARDS.interactProp;
    }
    awardXp(15);
    sfx.action();
    world.triggerAction(actionType);
    if (world.playerGroup) {
      world.emitWorldPopup(world.playerGroup.position.clone().setY(2.1), '+25 Lumis', '#b78aff');
    }
    say(message);
    notify(message);

    const step = getActiveStep();
    if (step && step.type === 'interact' && step.targetId === propId) {
      advanceStoryStep();
      return;
    }

    save();
    evaluateStoryProgress();
    updateHUD();
  },
  onStoryBeacon: (beaconId) => {
    const step = getActiveStep();
    if (step && step.type === 'beacon' && step.beaconId === beaconId) {
      world.addCameraShake(0.18);
      advanceStoryStep();
    }
  },
  onResidentGreet: (char) => {
    const st = getPetStats();
    st.friendship = clamp(st.friendship + 8);
    st.happiness = clamp(st.happiness + 6);
    s.lumis += 10;
    awardXp(10);
    if (!s.stats) s.stats = {};
    s.stats.greets = (s.stats.greets || 0) + 1;
    const step = getActiveStep();
    if (step && step.type === 'greet') {
      s.story.greetProgress = (s.story.greetProgress || 0) + 1;
    }
    sfx.coin();
    say(`¡Hola, ${s.playerName}! Qué alegría verte por aquí con ${getPet().name}. (+10 Lumis)`, char.name);
    notify(`Saludaste a ${char.name} · +10 Lumis y +8 Amistad`);
    checkAchievements();
    save();
    evaluateStoryProgress();
    updateHUD();
  },
  onCompanionPet: () => {
    const st = getPetStats();
    st.friendship = clamp(st.friendship + 12);
    st.happiness = clamp(st.happiness + 10);
    s.lumis += 8;
    awardXp(12);
    if (!s.stats) s.stats = {};
    s.stats.petsGiven = (s.stats.petsGiven || 0) + 1;
    const step = getActiveStep();
    if (step && step.type === 'pet_companion') {
      s.story.petProgress = (s.story.petProgress || 0) + 1;
    }
    sfx.action();
    say(`¡Me encantan tus mimos, ${s.playerName}! (+8 Lumis y +12 Amistad)`);
    save();
    checkAchievements();
    evaluateStoryProgress();
    updateHUD();
  },
  onWorldPopup: (text, sx, sy, color) => {
    spawnWorldPopup(text, sx, sy, color);
  },
  onPortalUse: (targetZone) => {
    switchZone(targetZone);
  },
  onJump: () => {
    sfx.jump();
  },
  onDash: () => {
    sfx.dash();
    world.addCameraShake(0.09);
    if (!s.stats) s.stats = {};
    s.stats.dashes = (s.stats.dashes || 0) + 1;
    const step = getActiveStep();
    if (step && step.type === 'use_dash') {
      s.story.dashProgress = (s.story.dashProgress || 0) + 1;
    }
    checkAchievements();
    evaluateStoryProgress();
    updateHUD();
  },
  onStep: (sprint) => {
    sfx.step(sprint);
  },
  onLand: () => {
    sfx.land();
  },
  onFrameState: (state) => {
    if (inMenu) return;
    const promptEl = $('#interact-prompt');
    if (state.nearestPrompt) {
      $('#interact-label').textContent = state.nearestPrompt;
      promptEl.classList.remove('hidden');
    } else {
      promptEl.classList.add('hidden');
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

    const dashFill = $('#dash-fill');
    const dashBtn = $('#btn-dash');
    const dashStatus = $('#dash-status');
    const pct = Math.round(Math.min(1, Math.max(0, state.dashRatio)) * 100);
    if (dashFill) dashFill.style.width = `${pct}%`;
    if (dashBtn) dashBtn.classList.toggle('ready', Boolean(state.dashReady));
    if (dashStatus) dashStatus.textContent = state.dashReady ? 'Dash listo' : `Recarga ${pct}%`;

    drawRadar(state);
  },
  onContextLost: () => {
    $('#webgl-fallback').classList.remove('hidden');
  },
  onContextRestored: () => {
    $('#webgl-fallback').classList.add('hidden');
  }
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
    $('#continue-meta').textContent = `${pet.name} · ${ZONE_NAMES[s.zone] || 'Casa Elemental'} · ${s.lumis} Lumis · ${chapText}`;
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
  const support = hasSave && getOwnedCharacters().length > 1
    ? getOwnedCharacters()
    : catalog.slice(0, 3);
  world.setMenuMode(true, showcase, support);
  updateHUD();
}

function enterGameWorld() {
  inMenu = false;
  $('#start-menu').classList.add('hidden');
  $('#game-hud').classList.remove('hidden');
  world.setMenuMode(false);
  const startZone = s.zone || 'house';
  switchZone(startZone, true);
  world.setCharacter(getPet(), getOwnedCharacters());
  world.setUpgradeStats(getUpgradeEffects(s.upgrades));
  applyAllSettings();
  sfx.startMusicLoop();
  checkAchievements();
  evaluateStoryProgress();
  syncWorldStoryObjective();
  updateHUD();
  renderCatalog();
  renderWorkshop();
}

function closeZoneMenu() {
  $('#zone-menu').classList.add('hidden');
  $('#btn-zone-toggle').setAttribute('aria-expanded', 'false');
}

function switchZone(zoneId, silent = false) {
  s.zone = zoneId;
  if (!Array.isArray(s.visitedZones)) s.visitedZones = ['house'];
  if (!s.visitedZones.includes(zoneId)) {
    s.visitedZones.push(zoneId);
  }
  world.loadZone(zoneId);
  if (!silent) sfx.portal();
  closeZoneMenu();
  $('#current-zone-label').textContent = ZONE_NAMES[zoneId] || zoneId;
  document.querySelectorAll('[data-zone]').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.zone === zoneId);
  });
  say(`¡Llegamos a ${ZONE_NAMES[zoneId] || zoneId}, ${s.playerName}! Explora y usa los portales.`);
  checkAchievements();
  evaluateStoryProgress();
  syncWorldStoryObjective();
  if (hasSavedGame()) save();
  updateHUD();
}

function performCareAction(action) {
  const st = getPetStats();
  const energyCostPlay = s.difficulty === 'relaxed' ? 8 : s.difficulty === 'challenge' ? 18 : 14;
  if (action === 'play' && st.energy < energyCostPlay) {
    sfx.error();
    notify('Tu compañera necesita descansar antes de jugar.');
    return;
  }

  const config = {
    feed: { hunger: 22, happiness: 5, xp: 10, lumis: REWARDS.feed, msg: '¡Qué deliciosa merienda! (+10 Lumis)' },
    play: { happiness: 18, energy: -energyCostPlay, hunger: -6, friendship: 5, xp: 18, lumis: REWARDS.play, msg: '¡Qué divertido jugar en Lumina! (+18 Lumis)' },
    talk: { friendship: 9, happiness: 7, xp: 14, lumis: REWARDS.talk, msg: `Me encanta compartir historias contigo, ${s.playerName}. (+14 Lumis)` },
    rest: { energy: 28, hunger: -4, xp: 8, lumis: REWARDS.rest, msg: 'Un respiro y seguimos explorando. (+8 Lumis)' }
  }[action];

  if (!config) return;
  if (config.hunger) st.hunger = clamp(st.hunger + config.hunger);
  if (config.energy) st.energy = clamp(st.energy + config.energy);
  if (config.happiness) st.happiness = clamp(st.happiness + config.happiness);
  if (config.friendship) st.friendship = clamp(st.friendship + config.friendship);
  s.lumis += config.lumis;
  awardXp(config.xp);

  if (!s.stats) s.stats = {};
  s.stats.careActions = (s.stats.careActions || 0) + 1;
  const step = getActiveStep();
  if (step && step.type === 'care') {
    s.story.careProgress = (s.story.careProgress || 0) + 1;
  }

  sfx.action();
  world.triggerAction(action);
  say(config.msg);
  notify(config.msg);
  checkAchievements();
  save();
  evaluateStoryProgress();
  updateHUD();
}

function adoptOrSelect(id) {
  const c = catalog.find((x) => x.id === id);
  if (!c) return;

  const isOwned = Boolean(s.pets[id]);
  if (!isOwned) {
    const price = getCharacterPrice(c);
    if (s.lumis < price) {
      sfx.error();
      notify(`Necesitas ${price - s.lumis} Lumis más para adoptar a ${c.name}.`);
      return;
    }
    s.lumis -= price;
    s.pets[id] = { hunger: 85, energy: 85, happiness: 85, friendship: 10, xp: 0, level: 1 };
    sfx.adopt();
    notify(`¡Adoptaste a ${c.name} por ${price} Lumis!`);
    say(`¡Hola, ${s.playerName}! Soy ${c.name}. ¡Gracias por invitarme a vivir en Lumina!`);
  } else {
    sfx.action();
    say(`¡${c.name} está lista para acompañarte!`);
    notify(`${c.name} ahora te acompaña en el mundo 3D.`);
  }

  s.pet = id;
  world.setCharacter(c, getOwnedCharacters());
  checkAchievements();
  evaluateStoryProgress();
  syncWorldStoryObjective();
  save();
  updateHUD();
  renderCatalog();
  closeModals();
}

function updateChallengeReadyBadge() {
  const badge = $('#challenge-ready-badge');
  if (!badge) return;
  let ready = 0;
  for (const ch of CHALLENGES) {
    if (!s.claimedChallenges?.[ch.id] && getMetricValue(ch.metric) >= ch.target) {
      ready += 1;
    }
  }
  for (const b of s.bounties || []) {
    const progress = Math.max(0, getMetricValue(b.metric) - (b.startVal || 0));
    if (!b.claimed && progress >= b.targetDelta) {
      ready += 1;
    }
  }
  badge.textContent = String(ready);
  badge.classList.toggle('hidden', ready === 0);
}

function renderWorkshop() {
  const bountiesGrid = $('#bounties-grid');
  const chGrid = $('#challenges-grid');
  const upGrid = $('#workshop-view-upgrades');
  const achGrid = $('#workshop-view-achievements');
  const roundEl = $('#bounty-round');
  if (!upGrid || !achGrid) return;

  if (roundEl) roundEl.textContent = String(s.bountyRound || 1);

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
    setTimeout(() => {
      notify(`¡Nueva Ronda ${s.bountyRound} de Retos Relámpago disponible!`);
    }, 1500);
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
  sfx.adopt();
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
  if (!s.stats) s.stats = {};
  s.stats.photosTaken = (s.stats.photosTaken || 0) + 1;
  if (!Array.isArray(s.photoZones)) s.photoZones = [];
  if (!s.photoZones.includes(s.zone)) s.photoZones.push(s.zone);

  const step = getActiveStep();
  if (step && step.type === 'take_photo' && (!step.zone || step.zone === s.zone)) {
    s.story.photoDone = true;
  }

  if (flash) {
    flash.classList.add('flash');
    requestAnimationFrame(() => {
      requestAnimationFrame(() => flash.classList.remove('flash'));
    });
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
      petProgress: 0,
      greetProgress: 0,
      careProgress: 0,
      maxComboReached: 0,
      photoDone: false,
      completed: false
    };
    s.chapter = 0;
    save();
    syncWorldStoryObjective();
    updateHUD();
    notify('¡Campaña reiniciada! Comienza en Casa Elemental.');
    closeModals();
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

    return `
      <div class="char-card ${isActive ? 'active-pet' : ''}">
        <div class="char-thumb-box">
          <img class="char-thumb" src="${portraitSrc(c)}" alt="${c.name}" loading="lazy" decoding="async" referrerpolicy="no-referrer">
        </div>
        <strong>${c.name}</strong>
        <div class="char-meta-line">${c.id} · ${c.species} · ${rarity}</div>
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
  sfx.adopt();
  enterGameWorld();
  notify(`¡Comienza tu aventura desde cero con ${getPet().name}!`);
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
  const open = menu.classList.toggle('hidden');
  $('#btn-zone-toggle').setAttribute('aria-expanded', open ? 'false' : 'true');
});

document.addEventListener('click', (e) => {
  if (!e.target.closest('#zone-picker')) closeZoneMenu();
});

$('#btn-open-catalog').addEventListener('click', () => {
  closeModals();
  renderCatalog();
  $('#modal-catalog').classList.remove('hidden');
});
$('#btn-close-catalog').addEventListener('click', closeModals);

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

$('#btn-open-workshop').addEventListener('click', () => {
  closeModals();
  updateHUD();
  renderWorkshop();
  $('#modal-workshop').classList.remove('hidden');
});
$('#btn-close-workshop').addEventListener('click', closeModals);
$('#modal-workshop').addEventListener('click', (e) => {
  if (e.target === $('#modal-workshop')) closeModals();
});
$('#workshop-tabs').addEventListener('click', (e) => {
  const tab = e.target.closest('[data-wtab]');
  if (!tab) return;
  workshopTab = tab.dataset.wtab;
  document.querySelectorAll('#workshop-tabs .filter-tab').forEach((t) => {
    t.classList.toggle('active', t === tab);
  });
  $('#workshop-view-challenges').classList.toggle('hidden', workshopTab !== 'challenges');
  $('#workshop-view-upgrades').classList.toggle('hidden', workshopTab !== 'upgrades');
  $('#workshop-view-achievements').classList.toggle('hidden', workshopTab !== 'achievements');
  sfx.menuSelect();
});
$('#workshop-view-challenges').addEventListener('click', (e) => {
  const bBtn = e.target.closest('[data-claim-bounty]');
  if (bBtn) {
    claimBounty(bBtn.dataset.claimBounty);
    return;
  }
  const cBtn = e.target.closest('[data-claim-challenge]');
  if (cBtn) {
    claimChallenge(cBtn.dataset.claimChallenge);
  }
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
  if (z) switchZone(z);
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
  if (e.key === 'h' || e.key === 'H') toggleDock();
  if (e.key === 'p' || e.key === 'P') takePhoto();
  if (e.key === 'Escape') closeModals();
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
  const btn = e.target.closest('[data-pick]');
  if (btn) adoptOrSelect(btn.dataset.pick);
});

document.querySelectorAll('[data-zone]').forEach((btn) => {
  btn.addEventListener('click', () => switchZone(btn.dataset.zone));
});

document.querySelectorAll('[data-do]').forEach((btn) => {
  btn.addEventListener('click', () => performCareAction(btn.dataset.do));
});

$('#interact-prompt').addEventListener('click', () => world.interactNearest());
$('#btn-jump').addEventListener('click', () => world.jump());
$('#btn-dash').addEventListener('click', () => world.dash());
$('#story-button').addEventListener('click', handleStoryButtonClick);

// Boot Directly Into Animated 3D Start Menu (Starts cleanly from zero if no v4 save exists)
applyAllSettings();
openStartMenu('home');
