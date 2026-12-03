import * as THREE from 'three';
import * as BufferGeometryUtils from 'three/addons/utils/BufferGeometryUtils.js';
import {LANDING_PADS, MISSIONS} from '../data/catalog';
import type {
  ActiveWeather,
  GraphicsQuality,
  MissionWaypoint,
  TimeOfDay,
} from '../types';
import type {ProceduralTexturePack} from './ProceduralTextures';
import {createLivingCityFeatures} from './LivingCityFeatures';
import {createStreetscapeDetails} from './StreetscapeDetails';
import {createFrontierAssets} from './FrontierAssets';
import {createLandmarkBeautification} from './LandmarkBeautification';
import {createEasterEggsAndAssets} from './EasterEggsAndAssets';
import {createLivingSkyAndRail} from './LivingSkyAndRail';
import {
  createAirshowSpectacle,
  type RingBoostHit,
  type SmokeTrailMode,
} from './AirshowSpectacle';

export interface StaticBoxCollider {
  cx: number;
  cy: number;
  cz: number;
  hx: number;
  hy: number;
  hz: number;
  isPad?: boolean;
  padId?: string;
}

export interface CoastalWorldHandle {
  group: THREE.Group;
  colliders: StaticBoxCollider[];
  setTimeOfDay: (tod: TimeOfDay) => void;
  setTimeOfDayProgress: (progress: number) => void;
  setWeather: (weather: ActiveWeather) => void;
  getVisibilityKm: () => number;
  setQuality: (q: GraphicsQuality) => void;
  setMissionWaypoints: (waypoints: MissionWaypoint[], activeIndex: number) => void;
  setLightningCallback: (cb: ((distanceM: number, intensity: number) => void) | null) => void;
  getUfoPosition: (out: THREE.Vector3) => THREE.Vector3;
  setDispatchBeacon: (pos: THREE.Vector3 | null, colorHex?: number, showRescueBoat?: boolean) => void;
  triggerRescueFlare: (originPos: THREE.Vector3, targetPos: THREE.Vector3) => void;
  setSmokeTrailMode: (mode: SmokeTrailMode) => void;
  getSmokeTrailMode: () => SmokeTrailMode;
  launchFireworksSalvo: (origin: THREE.Vector3, forwardDir?: THREE.Vector3) => void;
  updateAirshow: (
    dt: number,
    elapsed: number,
    aircraftPos: THREE.Vector3,
    aircraftQuat: THREE.Quaternion,
    aircraftSpeedMs: number,
    isLanded: boolean,
    onFireworkDetonate?: () => void,
  ) => RingBoostHit | null;
  update: (dt: number, elapsed: number, aircraftPos: THREE.Vector3) => void;
  dispose: () => void;
}

interface LightingPreset {
  skyTop: number;
  skyHorizon: number;
  fogColor: number;
  fogDensity: number;
  sunColor: number;
  sunIntensity: number;
  sunPos: [number, number, number];
  hemiSky: number;
  hemiGround: number;
  hemiIntensity: number;
  windowEmissive: number;
  accentEmissive: number;
  oceanColor: number;
  cloudTint: number;
}

const LIGHTING_PRESETS: Record<TimeOfDay, LightingPreset> = {
  dawn: {
    skyTop: 0x2563b8,
    skyHorizon: 0xffc68f,
    fogColor: 0xf4cfb0,
    fogDensity: 0.00026,
    sunColor: 0xffdca8,
    sunIntensity: 3.4,
    sunPos: [420, 175, -340],
    hemiSky: 0xd6e8ff,
    hemiGround: 0x6b605c,
    hemiIntensity: 1.5,
    windowEmissive: 0.42,
    accentEmissive: 1.0,
    oceanColor: 0x0f74a8,
    cloudTint: 0xffe9d4,
  },
  day: {
    skyTop: 0x1674dc,
    skyHorizon: 0xc4ecff,
    fogColor: 0xc2e8fc,
    fogDensity: 0.0002,
    sunColor: 0xfffcf2,
    sunIntensity: 3.75,
    sunPos: [320, 450, 190],
    hemiSky: 0xe8f6ff,
    hemiGround: 0x5d788c,
    hemiIntensity: 1.72,
    windowEmissive: 0.14,
    accentEmissive: 0.72,
    oceanColor: 0x0a84bd,
    cloudTint: 0xffffff,
  },
  sunset: {
    skyTop: 0x2a4580,
    skyHorizon: 0xff8f5e,
    fogColor: 0xde9784,
    fogDensity: 0.00028,
    sunColor: 0xffb375,
    sunIntensity: 3.45,
    sunPos: [-420, 150, -240],
    hemiSky: 0xc2d8fa,
    hemiGround: 0x594a5e,
    hemiIntensity: 1.4,
    windowEmissive: 0.92,
    accentEmissive: 1.45,
    oceanColor: 0x125a88,
    cloudTint: 0xffc9a6,
  },
  night: {
    skyTop: 0x0e1c38,
    skyHorizon: 0x244273,
    fogColor: 0x1b3257,
    fogDensity: 0.00038,
    sunColor: 0xbfe8ff,
    sunIntensity: 1.95,
    sunPos: [260, 290, -360],
    hemiSky: 0x5584c9,
    hemiGround: 0x25354f,
    hemiIntensity: 1.1,
    windowEmissive: 1.9,
    accentEmissive: 2.1,
    oceanColor: 0x0c325a,
    cloudTint: 0x45608a,
  },
};

