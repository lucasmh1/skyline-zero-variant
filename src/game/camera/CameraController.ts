import * as THREE from 'three';
import type {AircraftRig} from '../aircraft/AircraftModel';
import type {CameraMode, ChaseDistance} from '../types';

const _desiredPos = new THREE.Vector3();
const _desiredTarget = new THREE.Vector3();
const _offset = new THREE.Vector3();
const _forward = new THREE.Vector3();
const _up = new THREE.Vector3();
const _right = new THREE.Vector3();
const _shake = new THREE.Vector3();
const _worldAnchor = new THREE.Vector3();
const _worldQuat = new THREE.Quaternion();

const CHASE_DIST_MAP: Record<ChaseDistance, {back: number; up: number; lookAhead: number}> = {
  near: {back: 14.5, up: 4.8, lookAhead: 14},
  medium: {back: 19.5, up: 6.4, lookAhead: 18},
  far: {back: 26.0, up: 8.6, lookAhead: 22},
};

export class CameraController {
  public mode: CameraMode = 'chase';
  public chaseDistance: ChaseDistance = 'medium';

  // Garage interactive orbit state
  public orbitYaw = 0.68;
  public orbitPitch = 0.22;
  public orbitDist = 11.6;
  private targetOrbitYaw = 0.68;
  private targetOrbitPitch = 0.22;
  private targetOrbitDist = 11.6;
  private userDraggingGarage = false;
  private garagePanelOpen = true;
  private garageShift = 1.9;

  // Photo & Drone Replay free-orbit state
  private photoYaw = 0.55;
  private photoPitch = 0.18;
  private photoDist = 16.5;
  private targetPhotoYaw = 0.55;
  private targetPhotoPitch = 0.18;
  private targetPhotoDist = 16.5;
  private targetPhotoFov = 50;

  private currentPos = new THREE.Vector3(120, 26, 36);
  private currentLook = new THREE.Vector3(120, 14, 10);
  private currentUp = new THREE.Vector3(0, 1, 0);
  private currentFov = 58;

  // High-G afterburner warp & seat-pinning kick state
  private boostLevel = 0;
  private boostKick = 0;
  private wasBoosting = false;

  public snapToAircraft(aircraftPos: THREE.Vector3, aircraftQuat: THREE.Quaternion): void {
    const cfg = CHASE_DIST_MAP[this.chaseDistance];
    _offset.set(0, cfg.up, cfg.back).applyQuaternion(aircraftQuat);
    this.currentPos.copy(aircraftPos).add(_offset);
    this.currentLook.copy(aircraftPos);
    this.currentLook.y += 1.5;
    this.currentUp.set(0, 1, 0);
    this.boostLevel = 0;
    this.boostKick = 0;
    this.wasBoosting = false;
  }

  public enterPhotoMode(aircraftQuat: THREE.Quaternion): void {
    _forward.set(0, 0, -1).applyQuaternion(aircraftQuat);
    const baseYaw = Math.atan2(_forward.x, _forward.z) + Math.PI + 0.52;
    this.photoYaw = baseYaw;
    this.targetPhotoYaw = baseYaw;
    this.photoPitch = 0.2;
    this.targetPhotoPitch = 0.2;
    this.photoDist = 16.5;
    this.targetPhotoDist = 16.5;
    this.targetPhotoFov = 50;
  }

  public rotatePhoto(dx: number, dy: number): void {
    this.targetPhotoYaw -= dx * 0.0072;
    this.targetPhotoPitch = THREE.MathUtils.clamp(
      this.targetPhotoPitch + dy * 0.0055,
      -0.65,
      1.15,
    );
  }

  public zoomPhoto(delta: number): void {
    this.targetPhotoDist = THREE.MathUtils.clamp(this.targetPhotoDist + delta * 0.016, 6.5, 48);
  }

  public setPhotoFov(fov: number): void {
    this.targetPhotoFov = THREE.MathUtils.clamp(fov, 26, 85);
  }

