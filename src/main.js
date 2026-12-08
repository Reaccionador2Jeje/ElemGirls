import catalog from './catalog.json';
import { ElemWorld3D } from './world3d.js';
import { sfx } from './audio.js';
import {
  REWARDS,
  STARTING_LUMIS,
  getCharacterPrice,
  getRarityLabel
} from './economy.js';

const $ = (q) => document.querySelector(q);
const KEY = 'elemgirls-3d-save-v3';

const ZONE_NAMES = {
  house: 'Casa Elemental',
  cafe: 'Café Estelar',
  park: 'Parque Elemental',
  observatory: 'Observatorio Lumínico'
};

function freshState() {
  return {
    pet: 'EG-001',
    lumis: STARTING_LUMIS,
    pets: {
      'EG-001': { hunger: 85, energy: 85, happiness: 85, friendship: 15, xp: 0, level: 1 }
    },
    day: 1,
    chapter: 0,
    zone: 'house',
    last: Date.now()
  };
}

let s;
try {
  const saved = JSON.parse(localStorage.getItem(KEY) || 'null');
  const legacy = JSON.parse(localStorage.getItem('elemgirls-save-v2') || 'null');
  if (saved && saved.pets) {
    s = { ...freshState(), ...saved };
  } else if (legacy && legacy.pets && Object.keys(legacy.pets).length > 0) {
    s = {
      ...freshState(),
      pet: legacy.pet || Object.keys(legacy.pets)[0] || 'EG-001',
      pets: { ...freshState().pets, ...legacy.pets },
      day: legacy.day || 1,
      chapter: legacy.chapter || 0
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

let ownershipFilter = 'all';
let comboCount = 0;
let lastCoinTime = 0;
let comboTimer = 0;

function save() {
  s.last = Date.now();
  localStorage.setItem(KEY, JSON.stringify(s));
}

function notify(msg) {
  const el = $('#toast');
  if (!el) return;
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(notify.timer);
  notify.timer = setTimeout(() => el.classList.remove('show'), 2400);
}

function say(msg, speakerName = getPet().name) {
  $('#dialogue-speaker').textContent = speakerName;
  $('#dialogue').textContent = msg;
}

function awardXp(xpGain) {
  const st = getPetStats();
  st.xp += xpGain;
  while (st.xp >= 100) {
    st.xp -= 100;
    st.level += 1;
    s.lumis += 40;
    sfx.adopt();
    notify(`¡${getPet().name} subió al nivel ${st.level}! (+40 Lumis)`);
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
  if (!canvas) return;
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

  // Radar concentric rings & crosshair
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

  // Collectible Lumis orbs
  for (const coin of state.coins || []) {
    ctx.fillStyle = coin.rare ? '#7be3ff' : '#ffd46b';
    ctx.beginPath();
    ctx.arc(cx + coin.x * scale, cy + coin.z * scale, coin.rare ? 3.2 : 2.3, 0, Math.PI * 2);
    ctx.fill();
  }

  // Roaming resident ElemGirls
  for (const res of state.residents || []) {
    ctx.fillStyle = '#c59bff';
    ctx.beginPath();
    ctx.arc(cx + res.x * scale, cy + res.z * scale, 2.8, 0, Math.PI * 2);
    ctx.fill();
  }

  // Active companion dot
  if (state.companion) {
    ctx.fillStyle = '#8de0ad';
    ctx.beginPath();
    ctx.arc(cx + state.companion.x * scale, cy + state.companion.z * scale, 3.6, 0, Math.PI * 2);
    ctx.fill();
  }

  // Player directional arrow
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
  $('#day').textContent = `Día ${s.day}`;

  const ownedChars = getOwnedCharacters();
  $('#unlocked-count').textContent = `${ownedChars.length} / ${catalog.length} adoptadas`;

  // Story modal collection & chapter info
  const chapIdx = Math.min(s.chapter, chapters.length - 1);
  $('#chapter-num').textContent = String(chapIdx + 1).padStart(2, '0');
  $('#chapter-title').textContent = chapters[chapIdx][0];
  $('#chapter-state').textContent = s.chapter >= chapters.length ? 'Campaña completada (rejugable)' : `Capítulo ${s.chapter} / ${chapters.length}`;

  $('#collection').innerHTML = ownedChars
    .map((x) => `<span class="collection-item">${x.id} · ${x.name}</span>`)
    .join('');

  $('#btn-toggle-audio').textContent = sfx.muted ? 'Silencio' : 'Sonido';
}

// Initialize 3D Engine
const worldMount = $('#world-canvas');
const world = new ElemWorld3D(worldMount, {
  onCoinCollect: (isRare) => {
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

    const baseGain = isRare ? REWARDS.coinRare : REWARDS.coinNormal;
    const totalGain = baseGain * comboCount;
    s.lumis += totalGain;
    awardXp((isRare ? 12 : 6) * comboCount);
    sfx.coin();
    save();
    updateComboBadge();
    updateHUD();
    notify(comboCount >= 2 ? `¡Combo x${comboCount}! +${totalGain} Lumis` : `+${totalGain} Lumis recogidos`);
  },
  onPropInteract: (actionType, message) => {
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
    say(message);
    notify(message);
    save();
    updateHUD();
  },
  onResidentGreet: (char) => {
    const st = getPetStats();
    st.friendship = clamp(st.friendship + 8);
    st.happiness = clamp(st.happiness + 6);
    s.lumis += 10;
    awardXp(10);
    sfx.coin();
    say(`¡Hola! Qué alegría verte por aquí con ${getPet().name}. (+10 Lumis)`, char.name);
    notify(`Saludaste a ${char.name} · +10 Lumis y +8 Amistad`);
    save();
    updateHUD();
  },
  onPortalUse: (targetZone) => {
    switchZone(targetZone);
  },
  onJump: () => {
    sfx.jump();
  },
  onDash: () => {
    sfx.dash();
  },
  onFrameState: (state) => {
    const promptEl = $('#interact-prompt');
    if (state.nearestPrompt) {
      $('#interact-label').textContent = state.nearestPrompt;
      promptEl.classList.remove('hidden');
    } else {
      promptEl.classList.add('hidden');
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

function closeZoneMenu() {
  $('#zone-menu').classList.add('hidden');
  $('#btn-zone-toggle').setAttribute('aria-expanded', 'false');
}

function switchZone(zoneId) {
  s.zone = zoneId;
  world.loadZone(zoneId);
  sfx.portal();
  closeZoneMenu();
  $('#current-zone-label').textContent = ZONE_NAMES[zoneId] || zoneId;
  document.querySelectorAll('[data-zone]').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.zone === zoneId);
  });
  say(`¡Llegamos a ${ZONE_NAMES[zoneId] || zoneId}! Explora y usa los portales.`);
  save();
}

function performCareAction(action) {
  const st = getPetStats();
  if (action === 'play' && st.energy < 15) {
    sfx.error();
    notify('Tu compañera necesita descansar antes de jugar.');
    return;
  }

  const config = {
    feed: { hunger: 22, happiness: 5, xp: 10, lumis: REWARDS.feed, msg: '¡Qué deliciosa merienda! (+10 Lumis)' },
    play: { happiness: 18, energy: -14, hunger: -6, friendship: 5, xp: 18, lumis: REWARDS.play, msg: '¡Qué divertido jugar en Lumina! (+18 Lumis)' },
    talk: { friendship: 9, happiness: 7, xp: 14, lumis: REWARDS.talk, msg: 'Me encanta compartir historias contigo. (+14 Lumis)' },
    rest: { energy: 28, hunger: -4, xp: 8, lumis: REWARDS.rest, msg: 'Un respiro y seguimos explorando. (+8 Lumis)' }
  }[action];

  if (!config) return;
  if (config.hunger) st.hunger = clamp(st.hunger + config.hunger);
  if (config.energy) st.energy = clamp(st.energy + config.energy);
  if (config.happiness) st.happiness = clamp(st.happiness + config.happiness);
  if (config.friendship) st.friendship = clamp(st.friendship + config.friendship);
  s.lumis += config.lumis;
  awardXp(config.xp);

  sfx.action();
  world.triggerAction(action);
  say(config.msg);
  notify(config.msg);
  save();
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
    say(`¡Hola! Soy ${c.name}. ¡Gracias por invitarme a vivir en Lumina!`);
  } else {
    sfx.action();
    say(`¡${c.name} está lista para acompañarte!`);
    notify(`${c.name} ahora te acompaña en el mundo 3D.`);
  }

  s.pet = id;
  world.setCharacter(c, getOwnedCharacters());
  save();
  updateHUD();
  renderCatalog();
  closeModals();
}

const chapters = [
  ['Un día nuevo en Lumina', 'Los portales luminosos brillan en los cuatro distritos. Recorre el mundo 3D para sintonizarlos con tu compañera.'],
  ['Un barrio para cada elemento', 'El Café Estelar reúne a vecinas de distintos elementos para intercambiar proyectos y Lumis.'],
  ['Amistades inesperadas', 'En el Parque Elemental, dos vecinas colaboran para revitalizar la fuente central.'],
  ['El festival de Lumina', 'Toda la ciudad celebra la conexión entre sus cien habitantes bajo las estrellas.'],
  ['La señal de los portales', 'En el Observatorio Lumínico descubres que los portales responden a la amistad compartida.']
];

function advanceStory() {
  if (s.chapter >= chapters.length) s.chapter = 0;
  const [title, body] = chapters[s.chapter];
  s.chapter += 1;
  s.day += 1;
  s.lumis += REWARDS.storyChapter;
  awardXp(25);
  sfx.adopt();
  $('#story-text').textContent = `${title} — ${body} (+${REWARDS.storyChapter} Lumis)`;
  save();
  updateHUD();
  notify(`Capítulo completado · +${REWARDS.storyChapter} Lumis`);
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

// Event Listeners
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

$('#btn-toggle-audio').addEventListener('click', () => {
  sfx.toggleMute();
  updateHUD();
});

const dockWrap = $('#bottom-dock-wrap');
const dockToggle = $('#btn-toggle-dock');
function toggleDock() {
  const collapsed = dockWrap.classList.toggle('collapsed');
  dockToggle.textContent = collapsed ? 'Mostrar barra (H)' : 'Ocultar barra (H)';
}
dockToggle.addEventListener('click', toggleDock);

window.addEventListener('keydown', (e) => {
  if (e.target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;
  if (e.key === 'h' || e.key === 'H') toggleDock();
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
$('#story-button').addEventListener('click', advanceStory);

// Boot Initial State
const initialChar = getPet();
const startZone = s.zone || 'house';
world.loadZone(startZone);
world.setCharacter(initialChar, getOwnedCharacters());
$('#current-zone-label').textContent = ZONE_NAMES[startZone] || startZone;
document.querySelectorAll('[data-zone]').forEach((btn) => {
  btn.classList.toggle('active', btn.dataset.zone === startZone);
});
updateHUD();
renderCatalog();
