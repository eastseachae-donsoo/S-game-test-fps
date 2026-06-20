// ============================================
// shooting.js - 발사, 탄약, 명중 판정 담당
// 기획서 스펙: 탄창 25발 / 예비탄 100발 / 초당 2발 / 몸통 20 / 헤드 22
// ============================================

import * as THREE from 'three';

export class Shooting {
  constructor(scene, camera) {
    this.scene  = scene;
    this.camera = camera;

    // 탄약 설정 (기획서 스펙)
    this.maxAmmo     = 25;
    this.ammo        = this.maxAmmo;
    this.reserveAmmo = 100;   // 예비 탄약
    this.isReloading = false;
    this.reloadTime  = 2.0;
    this.reloadTimer = 0;

    // 연사 제한 - 초당 2발 (0.5초 쿨다운)
    this.fireCooldown = 0.5;
    this.fireTimer    = 0;

    this.raycaster = new THREE.Raycaster();
    this.center    = new THREE.Vector2(0, 0);

    this.effects = [];
    this.onHit   = null;  // (target, hitPoint) 콜백
  }

  tryShoot(enemies) {
    if (this.fireTimer > 0)  return null;
    if (this.isReloading)    return null;
    if (this.ammo <= 0) {
      this.startReload();
      return null;
    }

    this.ammo--;
    this.fireTimer = this.fireCooldown;

    this.raycaster.setFromCamera(this.center, this.camera);
    const hits = this.raycaster.intersectObjects(enemies.getAliveMeshes());

    if (hits.length > 0) {
      const firstHit = hits[0];
      this._createHitEffect(firstHit.point);
      this._createMuzzleFlash();

      const target = enemies.findByMesh(firstHit.object);
      if (target && this.onHit) {
        this.onHit(target, firstHit.point);
      }
      return 'hit';
    } else {
      this._createMuzzleFlash();
      return 'miss';
    }
  }

  startReload() {
    if (this.isReloading) return;
    if (this.ammo === this.maxAmmo) return;
    if (this.reserveAmmo <= 0) return;
    this.isReloading = true;
    this.reloadTimer = this.reloadTime;
  }

  _createHitEffect(position) {
    const geo = new THREE.SphereGeometry(0.3, 8, 8);
    const mat = new THREE.MeshBasicMaterial({
      color: 0xffee00, transparent: true, opacity: 0.9,
    });
    const sphere = new THREE.Mesh(geo, mat);
    sphere.position.copy(position);
    this.scene.add(sphere);
    this.effects.push({ mesh: sphere, life: 0.3, maxLife: 0.3 });
  }

  _createMuzzleFlash() {
    const geo = new THREE.SphereGeometry(0.08, 6, 6);
    const mat = new THREE.MeshBasicMaterial({
      color: 0x00ffff, transparent: true, opacity: 1.0,
    });
    const flash = new THREE.Mesh(geo, mat);
    const dir = new THREE.Vector3();
    this.camera.getWorldDirection(dir);
    flash.position.copy(this.camera.position).addScaledVector(dir, 0.8);
    flash.position.y -= 0.12;
    this.scene.add(flash);
    this.effects.push({ mesh: flash, life: 0.08, maxLife: 0.08 });
  }

  update(delta) {
    if (this.fireTimer > 0) this.fireTimer -= delta;

    if (this.isReloading) {
      this.reloadTimer -= delta;
      if (this.reloadTimer <= 0) {
        // 예비탄에서 탄창 채우기
        const needed  = this.maxAmmo - this.ammo;
        const refill  = Math.min(needed, this.reserveAmmo);
        this.ammo        += refill;
        this.reserveAmmo -= refill;
        this.isReloading  = false;
      }
    }

    this.effects = this.effects.filter(fx => {
      fx.life -= delta;
      if (fx.life <= 0) { this.scene.remove(fx.mesh); return false; }
      const ratio = fx.life / fx.maxLife;
      fx.mesh.material.opacity = ratio * 0.9;
      fx.mesh.scale.setScalar(1 + (1 - ratio) * 3);
      return true;
    });
  }

  reset() {
    this.ammo        = this.maxAmmo;
    this.reserveAmmo = 100;
    this.isReloading = false;
    this.reloadTimer = 0;
    this.fireTimer   = 0;
    this.effects.forEach(fx => this.scene.remove(fx.mesh));
    this.effects = [];
  }
}
