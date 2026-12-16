import { defineConfig } from "vite";

/**
 * 单文件 ESM 产物：不做 external、不做动态 import——
 * 宿主通过 blob URL 加载 main.js，裸导入在那里无法解析。
 * 产物落在仓库根、与 manifest.json 同级（Obsidian 约定），
 * 因此宿主的「从本地目录安装」直接指向仓库根。
 */
export default defineConfig({
  build: {
    outDir: ".",
    emptyOutDir: false,
    cssCodeSplit: false,
    lib: {
      entry: "src/main.js",
      formats: ["es"],
      fileName: () => "main.js",
    },
    rollupOptions: {
      output: {
        inlineDynamicImports: true,
        assetFileNames: (asset) =>
          asset.name && asset.name.endsWith(".css") ? "styles.css" : asset.name || "asset",
      },
    },
  },
});
