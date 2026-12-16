import { defineConfig } from "vite";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

/* gera o dist/sw.js com a lista de arquivos do build (PWA) */
function pwa() {
  return {
    name: "pwa",
    apply: "build",
    enforce: "post",
    generateBundle(_, bundle) {
      /* .woff só existe para navegador antigo, que não tem service worker */
      const arquivos = ["./", "manifest.webmanifest", "favicon.svg", "icon-192.png", "icon-512.png",
        ...Object.keys(bundle).filter(f => f !== "index.html" && !f.endsWith(".woff") && !f.endsWith(".map"))];
      const html = String(bundle["index.html"].source);
      const versao = createHash("sha256").update(arquivos.join() + html).digest("hex").slice(0, 10);
      const sw = readFileSync("src/sw.js", "utf8").replace('"lista-__VERSAO__"', `"lista-${versao}"`).replace("= __ARQUIVOS__", "= " + JSON.stringify(arquivos));
      this.emitFile({type: "asset", fileName: "sw.js", source: sw});
    }
  };
}

/* base relativa: o mesmo dist serve no APK/OTA e numa subpasta da web (ex.: GitHub Pages) */
export default defineConfig({ base: "./", plugins: [pwa()] });