  public updatePhotoMode(
    camera: THREE.PerspectiveCamera,
    rig: AircraftRig | null,
    aircraftPos: THREE.Vector3,
    dt: number,
  ): void {
    rig?.setCockpitView?.(false);
    this.photoYaw = THREE.MathUtils.damp(this.photoYaw, this.targetPhotoYaw, 8, dt);
    this.photoPitch = THREE.MathUtils.damp(this.photoPitch, this.targetPhotoPitch, 8, dt);
    this.photoDist = THREE.MathUtils.damp(this.photoDist, this.targetPhotoDist, 8, dt);

    const cosP = Math.cos(this.photoPitch);
    _desiredPos.set(
      aircraftPos.x + Math.sin(this.photoYaw) * cosP * this.photoDist,
      Math.max(2.2, aircraftPos.y + 1.2 + Math.sin(this.photoPitch) * this.photoDist),
      aircraftPos.z + Math.cos(this.photoYaw) * cosP * this.photoDist,
    );
    _desiredTarget.set(aircraftPos.x, aircraftPos.y + 1.0, aircraftPos.z);

    camera.up.set(0, 1, 0);
    camera.position.copy(_desiredPos);
    camera.lookAt(_desiredTarget);

    if (Math.abs(this.currentFov - this.targetPhotoFov) > 0.05) {
      this.currentFov = THREE.MathUtils.damp(this.currentFov, this.targetPhotoFov, 7, dt);
      camera.fov = this.currentFov;
      camera.updateProjectionMatrix();
    }
  }

  public setGarageDrag(active: boolean): void {
    this.userDraggingGarage = active;
  }

  public rotateGarage(dx: number, dy: number): void {
    this.targetOrbitYaw -= dx * 0.0075;
    this.targetOrbitPitch = THREE.MathUtils.clamp(
      this.targetOrbitPitch + dy * 0.0055,
      0.06,
      0.85,
    );
  }

  public zoomGarage(delta: number): void {
    this.targetOrbitDist = THREE.MathUtils.clamp(this.targetOrbitDist + delta * 0.012, 8.2, 22);
  }

  public setGaragePanelOpen(open: boolean): void {
    this.garagePanelOpen = open;
  }

  public resetGarageOrbit(): void {
    this.targetOrbitYaw = 0.68;
    this.targetOrbitPitch = 0.22;
    this.targetOrbitDist = 11.6;
  }

  public updateGarage(camera: THREE.PerspectiveCamera, dt: number, centerY = 1.25): void {
    if (!this.userDraggingGarage) {
      this.targetOrbitYaw += dt * 0.16;
    }
    this.orbitYaw = THREE.MathUtils.damp(this.orbitYaw, this.targetOrbitYaw, 7, dt);
    this.orbitPitch = THREE.MathUtils.damp(this.orbitPitch, this.targetOrbitPitch, 7, dt);
    this.orbitDist = THREE.MathUtils.damp(this.orbitDist, this.targetOrbitDist, 7, dt);

    // Smoothly shift focus slightly right when slide-out showroom drawer is open so aircraft sits unobstructed on the left
    const targetShift = this.garagePanelOpen ? 2.15 : 0;
    this.garageShift = THREE.MathUtils.damp(this.garageShift, targetShift, 6, dt);

    const cosP = Math.cos(this.orbitPitch);
    const x = Math.sin(this.orbitYaw) * cosP * this.orbitDist;
    const y = centerY + Math.sin(this.orbitPitch) * this.orbitDist;
    const z = Math.cos(this.orbitYaw) * cosP * this.orbitDist;

    // Camera right vector orthogonal to radial vector in XZ plane
    const rightX = Math.cos(this.orbitYaw);
    const rightZ = -Math.sin(this.orbitYaw);

    camera.position.set(x + rightX * this.garageShift, y, z + rightZ * this.garageShift);
    camera.lookAt(rightX * this.garageShift, centerY, rightZ * this.garageShift);

    const desiredFov = 46;
    if (Math.abs(this.currentFov - desiredFov) > 0.05) {
      this.currentFov = THREE.MathUtils.damp(this.currentFov, desiredFov, 6, dt);
      camera.fov = this.currentFov;
      camera.updateProjectionMatrix();
    }
  }

