/// <reference types="vitest/config" />
// Builds the site into dist/. The front page is plain HTML: its squares are
// written in here, at build time, so it needs no script. Each map is the page
// maps/<name>/index.html, served at /<name>/.
import { existsSync, readdirSync, renameSync, rmSync } from "node:fs";
import { join } from "node:path";
import { defineConfig, type Plugin } from "vite";
import { finished } from "./home/catalogue";
import { tiles } from "./home/tiles";

const root = import.meta.dirname;
const folders = existsSync(join(root, "maps")) ? readdirSync(join(root, "maps")) : [];
const maps = folders.filter((name) => existsSync(join(root, "maps", name, "index.html")));

const frontPage: Plugin = {
  name: "front-page-tiles",
  transformIndexHtml: {
    // Before Vite looks for pictures to bundle.
    order: "pre",
    handler: (html) => html.replace("<!-- tiles -->", () => tiles(finished(root))),
  },
};

/** maps/<name>/ on disk is /<name>/ on the web, on your computer too. */
const addresses: Plugin = {
  name: "map-addresses",
  configureServer(server) {
    server.middlewares.use((request, _response, next) => {
      const name = maps.find((map) => request.url === `/${map}/` || request.url?.startsWith(`/${map}/?`));
      if (name !== undefined) request.url = `/maps${request.url}`;
      next();
    });
  },
  closeBundle() {
    const built = join(root, "dist", "maps");
    if (!existsSync(built)) return;
    for (const name of readdirSync(built)) renameSync(join(built, name), join(root, "dist", name));
    rmSync(built, { recursive: true });
  },
};

export default defineConfig(({ mode }) => ({
  plugins: [frontPage, addresses],
  build: {
    rolldownOptions: {
      input: [
        "index.html",
        ...maps.map((name) => `maps/${name}/index.html`),
        // The example is for trying the shared code, and is never published.
        ...(mode === "example" ? ["example/index.html"] : []),
      ],
    },
  },
  test: { include: ["{home,shared,maps}/**/*.test.ts"] },
}));
