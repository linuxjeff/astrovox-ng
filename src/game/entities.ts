import * as THREE from 'three';
import { ATLAS_COLS, ATLAS_ROWS } from './textures';
import {
  BLOCK_DEFS,
  BlockId,
  BlockIdValue,
  DungeonDefinition,
  EnemyArchetype,
  OrbitalSiteDefinition,
  PlanetConfig,
  ShipVoxel,
} from './types';
import { DungeonLayout } from './world';
import { ALL_FACTIONS, type FactionId } from './factions';
import {
  CropId,
  FARM_ANIMAL_SPECS,
  FarmAnimalData,
  FarmAnimalSpecies,
} from './farming';

/**
 * Composite multi-part 3D Exploration Spaceship (grounded bottom-center pivot).
 * Used for the opening crash-landing intro cutscene.
 */
export interface SpaceshipEntity {
  group: THREE.Group;
  thrusterGlows: THREE.Mesh[];
  beaconLight: THREE.Mesh;
  reentryAura: THREE.Mesh;
}

export function createSpaceshipModel(): SpaceshipEntity {
  const group = new THREE.Group();
  group.name = 'exploration-spaceship';

  const hullMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.38,
    metalness: 0.45,
  });
  const darkMetalMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.52,
    metalness: 0.72,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    roughness: 0.42,
    metalness: 0.2,
  });
  const canopyMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    roughness: 0.08,
    metalness: 0.85,
    emissive: 0x0c4a6e,
    emissiveIntensity: 0.55,
  });
  const glowMat = new THREE.MeshStandardMaterial({
    color: 0x7dd3fc,
    emissive: 0x38bdf8,
    emissiveIntensity: 2.2,
    roughness: 0.15,
    metalness: 0.1,
  });
  const beaconMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xfacc15,
    emissiveIntensity: 2.0,
    roughness: 0.2,
  });

  // 1. Primary fuselage
  const fuselage = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.15, 4.4), hullMat);
  fuselage.position.set(0, 1.1, 0);
  fuselage.castShadow = true;
  fuselage.receiveShadow = true;
  group.add(fuselage);

  // 2. Nose cone
  const nose = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.8, 1.4), hullMat);
  nose.position.set(0, 0.98, -2.7);
  nose.castShadow = true;
  group.add(nose);

  const noseTip = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.5, 0.8), trimMat);
  noseTip.position.set(0, 0.9, -3.65);
  group.add(noseTip);

  // 3. Cockpit canopy
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.65, 1.9), canopyMat);
  canopy.position.set(0, 1.85, -0.75);
  group.add(canopy);

  // 4. Dorsal spine & reactor housing
  const dorsal = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.48, 2.2), darkMetalMat);
  dorsal.position.set(0, 1.82, 1.15);
  group.add(dorsal);

  // 5. Twin swept wings
  const leftWing = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.26, 2.0), hullMat);
  leftWing.position.set(-2.1, 1.0, 0.65);
  leftWing.rotation.z = -0.1;
  leftWing.castShadow = true;
  group.add(leftWing);

  const rightWing = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.26, 2.0), hullMat);
  rightWing.position.set(2.1, 1.0, 0.65);
  rightWing.rotation.z = 0.1;
  rightWing.castShadow = true;
  group.add(rightWing);

  const leftStripe = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.3, 1.95), trimMat);
  leftStripe.position.set(-2.85, 0.93, 0.65);
  group.add(leftStripe);

  const rightStripe = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.3, 1.95), trimMat);
  rightStripe.position.set(2.85, 0.93, 0.65);
  group.add(rightStripe);

  // 6. Twin engine pods & ion thruster cones
  const thrusterGlows: THREE.Mesh[] = [];
  for (const side of [-1, 1]) {
    const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.52, 2.3, 8), darkMetalMat);
    pod.rotation.x = Math.PI / 2;
    pod.position.set(side * 1.35, 1.08, 1.55);
    pod.castShadow = true;
    group.add(pod);

    const glow = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.12, 0.65, 8), glowMat.clone());
    glow.rotation.x = Math.PI / 2;
    glow.position.set(side * 1.35, 1.08, 2.95);
    group.add(glow);
    thrusterGlows.push(glow);
  }

  // 7. Landing skids grounded cleanly at y = 0
  for (const side of [-1, 1]) {
    const skid = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.18, 3.3), darkMetalMat);
    skid.position.set(side * 1.15, 0.09, 0.1);
    group.add(skid);

    for (const zOff of [-0.95, 1.15]) {
      const strut = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.55, 0.18), darkMetalMat);
      strut.position.set(side * 1.1, 0.38, zOff);
      group.add(strut);
    }
  }

  // 8. Top navigation beacon
  const beaconLight = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.26, 0.26), beaconMat);
  beaconLight.position.set(0, 2.18, 1.9);
  group.add(beaconLight);

  // 9. Atmospheric reentry fireball cone (visible only during crash cutscene)
  const reentryMat = new THREE.MeshBasicMaterial({
    color: 0xff6b1a,
    transparent: true,
    opacity: 0.65,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const reentryAura = new THREE.Mesh(new THREE.ConeGeometry(2.6, 5.2, 12, 1, true), reentryMat);
  reentryAura.rotation.x = -Math.PI / 2;
  reentryAura.position.set(0, 1.1, -1.7);
  reentryAura.visible = false;
  group.add(reentryAura);

  return { group, thrusterGlows, beaconLight, reentryAura };
}

/**
 * Composite Crashed Escape Pod / Wreckage resting in the impact crater.
 * Emits faint embers & emergency life-support beacon while the player builds their new ship.
 */
export interface WreckageEntity {
  group: THREE.Group;
  emberCore: THREE.Mesh;
  emergencyBeacon: THREE.Mesh;
}

export function createWreckageModel(): WreckageEntity {
  const group = new THREE.Group();
  group.name = 'crashed-wreckage';

  const charredHull = new THREE.MeshStandardMaterial({
    color: 0x475569,
    roughness: 0.82,
    metalness: 0.35,
  });
  const scorchedMetal = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.9,
    metalness: 0.6,
  });
  const hazardStripe = new THREE.MeshStandardMaterial({
    color: 0xd97706,
    roughness: 0.65,
    metalness: 0.2,
  });
  const brokenGlass = new THREE.MeshStandardMaterial({
    color: 0x0c4a6e,
    roughness: 0.25,
    metalness: 0.8,
  });
  const emberMat = new THREE.MeshStandardMaterial({
    color: 0xf97316,
    emissive: 0xea580c,
    emissiveIntensity: 2.4,
    roughness: 0.3,
  });
  const o2BeaconMat = new THREE.MeshStandardMaterial({
    color: 0x34d399,
    emissive: 0x10b981,
    emissiveIntensity: 2.0,
    roughness: 0.2,
  });

  // Main tilted crashed hull buried nose-down into crater
  const mainBody = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.2, 3.4), charredHull);
  mainBody.position.set(0, 0.72, 0);
  mainBody.rotation.set(0.32, 0.15, -0.26);
  mainBody.castShadow = true;
  mainBody.receiveShadow = true;
  group.add(mainBody);

  // Cracked canopy frame
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.55, 1.4), brokenGlass);
  canopy.position.set(-0.1, 1.38, -0.45);
  canopy.rotation.set(0.32, 0.15, -0.26);
  group.add(canopy);

  // Snapped wing resting on ground beside wreckage
  const snappedWing = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.24, 1.6), charredHull);
  snappedWing.position.set(2.35, 0.16, 0.65);
  snappedWing.rotation.set(0.08, -0.5, 0.14);
  snappedWing.castShadow = true;
  group.add(snappedWing);

  const wingAccent = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.28, 1.56), hazardStripe);
  wingAccent.position.set(3.0, 0.18, 0.92);
  wingAccent.rotation.set(0.08, -0.5, 0.14);
  group.add(wingAccent);

  // Broken engine housing
  const deadEngine = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.48, 1.8, 8), scorchedMetal);
  deadEngine.rotation.set(Math.PI / 2 + 0.3, 0.2, -0.2);
  deadEngine.position.set(-1.1, 0.95, 1.25);
  group.add(deadEngine);

  // Glowing breached reactor ember
  const emberCore = new THREE.Mesh(new THREE.DodecahedronGeometry(0.36, 0), emberMat);
  emberCore.position.set(-0.65, 0.75, 1.45);
  group.add(emberCore);

  // Intact emergency O2 reserve module on back of pod
  const o2Box = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.75, 0.65), scorchedMetal);
  o2Box.position.set(0.95, 0.42, -1.15);
  group.add(o2Box);

  const emergencyBeacon = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.3, 0.3), o2BeaconMat);
  emergencyBeacon.position.set(0.95, 0.92, -1.15);
  group.add(emergencyBeacon);

  return { group, emberCore, emergencyBeacon };
}

/**
 * Composite multi-part 3D Co-op Astronaut Avatar (bottom-center grounded pivot at feet).
 */
export interface AstronautEntity {
  group: THREE.Group;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
  leftArm: THREE.Mesh;
  rightArm: THREE.Mesh;
  jetFlame: THREE.Mesh;
  targetPos: THREE.Vector3;
  targetYaw: number;
  jetpackActive: boolean;
  inShip: boolean;
  walkPhase: number;
}

function createNameTagSprite(name: string, accentHex: string): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = 'rgba(6, 10, 22, 0.82)';
  ctx.fillRect(10, 12, 236, 40);
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 3;
  ctx.strokeRect(10, 12, 236, 40);
  ctx.font = 'bold 24px "Plus Jakarta Sans", sans-serif';
  ctx.fillStyle = '#f8fafc';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(name.slice(0, 16), 128, 33);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(1.6, 0.4, 1);
  sprite.position.set(0, 2.25, 0);
  return sprite;
}

export function createAstronautModel(name: string, suitColorHex: string): AstronautEntity {
  const group = new THREE.Group();

  const suitMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.58,
    metalness: 0.15,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(suitColorHex),
    roughness: 0.4,
    metalness: 0.35,
  });
  const visorMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    roughness: 0.12,
    metalness: 0.92,
    emissive: 0x78350f,
    emissiveIntensity: 0.3,
  });
  const packMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.65,
    metalness: 0.45,
  });
  const flameMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.85,
  });

  // Legs (pivot around hip y=0.65)
  const legGeo = new THREE.BoxGeometry(0.24, 0.65, 0.26);
  legGeo.translate(0, -0.325, 0);
  const leftLeg = new THREE.Mesh(legGeo, suitMat);
  leftLeg.position.set(-0.15, 0.65, 0);
  leftLeg.castShadow = true;
  group.add(leftLeg);

  const rightLeg = new THREE.Mesh(legGeo, suitMat);
  rightLeg.position.set(0.15, 0.65, 0);
  rightLeg.castShadow = true;
  group.add(rightLeg);

  // Torso
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.68, 0.34), suitMat);
  torso.position.set(0, 1.0, 0);
  torso.castShadow = true;
  group.add(torso);

  // Chest stripe
  const chestStripe = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.18, 0.36), accentMat);
  chestStripe.position.set(0, 1.08, 0);
  group.add(chestStripe);

  // Life-support Jetpack backpack
  const backpack = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.56, 0.24), packMat);
  backpack.position.set(0, 1.04, 0.28);
  group.add(backpack);

  const jetFlame = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.55, 6), flameMat);
  jetFlame.rotation.x = Math.PI;
  jetFlame.position.set(0, 0.55, 0.28);
  jetFlame.visible = false;
  group.add(jetFlame);

  // Helmet & reflective gold visor
  const helmet = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.46, 0.48), suitMat);
  helmet.position.set(0, 1.58, 0);
  helmet.castShadow = true;
  group.add(helmet);

  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.24, 0.08), visorMat);
  visor.position.set(0, 1.58, -0.24);
  group.add(visor);

  // Arms
  const armGeo = new THREE.BoxGeometry(0.2, 0.58, 0.22);
  armGeo.translate(0, -0.25, 0);
  const leftArm = new THREE.Mesh(armGeo, accentMat);
  leftArm.position.set(-0.4, 1.28, 0);
  group.add(leftArm);

  const rightArm = new THREE.Mesh(armGeo, accentMat);
  rightArm.position.set(0.4, 1.28, 0);
  group.add(rightArm);

  // Floating nameplate
  group.add(createNameTagSprite(name, suitColorHex));

  return {
    group,
    leftLeg,
    rightLeg,
    leftArm,
    rightArm,
    jetFlame,
    targetPos: new THREE.Vector3(),
    targetYaw: 0,
    jetpackActive: false,
    inShip: false,
    walkPhase: 0,
  };
}

/**
 * Composite Faction Unit (4 Human Factions start NEUTRAL; Space Pirates are ALWAYS HOSTILE)
 */
export interface SentinelDrone {
  id: number;
  archetype: EnemyArchetype;
  factionId: FactionId;
  displayName: string;
  grounded: boolean;
  hitRadius: number;
  damage: number;
  creditsReward: number;
  angelitaMin: number;
  angelitaMax: number;
  group: THREE.Group;
  ring: THREE.Mesh;
  eye: THREE.Mesh;
  eyeMat: THREE.MeshStandardMaterial;
  leftLeg?: THREE.Mesh;
  rightLeg?: THREE.Mesh;
  walkPhase: number;
  hp: number;
  maxHp: number;
  hitFlash: number;
  windup: number; // 0..1 telegraph before energy pulse
  cooldown: number;
  orbitAngle: number;
  facingYaw: number;
  hasVisualOnPlayer: boolean;
  lastSeenPlayerPos: THREE.Vector3 | null;
  investigateTimer: number;
  provoked: boolean;
  patrolCenter: THREE.Vector3;
  dungeonId?: string;
  dungeonFloorY?: number;
  orbitalSiteId?: string;
}

