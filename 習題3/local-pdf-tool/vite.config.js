import { defineConfig } from 'vite';
import tailwindcss from '@tailwindcss/vite';
import { resolve } from 'path';

// 每新增一個工具，在這個陣列加上資料夾名稱即可（tools/<名稱>/index.html）
const tools = ['merge', 'rotate', 'split', 'watermark', 'nup', 'redact', 'interleave', 'compress'];

// GitHub Pages 上的子路徑
const BASE_PATH = '/_se/pdf-tool/';

// 打包時自動把 HTML 和 src/*.js 裡的 "/..."、"/tools/..." 連結補上 "/_se/pdf-tool/" 前綴
function rewriteBasePaths() {
  return {
    name: 'rewrite-base-paths',
    apply: 'build',
    transformIndexHtml(html) {
      return html.replace(
        /(href|src|action)=["']\/(?!\/|_se\/pdf-tool\/)([^"']*)["']/g,
        (_, attr, rest) => `${attr}="${BASE_PATH}${rest}"`
      );
    },
    transform(code, id) {
      if (!/\.(js|ts)$/.test(id)) return null;
      if (!id.includes('/src/') && !id.includes('\\src\\')) return null;
      return code.replace(/(['"`])\/(?!\/|_se\/pdf-tool\/)tools\//g, `$1${BASE_PATH}tools/`);
    },
  };
}

export default defineConfig(({ command }) => ({
  base: command === 'build' ? BASE_PATH : '/',
  plugins: [tailwindcss(), rewriteBasePaths()],
  build: {
    rollupOptions: {
      input: {
        main: resolve(import.meta.dirname, 'index.html'),
        ...Object.fromEntries(tools.map((t) => [t, resolve(import.meta.dirname, `tools/${t}/index.html`)])),
      },
    },
  },
}));