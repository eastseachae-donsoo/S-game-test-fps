// ============================================
// ui.js - 화면 UI 업데이트 담당
// ============================================

export class UI {
  constructor() {
    this.hud          = document.getElementById('hud');
    this.crosshair    = document.getElementById('crosshair');
    this.gunViewmodel = document.getElementById('gun-viewmodel');

    this.hpBar        = document.getElementById('hp-bar');
    this.hpValue      = document.getElementById('hp-value');
    this.scoreValue   = document.getElementById('score-value');
    this.ammoValue    = document.getElementById('ammo-value');
    this.ammoMax      = document.getElementById('ammo-max');
    this.ammoReserve  = document.getElementById('ammo-reserve');
    this.reloadNotice = document.getElementById('reload-notice');
    this.killFeed     = document.getElementById('kill-feed');

    this.startScreen    = document.getElementById('start-screen');
    this.gameoverScreen = document.getElementById('gameover-screen');
    this.pauseScreen    = document.getElementById('pause-screen');
    this.finalScore     = document.getElementById('final-score');

    this._createDamageOverlay();
    this._crosshairTimer = null;
  }

  _createDamageOverlay() {
    const div = document.createElement('div');
    Object.assign(div.style, {
      position: 'fixed', top: '0', left: '0',
      width: '100%', height: '100%',
      pointerEvents: 'none', zIndex: '15',
      boxShadow: 'inset 0 0 0px rgba(255,0,0,0)',
      transition: 'box-shadow 0.08s ease',
    });
    document.body.appendChild(div);
    this._damageOverlay = div;
  }

  // HP 업데이트
  updateHP(hp, maxHp) {
    const ratio = hp / maxHp;
    this.hpBar.style.width = `${ratio * 100}%`;
    this.hpValue.textContent = Math.ceil(hp);

    if (ratio > 0.6) {
      this.hpBar.style.background = 'linear-gradient(90deg, #00ffff, #00ff88)';
    } else if (ratio > 0.3) {
      this.hpBar.style.background = 'linear-gradient(90deg, #ffcc00, #ff8800)';
    } else {
      this.hpBar.style.background = 'linear-gradient(90deg, #ff2200, #ff6600)';
    }
  }

  // 점수 업데이트
  updateScore(score) {
    this.scoreValue.textContent = score;
    this.scoreValue.style.color     = '#ffee00';
    this.scoreValue.style.transform = 'scale(1.5)';
    setTimeout(() => {
      this.scoreValue.style.color     = '#00ffff';
      this.scoreValue.style.transform = 'scale(1)';
    }, 200);
  }

  // 탄약 업데이트 (예비탄 포함)
  updateAmmo(ammo, maxAmmo, reserve, isReloading) {
    this.ammoValue.textContent   = ammo;
    this.ammoMax.textContent     = maxAmmo;
    this.ammoReserve.textContent = reserve;

    this.reloadNotice.classList.toggle('hidden', !isReloading);

    if (ammo <= 5 && !isReloading) {
      this.ammoValue.style.color      = '#ff4444';
      this.ammoValue.style.textShadow = '0 0 12px #ff4444';
    } else {
      this.ammoValue.style.color      = '#cc88ff';
      this.ammoValue.style.textShadow = '0 0 10px #cc88ff';
    }
  }

  // 조준점 발사 애니메이션
  flashCrosshair() {
    this.crosshair.classList.add('fired');
    clearTimeout(this._crosshairTimer);
    this._crosshairTimer = setTimeout(() => {
      this.crosshair.classList.remove('fired');
    }, 80);
  }

  // 데미지 이펙트 (빨간 테두리)
  showDamageEffect() {
    this._damageOverlay.style.boxShadow  = 'inset 0 0 90px rgba(255,0,0,0.65)';
    this._damageOverlay.style.transition = 'box-shadow 0.08s ease';
    setTimeout(() => {
      this._damageOverlay.style.boxShadow  = 'inset 0 0 0px rgba(255,0,0,0)';
      this._damageOverlay.style.transition = 'box-shadow 0.6s ease';
    }, 120);
  }

  // 킬/히트 피드 메시지
  showKillMessage(points, isHeadshot = false, isKill = false) {
    const msg = document.createElement('div');
    msg.className = 'kill-msg';
    if (isKill) {
      msg.textContent = `💥 킬! +${points}`;
      msg.style.color      = '#ff6600';
      msg.style.textShadow = '0 0 10px #ff6600';
    } else if (isHeadshot) {
      msg.textContent = `🎯 헤드샷! +${points}`;
      msg.style.color      = '#ff3388';
      msg.style.textShadow = '0 0 10px #ff3388';
    } else {
      msg.textContent = `⚡ +${points}`;
    }
    this.killFeed.appendChild(msg);
    setTimeout(() => msg.remove(), 2100);
  }

  // 데미지 숫자 (화면 좌표에 떠오르는 텍스트)
  showDamageNumber(screenX, screenY, damage, isHeadshot) {
    const div = document.createElement('div');
    div.className = 'dmg-num';
    div.textContent = isHeadshot ? `${damage}!` : `${damage}`;
    div.style.left  = `${screenX}px`;
    div.style.top   = `${screenY}px`;
    if (isHeadshot) {
      div.style.color     = '#ff3388';
      div.style.fontSize  = '22px';
      div.style.textShadow = '0 0 8px #ff3388';
    }
    document.body.appendChild(div);
    setTimeout(() => div.remove(), 900);
  }

  // 화면 전환
  showStart() {
    this.startScreen.classList.remove('hidden');
    this.gameoverScreen.classList.add('hidden');
    this.pauseScreen.classList.add('hidden');
    this.hud.classList.add('hidden');
    this.crosshair.style.display   = 'none';
    this.gunViewmodel.classList.add('hidden');
  }

  showGame() {
    this.startScreen.classList.add('hidden');
    this.gameoverScreen.classList.add('hidden');
    this.pauseScreen.classList.add('hidden');
    this.hud.classList.remove('hidden');
    this.crosshair.style.display = 'block';
    this.gunViewmodel.classList.remove('hidden');
  }

  showGameOver(score) {
    this.finalScore.textContent = `최종 점수: ${score}`;
    this.gameoverScreen.classList.remove('hidden');
    this.hud.classList.add('hidden');
    this.crosshair.style.display = 'none';
    this.gunViewmodel.classList.add('hidden');
  }

  showPause() {
    this.pauseScreen.classList.remove('hidden');
    this.crosshair.style.display = 'none';
  }

  hidePause() {
    this.pauseScreen.classList.add('hidden');
    this.crosshair.style.display = 'block';
  }
}
