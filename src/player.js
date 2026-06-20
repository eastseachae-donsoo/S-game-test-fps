// ============================================
// player.js - 플레이어 이동, 시점, HP 담당
// ============================================

import * as THREE from 'three';

const STAND_HEIGHT = 1.7;   // 서있을 때 눈높이
const CROUCH_HEIGHT = 1.1;  // 앉았을 때 눈높이
const GRAVITY = 18;         // 중력 가속도
const JUMP_VELOCITY = 7;    // 점프 초기 속도

export class Player {
  constructor(camera) {
    this.camera = camera;

    this.position = new THREE.Vector3(0, STAND_HEIGHT, 8);

    this.yaw   = 0;
    this.pitch = 0;

    this.walkSpeed   = 8;
    this.sprintSpeed = 14;
    this.sensitivity = 0.002;

    // HP (기획서: 플레이어 300)
    this.maxHp = 300;
    this.hp    = 300;

    // 점프/중력
    this.velY       = 0;
    this.isOnGround = true;

    // 앉기
    this.isCrouching = false;

    this.camera.position.copy(this.position);
  }

  update(delta, keys, mouseDelta) {
    this._rotate(mouseDelta);
    this._move(delta, keys);
    this._applyGravity(delta, keys);
    this.camera.position.copy(this.position);
  }

  _rotate(mouseDelta) {
    this.yaw   -= mouseDelta.x * this.sensitivity;
    this.pitch -= mouseDelta.y * this.sensitivity;
    this.pitch  = Math.max(-1.2, Math.min(1.2, this.pitch));

    const yawQ   = new THREE.Quaternion();
    const pitchQ = new THREE.Quaternion();
    yawQ.setFromAxisAngle(new THREE.Vector3(0, 1, 0), this.yaw);
    pitchQ.setFromAxisAngle(new THREE.Vector3(1, 0, 0), this.pitch);

    const combined = new THREE.Quaternion();
    combined.multiplyQuaternions(yawQ, pitchQ);
    this.camera.quaternion.copy(combined);
  }

  _move(delta, keys) {
    // 앉기 상태 처리
    this.isCrouching = keys.crouch;
    let speed = keys.sprint && !this.isCrouching
      ? this.sprintSpeed
      : this.walkSpeed;
    if (this.isCrouching) speed *= 0.55; // 앉으면 더 느려짐

    const forward = new THREE.Vector3();
    this.camera.getWorldDirection(forward);
    forward.y = 0;
    forward.normalize();

    const right = new THREE.Vector3();
    right.crossVectors(forward, new THREE.Vector3(0, 1, 0));

    const move = new THREE.Vector3();
    if (keys.forward)  move.addScaledVector(forward,  speed * delta);
    if (keys.backward) move.addScaledVector(forward, -speed * delta);
    if (keys.right)    move.addScaledVector(right,    speed * delta);
    if (keys.left)     move.addScaledVector(right,   -speed * delta);

    const next = this.position.clone().add(move);
    const bound = 19;
    next.x = Math.max(-bound, Math.min(bound, next.x));
    next.z = Math.max(-bound, Math.min(bound, next.z));
    this.position.x = next.x;
    this.position.z = next.z;
  }

  _applyGravity(delta, keys) {
    // 목표 눈높이 (앉기/서기)
    const targetEyeH = this.isCrouching ? CROUCH_HEIGHT : STAND_HEIGHT;

    if (this.isOnGround) {
      // 바닥에서 눈높이를 목표값으로 부드럽게 전환
      this.position.y += (targetEyeH - this.position.y) * Math.min(1, delta * 12);
    } else {
      // 공중 - 중력 적용
      this.velY -= GRAVITY * delta;
      this.position.y += this.velY * delta;

      // 착지 판정 (서있을 때/앉았을 때 눈높이 기준)
      if (this.position.y <= targetEyeH) {
        this.position.y = targetEyeH;
        this.velY = 0;
        this.isOnGround = true;
      }
    }
  }

  jump() {
    if (!this.isOnGround || this.isCrouching) return;
    this.velY = JUMP_VELOCITY;
    this.isOnGround = false;
  }

  takeDamage(amount) {
    this.hp = Math.max(0, this.hp - amount);
    return this.hp <= 0;
  }

  getHpRatio() { return this.hp / this.maxHp; }

  reset() {
    this.hp          = this.maxHp;
    this.yaw         = 0;
    this.pitch       = 0;
    this.velY        = 0;
    this.isOnGround  = true;
    this.isCrouching = false;
    this.position.set(0, STAND_HEIGHT, 8);
  }
}