export function createDroneModel(
  id: number,
  archetype: EnemyArchetype = 'zirax_drone',
  factionId: FactionId = 'federacao',
): SentinelDrone {
  const group = new THREE.Group();
  const faction = ALL_FACTIONS[factionId] ?? ALL_FACTIONS.federacao;
  const isPirate = factionId === 'piratas';

  const armorDark = new THREE.MeshStandardMaterial({
    color: faction.bodyHex,
    roughness: 0.42,
    metalness: 0.72,
  });
  const armorCrimson = new THREE.MeshStandardMaterial({
    color: faction.accentHex,
    roughness: 0.36,
    metalness: 0.58,
  });
  const gunmetal = new THREE.MeshStandardMaterial({
    color: isPirate ? 0x3f3f46 : 0x64748b,
    roughness: 0.3,
    metalness: 0.85,
  });
  // Pirates glow crimson immediately; human factions start with their faction visor color
  const eyeMat = new THREE.MeshStandardMaterial({
    color: faction.visorHex,
    emissive: isPirate ? 0xdc2626 : faction.accentHex,
    emissiveIntensity: isPirate ? 2.1 : 1.5,
    roughness: 0.15,
  });

  let ring: THREE.Mesh;
  let eye: THREE.Mesh;
  let leftLeg: THREE.Mesh | undefined;
  let rightLeg: THREE.Mesh | undefined;
  let displayName = isPirate ? 'Drone Pirata' : `Drone Vigia (${faction.code})`;
  let grounded = false;
  let hitRadius = 1.05;
  let maxHp = 4;
  let damage = 11;
  let creditsReward = 38;
  let angelitaMin = 2;
  let angelitaMax = 3;

  if (archetype === 'zirax_trooper') {
    displayName = isPirate ? 'Saqueador Pirata' : `Soldado ${faction.shortName}`;
    grounded = true;
    hitRadius = 1.0;
    maxHp = 4;
    damage = 12;
    creditsReward = 44;
    angelitaMin = 2;
    angelitaMax = 4;

    // Articulated armored legs (grounded pivot at y = 0)
    const legGeo = new THREE.BoxGeometry(0.24, 0.78, 0.28);
    legGeo.translate(0, -0.39, 0);
    leftLeg = new THREE.Mesh(legGeo, armorDark);
    leftLeg.position.set(-0.17, 0.78, 0);
    leftLeg.castShadow = true;
    group.add(leftLeg);

    rightLeg = new THREE.Mesh(legGeo, armorDark);
    rightLeg.position.set(0.17, 0.78, 0);
    rightLeg.castShadow = true;
    group.add(rightLeg);

    // Crimson chestplate & exo-torso
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.74, 0.4), armorDark);
    torso.position.set(0, 1.15, 0);
    torso.castShadow = true;
    group.add(torso);

    const chestPlate = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.42, 0.44), armorCrimson);
    chestPlate.position.set(0, 1.24, 0);
    group.add(chestPlate);

    // Shoulder pauldrons
    for (const side of [-0.46, 0.46]) {
      const pauldron = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.28, 0.36), armorCrimson);
      pauldron.position.set(side, 1.42, 0);
      group.add(pauldron);
    }

    // Zirax elongated tactical helmet & glowing visor
    const helmet = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.46, 0.48), armorDark);
    helmet.position.set(0, 1.76, -0.02);
    helmet.castShadow = true;
    group.add(helmet);

    const crest = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.16, 0.44), armorCrimson);
    crest.position.set(0, 2.02, 0.02);
    group.add(crest);

    eye = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.12, 0.1), eyeMat);
    eye.position.set(0, 1.76, -0.25);
    group.add(eye);

    // Plasma rifle held forward
    const rifle = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.18, 0.92), gunmetal);
    rifle.position.set(0.34, 1.12, -0.45);
    group.add(rifle);

    // Subtle scanner halo on backpack (reused as ring animatable part)
    ring = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.035, 6, 12), gunmetal);
    ring.position.set(0, 1.28, 0.26);
    group.add(ring);
  } else if (archetype === 'zirax_mech') {
    displayName = isPirate ? 'Mecha Pirata' : `Mecha ${faction.shortName}`;
    grounded = true;
    hitRadius = 1.5;
    maxHp = 10;
    damage = 18;
    creditsReward = 82;
    angelitaMin = 4;
    angelitaMax = 6;

    // Towering articulated mech legs
    const legGeo = new THREE.BoxGeometry(0.46, 1.35, 0.54);
    legGeo.translate(0, -0.68, 0);
    leftLeg = new THREE.Mesh(legGeo, armorDark);
    leftLeg.position.set(-0.56, 1.35, 0);
    leftLeg.castShadow = true;
    group.add(leftLeg);

    rightLeg = new THREE.Mesh(legGeo, armorDark);
    rightLeg.position.set(0.56, 1.35, 0);
    rightLeg.castShadow = true;
    group.add(rightLeg);

    // Armored pelvis + heavy cockpit hull
    const pelvis = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.36, 0.92), gunmetal);
    pelvis.position.set(0, 1.4, 0);
    group.add(pelvis);

    const hull = new THREE.Mesh(new THREE.BoxGeometry(1.62, 1.18, 1.24), armorDark);
    hull.position.set(0, 2.18, 0);
    hull.castShadow = true;
    group.add(hull);

    const frontArmor = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.72, 0.22), armorCrimson);
    frontArmor.position.set(0, 2.22, -0.64);
    group.add(frontArmor);

    eye = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.24, 0.14), eyeMat);
    eye.position.set(0, 2.34, -0.74);
    group.add(eye);

    // Twin shoulder plasma weapon pods
    for (const side of [-1.06, 1.06]) {
      const pod = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.56, 1.15), armorCrimson);
      pod.position.set(side, 2.52, -0.15);
      pod.castShadow = true;
      group.add(pod);

      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.85, 8), gunmetal);
      barrel.rotation.x = Math.PI / 2;
      barrel.position.set(side, 2.52, -0.92);
      group.add(barrel);
    }

    // Dorsal radar ring
    ring = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.06, 6, 16), gunmetal);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(0, 2.95, 0.15);
    group.add(ring);
  } else if (archetype === 'zirax_space_drone') {
    displayName = isPirate ? 'Corsário Pirata' : `Interceptador ${faction.shortName}`;
    grounded = false;
    hitRadius = 1.3;
    maxHp = 6;
    damage = 14;
    creditsReward = 64;
    angelitaMin = 3;
    angelitaMax = 5;

    // Sleek twin-wing Zirax space interceptor
    const core = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.64, 1.65), armorDark);
    group.add(core);

    const dorsal = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.34, 1.2), armorCrimson);
    dorsal.position.set(0, 0.42, 0.08);
    group.add(dorsal);

    for (const side of [-1, 1]) {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.14, 0.95), armorCrimson);
      wing.position.set(side * 1.1, 0, 0.15);
      wing.rotation.z = side * -0.18;
      group.add(wing);

      const gun = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.95, 6), gunmetal);
      gun.rotation.x = Math.PI / 2;
      gun.position.set(side * 1.25, -0.06, -0.58);
      group.add(gun);
    }

    ring = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.07, 6, 16), gunmetal);
    ring.position.set(0, 0, 0.88);
    group.add(ring);

    eye = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 10), eyeMat);
    eye.position.set(0, 0.06, -0.84);
    group.add(eye);
  } else {
    // Atmospheric VTOL Patrol Drone
    displayName = isPirate ? 'Drone Pirata' : `Drone ${faction.shortName}`;
    grounded = false;
    hitRadius = 1.05;
    maxHp = 4;
    damage = 11;
    creditsReward = 38;
    angelitaMin = 2;
    angelitaMax = 3;

    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.58, 0), armorDark);
    core.castShadow = true;
    group.add(core);

    const hood = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.24, 1.15), armorCrimson);
    hood.position.set(0, 0.38, 0);
    group.add(hood);

    // Twin VTOL side thruster pods
    for (const side of [-0.88, 0.88]) {
      const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.56, 8), gunmetal);
      pod.position.set(side, 0.04, 0.08);
      group.add(pod);
    }

    ring = new THREE.Mesh(new THREE.TorusGeometry(0.86, 0.07, 6, 16), gunmetal);
    ring.rotation.x = Math.PI / 2.4;
    group.add(ring);

    eye = new THREE.Mesh(new THREE.SphereGeometry(0.25, 10, 10), eyeMat);
    eye.position.set(0, -0.04, -0.52);
    group.add(eye);
  }

  return {
    id,
    archetype,
    factionId,
    displayName,
    grounded,
    hitRadius,
    damage,
    creditsReward,
    angelitaMin,
    angelitaMax,
    group,
    ring,
    eye,
    eyeMat,
    leftLeg,
    rightLeg,
    walkPhase: Math.random() * Math.PI * 2,
    hp: maxHp,
    maxHp,
    hitFlash: 0,
    windup: 0,
    cooldown: 1.8 + Math.random() * 1.4,
    orbitAngle: Math.random() * Math.PI * 2,
    facingYaw: Math.random() * Math.PI * 2,
    hasVisualOnPlayer: false,
    lastSeenPlayerPos: null,
    investigateTimer: 0,
    provoked: isPirate,
    patrolCenter: new THREE.Vector3(),
  };
}

/**
 * Celestial Sky System: Atmospheric Horizon Dome, Solar Corona, Banded Ringed Gas Giant, and Starfield
 */
export interface CelestialSky {
  group: THREE.Group;
  atmosphereMesh: THREE.Mesh;
  sunMesh: THREE.Mesh;
  blackHoleGroup: THREE.Group | null;
  isBlackHole: boolean;
  planetGroup: THREE.Group;
  planetMesh: THREE.Mesh;
  ringMesh: THREE.Mesh;
  stars: THREE.Points;
  starMat: THREE.PointsMaterial;
  updateAtmosphere: (horizonColor: THREE.Color, zenithColor: THREE.Color, orbitBlend: number) => void;
  updateBlackHole: (dt: number) => void;
  dispose: () => void;
}

