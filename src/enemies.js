// ============================================
// enemies.js - 몬스터 타겟 관리
//
// monster.png (1024×1536, 3열×4행) 스프라이트 시트를
// 12개 셀로 크롭해서 각 몬스터에 사용합니다.
// PlaneGeometry + 카메라 빌보딩으로 항상 플레이어를 바라봄.
// ============================================

import * as THREE from 'three';

// 몬스터 스프라이트 시트 정보
const MONSTER_COLS = 3;
const MONSTER_ROWS = 4;

// 12개 몬스터 이름/색상 테이블
const MONSTER_DEFS = [
  { name: '오렌지 메크',  glowColor: 0xff6600 },
  { name: '레드 스파이더', glowColor: 0xff0033 },
  { name: '그린 터렛',   glowColor: 0x00ff44 },
  { name: '블랙 돔',     glowColor: 0x9900ff },
  { name: '그린 아이',   glowColor: 0x00ffcc },
  { name: '오렌지 메크2', glowColor: 0xff8800 },
  { name: '그린 버그',   glowColor: 0x88ff00 },
  { name: '다크 고스트',  glowColor: 0x4488ff },
  { name: '레드 메크',   glowColor: 0xff2200 },
  { name: '스컬 로봇',   glowColor: 0xaaaaaa },
  { name: '도마뱀',     glowColor: 0xccaa00 },
  { name: '다크 스파이크', glowColor: 0xff00cc },
];

const TARGET_HP = 100;

export class Enemies {
  constructor(scene, camera) {
    this.scene   = scene;
    this.camera  = camera;
    this.targets = [];

    // 몬스터 텍스처 (비동기 로드)
    this.monsterTextures = [];
    this._texturesReady  = false;
    this._pendingSpawn    = null;

    this._loadMonsterSheet();
  }

  // ── 스프라이트 시트 로드 & 크롭 ──
  _loadMonsterSheet() {
    const img = new Image();
    img.onload = () => {
      const cw = img.width  / MONSTER_COLS;  // 약 341px
      const ch = img.height / MONSTER_ROWS; // 384px

      for (let row = 0; row < MONSTER_ROWS; row++) {
        for (let col = 0; col < MONSTER_COLS; col++) {
          const canvas = document.createElement('canvas');
          canvas.width  = Math.floor(cw);
          canvas.height = Math.floor(ch);
          const ctx = canvas.getContext('2d');
          // 해당 셀 영역을 canvas에 그리기
          ctx.drawImage(
            img,
            col * cw, row * ch, cw, ch,  // source
            0, 0, canvas.width, canvas.height  // dest
          );
          this.monsterTextures.push(new THREE.CanvasTexture(canvas));
        }
      }
      this._texturesReady = true;

      // 대기 중인 spawn 실행
      if (this._pendingSpawn) {
        this._pendingSpawn();
        this._pendingSpawn = null;
      }
    };
    img.src = '/images/monster.png';
  }

  // ── 타겟 배치 (12마리 몬스터) ──
  spawnTargets() {
    if (this._texturesReady) {
      this._doSpawn();
    } else {
      // 이미지 로드 전이면 대기
      this._pendingSpawn = () => this._doSpawn();
    }
  }

  _doSpawn() {
    // 12개 위치 – 넓게 배치
    const positions = [
      // 앞줄 (z = -7 ~ -10)
      { x: -9,  z: -8,  patrol: 'x', range: 2.5, speed: 1.8 },
      { x:  0,  z: -8,  patrol: 'x', range: 2.0, speed: 2.2 },
      { x:  9,  z: -8,  patrol: 'x', range: 2.5, speed: 1.8 },
      // 중간줄 (z = -13 ~ -15)
      { x: -12, z: -13, patrol: 'z', range: 2.0, speed: 1.5 },
      { x: -4,  z: -13, patrol: 'x', range: 3.0, speed: 2.0 },
      { x:  4,  z: -13, patrol: 'x', range: 3.0, speed: 2.0 },
      { x:  12, z: -13, patrol: 'z', range: 2.0, speed: 1.5 },
      // 뒷줄 (z = -17 ~ -19)
      { x: -10, z: -17, patrol: 'x', range: 3.5, speed: 1.2 },
      { x: -3,  z: -17, patrol: 'x', range: 2.0, speed: 2.5 },
      { x:  3,  z: -17, patrol: 'x', range: 2.0, speed: 2.5 },
      { x:  10, z: -17, patrol: 'x', range: 3.5, speed: 1.2 },
      // 맨뒷줄 중앙 (보스급 느낌)
      { x:  0,  z: -19, patrol: 'x', range: 4.0, speed: 1.0 },
    ];

    positions.forEach((pos, i) => {
      const monsterIndex = i % 12;
      this._createTarget(pos, i, monsterIndex);
    });
  }

