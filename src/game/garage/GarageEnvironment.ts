import * as THREE from 'three';
import {RectAreaLightUniformsLib} from 'three/addons/lights/RectAreaLightUniformsLib.js';
import type {ProceduralTexturePack} from '../world/ProceduralTextures';

export interface GarageEnvHandle {
  group: THREE.Group;
  turntable: THREE.Group;
  dispose: () => void;
}

/**
 * Builds a bright, modern aerospace showroom hangar with brushed-titanium
 * rotating turntable, high-key studio 4-point + softbox illumination, and contact shadow grounding.
 */
export function createGarageEnvironment(
  textures: ProceduralTexturePack,
  isSoftwareGl: boolean,
): GarageEnvHandle {
  const group = new THREE.Group();
  group.name = 'skyline_garage_bay';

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

  // High-key luxury aerospace showroom 4-point lighting rig
  const keyLight = new THREE.DirectionalLight(0xfff9f0, 3.5);
  keyLight.position.set(12, 16, 11);
  keyLight.castShadow = !isSoftwareGl;
  keyLight.shadow.mapSize.set(1024, 1024);
  keyLight.shadow.camera.near = 2;
  keyLight.shadow.camera.far = 45;
  keyLight.shadow.camera.left = -12;
  keyLight.shadow.camera.right = 12;
  keyLight.shadow.camera.top = 12;
  keyLight.shadow.camera.bottom = -12;
  keyLight.shadow.bias = -0.0005;
  group.add(keyLight);

  // Warm-white front fill so aircraft fuselage & paint colors read clearly from every orbit angle
  const fillLight = new THREE.DirectionalLight(0xeef6ff, 2.2);
  fillLight.position.set(-10, 8, 12);
  group.add(fillLight);

  const rimLight = new THREE.DirectionalLight(0xbae6fd, 2.4);
  rimLight.position.set(-14, 10, -12);
  group.add(rimLight);

  const hemi = new THREE.HemisphereLight(0xf1f7ff, 0x64748b, 1.55);
  group.add(hemi);

  // Bright studio softbox overhead panels (GPU only)
  if (!isSoftwareGl) {
    RectAreaLightUniformsLib.init();
    const softbox1 = new THREE.RectAreaLight(0xf0f9ff, 6.8, 15, 2.6);
    softbox1.position.set(0, 9.2, 3.8);
    softbox1.lookAt(0, 1.2, 0);
    group.add(softbox1);

    const softbox2 = new THREE.RectAreaLight(0xfffaf0, 5.6, 14, 2.4);
    softbox2.position.set(0, 9.2, -4.4);
    softbox2.lookAt(0, 1.2, 0);
    group.add(softbox2);
  }

  // Bright architectural slate-titanium showroom floor
  const floorGeo = trackGeo(new THREE.CircleGeometry(38, 48));
  floorGeo.rotateX(-Math.PI / 2);
  const floorMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      map: textures.garageFloorMap,
      roughness: 0.3,
      metalness: 0.35,
    }),
  );
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.position.y = -0.26;
  floor.receiveShadow = true;
  group.add(floor);

  // Rotating brushed-titanium turntable pedestal
  const turntable = new THREE.Group();
  group.add(turntable);

  const pedGeo = trackGeo(new THREE.CylinderGeometry(6.8, 7.2, 0.26, 48));
  const pedMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x475569,
      roughness: 0.26,
      metalness: 0.65,
    }),
  );
  const pedMesh = new THREE.Mesh(pedGeo, pedMat);
  pedMesh.position.y = -0.13;
  pedMesh.receiveShadow = true;
  turntable.add(pedMesh);

  // Illuminated sapphire recessed ring around turntable
  const ringGeo = trackGeo(new THREE.TorusGeometry(6.92, 0.06, 10, 64));
  ringGeo.rotateX(Math.PI / 2);
  const ringMat = trackMat(new THREE.MeshBasicMaterial({color: 0x38bdf8}));
  const ringMesh = new THREE.Mesh(ringGeo, ringMat);
  ringMesh.position.y = -0.02;
  turntable.add(ringMesh);

  // Soft contact shadow directly under aircraft on turntable
  const shadowCanvas = document.createElement('canvas');
  shadowCanvas.width = 256;
  shadowCanvas.height = 256;
  const sCtx = shadowCanvas.getContext('2d')!;
  const grad = sCtx.createRadialGradient(128, 128, 18, 128, 128, 124);
  grad.addColorStop(0, 'rgba(15,23,42,0.52)');
  grad.addColorStop(0.6, 'rgba(15,23,42,0.16)');
  grad.addColorStop(1, 'rgba(15,23,42,0)');
  sCtx.fillStyle = grad;
  sCtx.fillRect(0, 0, 256, 256);
  const shadowTex = new THREE.CanvasTexture(shadowCanvas);

  const contactPlane = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(11.5, 10.5)),
    trackMat(
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        depthWrite: false,
        opacity: 0.72,
      }),
    ),
  );
  contactPlane.rotation.x = -Math.PI / 2;
  contactPlane.position.y = 0.02;
  turntable.add(contactPlane);

  // Bright architectural curved hangar ribs & ceiling daylight light bars
  const ribMat = trackMat(
    new THREE.MeshStandardMaterial({color: 0x3b4d66, roughness: 0.45, metalness: 0.5}),
  );
  const ribGeo = trackGeo(new THREE.TorusGeometry(22, 0.42, 8, 40, Math.PI));
  for (let i = -2; i <= 2; i++) {
    const rib = new THREE.Mesh(ribGeo, ribMat);
    rib.position.set(0, -0.3, i * 6.5);
    group.add(rib);
  }

  const ledMat = trackMat(new THREE.MeshBasicMaterial({color: 0xf8fafc}));
  const ledGeo = trackGeo(new THREE.BoxGeometry(17, 0.1, 0.28));
  for (const lz of [-4.4, 0, 4.4]) {
    const strip = new THREE.Mesh(ledGeo, ledMat);
    strip.position.set(0, 10.2, lz);
    group.add(strip);
  }

  const dispose = () => {
    shadowTex.dispose();
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
  };

  return {group, turntable, dispose};
}