function createGasGiantTexture(baseColorHex: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const base = new THREE.Color(baseColorHex);
  const r0 = Math.round(base.r * 255);
  const g0 = Math.round(base.g * 255);
  const b0 = Math.round(base.b * 255);

  for (let y = 0; y < 128; y++) {
    const lat = y / 128;
    const band =
      Math.sin(lat * Math.PI * 10) * 18 +
      Math.sin(lat * Math.PI * 24 + 1.1) * 9 +
      Math.cos(lat * Math.PI * 5) * 14;
    const polar = Math.pow(Math.abs(lat - 0.5) * 2, 2.2) * -32;
    const r = Math.max(12, Math.min(255, Math.round(r0 + band + polar)));
    const g = Math.max(12, Math.min(255, Math.round(g0 + band * 0.85 + polar)));
    const b = Math.max(16, Math.min(255, Math.round(b0 + band * 0.65 + polar * 0.8)));
    ctx.fillStyle = `rgb(${r},${g},${b})`;
    ctx.fillRect(0, y, 256, 1);
  }
  // Subtle planetary storm oval
  ctx.fillStyle = 'rgba(255, 245, 230, 0.24)';
  ctx.beginPath();
  ctx.ellipse(142, 74, 24, 9, -0.06, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createSunCoronaTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 4, 64, 64, 64);
  grad.addColorStop(0, 'rgba(255, 252, 235, 1)');
  grad.addColorStop(0.28, 'rgba(255, 224, 150, 0.72)');
  grad.addColorStop(0.62, 'rgba(255, 168, 76, 0.22)');
  grad.addColorStop(1, 'rgba(255, 140, 40, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createAccretionDiskTexture(): THREE.CanvasTexture {
  const size = 512;
  const half = size / 2;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, size, size);

  // Base glowing accretion disk radial plasma gradient
  const grad = ctx.createRadialGradient(half, half, half * 0.24, half, half, half * 0.98);
  grad.addColorStop(0.0, 'rgba(0, 0, 0, 0)');
  grad.addColorStop(0.05, 'rgba(255, 250, 225, 0.98)');
  grad.addColorStop(0.18, 'rgba(255, 196, 92, 0.92)');
  grad.addColorStop(0.42, 'rgba(249, 115, 22, 0.74)');
  grad.addColorStop(0.7, 'rgba(168, 85, 247, 0.42)');
  grad.addColorStop(0.88, 'rgba(99, 102, 241, 0.16)');
  grad.addColorStop(1.0, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(half, half, half * 0.98, 0, Math.PI * 2);
  ctx.fill();

  // Relativistic swirling spiral plasma filaments
  ctx.save();
  ctx.translate(half, half);
  for (let i = 0; i < 42; i++) {
    const startAng = (i / 42) * Math.PI * 2;
    const innerR = half * (0.28 + (i % 5) * 0.08);
    const outerR = Math.min(half * 0.93, innerR + half * (0.24 + (i % 3) * 0.1));
    ctx.beginPath();
    for (let s = 0; s <= 18; s++) {
      const t = s / 18;
      const r = innerR + (outerR - innerR) * t;
      const a = startAng + t * 1.45;
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r;
      if (s === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle =
      i % 3 === 0
        ? 'rgba(255, 244, 214, 0.42)'
        : i % 3 === 1
          ? 'rgba(251, 146, 60, 0.34)'
          : 'rgba(192, 132, 252, 0.28)';
    ctx.lineWidth = i % 2 === 0 ? 3.2 : 1.8;
    ctx.stroke();
  }
  ctx.restore();

  // Punch crisp dark event-horizon cutout in center
  ctx.globalCompositeOperation = 'destination-out';
  const hole = ctx.createRadialGradient(half, half, half * 0.18, half, half, half * 0.28);
  hole.addColorStop(0, 'rgba(0,0,0,1)');
  hole.addColorStop(0.75, 'rgba(0,0,0,0.92)');
  hole.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = hole;
  ctx.beginPath();
  ctx.arc(half, half, half * 0.28, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalCompositeOperation = 'source-over';

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createBlackHoleGlowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(128, 128, 18, 128, 128, 128);
  grad.addColorStop(0, 'rgba(255, 232, 185, 0.52)');
  grad.addColorStop(0.28, 'rgba(249, 115, 22, 0.45)');
  grad.addColorStop(0.56, 'rgba(168, 85, 247, 0.28)');
  grad.addColorStop(0.82, 'rgba(76, 29, 149, 0.1)');
  grad.addColorStop(1, 'rgba(2, 6, 23, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createCelestialSky(
  starCount: number,
  planetColor: number,
  ringColor: number,
  isBlackHole = false,
): CelestialSky {
  const group = new THREE.Group();
  const extraDisposables: Array<{ dispose: () => void }> = [];

  // 1. Atmospheric Horizon-to-Zenith Scattering Sky Dome (zero shader overhead, crisp realistic gradients)
  const atmoGeo = new THREE.SphereGeometry(275, 24, 14);
  const posAttr = atmoGeo.attributes.position as THREE.BufferAttribute;
  const atmoColors = new Float32Array(posAttr.count * 3);
  atmoGeo.setAttribute('color', new THREE.BufferAttribute(atmoColors, 3));
  const atmoMat = new THREE.MeshBasicMaterial({
    vertexColors: true,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
  });
  const atmosphereMesh = new THREE.Mesh(atmoGeo, atmoMat);
  atmosphereMesh.renderOrder = -10;
  group.add(atmosphereMesh);

  const tmpCol = new THREE.Color();
  const deepSpaceCol = new THREE.Color(isBlackHole ? 0x05020d : 0x02040d);
  const updateAtmosphere = (horizonColor: THREE.Color, zenithColor: THREE.Color, orbitBlend: number) => {
    const colAttr = atmoGeo.attributes.color as THREE.BufferAttribute;
    const arr = colAttr.array as Float32Array;
    for (let i = 0; i < posAttr.count; i++) {
      const ny = Math.max(-1, Math.min(1, posAttr.getY(i) / 275));
      if (ny >= 0) {
        // Smooth atmospheric gradient from glowing horizon to deep zenith
        const t = Math.pow(ny, 0.58);
        tmpCol.copy(horizonColor).lerp(zenithColor, t);
      } else {
        // Darken below horizon softly
        tmpCol.copy(horizonColor).lerp(deepSpaceCol, Math.min(1, -ny * 2.2));
      }
      if (orbitBlend > 0.01) {
        tmpCol.lerp(deepSpaceCol, orbitBlend * 0.92);
      }
      arr[i * 3] = tmpCol.r;
      arr[i * 3 + 1] = tmpCol.g;
      arr[i * 3 + 2] = tmpCol.b;
    }
    colAttr.needsUpdate = true;
  };

  // 2. Luminous Sun + Additive Solar Corona (hidden when system hosts a Black Hole)
  const sunMat = new THREE.MeshBasicMaterial({ color: 0xfff8e1, fog: false });
  const sunMesh = new THREE.Mesh(new THREE.SphereGeometry(8.5, 16, 16), sunMat);
  const coronaTex = createSunCoronaTexture();
  const coronaMat = new THREE.SpriteMaterial({
    map: coronaTex,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    fog: false,
  });
  const coronaSprite = new THREE.Sprite(coronaMat);
  coronaSprite.scale.set(44, 44, 1);
  sunMesh.add(coronaSprite);
  sunMesh.visible = !isBlackHole;
  group.add(sunMesh);

  // 2B. Composite 3D Black Hole Singularity (Event Horizon + Photon Ring + Dual Relativistic Accretion Disks + Lensed Arch + Twin Jets)
  let blackHoleGroup: THREE.Group | null = null;
  let primaryDiskMesh: THREE.Mesh | null = null;
  let innerDiskMesh: THREE.Mesh | null = null;
  let jetUpperMesh: THREE.Mesh | null = null;
  let jetLowerMesh: THREE.Mesh | null = null;
  let bhAnimTime = 0;

  if (isBlackHole) {
    blackHoleGroup = new THREE.Group();

    // (1) Pure light-absorbing Event Horizon Sphere
    const ehGeo = new THREE.SphereGeometry(12.2, 28, 20);
    const ehMat = new THREE.MeshBasicMaterial({ color: 0x010104, fog: false });
    const eventHorizon = new THREE.Mesh(ehGeo, ehMat);
    eventHorizon.renderOrder = 2;
    blackHoleGroup.add(eventHorizon);
    extraDisposables.push(ehGeo, ehMat);

    // (2) Incandescent Photon Sphere Rim
    const photonGeo = new THREE.TorusGeometry(12.8, 0.55, 14, 64);
    const photonMat = new THREE.MeshBasicMaterial({
      color: 0xfff3d1,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    });
    const photonRing = new THREE.Mesh(photonGeo, photonMat);
    photonRing.renderOrder = 3;
    blackHoleGroup.add(photonRing);
    extraDisposables.push(photonGeo, photonMat);

    // (3) Primary Relativistic Swirling Accretion Disk
    const diskTex = createAccretionDiskTexture();
    const primaryDiskGeo = new THREE.PlaneGeometry(86, 86);
    const primaryDiskMat = new THREE.MeshBasicMaterial({
      map: diskTex,
      transparent: true,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    });
    primaryDiskMesh = new THREE.Mesh(primaryDiskGeo, primaryDiskMat);
    primaryDiskMesh.rotation.x = Math.PI * 0.43;
    primaryDiskMesh.rotation.y = 0.16;
    primaryDiskMesh.renderOrder = 4;
    blackHoleGroup.add(primaryDiskMesh);
    extraDisposables.push(diskTex, primaryDiskGeo, primaryDiskMat);

    // (4) Secondary Hot Inner Plasma Disk (counter-rotating)
    const innerDiskGeo = new THREE.PlaneGeometry(56, 56);
    const innerDiskMat = new THREE.MeshBasicMaterial({
      map: diskTex,
      color: 0xffd28a,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    });
    innerDiskMesh = new THREE.Mesh(innerDiskGeo, innerDiskMat);
    innerDiskMesh.rotation.x = Math.PI * 0.43;
    innerDiskMesh.rotation.y = 0.16;
    innerDiskMesh.renderOrder = 5;
    blackHoleGroup.add(innerDiskMesh);
    extraDisposables.push(innerDiskGeo, innerDiskMat);

    // (5) Gravitationally Lensed Halo Ring (bent light arching over poles like Gargantua)
    const lensGeo = new THREE.TorusGeometry(15.4, 1.35, 14, 64);
    const lensMat = new THREE.MeshBasicMaterial({
      color: 0xfb923c,
      transparent: true,
      opacity: 0.56,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    });
    const lensArch = new THREE.Mesh(lensGeo, lensMat);
    lensArch.rotation.y = 0.25;
    lensArch.renderOrder = 4;
    blackHoleGroup.add(lensArch);
    extraDisposables.push(lensGeo, lensMat);

    // (6 & 7) Twin Polar Astrophysical Relativistic Jets (+Y and -Y)
    const jetGeo = new THREE.ConeGeometry(3.6, 68, 16, 1, true);
    const jetMat = new THREE.MeshBasicMaterial({
      color: 0xc084fc,
      transparent: true,
      opacity: 0.26,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    });
    jetUpperMesh = new THREE.Mesh(jetGeo, jetMat);
    jetUpperMesh.position.y = 40;
    jetUpperMesh.rotation.x = Math.PI;
    jetUpperMesh.renderOrder = 3;
    blackHoleGroup.add(jetUpperMesh);

    jetLowerMesh = new THREE.Mesh(jetGeo, jetMat);
    jetLowerMesh.position.y = -40;
    jetLowerMesh.renderOrder = 3;
    blackHoleGroup.add(jetLowerMesh);
    extraDisposables.push(jetGeo, jetMat);

    // (8) Outer Gravitational Lensing Corona Glow
    const bhGlowTex = createBlackHoleGlowTexture();
    const bhGlowMat = new THREE.SpriteMaterial({
      map: bhGlowTex,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    });
    const bhGlowSprite = new THREE.Sprite(bhGlowMat);
    bhGlowSprite.scale.set(104, 104, 1);
    bhGlowSprite.renderOrder = 1;
    blackHoleGroup.add(bhGlowSprite);
    extraDisposables.push(bhGlowTex, bhGlowMat);

    blackHoleGroup.rotation.z = 0.22;
    group.add(blackHoleGroup);
  }

  const updateBlackHole = (dt: number) => {
    if (!blackHoleGroup) return;
    bhAnimTime += dt;
    if (primaryDiskMesh) {
      primaryDiskMesh.rotation.z -= dt * 0.42;
    }
    if (innerDiskMesh) {
      innerDiskMesh.rotation.z += dt * 0.78;
    }
    if (jetUpperMesh && jetLowerMesh) {
      const shimmer = 0.92 + Math.sin(bhAnimTime * 3.1) * 0.1;
      jetUpperMesh.scale.set(shimmer, 1, shimmer);
      jetLowerMesh.scale.set(shimmer, 1, shimmer);
    }
  };

  // 3. Realistic Banded Ringed Gas Giant hanging on the distant planetary horizon
  const planetGroup = new THREE.Group();
  const gasTex = createGasGiantTexture(planetColor);
  const planetMat = new THREE.MeshStandardMaterial({
    map: gasTex,
    roughness: 0.82,
    metalness: 0.04,
    emissive: new THREE.Color(planetColor).multiplyScalar(0.14),
    fog: false,
  });
  const planetMesh = new THREE.Mesh(new THREE.SphereGeometry(24, 24, 18), planetMat);
  planetGroup.add(planetMesh);

  const ringMat = new THREE.MeshBasicMaterial({
    color: ringColor,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.44,
    fog: false,
  });
  const ringMesh = new THREE.Mesh(new THREE.RingGeometry(31, 48, 40), ringMat);
  ringMesh.rotation.x = Math.PI / 2.45;
  ringMesh.rotation.y = 0.32;
  planetGroup.add(ringMesh);

  planetGroup.position.set(-148, 96, -188);
  group.add(planetGroup);

  // 4. Crisp Starfield Dome
  const starPos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    const r = 220 + Math.random() * 35;
    starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    starPos[i * 3 + 1] = Math.abs(r * Math.cos(phi)) + 6;
    starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const starMat = new THREE.PointsMaterial({
    color: isBlackHole ? 0xe9d5ff : 0xe0f2fe,
    size: 1.4,
    sizeAttenuation: true,
    transparent: true,
    opacity: 0.9,
    fog: false,
  });
  const stars = new THREE.Points(starGeo, starMat);
  group.add(stars);

  return {
    group,
    atmosphereMesh,
    sunMesh,
    blackHoleGroup,
    isBlackHole,
    planetGroup,
    planetMesh,
    ringMesh,
    stars,
    starMat,
    updateAtmosphere,
    updateBlackHole,
    dispose: () => {
      atmoGeo.dispose();
      atmoMat.dispose();
      sunMesh.geometry.dispose();
      sunMat.dispose();
      coronaTex.dispose();
      coronaMat.dispose();
      for (const d of extraDisposables) d.dispose();
      gasTex.dispose();
      planetMesh.geometry.dispose();
      planetMat.dispose();
      ringMesh.geometry.dispose();
      ringMat.dispose();
      starGeo.dispose();
      starMat.dispose();
    },
  };
}

/**
 * Pooled zero-GC voxel debris particle emitter using InstancedMesh
 */
export class ParticlePool {
  public mesh: THREE.InstancedMesh;
  private maxCount: number;
  private active: Uint8Array;
  private life: Float32Array;
  private maxLife: Float32Array;
  private pos: Float32Array;
  private vel: Float32Array;
  private cursor = 0;

  private readonly _dummy = new THREE.Object3D();
  private readonly _color = new THREE.Color();

  constructor(maxCount = 96) {
    this.maxCount = maxCount;
    const geo = new THREE.BoxGeometry(0.18, 0.18, 0.18);
    const mat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.6,
      metalness: 0.2,
    });
    this.mesh = new THREE.InstancedMesh(geo, mat, maxCount);
    this.mesh.frustumCulled = false;
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);

    this.active = new Uint8Array(maxCount);
    this.life = new Float32Array(maxCount);
    this.maxLife = new Float32Array(maxCount);
    this.pos = new Float32Array(maxCount * 3);
    this.vel = new Float32Array(maxCount * 3);

    this._dummy.scale.setScalar(0);
    this._dummy.updateMatrix();
    for (let i = 0; i < maxCount; i++) {
      this.mesh.setMatrixAt(i, this._dummy.matrix);
      this.mesh.setColorAt(i, this._color.setHex(0xffffff));
    }
    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }

  public burst(x: number, y: number, z: number, hexColor: string, count = 10) {
    this._color.set(hexColor);
    for (let n = 0; n < count; n++) {
      const i = this.cursor;
      this.cursor = (this.cursor + 1) % this.maxCount;
      this.active[i] = 1;
      this.maxLife[i] = 0.38 + Math.random() * 0.35;
      this.life[i] = this.maxLife[i];
      this.pos[i * 3] = x + (Math.random() - 0.5) * 0.5;
      this.pos[i * 3 + 1] = y + (Math.random() - 0.5) * 0.5;
      this.pos[i * 3 + 2] = z + (Math.random() - 0.5) * 0.5;
      this.vel[i * 3] = (Math.random() - 0.5) * 4.5;
      this.vel[i * 3 + 1] = 1.6 + Math.random() * 3.8;
      this.vel[i * 3 + 2] = (Math.random() - 0.5) * 4.5;
      this.mesh.setColorAt(i, this._color);
    }
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }

  public update(dt: number, gravity: number) {
    let anyChanged = false;
    for (let i = 0; i < this.maxCount; i++) {
      if (!this.active[i]) continue;
      anyChanged = true;
      this.life[i] -= dt;
      if (this.life[i] <= 0) {
        this.active[i] = 0;
        this._dummy.scale.setScalar(0);
        this._dummy.updateMatrix();
        this.mesh.setMatrixAt(i, this._dummy.matrix);
        continue;
      }
      this.vel[i * 3 + 1] -= gravity * 0.55 * dt;
      this.pos[i * 3] += this.vel[i * 3] * dt;
      this.pos[i * 3 + 1] += this.vel[i * 3 + 1] * dt;
      this.pos[i * 3 + 2] += this.vel[i * 3 + 2] * dt;

      const s = Math.max(0.01, this.life[i] / this.maxLife[i]);
      this._dummy.position.set(this.pos[i * 3], this.pos[i * 3 + 1], this.pos[i * 3 + 2]);
      this._dummy.rotation.set(this.life[i] * 5, this.life[i] * 7, 0);
      this._dummy.scale.setScalar(s);
      this._dummy.updateMatrix();
      this.mesh.setMatrixAt(i, this._dummy.matrix);
    }
    if (anyChanged) {
      this.mesh.instanceMatrix.needsUpdate = true;
    }
  }

  public dispose() {
    this.mesh.geometry.dispose();
    (this.mesh.material as THREE.Material).dispose();
  }
}

/**
 * First-person composite 3D Held Equipment: Mining Extractor & Level 1/2 Plasma Firearm.
 * Mounted directly on the camera so the player sees their active tool and weapon recoil.
 */
export interface HeldToolsEntity {
  root: THREE.Group;
  minerGroup: THREE.Group;
  minerGlowMat: THREE.MeshStandardMaterial;
  minerCellMat: THREE.MeshStandardMaterial;
  weaponGroup: THREE.Group;
  weaponCoilMat: THREE.MeshStandardMaterial;
  weaponBarrel: THREE.Mesh;
  muzzleFlash: THREE.Mesh;
}

export function createHeldToolsModel(): HeldToolsEntity {
  const root = new THREE.Group();
  root.position.set(0.32, -0.28, -0.52);

  const darkBody = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.48,
    metalness: 0.72,
  });
  const alloyMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    roughness: 0.34,
    metalness: 0.55,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    roughness: 0.45,
    metalness: 0.2,
  });

  // --- 1. Mining Extractor (6-part composite) ---
  const minerGroup = new THREE.Group();
  const minerGlowMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0ea5e9,
    emissiveIntensity: 1.9,
    roughness: 0.15,
  });
  const minerCellMat = new THREE.MeshStandardMaterial({
    color: 0x34d399,
    emissive: 0x10b981,
    emissiveIntensity: 1.4,
    roughness: 0.25,
  });

  const mChassis = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.38), alloyMat);
  minerGroup.add(mChassis);

  const mGrip = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.15, 0.09), darkBody);
  mGrip.position.set(0, -0.12, 0.08);
  mGrip.rotation.x = 0.22;
  minerGroup.add(mGrip);

  const mCell = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.16, 8), minerCellMat);
  mCell.rotation.x = Math.PI / 2;
  mCell.position.set(-0.075, 0.01, 0.03);
  minerGroup.add(mCell);

  for (const side of [-1, 1]) {
    const prong = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.04, 0.18), darkBody);
    prong.position.set(side * 0.055, 0, -0.25);
    minerGroup.add(prong);
  }

  const mCrystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.042, 0), minerGlowMat);
  mCrystal.position.set(0, 0, -0.26);
  minerGroup.add(mCrystal);

  const mBand = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.035, 0.09), trimMat);
  mBand.position.set(0, 0.06, -0.08);
  minerGroup.add(mBand);

  root.add(minerGroup);

  // --- 2. Plasma Firearm Level 1 / Level 2 (6-part composite) ---
  const weaponGroup = new THREE.Group();
  const weaponCoilMat = new THREE.MeshStandardMaterial({
    color: 0xf97316,
    emissive: 0xea580c,
    emissiveIntensity: 2.1,
    roughness: 0.18,
  });

  const wReceiver = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.12, 0.34), darkBody);
  weaponGroup.add(wReceiver);

  const wSlide = new THREE.Mesh(new THREE.BoxGeometry(0.105, 0.055, 0.28), alloyMat);
  wSlide.position.set(0, 0.055, -0.02);
  weaponGroup.add(wSlide);

  const wGrip = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.15, 0.085), darkBody);
  wGrip.position.set(0, -0.11, 0.1);
  wGrip.rotation.x = 0.26;
  weaponGroup.add(wGrip);

  const weaponBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.028, 0.24, 8), darkBody);
  weaponBarrel.rotation.x = Math.PI / 2;
  weaponBarrel.position.set(0, 0.025, -0.24);
  weaponGroup.add(weaponBarrel);

  const wCoil = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.026, 0.18), weaponCoilMat);
  wCoil.position.set(0, 0.02, -0.11);
  weaponGroup.add(wCoil);

  const wSight = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 0.05), trimMat);
  wSight.position.set(0, 0.095, 0.06);
  weaponGroup.add(wSight);

  const flashMat = new THREE.MeshBasicMaterial({
    color: 0xfde047,
    transparent: true,
    opacity: 0.9,
  });
  const muzzleFlash = new THREE.Mesh(new THREE.OctahedronGeometry(0.08, 0), flashMat);
  muzzleFlash.position.set(0, 0.025, -0.39);
  muzzleFlash.visible = false;
  weaponGroup.add(muzzleFlash);

  weaponGroup.visible = false;
  root.add(weaponGroup);

  return {
    root,
    minerGroup,
    minerGlowMat,
    minerCellMat,
    weaponGroup,
    weaponCoilMat,
    weaponBarrel,
    muzzleFlash,
  };
}

/**
 * Composite 3D Exploration POI Supply Cache & Skyward Beacon (grounded bottom-center pivot).
 */
export interface PoiBeaconEntity {
  id: string;
  group: THREE.Group;
  lid: THREE.Mesh;
  beaconBeam: THREE.Mesh;
  coreMesh: THREE.Mesh;
  coreMat: THREE.MeshStandardMaterial;
  worldPos: THREE.Vector3;
  looted: boolean;
}

export function createPoiBeaconModel(
  id: string,
  accentHex: string,
  x: number,
  y: number,
  z: number,
  looted: boolean,
): PoiBeaconEntity {
  const group = new THREE.Group();
  group.position.set(x + 0.5, y, z + 0.5);

  const padMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.72,
    metalness: 0.52,
  });
  const crateMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    roughness: 0.42,
    metalness: 0.35,
  });
  const accentColor = new THREE.Color(accentHex);
  const coreMat = new THREE.MeshStandardMaterial({
    color: accentColor,
    emissive: accentColor,
    emissiveIntensity: looted ? 0.25 : 2.1,
    roughness: 0.2,
  });

  // 1. Armored landing pad sitting flush at y = 0
  const pad = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.65, 0.22, 8), padMat);
  pad.position.set(0, 0.11, 0);
  pad.receiveShadow = true;
  group.add(pad);

  // 2. Main supply crate body
  const crate = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.82, 0.96), crateMat);
  crate.position.set(0, 0.62, 0);
  crate.castShadow = true;
  crate.receiveShadow = true;
  group.add(crate);

  // 3. Hinged top lid (tilts open when looted)
  const lidGeo = new THREE.BoxGeometry(1.42, 0.18, 1.02);
  lidGeo.translate(0, 0.09, 0.5);
  const lid = new THREE.Mesh(lidGeo, padMat);
  lid.position.set(0, 1.02, -0.5);
  lid.rotation.x = looted ? -1.15 : 0;
  group.add(lid);

  // 4. Glowing reward core strip
  const coreMesh = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.22, 1.02), coreMat);
  coreMesh.position.set(0, 0.66, 0);
  group.add(coreMesh);

  // 5. Communications mast & dish
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 2.5, 6), padMat);
  mast.position.set(0.95, 1.35, -0.55);
  group.add(mast);

  const tip = new THREE.Mesh(new THREE.OctahedronGeometry(0.2, 0), coreMat);
  tip.position.set(0.95, 2.68, -0.55);
  group.add(tip);

  // 6. Translucent skyward beacon pillar (guides exploration from far away; hidden once looted)
  const beamMat = new THREE.MeshBasicMaterial({
    color: accentColor,
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const beaconBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.52, 34, 8, 1, true), beamMat);
  beaconBeam.position.set(0.95, 18.5, -0.55);
  beaconBeam.visible = !looted;
  group.add(beaconBeam);

  return {
    id,
    group,
    lid,
    beaconBeam,
    coreMesh,
    coreMat,
    worldPos: new THREE.Vector3(x + 0.5, y + 0.8, z + 0.5),
    looted,
  };
}

export interface PlasmaBoltEntity {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  life: number;
  damage: number;
  color: string;
  isShipCannon?: boolean;
  splashRadius?: number;
  element?: string;
  isCrit?: boolean;
}

export function createPlasmaBolt(
  origin: THREE.Vector3,
  dir: THREE.Vector3,
  tier: number,
  isShipCannon = false,
  custom?: {
    color?: string;
    damage?: number;
    speed?: number;
    radius?: number;
    life?: number;
    splashRadius?: number;
    element?: string;
    isCrit?: boolean;
  },
): PlasmaBoltEntity {
  const color = custom?.color ?? (isShipCannon ? '#22d3ee' : tier >= 2 ? '#38bdf8' : '#f97316');
  const mat = new THREE.MeshBasicMaterial({ color });
  const radius = custom?.radius ?? (isShipCannon ? 0.22 : tier >= 2 ? 0.12 : 0.095);
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, 6, 6), mat);
  mesh.position.copy(origin);
  const speed = custom?.speed ?? (isShipCannon ? 78 : tier >= 2 ? 46 : 36);
  return {
    mesh,
    vel: dir.clone().multiplyScalar(speed),
    life: custom?.life ?? (isShipCannon ? 2.1 : 1.35),
    damage: custom?.damage ?? (isShipCannon ? 2 : tier >= 2 ? 2 : 1),
    color,
    isShipCannon,
    splashRadius: custom?.splashRadius ?? 0,
    element: custom?.element,
    isCrit: custom?.isCrit,
  };
}

/**
 * Modular Block-by-Block Voxel Spaceship Mesh Builder.
 * Compiles any arbitrary ShipVoxel[] design into at most 2 merged BufferGeometries (opaque + transparent)
 * with internal shared-face culling, glowing ion exhausts on every Motor Comum, and quantum rings on every Motor de Salto.
 */
export interface ShipVoxelBounds {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
  offsetX: number;
  offsetY: number;
  offsetZ: number;
  sizeX: number;
  sizeY: number;
  sizeZ: number;
}

