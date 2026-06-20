// ============================================
// controls.js - 키보드와 마우스 입력 담당
// ============================================

export class Controls {
  constructor() {
    this.keys = {
      forward:  false,
      backward: false,
      left:     false,
      right:    false,
      sprint:   false,
      crouch:   false,  // Ctrl - 앉기
    };

    this.mouseDelta = { x: 0, y: 0 };
    this.isLocked   = false;

    this.onShoot  = null;
    this.onReload = null;
    this.onEscape = null;
    this.onJump   = null;  // Space - 점프 (한 번만 트리거)
  }

  init() {
    document.addEventListener('keydown',   (e) => this._onKeyDown(e));
    document.addEventListener('keyup',     (e) => this._onKeyUp(e));
    document.addEventListener('mousemove', (e) => this._onMouseMove(e));
    document.addEventListener('mousedown', (e) => this._onMouseDown(e));

    document.addEventListener('pointerlockchange', () => {
      this.isLocked = document.pointerLockElement !== null;
    });
  }

  requestLock() { document.body.requestPointerLock(); }
  releaseLock() { if (document.pointerLockElement) document.exitPointerLock(); }

  _onKeyDown(e) {
    switch (e.code) {
      case 'KeyW': case 'ArrowUp':    this.keys.forward  = true; break;
      case 'KeyS': case 'ArrowDown':  this.keys.backward = true; break;
      case 'KeyA': case 'ArrowLeft':  this.keys.left     = true; break;
      case 'KeyD': case 'ArrowRight': this.keys.right    = true; break;
      case 'ShiftLeft': case 'ShiftRight': this.keys.sprint = true; break;
      case 'ControlLeft': case 'ControlRight': this.keys.crouch = true; break;
      case 'Space':
        e.preventDefault();
        if (this.onJump) this.onJump();
        break;
      case 'KeyR':
        if (this.onReload) this.onReload();
        break;
      case 'Escape':
        if (this.onEscape) this.onEscape();
        break;
    }
  }

  _onKeyUp(e) {
    switch (e.code) {
      case 'KeyW': case 'ArrowUp':    this.keys.forward  = false; break;
      case 'KeyS': case 'ArrowDown':  this.keys.backward = false; break;
      case 'KeyA': case 'ArrowLeft':  this.keys.left     = false; break;
      case 'KeyD': case 'ArrowRight': this.keys.right    = false; break;
      case 'ShiftLeft': case 'ShiftRight': this.keys.sprint = false; break;
      case 'ControlLeft': case 'ControlRight': this.keys.crouch = false; break;
    }
  }

  _onMouseMove(e) {
    if (!this.isLocked) return;
    this.mouseDelta.x += e.movementX;
    this.mouseDelta.y += e.movementY;
  }

  _onMouseDown(e) {
    if (!this.isLocked) return;
    if (e.button === 0 && this.onShoot) this.onShoot();
  }

  clearMouseDelta() {
    this.mouseDelta.x = 0;
    this.mouseDelta.y = 0;
  }
}
