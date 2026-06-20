// ============================================
// main.js - 프로그램 시작점
// ============================================

import { Game } from './game.js';

// 총기 이미지에서 흰 배경 제거 (캔버스 픽셀 처리)
function removeWhiteBackground(imgSrc, threshold = 210) {
  return new Promise(resolve => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width  = img.naturalWidth;
      canvas.height = img.naturalHeight;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0);
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const d = imageData.data;
      for (let i = 0; i < d.length; i += 4) {
        const r = d[i], g = d[i + 1], b = d[i + 2];
        // 흰색에 가까운 픽셀을 투명하게
        if (r > threshold && g > threshold && b > threshold) {
          d[i + 3] = 0;
        } else if (r > threshold - 30 && g > threshold - 30 && b > threshold - 30) {
          // 경계선 부드럽게 처리
          const bright = Math.max(r, g, b);
          d[i + 3] = Math.floor(((255 - bright) / (255 - (threshold - 30))) * 255);
        }
      }
      ctx.putImageData(imageData, 0, 0);
      resolve(canvas.toDataURL('image/png'));
    };
    img.onerror = () => resolve(imgSrc); // 실패 시 원본 사용
    img.src = imgSrc;
  });
}

async function start() {
  // 총기 이미지 전처리 (흰 배경 제거)
  const gunEl = document.getElementById('gun-img');
  if (gunEl) {
    const processed = await removeWhiteBackground('/images/k2.jpeg');
    gunEl.src = processed;
  }

  const game = new Game();
  game.init();
}

start();
