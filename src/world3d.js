import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  createWoodTexture,
  createStonePlazaTexture,
  createMeadowTexture,
  createMarbleTexture,
  createContactShadowTexture
} from './textures.js';
import { createElemGirl3DMesh } from './egModels3d.js';
import {
  TYPE_META,
  SPHERE_TYPES,
  getTypeEffectiveness,
  getCharacterCombatStats
} from './economy.js';

// Pre-allocated math helpers (Zero GC in render loop)
const _moveVec = new THREE.Vector3();
const _camForward = new THREE.Vector3();
const _camRight = new THREE.Vector3();
const _upVec = new THREE.Vector3(0, 1, 0);
const _targetFollow = new THREE.Vector3();
const _rayOrigin = new THREE.Vector2();
const _hitPoint = new THREE.Vector3();
const _groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const _skyCol = new THREE.Color();
const _fogCol = new THREE.Color();
const _hemiSky = new THREE.Color();
const _hemiGround = new THREE.Color();
const _tmpVecA = new THREE.Vector3();
const _tmpVecB = new THREE.Vector3();

const BIOME_CENTERS = {
  base: { x: 0, z: 0, label: 'Campamento Base', sky: 0x15122b, fog: 0x15122b, hSky: 0xc2c8ff, hGnd: 0x3b2c44 },
  meadow: { x: -48, z: 8, label: 'Pradera Oeste', sky: 0x162932, fog: 0x162932, hSky: 0xa6ebd8, hGnd: 0x244736 },
  coast: { x: 48, z: -6, label: 'Costa Estelar', sky: 0x1a1738, fog: 0x1a1738, hSky: 0xa4c6ff, hGnd: 0x3b2d47 },
  observatory: { x: 0, z: -54, label: 'Observatorio Norte', sky: 0x0a0a1e, fog: 0x0a0a1e, hSky: 0x91adff, hGnd: 0x221b40 },
  crater: { x: 0, z: 52, label: 'Cráter Sur', sky: 0x1e0e2c, fog: 0x1e0e2c, hSky: 0xe29eff, hGnd: 0x33183d }
};