  public updateMenuShowcase(
    camera: THREE.PerspectiveCamera,
    aircraftPos: THREE.Vector3,
    elapsed: number,
    dt: number,
  ): void {
    const angle = elapsed * 0.18 + 0.6;
    _desiredPos.set(
      aircraftPos.x + Math.sin(angle) * 20,
      aircraftPos.y + 5.2 + Math.sin(elapsed * 0.4) * 1.6,
      aircraftPos.z + Math.cos(angle) * 20,
    );
    _desiredTarget.set(aircraftPos.x, aircraftPos.y + 1.4, aircraftPos.z);

    this.currentPos.lerp(_desiredPos, 1 - Math.exp(-3.5 * dt));
    this.currentLook.lerp(_desiredTarget, 1 - Math.exp(-4.5 * dt));

    camera.position.copy(this.currentPos);
    camera.lookAt(this.currentLook);

    const desiredFov = 50;
    if (Math.abs(this.currentFov - desiredFov) > 0.05) {
      this.currentFov = THREE.MathUtils.damp(this.currentFov, desiredFov, 5, dt);
      camera.fov = this.currentFov;
      camera.updateProjectionMatrix();
    }
  }

  public updateFlight(
    camera: THREE.PerspectiveCamera,
    rig: AircraftRig,
    aircraftPos: THREE.Vector3,
    aircraftQuat: THREE.Quaternion,
    speedRatio: number,
    isBoosting: boolean,
    dt: number,
    elapsed: number,
    isAerobatic = false,
  ): void {
    rig.setCockpitView?.(this.mode === 'cockpit');

    // Track afterburner G-force envelope (fast ignition slam + elastic spring release)
    if (isBoosting && !this.wasBoosting) {
      this.boostKick = 1.0;
    }
    this.wasBoosting = isBoosting;
    this.boostLevel = THREE.MathUtils.damp(
      this.boostLevel,
      isBoosting ? 1 : 0,
      isBoosting ? 9.5 : 4.2,
      dt,
    );
    this.boostKick *= Math.exp(-4.6 * dt);
    const gIntensity = this.boostLevel + this.boostKick * 0.85;

    if (this.mode === 'cockpit') {
      rig.cockpitAnchor.getWorldPosition(_worldAnchor);
      rig.root.getWorldQuaternion(_worldQuat);

      _forward.set(0, 0, -1).applyQuaternion(_worldQuat);
      _up.set(0, 1, 0).applyQuaternion(_worldQuat);
      _right.set(1, 0, 0).applyQuaternion(_worldQuat);

      // Pin the pilot's head back into the cockpit headrest under afterburner G-load
      const pinBack = this.boostLevel * 0.24 + this.boostKick * 0.14;
      const shakeAmp = gIntensity * 0.018;
      const sx = (Math.sin(elapsed * 58) + Math.cos(elapsed * 89) * 0.5) * shakeAmp;
      const sy = (Math.cos(elapsed * 64) + Math.sin(elapsed * 103) * 0.5) * shakeAmp;

      camera.position
        .copy(_worldAnchor)
        .addScaledVector(_forward, -pinBack)
        .addScaledVector(_right, sx)
        .addScaledVector(_up, sy - this.boostLevel * 0.022);
      camera.up.copy(_up);
      // Slight natural pilot sightline tilt frames the curved OLED dash & ambient rim light below a panoramic open sky
      _desiredTarget
        .copy(camera.position)
        .addScaledVector(_forward, 80)
        .addScaledVector(_up, -4.2);
      camera.lookAt(_desiredTarget);

      // Spacious panoramic cockpit FOV (68° cruise, stretching cleanly up to ~94° under afterburner)
      const targetFov = 68 + speedRatio * 6 + this.boostLevel * 19 + this.boostKick * 6.0;
      this.currentFov = THREE.MathUtils.damp(
        this.currentFov,
        Math.min(95, targetFov),
        isBoosting ? 9.0 : 4.8,
        dt,
      );
      camera.fov = this.currentFov;
      camera.updateProjectionMatrix();
      return;
    }

    if (this.mode === 'cinematic') {
      camera.up.set(0, 1, 0);
      const orbitA = elapsed * 0.42;
      _desiredPos.set(
        aircraftPos.x + Math.sin(orbitA) * (28 + this.boostLevel * 5.5),
        aircraftPos.y + 9.5 + Math.sin(elapsed * 0.6) * 3.5,
        aircraftPos.z + Math.cos(orbitA) * (28 + this.boostLevel * 5.5),
      );
      _desiredTarget.set(aircraftPos.x, aircraftPos.y + 1.6, aircraftPos.z);

      this.currentPos.lerp(_desiredPos, 1 - Math.exp(-4.0 * dt));
      this.currentLook.lerp(_desiredTarget, 1 - Math.exp(-6.0 * dt));
      camera.position.copy(this.currentPos);
      camera.lookAt(this.currentLook);

      const targetFov = 52 + this.boostLevel * 18 + this.boostKick * 6;
      this.currentFov = THREE.MathUtils.damp(this.currentFov, targetFov, 7, dt);
      camera.fov = this.currentFov;
      camera.updateProjectionMatrix();
      return;
    }

    // Mode: Third-Person Chase Camera — elastic G-force surge + airframe thrust rumble
    const cfg = CHASE_DIST_MAP[this.chaseDistance];
    const dynamicBack =
      cfg.back + speedRatio * 2.4 + this.boostLevel * 5.8 + this.boostKick * 2.9;
    const dynamicUp = Math.max(2.6, cfg.up - this.boostLevel * 0.52);
    _offset.set(0, dynamicUp, dynamicBack).applyQuaternion(aircraftQuat);
    _desiredPos.copy(aircraftPos).add(_offset);
    // Keep chase camera cleanly above water surface
    if (_desiredPos.y < 3.2) _desiredPos.y = 3.2;

    _forward.set(0, 0, -1).applyQuaternion(aircraftQuat);
    _up.set(0, 1, 0).applyQuaternion(aircraftQuat).normalize();
    _right.set(1, 0, 0).applyQuaternion(aircraftQuat).normalize();

    if (isAerobatic) {
      // Smoothly track aircraft's local up vector during 360° loops & barrel rolls (prevents horizon flip!)
      const upAlpha = 1 - Math.exp(-6.2 * dt);
      this.currentUp.lerp(_up, upAlpha);
      if (this.currentUp.lengthSq() < 0.001) {
        this.currentUp.copy(_up);
      } else {
        this.currentUp.normalize();
      }
      camera.up.copy(this.currentUp);
      _desiredTarget
        .copy(aircraftPos)
        .addScaledVector(_forward, cfg.lookAhead + this.boostLevel * 8)
        .addScaledVector(_up, 1.8);
    } else {
      this.currentUp.set(0, 1, 0);
      camera.up.set(0, 1, 0);
      _desiredTarget
        .copy(aircraftPos)
        .addScaledVector(_forward, cfg.lookAhead + this.boostLevel * 8);
      _desiredTarget.y += 1.8;
    }

    const posAlpha = 1 - Math.exp(-(isAerobatic ? 8.2 : isBoosting ? 5.4 : 6.5) * dt);
    const lookAlpha = 1 - Math.exp(-(isAerobatic ? 11.0 : 9.5) * dt);
    this.currentPos.lerp(_desiredPos, posAlpha);
    this.currentLook.lerp(_desiredTarget, lookAlpha);

    // High-G afterburner lens vibration rumble (zero-GC pre-allocated vector)
    if (gIntensity > 0.02) {
      const shakeAmp = gIntensity * 0.14;
      const sx = (Math.sin(elapsed * 54) + Math.cos(elapsed * 83) * 0.55) * shakeAmp;
      const sy = (Math.cos(elapsed * 61) + Math.sin(elapsed * 97) * 0.55) * shakeAmp;
      _shake.copy(_right).multiplyScalar(sx).addScaledVector(_up, sy);
      camera.position.copy(this.currentPos).add(_shake);
    } else {
      camera.position.copy(this.currentPos);
    }
    camera.lookAt(this.currentLook);

    // Dramatic G-force warp FOV stretch (pulls peripheral vision backward like seat-pinning acceleration)
    const targetFov = 58 + speedRatio * 10 + this.boostLevel * 22 + this.boostKick * 7.5;
    this.currentFov = THREE.MathUtils.damp(
      this.currentFov,
      Math.min(95, targetFov),
      isBoosting ? 9.5 : 4.6,
      dt,
    );
    camera.fov = this.currentFov;
    camera.updateProjectionMatrix();
  }
}
