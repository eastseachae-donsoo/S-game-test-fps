// ============================================
// game.js - 게임 전체를 총괄하는 메인 클래스
//
// 여기서 Three.js 씬을 만들고
// 모든 모듈(플레이어, 적, 발사 등)을 연결합니다.
// ============================================

import * as THREE from 'three';
import { Player   } from './player.js';
import { Controls } from './controls.js';
import { Shooting } from './shooting.js';
import { Enemies  } from './enemies.js';
import { UI       } from './ui.js';

export class Game {
  constructor() {
    // 게임 상태: 'menu' | 'playing' | 'paused' | 'gameover'
    this.state = 'menu';
    this.score = 0;

    // Three.js 핵심 3가지
    this.scene    = null;  // 3D 공간
    this.camera   = null;  // 카메라 (눈)
    this.renderer = null;  // 화면에 그려주는 렌더러

    // 게임 모듈들
    this.controls = null;
    this.player   = null;
    this.shooting = null;
    this.enemies  = null;
    this.ui       = null;

    // 시간 추적 (이동 계산에 사용)
    this.clock = new THREE.Clock();
  }

  // ===================================
  // 초기화 (한 번만 실행)
  // ===================================
  init() {
    this._setupRenderer();
    this._setupScene();
    this._setupCamera();
    this._buildArena();
    this._addLighting();

    // 각 모듈 생성
    this.controls = new Controls();
    this.player   = new Player(this.camera);
    this.shooting = new Shooting(this.scene, this.camera);
    this.enemies  = new Enemies(this.scene, this.camera);
    this.ui       = new UI();

    // 타겟 배치
    this.enemies.spawnTargets();

    // 이벤트 연결
    this._connectEvents();

    // 시작 화면 표시
    this.ui.showStart();

    // 창 크기 변경 처리
    window.addEventListener('resize', () => this._onResize());

    // 게임 루프 시작!
    this._loop();
  }

  // ===================================
  // Three.js 렌더러 설정
  // ===================================
  _setupRenderer() {
    this.renderer = new THREE.WebGLRenderer({
      antialias: true,  // 계단현상 제거 (부드러운 선)
    });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    // 고해상도 디스플레이(레티나) 지원, 최대 2배로 제한
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type    = THREE.PCFSoftShadowMap;

    // 색감 보정 (영화 느낌)
    this.renderer.toneMapping          = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure  = 1.1;

    document.getElementById('app').appendChild(this.renderer.domElement);
  }

  // ===================================
  // 씬(3D 공간) 설정
  // ===================================
  _setupScene() {
    this.scene = new THREE.Scene();

    // 배경색 (짙은 네이비)
    this.scene.background = new THREE.Color(0x00060f);

    // 안개 효과 (멀리 있는 것은 흐릿하게 보임)
    this.scene.fog = new THREE.Fog(0x00060f, 20, 65);
  }

  // ===================================
  // 카메라 설정
  // ===================================
  _setupCamera() {
    this.camera = new THREE.PerspectiveCamera(
      75,                                      // 시야각 (FOV) - 클수록 넓게 보임
      window.innerWidth / window.innerHeight,  // 화면 비율
      0.05,                                    // 가까운 클리핑 거리
      200                                      // 먼 클리핑 거리
    );
  }