export function getShipVoxelBounds(voxels: ShipVoxel[]): ShipVoxelBounds {
  if (voxels.length === 0) {
    return {
      minX: 0, maxX: 0, minY: 0, maxY: 0, minZ: 0, maxZ: 0,
      offsetX: 0.5, offsetY: 0, offsetZ: 0.5,
      sizeX: 1, sizeY: 1, sizeZ: 1,
    };
  }
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;
  for (const v of voxels) {
    if (v.dx < minX) minX = v.dx;
    if (v.dx > maxX) maxX = v.dx;
    if (v.dy < minY) minY = v.dy;
    if (v.dy > maxY) maxY = v.dy;
    if (v.dz < minZ) minZ = v.dz;
    if (v.dz > maxZ) maxZ = v.dz;
  }
  return {
    minX,
    maxX,
    minY,
    maxY,
    minZ,
    maxZ,
    offsetX: (minX + maxX + 1) * 0.5,
    offsetY: minY,
    offsetZ: (minZ + maxZ + 1) * 0.5,
    sizeX: maxX - minX + 1,
    sizeY: maxY - minY + 1,
    sizeZ: maxZ - minZ + 1,
  };
}

export interface ModularShipEntity {
  group: THREE.Group;
  thrusterGlows: THREE.Mesh[];
  jumpRings: THREE.Mesh[];
  reactorCores: THREE.Mesh[];
  bounds: ShipVoxelBounds;
  boundingRadius: number;
  height: number;
  dispose: () => void;
}

const SHIP_FACES: Array<{
  dir: [number, number, number];
  corners: [number, number, number][];
  tileSlot: 0 | 1 | 2;
  shade: number;
}> = [
  {
    dir: [0, 1, 0],
    corners: [
      [0, 1, 1],
      [1, 1, 1],
      [1, 1, 0],
      [0, 1, 0],
    ],
    tileSlot: 0,
    shade: 1.0,
  },
  {
    dir: [0, -1, 0],
    corners: [
      [0, 0, 0],
      [1, 0, 0],
      [1, 0, 1],
      [0, 0, 1],
    ],
    tileSlot: 2,
    shade: 0.62,
  },
  {
    dir: [1, 0, 0],
    corners: [
      [1, 0, 1],
      [1, 0, 0],
      [1, 1, 0],
      [1, 1, 1],
    ],
    tileSlot: 1,
    shade: 0.86,
  },
  {
    dir: [-1, 0, 0],
    corners: [
      [0, 0, 0],
      [0, 0, 1],
      [0, 1, 1],
      [0, 1, 0],
    ],
    tileSlot: 1,
    shade: 0.8,
  },
  {
    dir: [0, 0, 1],
    corners: [
      [0, 0, 1],
      [1, 0, 1],
      [1, 1, 1],
      [0, 1, 1],
    ],
    tileSlot: 1,
    shade: 0.92,
  },
  {
    dir: [0, 0, -1],
    corners: [
      [1, 0, 0],
      [0, 0, 0],
      [0, 1, 0],
      [1, 1, 0],
    ],
    tileSlot: 1,
    shade: 0.76,
  },
];

export function createModularShipMesh(
  voxels: ShipVoxel[],
  opaqueMaterial: THREE.MeshStandardMaterial,
  transparentMaterial: THREE.MeshStandardMaterial,
  castShadows: boolean,
): ModularShipEntity {
  const group = new THREE.Group();
  group.name = 'modular-voxel-ship';

  const disposableGeos: THREE.BufferGeometry[] = [];
  const disposableMats: THREE.Material[] = [];

  const bounds = getShipVoxelBounds(voxels);

  if (voxels.length === 0) {
    return {
      group,
      thrusterGlows: [],
      jumpRings: [],
      reactorCores: [],
      bounds,
      boundingRadius: 3,
      height: 2,
      dispose: () => {},
    };
  }

  const lookup = new Map<string, number>();
  for (const v of voxels) {
    lookup.set(`${v.dx},${v.dy},${v.dz}`, v.block);
  }

  // Center horizontally & sit bottom flush at y = 0
  const { offsetX, offsetY, offsetZ, sizeX, sizeY, sizeZ } = bounds;

  const opPos: number[] = [];
  const opNorm: number[] = [];
  const opUv: number[] = [];
  const opCol: number[] = [];
  const opIdx: number[] = [];

  const trPos: number[] = [];
  const trNorm: number[] = [];
  const trUv: number[] = [];
  const trCol: number[] = [];
  const trIdx: number[] = [];

  const UV_PAD = 0.004;

  const thrusterGlows: THREE.Mesh[] = [];
  const jumpRings: THREE.Mesh[] = [];
  const reactorCores: THREE.Mesh[] = [];

  const flameGeo = new THREE.ConeGeometry(0.32, 0.95, 8);
  flameGeo.rotateX(Math.PI / 2);
  const flameMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.88,
  });
  disposableGeos.push(flameGeo);
  disposableMats.push(flameMat);

  const ringGeo = new THREE.TorusGeometry(0.68, 0.06, 6, 18);
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0xc084fc,
    transparent: true,
    opacity: 0.82,
  });
  disposableGeos.push(ringGeo);
  disposableMats.push(ringMat);

  const fusionRingGeo = new THREE.TorusGeometry(0.62, 0.075, 8, 20);
  const fusionRingMat = new THREE.MeshBasicMaterial({
    color: 0xe879f9,
    transparent: true,
    opacity: 0.88,
  });
  const fissionGlowGeo = new THREE.BoxGeometry(1.06, 1.06, 1.06);
  const fissionGlowMat = new THREE.MeshBasicMaterial({
    color: 0x84cc16,
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
  });
  disposableGeos.push(fusionRingGeo, fissionGlowGeo);
  disposableMats.push(fusionRingMat, fissionGlowMat);

  for (const v of voxels) {
    const def = BLOCK_DEFS[v.block];
    if (!def) continue;

    const bx = v.dx - offsetX;
    const by = v.dy - offsetY;
    const bz = v.dz - offsetZ;

    const targetPos = def.transparent ? trPos : opPos;
    const targetNorm = def.transparent ? trNorm : opNorm;
    const targetUv = def.transparent ? trUv : opUv;
    const targetCol = def.transparent ? trCol : opCol;
    const targetIdx = def.transparent ? trIdx : opIdx;

    for (let f = 0; f < 6; f++) {
      const face = SHIP_FACES[f];
      const nKey = `${v.dx + face.dir[0]},${v.dy + face.dir[1]},${v.dz + face.dir[2]}`;
      const neighborId = lookup.get(nKey) ?? 0;
      if (neighborId !== 0) {
        const nDef = BLOCK_DEFS[neighborId];
        if (def.transparent) {
          if (neighborId === v.block || (nDef && !nDef.transparent)) continue;
        } else if (nDef && !nDef.transparent) {
          continue;
        }
      }

      const tileIdx = def.tiles[face.tileSlot];
      const col = tileIdx % ATLAS_COLS;
      const row = Math.floor(tileIdx / ATLAS_COLS);
      const u0 = col / ATLAS_COLS + UV_PAD;
      const u1 = (col + 1) / ATLAS_COLS - UV_PAD;
      const v1 = 1 - row / ATLAS_ROWS - UV_PAD;
      const v0 = 1 - (row + 1) / ATLAS_ROWS + UV_PAD;

      const baseVert = targetPos.length / 3;
      const boost = def.emissive ? 1.24 : 1.0;
      const shade = Math.min(1.35, face.shade * boost);

      for (let c = 0; c < 4; c++) {
        const corner = face.corners[c];
        targetPos.push(bx + corner[0], by + corner[1], bz + corner[2]);
        targetNorm.push(face.dir[0], face.dir[1], face.dir[2]);
        targetCol.push(shade, shade, shade);
      }

      targetUv.push(u0, v0, u1, v0, u1, v1, u0, v1);
      targetIdx.push(baseVert, baseVert + 1, baseVert + 2, baseVert, baseVert + 2, baseVert + 3);
    }

    // Attach dynamic engine plume behind every Motor Comum block
    if (v.block === BlockId.SHIP_THRUSTER) {
      const glow = new THREE.Mesh(flameGeo, flameMat);
      glow.position.set(bx + 0.5, by + 0.5, bz + 1.38);
      group.add(glow);
      thrusterGlows.push(glow);
    }

    // Attach emerald repulsor cushion glow underneath Hover Vessel (HV) core
    if (v.block === BlockId.HOVER_CORE) {
      const hoverMat = new THREE.MeshBasicMaterial({
        color: 0x34d399,
        transparent: true,
        opacity: 0.55,
        side: THREE.DoubleSide,
      });
      const hoverGeo = new THREE.RingGeometry(0.35, 0.72, 16);
      disposableGeos.push(hoverGeo);
      disposableMats.push(hoverMat);
      const padGlow = new THREE.Mesh(hoverGeo, hoverMat);
      padGlow.rotation.x = -Math.PI / 2;
      padGlow.position.set(bx + 0.5, by - 0.12, bz + 0.5);
      group.add(padGlow);
    }

    // Attach pulsing quantum ring around every Motor de Salto block
    if (v.block === BlockId.JUMP_DRIVE) {
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.position.set(bx + 0.5, by + 0.5, bz + 0.5);
      group.add(ring);
      jumpRings.push(ring);
    }

    // Attach luminous Cherenkov aura around onboard Fission Reactor
    if (v.block === BlockId.FISSION_REACTOR) {
      const aura = new THREE.Mesh(fissionGlowGeo, fissionGlowMat);
      aura.position.set(bx + 0.5, by + 0.5, bz + 0.5);
      group.add(aura);
      reactorCores.push(aura);
    }

    // Attach spinning tokamak magnetic plasma ring around onboard Fusion Reactor
    if (v.block === BlockId.FUSION_REACTOR) {
      const torus = new THREE.Mesh(fusionRingGeo, fusionRingMat);
      torus.position.set(bx + 0.5, by + 0.5, bz + 0.5);
      group.add(torus);
      reactorCores.push(torus);
    }
  }

  if (opPos.length > 0) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(opPos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(opNorm, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(opUv, 2));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(opCol, 3));
    geo.setIndex(opIdx);
    geo.computeBoundingSphere();
    disposableGeos.push(geo);

    const mesh = new THREE.Mesh(geo, opaqueMaterial);
    mesh.castShadow = castShadows;
    mesh.receiveShadow = castShadows;
    group.add(mesh);
  }

  if (trPos.length > 0) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(trPos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(trNorm, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(trUv, 2));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(trCol, 3));
    geo.setIndex(trIdx);
    geo.computeBoundingSphere();
    disposableGeos.push(geo);

    const mesh = new THREE.Mesh(geo, transparentMaterial);
    mesh.renderOrder = 2;
    group.add(mesh);
  }

  // Soft interior cabin illumination so walking inside the ship feels bright and inviting
  if (sizeY >= 3) {
    const cabinLight = new THREE.PointLight(0xbae6fd, 1.4, Math.max(8, Math.max(sizeX, sizeZ) * 1.4), 1.6);
    cabinLight.position.set(0, Math.min(sizeY - 0.65, 2.35), 0);
    group.add(cabinLight);
  }

  const boundingRadius = Math.max(2.6, Math.hypot(sizeX, sizeY, sizeZ) * 0.55);

  return {
    group,
    thrusterGlows,
    jumpRings,
    reactorCores,
    bounds,
    boundingRadius,
    height: sizeY,
    dispose: () => {
      for (const g of disposableGeos) g.dispose();
      for (const m of disposableMats) m.dispose();
    },
  };
}

export interface WindTurbineProp {
  root: THREE.Group;
  rotor: THREE.Group;
  dispose: () => void;
}

/** Procedural 3-blade aerospace wind turbine rotor mounted above every placed WIND_TURBINE voxel */
export function createWindTurbineRotorMesh(): WindTurbineProp {
  const root = new THREE.Group();
  const disposableGeos: THREE.BufferGeometry[] = [];
  const disposableMats: THREE.Material[] = [];

  const mastMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.35, metalness: 0.45 });
  const accentMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.6,
    roughness: 0.25,
    metalness: 0.3,
  });
  const bladeMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.28, metalness: 0.25 });
  disposableMats.push(mastMat, accentMat, bladeMat);

  // Tapered upper pylon extending 2.1m above the WIND_TURBINE block
  const mastGeo = new THREE.CylinderGeometry(0.11, 0.19, 2.0, 8);
  const mast = new THREE.Mesh(mastGeo, mastMat);
  mast.position.set(0, 1.0, 0);
  root.add(mast);

  // Horizontal generator nacelle
  const nacelleGeo = new THREE.BoxGeometry(0.36, 0.32, 0.68);
  const nacelle = new THREE.Mesh(nacelleGeo, mastMat);
  nacelle.position.set(0, 2.05, 0);
  root.add(nacelle);

  // Spinning 3-blade rotor assembly
  const rotor = new THREE.Group();
  rotor.position.set(0, 2.05, 0.38);

  const hubGeo = new THREE.ConeGeometry(0.14, 0.28, 10);
  hubGeo.rotateX(Math.PI / 2);
  const hub = new THREE.Mesh(hubGeo, accentMat);
  hub.position.z = 0.08;
  rotor.add(hub);

  const bladeGeo = new THREE.BoxGeometry(0.12, 1.48, 0.035);
  const tipGeo = new THREE.BoxGeometry(0.11, 0.24, 0.04);
  for (let i = 0; i < 3; i++) {
    const arm = new THREE.Group();
    arm.rotation.z = (i * Math.PI * 2) / 3;
    const blade = new THREE.Mesh(bladeGeo, bladeMat);
    blade.position.y = 0.78;
    blade.rotation.y = 0.22;
    arm.add(blade);
    const tip = new THREE.Mesh(tipGeo, accentMat);
    tip.position.y = 1.44;
    tip.rotation.y = 0.22;
    arm.add(tip);
    rotor.add(arm);
  }
  root.add(rotor);

  disposableGeos.push(mastGeo, nacelleGeo, hubGeo, bladeGeo, tipGeo);

  return {
    root,
    rotor,
    dispose: () => {
      for (const g of disposableGeos) g.dispose();
      for (const m of disposableMats) m.dispose();
    },
  };
}

function createHoloSignSprite(title: string, subtitle: string, accentHex: string, width = 320): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = 84;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = 'rgba(6, 12, 26, 0.88)';
  ctx.fillRect(6, 6, width - 12, 72);
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 3;
  ctx.strokeRect(6, 6, width - 12, 72);

  ctx.font = 'bold 22px "Oxanium", "Plus Jakarta Sans", sans-serif';
  ctx.fillStyle = '#f8fafc';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title.slice(0, 26), width / 2, 30);

  ctx.font = '600 15px "Plus Jakarta Sans", sans-serif';
  ctx.fillStyle = accentHex;
  ctx.fillText(subtitle.slice(0, 32), width / 2, 56);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: true });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(width / 100, 0.84, 1);
  return sprite;
}

/**
 * Composite 3D Tech Tomb (Túmulo Tecnológico) spawned on player death.
 * Stores all inventory items until recovered (or 24 min on Hard difficulty).
 */
export interface TechTombEntity {
  id: string;
  group: THREE.Group;
  holoCore: THREE.Mesh;
  ringMesh: THREE.Mesh;
  worldPos: THREE.Vector3;
  dispose: () => void;
}

export function createTechTombModel(
  id: string,
  x: number,
  y: number,
  z: number,
  isTimed: boolean,
): TechTombEntity {
  const group = new THREE.Group();
  group.position.set(x, y, z);

  const accentHex = isTimed ? '#f43f5e' : '#38bdf8';
  const accentColor = new THREE.Color(accentHex);

  const baseMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.52, metalness: 0.72 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.35, metalness: 0.55 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: accentColor,
    roughness: 0.12,
    metalness: 0.2,
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
  });
  const coreMat = new THREE.MeshStandardMaterial({
    color: accentColor,
    emissive: accentColor,
    emissiveIntensity: 2.3,
    roughness: 0.18,
  });
  const beamMat = new THREE.MeshBasicMaterial({
    color: accentColor,
    transparent: true,
    opacity: 0.24,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  // 1. Hexagonal armored plinth sitting flush at y = 0
  const baseGeo = new THREE.CylinderGeometry(0.95, 1.18, 0.28, 6);
  const baseMesh = new THREE.Mesh(baseGeo, baseMat);
  baseMesh.position.set(0, 0.14, 0);
  baseMesh.receiveShadow = true;
  group.add(baseMesh);

  // 2. Stasis capsule glass cylinder
  const capsuleGeo = new THREE.CylinderGeometry(0.55, 0.55, 1.35, 12);
  const capsuleMesh = new THREE.Mesh(capsuleGeo, glassMat);
  capsuleMesh.position.set(0, 0.96, 0);
  group.add(capsuleMesh);

  // 3. Top cap & 3 telemetry struts
  const capGeo = new THREE.CylinderGeometry(0.68, 0.62, 0.2, 6);
  const capMesh = new THREE.Mesh(capGeo, trimMat);
  capMesh.position.set(0, 1.72, 0);
  group.add(capMesh);

  const strutGeo = new THREE.BoxGeometry(0.1, 1.4, 0.1);
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI * 2) / 3;
    const strut = new THREE.Mesh(strutGeo, baseMat);
    strut.position.set(Math.cos(a) * 0.66, 0.96, Math.sin(a) * 0.66);
    group.add(strut);
  }

  // 4. Spinning holographic inventory core + orbital ring
  const coreGeo = new THREE.OctahedronGeometry(0.32, 0);
  const holoCore = new THREE.Mesh(coreGeo, coreMat);
  holoCore.position.set(0, 1.0, 0);
  group.add(holoCore);

  const ringGeo = new THREE.TorusGeometry(0.52, 0.045, 6, 18);
  const ringMesh = new THREE.Mesh(ringGeo, coreMat);
  ringMesh.position.set(0, 1.0, 0);
  ringMesh.rotation.x = Math.PI / 2.6;
  group.add(ringMesh);

  // 5. Skyward recovery beacon beam
  const beamGeo = new THREE.CylinderGeometry(0.14, 0.44, 48, 8, 1, true);
  const beamMesh = new THREE.Mesh(beamGeo, beamMat);
  beamMesh.position.set(0, 25, 0);
  group.add(beamMesh);

  // 6. Floating label sprite
  const label = createHoloSignSprite(
    'TÚMULO TECNOLÓGICO',
    isTimed ? 'Pressione E · Expira em 24m' : 'Pressione E · Recuperar Itens',
    accentHex,
    300,
  );
  label.position.set(0, 2.55, 0);
  group.add(label);

  return {
    id,
    group,
    holoCore,
    ringMesh,
    worldPos: new THREE.Vector3(x, y + 0.9, z),
    dispose: () => {
      baseGeo.dispose();
      capsuleGeo.dispose();
      capGeo.dispose();
      strutGeo.dispose();
      coreGeo.dispose();
      ringGeo.dispose();
      beamGeo.dispose();
      baseMat.dispose();
      trimMat.dispose();
      glassMat.dispose();
      coreMat.dispose();
      beamMat.dispose();
      (label.material as THREE.SpriteMaterial).map?.dispose();
      label.material.dispose();
    },
  };
}