  // ── 타겟 하나 생성 ──
  _createTarget(cfg, index, monsterIndex) {
    const def = MONSTER_DEFS[monsterIndex];
    const tex = this.monsterTextures[monsterIndex];

    // 빌보드 PlaneGeometry (카메라를 매 프레임 바라봄)
    const geo = new THREE.PlaneGeometry(2.2, 2.2);
    const mat = new THREE.MeshBasicMaterial({
      map:         tex,
      transparent: true,
      alphaTest:   0.05,
      side:        THREE.DoubleSide,
      depthWrite:  false,
    });
    const plane = new THREE.Mesh(geo, mat);
    plane.position.set(cfg.x, 1.5, cfg.z);
    this.scene.add(plane);

    // 히트박스 (투명 원기둥)
    const hitGeo  = new THREE.CylinderGeometry(0.75, 0.75, 2.8, 8);
    const hitMat  = new THREE.MeshBasicMaterial({ visible: false });
    const hitMesh = new THREE.Mesh(hitGeo, hitMat);
    hitMesh.position.set(cfg.x, 1.4, cfg.z);
    this.scene.add(hitMesh);

    // 네온 발판
    const glowGeo = new THREE.RingGeometry(0.5, 1.0, 20);
    const glowMat = new THREE.MeshBasicMaterial({
      color: def.glowColor, transparent: true, opacity: 0.6, side: THREE.DoubleSide,
    });
    const glow = new THREE.Mesh(glowGeo, glowMat);
    glow.rotation.x = -Math.PI / 2;
    glow.position.set(cfg.x, 0.02, cfg.z);
    this.scene.add(glow);

    // HP 바 (머리 위)
    const hpCanvas = this._makeHpCanvas(1.0, def.glowColor);
    const hpTex    = new THREE.CanvasTexture(hpCanvas);
    const hpMat    = new THREE.SpriteMaterial({ map: hpTex, transparent: true, depthWrite: false });
    const hpSprite = new THREE.Sprite(hpMat);
    hpSprite.scale.set(1.6, 0.2, 1.0);
    hpSprite.position.set(cfg.x, 3.0, cfg.z);
    this.scene.add(hpSprite);

    // 몬스터 이름 레이블
    const nameCanvas = this._makeNameCanvas(def.name, def.glowColor);
    const nameTex    = new THREE.CanvasTexture(nameCanvas);
    const nameMat    = new THREE.SpriteMaterial({ map: nameTex, transparent: true, depthWrite: false });
    const nameSprite = new THREE.Sprite(nameMat);
    nameSprite.scale.set(2.0, 0.35, 1.0);
    nameSprite.position.set(cfg.x, 3.35, cfg.z);
    this.scene.add(nameSprite);

    const target = {
      plane, mat, hitMesh, glow, glowMat, hpSprite, hpMat, nameSprite,
      hp: TARGET_HP, maxHp: TARGET_HP,
      isAlive: true,
      hitTimer: 0,
      respawnTimer: 0,
      glowAngle: Math.random() * Math.PI * 2,
      glowColor: def.glowColor,
      patrolAxis:   cfg.patrol,
      patrolRange:  cfg.range,
      patrolSpeed:  cfg.speed,
      patrolCenter: { x: cfg.x, z: cfg.z },
      patrolAngle:  Math.random() * Math.PI * 2,
    };

    this.targets.push(target);
    return target;
  }

  // HP 바 캔버스
  _makeHpCanvas(ratio, accentColor) {
    const canvas = document.createElement('canvas');
    canvas.width = 160; canvas.height = 20;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = 'rgba(0,0,0,0.7)';
    ctx.roundRect(0, 0, 160, 20, 4);
    ctx.fill();
    const r = (accentColor >> 16) & 0xff;
    const g = (accentColor >> 8) & 0xff;
    const b = accentColor & 0xff;
    const color = ratio > 0.6
      ? `rgba(${r},${g},${b},0.9)`
      : ratio > 0.3 ? '#ffcc00' : '#ff3300';
    ctx.fillStyle = color;
    ctx.roundRect(3, 3, Math.floor(154 * ratio), 14, 3);
    ctx.fill();
    return canvas;
  }

