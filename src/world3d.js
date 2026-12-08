import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  createWoodTexture,
  createRugTexture,
  createStonePlazaTexture,
  createMeadowTexture,
  createMarbleTexture,
  createContactShadowTexture
} from './textures.js';
import { createElemGirl3DMesh } from './egModels3d.js';

// Pre-allocated math objects (Zero GC in animation loop)
const _moveVec = new THREE.Vector3();
const _camForward = new THREE.Vector3();
const _camRight = new THREE.Vector3();
const _upVec = new THREE.Vector3(0, 1, 0);
const _targetFollow = new THREE.Vector3();
const _rayOrigin = new THREE.Vector2();
const _hitPoint = new THREE.Vector3();
const _groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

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
    this.isSoftwareGl = detectSoftwareGl();
    this.currentZone = 'house';
    this.disposed = false;
    this.frameId = 0;
    this.clock = new THREE.Clock();
    this.keys = {};
    this.walkTarget = null;

    // Player physics & pro-player movement state
    this.playerYaw = 0;
    this.playerVelY = 0;
    this.isGrounded = true;
    this.isSprinting = false;
    this.dashTimer = 0;
    this.dashCooldown = 0;
    this.idleTime = 0;

    // Companion & Living Residents
    this.activeCharacter = null;
    this.ownedCharacters = [];
    this.activeCompanion = null;
    this.residentCompanions = [];

    this.zoneBounds = 6.5;
    this.coins = [];
    this.interactables = [];
    this.animatedProps = [];
    this.particles = [];
    this.raycaster = new THREE.Raycaster();
    this.pointerDownPos = { x: 0, y: 0 };
    this.portraitMesh = null;
    this.portraitTexCache = new Map();
    this.hudTickTimer = 0;
    this.storyObjective = null;
    this.storyTargetPos = null;
    this.storyAnimated = [];

    this.menuMode = Boolean(callbacks.startInMenu);
    this.pointerNDC = { x: 0, y: 0 };
    this.menuParticles = [];
    this.ambientMotes = [];
    this.colliders = [];
    this.menuCheerTimer = 2.5;
    this.cameraShake = 0;
    this.stepAudioTimer = 0;
    this.trailTimer = 0;
    this.fireplaceLight = null;
    this.upgradeStats = {
      pickupRadius: 1.4,
      speedMult: 1.0,
      jumpVel: 7.8,
      dashCooldown: 1.4
    };
    this.userSettings = {
      quality: 'high',
      cameraSens: 1.0,
      cameraDist: 10.2
    };

    this.initRenderer();
    this.initScene();
    this.initLights();
    this.initControls();
    this.buildPlayerAvatar();
    this.initInput();
    if (!this.menuMode) {
      this.loadZone('house');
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
    this.scene.background = new THREE.Color(0x131026);
    this.scene.fog = new THREE.FogExp2(0x131026, 0.022);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const aspect = (this.mountEl.clientWidth || window.innerWidth) / (this.mountEl.clientHeight || window.innerHeight);
    this.camera = new THREE.PerspectiveCamera(48, aspect, 0.1, 160);
    this.camera.position.set(0, 5.8, 10.2);

    this.worldGroup = new THREE.Group();
    this.scene.add(this.worldGroup);

    this.residentsGroup = new THREE.Group();
    this.scene.add(this.residentsGroup);

    this.storyGroup = new THREE.Group();
    this.scene.add(this.storyGroup);

    this.contactShadowTex = createContactShadowTexture();
    this.textures = {
      wood: createWoodTexture(this.maxAniso),
      rug: createRugTexture(this.maxAniso),
      stone: createStonePlazaTexture(this.maxAniso),
      meadow: createMeadowTexture(this.maxAniso),
      marble: createMarbleTexture(this.maxAniso)
    };

    // Click-to-walk waypoint ring
    const ringGeo = new THREE.RingGeometry(0.28, 0.42, 24);
    ringGeo.rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({ color: 0x9be7ff, transparent: true, opacity: 0.8, side: THREE.DoubleSide });
    this.waypointMesh = new THREE.Mesh(ringGeo, ringMat);
    this.waypointMesh.position.y = 0.03;
    this.waypointMesh.visible = false;
    this.scene.add(this.waypointMesh);

    this.playerGroup = new THREE.Group();
    this.scene.add(this.playerGroup);

    this.companionGroup = new THREE.Group();
    this.scene.add(this.companionGroup);
  }

  initLights() {
    this.hemiLight = new THREE.HemisphereLight(0xb8c8ff, 0x3b2a4a, 0.88);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(0xfff1dc, 1.55);
    this.keyLight.position.set(14, 22, 14);
    this.keyLight.castShadow = !this.isSoftwareGl;
    this.keyLight.shadow.mapSize.set(1024, 1024);
    this.keyLight.shadow.camera.near = 1;
    this.keyLight.shadow.camera.far = 58;
    const d = 24;
    this.keyLight.shadow.camera.left = -d;
    this.keyLight.shadow.camera.right = d;
    this.keyLight.shadow.camera.top = d;
    this.keyLight.shadow.camera.bottom = -d;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.02;
    this.scene.add(this.keyLight);

    this.rimLight = new THREE.DirectionalLight(0x9a8cff, 0.72);
    this.rimLight.position.set(-14, 11, -14);
    this.scene.add(this.rimLight);

    this.accentLight = new THREE.PointLight(0x9be7ff, 1.35, 22, 2);
    this.accentLight.position.set(0, 3.2, 0);
    this.scene.add(this.accentLight);
  }

  initControls() {
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.08;
    this.controls.minDistance = 4.5;
    this.controls.maxDistance = 26;
    this.controls.minPolarAngle = 0.22;
    this.controls.maxPolarAngle = Math.PI * 0.44;
    this.controls.enablePan = false;
    this.controls.target.set(0, 1.15, 0);
  }

  // --- PLAYER 3D AVATAR (Pro Explorer / Tamer) ---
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

    // 1. Boots & Legs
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

    // 2. Jacket Torso
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.58, 16), jacketMat);
    torso.position.y = 0.78;
    torso.castShadow = true;
    bodyPivot.add(torso);

    // 3. Backpack with Glowing Lumina Core
    const pack = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.4, 0.22), darkMat);
    pack.position.set(0, 0.82, -0.26);
    pack.castShadow = true;
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.1, 0), trimMat);
    core.position.set(0, 0.84, -0.39);
    bodyPivot.add(pack, core);

    // 4. Explorer Scarf
    const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.065, 10, 22), scarfMat);
    scarf.rotation.x = Math.PI / 2;
    scarf.position.y = 1.07;
    const scarfTail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.36, 0.05), scarfMat);
    scarfTail.position.set(0.14, 0.92, -0.28);
    scarfTail.rotation.x = 0.35;
    this.playerRig.scarfTail = scarfTail;
    bodyPivot.add(scarf, scarfTail);

    // 5. Arms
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

    // 6. Head + Eyes + Hair + Visor Goggles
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
    [-1, 1].forEach(side => {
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

  // --- COMPOSITE 3D ELEMGIRL PET / COMPANION BUILDER ---
  createElemGirl3DMesh(character) {
    return createElemGirl3DMesh(character, this.contactShadowTex, this.isSoftwareGl);
  }

  setCharacter(character, ownedList = []) {
    this.activeCharacter = character;
    this.ownedCharacters = ownedList;

    while (this.companionGroup.children.length > 0) {
      const child = this.companionGroup.children.pop();
      this.disposeObject(child);
    }

    this.activeCompanion = {
      character,
      rig: this.createElemGirl3DMesh(character),
      wanderTarget: null,
      wanderTimer: 2,
      yaw: 0
    };
    this.companionGroup.add(this.activeCompanion.rig.root);
    this.companionGroup.position.set(this.playerGroup.position.x + 1.5, 0, this.playerGroup.position.z + 0.8);

    this.updatePortraitFrame(character);
    this.populateLivingResidents();
    if (character) {
      this.accentLight.color.set(character.color || '#9be7ff');
      this.triggerAction('cheer');
    }
  }

  setMenuMode(active, showcaseChar = null, supportChars = []) {
    this.menuMode = Boolean(active);
    this.storyGroup.visible = !this.menuMode;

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
      this.camera.fov = 48;
      this.camera.updateProjectionMatrix();
    }
  }

  setMenuPreviewCharacter(character) {
    if (!character) return;
    this.activeCharacter = character;
    while (this.companionGroup.children.length > 0) {
      const child = this.companionGroup.children.pop();
      this.disposeObject(child);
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
      const dist = Math.max(6, Math.min(18, Number(cameraDist) || 10.2));
      this.controls.minDistance = Math.max(4.0, dist * 0.45);
      this.controls.maxDistance = Math.max(16, dist * 2.4);
      if (!this.menuMode) {
        const dir = this.camera.position.clone().sub(this.controls.target);
        if (dir.lengthSq() > 0.01) {
          dir.setLength(dist);
          this.camera.position.copy(this.controls.target).add(dir);
        }
      }
    }
  }

  buildMenuStage(showcaseChar, supportChars = []) {
    this.currentZone = 'menu';
    this.walkTarget = null;
    this.waypointMesh.visible = false;
    this.coins = [];
    this.interactables = [];
    this.animatedProps = [];
    this.menuParticles = [];
    this.portraitMesh = null;

    while (this.worldGroup.children.length > 0) {
      const obj = this.worldGroup.children.pop();
      this.disposeObject(obj);
    }
    while (this.residentsGroup.children.length > 0) {
      const child = this.residentsGroup.children.pop();
      this.disposeObject(child);
    }
    this.residentCompanions = [];

    this.scene.background = new THREE.Color(0x0d091f);
    this.scene.fog = new THREE.FogExp2(0x0d091f, 0.021);
    this.hemiLight.color.set(0xbfb5ff);
    this.hemiLight.groundColor.set(0x281c45);
    this.keyLight.color.set(0xffe6d0);

    // Night ocean reflection plane around sanctuary island
    const sea = new THREE.Mesh(
      new THREE.CircleGeometry(42, 48),
      new THREE.MeshStandardMaterial({ color: 0x101432, roughness: 0.16, metalness: 0.65 })
    );
    sea.rotation.x = -Math.PI / 2;
    sea.position.y = -0.22;
    this.worldGroup.add(sea);

    // Hero Sanctuary Dais offset right so left HUD menu never occludes models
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

    const innerInlay = new THREE.Mesh(new THREE.RingGeometry(2.4, 2.52, 48), goldMat);
    innerInlay.rotation.x = -Math.PI / 2;
    innerInlay.position.y = 0.35;

    daisGroup.add(outerStep, innerDais, goldTrim, innerInlay);

    // Radiant Arch & Double Gyroscopic Elemental Rings at rear of dais
    const archGroup = new THREE.Group();
    archGroup.position.set(0, 0.34, -2.6);
    const archRing = new THREE.Mesh(new THREE.TorusGeometry(2.35, 0.14, 16, 48, Math.PI * 1.2), obsidianMat);
    archRing.rotation.z = -Math.PI * 0.1;
    archRing.position.y = 2.05;
    archRing.castShadow = true;

    const portalDisc = new THREE.Mesh(
      new THREE.CircleGeometry(2.05, 40),
      new THREE.MeshBasicMaterial({ color: 0x8d63e6, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false })
    );
    portalDisc.position.y = 2.05;

    const gyroOuter = new THREE.Mesh(new THREE.TorusGeometry(2.65, 0.045, 10, 48), goldMat);
    gyroOuter.position.y = 2.05;
    const gyroInner = new THREE.Mesh(
      new THREE.TorusGeometry(2.2, 0.04, 10, 44),
      new THREE.MeshStandardMaterial({ color: 0x7be3ff, emissive: 0x4cc9ff, emissiveIntensity: 0.85, roughness: 0.15, metalness: 0.6 })
    );
    gyroInner.position.y = 2.05;
    archGroup.add(archRing, portalDisc, gyroOuter, gyroInner);
    daisGroup.add(archGroup);
    this.animatedProps.push({ mesh: gyroOuter, type: 'spin', speed: 0.42 });
    this.animatedProps.push({ mesh: gyroInner, type: 'spinY', speed: -0.75 });

    // Orbiting Elemental Pillars & Floating Crystals
    const crystalColors = [0xff7eb9, 0x7be3ff, 0xffd46b, 0x8de0ad, 0xc39bff];
    crystalColors.forEach((hex, idx) => {
      const ang = (idx / crystalColors.length) * Math.PI * 2 + 0.4;
      const r = 5.45;
      const cx = Math.cos(ang) * r;
      const cz = Math.sin(ang) * r;
      const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 0.72, 12), obsidianMat);
      plinth.position.set(cx, 0.36, cz);
      plinth.castShadow = true;
      const crystal = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.36, 0),
        new THREE.MeshPhysicalMaterial({ color: hex, emissive: hex, emissiveIntensity: 0.5, roughness: 0.12, metalness: 0.2, clearcoat: 1.0 })
      );
      crystal.scale.set(0.75, 1.45, 0.75);
      crystal.position.set(cx, 1.38, cz);
      daisGroup.add(plinth, crystal);
      this.animatedProps.push({ mesh: crystal, type: 'bobSpin', speed: 1.1 + idx * 0.15, baseY: 1.38 + (idx % 2) * 0.15 });
    });

    // Instanced Sky Starfield Dome
    const starCount = 110;
    const starGeo = new THREE.OctahedronGeometry(0.08, 0);
    const starMat = new THREE.MeshBasicMaterial({ color: 0xf4eeff });
    const stars = new THREE.InstancedMesh(starGeo, starMat, starCount);
    const sDummy = new THREE.Object3D();
    for (let i = 0; i < starCount; i++) {
      const theta = (i * 2.39996) % (Math.PI * 2);
      const dist = 14 + (i % 18);
      const y = 3.5 + ((i * 7) % 14);
      sDummy.position.set(Math.cos(theta) * dist, y, Math.sin(theta) * dist - 4);
      sDummy.scale.setScalar(0.6 + (i % 4) * 0.35);
      sDummy.updateMatrix();
      stars.setMatrixAt(i, sDummy.matrix);
    }
    stars.computeBoundingSphere();
    this.worldGroup.add(stars);
    this.animatedProps.push({ mesh: stars, type: 'spinY', speed: 0.03 });

    // Rising Firefly Lumis Motes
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

    // Position Player + Showcase Companion heroically on the dais
    this.playerGroup.position.set(1.55, 0.34, 0.72);
    this.playerYaw = -0.22;
    this.playerRig.root.rotation.y = -0.22;
    this.playerVelY = 0;
    this.isGrounded = true;

    if (showcaseChar) {
      this.setMenuPreviewCharacter(showcaseChar);
    }

    // Add 2 flanking showcase ElemGirls so the title stage feels alive
    const extras = supportChars.filter(c => !showcaseChar || c.id !== showcaseChar.id).slice(0, 2);
    const flankSpots = [
      [4.55, 0.34, -0.95, -0.55],
      [0.35, 0.34, -1.65, 0.35]
    ];
    extras.forEach((char, i) => {
      const [fx, fy, fz, fyaw] = flankSpots[i];
      const rig = this.createElemGirl3DMesh(char);
      rig.root.position.set(fx, fy, fz);
      rig.root.rotation.y = fyaw;
      this.residentsGroup.add(rig.root);
      this.residentCompanions.push({
        character: char,
        rig,
        homeX: fx,
        homeZ: fz,
        targetX: fx,
        targetZ: fz,
        waitTimer: 99,
        yaw: fyaw
      });
    });

    this.camera.position.set(2.8, 3.2, 8.6);
    this.camera.lookAt(0.7, 1.4, -0.4);
  }

  populateLivingResidents() {
    while (this.residentsGroup.children.length > 0) {
      const child = this.residentsGroup.children.pop();
      this.disposeObject(child);
    }
    this.residentCompanions = [];
    this.interactables = this.interactables.filter(i => !i.isResident);

    const others = this.ownedCharacters.filter(c => c.id !== this.activeCharacter?.id);
    const maxResidents = this.currentZone === 'house' ? 6 : 4;
    const chosen = others.slice(0, maxResidents);

    chosen.forEach((char, idx) => {
      const rig = this.createElemGirl3DMesh(char);
      const angle = (idx / Math.max(1, chosen.length)) * Math.PI * 2;
      const dist = this.currentZone === 'house' ? 5.2 : 8.5;
      const startX = Math.cos(angle) * dist;
      const startZ = Math.sin(angle) * dist;
      rig.root.position.set(startX, 0, startZ);
      this.residentsGroup.add(rig.root);

      const resident = {
        character: char,
        rig,
        homeX: startX,
        homeZ: startZ,
        targetX: startX,
        targetZ: startZ,
        waitTimer: 1 + idx * 0.9,
        yaw: angle
      };
      this.residentCompanions.push(resident);

      // Register clickable/interactable resident NPC
      const hitMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(0.65, 0.65, 1.8, 8),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      hitMesh.position.y = 0.9;
      rig.root.add(hitMesh);
      const propRef = {
        id: `resident-${char.id}`,
        label: `Saludar a ${char.name}`,
        isResident: true,
        group: rig.root,
        hitMesh,
        onInteract: () => {
          rig.actionTimer = 0.85;
          this.spawnBurst(rig.root.position.clone().setY(1.4), new THREE.Color(char.color || '#d7aaff').getHex());
          this.callbacks.onResidentGreet?.(char);
        }
      };
      hitMesh.userData.propRef = propRef;
      this.interactables.push(propRef);
    });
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
      const dx = e.clientX - this.pointerDownPos.x;
      const dy = e.clientY - this.pointerDownPos.y;
      if (Math.hypot(dx, dy) > 8) return;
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
        ...this.coins.filter(c => c.active).map(c => c.hitMesh),
        ...this.interactables.map(i => i.hitMesh)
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

  addCircleCollider(x, z, r) {
    this.colliders.push({ type: 'circle', x, z, r });
  }

  addBoxCollider(x, z, hw, hd) {
    this.colliders.push({ type: 'box', x, z, hw, hd });
  }

  resolveCollisions(pos, actorRadius = 0.45) {
    const b = this.zoneBounds;
    pos.x = THREE.MathUtils.clamp(pos.x, -b, b);
    pos.z = THREE.MathUtils.clamp(pos.z, -b, b);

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
          if (penX < penZ) {
            pos.x += dx >= 0 ? penX : -penX;
          } else {
            pos.z += dz >= 0 ? penZ : -penZ;
          }
        }
      }
    }
    pos.x = THREE.MathUtils.clamp(pos.x, -b, b);
    pos.z = THREE.MathUtils.clamp(pos.z, -b, b);
  }

  groundHeightAt(x, z) {
    if (this.currentZone === 'menu') return 0.34;
    if (this.currentZone === 'cafe') {
      if (x > 9.45 && Math.abs(z) < 11.1) return 0.24;
      return 0;
    }
    if (this.currentZone === 'park') {
      if ((Math.abs(x - 8.5) < 1.85 || Math.abs(x + 8.5) < 1.85) && Math.abs(z - 1.8) < 2.35) {
        const t = 1 - Math.abs(z - 1.8) / 2.35;
        return Math.max(0, Math.sin(t * Math.PI * 0.5) * 0.62);
      }
      if (Math.hypot(x, z + 8.5) < 6.4) return 0.06;
      if (Math.hypot(x + 11.5, z - 10.5) < 2.8) return 0.12;
      return 0;
    }
    if (this.currentZone === 'observatory') {
      return 0.02;
    }
    return 0;
  }

  jump() {
    if (!this.isGrounded) return;
    this.isGrounded = false;
    this.playerVelY = this.upgradeStats.jumpVel || 7.8;
    this.spawnBurst(this.playerGroup.position.clone().setY(this.playerGroup.position.y + 0.15), 0xffffff);
    this.callbacks.onJump?.();
    if (this.activeCompanion) {
      this.activeCompanion.rig.actionTimer = 0.55;
    }
  }

  dash() {
    if (this.dashCooldown > 0) return;
    this.dashTimer = 0.22;
    this.dashCooldown = this.upgradeStats.dashCooldown || 1.4;
    this.addCameraShake(0.12);
    this.spawnBurst(this.playerGroup.position.clone().setY(this.playerGroup.position.y + 0.8), 0x8ae3ff);
    this.callbacks.onDash?.();
  }

  interactNearest() {
    const px = this.playerGroup.position.x;
    const pz = this.playerGroup.position.z;
    let best = null;
    let bestDist = 3.6;
    for (const item of this.interactables) {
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
      return;
    }
    // Pet active companion if close
    if (this.activeCompanion) {
      const dc = Math.hypot(this.companionGroup.position.x - px, this.companionGroup.position.z - pz);
      if (dc < 2.5) {
        this.activeCompanion.rig.actionTimer = 0.9;
        this.spawnBurst(this.companionGroup.position.clone().setY(1.4), 0xff86d4);
        this.emitWorldPopup(this.companionGroup.position.clone().setY(1.9), '♡ +Amistad', '#ff9ad5');
        this.callbacks.onCompanionPet?.();
      }
    }
  }

  handleWorldClick(clientX, clientY) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    _rayOrigin.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    _rayOrigin.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(_rayOrigin, this.camera);

    const coinHits = this.raycaster.intersectObjects(
      this.coins.filter(c => c.active).map(c => c.hitMesh),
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
      this.interactables.map(i => i.hitMesh),
      false
    );
    if (propHits.length > 0) {
      const item = propHits[0].object.userData.propRef;
      if (item) {
        const ax = item.approachX ?? item.group.position.x;
        const az = item.approachZ ?? item.group.position.z + 1.4;
        this.walkTarget = new THREE.Vector3(ax, 0, az);
        this.clampTarget(this.walkTarget);
        item.onInteract?.();
        return;
      }
    }

    if (this.raycaster.ray.intersectPlane(_groundPlane, _hitPoint)) {
      const target = _hitPoint.clone();
      this.clampTarget(target);
      this.walkTarget = target;
      this.waypointMesh.position.set(target.x, 0.03, target.z);
      this.waypointMesh.visible = true;
    }
  }

  clampTarget(v) {
    const b = this.zoneBounds;
    v.x = THREE.MathUtils.clamp(v.x, -b, b);
    v.z = THREE.MathUtils.clamp(v.z, -b, b);
  }

  updatePortraitFrame(character) {
    if (!this.portraitMesh || !character) return;
    const src = character.image || `./characters/${character.id}.svg`;
    if (this.portraitTexCache.has(src)) {
      this.portraitMesh.material.map = this.portraitTexCache.get(src);
      this.portraitMesh.material.needsUpdate = true;
      return;
    }
    const loader = new THREE.TextureLoader();
    loader.load(src, (tex) => {
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = this.maxAniso;
      this.portraitTexCache.set(src, tex);
      if (this.portraitMesh) {
        this.portraitMesh.material.map = tex;
        this.portraitMesh.material.needsUpdate = true;
      }
    });
  }

  loadZone(zoneId) {
    this.currentZone = zoneId;
    this.walkTarget = null;
    this.waypointMesh.visible = false;
    this.coins = [];
    this.interactables = [];
    this.animatedProps = [];
    this.ambientMotes = [];
    this.colliders = [];
    this.fireplaceLight = null;
    this.portraitMesh = null;

    while (this.worldGroup.children.length > 0) {
      const obj = this.worldGroup.children.pop();
      this.disposeObject(obj);
    }

    const spawnZ = zoneId === 'park' ? 5.8 : 2.4;
    const gY = this.groundHeightAt(0, spawnZ);
    this.playerGroup.position.set(0, gY, spawnZ);
    this.playerVelY = 0;
    this.isGrounded = true;
    this.companionGroup.position.set(1.5, this.groundHeightAt(1.5, spawnZ + 0.5), spawnZ + 0.5);

    if (zoneId === 'house') this.buildHouseZone();
    else if (zoneId === 'cafe') this.buildCafeZone();
    else if (zoneId === 'park') this.buildParkZone();
    else if (zoneId === 'observatory') this.buildObservatoryZone();

    this.spawnAmbientMotes(zoneId);
    this.spawnCoinsForZone(zoneId);
    this.populateLivingResidents();
    this.refreshStoryMarkers();
    if (this.activeCharacter) this.updatePortraitFrame(this.activeCharacter);
  }

  spawnAmbientMotes(zoneId) {
    const colors = zoneId === 'house'
      ? [0xffd89b, 0xd7aaff]
      : zoneId === 'cafe'
        ? [0x7be3ff, 0xffbe7b]
        : zoneId === 'park'
          ? [0xff9ad5, 0x8de0ad, 0x7be3ff]
          : [0x9be7ff, 0xe8dcff];
    const geo = new THREE.OctahedronGeometry(0.06, 0);
    const count = 24;
    const spread = this.zoneBounds * 0.92;
    for (let i = 0; i < count; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: colors[i % colors.length], transparent: true, opacity: 0.65 });
      const m = new THREE.Mesh(geo, mat);
      const x = (Math.random() * 2 - 1) * spread;
      const z = (Math.random() * 2 - 1) * spread;
      const y = 0.6 + Math.random() * 4.2;
      m.position.set(x, y, z);
      this.worldGroup.add(m);
      this.ambientMotes.push({
        mesh: m,
        baseX: x,
        baseZ: z,
        phase: Math.random() * Math.PI * 2,
        speed: 0.35 + Math.random() * 0.45,
        sway: 0.6 + Math.random() * 0.9
      });
    }
  }

  setStoryObjective(stepOrNull) {
    this.storyObjective = stepOrNull;
    this.refreshStoryMarkers();
  }

  refreshStoryMarkers() {
    while (this.storyGroup.children.length > 0) {
      const child = this.storyGroup.children.pop();
      this.disposeObject(child);
    }
    this.storyAnimated = [];
    this.interactables = this.interactables.filter(i => !i.isStoryBeacon);
    this.storyTargetPos = null;

    const obj = this.storyObjective;
    if (!obj) return;

    if (obj.zone === this.currentZone) {
      if (obj.type === 'beacon' && obj.pos) {
        const [bx, bz] = obj.pos;
        const yOff = this.groundHeightAt(bx, bz);
        const beacon = this.createStoryBeacon3D();
        beacon.position.set(bx, yOff, bz);
        this.storyGroup.add(beacon);

        const hitMesh = new THREE.Mesh(
          new THREE.CylinderGeometry(1.1, 1.1, 3.2, 10),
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
          approachZ: bz + 1.4,
          onInteract: () => {
            this.spawnBurst(beacon.position.clone().setY(1.8), 0xffd46b);
            this.spawnBurst(beacon.position.clone().setY(2.4), 0xff70c8);
            this.callbacks.onStoryBeacon?.(obj.beaconId);
          }
        };
        hitMesh.userData.propRef = propRef;
        this.interactables.push(propRef);
        this.storyTargetPos = { x: bx, z: bz };
      } else if (obj.type === 'interact' && obj.targetId) {
        const target = this.interactables.find(i => i.id === obj.targetId);
        if (target) {
          const marker = this.createQuestMarker3D();
          marker.position.set(target.group.position.x, 4.4, target.group.position.z);
          this.storyGroup.add(marker);
          this.storyTargetPos = {
            x: target.approachX ?? target.group.position.x,
            z: target.approachZ ?? target.group.position.z
          };
        }
      }
    } else if (obj.zone) {
      const portalMap = { house: 'portal-home', cafe: 'portal-cafe', park: 'portal-park', observatory: 'portal-obs' };
      const portalItem = this.interactables.find(i => i.id === portalMap[obj.zone]);
      if (portalItem) {
        const marker = this.createQuestMarker3D(0x7be3ff);
        marker.position.set(portalItem.group.position.x, 3.6, portalItem.group.position.z);
        this.storyGroup.add(marker);
        this.storyTargetPos = {
          x: portalItem.approachX ?? portalItem.group.position.x,
          z: portalItem.approachZ ?? portalItem.group.position.z
        };
      }
    }
  }

  createStoryBeacon3D() {
    const g = new THREE.Group();
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xffd46b, emissive: 0xffa726, emissiveIntensity: 0.55, roughness: 0.2, metalness: 0.85 });
    const crystalMat = new THREE.MeshPhysicalMaterial({ color: 0xff86d4, emissive: 0xff47b3, emissiveIntensity: 0.85, roughness: 0.1, clearcoat: 1.0 });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.15, 0.26, 16), goldMat);
    base.position.y = 0.13;
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.52, 7.5, 16, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xffd46b, transparent: true, opacity: 0.18, side: THREE.DoubleSide, depthWrite: false })
    );
    beam.position.y = 3.9;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.82, 0.05, 10, 28), goldMat);
    ring.position.y = 1.65;
    const spire = new THREE.Mesh(new THREE.OctahedronGeometry(0.46, 0), crystalMat);
    spire.position.y = 1.65;
    spire.scale.set(0.85, 1.45, 0.85);
    this.storyAnimated.push({ mesh: spire, baseY: 1.65, speed: 1.7 });
    this.storyAnimated.push({ mesh: ring, baseY: 1.65, speed: -1.1, isRing: true });
    g.add(base, beam, ring, spire);
    return g;
  }

  createQuestMarker3D(hex = 0xffd46b) {
    const g = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({ color: hex, emissive: hex, emissiveIntensity: 0.85, roughness: 0.18, metalness: 0.6 });
    const diamond = new THREE.Mesh(new THREE.OctahedronGeometry(0.38, 0), mat);
    diamond.scale.set(0.8, 1.35, 0.8);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.035, 8, 24), mat);
    ring.rotation.x = Math.PI / 2;
    g.add(diamond, ring);
    this.storyAnimated.push({ mesh: g, baseY: 4.1, speed: 1.8 });
    return g;
  }

  buildHouseZone() {
    this.zoneBounds = 11.8;
    this.scene.background = new THREE.Color(0x161229);
    this.scene.fog = new THREE.FogExp2(0x161229, 0.015);
    this.hemiLight.color.set(0xd0c4ff);
    this.hemiLight.groundColor.set(0x47332e);
    this.keyLight.color.set(0xffebd4);

    // Spacious 28x28 Wooden Floor
    const floor = new THREE.Mesh(
      new THREE.BoxGeometry(28, 0.4, 28),
      new THREE.MeshStandardMaterial({ map: this.textures.wood, roughness: 0.65, metalness: 0.05 })
    );
    floor.position.y = -0.2;
    floor.receiveShadow = true;
    this.worldGroup.add(floor);

    // Grand Central Lounge Rug + Study Rug
    const rug = new THREE.Mesh(
      new THREE.CylinderGeometry(4.6, 4.65, 0.04, 42),
      new THREE.MeshStandardMaterial({ map: this.textures.rug, roughness: 0.9 })
    );
    rug.position.set(-2.5, 0.02, -1.5);
    rug.receiveShadow = true;
    this.worldGroup.add(rug);

    // Cozy Dollhouse Cutaway Walls + Timber Pillars
    const wallMat = new THREE.MeshStandardMaterial({ color: 0x2a2347, roughness: 0.85 });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0x4b3f78, roughness: 0.5, metalness: 0.22 });
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(28, 7.2, 0.45), wallMat);
    backWall.position.set(0, 3.6, -13.8);
    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.45, 7.2, 28), wallMat);
    leftWall.position.set(-13.8, 3.6, 0);
    const baseBack = new THREE.Mesh(new THREE.BoxGeometry(28, 0.5, 0.55), trimMat);
    baseBack.position.set(0, 0.25, -13.72);
    const baseLeft = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.5, 28), trimMat);
    baseLeft.position.set(-13.72, 0.25, 0);
    this.worldGroup.add(backWall, leftWall, baseBack, baseLeft);

    [-13.5, -4.5, 4.5, 13.5].forEach(px => {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.55, 7.2, 0.55), trimMat);
      col.position.set(px, 3.6, -13.55);
      this.worldGroup.add(col);
    });

    // Twin Starry Windows
    [-8.5, 8.5].forEach(wx => {
      const winGroup = new THREE.Group();
      winGroup.position.set(wx, 3.8, -13.5);
      const winFrame = new THREE.Mesh(new THREE.BoxGeometry(3.4, 3.0, 0.22), new THREE.MeshStandardMaterial({ color: 0xdfd3f8, roughness: 0.4 }));
      const winPane = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 2.6), new THREE.MeshBasicMaterial({ color: 0x7cb0ff }));
      winPane.position.z = 0.13;
      winGroup.add(winFrame, winPane);
      this.worldGroup.add(winGroup);
    });

    // Warm Stone Hearth & Glowing Fireplace (Center-Back)
    const hearth = this.createHearth3D();
    hearth.position.set(-2.5, 0, -12.8);
    this.worldGroup.add(hearth);
    const fireGlow = new THREE.PointLight(0xff8e3c, 1.4, 12, 2);
    fireGlow.position.set(-2.5, 1.2, -11.5);
    this.worldGroup.add(fireGlow);
    this.fireplaceLight = fireGlow;

    // Framed Character Portrait above Hearth / Easel
    const easel = new THREE.Group();
    easel.position.set(-2.5, 4.65, -13.38);
    const frameOuter = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.75, 0.14), new THREE.MeshStandardMaterial({ color: 0xd9b36c, roughness: 0.25, metalness: 0.85 }));
    const portraitPlane = new THREE.Mesh(new THREE.PlaneGeometry(2.08, 2.4), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    portraitPlane.position.z = 0.08;
    this.portraitMesh = portraitPlane;
    easel.add(frameOuter, portraitPlane);
    this.worldGroup.add(easel);

    // Tall Bookshelf + Trophy Display
    const shelf = this.createBookshelf3D();
    shelf.position.set(4.2, 0, -12.7);
    this.worldGroup.add(shelf);

    // Lounge Sofa (Left Wing)
    const sofa = this.createSofa3D();
    sofa.position.set(-8.8, 0, -6.2);
    sofa.rotation.y = Math.PI * 0.25;
    this.worldGroup.add(sofa);
    this.addCircleCollider(-8.8, -6.2, 1.35);
    this.registerInteractable(sofa, 'sofa', 'Descansar en sofá', -7.0, -4.4, () => {
      this.callbacks.onPropInteract?.('rest', 'Descansaron juntas junto a la chimenea', 'sofa');
    });

    // Cozy Elemental Canopy Bed (Left-South Alcove)
    const bed = this.createCozyBed3D();
    bed.position.set(-10.2, 0, 5.5);
    bed.rotation.y = Math.PI * 0.5;
    this.worldGroup.add(bed);
    this.addBoxCollider(-10.2, 5.5, 1.3, 1.6);
    this.registerInteractable(bed, 'bed', 'Siesta reparadora', -7.8, 5.5, () => {
      this.callbacks.onPropInteract?.('rest', '¡Energía al máximo tras descansar en la cama elemental!', 'bed');
    });

    // Snack Table & Kitchenette (North-East)
    const table = this.createSnackTable3D();
    table.position.set(8.2, 0, -7.2);
    this.worldGroup.add(table);
    this.addCircleCollider(8.2, -7.2, 1.05);
    this.registerInteractable(table, 'table', 'Merendar juntas', 6.8, -5.8, () => {
      this.callbacks.onPropInteract?.('feed', 'Compartieron una deliciosa merienda (+10 Lumis)', 'table');
    });

    // Music Synthesizer Corner (Play Bonus)
    const synth = this.createMusicSynth3D();
    synth.position.set(1.5, 0, -8.5);
    this.worldGroup.add(synth);
    this.addBoxCollider(1.5, -8.5, 1.25, 0.75);
    this.registerInteractable(synth, 'synth', 'Tocar melodía', 1.5, -6.6, () => {
      this.callbacks.onPropInteract?.('play', '¡Tocaron una melodía luminosa juntas! (+25 Lumis)', 'synth');
    });

    // Potted Plants around corners
    [[-11.8, -1.5, 0x6bd49c], [-11.5, 10.5, 0x8ae0c2], [11.2, -11.2, 0x6bd49c]].forEach(([px, pz, col]) => {
      const plant = this.createPottedPlant3D(col);
      plant.position.set(px, 0, pz);
      this.worldGroup.add(plant);
      this.addCircleCollider(px, pz, 0.65);
    });

    // Two Home Portals (Café Estelar & Parque Elemental)
    const portalCafe = this.createPortal3D(0x88b4ff);
    portalCafe.position.set(10.6, 0, -1.2);
    portalCafe.rotation.y = -Math.PI * 0.45;
    this.worldGroup.add(portalCafe);
    this.registerInteractable(portalCafe, 'portal-cafe', 'Portal: Café Estelar', 8.8, -1.2, () => {
      this.callbacks.onPortalUse?.('cafe');
    });

    const portalPark = this.createPortal3D(0x62e5b8);
    portalPark.position.set(9.2, 0, 8.2);
    portalPark.rotation.y = -Math.PI * 0.25;
    this.worldGroup.add(portalPark);
    this.registerInteractable(portalPark, 'portal-park', 'Portal: Parque Elemental', 7.6, 7.0, () => {
      this.callbacks.onPortalUse?.('park');
    });
  }

  buildCafeZone() {
    this.zoneBounds = 20;
    this.scene.background = new THREE.Color(0x1a1533);
    this.scene.fog = new THREE.FogExp2(0x1a1533, 0.015);
    this.hemiLight.color.set(0x9fc2ff);
    this.hemiLight.groundColor.set(0x3a2a3f);
    this.keyLight.color.set(0xffd7b0);

    // Vast Cobblestone District Plaza
    const ground = new THREE.Mesh(
      new THREE.CylinderGeometry(60, 60, 0.4, 56),
      new THREE.MeshStandardMaterial({ map: this.textures.stone, roughness: 0.78, metalness: 0.08 })
    );
    ground.position.y = -0.2;
    ground.receiveShadow = true;
    this.worldGroup.add(ground);

    // Grand 2-Story Café Estelar Facade
    const cafeBuilding = this.createCafeBuilding3D();
    cafeBuilding.position.set(-2, 0, -14.2);
    this.worldGroup.add(cafeBuilding);
    this.addBoxCollider(-2, -15.2, 6.2, 2.4);
    this.registerInteractable(cafeBuilding, 'cafe-counter', 'Barra Café Estelar', -2, -10.5, () => {
      this.callbacks.onPropInteract?.('feed', 'Disfrutaron café y pastelería estelar (+25 Lumis)', 'cafe-counter');
    });

    // Waterfront Canal & Wooden Pier along East Edge
    const canal = new THREE.Mesh(
      new THREE.PlaneGeometry(14, 52),
      new THREE.MeshPhysicalMaterial({ color: 0x3ba8db, roughness: 0.12, metalness: 0.1, clearcoat: 1.0, transparent: true, opacity: 0.85 })
    );
    canal.rotation.x = -Math.PI / 2;
    canal.position.set(17.5, 0.02, 0);
    this.worldGroup.add(canal);
    this.addBoxCollider(19.5, 0, 4.6, 26);

    const pier = new THREE.Mesh(
      new THREE.BoxGeometry(5.5, 0.25, 22),
      new THREE.MeshStandardMaterial({ map: this.textures.wood, roughness: 0.7 })
    );
    pier.position.set(12.2, 0.12, 0);
    pier.receiveShadow = true;
    this.worldGroup.add(pier);

    // Street Music Jukebox Kiosk on the Pier (Play interaction)
    const jukebox = this.createMusicSynth3D();
    jukebox.position.set(12.4, 0.24, -4.5);
    jukebox.rotation.y = -Math.PI * 0.5;
    this.worldGroup.add(jukebox);
    this.addCircleCollider(12.4, -4.5, 0.75);
    this.registerInteractable(jukebox, 'jukebox', 'Escenario Musical del Muelle', 10.2, -4.5, () => {
      this.callbacks.onPropInteract?.('play', '¡Bailaron música estelar junto al canal! (+25 Lumis)', 'jukebox');
    });

    // 6 Bistro Sets spread across Terrace
    [[-10.5, -6.5], [-4.5, -5.8], [3.5, -5.8], [-11.5, 2.5], [-3.2, 3.2], [4.5, 3.5]].forEach(([x, z]) => {
      const bistro = this.createBistroSet3D();
      bistro.position.set(x, 0, z);
      this.worldGroup.add(bistro);
      this.addCircleCollider(x, z, 0.85);
    });

    // Warm Iron Streetlamps
    [[-14, -10], [7.5, -10], [-14, 6], [9.5, 8], [9.5, -8]].forEach(([lx, lz]) => {
      const lamp = this.createStreetLamp3D();
      lamp.position.set(lx, 0, lz);
      this.worldGroup.add(lamp);
      this.addCircleCollider(lx, lz, 0.45);
    });

    this.placeTreeRing(23, 28, 0x3f8f7c);

    // 3 Portals: Casa, Parque, Observatorio
    const portalHome = this.createPortal3D(0xd7aaff);
    portalHome.position.set(12.2, 0.24, 9.2);
    portalHome.rotation.y = -Math.PI * 0.45;
    this.worldGroup.add(portalHome);
    this.registerInteractable(portalHome, 'portal-home', 'Portal: Casa Elemental', 10.2, 9.2, () => {
      this.callbacks.onPortalUse?.('house');
    });

    const portalPark = this.createPortal3D(0x62e5b8);
    portalPark.position.set(-14.5, 0, 11.5);
    portalPark.rotation.y = Math.PI * 0.35;
    this.worldGroup.add(portalPark);
    this.registerInteractable(portalPark, 'portal-park', 'Portal: Parque Elemental', -12.5, 10.2, () => {
      this.callbacks.onPortalUse?.('park');
    });

    const portalObs = this.createPortal3D(0x88b4ff);
    portalObs.position.set(-14.5, 0, -11.5);
    portalObs.rotation.y = Math.PI * 0.65;
    this.worldGroup.add(portalObs);
    this.registerInteractable(portalObs, 'portal-obs', 'Portal: Observatorio', -12.5, -10.2, () => {
      this.callbacks.onPortalUse?.('observatory');
    });
  }

  buildParkZone() {
    this.zoneBounds = 22;
    this.scene.background = new THREE.Color(0x13242b);
    this.scene.fog = new THREE.FogExp2(0x13242b, 0.015);
    this.hemiLight.color.set(0xa4e6d8);
    this.hemiLight.groundColor.set(0x214237);
    this.keyLight.color.set(0xfff4d6);

    const meadow = new THREE.Mesh(
      new THREE.CylinderGeometry(65, 65, 0.4, 56),
      new THREE.MeshStandardMaterial({ map: this.textures.meadow, roughness: 0.9 })
    );
    meadow.position.y = -0.2;
    meadow.receiveShadow = true;
    this.worldGroup.add(meadow);

    // Winding Shimmering Elemental Stream (3 collider segments leaving x = ±8.5 bridges open)
    const stream = new THREE.Mesh(
      new THREE.PlaneGeometry(52, 3.6),
      new THREE.MeshPhysicalMaterial({ color: 0x56d8f5, roughness: 0.08, clearcoat: 1.0, transparent: true, opacity: 0.84 })
    );
    stream.rotation.x = -Math.PI / 2;
    stream.position.set(0, 0.025, 1.8);
    this.worldGroup.add(stream);
    this.addBoxCollider(-17.8, 1.8, 7.2, 1.1);
    this.addBoxCollider(0, 1.8, 6.4, 1.1);
    this.addBoxCollider(17.8, 1.8, 7.2, 1.1);

    // Two Wooden Arched Bridges spanning the Stream
    [-8.5, 8.5].forEach(bx => {
      const bridge = this.createWoodBridge3D();
      bridge.position.set(bx, 0, 1.8);
      this.worldGroup.add(bridge);
    });

    // Grand Central Crystal Fountain Plaza (North of Stream)
    const plaza = new THREE.Mesh(
      new THREE.CylinderGeometry(6.4, 6.6, 0.06, 42),
      new THREE.MeshStandardMaterial({ map: this.textures.stone, roughness: 0.72 })
    );
    plaza.position.set(0, 0.03, -8.5);
    plaza.receiveShadow = true;
    this.worldGroup.add(plaza);

    const fountain = this.createFountain3D();
    fountain.position.set(0, 0, -8.5);
    this.worldGroup.add(fountain);
    this.addCircleCollider(0, -8.5, 2.35);
    this.registerInteractable(fountain, 'fountain', 'Fuente Elemental', 0, -5.0, () => {
      this.callbacks.onPropInteract?.('park', 'Pidieron un deseo en la Fuente Elemental (+25 Lumis)', 'fountain');
    });

    // Botanical Gazebo Pavilion (South-West Sanctuary)
    const gazebo = this.createGazebo3D();
    gazebo.position.set(-11.5, 0, 10.5);
    this.worldGroup.add(gazebo);
    this.registerInteractable(gazebo, 'gazebo', 'Descansar en Glorieta', -9.0, 9.5, () => {
      this.callbacks.onPropInteract?.('rest', 'Disfrutaron de la brisa en la glorieta botánica', 'gazebo');
    });

    // 4 Park Benches
    [[-6.8, -6.5, Math.PI * 0.35], [6.8, -6.5, -Math.PI * 0.35], [-14.5, -2.5, Math.PI * 0.5], [14.5, -2.5, -Math.PI * 0.5]].forEach(([x, z, rot]) => {
      const bench = this.createBench3D();
      bench.position.set(x, 0, z);
      bench.rotation.y = rot;
      this.worldGroup.add(bench);
      this.addCircleCollider(x, z, 0.9);
    });

    // Instanced Luminous Flora & Glowing Mushrooms
    this.placeInstancedFlora(48);
    this.placeTreeRing(24.5, 36, 0x4ca87a);

    // 3 Portals: Casa, Café, Observatorio
    const portalHome = this.createPortal3D(0xd7aaff);
    portalHome.position.set(0, 0, 14.5);
    portalHome.rotation.y = Math.PI;
    this.worldGroup.add(portalHome);
    this.registerInteractable(portalHome, 'portal-home', 'Portal: Casa Elemental', 0, 12.2, () => {
      this.callbacks.onPortalUse?.('house');
    });

    const portalCafe = this.createPortal3D(0xffb878);
    portalCafe.position.set(-15.5, 0, -11.5);
    portalCafe.rotation.y = Math.PI * 0.6;
    this.worldGroup.add(portalCafe);
    this.registerInteractable(portalCafe, 'portal-cafe', 'Portal: Café Estelar', -13.5, -10.2, () => {
      this.callbacks.onPortalUse?.('cafe');
    });

    const portalObs = this.createPortal3D(0x88b4ff);
    portalObs.position.set(15.5, 0, -11.5);
    portalObs.rotation.y = -Math.PI * 0.6;
    this.worldGroup.add(portalObs);
    this.registerInteractable(portalObs, 'portal-obs', 'Portal: Observatorio', 13.5, -10.2, () => {
      this.callbacks.onPortalUse?.('observatory');
    });
  }

  buildObservatoryZone() {
    this.zoneBounds = 21;
    this.scene.background = new THREE.Color(0x090818);
    this.scene.fog = new THREE.FogExp2(0x090818, 0.012);
    this.hemiLight.color.set(0x8fa8ff);
    this.hemiLight.groundColor.set(0x231b42);
    this.keyLight.color.set(0xdce6ff);

    // 650 Twinkling Stars
    const starCount = 650;
    const starPos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI * 0.45;
      const r = 46 + Math.random() * 22;
      starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      starPos[i * 3 + 1] = r * Math.cos(phi) + 3;
      starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    this.worldGroup.add(new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xe6dcff, size: 0.34 })));

    // Glowing Aurora Halo Ring Overhead
    const aurora = new THREE.Mesh(
      new THREE.TorusGeometry(28, 0.45, 10, 64),
      new THREE.MeshBasicMaterial({ color: 0x62e5ff, transparent: true, opacity: 0.25 })
    );
    aurora.position.y = 14;
    aurora.rotation.x = Math.PI * 0.46;
    this.animatedProps.push({ type: 'spin', mesh: aurora, speed: 0.08 });
    this.worldGroup.add(aurora);

    // Grand Celestial Marble Citadel Terrace
    const terrace = new THREE.Mesh(
      new THREE.CylinderGeometry(23.5, 25, 0.7, 48),
      new THREE.MeshStandardMaterial({ map: this.textures.marble, roughness: 0.3, metalness: 0.28 })
    );
    terrace.position.y = -0.35;
    terrace.receiveShadow = true;
    this.worldGroup.add(terrace);

    // Inlaid Gold Sundial Rings
    [6.5, 13.5, 19.5].forEach(rad => {
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(rad, rad + 0.16, 48),
        new THREE.MeshStandardMaterial({ color: 0xe6be6a, roughness: 0.25, metalness: 0.85, side: THREE.DoubleSide })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.02;
      this.worldGroup.add(ring);
    });

    // Grand Central Armillary Sphere
    const armillary = this.createArmillary3D();
    armillary.scale.setScalar(1.35);
    armillary.position.set(0, 0, -4.5);
    this.worldGroup.add(armillary);
    this.addCircleCollider(0, -4.5, 1.85);
    this.registerInteractable(armillary, 'armillary', 'Esfera Armilar Central', 0, -0.5, () => {
      this.callbacks.onPropInteract?.('observatory', 'Sintonizaron la Esfera Armilar (+25 Lumis)', 'armillary');
    });

    // Twin Flanking Astronomical Dome Pavilions + Telescopes
    [[-12.5, -5.5, 0.6], [12.5, -5.5, -0.6]].forEach(([dx, dz, rot], idx) => {
      const dome = this.createObservatoryDome3D();
      dome.position.set(dx, 0, dz);
      dome.rotation.y = rot;
      this.worldGroup.add(dome);
      this.addCircleCollider(dx, dz, 2.75);
      const scope = this.createTelescope3D();
      scope.position.set(dx * 0.68, 0, dz + 3.2);
      scope.rotation.y = rot;
      this.worldGroup.add(scope);
      this.addCircleCollider(dx * 0.68, dz + 3.2, 0.85);
      this.registerInteractable(scope, `scope-${idx}`, 'Observar las Estrellas', dx * 0.68, dz + 5.2, () => {
        this.callbacks.onPropInteract?.('observatory', '¡Descubrieron una constelación de Lumina! (+25 Lumis)', `scope-${idx}`);
      });
    });

    // 16 Illuminated Perimeter Pillars + 8 Orbiting Crystal Monoliths
    const pillarGeo = new THREE.CylinderGeometry(0.32, 0.38, 1.8, 12);
    const pillarMat = new THREE.MeshStandardMaterial({ color: 0x3b355c, roughness: 0.4, metalness: 0.35 });
    const orbGeo = new THREE.SphereGeometry(0.22, 12, 12);
    const orbMat = new THREE.MeshStandardMaterial({ color: 0x99d6ff, emissive: 0x55aaff, emissiveIntensity: 0.85, roughness: 0.15 });
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const px = Math.cos(a) * 22.2;
      const pz = Math.sin(a) * 22.2;
      const p = new THREE.Mesh(pillarGeo, pillarMat);
      p.position.set(px, 0.9, pz);
      const o = new THREE.Mesh(orbGeo, orbMat);
      o.position.set(px, 2.02, pz);
      this.worldGroup.add(p, o);
    }

    const monoMat = new THREE.MeshPhysicalMaterial({ color: 0x9be7ff, emissive: 0x3e98ff, emissiveIntensity: 0.55, roughness: 0.12, clearcoat: 1.0 });
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const mono = new THREE.Mesh(new THREE.OctahedronGeometry(0.85, 0), monoMat);
      mono.scale.set(0.65, 1.8, 0.65);
      mono.position.set(Math.cos(a) * 27.5, 3.2 + (i % 2) * 1.4, Math.sin(a) * 27.5);
      this.animatedProps.push({ type: 'bobSpin', mesh: mono, baseY: mono.position.y, speed: 0.7 });
      this.worldGroup.add(mono);
    }

    // 3 Portals: Casa, Café, Parque
    const portalHome = this.createPortal3D(0xd7aaff);
    portalHome.position.set(0, 0, 14.5);
    portalHome.rotation.y = Math.PI;
    this.worldGroup.add(portalHome);
    this.registerInteractable(portalHome, 'portal-home', 'Portal: Casa Elemental', 0, 12.2, () => {
      this.callbacks.onPortalUse?.('house');
    });

    const portalCafe = this.createPortal3D(0xffb878);
    portalCafe.position.set(-13.5, 0, 9.5);
    portalCafe.rotation.y = Math.PI * 0.35;
    this.worldGroup.add(portalCafe);
    this.registerInteractable(portalCafe, 'portal-cafe', 'Portal: Café Estelar', -11.5, 8.2, () => {
      this.callbacks.onPortalUse?.('cafe');
    });

    const portalPark = this.createPortal3D(0x62e5b8);
    portalPark.position.set(13.5, 0, 9.5);
    portalPark.rotation.y = -Math.PI * 0.35;
    this.worldGroup.add(portalPark);
    this.registerInteractable(portalPark, 'portal-park', 'Portal: Parque Elemental', 11.5, 8.2, () => {
      this.callbacks.onPortalUse?.('park');
    });
  }

  // --- Props ---
  createHearth3D() {
    const g = new THREE.Group();
    const stone = new THREE.MeshStandardMaterial({ color: 0x454063, roughness: 0.78 });
    const base = new THREE.Mesh(new THREE.BoxGeometry(3.6, 2.8, 1.2), stone);
    base.position.y = 1.4;
    const mantle = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.28, 1.45), new THREE.MeshStandardMaterial({ color: 0x694836, roughness: 0.45 }));
    mantle.position.y = 2.85;
    const fireHole = new THREE.Mesh(new THREE.BoxGeometry(2.0, 1.4, 0.45), new THREE.MeshBasicMaterial({ color: 0x1a0e1a }));
    fireHole.position.set(0, 0.75, 0.45);
    const ember = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 1), new THREE.MeshStandardMaterial({ color: 0xff9d47, emissive: 0xff5a1f, emissiveIntensity: 1.4 }));
    ember.position.set(0, 0.45, 0.55);
    this.animatedProps.push({ type: 'bobSpin', mesh: ember, baseY: 0.45, speed: 1.8 });
    g.add(base, mantle, fireHole, ember);
    return g;
  }

  createBookshelf3D() {
    const g = new THREE.Group();
    const wood = new THREE.MeshStandardMaterial({ color: 0x5c3c2e, roughness: 0.52 });
    const frame = new THREE.Mesh(new THREE.BoxGeometry(3.2, 4.2, 0.8), wood);
    frame.position.y = 2.1;
    g.add(frame);
    const colors = [0xff7eb3, 0x8ae3ff, 0xffd46b, 0x8de0ad, 0xc39bff];
    for (let row = 0; row < 3; row++) {
      for (let b = 0; b < 6; b++) {
        const book = new THREE.Mesh(
          new THREE.BoxGeometry(0.32, 0.58 + ((b + row) % 2) * 0.14, 0.52),
          new THREE.MeshStandardMaterial({ color: colors[(b + row) % colors.length], roughness: 0.55 })
        );
        book.position.set(-1.0 + b * 0.4, 0.9 + row * 1.15, 0.22);
        g.add(book);
      }
    }
    return g;
  }

  createCozyBed3D() {
    const g = new THREE.Group();
    const wood = new THREE.MeshStandardMaterial({ color: 0x5d3d2f, roughness: 0.5 });
    const frame = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.42, 3.6), wood);
    frame.position.y = 0.21;
    const headboard = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.35, 0.22), wood);
    headboard.position.set(0, 0.72, -1.7);
    const sheet = new THREE.Mesh(new THREE.BoxGeometry(2.36, 0.36, 3.3), new THREE.MeshStandardMaterial({ color: 0xb78aff, roughness: 0.85 }));
    sheet.position.set(0, 0.56, 0.05);
    const pillow = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.24, 0.62), new THREE.MeshStandardMaterial({ color: 0xfbf8ff, roughness: 0.7 }));
    pillow.position.set(0, 0.82, -1.15);
    g.add(frame, headboard, sheet, pillow);
    return g;
  }

  createMusicSynth3D() {
    const g = new THREE.Group();
    const stand = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.95, 0.85), new THREE.MeshStandardMaterial({ color: 0x2a2347, roughness: 0.45, metalness: 0.3 }));
    stand.position.y = 0.48;
    const keys = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.1, 0.42), new THREE.MeshStandardMaterial({ color: 0xf7f5ff, roughness: 0.25 }));
    keys.position.set(0, 0.98, 0.15);
    const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), new THREE.MeshStandardMaterial({ color: 0x7be3ff, emissive: 0x3ba8ff, emissiveIntensity: 0.9 }));
    orb.position.set(0, 1.45, -0.15);
    this.animatedProps.push({ type: 'bobSpin', mesh: orb, baseY: 1.45, speed: 1.6 });
    g.add(stand, keys, orb);
    return g;
  }

  createStreetLamp3D() {
    const g = new THREE.Group();
    const iron = new THREE.MeshStandardMaterial({ color: 0x26213d, roughness: 0.35, metalness: 0.82 });
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 3.8, 10), iron);
    post.position.y = 1.9;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.08, 0.08), iron);
    arm.position.set(0.3, 3.7, 0);
    const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 12), new THREE.MeshStandardMaterial({ color: 0xffe49c, emissive: 0xffb347, emissiveIntensity: 1.2 }));
    lantern.position.set(0.6, 3.5, 0);
    g.add(post, arm, lantern);
    return g;
  }

  createWoodBridge3D() {
    const g = new THREE.Group();
    const wood = new THREE.MeshStandardMaterial({ color: 0x754e38, roughness: 0.62 });
    const deck = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.18, 4.8), wood);
    deck.position.y = 0.16;
    deck.receiveShadow = true;
    g.add(deck);
    [-1.45, 1.45].forEach(rx => {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 4.8), wood);
      rail.position.set(rx, 0.85, 0);
      g.add(rail);
      [-2.1, 0, 2.1].forEach(pz => {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.85, 0.16), wood);
        post.position.set(rx, 0.45, pz);
        g.add(post);
      });
    });
    return g;
  }

  createGazebo3D() {
    const g = new THREE.Group();
    const marble = new THREE.MeshStandardMaterial({ color: 0xded6f5, roughness: 0.45 });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0x62479e, roughness: 0.55 });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.4, 0.25, 8), marble);
    base.position.y = 0.125;
    base.receiveShadow = true;
    const roof = new THREE.Mesh(new THREE.ConeGeometry(3.6, 1.8, 8), roofMat);
    roof.position.y = 4.2;
    g.add(base, roof);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 3.2, 10), marble);
      col.position.set(Math.cos(a) * 2.6, 1.7, Math.sin(a) * 2.6);
      g.add(col);
    }
    const lantern = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), new THREE.MeshStandardMaterial({ color: 0xffe49c, emissive: 0xffbe55, emissiveIntensity: 1.0 }));
    lantern.position.y = 2.9;
    this.animatedProps.push({ type: 'bobSpin', mesh: lantern, baseY: 2.9, speed: 1.0 });
    g.add(lantern);
    return g;
  }

  createObservatoryDome3D() {
    const g = new THREE.Group();
    const baseMat = new THREE.MeshStandardMaterial({ color: 0x2f2952, roughness: 0.5 });
    const domeMat = new THREE.MeshStandardMaterial({ color: 0x4c5fa8, roughness: 0.3, metalness: 0.65 });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.8, 2.6, 20), baseMat);
    base.position.y = 1.3;
    const dome = new THREE.Mesh(new THREE.SphereGeometry(2.6, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.5), domeMat);
    dome.position.y = 2.6;
    const spire = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.9, 10), new THREE.MeshStandardMaterial({ color: 0xe6be6a, metalness: 0.9, roughness: 0.2 }));
    spire.position.y = 5.4;
    g.add(base, dome, spire);
    return g;
  }

  placeInstancedFlora(count) {
    const stemGeo = new THREE.CylinderGeometry(0.06, 0.09, 0.45, 6);
    const stemMat = new THREE.MeshStandardMaterial({ color: 0x7be0b4, roughness: 0.7 });
    const capGeo = new THREE.SphereGeometry(0.28, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.6);
    const capMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0x4d3c88, emissiveIntensity: 0.35, roughness: 0.4 });
    const stems = new THREE.InstancedMesh(stemGeo, stemMat, count);
    const caps = new THREE.InstancedMesh(capGeo, capMat, count);
    const dummy = new THREE.Object3D();
    const col = new THREE.Color();
    const palette = [0xff86c8, 0x7be3ff, 0xffd56b, 0x9bffb8, 0xc39bff];
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2 + (i % 3) * 0.2;
      const rad = 8.5 + (i % 6) * 2.2;
      const px = Math.cos(ang) * rad;
      const pz = Math.sin(ang) * rad;
      const sc = 0.8 + (i % 4) * 0.22;
      dummy.position.set(px, 0.22 * sc, pz);
      dummy.scale.setScalar(sc);
      dummy.updateMatrix();
      stems.setMatrixAt(i, dummy.matrix);
      dummy.position.set(px, 0.48 * sc, pz);
      dummy.updateMatrix();
      caps.setMatrixAt(i, dummy.matrix);
      caps.setColorAt(i, col.setHex(palette[i % palette.length]));
    }
    stems.computeBoundingSphere();
    caps.computeBoundingSphere();
    this.worldGroup.add(stems, caps);
  }

  createSofa3D() {
    const g = new THREE.Group();
    const fabric = new THREE.MeshStandardMaterial({ color: 0x7359a8, roughness: 0.85 });
    const cushionMat = new THREE.MeshStandardMaterial({ color: 0x997cd1, roughness: 0.8 });
    const wood = new THREE.MeshStandardMaterial({ color: 0x452d22, roughness: 0.55 });
    const base = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.36, 1.15), fabric);
    base.position.y = 0.28;
    const back = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.72, 0.28), fabric);
    back.position.set(0, 0.68, -0.43);
    const armL = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.56, 1.15), fabric);
    armL.position.set(-1.16, 0.45, 0);
    const armR = armL.clone();
    armR.position.x = 1.16;
    const c1 = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.18, 0.82), cushionMat);
    c1.position.set(-0.52, 0.52, 0.04);
    const c2 = c1.clone();
    c2.position.x = 0.52;
    [-1.1, 1.1].forEach(lx => [-0.42, 0.42].forEach(lz => {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.03, 0.14, 8), wood);
      leg.position.set(lx, 0.07, lz);
      g.add(leg);
    }));
    g.add(base, back, armL, armR, c1, c2);
    return g;
  }

  createPottedPlant3D(leafHex = 0x6bd49c) {
    const g = new THREE.Group();
    const potPts = [new THREE.Vector2(0, 0), new THREE.Vector2(0.32, 0), new THREE.Vector2(0.42, 0.62), new THREE.Vector2(0.46, 0.68), new THREE.Vector2(0, 0.68)];
    const pot = new THREE.Mesh(new THREE.LatheGeometry(potPts, 16), new THREE.MeshStandardMaterial({ color: 0xd98e73, roughness: 0.55 }));
    const soil = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.05, 14), new THREE.MeshStandardMaterial({ color: 0x3b261d, roughness: 0.95 }));
    soil.position.y = 0.64;
    const leafMat = new THREE.MeshStandardMaterial({ color: leafHex, roughness: 0.55, side: THREE.DoubleSide });
    g.add(pot, soil);
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2;
      const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.72, 6), leafMat);
      leaf.position.set(Math.cos(ang) * 0.2, 0.96 + (i % 2) * 0.15, Math.sin(ang) * 0.2);
      leaf.rotation.z = Math.cos(ang) * 0.45;
      leaf.rotation.x = Math.sin(ang) * 0.45;
      g.add(leaf);
    }
    return g;
  }

  createSnackTable3D() {
    const g = new THREE.Group();
    const wood = new THREE.MeshStandardMaterial({ color: 0x6e4a38, roughness: 0.48 });
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.1, 24), wood);
    top.position.y = 0.78;
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, 0.74, 14), wood);
    stem.position.y = 0.37;
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.54, 0.08, 18), wood);
    base.position.y = 0.04;
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.26, 0.05, 16), new THREE.MeshStandardMaterial({ color: 0xf7f2ff, roughness: 0.2 }));
    plate.position.set(-0.22, 0.85, 0.12);
    const berry = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 12), new THREE.MeshStandardMaterial({ color: 0xff6b9d, roughness: 0.3 }));
    berry.position.set(-0.22, 0.96, 0.12);
    const lamp = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), new THREE.MeshStandardMaterial({ color: 0xffe49c, emissive: 0xffb84d, emissiveIntensity: 0.9 }));
    lamp.position.set(0.32, 1.04, -0.15);
    g.add(top, stem, base, plate, berry, lamp);
    return g;
  }

  createPortal3D(hexColor = 0x88b4ff) {
    const g = new THREE.Group();
    const frameMat = new THREE.MeshStandardMaterial({ color: 0x564887, roughness: 0.28, metalness: 0.75 });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.35, 0.14, 14, 36, Math.PI * 1.15), frameMat);
    ring.position.y = 1.45;
    ring.rotation.z = -Math.PI * 0.075;
    const base = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.7, 0.22, 24), frameMat);
    base.position.y = 0.11;
    const core = new THREE.Mesh(
      new THREE.CircleGeometry(1.18, 32),
      new THREE.MeshBasicMaterial({ color: hexColor, transparent: true, opacity: 0.45, side: THREE.DoubleSide })
    );
    core.position.y = 1.48;
    this.animatedProps.push({ type: 'spin', mesh: core, speed: 0.85 });
    g.add(ring, base, core);
    return g;
  }

  createCafeBuilding3D() {
    const g = new THREE.Group();
    const wall = new THREE.Mesh(new THREE.BoxGeometry(11.4, 5.6, 4.4), new THREE.MeshStandardMaterial({ color: 0x342a57, roughness: 0.75 }));
    wall.position.y = 2.8;
    const counter = new THREE.Mesh(new THREE.BoxGeometry(7.2, 1.1, 1.0), new THREE.MeshStandardMaterial({ color: 0x82553f, roughness: 0.45 }));
    counter.position.set(0, 0.55, 2.7);
    const awning = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.24, 2.4), new THREE.MeshStandardMaterial({ color: 0xd973a5, roughness: 0.55 }));
    awning.position.set(0, 3.25, 2.8);
    awning.rotation.x = 0.24;
    const sign = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.05, 0.2, 24), new THREE.MeshStandardMaterial({ color: 0xffe49c, emissive: 0xffb347, emissiveIntensity: 0.7, metalness: 0.6 }));
    sign.rotation.x = Math.PI / 2;
    sign.position.set(0, 4.65, 2.3);
    g.add(wall, counter, awning, sign);
    return g;
  }

  createBistroSet3D() {
    const g = new THREE.Group();
    const metal = new THREE.MeshStandardMaterial({ color: 0x4b426b, roughness: 0.3, metalness: 0.8 });
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 0.06, 20), new THREE.MeshStandardMaterial({ color: 0xefe7ff, roughness: 0.35 }));
    top.position.y = 0.82;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.82, 10), metal);
    pole.position.y = 0.41;
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 12), new THREE.MeshStandardMaterial({ color: 0xffe9a6, emissive: 0xffc65c, emissiveIntensity: 1.0 }));
    lamp.position.y = 0.98;
    g.add(top, pole, lamp);
    [-1, 1].forEach(side => {
      const seat = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.06, 14), metal);
      seat.position.set(side * 0.95, 0.48, 0);
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.48, 8), metal);
      leg.position.set(side * 0.95, 0.24, 0);
      g.add(seat, leg);
    });
    return g;
  }

  createFountain3D() {
    const g = new THREE.Group();
    const stone = new THREE.MeshStandardMaterial({ color: 0x7c749e, roughness: 0.65 });
    const basinPts = [new THREE.Vector2(0, 0), new THREE.Vector2(2.6, 0), new THREE.Vector2(2.7, 0.65), new THREE.Vector2(2.35, 0.65), new THREE.Vector2(2.25, 0.2), new THREE.Vector2(0, 0.2)];
    const basin = new THREE.Mesh(new THREE.LatheGeometry(basinPts, 28), stone);
    const water = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.3, 0.08, 28), new THREE.MeshPhysicalMaterial({ color: 0x62d2f5, roughness: 0.1, clearcoat: 1.0, transparent: true, opacity: 0.82 }));
    water.position.y = 0.48;
    const spire = new THREE.Mesh(new THREE.OctahedronGeometry(0.78, 0), new THREE.MeshStandardMaterial({ color: 0x8ce8ff, emissive: 0x3cb8ff, emissiveIntensity: 0.65 }));
    spire.position.y = 1.65;
    this.animatedProps.push({ type: 'bobSpin', mesh: spire, baseY: 1.65, speed: 1.1 });
    g.add(basin, water, spire);
    return g;
  }

  createBench3D() {
    const g = new THREE.Group();
    const wood = new THREE.MeshStandardMaterial({ color: 0x7a5138, roughness: 0.6 });
    const iron = new THREE.MeshStandardMaterial({ color: 0x2f2b42, roughness: 0.35, metalness: 0.75 });
    const seat = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.1, 0.65), wood);
    seat.position.y = 0.48;
    const back = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.48, 0.08), wood);
    back.position.set(0, 0.82, -0.28);
    back.rotation.x = -0.15;
    [-0.82, 0.82].forEach(lx => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.48, 0.58), iron);
      leg.position.set(lx, 0.24, 0);
      g.add(leg);
    });
    g.add(seat, back);
    return g;
  }

  createArmillary3D() {
    const g = new THREE.Group();
    const brass = new THREE.MeshPhysicalMaterial({ color: 0xe6be6a, roughness: 0.2, metalness: 0.92, clearcoat: 0.4 });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.4, 0.5, 24), new THREE.MeshStandardMaterial({ color: 0x352e59, roughness: 0.4 }));
    base.position.y = 0.25;
    const ring1 = new THREE.Mesh(new THREE.TorusGeometry(1.3, 0.06, 12, 40), brass);
    ring1.position.y = 2.05;
    const ring2 = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.05, 12, 36), brass);
    ring2.position.y = 2.05;
    ring2.rotation.x = 0.7;
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.38, 1), new THREE.MeshStandardMaterial({ color: 0xa7d7ff, emissive: 0x70b8ff, emissiveIntensity: 0.8 }));
    core.position.y = 2.05;
    this.animatedProps.push({ type: 'spin', mesh: ring1, speed: 0.55 });
    this.animatedProps.push({ type: 'spinY', mesh: ring2, speed: -0.85 });
    this.animatedProps.push({ type: 'bobSpin', mesh: core, baseY: 2.05, speed: 1.4 });
    g.add(base, ring1, ring2, core);
    return g;
  }

  createTelescope3D() {
    const g = new THREE.Group();
    const brass = new THREE.MeshStandardMaterial({ color: 0xd9b15f, roughness: 0.25, metalness: 0.88 });
    const dark = new THREE.MeshStandardMaterial({ color: 0x26213d, roughness: 0.45 });
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.04, 1.35, 8), dark);
      leg.position.set(Math.cos(a) * 0.35, 0.65, Math.sin(a) * 0.35);
      leg.rotation.z = Math.cos(a) * 0.32;
      leg.rotation.x = -Math.sin(a) * 0.32;
      g.add(leg);
    }
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.09, 1.45, 16), brass);
    tube.position.set(0, 1.42, 0);
    tube.rotation.x = Math.PI * 0.32;
    g.add(tube);
    return g;
  }

  placeTreeRing(radius, count, foliageHex) {
    const trunkGeo = new THREE.CylinderGeometry(0.18, 0.28, 1.6, 8);
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x4d342a, roughness: 0.85 });
    const crownGeo = new THREE.ConeGeometry(1.15, 2.5, 10);
    const crownMat = new THREE.MeshStandardMaterial({ color: foliageHex, roughness: 0.72 });

    const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, count);
    const crowns = new THREE.InstancedMesh(crownGeo, crownMat, count);
    trunks.castShadow = true;
    crowns.castShadow = true;

    const dummy = new THREE.Object3D();
    const tint = new THREE.Color();
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2 + (i % 2) * 0.12;
      const r = radius + (i % 3) * 1.8;
      const s = 0.85 + ((i * 37) % 35) / 100;
      dummy.position.set(Math.cos(ang) * r, 0.8 * s, Math.sin(ang) * r);
      dummy.scale.set(s, s, s);
      dummy.updateMatrix();
      trunks.setMatrixAt(i, dummy.matrix);
      dummy.position.set(Math.cos(ang) * r, 2.3 * s, Math.sin(ang) * r);
      dummy.updateMatrix();
      crowns.setMatrixAt(i, dummy.matrix);
      tint.set(foliageHex).offsetHSL(((i % 5) - 2) * 0.015, 0, ((i % 3) - 1) * 0.03);
      crowns.setColorAt(i, tint);
    }
    trunks.computeBoundingSphere();
    crowns.computeBoundingSphere();
    this.worldGroup.add(trunks, crowns);
  }

  registerInteractable(group, id, label, approachX, approachZ, onInteract) {
    const hitMesh = new THREE.Mesh(
      new THREE.BoxGeometry(2.8, 2.8, 2.8),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hitMesh.position.y = 1.2;
    group.add(hitMesh);
    const propRef = { id, label, group, hitMesh, approachX, approachZ, onInteract, isResident: false };
    hitMesh.userData.propRef = propRef;
    this.interactables.push(propRef);
  }

  spawnCoinsForZone(zoneId) {
    const spots = zoneId === 'house'
      ? [[-6.5, -2.5], [5.2, -3.6], [0, -5.5], [-8.5, 4.5], [8.5, 3.8], [-3.2, 7.2], [4.5, 8.2], [-9.2, -9.2], [2.8, 3.4], [9.8, -8.5], [-1.5, -10.2]]
      : zoneId === 'cafe'
        ? [[-10.5, -9.5], [8.5, -9.5], [-12.5, 0], [12.4, 2.5], [12.4, -8.5], [-7.2, 8.2], [6.5, 8.2], [0, -7.2], [0, 12.2], [-15.5, 6.2], [7.2, -2.5], [-4.5, 13.5], [12.4, 6.2]]
        : zoneId === 'park'
          ? [[-8.5, 1.8], [8.5, 1.8], [0, -3.5], [-11.5, -8.2], [11.5, -8.2], [-14.2, 6.5], [14.2, 6.5], [-5.2, 11.5], [5.2, 11.5], [0, -14.8], [-15.5, -2.5], [15.5, -2.5], [-9.5, 15.2], [9.5, 15.2]]
          : [[-9.5, -9.5], [9.5, -9.5], [0, -12.5], [-14.5, 0], [14.5, 0], [-10.5, 8.5], [10.5, 8.5], [0, 7.5], [-5.5, -4.5], [5.5, -4.5], [-16.5, -8.5], [16.5, -8.5], [0, 17.5], [6.5, 14.5]];

    spots.forEach(([x, z], idx) => {
      const isRare = idx >= spots.length - 3;
      const coinGroup = new THREE.Group();
      coinGroup.position.set(x, 0.85, z);

      const coinMat = new THREE.MeshPhysicalMaterial({
        color: isRare ? 0x82e8ff : 0xffd56b,
        emissive: isRare ? 0x3ba8ff : 0xffa726,
        emissiveIntensity: 0.45,
        roughness: 0.18,
        metalness: 0.9,
        clearcoat: 0.8
      });
      const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.1, 20), coinMat);
      disc.rotation.x = Math.PI / 2;
      disc.castShadow = true;

      const hitMesh = new THREE.Mesh(new THREE.SphereGeometry(0.55, 8, 8), new THREE.MeshBasicMaterial({ visible: false }));
      coinGroup.add(disc, hitMesh);
      this.worldGroup.add(coinGroup);

      const coinRef = { group: coinGroup, hitMesh, isRare, active: true, respawnTimer: 0, phase: idx * 1.1 };
      hitMesh.userData.coinRef = coinRef;
      this.coins.push(coinRef);
    });
  }

  collectCoin(coin) {
    if (!coin.active) return;
    coin.active = false;
    coin.group.visible = false;
    coin.respawnTimer = 11;
    this.spawnBurst(coin.group.position, coin.isRare ? 0x82e8ff : 0xffd56b);
    if (this.activeCompanion) {
      this.activeCompanion.rig.actionTimer = 0.55;
    }
    this.callbacks.onCoinCollect?.(coin.isRare, coin.group.position.clone());
  }

  spawnBurst(origin, hexColor) {
    const mat = new THREE.MeshBasicMaterial({ color: hexColor });
    const geo = new THREE.OctahedronGeometry(0.085, 0);
    for (let i = 0; i < 8; i++) {
      const m = new THREE.Mesh(geo, mat);
      m.position.copy(origin);
      this.worldGroup.add(m);
      const a = (i / 8) * Math.PI * 2;
      this.particles.push({ mesh: m, vx: Math.cos(a) * 2.2, vy: 2.4 + Math.random() * 1.5, vz: Math.sin(a) * 2.2, life: 0.6 });
    }
  }

  triggerAction() {
    if (this.activeCompanion) {
      this.activeCompanion.rig.actionTimer = 0.9;
      const col = this.activeCharacter?.color || '#d7aaff';
      this.spawnBurst(this.companionGroup.position.clone().setY(1.3), new THREE.Color(col).getHex());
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
      if (rig.headGroup) rig.headGroup.rotation.z = THREE.MathUtils.damp(rig.headGroup.rotation.z, 0, 8, dt);
    } else {
      rig.body.position.y = Math.sin(elapsed * 2.5) * 0.035;
      rig.leftArm.rotation.x = THREE.MathUtils.damp(rig.leftArm.rotation.x, 0, 8, dt);
      rig.rightArm.rotation.x = THREE.MathUtils.damp(rig.rightArm.rotation.x, 0, 8, dt);
      rig.leftLeg.rotation.x = THREE.MathUtils.damp(rig.leftLeg.rotation.x, 0, 8, dt);
      rig.rightLeg.rotation.x = THREE.MathUtils.damp(rig.rightLeg.rotation.x, 0, 8, dt);
      if (rig.scarfTail) rig.scarfTail.rotation.x = 0.25 + Math.sin(elapsed * 2.2) * 0.08;
      if (rig.backBow) rig.backBow.rotation.x = Math.sin(elapsed * 2.2) * 0.06;
      if (rig.headGroup) rig.headGroup.rotation.z = Math.sin(elapsed * 1.4) * 0.05;
    }

    if (rig.actionTimer > 0) {
      rig.actionTimer -= dt;
      const p = Math.max(0, rig.actionTimer / 0.9);
      rig.body.position.y += Math.sin(p * Math.PI) * 0.45;
      rig.body.rotation.y = p * Math.PI * 2;
    } else {
      rig.body.rotation.y = THREE.MathUtils.damp(rig.body.rotation.y, 0, 8, dt);
    }

    // Animated signature wings, tails, orbiting rings, halos & gems
    if (rig.leftWing && rig.rightWing) {
      const flap = Math.sin(elapsed * (isMoving ? 10 : 4.2)) * 0.22;
      rig.leftWing.rotation.y = 0.28 + flap;
      rig.rightWing.rotation.y = -0.28 - flap;
    }
    if (rig.tail) {
      rig.tail.rotation.y = Math.sin(elapsed * (isMoving ? 9 : 3.5)) * 0.35;
    }
    if (rig.orbitGroup) {
      rig.orbitGroup.rotation.y = elapsed * 1.1;
    }
    if (rig.auraRing) {
      const pulse = 1 + Math.sin(elapsed * 2.6) * 0.06;
      rig.auraRing.scale.setScalar(pulse);
    }
    if (rig.halo) rig.halo.rotation.z = elapsed * 0.9;
    if (rig.gem) {
      rig.gem.position.y = 1.48 + Math.sin(elapsed * 3) * 0.08;
      rig.gem.rotation.y = elapsed * 1.6;
    }
  }

  update(dt, elapsed) {
    if (this.menuMode) {
      // Animated 3D Title Showcase Loop
      this.animateCharacterRig(this.playerRig, false, 1.0, dt, elapsed);
      if (this.activeCompanion) {
        this.menuCheerTimer -= dt;
        if (this.menuCheerTimer <= 0) {
          this.activeCompanion.rig.actionTimer = 0.85;
          this.menuCheerTimer = 4.6;
        }
        this.animateCharacterRig(this.activeCompanion.rig, false, 1.0, dt, elapsed + 0.7);
      }
      for (const res of this.residentCompanions) {
        this.animateCharacterRig(res.rig, false, 0.9, dt, elapsed + res.homeX);
      }
      for (const ap of this.animatedProps) {
        if (ap.type === 'spin') ap.mesh.rotation.z += dt * ap.speed;
        else if (ap.type === 'spinY') ap.mesh.rotation.y += dt * ap.speed;
        else if (ap.type === 'bobSpin') {
          ap.mesh.rotation.y += dt * ap.speed;
          ap.mesh.position.y = ap.baseY + Math.sin(elapsed * 2.1 + ap.speed) * 0.18;
        }
      }
      for (const mp of this.menuParticles) {
        mp.angle += dt * mp.speed;
        mp.mesh.position.x = mp.baseX + Math.cos(mp.angle) * mp.radius;
        mp.mesh.position.z = mp.baseZ + Math.sin(mp.angle) * mp.radius;
        mp.mesh.position.y += dt * mp.riseSpeed;
        if (mp.mesh.position.y > 4.8) mp.mesh.position.y = 0.35;
      }
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const pt = this.particles[i];
        pt.life -= dt;
        if (pt.life <= 0) {
          this.worldGroup.remove(pt.mesh);
          this.particles.splice(i, 1);
        } else {
          pt.vy -= 7.5 * dt;
          pt.mesh.position.x += pt.vx * dt;
          pt.mesh.position.y += pt.vy * dt;
          pt.mesh.position.z += pt.vz * dt;
          pt.mesh.scale.setScalar(pt.life / 0.6);
        }
      }
      // Smooth Cinematic Camera Sweep + Subtle Pointer Parallax
      const targetCamX = 2.7 + Math.sin(elapsed * 0.24) * 1.45 + this.pointerNDC.x * 0.95;
      const targetCamY = 3.15 + Math.sin(elapsed * 0.36) * 0.28 - this.pointerNDC.y * 0.45;
      const targetCamZ = 8.4 + Math.cos(elapsed * 0.2) * 0.55;
      this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, targetCamX, 3.2, dt);
      this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, targetCamY, 3.2, dt);
      this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, targetCamZ, 3.2, dt);
      this.camera.lookAt(0.75, 1.38, -0.45);
      this.accentLight.position.set(
        2.35 + Math.cos(elapsed * 0.8) * 1.8,
        2.8,
        -0.45 + Math.sin(elapsed * 0.8) * 1.8
      );
      return;
    }

    if (this.dashCooldown > 0) this.dashCooldown = Math.max(0, this.dashCooldown - dt);

    // 1. Player Movement (WASD + Sprint + Dash + Jump + Click-to-walk)
    _moveVec.set(0, 0, 0);
    if (this.keys['KeyW'] || this.keys['ArrowUp']) _moveVec.z -= 1;
    if (this.keys['KeyS'] || this.keys['ArrowDown']) _moveVec.z += 1;
    if (this.keys['KeyA'] || this.keys['ArrowLeft']) _moveVec.x -= 1;
    if (this.keys['KeyD'] || this.keys['ArrowRight']) _moveVec.x += 1;

    this.isSprinting = Boolean(this.keys['ShiftLeft'] || this.keys['ShiftRight']);
    const speedMult = this.upgradeStats.speedMult || 1.0;
    const baseSpeed = (this.isSprinting ? 9.0 : 5.5) * speedMult;
    let playerMoving = false;

    if (this.dashTimer > 0) {
      this.dashTimer -= dt;
      const dashSpeed = 16.5 * speedMult;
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
      if (dist > 0.14) {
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

    // Solid obstacle resolution + elevation over bridges & piers
    this.resolveCollisions(this.playerGroup.position, 0.48);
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

    // Footstep sound & Sprint/Dash Particle Trails
    if (playerMoving && this.isGrounded) {
      this.stepAudioTimer -= dt;
      if (this.stepAudioTimer <= 0) {
        this.stepAudioTimer = this.isSprinting || this.dashTimer > 0 ? 0.23 : 0.36;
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
          this.worldGroup.add(m);
          this.particles.push({ mesh: m, vx: (Math.random() - 0.5) * 0.8, vy: 0.9, vz: (Math.random() - 0.5) * 0.8, life: 0.35 });
        }
      }
    }

    // Player rig turning & animation
    let pDiff = this.playerYaw - this.playerRig.root.rotation.y;
    while (pDiff > Math.PI) pDiff -= Math.PI * 2;
    while (pDiff < -Math.PI) pDiff += Math.PI * 2;
    this.playerRig.root.rotation.y += pDiff * Math.min(1, dt * 12);
    this.animateCharacterRig(this.playerRig, playerMoving, this.isSprinting ? 1.45 : 1.0, dt, elapsed);

    // Dynamic Pro-Player FOV sprint effect
    const targetFov = (this.isSprinting && playerMoving) || this.dashTimer > 0 ? 55 : 48;
    if (Math.abs(this.camera.fov - targetFov) > 0.05) {
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, 7, dt);
      this.camera.updateProjectionMatrix();
    }

    // 2. Living Active Companion AI (Follows player smoothly + respects elevation & colliders)
    if (this.activeCompanion) {
      const comp = this.activeCompanion;
      let goalX = this.playerGroup.position.x - Math.sin(this.playerYaw) * 1.4 + Math.cos(this.playerYaw) * 1.0;
      let goalZ = this.playerGroup.position.z - Math.cos(this.playerYaw) * 1.4 - Math.sin(this.playerYaw) * 1.0;

      if (this.idleTime > 2.4) {
        comp.wanderTimer -= dt;
        if (comp.wanderTimer <= 0 || !comp.wanderTarget) {
          const ang = elapsed * 1.3 + Math.random() * Math.PI;
          comp.wanderTarget = {
            x: THREE.MathUtils.clamp(this.playerGroup.position.x + Math.cos(ang) * 2.2, -this.zoneBounds, this.zoneBounds),
            z: THREE.MathUtils.clamp(this.playerGroup.position.z + Math.sin(ang) * 2.2, -this.zoneBounds, this.zoneBounds)
          };
          comp.wanderTimer = 3.2;
        }
        goalX = comp.wanderTarget.x;
        goalZ = comp.wanderTarget.z;
      } else {
        comp.wanderTarget = null;
      }

      const dx = goalX - this.companionGroup.position.x;
      const dz = goalZ - this.companionGroup.position.z;
      const dist = Math.hypot(dx, dz);
      let petMoving = false;
      if (dist > 0.22) {
        const petSpeed = Math.min(8.8, Math.max(3.6, dist * 2.8));
        const step = Math.min(dist, petSpeed * dt);
        this.companionGroup.position.x += (dx / dist) * step;
        this.companionGroup.position.z += (dz / dist) * step;
        comp.yaw = Math.atan2(dx, dz);
        petMoving = true;
      } else {
        comp.yaw = Math.atan2(
          this.playerGroup.position.x - this.companionGroup.position.x,
          this.playerGroup.position.z - this.companionGroup.position.z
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
    }

    // 3. Autonomous Living Resident ElemGirls roaming in the world
    for (const res of this.residentCompanions) {
      const dx = res.targetX - res.rig.root.position.x;
      const dz = res.targetZ - res.rig.root.position.z;
      const dist = Math.hypot(dx, dz);
      let moving = false;
      if (dist > 0.16) {
        const step = Math.min(dist, 1.9 * dt);
        res.rig.root.position.x += (dx / dist) * step;
        res.rig.root.position.z += (dz / dist) * step;
        res.yaw = Math.atan2(dx, dz);
        moving = true;
      } else {
        res.waitTimer -= dt;
        if (res.waitTimer <= 0) {
          const ang = Math.random() * Math.PI * 2;
          const r = 1.5 + Math.random() * 2.2;
          res.targetX = THREE.MathUtils.clamp(res.homeX + Math.cos(ang) * r, -this.zoneBounds, this.zoneBounds);
          res.targetZ = THREE.MathUtils.clamp(res.homeZ + Math.sin(ang) * r, -this.zoneBounds, this.zoneBounds);
          res.waitTimer = 2.5 + Math.random() * 3.5;
        }
      }
      this.resolveCollisions(res.rig.root.position, 0.36);
      res.rig.root.position.y = this.groundHeightAt(res.rig.root.position.x, res.rig.root.position.z);
      let rDiff = res.yaw - res.rig.root.rotation.y;
      while (rDiff > Math.PI) rDiff -= Math.PI * 2;
      while (rDiff < -Math.PI) rDiff += Math.PI * 2;
      res.rig.root.rotation.y += rDiff * Math.min(1, dt * 7);
      this.animateCharacterRig(res.rig, moving, 0.85, dt, elapsed + res.homeX);
    }

    // 4. Camera Follow, Camera Shake & Fireplace Flicker
    if (this.cameraShake > 0) this.cameraShake = Math.max(0, this.cameraShake - dt * 1.4);
    const shakeX = this.cameraShake > 0 ? (Math.random() - 0.5) * this.cameraShake : 0;
    const shakeY = this.cameraShake > 0 ? (Math.random() - 0.5) * this.cameraShake : 0;
    _targetFollow.set(this.playerGroup.position.x + shakeX, 1.15 + this.playerGroup.position.y * 0.45 + shakeY, this.playerGroup.position.z);
    this.controls.target.lerp(_targetFollow, Math.min(1, dt * 7));
    this.controls.update();
    this.accentLight.position.set(this.companionGroup.position.x, this.companionGroup.position.y + 3.0, this.companionGroup.position.z);
    if (this.fireplaceLight) {
      this.fireplaceLight.intensity = 1.25 + Math.sin(elapsed * 10.5) * 0.22 + Math.cos(elapsed * 6.3) * 0.15;
    }

    // 5. Coins Spin & Magnetic Pickup Radius
    const pickupRad = this.upgradeStats.pickupRadius || 1.4;
    for (const coin of this.coins) {
      if (coin.active) {
        coin.group.rotation.y = elapsed * 2.4 + coin.phase;
        const baseY = this.groundHeightAt(coin.group.position.x, coin.group.position.z) + 0.85;
        coin.group.position.y = baseY + Math.sin(elapsed * 3.2 + coin.phase) * 0.12;
        const dPlayer = Math.hypot(coin.group.position.x - this.playerGroup.position.x, coin.group.position.z - this.playerGroup.position.z);
        const dPet = Math.hypot(coin.group.position.x - this.companionGroup.position.x, coin.group.position.z - this.companionGroup.position.z);
        if (dPlayer < pickupRad || dPet < Math.max(1.15, pickupRad * 0.82)) {
          this.collectCoin(coin);
        }
      } else {
        coin.respawnTimer -= dt;
        if (coin.respawnTimer <= 0) {
          coin.active = true;
          coin.group.visible = true;
        }
      }
    }

    // 6. Animated Props, Ambient Motes & Particles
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
      am.mesh.position.y += dt * 0.28;
      am.mesh.rotation.y += dt * 1.4;
      if (am.mesh.position.y > 5.0) am.mesh.position.y = 0.45;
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

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life -= dt;
      if (pt.life <= 0) {
        this.worldGroup.remove(pt.mesh);
        this.particles.splice(i, 1);
      } else {
        pt.vy -= 7.5 * dt;
        pt.mesh.position.x += pt.vx * dt;
        pt.mesh.position.y += pt.vy * dt;
        pt.mesh.position.z += pt.vz * dt;
        pt.mesh.scale.setScalar(pt.life / 0.6);
      }
    }

    // 7. Throttled HUD State Callback (nearest prompt + objective distance + radar + dash)
    this.hudTickTimer += dt;
    if (this.hudTickTimer >= 0.08) {
      this.hudTickTimer = 0;
      const px = this.playerGroup.position.x;
      const pz = this.playerGroup.position.z;
      let nearestLabel = null;
      let nearestDist = 3.6;
      for (const item of this.interactables) {
        const dCenter = Math.hypot(item.group.position.x - px, item.group.position.z - pz);
        const dApproach = item.approachX !== undefined ? Math.hypot(item.approachX - px, item.approachZ - pz) : dCenter;
        const d = Math.min(dCenter, dApproach);
        if (d < nearestDist) {
          nearestDist = d;
          nearestLabel = item.label;
        }
      }
      if (!nearestLabel && this.activeCompanion && this.activeCharacter) {
        const dc = Math.hypot(this.companionGroup.position.x - px, this.companionGroup.position.z - pz);
        if (dc < 2.4) {
          nearestLabel = `Acariciar a ${this.activeCharacter.name}`;
        }
      }
      const storyDist = this.storyTargetPos
        ? Math.round(Math.hypot(this.storyTargetPos.x - px, this.storyTargetPos.z - pz))
        : null;
      const dashMax = this.upgradeStats.dashCooldown || 1.4;
      this.callbacks.onFrameState?.({
        nearestPrompt: nearestLabel,
        dashReady: this.dashCooldown <= 0,
        dashRatio: 1 - this.dashCooldown / dashMax,
        bounds: this.zoneBounds,
        player: { x: px, z: pz, yaw: this.playerYaw },
        companion: { x: this.companionGroup.position.x, z: this.companionGroup.position.z },
        coins: this.coins.filter(c => c.active).map(c => ({ x: c.group.position.x, z: c.group.position.z, rare: c.isRare })),
        residents: this.residentCompanions.map(r => ({ x: r.rig.root.position.x, z: r.rig.root.position.z })),
        storyTarget: this.storyTargetPos,
        storyDistance: storyDist
      });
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
        if (Array.isArray(child.material)) child.material.forEach(m => m.dispose());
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