  // ===================================
  // 아레나 (경기장) 만들기
  // ===================================
  _buildArena() {
    // ── 바닥 ──
    const floorGeo = new THREE.PlaneGeometry(40, 40);
    const floorMat = new THREE.MeshPhongMaterial({
      color:     0x001020,
      specular:  0x003355,
      shininess: 40,
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x  = -Math.PI / 2;  // 수평으로 눕히기
    floor.receiveShadow = true;
    this.scene.add(floor);

    // ── 격자 선 (SF 느낌!) ──
    const grid = new THREE.GridHelper(40, 20, 0x004466, 0x002233);
    grid.position.y  = 0.01;           // 바닥보다 살짝 위
    grid.material.opacity     = 0.6;
    grid.material.transparent = true;
    this.scene.add(grid);

    // ── 4개 벽 ──
    const wallMat = new THREE.MeshPhongMaterial({
      color:       0x001133,
      emissive:    0x000511,
      transparent: true,
      opacity:     0.75,
      side:        THREE.DoubleSide,
    });

    [
      { pos: [ 0, 4, -20], ry: 0             },  // 앞
      { pos: [ 0, 4,  20], ry: Math.PI       },  // 뒤
      { pos: [-20, 4, 0],  ry:  Math.PI / 2  },  // 왼쪽
      { pos: [ 20, 4, 0],  ry: -Math.PI / 2  },  // 오른쪽
    ].forEach(({ pos, ry }) => {
      const geo  = new THREE.PlaneGeometry(40, 8);
      const mesh = new THREE.Mesh(geo, wallMat.clone());
      mesh.position.set(...pos);
      mesh.rotation.y = ry;
      this.scene.add(mesh);
    });

    // ── 네온 바닥 테두리 라인 ──
    this._addNeonBorder();

    // ── 장애물 박스들 ──
    this._addObstacles();

    // ── 천장 (반투명) ──
    const ceilGeo = new THREE.PlaneGeometry(40, 40);
    const ceilMat = new THREE.MeshPhongMaterial({
      color:       0x000820,
      transparent: true,
      opacity:     0.5,
      side:        THREE.DoubleSide,
    });
    const ceil = new THREE.Mesh(ceilGeo, ceilMat);
    ceil.position.y  = 8;
    ceil.rotation.x  = Math.PI / 2;
    this.scene.add(ceil);
  }

  // 네온 바닥 테두리 (경기장 경계 표시)
  _addNeonBorder() {
    const pairs = [
      { color: 0x00ffff, pos: [ 0, 0, -20], ry: 0            },
      { color: 0xff00ff, pos: [ 0, 0,  20], ry: Math.PI      },
      { color: 0x00ffff, pos: [-20, 0, 0],  ry: Math.PI / 2  },
      { color: 0xff00ff, pos: [ 20, 0, 0],  ry: -Math.PI / 2 },
    ];
    pairs.forEach(({ color, pos, ry }) => {
      const geo  = new THREE.BoxGeometry(40, 0.08, 0.08);
      const mat  = new THREE.MeshBasicMaterial({ color });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(pos[0], 0.05, pos[2]);
      mesh.rotation.y = ry;
      this.scene.add(mesh);
    });
  }

  // 장애물 (숨거나 돌아다닐 수 있는 박스들)
  _addObstacles() {
    const blocks = [
      { x: -6,  z: -5,  w: 2,   h: 2,   d: 2   },
      { x:  6,  z: -5,  w: 2,   h: 2,   d: 2   },
      { x:  0,  z: -10, w: 4,   h: 1.5, d: 1   },
      { x: -11, z: -12, w: 1,   h: 3,   d: 3   },
      { x:  11, z: -12, w: 1,   h: 3,   d: 3   },
      { x:  0,  z: -16, w: 3,   h: 2.5, d: 1   },
    ];

    const mat = new THREE.MeshPhongMaterial({
      color:    0x001e3c,
      emissive: 0x000a1a,
      shininess: 20,
    });

    blocks.forEach(b => {
      const geo  = new THREE.BoxGeometry(b.w, b.h, b.d);
      const mesh = new THREE.Mesh(geo, mat.clone());
      mesh.position.set(b.x, b.h / 2, b.z);
      mesh.castShadow    = true;
      mesh.receiveShadow = true;
      this.scene.add(mesh);

      // 박스 테두리 (와이어프레임 엣지)
      const edges    = new THREE.EdgesGeometry(geo);
      const lineMat  = new THREE.LineBasicMaterial({
        color:       0x0066aa,
        transparent: true,
        opacity:     0.4,
      });
      const lines    = new THREE.LineSegments(edges, lineMat);
      mesh.add(lines);
    });
  }

  // ===================================
  // 조명 설정
  // ===================================
  _addLighting() {
    // 기본 환경광 (전체 어둡지 않게)
    this.scene.add(new THREE.AmbientLight(0x112244, 0.6));

    // 위에서 비추는 방향 조명
    const sun = new THREE.DirectionalLight(0x4488ff, 0.8);
    sun.position.set(5, 12, 5);
    sun.castShadow                  = true;
    sun.shadow.mapSize.width        = 1024;
    sun.shadow.mapSize.height       = 1024;
    this.scene.add(sun);

    // 네온 포인트 라이트 4개 (모서리마다)
    [
      { color: 0x00ffff, x: -18, z: -18 },
      { color: 0xff00ff, x:  18, z: -18 },
      { color: 0x00ffff, x: -18, z:  18 },
      { color: 0xff00ff, x:  18, z:  18 },
    ].forEach(({ color, x, z }) => {
      const light = new THREE.PointLight(color, 1.2, 22);
      light.position.set(x, 3, z);
      this.scene.add(light);
    });

    // 중앙 위 조명 (경기장 중심)
    const center = new THREE.PointLight(0xaaccff, 0.5, 30);
    center.position.set(0, 6, 0);
    this.scene.add(center);
  }

  // ===================================
  // 이벤트 연결
  // ===================================
  _connectEvents() {
    this.controls.init();

    // 발사 → shooting 모듈로 전달
    this.controls.onShoot = () => {
      if (this.state !== 'playing') return;
      this.shooting.tryShoot(this.enemies);
      this.ui.flashCrosshair();
    };

    // 재장전
    this.controls.onReload = () => {
      if (this.state !== 'playing') return;
      this.shooting.startReload();
    };

    // ESC → 일시정지
    this.controls.onEscape = () => {
      if (this.state === 'playing') this.pause();
    };

    // 점프
    this.controls.onJump = () => {
      if (this.state !== 'playing') return;
      this.player.jump();
    };

    // 타겟 명중 콜백 - 헤드샷 판정 포함
    this.shooting.onHit = (target, hitPoint) => {
      // 히트박스 상단 35%를 헤드로 판정 (y > 중심 + 0.7)
      const headThreshold = target.hitMesh.position.y + 0.7;
      const isHeadshot    = hitPoint.y > headThreshold;
      const damage        = isHeadshot ? 22 : 20;

      const result = this.enemies.onHit(target, damage);

      const points = result.killed
        ? (isHeadshot ? 40 : 30)
        : (isHeadshot ? 15 : 10);
      this.score += points;
      this.ui.updateScore(this.score);
      this.ui.showKillMessage(points, isHeadshot, result.killed);

      // 데미지 숫자 화면에 표시
      const pos3d = hitPoint.clone().project(this.camera);
      const screenX = (pos3d.x + 1) / 2 * window.innerWidth;
      const screenY = -(pos3d.y - 1) / 2 * window.innerHeight;
      this.ui.showDamageNumber(screenX, screenY, damage, isHeadshot);
    };

    // 버튼 이벤트
    document.getElementById('start-btn')
      .addEventListener('click', () => this.startGame());

    document.getElementById('restart-btn')
      .addEventListener('click', () => this.restartGame());

    document.getElementById('resume-btn')
      .addEventListener('click', () => this.resume());

    // 포인터락 해제 시 자동 일시정지
    document.addEventListener('pointerlockchange', () => {
      if (!document.pointerLockElement && this.state === 'playing') {
        this.pause();
      }
    });
  }

  // ===================================
  // 게임 상태 전환
  // ===================================

  startGame() {
    this.state = 'playing';
    this.score = 0;
    this.ui.showGame();
    this.ui.updateScore(0);
    this.ui.updateHP(this.player.hp, this.player.maxHp);
    this.ui.updateAmmo(this.shooting.ammo, this.shooting.maxAmmo, this.shooting.reserveAmmo, false);
    this.controls.requestLock();
    this.clock.start();
  }

  pause() {
    if (this.state !== 'playing') return;
    this.state = 'paused';
    this.ui.showPause();
  }

  resume() {
    if (this.state !== 'paused') return;
    this.state = 'playing';
    this.ui.hidePause();
    this.controls.requestLock();
  }

  gameOver() {
    this.state = 'gameover';
    this.controls.releaseLock();
    this.ui.showGameOver(this.score);
  }

  restartGame() {
    this.player.reset();
    this.shooting.reset();
    this.enemies.reset();
    this.startGame();
  }

  // ===================================
  // 게임 루프 (매 프레임 실행)
  // ===================================
  _loop() {
    // requestAnimationFrame: 브라우저가 준비될 때마다 _loop 호출 (보통 60번/초)
    requestAnimationFrame(() => this._loop());

    // delta: 지난 프레임과 현재 프레임 사이의 시간 (초)
    // 이 값으로 이동속도를 계산해야 어떤 컴퓨터에서도 같은 속도가 됩니다!
    const delta = Math.min(this.clock.getDelta(), 0.05);

    if (this.state === 'playing') {
      this._update(delta);
    }

    // 씬을 화면에 그리기
    this.renderer.render(this.scene, this.camera);
  }

  // 매 프레임 게임 로직 업데이트
  _update(delta) {
    // 1. 플레이어 이동 & 시점 회전
    this.player.update(delta, this.controls.keys, this.controls.mouseDelta);
    this.controls.clearMouseDelta();

    // 2. 발사 이펙트 업데이트
    this.shooting.update(delta);

    // 3. 타겟 업데이트 (애니메이션, 리스폰)
    this.enemies.update(delta);

    // 4. HUD UI 업데이트
    this.ui.updateHP(this.player.hp, this.player.maxHp);
    // 앉기 상태면 카메라 FOV 살짝 좁아지는 효과
    const targetFov = this.player.isCrouching ? 65 : 75;
    if (Math.abs(this.camera.fov - targetFov) > 0.1) {
      this.camera.fov += (targetFov - this.camera.fov) * 0.2;
      this.camera.updateProjectionMatrix();
    }
    this.ui.updateAmmo(
      this.shooting.ammo,
      this.shooting.maxAmmo,
      this.shooting.reserveAmmo,
      this.shooting.isReloading
    );

    // 5. 사망 체크
    if (this.player.hp <= 0) {
      this.gameOver();
    }
  }

  // 창 크기가 바뀔 때 카메라와 렌더러 업데이트
  _onResize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  }
}