  // 이름 캔버스
  _makeNameCanvas(name, color) {
    const canvas = document.createElement('canvas');
    canvas.width = 256; canvas.height = 40;
    const ctx = canvas.getContext('2d');
    const r = (color >> 16) & 0xff;
    const g = (color >> 8) & 0xff;
    const b = color & 0xff;
    ctx.font = 'bold 18px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = `rgba(${r},${g},${b},0.9)`;
    ctx.shadowColor = `rgb(${r},${g},${b})`;
    ctx.shadowBlur = 6;
    ctx.fillText(name, 128, 20);
    return canvas;
  }

  _updateHpBar(target) {
    const canvas = this._makeHpCanvas(target.hp / target.maxHp, target.glowColor);
    target.hpMat.map.dispose();
    target.hpMat.map = new THREE.CanvasTexture(canvas);
    target.hpMat.map.needsUpdate = true;
  }

  // ── 매 프레임 업데이트 ──
  update(delta) {
    this.targets.forEach(t => {
      if (!t.isAlive) {
        t.respawnTimer -= delta;
        if (t.respawnTimer <= 0) this._respawn(t);
        return;
      }

      // 카메라를 바라보도록 빌보딩
      t.plane.quaternion.copy(this.camera.quaternion);
      t.hpSprite.position.copy(t.hitMesh.position);
      t.hpSprite.position.y = 3.0;
      t.nameSprite.position.copy(t.hitMesh.position);
      t.nameSprite.position.y = 3.35;

      // 순찰 이동 (사인파)
      t.patrolAngle += delta * t.patrolSpeed;
      const offset = Math.sin(t.patrolAngle) * t.patrolRange;

      if (t.patrolAxis === 'x') {
        const nx = t.patrolCenter.x + offset;
        t.plane.position.x   = nx;
        t.hitMesh.position.x = nx;
        t.glow.position.x    = nx;
      } else {
        const nz = t.patrolCenter.z + offset;
        t.plane.position.z   = nz;
        t.hitMesh.position.z = nz;
        t.glow.position.z    = nz;
      }

      // 발판 회전/맥박
      t.glowAngle += delta * 1.5;
      t.glow.rotation.z = t.glowAngle;
      t.glowMat.opacity = 0.4 + Math.sin(t.glowAngle * 2) * 0.2;

      // 명중 직후 깜빡임
      if (t.hitTimer > 0) {
        t.hitTimer -= delta;
        t.mat.opacity = (Math.sin(t.hitTimer * 45) > 0) ? 1.0 : 0.1;
        if (t.hitTimer <= 0) t.mat.opacity = 1.0;
      }
    });
  }

  // 명중 처리 - { killed } 반환
  onHit(target, damage) {
    if (!target.isAlive) return { killed: false };
    target.hp      = Math.max(0, target.hp - damage);
    target.hitTimer = 0.22;
    this._updateHpBar(target);

    if (target.hp <= 0) {
      target.isAlive = false;
      target.respawnTimer = 3.5;
      target.plane.visible     = false;
      target.glow.visible      = false;
      target.hpSprite.visible  = false;
      target.nameSprite.visible = false;
      return { killed: true };
    }
    return { killed: false };
  }

  _respawn(target) {
    target.isAlive  = true;
    target.hp       = target.maxHp;
    target.mat.opacity = 1.0;
    target.plane.visible      = true;
    target.glow.visible       = true;
    target.hpSprite.visible   = true;
    target.nameSprite.visible = true;
    this._updateHpBar(target);
  }

  findByMesh(mesh) {
    return this.targets.find(t => t.hitMesh === mesh);
  }

  getAliveMeshes() {
    return this.targets.filter(t => t.isAlive).map(t => t.hitMesh);
  }

  reset() {
    this.targets.forEach(t => {
      t.isAlive    = true;
      t.hp         = t.maxHp;
      t.hitTimer   = 0;
      t.respawnTimer = 0;
      t.mat.opacity = 1.0;
      t.plane.visible      = true;
      t.glow.visible       = true;
      t.hpSprite.visible   = true;
      t.nameSprite.visible = true;
      this._updateHpBar(t);
    });
  }
}