/**
 * Composite 3D NPC Merchant (grounded bottom-center pivot).
 */
function createVendorNpcGroup(name: string, role: string, coatHex: number, accentHex: string): THREE.Group {
  const npc = new THREE.Group();
  const coatMat = new THREE.MeshStandardMaterial({ color: coatHex, roughness: 0.55, metalness: 0.2 });
  const suitMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.45, metalness: 0.25 });
  const visorMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(accentHex),
    emissive: new THREE.Color(accentHex),
    emissiveIntensity: 0.85,
    roughness: 0.14,
    metalness: 0.85,
  });
  const bootMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.72, metalness: 0.4 });

  // Boots / legs
  for (const side of [-0.15, 0.15]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.68, 0.24), bootMat);
    leg.position.set(side, 0.34, 0);
    npc.add(leg);
  }
  // Merchant armored coat torso
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.74, 0.38), coatMat);
  torso.position.set(0, 1.04, 0);
  torso.castShadow = true;
  npc.add(torso);

  // Utility sash & shoulder pads
  const sash = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.16, 0.41), suitMat);
  sash.position.set(0, 0.96, 0);
  npc.add(sash);

  for (const side of [-0.42, 0.42]) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.56, 0.22), suitMat);
    arm.position.set(side, 1.08, 0);
    npc.add(arm);
  }

  // Helmet & glowing holographic visor
  const helmet = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.44, 0.46), suitMat);
  helmet.position.set(0, 1.62, 0);
  npc.add(helmet);

  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.2, 0.08), visorMat);
  visor.position.set(0, 1.62, 0.22);
  npc.add(visor);

  const sign = createHoloSignSprite(name, role, accentHex, 280);
  sign.position.set(0, 2.48, 0);
  npc.add(sign);

  return npc;
}

/**
 * Composite 3D Level Bench (Bancada de Leveis) — converts Angelitas into Player XP.
 */
function createLevelBenchGroup(): { group: THREE.Group; crystal: THREE.Mesh; ring: THREE.Mesh } {
  const group = new THREE.Group();
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.48, metalness: 0.78 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.28, metalness: 0.85 });
  const angelitaMat = new THREE.MeshStandardMaterial({
    color: 0xe879f9,
    emissive: 0xc026d3,
    emissiveIntensity: 2.2,
    roughness: 0.12,
    metalness: 0.25,
  });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1.05, 0.34, 8), darkMat);
  base.position.set(0, 0.17, 0);
  group.add(base);

  const consoleBody = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.72, 0.82), darkMat);
  consoleBody.position.set(0, 0.68, 0);
  group.add(consoleBody);

  const trim = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.1, 0.88), goldMat);
  trim.position.set(0, 1.05, 0);
  group.add(trim);

  const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), angelitaMat);
  crystal.position.set(0, 1.62, 0);
  group.add(crystal);

  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.54, 0.04, 6, 18), goldMat);
  ring.position.set(0, 1.62, 0);
  ring.rotation.x = Math.PI / 2.8;
  group.add(ring);

  const sign = createHoloSignSprite('BANCADA DE LEVEIS', 'Converter Angelitas em XP (E / L)', '#e879f9', 310);
  sign.position.set(0, 2.55, 0);
  group.add(sign);

  return { group, crystal, ring };
}

/**
 * Composite 3D Planetary Village Hub (Vila Colonial com Vendedores e Bancada de Leveis)
 */
export interface VillageHubEntity {
  id: string;
  name: string;
  group: THREE.Group;
  centerPos: THREE.Vector3;
  vendorSpot: THREE.Vector3;
  levelBenchPos: THREE.Vector3;
  benchCrystal: THREE.Mesh;
  benchRing: THREE.Mesh;
  dispose: () => void;
}

export function createPlanetaryVillageModel(
  villageName: string,
  centerX: number,
  centerZ: number,
  sampleHeight: (wx: number, wz: number) => number,
  villageId?: string,
): VillageHubEntity {
  const group = new THREE.Group();
  const baseY = sampleHeight(centerX, centerZ) + 1;
  group.position.set(centerX, baseY, centerZ);

  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.78, metalness: 0.25 });
  const hullMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.42, metalness: 0.35 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5, metalness: 0.65 });
  const accentEmerald = new THREE.MeshStandardMaterial({
    color: 0x10b981,
    emissive: 0x059669,
    emissiveIntensity: 1.5,
    roughness: 0.25,
  });
  const accentAmber = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xd97706,
    emissiveIntensity: 1.4,
    roughness: 0.25,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    roughness: 0.14,
    metalness: 0.75,
    emissive: 0x0c4a6e,
    emissiveIntensity: 0.45,
  });

  // 1. Grounded Central Plaza Foundation (extends downward by 6m so slopes never leave floating gaps!)
  const plaza = new THREE.Mesh(new THREE.CylinderGeometry(11.5, 12.8, 6.2, 12), stoneMat);
  plaza.position.set(0, -3.05, 0);
  plaza.receiveShadow = true;
  group.add(plaza);

  const plazaTrim = new THREE.Mesh(new THREE.RingGeometry(9.6, 10.6, 24), accentEmerald);
  plazaTrim.rotation.x = -Math.PI / 2;
  plazaTrim.position.set(0, 0.08, 0);
  group.add(plazaTrim);

  // 2. Trader Cabin 1: Mercador de Suprimentos (West side)
  const buildCabin = (cx: number, cz: number, rotY: number, title: string, accent: THREE.MeshStandardMaterial) => {
    const cabin = new THREE.Group();
    cabin.position.set(cx, 0.05, cz);
    cabin.rotation.y = rotY;

    const body = new THREE.Mesh(new THREE.BoxGeometry(5.2, 3.1, 3.6), hullMat);
    body.position.set(0, 1.55, 0);
    body.castShadow = true;
    body.receiveShadow = true;
    cabin.add(body);

    const roof = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.42, 4.4), roofMat);
    roof.position.set(0, 3.25, 0.25);
    cabin.add(roof);

    const strip = new THREE.Mesh(new THREE.BoxGeometry(5.3, 0.22, 0.16), accent);
    strip.position.set(0, 2.95, 1.85);
    cabin.add(strip);

    const win = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.15, 0.12), glassMat);
    win.position.set(0, 1.75, 1.8);
    cabin.add(win);

    const counter = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.95, 0.72), roofMat);
    counter.position.set(0, 0.48, 2.08);
    cabin.add(counter);

    const sign = createHoloSignSprite(title, 'Vendedores · Pressione E', '#34d399', 320);
    sign.position.set(0, 4.25, 1.2);
    cabin.add(sign);

    group.add(cabin);
  };

  buildCabin(-5.6, -3.4, 0.42, 'MERCADO COLONIAL', accentEmerald);
  buildCabin(5.6, -3.4, -0.42, 'OFICINA & BASE', accentAmber);

  // 3. Two Composite 3D NPC Vendors standing in front of stalls
  const npc1 = createVendorNpcGroup('Mercador Kael', 'Suprimentos & Água (E)', 0x0f766e, '#34d399');
  npc1.position.set(-4.4, 0.05, -0.6);
  npc1.rotation.y = 0.45;
  group.add(npc1);

  const npc2 = createVendorNpcGroup('Engenheira Lyra', 'Módulos de Base (E)', 0xb45309, '#fbbf24');
  npc2.position.set(4.4, 0.05, -0.6);
  npc2.rotation.y = -0.45;
  group.add(npc2);

  // 4. Central Level Bench (Bancada de Leveis) in plaza
  const bench = createLevelBenchGroup();
  bench.group.position.set(0, 0.05, 4.2);
  group.add(bench.group);

  // 5. Four Colonial Streetlamps + Skyward Village Beacon
  for (const [lx, lz] of [
    [-8.2, 4.5],
    [8.2, 4.5],
    [-8.2, -6.5],
    [8.2, -6.5],
  ]) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 3.8, 6), roofMat);
    pole.position.set(lx, 1.9, lz);
    group.add(pole);
    const bulb = new THREE.Mesh(new THREE.OctahedronGeometry(0.26, 0), accentEmerald);
    bulb.position.set(lx, 3.95, lz);
    group.add(bulb);
  }

  const beaconMat = new THREE.MeshBasicMaterial({
    color: 0x10b981,
    transparent: true,
    opacity: 0.14,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const beaconBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.9, 55, 10, 1, true), beaconMat);
  beaconBeam.position.set(0, 28, -5.5);
  group.add(beaconBeam);

  const villageSign = createHoloSignSprite(villageName, 'Zona Segura O₂ · Comércio', '#34d399', 360);
  villageSign.position.set(0, 7.6, -4.5);
  group.add(villageSign);

  return {
    id: villageId || `city_${centerX}_${centerZ}`,
    name: villageName,
    group,
    centerPos: new THREE.Vector3(centerX, baseY + 1, centerZ),
    vendorSpot: new THREE.Vector3(centerX, baseY + 1, centerZ - 1.5),
    levelBenchPos: new THREE.Vector3(centerX, baseY + 1, centerZ + 4.2),
    benchCrystal: bench.crystal,
    benchRing: bench.ring,
    dispose: () => {
      group.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else obj.material.dispose();
        } else if (obj instanceof THREE.Sprite) {
          (obj.material as THREE.SpriteMaterial).map?.dispose();
          obj.material.dispose();
        }
      });
    },
  };
}

/**
 * Composite 3D Orbital Trading Station (Estação Comercial Orbital) hovering in Orbit!
 */
export interface OrbitalStationEntity {
  group: THREE.Group;
  habitatRing: THREE.Mesh;
  benchCrystal: THREE.Mesh;
  benchRing: THREE.Mesh;
  dockPos: THREE.Vector3;
  deckY: number;
  deckHalfSize: number;
  levelBenchPos: THREE.Vector3;
  dispose: () => void;
}

export function createOrbitalStationModel(
  x: number,
  y: number,
  z: number,
  stationName: string,
): OrbitalStationEntity {
  const group = new THREE.Group();
  group.position.set(x, y, z);

  const deckMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.72 });
  const hullMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.34, metalness: 0.55 });
  const solarMat = new THREE.MeshStandardMaterial({
    color: 0x0369a1,
    roughness: 0.22,
    metalness: 0.75,
    emissive: 0x0c4a6e,
    emissiveIntensity: 0.4,
  });
  const cyanGlow = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0ea5e9,
    emissiveIntensity: 2.0,
    roughness: 0.16,
  });
  const amberGlow = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xd97706,
    emissiveIntensity: 1.9,
    roughness: 0.16,
  });

  // 1. Wide Armored Orbital Docking Deck (top surface sits at y = 0 local in True Orbital Space)
  const deck = new THREE.Mesh(new THREE.BoxGeometry(28, 1.6, 28), deckMat);
  deck.position.set(0, -0.8, 0);
  group.add(deck);

  // Glowing docking pad ring & runway guide stripes on top surface
  const padRing = new THREE.Mesh(new THREE.RingGeometry(6.8, 7.8, 32), cyanGlow);
  padRing.rotation.x = -Math.PI / 2;
  padRing.position.set(0, 0.04, 3.0);
  group.add(padRing);

  for (const side of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.08, 1.4), amberGlow);
      strip.position.set(side * 9.5, 0.05, 11.5 - i * 3.8);
      group.add(strip);
    }
  }

  // 2. Polaris Trade Concourse Hall at the North end of the deck
  const hall = new THREE.Mesh(new THREE.BoxGeometry(15.5, 4.8, 6.2), hullMat);
  hall.position.set(0, 2.4, -8.8);
  group.add(hall);

  const hallRoof = new THREE.Mesh(new THREE.BoxGeometry(16.4, 0.65, 6.8), deckMat);
  hallRoof.position.set(0, 5.0, -8.8);
  group.add(hallRoof);

  const hallStripe = new THREE.Mesh(new THREE.BoxGeometry(15.6, 0.36, 0.2), cyanGlow);
  hallStripe.position.set(0, 4.35, -5.66);
  group.add(hallStripe);

  // 3. Lower Reactor Spine & Giant Rotating Orbital Habitat Ring
  const spine = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 1.8, 14, 12), deckMat);
  spine.position.set(0, -8.2, 0);
  group.add(spine);

  const habitatRing = new THREE.Mesh(new THREE.TorusGeometry(19.5, 1.65, 10, 36), hullMat);
  habitatRing.rotation.x = Math.PI / 2;
  habitatRing.position.set(0, -7.2, 0);
  group.add(habitatRing);

  // 4. Twin Giant Solar Wing Arrays & Corner Docking Beacons
  for (const side of [-1, 1]) {
    const boom = new THREE.Mesh(new THREE.BoxGeometry(16, 0.6, 0.7), deckMat);
    boom.position.set(side * 21.5, -0.5, -5);
    group.add(boom);

    const wing = new THREE.Mesh(new THREE.BoxGeometry(14.5, 0.2, 9.2), solarMat);
    wing.position.set(side * 23.5, -0.5, -5);
    group.add(wing);

    const beacon = new THREE.Mesh(new THREE.OctahedronGeometry(0.65, 0), amberGlow);
    beacon.position.set(side * 13.2, 1.8, 13.2);
    group.add(beacon);
  }

  // 5. Two Polaris Orbital NPC Vendors + Orbital Level Bench on Deck
  const npc1 = createVendorNpcGroup('Comandante Vex', 'Peças SV/CV & Salto (E)', 0x1d4ed8, '#38bdf8');
  npc1.position.set(-4.0, 0.02, -4.6);
  group.add(npc1);

  const npc2 = createVendorNpcGroup('Mercador Orion', 'Combustíveis & Raros (E)', 0x6d28d9, '#c084fc');
  npc2.position.set(4.0, 0.02, -4.6);
  group.add(npc2);

  const bench = createLevelBenchGroup();
  bench.group.position.set(0, 0.02, -4.8);
  group.add(bench.group);

  // 6. Prominent Orbital Holo-Banner visible from deep space approach
  const banner = createHoloSignSprite(stationName, 'Atracar SV/CV · Comércio Polaris (E)', '#38bdf8', 420);
  banner.scale.set(10.5, 2.2, 1);
  banner.position.set(0, 9.5, -6.5);
  group.add(banner);

  return {
    group,
    habitatRing,
    benchCrystal: bench.crystal,
    benchRing: bench.ring,
    dockPos: new THREE.Vector3(x, y + 1.2, z),
    deckY: y,
    deckHalfSize: 14,
    levelBenchPos: new THREE.Vector3(x, y + 1.0, z - 4.8),
    dispose: () => {
      group.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else obj.material.dispose();
        } else if (obj instanceof THREE.Sprite) {
          (obj.material as THREE.SpriteMaterial).map?.dispose();
          obj.material.dispose();
        }
      });
    },
  };
}

/**
 * True Orbital Space Playfield (Empyrion-inspired):
 * Giant curved 3D textured Planet Globe below + Atmospheric Halo + Mineable Space Asteroid Belt!
 */
export interface OrbitalAsteroidEntity {
  id: string;
  group: THREE.Group;
  pos: THREE.Vector3;
  radius: number;
  rotSpeed: THREE.Vector3;
  oreBlock: BlockIdValue;
  oreName: string;
  accentColor: string;
  hp: number;
  maxHp: number;
  remainingHarvests: number;
  depleted: boolean;
}

export interface OrbitalSpaceScene {
  group: THREE.Group;
  planetGlobe: THREE.Mesh;
  cloudSphere: THREE.Mesh;
  asteroids: OrbitalAsteroidEntity[];
  dispose: () => void;
}

