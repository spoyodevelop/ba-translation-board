// 홍보 시제품 전용 개발 서버다. DB 대신 scripts/promoPrototype.ts가 만든 로컬 파일만 읽는다.
import { readFile } from "node:fs/promises";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const directory = new URL("./.data/promo-prototype/", import.meta.url);

function localFile(url: string): { path: string; type: string } | null {
  if (url === "/api/board?board=creative")
    return { path: "board.json", type: "application/json; charset=utf-8" };
  if (url === "/api/promos")
    return { path: "promos.json", type: "application/json; charset=utf-8" };
  const image = /^\/promo-images\/((?:arca|dc)-\d+\.webp)$/.exec(url);
  if (image) return { path: `images/${image[1]}`, type: "image/webp" };
  return null;
}

export default defineConfig({
  define: { "import.meta.env.VITE_PROMO_PROTOTYPE": JSON.stringify("1") },
  plugins: [
    react(),
    {
      name: "promo-prototype-files",
      configureServer(server) {
        server.middlewares.use((request, response, next) => {
          const file = localFile(request.url ?? "");
          if (!file) return next();
          readFile(new URL(file.path, directory)).then((content) => {
            response.setHeader("Content-Type", file.type);
            response.end(content);
          }, next);
        });
      },
    },
  ],
});
