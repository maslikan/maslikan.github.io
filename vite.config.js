import { defineConfig } from "vite";
import { resolve } from "node:path";
export default defineConfig({
  base: "/",
  build: {
    outDir: "dist",
    emptyOutDir: true,
    rollupOptions: { input: {
      index: resolve(process.cwd(), "index.html"),
      login: resolve(process.cwd(), "login.html"),
      dashboard: resolve(process.cwd(), "dashboard.html"),
      kalender: resolve(process.cwd(), "kalender.html"),
      pupuk: resolve(process.cwd(), "pupuk.html"),
      jurnal: resolve(process.cwd(), "jurnal.html"),
      panduan: resolve(process.cwd(), "panduan.html"),
      profil: resolve(process.cwd(), "profil.html")
    }}
  }
});