export function createCoastalCityWorld(
  scene: THREE.Scene,
  textures: ProceduralTexturePack,
  initialTod: TimeOfDay,
  initialQuality: GraphicsQuality,
  isSoftwareGl: boolean,
): CoastalWorldHandle {
  const group = new THREE.Group();
  group.name = 'aurelia_coastal_metropolis';
  scene.add(group);

  const colliders: StaticBoxCollider[] = [];
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };
  const mergeParts = (parts: THREE.BufferGeometry[], keepVertexColors = false): THREE.BufferGeometry => {
    const cleaned = parts.map((raw) => {
      const g = raw.index ? raw.toNonIndexed() : raw.clone();
      if (g.getAttribute('uv')) g.deleteAttribute('uv');
      if (!keepVertexColors && g.getAttribute('color')) g.deleteAttribute('color');
      if (!g.getAttribute('normal')) g.computeVertexNormals();
      raw.dispose();
      return g;
    });
    const merged = BufferGeometryUtils.mergeGeometries(cleaned, false);
    cleaned.forEach((g) => g.dispose());
    if (!merged) {
      return trackGeo(new THREE.BoxGeometry(1, 1, 1));
    }
    merged.computeVertexNormals();
    return trackGeo(merged);
  };

  let s = 91823;
  const rng = () => {
    s = (s * 48271) % 2147483647;
    return (s - 1) / 2147483646;
  };

  // --- LIGHTING RIG ---
  const sunLight = new THREE.DirectionalLight(0xffffff, 3.2);
  sunLight.position.set(320, 450, 190);
  sunLight.castShadow = !isSoftwareGl;
  sunLight.shadow.mapSize.set(1024, 1024);
  sunLight.shadow.camera.near = 40;
  sunLight.shadow.camera.far = 980;
  const sd = 250;
  sunLight.shadow.camera.left = -sd;
  sunLight.shadow.camera.right = sd;
  sunLight.shadow.camera.top = sd;
  sunLight.shadow.camera.bottom = -sd;
  sunLight.shadow.bias = -0.0006;
  sunLight.shadow.normalBias = 0.03;
  group.add(sunLight);
  group.add(sunLight.target);

  const hemiLight = new THREE.HemisphereLight(0xe0f2ff, 0x52657a, 1.55);
  group.add(hemiLight);

  // --- CAMERA-ANCHORED ATMOSPHERIC SKY DOME (Never clips against camera.far!) ---
  const skyUniforms = {
    uTopColor: {value: new THREE.Color(0x1674dc)},
    uHorizonColor: {value: new THREE.Color(0xc4ecff)},
    uSunDir: {value: new THREE.Vector3(0.5, 0.5, 0.3).normalize()},
    uSunColor: {value: new THREE.Color(0xfffcf2)},
  };
  const skyGeo = trackGeo(new THREE.SphereGeometry(7400, 48, 28));
  const skyMat = trackMat(
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: skyUniforms,
      vertexShader: `
        varying vec3 vLocalDir;
        void main() {
          vLocalDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 uTopColor;
        uniform vec3 uHorizonColor;
        uniform vec3 uSunDir;
        uniform vec3 uSunColor;
        varying vec3 vLocalDir;
        void main() {
          vec3 dir = normalize(vLocalDir);
          float h = clamp(dir.y, 0.0, 1.0);
          vec3 col = mix(uHorizonColor, uTopColor, pow(h, 0.48));
          // Subtle warm coastal haze band right at the horizon
          float horizonBand = exp(-abs(dir.y) * 9.0);
          col = mix(col, uHorizonColor, horizonBand * 0.45);
          float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);
          col += uSunColor * pow(sunDot, 36.0) * 0.42;
          col += uSunColor * pow(sunDot, 360.0) * 1.35;
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    }),
  );
  const skyDome = new THREE.Mesh(skyGeo, skyMat);
  skyDome.frustumCulled = false;
  skyDome.renderOrder = -10;
  group.add(skyDome);

  // --- PHOTOREALISTIC PBR ANIMATED OCEAN (Bathymetry, Fresnel Sky Reflection & Sun Specular Path) ---
  const oceanTimeUniform = {value: 0};
  const oceanGeo = trackGeo(new THREE.PlaneGeometry(17500, 17500, 148, 148));
  oceanGeo.rotateX(-Math.PI / 2);
  const oceanMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(0x0a84bd),
      normalMap: textures.oceanNormalMap,
      normalScale: new THREE.Vector2(0.56, 0.56),
      roughness: 0.12,
      metalness: 0.34,
      envMapIntensity: 1.55,
    }),
  );
  oceanMat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = oceanTimeUniform;
    shader.uniforms.uSunDir = skyUniforms.uSunDir;
    shader.uniforms.uSunColor = skyUniforms.uSunColor;
    shader.uniforms.uHorizonColor = skyUniforms.uHorizonColor;
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
         uniform float uTime;
         varying float vWaveCrest;
         varying vec3 vOceanWorldPos;
         varying vec2 vWaveSlope;`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
         // 4 non-axis-aligned ocean swells for organic realistic sea motion
         float d1 = position.x * 0.022 + position.z * 0.014;
         float d2 = position.x * -0.016 + position.z * 0.029;
         float d3 = position.x * 0.011 - position.z * 0.036;
         float d4 = position.x * -0.034 - position.z * 0.019;
         float h = sin(d1 + uTime * 1.05) * 0.44
                 + sin(d2 - uTime * 1.32) * 0.30
                 + cos(d3 + uTime * 0.88) * 0.20
                 + sin(d4 + uTime * 1.65) * 0.11;
         transformed.y += h;
         vWaveCrest = smoothstep(0.28, 0.92, h);
         float sx = cos(d1 + uTime * 1.05) * 0.022 * 0.44 - cos(d2 - uTime * 1.32) * 0.016 * 0.30;
         float sz = cos(d1 + uTime * 1.05) * 0.014 * 0.44 + cos(d2 - uTime * 1.32) * 0.029 * 0.30;
         vWaveSlope = vec2(sx, sz);
         vOceanWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
         uniform float uTime;
         uniform vec3 uSunDir;
         uniform vec3 uSunColor;
         uniform vec3 uHorizonColor;
         varying float vWaveCrest;
         varying vec3 vOceanWorldPos;
         varying vec2 vWaveSlope;`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
         // Organic coastal bathymetry: shallow turquoise reefs near beaches & islands -> deep ocean sapphire offshore
         float mainCoastBand = smoothstep(295.0, 178.0, vOceanWorldPos.x)
                             * smoothstep(-940.0, -760.0, vOceanWorldPos.z)
                             * smoothstep(540.0, 360.0, vOceanWorldPos.z);
         float dEmerald = length((vOceanWorldPos.xz - vec2(685.0, -55.0)) * vec2(1.0, 0.72));
         float dPalmCape = length(vOceanWorldPos.xz - vec2(1720.0, -1420.0));
         float dLight = length(vOceanWorldPos.xz - vec2(340.0, -670.0));
         float shallow = clamp(
           mainCoastBand
           + smoothstep(235.0, 118.0, dEmerald)
           + smoothstep(275.0, 155.0, dPalmCape)
           + smoothstep(92.0, 34.0, dLight),
           0.0,
           1.0
         );
         vec3 deepColor = diffuseColor.rgb * vec3(0.62, 0.76, 0.94);
         vec3 shallowTurquoise = vec3(0.08, 0.76, 0.82);
         diffuseColor.rgb = mix(deepColor, shallowTurquoise, shallow * 0.78);
         // Sunlit translucent emerald-cyan wave crest scatter
         diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.32, 0.86, 0.92), vWaveCrest * 0.28);
         // Subtle organic whitecap foam flecks on highest windward wave tips
         float foamNoise = sin(vOceanWorldPos.x * 0.14 + uTime * 0.9) * cos(vOceanWorldPos.z * 0.17 - uTime * 1.1);
         float whitecap = smoothstep(0.55, 0.95, vWaveCrest * (0.65 + foamNoise * 0.45));
         diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.92, 0.98, 1.0), whitecap * 0.34);`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
         // View-dependent Fresnel horizon reflection & glittering sun specular column (computed BEFORE fog!)
         vec3 viewDirW = normalize(cameraPosition - vOceanWorldPos);
         float ripA = sin(vOceanWorldPos.x * 0.18 + vOceanWorldPos.z * 0.12 + uTime * 2.1);
         float ripB = cos(vOceanWorldPos.x * -0.14 + vOceanWorldPos.z * 0.23 - uTime * 2.5);
         vec3 waveN = normalize(vec3(
           -vWaveSlope.x * 7.5 + ripA * 0.045,
           1.0,
           -vWaveSlope.y * 7.5 + ripB * 0.045
         ));
         float fresnel = pow(1.0 - clamp(dot(waveN, viewDirW), 0.0, 1.0), 3.4);
         totalEmissiveRadiance += uHorizonColor * fresnel * 0.34;
         vec3 sunD = normalize(uSunDir);
         vec3 halfV = normalize(sunD + viewDirW);
         float specTight = pow(max(dot(waveN, halfV), 0.0), 190.0);
         float specBroad = pow(max(dot(waveN, halfV), 0.0), 28.0);
         float sparkle = 0.72 + 0.28 * sin(vOceanWorldPos.x * 0.52 - uTime * 3.8 + ripB * 3.0);
         totalEmissiveRadiance += uSunColor * (specTight * 1.45 * sparkle + specBroad * 0.16);`,
      );
  };
  const oceanMesh = new THREE.Mesh(oceanGeo, oceanMat);
  oceanMesh.position.set(200, 0, 0);
  oceanMesh.receiveShadow = true;
  group.add(oceanMesh);

  // Shallow turquoise coastal shoal + multi-wave animated white surf foam along beach & islands
  const shoalMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x22d3ee,
      roughness: 0.16,
      metalness: 0.28,
      transparent: true,
      opacity: 0.46,
    }),
  );
  const shoalMesh = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(66, 1300)), shoalMat);
  shoalMesh.rotation.x = -Math.PI / 2;
  shoalMesh.position.set(218, 0.32, -240);
  group.add(shoalMesh);

  const surfFoamMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xf0fdfa,
      transparent: true,
      opacity: 0.62,
      depthWrite: false,
    }),
  );
  const surfFoamOuterMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xe0f2fe,
      transparent: true,
      opacity: 0.36,
      depthWrite: false,
    }),
  );
  const surfFoam = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(7.5, 1250)), surfFoamMat);
  surfFoam.rotation.x = -Math.PI / 2;
  surfFoam.position.set(196, 0.52, -240);
  const surfFoamOuter = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(4.5, 1240)), surfFoamOuterMat);
  surfFoamOuter.rotation.x = -Math.PI / 2;
  surfFoamOuter.position.set(208, 0.48, -240);
  group.add(surfFoam, surfFoamOuter);

  // Animated breaking surf rings around Emerald Key, North Point Lighthouse Islet & Palm Cape
  const islandSurfRings: {mesh: THREE.Mesh; baseSx: number; baseSz: number; phase: number}[] = [];
  const surfRingGeo = trackGeo(new THREE.RingGeometry(0.92, 1.0, 42));
  surfRingGeo.rotateX(-Math.PI / 2);
  const islandSurfSpecs: [number, number, number, number, number][] = [
    [685, -55, 126, 178, 0.0], // Emerald Key shoreline surf
    [340, -670, 46, 46, 1.4], // Lighthouse Islet surf
    [1720, -1420, 192, 192, 2.7], // Palm Cape Peninsula surf
  ];
  for (const [sx, sz, rx, rz, phase] of islandSurfSpecs) {
    const ring = new THREE.Mesh(surfRingGeo, surfFoamOuterMat);
    ring.position.set(sx, 0.46, sz);
    ring.scale.set(rx, 1, rz);
    group.add(ring);
    islandSurfRings.push({mesh: ring, baseSx: rx, baseSz: rz, phase});
  }

  // --- TEXTURED COASTAL METROPOLIS MAINLAND, BEACH, SEAWALL & PARKS (Expanded 2km x 2km Region) ---
  const groundMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.cityGroundMap,
      color: 0xffffff,
      roughness: 0.82,
      metalness: 0.06,
    }),
  );
  const mainlandGeo = trackGeo(new THREE.BoxGeometry(860, 8, 1560));
  const mainland = new THREE.Mesh(mainlandGeo, groundMat);
  mainland.position.set(-270, -0.1, -120);
  mainland.receiveShadow = true;
  group.add(mainland);
  colliders.push({cx: -270, cy: -0.1, cz: -120, hx: 430, hy: 4, hz: 780});

  // Sunlit coastal seawall boardwalk separating downtown & Helios Peninsula from the beach
  const seawallMat = trackMat(
    new THREE.MeshStandardMaterial({color: 0xe6edf5, roughness: 0.65, metalness: 0.12}),
  );
  const seawall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(10, 4.4, 1260)), seawallMat);
  seawall.position.set(158, 2.2, -240);
  seawall.receiveShadow = true;
  group.add(seawall);

  // Lush emerald coastal waterfront parks along the boulevard & downtown promenade
  const parkGrassMat = trackMat(
    new THREE.MeshStandardMaterial({color: 0x3fa35b, roughness: 0.9, metalness: 0.02}),
  );
  const parkPlazaMat = trackMat(
    new THREE.MeshStandardMaterial({color: 0xf0ebe1, roughness: 0.72, metalness: 0.06}),
  );

  // Waterfront linear park strip
  const waterfrontPark = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(24, 0.35, 620)), parkGrassMat);
  waterfrontPark.position.set(118, 4.02, -130);
  waterfrontPark.receiveShadow = true;
  group.add(waterfrontPark);

  // Scenic Central Avenue Park Promenade (between towers along x ≈ 15)
  const centralPark = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(26, 0.36, 220)), parkGrassMat);
  centralPark.position.set(15, 4.02, 30);
  centralPark.receiveShadow = true;
  group.add(centralPark);

  // Reflecting pool fountain in the central park
  const poolMat = trackMat(
    new THREE.MeshStandardMaterial({color: 0x38bdf8, roughness: 0.12, metalness: 0.45}),
  );
  const parkPlaza = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(20, 0.42, 46)), parkPlazaMat);
  parkPlaza.position.set(15, 4.06, 30);
  const parkPool = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(12, 0.48, 34)), poolMat);
  parkPool.position.set(15, 4.08, 30);
  group.add(parkPlaza, parkPool);

  // Golden Coastal Beach Strip (textured with Gemini sand texture)
  const beachMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.beachSandMap,
      color: 0xfff7e6,
      roughness: 0.88,
      metalness: 0.03,
    }),
  );
  const beachGeo = trackGeo(new THREE.BoxGeometry(42, 3.2, 1240));
  const beach = new THREE.Mesh(beachGeo, beachMat);
  beach.position.set(176, 0.2, -240);
  beach.receiveShadow = true;
  group.add(beach);

  // Colorful beach cabanas / umbrellas along the sandy shore
  const umbrellaGeo = trackGeo(new THREE.ConeGeometry(2.6, 1.4, 8));
  const umbrellaPoleGeo = trackGeo(new THREE.CylinderGeometry(0.12, 0.12, 3.0, 6));
  const umbrellaMat = trackMat(new THREE.MeshStandardMaterial({roughness: 0.55, metalness: 0.08}));
  const poleMat = trackMat(new THREE.MeshStandardMaterial({color: 0xf8fafc, roughness: 0.4, metalness: 0.4}));
  const umbrellaCount = 26;
  const umbrellaInst = new THREE.InstancedMesh(umbrellaGeo, umbrellaMat, umbrellaCount);
  const poleInst = new THREE.InstancedMesh(umbrellaPoleGeo, poleMat, umbrellaCount);
  const umbrellaPalette = [0xf43f5e, 0x0ea5e9, 0xf59e0b, 0x10b981, 0xf8fafc, 0xec4899];

  const dummy = new THREE.Object3D();
  const colorTmp = new THREE.Color();

  for (let i = 0; i < umbrellaCount; i++) {
    const uz = -390 + i * 26;
    if (Math.abs(uz + 165) < 34) {
      // Skip marina causeway intersection
      dummy.position.set(174, -20, uz);
      dummy.scale.set(0.01, 0.01, 0.01);
      dummy.updateMatrix();
      umbrellaInst.setMatrixAt(i, dummy.matrix);
      poleInst.setMatrixAt(i, dummy.matrix);
      continue;
    }
    const ux = 172 + (i % 2) * 8;
    dummy.position.set(ux, 3.4, uz);
    dummy.scale.set(1, 1, 1);
    dummy.rotation.set(0, i * 0.5, 0);
    dummy.updateMatrix();
    umbrellaInst.setMatrixAt(i, dummy.matrix);
    colorTmp.setHex(umbrellaPalette[i % umbrellaPalette.length]);
    umbrellaInst.setColorAt(i, colorTmp);

    dummy.position.set(ux, 2.2, uz);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    poleInst.setMatrixAt(i, dummy.matrix);
  }
  umbrellaInst.instanceMatrix.needsUpdate = true;
  if (umbrellaInst.instanceColor) umbrellaInst.instanceColor.needsUpdate = true;
  umbrellaInst.computeBoundingSphere();
  poleInst.instanceMatrix.needsUpdate = true;
  poleInst.computeBoundingSphere();
  group.add(umbrellaInst, poleInst);

  // --- MARINA CAUSEWAY, PIER & SKYLINE HANGAR ---
  const pierMat = trackMat(
    new THREE.MeshStandardMaterial({color: 0x475569, roughness: 0.58, metalness: 0.24}),
  );
  const whiteTrimMat = trackMat(
    new THREE.MeshStandardMaterial({color: 0xf1f5f9, roughness: 0.38, metalness: 0.35}),
  );
  const cyanAccentMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.85,
      roughness: 0.25,
      metalness: 0.4,
    }),
  );
  const goldAccentMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.72,
      roughness: 0.28,
      metalness: 0.55,
    }),
  );
  const coralAccentMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfb7185,
      emissive: 0xf43f5e,
      emissiveIntensity: 0.72,
      roughness: 0.3,
      metalness: 0.45,
    }),
  );

  const pierBridgeGeo = trackGeo(new THREE.BoxGeometry(86, 4.5, 16));
  const pierBridge = new THREE.Mesh(pierBridgeGeo, pierMat);
  pierBridge.position.set(192, 2.2, -165);
  group.add(pierBridge);

  // Marina promenade side trim
  const pierTrimN = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(86, 0.8, 1.1)), whiteTrimMat);
  pierTrimN.position.set(192, 4.7, -172.8);
  const pierTrimS = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(86, 0.8, 1.1)), whiteTrimMat);
  pierTrimS.position.set(192, 4.7, -157.2);
  group.add(pierTrimN, pierTrimS);

  const marinaDeckGeo = trackGeo(new THREE.CylinderGeometry(28, 32, 6, 28));
  const marinaDeck = new THREE.Mesh(marinaDeckGeo, pierMat);
  marinaDeck.position.set(235, 3.0, -165);
  marinaDeck.receiveShadow = true;
  group.add(marinaDeck);
  const marinaRim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(28.5, 0.55, 8, 36)), whiteTrimMat);
  marinaRim.rotation.x = Math.PI / 2;
  marinaRim.position.set(235, 6.0, -165);
  group.add(marinaRim);
  colliders.push({cx: 235, cy: 3.0, cz: -165, hx: 26, hy: 3.1, hz: 26, isPad: true, padId: 'solstice_marina'});

  // Skyline Hangar Waterfront Platform & Modern Hangar Structure
  const hangarDeckGeo = trackGeo(new THREE.BoxGeometry(58, 12, 58));
  const hangarDeck = new THREE.Mesh(hangarDeckGeo, pierMat);
  hangarDeck.position.set(120, 6.0, 10);
  hangarDeck.receiveShadow = true;
  group.add(hangarDeck);
  const hangarDeckTrim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(59.2, 0.7, 59.2)), cyanAccentMat);
  hangarDeckTrim.position.set(120, 11.75, 10);
  group.add(hangarDeckTrim);
  colliders.push({cx: 120, cy: 6.0, cz: 10, hx: 29, hy: 6.0, hz: 29, isPad: true, padId: 'skyline_hangar'});

  // Iconic modern pearl-white & cobalt curved hangar bay right next to the starter pad
  const hangarArchGeo = trackGeo(new THREE.CylinderGeometry(16, 16, 28, 20, 1, false, 0, Math.PI));
  hangarArchGeo.rotateZ(Math.PI / 2);
  hangarArchGeo.rotateY(Math.PI / 2);
  const hangarMetalMat = trackMat(
    new THREE.MeshStandardMaterial({color: 0xe2e8f0, roughness: 0.3, metalness: 0.62}),
  );
  const hangarDarkGlassMat = trackMat(
    new THREE.MeshStandardMaterial({color: 0x0f2942, roughness: 0.14, metalness: 0.85}),
  );
  const hangarRoof = new THREE.Mesh(hangarArchGeo, hangarMetalMat);
  hangarRoof.position.set(82, 10, 10);
  hangarRoof.castShadow = true;
  group.add(hangarRoof);

  // Structural arch ribs & glass hangar face
  for (const offset of [-12, 0, 12]) {
    const rib = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(16.25, 0.55, 8, 20, Math.PI)), cyanAccentMat);
    rib.rotation.y = Math.PI / 2;
    rib.position.set(82 + offset, 10, 10);
    group.add(rib);
  }
  const hangarDoor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.4, 14, 24)), hangarDarkGlassMat);
  hangarDoor.position.set(95.8, 11, 10);
  group.add(hangarDoor);
  colliders.push({cx: 82, cy: 14, cz: 10, hx: 14, hy: 12, hz: 16});

  // --- DOWNTOWN FUTURISTIC SKYSCRAPERS (3 Architectural Styles + Textured Granite/Glass Podiums) ---
  const skyscraperAzureMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.buildingDayMap,
      emissiveMap: textures.buildingEmissiveMap,
      emissive: new THREE.Color(0xfff1d6),
      emissiveIntensity: 0.85,
      roughness: 0.19,
      metalness: 0.68,
      envMapIntensity: 1.38,
    }),
  );
  const skyscraperWarmMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.buildingWarmMap,
      emissiveMap: textures.buildingEmissiveMap,
      emissive: new THREE.Color(0xffe7bd),
      emissiveIntensity: 0.78,
      roughness: 0.3,
      metalness: 0.42,
      envMapIntensity: 1.25,
    }),
  );
  const skyscraperTechMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.buildingTechMap,
      emissiveMap: textures.buildingEmissiveMap,
      emissive: new THREE.Color(0xdcf4ff),
      emissiveIntensity: 0.88,
      roughness: 0.2,
      metalness: 0.76,
      envMapIntensity: 1.42,
    }),
  );
  const skyscraperMaterials = [skyscraperAzureMat, skyscraperWarmMat, skyscraperTechMat];

  const podiumMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.buildingPodiumMap,
      color: 0xffffff,
      roughness: 0.42,
      metalness: 0.36,
      envMapIntensity: 1.15,
    }),
  );
  const crownMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughness: 0.34,
      metalness: 0.72,
    }),
  );
  const beaconRedMat = trackMat(new THREE.MeshBasicMaterial({color: 0xff3b5c}));

  // Hero Tower 1: Meridian Tower Spire (supports Meridian Spire Rooftop Pad at [-55, 138.2, -70])
  const meridianPodium = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(54, 16, 54)), podiumMat);
  meridianPodium.position.set(-55, 12, -70);
  const meridianBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(44, 134, 44)), skyscraperAzureMat);
  meridianBase.position.set(-55, 71, -70);
  meridianBase.castShadow = true;
  meridianBase.receiveShadow = true;
  group.add(meridianPodium, meridianBase);

  // Meridian vertical structural architectural corner fins + glowing cyan sky-ribbons
  for (const sx of [-22.4, 22.4]) {
    for (const sz of [-22.4, 22.4]) {
      const fin = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.8, 136, 2.8)), whiteTrimMat);
      fin.position.set(-55 + sx, 72, -70 + sz);
      const lightRibbon = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.9, 132, 0.9)), cyanAccentMat);
      lightRibbon.position.set(-55 + sx * 1.03, 72, -70 + sz * 1.03);
      group.add(fin, lightRibbon);
    }
  }
  const meridianCrownBand = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(46.2, 2.2, 46.2)), cyanAccentMat);
  meridianCrownBand.position.set(-55, 136.8, -70);
  group.add(meridianCrownBand);
  colliders.push({cx: -55, cy: 71, cz: -70, hx: 22, hy: 67, hz: 22, isPad: true, padId: 'meridian_spire'});

  // Hero Tower 2: Aegis Financial Tower (supports Aegis Sky-Deck at [-140, 102.2, -210])
  const aegisPodium = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(50, 14, 50)), podiumMat);
  aegisPodium.position.set(-140, 11, -210);
  const aegisBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(40, 98, 40)), skyscraperWarmMat);
  aegisBase.position.set(-140, 53, -210);
  aegisBase.castShadow = true;
  aegisBase.receiveShadow = true;
  group.add(aegisPodium, aegisBase);

  for (const sx of [-20.4, 20.4]) {
    for (const sz of [-20.4, 20.4]) {
      const fin = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.6, 100, 2.6)), goldAccentMat);
      fin.position.set(-140 + sx, 54, -210 + sz);
      group.add(fin);
    }
  }
  const aegisCrownBand = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(42.2, 2.0, 42.2)), goldAccentMat);
  aegisCrownBand.position.set(-140, 100.8, -210);
  group.add(aegisCrownBand);
  colliders.push({cx: -140, cy: 53, cz: -210, hx: 20, hy: 49, hz: 20, isPad: true, padId: 'aegis_industrial'});

  // Hero Tower 3: Helios Citadel Spire (Highest rooftop pad in North Tech Peninsula at [-190, 152.2, -620])
  const heliosPodium = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(60, 18, 60)), podiumMat);
  heliosPodium.position.set(-190, 13, -620);
  const heliosBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(48, 148, 48)), skyscraperTechMat);
  heliosBase.position.set(-190, 78, -620);
  heliosBase.castShadow = true;
  heliosBase.receiveShadow = true;
  group.add(heliosPodium, heliosBase);

  for (const sx of [-24.4, 24.4]) {
    for (const sz of [-24.4, 24.4]) {
      const fin = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.0, 150, 3.0)), whiteTrimMat);
      fin.position.set(-190 + sx, 79, -620 + sz);
      const lightRibbon = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.1, 146, 1.1)), cyanAccentMat);
      lightRibbon.position.set(-190 + sx * 1.03, 79, -620 + sz * 1.03);
      group.add(fin, lightRibbon);
    }
  }
  const heliosCrownBand = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(50.2, 2.4, 50.2)), cyanAccentMat);
  heliosCrownBand.position.set(-190, 150.8, -620);
  group.add(heliosCrownBand);
  colliders.push({cx: -190, cy: 78, cz: -620, hx: 24, hy: 74, hz: 24, isPad: true, padId: 'helios_citadel'});

  // Procedurally distributed vibrant skyline grid spanning Downtown Core + North Helios Tech Peninsula
  interface TowerSpec {
    x: number;
    z: number;
    w: number;
    d: number;
    h: number;
    style: 0 | 1 | 2;
    tint: number;
    podiumTint: number;
    hasSetback: boolean;
    accentColor: number;
  }
  const towers: TowerSpec[] = [];
  const padClearZones = LANDING_PADS.map((p) => ({x: p.position[0], z: p.position[2], r: 46}));
  const obstacleClearZones = MISSIONS.filter((m) => m.type === 'obstacle_challenge').flatMap((m) =>
    m.waypoints.map((wp) => ({x: wp.position[0], z: wp.position[2], r: 34})),
  );

  const stylePalettes: [number[], number[], number[]] = [
    [0xffffff, 0xe8f7ff, 0xd8f1ff, 0xf2fbff, 0xd2ebfa], // Azure glass coastal
    [0xfffbf2, 0xfef0dc, 0xffe6d6, 0xf7eee0, 0xffeedb], // Warm travertine/coral Miami
    [0xffffff, 0xedf6fc, 0xe2f2fa, 0xf1f5f9, 0xdff5f8], // Futuristic aerospace silver
  ];
  const podiumPalette = [0xf1f5f9, 0xe8dfd1, 0xdce6f0, 0xf5ebe0, 0xcbd5e1];
  const accentPalette = [0x38bdf8, 0xfbbf24, 0xfb7185, 0x2dd4bf, 0xa78bfa];

  for (let gx = -375; gx <= 96; gx += 42) {
    for (let gz = -785; gz <= 310; gz += 42) {
      const tx = gx + (rng() - 0.5) * 10;
      const tz = gz + (rng() - 0.5) * 10;

      // Skip western outer zone south of Helios (keeps runway & Sierra Ridge valley open)
      if (tx < -232 && tz > -335) continue;
      // Clear landing pads, obstacle challenge corridors, airport lane, and downtown traffic boulevards
      if (padClearZones.some((z) => Math.hypot(tx - z.x, tz - z.z) < z.r)) continue;
      if (obstacleClearZones.some((z) => Math.hypot(tx - z.x, tz - z.z) < z.r)) continue;
      if (tx < -215 && tz > 110) continue;
      // Leave scenic central avenue, bridge approach & downtown N-S/E-W driving boulevards clear
      if (Math.abs(tx - 15) < 22 && Math.abs(tz - 30) < 120) continue;
      if (Math.abs(tx + 95) < 18) continue; // N-S Downtown Boulevard
      if (Math.abs(tz + 12) < 18) continue; // E-W Crosstown Avenue
      if (Math.abs(tz + 310) < 24) continue; // Suspension Bay Bridge approach boulevard
      if (tx > 76 && tz > -16 && tz < 36) continue; // Hangar entrance lane

      const distDowntown = Math.hypot(tx + 65, tz + 75);
      const distHelios = Math.hypot(tx + 170, tz + 600);
      const downtownFactor = Math.max(0, 1 - distDowntown / 365);
      const heliosFactor = Math.max(0, 1 - distHelios / 350);
      const coreFactor = Math.max(0.2, Math.max(downtownFactor, heliosFactor));

      // Keep mid-density spacing in outer Helios Tech Peninsula so corridors stay dramatic & fast
      if (tz < -340 && rng() < 0.22) continue;

      const isSouthWaterfront = tz > 200;
      const h = isSouthWaterfront
        ? Math.round(24 + rng() * 44)
        : Math.round(32 + coreFactor * 116 + rng() * 46);
      const w = Math.round(17 + rng() * 14);
      const d = Math.round(17 + rng() * 14);
      const style = (tz < -340 && rng() < 0.55 ? 2 : Math.floor(rng() * 3)) as 0 | 1 | 2;
      const pal = stylePalettes[style];
      towers.push({
        x: tx,
        z: tz,
        w,
        d,
        h,
        style,
        tint: pal[Math.floor(rng() * pal.length)],
        podiumTint: podiumPalette[Math.floor(rng() * podiumPalette.length)],
        hasSetback: h > 54,
        accentColor: accentPalette[Math.floor(rng() * accentPalette.length)],
      });
    }
  }

  const unitBoxGeo = trackGeo(new THREE.BoxGeometry(1, 1, 1));
  const unitCylGeo = trackGeo(new THREE.CylinderGeometry(0.5, 0.52, 1, 12));
  const spireGeo = trackGeo(new THREE.CylinderGeometry(0.16, 0.55, 18, 6));

  // Separate ~22% of tall towers into sleek cylindrical/octagonal sculpted glass skyscrapers
  const boxTowers: TowerSpec[] = [];
  const cylTowers: TowerSpec[] = [];
  towers.forEach((t, idx) => {
    if (t.h > 64 && idx % 5 === 0) {
      cylTowers.push(t);
    } else {
      boxTowers.push(t);
    }
  });

  // Bucket rectangular tower shafts + upper setbacks per architectural style for 3 distinct Gemini textures
  const styleBuckets: TowerSpec[][] = [[], [], []];
  for (const t of boxTowers) {
    styleBuckets[t.style].push(t);
  }

  styleBuckets.forEach((bucket, styleIdx) => {
    const setbackCount = bucket.filter((t) => t.hasSetback).length;
    const totalBoxes = bucket.length + setbackCount;
    if (totalBoxes === 0) return;

    const inst = new THREE.InstancedMesh(unitBoxGeo, skyscraperMaterials[styleIdx], totalBoxes);
    inst.castShadow = true;
    inst.receiveShadow = true;
    let bi = 0;

    for (const t of bucket) {
      const mainH = t.hasSetback ? t.h * 0.76 : t.h;
      dummy.position.set(t.x, 4 + mainH * 0.5, t.z);
      dummy.scale.set(t.w, mainH, t.d);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      inst.setMatrixAt(bi, dummy.matrix);
      colorTmp.setHex(t.tint);
      inst.setColorAt(bi, colorTmp);
      bi++;

      if (t.hasSetback) {
        const upperH = t.h - mainH;
        dummy.position.set(t.x, 4 + mainH + upperH * 0.5, t.z);
        dummy.scale.set(t.w * 0.72, upperH, t.d * 0.72);
        dummy.updateMatrix();
        inst.setMatrixAt(bi, dummy.matrix);
        colorTmp.setHex(t.tint).offsetHSL(0, 0.02, 0.04);
        inst.setColorAt(bi, colorTmp);
        bi++;
      }
    }
    inst.instanceMatrix.needsUpdate = true;
    if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
    inst.computeBoundingSphere();
    group.add(inst);
  });

  // Sculpted cylindrical/dodecahedral reflective glass skyscrapers + stepped glass crowns
  if (cylTowers.length > 0) {
    const cylInst = new THREE.InstancedMesh(unitCylGeo, skyscraperAzureMat, cylTowers.length * 2);
    cylInst.castShadow = true;
    cylInst.receiveShadow = true;
    let ci = 0;
    for (const t of cylTowers) {
      const diam = (t.w + t.d) * 0.52;
      const mainH = t.h * 0.8;
      dummy.position.set(t.x, 4 + mainH * 0.5, t.z);
      dummy.scale.set(diam, mainH, diam);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      cylInst.setMatrixAt(ci, dummy.matrix);
      colorTmp.setHex(t.tint);
      cylInst.setColorAt(ci, colorTmp);
      ci++;

      const upperH = t.h - mainH;
      dummy.position.set(t.x, 4 + mainH + upperH * 0.5, t.z);
      dummy.scale.set(diam * 0.72, upperH, diam * 0.72);
      dummy.updateMatrix();
      cylInst.setMatrixAt(ci, dummy.matrix);
      colorTmp.setHex(t.tint).offsetHSL(0, 0.02, 0.05);
      cylInst.setColorAt(ci, colorTmp);
      ci++;
    }
    cylInst.instanceMatrix.needsUpdate = true;
    if (cylInst.instanceColor) cylInst.instanceColor.needsUpdate = true;
    cylInst.computeBoundingSphere();
    group.add(cylInst);
  }

  // Architectural podiums, rooftop mechanical crowns, rooftop HVAC chiller units, glowing trim bands & spires
  const podiumInst = new THREE.InstancedMesh(unitBoxGeo, podiumMat, towers.length);
  podiumInst.receiveShadow = true;
  const crownInst = new THREE.InstancedMesh(unitBoxGeo, crownMat, towers.length);
  const hvacInst = new THREE.InstancedMesh(unitBoxGeo, whiteTrimMat, towers.length * 2);
  const accentBandMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xffffff,
      emissiveIntensity: 0.75,
      roughness: 0.25,
      metalness: 0.3,
    }),
  );
  const accentBandInst = new THREE.InstancedMesh(unitBoxGeo, accentBandMat, towers.length);
  const spireInst = new THREE.InstancedMesh(spireGeo, crownMat, Math.ceil(towers.length * 0.6));
  const beaconInst = new THREE.InstancedMesh(
    trackGeo(new THREE.SphereGeometry(0.85, 8, 8)),
    beaconRedMat,
    Math.ceil(towers.length * 0.6),
  );

  let spireIdx = 0;

  towers.forEach((t, i) => {
    // Street-level limestone/glass podium lobby
    const podH = Math.min(13, t.h * 0.22);
    dummy.position.set(t.x, 4 + podH * 0.5, t.z);
    dummy.scale.set(t.w * 1.15, podH, t.d * 1.15);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    podiumInst.setMatrixAt(i, dummy.matrix);
    colorTmp.setHex(t.podiumTint);
    podiumInst.setColorAt(i, colorTmp);

    // Rooftop mechanical penthouse / terrace crown
    const crownW = t.hasSetback ? t.w * 0.48 : t.w * 0.64;
    const crownD = t.hasSetback ? t.d * 0.48 : t.d * 0.64;
    dummy.position.set(t.x, 4 + t.h + 2.2, t.z);
    dummy.scale.set(crownW, 4.4, crownD);
    dummy.updateMatrix();
    crownInst.setMatrixAt(i, dummy.matrix);

    // Rooftop HVAC chillers & rooftop vents flanking each penthouse
    dummy.position.set(t.x + crownW * 0.34, 4 + t.h + 1.2, t.z + crownD * 0.28);
    dummy.scale.set(2.8, 2.2, 3.6);
    dummy.updateMatrix();
    hvacInst.setMatrixAt(i * 2, dummy.matrix);

    dummy.position.set(t.x - crownW * 0.32, 4 + t.h + 1.1, t.z - crownD * 0.26);
    dummy.scale.set(3.2, 2.0, 2.4);
    dummy.updateMatrix();
    hvacInst.setMatrixAt(i * 2 + 1, dummy.matrix);

    // Luminous architectural crown strip around top edge
    const bandW = t.hasSetback ? t.w * 0.74 : t.w * 1.03;
    const bandD = t.hasSetback ? t.d * 0.74 : t.d * 1.03;
    dummy.position.set(t.x, 4 + t.h - 0.8, t.z);
    dummy.scale.set(bandW, 1.35, bandD);
    dummy.updateMatrix();
    accentBandInst.setMatrixAt(i, dummy.matrix);
    colorTmp.setHex(t.accentColor);
    accentBandInst.setColorAt(i, colorTmp);

    if (t.h > 78 && spireIdx < spireInst.count) {
      dummy.position.set(t.x, 4 + t.h + 13, t.z);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      spireInst.setMatrixAt(spireIdx, dummy.matrix);

      dummy.position.set(t.x, 4 + t.h + 22.2, t.z);
      dummy.updateMatrix();
      beaconInst.setMatrixAt(spireIdx, dummy.matrix);
      spireIdx++;
    }

    colliders.push({
      cx: t.x,
      cy: 4 + t.h * 0.5,
      cz: t.z,
      hx: t.w * 0.5,
      hy: t.h * 0.5,
      hz: t.d * 0.5,
    });
  });

  podiumInst.instanceMatrix.needsUpdate = true;
  if (podiumInst.instanceColor) podiumInst.instanceColor.needsUpdate = true;
  podiumInst.computeBoundingSphere();

  crownInst.instanceMatrix.needsUpdate = true;
  crownInst.computeBoundingSphere();

  hvacInst.instanceMatrix.needsUpdate = true;
  hvacInst.computeBoundingSphere();

  accentBandInst.instanceMatrix.needsUpdate = true;
  if (accentBandInst.instanceColor) accentBandInst.instanceColor.needsUpdate = true;
  accentBandInst.computeBoundingSphere();

  spireInst.count = spireIdx;
  spireInst.instanceMatrix.needsUpdate = true;
  spireInst.computeBoundingSphere();

  beaconInst.count = spireIdx;
  beaconInst.instanceMatrix.needsUpdate = true;
  beaconInst.computeBoundingSphere();

  group.add(podiumInst, crownInst, hvacInst, accentBandInst, spireInst, beaconInst);

  // --- COASTAL MID-RISE CONDOS, BOUTIQUE HOTELS & MEDITERRANEAN VILLAS (Richer Urban Density) ---
  const villaWallMat = trackMat(
    new THREE.MeshStandardMaterial({color: 0xffffff, roughness: 0.72, metalness: 0.06}),
  );
  const terracottaRoofMat = trackMat(
    new THREE.MeshStandardMaterial({color: 0xc2593a, roughness: 0.78, metalness: 0.05}),
  );
  const balconyGlassMat = trackMat(
    new THREE.MeshStandardMaterial({color: 0x0f2c4a, roughness: 0.14, metalness: 0.82}),
  );
  const hipRoofGeo = trackGeo(new THREE.ConeGeometry(0.76, 1, 4));
  hipRoofGeo.rotateY(Math.PI / 4);

  interface CoastalVilla {
    x: number;
    y: number;
    z: number;
    w: number;
    h: number;
    d: number;
    rot: number;
    wallHex: number;
    isMidrise: boolean;
  }
  const coastalVillas: CoastalVilla[] = [];
  const villaWallPalette = [0xf8f4ec, 0xf3e7d8, 0xe8eff5, 0xf7eee3, 0xeff6f5];

  // Low-rise coastal condos lining South Waterfront & Midtown West fringes
  for (let i = 0; i < 44; i++) {
    const vx = i < 24 ? -195 + (i % 8) * 34 + (rng() - 0.5) * 6 : 64 + (rng() - 0.5) * 26;
    const vz = i < 24 ? 328 + Math.floor(i / 8) * 38 + (rng() - 0.5) * 8 : -440 + (i - 24) * 32;
    if (padClearZones.some((z) => Math.hypot(vx - z.x, vz - z.z) < 42)) continue;
    if (obstacleClearZones.some((z) => Math.hypot(vx - z.x, vz - z.z) < 30)) continue;
    if (Math.abs(vx + 95) < 18 || Math.abs(vz + 12) < 18 || Math.abs(vz + 310) < 24) continue;
    if (vx > 52 && vz > -25 && vz < 45) continue; // Keep Hangar bay clear
    coastalVillas.push({
      x: vx,
      y: 4,
      z: vz,
      w: 13 + rng() * 7,
      h: 13 + rng() * 14,
      d: 12 + rng() * 7,
      rot: (i % 2) * (Math.PI / 2),
      wallHex: villaWallPalette[i % villaWallPalette.length],
      isMidrise: true,
    });
  }
  // Luxury beachfront villas ringing Emerald Key Resort & Palm Cape Peninsula
  for (let i = 0; i < 24; i++) {
    const onCape = i >= 12;
    const cx = onCape ? 1720 : 685;
    const cz = onCape ? -1420 : -55;
    const ang = ((i % 12) / 12) * Math.PI * 2 + 0.22;
    const rx = onCape ? 96 : 86;
    const rz = onCape ? 96 : 124;
    const vx = cx + Math.cos(ang) * rx;
    const vz = cz + Math.sin(ang) * rz;
    if (padClearZones.some((z) => Math.hypot(vx - z.x, vz - z.z) < 40)) continue;
    if (obstacleClearZones.some((z) => Math.hypot(vx - z.x, vz - z.z) < 30)) continue;
    coastalVillas.push({
      x: vx,
      y: onCape ? 6.2 : 6.0,
      z: vz,
      w: 10 + rng() * 4,
      h: 6.5 + rng() * 3.5,
      d: 9 + rng() * 4,
      rot: -ang,
      wallHex: villaWallPalette[i % villaWallPalette.length],
      isMidrise: false,
    });
  }

  if (coastalVillas.length > 0) {
    const villaBodyInst = new THREE.InstancedMesh(unitBoxGeo, villaWallMat, coastalVillas.length);
    villaBodyInst.castShadow = true;
    villaBodyInst.receiveShadow = true;
    const villaRoofInst = new THREE.InstancedMesh(hipRoofGeo, terracottaRoofMat, coastalVillas.length);
    const villaGlassInst = new THREE.InstancedMesh(unitBoxGeo, balconyGlassMat, coastalVillas.length);

    coastalVillas.forEach((v, i) => {
      dummy.position.set(v.x, v.y + v.h * 0.5, v.z);
      dummy.scale.set(v.w, v.h, v.d);
      dummy.rotation.set(0, v.rot, 0);
      dummy.updateMatrix();
      villaBodyInst.setMatrixAt(i, dummy.matrix);
      colorTmp.setHex(v.wallHex);
      villaBodyInst.setColorAt(i, colorTmp);

      // Recessed architectural window/balcony glass band wrapping facade
      dummy.position.set(v.x, v.y + v.h * 0.56, v.z);
      dummy.scale.set(v.w * 1.03, v.h * (v.isMidrise ? 0.58 : 0.36), v.d * 1.03);
      dummy.updateMatrix();
      villaGlassInst.setMatrixAt(i, dummy.matrix);

      // Sloped terracotta hip roof
      const roofH = v.isMidrise ? 3.2 : 3.8;
      dummy.position.set(v.x, v.y + v.h + roofH * 0.5, v.z);
      dummy.scale.set(v.w * 1.12, roofH, v.d * 1.12);
      dummy.updateMatrix();
      villaRoofInst.setMatrixAt(i, dummy.matrix);

      colliders.push({
        cx: v.x,
        cy: v.y + v.h * 0.5,
        cz: v.z,
        hx: v.w * 0.5,
        hy: v.h * 0.5,
        hz: v.d * 0.5,
      });
    });

    villaBodyInst.instanceMatrix.needsUpdate = true;
    if (villaBodyInst.instanceColor) villaBodyInst.instanceColor.needsUpdate = true;
    villaBodyInst.computeBoundingSphere();
    villaRoofInst.instanceMatrix.needsUpdate = true;
    villaRoofInst.computeBoundingSphere();
    villaGlassInst.instanceMatrix.needsUpdate = true;
    villaGlassInst.computeBoundingSphere();
    group.add(villaBodyInst, villaGlassInst, villaRoofInst);
  }

  // --- ELEVATED COASTAL SKYWAY + DOWNTOWN BOULEVARDS ---
  const highwayMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.highwayMap,
      roughness: 0.68,
      metalness: 0.16,
    }),
  );
  const highwayDeckGeo = trackGeo(new THREE.BoxGeometry(21, 2.2, 680));
  const highwayDeck = new THREE.Mesh(highwayDeckGeo, highwayMat);
  highwayDeck.position.set(138, 17, 15);
  highwayDeck.receiveShadow = true;
  group.add(highwayDeck);
  colliders.push({cx: 138, cy: 17, cz: 15, hx: 10.5, hy: 1.2, hz: 340});

  // Sleek tinted glass sound-barriers & illuminated guardrails along the coastal skyway
  const railGlassMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xbae6fd,
      roughness: 0.15,
      metalness: 0.5,
      transparent: true,
      opacity: 0.45,
    }),
  );
  const railWest = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.45, 1.4, 680)), railGlassMat);
  railWest.position.set(127.6, 18.8, 15);
  const railEast = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.45, 1.4, 680)), railGlassMat);
  railEast.position.set(148.4, 18.8, 15);
  group.add(railWest, railEast);

  // Sculpted highway support pylons & sleek overhead streetlights
  const pylonGeo = trackGeo(new THREE.BoxGeometry(4.2, 15, 4.2));
  const pylonCount = 16;
  const pylonInst = new THREE.InstancedMesh(pylonGeo, whiteTrimMat, pylonCount);
  const lampPostGeo = trackGeo(new THREE.CylinderGeometry(0.18, 0.24, 6.2, 6));
  const lampHeadGeo = trackGeo(new THREE.BoxGeometry(1.6, 0.35, 0.55));
  const lampGlowMat = trackMat(new THREE.MeshBasicMaterial({color: 0xfff7d6}));
  const lampPostInst = new THREE.InstancedMesh(lampPostGeo, whiteTrimMat, pylonCount * 2);
  const lampHeadInst = new THREE.InstancedMesh(lampHeadGeo, lampGlowMat, pylonCount * 2);

  for (let i = 0; i < pylonCount; i++) {
    const pz = -310 + i * 42;
    dummy.position.set(138, 9.5, pz);
    dummy.scale.set(1, 1, 1);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    pylonInst.setMatrixAt(i, dummy.matrix);

    // Pair of skyway streetlights on east & west rails
    dummy.position.set(128.2, 21.2, pz);
    dummy.updateMatrix();
    lampPostInst.setMatrixAt(i * 2, dummy.matrix);
    dummy.position.set(129.0, 24.3, pz);
    dummy.updateMatrix();
    lampHeadInst.setMatrixAt(i * 2, dummy.matrix);

    dummy.position.set(147.8, 21.2, pz);
    dummy.updateMatrix();
    lampPostInst.setMatrixAt(i * 2 + 1, dummy.matrix);
    dummy.position.set(147.0, 24.3, pz);
    dummy.updateMatrix();
    lampHeadInst.setMatrixAt(i * 2 + 1, dummy.matrix);
  }
  pylonInst.instanceMatrix.needsUpdate = true;
  pylonInst.computeBoundingSphere();
  lampPostInst.instanceMatrix.needsUpdate = true;
  lampPostInst.computeBoundingSphere();
  lampHeadInst.instanceMatrix.needsUpdate = true;
  lampHeadInst.computeBoundingSphere();
  group.add(pylonInst, lampPostInst, lampHeadInst);

  // Dedicated Surface City Boulevards for street-level traffic
  const surfaceRoadNS = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(16, 0.25, 560)), highwayMat);
  surfaceRoadNS.position.set(-95, 4.03, -25);
  surfaceRoadNS.receiveShadow = true;

  const surfaceRoadEW = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(360, 0.25, 16)), highwayMat);
  surfaceRoadEW.position.set(-70, 4.04, -12);
  surfaceRoadEW.receiveShadow = true;
  group.add(surfaceRoadNS, surfaceRoadEW);

  // --- REALISTIC MULTI-CLASS SCULPTED VEHICLES (Sports Coupes, Modern SUVs, Muscle Pickups) ---
  // Each vehicle class features 6 synchronized InstancedMesh layers:
  //   1) Sculpted metallic body shell, 2) Tinted glass greenhouse, 3) Tires/bumpers/bedliner,
  //   4) Brushed alloy rims + chrome front grille + side mirrors, 5) LED headlights, 6) LED taillights!
  type VehicleKind = 'sedan' | 'suv' | 'pickup';
  interface TrafficCar {
    kind: VehicleKind;
    axis: 'z' | 'x';
    lanePos: number;
    y: number;
    pos: number;
    minPos: number;
    maxPos: number;
    dir: 1 | -1;
    speed: number;
    lengthScale: number;
    color: number;
  }

  const carPalette = [
    0xdc2626, // Crimson sport red
    0xf8fafc, // Glacier pearl white
    0x1d4ed8, // Cobalt metallic
    0x1e293b, // Obsidian slate
    0x94a3b8, // Titanium silver
    0xea580c, // Burnt sunset orange
    0x059669, // British emerald
    0x0284c7, // Pacific blue
    0xd97706, // Metallic bronze-gold
    0x475569, // Gunmetal grey
    0xeab308, // Racing yellow
    0x7c2d12, // Deep burgundy
  ];

  const pickKind = (idx: number): VehicleKind =>
    idx % 5 === 0 ? 'pickup' : idx % 3 === 0 ? 'suv' : 'sedan';

  const trafficData: TrafficCar[] = [];
  // 48 vehicles on 4-lane Elevated Coastal Skyway (2 lanes each direction)
  const skywayLanes: {x: number; dir: 1 | -1}[] = [
    {x: 130.8, dir: 1},
    {x: 135.4, dir: 1},
    {x: 140.6, dir: -1},
    {x: 145.2, dir: -1},
  ];
  for (let i = 0; i < 48; i++) {
    const lane = skywayLanes[i % skywayLanes.length];
    const kind = pickKind(i);
    trafficData.push({
      kind,
      axis: 'z',
      lanePos: lane.x,
      y: 18.2,
      pos: -315 + (i / 48) * 635 + (rng() - 0.5) * 8,
      minPos: -320,
      maxPos: 345,
      dir: lane.dir,
      speed: kind === 'sedan' ? 28 + (i % 5) * 4.5 : 22 + (i % 4) * 3.8,
      lengthScale: kind === 'pickup' ? 1.04 : 1.0,
      color: carPalette[i % carPalette.length],
    });
  }
  // 20 vehicles on N-S Downtown Boulevard (x = -95)
  for (let i = 0; i < 20; i++) {
    const dir: 1 | -1 = i % 2 === 0 ? 1 : -1;
    trafficData.push({
      kind: pickKind(i + 1),
      axis: 'z',
      lanePos: dir === 1 ? -98.8 : -91.2,
      y: 4.25,
      pos: -290 + (i / 20) * 525,
      minPos: -295,
      maxPos: 245,
      dir,
      speed: 16 + (i % 4) * 3.4,
      lengthScale: 1.0,
      color: carPalette[(i + 3) % carPalette.length],
    });
  }
  // 18 vehicles on E-W Crosstown Avenue (z = -12)
  for (let i = 0; i < 18; i++) {
    const dir: 1 | -1 = i % 2 === 0 ? 1 : -1;
    trafficData.push({
      kind: pickKind(i + 2),
      axis: 'x',
      lanePos: dir === 1 ? -15.8 : -8.2,
      y: 4.25,
      pos: -235 + (i / 18) * 332,
      minPos: -240,
      maxPos: 102,
      dir,
      speed: 15 + (i % 4) * 3.1,
      lengthScale: 1.0,
      color: carPalette[(i + 7) % carPalette.length],
    });
  }
  // 20 vehicles crossing the Suspension Bay Bridge (z = -310, deck top at y = 49.4)
  for (let i = 0; i < 20; i++) {
    const dir: 1 | -1 = i % 2 === 0 ? 1 : -1;
    trafficData.push({
      kind: pickKind(i + 4),
      axis: 'x',
      lanePos: dir === 1 ? -314.2 : -305.8,
      y: 49.45,
      pos: 162 + (i / 20) * 412,
      minPos: 158,
      maxPos: 580,
      dir,
      speed: 25 + (i % 4) * 4.2,
      lengthScale: 1.0,
      color: carPalette[(i + 2) % carPalette.length],
    });
  }

  const carBodyMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      roughness: 0.16,
      metalness: 0.72,
      clearcoat: 0.9,
      clearcoatRoughness: 0.1,
      envMapIntensity: 1.45,
    }),
  );
  const carCabinMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x091322,
      roughness: 0.06,
      metalness: 0.92,
      envMapIntensity: 1.65,
    }),
  );
  const carBaseMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x141a22,
      roughness: 0.86,
      metalness: 0.18,
    }),
  );
  const carChromeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd8e2ec,
      roughness: 0.2,
      metalness: 0.9,
      envMapIntensity: 1.5,
    }),
  );
  const carHeadlightMat = trackMat(new THREE.MeshBasicMaterial({color: 0xfffef5}));
  const carTaillightMat = trackMat(new THREE.MeshBasicMaterial({color: 0xff1e42}));

  interface VehicleBatch {
    cars: TrafficCar[];
    bodyInst: THREE.InstancedMesh;
    cabinInst: THREE.InstancedMesh;
    baseInst: THREE.InstancedMesh;
    chromeInst: THREE.InstancedMesh;
    headInst: THREE.InstancedMesh;
    tailInst: THREE.InstancedMesh;
  }

  const buildVehicleBatch = (kind: VehicleKind, cars: TrafficCar[]): VehicleBatch => {
    // 1) Painted sculpted body shell
    const bodyShape = new THREE.Shape();
    const glassShape = new THREE.Shape();
    let bodyWidth = 1.94;
    let glassWidth = 1.62;
    let wheelR = 0.37;
    let wheelZFront = 1.48;
    let wheelZRear = -1.44;
    let frontZ = 2.48;
    let rearZ = -2.44;
    let hlY = 0.62;
    let tlY = 0.74;
    let mirrorY = 0.96;
    let mirrorZ = 0.78;
    let hasRoofRails = false;
    let hasTruckBed = false;

    if (kind === 'sedan') {
      // Sleek sculpted luxury sports sedan / coupe
      bodyShape.moveTo(-2.38, 0.24);
      bodyShape.lineTo(2.42, 0.22);
      bodyShape.lineTo(2.48, 0.46);
      bodyShape.lineTo(2.32, 0.74);
      bodyShape.lineTo(1.24, 0.88);
      bodyShape.lineTo(0.46, 1.38);
      bodyShape.lineTo(-0.88, 1.38);
      bodyShape.lineTo(-1.78, 0.94);
      bodyShape.lineTo(-2.36, 0.86);
      bodyShape.lineTo(-2.44, 0.5);
      bodyShape.closePath();

      glassShape.moveTo(-1.66, 0.88);
      glassShape.lineTo(1.16, 0.86);
      glassShape.lineTo(0.44, 1.34);
      glassShape.lineTo(-0.84, 1.34);
      glassShape.closePath();
    } else if (kind === 'suv') {
      // Modern sculpted luxury SUV / Crossover
      bodyWidth = 2.08;
      glassWidth = 1.76;
      wheelR = 0.44;
      wheelZFront = 1.54;
      wheelZRear = -1.52;
      frontZ = 2.52;
      rearZ = -2.52;
      hlY = 0.82;
      tlY = 0.98;
      mirrorY = 1.18;
      mirrorZ = 0.82;
      hasRoofRails = true;

      bodyShape.moveTo(-2.44, 0.32);
      bodyShape.lineTo(2.44, 0.32);
      bodyShape.lineTo(2.52, 0.62);
      bodyShape.lineTo(2.38, 0.98);
      bodyShape.lineTo(1.26, 1.06);
      bodyShape.lineTo(0.76, 1.72);
      bodyShape.lineTo(-1.82, 1.72);
      bodyShape.lineTo(-2.38, 1.16);
      bodyShape.lineTo(-2.48, 0.62);
      bodyShape.closePath();

      glassShape.moveTo(-2.22, 1.08);
      glassShape.lineTo(1.18, 1.04);
      glassShape.lineTo(0.74, 1.66);
      glassShape.lineTo(-1.74, 1.66);
      glassShape.closePath();
    } else {
      // Authentic crew-cab street/muscle pickup truck (open cargo bed!)
      bodyWidth = 2.06;
      glassWidth = 1.74;
      wheelR = 0.45;
      wheelZFront = 1.72;
      wheelZRear = -1.62;
      frontZ = 2.74;
      rearZ = -2.7;
      hlY = 0.84;
      tlY = 0.92;
      mirrorY = 1.2;
      mirrorZ = 0.94;
      hasTruckBed = true;

      bodyShape.moveTo(-2.66, 0.36);
      bodyShape.lineTo(2.68, 0.36);
      bodyShape.lineTo(2.74, 0.72);
      bodyShape.lineTo(2.6, 1.08);
      bodyShape.lineTo(1.36, 1.12);
      bodyShape.lineTo(0.92, 1.76);
      bodyShape.lineTo(-0.32, 1.76);
      bodyShape.lineTo(-0.42, 1.12); // Sharp rear cab wall dropping to open bed rails!
      bodyShape.lineTo(-2.64, 1.12);
      bodyShape.lineTo(-2.7, 0.7);
      bodyShape.closePath();

      glassShape.moveTo(-0.34, 1.12);
      glassShape.lineTo(1.28, 1.1);
      glassShape.lineTo(0.88, 1.7);
      glassShape.lineTo(-0.28, 1.7);
      glassShape.closePath();
    }

    const bodyGeoRaw = new THREE.ExtrudeGeometry(bodyShape, {
      depth: bodyWidth,
      bevelEnabled: true,
      bevelThickness: 0.12,
      bevelSize: 0.1,
      bevelSegments: 2,
    });
    bodyGeoRaw.translate(0, 0, -bodyWidth * 0.5);
    bodyGeoRaw.rotateY(-Math.PI / 2);
    const bodyGeo = trackGeo(bodyGeoRaw);

    const glassGeoRaw = new THREE.ExtrudeGeometry(glassShape, {
      depth: glassWidth,
      bevelEnabled: true,
      bevelThickness: 0.06,
      bevelSize: 0.05,
      bevelSegments: 2,
    });
    glassGeoRaw.translate(0, 0, -glassWidth * 0.5);
    glassGeoRaw.rotateY(-Math.PI / 2);
    const cabinGeo = trackGeo(glassGeoRaw);

    // 3) Dark rubber tires, wheel arches, bumpers, undercarriage & pickup bedliner
    const baseParts: THREE.BufferGeometry[] = [];
    const underLen = frontZ - rearZ - 0.3;
    const under = new THREE.BoxGeometry(bodyWidth * 0.94, 0.24, underLen);
    under.translate(0, wheelR * 0.62, (frontZ + rearZ) * 0.5);
    baseParts.push(under);

    const frontBumper = new THREE.BoxGeometry(bodyWidth + 0.14, 0.24, 0.26);
    frontBumper.translate(0, wheelR * 0.95, frontZ + 0.02);
    baseParts.push(frontBumper);

    const rearBumper = new THREE.BoxGeometry(bodyWidth + 0.14, 0.24, 0.24);
    rearBumper.translate(0, wheelR * 1.0, rearZ - 0.02);
    baseParts.push(rearBumper);

    if (hasTruckBed) {
      // Recessed matte black bedliner surface on top of open pickup bed
      const bedLiner = new THREE.BoxGeometry(bodyWidth * 0.82, 0.12, 2.02);
      bedLiner.translate(0, 1.15, -1.5);
      baseParts.push(bedLiner);
    }

    const halfTrack = bodyWidth * 0.5 + 0.04;
    const wheelCoords: [number, number][] = [
      [-halfTrack, wheelZFront],
      [halfTrack, wheelZFront],
      [-halfTrack, wheelZRear],
      [halfTrack, wheelZRear],
    ];
    for (const [wx, wz] of wheelCoords) {
      const tire = new THREE.CylinderGeometry(wheelR, wheelR, 0.3, 14);
      tire.rotateZ(Math.PI / 2);
      tire.translate(wx, wheelR, wz);
      baseParts.push(tire);
    }
    const baseGeo = mergeParts(baseParts);

    // 4) Metallic chrome details: 4 inset alloy rims + recessed front grille + twin side mirrors + roof rails
    const chromeParts: THREE.BufferGeometry[] = [];
    for (const [wx, wz] of wheelCoords) {
      const rim = new THREE.CylinderGeometry(wheelR * 0.62, wheelR * 0.62, 0.325, 10);
      rim.rotateZ(Math.PI / 2);
      rim.translate(wx, wheelR, wz);
      chromeParts.push(rim);
    }
    // Front radiator grille bar
    const grille = new THREE.BoxGeometry(bodyWidth * 0.52, kind === 'sedan' ? 0.2 : 0.32, 0.12);
    grille.translate(0, hlY - 0.04, frontZ + 0.06);
    chromeParts.push(grille);
    // Twin side wing mirrors
    for (const side of [-1, 1]) {
      const mirror = new THREE.BoxGeometry(0.24, 0.13, 0.18);
      mirror.translate(side * (bodyWidth * 0.5 + 0.12), mirrorY, mirrorZ);
      chromeParts.push(mirror);
    }
    if (hasRoofRails) {
      for (const side of [-1, 1]) {
        const rail = new THREE.BoxGeometry(0.08, 0.08, 2.15);
        rail.translate(side * (glassWidth * 0.44), 1.79, -0.52);
        chromeParts.push(rail);
      }
    }
    const chromeGeo = mergeParts(chromeParts);

    // 5) Twin LED DRL headlights & 6) Crisp LED taillights
    const hlL = new THREE.BoxGeometry(0.46, 0.15, 0.12);
    hlL.translate(-bodyWidth * 0.37, hlY, frontZ + 0.05);
    const hlR = new THREE.BoxGeometry(0.46, 0.15, 0.12);
    hlR.translate(bodyWidth * 0.37, hlY, frontZ + 0.05);
    const headGeo = mergeParts([hlL, hlR]);

    const tlParts: THREE.BufferGeometry[] = [];
    if (kind === 'sedan') {
      const tlBar = new THREE.BoxGeometry(bodyWidth * 0.86, 0.12, 0.12);
      tlBar.translate(0, tlY, rearZ - 0.05);
      tlParts.push(tlBar);
    } else {
      const tlL = new THREE.BoxGeometry(0.32, 0.34, 0.12);
      tlL.translate(-bodyWidth * 0.4, tlY, rearZ - 0.05);
      const tlR = new THREE.BoxGeometry(0.32, 0.34, 0.12);
      tlR.translate(bodyWidth * 0.4, tlY, rearZ - 0.05);
      tlParts.push(tlL, tlR);
    }
    const tailGeo = mergeParts(tlParts);

    const n = cars.length;
    const bodyInst = new THREE.InstancedMesh(bodyGeo, carBodyMat, n);
    const cabinInst = new THREE.InstancedMesh(cabinGeo, carCabinMat, n);
    const baseInst = new THREE.InstancedMesh(baseGeo, carBaseMat, n);
    const chromeInst = new THREE.InstancedMesh(chromeGeo, carChromeMat, n);
    const headInst = new THREE.InstancedMesh(headGeo, carHeadlightMat, n);
    const tailInst = new THREE.InstancedMesh(tailGeo, carTaillightMat, n);

    for (const inst of [bodyInst, cabinInst, baseInst, chromeInst, headInst, tailInst]) {
      inst.frustumCulled = false;
    }
    cars.forEach((c, i) => {
      colorTmp.setHex(c.color);
      bodyInst.setColorAt(i, colorTmp);
    });
    if (bodyInst.instanceColor) bodyInst.instanceColor.needsUpdate = true;
    group.add(bodyInst, cabinInst, baseInst, chromeInst, headInst, tailInst);

    return {cars, bodyInst, cabinInst, baseInst, chromeInst, headInst, tailInst};
  };

  const vehicleBatches: VehicleBatch[] = [
    buildVehicleBatch('sedan', trafficData.filter((c) => c.kind === 'sedan')),
    buildVehicleBatch('suv', trafficData.filter((c) => c.kind === 'suv')),
    buildVehicleBatch('pickup', trafficData.filter((c) => c.kind === 'pickup')),
  ];

  // --- REALISTIC MULTI-FROND PALM TREES & LUSH DECIDUOUS PARK TREES ---
  const palmPositions: [number, number, number][] = [];
  // Line the waterfront boardwalk & park
  for (let z = -370; z <= 200; z += 22) {
    if (Math.abs(z + 165) < 28 || Math.abs(z - 10) < 38) continue;
    palmPositions.push([152, 4.2, z]);
    if (z % 44 === 0) {
      palmPositions.push([110, 4.2, z + 6]);
    }
  }
  // Line the scenic Central Park Promenade
  for (let z = -66; z <= 126; z += 24) {
    palmPositions.push([4, 4.2, z]);
    palmPositions.push([26, 4.2, z]);
  }
  // Palm accents near Marina Pier entrance & Emerald Key Resort Island
  palmPositions.push([152, 4.2, -182], [152, 4.2, -148], [164, 3.0, -184], [164, 3.0, -146]);
  for (let i = 0; i < 28; i++) {
    const angle = (i / 28) * Math.PI * 2;
    const rx = 104 + (i % 3) * 10;
    const rz = 152 + (i % 2) * 14;
    const px = 685 + Math.cos(angle) * rx;
    const pz = -55 + Math.sin(angle) * rz;
    if (Math.hypot(px - 665, pz + 55) < 34) continue; // Keep Emerald Key VTOL pad clear
    palmPositions.push([px, 5.4, pz]);
  }
  // Palm grove lining the new Northeast Palm Cape Resort Peninsula ([1720, 0, -1420])
  for (let i = 0; i < 24; i++) {
    const angle = (i / 24) * Math.PI * 2;
    const rx = 108 + (i % 3) * 14;
    const rz = 128 + (i % 2) * 16;
    const px = 1720 + Math.cos(angle) * rx;
    const pz = -1420 + Math.sin(angle) * rz;
    if (Math.hypot(px - 1720, pz + 1420) < 42) continue;
    palmPositions.push([px, 5.2, pz]);
  }

  // Gently curved segmented palm trunk
  const palmTrunkGeo = trackGeo(new THREE.CylinderGeometry(0.24, 0.56, 11.5, 8, 5));
  const trunkPos = palmTrunkGeo.attributes.position as THREE.BufferAttribute;
  for (let vi = 0; vi < trunkPos.count; vi++) {
    const ty = trunkPos.getY(vi);
    const norm = (ty + 5.75) / 11.5;
    trunkPos.setX(vi, trunkPos.getX(vi) + Math.sin(norm * Math.PI * 0.85) * 0.65);
  }
  palmTrunkGeo.computeVertexNormals();

  const palmTrunkMat = trackMat(
    new THREE.MeshStandardMaterial({color: 0x7c5e42, roughness: 0.92, metalness: 0.02}),
  );

  // Sculpted 9-frond arched tropical palm canopy (replaces simple cone!)
  const frondParts: THREE.BufferGeometry[] = [];
  for (let f = 0; f < 9; f++) {
    const a = (f / 9) * Math.PI * 2;
    const lift = f % 2 === 0 ? 0.34 : 0.08;
    // Inner arching petiole leaf blade
    const innerBlade = new THREE.BoxGeometry(0.85, 0.12, 2.75);
    innerBlade.rotateX(-0.22 - lift * 0.4);
    innerBlade.translate(0, 0.45 + lift * 0.45, 1.35);
    innerBlade.rotateY(a);
    frondParts.push(innerBlade);

    // Outer drooping feather frond tip
    const outerBlade = new THREE.ConeGeometry(0.62, 2.95, 4);
    outerBlade.scale(1.25, 1, 0.24);
    outerBlade.rotateX(Math.PI * 0.64 - lift * 0.28);
    outerBlade.translate(0, 0.12 + lift * 0.2, 3.65);
    outerBlade.rotateY(a);
    frondParts.push(outerBlade);
  }
  // Central frond crown hub
  const crownHub = new THREE.DodecahedronGeometry(0.75, 0);
  crownHub.translate(0, 0.15, 0);
  frondParts.push(crownHub);
  const palmCrownGeo = mergeParts(frondParts);

  const palmCrownMat = trackMat(
    new THREE.MeshStandardMaterial({color: 0x26994e, roughness: 0.68, metalness: 0.04}),
  );

  const palmCount = palmPositions.length;
  const palmTrunkInst = new THREE.InstancedMesh(palmTrunkGeo, palmTrunkMat, palmCount);
  const palmCrownInst = new THREE.InstancedMesh(palmCrownGeo, palmCrownMat, palmCount);
  const palmGreens = [0x1f9249, 0x2aa855, 0x197f40, 0x32b55f];

  palmPositions.forEach(([px, py, pz], i) => {
    const hScale = 0.85 + rng() * 0.42;
    const yaw = rng() * Math.PI * 2;
    const trunkH = 11.5 * hScale;

    dummy.position.set(px, py + trunkH * 0.5, pz);
    dummy.scale.set(1, hScale, 1);
    dummy.rotation.set(0, yaw, 0);
    dummy.updateMatrix();
    palmTrunkInst.setMatrixAt(i, dummy.matrix);

    const curveTipOffset = 0.55;
    const topX = px + Math.cos(yaw) * curveTipOffset;
    const topZ = pz - Math.sin(yaw) * curveTipOffset;
    const topY = py + trunkH - 0.1;

    dummy.position.set(topX, topY, topZ);
    dummy.scale.setScalar(0.95 * hScale);
    dummy.rotation.set(0, yaw + i * 0.6, 0);
    dummy.updateMatrix();
    palmCrownInst.setMatrixAt(i, dummy.matrix);
    colorTmp.setHex(palmGreens[i % palmGreens.length]);
    palmCrownInst.setColorAt(i, colorTmp);
  });

  palmTrunkInst.instanceMatrix.needsUpdate = true;
  palmTrunkInst.computeBoundingSphere();
  palmCrownInst.instanceMatrix.needsUpdate = true;
  if (palmCrownInst.instanceColor) palmCrownInst.instanceColor.needsUpdate = true;
  palmCrownInst.computeBoundingSphere();
  group.add(palmTrunkInst, palmCrownInst);

  // Lush multi-cluster deciduous urban park trees (Central Park & Waterfront Park)
  const parkTreePositions: [number, number, number][] = [];
  for (let z = -65; z <= 125; z += 18) {
    if (Math.abs(z - 30) < 28) continue;
    parkTreePositions.push([10 + (z % 3) * 3, 4.2, z]);
  }
  for (let z = -340; z <= 140; z += 36) {
    if (Math.abs(z - 10) < 42 || Math.abs(z + 165) < 30) continue;
    parkTreePositions.push([124, 4.2, z]);
  }
  const decCanopyParts: THREE.BufferGeometry[] = [];
  const leafLobes: [number, number, number, number][] = [
    [0, 5.8, 0, 2.9],
    [-1.6, 4.9, 0.9, 2.2],
    [1.6, 5.1, -0.7, 2.3],
    [0.2, 4.8, -1.5, 2.1],
    [-0.4, 6.7, 0.4, 2.0],
  ];
  for (const [lx, ly, lz, lr] of leafLobes) {
    const lobe = new THREE.IcosahedronGeometry(lr, 1);
    lobe.translate(lx, ly, lz);
    decCanopyParts.push(lobe);
  }
  const decCanopyGeo = mergeParts(decCanopyParts);
  const decTrunkGeo = trackGeo(new THREE.CylinderGeometry(0.32, 0.55, 4.6, 7));
  const decCanopyMat = trackMat(
    new THREE.MeshStandardMaterial({color: 0x2d8a4e, roughness: 0.78, metalness: 0.02}),
  );
  const decTrunkInst = new THREE.InstancedMesh(decTrunkGeo, palmTrunkMat, parkTreePositions.length);
  const decCanopyInst = new THREE.InstancedMesh(decCanopyGeo, decCanopyMat, parkTreePositions.length);
  parkTreePositions.forEach(([tx, ty, tz], i) => {
    const sc = 0.85 + (i % 4) * 0.14;
    dummy.position.set(tx, ty + 2.3 * sc, tz);
    dummy.scale.setScalar(sc);
    dummy.rotation.set(0, i * 1.1, 0);
    dummy.updateMatrix();
    decTrunkInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(tx, ty, tz);
    dummy.updateMatrix();
    decCanopyInst.setMatrixAt(i, dummy.matrix);
    colorTmp.setHex(i % 2 === 0 ? 0x2f9452 : 0x3ea65d);
    decCanopyInst.setColorAt(i, colorTmp);
  });
  decTrunkInst.instanceMatrix.needsUpdate = true;
  decCanopyInst.instanceMatrix.needsUpdate = true;
  if (decCanopyInst.instanceColor) decCanopyInst.instanceColor.needsUpdate = true;
  group.add(decTrunkInst, decCanopyInst);

  // --- SCULPTED REALISTIC LUXURY YACHTS & SPEEDBOATS CRUISING AZURE BAY + EXPANDED OCEAN ---
  interface YachtSpec {
    cx: number;
    cz: number;
    rx: number;
    rz: number;
    angle: number;
    angularSpeed: number;
    scale: number;
    stripeColor: number;
  }
  const yachtData: YachtSpec[] = Array.from({length: 28}, (_, i) => ({
    cx: i < 18 ? 350 + (i % 5) * 145 : 1120 + (i % 4) * 260,
    cz: i < 18 ? -560 + i * 78 : -1180 + (i - 18) * 265,
    rx: 65 + (i % 3) * 42,
    rz: 110 + (i % 4) * 46,
    angle: (i / 28) * Math.PI * 2,
    angularSpeed: (i % 2 === 0 ? 1 : -1) * (0.036 + (i % 3) * 0.015),
    scale: 0.92 + (i % 3) * 0.34,
    stripeColor: i % 3 === 0 ? 0x0ea5e9 : i % 3 === 1 ? 0x1e3a8a : 0xf43f5e,
  }));

  // Sculpted pointed V-hull yacht geometry (+Z = sharp bow, -Z = swim platform stern)
  const hullPlan = new THREE.Shape();
  hullPlan.moveTo(0, 9.6); // sharp bow point
  hullPlan.quadraticCurveTo(2.45, 5.2, 2.5, -1.8); // starboard beam curve
  hullPlan.lineTo(2.15, -8.2); // starboard stern quarter
  hullPlan.lineTo(-2.15, -8.2); // transom stern
  hullPlan.lineTo(-2.5, -1.8); // port beam curve
  hullPlan.quadraticCurveTo(-2.45, 5.2, 0, 9.6);
  const hullLowerRaw = new THREE.ExtrudeGeometry(hullPlan, {
    depth: 2.1,
    bevelEnabled: true,
    bevelThickness: 0.22,
    bevelSize: 0.18,
    bevelSegments: 2,
  });
  hullLowerRaw.rotateX(-Math.PI / 2); // now X = beam, Y = vertical (0..2.1), Z = -bow..+stern
  hullLowerRaw.rotateY(Math.PI); // now +Z = bow!
  // Add sculpted upper deckhouse & rear flybridge wing onto the white yacht hull
  const deckHouse = new THREE.BoxGeometry(3.5, 1.45, 8.2);
  deckHouse.translate(0, 2.6, -1.1);
  const flyRoof = new THREE.BoxGeometry(3.1, 0.35, 5.2);
  flyRoof.translate(0, 4.15, -1.8);
  const radarMast = new THREE.BoxGeometry(2.6, 0.26, 0.42);
  radarMast.translate(0, 4.95, -2.1);
  const yachtHullGeo = mergeParts([hullLowerRaw, deckHouse, flyRoof, radarMast]);

  // Wraparound dark tinted panoramic bridge windows + teak aft sunpad
  const bridgeFrontGlass = new THREE.BoxGeometry(3.62, 1.05, 5.4);
  bridgeFrontGlass.translate(0, 2.65, -0.45);
  const upperBridgeGlass = new THREE.BoxGeometry(2.95, 0.72, 2.6);
  upperBridgeGlass.translate(0, 3.65, -0.55);
  const yachtCabinGeo = mergeParts([bridgeFrontGlass, upperBridgeGlass]);

  const yachtWakeGeo = trackGeo(new THREE.PlaneGeometry(11.5, 34));
  yachtWakeGeo.rotateX(-Math.PI / 2);

  const yachtHullMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      roughness: 0.2,
      metalness: 0.24,
      envMapIntensity: 1.3,
    }),
  );
  const yachtCabinMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x0b1f36,
      roughness: 0.08,
      metalness: 0.9,
      envMapIntensity: 1.5,
    }),
  );
  const yachtWakeMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: textures.boatWakeMap,
      color: 0xffffff,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
    }),
  );

  const yachtHullInst = new THREE.InstancedMesh(yachtHullGeo, yachtHullMat, yachtData.length);
  const yachtCabinInst = new THREE.InstancedMesh(yachtCabinGeo, yachtCabinMat, yachtData.length);
  const yachtWakeInst = new THREE.InstancedMesh(yachtWakeGeo, yachtWakeMat, yachtData.length);
  yachtHullInst.frustumCulled = false;
  yachtCabinInst.frustumCulled = false;
  yachtWakeInst.frustumCulled = false;
  group.add(yachtHullInst, yachtCabinInst, yachtWakeInst);

  // --- OFFSHORE OCEAN CONTAINER CARGO FREIGHTERS (Deep-Sea Realism) ---
  const freighterSpecs: [number, number, number][] = [
    [1480, 880, 0.32],
    [1940, -480, -0.48],
    [980, -1120, 0.85],
  ];
  const freighterHullMat = trackMat(
    new THREE.MeshStandardMaterial({color: 0x1e293b, roughness: 0.58, metalness: 0.42}),
  );
  const freighterRedMat = trackMat(
    new THREE.MeshStandardMaterial({color: 0x991b1b, roughness: 0.68, metalness: 0.22}),
  );
  const freighterColors = [0xdc2626, 0x0284c7, 0xd97706, 0x059669, 0x475569];
  const freighterBoxMats = freighterColors.map((hex) =>
    trackMat(new THREE.MeshStandardMaterial({color: hex, roughness: 0.62, metalness: 0.28})),
  );
  freighterSpecs.forEach(([fx, fz, frot], fi) => {
    const ship = new THREE.Group();
    ship.position.set(fx, 0, fz);
    ship.rotation.y = frot;
    const keel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(22, 5, 118)), freighterRedMat);
    keel.position.set(0, 1.6, 0);
    const hull = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(24, 7.5, 124)), freighterHullMat);
    hull.position.set(0, 7.2, 0);
    const bow = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(12.2, 22, 4)), freighterHullMat);
    bow.rotation.x = Math.PI / 2;
    bow.rotation.z = Math.PI / 4;
    bow.position.set(0, 7.2, 72);
    const bridge = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(18, 22, 16)), whiteTrimMat);
    bridge.position.set(0, 21, -46);
    const bridgeWin = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(19, 3.2, 12)), hangarDarkGlassMat);
    bridgeWin.position.set(0, 28, -44);
    const funnel = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(2.6, 3.2, 10, 10)), freighterRedMat);
    funnel.position.set(0, 35, -50);
    ship.add(keel, hull, bow, bridge, bridgeWin, funnel);
    // Stacked colorful ocean freight containers
    for (let row = 0; row < 4; row++) {
      for (let col = -1; col <= 1; col++) {
        const stackH = 5.5 + ((row + col + fi + 4) % 3) * 3.4;
        const box = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(6.2, stackH, 16)),
          freighterBoxMats[(row * 3 + col + fi + 6) % freighterBoxMats.length],
        );
        box.position.set(col * 6.8, 11 + stackH * 0.5, -24 + row * 19);
        ship.add(box);
      }
    }
    group.add(ship);
    colliders.push({cx: fx, cy: 12, cz: fz, hx: 16, hy: 14, hz: 68});
  });

  // --- PACIFICA INTERNATIONAL AIRPORT (West Airfield) ---
  const runwayMat = trackMat(
    new THREE.MeshStandardMaterial({map: textures.runwayMap, roughness: 0.8, metalness: 0.1}),
  );
  const runwayGeo = trackGeo(new THREE.PlaneGeometry(36, 360));
  runwayGeo.rotateX(-Math.PI / 2);
  const runway1 = new THREE.Mesh(runwayGeo, runwayMat);
  runway1.position.set(-345, 4.06, 310);
  runway1.receiveShadow = true;
  group.add(runway1);

  const runway2 = new THREE.Mesh(runwayGeo, runwayMat);
  runway2.position.set(-285, 4.06, 310);
  runway2.receiveShadow = true;
  group.add(runway2);

  // Airport Control Tower (sleek white + panoramic cyan-glass cab + spinning ATC radar dish)
  const atcStem = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(4.2, 6.8, 44, 14)), whiteTrimMat);
  atcStem.position.set(-245, 26, 265);
  group.add(atcStem);
  const atcCab = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(11.5, 8.2, 8.5, 14)), skyscraperAzureMat);
  atcCab.position.set(-245, 50, 265);
  group.add(atcCab);
  const atcRoof = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(12.2, 12.2, 1.4, 14)), cyanAccentMat);
  atcRoof.position.set(-245, 54.8, 265);
  group.add(atcRoof);

  const atcRadarGroup = new THREE.Group();
  atcRadarGroup.position.set(-245, 58.6, 265);
  const atcRadarMast = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.65, 0.9, 6.2, 8)), whiteTrimMat);
  const atcRadarDish = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(10.5, 2.2, 0.85)), whiteTrimMat);
  atcRadarDish.position.y = 2.6;
  const atcRadarTip = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.85, 8, 8)), beaconRedMat);
  atcRadarTip.position.y = 4.6;
  atcRadarGroup.add(atcRadarMast, atcRadarDish, atcRadarTip);
  group.add(atcRadarGroup);
  colliders.push({cx: -245, cy: 29, cz: 265, hx: 10, hy: 26, hz: 10});

  // Runway Edge, Green Threshold & PAPI Glideslope Approach Lights + Airport Windsock
  const runwayGreenMat = trackMat(new THREE.MeshBasicMaterial({color: 0x22c55e}));
  const runwayWhiteMat = trackMat(new THREE.MeshBasicMaterial({color: 0xf8fafc}));
  const runwayRedMat = trackMat(new THREE.MeshBasicMaterial({color: 0xef4444}));
  const rwLampGeo = trackGeo(new THREE.BoxGeometry(0.9, 0.55, 0.9));
  for (const rwx of [-345, -285]) {
    // Threshold bar (green north, red south)
    for (let k = -3; k <= 3; k++) {
      const thN = new THREE.Mesh(rwLampGeo, runwayGreenMat);
      thN.position.set(rwx + k * 4.5, 4.35, 131);
      const thS = new THREE.Mesh(rwLampGeo, runwayRedMat);
      thS.position.set(rwx + k * 4.5, 4.35, 489);
      group.add(thN, thS);
    }
    // Runway edge guide markers
    for (let rz = 155; rz <= 465; rz += 38) {
      const eL = new THREE.Mesh(rwLampGeo, runwayWhiteMat);
      eL.position.set(rwx - 19, 4.32, rz);
      const eR = new THREE.Mesh(rwLampGeo, runwayWhiteMat);
      eR.position.set(rwx + 19, 4.32, rz);
      group.add(eL, eR);
    }
  }
  // Windsock near runway midfield
  const wsPole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.2, 0.28, 10, 6)), whiteTrimMat);
  wsPole.position.set(-262, 9, 232);
  const wsCone = new THREE.Mesh(
    trackGeo(new THREE.ConeGeometry(0.9, 4.2, 8, 1, true)),
    trackMat(new THREE.MeshStandardMaterial({color: 0xf97316, roughness: 0.65, side: THREE.DoubleSide})),
  );
  wsCone.rotation.z = -Math.PI * 0.44;
  wsCone.position.set(-259.8, 13.4, 232);
  group.add(wsPole, wsCone);

  // Airport Terminal Hangars + Glass Passenger Boarding Jetways
  for (let i = 0; i < 2; i++) {
    const tz = 345 + i * 74;
    const term = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(34, 15, 54)), hangarMetalMat);
    term.position.set(-235, 11.5, tz);
    const termGlass = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(34.6, 5.5, 50)), hangarDarkGlassMat);
    termGlass.position.set(-235, 12.5, tz);
    const termRoofTrim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(35.2, 1.0, 55.2)), cyanAccentMat);
    termRoofTrim.position.set(-235, 19.2, tz);
    // Extending elevated glass jetway skybridge + rotunda pillar
    const jetway = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(16, 3.6, 4.4)), whiteTrimMat);
    jetway.position.set(-258, 11.2, tz - 10);
    const jetwayWin = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(15.2, 1.8, 4.6)), hangarDarkGlassMat);
    jetwayWin.position.set(-258, 11.4, tz - 10);
    const jetwayLeg = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.8, 1.0, 7.2, 8)), hangarMetalMat);
    jetwayLeg.position.set(-264, 7.6, tz - 10);
    group.add(term, termGlass, termRoofTrim, jetway, jetwayWin, jetwayLeg);
    colliders.push({cx: -235, cy: 11.5, cz: tz, hx: 17, hy: 7.5, hz: 27});
  }

  // --- HARBOR INDUSTRIAL CARGO PORT (South Port) ---
  const cargoDeckGeo = trackGeo(new THREE.BoxGeometry(110, 10, 145));
  const cargoDeck = new THREE.Mesh(cargoDeckGeo, pierMat);
  cargoDeck.position.set(115, 5.0, 350);
  cargoDeck.receiveShadow = true;
  group.add(cargoDeck);
  colliders.push({cx: 115, cy: 5.0, cz: 350, hx: 55, hy: 5.0, hz: 72.5, isPad: true, padId: 'harbor_cargo'});

  // Shipping containers (Vibrant realistic maritime color variation)
  const containerGeo = trackGeo(new THREE.BoxGeometry(6, 3.6, 13));
  const containerMat = trackMat(new THREE.MeshStandardMaterial({roughness: 0.58, metalness: 0.34}));
  const containerInst = new THREE.InstancedMesh(containerGeo, containerMat, 28);
  const cColors = [0xdc2626, 0x0284c7, 0x16a34a, 0xea580c, 0xf59e0b, 0x3b82f6];
  let ci = 0;
  for (let row = 0; row < 4; row++) {
    for (let stack = 0; stack < 2; stack++) {
      for (let col = 0; col < 3; col++) {
        if (ci >= 28) break;
        dummy.position.set(74 + col * 8.5, 11.8 + stack * 3.7, 295 + row * 18);
        dummy.scale.set(1, 1, 1);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        containerInst.setMatrixAt(ci, dummy.matrix);
        colorTmp.setHex(cColors[ci % cColors.length]);
        containerInst.setColorAt(ci, colorTmp);
        ci++;
      }
    }
  }
  containerInst.count = ci;
  containerInst.instanceMatrix.needsUpdate = true;
  if (containerInst.instanceColor) containerInst.instanceColor.needsUpdate = true;
  containerInst.computeBoundingSphere();
  group.add(containerInst);

  // Port Gantry Cranes (Detailed A-Frame Steel Portals, Glass Trolley Cabs & Hoisted Containers)
  const craneMat = trackMat(new THREE.MeshStandardMaterial({color: 0xf97316, roughness: 0.45, metalness: 0.5}));
  const craneCableMat = trackMat(new THREE.MeshStandardMaterial({color: 0x334155, roughness: 0.4, metalness: 0.8}));
  const hoistedContMat = trackMat(new THREE.MeshStandardMaterial({color: 0x0284c7, roughness: 0.55, metalness: 0.35}));
  for (const cz of [315, 385]) {
    const leg1 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.4, 35, 2.4)), craneMat);
    leg1.position.set(158, 27.5, cz - 8);
    const leg2 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.4, 35, 2.4)), craneMat);
    leg2.position.set(158, 27.5, cz + 8);
    const legBack1 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.0, 35, 2.0)), craneMat);
    legBack1.position.set(145, 27.5, cz - 8);
    const legBack2 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.0, 35, 2.0)), craneMat);
    legBack2.position.set(145, 27.5, cz + 8);
    const cross = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(15, 2.2, 17)), whiteTrimMat);
    cross.position.set(151.5, 31, cz);
    const apexFrame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.2, 14, 17)), craneMat);
    apexFrame.position.set(158, 50, cz);
    const boom = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(52, 2.8, 4.2)), craneMat);
    boom.position.set(164, 44, cz);
    // Diagonal forestay cables from crane apex to outer boom tip
    const stay = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.28, 0.28, 30, 6)), craneCableMat);
    stay.position.set(172, 50, cz);
    stay.rotation.z = 1.18;
    // Elevated glass trolley operator cab + suspended shipping container mid-hoist
    const cab = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.2, 3.0, 3.6)), hangarDarkGlassMat);
    cab.position.set(174, 41.2, cz);
    const cable1 = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.16, 0.16, 13, 5)), craneCableMat);
    cable1.position.set(174, 33.5, cz - 4.2);
    const cable2 = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.16, 0.16, 13, 5)), craneCableMat);
    cable2.position.set(174, 33.5, cz + 4.2);
    const liftedBox = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.6, 3.4, 12.2)), hoistedContMat);
    liftedBox.position.set(174, 25.5, cz);
    const topBeacon = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.9, 8, 8)), beaconRedMat);
    topBeacon.position.set(158, 58, cz);
    group.add(
      leg1,
      leg2,
      legBack1,
      legBack2,
      cross,
      apexFrame,
      boom,
      stay,
      cab,
      cable1,
      cable2,
      liftedBox,
      topBeacon,
    );
    colliders.push({cx: 158, cy: 27, cz, hx: 3.5, hy: 18, hz: 10});
  }

  // --- EXPANDED DISTRICT 1: SUSPENSION BAY BRIDGE (Mainland ↔ Emerald Key Island, z = -310) ---
  // Road deck sits at y = 48 so aircraft can cleanly dive through Gate 3 ([365, 26, -310]) underneath!
  const bridgeTowerMat = trackMat(
    new THREE.MeshStandardMaterial({color: 0xe1493c, roughness: 0.42, metalness: 0.45}),
  );
  const bridgeCableMat = trackMat(
    new THREE.MeshStandardMaterial({color: 0xe2e8f0, roughness: 0.35, metalness: 0.72}),
  );
  const bridgeDeck = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(435, 2.8, 22)), highwayMat);
  bridgeDeck.position.set(370, 48, -310);
  bridgeDeck.receiveShadow = true;
  group.add(bridgeDeck);
  colliders.push({cx: 370, cy: 48, cz: -310, hx: 218, hy: 1.5, hz: 11});

  // Glowing cyan bridge edge trim strips
  const bridgeTrimN = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(435, 0.8, 0.9)), cyanAccentMat);
  bridgeTrimN.position.set(370, 49.6, -321.2);
  const bridgeTrimS = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(435, 0.8, 0.9)), cyanAccentMat);
  bridgeTrimS.position.set(370, 49.6, -298.8);
  group.add(bridgeTrimN, bridgeTrimS);

  // Sloped West & East bridge approach ramps connecting mainland & Emerald Key Island
  const westRamp = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(72, 2.6, 20)), highwayMat);
  westRamp.position.set(126, 27, -310);
  westRamp.rotation.z = 0.54;
  const eastRamp = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(72, 2.6, 20)), highwayMat);
  eastRamp.position.set(614, 29, -310);
  eastRamp.rotation.z = -0.5;
  group.add(westRamp, eastRamp);

  // Twin Iconic Suspension H-Towers at x = 275 and x = 465 (190m wide center underpass!)
  const cableGeo = trackGeo(new THREE.CylinderGeometry(0.32, 0.32, 1, 6));
  const vFrom = new THREE.Vector3();
  const vTo = new THREE.Vector3();
  const vDir = new THREE.Vector3();
  const vUp = new THREE.Vector3(0, 1, 0);
  const addBridgeCable = (x1: number, y1: number, z1: number, x2: number, y2: number, z2: number) => {
    vFrom.set(x1, y1, z1);
    vTo.set(x2, y2, z2);
    vDir.subVectors(vTo, vFrom);
    const len = vDir.length();
    const m = new THREE.Mesh(cableGeo, bridgeCableMat);
    m.scale.set(1, len, 1);
    m.position.copy(vFrom).addScaledVector(vDir, 0.5);
    m.quaternion.setFromUnitVectors(vUp, vDir.normalize());
    group.add(m);
  };

  for (const bx of [275, 465]) {
    for (const bz of [-322, -298]) {
      const col = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.5, 114, 5.5)), bridgeTowerMat);
      col.position.set(bx, 57, bz);
      col.castShadow = true;
      group.add(col);
      colliders.push({cx: bx, cy: 57, cz: bz, hx: 3.0, hy: 57, hz: 3.0});

      const tip = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(1.1, 8, 8)), beaconRedMat);
      tip.position.set(bx, 115.2, bz);
      group.add(tip);

      // Diagonal fan stays down to the road deck
      for (const spanOffset of [-90, -64, -38, 38, 64, 90]) {
        addBridgeCable(bx, 108, bz, bx + spanOffset, 49.2, bz);
      }
    }
    const crossMid = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.2, 4.2, 26)), bridgeTowerMat);
    crossMid.position.set(bx, 82, -310);
    const crossTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.5, 4.8, 26)), bridgeTowerMat);
    crossTop.position.set(bx, 108, -310);
    // Concrete marine ship-fender caisson pier at waterline + structural diagonal X-brace
    const fenderPier = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(15, 7.5, 38)), pierMat);
    fenderPier.position.set(bx, 2.8, -310);
    const xBraceA = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.2, 2.2, 31)), bridgeTowerMat);
    xBraceA.position.set(bx, 95, -310);
    xBraceA.rotation.x = 0.68;
    const xBraceB = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.2, 2.2, 31)), bridgeTowerMat);
    xBraceB.position.set(bx, 95, -310);
    xBraceB.rotation.x = -0.68;
    group.add(crossMid, crossTop, fenderPier, xBraceA, xBraceB);
  }
  // Glowing Warm Bridge Deck Lampposts lining both sides of the suspension span
  const bLampPoleGeo = trackGeo(new THREE.CylinderGeometry(0.22, 0.28, 7.2, 6));
  const bLampBulbGeo = trackGeo(new THREE.SphereGeometry(0.55, 6, 6));
  for (let lx = 185; lx <= 555; lx += 46) {
    for (const lz of [-320.2, -299.8]) {
      const lp = new THREE.Mesh(bLampPoleGeo, bridgeCableMat);
      lp.position.set(lx, 53.0, lz);
      const lb = new THREE.Mesh(bLampBulbGeo, goldAccentMat);
      lb.position.set(lx, 56.8, lz);
      group.add(lp, lb);
    }
  }

  // --- EXPANDED DISTRICT 2: EMERALD KEY RESORT ISLAND (East Azure Bay) ---
  const islandShoal = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(165, 185, 0.7, 28)), shoalMat);
  islandShoal.scale.set(0.95, 1, 1.38);
  islandShoal.position.set(685, 0.2, -55);
  group.add(islandShoal);

  const islandBeach = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(132, 148, 3.6, 26)), beachMat);
  islandBeach.scale.set(0.92, 1, 1.38);
  islandBeach.position.set(685, 1.8, -55);
  islandBeach.receiveShadow = true;
  group.add(islandBeach);

  const islandLush = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(114, 126, 4.6, 24)), parkGrassMat);
  islandLush.scale.set(0.9, 1, 1.36);
  islandLush.position.set(685, 4.2, -55);
  islandLush.receiveShadow = true;
  group.add(islandLush);
  colliders.push({cx: 685, cy: 3.2, cz: -55, hx: 112, hy: 3.4, hz: 162});

  // Emerald Key Resort Elevated VTOL Landing Deck (pad at [665, 16.2, -55])
  const resortPadDeck = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(48, 16, 48)), whiteTrimMat);
  resortPadDeck.position.set(665, 8.0, -55);
  resortPadDeck.receiveShadow = true;
  const resortPadGlow = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(49.2, 0.8, 49.2)), goldAccentMat);
  resortPadGlow.position.set(665, 15.8, -55);
  group.add(resortPadDeck, resortPadGlow);
  colliders.push({cx: 665, cy: 8.0, cz: -55, hx: 24, hy: 8.0, hz: 24, isPad: true, padId: 'emerald_key_resort'});

  // 4 Sunlit Luxury Coastal Resort Towers (clear of Gate 6 at [715, 36, -65] and Gate 5 at [645, 44, -205])
  const resortTowers: [number, number, number, number, number][] = [
    [625, -145, 24, 24, 58],
    [735, -140, 22, 22, 48],
    [630, 58, 24, 26, 62],
    [732, 42, 22, 24, 52],
  ];
  for (const [rx, rz, rw, rd, rh] of resortTowers) {
    const rt = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(rw, rh, rd)), skyscraperWarmMat);
    rt.position.set(rx, 6 + rh * 0.5, rz);
    rt.castShadow = true;
    rt.receiveShadow = true;
    const rc = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(rw + 1.4, 1.5, rd + 1.4)), goldAccentMat);
    rc.position.set(rx, 6 + rh - 0.6, rz);
    group.add(rt, rc);
    colliders.push({cx: rx, cy: 6 + rh * 0.5, cz: rz, hx: rw * 0.5, hy: rh * 0.5, hz: rd * 0.5});
  }

  // --- EXPANDED DISTRICT 3: SIERRA RIDGE OBSERVATORY PLATEAU (West Highlands) ---
  const highlandRockMat = trackMat(
    new THREE.MeshStandardMaterial({color: 0x6b7c74, roughness: 0.9, metalness: 0.04, flatShading: true}),
  );
  const mesaBase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(132, 185, 74, 14)), highlandRockMat);
  mesaBase.position.set(-715, 37, -95);
  mesaBase.receiveShadow = true;
  const mesaCap = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(126, 134, 4, 14)), parkGrassMat);
  mesaCap.position.set(-715, 75.5, -95);
  mesaCap.receiveShadow = true;
  group.add(mesaBase, mesaCap);
  colliders.push({cx: -715, cy: 38.5, cz: -95, hx: 118, hy: 38.5, hz: 118});

  // Sierra Ridge VTOL Overlook Pad Deck (pad at [-715, 78.2, -95])
  const obsPadDeck = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(52, 4, 52)), pierMat);
  obsPadDeck.position.set(-715, 76.0, -95);
  obsPadDeck.receiveShadow = true;
  const obsPadGlow = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(53.2, 0.7, 53.2)), cyanAccentMat);
  obsPadGlow.position.set(-715, 77.8, -95);
  group.add(obsPadDeck, obsPadGlow);
  colliders.push({cx: -715, cy: 39, cz: -95, hx: 26, hy: 39, hz: 26, isPad: true, padId: 'canyon_observatory'});

  // Iconic White Astronomical Observatory Dome & Glass Control Wing beside the overlook pad
  const obsWing = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(28, 12, 46)), whiteTrimMat);
  obsWing.position.set(-768, 83, -128);
  const obsDomeBase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(14, 15, 10, 18)), whiteTrimMat);
  obsDomeBase.position.set(-768, 92, -128);
  const obsDome = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(14, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.55)),
    hangarMetalMat,
  );
  obsDome.position.set(-768, 96, -128);
  const obsSlit = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.2, 13, 14.5)), hangarDarkGlassMat);
  obsSlit.position.set(-768, 102, -121);
  group.add(obsWing, obsDomeBase, obsDome, obsSlit);
  colliders.push({cx: -768, cy: 92, cz: -128, hx: 16, hy: 16, hz: 23});

  // --- EXPANDED DISTRICT 4: SOUTH BAY OFFSHORE WIND FARM (12 Animated Spinning Turbines) ---
  const turbinePositions: [number, number][] = [
    [340, 445],
    [435, 425],
    [545, 435],
    [650, 455],
    [355, 520],
    [445, 570],
    [590, 585],
    [665, 565],
    [395, 670],
    [485, 685],
    [580, 695],
    [665, 680],
  ];
  const turbineMastGeo = trackGeo(new THREE.CylinderGeometry(1.1, 2.4, 72, 10));
  const turbineBaseGeo = trackGeo(new THREE.CylinderGeometry(4.8, 5.8, 7, 10));
  const turbineHubGeo = trackGeo(new THREE.BoxGeometry(3.2, 3.2, 7.2));
  const turbineBladeGeo = trackGeo(new THREE.BoxGeometry(1.45, 29, 0.42));
  const turbineBaseMat = trackMat(
    new THREE.MeshStandardMaterial({color: 0xf59e0b, roughness: 0.48, metalness: 0.35}),
  );

  const turbineRotors: THREE.Group[] = [];
  turbinePositions.forEach(([tx, tz], idx) => {
    const base = new THREE.Mesh(turbineBaseGeo, turbineBaseMat);
    base.position.set(tx, 3.2, tz);
    const mast = new THREE.Mesh(turbineMastGeo, whiteTrimMat);
    mast.position.set(tx, 39, tz);
    const hub = new THREE.Mesh(turbineHubGeo, whiteTrimMat);
    hub.position.set(tx, 75, tz);
    const beacon = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.9, 6, 6)), beaconRedMat);
    beacon.position.set(tx, 77.6, tz);

    const rotor = new THREE.Group();
    rotor.position.set(tx, 75, tz - 3.8);
    rotor.rotation.z = idx * 0.7;
    for (let b = 0; b < 3; b++) {
      const arm = new THREE.Group();
      arm.rotation.z = (b * Math.PI * 2) / 3;
      const blade = new THREE.Mesh(turbineBladeGeo, whiteTrimMat);
      blade.position.y = 14.5;
      arm.add(blade);
      rotor.add(arm);
    }
    turbineRotors.push(rotor);
    group.add(base, mast, hub, beacon, rotor);
    colliders.push({cx: tx, cy: 38, cz: tz, hx: 3.2, hy: 38, hz: 3.2});
  });

  // --- EXPANDED DISTRICT 5: NORTH POINT LIGHTHOUSE ISLET ([340, 0, -670]) ---
  const lightIslet = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(28, 42, 9, 12)), parkGrassMat);
  lightIslet.position.set(340, 4.0, -670);
  const lightTowerWhite = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(3.2, 5.6, 36, 14)), whiteTrimMat);
  lightTowerWhite.position.set(340, 26, -670);
  const lightBand1 = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(4.1, 4.5, 6.5, 14)), bridgeTowerMat);
  lightBand1.position.set(340, 22, -670);
  const lightBand2 = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(3.5, 3.8, 6.5, 14)), bridgeTowerMat);
  lightBand2.position.set(340, 34, -670);
  const lightLantern = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(3.8, 3.8, 4.5, 14)), goldAccentMat);
  lightLantern.position.set(340, 46, -670);
  const lightCap = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(4.2, 4.5, 14)), bridgeTowerMat);
  lightCap.position.set(340, 50.5, -670);
  group.add(lightIslet, lightTowerWhite, lightBand1, lightBand2, lightLantern, lightCap);
  colliders.push({cx: 340, cy: 25, cz: -670, hx: 8, hy: 26, hz: 8});

  // --- GRAPHICS UPGRADE 1: HOLOGRAPHIC / NEON SKYSCRAPER BILLBOARDS ---
  const billboardTextures: THREE.CanvasTexture[] = [];
  const createBillboardTexture = (
    title: string,
    sub: string,
    bgHex: string,
    accentHex: string,
  ): THREE.CanvasTexture => {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 192;
    const ctx = canvas.getContext('2d')!;
    const grad = ctx.createLinearGradient(0, 0, 512, 192);
    grad.addColorStop(0, bgHex);
    grad.addColorStop(1, '#09111E');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 192);

    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 8;
    ctx.strokeRect(8, 8, 496, 176);

    ctx.fillStyle = accentHex;
    ctx.fillRect(28, 36, 12, 120);

    ctx.fillStyle = '#F8FAFC';
    ctx.font = 'bold 50px sans-serif';
    ctx.fillText(title, 58, 98);

    ctx.fillStyle = accentHex;
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText(sub, 58, 142);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    billboardTextures.push(tex);
    return tex;
  };

  const billboardSpecs: {
    x: number;
    y: number;
    z: number;
    rotY: number;
    w: number;
    h: number;
    title: string;
    sub: string;
    bg: string;
    accent: string;
  }[] = [
    // Flush-mounted strictly onto the exact east curtain-wall faces of Hero Towers (zero protrusion)
    {x: -32.6, y: 112, z: -70, rotY: Math.PI / 2, w: 26, h: 9.5, title: 'MERIDIAN', sub: 'SKYLINE TERMINAL', bg: '#0C2B4B', accent: '#38BDF8'},
    {x: -119.6, y: 82, z: -210, rotY: Math.PI / 2, w: 24, h: 9.0, title: 'SOLARIS AERO', sub: 'ELECTRIC VTOL', bg: '#2C2208', accent: '#FBBF24'},
    {x: -165.6, y: 126, z: -620, rotY: Math.PI / 2, w: 28, h: 10.5, title: 'HELIOS LABS', sub: 'PROPULSION CORE', bg: '#08332C', accent: '#34D399'},
  ];

  const billboardFrameMat = trackMat(
    new THREE.MeshStandardMaterial({color: 0x0f172a, roughness: 0.4, metalness: 0.7}),
  );
  billboardSpecs.forEach((bb) => {
    const tex = createBillboardTexture(bb.title, bb.sub, bb.bg, bb.accent);
    const screenMat = trackMat(
      new THREE.MeshBasicMaterial({
        map: tex,
        side: THREE.DoubleSide,
      }),
    );
    const holder = new THREE.Group();
    holder.position.set(bb.x, bb.y, bb.z);
    holder.rotation.y = bb.rotY;
    const frame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(bb.w + 1.4, bb.h + 1.4, 0.8)), billboardFrameMat);
    const screen = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(bb.w, bb.h)), screenMat);
    screen.position.z = 0.46;
    holder.add(frame, screen);
    group.add(holder);
  });

  // --- GRAPHICS UPGRADE 2: PARKED EXECUTIVE JETS & AIRLINERS AT PACIFICA AIRPORT ---
  const jetBodyMat = trackMat(
    new THREE.MeshStandardMaterial({color: 0xf8fafc, roughness: 0.24, metalness: 0.55}),
  );
  const jetStripeMat = trackMat(
    new THREE.MeshStandardMaterial({color: 0x0284c7, roughness: 0.3, metalness: 0.5}),
  );
  const jetDarkMat = trackMat(
    new THREE.MeshStandardMaterial({color: 0x1e293b, roughness: 0.35, metalness: 0.7}),
  );
  const parkedJets: [number, number, number, number][] = [
    [-358, 195, Math.PI * 0.42, 1.1],
    [-362, 238, Math.PI * 0.48, 1.25],
    [-355, 292, Math.PI * 0.54, 1.0],
    [-255, 315, -Math.PI * 0.15, 0.95],
  ];
  parkedJets.forEach(([jx, jz, jrot, jscale]) => {
    const jet = new THREE.Group();
    jet.position.set(jx, 4.2, jz);
    jet.rotation.y = jrot;
    jet.scale.setScalar(jscale);

    const fuse = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.5, 1.6, 22, 12)), jetBodyMat);
    fuse.rotation.x = Math.PI / 2;
    fuse.position.y = 2.6;
    const nose = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(1.5, 4.5, 12)), jetBodyMat);
    nose.rotation.x = -Math.PI / 2;
    nose.position.set(0, 2.6, -13.2);
    const wing = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(21, 0.45, 3.8)), jetBodyMat);
    wing.position.set(0, 2.1, 0.5);
    const tail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.45, 5.2, 3.6)), jetStripeMat);
    tail.position.set(0, 5.2, 9.2);
    const hStab = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(8.5, 0.35, 2.2)), jetBodyMat);
    hStab.position.set(0, 3.2, 9.8);
    for (const sx of [-4.6, 4.6]) {
      const eng = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.75, 0.65, 3.2, 10)), jetDarkMat);
      eng.rotation.x = Math.PI / 2;
      eng.position.set(sx, 1.4, -0.5);
      jet.add(eng);
    }
    jet.add(fuse, nose, wing, tail, hStab);
    group.add(jet);
    colliders.push({cx: jx, cy: 7.5, cz: jz, hx: 9 * jscale, hy: 4.5, hz: 9 * jscale});
  });

  // --- EXPANDED 3.2KM LANDMARK 6: USS VANGUARD OFFSHORE AIRCRAFT CARRIER ([1280, 0, 260]) ---
  const carrierRadarMeshes: THREE.Object3D[] = [];
  {
    const cx = 1280;
    const cz = 260;
    const carrierGroup = new THREE.Group();
    carrierGroup.position.set(cx, 0, cz);

    const hullMat = trackMat(
      new THREE.MeshStandardMaterial({color: 0x334155, roughness: 0.62, metalness: 0.48}),
    );
    const deckMat = trackMat(
      new THREE.MeshStandardMaterial({color: 0x1e2530, roughness: 0.72, metalness: 0.25}),
    );
    const deckLineMat = trackMat(
      new THREE.MeshBasicMaterial({color: 0xfacc15}),
    );
    const carrierRedMat = trackMat(
      new THREE.MeshStandardMaterial({color: 0x991b1b, roughness: 0.75, metalness: 0.15}),
    );

    // Massive naval hull + waterline boot
    const lowerHull = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(58, 12, 235)), carrierRedMat);
    lowerHull.position.set(0, 2.5, 0);
    const upperHull = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(64, 10, 250)), hullMat);
    upperHull.position.set(0, 12.2, 0);
    // Flight deck top precisely at y = 18.0
    const flightDeck = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(76, 1.8, 276)), deckMat);
    flightDeck.position.set(0, 17.1, 0);
    flightDeck.receiveShadow = true;
    carrierGroup.add(lowerHull, upperHull, flightDeck);

    // Painted deck centerline & runway markings
    for (let s = -110; s <= 110; s += 20) {
      const dash = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.4, 0.15, 10)), deckLineMat);
      dash.position.set(-8, 18.06, s);
      carrierGroup.add(dash);
    }
    const edgeL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.0, 0.15, 268)), whiteTrimMat);
    edgeL.position.set(-36, 18.06, 0);
    const edgeR = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.0, 0.15, 268)), whiteTrimMat);
    edgeR.position.set(36, 18.06, 0);
    carrierGroup.add(edgeL, edgeR);

    // Starboard Superstructure Control Island & Rotating Radar Array
    const island = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(14, 24, 44)), hullMat);
    island.position.set(28, 30, -18);
    island.castShadow = true;
    const bridgeGlass = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(14.5, 4.2, 24)), hangarDarkGlassMat);
    bridgeGlass.position.set(28, 36, -24);
    const mastPole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.1, 1.6, 16, 8)), hullMat);
    mastPole.position.set(28, 50, -14);
    const radarBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(14, 1.6, 2.2)), whiteTrimMat);
    radarBar.position.set(28, 57.5, -14);
    carrierRadarMeshes.push(radarBar);
    const islandBeacon = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(1.2, 8, 8)), beaconRedMat);
    islandBeacon.position.set(28, 59.5, -14);
    carrierGroup.add(island, bridgeGlass, mastPole, radarBar, islandBeacon);

    // Welcoming flight-deck landing guide lights along port & starboard deck perimeter
    const deckGuideMat = trackMat(new THREE.MeshBasicMaterial({color: 0x38bdf8}));
    const deckGuideGeo = trackGeo(new THREE.BoxGeometry(0.9, 0.45, 4.2));
    for (let gz = -120; gz <= 120; gz += 30) {
      const portLight = new THREE.Mesh(deckGuideGeo, deckGuideMat);
      portLight.position.set(-37.2, 18.28, gz);
      const stbdLight = new THREE.Mesh(deckGuideGeo, deckGuideMat);
      stbdLight.position.set(37.2, 18.28, gz);
      carrierGroup.add(portLight, stbdLight);
    }
    const bridgeDeckTrim = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(14.8, 0.8, 44.5)),
      cyanAccentMat,
    );
    bridgeDeckTrim.position.set(28, 42.2, -18);
    carrierGroup.add(bridgeDeckTrim);

    // 3 Detailed Multi-Part Naval Stealth Carrier Fighters + Arresting Wires + Deck Tow Tractors
    const navalJetMat = trackMat(
      new THREE.MeshStandardMaterial({color: 0x3b4856, roughness: 0.46, metalness: 0.56}),
    );
    const jetGlassMat = trackMat(
      new THREE.MeshStandardMaterial({color: 0x0f172a, roughness: 0.12, metalness: 0.92}),
    );
    const towYellowMat = trackMat(
      new THREE.MeshStandardMaterial({color: 0xeab308, roughness: 0.45, metalness: 0.35}),
    );
    const wireMat = trackMat(
      new THREE.MeshStandardMaterial({color: 0x94a3b8, roughness: 0.4, metalness: 0.85}),
    );

    // 4 Transverse Steel Arresting Cables across aft landing zone + Optical Fresnel Landing Lens
    for (let wi = 0; wi < 4; wi++) {
      const wire = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.14, 48, 6)), wireMat);
      wire.rotation.z = Math.PI / 2;
      wire.position.set(-8, 18.18, 66 + wi * 11);
      carrierGroup.add(wire);
    }
    const fresnelBox = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.2, 2.8, 3.6)), hullMat);
    fresnelBox.position.set(-35, 19.6, 52);
    const fresnelGlow = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.4, 1.8, 2.2)), goldAccentMat);
    fresnelGlow.position.set(-33.8, 19.7, 52);
    carrierGroup.add(fresnelBox, fresnelGlow);

    // Yellow flight-deck tow tractors
    for (const tz of [-54, 44]) {
      const tractor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.6, 1.5, 4.4)), towYellowMat);
      tractor.position.set(24, 18.85, tz);
      const tCab = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.2, 1.1, 1.8)), jetGlassMat);
      tCab.position.set(24, 20.0, tz - 0.5);
      carrierGroup.add(tractor, tCab);
    }

    for (const [jx, jz, jRot] of [
      [21, -96, Math.PI * 0.28],
      [22, 92, Math.PI * 0.22],
      [-24, -102, -Math.PI * 0.18],
    ] as [number, number, number][]) {
      const nJet = new THREE.Group();
      nJet.position.set(jx, 18.9, jz);
      nJet.rotation.y = jRot;
      const fuse = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.85, 1.15, 11.5, 8)), navalJetMat);
      fuse.rotation.x = Math.PI / 2;
      const radome = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.85, 4.2, 8)), navalJetMat);
      radome.rotation.x = -Math.PI / 2;
      radome.position.z = -7.8;
      const canopy = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.76, 8, 6)), jetGlassMat);
      canopy.scale.set(0.82, 0.58, 2.2);
      canopy.position.set(0, 0.72, -3.2);
      const mainWing = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(11.4, 0.26, 4.6)), navalJetMat);
      mainWing.position.set(0, -0.1, 1.2);
      const tailL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.22, 2.6, 2.2)), navalJetMat);
      tailL.position.set(-1.35, 1.15, 4.6);
      tailL.rotation.z = 0.36;
      const tailR = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.22, 2.6, 2.2)), navalJetMat);
      tailR.position.set(1.35, 1.15, 4.6);
      tailR.rotation.z = -0.36;
      const nozzle = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.65, 0.55, 1.4, 8)), deckMat);
      nozzle.rotation.x = Math.PI / 2;
      nozzle.position.z = 6.2;
      nJet.add(fuse, radome, canopy, mainWing, tailL, tailR, nozzle);
      carrierGroup.add(nJet);
    }

    group.add(carrierGroup);
    // Solid Rapier colliders for deck & island
    colliders.push({cx, cy: 9.0, cz, hx: 38, hy: 9.0, hz: 138, isPad: true, padId: 'cvn_vanguard_carrier'});
    colliders.push({cx: cx + 28, cy: 36, cz: cz - 18, hx: 8, hy: 20, hz: 23});
  }

  // --- EXPANDED 3.2KM LANDMARK 7: RED-ROCK CANYON & HYDROELECTRIC DAM ([-1180, 0, 920]) ---
  {
    const dx = -1180;
    const dz = 920;
    const redRockMat = trackMat(
      new THREE.MeshStandardMaterial({color: 0xb4533c, roughness: 0.9, metalness: 0.04, flatShading: true}),
    );
    const redRockUpperMat = trackMat(
      new THREE.MeshStandardMaterial({color: 0xc96f49, roughness: 0.88, metalness: 0.04, flatShading: true}),
    );
    const concreteDamMat = trackMat(
      new THREE.MeshStandardMaterial({color: 0xd6d3cb, roughness: 0.72, metalness: 0.08}),
    );
    const reservoirMat = trackMat(
      new THREE.MeshStandardMaterial({color: 0x0ea5e9, roughness: 0.14, metalness: 0.48}),
    );
    const spillwayFoamMat = trackMat(
      new THREE.MeshBasicMaterial({color: 0xe0f2fe, transparent: true, opacity: 0.75}),
    );

    // Canyon mesa flank walls (North & South cliffs)
    const canyonMesaN = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(110, 165, 118, 9)), redRockMat);
    canyonMesaN.position.set(dx - 15, 56, dz - 175);
    const canyonCapN = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(86, 112, 26, 9)), redRockUpperMat);
    canyonCapN.position.set(dx - 15, 124, dz - 175);

    const canyonMesaS = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(118, 175, 126, 9)), redRockMat);
    canyonMesaS.position.set(dx + 10, 60, dz + 180);
    const canyonCapS = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(92, 120, 26, 9)), redRockUpperMat);
    canyonCapS.position.set(dx + 10, 132, dz + 180);

    // Massive concrete hydroelectric dam wall spanning the gorge (crest top at y = 72.0)
    const damWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(58, 72, 230)), concreteDamMat);
    damWall.position.set(dx, 36, dz);
    damWall.receiveShadow = true;

    // Sloped spillway face + rushing white foam waterfall chutes
    const spillway = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(24, 74, 110)), concreteDamMat);
    spillway.position.set(dx + 34, 34, dz);
    spillway.rotation.z = 0.28;

    for (const sz of [-34, 0, 34]) {
      const chute = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(18, 76)), spillwayFoamMat);
      chute.position.set(dx + 47, 35, dz + sz);
      chute.rotation.y = Math.PI / 2;
      chute.rotation.x = -0.28;
      group.add(chute);
    }

    // High-elevation turquoise reservoir lake behind the dam (west side)
    const reservoir = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(260, 66, 260)), reservoirMat);
    reservoir.position.set(dx - 155, 33, dz);

    // Turbine powerhouse & glowing intakes at dam base
    const powerhouse = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(36, 18, 86)), concreteDamMat);
    powerhouse.position.set(dx + 66, 9, dz);
    const powerTrim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(37, 2.2, 87)), cyanAccentMat);
    powerTrim.position.set(dx + 66, 18.2, dz);

    group.add(canyonMesaN, canyonCapN, canyonMesaS, canyonCapS, damWall, spillway, reservoir, powerhouse, powerTrim);

    // Rapier colliders for dam crest landing zone & canyon mesas
    colliders.push({cx: dx, cy: 36, cz: dz, hx: 30, hy: 36, hz: 115, isPad: true, padId: 'redrock_hydro_dam'});
    colliders.push({cx: dx - 15, cy: 68, cz: dz - 175, hx: 115, hy: 68, hz: 115});
    colliders.push({cx: dx + 10, cy: 72, cz: dz + 180, hx: 120, hy: 72, hz: 120});
  }

  // --- EXPANDED 3.2KM LANDMARK 8: NORTHERN SNOW-PEAK RADAR STATION ([-880, 0, -1240]) ---
  {
    const ax = -880;
    const az = -1240;
    const graniteMat = trackMat(
      new THREE.MeshStandardMaterial({color: 0x5d6b78, roughness: 0.9, metalness: 0.06, flatShading: true}),
    );
    const snowMat = trackMat(
      new THREE.MeshStandardMaterial({color: 0xf1f5f9, roughness: 0.78, metalness: 0.05, flatShading: true}),
    );
    const radomeMat = trackMat(
      new THREE.MeshStandardMaterial({color: 0xf8fafc, roughness: 0.32, metalness: 0.18}),
    );

    // Craggy alpine granite base + snow-capped summit plateau (flat summit deck top at y = 178.0)
    const alpineBase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(105, 290, 140, 10)), graniteMat);
    alpineBase.position.set(ax, 70, az);
    const alpineSnow = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(64, 112, 38, 10)), snowMat);
    alpineSnow.position.set(ax, 159, az);
    alpineSnow.receiveShadow = true;

    // Two iconic white geodesic radar radome spheres
    const radome1 = new THREE.Mesh(trackGeo(new THREE.IcosahedronGeometry(16, 1)), radomeMat);
    radome1.position.set(ax - 32, 190, az - 24);
    const radomeBase1 = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(12, 14, 12, 10)), pierMat);
    radomeBase1.position.set(ax - 32, 181, az - 24);

    const radome2 = new THREE.Mesh(trackGeo(new THREE.IcosahedronGeometry(12, 1)), radomeMat);
    radome2.position.set(ax + 34, 187, az - 26);
    const radomeBase2 = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(9, 11, 10, 10)), pierMat);
    radomeBase2.position.set(ax + 34, 180, az - 26);

    // Tactical alpine command bunker & tall rotating long-range radar dish
    const bunker = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(32, 12, 22)), pierMat);
    bunker.position.set(ax, 184, az - 44);
    const bunkerTrim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(33, 1.4, 23)), cyanAccentMat);
    bunkerTrim.position.set(ax, 190.2, az - 44);

    const dishMast = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.5, 2.2, 22, 8)), whiteTrimMat);
    dishMast.position.set(ax + 38, 189, az + 20);
    const dishHead = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(16, 5.5, 2.2)), whiteTrimMat);
    dishHead.position.set(ax + 38, 201, az + 20);
    carrierRadarMeshes.push(dishHead);
    const dishLight = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(1.4, 8, 8)), beaconRedMat);
    dishLight.position.set(ax + 38, 205, az + 20);

    group.add(alpineBase, alpineSnow, radome1, radomeBase1, radome2, radomeBase2, bunker, bunkerTrim, dishMast, dishHead, dishLight);

    // Solid Rapier colliders for summit landing deck & radome towers
    colliders.push({cx: ax, cy: 89, cz: az, hx: 62, hy: 89, hz: 62, isPad: true, padId: 'alpine_radar_peak'});
    colliders.push({cx: ax - 32, cy: 192, cz: az - 24, hx: 16, hy: 16, hz: 16});
    colliders.push({cx: ax + 34, cy: 188, cz: az - 26, hx: 13, hy: 13, hz: 13});
  }

  // --- EXPANDED 4.8KM LANDMARK 9: TITAN OFFSHORE OIL RIG ([1880, 0, 1460]) ---
  let oilRigFlareMesh: THREE.Mesh | null = null;
  {
    const rx = 1880;
    const rz = 1460;
    const rigGroup = new THREE.Group();
    rigGroup.position.set(rx, 0, rz);

    const rigYellowMat = trackMat(
      new THREE.MeshStandardMaterial({color: 0xd97706, roughness: 0.46, metalness: 0.55}),
    );
    const rigSteelMat = trackMat(
      new THREE.MeshStandardMaterial({color: 0x334155, roughness: 0.52, metalness: 0.68}),
    );
    const rigDeckMat = trackMat(
      new THREE.MeshStandardMaterial({color: 0x1e293b, roughness: 0.72, metalness: 0.35}),
    );
    const flareFlameMat = trackMat(
      new THREE.MeshBasicMaterial({color: 0xff8c1a, transparent: true, opacity: 0.92}),
    );

    // 4 massive offshore caisson legs with 3D diagonal steel X-bracing trusses
    for (const lx of [-34, 34]) {
      for (const lz of [-34, 34]) {
        const leg = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(4.8, 6.2, 34, 12)), rigYellowMat);
        leg.position.set(lx, 10, lz);
        rigGroup.add(leg);
      }
    }
    const braceGeo = trackGeo(new THREE.CylinderGeometry(0.95, 0.95, 70, 6));
    for (const side of [-34, 34]) {
      const b1 = new THREE.Mesh(braceGeo, rigSteelMat);
      b1.position.set(0, 9.5, side);
      b1.rotation.z = Math.PI / 2 - 0.24;
      const b2 = new THREE.Mesh(braceGeo, rigSteelMat);
      b2.position.set(0, 9.5, side);
      b2.rotation.z = Math.PI / 2 + 0.24;
      const b3 = new THREE.Mesh(braceGeo, rigSteelMat);
      b3.position.set(side, 9.5, 0);
      b3.rotation.x = Math.PI / 2 - 0.24;
      const b4 = new THREE.Mesh(braceGeo, rigSteelMat);
      b4.position.set(side, 9.5, 0);
      b4.rotation.x = Math.PI / 2 + 0.24;
      rigGroup.add(b1, b2, b3, b4);
    }
    // Lower & upper industrial steel deck platforms (top pad deck at y = 26.0)
    const lowerDeck = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(88, 3.6, 88)), rigSteelMat);
    lowerDeck.position.set(0, 17, 0);
    const mainDeck = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(92, 4.2, 92)), rigDeckMat);
    mainDeck.position.set(0, 23.9, 0);
    mainDeck.receiveShadow = true;
    const deckRim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(93, 1.2, 93)), rigYellowMat);
    deckRim.position.set(0, 25.4, 0);
    rigGroup.add(lowerDeck, mainDeck, deckRim);

    // Tall offshore drilling derrick tower + multi-tier steel crown platforms
    const derrick = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(2.6, 8.2, 54, 4)), rigYellowMat);
    derrick.position.set(-28, 53, -24);
    derrick.rotation.y = Math.PI / 4;
    for (const dy of [38, 52, 66]) {
      const ring = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(10.5 - (dy - 38) * 0.14, 1.2, 10.5 - (dy - 38) * 0.14)), rigSteelMat);
      ring.position.set(-28, dy, -24);
      rigGroup.add(ring);
    }
    const derrickCap = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(1.6, 8, 8)), beaconRedMat);
    derrickCap.position.set(-28, 81, -24);

    // Industrial crew quarters with glowing windows + Twin Orange Free-Fall Lifeboats on davits
    const quarters = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(22, 14, 32)), whiteTrimMat);
    quarters.position.set(30, 33, -24);
    const qWin = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(22.5, 4.2, 26)), hangarDarkGlassMat);
    qWin.position.set(30, 35, -24);
    const lifeboatMat = trackMat(
      new THREE.MeshStandardMaterial({color: 0xf97316, roughness: 0.35, metalness: 0.18}),
    );
    for (const lbz of [-14, 14]) {
      const lifeboat = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(1.8, 5.2, 6, 8)), lifeboatMat);
      lifeboat.rotation.z = Math.PI / 2;
      lifeboat.rotation.y = 0.25;
      lifeboat.position.set(47.5, 22.5, lbz);
      const davit = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.5, 1.2, 1.2)), rigYellowMat);
      davit.position.set(45.5, 25.0, lbz);
      rigGroup.add(lifeboat, davit);
    }

    const craneBase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(2.2, 2.8, 12, 8)), rigYellowMat);
    craneBase.position.set(-34, 32, 28);
    const craneBoom = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.2, 2.2, 36)), rigYellowMat);
    craneBoom.position.set(-34, 46, 42);
    craneBoom.rotation.x = -0.52;

    // Angled gas flare stack boom + animated flickering orange-gold flame plume
    const flareBoom = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.9, 1.5, 44, 8)), rigSteelMat);
    flareBoom.position.set(48, 40, 38);
    flareBoom.rotation.z = -0.72;
    flareBoom.rotation.x = 0.42;
    oilRigFlareMesh = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(3.8, 13, 8)), flareFlameMat);
    oilRigFlareMesh.position.set(64, 58, 48);

    rigGroup.add(derrick, derrickCap, quarters, qWin, craneBase, craneBoom, flareBoom, oilRigFlareMesh);
    group.add(rigGroup);
    colliders.push({cx: rx, cy: 13, cz: rz, hx: 46, hy: 13, hz: 46, isPad: true, padId: 'titan_offshore_rig'});
    colliders.push({cx: rx - 28, cy: 53, cz: rz - 24, hx: 8.5, hy: 27, hz: 8.5});
    colliders.push({cx: rx + 30, cy: 33, cz: rz - 24, hx: 11, hy: 7, hz: 16});
  }

  // --- EXPANDED 4.8KM LANDMARK 10: PALM CAPE RESORT PENINSULA ([1720, 0, -1420]) ---
  {
    const px = 1720;
    const pz = -1420;
    const capeBase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(148, 185, 8.5, 18)), beachMat);
    capeBase.position.set(px, 1.2, pz);
    capeBase.receiveShadow = true;
    const capeLawn = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(118, 132, 3.2, 16)), parkGrassMat);
    capeLawn.position.set(px, 5.2, pz);
    capeLawn.receiveShadow = true;
    const capeShoal = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(205, 220, 0.4, 24)), shoalMat);
    capeShoal.position.set(px, 0.25, pz);

    // Elevated coastal resort helipad terrace (top at y = 14.0)
    const capePadDeck = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(30, 34, 8, 24)), pierMat);
    capePadDeck.position.set(px, 10, pz);
    const capePadTrim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(30.4, 0.65, 8, 32)), cyanAccentMat);
    capePadTrim.rotation.x = Math.PI / 2;
    capePadTrim.position.set(px, 14.0, pz);

    // 3 Stepped luxury beachfront resort towers flanking the lagoon
    const resortSpecs: [number, number, number, number, number][] = [
      [px - 68, pz - 48, 26, 62, 24],
      [px + 66, pz - 52, 24, 54, 24],
      [px + 6, pz - 84, 30, 74, 26],
    ];
    resortSpecs.forEach(([tx, tz, tw, th, td], idx) => {
      const pod = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(tw * 1.15, 10, td * 1.15)), podiumMat);
      pod.position.set(tx, 9.5, tz);
      const tower = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(tw, th, td)),
        idx === 2 ? skyscraperWarmMat : skyscraperAzureMat,
      );
      tower.position.set(tx, 5.5 + th * 0.5, tz);
      const crown = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(tw + 1.4, 1.8, td + 1.4)), goldAccentMat);
      crown.position.set(tx, 5.5 + th, tz);
      group.add(pod, tower, crown);
      colliders.push({cx: tx, cy: 5.5 + th * 0.5, cz: tz, hx: tw * 0.5, hy: th * 0.5, hz: td * 0.5});
    });

    // Timber yacht marina pier extending south from Palm Cape
    const capePier = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(16, 3.2, 110)), pierMat);
    capePier.position.set(px, 2.4, pz + 165);
    group.add(capeBase, capeLawn, capeShoal, capePadDeck, capePadTrim, capePier);
    colliders.push({cx: px, cy: 7.0, cz: pz, hx: 32, hy: 7.0, hz: 32, isPad: true, padId: 'palm_cape_marina'});
  }

  // --- EXPANDED 4.8KM LANDMARK 11: MOJAVE AEROSPACE PROVING GROUNDS ([-1920, 0, -260]) ---
  {
    const mx = -1920;
    const mz = -260;
    const mesaRockMat = trackMat(
      new THREE.MeshStandardMaterial({color: 0xb96846, roughness: 0.9, metalness: 0.04, flatShading: true}),
    );
    const mesaTopMat = trackMat(
      new THREE.MeshStandardMaterial({color: 0xd49b72, roughness: 0.86, metalness: 0.04}),
    );
    const stealthHangarMat = trackMat(
      new THREE.MeshStandardMaterial({color: 0x26313e, roughness: 0.54, metalness: 0.52}),
    );

    // Broad terraced red-rock test mesa plateau (top surface at y = 56.0)
    const mesaBase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(235, 310, 56, 12)), mesaRockMat);
    mesaBase.position.set(mx, 28, mz);
    mesaBase.receiveShadow = true;
    const mesaApron = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(175, 0.8, 340)), mesaTopMat);
    mesaApron.position.set(mx, 55.7, mz);

    // 320m Flight-Test Runway painted across the desert mesa
    const testRunway = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(34, 320)), runwayMat);
    testRunway.rotation.x = -Math.PI / 2;
    testRunway.position.set(mx + 42, 56.18, mz);

    // Twin Hardened Stealth Aerospace Hangars
    for (const hz of [-72, 68]) {
      const hShell = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(44, 18, 56)), stealthHangarMat);
      hShell.position.set(mx - 62, 65, mz + hz);
      const hTrim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(45, 1.4, 57)), cyanAccentMat);
      hTrim.position.set(mx - 62, 74.2, mz + hz);
      const hBay = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.4, 14, 36)), hangarDarkGlassMat);
      hBay.position.set(mx - 39.6, 63, mz + hz);
      group.add(hShell, hTrim, hBay);
      colliders.push({cx: mx - 62, cy: 65, cz: mz + hz, hx: 22, hy: 9, hz: 28});
    }

    // Twin white telemetry tracking radar domes & control spire
    const domeGeo = trackGeo(new THREE.IcosahedronGeometry(11, 1));
    for (const dz of [-128, 128]) {
      const dome = new THREE.Mesh(domeGeo, whiteTrimMat);
      dome.position.set(mx - 48, 66, mz + dz);
      group.add(dome);
      colliders.push({cx: mx - 48, cy: 66, cz: mz + dz, hx: 11, hy: 11, hz: 11});
    }

    group.add(mesaBase, mesaApron, testRunway);
    colliders.push({cx: mx, cy: 28, cz: mz, hx: 215, hy: 28, hz: 215, isPad: true, padId: 'mojave_proving_grounds'});
  }

  // --- HIGH-DETAIL SCULPTED ALPINE MOUNTAINS, SNOW CAPS, SEA STACKS & PINE FOREST BELTS ---
  const mountainMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      vertexColors: true,
      roughness: 0.9,
      metalness: 0.04,
      flatShading: true,
    }),
  );
  const mountainGeoRaw = new THREE.CylinderGeometry(0.035, 1.0, 1.0, 34, 14);
  {
    const pos = mountainGeoRaw.attributes.position as THREE.BufferAttribute;
    const cols = new Float32Array(pos.count * 3);
    for (let vi = 0; vi < pos.count; vi++) {
      let px = pos.getX(vi);
      let py = pos.getY(vi); // -0.5 .. +0.5
      let pz = pos.getZ(vi);
      const hNorm = THREE.MathUtils.clamp(py + 0.5, 0, 1); // 0 base -> 1 summit
      const ang = Math.atan2(pz, px);
      // Sharp multi-octave ridged alpine arêtes & erosion gullies (non-conical realistic geology)
      const arete1 = 1.0 - Math.abs(Math.sin(ang * 2.5 + 0.45));
      const arete2 = 1.0 - Math.abs(Math.cos(ang * 4.5 - hNorm * 2.6));
      const gully = Math.sin(ang * 8.0 + hNorm * 5.4) * 0.055;
      const ridge =
        0.86 +
        arete1 * 0.28 * (1 - hNorm * 0.35) +
        arete2 * 0.16 * (1 - hNorm * 0.25) +
        gully;
      // Stepped geological shoulder strata
      const strata = Math.sin(hNorm * 16.0) * 0.022 * (1 - hNorm);
      const shoulder = Math.pow(1 - hNorm, 0.82) + strata;
      const rad = Math.hypot(px, pz);
      if (rad > 0.001) {
        const targetR = Math.max(0.02, shoulder * ridge);
        px = (px / rad) * targetR;
        pz = (pz / rad) * targetR;
      }
      // Jagged sub-peaks & rocky crag shoulders near upper elevation
      py += (arete1 - 0.5) * 0.055 * hNorm * (1 - hNorm * 0.5);
      pos.setXYZ(vi, px, py, pz);

      // Altitude biome shading (multiplied with per-mountain regional color):
      // lush forest base -> striated dark granite cliffs -> sunlit pale alpine summit ridge
      const strataBand = 0.94 + Math.sin(hNorm * 26.0 + ang * 2.0) * 0.07;
      if (hNorm < 0.34) {
        const t = hNorm / 0.34;
        cols[vi * 3] = THREE.MathUtils.lerp(0.68, 0.86, t) * strataBand;
        cols[vi * 3 + 1] = THREE.MathUtils.lerp(0.84, 0.94, t) * strataBand;
        cols[vi * 3 + 2] = THREE.MathUtils.lerp(0.7, 0.86, t) * strataBand;
      } else if (hNorm < 0.76) {
        const t = (hNorm - 0.34) / 0.42;
        cols[vi * 3] = THREE.MathUtils.lerp(0.86, 1.06, t) * strataBand;
        cols[vi * 3 + 1] = THREE.MathUtils.lerp(0.92, 1.04, t) * strataBand;
        cols[vi * 3 + 2] = THREE.MathUtils.lerp(0.88, 1.08, t) * strataBand;
      } else {
        const t = (hNorm - 0.76) / 0.24;
        cols[vi * 3] = THREE.MathUtils.lerp(1.06, 1.38, t);
        cols[vi * 3 + 1] = THREE.MathUtils.lerp(1.06, 1.4, t);
        cols[vi * 3 + 2] = THREE.MathUtils.lerp(1.1, 1.45, t);
      }
    }
    mountainGeoRaw.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    mountainGeoRaw.computeVertexNormals();
  }
  const mountainGeo = trackGeo(mountainGeoRaw);

  // Dedicated bright sunlit alpine snowfields draping the summits of high northern/western peaks
  const alpineSnowCapMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf4f8fc,
      roughness: 0.76,
      metalness: 0.05,
      flatShading: true,
    }),
  );
  const snowCapGeoRaw = new THREE.ConeGeometry(0.42, 0.34, 18, 4);
  {
    const pos = snowCapGeoRaw.attributes.position as THREE.BufferAttribute;
    for (let vi = 0; vi < pos.count; vi++) {
      let px = pos.getX(vi);
      let py = pos.getY(vi);
      let pz = pos.getZ(vi);
      const ang = Math.atan2(pz, px);
      const t = THREE.MathUtils.clamp((py + 0.17) / 0.34, 0, 1);
      // Glacial snow tongues reaching further down gullies
      if (t < 0.35) {
        py -= Math.abs(Math.sin(ang * 3.0 + 0.5)) * 0.09 * (1 - t);
      }
      const ridge = 0.88 + (1 - Math.abs(Math.sin(ang * 2.5 + 0.45))) * 0.24;
      px *= ridge;
      pz *= ridge;
      pos.setXYZ(vi, px, py, pz);
    }
    snowCapGeoRaw.computeVertexNormals();
  }
  const snowCapGeo = trackGeo(snowCapGeoRaw);

  const mountainSpecs: [number, number, number, number, number, boolean][] = [
    // Towering outer alpine snow-capped perimeter range
    [-2260, -2140, 460, 470, 0x55766c, true],
    [-1680, -2280, 440, 430, 0x5c8070, true],
    [-1220, -2120, 390, 395, 0x587972, true],
    [-780, -2300, 420, 385, 0x537a67, true],
    [-280, -2240, 380, 340, 0x4f7864, true],
    [160, -2220, 370, 305, 0x4b785f, false],
    [-2320, -1380, 440, 445, 0x5d7a76, true],
    [-2350, -820, 430, 410, 0x577772, true],
    [-2360, -220, 410, 355, 0x7a6856, true],
    [-2340, 480, 420, 370, 0x9b6043, false],
    [-2240, 1480, 430, 365, 0xa4583e, false],
    [-1860, 1980, 400, 345, 0x995a42, false],
    [-1460, 2180, 410, 330, 0x8b5d47, false],
    [-980, 2240, 385, 295, 0x7e644f, false],
    [-580, 2240, 370, 280, 0x756a58, false],
    [120, 2220, 340, 235, 0x4d7a60, false],
    // Mid-distance secondary ridges & alpine spurs framing Aurelia Valley, Snow-Peak & Canyon
    [-1780, -1720, 360, 375, 0x587a6e, true],
    [-1560, -1480, 350, 355, 0x597c6e, true],
    [-1280, -1580, 310, 290, 0x527a64, true],
    [-420, -1640, 335, 295, 0x517b64, true],
    [60, -1720, 295, 220, 0x4b7d5e, false],
    [-1820, -960, 330, 315, 0x5b7870, true],
    [-1780, 460, 340, 290, 0x986144, false],
    [-1540, 1340, 350, 295, 0xa5593f, false],
    [-1120, 1580, 310, 245, 0x965e46, false],
    [-680, 1620, 290, 215, 0x6f7356, false],
    // Lush terraced coastal foothills & green valley ridges closer to the city
    [-1240, -1040, 245, 185, 0x478257, false],
    [-980, -720, 225, 152, 0x448554, false],
    [-720, -980, 235, 162, 0x488a58, false],
    [-480, -1080, 230, 148, 0x4b8f59, false],
    [-140, -1180, 210, 128, 0x488c58, false],
    [-1320, -460, 250, 195, 0x49805a, false],
    [-1080, -340, 225, 160, 0x438255, false],
    [-1340, 180, 240, 188, 0x5b7c54, false],
    [-1060, 260, 225, 156, 0x498b57, false],
    [-860, 560, 220, 144, 0x5c8452, false],
    [-720, 1080, 230, 146, 0x896949, false],
    [-440, 1180, 215, 132, 0x5e8352, false],
    [-260, 1140, 210, 122, 0x4a8e57, false],
    [160, 1480, 225, 138, 0x49825c, false],
  ];

  const mountainInst = new THREE.InstancedMesh(mountainGeo, mountainMat, mountainSpecs.length);
  const snowPeakSpecs = mountainSpecs.filter((m) => m[5]);
  const snowCapInst = new THREE.InstancedMesh(snowCapGeo, alpineSnowCapMat, snowPeakSpecs.length);
  let snowIdx = 0;

  mountainSpecs.forEach(([mx, mz, mr, mh, col, hasSnow], i) => {
    const rotY = i * 0.87;
    dummy.position.set(mx, mh * 0.45 - 6, mz);
    dummy.scale.set(mr, mh, mr * 0.92);
    dummy.rotation.set(0, rotY, 0);
    dummy.updateMatrix();
    mountainInst.setMatrixAt(i, dummy.matrix);
    colorTmp.setHex(col);
    mountainInst.setColorAt(i, colorTmp);

    if (hasSnow && snowIdx < snowPeakSpecs.length) {
      dummy.position.set(mx, mh * 0.79 - 4, mz);
      dummy.scale.set(mr * 0.72, mh * 0.92, mr * 0.66);
      dummy.rotation.set(0, rotY, 0);
      dummy.updateMatrix();
      snowCapInst.setMatrixAt(snowIdx, dummy.matrix);
      snowIdx++;
    }
  });
  mountainInst.instanceMatrix.needsUpdate = true;
  if (mountainInst.instanceColor) mountainInst.instanceColor.needsUpdate = true;
  mountainInst.computeBoundingSphere();
  snowCapInst.instanceMatrix.needsUpdate = true;
  snowCapInst.computeBoundingSphere();
  group.add(mountainInst, snowCapInst);

  // Craggy coastal rock outcrops & sea stacks along headlands & islands
  const seaStackMat = trackMat(
    new THREE.MeshStandardMaterial({color: 0x5f6b73, roughness: 0.92, metalness: 0.05, flatShading: true}),
  );
  const seaStackGeo = trackGeo(new THREE.DodecahedronGeometry(1, 1));
  const seaStackSpecs: [number, number, number, number, number][] = [
    [306, -695, 14, 18, 12],
    [378, -648, 12, 14, 10],
    [352, -714, 16, 22, 14],
    [572, -198, 18, 16, 15],
    [795, 92, 16, 20, 14],
    [786, -182, 14, 15, 12],
    [224, -845, 24, 28, 22],
    [206, 468, 20, 22, 18],
    [1545, -1330, 18, 19, 16],
    [1885, -1515, 22, 24, 18],
  ];
  const seaStackInst = new THREE.InstancedMesh(seaStackGeo, seaStackMat, seaStackSpecs.length);
  seaStackSpecs.forEach(([rx, rz, sx, sy, sz], i) => {
    dummy.position.set(rx, sy * 0.35, rz);
    dummy.scale.set(sx, sy, sz);
    dummy.rotation.set(0.1 * i, i * 1.1, 0.08 * i);
    dummy.updateMatrix();
    seaStackInst.setMatrixAt(i, dummy.matrix);
  });
  seaStackInst.instanceMatrix.needsUpdate = true;
  seaStackInst.computeBoundingSphere();
  group.add(seaStackInst);

  // Dense Instanced Alpine Pine / Cypress Forest Belts blanketing foothills & Sierra Ridge slopes
  const pineTrunkGeo = trackGeo(new THREE.CylinderGeometry(0.45, 0.72, 4.6, 5));
  const pineTier1 = new THREE.ConeGeometry(3.8, 7.2, 7);
  pineTier1.translate(0, 6.2, 0);
  const pineTier2 = new THREE.ConeGeometry(3.0, 6.4, 7);
  pineTier2.translate(0, 10.2, 0);
  const pineTier3 = new THREE.ConeGeometry(2.0, 5.2, 7);
  pineTier3.translate(0, 13.8, 0);
  const pineCanopyGeo = mergeParts([pineTier1, pineTier2, pineTier3]);
  const pineBarkMat = trackMat(new THREE.MeshStandardMaterial({color: 0x4a3728, roughness: 0.94}));
  const pineFoliageMat = trackMat(
    new THREE.MeshStandardMaterial({color: 0xffffff, roughness: 0.88, flatShading: true}),
  );

  const pineCoords: [number, number, number, number][] = [];
  // Ring Sierra Ridge plateau rim & lower slopes
  for (let i = 0; i < 64; i++) {
    const ang = (i / 64) * Math.PI * 2;
    const onRim = i % 3 === 0;
    const rad = onRim ? 98 + (i % 4) * 5 : 148 + (i % 5) * 14;
    const px = -715 + Math.cos(ang) * rad;
    const pz = -95 + Math.sin(ang) * rad;
    if (Math.hypot(px + 768, pz + 128) < 34) continue; // Keep observatory dome clear
    if (Math.hypot(px + 715, pz + 95) < 54) continue; // Keep overlook pad clear
    pineCoords.push([px, onRim ? 76.2 : 12 + (i % 4) * 8, pz, 0.85 + (i % 5) * 0.14]);
  }
  // Forest belts along inner green foothills
  const forestClusters: [number, number, number, number][] = [
    [-980, -720, 180, 48],
    [-480, -1080, 180, 48],
    [-1080, -340, 185, 52],
    [-1060, 260, 180, 52],
    [-720, -980, 185, 44],
    [-260, 1140, 165, 42],
    [-860, 560, 175, 44],
  ];
  for (const [cx, cz, radius, count] of forestClusters) {
    for (let j = 0; j < count; j++) {
      const ang = (j / count) * Math.PI * 2 + rng() * 0.4;
      const dist = radius * (0.48 + rng() * 0.56);
      const px = cx + Math.cos(ang) * dist;
      const pz = cz + Math.sin(ang) * dist;
      const elev = Math.max(4, (1 - dist / (radius * 1.15)) * 52);
      pineCoords.push([px, elev, pz, 0.9 + rng() * 0.85]);
    }
  }

  const pineTrunkInst = new THREE.InstancedMesh(pineTrunkGeo, pineBarkMat, pineCoords.length);
  const pineCanopyInst = new THREE.InstancedMesh(pineCanopyGeo, pineFoliageMat, pineCoords.length);
  const pineShades = [0x1f5634, 0x26633b, 0x2f6d40, 0x1b4b2e, 0x357444];
  pineCoords.forEach(([px, py, pz, sc], i) => {
    dummy.position.set(px, py + 2.2 * sc, pz);
    dummy.scale.setScalar(sc);
    dummy.rotation.set(0, i * 0.7, 0);
    dummy.updateMatrix();
    pineTrunkInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(px, py, pz);
    dummy.updateMatrix();
    pineCanopyInst.setMatrixAt(i, dummy.matrix);
    colorTmp.setHex(pineShades[i % pineShades.length]);
    pineCanopyInst.setColorAt(i, colorTmp);
  });
  pineTrunkInst.instanceMatrix.needsUpdate = true;
  pineTrunkInst.computeBoundingSphere();
  pineCanopyInst.instanceMatrix.needsUpdate = true;
  if (pineCanopyInst.instanceColor) pineCanopyInst.instanceColor.needsUpdate = true;
  pineCanopyInst.computeBoundingSphere();
  group.add(pineTrunkInst, pineCanopyInst);

  // --- FIFTEEN ILLUMINATED VTOL LANDING PADS + LOW-PROFILE HOLOGRAPHIC DECK COLLARS ---
  const padSurfaceMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.helipadMap,
      roughness: 0.52,
      metalness: 0.25,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
  );
  const padGlowRingMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.88,
    }),
  );
  const padConeMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.14,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  const padDiscGeo = trackGeo(new THREE.CylinderGeometry(1, 1, 0.22, 32));
  const padBeaconRingGeo = trackGeo(new THREE.TorusGeometry(1, 0.025, 8, 36));
  padBeaconRingGeo.rotateX(Math.PI / 2);
  // Sleek grounded 3.2m rim collar (eliminates tall floating white trapezoid artifacts in fog!)
  const padApproachConeGeo = trackGeo(new THREE.CylinderGeometry(1.03, 0.97, 3.2, 24, 1, true));

  for (const pad of LANDING_PADS) {
    const padGroup = new THREE.Group();
    padGroup.position.set(pad.position[0], pad.position[1], pad.position[2]);

    const disc = new THREE.Mesh(padDiscGeo, padSurfaceMat);
    disc.scale.set(pad.radius, 1, pad.radius);
    disc.receiveShadow = true;
    padGroup.add(disc);

    const ring = new THREE.Mesh(padBeaconRingGeo, padGlowRingMat);
    ring.scale.setScalar(pad.radius * 0.96);
    ring.position.y = 0.22;
    padGroup.add(ring);

    const approachCone = new THREE.Mesh(padApproachConeGeo, padConeMat);
    approachCone.scale.set(pad.radius * 0.97, 1, pad.radius * 0.97);
    approachCone.position.y = 1.75;
    padGroup.add(approachCone);

    group.add(padGroup);
  }

  // --- VIBRANT LIVING CITY & COASTAL ACTION (Pedestrians, Kites, Jetski Race, Sky Wheel, Gulls & Balloons) ---
  const livingCity = createLivingCityFeatures(group, textures, colliders);

  // --- 3D STREETSCAPE & RESIDENTIAL NEIGHBORHOODS (Curbs, 3D Homes, Traffic Lights, Hydrants, Mailboxes, Pools) ---
  const streetscape = createStreetscapeDetails(group, colliders);

  // --- FRONTIER LANDMARKS & DYNAMIC EFFECTS (Freighter, Coaster, Whales, Dam Waterfalls, Lighthouse Beam, Fireworks, Rainbow, Sea Spray) ---
  const frontierAssets = createFrontierAssets(group, colliders);

  // --- LANDMARK BEAUTIFICATION & LIVING SKY/BAY (Grand Stadium, Cruise Liner, Sailboat Regatta, Airliners, Helicopters, Solar Farm, Grand Fountain, Lifeguard Towers) ---
  const beautification = createLandmarkBeautification(
    group,
    colliders,
    textures.cityGroundMap.anisotropy || 4,
  );

  // --- ADDITIONAL 3D LANDMARKS & FUN RANDOM EASTER EGGS (Sea Arch, Tower Cranes, Blimp, Radio Dishes, Eric's Horse/Hellcat Dakota, UFO, Castaway SOS Island, Bigfoot, Nessie, Giant Duckie) ---
  const easterEggs = createEasterEggsAndAssets(
    group,
    colliders,
    textures.cityGroundMap.anisotropy || 4,
  );

  // --- WATERFRONT MAGLEV MONORAIL, ROOFTOP LOUNGES & MARSHALS, PELICANS & EAGLES, NIGHT SKY-BEAMS, DISPATCH BEACON & RESCUE FLARE ---
  const livingSkyAndRail = createLivingSkyAndRail(group);

  // --- AIRSHOW SPECTACLE (Pilot-Controlled Wingtip Smoke, Interactive Aero-Boost Slipstream Rings, On-Demand Aerial Fireworks) ---
  const airshowSpectacle = createAirshowSpectacle(group);

  // --- REALISTIC SCULPTED MULTI-PUFF CUMULUS & HIGH-ALTITUDE CIRRUS CLOUDS (4.8km x 4.8km Sky) ---
  const cloudPuffSpecs: [number, number, number, number, number, number][] = [
    [0.0, 0.12, 0.0, 1.05, 0.62, 0.92], // main towering center dome
    [-0.78, -0.05, 0.18, 0.78, 0.44, 0.72], // left billow
    [0.82, -0.02, -0.14, 0.82, 0.48, 0.74], // right billow
    [0.24, 0.34, 0.26, 0.64, 0.48, 0.58], // upper sunlit crown
    [-0.36, 0.26, -0.24, 0.62, 0.44, 0.56], // secondary upper puff
    [0.08, -0.14, 0.58, 0.68, 0.34, 0.54], // front flat shelf
    [-0.14, -0.16, -0.56, 0.72, 0.32, 0.56], // rear flat shelf
  ];
  const cloudPuffGeos: THREE.BufferGeometry[] = [];
  for (const [cx, cy, cz, sx, sy, sz] of cloudPuffSpecs) {
    const puff = new THREE.SphereGeometry(1, 10, 8);
    puff.scale(sx, sy, sz);
    puff.translate(cx, cy, cz);
    // Soft cumulus vertical shading: bright sunlit white tops, cool atmospheric shadowed bases
    const pos = puff.attributes.position as THREE.BufferAttribute;
    const cols = new Float32Array(pos.count * 3);
    for (let vi = 0; vi < pos.count; vi++) {
      const py = pos.getY(vi);
      const t = THREE.MathUtils.clamp((py + 0.52) / 1.25, 0, 1);
      // Flatten underside slightly like real cumulus condensation level
      if (py < -0.25) {
        pos.setY(vi, -0.25 + (py + 0.25) * 0.35);
      }
      cols[vi * 3] = THREE.MathUtils.lerp(0.74, 1.0, t);
      cols[vi * 3 + 1] = THREE.MathUtils.lerp(0.81, 1.0, t);
      cols[vi * 3 + 2] = THREE.MathUtils.lerp(0.91, 1.0, t);
    }
    puff.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    cloudPuffGeos.push(puff);
  }
  const cloudGeo = mergeParts(cloudPuffGeos, true);
  const cloudMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      vertexColors: true,
      roughness: 0.96,
      metalness: 0,
      transparent: true,
      opacity: 0.84,
      depthWrite: false,
    }),
  );

  const cloudCount = 160;
  const cloudInst = new THREE.InstancedMesh(cloudGeo, cloudMat, cloudCount);
  cloudInst.frustumCulled = false;
  const cloudData = Array.from({length: cloudCount}, (_, i) => {
    const isHighCirrus = i >= 124;
    return {
      x: -2380 + rng() * 4760,
      y: isHighCirrus ? 490 + rng() * 110 : 255 + rng() * 175,
      z: -2380 + rng() * 4760,
      sx: isHighCirrus ? 120 + rng() * 110 : 48 + rng() * 68,
      sy: isHighCirrus ? 5 + rng() * 6 : 16 + rng() * 18,
      sz: isHighCirrus ? 24 + rng() * 32 : 38 + rng() * 52,
      speed: isHighCirrus ? 3.8 + (i % 4) * 0.9 : 1.7 + (i % 5) * 0.65,
    };
  });
  group.add(cloudInst);

  // --- MISSION 3D WAYPOINTS (Aerial Rings, Obstacle Gates & Landing Beams) ---
  const waypointGroup = new THREE.Group();
  group.add(waypointGroup);

  const ringOuterGeo = trackGeo(new THREE.TorusGeometry(1, 0.08, 12, 36));
  const ringInnerGeo = trackGeo(new THREE.TorusGeometry(0.84, 0.025, 8, 36));
  const beamGeo = trackGeo(new THREE.CylinderGeometry(1, 1, 180, 24, 1, true));
  const gatePylonGeo = trackGeo(new THREE.CylinderGeometry(0.55, 0.85, 2.2, 8));
  const gateBarGeo = trackGeo(new THREE.BoxGeometry(1, 1, 1));

  const activeRingMat = trackMat(
    new THREE.MeshBasicMaterial({color: 0x38bdf8, transparent: true, opacity: 0.95}),
  );
  const nextRingMat = trackMat(
    new THREE.MeshBasicMaterial({color: 0x94a3b8, transparent: true, opacity: 0.42}),
  );
  const activeObstacleMat = trackMat(
    new THREE.MeshBasicMaterial({color: 0xf59e0b, transparent: true, opacity: 0.96}),
  );
  const nextObstacleMat = trackMat(
    new THREE.MeshBasicMaterial({color: 0xfb923c, transparent: true, opacity: 0.45}),
  );
  const hazardBarMat = trackMat(
    new THREE.MeshBasicMaterial({color: 0xff2d55, transparent: true, opacity: 0.88}),
  );
  const obstaclePylonMat = trackMat(
    new THREE.MeshStandardMaterial({color: 0xf97316, roughness: 0.35, metalness: 0.45}),
  );
  const beamMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.16,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );

  let activeRingMeshes: THREE.Object3D[] = [];

  const setMissionWaypoints = (waypoints: MissionWaypoint[], activeIndex: number) => {
    while (waypointGroup.children.length > 0) {
      waypointGroup.remove(waypointGroup.children[0]);
    }
    activeRingMeshes = [];

    waypoints.forEach((wp, idx) => {
      if (idx < activeIndex) return;
      const isCurrent = idx === activeIndex;
      if (!isCurrent && idx > activeIndex + 2) return;

      const node = new THREE.Group();
      node.position.set(wp.position[0], wp.position[1], wp.position[2]);

      if (wp.kind === 'ring') {
        const isObstacle = Boolean(wp.obstacleStyle);
        const r = wp.radius * 0.72;
        const outer = new THREE.Mesh(
          ringOuterGeo,
          isObstacle
            ? isCurrent
              ? activeObstacleMat
              : nextObstacleMat
            : isCurrent
              ? activeRingMat
              : nextRingMat,
        );
        outer.scale.setScalar(r);
        const inner = new THREE.Mesh(ringInnerGeo, isCurrent ? activeRingMat : nextRingMat);
        inner.scale.setScalar(r);
        node.add(outer, inner);

        // Distinctive 3D Racing Pylons & Glowing Hazard Obstacle Bars for Obstacle Challenges
        if (isObstacle) {
          const pylonSpan = r * 1.15;
          for (const side of [-1, 1]) {
            const pylon = new THREE.Mesh(gatePylonGeo, obstaclePylonMat);
            pylon.scale.set(1.2, r * 0.95, 1.2);
            pylon.position.set(side * pylonSpan, 0, 0);
            node.add(pylon);

            const cap = new THREE.Mesh(gateBarGeo, isCurrent ? activeObstacleMat : nextObstacleMat);
            cap.scale.set(1.9, 1.9, 1.9);
            cap.position.set(side * pylonSpan, r * 1.05, 0);
            node.add(cap);
          }

          if (wp.obstacleStyle === 'high_bar') {
            const bar = new THREE.Mesh(gateBarGeo, hazardBarMat);
            bar.scale.set(pylonSpan * 2.1, 1.8, 1.8);
            bar.position.set(0, r * 0.78, 0);
            node.add(bar);
          } else if (wp.obstacleStyle === 'low_bar') {
            const bar = new THREE.Mesh(gateBarGeo, hazardBarMat);
            bar.scale.set(pylonSpan * 2.1, 1.8, 1.8);
            bar.position.set(0, -r * 0.76, 0);
            node.add(bar);
          } else if (wp.obstacleStyle === 'slalom_left') {
            const bar = new THREE.Mesh(gateBarGeo, hazardBarMat);
            bar.scale.set(2.0, r * 1.9, 2.0);
            bar.position.set(r * 0.62, 0, 0);
            node.add(bar);
          } else if (wp.obstacleStyle === 'slalom_right') {
            const bar = new THREE.Mesh(gateBarGeo, hazardBarMat);
            bar.scale.set(2.0, r * 1.9, 2.0);
            bar.position.set(-r * 0.62, 0, 0);
            node.add(bar);
          }
        }

        const nextWp = waypoints[idx + 1];
        if (nextWp) {
          node.lookAt(nextWp.position[0], nextWp.position[1], nextWp.position[2]);
        }
        activeRingMeshes.push(inner);
      } else {
        const beam = new THREE.Mesh(beamGeo, beamMat);
        beam.scale.set(wp.radius * 0.82, 1, wp.radius * 0.82);
        beam.position.y = 90;
        node.add(beam);

        const groundRing = new THREE.Mesh(ringOuterGeo, isCurrent ? activeRingMat : nextRingMat);
        groundRing.rotation.x = Math.PI / 2;
        groundRing.scale.setScalar(wp.radius * 0.9);
        groundRing.position.y = 0.8;
        node.add(groundRing);
        activeRingMeshes.push(groundRing);
      }

      waypointGroup.add(node);
    });
  };

  // --- DYNAMIC VOLUMETRIC RAIN STREAKS (Zero-GC LineSegments anchored to aircraft) ---
  const maxRainDrops = 720;
  let activeRainDrops = 520;
  const rainBoxSpan = 135;
  const rainBoxHeight = 85;
  const rainPositions = new Float32Array(maxRainDrops * 6);
  const rainOffsets = new Float32Array(maxRainDrops * 3);
  const rainSpeeds = new Float32Array(maxRainDrops);

  for (let i = 0; i < maxRainDrops; i++) {
    rainOffsets[i * 3] = (rng() - 0.5) * rainBoxSpan;
    rainOffsets[i * 3 + 1] = (rng() - 0.5) * rainBoxHeight;
    rainOffsets[i * 3 + 2] = (rng() - 0.5) * rainBoxSpan;
    rainSpeeds[i] = 56 + rng() * 24;
  }

  const rainGeo = trackGeo(new THREE.BufferGeometry());
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPositions, 3));
  rainGeo.setDrawRange(0, activeRainDrops * 2);

  const rainMat = trackMat(
    new THREE.LineBasicMaterial({
      color: 0xcbe5ff,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    }),
  );
  const rainLines = new THREE.LineSegments(rainGeo, rainMat);
  rainLines.frustumCulled = false;
  rainLines.visible = false;
  group.add(rainLines);

  // --- PROCEDURAL 3D BRANCHING LIGHTNING & MULTI-STROBE STORM FLASH (Zero-GC) ---
  // Main trunk: 18 jagged vertical segments; 5 forked side branches: 4 segments each = 38 line segments (76 vertices)
  const lightningMaxSegments = 38;
  const lightningPositions = new Float32Array(lightningMaxSegments * 6);
  const lightningGeo = trackGeo(new THREE.BufferGeometry());
  lightningGeo.setAttribute('position', new THREE.BufferAttribute(lightningPositions, 3));

  const lightningMat = trackMat(
    new THREE.LineBasicMaterial({
      color: 0xe6f6ff,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  );
  const lightningBolt = new THREE.LineSegments(lightningGeo, lightningMat);
  lightningBolt.frustumCulled = false;
  lightningBolt.visible = false;
  group.add(lightningBolt);

  // Soft additive ionized plasma core shaft accompanying the main strike
  const lightningCoreGeo = trackGeo(new THREE.CylinderGeometry(1.1, 2.8, 330, 6, 1, true));
  const lightningCoreMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xa5d8ff,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  const lightningCoreMesh = new THREE.Mesh(lightningCoreGeo, lightningCoreMat);
  lightningCoreMesh.visible = false;
  group.add(lightningCoreMesh);

  const lightningLight = new THREE.PointLight(0xdbeafe, 0, 1500, 1.15);
  group.add(lightningLight);

  let onLightningStrike: ((distanceM: number, intensity: number) => void) | null = null;
  const setLightningCallback = (cb: ((distanceM: number, intensity: number) => void) | null) => {
    onLightningStrike = cb;
  };

  let lightningCooldown = 2.6;
  let lightningTimer = 0;
  let lightningDuration = 0.48;
  let lightningPeakIntensity = 1.0;
  const lightningFlashTint = new THREE.Color(0xc8e4ff);
  const baseHemiIntensityRef = {value: LIGHTING_PRESETS[initialTod].hemiIntensity};

  const triggerLightningStrike = (aircraftPos: THREE.Vector3) => {
    const angle = Math.random() * Math.PI * 2;
    const dist = 210 + Math.random() * 620;
    const strikeX = THREE.MathUtils.clamp(aircraftPos.x + Math.cos(angle) * dist, -2100, 2100);
    const strikeZ = THREE.MathUtils.clamp(aircraftPos.z + Math.sin(angle) * dist, -2100, 2100);
    const topY = 340 + Math.random() * 55;
    const groundY = 2;

    const posAttr = lightningGeo.attributes.position as THREE.BufferAttribute;
    const arr = posAttr.array as Float32Array;

    let segIdx = 0;
    const writeSeg = (
      x0: number,
      y0: number,
      z0: number,
      x1: number,
      y1: number,
      z1: number,
    ) => {
      if (segIdx >= lightningMaxSegments) return;
      const b = segIdx * 6;
      arr[b] = x0;
      arr[b + 1] = y0;
      arr[b + 2] = z0;
      arr[b + 3] = x1;
      arr[b + 4] = y1;
      arr[b + 5] = z1;
      segIdx++;
    };

    const mainSteps = 18;
    let cx = strikeX + (Math.random() - 0.5) * 32;
    let cy = topY;
    let cz = strikeZ + (Math.random() - 0.5) * 32;
    const branchOrigins: Array<[number, number, number]> = [];

    for (let s = 1; s <= mainSteps; s++) {
      const t = s / mainSteps;
      const ny = THREE.MathUtils.lerp(topY, groundY, t);
      const jitter = (1 - t * 0.55) * 19;
      const nx = THREE.MathUtils.lerp(cx, strikeX, 0.24) + (Math.random() - 0.5) * jitter;
      const nz = THREE.MathUtils.lerp(cz, strikeZ, 0.24) + (Math.random() - 0.5) * jitter;
      writeSeg(cx, cy, cz, nx, ny, nz);
      if (s === 4 || s === 7 || s === 10 || s === 12 || s === 15) {
        branchOrigins.push([nx, ny, nz]);
      }
      cx = nx;
      cy = ny;
      cz = nz;
    }

    // 5 jagged forked branches radiating downward and outward from main trunk
    for (let b = 0; b < branchOrigins.length; b++) {
      let [bx, by, bz] = branchOrigins[b];
      const dirAng = Math.random() * Math.PI * 2;
      const dx = Math.cos(dirAng);
      const dz = Math.sin(dirAng);
      for (let k = 0; k < 4; k++) {
        const stepOut = 14 + Math.random() * 14;
        const stepDrop = 16 + Math.random() * 18;
        const nbx = bx + dx * stepOut + (Math.random() - 0.5) * 11;
        const nby = Math.max(8, by - stepDrop);
        const nbz = bz + dz * stepOut + (Math.random() - 0.5) * 11;
        writeSeg(bx, by, bz, nbx, nby, nbz);
        bx = nbx;
        by = nby;
        bz = nbz;
      }
    }

    posAttr.needsUpdate = true;
    lightningGeo.setDrawRange(0, segIdx * 2);
    lightningBolt.visible = true;

    lightningCoreMesh.position.set(strikeX, topY * 0.5, strikeZ);
    lightningCoreMesh.visible = true;

    lightningLight.position.set(strikeX, 165, strikeZ);
    lightningPeakIntensity = THREE.MathUtils.clamp(1.18 - dist / 950, 0.42, 1.0);
    lightningDuration = 0.4 + Math.random() * 0.16;
    lightningTimer = lightningDuration;

    const actualDist = Math.hypot(strikeX - aircraftPos.x, strikeZ - aircraftPos.z);
    onLightningStrike?.(actualDist, lightningPeakIntensity);
  };

  // --- TIME OF DAY, DYNAMIC WEATHER & QUALITY SETTERS ---
  let currentTod: TimeOfDay = initialTod;
  let targetWeather: ActiveWeather = 'clear';
  let currentFogDensity = LIGHTING_PRESETS[initialTod].fogDensity;
  let targetFogDensity = currentFogDensity;
  let currentSunIntensity = LIGHTING_PRESETS[initialTod].sunIntensity;
  let targetSunIntensity = currentSunIntensity;
  let currentRainAlpha = 0;
  let targetRainAlpha = 0;
  let currentCloudOpacity = 0.74;
  let targetCloudOpacity = 0.74;
  let currentCloudDropY = 0;
  let targetCloudDropY = 0;
  let currentOceanRoughness = 0.13;
  let targetOceanRoughness = 0.13;

  const currentFogColor = new THREE.Color(LIGHTING_PRESETS[initialTod].fogColor);
  const targetFogColor = new THREE.Color(LIGHTING_PRESETS[initialTod].fogColor);
  const currentSkyTop = new THREE.Color(LIGHTING_PRESETS[initialTod].skyTop);
  const targetSkyTop = new THREE.Color(LIGHTING_PRESETS[initialTod].skyTop);
  const currentSkyHorizon = new THREE.Color(LIGHTING_PRESETS[initialTod].skyHorizon);
  const targetSkyHorizon = new THREE.Color(LIGHTING_PRESETS[initialTod].skyHorizon);
  const currentCloudColor = new THREE.Color(LIGHTING_PRESETS[initialTod].cloudTint);
  const targetCloudColor = new THREE.Color(LIGHTING_PRESETS[initialTod].cloudTint);
  const weatherBlendTint = new THREE.Color();

  const fogObj = new THREE.FogExp2(currentFogColor.getHex(), currentFogDensity);
  scene.fog = fogObj;
  const bgColor = new THREE.Color(currentFogColor.getHex());
  scene.background = bgColor;

  const recomputeAtmosphereTargets = (immediate = false) => {
    const p = LIGHTING_PRESETS[currentTod];
    const isNight = currentTod === 'night';

    targetSkyTop.setHex(p.skyTop);
    targetSkyHorizon.setHex(p.skyHorizon);
    targetFogColor.setHex(p.fogColor);
    targetCloudColor.setHex(p.cloudTint);
    targetFogDensity = p.fogDensity;
    targetSunIntensity = p.sunIntensity;
    targetRainAlpha = 0;
    targetCloudOpacity = 0.74;
    targetCloudDropY = 0;
    targetOceanRoughness = 0.13;

    if (targetWeather === 'light_rain') {
      weatherBlendTint.setHex(isNight ? 0x162436 : 0x627c96);
      targetSkyTop.lerp(weatherBlendTint, 0.48);
      targetSkyHorizon.lerp(weatherBlendTint, 0.44);
      targetFogColor.lerp(weatherBlendTint, 0.46);
      targetCloudColor.lerp(weatherBlendTint, 0.42);
      targetFogDensity = p.fogDensity * 1.55;
      targetSunIntensity = p.sunIntensity * 0.68;
      targetRainAlpha = 0.45;
      targetCloudOpacity = 0.86;
      targetCloudDropY = -28;
      targetOceanRoughness = 0.24;
    } else if (targetWeather === 'overcast_fog') {
      weatherBlendTint.setHex(isNight ? 0x1d2b3c : 0xa9c0d4);
      targetSkyTop.lerp(weatherBlendTint, 0.56);
      targetSkyHorizon.lerp(weatherBlendTint, 0.62);
      targetFogColor.lerp(weatherBlendTint, 0.62);
      targetCloudColor.lerp(weatherBlendTint, 0.5);
      targetFogDensity = p.fogDensity * 2.15;
      targetSunIntensity = p.sunIntensity * 0.64;
      targetRainAlpha = 0;
      targetCloudOpacity = 0.9;
      targetCloudDropY = -42;
      targetOceanRoughness = 0.2;
    }

    skyUniforms.uSunColor.value.setHex(p.sunColor);
    skyUniforms.uSunDir.value.set(p.sunPos[0], p.sunPos[1], p.sunPos[2]).normalize();
    sunLight.color.setHex(p.sunColor);
    sunLight.position.set(p.sunPos[0], p.sunPos[1], p.sunPos[2]);
    hemiLight.color.setHex(p.hemiSky);
    hemiLight.groundColor.setHex(p.hemiGround);
    baseHemiIntensityRef.value = p.hemiIntensity * (targetWeather === 'overcast_fog' ? 0.92 : 1.0);
    hemiLight.intensity = baseHemiIntensityRef.value;

    const winEmissive = p.windowEmissive + (targetWeather === 'clear' ? 0 : 0.22);
    skyscraperAzureMat.emissiveIntensity = winEmissive;
    skyscraperWarmMat.emissiveIntensity = winEmissive * 0.92;
    skyscraperTechMat.emissiveIntensity = winEmissive * 1.05;
    accentBandMat.emissiveIntensity = p.accentEmissive;
    cyanAccentMat.emissiveIntensity = p.accentEmissive;
    goldAccentMat.emissiveIntensity = p.accentEmissive * 0.85;
    coralAccentMat.emissiveIntensity = p.accentEmissive * 0.85;
    padConeMat.opacity = currentTod === 'night' ? 0.26 : currentTod === 'sunset' ? 0.18 : 0.11;

    oceanMat.color.setHex(p.oceanColor);

    if (immediate) {
      currentFogDensity = targetFogDensity;
      currentSunIntensity = targetSunIntensity;
      currentRainAlpha = targetRainAlpha;
      currentCloudOpacity = targetCloudOpacity;
      currentCloudDropY = targetCloudDropY;
      currentOceanRoughness = targetOceanRoughness;
      currentFogColor.copy(targetFogColor);
      currentSkyTop.copy(targetSkyTop);
      currentSkyHorizon.copy(targetSkyHorizon);
      currentCloudColor.copy(targetCloudColor);
      fogObj.density = currentFogDensity;
      fogObj.color.copy(currentFogColor);
      bgColor.copy(currentFogColor);
      skyUniforms.uTopColor.value.copy(currentSkyTop);
      skyUniforms.uHorizonColor.value.copy(currentSkyHorizon);
      sunLight.intensity = currentSunIntensity;
      cloudMat.color.copy(currentCloudColor);
      cloudMat.opacity = currentCloudOpacity;
      oceanMat.roughness = currentOceanRoughness;
    }
  };

  const TOD_CYCLE: TimeOfDay[] = ['dawn', 'day', 'sunset', 'night'];
  const _colA = new THREE.Color();
  const _colB = new THREE.Color();

  const setTimeOfDay = (tod: TimeOfDay) => {
    currentTod = tod;
    recomputeAtmosphereTargets(true);
  };

  /**
   * Smoothly interpolates sun, sky dome, fog, ocean, clouds, and building emissives
   * continuously across [0, 4): 0=dawn, 1=day, 2=sunset, 3=night -> 4=dawn.
   */
  const setTimeOfDayProgress = (progress: number) => {
    const wrapped = ((progress % 4) + 4) % 4;
    const i0 = Math.floor(wrapped) % 4;
    const i1 = (i0 + 1) % 4;
    const f = wrapped - Math.floor(wrapped);
    const p0 = LIGHTING_PRESETS[TOD_CYCLE[i0]];
    const p1 = LIGHTING_PRESETS[TOD_CYCLE[i1]];

    // Keep discrete TOD bucket synced for sub-worlds (lights, sky beams, fireworks)
    const nearestIdx = Math.round(wrapped) % 4;
    currentTod = TOD_CYCLE[nearestIdx];
    const nightWeight =
      i0 === 3 ? 1 - f : i1 === 3 ? f : 0;

    _colA.setHex(p0.skyTop);
    _colB.setHex(p1.skyTop);
    targetSkyTop.copy(_colA).lerp(_colB, f);

    _colA.setHex(p0.skyHorizon);
    _colB.setHex(p1.skyHorizon);
    targetSkyHorizon.copy(_colA).lerp(_colB, f);

    _colA.setHex(p0.fogColor);
    _colB.setHex(p1.fogColor);
    targetFogColor.copy(_colA).lerp(_colB, f);

    _colA.setHex(p0.cloudTint);
    _colB.setHex(p1.cloudTint);
    targetCloudColor.copy(_colA).lerp(_colB, f);

    const baseFog = THREE.MathUtils.lerp(p0.fogDensity, p1.fogDensity, f);
    const baseSunI = THREE.MathUtils.lerp(p0.sunIntensity, p1.sunIntensity, f);
    targetFogDensity = baseFog;
    targetSunIntensity = baseSunI;

    if (targetWeather === 'light_rain') {
      weatherBlendTint.setHex(nightWeight > 0.5 ? 0x162436 : 0x627c96);
      targetSkyTop.lerp(weatherBlendTint, 0.48);
      targetSkyHorizon.lerp(weatherBlendTint, 0.44);
      targetFogColor.lerp(weatherBlendTint, 0.46);
      targetCloudColor.lerp(weatherBlendTint, 0.42);
      targetFogDensity = baseFog * 1.55;
      targetSunIntensity = baseSunI * 0.68;
    } else if (targetWeather === 'overcast_fog') {
      weatherBlendTint.setHex(nightWeight > 0.5 ? 0x1d2b3c : 0xa9c0d4);
      targetSkyTop.lerp(weatherBlendTint, 0.56);
      targetSkyHorizon.lerp(weatherBlendTint, 0.62);
      targetFogColor.lerp(weatherBlendTint, 0.62);
      targetCloudColor.lerp(weatherBlendTint, 0.5);
      targetFogDensity = baseFog * 2.15;
      targetSunIntensity = baseSunI * 0.64;
    }

    _colA.setHex(p0.sunColor);
    _colB.setHex(p1.sunColor);
    skyUniforms.uSunColor.value.copy(_colA).lerp(_colB, f);
    sunLight.color.copy(skyUniforms.uSunColor.value);

    const sx = THREE.MathUtils.lerp(p0.sunPos[0], p1.sunPos[0], f);
    const sy = THREE.MathUtils.lerp(p0.sunPos[1], p1.sunPos[1], f);
    const sz = THREE.MathUtils.lerp(p0.sunPos[2], p1.sunPos[2], f);
    skyUniforms.uSunDir.value.set(sx, sy, sz).normalize();
    sunLight.position.set(sx, sy, sz);

    _colA.setHex(p0.hemiSky);
    _colB.setHex(p1.hemiSky);
    hemiLight.color.copy(_colA).lerp(_colB, f);

    _colA.setHex(p0.hemiGround);
    _colB.setHex(p1.hemiGround);
    hemiLight.groundColor.copy(_colA).lerp(_colB, f);

    const baseHemi = THREE.MathUtils.lerp(p0.hemiIntensity, p1.hemiIntensity, f);
    baseHemiIntensityRef.value = baseHemi * (targetWeather === 'overcast_fog' ? 0.92 : 1.0);
    if (lightningTimer <= 0) {
      hemiLight.intensity = baseHemiIntensityRef.value;
    }

    const winEmissive =
      THREE.MathUtils.lerp(p0.windowEmissive, p1.windowEmissive, f) +
      (targetWeather === 'clear' ? 0 : 0.22);
    const accentEm = THREE.MathUtils.lerp(p0.accentEmissive, p1.accentEmissive, f);
    skyscraperAzureMat.emissiveIntensity = winEmissive;
    skyscraperWarmMat.emissiveIntensity = winEmissive * 0.92;
    skyscraperTechMat.emissiveIntensity = winEmissive * 1.05;
    accentBandMat.emissiveIntensity = accentEm;
    cyanAccentMat.emissiveIntensity = accentEm;
    goldAccentMat.emissiveIntensity = accentEm * 0.85;
    coralAccentMat.emissiveIntensity = accentEm * 0.85;
    padConeMat.opacity = THREE.MathUtils.lerp(0.11, 0.26, nightWeight);

    _colA.setHex(p0.oceanColor);
    _colB.setHex(p1.oceanColor);
    oceanMat.color.copy(_colA).lerp(_colB, f);
  };

  const setWeather = (weather: ActiveWeather) => {
    const prevWeather = targetWeather;
    targetWeather = weather;
    if (prevWeather === 'light_rain' && weather === 'clear') {
      frontierAssets.triggerPostStormRainbow();
    }
    if (weather === 'light_rain' && prevWeather !== 'light_rain') {
      lightningCooldown = 1.8 + Math.random() * 1.4;
    }
    recomputeAtmosphereTargets(false);
  };

  const getVisibilityKm = () => {
    const rawKm = 0.0102 / Math.max(0.0005, currentFogDensity);
    return Number(THREE.MathUtils.clamp(rawKm, 1.4, 18.0).toFixed(1));
  };

  const setTrafficQualityRatio = (ratio: number) => {
    for (const batch of vehicleBatches) {
      const active = Math.min(batch.cars.length, Math.max(4, Math.round(batch.cars.length * ratio)));
      batch.bodyInst.count = active;
      batch.cabinInst.count = active;
      batch.baseInst.count = active;
      batch.chromeInst.count = active;
      batch.headInst.count = active;
      batch.tailInst.count = active;
    }
  };

  const setQuality = (q: GraphicsQuality) => {
    if (q === 'low') {
      cloudInst.count = 42;
      setTrafficQualityRatio(0.42);
      yachtHullInst.count = 10;
      yachtCabinInst.count = 10;
      yachtWakeInst.count = 10;
      activeRainDrops = 240;
      sunLight.castShadow = false;
    } else if (q === 'medium') {
      cloudInst.count = 96;
      setTrafficQualityRatio(0.72);
      yachtHullInst.count = 18;
      yachtCabinInst.count = 18;
      yachtWakeInst.count = 18;
      activeRainDrops = 480;
      sunLight.castShadow = !isSoftwareGl;
    } else {
      cloudInst.count = cloudCount;
      setTrafficQualityRatio(1.0);
      yachtHullInst.count = yachtData.length;
      yachtCabinInst.count = yachtData.length;
      yachtWakeInst.count = yachtData.length;
      activeRainDrops = maxRainDrops;
      sunLight.castShadow = !isSoftwareGl;
    }
    rainGeo.setDrawRange(0, activeRainDrops * 2);
    livingCity.setQuality(q);
    streetscape.setQuality(q);
    frontierAssets.setQuality(q);
    beautification.setQuality(q);
    easterEggs.setQuality(q);
    livingSkyAndRail.setQuality(q);
  };

  recomputeAtmosphereTargets(true);
  setQuality(initialQuality);

  // Pre-allocated update helpers (zero GC in loop)
  const update = (dt: number, elapsed: number, aircraftPos: THREE.Vector3) => {
    oceanTimeUniform.value = elapsed;
    // Scroll seamless ocean normal map smoothly for sparkling sunlight ripples
    textures.oceanNormalMap.offset.set(elapsed * 0.018, elapsed * 0.012);
    // Keep sky dome centered on player horizontally so it NEVER clips camera.far!
    skyDome.position.set(aircraftPos.x, 0, aircraftPos.z);

    // Gentle layered shoreline surf & island breaking wave wash animation
    surfFoam.position.x = 195.8 + Math.sin(elapsed * 1.4) * 1.4;
    surfFoamMat.opacity = 0.52 + Math.sin(elapsed * 1.4) * 0.14;
    surfFoamOuter.position.x = 208.0 + Math.sin(elapsed * 1.4 - 1.2) * 1.8;
    surfFoamOuterMat.opacity = 0.34 + Math.sin(elapsed * 1.4 - 1.2) * 0.12;
    for (let i = 0; i < islandSurfRings.length; i++) {
      const sr = islandSurfRings[i];
      const pulse = 1.0 + Math.sin(elapsed * 1.25 + sr.phase) * 0.025;
      sr.mesh.scale.set(sr.baseSx * pulse, 1, sr.baseSz * pulse);
    }

    // Smoothly damp dynamic weather transitions
    const dampRate = 1.65;
    const colorAlpha = 1 - Math.exp(-dampRate * dt);
    currentFogDensity = THREE.MathUtils.damp(currentFogDensity, targetFogDensity, dampRate, dt);
    currentSunIntensity = THREE.MathUtils.damp(currentSunIntensity, targetSunIntensity, dampRate, dt);
    currentRainAlpha = THREE.MathUtils.damp(currentRainAlpha, targetRainAlpha, 2.2, dt);
    currentCloudOpacity = THREE.MathUtils.damp(currentCloudOpacity, targetCloudOpacity, dampRate, dt);
    currentCloudDropY = THREE.MathUtils.damp(currentCloudDropY, targetCloudDropY, 1.1, dt);
    currentOceanRoughness = THREE.MathUtils.damp(
      currentOceanRoughness,
      targetOceanRoughness,
      dampRate,
      dt,
    );

    currentFogColor.lerp(targetFogColor, colorAlpha);
    currentSkyTop.lerp(targetSkyTop, colorAlpha);
    currentSkyHorizon.lerp(targetSkyHorizon, colorAlpha);
    currentCloudColor.lerp(targetCloudColor, colorAlpha);

    fogObj.density = currentFogDensity;
    fogObj.color.copy(currentFogColor);
    bgColor.copy(currentFogColor);
    skyUniforms.uTopColor.value.copy(currentSkyTop);
    skyUniforms.uHorizonColor.value.copy(currentSkyHorizon);
    sunLight.intensity = currentSunIntensity;
    cloudMat.color.copy(currentCloudColor);
    cloudMat.opacity = currentCloudOpacity;
    oceanMat.roughness = currentOceanRoughness;

    // Wet-road & rooftop rain specular reflections: streets, pads & piers become glossy when raining
    const wetness = THREE.MathUtils.clamp(currentRainAlpha / 0.45, 0, 1);
    groundMat.roughness = THREE.MathUtils.lerp(0.82, 0.22, wetness);
    groundMat.metalness = THREE.MathUtils.lerp(0.06, 0.34, wetness);
    padSurfaceMat.roughness = THREE.MathUtils.lerp(0.55, 0.16, wetness);
    padSurfaceMat.metalness = THREE.MathUtils.lerp(0.2, 0.45, wetness);
    pierMat.roughness = THREE.MathUtils.lerp(0.58, 0.18, wetness);
    pierMat.metalness = THREE.MathUtils.lerp(0.24, 0.48, wetness);
    seawallMat.roughness = THREE.MathUtils.lerp(0.65, 0.24, wetness);

    // Update volumetric rain streaks around aircraft when rain is visible
    if (currentRainAlpha > 0.015) {
      rainLines.visible = true;
      rainMat.opacity = currentRainAlpha;
      const posAttr = rainGeo.attributes.position as THREE.BufferAttribute;
      const arr = posAttr.array as Float32Array;
      const halfY = rainBoxHeight * 0.5;
      const halfSpan = rainBoxSpan * 0.5;

      for (let i = 0; i < activeRainDrops; i++) {
        let ox = rainOffsets[i * 3] - 9.5 * dt;
        let oy = rainOffsets[i * 3 + 1] - rainSpeeds[i] * dt;
        const oz = rainOffsets[i * 3 + 2];

        if (oy < -halfY) oy += rainBoxHeight;
        if (ox < -halfSpan) ox += rainBoxSpan;
        rainOffsets[i * 3] = ox;
        rainOffsets[i * 3 + 1] = oy;

        const wx = aircraftPos.x + ox;
        const wy = Math.max(2, aircraftPos.y + oy);
        const wz = aircraftPos.z + oz;

        const base = i * 6;
        arr[base] = wx;
        arr[base + 1] = wy;
        arr[base + 2] = wz;
        arr[base + 3] = wx - 0.55;
        arr[base + 4] = wy - 3.6;
        arr[base + 5] = wz;
      }
      posAttr.needsUpdate = true;
    } else {
      rainLines.visible = false;
    }

    // Random thunderstorm lightning bolts & multi-strobe sky/cloud flash while raining
    if (targetWeather === 'light_rain' && currentRainAlpha > 0.14) {
      lightningCooldown -= dt;
      if (lightningCooldown <= 0 && lightningTimer <= 0) {
        triggerLightningStrike(aircraftPos);
        lightningCooldown = 4.6 + Math.random() * 7.2;
      }
    }
    if (lightningTimer > 0) {
      lightningTimer = Math.max(0, lightningTimer - dt);
      const prog = 1 - lightningTimer / Math.max(0.05, lightningDuration);
      // Realistic double-strike flicker envelope: intense first flash -> brief dip -> secondary restrike -> decay
      let strobe = 0;
      if (prog < 0.14) {
        strobe = 1.0;
      } else if (prog < 0.28) {
        strobe = 0.24;
      } else if (prog < 0.46) {
        strobe = 0.88;
      } else {
        strobe = Math.max(0, 1 - (prog - 0.46) / 0.54) * 0.65;
      }
      const flash = strobe * lightningPeakIntensity;
      lightningMat.opacity = Math.min(1, strobe * 1.15);
      lightningCoreMat.opacity = flash * 0.46;
      lightningLight.intensity = flash * 260000;
      sunLight.intensity = currentSunIntensity + flash * 3.1;
      hemiLight.intensity = baseHemiIntensityRef.value + flash * 1.85;
      cloudMat.color.copy(currentCloudColor).lerp(lightningFlashTint, flash * 0.68);
      skyUniforms.uTopColor.value.copy(currentSkyTop).lerp(lightningFlashTint, flash * 0.52);
      skyUniforms.uHorizonColor.value.copy(currentSkyHorizon).lerp(lightningFlashTint, flash * 0.4);
      if (lightningTimer <= 0) {
        lightningBolt.visible = false;
        lightningCoreMesh.visible = false;
        lightningLight.intensity = 0;
        hemiLight.intensity = baseHemiIntensityRef.value;
      }
    } else if (lightningBolt.visible) {
      lightningBolt.visible = false;
      lightningCoreMesh.visible = false;
      lightningLight.intensity = 0;
      hemiLight.intensity = baseHemiIntensityRef.value;
    }

    // Keep shadow frustum centered near aircraft for crisp ground/rooftop shadows
    if (sunLight.castShadow) {
      sunLight.target.position.set(aircraftPos.x, 0, aircraftPos.z);
    }

    // Update 3-class realistic vehicles (Sports Sedans, Luxury SUVs, Muscle Pickups)
    for (let b = 0; b < vehicleBatches.length; b++) {
      const batch = vehicleBatches[b];
      const activeCars = batch.bodyInst.count;
      for (let i = 0; i < activeCars; i++) {
        const car = batch.cars[i];
        car.pos += car.dir * car.speed * dt;
        if (car.pos > car.maxPos) car.pos = car.minPos;
        if (car.pos < car.minPos) car.pos = car.maxPos;

        const cx = car.axis === 'z' ? car.lanePos : car.pos;
        const cz = car.axis === 'z' ? car.pos : car.lanePos;
        const yaw =
          car.axis === 'z'
            ? car.dir === 1
              ? 0
              : Math.PI
            : car.dir === 1
              ? Math.PI * 0.5
              : -Math.PI * 0.5;

        dummy.position.set(cx, car.y, cz);
        dummy.scale.set(1, 1, car.lengthScale);
        dummy.rotation.set(0, yaw, 0);
        dummy.updateMatrix();
        batch.bodyInst.setMatrixAt(i, dummy.matrix);
        batch.cabinInst.setMatrixAt(i, dummy.matrix);
        batch.baseInst.setMatrixAt(i, dummy.matrix);
        batch.chromeInst.setMatrixAt(i, dummy.matrix);
        batch.headInst.setMatrixAt(i, dummy.matrix);
        batch.tailInst.setMatrixAt(i, dummy.matrix);
      }
      batch.bodyInst.instanceMatrix.needsUpdate = true;
      batch.cabinInst.instanceMatrix.needsUpdate = true;
      batch.baseInst.instanceMatrix.needsUpdate = true;
      batch.chromeInst.instanceMatrix.needsUpdate = true;
      batch.headInst.instanceMatrix.needsUpdate = true;
      batch.tailInst.instanceMatrix.needsUpdate = true;
    }

    // Update cruising sculpted V-hull luxury yachts & foaming Kelvin V-wakes
    const activeYachts = yachtHullInst.count;
    for (let i = 0; i < activeYachts; i++) {
      const y = yachtData[i];
      y.angle += y.angularSpeed * dt;
      const px = y.cx + Math.cos(y.angle) * y.rx;
      const pz = y.cz + Math.sin(y.angle) * y.rz;
      const vx = -Math.sin(y.angle) * y.rx * y.angularSpeed;
      const vz = Math.cos(y.angle) * y.rz * y.angularSpeed;
      const yaw = Math.atan2(vx, vz);
      const bob = Math.sin(elapsed * 1.6 + i * 1.1) * 0.28;
      const fx = Math.sin(yaw);
      const fz = Math.cos(yaw);

      dummy.position.set(px, 0.1 + bob, pz);
      dummy.scale.setScalar(y.scale);
      dummy.rotation.set(0, yaw, Math.sin(elapsed * 1.2 + i) * 0.035);
      dummy.updateMatrix();
      yachtHullInst.setMatrixAt(i, dummy.matrix);
      yachtCabinInst.setMatrixAt(i, dummy.matrix);

      dummy.position.set(px - fx * 22.0 * y.scale, 0.42, pz - fz * 22.0 * y.scale);
      dummy.scale.setScalar(y.scale);
      dummy.rotation.set(0, yaw, 0);
      dummy.updateMatrix();
      yachtWakeInst.setMatrixAt(i, dummy.matrix);
    }
    yachtHullInst.instanceMatrix.needsUpdate = true;
    yachtCabinInst.instanceMatrix.needsUpdate = true;
    yachtWakeInst.instanceMatrix.needsUpdate = true;

    // Flicker Titan Offshore Oil Rig gas flare stack realistically
    if (oilRigFlareMesh) {
      const fPulse = 0.85 + Math.sin(elapsed * 11.4) * 0.16 + Math.cos(elapsed * 17.8) * 0.09;
      oilRigFlareMesh.scale.set(fPulse, 0.9 + fPulse * 0.25, fPulse);
    }

    // Spin offshore wind farm turbine rotors smoothly
    for (let i = 0; i < turbineRotors.length; i++) {
      turbineRotors[i].rotation.z -= dt * (0.85 + (i % 3) * 0.14);
    }

    // Rotate aircraft carrier & snow-peak long-range radar arrays
    for (let i = 0; i < carrierRadarMeshes.length; i++) {
      carrierRadarMeshes[i].rotation.y += dt * (i === 0 ? 1.15 : 0.72);
    }

    // Drift sculpted volumetric cumulus & cirrus clouds across expanded 4.8km x 4.8km frontier sky
    for (let i = 0; i < cloudInst.count; i++) {
      const c = cloudData[i];
      c.x += c.speed * dt;
      if (c.x > 2420) c.x = -2420;
      dummy.position.set(c.x, c.y + currentCloudDropY, c.z);
      dummy.scale.set(c.sx, c.sy, c.sz);
      dummy.rotation.set(0, i * 0.42, 0);
      dummy.updateMatrix();
      cloudInst.setMatrixAt(i, dummy.matrix);
    }
    cloudInst.instanceMatrix.needsUpdate = true;

    // Subtle rotation on mission waypoint inner rings
    for (const m of activeRingMeshes) {
      m.rotation.z = elapsed * 0.9;
    }

    // Rotate Pacifica Airport ATC radar dish smoothly
    atcRadarGroup.rotation.y += dt * 1.35;

    // Animate vibrant living-city features (pedestrians, kites, jetski race, Ferris wheel, gulls, balloons)
    livingCity.update(dt, elapsed);
    // Animate 3D traffic light signal phases & shimmering swimming pool water
    streetscape.update(dt, elapsed);
    // Animate frontier landmarks (freighter, coaster, whales, dam waterfalls, lighthouse beam, fireworks, rainbow, sea spray)
    frontierAssets.update(dt, elapsed, aircraftPos, targetWeather, currentTod);
    // Animate grand stadium lights, cruise liner, sailboat regatta, airliners, helicopters & central park fountain
    beautification.update(dt, elapsed, currentTod);
    // Animate sea arch surf, slewing tower cranes, blimp, radio array & fun world Easter eggs
    easterEggs.update(dt, elapsed, aircraftPos, currentTod);
    // Animate Waterfront Maglev Monorail, rooftop lounges/marshals, pelicans & eagles, night sky-beams, dispatch beacon & rescue flare
    livingSkyAndRail.update(dt, elapsed, currentTod);
  };

  const dispose = () => {
    livingCity.dispose();
    streetscape.dispose();
    frontierAssets.dispose();
    beautification.dispose();
    easterEggs.dispose();
    livingSkyAndRail.dispose();
    airshowSpectacle.dispose();
    scene.remove(group);
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    billboardTextures.forEach((t) => t.dispose());
  };

  return {
    group,
    colliders,
    setTimeOfDay,
    setTimeOfDayProgress,
    setWeather,
    getVisibilityKm,
    setQuality,
    setMissionWaypoints,
    setLightningCallback,
    getUfoPosition: (out: THREE.Vector3) => easterEggs.getUfoPosition(out),
    setDispatchBeacon: (pos, colorHex, showRescueBoat) =>
      livingSkyAndRail.setDispatchBeacon(pos, colorHex, showRescueBoat),
    triggerRescueFlare: (originPos, targetPos) =>
      livingSkyAndRail.triggerRescueFlare(originPos, targetPos),
    setSmokeTrailMode: (mode) => airshowSpectacle.setSmokeMode(mode),
    getSmokeTrailMode: () => airshowSpectacle.getSmokeMode(),
    launchFireworksSalvo: (origin, forwardDir) =>
      airshowSpectacle.launchFireworksSalvo(origin, forwardDir),
    updateAirshow: (
      dt,
      elapsed,
      aircraftPos,
      aircraftQuat,
      aircraftSpeedMs,
      isLanded,
      onFireworkDetonate,
    ) =>
      airshowSpectacle.update(
        dt,
        elapsed,
        aircraftPos,
        aircraftQuat,
        aircraftSpeedMs,
        isLanded,
        onFireworkDetonate,
      ),
    update,
    dispose,
  };
}