function createOrbitalPlanetTexture(planetCfg: PlanetConfig): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  const sR = Math.round(planetCfg.surfaceTint[0] * 210);
  const sG = Math.round(planetCfg.surfaceTint[1] * 210);
  const sB = Math.round(planetCfg.surfaceTint[2] * 210);
  const rR = Math.round(planetCfg.rockTint[0] * 165);
  const rG = Math.round(planetCfg.rockTint[1] * 165);
  const rB = Math.round(planetCfg.rockTint[2] * 165);

  const skyCol = new THREE.Color(planetCfg.daySkyHex);
  const oceanR = Math.round(skyCol.r * 135);
  const oceanG = Math.round(skyCol.g * 145);
  const oceanB = Math.round(skyCol.b * 175);

  // Deterministic procedural continents + craters + polar ice caps
  const seed = planetCfg.seed;
  const hash = (x: number, y: number) => {
    let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 1442695041);
    n = (n ^ (n >>> 13)) | 0;
    n = Math.imul(n, 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  };
  const vnoise = (x: number, y: number) => {
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    const xf = x - xi;
    const yf = y - yi;
    const u = xf * xf * (3 - 2 * xf);
    const v = yf * yf * (3 - 2 * yf);
    const a = hash(xi, yi);
    const b = hash(xi + 1, yi);
    const c = hash(xi, yi + 1);
    const d = hash(xi + 1, yi + 1);
    return (a + (b - a) * u) * (1 - v) + (c + (d - c) * u) * v;
  };

  for (let y = 0; y < 256; y += 2) {
    const lat = Math.abs(y / 256 - 0.5) * 2;
    for (let x = 0; x < 512; x += 2) {
      const n =
        vnoise(x * 0.025, y * 0.025) * 0.55 +
        vnoise(x * 0.06, y * 0.06) * 0.3 +
        vnoise(x * 0.14, y * 0.14) * 0.15;

      let r: number;
      let g: number;
      let b: number;

      if (lat > 0.82 - n * 0.14) {
        // Polar frost caps
        r = 220;
        g = 235;
        b = 248;
      } else if (n > 0.56) {
        const lift = (n - 0.56) * 1.4;
        r = Math.min(255, Math.round(sR * (0.85 + lift * 0.45)));
        g = Math.min(255, Math.round(sG * (0.85 + lift * 0.45)));
        b = Math.min(255, Math.round(sB * (0.85 + lift * 0.45)));
      } else if (n > 0.42) {
        r = rR;
        g = rG;
        b = rB;
      } else {
        r = oceanR;
        g = oceanG;
        b = oceanB;
      }

      ctx.fillStyle = `rgb(${r},${g},${b})`;
      ctx.fillRect(x, y, 2, 2);
    }
  }

  // Subtle atmospheric cloud swirls
  ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
  for (let i = 0; i < 26; i++) {
    const cx = hash(i, 19) * 512;
    const cy = 28 + hash(i, 41) * 200;
    const rx = 28 + hash(i, 73) * 65;
    const ry = 5 + hash(i, 97) * 12;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, (hash(i, 101) - 0.5) * 0.3, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

export function createOrbitalSpaceScene(planetCfg: PlanetConfig): OrbitalSpaceScene {
  const group = new THREE.Group();
  group.name = `orbital-space-${planetCfg.id}`;

  // 1. Giant Textured Planet Globe hovering beneath the orbital sector
  const planetTex = createOrbitalPlanetTexture(planetCfg);
  const planetGeo = new THREE.SphereGeometry(122, 42, 32);
  const planetMat = new THREE.MeshStandardMaterial({
    map: planetTex,
    roughness: 0.85,
    metalness: 0.05,
    emissive: new THREE.Color(planetCfg.daySkyHex).multiplyScalar(0.16),
  });
  const planetGlobe = new THREE.Mesh(planetGeo, planetMat);
  planetGlobe.position.set(0, -162, 0);
  group.add(planetGlobe);

  // Subtle upper cloud shimmer layer
  const cloudGeo = new THREE.SphereGeometry(123.6, 32, 24);
  const cloudMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.09,
    roughness: 1,
    depthWrite: false,
  });
  const cloudSphere = new THREE.Mesh(cloudGeo, cloudMat);
  cloudSphere.position.copy(planetGlobe.position);
  group.add(cloudSphere);

  // Translucent Atmospheric Limb Halo
  const haloGeo = new THREE.SphereGeometry(128, 32, 24);
  const haloMat = new THREE.MeshBasicMaterial({
    color: planetCfg.hemiSkyHex,
    transparent: true,
    opacity: 0.18,
    blending: THREE.AdditiveBlending,
    side: THREE.BackSide,
    depthWrite: false,
  });
  const haloMesh = new THREE.Mesh(haloGeo, haloMat);
  haloMesh.position.copy(planetGlobe.position);
  group.add(haloMesh);

  // Distant decorative planetary ring for gas-bordered worlds
  const pRingGeo = new THREE.RingGeometry(156, 198, 48);
  const pRingMat = new THREE.MeshBasicMaterial({
    color: planetCfg.ringColor,
    transparent: true,
    opacity: 0.18,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const pRing = new THREE.Mesh(pRingGeo, pRingMat);
  pRing.position.copy(planetGlobe.position);
  pRing.rotation.x = Math.PI / 2.25;
  pRing.rotation.y = 0.22;
  group.add(pRing);

  // 2. Mineable 3D Space Asteroids around the orbital belt (Empyrion-style rich space mining)
  const asteroids: OrbitalAsteroidEntity[] = [];
  const orePool: Array<{ block: BlockIdValue; name: string; color: string }> = [
    { block: BlockId.TITANIUM_ORE, name: 'Asteroide de Titânio', color: '#93c5fd' },
    { block: BlockId.ENERGY_CRYSTAL, name: 'Asteroide de Cristal', color: '#22d3ee' },
    { block: BlockId.GOLD_ORE, name: 'Asteroide de Ouro Estelar', color: '#facc15' },
    { block: BlockId.OXYGEN_ICE, name: 'Cometa de Gelo O₂', color: '#7dd3fc' },
  ];

  const asteroidConfigs = [
    { angle: 0.45, dist: 58, y: 16, r: 4.4, oreIdx: 0 },
    { angle: 1.15, dist: 76, y: 8, r: 5.2, oreIdx: 1 },
    { angle: 1.85, dist: 64, y: 24, r: 4.1, oreIdx: 2 },
    { angle: 2.55, dist: 88, y: 14, r: 5.6, oreIdx: 0 },
    { angle: 3.3, dist: 72, y: 28, r: 4.5, oreIdx: 3 },
    { angle: 4.05, dist: 94, y: 6, r: 5.4, oreIdx: 2 },
    { angle: 4.85, dist: 68, y: 20, r: 4.6, oreIdx: 1 },
    { angle: 5.55, dist: 82, y: 12, r: 5.0, oreIdx: 2 },
    { angle: 0.1, dist: 108, y: 30, r: 6.2, oreIdx: 1 },
  ];

  const rockMat = new THREE.MeshStandardMaterial({
    color: 0x57534e,
    roughness: 0.92,
    metalness: 0.14,
  });

  asteroidConfigs.forEach((cfg, idx) => {
    const ore = orePool[(cfg.oreIdx + planetCfg.seed) % orePool.length];
    const ax = Math.cos(cfg.angle) * cfg.dist;
    const az = Math.sin(cfg.angle) * cfg.dist;
    const ay = cfg.y;

    const aGroup = new THREE.Group();
    aGroup.position.set(ax, ay, az);

    // Main irregular faceted asteroid rock
    const mainRock = new THREE.Mesh(new THREE.DodecahedronGeometry(cfg.r, 1), rockMat);
    mainRock.scale.set(1.15, 0.85, 1.0);
    aGroup.add(mainRock);

    // Craggy secondary lobes
    const lobe1 = new THREE.Mesh(new THREE.DodecahedronGeometry(cfg.r * 0.56, 0), rockMat);
    lobe1.position.set(cfg.r * 0.62, cfg.r * 0.2, -cfg.r * 0.3);
    aGroup.add(lobe1);

    const lobe2 = new THREE.Mesh(new THREE.DodecahedronGeometry(cfg.r * 0.48, 0), rockMat);
    lobe2.position.set(-cfg.r * 0.58, -cfg.r * 0.28, cfg.r * 0.36);
    aGroup.add(lobe2);

    // Glowing mineral vein crystal clusters protruding from the rock
    const oreColor = new THREE.Color(ore.color);
    const oreMat = new THREE.MeshStandardMaterial({
      color: oreColor,
      emissive: oreColor,
      emissiveIntensity: 1.5,
      roughness: 0.22,
      metalness: 0.45,
    });

    for (let v = 0; v < 5; v++) {
      const va = (v * Math.PI * 2) / 5 + idx;
      const vein = new THREE.Mesh(new THREE.OctahedronGeometry(cfg.r * 0.24, 0), oreMat);
      vein.position.set(
        Math.cos(va) * cfg.r * 0.88,
        Math.sin(va * 1.7) * cfg.r * 0.48,
        Math.sin(va) * cfg.r * 0.88,
      );
      aGroup.add(vein);
    }

    const label = createHoloSignSprite(ore.name, 'Dispare ou Minere em EVA', ore.color, 300);
    label.scale.set(5.4, 1.25, 1);
    label.position.set(0, cfg.r + 2.4, 0);
    aGroup.add(label);

    group.add(aGroup);

    asteroids.push({
      id: `ast_${planetCfg.id}_${idx}`,
      group: aGroup,
      pos: new THREE.Vector3(ax, ay, az),
      radius: cfg.r * 1.25,
      rotSpeed: new THREE.Vector3(0.06 + (idx % 3) * 0.03, 0.09 + (idx % 2) * 0.04, 0.04),
      oreBlock: ore.block,
      oreName: ore.name,
      accentColor: ore.color,
      hp: 8,
      maxHp: 8,
      remainingHarvests: 4,
      depleted: false,
    });
  });

  return {
    group,
    planetGlobe,
    cloudSphere,
    asteroids,
    dispose: () => {
      planetTex.dispose();
      group.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else obj.material.dispose();
        } else if (obj instanceof THREE.Sprite) {
          (obj.material as THREE.SpriteMaterial).map?.dispose();
          obj.material.dispose();
        }
      });
    },
  };
}

/**
 * Composite 3D Underground Dungeon Visuals:
 * 1) Surface Entrance Gate with twin armored monolith pylons, glowing lintel, holographic title & skyward beacon.
 * 2) Underground Vault Reliquary Altar with stepped pedestal, rotating energy core, lock ring & warm chamber light.
 */
export interface DungeonVisualEntity {
  id: string;
  def: DungeonDefinition;
  layout: DungeonLayout;
  group: THREE.Group;
  beaconBeam: THREE.Mesh;
  vaultCore: THREE.Mesh;
  vaultRing: THREE.Mesh;
  vaultCoreMat: THREE.MeshStandardMaterial;
  vaultRingMat: THREE.MeshStandardMaterial;
  vaultLight: THREE.PointLight;
  vaultWorldPos: THREE.Vector3;
  entranceWorldPos: THREE.Vector3;
  setVaultState: (locked: boolean, cleared: boolean) => void;
  dispose: () => void;
}

export function createDungeonVisualModel(
  def: DungeonDefinition,
  layout: DungeonLayout,
  cleared: boolean,
): DungeonVisualEntity {
  const group = new THREE.Group();
  group.name = `dungeon-${def.id}`;

  const accent = new THREE.Color(def.accentColor);
  const darkStoneMat = new THREE.MeshStandardMaterial({
    color: 0x1e2436,
    roughness: 0.72,
    metalness: 0.45,
  });
  const alloyTrimMat = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    roughness: 0.36,
    metalness: 0.78,
  });
  const runeGlowMat = new THREE.MeshStandardMaterial({
    color: accent,
    emissive: accent,
    emissiveIntensity: cleared ? 0.35 : 2.0,
    roughness: 0.2,
  });

  // --- 1. Surface Entrance Gate (grounded at y = layout.entranceY + 1) ---
  const gateGroup = new THREE.Group();
  const entX = layout.entranceX + 0.5;
  const entY = layout.entranceY + 1;
  const entZ = layout.entranceZ + 0.5;
  gateGroup.position.set(entX, entY, entZ);

  // Twin armored entrance pillars framing the 3-wide stairwell
  for (const side of [-1.95, 1.95]) {
    const basePlinth = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.5, 1.3), darkStoneMat);
    basePlinth.position.set(side, 0.25, 0);
    basePlinth.castShadow = true;
    basePlinth.receiveShadow = true;
    gateGroup.add(basePlinth);

    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.82, 4.1, 0.92), darkStoneMat);
    pillar.position.set(side, 2.3, 0);
    pillar.castShadow = true;
    gateGroup.add(pillar);

    const runeStrip = new THREE.Mesh(new THREE.BoxGeometry(0.18, 3.2, 0.98), runeGlowMat);
    runeStrip.position.set(side * 0.88, 2.3, 0);
    gateGroup.add(runeStrip);

    const cap = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.38, 1.18), alloyTrimMat);
    cap.position.set(side, 4.45, 0);
    gateGroup.add(cap);
  }

  // Heavy overhead lintel & crest
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.78, 1.15), darkStoneMat);
  lintel.position.set(0, 4.82, 0);
  lintel.castShadow = true;
  gateGroup.add(lintel);

  const crest = new THREE.Mesh(new THREE.OctahedronGeometry(0.46, 0), runeGlowMat);
  crest.position.set(0, 5.55, 0);
  gateGroup.add(crest);

  // Holographic entrance plaque
  const gateLabel = createHoloSignSprite(
    def.name,
    `MASMORRA NV. ${def.tier} · DESÇA AS ESCADAS`,
    def.accentColor,
    380,
  );
  gateLabel.scale.set(5.4, 1.32, 1);
  gateLabel.position.set(0, 6.55, 0);
  gateGroup.add(gateLabel);

  // Subtle translucent skyward beacon (hidden once dungeon is cleared)
  const beamMat = new THREE.MeshBasicMaterial({
    color: accent,
    transparent: true,
    opacity: 0.2,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const beaconBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.65, 42, 8, 1, true), beamMat);
  beaconBeam.position.set(0, 25.5, 0);
  beaconBeam.visible = !cleared;
  gateGroup.add(beaconBeam);

  group.add(gateGroup);

  // --- 2. Underground Vault Reliquary Altar (grounded at y = layout.vaultY) ---
  const vaultGroup = new THREE.Group();
  const vx = layout.vaultX + 0.5;
  const vy = layout.vaultY;
  const vz = layout.vaultZ + 0.5;
  vaultGroup.position.set(vx, vy, vz);

  const daisBase = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 1.85, 0.34, 8), darkStoneMat);
  daisBase.position.set(0, 0.17, 0);
  daisBase.receiveShadow = true;
  vaultGroup.add(daisBase);

  const daisMid = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.28, 0.36, 8), alloyTrimMat);
  daisMid.position.set(0, 0.52, 0);
  vaultGroup.add(daisMid);

  const chestBody = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.72, 0.94), darkStoneMat);
  chestBody.position.set(0, 1.04, 0);
  chestBody.castShadow = true;
  vaultGroup.add(chestBody);

  const chestBands = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.22, 0.98), alloyTrimMat);
  chestBands.position.set(0, 1.08, 0);
  vaultGroup.add(chestBands);

  const vaultCoreMat = new THREE.MeshStandardMaterial({
    color: cleared ? 0x475569 : 0xf43f5e,
    emissive: cleared ? 0x1e293b : 0xe11d48,
    emissiveIntensity: cleared ? 0.25 : 2.2,
    roughness: 0.16,
    metalness: 0.3,
  });
  const vaultCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), vaultCoreMat);
  vaultCore.position.set(0, 2.02, 0);
  vaultGroup.add(vaultCore);

  const vaultRingMat = new THREE.MeshStandardMaterial({
    color: cleared ? 0x64748b : 0xf43f5e,
    emissive: cleared ? 0x334155 : 0xf43f5e,
    emissiveIntensity: cleared ? 0.2 : 1.7,
    roughness: 0.25,
    metalness: 0.7,
  });
  const vaultRing = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.06, 6, 20), vaultRingMat);
  vaultRing.position.set(0, 2.02, 0);
  vaultGroup.add(vaultRing);

  const vaultLight = new THREE.PointLight(cleared ? 0x64748b : accent.getHex(), cleared ? 0.5 : 2.6, 18, 1.5);
  vaultLight.position.set(0, 2.6, 0);
  vaultGroup.add(vaultLight);

  group.add(vaultGroup);

  const setVaultState = (locked: boolean, isCleared: boolean) => {
    beaconBeam.visible = !isCleared;
    if (isCleared) {
      vaultCoreMat.color.setHex(0x64748b);
      vaultCoreMat.emissive.setHex(0x1e293b);
      vaultCoreMat.emissiveIntensity = 0.25;
      vaultRingMat.color.setHex(0x64748b);
      vaultRingMat.emissive.setHex(0x334155);
      vaultRingMat.emissiveIntensity = 0.2;
      vaultLight.intensity = 0.6;
      vaultLight.color.setHex(0x94a3b8);
      runeGlowMat.emissiveIntensity = 0.35;
    } else if (locked) {
      vaultCoreMat.color.setHex(0xf43f5e);
      vaultCoreMat.emissive.setHex(0xe11d48);
      vaultCoreMat.emissiveIntensity = 2.2;
      vaultRingMat.color.setHex(0xfb7185);
      vaultRingMat.emissive.setHex(0xe11d48);
      vaultRingMat.emissiveIntensity = 1.8;
      vaultLight.intensity = 2.4;
      vaultLight.color.setHex(0xf43f5e);
      runeGlowMat.emissiveIntensity = 2.0;
    } else {
      vaultCoreMat.color.setHex(0xfacc15);
      vaultCoreMat.emissive.setHex(0x10b981);
      vaultCoreMat.emissiveIntensity = 2.4;
      vaultRingMat.color.setHex(0x34d399);
      vaultRingMat.emissive.setHex(0x10b981);
      vaultRingMat.emissiveIntensity = 2.0;
      vaultLight.intensity = 3.0;
      vaultLight.color.setHex(0x34d399);
      runeGlowMat.emissiveIntensity = 2.1;
    }
  };

  setVaultState(!cleared, cleared);

  return {
    id: def.id,
    def,
    layout,
    group,
    beaconBeam,
    vaultCore,
    vaultRing,
    vaultCoreMat,
    vaultRingMat,
    vaultLight,
    vaultWorldPos: new THREE.Vector3(vx, vy + 1.1, vz),
    entranceWorldPos: new THREE.Vector3(entX, entY + 1.0, entZ),
    setVaultState,
    dispose: () => {
      group.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else obj.material.dispose();
        } else if (obj instanceof THREE.Sprite) {
          (obj.material as THREE.SpriteMaterial).map?.dispose();
          obj.material.dispose();
        }
      });
    },
  };
}

