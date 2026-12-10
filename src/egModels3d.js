import * as THREE from 'three';

function hashStr(str = 'EG-001') {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function resolveArchetype(c) {
  const g = `${c.group || ''} ${c.species || ''}`.toLowerCase();
  const em = c.emoji || '';
  if (g.includes('tecnolog') || g.includes('abismo') || '🤖👾🎮⚙️💾🔌🎧⚛️🔬💿⚡'.includes(em)) return 'tech';
  if (g.includes('criatura') || g.includes('cielos') || '🐉🦊🧜‍♀️🪽🪶🦌🫧🦁🕸️🐲'.includes(em)) return 'creature';
  if (g.includes('magia') || g.includes('dimensi') || '🪄🔮🔯⚗️🔣💎💠💖'.includes(em)) return 'magic';
  if (g.includes('naturaleza') || g.includes('pradera') || g.includes('costa') || g.includes('jard') || g.includes('cráter') || '🌸🍄🦋🪸❄️🌋💧🌊🍃🌱🌺☁️⛈️🌩️🔥'.includes(em)) return 'nature';
  if (g.includes('cosmos') || g.includes('estrell') || g.includes('santuar') || '🪐🌌✨☀️🌙🛰️♾️🪼🌑🌟⭐🌀'.includes(em)) return 'cosmos';
  return 'art';
}

const RARITY_STYLES = {
  normal: { hueShift: 0, satBoost: 0, emissive: 0.78, accent: null, scale: 1.0 },
  rare: { hueShift: 0.05, satBoost: 0.14, emissive: 1.05, accent: 0xb46aff, scale: 1.03 },
  epic: { hueShift: 0.12, satBoost: 0.22, emissive: 1.35, accent: 0xff4db8, scale: 1.06 },
  legendary: { hueShift: 0.08, satBoost: 0.28, emissive: 1.65, accent: 0xffd46b, scale: 1.1 },
  celestial: { hueShift: 0.18, satBoost: 0.35, emissive: 2.1, accent: 0x00e5ff, scale: 1.15 }
};

export function createElemGirl3DMesh(character, contactShadowTex, isSoftwareGl = false, rarity = 'normal') {
  const c = character || { id: 'EG-001', name: 'Lúmina-7', color: '#b8d8ff', species: 'Cosmos', group: 'Cosmos', emoji: '✨' };
  const seed = hashStr(c.id);
  const archetype = resolveArchetype(c);
  const rStyle = RARITY_STYLES[rarity] || RARITY_STYLES.normal;

  const root = new THREE.Group();
  const rig = {
    root,
    body: new THREE.Group(),
    headGroup: new THREE.Group(),
    orbitGroup: new THREE.Group(),
    actionTimer: 0,
    archetype,
    rarity
  };

  const primary = new THREE.Color(c.color || '#b8d8ff');
  if (rStyle.accent !== null) {
    primary.lerp(new THREE.Color(rStyle.accent), rarity === 'celestial' ? 0.52 : rarity === 'legendary' ? 0.44 : 0.32);
  }
  const outfitCol = primary.clone().offsetHSL(0.03 + rStyle.hueShift, 0.16 + rStyle.satBoost, -0.14);
  const trimCol = primary.clone().offsetHSL(0.12 + rStyle.hueShift, 0.22 + rStyle.satBoost, 0.16);
  const hairHue = (((seed % 360) / 360) + rStyle.hueShift) % 1;
  const hairCol = new THREE.Color().setHSL(hairHue, Math.min(0.95, 0.54 + rStyle.satBoost * 0.5), 0.42);
  const hairTipCol = rStyle.accent !== null
    ? new THREE.Color().setHSL((hairHue + 0.08) % 1, 0.72, 0.65).lerp(new THREE.Color(rStyle.accent), 0.45)
    : new THREE.Color().setHSL((hairHue + 0.08) % 1, 0.65, 0.62);
  const skinCol = new THREE.Color(seed % 7 === 0 ? 0xf2ccb4 : 0xf9ded0);

  // Ground contact shadow + soft elemental aura ring
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.38, 1.38),
    new THREE.MeshBasicMaterial({ map: contactShadowTex, transparent: true, depthWrite: false, opacity: 0.68 })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.02;
  root.add(shadow);

  const auraRing = new THREE.Mesh(
    new THREE.RingGeometry(0.46, rarity === 'celestial' || rarity === 'legendary' ? 0.64 : 0.56, 28),
    new THREE.MeshBasicMaterial({
      color: rStyle.accent !== null ? rStyle.accent : primary,
      transparent: true,
      opacity: rarity === 'normal' ? 0.42 : 0.75,
      side: THREE.DoubleSide
    })
  );
  auraRing.rotation.x = -Math.PI / 2;
  auraRing.position.y = 0.03;
  rig.auraRing = auraRing;
  root.add(auraRing);

  const bodyPivot = rig.body;
  bodyPivot.scale.setScalar(0.92 * rStyle.scale);

  // Materials
  const skinMat = new THREE.MeshStandardMaterial({ color: skinCol, roughness: 0.52, metalness: 0.02 });
  const bootMat = new THREE.MeshStandardMaterial({ color: outfitCol.clone().multiplyScalar(0.5), roughness: 0.35, metalness: 0.25 });
  const sockMat = new THREE.MeshStandardMaterial({ color: 0xf7f3ff, roughness: 0.72 });
  const dressMat = new THREE.MeshStandardMaterial({ color: outfitCol, roughness: 0.58, metalness: 0.1 });
  const trimMat = new THREE.MeshStandardMaterial({ color: trimCol, roughness: 0.32, metalness: 0.45 });
  const glowMat = new THREE.MeshStandardMaterial({
    color: rStyle.accent !== null ? rStyle.accent : primary,
    emissive: rStyle.accent !== null ? rStyle.accent : primary,
    emissiveIntensity: rStyle.emissive,
    roughness: 0.18,
    metalness: 0.75
  });
  const crystalMat = new THREE.MeshPhysicalMaterial({
    color: rStyle.accent !== null ? rStyle.accent : primary,
    emissive: rStyle.accent !== null ? rStyle.accent : primary,
    emissiveIntensity: rStyle.emissive * 0.65,
    roughness: 0.12,
    metalness: 0.1,
    clearcoat: 1.0,
    transparent: true,
    opacity: isSoftwareGl ? 0.72 : 0.88
  });

  // 1. Articulated Legs + Knee Socks + Boots with Cuffs
  const legGeo = new THREE.CapsuleGeometry(0.082, 0.24, 6, 10);
  const bootShaftGeo = new THREE.CylinderGeometry(0.095, 0.105, 0.18, 12);
  const bootToeGeo = new THREE.SphereGeometry(0.11, 12, 10);
  const cuffGeo = new THREE.TorusGeometry(0.098, 0.022, 8, 16);

  const makeLeg = (xSign) => {
    const legGroup = new THREE.Group();
    legGroup.position.set(xSign * 0.15, 0.38, 0);
    const upper = new THREE.Mesh(legGeo, sockMat);
    upper.position.y = -0.06;
    upper.castShadow = true;
    const bootShaft = new THREE.Mesh(bootShaftGeo, bootMat);
    bootShaft.position.y = -0.22;
    bootShaft.castShadow = true;
    const bootToe = new THREE.Mesh(bootToeGeo, bootMat);
    bootToe.scale.set(0.95, 0.65, 1.35);
    bootToe.position.set(0, -0.31, 0.045);
    const cuff = new THREE.Mesh(cuffGeo, trimMat);
    cuff.rotation.x = Math.PI / 2;
    cuff.position.y = -0.14;
    legGroup.add(upper, bootShaft, bootToe, cuff);
    return legGroup;
  };
  rig.leftLeg = makeLeg(-1);
  rig.rightLeg = makeLeg(1);
  bodyPivot.add(rig.leftLeg, rig.rightLeg);

  // 2. Layered Dress / Outfit Silhouette (4 Distinct Styles)
  const outfitStyle = seed % 4;
  let dressPts;
  if (outfitStyle === 0) {
    // Flared ruffled bell dress
    dressPts = [
      new THREE.Vector2(0.0, 0.3),
      new THREE.Vector2(0.45, 0.31),
      new THREE.Vector2(0.39, 0.46),
      new THREE.Vector2(0.24, 0.65),
      new THREE.Vector2(0.22, 0.96),
      new THREE.Vector2(0.0, 0.99)
    ];
  } else if (outfitStyle === 1) {
    // Futuristic pleated idol tunic
    dressPts = [
      new THREE.Vector2(0.0, 0.35),
      new THREE.Vector2(0.36, 0.36),
      new THREE.Vector2(0.31, 0.54),
      new THREE.Vector2(0.19, 0.66),
      new THREE.Vector2(0.23, 0.96),
      new THREE.Vector2(0.0, 0.98)
    ];
  } else if (outfitStyle === 2) {
    // Graceful starlight gown
    dressPts = [
      new THREE.Vector2(0.0, 0.24),
      new THREE.Vector2(0.48, 0.25),
      new THREE.Vector2(0.34, 0.56),
      new THREE.Vector2(0.2, 0.72),
      new THREE.Vector2(0.22, 0.98),
      new THREE.Vector2(0.0, 1.0)
    ];
  } else {
    // Tiered mage/explorer dress
    dressPts = [
      new THREE.Vector2(0.0, 0.32),
      new THREE.Vector2(0.41, 0.34),
      new THREE.Vector2(0.28, 0.52),
      new THREE.Vector2(0.35, 0.56),
      new THREE.Vector2(0.21, 0.72),
      new THREE.Vector2(0.23, 0.97),
      new THREE.Vector2(0.0, 0.99)
    ];
  }
  const dress = new THREE.Mesh(new THREE.LatheGeometry(dressPts, 22), dressMat);
  dress.castShadow = true;
  bodyPivot.add(dress);

  // Waist sash & chest brooch
  const sash = new THREE.Mesh(new THREE.TorusGeometry(0.215, 0.038, 10, 24), trimMat);
  sash.rotation.x = Math.PI / 2;
  sash.position.y = 0.67;
  const brooch = new THREE.Mesh(new THREE.OctahedronGeometry(0.068, 0), glowMat);
  brooch.position.set(0, 0.87, 0.225);
  brooch.scale.set(1, 1.25, 0.55);

  // Collar + Capelet or Ruffle
  const collar = new THREE.Mesh(
    new THREE.TorusGeometry(0.21, 0.042, 10, 24),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.38 })
  );
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 0.97;
  bodyPivot.add(sash, brooch, collar);

  // Back waist ribbon bow
  const bowGroup = new THREE.Group();
  bowGroup.position.set(0, 0.66, -0.24);
  [-1, 1].forEach(side => {
    const loop = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.2, 8), trimMat);
    loop.position.set(side * 0.1, 0.02, -0.03);
    loop.rotation.z = side * 1.15;
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.26, 0.025), trimMat);
    rib.position.set(side * 0.07, -0.14, -0.04);
    rib.rotation.z = side * -0.22;
    rib.rotation.x = 0.25;
    bowGroup.add(loop, rib);
  });
  rig.backBow = bowGroup;
  bodyPivot.add(bowGroup);

  // 3. Articulated Arms with Puff Sleeves & Hands
  const sleeveMat = new THREE.MeshStandardMaterial({ color: trimCol, roughness: 0.52 });
  const makeArm = (xSign) => {
    const armPivot = new THREE.Group();
    armPivot.position.set(xSign * 0.25, 0.94, 0);
    const puff = new THREE.Mesh(new THREE.SphereGeometry(0.105, 12, 10), sleeveMat);
    puff.position.set(xSign * 0.04, -0.04, 0);
    const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.062, 0.22, 6, 10), skinMat);
    forearm.position.set(xSign * 0.07, -0.22, 0);
    forearm.rotation.z = xSign * -0.22;
    forearm.castShadow = true;
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 10), skinMat);
    hand.position.set(xSign * 0.1, -0.36, 0.02);
    armPivot.add(puff, forearm, hand);
    return armPivot;
  };
  rig.leftArm = makeArm(-1);
  rig.rightArm = makeArm(1);
  bodyPivot.add(rig.leftArm, rig.rightArm);

  // 4. Expressive Head + Stylized Iris Eyes + Lashes + Smile + Ears
  const headGroup = rig.headGroup;
  headGroup.position.set(0, 1.32, 0);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.325, 24, 20), skinMat);
  head.scale.set(1.02, 0.96, 0.98);
  head.castShadow = true;
  headGroup.add(head);

  const irisMat = new THREE.MeshStandardMaterial({ color: primary.clone().offsetHSL(0, 0.2, -0.08), roughness: 0.15 });
  const pupilMat = new THREE.MeshBasicMaterial({ color: 0x1a1026 });
  const scleraMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const blushMat = new THREE.MeshBasicMaterial({ color: 0xf48fb1, transparent: true, opacity: 0.52 });
  const lashMat = new THREE.MeshBasicMaterial({ color: 0x261835 });

  [-1, 1].forEach(side => {
    const eyeRoot = new THREE.Group();
    eyeRoot.position.set(side * 0.125, -0.02, 0.285);
    eyeRoot.rotation.y = side * 0.22;

    const sclera = new THREE.Mesh(new THREE.CircleGeometry(0.064, 14), scleraMat);
    sclera.scale.set(0.95, 1.18, 1);

    const iris = new THREE.Mesh(new THREE.CircleGeometry(0.048, 14), irisMat);
    iris.position.z = 0.004;
    iris.scale.set(0.92, 1.15, 1);

    const pupil = new THREE.Mesh(new THREE.CircleGeometry(0.026, 12), pupilMat);
    pupil.position.z = 0.008;

    const sparkBig = new THREE.Mesh(new THREE.CircleGeometry(0.017, 8), scleraMat);
    sparkBig.position.set(-0.016, 0.022, 0.012);
    const sparkSmall = new THREE.Mesh(new THREE.CircleGeometry(0.009, 8), scleraMat);
    sparkSmall.position.set(0.015, -0.016, 0.012);

    const lash = new THREE.Mesh(new THREE.TorusGeometry(0.056, 0.01, 6, 12, Math.PI * 0.85), lashMat);
    lash.position.set(0, 0.022, 0.006);
    lash.rotation.z = 0.22;

    eyeRoot.add(sclera, iris, pupil, sparkBig, sparkSmall, lash);
    headGroup.add(eyeRoot);

    const blush = new THREE.Mesh(new THREE.CircleGeometry(0.048, 10), blushMat);
    blush.position.set(side * 0.195, -0.095, 0.265);
    blush.rotation.y = side * 0.48;
    blush.scale.set(1.25, 0.75, 1);
    headGroup.add(blush);
  });

  // Cute smile curve
  const smile = new THREE.Mesh(new THREE.TorusGeometry(0.032, 0.007, 6, 12, Math.PI * 0.8), lashMat);
  smile.position.set(0, -0.105, 0.305);
  smile.rotation.z = Math.PI + 0.3;
  headGroup.add(smile);

  // 5. Multi-Part Stylized Hair (6 Archetypes + Bangs + Side Locks)
  const hairMat = new THREE.MeshStandardMaterial({ color: hairCol, roughness: 0.38, metalness: 0.14 });
  const hairTipMat = new THREE.MeshStandardMaterial({ color: hairTipCol, roughness: 0.38, metalness: 0.18 });

  const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.352, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.62), hairMat);
  hairCap.rotation.x = -0.2;
  hairCap.castShadow = true;
  headGroup.add(hairCap);

  // Sculpted bangs & side-locks framing the face
  [-1, 0, 1].forEach(bIdx => {
    const bang = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.22, 8), hairMat);
    bang.position.set(bIdx * 0.1, 0.18, 0.31);
    bang.rotation.x = Math.PI + 0.25;
    bang.rotation.z = bIdx * -0.16;
    headGroup.add(bang);
  });
  [-1, 1].forEach(side => {
    const sideLock = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.42, 8), hairTipMat);
    sideLock.position.set(side * 0.29, -0.06, 0.14);
    sideLock.rotation.x = Math.PI - 0.1;
    sideLock.rotation.z = side * 0.12;
    headGroup.add(sideLock);
  });

  const hairStyle = seed % 6;
  if (hairStyle === 0) {
    // Flowing twin-tails with ribbon ties
    [-1, 1].forEach(side => {
      const tie = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 10), trimMat);
      tie.position.set(side * 0.32, 0.16, -0.06);
      const tailTop = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.13, 0.42, 10), hairMat);
      tailTop.position.set(side * 0.4, -0.04, -0.1);
      tailTop.rotation.z = side * -0.3;
      const tailTip = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.34, 10), hairTipMat);
      tailTip.position.set(side * 0.46, -0.38, -0.12);
      tailTip.rotation.x = Math.PI;
      tailTip.rotation.z = side * 0.18;
      headGroup.add(tie, tailTop, tailTip);
    });
  } else if (hairStyle === 1) {
    // Long flowing princess locks
    const backMantle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.44, 0.78, 16, 1, false, Math.PI * 0.58, Math.PI * 0.84),
      hairMat
    );
    backMantle.position.set(0, -0.26, -0.06);
    headGroup.add(backMantle);
  } else if (hairStyle === 2) {
    // Double odango buns + ribbons
    [-1, 1].forEach(side => {
      const bun = new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 14), hairMat);
      bun.position.set(side * 0.28, 0.27, -0.03);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.025, 8, 16), trimMat);
      ring.position.set(side * 0.28, 0.21, -0.03);
      ring.rotation.x = Math.PI / 2;
      headGroup.add(bun, ring);
    });
  } else if (hairStyle === 3) {
    // High energetic ponytail
    const tie = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.024, 8, 16), trimMat);
    tie.position.set(0, 0.22, -0.32);
    tie.rotation.x = 0.6;
    const pony = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.72, 12), hairTipMat);
    pony.position.set(0, -0.04, -0.42);
    pony.rotation.x = Math.PI + 0.38;
    headGroup.add(tie, pony);
  } else if (hairStyle === 4) {
    // Twin spiral drill curls
    [-1, 1].forEach(side => {
      for (let k = 0; k < 4; k++) {
        const seg = new THREE.Mesh(new THREE.SphereGeometry(0.12 - k * 0.018, 12, 10), k > 1 ? hairTipMat : hairMat);
        seg.position.set(side * (0.35 + k * 0.02), 0.1 - k * 0.14, -0.06);
        headGroup.add(seg);
      }
    });
  } else {
    // Sleek starlight bob + twin hairpins
    const bob = new THREE.Mesh(new THREE.SphereGeometry(0.36, 18, 14, 0, Math.PI * 2, Math.PI * 0.35, Math.PI * 0.45), hairTipMat);
    bob.position.set(0, -0.04, -0.06);
    const pin1 = new THREE.Mesh(new THREE.OctahedronGeometry(0.045, 0), glowMat);
    pin1.position.set(-0.24, 0.18, 0.24);
    const pin2 = pin1.clone();
    pin2.position.set(0.24, 0.18, 0.24);
    headGroup.add(bob, pin1, pin2);
  }

  // 6. Archetype-Specific Signature Wings, Ears, Hats & Orbiting Companions
  if (archetype === 'cosmos') {
    // Orbiting miniature planetary ring + star crown
    const planetRing = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.018, 8, 36), glowMat);
    planetRing.rotation.x = Math.PI * 0.42;
    planetRing.rotation.y = 0.25;
    planetRing.position.y = 0.86;
    const moonlet = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 10), trimMat);
    moonlet.position.set(0.56, 0, 0);
    planetRing.add(moonlet);
    rig.orbitGroup.add(planetRing);
    bodyPivot.add(rig.orbitGroup);

    const starCrown = new THREE.Mesh(new THREE.OctahedronGeometry(0.085, 0), glowMat);
    starCrown.position.set(0, 0.42, 0.05);
    starCrown.scale.set(1, 1.3, 0.45);
    headGroup.add(starCrown);
  } else if (archetype === 'tech') {
    // Cyber headset with glowing ear-fins + twin holo-wings
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.025, 8, 24, Math.PI), bootMat);
    band.position.y = 0.08;
    headGroup.add(band);
    [-1, 1].forEach(side => {
      const earPod = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.05, 12), glowMat);
      earPod.rotation.z = Math.PI / 2;
      earPod.position.set(side * 0.35, 0.05, 0);
      const fin = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.22, 4), glowMat);
      fin.position.set(side * 0.36, 0.22, -0.02);
      fin.rotation.z = side * -0.25;
      headGroup.add(earPod, fin);
    });

    const wingGeo = new THREE.BoxGeometry(0.42, 0.16, 0.025);
    const lWing = new THREE.Mesh(wingGeo, crystalMat);
    lWing.position.set(-0.34, 0.96, -0.24);
    lWing.rotation.z = 0.35;
    lWing.rotation.y = 0.32;
    const rWing = new THREE.Mesh(wingGeo, crystalMat);
    rWing.position.set(0.34, 0.96, -0.24);
    rWing.rotation.z = -0.35;
    rWing.rotation.y = -0.32;
    rig.leftWing = lWing;
    rig.rightWing = rWing;
    bodyPivot.add(lWing, rWing);
  } else if (archetype === 'nature') {
    // Iridescent fairy/butterfly wings + floral crown
    const makeWing = (side) => {
      const wg = new THREE.Group();
      wg.position.set(side * 0.14, 0.88, -0.22);
      const upper = new THREE.Mesh(new THREE.CircleGeometry(0.28, 12), crystalMat);
      upper.scale.set(1.35, 0.9, 1);
      upper.position.set(side * 0.28, 0.12, -0.04);
      upper.rotation.y = side * -0.42;
      upper.rotation.z = side * 0.28;
      const lower = new THREE.Mesh(new THREE.CircleGeometry(0.19, 12), crystalMat);
      lower.position.set(side * 0.22, -0.14, -0.04);
      lower.rotation.y = side * -0.42;
      wg.add(upper, lower);
      return wg;
    };
    rig.leftWing = makeWing(-1);
    rig.rightWing = makeWing(1);
    bodyPivot.add(rig.leftWing, rig.rightWing);

    // Floral/crystal crown
    for (let i = 0; i < 5; i++) {
      const ang = -0.9 + i * 0.45;
      const petal = new THREE.Mesh(new THREE.DodecahedronGeometry(0.055, 0), i % 2 === 0 ? glowMat : trimMat);
      petal.position.set(Math.sin(ang) * 0.28, 0.32, Math.cos(ang) * 0.22);
      headGroup.add(petal);
    }
  } else if (archetype === 'creature') {
    // Animal / Draconic ears or horns + fluffy/dragon tail + wings
    [-1, 1].forEach(side => {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.28, 8), hairTipMat);
      ear.position.set(side * 0.21, 0.36, 0.04);
      ear.rotation.z = side * -0.38;
      const inner = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.18, 6), glowMat);
      inner.position.set(side * 0.21, 0.35, 0.065);
      inner.rotation.z = side * -0.38;
      headGroup.add(ear, inner);
    });
    const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.36, 6, 10), hairTipMat);
    tail.position.set(0, 0.45, -0.34);
    tail.rotation.x = 0.85;
    rig.tail = tail;
    bodyPivot.add(tail);

    // Mini feathered/draconic wings
    const wGeo = new THREE.ConeGeometry(0.16, 0.48, 5);
    const lWing = new THREE.Mesh(wGeo, crystalMat);
    lWing.position.set(-0.28, 0.94, -0.24);
    lWing.rotation.z = 1.05;
    const rWing = new THREE.Mesh(wGeo, crystalMat);
    rWing.position.set(0.28, 0.94, -0.24);
    rWing.rotation.z = -1.05;
    rig.leftWing = lWing;
    rig.rightWing = rWing;
    bodyPivot.add(lWing, rWing);
  } else if (archetype === 'magic') {
    // Pointed starlight witch/mage hat + orbiting arcane rune ring
    const hatGroup = new THREE.Group();
    hatGroup.position.set(0, 0.34, -0.02);
    hatGroup.rotation.x = -0.14;
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.48, 0.035, 22), dressMat);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.52, 18), dressMat);
    cone.position.y = 0.26;
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.23, 0.032, 8, 20), glowMat);
    band.rotation.x = Math.PI / 2;
    band.position.y = 0.06;
    hatGroup.add(brim, cone, band);
    headGroup.add(hatGroup);

    const runeRing = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.015, 6, 6), glowMat);
    runeRing.position.set(0, 1.15, -0.35);
    rig.orbitGroup.add(runeRing);
    bodyPivot.add(rig.orbitGroup);
  } else {
    // Art / Concept / Imagination: Artist beret / ribbon halo + floating crystal prism
    const beret = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.1, 18), trimMat);
    beret.position.set(0.1, 0.35, 0.02);
    beret.rotation.z = -0.26;
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.08, 8), bootMat);
    stem.position.set(0.12, 0.41, 0.02);
    headGroup.add(beret, stem);
  }

  // Floating Elemental Halo & Companion Crystal Gem (common signature silhouette across all 250 EGs)
  const halo = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.02, 8, 28), glowMat);
  halo.position.set(0, 1.34, -0.32);
  rig.halo = halo;
  bodyPivot.add(halo);

  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.115, 0), crystalMat);
  gem.position.set(0.52, 1.48, 0.08);
  rig.gem = gem;
  bodyPivot.add(gem);

  // Rarity Tier Visual Evolution Enhancements (Rara -> Épica -> Legendaria -> Celestial)
  if (rarity === 'rare' || rarity === 'epic' || rarity === 'legendary' || rarity === 'celestial') {
    const gem2 = new THREE.Mesh(new THREE.OctahedronGeometry(0.095, 0), crystalMat);
    gem2.position.set(-0.52, 1.48, 0.08);
    bodyPivot.add(gem2);
  }
  if (rarity === 'epic' || rarity === 'legendary' || rarity === 'celestial') {
    const innerRing = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.016, 8, 32), glowMat);
    innerRing.position.set(0, 1.34, -0.34);
    bodyPivot.add(innerRing);
  }
  if (rarity === 'legendary' || rarity === 'celestial') {
    const tiara = new THREE.Mesh(new THREE.OctahedronGeometry(0.08, 0), glowMat);
    tiara.position.set(0, 0.41, 0.14);
    tiara.scale.set(1.2, 1.4, 0.5);
    headGroup.add(tiara);
  }
  if (rarity === 'celestial') {
    [-1, 1].forEach((side) => {
      const cWing = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.68, 6), crystalMat);
      cWing.position.set(side * 0.36, 1.04, -0.26);
      cWing.rotation.z = side * -1.12;
      cWing.rotation.y = side * -0.22;
      bodyPivot.add(cWing);
    });
    const celestialRing = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.02, 8, 36), glowMat);
    celestialRing.rotation.x = Math.PI * 0.45;
    celestialRing.position.y = 1.72;
    rig.orbitGroup.add(celestialRing);
    if (!rig.orbitGroup.parent) bodyPivot.add(rig.orbitGroup);
  }

  bodyPivot.add(headGroup);
  root.add(bodyPivot);
  return rig;
}
