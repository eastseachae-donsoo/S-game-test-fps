import { defineConfig } from 'vite';

export default defineConfig({
  // Vercel 배포를 위한 빌드 출력 폴더 설정
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
  },
  // 개발 서버 설정
  server: {
    port: 5173,
    open: false,
  },
});