/**
 * Composite 3D Explorable Orbital Sites floating in True Orbital Space.
 * 5 distinct architectural silhouettes: wreckage, relay, mining_rig, monolith, fuel_depot.
 */
export interface OrbitalSiteEntity {
  id: string;
  def: OrbitalSiteDefinition;
  group: THREE.Group;
  rotator: THREE.Group;
  coreMesh: THREE.Mesh;
  ringMesh: THREE.Mesh;
  beaconLight: THREE.PointLight;
  worldPos: THREE.Vector3;
  interactRadius: number;
  setSiteState: (locked: boolean, explored: boolean) => void;
  dispose: () => void;
}

export function createOrbitalSiteModel(def: OrbitalSiteDefinition, explored: boolean): OrbitalSiteEntity {
  const group = new THREE.Group();
  group.position.set(def.x, def.y, def.z);
  const rotator = new THREE.Group();
  group.add(rotator);

  const accentColor = new THREE.Color(def.accentColor);
  const hullLightMat = new THREE.MeshStandardMaterial({
    color: 0xdbeafe,
    roughness: 0.42,
    metalness: 0.46,
  });
  const hullDarkMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.54,
    metalness: 0.72,
  });
  const rustedTrimMat = new THREE.MeshStandardMaterial({
    color: 0xb45309,
    roughness: 0.68,
    metalness: 0.42,
  });
  const solarMat = new THREE.MeshStandardMaterial({
    color: 0x0ea5e9,
    emissive: 0x0369a1,
    emissiveIntensity: 0.55,
    roughness: 0.16,
    metalness: 0.82,
  });
  const obsidianMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.24,
    metalness: 0.85,
  });
  const asteroidMat = new THREE.MeshStandardMaterial({
    color: 0x57534e,
    roughness: 0.88,
    metalness: 0.14,
  });

  const coreMat = new THREE.MeshStandardMaterial({
    color: explored ? 0x64748b : accentColor.getHex(),
    emissive: explored ? 0x1e293b : accentColor.getHex(),
    emissiveIntensity: explored ? 0.25 : 2.3,
    roughness: 0.18,
    metalness: 0.28,
  });
  const ringMat = new THREE.MeshStandardMaterial({
    color: explored ? 0x475569 : accentColor.getHex(),
    emissive: explored ? 0x1e293b : accentColor.getHex(),
    emissiveIntensity: explored ? 0.2 : 1.7,
    roughness: 0.28,
    metalness: 0.65,
  });

  let coreMesh: THREE.Mesh;
  let ringMesh: THREE.Mesh;

  if (def.kind === 'wreckage') {
    // Broken star freighter hull sections angled in zero-G + exposed rib trusses + salvage pods
    const bowHull = new THREE.Mesh(new THREE.BoxGeometry(5.2, 3.2, 11.5), hullLightMat);
    bowHull.position.set(-2.2, 0.4, -2.5);
    bowHull.rotation.set(0.18, 0.24, -0.22);
    group.add(bowHull);

    const sternHull = new THREE.Mesh(new THREE.BoxGeometry(4.8, 3.4, 8.2), hullDarkMat);
    sternHull.position.set(3.4, -1.2, 5.2);
    sternHull.rotation.set(-0.24, -0.32, 0.34);
    group.add(sternHull);

    // Structural spine trusses connecting the fracture
    for (let i = -2; i <= 2; i++) {
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.45, 2.8, 0.45), rustedTrimMat);
      rib.position.set(i * 1.1, -0.3 + i * 0.2, i * 1.4);
      rib.rotation.z = 0.4 * i;
      group.add(rib);
    }

    // Drifting cargo containers
    for (const [cx, cy, cz] of [
      [-6.5, 2.2, 3.1],
      [6.8, 2.5, -3.4],
      [-2.8, -3.5, 6.0],
    ]) {
      const pod = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.5, 2.8), rustedTrimMat);
      pod.position.set(cx, cy, cz);
      pod.rotation.set(cx * 0.1, cy * 0.2, cz * 0.15);
      rotator.add(pod);
    }

    coreMesh = new THREE.Mesh(new THREE.OctahedronGeometry(1.15, 0), coreMat);
    coreMesh.position.set(0.5, 2.8, 0.5);
    rotator.add(coreMesh);

    ringMesh = new THREE.Mesh(new THREE.TorusGeometry(2.4, 0.16, 8, 24), ringMat);
    ringMesh.position.set(0.5, 2.8, 0.5);
    rotator.add(ringMesh);
  } else if (def.kind === 'relay') {
    // Deep-space research satellite with dual solar wings & rotating telemetry dish
    const bus = new THREE.Mesh(new THREE.OctahedronGeometry(2.6, 1), hullDarkMat);
    group.add(bus);

    const collar = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 2.1, 4.6, 8), hullLightMat);
    group.add(collar);

    // Dual large solar wing arrays
    for (const side of [-1, 1]) {
      const boom = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.35, 0.35), hullDarkMat);
      boom.position.set(side * 6.8, 0, 0);
      group.add(boom);

      const panelA = new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.16, 3.6), solarMat);
      panelA.position.set(side * 7.2, 0.15, 0);
      panelA.rotation.x = 0.28;
      group.add(panelA);
    }

    // Parabolic dish on rotating mount
    const dish = new THREE.Mesh(new THREE.ConeGeometry(3.2, 1.4, 16, 1, true), hullLightMat);
    dish.position.set(0, 3.5, 0);
    dish.rotation.x = Math.PI;
    rotator.add(dish);

    const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.24, 3.6, 6), hullDarkMat);
    spire.position.set(0, 4.6, 0);
    rotator.add(spire);

    coreMesh = new THREE.Mesh(new THREE.SphereGeometry(0.95, 14, 12), coreMat);
    coreMesh.position.set(0, 6.4, 0);
    rotator.add(coreMesh);

    ringMesh = new THREE.Mesh(new THREE.TorusGeometry(3.6, 0.16, 8, 28), ringMat);
    ringMesh.rotation.x = Math.PI / 2;
    rotator.add(ringMesh);
  } else if (def.kind === 'mining_rig') {
    // Industrial orbital extractor clamping a crystal-veined asteroid core
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(4.2, 1), asteroidMat);
    rock.scale.set(1.1, 0.85, 1.0);
    group.add(rock);

    // 4 industrial clamping arms around the asteroid
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const arm = new THREE.Group();
      arm.rotation.y = a;

      const strut = new THREE.Mesh(new THREE.BoxGeometry(0.85, 7.6, 0.85), rustedTrimMat);
      strut.position.set(5.2, 0.4, 0);
      arm.add(strut);

      const clampTop = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.75, 1.1), hullDarkMat);
      clampTop.position.set(3.8, 3.8, 0);
      arm.add(clampTop);

      const clampBot = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.75, 1.1), hullDarkMat);
      clampBot.position.set(3.8, -3.2, 0);
      arm.add(clampBot);

      group.add(arm);
    }

    const drillTower = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.9, 5.2, 8), hullLightMat);
    drillTower.position.set(0, 5.6, 0);
    group.add(drillTower);

    coreMesh = new THREE.Mesh(new THREE.OctahedronGeometry(1.35, 0), coreMat);
    coreMesh.position.set(0, 8.8, 0);
    rotator.add(coreMesh);

    ringMesh = new THREE.Mesh(new THREE.TorusGeometry(5.6, 0.24, 8, 28), ringMat);
    ringMesh.rotation.x = Math.PI / 2;
    ringMesh.position.set(0, 4.1, 0);
    rotator.add(ringMesh);
  } else if (def.kind === 'monolith') {
    // Enigmatic ancient orbital relic with obsidian obelisk shards & nested quantum rings
    const monolithCore = new THREE.Mesh(new THREE.OctahedronGeometry(2.2, 0), coreMat);
    rotator.add(monolithCore);
    coreMesh = monolithCore;

    ringMesh = new THREE.Mesh(new THREE.TorusGeometry(6.4, 0.34, 8, 32), ringMat);
    rotator.add(ringMesh);

    const outerHalo = new THREE.Mesh(new THREE.TorusGeometry(8.2, 0.22, 6, 36), obsidianMat);
    outerHalo.rotation.x = Math.PI / 3;
    outerHalo.rotation.y = Math.PI / 4;
    rotator.add(outerHalo);

    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const obelisk = new THREE.Mesh(new THREE.BoxGeometry(1.4, 7.2, 1.4), obsidianMat);
      obelisk.position.set(Math.cos(a) * 5.2, (i % 2 === 0 ? 1 : -1) * 1.4, Math.sin(a) * 5.2);
      obelisk.rotation.z = (i % 2 === 0 ? -1 : 1) * 0.22;
      group.add(obelisk);
    }
  } else {
    // fuel_depot: Pressurized orbital fuel tanks + central docking cross + beacon
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.4, 5.6, 10), hullDarkMat);
    group.add(hub);

    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const tank = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.35, 6.2, 10), hullLightMat);
      tank.position.set(Math.cos(a) * 4.4, 0, Math.sin(a) * 4.4);
      group.add(tank);

      const capTop = new THREE.Mesh(new THREE.SphereGeometry(1.35, 10, 8), rustedTrimMat);
      capTop.position.set(Math.cos(a) * 4.4, 3.1, Math.sin(a) * 4.4);
      group.add(capTop);

      const capBot = new THREE.Mesh(new THREE.SphereGeometry(1.35, 10, 8), rustedTrimMat);
      capBot.position.set(Math.cos(a) * 4.4, -3.1, Math.sin(a) * 4.4);
      group.add(capBot);

      const pipe = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.55, 0.55), hullDarkMat);
      pipe.position.set(Math.cos(a) * 2.4, 0, Math.sin(a) * 2.4);
      pipe.rotation.y = -a;
      group.add(pipe);
    }

    coreMesh = new THREE.Mesh(new THREE.OctahedronGeometry(1.15, 0), coreMat);
    coreMesh.position.set(0, 4.4, 0);
    rotator.add(coreMesh);

    ringMesh = new THREE.Mesh(new THREE.TorusGeometry(4.8, 0.2, 8, 28), ringMat);
    ringMesh.rotation.x = Math.PI / 2;
    ringMesh.position.set(0, 4.4, 0);
    rotator.add(ringMesh);
  }

  // Holographic site label floating above the structure
  const sign = createHoloSignSprite(
    def.name.split('·')[0].trim(),
    def.guardians.length > 0 ? 'Local Orbital · Guardado · E' : 'Local Orbital · Explorar (E)',
    def.accentColor,
    360,
  );
  sign.position.set(0, 10.5, 0);
  sign.scale.set(9.5, 2.2, 1);
  group.add(sign);

  const beaconLight = new THREE.PointLight(
    explored ? 0x64748b : accentColor.getHex(),
    explored ? 0.6 : 3.2,
    46,
    1.2,
  );
  beaconLight.position.set(0, 6.2, 0);
  group.add(beaconLight);

  const setSiteState = (locked: boolean, isExplored: boolean) => {
    if (isExplored) {
      coreMat.color.setHex(0x64748b);
      coreMat.emissive.setHex(0x1e293b);
      coreMat.emissiveIntensity = 0.25;
      ringMat.color.setHex(0x475569);
      ringMat.emissive.setHex(0x1e293b);
      ringMat.emissiveIntensity = 0.2;
      beaconLight.intensity = 0.5;
      beaconLight.color.setHex(0x94a3b8);
    } else if (locked) {
      coreMat.color.setHex(0xf43f5e);
      coreMat.emissive.setHex(0xe11d48);
      coreMat.emissiveIntensity = 2.4;
      ringMat.color.setHex(0xfb7185);
      ringMat.emissive.setHex(0xe11d48);
      ringMat.emissiveIntensity = 1.9;
      beaconLight.intensity = 3.2;
      beaconLight.color.setHex(0xf43f5e);
    } else {
      coreMat.color.copy(accentColor);
      coreMat.emissive.copy(accentColor);
      coreMat.emissiveIntensity = 2.3;
      ringMat.color.copy(accentColor);
      ringMat.emissive.copy(accentColor);
      ringMat.emissiveIntensity = 1.7;
      beaconLight.intensity = 3.2;
      beaconLight.color.copy(accentColor);
    }
  };

  setSiteState(def.guardians.length > 0 && !explored, explored);

  return {
    id: def.id,
    def,
    group,
    rotator,
    coreMesh,
    ringMesh,
    beaconLight,
    worldPos: new THREE.Vector3(def.x, def.y, def.z),
    interactRadius: 19.5,
    setSiteState,
    dispose: () => {
      group.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else obj.material.dispose();
        } else if (obj instanceof THREE.Sprite) {
          (obj.material as THREE.SpriteMaterial).map?.dispose();
          obj.material.dispose();
        }
      });
    },
  };
}

/**
 * Multi-stage 3D Crop Visual Entity for Planetary & Hydroponic Farming
 */
export interface CropVisualEntity {
  key: string;
  cropId: CropId;
  group: THREE.Group;
  plantGroup: THREE.Group;
  matureGroup: THREE.Group;
  soilMat: THREE.MeshStandardMaterial;
  accentMat: THREE.MeshStandardMaterial;
  stage: number;
  watered: boolean;
  worldPos: THREE.Vector3;
  dispose: () => void;
}

const CROP_VISUAL_PALETTES: Record<CropId, { stem: number; leaf: number; accent: number }> = {
  fungo: { stem: 0x15803d, leaf: 0x10b981, accent: 0x34d399 },
  fruta: { stem: 0x4d7c0f, leaf: 0x65a30d, accent: 0xf59e0b },
  alga: { stem: 0x0e7490, leaf: 0x06b6d4, accent: 0x38bdf8 },
  angelita: { stem: 0x6b21a8, leaf: 0xa855f7, accent: 0xe879f9 },
  parsnip: { stem: 0x15803d, leaf: 0x4ade80, accent: 0xfde68a },
  strawberry: { stem: 0x166534, leaf: 0x22c55e, accent: 0xf43f5e },
  blueberry: { stem: 0x166534, leaf: 0x16a34a, accent: 0x60a5fa },
  melon: { stem: 0x15803d, leaf: 0x4ade80, accent: 0xf472b6 },
  pumpkin: { stem: 0x3f6212, leaf: 0x65a30d, accent: 0xf97316 },
  starfruit: { stem: 0x0f766e, leaf: 0x14b8a6, accent: 0xfacc15 },
};