function detectSoftwareGl() {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export class ElemWorld3D {
  constructor(mountEl, callbacks = {}) {
    this.mountEl = mountEl;
    this.callbacks = callbacks;
    this.catalog = callbacks.catalog || [];
    this.isSoftwareGl = detectSoftwareGl();
    this.currentBiome = 'base';
    this.worldRadius = 74;
    this.disposed = false;
    this.frameId = 0;
    this.clock = new THREE.Clock();
    this.keys = {};
    this.walkTarget = null;

    // Player movement & combat state
    this.playerYaw = 0;
    this.playerVelY = 0;
    this.isGrounded = true;
    this.isSprinting = false;
    this.dashTimer = 0;
    this.dashCooldown = 0;
    this.attackCooldown = 0;
    this.specialCooldown = 0;
    this.idleTime = 0;

    // Active companion army squad, base workers, wild creatures
    this.activeCharacter = null;
    this.activePetLevel = 1;
    this.ownedCharacters = [];
    this.activeCompanion = null;
    this.companionSquad = [];
    this.armyChetoMode = false;
    this.virtualMoveVec = { x: 0, z: 0 };
    this.virtualSprinting = false;
    this.squadFormationOffsets = [
      { x: 1.45, z: -1.25 }, // Slot 0: Leader Right
      { x: -1.45, z: -1.25 }, // Slot 1: Flank Left
      { x: 0.0, z: -2.35 },  // Slot 2: Vanguard Center
      { x: 2.5, z: -2.45 },  // Slot 3: Outer Right Wing
      { x: -2.5, z: -2.45 }  // Slot 4: Outer Left Wing
    ];
    this.baseWorkers = [];
    this.wildCreatures = [];
    this.lockedWild = null;

    // World objects & projectiles
    this.coins = [];
    this.resourceNodes = [];
    this.interactables = [];
    this.animatedProps = [];
    this.ambientMotes = [];
    this.particles = [];
    this.projectiles = [];
    this.captureSpheres = [];
    this.shockwaves = [];
    this.bossTelegraphs = [];
    this.colliders = [];

    this.raycaster = new THREE.Raycaster();
    this.pointerDownPos = { x: 0, y: 0 };
    this.hudTickTimer = 0;
    this.storyObjective = null;
    this.storyTargetPos = null;
    this.storyAnimated = [];

    this.menuMode = Boolean(callbacks.startInMenu);
    this.pointerNDC = { x: 0, y: 0 };
    this.menuParticles = [];
    this.menuCheerTimer = 2.5;
    this.cameraShake = 0;
    this.stepAudioTimer = 0;
    this.trailTimer = 0;
    this.comboStep = 0;
    this.companionAttackCd = 0;
    this.companionReady = true;
    this.activeBossAlerted = new Set();
    this.campfireLight = null;
    this.upgradeStats = {
      captureMult: 1.0,
      damageMult: 1.0,
      speedMult: 1.0,
      jumpVel: 8.0,
      dashCooldown: 1.3,
      specialCooldown: 6.0,
      pickupRadius: 1.6
    };
    this.userSettings = {
      quality: 'high',
      cameraSens: 1.0,
      cameraDist: 11.2
    };

    this.initRenderer();
    this.initScene();
    this.initLights();
    this.initControls();
    this.buildPlayerAvatar();
    this.initInput();

    if (!this.menuMode) {
      this.buildOpenWorld();
    }
    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }
    this.startLoop();
  }

  initRenderer() {
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance'
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(this.mountEl.clientWidth || window.innerWidth, this.mountEl.clientHeight || window.innerHeight);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const canvas = this.renderer.domElement;
    canvas.style.display = 'block';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      this.stopLoop();
      this.callbacks.onContextLost?.();
    });
    canvas.addEventListener('webglcontextrestored', () => {
      this.callbacks.onContextRestored?.();
      this.startLoop();
    });

    this.mountEl.appendChild(canvas);
    this.maxAniso = this.renderer.capabilities.getMaxAnisotropy() || 4;
  }

  initScene() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x15122b);
    this.scene.fog = new THREE.FogExp2(0x15122b, 0.0085);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const aspect = (this.mountEl.clientWidth || window.innerWidth) / (this.mountEl.clientHeight || window.innerHeight);
    this.camera = new THREE.PerspectiveCamera(50, aspect, 0.1, 240);
    this.camera.position.set(0, 6.5, 11.2);

    this.worldGroup = new THREE.Group();
    this.scene.add(this.worldGroup);

    this.wildGroup = new THREE.Group();
    this.scene.add(this.wildGroup);

    this.workersGroup = new THREE.Group();
    this.scene.add(this.workersGroup);

    this.storyGroup = new THREE.Group();
    this.scene.add(this.storyGroup);

    this.fxGroup = new THREE.Group();
    this.scene.add(this.fxGroup);

    this.contactShadowTex = createContactShadowTexture();
    this.textures = {
      wood: createWoodTexture(this.maxAniso),
      stone: createStonePlazaTexture(this.maxAniso),
      meadow: createMeadowTexture(this.maxAniso),
      marble: createMarbleTexture(this.maxAniso)
    };

    const ringGeo = new THREE.RingGeometry(0.3, 0.46, 24);
    ringGeo.rotateX(-Math.PI / 2);
    this.waypointMesh = new THREE.Mesh(
      ringGeo,
      new THREE.MeshBasicMaterial({ color: 0x9be7ff, transparent: true, opacity: 0.85, side: THREE.DoubleSide })
    );
    this.waypointMesh.visible = false;
    this.scene.add(this.waypointMesh);

    const lockGeo = new THREE.RingGeometry(0.85, 1.05, 28);
    lockGeo.rotateX(-Math.PI / 2);
    this.targetLockRing = new THREE.Mesh(
      lockGeo,
      new THREE.MeshBasicMaterial({ color: 0xff6e7f, transparent: true, opacity: 0.9, side: THREE.DoubleSide })
    );
    this.targetLockRing.visible = false;
    this.scene.add(this.targetLockRing);

    this.playerGroup = new THREE.Group();
    this.scene.add(this.playerGroup);

    this.companionGroup = new THREE.Group();
    this.scene.add(this.companionGroup);

    this.armySquadGroup = new THREE.Group();
    this.scene.add(this.armySquadGroup);
  }

  initLights() {
    this.hemiLight = new THREE.HemisphereLight(0xb8c8ff, 0x3b2a4a, 0.92);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(0xfff1dc, 1.55);
    this.keyLight.position.set(22, 36, 22);
    this.keyLight.castShadow = !this.isSoftwareGl;
    this.keyLight.shadow.mapSize.set(1024, 1024);
    this.keyLight.shadow.camera.near = 1;
    this.keyLight.shadow.camera.far = 110;
    const d = 38;
    this.keyLight.shadow.camera.left = -d;
    this.keyLight.shadow.camera.right = d;
    this.keyLight.shadow.camera.top = d;
    this.keyLight.shadow.camera.bottom = -d;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.02;
    this.scene.add(this.keyLight);
    this.scene.add(this.keyLight.target);

    this.rimLight = new THREE.DirectionalLight(0x9a8cff, 0.72);
    this.rimLight.position.set(-24, 16, -24);
    this.scene.add(this.rimLight);

    this.accentLight = new THREE.PointLight(0x9be7ff, 1.4, 24, 2);
    this.accentLight.position.set(0, 3.2, 0);
    this.scene.add(this.accentLight);
  }

  initControls() {
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.08;
    this.controls.minDistance = 5.0;
    this.controls.maxDistance = 30;
    this.controls.minPolarAngle = 0.22;
    this.controls.maxPolarAngle = Math.PI * 0.44;
    this.controls.enablePan = false;
    this.controls.target.set(0, 1.2, 0);
  }

  buildPlayerAvatar() {
    const root = new THREE.Group();
    const shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(1.4, 1.4),
      new THREE.MeshBasicMaterial({ map: this.contactShadowTex, transparent: true, depthWrite: false, opacity: 0.72 })
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.02;
    this.playerShadow = shadow;
    this.playerGroup.add(shadow);

    const bodyPivot = new THREE.Group();
    this.playerRig = { root, body: bodyPivot };

    const darkMat = new THREE.MeshStandardMaterial({ color: 0x24203b, roughness: 0.55, metalness: 0.15 });
    const jacketMat = new THREE.MeshStandardMaterial({ color: 0x4569b8, roughness: 0.48, metalness: 0.12 });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0x8ae3ff, emissive: 0x39a8ff, emissiveIntensity: 0.35, roughness: 0.25, metalness: 0.6 });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xf6d5c1, roughness: 0.55 });
    const hairMat = new THREE.MeshStandardMaterial({ color: 0x29223a, roughness: 0.45 });
    const scarfMat = new THREE.MeshStandardMaterial({ color: 0xff70a6, roughness: 0.65 });

    const legGeo = new THREE.CapsuleGeometry(0.11, 0.28, 6, 12);
    const leftLeg = new THREE.Mesh(legGeo, darkMat);
    leftLeg.position.set(-0.16, 0.26, 0);
    leftLeg.castShadow = true;
    const rightLeg = new THREE.Mesh(legGeo, darkMat);
    rightLeg.position.set(0.16, 0.26, 0);
    rightLeg.castShadow = true;
    this.playerRig.leftLeg = leftLeg;
    this.playerRig.rightLeg = rightLeg;
    bodyPivot.add(leftLeg, rightLeg);

    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.58, 16), jacketMat);
    torso.position.y = 0.78;
    torso.castShadow = true;
    bodyPivot.add(torso);

    const pack = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.4, 0.22), darkMat);
    pack.position.set(0, 0.82, -0.26);
    pack.castShadow = true;
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.1, 0), trimMat);
    core.position.set(0, 0.84, -0.39);
    bodyPivot.add(pack, core);

    const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.065, 10, 22), scarfMat);
    scarf.rotation.x = Math.PI / 2;
    scarf.position.y = 1.07;
    const scarfTail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.36, 0.05), scarfMat);
    scarfTail.position.set(0.14, 0.92, -0.28);
    scarfTail.rotation.x = 0.35;
    this.playerRig.scarfTail = scarfTail;
    bodyPivot.add(scarf, scarfTail);

    const armGeo = new THREE.CapsuleGeometry(0.085, 0.28, 6, 10);
    const leftArm = new THREE.Mesh(armGeo, jacketMat);
    leftArm.position.set(-0.34, 0.82, 0);
    leftArm.rotation.z = 0.22;
    leftArm.castShadow = true;
    const rightArm = new THREE.Mesh(armGeo, jacketMat);
    rightArm.position.set(0.34, 0.82, 0);
    rightArm.rotation.z = -0.22;
    rightArm.castShadow = true;
    this.playerRig.leftArm = leftArm;
    this.playerRig.rightArm = rightArm;
    bodyPivot.add(leftArm, rightArm);

    const headGroup = new THREE.Group();
    headGroup.position.set(0, 1.38, 0);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.31, 20, 18), skinMat);
    head.castShadow = true;
    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.335, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.62), hairMat);
    hair.rotation.x = -0.22;
    const visorBand = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.04, 8, 24), darkMat);
    visorBand.rotation.x = Math.PI / 2 - 0.25;
    visorBand.position.y = 0.14;
    const goggleL = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.06, 12), trimMat);
    goggleL.rotation.x = Math.PI / 2;
    goggleL.position.set(-0.12, 0.22, 0.28);
    const goggleR = goggleL.clone();
    goggleR.position.x = 0.12;

    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x1c152e });
    [-1, 1].forEach((side) => {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 10), eyeMat);
      eye.position.set(side * 0.12, -0.02, 0.275);
      eye.scale.set(0.85, 1.2, 0.5);
      headGroup.add(eye);
    });

    headGroup.add(head, hair, visorBand, goggleL, goggleR);
    bodyPivot.add(headGroup);
    root.add(bodyPivot);
    this.playerGroup.add(root);
  }

  createElemGirl3DMesh(character, rarity = 'normal') {
    return createElemGirl3DMesh(character, this.contactShadowTex, this.isSoftwareGl, rarity);
  }

  setVirtualMove(x, z) {
    this.virtualMoveVec.x = Math.max(-1, Math.min(1, x));
    this.virtualMoveVec.z = Math.max(-1, Math.min(1, z));
  }

  clearVirtualMove() {
    this.virtualMoveVec.x = 0;
    this.virtualMoveVec.z = 0;
  }

  setVirtualSprint(sprint) {
    this.virtualSprinting = Boolean(sprint);
  }

  setArmyChetoMode(enabled) {
    this.armyChetoMode = Boolean(enabled);
    if (this.companionSquad && this.companionSquad.length > 0) {
      this.companionSquad.forEach((c) => {
        if (c.crown) c.crown.visible = this.armyChetoMode;
        if (c.rig && c.rig.root) {
          c.rig.root.scale.setScalar(this.armyChetoMode ? 1.15 : 1.0);
        }
      });
    }
  }

  setArmySquad(squadList = [], isCheto = this.armyChetoMode) {
    this.armyChetoMode = Boolean(isCheto);
    while (this.armySquadGroup.children.length > 0) {
      this.disposeObject(this.armySquadGroup.children.pop());
    }
    while (this.companionGroup.children.length > 0) {
      this.disposeObject(this.companionGroup.children.pop());
    }
    this.companionSquad = [];

    const validMembers = (squadList || []).filter((m) => m && m.character);
    if (validMembers.length === 0 && this.activeCharacter) {
      validMembers.push({
        character: this.activeCharacter,
        level: this.activePetLevel || 1,
        currentHp: 100,
        maxHp: 100,
        isAlive: true,
        slotIndex: 0
      });
    }

    const px = this.playerGroup.position.x;
    const pz = this.playerGroup.position.z;

    validMembers.forEach((member, idx) => {
      const compGroup = new THREE.Group();
      const rig = this.createElemGirl3DMesh(member.character, member.rarity || member.character?.rarity || 'normal');
      compGroup.add(rig.root);

      // Gold Cheto Crown & Aura
      const crownGeo = new THREE.OctahedronGeometry(0.19, 0);
      const crownMat = new THREE.MeshBasicMaterial({ color: 0xffdf6d });
      const crown = new THREE.Mesh(crownGeo, crownMat);
      crown.position.set(0, 1.88, 0);
      crown.visible = this.armyChetoMode;
      compGroup.add(crown);

      if (this.armyChetoMode) {
        rig.root.scale.setScalar(1.15);
      }

      const off = this.squadFormationOffsets[idx] || {
        x: (idx % 2 === 0 ? 1 : -1) * (1.2 + idx * 0.45),
        z: -1.3 - idx * 0.55
      };
      const wx = px + off.x;
      const wz = pz + off.z;
      compGroup.position.set(wx, this.groundHeightAt(wx, wz), wz);
      compGroup.visible = Boolean(member.isAlive !== false);

      this.armySquadGroup.add(compGroup);

      this.companionSquad.push({
        slotIndex: member.slotIndex !== undefined ? member.slotIndex : idx,
        character: member.character,
        level: member.level || 1,
        currentHp: member.currentHp !== undefined ? member.currentHp : 100,
        maxHp: member.maxHp || 100,
        isAlive: member.isAlive !== false,
        rig,
        group: compGroup,
        yaw: this.playerYaw,
        attackCd: Math.random() * 0.4,
        offset: off,
        crown
      });
    });

    const activeOne = this.companionSquad.find((c) => c.isAlive) || this.companionSquad[0];
    this.activeCompanion = activeOne || null;
    this.activeCharacter = activeOne?.character || this.activeCharacter;
    this.activePetLevel = activeOne?.level || this.activePetLevel;
    this.companionReady = Boolean(activeOne && activeOne.isAlive);

    if (activeOne) {
      this.companionGroup.position.copy(activeOne.group.position);
      this.accentLight.color.set(activeOne.character.color || '#9be7ff');
      if (this.companionReady) {
        this.triggerAction();
      }
    }
  }

  setCharacter(character, ownedList = [], level = 1, isAlive = true) {
    this.activeCharacter = character;
    this.activePetLevel = level;
    this.ownedCharacters = ownedList;
    this.companionReady = Boolean(character && isAlive);
    if (!character) {
      this.setArmySquad([], this.armyChetoMode);
      return;
    }
    if (this.companionSquad.length <= 1) {
      this.setArmySquad([{
        character,
        level,
        currentHp: isAlive ? 100 : 0,
        maxHp: 100,
        isAlive,
        slotIndex: 0
      }], this.armyChetoMode);
    } else {
      const slot0 = this.companionSquad[0];
      if (slot0) {
        slot0.character = character;
        slot0.level = level;
        slot0.isAlive = isAlive;
      }
    }
  }

  setBaseWorkers(workerList = []) {
    while (this.workersGroup.children.length > 0) {
      this.disposeObject(this.workersGroup.children.pop());
    }
    this.baseWorkers = [];
    const stations = [
      { id: 'mine', x: -8.5, z: -7.5 },
      { id: 'farm', x: 8.5, z: -7.5 },
      { id: 'forge', x: -8.5, z: 7.5 }
    ];
    workerList.forEach((w) => {
      if (!w || !w.character) return;
      const st = stations.find((s) => s.id === w.stationId) || stations[0];
      const rig = this.createElemGirl3DMesh(w.character);
      const wx = st.x + 1.4;
      const wz = st.z + 1.1;
      rig.root.position.set(wx, this.groundHeightAt(wx, wz), wz);
      this.workersGroup.add(rig.root);
      this.baseWorkers.push({
        character: w.character,
        stationId: w.stationId,
        rig,
        homeX: wx,
        homeZ: wz,
        targetX: wx,
        targetZ: wz,
        waitTimer: 1.0,
        yaw: 0
      });
    });
  }

  setMenuMode(active, showcaseChar = null, supportChars = []) {
    this.menuMode = Boolean(active);
    this.storyGroup.visible = !this.menuMode;
    this.wildGroup.visible = !this.menuMode;
    this.workersGroup.visible = !this.menuMode;
    this.fxGroup.visible = !this.menuMode;
    this.targetLockRing.visible = false;

    if (this.menuMode) {
      this.controls.enabled = false;
      this.walkTarget = null;
      this.waypointMesh.visible = false;
      this.keys = {};
      if (showcaseChar) this.activeCharacter = showcaseChar;
      if (supportChars.length > 0) this.ownedCharacters = supportChars;
      this.buildMenuStage(showcaseChar || this.activeCharacter, supportChars);
    } else {
      this.controls.enabled = true;
      this.menuParticles = [];
      this.camera.fov = 50;
      this.camera.updateProjectionMatrix();
      this.buildOpenWorld();
    }
  }

  setMenuPreviewCharacter(character) {
    if (!character) return;
    this.activeCharacter = character;
    while (this.companionGroup.children.length > 0) {
      this.disposeObject(this.companionGroup.children.pop());
    }
    this.activeCompanion = {
      character,
      rig: this.createElemGirl3DMesh(character),
      wanderTarget: null,
      wanderTimer: 2,
      yaw: -0.25
    };
    this.companionGroup.add(this.activeCompanion.rig.root);
    this.companionGroup.position.set(3.25, 0.34, 0.95);
    this.activeCompanion.rig.root.rotation.y = -0.35;
    this.activeCompanion.rig.actionTimer = 0.85;
    this.accentLight.color.set(character.color || '#9be7ff');
    this.spawnBurst(this.companionGroup.position.clone().setY(1.6), new THREE.Color(character.color || '#d7aaff').getHex());
  }

  applySettings(nextSettings = {}) {
    this.userSettings = { ...this.userSettings, ...nextSettings };
    const { quality, cameraSens, cameraDist } = this.userSettings;

    if (this.renderer) {
      const maxDpr = quality === 'high' ? 2 : quality === 'medium' ? 1.4 : 1;
      this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, maxDpr));
      const shadowsOn = !this.isSoftwareGl && quality === 'high';
      this.renderer.shadowMap.enabled = shadowsOn;
      if (this.keyLight) this.keyLight.castShadow = shadowsOn;
    }
    if (this.controls) {
      const sens = Math.max(0.4, Math.min(2.2, Number(cameraSens) || 1.0));
      this.controls.rotateSpeed = sens;
      this.controls.zoomSpeed = sens;
      const dist = Math.max(6, Math.min(20, Number(cameraDist) || 11.2));
      this.controls.minDistance = Math.max(4.5, dist * 0.45);
      this.controls.maxDistance = Math.max(18, dist * 2.4);
      if (!this.menuMode) {
        const dir = this.camera.position.clone().sub(this.controls.target);
        if (dir.lengthSq() > 0.01) {
          dir.setLength(dist);
          this.camera.position.copy(this.controls.target).add(dir);
        }
      }
    }
  }

  setUpgradeStats(stats = {}) {
    this.upgradeStats = { ...this.upgradeStats, ...stats };
  }

  addCameraShake(amount = 0.14) {
    this.cameraShake = Math.min(0.45, this.cameraShake + amount);
  }

  emitWorldPopup(worldPos, text, color = '#ffd46b') {
    if (!this.callbacks.onWorldPopup || !this.camera) return;
    _hitPoint.copy(worldPos).project(this.camera);
    if (_hitPoint.z > 1) return;
    const w = this.mountEl.clientWidth || window.innerWidth;
    const h = this.mountEl.clientHeight || window.innerHeight;
    const sx = (_hitPoint.x * 0.5 + 0.5) * w;
    const sy = (-_hitPoint.y * 0.5 + 0.5) * h;
    this.callbacks.onWorldPopup(text, sx, sy, color);
  }

  capturePhoto() {
    this.renderer.render(this.scene, this.camera);
    return this.renderer.domElement.toDataURL('image/png');
  }

  // --- SEAMLESS OPEN-WORLD TERRAIN HEIGHT & BIOME DETECTION ---
  detectBiomeAt(x, z) {
    if (Math.hypot(x, z) < 20) return 'base';
    if (x < -22 && Math.abs(z) < 34) return 'meadow';
    if (x > 22 && Math.abs(z) < 34) return 'coast';
    if (z < -26) return 'observatory';
    if (z > 26) return 'crater';
    return Math.abs(x) > Math.abs(z) ? (x < 0 ? 'meadow' : 'coast') : (z < 0 ? 'observatory' : 'crater');
  }

  groundHeightAt(x, z) {
    if (this.menuMode) return 0.34;
    // Observatory plateau & ramp in North
    if (z < -22) {
      const rampT = THREE.MathUtils.clamp((-22 - z) / 18, 0, 1);
      const smooth = rampT * rampT * (3 - 2 * rampT);
      return 0.2 + smooth * 2.2;
    }
    // Crater rim & basin in South
    const dCrater = Math.hypot(x, z - 52);
    if (dCrater < 18) {
      const t = 1 - dCrater / 18;
      return 0.2 - t * 0.85;
    }
    // East Coastal Pier deck
    if (x > 55 && x < 63 && Math.abs(z + 6) < 10) {
      return 0.48;
    }
    // Park Bridges across stream in West Meadow (stream around x = -48, z = 8)
    if (Math.abs(x + 48) < 16 && Math.abs(z - 8) < 2.4) {
      if (Math.abs(x + 40) < 1.9 || Math.abs(x + 56) < 1.9) {
        const tz = 1 - Math.abs(z - 8) / 2.4;
        return 0.25 + Math.sin(tz * Math.PI * 0.5) * 0.55;
      }
    }
    // Smooth organic hills outside central Base Camp
    const distBase = Math.hypot(x, z);
    if (distBase < 16) return 0.2;
    const blend = THREE.MathUtils.clamp((distBase - 16) / 14, 0, 1);
    const wave = (Math.sin(x * 0.08) * Math.cos(z * 0.08) * 0.55 + Math.sin((x + z) * 0.045) * 0.35);
    return 0.2 + blend * Math.max(-0.1, wave);
  }

  teleportToBiome(biomeId, silent = false) {
    const center = BIOME_CENTERS[biomeId] || BIOME_CENTERS.base;
    const spawnX = center.x;
    const spawnZ = biomeId === 'base' ? 3.5 : center.z + 5.5;
    const gY = this.groundHeightAt(spawnX, spawnZ);
    this.playerGroup.position.set(spawnX, gY, spawnZ);
    this.playerVelY = 0;
    this.isGrounded = true;
    this.walkTarget = null;
    this.waypointMesh.visible = false;
    this.companionGroup.position.set(spawnX + 1.5, this.groundHeightAt(spawnX + 1.5, spawnZ + 1), spawnZ + 1);
    this.currentBiome = biomeId;
    this.spawnBurst(this.playerGroup.position.clone().setY(gY + 1.2), 0x7be3ff);
    if (!silent) this.callbacks.onBiomeChange?.(biomeId);
  }

  addCircleCollider(x, z, r) {
    this.colliders.push({ type: 'circle', x, z, r });
  }

  addBoxCollider(x, z, hw, hd) {
    this.colliders.push({ type: 'box', x, z, hw, hd });
  }

  resolveCollisions(pos, actorRadius = 0.45) {
    const r = Math.hypot(pos.x, pos.z);
    if (r > this.worldRadius) {
      const k = this.worldRadius / r;
      pos.x *= k;
      pos.z *= k;
    }

    for (const col of this.colliders) {
      if (col.type === 'circle') {
        const dx = pos.x - col.x;
        const dz = pos.z - col.z;
        const minDist = col.r + actorRadius;
        const dist = Math.hypot(dx, dz);
        if (dist < minDist) {
          if (dist > 0.0001) {
            pos.x = col.x + (dx / dist) * minDist;
            pos.z = col.z + (dz / dist) * minDist;
          } else {
            pos.z = col.z + minDist;
          }
        }
      } else if (col.type === 'box') {
        const ex = col.hw + actorRadius;
        const ez = col.hd + actorRadius;
        const dx = pos.x - col.x;
        const dz = pos.z - col.z;
        if (Math.abs(dx) < ex && Math.abs(dz) < ez) {
          const penX = ex - Math.abs(dx);
          const penZ = ez - Math.abs(dz);
          if (penX < penZ) pos.x += dx >= 0 ? penX : -penX;
          else pos.z += dz >= 0 ? penZ : -penZ;
        }
      }
    }
  }

  // --- ANIMATED 3D START MENU STAGE ---
  buildMenuStage(showcaseChar, supportChars = []) {
    this.walkTarget = null;
    this.waypointMesh.visible = false;
    this.coins = [];
    this.resourceNodes = [];
    this.interactables = [];
    this.animatedProps = [];
    this.menuParticles = [];

    [this.worldGroup, this.wildGroup, this.workersGroup, this.fxGroup].forEach((grp) => {
      while (grp.children.length > 0) this.disposeObject(grp.children.pop());
    });
    this.wildCreatures = [];
    this.baseWorkers = [];

    this.scene.background = new THREE.Color(0x0d091f);
    this.scene.fog = new THREE.FogExp2(0x0d091f, 0.02);
    this.hemiLight.color.set(0xbfb5ff);
    this.hemiLight.groundColor.set(0x281c45);
    this.keyLight.color.set(0xffe6d0);

    const sea = new THREE.Mesh(
      new THREE.CircleGeometry(46, 48),
      new THREE.MeshStandardMaterial({ color: 0x101432, roughness: 0.16, metalness: 0.65 })
    );
    sea.rotation.x = -Math.PI / 2;
    sea.position.y = -0.22;
    this.worldGroup.add(sea);

    const stageCenter = new THREE.Vector3(2.35, 0, -0.45);
    const daisGroup = new THREE.Group();
    daisGroup.position.copy(stageCenter);

    const obsidianMat = new THREE.MeshStandardMaterial({ color: 0x1a1533, roughness: 0.28, metalness: 0.35 });
    const marbleMat = new THREE.MeshStandardMaterial({ map: this.textures.marble, color: 0xede6ff, roughness: 0.35, metalness: 0.15 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xffd46b, emissive: 0xff9f2e, emissiveIntensity: 0.25, roughness: 0.22, metalness: 0.88 });

    const outerStep = new THREE.Mesh(new THREE.CylinderGeometry(6.2, 6.7, 0.36, 48), obsidianMat);
    outerStep.position.y = -0.04;
    outerStep.receiveShadow = true;

    const innerDais = new THREE.Mesh(new THREE.CylinderGeometry(4.8, 5.1, 0.28, 48), marbleMat);
    innerDais.position.y = 0.2;
    innerDais.receiveShadow = true;

    const goldTrim = new THREE.Mesh(new THREE.TorusGeometry(4.82, 0.06, 12, 56), goldMat);
    goldTrim.rotation.x = Math.PI / 2;
    goldTrim.position.y = 0.34;
    daisGroup.add(outerStep, innerDais, goldTrim);

    const archGroup = new THREE.Group();
    archGroup.position.set(0, 0.34, -2.6);
    const archRing = new THREE.Mesh(new THREE.TorusGeometry(2.35, 0.14, 16, 48, Math.PI * 1.2), obsidianMat);
    archRing.rotation.z = -Math.PI * 0.1;
    archRing.position.y = 2.05;
    const gyroOuter = new THREE.Mesh(new THREE.TorusGeometry(2.65, 0.045, 10, 48), goldMat);
    gyroOuter.position.y = 2.05;
    const gyroInner = new THREE.Mesh(
      new THREE.TorusGeometry(2.2, 0.04, 10, 44),
      new THREE.MeshStandardMaterial({ color: 0x7be3ff, emissive: 0x4cc9ff, emissiveIntensity: 0.85, roughness: 0.15, metalness: 0.6 })
    );
    gyroInner.position.y = 2.05;
    archGroup.add(archRing, gyroOuter, gyroInner);
    daisGroup.add(archGroup);
    this.animatedProps.push({ mesh: gyroOuter, type: 'spin', speed: 0.42 });
    this.animatedProps.push({ mesh: gyroInner, type: 'spinY', speed: -0.75 });

    const moteGeo = new THREE.SphereGeometry(0.065, 8, 8);
    const moteColors = [0xffd46b, 0x7be3ff, 0xff86d4];
    for (let i = 0; i < 24; i++) {
      const mMat = new THREE.MeshBasicMaterial({ color: moteColors[i % moteColors.length], transparent: true, opacity: 0.85 });
      const mote = new THREE.Mesh(moteGeo, mMat);
      const ang = Math.random() * Math.PI * 2;
      const rad = 1.2 + Math.random() * 5.2;
      const y = 0.4 + Math.random() * 4.2;
      mote.position.set(stageCenter.x + Math.cos(ang) * rad, y, stageCenter.z + Math.sin(ang) * rad);
      this.worldGroup.add(mote);
      this.menuParticles.push({
        mesh: mote,
        baseX: stageCenter.x,
        baseZ: stageCenter.z,
        radius: rad,
        angle: ang,
        speed: 0.25 + Math.random() * 0.35,
        riseSpeed: 0.4 + Math.random() * 0.55
      });
    }

    this.worldGroup.add(daisGroup);
    this.playerGroup.position.set(1.55, 0.34, 0.72);
    this.playerYaw = -0.22;
    this.playerRig.root.rotation.y = -0.22;
    this.playerVelY = 0;
    this.isGrounded = true;

    if (showcaseChar) this.setMenuPreviewCharacter(showcaseChar);

    const extras = supportChars.filter((c) => !showcaseChar || c.id !== showcaseChar.id).slice(0, 2);
    const flankSpots = [[4.55, 0.34, -0.95, -0.55], [0.35, 0.34, -1.65, 0.35]];
    extras.forEach((char, i) => {
      const [fx, fy, fz, fyaw] = flankSpots[i];
      const rig = this.createElemGirl3DMesh(char);
      rig.root.position.set(fx, fy, fz);
      rig.root.rotation.y = fyaw;
      this.workersGroup.add(rig.root);
    });

    this.camera.position.set(2.8, 3.2, 8.6);
    this.camera.lookAt(0.7, 1.4, -0.4);
  }

  // --- SEAMLESS OPEN WORLD BUILDER (ALL 5 BIOMES IN ONE CONTINENT) ---
  buildOpenWorld() {
    [this.worldGroup, this.wildGroup, this.fxGroup].forEach((grp) => {
      while (grp.children.length > 0) this.disposeObject(grp.children.pop());
    });
    this.coins = [];
    this.resourceNodes = [];
    this.interactables = [];
    this.animatedProps = [];
    this.ambientMotes = [];
    this.colliders = [];
    this.wildCreatures = [];
    this.projectiles = [];
    this.captureSpheres = [];
    this.campfireLight = null;

    // 1. Surrounding Deep Ocean Horizon
    const ocean = new THREE.Mesh(
      new THREE.CircleGeometry(210, 64),
      new THREE.MeshPhysicalMaterial({ color: 0x102242, roughness: 0.14, metalness: 0.25, clearcoat: 0.9 })
    );
    ocean.rotation.x = -Math.PI / 2;
    ocean.position.y = -0.35;
    this.worldGroup.add(ocean);

    // 2. Sculpted Multi-Biome Vertex-Colored Island Terrain (170x170)
    const size = 166;
    const segs = 104;
    const tGeo = new THREE.PlaneGeometry(size, size, segs, segs);
    tGeo.rotateX(-Math.PI / 2);
    const posAttr = tGeo.attributes.position;
    const colors = new Float32Array(posAttr.count * 3);
    const col = new THREE.Color();

    for (let i = 0; i < posAttr.count; i++) {
      const vx = posAttr.getX(i);
      const vz = posAttr.getZ(i);
      const rEdge = Math.hypot(vx, vz);
      let y = this.groundHeightAt(vx, vz);
      if (rEdge > 74) {
        y -= (rEdge - 74) * 0.22;
      }
      posAttr.setY(i, y);

      const biome = this.detectBiomeAt(vx, vz);
      const onPath = (Math.abs(vx) < 3.0 && Math.abs(vz) < 62) || (Math.abs(vz) < 3.0 && Math.abs(vx) < 62);
      if (onPath && rEdge < 62) {
        col.setHex(0x4b4466);
      } else if (biome === 'base') {
        col.setHex(0x3a3559);
      } else if (biome === 'meadow') {
        col.setHex(0x2d624d);
      } else if (biome === 'coast') {
        col.setHex(0x564c6b);
      } else if (biome === 'observatory') {
        col.setHex(0x34325c);
      } else {
        col.setHex(0x3f2447);
      }
      colors[i * 3] = col.r;
      colors[i * 3 + 1] = col.g;
      colors[i * 3 + 2] = col.b;
    }
    tGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    tGeo.computeVertexNormals();
    const terrain = new THREE.Mesh(
      tGeo,
      new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.86, metalness: 0.05 })
    );
    terrain.receiveShadow = true;
    this.worldGroup.add(terrain);

    // 3. Build 5 Interconnected Biomes
    this.buildBaseCampHub();
    this.buildMeadowBiome();
    this.buildCoastBiome();
    this.buildObservatoryBiome();
    this.buildCraterBiome();

    // 4. Perimeter Rock Cliffs & Instanced Forest Trees
    this.placeOpenWorldPerimeter();

    // 5. Gatherable Resource Nodes + Lumis Orbs + Wild Roaming ElemGirls + Ambient Motes
    this.spawnResourceNodes();
    this.spawnOpenWorldCoins();
    this.spawnWildEcosystem();
    this.spawnAmbientMotes();

    // Place Player at Base Camp center
    const py = this.groundHeightAt(0, 3.5);
    this.playerGroup.position.set(0, py, 3.5);
    this.playerVelY = 0;
    this.isGrounded = true;
    this.companionGroup.position.set(1.6, this.groundHeightAt(1.6, 4.5), 4.5);
    this.refreshStoryMarkers();
  }

  buildBaseCampHub() {
    // Stone Base Sanctuary Platform
    const pad = new THREE.Mesh(
      new THREE.CylinderGeometry(16, 16.5, 0.2, 42),
      new THREE.MeshStandardMaterial({ map: this.textures.stone, roughness: 0.72 })
    );
    pad.position.set(0, 0.14, 0);
    pad.receiveShadow = true;
    this.worldGroup.add(pad);

    // Campfire & Healing Sanctuary Hearth at (0, -3.5)
    const fireRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.95, 0.16, 8, 16),
      new THREE.MeshStandardMaterial({ color: 0x5c5375, roughness: 0.8 })
    );
    fireRing.rotation.x = Math.PI / 2;
    fireRing.position.set(0, 0.28, -3.5);
    const ember = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.45, 1),
      new THREE.MeshStandardMaterial({ color: 0xffa742, emissive: 0xff5e1a, emissiveIntensity: 1.5 })
    );
    ember.position.set(0, 0.65, -3.5);
    this.animatedProps.push({ type: 'bobSpin', mesh: ember, baseY: 0.65, speed: 1.9 });
    this.worldGroup.add(fireRing, ember);

    const glow = new THREE.PointLight(0xff9442, 1.8, 14, 2);
    glow.position.set(0, 1.5, -3.5);
    this.worldGroup.add(glow);
    this.campfireLight = glow;

    const fireGroup = new THREE.Group();
    fireGroup.position.set(0, 0.2, -3.5);
    this.worldGroup.add(fireGroup);
    this.addCircleCollider(0, -3.5, 1.0);
    this.registerInteractable(fireGroup, 'camp-heal', 'Hoguera: Curar Equipo al 100%', 0, -1.6, () => {
      this.spawnBurst(new THREE.Vector3(0, 1.2, -3.5), 0x8de0ad);
      this.callbacks.onHealAtBase?.();
    });

    // 3 Palworld-Style Base Work Stations
    this.createBaseStationMesh(-8.5, -7.5, 0x7be3ff, 'station-mine', 'Mina de Cristales (Base)');
    this.createBaseStationMesh(8.5, -7.5, 0x8de0ad, 'station-farm', 'Huerto de Bayas (Base)');
    this.createBaseStationMesh(-8.5, 7.5, 0xffd46b, 'station-forge', 'Forja de LumiEsferas (Base)');

    // Fast-Travel Tower (Center North-East)
    this.createFastTravelTower(8.5, 7.5, 'base', 'Torre Base: Curar y Viajar');
  }

  createBaseStationMesh(x, z, hex, id, label) {
    const g = new THREE.Group();
    const y = this.groundHeightAt(x, z);
    g.position.set(x, y, z);

    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(1.75, 1.95, 0.28, 12),
      new THREE.MeshStandardMaterial({ color: 0x3b335c, roughness: 0.55 })
    );
    base.position.y = 0.14;
    const pillar = new THREE.Mesh(
      new THREE.BoxGeometry(1.4, 1.5, 1.1),
      new THREE.MeshStandardMaterial({ color: 0x5c4a7d, roughness: 0.48, metalness: 0.25 })
    );
    pillar.position.set(0, 0.9, -0.3);
    pillar.castShadow = true;
    const crystal = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.42, 0),
      new THREE.MeshPhysicalMaterial({ color: hex, emissive: hex, emissiveIntensity: 0.65, roughness: 0.15, clearcoat: 1 })
    );
    crystal.position.set(0, 2.2, -0.3);
    this.animatedProps.push({ type: 'bobSpin', mesh: crystal, baseY: 2.2, speed: 1.3 });
    g.add(base, pillar, crystal);
    this.worldGroup.add(g);
    this.addCircleCollider(x, z, 1.5);
    this.registerInteractable(g, id, label, x, z + 2.1, () => {
      this.callbacks.onOpenBaseModal?.();
    });
  }

  createFastTravelTower(x, z, biomeId, label) {
    const g = new THREE.Group();
    const y = this.groundHeightAt(x, z);
    g.position.set(x, y, z);

    const stoneMat = new THREE.MeshStandardMaterial({ color: 0x383259, roughness: 0.45, metalness: 0.35 });
    const glowMat = new THREE.MeshStandardMaterial({ color: 0x7be3ff, emissive: 0x36aaff, emissiveIntensity: 0.9, roughness: 0.15 });
    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.6, 0.45, 16), stoneMat);
    plinth.position.y = 0.22;
    const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.52, 4.4, 12), stoneMat);
    spire.position.y = 2.4;
    spire.castShadow = true;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.07, 10, 28), glowMat);
    ring.position.y = 4.7;
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), glowMat);
    gem.position.y = 4.7;
    this.animatedProps.push({ type: 'spinY', mesh: ring, speed: 1.2 });
    this.animatedProps.push({ type: 'bobSpin', mesh: gem, baseY: 4.7, speed: 1.8 });
    g.add(plinth, spire, ring, gem);
    this.worldGroup.add(g);
    this.addCircleCollider(x, z, 1.35);
    this.registerInteractable(g, `tower-${biomeId}`, label, x, z + 2.2, () => {
      this.spawnBurst(new THREE.Vector3(x, y + 1.5, z), 0x7be3ff);
      this.callbacks.onHealAtBase?.();
    });
  }

  buildMeadowBiome() {
    // Winding Stream & 2 Bridges at (-48, 8)
    const stream = new THREE.Mesh(
      new THREE.PlaneGeometry(34, 3.8),
      new THREE.MeshPhysicalMaterial({ color: 0x52d4f5, roughness: 0.08, clearcoat: 1, transparent: true, opacity: 0.84 })
    );
    stream.rotation.x = -Math.PI / 2;
    stream.position.set(-48, 0.24, 8);
    this.worldGroup.add(stream);
    this.addBoxCollider(-48, 8, 5.8, 1.15);
    this.addBoxCollider(-62, 8, 4.2, 1.15);
    this.addBoxCollider(-34, 8, 4.2, 1.15);

    [-56, -40].forEach((bx) => {
      const bridge = this.createWoodBridge3D();
      bridge.position.set(bx, 0.25, 8);
      this.worldGroup.add(bridge);
    });

    // Botanical Gazebo
    const gazebo = this.createGazebo3D();
    gazebo.position.set(-54, this.groundHeightAt(-54, -4), -4);
    this.worldGroup.add(gazebo);

    // Fast-Travel Tower
    this.createFastTravelTower(-48, 15, 'meadow', 'Torre Pradera: Curar Equipo');

    // Instanced Glowing Meadow Flora
    const count = 44;
    const stemGeo = new THREE.CylinderGeometry(0.06, 0.09, 0.48, 6);
    const stemMat = new THREE.MeshStandardMaterial({ color: 0x7be0b4, roughness: 0.7 });
    const capGeo = new THREE.SphereGeometry(0.3, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.6);
    const capMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0x453b82, emissiveIntensity: 0.35 });
    const stems = new THREE.InstancedMesh(stemGeo, stemMat, count);
    const caps = new THREE.InstancedMesh(capGeo, capMat, count);
    const dummy = new THREE.Object3D();
    const tint = new THREE.Color();
    const pal = [0xff86c8, 0x7be3ff, 0xffd56b, 0x9bffb8];
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      const r = 6 + (i % 5) * 3.8;
      const px = -48 + Math.cos(a) * r;
      const pz = 8 + Math.sin(a) * r;
      const gy = this.groundHeightAt(px, pz);
      dummy.position.set(px, gy + 0.24, pz);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      stems.setMatrixAt(i, dummy.matrix);
      dummy.position.set(px, gy + 0.5, pz);
      dummy.updateMatrix();
      caps.setMatrixAt(i, dummy.matrix);
      caps.setColorAt(i, tint.setHex(pal[i % pal.length]));
    }
    stems.computeBoundingSphere();
    caps.computeBoundingSphere();
    this.worldGroup.add(stems, caps);
  }

  buildCoastBiome() {
    // Café Estelar Facade & Pier at (48, -6)
    const cafe = this.createCafeBuilding3D();
    cafe.position.set(44, this.groundHeightAt(44, -18), -18);
    this.worldGroup.add(cafe);
    this.addBoxCollider(44, -18.5, 5.8, 2.3);

    // Coastal Wooden Pier extending East
    const pier = new THREE.Mesh(
      new THREE.BoxGeometry(10, 0.36, 18),
      new THREE.MeshStandardMaterial({ map: this.textures.wood, roughness: 0.68 })
    );
    pier.position.set(58, 0.3, -6);
    pier.receiveShadow = true;
    this.worldGroup.add(pier);

    // Bistro Tables
    [[38, -8], [46, -2], [38, 4]].forEach(([tx, tz]) => {
      const b = this.createBistroSet3D();
      b.position.set(tx, this.groundHeightAt(tx, tz), tz);
      this.worldGroup.add(b);
      this.addCircleCollider(tx, tz, 0.85);
    });

    this.createFastTravelTower(50, 6, 'coast', 'Torre Costa: Curar Equipo');
  }

  buildObservatoryBiome() {
    // Elevated Marble Observatory Citadel at (0, -54)
    const gy = this.groundHeightAt(0, -54);
    const terrace = new THREE.Mesh(
      new THREE.CylinderGeometry(18.5, 19.5, 0.4, 42),
      new THREE.MeshStandardMaterial({ map: this.textures.marble, roughness: 0.3, metalness: 0.25 })
    );
    terrace.position.set(0, gy - 0.15, -54);
    terrace.receiveShadow = true;
    this.worldGroup.add(terrace);

    const armillary = this.createArmillary3D();
    armillary.position.set(0, gy + 0.04, -56);
    armillary.scale.setScalar(1.3);
    this.worldGroup.add(armillary);
    this.addCircleCollider(0, -56, 1.8);

    [[-11, -56, 0.5], [11, -56, -0.5]].forEach(([dx, dz, rot]) => {
      const dome = this.createObservatoryDome3D();
      dome.position.set(dx, gy, dz);
      dome.rotation.y = rot;
      this.worldGroup.add(dome);
      this.addCircleCollider(dx, dz, 2.6);
    });

    this.createFastTravelTower(8, -42, 'observatory', 'Torre Astral: Curar Equipo');
  }

  buildCraterBiome() {
    // Glowing Crystal Crater Canyon at (0, 52)
    const gy = this.groundHeightAt(0, 52);
    const coreMat = new THREE.MeshPhysicalMaterial({
      color: 0xd47bff,
      emissive: 0x8b3dff,
      emissiveIntensity: 0.7,
      roughness: 0.12,
      clearcoat: 1.0
    });
    const arenaRing = new THREE.Mesh(
      new THREE.RingGeometry(11.5, 12.2, 42),
      new THREE.MeshBasicMaterial({ color: 0xff82dc, transparent: true, opacity: 0.45, side: THREE.DoubleSide })
    );
    arenaRing.rotation.x = -Math.PI / 2;
    arenaRing.position.set(0, gy + 0.05, 52);
    this.worldGroup.add(arenaRing);

    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const sx = Math.cos(a) * 14.5;
      const sz = 52 + Math.sin(a) * 14.5;
      const sy = this.groundHeightAt(sx, sz);
      const spire = new THREE.Mesh(new THREE.OctahedronGeometry(1.1, 0), coreMat);
      spire.scale.set(0.65, 2.4, 0.65);
      spire.position.set(sx, sy + 1.4, sz);
      this.worldGroup.add(spire);
      this.addCircleCollider(sx, sz, 0.9);
    }

    this.createFastTravelTower(-9, 41, 'crater', 'Torre Cráter: Curar Equipo');
  }

  placeOpenWorldPerimeter() {
    const count = 64;
    const trunkGeo = new THREE.CylinderGeometry(0.22, 0.34, 1.8, 8);
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x4d342a, roughness: 0.85 });
    const crownGeo = new THREE.ConeGeometry(1.35, 3.0, 9);
    const crownMat = new THREE.MeshStandardMaterial({ color: 0x449b76, roughness: 0.72 });

    const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, count);
    const crowns = new THREE.InstancedMesh(crownGeo, crownMat, count);
    trunks.castShadow = true;
    crowns.castShadow = true;

    const dummy = new THREE.Object3D();
    const tint = new THREE.Color();
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2 + (i % 3) * 0.05;
      const r = 64 + (i % 4) * 3.2;
      const tx = Math.cos(ang) * r;
      const tz = Math.sin(ang) * r;
      const gy = this.groundHeightAt(tx, tz);
      const sc = 0.9 + (i % 4) * 0.22;
      dummy.position.set(tx, gy + 0.9 * sc, tz);
      dummy.scale.setScalar(sc);
      dummy.updateMatrix();
      trunks.setMatrixAt(i, dummy.matrix);
      dummy.position.set(tx, gy + 2.7 * sc, tz);
      dummy.updateMatrix();
      crowns.setMatrixAt(i, dummy.matrix);
      const biome = this.detectBiomeAt(tx, tz);
      tint.setHex(biome === 'crater' ? 0x674194 : biome === 'observatory' ? 0x4a6aa8 : 0x3d9973);
      crowns.setColorAt(i, tint);
    }
    trunks.computeBoundingSphere();
    crowns.computeBoundingSphere();
    this.worldGroup.add(trunks, crowns);
  }

  // --- RESOURCE GATHERING NODES (Crystal, Wood, Berry, Essence) ---
  spawnResourceNodes() {
    const specs = [
      // Base periphery
      { x: -12, z: -2, kind: 'wood' }, { x: 12, z: -2, kind: 'crystal' }, { x: -4, z: 12, kind: 'berry' }, { x: 5, z: -12, kind: 'crystal' },
      // West Meadow
      { x: -34, z: 4, kind: 'wood' }, { x: -42, z: 16, kind: 'berry' }, { x: -55, z: 14, kind: 'berry' }, { x: -56, z: -12, kind: 'wood' }, { x: -38, z: -14, kind: 'essence' },
      // East Coast
      { x: 34, z: -4, kind: 'crystal' }, { x: 42, z: 12, kind: 'wood' }, { x: 52, z: 12, kind: 'berry' }, { x: 36, z: -14, kind: 'essence' },
      // North Observatory
      { x: -10, z: -40, kind: 'crystal' }, { x: 10, z: -46, kind: 'essence' }, { x: -12, z: -62, kind: 'crystal' }, { x: 12, z: -62, kind: 'essence' },
      // South Crater
      { x: -10, z: 44, kind: 'crystal' }, { x: 10, z: 44, kind: 'essence' }, { x: -12, z: 58, kind: 'crystal' }, { x: 12, z: 58, kind: 'essence' }, { x: 0, z: 62, kind: 'essence' }
    ];

    const labels = {
      crystal: 'Extraer Cristal',
      wood: 'Recolectar Madera',
      berry: 'Recoger Bayas Lumis',
      essence: 'Condensar Esencia'
    };
    const colors = {
      crystal: 0x7be3ff,
      wood: 0x8de0ad,
      berry: 0xff7eb3,
      essence: 0xd79bff
    };

    specs.forEach((sp, idx) => {
      const g = new THREE.Group();
      const gy = this.groundHeightAt(sp.x, sp.z);
      g.position.set(sp.x, gy, sp.z);

      const base = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.65, 0),
        new THREE.MeshStandardMaterial({ color: sp.kind === 'wood' ? 0x6b4530 : 0x3b335c, roughness: 0.78 })
      );
      base.position.y = 0.42;
      base.castShadow = true;

      const top = new THREE.Mesh(
        sp.kind === 'berry' ? new THREE.SphereGeometry(0.48, 12, 10) : new THREE.OctahedronGeometry(0.5, 0),
        new THREE.MeshPhysicalMaterial({
          color: colors[sp.kind],
          emissive: colors[sp.kind],
          emissiveIntensity: 0.4,
          roughness: 0.25,
          clearcoat: 0.7
        })
      );
      top.position.y = 0.95;
      top.scale.set(0.85, sp.kind === 'crystal' || sp.kind === 'essence' ? 1.45 : 1.0, 0.85);
      g.add(base, top);
      this.worldGroup.add(g);

      const hitMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 2.0, 8), new THREE.MeshBasicMaterial({ visible: false }));
      hitMesh.position.y = 1.0;
      g.add(hitMesh);

      const node = {
        id: `res-${idx}`,
        kind: sp.kind,
        label: labels[sp.kind],
        group: g,
        hitMesh,
        active: true,
        respawnTimer: 0,
        isResourceNode: true
      };
      node.onInteract = () => this.harvestNode(node);
      hitMesh.userData.propRef = node;
      this.resourceNodes.push(node);
      this.interactables.push(node);
    });
  }

  harvestNode(node) {
    if (!node.active) return;
    node.active = false;
    node.group.visible = false;
    node.respawnTimer = 20;
    const qty = node.kind === 'essence' ? 2 : 2 + Math.floor(Math.random() * 2);
    const colHex = node.kind === 'crystal' ? 0x7be3ff : node.kind === 'berry' ? 0xff86d4 : node.kind === 'essence' ? 0xd79bff : 0x8de0ad;
    this.spawnBurst(node.group.position.clone().setY(node.group.position.y + 0.9), colHex);
    this.addCameraShake(0.06);
    if (this.activeCompanion) this.activeCompanion.rig.actionTimer = 0.65;
    this.callbacks.onResourceGather?.(node.kind, qty, node.group.position.clone());
  }

  // --- OPEN-WORLD LUMIS ORBS ---
  spawnOpenWorldCoins() {
    const pts = [
      // Roads & Base
      [0, -14], [0, -24], [0, 16], [0, 26], [-16, 0], [-28, 2], [16, 0], [28, -2],
      // West Meadow
      [-40, 8], [-56, 8], [-48, -2], [-44, 18], [-58, 0], [-36, -8],
      // East Coast
      [40, -6], [52, -10], [58, -6], [44, 8], [56, 2], [38, -14],
      // North Observatory
      [-8, -50], [8, -50], [0, -62], [-14, -56], [14, -56], [0, -44],
      // South Crater
      [-8, 48], [8, 48], [0, 58], [-13, 52], [13, 52], [0, 40]
    ];

    pts.forEach(([x, z], idx) => {
      const isRare = idx % 5 === 4;
      const g = new THREE.Group();
      const gy = this.groundHeightAt(x, z);
      g.position.set(x, gy + 0.85, z);

      const mat = new THREE.MeshPhysicalMaterial({
        color: isRare ? 0x82e8ff : 0xffd56b,
        emissive: isRare ? 0x3ba8ff : 0xffa726,
        emissiveIntensity: 0.45,
        roughness: 0.18,
        metalness: 0.9,
        clearcoat: 0.8
      });
      const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.11, 18), mat);
      disc.rotation.x = Math.PI / 2;
      const hitMesh = new THREE.Mesh(new THREE.SphereGeometry(0.6, 8, 8), new THREE.MeshBasicMaterial({ visible: false }));
      g.add(disc, hitMesh);
      this.worldGroup.add(g);

      const coinRef = { group: g, hitMesh, isRare, active: true, respawnTimer: 0, phase: idx * 0.9 };
      hitMesh.userData.coinRef = coinRef;
      this.coins.push(coinRef);
    });
  }

  collectCoin(coin) {
    if (!coin.active) return;
    coin.active = false;
    coin.group.visible = false;
    coin.respawnTimer = 14;
    this.spawnBurst(coin.group.position, coin.isRare ? 0x82e8ff : 0xffd56b);
    this.callbacks.onCoinCollect?.(coin.isRare, coin.group.position.clone());
  }

  // --- WILD ROAMING ELEMGIRLS & ALPHA BOSSES ---
  pickCatalogForBiome(biome, isAlpha) {
    if (!this.catalog.length) return null;
    const pool = this.catalog.filter((c) => {
      if (isAlpha && (c.chapter || 1) >= 4) return true;
      if (biome === 'meadow') return (c.chapter || 1) <= 4;
      if (biome === 'coast') return (c.chapter || 1) >= 2 && (c.chapter || 1) <= 6;
      if (biome === 'observatory') return (c.chapter || 1) >= 4 && (c.chapter || 1) <= 8;
      return (c.chapter || 1) >= 5;
    });
    const source = pool.length ? pool : this.catalog;
    return source[Math.floor(Math.random() * source.length)];
  }

  spawnWildEcosystem() {
    const spots = [
      // Meadow (Lv 1-3 + Alpha Lv 5)
      { biome: 'meadow', x: -30, z: 6, lv: 1, alpha: false },
      { biome: 'meadow', x: -42, z: 14, lv: 2, alpha: false },
      { biome: 'meadow', x: -52, z: -2, lv: 3, alpha: false },
      { biome: 'meadow', x: -58, z: 10, lv: 5, alpha: true },
      // Coast (Lv 3-6 + Alpha Lv 7)
      { biome: 'coast', x: 32, z: -4, lv: 3, alpha: false },
      { biome: 'coast', x: 42, z: 6, lv: 4, alpha: false },
      { biome: 'coast', x: 46, z: -12, lv: 5, alpha: false },
      { biome: 'coast', x: 58, z: -6, lv: 7, alpha: true },
      // Observatory (Lv 6-9 + Alpha Lv 11)
      { biome: 'observatory', x: -10, z: -46, lv: 6, alpha: false },
      { biome: 'observatory', x: 10, z: -48, lv: 7, alpha: false },
      { biome: 'observatory', x: -6, z: -62, lv: 8, alpha: false },
      { biome: 'observatory', x: 0, z: -59, lv: 11, alpha: true },
      // Crater (Lv 9-13 + Alpha Lv 15)
      { biome: 'crater', x: -10, z: 44, lv: 9, alpha: false },
      { biome: 'crater', x: 10, z: 46, lv: 11, alpha: false },
      { biome: 'crater', x: -8, z: 58, lv: 12, alpha: false },
      { biome: 'crater', x: 0, z: 53, lv: 15, alpha: true }
    ];

    spots.forEach((sp, idx) => this.spawnSingleWild(sp, idx));
  }

  spawnSingleWild(sp, idSuffix = Math.random()) {
    const char = this.pickCatalogForBiome(sp.biome, sp.alpha);
    if (!char) return;
    const stats = getCharacterCombatStats(char, sp.lv, sp.alpha);
    const rig = this.createElemGirl3DMesh(char);
    if (sp.alpha) {
      rig.root.scale.setScalar(1.36);
      const crown = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.24, 0),
        new THREE.MeshStandardMaterial({ color: 0xffd46b, emissive: 0xff5a5a, emissiveIntensity: 0.9 })
      );
      crown.position.set(0, 2.35, 0);
      rig.root.add(crown);
      rig.auraRing.material.color.setHex(0xff526b);
      rig.auraRing.material.opacity = 0.72;
    } else {
      rig.auraRing.material.color.setHex(0xff946b);
    }

    const gy = this.groundHeightAt(sp.x, sp.z);
    rig.root.position.set(sp.x, gy, sp.z);

    const hitMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.95, 0.95, 2.3, 8),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hitMesh.position.y = 1.1;
    rig.root.add(hitMesh);

    const hpBarGroup = new THREE.Group();
    hpBarGroup.position.set(0, sp.alpha ? 2.75 : 2.3, 0);
    hpBarGroup.visible = false;
    const hpBarBg = new THREE.Mesh(
      new THREE.PlaneGeometry(1.18, 0.14),
      new THREE.MeshBasicMaterial({ color: 0x151126, transparent: true, opacity: 0.85, side: THREE.DoubleSide })
    );
    const hpBarFill = new THREE.Mesh(
      new THREE.PlaneGeometry(1.1, 0.085),
      new THREE.MeshBasicMaterial({ color: sp.alpha ? 0xff4d79 : 0x7df0a5, side: THREE.DoubleSide })
    );
    hpBarFill.position.z = 0.01;
    hpBarGroup.add(hpBarBg, hpBarFill);
    rig.root.add(hpBarGroup);

    const wild = {
      id: `wild-${idSuffix}-${Date.now()}`,
      spec: sp,
      character: char,
      level: sp.lv,
      isAlpha: sp.alpha,
      type: stats.type,
      hp: stats.maxHp,
      maxHp: stats.maxHp,
      atk: stats.atk,
      rig,
      hitMesh,
      hpBarGroup,
      hpBarFill,
      homeX: sp.x,
      homeZ: sp.z,
      targetX: sp.x,
      targetZ: sp.z,
      waitTimer: 1 + Math.random() * 2,
      attackCd: 1.8,
      bossSlamCd: sp.alpha ? 5.2 + Math.random() * 2.5 : 99,
      aggro: false,
      capturing: false,
      alive: true,
      respawnTimer: 0,
      yaw: Math.random() * Math.PI * 2
    };
    hitMesh.userData.wildRef = wild;
    this.wildGroup.add(rig.root);
    this.wildCreatures.push(wild);
  }

  getBestWildTarget(maxRange = 13) {
    if (this.lockedWild && this.lockedWild.alive && !this.lockedWild.capturing) {
      const d = Math.hypot(
        this.lockedWild.rig.root.position.x - this.playerGroup.position.x,
        this.lockedWild.rig.root.position.z - this.playerGroup.position.z
      );
      if (d < maxRange + 3) return this.lockedWild;
    }
    let best = null;
    let bestD = maxRange;
    const px = this.playerGroup.position.x;
    const pz = this.playerGroup.position.z;
    for (const w of this.wildCreatures) {
      if (!w.alive || w.capturing) continue;
      const d = Math.hypot(w.rig.root.position.x - px, w.rig.root.position.z - pz);
      if (d < bestD) {
        bestD = d;
        best = w;
      }
    }
    this.lockedWild = best;
    return best;
  }

  // --- COMBAT: PLAYER/COMPANION 3-HIT COMBO (F / Click) & SHOCKWAVE NOVA (R) ---
  attackNearest() {
    if (this.menuMode || this.attackCooldown > 0) return;
    if (!this.companionReady) {
      this.callbacks.onCompanionKnockedOut?.();
      return;
    }
    const target = this.getBestWildTarget(15.5);
    if (!target) {
      this.comboStep = 0;
      this.attackCooldown = 0.38;
      if (this.activeCompanion) this.activeCompanion.rig.actionTimer = 0.5;
      const fx = this.playerGroup.position.x + Math.sin(this.playerYaw) * 1.6;
      const fz = this.playerGroup.position.z + Math.cos(this.playerYaw) * 1.6;
      this.spawnBurst(new THREE.Vector3(fx, this.playerGroup.position.y + 1.0, fz), 0x8ae3ff);
      this.callbacks.onNoTargetAttack?.();
      return;
    }

    this.comboStep = (this.comboStep + 1) % 3;
    const isFinisher = this.comboStep === 0;
    this.attackCooldown = isFinisher ? (this.armyChetoMode ? 0.38 : 0.62) : (this.armyChetoMode ? 0.26 : 0.42);
    this.lockedWild = target;

    const chetoMult = this.armyChetoMode ? 3.0 : 1.0;
    const aliveComps = (this.companionSquad && this.companionSquad.length > 0)
      ? this.companionSquad.filter((c) => c.isAlive)
      : (this.activeCompanion ? [this.activeCompanion] : []);

    if (aliveComps.length > 0) {
      aliveComps.forEach((comp, idx) => {
        comp.rig.actionTimer = isFinisher ? 0.78 : 0.52;
        const stats = getCharacterCombatStats(comp.character, comp.level, false);
        const mult = getTypeEffectiveness(stats.type, target.type);
        const comboMult = isFinisher ? 1.55 : 1.0;
        const dmg = Math.max(8, Math.round(stats.atk * mult * comboMult * (this.upgradeStats.damageMult || 1.0) * chetoMult * (0.94 + Math.random() * 0.12)));
        const startPos = comp.group ? comp.group.position.clone().setY(comp.group.position.y + 1.15) : this.playerGroup.position.clone().setY(this.playerGroup.position.y + 1.15);
        const typeCol = new THREE.Color(TYPE_META[stats.type]?.color || '#7be3ff').getHex();
        this.spawnProjectile(startPos, target, dmg, mult, typeCol, false, isFinisher);
        if (isFinisher && idx === 0) {
          this.spawnBurst(startPos, typeCol);
          this.addCameraShake(0.08);
        }
      });
    } else {
      const myStats = getCharacterCombatStats(this.activeCharacter, this.activePetLevel, false);
      const mult = getTypeEffectiveness(myStats.type, target.type);
      const comboMult = isFinisher ? 1.5 : 1.0;
      const dmg = Math.max(8, Math.round(myStats.atk * mult * comboMult * (this.upgradeStats.damageMult || 1.0) * chetoMult));
      const startPos = this.playerGroup.position.clone().setY(this.playerGroup.position.y + 1.15);
      const typeCol = new THREE.Color(TYPE_META[myStats.type]?.color || '#7be3ff').getHex();
      this.spawnProjectile(startPos, target, dmg, mult, typeCol, false, isFinisher);
    }
  }

  specialAttack() {
    if (this.menuMode || this.specialCooldown > 0) return;
    if (!this.companionReady) {
      this.callbacks.onCompanionKnockedOut?.();
      return;
    }
    const chetoMult = this.armyChetoMode ? 3.0 : 1.0;
    this.specialCooldown = this.armyChetoMode ? 2.8 : (this.upgradeStats.specialCooldown || 6.0);

    const aliveComps = (this.companionSquad && this.companionSquad.length > 0)
      ? this.companionSquad.filter((c) => c.isAlive)
      : (this.activeCompanion ? [this.activeCompanion] : []);

    aliveComps.forEach((comp) => {
      const stats = getCharacterCombatStats(comp.character, comp.level, false);
      const typeHex = new THREE.Color(TYPE_META[stats.type]?.color || '#ffd46b').getHex();
      const origin = comp.group ? comp.group.position.clone() : this.playerGroup.position.clone();
      this.spawnBurst(origin.clone().setY(origin.y + 1.1), typeHex);
      this.spawnBurst(origin.clone().setY(origin.y + 1.6), 0xffffff);
      this.spawnShockwave(origin.clone().setY(origin.y + 0.18), 10.5, typeHex, 0.6);
      comp.rig.actionTimer = 0.9;

      const hits = this.wildCreatures.filter((w) => {
        if (!w.alive || w.capturing) return false;
        return Math.hypot(w.rig.root.position.x - origin.x, w.rig.root.position.z - origin.z) < 10.5;
      });
      hits.forEach((w) => {
        const mult = getTypeEffectiveness(stats.type, w.type);
        const dmg = Math.max(25, Math.round(stats.atk * 2.2 * mult * (this.upgradeStats.damageMult || 1.0) * chetoMult));
        this.applyDamageToWild(w, dmg, mult, typeHex, true);
      });
    });

    this.addCameraShake(0.24);
    this.callbacks.onSpecialUsed?.();
  }

  spawnShockwave(origin, maxRadius, hex, duration = 0.52) {
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.45, 0.88, 32),
      new THREE.MeshBasicMaterial({ color: hex, transparent: true, opacity: 0.88, side: THREE.DoubleSide, depthWrite: false })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.copy(origin);
    this.fxGroup.add(ring);
    this.shockwaves.push({ mesh: ring, maxRadius, age: 0, duration });
  }

  spawnProjectile(origin, targetWild, dmg, mult, hex, isEnemy = false, isFinisher = false) {
    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(isFinisher ? 0.34 : (isEnemy ? 0.22 : 0.24), 10, 10),
      new THREE.MeshBasicMaterial({ color: hex })
    );
    mesh.position.copy(origin);
    this.fxGroup.add(mesh);
    this.projectiles.push({
      mesh,
      targetWild,
      targetPos: isEnemy ? this.companionGroup.position : null,
      dmg,
      mult,
      hex,
      isEnemy,
      isFinisher,
      speed: isEnemy ? 10.8 : (isFinisher ? 22 : 19),
      life: 2.2
    });
  }

  applyDamageToWild(wild, dmg, mult, hex, isFinisher = false) {
    if (!wild.alive) return;
    wild.hp = Math.max(0, wild.hp - dmg);
    wild.aggro = true;
    wild.rig.actionTimer = 0.35;

    if (wild.hpBarGroup && wild.hpBarFill) {
      const ratio = Math.max(0.01, wild.hp / Math.max(1, wild.maxHp));
      wild.hpBarGroup.visible = true;
      wild.hpBarFill.scale.x = ratio;
      wild.hpBarFill.position.x = -0.55 * (1 - ratio);
    }

    const hitPos = wild.rig.root.position.clone().setY(wild.rig.root.position.y + 1.3);
    this.spawnBurst(hitPos, hex);
    this.addCameraShake(isFinisher ? 0.16 : (mult > 1 ? 0.12 : 0.06));

    const label = isFinisher
      ? `-${dmg} ¡REMATADOR!`
      : mult > 1
        ? `-${dmg} ¡Eficaz!`
        : mult < 1
          ? `-${dmg} (Res.)`
          : `-${dmg}`;
    const popCol = isFinisher ? '#ff8ee0' : mult > 1 ? '#ffd46b' : '#ffffff';
    this.emitWorldPopup(hitPos.clone().setY(hitPos.y + 0.6), label, popCol);
    this.callbacks.onWildHit?.(mult > 1, isFinisher);

    if (wild.hp <= 0) {
      wild.alive = false;
      wild.rig.root.visible = false;
      wild.respawnTimer = 18;
      if (wild.hpBarGroup) wild.hpBarGroup.visible = false;
      if (this.lockedWild === wild) this.lockedWild = null;
      this.spawnBurst(hitPos, 0xffd46b);
      this.callbacks.onWildDefeated?.(wild);
    }
  }

  // --- 3D ANIMATED LUMIESFERA CAPTURE SYSTEM ---
  computeCaptureRate(wild, sphereType = 'basic') {
    if (!wild) return 0;
    const sp = SPHERE_TYPES[sphereType] || SPHERE_TYPES.basic;
    const hpRatio = wild.hp / Math.max(1, wild.maxHp);
    const missingHpBonus = (1 - hpRatio) * 0.78;
    const base = wild.isAlpha ? 0.12 : 0.24;
    const raw = (base + missingHpBonus) * sp.power * (this.upgradeStats.captureMult || 1.0);
    return Math.round(THREE.MathUtils.clamp(raw, 0.08, 0.98) * 100);
  }

  throwCaptureSphere(sphereType = 'basic') {
    if (this.menuMode) return false;
    const target = this.getBestWildTarget(14);
    if (!target) {
      this.callbacks.onCaptureError?.('Acércate a una ElemGirl salvaje para lanzar una LumiEsfera.');
      return false;
    }

    const sp = SPHERE_TYPES[sphereType] || SPHERE_TYPES.basic;
    target.capturing = true;
    target.aggro = false;

    const g = new THREE.Group();
    const outer = new THREE.Mesh(
      new THREE.SphereGeometry(0.28, 16, 14),
      new THREE.MeshPhysicalMaterial({
        color: sp.color,
        emissive: sp.color,
        emissiveIntensity: 0.45,
        roughness: 0.15,
        metalness: 0.55,
        clearcoat: 1.0
      })
    );
    const band = new THREE.Mesh(
      new THREE.TorusGeometry(0.285, 0.035, 8, 24),
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    g.add(outer, band);
    const startPos = this.playerGroup.position.clone().setY(this.playerGroup.position.y + 1.25);
    g.position.copy(startPos);
    this.fxGroup.add(g);

    const chancePct = this.computeCaptureRate(target, sphereType);
    this.captureSpheres.push({
      mesh: g,
      target,
      sphereType,
      chancePct,
      phase: 'fly',
      t: 0,
      startPos,
      shakesLeft: 3,
      shakeTimer: 0.52,
      colorHex: new THREE.Color(sp.color).getHex()
    });
    this.callbacks.onSphereThrown?.(sphereType);
    return true;
  }

  // --- MOVEMENT & INTERACTION CONTROLS ---
  jump() {
    if (!this.isGrounded) return;
    this.isGrounded = false;
    this.playerVelY = this.upgradeStats.jumpVel || 8.0;
    this.spawnBurst(this.playerGroup.position.clone().setY(this.playerGroup.position.y + 0.15), 0xffffff);
    this.callbacks.onJump?.();
    if (this.activeCompanion) this.activeCompanion.rig.actionTimer = 0.55;
  }

  dash() {
    if (this.dashCooldown > 0) return;
    this.dashTimer = 0.22;
    this.dashCooldown = this.upgradeStats.dashCooldown || 1.3;
    this.addCameraShake(0.11);
    this.spawnBurst(this.playerGroup.position.clone().setY(this.playerGroup.position.y + 0.8), 0x8ae3ff);
    this.callbacks.onDash?.();
  }

  interactNearest() {
    const px = this.playerGroup.position.x;
    const pz = this.playerGroup.position.z;
    let best = null;
    let bestDist = 3.8;
    for (const item of this.interactables) {
      if (item.isResourceNode && !item.active) continue;
      const pos = item.group.position;
      const dCenter = Math.hypot(pos.x - px, pos.z - pz);
      const dApproach = item.approachX !== undefined ? Math.hypot(item.approachX - px, item.approachZ - pz) : dCenter;
      const d = Math.min(dCenter, dApproach);
      if (d < bestDist) {
        bestDist = d;
        best = item;
      }
    }
    if (best) {
      best.onInteract?.();
    }
  }

  initInput() {
    this.onKeyDown = (e) => {
      if (this.menuMode) return;
      if (e.target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;
      this.keys[e.code] = true;
      if (e.code === 'Space') {
        e.preventDefault();
        this.jump();
      } else if (e.code === 'KeyQ') {
        this.dash();
      } else if (e.code === 'KeyE') {
        this.interactNearest();
      } else if (e.code === 'KeyF') {
        this.attackNearest();
      } else if (e.code === 'KeyR') {
        this.specialAttack();
      }
    };
    this.onKeyUp = (e) => {
      this.keys[e.code] = false;
    };
    this.onResize = () => {
      const w = this.mountEl.clientWidth || window.innerWidth;
      const h = this.mountEl.clientHeight || window.innerHeight;
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
    };
    this.onPointerDown = (e) => {
      this.pointerDownPos = { x: e.clientX, y: e.clientY };
    };
    this.onPointerUp = (e) => {
      if (this.menuMode) return;
      if (Math.hypot(e.clientX - this.pointerDownPos.x, e.clientY - this.pointerDownPos.y) > 8) return;
      this.handleWorldClick(e.clientX, e.clientY);
    };
    this.onPointerMove = (e) => {
      const rect = this.renderer.domElement.getBoundingClientRect();
      _rayOrigin.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      _rayOrigin.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      this.pointerNDC.x = _rayOrigin.x;
      this.pointerNDC.y = _rayOrigin.y;
      if (this.menuMode) {
        this.renderer.domElement.style.cursor = 'default';
        return;
      }
      this.raycaster.setFromCamera(_rayOrigin, this.camera);
      const targets = [
        ...this.wildCreatures.filter((w) => w.alive).map((w) => w.hitMesh),
        ...this.coins.filter((c) => c.active).map((c) => c.hitMesh),
        ...this.interactables.filter((i) => !i.isResourceNode || i.active).map((i) => i.hitMesh)
      ];
      const hits = this.raycaster.intersectObjects(targets, false);
      this.renderer.domElement.style.cursor = hits.length > 0 ? 'pointer' : 'grab';
    };

    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('resize', this.onResize);
    this.renderer.domElement.addEventListener('pointerdown', this.onPointerDown);
    this.renderer.domElement.addEventListener('pointerup', this.onPointerUp);
    this.renderer.domElement.addEventListener('pointermove', this.onPointerMove);
  }

  handleWorldClick(clientX, clientY) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    _rayOrigin.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    _rayOrigin.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(_rayOrigin, this.camera);

    const wildHits = this.raycaster.intersectObjects(
      this.wildCreatures.filter((w) => w.alive && !w.capturing).map((w) => w.hitMesh),
      false
    );
    if (wildHits.length > 0) {
      const wild = wildHits[0].object.userData.wildRef;
      if (wild) {
        this.lockedWild = wild;
        const d = Math.hypot(wild.rig.root.position.x - this.playerGroup.position.x, wild.rig.root.position.z - this.playerGroup.position.z);
        if (d < 14) {
          this.attackNearest();
        } else {
          this.walkTarget = wild.rig.root.position.clone();
          this.waypointMesh.position.set(this.walkTarget.x, this.groundHeightAt(this.walkTarget.x, this.walkTarget.z) + 0.04, this.walkTarget.z);
          this.waypointMesh.visible = true;
        }
        return;
      }
    }

    const coinHits = this.raycaster.intersectObjects(
      this.coins.filter((c) => c.active).map((c) => c.hitMesh),
      false
    );
    if (coinHits.length > 0) {
      const coin = coinHits[0].object.userData.coinRef;
      if (coin) {
        this.collectCoin(coin);
        return;
      }
    }

    const propHits = this.raycaster.intersectObjects(
      this.interactables.filter((i) => !i.isResourceNode || i.active).map((i) => i.hitMesh),
      false
    );
    if (propHits.length > 0) {
      const item = propHits[0].object.userData.propRef;
      if (item) {
        const ax = item.approachX ?? item.group.position.x;
        const az = item.approachZ ?? item.group.position.z + 1.4;
        const d = Math.hypot(ax - this.playerGroup.position.x, az - this.playerGroup.position.z);
        if (d < 4.5) item.onInteract?.();
        else {
          this.walkTarget = new THREE.Vector3(ax, 0, az);
          this.waypointMesh.position.set(ax, this.groundHeightAt(ax, az) + 0.04, az);
          this.waypointMesh.visible = true;
        }
        return;
      }
    }

    if (this.raycaster.ray.intersectPlane(_groundPlane, _hitPoint)) {
      const target = _hitPoint.clone();
      const r = Math.hypot(target.x, target.z);
      if (r > this.worldRadius) target.multiplyScalar(this.worldRadius / r);
      this.walkTarget = target;
      this.waypointMesh.position.set(target.x, this.groundHeightAt(target.x, target.z) + 0.04, target.z);
      this.waypointMesh.visible = true;
    }
  }

  // --- STORY OBJECTIVES IN OPEN WORLD ---
  setStoryObjective(stepOrNull) {
    this.storyObjective = stepOrNull;
    this.refreshStoryMarkers();
  }

  refreshStoryMarkers() {
    while (this.storyGroup.children.length > 0) {
      this.disposeObject(this.storyGroup.children.pop());
    }
    this.storyAnimated = [];
    this.interactables = this.interactables.filter((i) => !i.isStoryBeacon);
    this.storyTargetPos = null;

    const obj = this.storyObjective;
    if (!obj) return;

    if (obj.type === 'beacon' && obj.pos) {
      const [bx, bz] = obj.pos;
      const yOff = this.groundHeightAt(bx, bz);
      const beacon = this.createStoryBeacon3D();
      beacon.position.set(bx, yOff, bz);
      this.storyGroup.add(beacon);

      const hitMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(1.2, 1.2, 3.4, 10),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      hitMesh.position.y = 1.6;
      beacon.add(hitMesh);
      const propRef = {
        id: obj.beaconId,
        label: 'Activar Baliza de Historia',
        isStoryBeacon: true,
        group: beacon,
        hitMesh,
        approachX: bx,
        approachZ: bz + 1.5,
        onInteract: () => {
          this.spawnBurst(beacon.position.clone().setY(yOff + 1.8), 0xffd46b);
          this.spawnBurst(beacon.position.clone().setY(yOff + 2.4), 0xff70c8);
          this.callbacks.onStoryBeacon?.(obj.beaconId);
        }
      };
      hitMesh.userData.propRef = propRef;
      this.interactables.push(propRef);
      this.storyTargetPos = { x: bx, z: bz };
    } else if (obj.zone && BIOME_CENTERS[obj.zone]) {
      const c = BIOME_CENTERS[obj.zone];
      this.storyTargetPos = { x: c.x, z: c.z };
    }
  }

  createStoryBeacon3D() {
    const g = new THREE.Group();
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xffd46b, emissive: 0xffa726, emissiveIntensity: 0.65, roughness: 0.2, metalness: 0.85 });
    const crystalMat = new THREE.MeshPhysicalMaterial({ color: 0xff86d4, emissive: 0xff47b3, emissiveIntensity: 0.85, roughness: 0.1, clearcoat: 1.0 });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.2, 0.28, 16), goldMat);
    base.position.y = 0.14;
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.36, 0.56, 9.5, 16, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xffd46b, transparent: true, opacity: 0.2, side: THREE.DoubleSide, depthWrite: false })
    );
    beam.position.y = 4.9;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.055, 10, 28), goldMat);
    ring.position.y = 1.75;
    const spire = new THREE.Mesh(new THREE.OctahedronGeometry(0.48, 0), crystalMat);
    spire.position.y = 1.75;
    spire.scale.set(0.85, 1.45, 0.85);
    this.storyAnimated.push({ mesh: spire, baseY: 1.75, speed: 1.7 });
    this.storyAnimated.push({ mesh: ring, baseY: 1.75, speed: -1.1, isRing: true });
    g.add(base, beam, ring, spire);
    return g;
  }

  // --- REUSABLE PROPS ---
  createWoodBridge3D() {
    const g = new THREE.Group();
    const wood = new THREE.MeshStandardMaterial({ color: 0x754e38, roughness: 0.62 });
    const deck = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.2, 5.2), wood);
    deck.position.y = 0.22;
    deck.receiveShadow = true;
    g.add(deck);
    [-1.55, 1.55].forEach((rx) => {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 5.2), wood);
      rail.position.set(rx, 0.9, 0);
      g.add(rail);
    });
    return g;
  }

  createGazebo3D() {
    const g = new THREE.Group();
    const marble = new THREE.MeshStandardMaterial({ color: 0xded6f5, roughness: 0.45 });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0x62479e, roughness: 0.55 });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.4, 0.25, 8), marble);
    base.position.y = 0.125;
    const roof = new THREE.Mesh(new THREE.ConeGeometry(3.6, 1.8, 8), roofMat);
    roof.position.y = 4.2;
    g.add(base, roof);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 3.2, 10), marble);
      col.position.set(Math.cos(a) * 2.6, 1.7, Math.sin(a) * 2.6);
      g.add(col);
    }
    return g;
  }

  createCafeBuilding3D() {
    const g = new THREE.Group();
    const wall = new THREE.Mesh(new THREE.BoxGeometry(10.8, 5.4, 4.2), new THREE.MeshStandardMaterial({ color: 0x342a57, roughness: 0.75 }));
    wall.position.y = 2.7;
    const awning = new THREE.Mesh(new THREE.BoxGeometry(9.2, 0.24, 2.2), new THREE.MeshStandardMaterial({ color: 0xd973a5, roughness: 0.55 }));
    awning.position.set(0, 3.15, 2.6);
    awning.rotation.x = 0.24;
    const sign = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.0, 0.2, 20), new THREE.MeshStandardMaterial({ color: 0xffe49c, emissive: 0xffb347, emissiveIntensity: 0.7 }));
    sign.rotation.x = Math.PI / 2;
    sign.position.set(0, 4.5, 2.2);
    g.add(wall, awning, sign);
    return g;
  }

  createBistroSet3D() {
    const g = new THREE.Group();
    const metal = new THREE.MeshStandardMaterial({ color: 0x4b426b, roughness: 0.3, metalness: 0.8 });
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 0.06, 16), new THREE.MeshStandardMaterial({ color: 0xefe7ff, roughness: 0.35 }));
    top.position.y = 0.82;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.82, 8), metal);
    pole.position.y = 0.41;
    g.add(top, pole);
    return g;
  }

  createArmillary3D() {
    const g = new THREE.Group();
    const brass = new THREE.MeshPhysicalMaterial({ color: 0xe6be6a, roughness: 0.2, metalness: 0.92, clearcoat: 0.4 });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.4, 0.5, 20), new THREE.MeshStandardMaterial({ color: 0x352e59, roughness: 0.4 }));
    base.position.y = 0.25;
    const ring1 = new THREE.Mesh(new THREE.TorusGeometry(1.3, 0.06, 10, 32), brass);
    ring1.position.y = 2.05;
    const ring2 = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.05, 10, 32), brass);
    ring2.position.y = 2.05;
    ring2.rotation.x = 0.7;
    this.animatedProps.push({ type: 'spin', mesh: ring1, speed: 0.55 });
    this.animatedProps.push({ type: 'spinY', mesh: ring2, speed: -0.85 });
    g.add(base, ring1, ring2);
    return g;
  }

  createObservatoryDome3D() {
    const g = new THREE.Group();
    const base = new THREE.Mesh(new THREE.CylinderGeometry(2.5, 2.7, 2.5, 18), new THREE.MeshStandardMaterial({ color: 0x2f2952, roughness: 0.5 }));
    base.position.y = 1.25;
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(2.5, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.5),
      new THREE.MeshStandardMaterial({ color: 0x4c5fa8, roughness: 0.3, metalness: 0.65 })
    );
    dome.position.y = 2.5;
    g.add(base, dome);
    return g;
  }

  spawnAmbientMotes() {
    const geo = new THREE.OctahedronGeometry(0.08, 0);
    const cols = [0xffd46b, 0x7be3ff, 0xff9ad5, 0x8de0ad];
    for (let i = 0; i < 42; i++) {
      const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: cols[i % cols.length], transparent: true, opacity: 0.65 }));
      const a = Math.random() * Math.PI * 2;
      const r = 6 + Math.random() * 62;
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      const y = this.groundHeightAt(x, z) + 0.9 + Math.random() * 4.5;
      m.position.set(x, y, z);
      this.worldGroup.add(m);
      this.ambientMotes.push({ mesh: m, baseX: x, baseZ: z, phase: Math.random() * Math.PI * 2, speed: 0.4 + Math.random() * 0.4, sway: 0.8 });
    }
  }

  registerInteractable(group, id, label, approachX, approachZ, onInteract) {
    const hitMesh = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.8, 2.6), new THREE.MeshBasicMaterial({ visible: false }));
    hitMesh.position.y = 1.2;
    group.add(hitMesh);
    const propRef = { id, label, group, hitMesh, approachX, approachZ, onInteract };
    hitMesh.userData.propRef = propRef;
    this.interactables.push(propRef);
  }

  spawnBurst(origin, hexColor) {
    const mat = new THREE.MeshBasicMaterial({ color: hexColor });
    const geo = new THREE.OctahedronGeometry(0.09, 0);
    for (let i = 0; i < 8; i++) {
      const m = new THREE.Mesh(geo, mat);
      m.position.copy(origin);
      this.fxGroup.add(m);
      const a = (i / 8) * Math.PI * 2;
      this.particles.push({ mesh: m, vx: Math.cos(a) * 2.5, vy: 2.6 + Math.random() * 1.5, vz: Math.sin(a) * 2.5, life: 0.55 });
    }
  }

  triggerAction() {
    if (this.activeCompanion) {
      this.activeCompanion.rig.actionTimer = 0.85;
      const col = this.activeCharacter?.color || '#d7aaff';
      this.spawnBurst(this.companionGroup.position.clone().setY(this.companionGroup.position.y + 1.3), new THREE.Color(col).getHex());
    }
  }

  animateCharacterRig(rig, isMoving, speedRatio, dt, elapsed) {
    const walkPhase = elapsed * (8 + speedRatio * 5);
    if (isMoving) {
      rig.body.position.y = Math.abs(Math.sin(walkPhase)) * 0.11;
      rig.leftArm.rotation.x = Math.sin(walkPhase) * 0.55 * speedRatio;
      rig.rightArm.rotation.x = -Math.sin(walkPhase) * 0.55 * speedRatio;
      rig.leftLeg.rotation.x = -Math.sin(walkPhase) * 0.5 * speedRatio;
      rig.rightLeg.rotation.x = Math.sin(walkPhase) * 0.5 * speedRatio;
      if (rig.scarfTail) rig.scarfTail.rotation.x = 0.45 + Math.sin(walkPhase) * 0.25;
      if (rig.backBow) rig.backBow.rotation.x = 0.18 + Math.sin(walkPhase) * 0.14;
    } else {
      rig.body.position.y = Math.sin(elapsed * 2.5) * 0.035;
      rig.leftArm.rotation.x = THREE.MathUtils.damp(rig.leftArm.rotation.x, 0, 8, dt);
      rig.rightArm.rotation.x = THREE.MathUtils.damp(rig.rightArm.rotation.x, 0, 8, dt);
      rig.leftLeg.rotation.x = THREE.MathUtils.damp(rig.leftLeg.rotation.x, 0, 8, dt);
      rig.rightLeg.rotation.x = THREE.MathUtils.damp(rig.rightLeg.rotation.x, 0, 8, dt);
      if (rig.scarfTail) rig.scarfTail.rotation.x = 0.25 + Math.sin(elapsed * 2.2) * 0.08;
      if (rig.backBow) rig.backBow.rotation.x = Math.sin(elapsed * 2.2) * 0.06;
    }

    if (rig.actionTimer > 0) {
      rig.actionTimer -= dt;
      const p = Math.max(0, rig.actionTimer / 0.85);
      rig.body.position.y += Math.sin(p * Math.PI) * 0.42;
      rig.body.rotation.y = p * Math.PI * 2;
    } else {
      rig.body.rotation.y = THREE.MathUtils.damp(rig.body.rotation.y, 0, 8, dt);
    }

    if (rig.leftWing && rig.rightWing) {
      const flap = Math.sin(elapsed * (isMoving ? 10 : 4.2)) * 0.22;
      rig.leftWing.rotation.y = 0.28 + flap;
      rig.rightWing.rotation.y = -0.28 - flap;
    }
    if (rig.tail) rig.tail.rotation.y = Math.sin(elapsed * (isMoving ? 9 : 3.5)) * 0.35;
    if (rig.orbitGroup) rig.orbitGroup.rotation.y = elapsed * 1.1;
    if (rig.auraRing) rig.auraRing.scale.setScalar(1 + Math.sin(elapsed * 2.6) * 0.06);
    if (rig.halo) rig.halo.rotation.z = elapsed * 0.9;
    if (rig.gem) {
      rig.gem.position.y = 1.48 + Math.sin(elapsed * 3) * 0.08;
      rig.gem.rotation.y = elapsed * 1.6;
    }
  }

  update(dt, elapsed) {
    if (this.menuMode) {
      this.animateCharacterRig(this.playerRig, false, 1.0, dt, elapsed);
      if (this.activeCompanion) {
        this.menuCheerTimer -= dt;
        if (this.menuCheerTimer <= 0) {
          this.activeCompanion.rig.actionTimer = 0.85;
          this.menuCheerTimer = 4.6;
        }
        this.animateCharacterRig(this.activeCompanion.rig, false, 1.0, dt, elapsed + 0.7);
      }
      for (const ap of this.animatedProps) {
        if (ap.type === 'spin') ap.mesh.rotation.z += dt * ap.speed;
        else if (ap.type === 'spinY') ap.mesh.rotation.y += dt * ap.speed;
        else if (ap.type === 'bobSpin') {
          ap.mesh.rotation.y += dt * ap.speed;
          ap.mesh.position.y = ap.baseY + Math.sin(elapsed * 2.1 + ap.speed) * 0.16;
        }
      }
      for (const mp of this.menuParticles) {
        mp.angle += dt * mp.speed;
        mp.mesh.position.x = mp.baseX + Math.cos(mp.angle) * mp.radius;
        mp.mesh.position.z = mp.baseZ + Math.sin(mp.angle) * mp.radius;
        mp.mesh.position.y += dt * mp.riseSpeed;
        if (mp.mesh.position.y > 4.8) mp.mesh.position.y = 0.35;
      }
      this.updateParticles(dt);
      const targetCamX = 2.7 + Math.sin(elapsed * 0.24) * 1.4 + this.pointerNDC.x * 0.9;
      const targetCamY = 3.15 + Math.sin(elapsed * 0.36) * 0.25 - this.pointerNDC.y * 0.4;
      const targetCamZ = 8.4 + Math.cos(elapsed * 0.2) * 0.5;
      this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, targetCamX, 3.2, dt);
      this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, targetCamY, 3.2, dt);
      this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, targetCamZ, 3.2, dt);
      this.camera.lookAt(0.75, 1.38, -0.45);
      return;
    }

    if (this.dashCooldown > 0) this.dashCooldown = Math.max(0, this.dashCooldown - dt);
    if (this.attackCooldown > 0) this.attackCooldown = Math.max(0, this.attackCooldown - dt);
    if (this.specialCooldown > 0) this.specialCooldown = Math.max(0, this.specialCooldown - dt);

    // 1. Player Open-World Movement
    _moveVec.set(0, 0, 0);
    if (this.keys['KeyW'] || this.keys['ArrowUp']) _moveVec.z -= 1;
    if (this.keys['KeyS'] || this.keys['ArrowDown']) _moveVec.z += 1;
    if (this.keys['KeyA'] || this.keys['ArrowLeft']) _moveVec.x -= 1;
    if (this.keys['KeyD'] || this.keys['ArrowRight']) _moveVec.x += 1;
    if (this.virtualMoveVec.x !== 0 || this.virtualMoveVec.z !== 0) {
      _moveVec.x += this.virtualMoveVec.x;
      _moveVec.z += this.virtualMoveVec.z;
    }

    this.isSprinting = Boolean(this.keys['ShiftLeft'] || this.keys['ShiftRight'] || this.virtualSprinting);
    const speedMult = this.upgradeStats.speedMult || 1.0;
    const baseSpeed = (this.isSprinting ? 10.6 : 6.4) * speedMult;
    let playerMoving = false;

    if (this.dashTimer > 0) {
      this.dashTimer -= dt;
      const dashSpeed = 18.5 * speedMult;
      this.playerGroup.position.x += Math.sin(this.playerYaw) * dashSpeed * dt;
      this.playerGroup.position.z += Math.cos(this.playerYaw) * dashSpeed * dt;
      playerMoving = true;
    } else if (_moveVec.lengthSq() > 0) {
      this.walkTarget = null;
      this.waypointMesh.visible = false;
      _moveVec.normalize();
      this.camera.getWorldDirection(_camForward);
      _camForward.y = 0;
      _camForward.normalize();
      _camRight.crossVectors(_camForward, _upVec).normalize();

      const dx = _camRight.x * _moveVec.x - _camForward.x * _moveVec.z;
      const dz = _camRight.z * _moveVec.x - _camForward.z * _moveVec.z;
      this.playerGroup.position.x += dx * baseSpeed * dt;
      this.playerGroup.position.z += dz * baseSpeed * dt;
      this.playerYaw = Math.atan2(dx, dz);
      playerMoving = true;
    } else if (this.walkTarget) {
      const dx = this.walkTarget.x - this.playerGroup.position.x;
      const dz = this.walkTarget.z - this.playerGroup.position.z;
      const dist = Math.hypot(dx, dz);
      if (dist > 0.25) {
        const step = Math.min(dist, baseSpeed * dt);
        this.playerGroup.position.x += (dx / dist) * step;
        this.playerGroup.position.z += (dz / dist) * step;
        this.playerYaw = Math.atan2(dx, dz);
        playerMoving = true;
      } else {
        this.walkTarget = null;
        this.waypointMesh.visible = false;
      }
    }

    this.resolveCollisions(this.playerGroup.position, 0.5);
    const floorY = this.groundHeightAt(this.playerGroup.position.x, this.playerGroup.position.z);

    if (!this.isGrounded) {
      this.playerVelY -= 22 * dt;
      this.playerGroup.position.y += this.playerVelY * dt;
      if (this.playerGroup.position.y <= floorY) {
        this.playerGroup.position.y = floorY;
        this.playerVelY = 0;
        this.isGrounded = true;
        this.addCameraShake(0.06);
        this.spawnBurst(this.playerGroup.position.clone().setY(floorY + 0.08), 0xe6dcff);
        this.callbacks.onLand?.();
      }
    } else {
      this.playerGroup.position.y = THREE.MathUtils.damp(this.playerGroup.position.y, floorY, 16, dt);
    }

    this.playerShadow.position.y = floorY - this.playerGroup.position.y + 0.02;
    this.idleTime = playerMoving ? 0 : this.idleTime + dt;

    // Detect Biome Crossing seamlessly
    const biomeNow = this.detectBiomeAt(this.playerGroup.position.x, this.playerGroup.position.z);
    if (biomeNow !== this.currentBiome) {
      this.currentBiome = biomeNow;
      this.callbacks.onBiomeChange?.(biomeNow);
    }

    // Smooth Sky/Fog Blend for Current Biome
    const bMeta = BIOME_CENTERS[this.currentBiome] || BIOME_CENTERS.base;
    _skyCol.setHex(bMeta.sky);
    _fogCol.setHex(bMeta.fog);
    _hemiSky.setHex(bMeta.hSky);
    _hemiGround.setHex(bMeta.hGnd);
    this.scene.background.lerp(_skyCol, Math.min(1, dt * 1.8));
    this.scene.fog.color.lerp(_fogCol, Math.min(1, dt * 1.8));
    this.hemiLight.color.lerp(_hemiSky, Math.min(1, dt * 1.8));
    this.hemiLight.groundColor.lerp(_hemiGround, Math.min(1, dt * 1.8));

    // Footsteps & Sprint Trails
    if (playerMoving && this.isGrounded) {
      this.stepAudioTimer -= dt;
      if (this.stepAudioTimer <= 0) {
        this.stepAudioTimer = this.isSprinting || this.dashTimer > 0 ? 0.22 : 0.34;
        this.callbacks.onStep?.(this.isSprinting || this.dashTimer > 0);
      }
      if (this.isSprinting || this.dashTimer > 0) {
        this.trailTimer -= dt;
        if (this.trailTimer <= 0) {
          this.trailTimer = 0.07;
          const m = new THREE.Mesh(
            new THREE.OctahedronGeometry(0.065, 0),
            new THREE.MeshBasicMaterial({ color: this.dashTimer > 0 ? 0x7be3ff : 0xe9ddff })
          );
          m.position.set(this.playerGroup.position.x, floorY + 0.14, this.playerGroup.position.z);
          this.fxGroup.add(m);
          this.particles.push({ mesh: m, vx: (Math.random() - 0.5) * 0.8, vy: 0.9, vz: (Math.random() - 0.5) * 0.8, life: 0.35 });
        }
      }
    }

    let pDiff = this.playerYaw - this.playerRig.root.rotation.y;
    while (pDiff > Math.PI) pDiff -= Math.PI * 2;
    while (pDiff < -Math.PI) pDiff += Math.PI * 2;
    this.playerRig.root.rotation.y += pDiff * Math.min(1, dt * 12);
    this.animateCharacterRig(this.playerRig, playerMoving, this.isSprinting ? 1.45 : 1.0, dt, elapsed);

    const targetFov = (this.isSprinting && playerMoving) || this.dashTimer > 0 ? 57 : 50;
    if (Math.abs(this.camera.fov - targetFov) > 0.05) {
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, 7, dt);
      this.camera.updateProjectionMatrix();
    }

    // 2. Active Companion Army Squad Follow & Co-Op Combat AI
    const engagedTarget = this.wildCreatures.find((w) => {
      if (!w.alive || w.capturing) return false;
      if (!w.aggro && this.lockedWild !== w) return false;
      return Math.hypot(w.rig.root.position.x - this.playerGroup.position.x, w.rig.root.position.z - this.playerGroup.position.z) < 16.5;
    });

    if (this.companionSquad && this.companionSquad.length > 0) {
      let anyAlive = false;
      this.companionSquad.forEach((comp) => {
        if (!comp.isAlive) {
          comp.group.visible = false;
          return;
        }
        anyAlive = true;
        comp.group.visible = true;

        if (this.armyChetoMode) {
          if (comp.crown) comp.crown.rotation.y += dt * 3.5;
          comp.currentHp = Math.min(comp.maxHp, comp.currentHp + comp.maxHp * 0.02 * dt);
        }

        const off = comp.offset || { x: 1.4, z: -1.2 };
        const goalX = this.playerGroup.position.x - Math.sin(this.playerYaw) * (-off.z) + Math.cos(this.playerYaw) * off.x;
        const goalZ = this.playerGroup.position.z - Math.cos(this.playerYaw) * (-off.z) - Math.sin(this.playerYaw) * off.x;

        const dx = goalX - comp.group.position.x;
        const dz = goalZ - comp.group.position.z;
        const dist = Math.hypot(dx, dz);
        let petMoving = false;
        if (dist > 0.28) {
          const petSpeed = Math.min(13.5, Math.max(4.5, dist * 3.4));
          const step = Math.min(dist, petSpeed * dt);
          comp.group.position.x += (dx / dist) * step;
          comp.group.position.z += (dz / dist) * step;
          comp.yaw = Math.atan2(dx, dz);
          petMoving = true;
        } else if (engagedTarget) {
          comp.yaw = Math.atan2(
            engagedTarget.rig.root.position.x - comp.group.position.x,
            engagedTarget.rig.root.position.z - comp.group.position.z
          );
        } else {
          comp.yaw = this.playerYaw;
        }

        comp.attackCd -= dt;
        const cadence = this.armyChetoMode ? 1.05 : 2.2;
        if (engagedTarget && comp.attackCd <= 0) {
          comp.attackCd = cadence + Math.random() * 0.35;
          comp.rig.actionTimer = 0.45;
          const stats = getCharacterCombatStats(comp.character, comp.level, false);
          const mult = getTypeEffectiveness(stats.type, engagedTarget.type);
          const chetoMult = this.armyChetoMode ? 3.0 : 1.0;
          const coDmg = Math.max(6, Math.round(stats.atk * 0.65 * mult * (this.upgradeStats.damageMult || 1.0) * chetoMult));
          const cTypeCol = new THREE.Color(TYPE_META[stats.type]?.color || '#7be3ff').getHex();
          this.spawnProjectile(
            comp.group.position.clone().setY(comp.group.position.y + 1.1),
            engagedTarget,
            coDmg,
            mult,
            cTypeCol,
            false,
            false
          );
        }

        this.resolveCollisions(comp.group.position, 0.36);
        const petFloorY = this.groundHeightAt(comp.group.position.x, comp.group.position.z);
        comp.group.position.y = THREE.MathUtils.damp(comp.group.position.y, petFloorY, 14, dt);
        let cDiff = comp.yaw - comp.rig.root.rotation.y;
        while (cDiff > Math.PI) cDiff -= Math.PI * 2;
        while (cDiff < -Math.PI) cDiff += Math.PI * 2;
        comp.rig.root.rotation.y += cDiff * Math.min(1, dt * 10);
        this.animateCharacterRig(comp.rig, petMoving, this.isSprinting ? 1.35 : 1.0, dt, elapsed + comp.slotIndex * 0.38);
      });

      const leader = this.companionSquad.find((c) => c.isAlive) || this.companionSquad[0];
      if (leader) {
        this.companionGroup.position.copy(leader.group.position);
      }
      this.companionReady = anyAlive;
      this.companionGroup.visible = anyAlive;
    } else if (this.activeCompanion && this.companionReady) {
      this.companionGroup.visible = true;
      const comp = this.activeCompanion;
      const goalX = this.playerGroup.position.x - Math.sin(this.playerYaw) * 1.45 + Math.cos(this.playerYaw) * 1.05;
      const goalZ = this.playerGroup.position.z - Math.cos(this.playerYaw) * 1.45 - Math.sin(this.playerYaw) * 1.05;
      const dx = goalX - this.companionGroup.position.x;
      const dz = goalZ - this.companionGroup.position.z;
      const dist = Math.hypot(dx, dz);
      let petMoving = false;
      if (dist > 0.25) {
        const petSpeed = Math.min(11.5, Math.max(4.0, dist * 3.0));
        const step = Math.min(dist, petSpeed * dt);
        this.companionGroup.position.x += (dx / dist) * step;
        this.companionGroup.position.z += (dz / dist) * step;
        comp.yaw = Math.atan2(dx, dz);
        petMoving = true;
      } else if (engagedTarget) {
        comp.yaw = Math.atan2(
          engagedTarget.rig.root.position.x - this.companionGroup.position.x,
          engagedTarget.rig.root.position.z - this.companionGroup.position.z
        );
      } else {
        comp.yaw = this.playerYaw;
      }

      if (this.companionAttackCd > 0) this.companionAttackCd -= dt;
      if (engagedTarget && this.companionAttackCd <= 0) {
        this.companionAttackCd = this.armyChetoMode ? 1.05 : 2.15;
        comp.rig.actionTimer = 0.45;
        const myStats = getCharacterCombatStats(this.activeCharacter, this.activePetLevel, false);
        const mult = getTypeEffectiveness(myStats.type, engagedTarget.type);
        const chetoMult = this.armyChetoMode ? 3.0 : 1.0;
        const coDmg = Math.max(5, Math.round(myStats.atk * 0.65 * mult * (this.upgradeStats.damageMult || 1.0) * chetoMult));
        const cTypeCol = new THREE.Color(TYPE_META[myStats.type]?.color || '#7be3ff').getHex();
        this.spawnProjectile(
          this.companionGroup.position.clone().setY(this.companionGroup.position.y + 1.1),
          engagedTarget,
          coDmg,
          mult,
          cTypeCol,
          false,
          false
        );
      }

      this.resolveCollisions(this.companionGroup.position, 0.36);
      const petFloorY = this.groundHeightAt(this.companionGroup.position.x, this.companionGroup.position.z);
      this.companionGroup.position.y = THREE.MathUtils.damp(this.companionGroup.position.y, petFloorY, 14, dt);
      let cDiff = comp.yaw - comp.rig.root.rotation.y;
      while (cDiff > Math.PI) cDiff -= Math.PI * 2;
      while (cDiff < -Math.PI) cDiff += Math.PI * 2;
      comp.rig.root.rotation.y += cDiff * Math.min(1, dt * 10);
      this.animateCharacterRig(comp.rig, petMoving, this.isSprinting ? 1.35 : 1.0, dt, elapsed + 0.5);
    } else {
      this.companionGroup.visible = false;
    }

    // 3. Base Workers Animating at Camp Stations
    for (const bw of this.baseWorkers) {
      const dx = bw.targetX - bw.rig.root.position.x;
      const dz = bw.targetZ - bw.rig.root.position.z;
      const d = Math.hypot(dx, dz);
      let moving = false;
      if (d > 0.15) {
        const step = Math.min(d, 1.5 * dt);
        bw.rig.root.position.x += (dx / d) * step;
        bw.rig.root.position.z += (dz / d) * step;
        bw.yaw = Math.atan2(dx, dz);
        moving = true;
      } else {
        bw.waitTimer -= dt;
        if (bw.waitTimer <= 0) {
          const a = Math.random() * Math.PI * 2;
          bw.targetX = bw.homeX + Math.cos(a) * 1.4;
          bw.targetZ = bw.homeZ + Math.sin(a) * 1.4;
          bw.waitTimer = 2.0 + Math.random() * 2.5;
        }
      }
      bw.rig.root.position.y = this.groundHeightAt(bw.rig.root.position.x, bw.rig.root.position.z);
      bw.rig.root.rotation.y = bw.yaw;
      this.animateCharacterRig(bw.rig, moving, 0.85, dt, elapsed + bw.homeX);
    }

    // 4. Wild ElemGirls Patrol / Aggro Combat AI (Target Player's Active ElemGirl, NEVER the Trainer)
    const px = this.playerGroup.position.x;
    const pz = this.playerGroup.position.z;
    const compTargetX = this.companionGroup.position.x;
    const compTargetZ = this.companionGroup.position.z;
    for (const w of this.wildCreatures) {
      if (!w.alive) {
        w.respawnTimer -= dt;
        if (w.respawnTimer <= 0) {
          const nextChar = this.pickCatalogForBiome(w.spec.biome, w.isAlpha);
          if (nextChar) {
            w.character = nextChar;
            const stats = getCharacterCombatStats(nextChar, w.level, w.isAlpha);
            w.type = stats.type;
            w.maxHp = stats.maxHp;
            w.atk = stats.atk;
          }
          w.hp = w.maxHp;
          w.aggro = false;
          w.capturing = false;
          w.alive = true;
          w.bossSlamCd = w.isAlpha ? 5.2 + Math.random() * 2.5 : 99;
          if (w.hpBarGroup && w.hpBarFill) {
            w.hpBarGroup.visible = false;
            w.hpBarFill.scale.x = 1;
            w.hpBarFill.position.x = 0;
          }
          w.rig.root.position.set(w.homeX, this.groundHeightAt(w.homeX, w.homeZ), w.homeZ);
          w.rig.root.scale.setScalar(w.isAlpha ? 1.36 : 1.0);
          w.rig.root.visible = true;
        }
        continue;
      }
      if (w.capturing) continue;

      const dTarget = this.companionReady
        ? Math.hypot(compTargetX - w.rig.root.position.x, compTargetZ - w.rig.root.position.z)
        : 999;

      if (!this.companionReady) {
        w.aggro = false;
      } else {
        if (w.isAlpha && dTarget < 11.5) {
          w.aggro = true;
          if (!this.activeBossAlerted.has(w.id)) {
            this.activeBossAlerted.add(w.id);
            this.callbacks.onBossEncounter?.(w);
          }
        }
        if (dTarget > 21) w.aggro = false;
      }

      if (w.hpBarGroup) {
        w.hpBarGroup.visible = w.hp < w.maxHp || w.aggro || this.lockedWild === w;
        if (w.hpBarGroup.visible) w.hpBarGroup.lookAt(this.camera.position);
      }

      let moving = false;
      if (w.aggro && this.companionReady) {
        const dx = compTargetX - w.rig.root.position.x;
        const dz = compTargetZ - w.rig.root.position.z;
        w.yaw = Math.atan2(dx, dz);
        if (dTarget > 3.2) {
          const spd = w.isAlpha ? 3.5 : 3.0;
          w.rig.root.position.x += (dx / dTarget) * spd * dt;
          w.rig.root.position.z += (dz / dTarget) * spd * dt;
          moving = true;
        }
        w.attackCd -= dt;
        if (w.attackCd <= 0 && dTarget < 12.5) {
          w.attackCd = w.isAlpha ? 2.0 : 2.65;
          w.rig.actionTimer = 0.5;
          const origin = w.rig.root.position.clone().setY(w.rig.root.position.y + 1.2);
          this.spawnProjectile(origin, null, w.atk, 1, w.isAlpha ? 0xff4d6d : 0xffa652, true);
        }
        if (w.isAlpha) {
          w.bossSlamCd -= dt;
          if (w.bossSlamCd <= 0 && dTarget < 8.5) {
            w.bossSlamCd = 6.2;
            const tPos = w.rig.root.position.clone();
            const warnRing = new THREE.Mesh(
              new THREE.RingGeometry(0.4, 4.7, 32),
              new THREE.MeshBasicMaterial({ color: 0xff3b6b, transparent: true, opacity: 0.45, side: THREE.DoubleSide, depthWrite: false })
            );
            warnRing.rotation.x = -Math.PI / 2;
            warnRing.position.set(tPos.x, this.groundHeightAt(tPos.x, tPos.z) + 0.08, tPos.z);
            warnRing.scale.setScalar(0.15);
            this.fxGroup.add(warnRing);
            this.bossTelegraphs.push({ mesh: warnRing, origin: tPos, radius: 4.7, dmg: Math.round(w.atk * 1.35), age: 0, duration: 1.2 });
          }
        }
      } else {
        const dx = w.targetX - w.rig.root.position.x;
        const dz = w.targetZ - w.rig.root.position.z;
        const d = Math.hypot(dx, dz);
        if (d > 0.25) {
          const step = Math.min(d, 1.8 * dt);
          w.rig.root.position.x += (dx / d) * step;
          w.rig.root.position.z += (dz / d) * step;
          w.yaw = Math.atan2(dx, dz);
          moving = true;
        } else {
          w.waitTimer -= dt;
          if (w.waitTimer <= 0) {
            const a = Math.random() * Math.PI * 2;
            const rad = 2 + Math.random() * 4.5;
            w.targetX = w.homeX + Math.cos(a) * rad;
            w.targetZ = w.homeZ + Math.sin(a) * rad;
            w.waitTimer = 2 + Math.random() * 3;
          }
        }
      }

      this.resolveCollisions(w.rig.root.position, 0.45);
      w.rig.root.position.y = this.groundHeightAt(w.rig.root.position.x, w.rig.root.position.z);
      let diff = w.yaw - w.rig.root.rotation.y;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      w.rig.root.rotation.y += diff * Math.min(1, dt * 8);
      this.animateCharacterRig(w.rig, moving, 0.9, dt, elapsed + w.homeX);
    }

    // 5. Combat Projectiles & Perfect Dodge Counter (Enemy hits Active ElemGirl, never Trainer)
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.life -= dt;
      const dest = p.isEnemy
        ? (this.companionReady ? this.companionGroup.position : null)
        : p.targetWild?.rig.root.position;
      if (p.life <= 0 || !dest || (!p.isEnemy && !p.targetWild.alive)) {
        this.fxGroup.remove(p.mesh);
        this.projectiles.splice(i, 1);
        continue;
      }
      _tmpVecA.copy(dest).setY(dest.y + 1.1);
      _tmpVecB.subVectors(_tmpVecA, p.mesh.position);
      const dist = _tmpVecB.length();
      if (dist < 0.82) {
        if (p.isEnemy) {
          if (this.dashTimer <= 0) {
            this.spawnBurst(_tmpVecA, p.hex);
            this.addCameraShake(0.12);
            this.emitWorldPopup(_tmpVecA.clone().setY(_tmpVecA.y + 0.75), `-${p.dmg}`, '#ff6e7f');
            this.callbacks.onCompanionDamaged?.(p.dmg);
          } else {
            this.specialCooldown = Math.max(0, this.specialCooldown - 1.25);
            this.spawnBurst(_tmpVecA, 0xffd46b);
            this.emitWorldPopup(_tmpVecA.clone().setY(_tmpVecA.y + 0.8), '¡ESQUIVE PERFECTO! +Esp', '#ffd46b');
            this.callbacks.onPerfectDodge?.();
          }
        } else {
          this.applyDamageToWild(p.targetWild, p.dmg, p.mult, p.hex, p.isFinisher);
        }
        this.fxGroup.remove(p.mesh);
        this.projectiles.splice(i, 1);
      } else {
        _tmpVecB.normalize();
        p.mesh.position.addScaledVector(_tmpVecB, p.speed * dt);
      }
    }

    // 6. 3D Animated Capture Spheres (Fly -> Shake 3x -> Capture / Break Free)
    for (let i = this.captureSpheres.length - 1; i >= 0; i--) {
      const cs = this.captureSpheres[i];
      const w = cs.target;
      if (cs.phase === 'fly') {
        cs.t = Math.min(1, cs.t + dt * 3.0);
        const wPos = w.rig.root.position;
        cs.mesh.position.lerpVectors(cs.startPos, _tmpVecA.set(wPos.x, wPos.y + 0.85, wPos.z), cs.t);
        cs.mesh.position.y += Math.sin(cs.t * Math.PI) * 1.8;
        cs.mesh.rotation.y += dt * 12;
        if (cs.t >= 1) {
          cs.phase = 'shake';
          w.rig.root.scale.setScalar(0.08);
          this.spawnBurst(cs.mesh.position, cs.colorHex);
          this.callbacks.onSphereShake?.();
        }
      } else if (cs.phase === 'shake') {
        cs.shakeTimer -= dt;
        cs.mesh.rotation.z = Math.sin(elapsed * 22) * 0.45;
        if (cs.shakeTimer <= 0) {
          cs.shakesLeft -= 1;
          if (cs.shakesLeft > 0) {
            cs.shakeTimer = 0.52;
            this.callbacks.onSphereShake?.();
          } else {
            const success = Math.random() * 100 <= cs.chancePct;
            if (success) {
              w.alive = false;
              w.capturing = false;
              w.rig.root.visible = false;
              w.respawnTimer = 22;
              if (this.lockedWild === w) this.lockedWild = null;
              this.spawnBurst(cs.mesh.position, 0xffd46b);
              this.spawnBurst(cs.mesh.position, 0x7be3ff);
              this.emitWorldPopup(cs.mesh.position.clone().setY(cs.mesh.position.y + 1.0), '¡CAPTURADA!', '#8de0ad');
              this.callbacks.onWildCaptured?.(w);
            } else {
              w.capturing = false;
              w.aggro = true;
              w.rig.root.scale.setScalar(w.isAlpha ? 1.36 : 1.0);
              this.spawnBurst(cs.mesh.position, 0xff6e7f);
              this.emitWorldPopup(cs.mesh.position.clone().setY(cs.mesh.position.y + 1.0), '¡Escapó!', '#ff8598');
              this.callbacks.onCaptureFailed?.(w);
            }
            this.fxGroup.remove(cs.mesh);
            this.captureSpheres.splice(i, 1);
          }
        }
      }
    }

    // 7. Camera Follow, Shadow Focus & Campfire Flicker
    if (this.cameraShake > 0) this.cameraShake = Math.max(0, this.cameraShake - dt * 1.4);
    const shakeX = this.cameraShake > 0 ? (Math.random() - 0.5) * this.cameraShake : 0;
    const shakeY = this.cameraShake > 0 ? (Math.random() - 0.5) * this.cameraShake : 0;
    _targetFollow.set(px + shakeX, this.playerGroup.position.y + 1.25 + shakeY, pz);
    this.controls.target.lerp(_targetFollow, Math.min(1, dt * 8));
    this.controls.update();

    this.keyLight.position.set(px + 22, 36, pz + 22);
    this.keyLight.target.position.set(px, 0, pz);
    this.accentLight.position.set(this.companionGroup.position.x, this.companionGroup.position.y + 3.0, this.companionGroup.position.z);
    if (this.campfireLight) {
      this.campfireLight.intensity = 1.65 + Math.sin(elapsed * 10) * 0.25;
    }

    // 8. Coins, Resource Respawns, Target Lock Ring & Particles
    const pickupRad = this.upgradeStats.pickupRadius || 1.6;
    for (const coin of this.coins) {
      if (coin.active) {
        coin.group.rotation.y = elapsed * 2.4 + coin.phase;
        const baseY = this.groundHeightAt(coin.group.position.x, coin.group.position.z) + 0.85;
        coin.group.position.y = baseY + Math.sin(elapsed * 3.2 + coin.phase) * 0.12;
        const dPlayer = Math.hypot(coin.group.position.x - px, coin.group.position.z - pz);
        if (dPlayer < pickupRad) this.collectCoin(coin);
      } else {
        coin.respawnTimer -= dt;
        if (coin.respawnTimer <= 0) {
          coin.active = true;
          coin.group.visible = true;
        }
      }
    }

    for (const node of this.resourceNodes) {
      if (!node.active) {
        node.respawnTimer -= dt;
        if (node.respawnTimer <= 0) {
          node.active = true;
          node.group.visible = true;
        }
      }
    }

    const locked = this.getBestWildTarget(14);
    if (locked && locked.alive && !locked.capturing) {
      this.targetLockRing.visible = true;
      this.targetLockRing.position.set(
        locked.rig.root.position.x,
        locked.rig.root.position.y + 0.06,
        locked.rig.root.position.z
      );
      this.targetLockRing.rotation.z = elapsed * 2;
    } else {
      this.targetLockRing.visible = false;
    }

    for (const ap of this.animatedProps) {
      if (ap.type === 'spin') ap.mesh.rotation.z += dt * ap.speed;
      else if (ap.type === 'spinY') ap.mesh.rotation.y += dt * ap.speed;
      else if (ap.type === 'bobSpin') {
        ap.mesh.rotation.y += dt * ap.speed;
        ap.mesh.position.y = ap.baseY + Math.sin(elapsed * 2.2) * 0.14;
      }
    }
    for (const am of this.ambientMotes) {
      am.mesh.position.x = am.baseX + Math.sin(elapsed * am.speed + am.phase) * am.sway;
      am.mesh.position.z = am.baseZ + Math.cos(elapsed * am.speed * 0.8 + am.phase) * am.sway;
    }
    for (const sa of this.storyAnimated) {
      if (sa.isRing) {
        sa.mesh.rotation.x = Math.sin(elapsed * 1.4) * 0.55;
        sa.mesh.rotation.y += dt * sa.speed;
      } else {
        sa.mesh.rotation.y += dt * sa.speed;
        sa.mesh.position.y = sa.baseY + Math.sin(elapsed * 3.0) * 0.22;
      }
    }
    // 8.5 Shockwaves & Alpha Boss Ground Slam Telegraphs
    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const sw = this.shockwaves[i];
      sw.age += dt;
      const t = Math.min(1, sw.age / sw.duration);
      sw.mesh.scale.setScalar(1 + t * sw.maxRadius);
      sw.mesh.material.opacity = (1 - t) * 0.85;
      if (sw.age >= sw.duration) {
        this.fxGroup.remove(sw.mesh);
        sw.mesh.geometry.dispose();
        sw.mesh.material.dispose();
        this.shockwaves.splice(i, 1);
      }
    }

    for (let i = this.bossTelegraphs.length - 1; i >= 0; i--) {
      const bt = this.bossTelegraphs[i];
      bt.age += dt;
      const t = Math.min(1, bt.age / bt.duration);
      bt.mesh.scale.setScalar(0.18 + t * 0.82);
      bt.mesh.material.opacity = 0.25 + t * 0.55;
      if (bt.age >= bt.duration) {
        this.spawnShockwave(bt.origin.clone().setY(bt.origin.y + 0.2), bt.radius, 0xff3b6b, 0.45);
        this.spawnBurst(bt.origin.clone().setY(bt.origin.y + 0.6), 0xff4d79);
        if (this.companionReady) {
          const aliveComps = (this.companionSquad && this.companionSquad.length > 0)
            ? this.companionSquad.filter((c) => c.isAlive)
            : (this.activeCompanion ? [this.activeCompanion] : []);

          let anyCompDamaged = false;
          aliveComps.forEach((comp) => {
            const compPos = comp.group ? comp.group.position : this.companionGroup.position;
            const distComp = Math.hypot(compPos.x - bt.origin.x, compPos.z - bt.origin.z);
            if (distComp <= bt.radius && this.dashTimer <= 0 && this.isGrounded) {
              anyCompDamaged = true;
              this.emitWorldPopup(compPos.clone().setY(compPos.y + 1.6), `-${bt.dmg} ¡Impacto Alfa!`, '#ff4d79');
              this.callbacks.onCompanionDamaged?.(bt.dmg, comp.slotIndex);
            }
          });

          if (anyCompDamaged) {
            this.addCameraShake(0.24);
          } else if (this.dashTimer > 0 || !this.isGrounded) {
            this.specialCooldown = Math.max(0, this.specialCooldown - 1.5);
            this.emitWorldPopup(this.playerGroup.position.clone().setY(this.playerGroup.position.y + 1.6), '¡ESQUIVE PERFECTO! +Esp', '#ffd46b');
            this.callbacks.onPerfectDodge?.();
          }
        }
        this.fxGroup.remove(bt.mesh);
        bt.mesh.geometry.dispose();
        bt.mesh.material.dispose();
        this.bossTelegraphs.splice(i, 1);
      }
    }

    this.updateParticles(dt);

    // 9. Throttled HUD Frame Callback
    this.hudTickTimer += dt;
    if (this.hudTickTimer >= 0.08) {
      this.hudTickTimer = 0;
      let nearestPrompt = null;
      let nearestDist = 3.8;
      for (const item of this.interactables) {
        if (item.isResourceNode && !item.active) continue;
        const dCenter = Math.hypot(item.group.position.x - px, item.group.position.z - pz);
        const dApproach = item.approachX !== undefined ? Math.hypot(item.approachX - px, item.approachZ - pz) : dCenter;
        const d = Math.min(dCenter, dApproach);
        if (d < nearestDist) {
          nearestDist = d;
          nearestPrompt = item.label;
        }
      }

      const storyDist = this.storyTargetPos
        ? Math.round(Math.hypot(this.storyTargetPos.x - px, this.storyTargetPos.z - pz))
        : null;
      const dashMax = this.upgradeStats.dashCooldown || 1.3;
      const specMax = this.upgradeStats.specialCooldown || 6.0;
      const myType = getCharacterCombatStats(this.activeCharacter, this.activePetLevel, false).type;

      this.callbacks.onFrameState?.({
        biome: this.currentBiome,
        nearestPrompt,
        dashReady: this.dashCooldown <= 0,
        dashRatio: 1 - this.dashCooldown / dashMax,
        specialReady: this.specialCooldown <= 0,
        specialRatio: 1 - this.specialCooldown / specMax,
        comboReady: this.comboStep === 2,
        bounds: this.worldRadius,
        armyCount: this.companionSquad.filter((c) => c.isAlive).length,
        armyTotal: this.companionSquad.length,
        armyCheto: this.armyChetoMode,
        player: { x: px, z: pz, yaw: this.playerYaw },
        companion: { x: this.companionGroup.position.x, z: this.companionGroup.position.z },
        coins: this.coins.filter((c) => c.active).map((c) => ({ x: c.group.position.x, z: c.group.position.z, rare: c.isRare })),
        wilds: this.wildCreatures.filter((w) => w.alive).map((w) => ({ x: w.rig.root.position.x, z: w.rig.root.position.z, alpha: w.isAlpha })),
        resources: this.resourceNodes.filter((r) => r.active).map((r) => ({ x: r.group.position.x, z: r.group.position.z })),
        storyTarget: this.storyTargetPos,
        storyDistance: storyDist,
        lockedTarget: locked ? {
          name: locked.character.name,
          level: locked.level,
          isAlpha: locked.isAlpha,
          type: locked.type,
          effectiveness: getTypeEffectiveness(myType, locked.type),
          hp: locked.hp,
          maxHp: locked.maxHp,
          captureBasic: this.computeCaptureRate(locked, 'basic'),
          captureSuper: this.computeCaptureRate(locked, 'super'),
          captureUltra: this.computeCaptureRate(locked, 'ultra')
        } : null
      });
    }
  }

  updateParticles(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life -= dt;
      if (pt.life <= 0) {
        this.fxGroup.remove(pt.mesh);
        this.particles.splice(i, 1);
      } else {
        pt.vy -= 7.5 * dt;
        pt.mesh.position.x += pt.vx * dt;
        pt.mesh.position.y += pt.vy * dt;
        pt.mesh.position.z += pt.vz * dt;
        pt.mesh.scale.setScalar(Math.max(0.05, pt.life / 0.55));
      }
    }
  }

  startLoop() {
    if (this.disposed) return;
    const afterDraw = (cb) => {
      const gl = this.renderer.getContext();
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (this.disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          this.frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          this.frameId = window.setTimeout(cb, 80);
        }
      };
      this.frameId = window.setTimeout(poll, 5);
    };

    const tick = () => {
      if (this.disposed) return;
      const dt = Math.min(this.clock.getDelta(), 0.08);
      const elapsed = this.clock.getElapsedTime();
      this.update(dt, elapsed);
      this.renderer.render(this.scene, this.camera);
      if (this.isSoftwareGl) afterDraw(tick);
      else this.frameId = requestAnimationFrame(tick);
    };
    tick();
  }

  stopLoop() {
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
  }

  disposeObject(obj) {
    obj.traverse((child) => {
      if (child.geometry) child.geometry.dispose();
      if (child.material) {
        if (Array.isArray(child.material)) child.material.forEach((m) => m.dispose());
        else child.material.dispose();
      }
    });
  }

  dispose() {
    this.disposed = true;
    this.stopLoop();
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('resize', this.onResize);
    this.renderer.domElement.removeEventListener('pointerdown', this.onPointerDown);
    this.renderer.domElement.removeEventListener('pointerup', this.onPointerUp);
    this.renderer.domElement.removeEventListener('pointermove', this.onPointerMove);
    this.controls.dispose();
    this.renderer.dispose();
  }
}