export function createCropVisualModel(
  key: string,
  cropId: CropId,
  x: number,
  y: number,
  z: number,
  stage: number,
  watered: boolean,
): CropVisualEntity {
  const group = new THREE.Group();
  group.position.set(x + 0.5, y, z + 0.5);

  const palette = CROP_VISUAL_PALETTES[cropId] ?? CROP_VISUAL_PALETTES.fungo;

  const soilMat = new THREE.MeshStandardMaterial({
    color: watered ? 0x1f3a44 : 0x5c4636,
    roughness: watered ? 0.45 : 0.92,
    metalness: 0.05,
  });
  const stemMat = new THREE.MeshStandardMaterial({
    color: palette.stem,
    roughness: 0.72,
    metalness: 0.05,
  });
  const leafMat = new THREE.MeshStandardMaterial({
    color: palette.leaf,
    emissive: palette.leaf,
    emissiveIntensity: 0.2,
    roughness: 0.55,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: palette.accent,
    emissive: palette.accent,
    emissiveIntensity: stage >= 3 ? 1.55 : 0.4,
    roughness: 0.25,
    metalness: cropId === 'angelita' || cropId === 'starfruit' ? 0.45 : 0.12,
  });

  // Tilled soil / hydroponic bed pad
  const mound = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.08, 0.86), soilMat);
  mound.position.set(0, 0.04, 0);
  mound.receiveShadow = true;
  group.add(mound);

  const plantGroup = new THREE.Group();
  plantGroup.position.set(0, 0.07, 0);
  group.add(plantGroup);

  const matureGroup = new THREE.Group();
  plantGroup.add(matureGroup);

  const offsets: Array<[number, number, number]> = [
    [-0.19, -0.17, 0.92],
    [0.2, -0.15, 1.0],
    [-0.14, 0.2, 0.88],
    [0.18, 0.19, 1.06],
  ];

  if (cropId === 'melon' || cropId === 'pumpkin') {
    // Large centerpiece Stardew vine crop (Melon or Pumpkin)
    for (let i = 0; i < 4; i++) {
      const ang = (i * Math.PI) / 2 + 0.4;
      const vine = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.05, 0.12), stemMat);
      vine.position.set(Math.cos(ang) * 0.22, 0.04, Math.sin(ang) * 0.22);
      vine.rotation.y = ang;
      plantGroup.add(vine);

      const leaf = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.04, 0.18), leafMat);
      leaf.position.set(Math.cos(ang) * 0.34, 0.08, Math.sin(ang) * 0.34);
      leaf.rotation.y = ang + 0.3;
      plantGroup.add(leaf);
    }
    const coreRadius = cropId === 'pumpkin' ? 0.26 : 0.24;
    const fruitBody = new THREE.Mesh(
      cropId === 'pumpkin'
        ? new THREE.CylinderGeometry(coreRadius * 0.92, coreRadius, 0.34, 8)
        : new THREE.DodecahedronGeometry(coreRadius, 1),
      accentMat,
    );
    fruitBody.position.set(0, 0.2, 0);
    matureGroup.add(fruitBody);

    const topStem = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.05, 0.12, 6), stemMat);
    topStem.position.set(0, 0.41, 0);
    matureGroup.add(topStem);
  } else if (cropId === 'starfruit') {
    // Glowing golden starfruit pedestal plant
    for (let i = 0; i < 4; i++) {
      const ang = (i * Math.PI) / 2;
      const frond = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.42, 4), leafMat);
      frond.position.set(Math.cos(ang) * 0.18, 0.18, Math.sin(ang) * 0.18);
      frond.rotation.z = -Math.cos(ang) * 0.5;
      frond.rotation.x = Math.sin(ang) * 0.5;
      plantGroup.add(frond);
    }
    const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, 0.34, 6), stemMat);
    stalk.position.set(0, 0.17, 0);
    plantGroup.add(stalk);

    const star1 = new THREE.Mesh(new THREE.OctahedronGeometry(0.21, 0), accentMat);
    star1.position.set(0, 0.44, 0);
    matureGroup.add(star1);

    const star2 = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), accentMat);
    star2.position.set(0, 0.44, 0);
    star2.rotation.y = Math.PI / 4;
    star2.rotation.z = Math.PI / 4;
    matureGroup.add(star2);
  } else {
    for (let i = 0; i < offsets.length; i++) {
      const [ox, oz, scaleH] = offsets[i];
      if (cropId === 'fungo') {
        const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, 0.42 * scaleH, 6), stemMat);
        stalk.position.set(ox, 0.21 * scaleH, oz);
        plantGroup.add(stalk);

        const cap = new THREE.Mesh(new THREE.ConeGeometry(0.14 * scaleH, 0.16, 7), leafMat);
        cap.position.set(ox, 0.44 * scaleH, oz);
        plantGroup.add(cap);

        const spore = new THREE.Mesh(new THREE.OctahedronGeometry(0.075, 0), accentMat);
        spore.position.set(ox, 0.56 * scaleH, oz);
        matureGroup.add(spore);
      } else if (cropId === 'parsnip') {
        // Creamy tapered parsnip root peeking out of soil + lush green top
        const root = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.22, 6), accentMat);
        root.rotation.x = Math.PI;
        root.position.set(ox, 0.11, oz);
        matureGroup.add(root);

        for (let l = 0; l < 2; l++) {
          const leaf = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.34 * scaleH, 0.03), leafMat);
          leaf.position.set(ox, 0.26 * scaleH, oz);
          leaf.rotation.y = l * 1.4 + i;
          leaf.rotation.z = (l === 0 ? 1 : -1) * 0.24;
          plantGroup.add(leaf);
        }
      } else if (cropId === 'strawberry' || cropId === 'blueberry') {
        // Leafy bush with clusters of bright berries (regrows!)
        const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(0.16 * scaleH, 0), leafMat);
        bush.position.set(ox, 0.22 * scaleH, oz);
        plantGroup.add(bush);

        const berryCount = cropId === 'blueberry' ? 3 : 2;
        for (let b = 0; b < berryCount; b++) {
          const bAng = b * 2.1 + i;
          const berry = new THREE.Mesh(
            cropId === 'strawberry'
              ? new THREE.ConeGeometry(0.055, 0.095, 5)
              : new THREE.SphereGeometry(0.052, 7, 5),
            accentMat,
          );
          if (cropId === 'strawberry') berry.rotation.x = Math.PI;
          berry.position.set(
            ox + Math.cos(bAng) * 0.11,
            0.26 * scaleH + (b % 2) * 0.08,
            oz + Math.sin(bAng) * 0.11,
          );
          matureGroup.add(berry);
        }
      } else if (cropId === 'fruta') {
        const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.042, 0.5 * scaleH, 6), stemMat);
        stem.position.set(ox, 0.25 * scaleH, oz);
        plantGroup.add(stem);

        const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(0.15 * scaleH, 0), leafMat);
        bush.position.set(ox, 0.45 * scaleH, oz);
        plantGroup.add(bush);

        const fruit = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 6), accentMat);
        fruit.position.set(ox * 1.15, 0.54 * scaleH, oz * 1.15);
        matureGroup.add(fruit);
      } else if (cropId === 'alga') {
        const blade = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.62 * scaleH, 0.035), leafMat);
        blade.position.set(ox, 0.31 * scaleH, oz);
        blade.rotation.y = i * 0.9;
        blade.rotation.z = (i % 2 === 0 ? 1 : -1) * 0.14;
        plantGroup.add(blade);

        const bubble = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), accentMat);
        bubble.position.set(ox, 0.66 * scaleH, oz);
        matureGroup.add(bubble);
      } else {
        const shardBase = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.06, 0.48 * scaleH, 5), stemMat);
        shardBase.position.set(ox, 0.24 * scaleH, oz);
        plantGroup.add(shardBase);

        const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.12 * scaleH, 0), accentMat);
        crystal.scale.set(0.75, 1.5, 0.75);
        crystal.position.set(ox, 0.56 * scaleH, oz);
        matureGroup.add(crystal);
      }
    }
  }

  const entity: CropVisualEntity = {
    key,
    cropId,
    group,
    plantGroup,
    matureGroup,
    soilMat,
    accentMat,
    stage: -1,
    watered: !watered,
    worldPos: new THREE.Vector3(x + 0.5, y + 0.45, z + 0.5),
    dispose: () => {
      group.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else obj.material.dispose();
        }
      });
    },
  };

  updateCropVisualModel(entity, stage, watered);
  return entity;
}

export function updateCropVisualModel(
  entity: CropVisualEntity,
  stage: number,
  watered: boolean,
) {
  if (entity.stage !== stage) {
    entity.stage = stage;
    const scaleY = stage === 0 ? 0.26 : stage === 1 ? 0.56 : stage === 2 ? 0.84 : 1.08;
    const scaleXZ = stage === 0 ? 0.45 : stage === 1 ? 0.72 : stage === 2 ? 0.92 : 1.06;
    entity.plantGroup.scale.set(scaleXZ, scaleY, scaleXZ);
    entity.matureGroup.visible = stage >= 2;
    entity.accentMat.emissiveIntensity = stage >= 3 ? 1.75 : stage >= 2 ? 0.6 : 0.15;
  }
  if (entity.watered !== watered) {
    entity.watered = watered;
    entity.soilMat.color.setHex(watered ? 0x1a3b47 : 0x5c4636);
    entity.soilMat.roughness = watered ? 0.4 : 0.92;
  }
}

/**
 * 3D Voxel Farm Animal (Stardew Ranching: Chicken, Cow, Sheep, Pig)
 */
export interface FarmAnimalEntity {
  id: string;
  species: FarmAnimalSpecies;
  group: THREE.Group;
  bodyGroup: THREE.Group;
  headGroup: THREE.Group;
  legs: THREE.Mesh[];
  readyIndicator: THREE.Mesh;
  worldPos: THREE.Vector3;
  yaw: number;
  targetX: number;
  targetZ: number;
  wanderTimer: number;
  walkPhase: number;
  heartPopTimer: number;
  dispose: () => void;
}

export function createFarmAnimalModel(animal: FarmAnimalData): FarmAnimalEntity {
  const spec = FARM_ANIMAL_SPECS[animal.species];
  const group = new THREE.Group();
  group.position.set(animal.x, animal.y, animal.z);

  const bodyGroup = new THREE.Group();
  group.add(bodyGroup);

  const headGroup = new THREE.Group();
  bodyGroup.add(headGroup);

  const bodyMat = new THREE.MeshStandardMaterial({
    color: spec.bodyColor,
    roughness: 0.72,
    metalness: 0.04,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: spec.trimColor,
    roughness: 0.6,
    metalness: 0.08,
  });
  const eyeMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.25,
  });
  const beakOrHoofMat = new THREE.MeshStandardMaterial({
    color: animal.species === 'chicken' ? 0xf59e0b : 0x334155,
    roughness: 0.55,
  });

  const legs: THREE.Mesh[] = [];
  let indicatorY = 1.35;

  if (animal.species === 'chicken') {
    // Compact cute voxel chicken
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.36, 0.52), bodyMat);
    torso.position.set(0, 0.38, 0);
    torso.castShadow = true;
    bodyGroup.add(torso);

    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.2, 0.16), bodyMat);
    tail.position.set(0, 0.48, -0.3);
    tail.rotation.x = 0.35;
    bodyGroup.add(tail);

    // Wings
    for (const sx of [-1, 1]) {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.22, 0.34), bodyMat);
      wing.position.set(sx * 0.24, 0.38, 0);
      bodyGroup.add(wing);
    }

    headGroup.position.set(0, 0.58, 0.22);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.26, 0.26), bodyMat);
    headGroup.add(head);

    const comb = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.12, 0.18), trimMat);
    comb.position.set(0, 0.17, 0.02);
    headGroup.add(comb);

    const beak = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.07, 0.14), beakOrHoofMat);
    beak.position.set(0, -0.02, 0.18);
    headGroup.add(beak);

    for (const sx of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.05, 0.04), eyeMat);
      eye.position.set(sx * 0.13, 0.04, 0.06);
      headGroup.add(eye);
    }

    for (const sx of [-0.1, 0.1]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.22, 0.06), beakOrHoofMat);
      leg.position.set(sx, 0.11, 0);
      bodyGroup.add(leg);
      legs.push(leg);
    }
    indicatorY = 1.05;
  } else if (animal.species === 'cow') {
    // Spotted Lunar Cow
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.62, 1.18), bodyMat);
    torso.position.set(0, 0.72, 0);
    torso.castShadow = true;
    bodyGroup.add(torso);

    // Spots
    const spot1 = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.26, 0.36), trimMat);
    spot1.position.set(0, 0.8, 0.18);
    bodyGroup.add(spot1);
    const spot2 = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.24, 0.3), trimMat);
    spot2.position.set(0, 0.65, -0.34);
    bodyGroup.add(spot2);

    headGroup.position.set(0, 0.92, 0.68);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.44, 0.44), bodyMat);
    headGroup.add(head);

    const snout = new THREE.Mesh(
      new THREE.BoxGeometry(0.38, 0.2, 0.16),
      new THREE.MeshStandardMaterial({ color: 0xfda4af, roughness: 0.7 }),
    );
    snout.position.set(0, -0.09, 0.24);
    headGroup.add(snout);

    for (const sx of [-1, 1]) {
      const horn = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.16, 0.08), beakOrHoofMat);
      horn.position.set(sx * 0.22, 0.24, -0.04);
      headGroup.add(horn);
      const eye = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.06, 0.05), eyeMat);
      eye.position.set(sx * 0.16, 0.06, 0.22);
      headGroup.add(eye);
    }

    const legCoords: Array<[number, number]> = [
      [-0.24, 0.38],
      [0.24, 0.38],
      [-0.24, -0.38],
      [0.24, -0.38],
    ];
    for (const [lx, lz] of legCoords) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.44, 0.16), trimMat);
      leg.position.set(lx, 0.22, lz);
      bodyGroup.add(leg);
      legs.push(leg);
    }
    indicatorY = 1.6;
  } else if (animal.species === 'sheep') {
    // Fluffy Nebula Sheep
    const woolMat = new THREE.MeshStandardMaterial({
      color: spec.bodyColor,
      emissive: 0xa855f7,
      emissiveIntensity: 0.15,
      roughness: 0.9,
    });
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.6, 0.96), woolMat);
    torso.position.set(0, 0.64, 0);
    torso.castShadow = true;
    bodyGroup.add(torso);

    const puff = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.44, 0.78), woolMat);
    puff.position.set(0, 0.66, 0);
    bodyGroup.add(puff);

    headGroup.position.set(0, 0.78, 0.56);
    const face = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.34, 0.36), trimMat);
    headGroup.add(face);
    const woolCap = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.14, 0.36), woolMat);
    woolCap.position.set(0, 0.18, -0.02);
    headGroup.add(woolCap);

    for (const sx of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.06, 0.05), eyeMat);
      eye.position.set(sx * 0.12, 0.03, 0.18);
      headGroup.add(eye);
    }

    const legCoords: Array<[number, number]> = [
      [-0.2, 0.3],
      [0.2, 0.3],
      [-0.2, -0.3],
      [0.2, -0.3],
    ];
    for (const [lx, lz] of legCoords) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.38, 0.14), trimMat);
      leg.position.set(lx, 0.19, lz);
      bodyGroup.add(leg);
      legs.push(leg);
    }
    indicatorY = 1.45;
  } else {
    // Pink Truffle Pig
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.52, 0.96), bodyMat);
    torso.position.set(0, 0.52, 0);
    torso.castShadow = true;
    bodyGroup.add(torso);

    headGroup.position.set(0, 0.6, 0.54);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.4, 0.4), bodyMat);
    headGroup.add(head);

    const snout = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, 0.14), trimMat);
    snout.position.set(0, -0.04, 0.22);
    headGroup.add(snout);

    for (const sx of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.06), trimMat);
      ear.position.set(sx * 0.2, 0.18, 0.02);
      headGroup.add(ear);
      const eye = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.06, 0.05), eyeMat);
      eye.position.set(sx * 0.14, 0.06, 0.2);
      headGroup.add(eye);
    }

    const legCoords: Array<[number, number]> = [
      [-0.2, 0.3],
      [0.2, 0.3],
      [-0.2, -0.3],
      [0.2, -0.3],
    ];
    for (const [lx, lz] of legCoords) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.3, 0.15), trimMat);
      leg.position.set(lx, 0.15, lz);
      bodyGroup.add(leg);
      legs.push(leg);
    }
    indicatorY = 1.3;
  }

  // Floating golden sparkle indicator when produce (egg/milk/wool/truffle) is ready!
  const readyMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    emissive: 0xfacc15,
    emissiveIntensity: 1.65,
    roughness: 0.2,
    metalness: 0.4,
  });
  const readyIndicator = new THREE.Mesh(new THREE.OctahedronGeometry(0.15, 0), readyMat);
  readyIndicator.position.set(0, indicatorY, 0);
  readyIndicator.visible = animal.produceReady;
  group.add(readyIndicator);

  return {
    id: animal.id,
    species: animal.species,
    group,
    bodyGroup,
    headGroup,
    legs,
    readyIndicator,
    worldPos: new THREE.Vector3(animal.x, animal.y, animal.z),
    yaw: Math.random() * Math.PI * 2,
    targetX: animal.x,
    targetZ: animal.z,
    wanderTimer: 1.5 + Math.random() * 3.5,
    walkPhase: Math.random() * Math.PI * 2,
    heartPopTimer: 0,
    dispose: () => {
      group.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else obj.material.dispose();
        }
      });
    },
  };
}

export function updateFarmAnimalModel(
  entity: FarmAnimalEntity,
  animal: FarmAnimalData,
  timeSec: number,
  dt: number,
  isWalking: boolean,
) {
  entity.group.position.set(animal.x, animal.y, animal.z);
  entity.worldPos.set(animal.x, animal.y + 0.65, animal.z);
  entity.group.rotation.y = entity.yaw;

  if (isWalking) {
    entity.walkPhase += dt * 7.5;
  }
  const swing = isWalking ? Math.sin(entity.walkPhase) * 0.42 : 0;
  for (let i = 0; i < entity.legs.length; i++) {
    entity.legs[i].rotation.x = i % 2 === 0 ? swing : -swing;
  }

  // Happy hop right after petting
  if (entity.heartPopTimer > 0) {
    entity.heartPopTimer = Math.max(0, entity.heartPopTimer - dt);
    entity.bodyGroup.position.y = Math.abs(Math.sin(entity.heartPopTimer * 12)) * 0.22;
  } else {
    entity.bodyGroup.position.y = isWalking ? Math.abs(Math.sin(entity.walkPhase)) * 0.04 : 0;
  }

  // Gentle grazing head nod
  entity.headGroup.rotation.x = Math.sin(timeSec * 1.8 + entity.walkPhase * 0.3) * 0.1;

  // Floating golden produce-ready indicator
  entity.readyIndicator.visible = animal.produceReady;
  if (animal.produceReady) {
    entity.readyIndicator.rotation.y = timeSec * 2.4;
    const baseY =
      entity.species === 'cow'
        ? 1.65
        : entity.species === 'sheep'
          ? 1.5
          : entity.species === 'pig'
            ? 1.35
            : 1.1;
    entity.readyIndicator.position.y = baseY + Math.sin(timeSec * 4.2) * 0.1;
  }
}






